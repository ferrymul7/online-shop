# Implementation plan: sevenpetals.shop

- [ ] 1. Project setup
  - [x] 1.1 Update tools: AWS CLI with `aws amplifygen3`, Node.js 24, Finch running.
  - [x] 1.2 Create Next.js app (App Router, TypeScript, 16.2 or later); run `aws amplifygen3 local init --type fullstack --app sevenpetals`; commit.
  - [x] 1.3 Sign in to the chosen AWS account; first `aws amplifygen3 deploy --region ap-southeast-2` to preview; confirm Basic plan.
  - [ ] 1.4 *Deferred:* push to https://github.com/ferrymul7/online-shop is blocked by Code Defender on this laptop. Until then, deploy from the terminal with `aws amplifygen3 deploy --region ap-southeast-2`. Later: push, install the AWS Amplify GitHub App on `ferrymul7`, then `aws amplifygen3 app edit --app sevenpetals --git https://github.com/ferrymul7/online-shop --git-branch main --region ap-southeast-2`.
  - _Requirements: 6.1, 6.2, 6.5_

- [x] 2. Backend and data model
  - [x] 2.1 Add Amplify backend with PostgreSQL; create `products` table per design.
  - [x] 2.2 Add row-level security: anonymous read of active rows, owner-only write (owners in `private.admins`); public sign-up off. Tested locally and on preview.
  - [x] 2.3 Seed current bouquets from the live site (`seed.sql`, 62 products; seeded locally and on preview).
  - _Requirements: 1.1, 1.5, 5.5_

- [x] 3. Catalog pages
  - [x] 3.1 Home and product pages reading `products`. Cache Components failed the on-demand refresh test on preview, so the pages use the fallback: `cacheComponents: false`, `revalidate = 3600`, `unstable_cache` tags. On-demand refresh verified on preview.
  - [x] 3.1a Confirm the hourly refresh on preview (confirmed at 13:08: the first request returned the stale $122.00 and triggered a refresh; the next one showed $120.00): the database price of `maison-crimson-blush` was set back to 120 at 11:42 SGT on 2026-12-23 without revalidating; the page should show $120.00 after the first request past 12:42.
  - [x] 3.2 WebP photos via `next/image` (served as `image/webp` on preview).
  - _Requirements: 1.1–1.5_

- [x] 4. Cart
  - [x] 4.1 Cart store with localStorage (`lib/cart.ts`, `lib/cart-core.ts`); add, change qty, remove; unit tests.
  - [x] 4.2 Cart page and header badge; browser test `scripts/test-cart-e2e.sh` passes locally and on preview. Prices shown as S$.
  - _Requirements: 2.1–2.4_

- [x] 5. Checkout form
  - [x] 5.1 Form fields and client validation (shared zod rules in `lib/order-schema.ts`, unit-tested).
  - [x] 5.2 Turnstile widget and honeypot field; refresh on expiry and reset after each attempt. Browser test `scripts/test-e2e.sh checkout` passes locally and on preview (test site key).
  - _Requirements: 3.1, 4.1, 4.5_

- [x] 6. Order route `/api/order`
  - [x] 6.1 Honeypot check and Turnstile Siteverify with hostname and action checks; test-key results refused unless allowed.
  - [x] 6.2 Input validation (zod) and server-side re-pricing from the database.
  - [x] 6.3 SES SendEmail (ap-southeast-1) with Reply-To; HTML + text template. Real send verified on preview.
  - [x] 6.4 Confirmation page; clear cart on success only (verified on preview).
  - [x] 6.5 Unit tests: re-pricing, validation, honeypot, Turnstile fail (42 tests); browser test places an order on preview.
  - _Requirements: 3.2–3.8, 4.2–4.4, 4.6_

- [x] 7. Admin
  - [x] 7.1 Amplify auth with `disableSignUp: true`; owner check, sign-in and sign-out. Preview owner ferry_mulyadi@outlook.sg created and added to `private.admins`.
  - [x] 7.2 Products list and edit form; add, hide/unhide and reorder; owner check in every admin page, server action and the export. Browser test passes locally and on preview.
  - [x] 7.3 Photo delivery: private bucket + `/photos` route, photos served as stored; upload resized in the browser. 62 Wix photos in the bucket and backed up in `photos/`. Browser tests pass on preview (admin 22, checkout 23, cart 13).
  - [x] 7.4 On save, expire `products` and `product:<slug>` (`revalidateTag(..., { expire: 0 })`). Verified on preview: changes show on the next page view.
  - [x] 7.5 CSV export of products (`/admin/export`, owner only, formula-safe).
  - _Requirements: 1.4, 5.1–5.4, 6.4_

- [x] 8. Permissions and external setup (preview; production setup is part of Task 10)
  - [x] 8.1 Private photo bucket `372377820193-online-shop` (temporary, test account). No S3 integration: the role grants access in full mode. Production: create a bucket in the personal account and run `scripts/photos-sync.sh push`.
  - [x] 8.2 SES access: option A (API, `full` mode, own least-privilege role). Applied to preview; production role still to create.
  - [x] 8.3 Verify `sevenpetals.shop` in SES (DKIM verified 2026-12-23). Dry-run removed on preview; real order email delivered to the test recipient. Production: verify the owner inbox (or leave the sandbox) and allow its identity in the production role.
  - [x] 8.4 Turnstile widget "Seven Petals order form" (Managed), hostnames `sevenpetals.shop` and the preview hostname. Preview uses the real keys; test keys refused. Manual order on preview passed (email delivered).
  - [x] 8.5 Set `ORDER_TO_EMAIL` (preview: fmulyadi76@gmail.com; production: seven_petals@outlook.com).
  - _Requirements: 3.5, 4.2, 4.3, 4.6_

- [ ] 9. Go live
  - [ ] 9.1 Test end to end in a preview environment with Turnstile test keys.
  - [ ] 9.2 Decide and apply the backend-pause mitigation.
  - [ ] 9.3 Add custom domain `sevenpetals.shop`; decide Route 53 or current DNS.
  - [ ] 9.4 Switch DNS; check HTTPS.
  - [ ] 9.5 After month one, check Amplify usage (including builds) against Basic allowances.
  - _Requirements: 6.1, 6.3_

- [ ] 10. Move from the test account to the personal account
  - Test deployment: account 372377820193, ap-southeast-2, app `sevenpetals`, tagged `stage=test`, `cleanup=remove-after-test`.
  - [ ] 10.1 Deploy to the personal account (Tasks 1.3–9 there), then switch DNS. Checklist:
    - Replace the test account ID `372377820193` and bucket `372377820193-online-shop` in `infra/iam/preview-trust.json`, `infra/iam/preview-permissions.json`, `infra/s3/photo-bucket-policy.json` and the default in `scripts/photos-sync.sh` (or set `PHOTO_BUCKET`). Make a production role the same way (trust `…/environment/production`, production branches and deployments, recipient `seven_petals@outlook.com`).
    - App in ap-southeast-2: `aws amplifygen3 deploy --region ap-southeast-2`; the 3 migrations apply; seed with `aws amplifygen3 backend seed` (`seed.sql`); create the bucket like the test one and `scripts/photos-sync.sh push` (124 objects: 62 photos + 62 grid copies).
    - Environment variables per environment: `PHOTO_BUCKET`, `PHOTO_BUCKET_REGION`, `ORDER_FROM_EMAIL`, `ORDER_TO_EMAIL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (secret, from `.secrets/cloudflare`, not in the zip), `TURNSTILE_ALLOWED_HOSTNAMES`. Never set `TURNSTILE_ALLOW_TEST_KEYS` or `ORDER_EMAIL_MODE` in production.
    - SES in ap-southeast-1: new domain identity (new DKIM CNAMEs in Wix DNS; remove the test account's 3), verify the owner inbox or request production access.
    - Turnstile widget: add the new app's hostnames; owner account: `backend user create` and insert into `private.admins`.
    - Custom domain and DNS switch (Task 9.3/9.4); copy the Microsoft 365 MX, SPF and `MS=` records first.
  - [ ] 10.2 In 372377820193: run `scripts/photos-sync.sh pull` and commit, switch preview back or delete the app first, then delete SES identities `sevenpetals.shop` and `fmulyadi76@gmail.com` in ap-southeast-1, the 3 DKIM CNAMEs if the personal account creates new ones, IAM role `sevenpetals-preview-app-role` and empty and delete bucket `372377820193-online-shop` (all versions); `aws amplifygen3 app delete --app sevenpetals --region ap-southeast-2 --yes` (permanent; deletes both environments and the database), then delete any integrations (`aws amplifygen3 integration delete --name <name>`), the photo bucket, the SES identity and the Turnstile test hostname.
