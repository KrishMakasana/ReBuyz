/**
 * RLS / schema test harness.
 *
 * Runs the real migration inside PGlite (Postgres 17 compiled to WASM) with
 * minimal stubs for the Supabase-managed `auth` and `storage` schemas and the
 * `anon` / `authenticated` / `service_role` roles, then exercises the policies
 * as different users.
 *
 *   npm run test:db
 *
 * Note: this validates SQL + RLS logic. It is not a substitute for testing
 * against a real Supabase project (Auth emails, Storage API, PostgREST).
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS = join(import.meta.dirname, "..", "migrations");

const STUBS = /* sql */ `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text not null,
    owner uuid default auth.uid()
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1] $$;

  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant select, insert, update, delete on all tables in schema storage to anon, authenticated, service_role;
  -- Mirror Supabase's default grants (RLS is what actually restricts access).
  alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

const db = new PGlite();
let passed = 0;
let failed = 0;

function log(ok, name, extra = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${extra ? ` — ${extra}` : ""}`);
}

async function asUser(uid, fn) {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);
     set role ${uid ? "authenticated" : "anon"};`,
  );
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

async function expectOk(name, uid, sql, params = []) {
  try {
    const r = await asUser(uid, () => db.query(sql, params));
    log(true, name);
    return r;
  } catch (e) {
    log(false, name, `unexpected error: ${e.message}`);
    return null;
  }
}

async function expectFail(name, uid, sql, params = []) {
  try {
    const r = await asUser(uid, () => db.query(sql, params));
    // An UPDATE/DELETE silently filtered by RLS affects 0 rows — treat as denied.
    if (/^\s*(update|delete)/i.test(sql) && r.affectedRows === 0) return log(true, name, "0 rows affected");
    log(false, name, "expected failure but succeeded");
  } catch (e) {
    log(true, name, e.message.split("\n")[0]);
  }
}

async function expectRows(name, uid, sql, n, params = []) {
  try {
    const r = await asUser(uid, () => db.query(sql, params));
    log(r.rows.length === n, name, `${r.rows.length} row(s), expected ${n}`);
    return r.rows;
  } catch (e) {
    log(false, name, `unexpected error: ${e.message}`);
    return [];
  }
}

async function signUp(email, meta = {}) {
  const r = await db.query(
    `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
    [email, JSON.stringify(meta)],
  );
  return r.rows[0].id;
}

// ---------------------------------------------------------------------------
console.log("Applying stubs + migrations…");
await db.exec(STUBS);
for (const f of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
  await db.exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  console.log(`  applied ${f}`);
}

console.log("\nSign-up & roles");
const cust = await signUp("buyer@example.com", { full_name: "Buyer", account_type: "admin" });
const cust2 = await signUp("buyer2@example.com", { full_name: "Buyer Two" });
const seller = await signUp("seller@example.com", { full_name: "Seller", account_type: "seller", phone: "98765 43210" });
const seller2 = await signUp("seller2@example.com", { full_name: "Seller Two", account_type: "seller" });
const admin = await signUp("admin@example.com", { full_name: "Admin" });
const bad = await signUp("badphone@example.com", { full_name: "Bad", phone: "12" });

{
  const r = await db.query(`select id, role, seller_status, phone from public.profiles`);
  const by = Object.fromEntries(r.rows.map((x) => [x.id, x]));
  log(by[cust].role === "customer", "metadata account_type=admin is ignored → customer");
  log(by[seller].role === "seller" && by[seller].seller_status === "pending", "seller sign-up → seller/pending");
  log(by[seller].phone === "9876543210", "phone normalised from metadata");
  log(by[bad] && by[bad].phone === null, "invalid phone does not block sign-up");
}

// Promote admin the sanctioned way (SQL editor / no auth.uid()).
await db.exec(`update public.profiles set role = 'admin', seller_status = null where id = '${admin}'`);

await expectFail("customer cannot make themselves admin", cust, `update public.profiles set role = 'admin' where id = $1`, [cust]);
await expectFail("pending seller cannot self-approve", seller, `update public.profiles set seller_status = 'approved' where id = $1`, [seller]);
await expectOk("customer can edit own name/phone", cust, `update public.profiles set full_name = 'Real Buyer', phone = '9999999999' where id = $1`, [cust]);
await expectFail("customer cannot edit another profile", cust, `update public.profiles set full_name = 'x' where id = $1`, [cust2]);
await expectRows("customer sees only own profile", cust, `select id from public.profiles`, 1);
await expectRows("anon cannot read profiles", null, `select id from public.profiles`, 0);
await expectRows("admin sees all profiles", admin, `select id from public.profiles`, 6);

console.log("\nSeller applications");
const appSql = `insert into public.seller_applications
  (user_id, full_name, email, phone, seller_type, categories, address_line1, city, state, pincode,
   profile_photo_path, id_document_type, id_document_path, status)
  values ($1, 'Seller', 'seller@example.com', '9876543210', 'individual', '{mobiles,laptops}', '12 MG Road',
          'Pune', 'Maharashtra', '411001', $3 || '/photo.jpg', 'pan', $3 || '/pan.pdf', $2)`;
await expectFail("applicant cannot self-insert an approved application", seller, appSql, [seller, "approved", seller]);
await expectOk("pending seller can submit application", seller, appSql, [seller, "pending", seller]);
await expectFail("second pending application is rejected", seller, appSql, [seller, "pending", seller]);
await expectFail("customer cannot submit a seller application", cust, appSql, [cust, "pending", cust]);
await expectFail(
  "documents must be in applicant's own folder",
  seller2,
  appSql.replace("$3 || '/pan.pdf'", `'${seller}/pan.pdf'`),
  [seller2, "pending", seller2],
);
await expectRows("other seller cannot read the application", seller2, `select id from public.seller_applications`, 0);
await expectRows("admin can read applications", admin, `select id from public.seller_applications`, 1);
await expectFail("applicant cannot update their application", seller, `update public.seller_applications set status = 'approved'`);

console.log("\nListings");
const listingSql = `insert into public.listings (seller_id, title, description, category, brand, condition, price_paise, city, state, status)
  values ($1, 'iPhone 13 128GB', 'Excellent condition, battery 89 percent, box included.', 'mobiles', 'Apple', 'like_new', 3899900, 'Pune', 'Maharashtra', $2) returning id`;
await expectFail("pending seller cannot create a listing", seller, listingSql, [seller, "active"]);
await expectFail("customer cannot create a listing", cust, listingSql, [cust, "active"]);
await expectFail("admin cannot create a listing", admin, listingSql, [admin, "active"]);

// Approve seller the way the Stage 3 admin RPC will (privileged context).
await db.exec(`update public.profiles set seller_status = 'approved', seller_type = 'individual' where id = '${seller}'`);

const active = (await expectOk("approved seller can create an active listing", seller, listingSql, [seller, "active"]))?.rows[0]?.id;
const draft = (await expectOk("approved seller can create a draft", seller, listingSql, [seller, "draft"]))?.rows[0]?.id;
await expectFail("seller cannot create a listing for someone else", seller, listingSql, [seller2, "active"]);
await expectFail(
  "seller cannot insert a featured listing",
  seller,
  listingSql.replace("status)", "status, featured)").replace("$2)", "$2, true)"),
  [seller, "active"],
);
await expectRows("anon sees the active listing only", null, `select id from public.listings`, 1);
await expectRows("seller sees own draft too", seller, `select id from public.listings`, 2);
await expectRows("published_at set on activation", null, `select id from public.listings where published_at is not null`, 1);
await expectFail("seller cannot feature own listing", seller, `update public.listings set featured = true where id = $1`, [active]);
await expectFail("other seller cannot edit the listing", seller2, `update public.listings set price_paise = 100 where id = $1`, [active]);
await expectOk("seller can edit own price", seller, `update public.listings set price_paise = 3700000 where id = $1`, [active]);
await expectOk("admin can remove a listing", admin, `update public.listings set status = 'removed' where id = $1`, [draft]);
await expectFail("seller cannot revive an admin-removed listing", seller, `update public.listings set status = 'active' where id = $1`, [draft]);
await expectRows("category counts work for anon", null, `select * from public.listing_category_counts()`, 1);
await expectRows("public seller view exposes approved seller only", null, `select * from public.public_seller_profiles`, 1);
{
  const r = await asUser(null, () => db.query(`select * from public.public_seller_profiles limit 1`));
  log(!("phone" in (r.rows[0] ?? {})), "public seller view does not expose phone");
}

console.log("\nFavorites");
await expectOk("customer can favorite an active listing", cust, `insert into public.favorites (user_id, listing_id) values ($1, $2)`, [cust, active]);
await expectFail("seller cannot favorite (sellers cannot buy)", seller2, `insert into public.favorites (user_id, listing_id) values ($1, $2)`, [seller2, active]);
await expectFail("cannot favorite on behalf of another user", cust, `insert into public.favorites (user_id, listing_id) values ($1, $2)`, [cust2, active]);
await expectRows("other customer cannot see favorites", cust2, `select * from public.favorites`, 0);

console.log("\nMessaging");
const conv = (
  await expectOk(
    "customer can open a conversation with the seller",
    cust,
    `insert into public.conversations (listing_id, buyer_id, seller_id) values ($1, $2, $3) returning id`,
    [active, cust, seller],
  )
)?.rows[0]?.id;
await expectFail(
  "conversation seller must match listing owner",
  cust2,
  `insert into public.conversations (listing_id, buyer_id, seller_id) values ($1, $2, $3)`,
  [active, cust2, seller2],
);
await expectOk("buyer can send a message", cust, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Is it available?')`, [conv, cust]);
await expectOk("seller can reply", seller, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Yes!')`, [conv, seller]);
await expectFail("outsider cannot post into the conversation", cust2, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'hi')`, [conv, cust2]);
await expectRows("outsider cannot read messages", cust2, `select * from public.messages`, 0);
await expectRows("participant reads messages", seller, `select * from public.messages`, 2);

console.log("\nOrders, payments, audit logs");
await expectFail(
  "customer cannot insert orders directly",
  cust,
  `insert into public.orders (buyer_id, seller_id, total_paise, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_pincode)
   values ($1, $2, 100, 'B', '9999999999', 'Somewhere 1', 'Pune', 'MH', '411001')`,
  [cust, seller],
);
await expectFail("customer cannot insert payments", cust, `insert into public.payments (order_id, mode, razorpay_order_id, amount_paise) values (gen_random_uuid(), 'test', 'x', 100)`);
await expectFail("webhook events not readable by users", admin, `select * from public.payment_webhook_events`);
await expectFail("users cannot write audit logs", admin, `insert into public.audit_logs (action) values ('hack')`);
await expectFail("users cannot call write_audit_log directly", cust, `select public.write_audit_log('x', 'y', 'z')`);
await db.exec(`insert into public.audit_logs (actor_id, action) values ('${admin}', 'test.event')`);
await expectRows("customer cannot read audit logs", cust, `select * from public.audit_logs`, 0);
await expectRows("admin can read audit logs", admin, `select * from public.audit_logs`, 1);

console.log("\nReports");
await expectOk("customer can report a listing", cust, `insert into public.reports (reporter_id, listing_id, reason) values ($1, $2, 'fraud')`, [cust, active]);
await expectFail("duplicate open report rejected", cust, `insert into public.reports (reporter_id, listing_id, reason) values ($1, $2, 'fraud')`, [cust, active]);
await expectFail("reporter cannot resolve own report", cust, `update public.reports set status = 'resolved'`);
await expectOk("admin can resolve report", admin, `update public.reports set status = 'resolved', resolved_by = $1`, [admin]);

console.log("\nStorage policies");
const obj = (bucket, name) => `insert into storage.objects (bucket_id, name) values ('${bucket}', '${name}')`;
await expectOk("seller (pending/rejected) uploads ID to own folder", seller2, obj("seller-documents", `${seller2}/id.pdf`));
await expectFail("seller cannot upload into another user's folder", seller2, obj("seller-documents", `${seller}/id.pdf`));
await expectFail("customer cannot upload seller documents", cust, obj("seller-documents", `${cust}/id.pdf`));
await expectRows("other user cannot read ID documents", cust, `select * from storage.objects where bucket_id = 'seller-documents'`, 0);
await expectRows("anon cannot read ID documents", null, `select * from storage.objects where bucket_id = 'seller-documents'`, 0);
await expectRows("owner can read own ID document", seller2, `select * from storage.objects where bucket_id = 'seller-documents'`, 1);
await expectRows("admin can read ID documents", admin, `select * from storage.objects where bucket_id = 'seller-documents'`, 1);
await expectOk("approved seller uploads listing image", seller, obj("listing-images", `${seller}/a/1.jpg`));
await expectFail("pending seller cannot upload listing images", seller2, obj("listing-images", `${seller2}/a/1.jpg`));
await expectFail("customer cannot upload listing images", cust, obj("listing-images", `${cust}/a/1.jpg`));
{
  const r = await db.query(`select id, public from storage.buckets order by id`);
  const pub = Object.fromEntries(r.rows.map((b) => [b.id, b.public]));
  log(pub["seller-documents"] === false, "seller-documents bucket is private");
}

console.log("\nRLS coverage");
{
  const r = await db.query(
    `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
  );
  log(r.rows.length === 0, "RLS enabled on every public table", r.rows.map((x) => x.relname).join(", "));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
