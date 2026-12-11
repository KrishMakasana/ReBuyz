# Razorpay + Google Places setup for ReBuyz

## 1. Environment variables

Add these values to `.env.local` (never commit this file):

```env
# Existing Supabase settings remain as they are.
SUPABASE_SERVICE_ROLE_KEY=your_server_only_service_role_key
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_test_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_signing_secret
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_browser_key
```

`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are server-only. Never prefix them with `NEXT_PUBLIC_`, put them in client code, or share them in chat. The Google browser key is visible to the browser by design; restrict it by HTTP referrer and API.

## 2. Razorpay dashboard

1. Create or use a Razorpay account and generate **Test Mode** API keys first.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to `.env.local`.
3. Set automatic payment capture in the Razorpay Dashboard. ReBuyz confirms and fulfils an order only after the payment is reported as `captured`.
4. Add a webhook endpoint: `https://YOUR_PUBLIC_DOMAIN/api/payments/razorpay/webhook`.
5. Subscribe to `payment.captured` and copy the webhook signing secret into `RAZORPAY_WEBHOOK_SECRET`.
6. Test successful, failed and cancelled payments before switching to Live Mode keys.

For local testing, Razorpay webhooks need a public HTTPS tunnel pointing to port 3000. Do not expose the Supabase service-role key.

## 3. Google Places

1. In Google Cloud Console, select a project with billing enabled.
2. Enable **Maps JavaScript API** and **Places API (New)**.
3. Create a browser API key and restrict it to your development and production website referrers (for local development, include `http://localhost:3000/*`).
4. Under API restrictions, allow only Maps JavaScript API and Places API.
5. Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in `.env.local`.

The checkout address field will show India-focused address suggestions and fill the address, city, state, PIN code and coordinates. Manual entry remains available if the API key is not configured.

## 4. Database migration

The migration `supabase/migrations/20261031010000_razorpay_checkout_flow.sql` adds a secure pending-order RPC and a service-role-only payment confirmation RPC. It is already applied to the linked ReBuyz Supabase project for this integration. If setting up a different project, apply the migration before enabling Razorpay.

## 5. Product catalogue additions

Eleven catalogue entries were added to the six previously empty categories in the linked ReBuyz database: Appliances (2), Electronics (1), Fashion (2), Furniture (2), Mobiles (2), and Other Goods (2). Each has INR pricing, specifications, a description, and an illustrative product image URL. They were inserted as `pending_review` because the database moderation trigger correctly prevents unreviewed listings from being published automatically. Sign in as an admin and approve them under **Admin → Product listing moderation** before they appear in the public catalogue.

## 6. Start and verify

```bash
npm run dev
```

Check that:
- Checkout offers Razorpay only when the server keys and Supabase service-role key are present.
- A successful test payment appears as `Paid` and the order as `paid`/ready for seller fulfilment.
- A failed or dismissed payment does not reduce listing stock or clear the cart.
- Address autocomplete fills address components; manually entered addresses still work.

Do not switch to live payment keys until test transactions and webhook delivery have been verified.
