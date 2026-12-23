# Requirements: sevenpetals.shop on AWS Amplify (Gen 3)

## Introduction

Rebuild sevenpetals.shop, a small Singapore florist storefront, on the new AWS Amplify (Gen 3) Basic plan in the Asia Pacific (Sydney) Region, `ap-southeast-2`. Customers browse a product catalog stored in the Amplify PostgreSQL database, add bouquets to a browser-side cart, and submit an order that is emailed to the shop owner through Amazon SES. The order form is protected by Cloudflare Turnstile. No orders and no customer accounts are stored. Only the owner signs in, to manage the catalog.

Region choice: the new Amplify has no backend or server-side rendering in Singapore (`ap-southeast-1`). Sydney keeps the Basic plan at $0. Customers still get cached pages from a nearby CDN edge location; only order submissions and page refreshes run in Sydney.

Target cost: about US$0.55 per month (Amplify Basic $0, Route 53 ~$0.50 only if DNS moves to Route 53, SES ~$0.02, S3 photos a few cents).

Assumptions: under 2,000 visits a month, no seasonal spike, about 100 orders a month.

## Requirements

### Requirement 1: Browse the catalog

**User story:** As a customer, I want to browse the bouquets with photos and prices, so that I can choose what to order.

Acceptance criteria:
1. WHEN a customer opens the home or catalog page THE SYSTEM SHALL list all products where `active = true`, ordered by `display_order`.
2. WHEN a customer opens a product page THE SYSTEM SHALL show the name, description, price in SGD and photo.
3. THE SYSTEM SHALL serve catalog pages from cache and refresh them at most once an hour.
4. WHEN the owner saves a product change THE SYSTEM SHALL refresh the affected catalog pages immediately.
5. THE SYSTEM SHALL NOT show products where `active = false`.

### Requirement 2: Shopping cart

**User story:** As a customer, I want to add bouquets to a cart, so that I can order several items at once.

Acceptance criteria:
1. WHEN a customer adds a product THE SYSTEM SHALL store the cart in the browser only (for example localStorage).
2. THE SYSTEM SHALL let the customer change quantities and remove items.
3. THE SYSTEM SHALL keep the cart across page reloads on the same device.
4. THE SYSTEM SHALL NOT store cart contents on AWS.

### Requirement 3: Submit an order

**User story:** As a customer, I want to submit my order with delivery details, so that the florist can fulfil it.

Acceptance criteria:
1. THE order form SHALL collect: name, phone, email, delivery date, delivery address, gift message (optional) and the cart contents.
2. WHEN the customer submits THE SYSTEM SHALL send the form to `/api/order`.
3. WHEN `/api/order` receives an order THE SYSTEM SHALL recalculate every line price and the total from the database, ignoring any prices sent by the browser.
4. IF a product in the order is missing or inactive THEN THE SYSTEM SHALL reject the order with a clear message.
5. WHEN the order is valid THE SYSTEM SHALL email it to `ORDER_TO_EMAIL` through Amazon SES, with the customer's email as Reply-To.
6. WHEN the email is sent THE SYSTEM SHALL show a confirmation page with the order summary and clear the cart.
7. IF SES fails THEN THE SYSTEM SHALL show an error asking the customer to retry or contact the shop, and SHALL NOT clear the cart.
8. THE SYSTEM SHALL NOT store orders in the database.

### Requirement 4: Bot protection

**User story:** As the owner, I want bots blocked from the order form, so that my inbox isn't flooded with spam.

Acceptance criteria:
1. THE order form SHALL include a Cloudflare Turnstile widget (Managed mode) and a hidden honeypot field.
2. WHEN `/api/order` receives a request THE SYSTEM SHALL validate the Turnstile token server-side with Cloudflare Siteverify, using `TURNSTILE_SECRET_KEY`.
3. IF validation fails, the token is missing, or the returned hostname is not one of the environment's allowed hostnames (`sevenpetals.shop` in production) THEN THE SYSTEM SHALL reject the order with HTTP 400.
4. IF the honeypot field is filled THEN THE SYSTEM SHALL reject the order silently.
5. WHEN a token has expired (older than 5 minutes) THE SYSTEM SHALL reset the widget so the customer can resubmit.
6. THE Turnstile secret key SHALL exist only in server code, never in browser code.

### Requirement 5: Catalog admin

**User story:** As the owner, I want to add, edit and hide bouquets myself, so that I can update the catalog every season without a developer.

Acceptance criteria:
1. THE SYSTEM SHALL provide an `/admin` area that requires sign-in.
2. THE SYSTEM SHALL allow only the owner's account; public sign-up SHALL be disabled.
3. WHEN signed in THE owner SHALL be able to create, edit, hide/unhide and reorder products.
4. WHEN the owner uploads a photo THE SYSTEM SHALL store it in Amazon S3 and save its link on the product.
5. Database row-level security SHALL allow anyone to read active products and only the owner to write.

### Requirement 6: Cost and operations

Acceptance criteria:
1. THE SYSTEM SHALL run on the Amplify Basic plan. (Basic can't turn on overage.)
2. THE SYSTEM SHALL deploy on every push to the connected Git repository.
3. THE SYSTEM SHALL use the custom domain `sevenpetals.shop` with HTTPS.
4. THE owner SHALL be able to export the products table (Basic has no point-in-time recovery).
5. THE app, its server code and its backend SHALL run in `ap-southeast-2` (Sydney).

## Open questions

- **SES access.** The S3 photo bucket works in the default `scoped` permission mode through Amplify's first-party S3 integration. Sending through the SES API needs the environment in `full` mode with `ses:SendEmail` on its role, and the default role has `PowerUserAccess`. Choose: (a) SES API, `full` mode, and an own least-privilege role; or (b) SES SMTP credentials stored with `--secret`, keeping `scoped` mode.
- **Backend pause.** On Basic, Amplify pauses a backend that hasn't been used for 7 days, and a request doesn't wake it; only `aws amplifygen3 backend resume` does. While paused, orders fail and catalog pages stop refreshing. Choose: a scheduled keep-alive request, manual resume with an alert, or the Pro plan ($20/month).
- **Public photo delivery.** The bucket stays private, but customers and `next/image` must read the photos. Decide how before Task 7.3.
- Whether DNS moves to Route 53 or stays with the current registrar.
- Real build and ISR compute use against Basic's 5 vCPU-hours, which also cover builds (check the usage page after month one).
