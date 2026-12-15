# MINDORA launch checklist

## Cloudflare Pages
1. Connect GitHub repository `boskerradiance-Paul/mindora-store` to Cloudflare Pages.
2. Production branch: `main`; framework preset: None; build command: leave blank; output directory: `/`.
3. Ensure Pages Functions are enabled (the `functions/` directory is deployed automatically).
4. Add these production environment variables as **secrets** in Pages settings: `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Add `SUPABASE_URL=https://uksywoxqjiynobeuyeqz.supabase.co` as a variable.
5. Never put either secret in `config.js`, GitHub, or browser code.

## Supabase (one-time SQL)
1. Open SQL Editor in project `uksywoxqjiynobeuyeqz` and run `supabase/production-schema.sql`.
2. Create the admin user with email magic-link sign-in at `/admin.html`, then run the commented bootstrap INSERT with your exact admin email.
3. In Authentication > URL Configuration, add your deployed Pages domain to Site URL and Redirect URLs.
4. Keep `product-files` private. Upload digital files there and store the object path relative to the bucket in products.file_path (for example, `ebooks/example.pdf`, not prefixed with `product-files/`).
5. For admin file uploads, use the Supabase dashboard Storage UI until the authenticated upload screen is added.

## Paystack
Set the secret key only in Cloudflare Pages environment secrets. Checkout is initiated by `POST /api/checkout` with `{productId,email,currency}`; verification is server-side at `POST /api/verify-payment`. Configure the Paystack webhook URL as `https://YOUR-PAGES-DOMAIN/api/paystack-webhook`. Configure test mode first, then run successful, declined, mismatched amount/currency, duplicate-reference and retry tests before switching to live mode.

## Important launch checks
- Add the exact Pages URL to Supabase Auth redirect allow-list.
- Add privacy policy, terms, refund policy, contact/support details and product licence terms.
- Replace preview catalogue content with real products and real cover images.
- Configure a real transactional email sender in Supabase Auth for reliable delivery.
- Verify the order/payment schema and signed download flow with a low-value test product.
- The payment endpoints in this repository are implementation scaffolding and must be tested against the live project and Paystack test credentials before accepting real money.
