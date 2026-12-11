# Second-Hand Marketplace (ReBuyz)

Full-stack marketplace for pre-owned products in India using Next.js 15, TypeScript, Tailwind CSS and Supabase.

## Run locally (Windows / macOS / Linux)

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

The included `.env.local` contains the public Supabase project URL and publishable key for the existing ReBuyz project. Keep `.env.local` private and never add a Supabase service-role key to a `NEXT_PUBLIC_` variable.

## Roles and access

- **Customer:** use a full account dashboard, edit profile details, save delivery addresses, manage wishlist/cart, place Cash on Delivery orders, generate printable order receipts, and track shipment events.
- **Seller:** can register directly from `/register?account=seller`, create an account, then apply with business, contact and store details. Sign-in to seller tools is blocked while verification is pending. Admin approval grants the seller role and dashboard. Verified sellers can submit listings for moderation, manage photo-rich inventory, set visible price discounts using original and selling prices, fulfil orders, add tracking, and confirm collection after delivery.
- **Admin:** dedicated admin-only header and control centre. Admins can review seller applications and business details, approve/reject seller access, approve/reject listings, suspend/reactivate users, inspect activity/audit logs, view read-only order and revenue reports, and export a CSV report. Admins cannot edit order fulfilment status.

## Important routes

- `/` — marketplace
- `/login`, `/register` — authentication
- `/account` — customer profile
- `/seller/register` or `/register?account=seller` — seller account registration
- `/seller/apply` — seller verification application
- `/seller/dashboard` — seller workspace
- `/sell` — submit a product listing
- `/cart` — cart and delivery checkout
- `/orders` — order history and tracking
- `/orders/[id]/receipt` — printable order receipt / save as PDF
- `/favorites` — wishlist
- `/admin` — admin control centre
- `/admin/reports` — admin-only CSV report export

## Database and security

The existing Supabase project is connected. Database migrations were applied to add:
- Admin-only seller and listing moderation RPCs.
- Admin-only account suspension/reactivation.
- Protected role and verification fields on profiles.
- Customer address book and order-tracking security policies.
- Non-recursive buyer/seller order access policies and separate anonymous approved-listing access.
- Seller applications no longer request identity document types or file uploads.
- Seller shipment and payment-collection actions.
- Atomic customer checkout for Cash on Delivery with stock checks and Indian PIN-code validation.
- Sequential seller fulfilment transitions: confirmed → packed/processing → shipped → out for delivery → delivered. Direct status jumps are rejected by the database.
- Read-only admin order reporting and seller-only order status changes.
- Role-aware access to order status history.

All privileged server actions re-check the signed-in role. The database functions also verify `auth.uid()` and enforce the relevant role/ownership before making changes.

## Discount pricing

Sellers enter the current selling price and (optionally) a higher original price. The storefront automatically calculates and displays the discount percentage and crossed-out original price.

## Payment notes

Only two payment choices are presented: Cash on Delivery and Online Payment. Cash on Delivery is active. Online Payment is shown but remains disabled until the Razorpay checkout flow and required secrets are configured and tested end to end; the database rejects attempts to place an unpaid online order. Sellers add carrier/tracking details, move orders through each fulfilment step, mark delivery complete, then confirm COD collection only after receiving payment.

## Build checks

Run:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

The project package build was not run in the authoring environment because dependency installation from the npm registry was unavailable. Run the checks locally after `npm ci`.


## Payments and delivery address autocomplete

See [RAZORPAY_GOOGLE_PLACES_SETUP.md](./RAZORPAY_GOOGLE_PLACES_SETUP.md) for Razorpay test-mode setup, secure server-side payment verification, webhook configuration, Google Places API setup, and required environment variables.
