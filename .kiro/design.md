# Design: sevenpetals.shop on AWS Amplify (Gen 3)

## Overview

Next.js app (App Router, Next.js 16.2 or later) hosted on Amplify Gen 3, Basic plan, in `ap-southeast-2` (Sydney). The catalog lives in the Amplify PostgreSQL backend in the same Region. Pages are cached (ISR) so the database wakes only briefly each day. The cart lives in the browser. One route handler validates Turnstile, re-prices from the database and sends the order email through SES.

```
Browser ──► Amplify CDN ──► cached catalog pages (ISR, revalidate 3600s)
   │                              │ (on refresh only)
   │                              ▼
   │                       Amplify PostgreSQL (products), ap-southeast-2
   │
   ├─ cart: localStorage
   │
   └─ POST /api/order ──► Cloudflare Siteverify (Turnstile)
       (server code,   ──► PostgreSQL (re-price)
        ap-southeast-2) ──► Amazon SES (ap-southeast-1) ──► owner inbox

Owner ──► /admin (Amplify auth, sign-up off) ──► products CRUD + S3 photo upload (bucket in ap-southeast-2)
```

## Prerequisites

- AWS CLI v2, latest version, with the `aws amplifygen3` subcommand (`aws amplifygen3 help`).
- Node.js 24 or later.
- Finch (or Docker) running, for the local backend (`aws amplifygen3 local run`).
- AWS CLI region `ap-southeast-2` for every `aws amplifygen3` command.

## Components

### Data model: `products`

| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| slug | text, unique | URL |
| name | text | |
| description | text | |
| price_sgd | numeric(10,2) | |
| photo_url | text | S3 object URL |
| active | boolean, default true | hide without deleting |
| display_order | int | |
| updated_at | timestamptz | |

Row-level security (migration `migrations/20261223025155_create_products.sql`):
- `select`: anyone (`anon`, `authenticated`) where `active = true`; owners see every row.
- `insert/update/delete`: owners only.
- Owners are listed in `private.admins` (not served by the data API) and checked by the `security definer` function `private.is_admin()`. Add the owner per environment after creating the user (see the migration's header comment).
- `updated_at` is set by a trigger on update.
- Test: `scripts/test-products-rls.sh` against the local backend (signed out, signed-in non-owner, owner, sign-up refused).

Seed data: `seed.sql` holds the 62 products from the Wix shop, in shop order (`display_order` 10, 20, …), out-of-stock items inactive. It skips existing slugs, so re-running keeps the owner's edits. Apply with `aws amplifygen3 local backend seed` or `aws amplifygen3 backend seed --env <env>`. Descriptions are empty where Wix had none. `photo_url` points at `static.wixstatic.com` until the photos move to S3 (Task 7.3).

Local development uses Finch: `"containerRuntime": "finch"` in `amplify.local.json`, or `AWS_AMPLIFY_CONTAINER_RUNTIME=finch` for cloud commands that run containers, such as `backend seed`. To start `aws amplifygen3 local run` from a script or agent, detach it fully (`nohup ... < /dev/null & disown`); otherwise its Finch check can fail or the dev server stops when the calling shell exits.

### Catalog pages
- `/` and `/products/[slug]`, server components reading `products` through `lib/catalog.ts` (publishable key, `anon` role, `active = true`).
- Classic ISR with Cache Components off (`cacheComponents: false` in `next.config.ts`): each page exports `revalidate = 3600`, and the data reads use `unstable_cache` with tags `products` and `product:<slug>` and a 1-hour revalidate.
- Why not Cache Components: with `'use cache'` + `cacheLife` + `cacheTag`, the home page refreshed after `aws amplifygen3 cache revalidate --tag products`, but the product pages kept serving the build-time partial prerender (`x-nextjs-postponed: 1`) even after `cache purge`, on adapter `@aws-amplifygen3/adapter-nextjs` 1.1.1 and Next.js 16.5.3 (tested on preview, Dec 2026).
- `generateStaticParams` prerenders every active product at build. A product added later renders on its first visit. Missing or hidden products return 404 (`notFound()`).
- Admin save (Task 7.4) calls `revalidateTag('products', 'max')` (or `revalidatePath`) from a server action. Verified on preview: after a price change in the database, `aws amplifygen3 cache revalidate --tag products` updated both the home page and the product page within about 10 seconds.
- Response headers: `cache-control: s-maxage=3600, stale-while-revalidate=31532400`, so a stale copy keeps being served while it refreshes, including when the database is asleep.
- Photos via `next/image` (`fill`, `sizes`). Bucket photos (`/photos/...`) are passed with `unoptimized` (`isBucketPhoto` in `lib/photo-rules.ts`): Amplify's image service (`x-amplify-optimized`) loads only static files and allowed remote hosts, and answered 403 "Error loading source image" for a server-route source on preview; the adapter does not pass `localPatterns` to it. The stored photos are already WebP, at most 1600 px (about 128 KB). `images.localPatterns` is empty, so `/_next/image` refuses local paths; `remotePatterns` still allows `https://static.wixstatic.com/media/**` until every environment's products point at `/photos`.

### Photo storage
- Private bucket `372377820193-online-shop` (ap-southeast-2, temporary, tagged `cleanup=remove-after-test`): Block Public Access on, SSE-S3, versioning, object ownership enforced, bucket policy denying non-TLS access (`infra/s3/photo-bucket-policy.json`). Anonymous access: 403.
- Public photo route `GET /photos/products/<slug>-<hash>.<ext>` (`app/photos/[...key]/route.ts`) reads the object with the execution role. Only keys matching `PHOTO_KEY` are read; content type comes from the key; `cache-control: public, max-age=31536000, immutable` (keys change when the photo changes), `x-content-type-options: nosniff`, `content-security-policy: default-src 'none'; sandbox`. Missing: 404. Chosen over presigned GET links because cached pages would outlive the links.
- Repo backup: `photos/products/` (62 WebP copies of the Wix photos, longest side 1600 px, about 128 KB each) and `photos/manifest.json`. `scripts/photos-sync.sh push` uploads the repo copy to a bucket (new environments, restores); `pull` copies the bucket into the repo (back up owner uploads, then commit). `scripts/import-wix-photos.mjs` did the one-off import. `scripts/photo-urls.sql` points products that still use the Wix link at `/photos/...`; `seed.sql` now uses the `/photos/...` links.
- Role: `ProductPhotos` statement, `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::372377820193-online-shop/products/*` (no list, no delete).

### Site pages
- Text copied from the Wix site on 2026-12-23 into `lib/site-content.ts` (edit there): home welcome and About, About Us, Contact, Testimonials (5), FAQ (4 questions), Store Policies. Instagram `https://www.instagram.com/seven_petals.sg`; location "363 East Coast Road, Infini at East Coast, Singapore".
- Pages: `/` (welcome with photo, bouquets, About, one testimonial, contact), `/about-us`, `/contact` (Contact & support), `/testimonials`, `/faq`, `/store-policies`. Header navigation and a footer with contact details, Instagram and help links on every page.
- Not copied: the Wix contact and feedback forms (the site stores no messages; email, phone and Instagram instead), the Wix Support template (account log-in, uploads), and Wix stock photos. The shop's own photos are in `public/site/` (static, optimised by the image service; `localPatterns` allows `/site/**` only).
- Old Wix addresses redirect permanently: `/shop`, `/new-collection` → `/`; `/product-page/:slug` → `/products/:slug`; `/cart-page` → `/cart`; `/support` → `/contact`; `/about` → `/about-us`.

### Categories and browsing
- `products.category` (migration `20261223083617_product_categories.sql`, check constraint) with the six slugs in `lib/categories.ts`: Bouquets (29), Valentine's Day (5 active), Christmas & seasonal (8), Boxes & arrangements (4), Condolences (7), Gift bags & add-ons (8). The owner picks the category in `/admin`; the CSV export includes it; `seed.sql` carries it.
- Home: category buttons (one sideways-scrolling row on a phone) and up to 4 products per category with "See all N". `/collections/<slug>` lists one category (unknown slugs 404). Product pages link back to their category. Grid is 2 columns on a phone.
- Grid photos: each bucket photo has a 600 px copy `<photo>.w600.webp` (about 30 KB, against about 136 KB for the full photo), used by the grid, the cart and the admin list (`thumbUrl`). Uploads make both sizes in the browser; the server checks the copy is WebP and at most 1 MB. A missing copy falls back to the full photo in the photo route. `scripts/make-photo-thumbs.mjs` made the copies for the imported photos; they are in the bucket and in `photos/products/`. First view of the home page on a phone: 9 images, about 210 KB.
- Phone header: brand and Cart on one row, page links in one sideways-scrolling row. The footer has the Help links and the copyright line only; contact details are on the home page and `/contact`.

### Privacy notice (PDPA)
- `/store-policies#privacy` (text in `lib/site-content.ts`, `privacy`): what is collected, why, consent and withdrawal, how the website handles details (not stored; cart in the browser; no accounts; logs without customer details, hosting logs may hold IP addresses), service providers and overseas transfer (AWS Sydney and Singapore, Microsoft, Cloudflare), retention, access and correction within 30 days, protection and breach notification, Data Protection Officer contact (shop email and phone). The checkout form shows a short notice with a link before the order is placed. The Wix lines about promotions and members were removed.
- Keep the notice in step with the code when data handling changes.

### Cart
- Browser store in `lib/cart.ts` (`useSyncExternalStore` over localStorage key `sevenpetals.cart.v1`), used by `useCart()` in client components. This replaces the planned React context: one store, no provider, and other tabs stay in sync through the `storage` event.
- Stores `{ productId, qty }` only; display data comes from the page. `/cart` is a cached server page that passes the active catalog to `CartView`, which joins it with the stored items.
- Rules in `lib/cart-core.ts` (no React, unit-tested in `tests/cart-core.test.ts`): quantities 1–20 (same as the order route), at most 50 lines, malformed or tampered storage is dropped, duplicates are merged.
- A cart item whose product is no longer listed shows as unavailable, is left out of the subtotal, and blocks checkout until removed.
- The subtotal is a guide only ("Prices are confirmed when you place your order"); the order route re-prices from the database.
- Header badge (`CartBadge`) and "Add to cart" on product pages (`AddToCart`). Both render nothing cart-specific on the server and fill in after hydration, so there are no hydration mismatches.
- Prices are shown as `S$1,234.50` (`lib/format.ts`).
- Tests: `npm test` (unit), `scripts/test-cart-e2e.sh [base-url]` (browser, Playwright CLI). Verified locally and on preview: cart changes make no network requests (Requirement 2.4).

### Checkout form `/checkout`
- Fields from Requirement 3.1, plus hidden honeypot `company` field (off-screen, `tabindex=-1`, `aria-hidden`; not `display:none`, so simple bots still fill it).
- Turnstile widget (Managed mode is set on the widget in Cloudflare), site key from `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, explicit render (`components/Turnstile.tsx`). `refresh-expired: auto` renews a token before its 5 minutes run out; the expired callback clears the stored token so an expired one is never sent (Requirement 4.5). After every submit attempt the form resets the widget, because each token can be checked only once.
- Sends JSON `{ customer, items: [{productId, qty}], turnstileToken, company }`.
- Shared rules in `lib/order-schema.ts` (zod 4), used by the form now and by the order route in Task 6:
  - name 2–100 characters; email valid, at most 254; phone: Singapore (8 digits, optional +65) or international (+, 8–15 digits);
  - delivery date from today to one year ahead, in Singapore time (`Asia/Singapore`);
  - address 10–500 characters and must contain a 6-digit postal code; gift message optional, at most 300;
  - items 1–50 lines, `productId` a UUID, qty 1–20, no duplicates; unknown keys (such as a price) are rejected.
- Response contract (`OrderResponse`): `{ ok: true, summary }` or `{ ok: false, error, message, fieldErrors? }` with `error` one of `invalid_input`, `bot_check_failed`, `product_unavailable`, `send_failed`, `server_error`. The form shows `message`, marks `fieldErrors`, keeps the cart and the typed values on any failure, and clears the cart only on success (Requirements 3.6, 3.7).
- On success the form shows the confirmation (name, delivery date, lines, total) in place (Task 6.4 UI).
- Empty cart, or a cart with unavailable items, shows a message instead of the form. A missing site key shows "Checkout is not available" instead of an unprotected form.

### Order route `app/api/order/route.ts`
Public endpoint for anonymous shoppers, so no sign-in; protected by Turnstile, the honeypot, strict input rules and server-side prices. The route reads at most 16 KB of JSON (415 for another content type, 413 if larger) and wires the real dependencies into `handleOrder` (`lib/order-service.ts`), which unit tests drive with fakes.
1. Honeypot (`company`, filled from the form field `sp_extra`) non-empty: answer 200 like a success, send nothing (Requirement 4.4).
2. Turnstile (`lib/turnstile-verify.ts`): Siteverify with `secret`, `response`, `remoteip`; 10 s timeout. Reject (400 `bot_check_failed`) unless `success`, `hostname` in `TURNSTILE_ALLOWED_HOSTNAMES`, and `action` = `order` when present. Cloudflare unreachable or a bad secret: 503. Results from Cloudflare test secrets (`metadata.result_with_testing_key`) are refused unless `TURNSTILE_ALLOW_TEST_KEYS=true` (preview and local only), because a test secret accepts any token.
3. Input: the shared zod rules (400 `invalid_input` with `fieldErrors`).
4. Products: loaded by id with the publishable key (`anon`, active only); missing or hidden: 409 `product_unavailable`; lookup error: 503.
5. Prices and total computed from the database in cents.
6. Email (`lib/order-email.ts`, `lib/order-mailer.ts`): SES v2 `SendEmail` (failures log the AWS reason with email addresses replaced), region `SES_REGION` (default `ap-southeast-1`), From `ORDER_FROM_EMAIL`, To `ORDER_TO_EMAIL`, Reply-To the customer. Subject, text and HTML; customer text is HTML-escaped and kept out of the subject's line breaks. Failure: 502 `send_failed`. `ORDER_EMAIL_MODE=dry-run` logs instead of sending (preview until SES is verified; never in production).
7. Success: 200 `{ ok: true, summary }` with an order reference `SP-YYMMDD-XXXX` (Singapore date, 4 unambiguous characters).
- All responses `cache-control: no-store`. Logs are JSON events (`order_sent`, `order_turnstile_failed`, …) with the reference and reason only, never customer details. Nothing is stored (Requirement 3.8).

Credentials: server code runs under the environment's execution role; the SES client uses the default Node.js provider chain. No keys in code or environment variables.

### Admin `/admin`
- Amplify auth with `"emailAndPassword": { "enabled": true, "disableSignUp": true }` in `amplify.jsonc`. The owner account is created per environment with `aws amplifygen3 backend user create --env <env> --email <owner> --email-verified` and added to `private.admins` (see the products migration header).
- Sign-in: `/admin/sign-in`, browser backend client (`lib/backend-browser.ts`) with `sessionStore: 'cookie'` and `storageKey: 'sevenpetals-admin'`, so the session is a first-party cookie on the shop's host. The backend URL and publishable key reach the browser through `env` in `next.config.ts` (both public).
- Owner check (`lib/admin-auth.ts`, `server-only`): `createServerAuth` reads the session from the request cookies, then `rpc('is_owner')` (migration `20261223055737_owner_check.sql`, `security definer` over `private.is_admin()`, execute granted to `authenticated` only). Every admin page, every server action and `/admin/export` call it; pages redirect to sign-in (`?reason=not_owner` for a signed-in non-owner), actions refuse, the export returns 401. All admin reads and writes run as the signed-in owner (`webTokenProvider`), so row-level security enforces owner-only writes a second time. Middleware is not used for access.
- Pages (all `force-dynamic`, `noindex`): product list with photo, price, Hide/Show, ↑/↓ reorder (renumbers `display_order` in steps of 10), Edit; Add product; Edit product (name, price in S$, description, web address, Show on the shop); Download CSV; Sign out. No delete: hiding keeps order history in emails meaningful and is reversible.
- Server actions (`app/admin/actions.ts`): `saveProduct` (zod rules in `lib/product-schema.ts`; web address from the name when empty; duplicate web address refused before saving, and on the data API's `WRITE_CONFLICT`), `setActive`, `moveProduct`. After a change: `revalidateTag('products', { expire: 0 })` and `revalidateTag('product:<slug>', { expire: 0 })` for the old and new web address. Verified on preview: a price change and a reorder show on the shop on the next page view.
- CSV export `/admin/export`: all columns, UTF-8 with BOM for Excel, cells starting with `= + - @` prefixed with `'` (formula injection).
- Photo upload (Task 7.3): the edit page has a photo form. The server action `uploadPhoto` checks the owner, accepts JPEG, PNG or WebP up to 4 MB (checked by the file's first bytes, not its name). The browser first shrinks the photo to at most 1600 px and re-encodes it as WebP (JPEG where WebP encoding is unavailable), so stored photos stay small, stores it as `products/<slug>-<sha256 10 hex>.<ext>` with `PutObject`, links `photo_url = /photos/<key>` and refreshes the catalog. Server-side upload instead of the planned presigned PUT: no bucket CORS needed, and the server validates the content. `experimental.serverActions.bodySizeLimit` is `5mb`.
- Tests: `tests/product-schema.test.ts`; browser `scripts/test-e2e.sh admin <url>` with `E2E_OWNER_EMAIL`, `E2E_OTHER_EMAIL`, `E2E_OWNER_PASSWORD` (an owner and a non-owner with the same password, test backends only). It signs in as both, edits and restores a price, hides and shows, moves and restores, adds a hidden test product and downloads the CSV; delete the test product and accounts afterwards.

## Configuration

| Name | Where | Secret |
|---|---|---|
| `ORDER_TO_EMAIL` | `aws amplifygen3 var set ORDER_TO_EMAIL` | no |
| `TURNSTILE_SECRET_KEY` | `aws amplifygen3 var set TURNSTILE_SECRET_KEY --secret` | yes |
| `TURNSTILE_ALLOWED_HOSTNAMES` | `aws amplifygen3 var set`, per environment | no |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | `aws amplifygen3 var set` (needed at build time). Preview: Cloudflare test key `1x00000000000000000000AA` (always passes). Local: `.env.local` (gitignored), same test key. | no |
| `PHOTO_BUCKET`, `PHOTO_BUCKET_REGION` | `aws amplifygen3 var set` (preview: `372377820193-online-shop`, `ap-southeast-2`). The S3 integration is not used: in `full` mode it adds nothing the role doesn't grant. | no |
| `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | set by Amplify in every deployment | no |

## Permissions

Each environment has an execution role. In the default `scoped` mode, Amplify limits server code at runtime to what the environment's integrations need, plus backend access, CloudWatch Logs and cache refresh ([Permissions for your app](https://docs.aws.amazon.com/amplify/latest/userguide/add-IAM-roles.html)). Sending through the SES API needs `full` mode, so each environment uses its own least-privilege role instead of the Amplify-created one (which has `PowerUserAccess`).

- **Decision (option A):** SES API, `full` mode, own role per environment. Preview: `sevenpetals-preview-app-role` (created by the user, 2026-12-23), policy files in `infra/iam/preview-trust.json` and `infra/iam/preview-permissions.json`, IAM Access Analyzer: no findings. Statements:
  - `amplifygen3:Connect` on the preview branches and `signin:CreateOAuth2Token` (required for a custom role with a backend);
  - `amplifygen3:StartCacheRevalidation`, `amplifygen3:ResetCache` on preview deployments (on-demand ISR, Task 7.4);
  - CloudWatch Logs write on `/aws/amplifygen3/sevenpetals/*`, `logs:DescribeLogGroups`;
  - `ses:SendEmail` only, with `ses:FromAddress` = `orders@sevenpetals.shop` and `ses:Recipients` = the environment's `ORDER_TO_EMAIL` (preview: test recipient fmulyadi76@gmail.com; production: seven_petals@outlook.com). Resources: the domain identity `sevenpetals.shop` and, while the account is in the SES sandbox, the recipient's email identity too: SES checks `ses:SendEmail` on both, and the first real send failed with AccessDenied on `identity/<recipient>` until it was added. `SendRawEmail` and `SendTemplatedEmail` (also listed for this operation) are not needed: confirmed by a real send on 2026-12-23 (order SP-261223-4333, delivered, no bounce).
- Verified on preview: deployment, migrations, build, database reads, Turnstile, logs and the order route work under this role (session policy `Allow *` in full mode, so the role alone limits the app).
- **S3 photos:** `ProductPhotos` statement added to `infra/iam/preview-permissions.json` (Access Analyzer: no findings); applied by the user.
- **Production:** create a separate role the same way (trust `aws:SourceArn` …`/environment/production`, branches and deployments of production), before production is switched to full mode.

## External setup
- **SES (ap-southeast-1, test account, created 2026-12-23):** domain identity `sevenpetals.shop` with Easy DKIM (RSA 2048) and email identity `fmulyadi76@gmail.com` (preview test recipient), both tagged `cleanup=remove-after-test`. The account is in the SES sandbox (verified recipients only, 200 emails a day), which is enough for orders that go only to the shop's own inbox; in production, verify `seven_petals@outlook.com` too, or request production access. DKIM records for Wix DNS (host names relative to `sevenpetals.shop`):
  | Host | Type | Value |
  |---|---|---|
  | `mtptxbyueqsw7ru7kcsjbcfjrizp4nz7._domainkey` | CNAME | `mtptxbyueqsw7ru7kcsjbcfjrizp4nz7.dkim.amazonses.com` |
  | `vcvn2ul52y2b46bhjegsmiz7ixnuoy73._domainkey` | CNAME | `vcvn2ul52y2b46bhjegsmiz7ixnuoy73.dkim.amazonses.com` |
  | `2zc72awujozf7qkz4imtmqpldhtreh5v._domainkey` | CNAME | `2zc72awujozf7qkz4imtmqpldhtreh5v.dkim.amazonses.com` |
  No custom MAIL FROM domain: DMARC passes through the aligned DKIM signature, and the domain's SPF (Microsoft 365, `-all`) stays as it is. The domain has no DMARC record; an optional `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:seven_petals@outlook.com` would add reports without changing delivery.
- **Cloudflare:** free account, Turnstile widget "Seven Petals order form" (Managed), hostnames `sevenpetals.shop` (covers `www.` and other subdomains) and `preview-llpg--sevenpetals.amplify.app`; never `amplify.app`, which would let any Amplify app use the widget. Keys: kept by the user in `.secrets/cloudflare` (gitignored, mode 600; line 1 site key, line 2 secret). Preview: real site key, secret set with `--secret` straight from the file, `TURNSTILE_ALLOWED_HOSTNAMES=preview-llpg--sevenpetals.amplify.app`, `TURNSTILE_ALLOW_TEST_KEYS` removed. Local development keeps the Cloudflare test keys in `.env.local`. Real Turnstile treats automated browsers as bots, so the checkout browser test's submit step runs locally only; the preview check is a manual order.
- **Current DNS and email (checked Dec 2026):** the live site runs on Wix, and the domain uses Wix nameservers (`ns8`/`ns9.wixdns.net`). `sevenpetals.shop` redirects to `www.sevenpetals.shop`. Email runs on Microsoft 365: MX `sevenpetals-shop.mail.protection.outlook.com`, SPF `v=spf1 include:spf.protection.outlook.com -all`, and an `MS=` verification TXT record. Any DNS move (Task 9.3) must copy these records first. SES DKIM CNAMEs go in whichever DNS serves the domain. Pick apex or `www` as the canonical host, redirect the other, and list both in `TURNSTILE_ALLOWED_HOSTNAMES` for production.

## Operations
- **Backend pause:** on Basic, a backend unused for 7 days is paused, and requests don't wake it. Resume with `aws amplifygen3 backend resume`. *Open decision:* keep-alive request, manual resume with an alert, or Pro plan.
- **Compute allowance:** Basic's 5 vCPU-hours cover builds and server code together. Frequent pushes use it fastest.

## Error handling
- Turnstile fail → 400, widget reset.
- Expired token → reset widget, keep form data.
- SES fail → 502, keep cart, show retry/contact message.
- Log failures without secrets or customer PII.

## Testing
- Unit (`npm test`, Vitest): cart rules, price format, order input rules (`tests/order-schema.test.ts`); to add in Task 6.5: price recalculation, honeypot, Turnstile handling.
- Browser (`scripts/test-e2e.sh <cart|checkout> [base-url]`, Playwright CLI): cart flow, checkout form fields, validation, honeypot, Turnstile token and reset, request shape.
- Integration: Turnstile test keys (always-pass and always-fail). Check which hostname Siteverify returns with test keys and allow it in preview only.
- SES: send to the owner's verified address from a preview environment.
- Check the Amplify usage page after the first month.

## References
- [Amplify pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)
- [Quotas, including Regions with backends](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html)
- [SSR supported features](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html)
- [Permissions for your app](https://docs.aws.amazon.com/amplify/latest/userguide/add-IAM-roles.html)
- [Amazon S3 integration](https://docs.aws.amazon.com/amplify/latest/userguide/integrations-amazon-s3.html)
- [Email and password auth](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-password.html)
- [Amplify backend (pausing)](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html)
- [Continuous deployment from Git](https://docs.aws.amazon.com/amplify/latest/userguide/continuous-deployment.html)
- [Custom domains](https://docs.aws.amazon.com/amplify/latest/userguide/custom-domains.html)
- [Add server code to your app](https://docs.aws.amazon.com/amplify/latest/userguide/backend-server-code.html)
- [Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Amazon SES pricing](https://aws.amazon.com/ses/pricing/)

## Local development notes
- `~/.aws/credentials` on this Mac has a stale `[default]` access key that the AWS SDK for JavaScript prefers over the SSO `[default]` in `~/.aws/config` (S3 answers `InvalidAccessKeyId`). Start the local stack with exported SSO credentials: `nohup sh -c 'eval "$(aws configure export-credentials --profile default --format env)"; unset AWS_PROFILE; exec aws amplifygen3 local run' … < /dev/null & disown`.
- The dev server keeps `unstable_cache` data in `.next/dev/cache/fetch-cache` across restarts; delete it after changing data directly in the database.
