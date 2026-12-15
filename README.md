# MINDORA

A digital-resource marketplace foundation for ebooks, learning resources, business tools and personal development products.

## Current status

The repository contains an initial responsive storefront:
- Premium blue-and-white responsive landing page
- Category navigation and client-side catalogue search/filtering
- Sample catalogue cards for visual preview
- Supabase-ready public product and newsletter reads

The sample products are placeholders. No payment, customer account, order fulfilment or protected download flow is live yet.

## Stack

- Static storefront: HTML, CSS and JavaScript
- Backend: Supabase (Postgres, Auth, Storage and Edge Functions)
- Payments: Paystack (server-side verification and webhook)
- Hosting: Cloudflare Pages

## Configure Supabase

1. Create or open the MINDORA Supabase project.
2. Open **SQL Editor** in the Supabase dashboard.
3. Run `supabase/schema.sql`.
4. Create a private Storage bucket named `digital-products`. Do not make paid files publicly accessible.
5. Set the public project URL and anon key in `config.js`. The anon key is intended for browser use; never put the service-role key in frontend files.

## Configure Cloudflare Pages

Connect this GitHub repository to Cloudflare Pages.
- Production branch: `main`
- Build command: leave blank
- Build output directory: `/`
- Framework preset: None

The site can then be served on the free `*.pages.dev` subdomain.

## Payment and fulfilment security

Paystack secret keys must be stored only as Cloudflare/Supabase server-side secrets. A trusted server-side function must:
1. Create a pending order using prices read from the database.
2. Initialize Paystack checkout server-side.
3. Verify the transaction with Paystack and validate amount, currency and reference.
4. Process Paystack webhooks idempotently.
5. Mark the order paid only after verification.
6. Issue short-lived signed links for files in the private Storage bucket.

Never accept a browser redirect or client-side response as proof of payment. Never expose secret keys or private file URLs.

## Before launch

- Add real product records and upload files to private storage.
- Implement Supabase Auth and customer library.
- Implement Paystack initialization, verification and webhook.
- Implement protected downloads and order emails.
- Add admin authorization using server-verified roles.
- Test successful, failed, duplicate and tampered payment events.
- Add privacy policy, terms, refund policy and contact details.
