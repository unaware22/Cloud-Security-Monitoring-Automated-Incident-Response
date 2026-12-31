# Threat model: SerupAI (serupai.my.id) Studio Web Application
<!-- threat-model-format: 1 -->

## System
SerupAI (`serupai.my.id`) is a full-stack video production studio web application (React + Vite SPA frontend, Express + TypeScript API backend, atomic SQLite storage via `sql.js`) for ordering AI UGC Realistic, Motion Graphics, and Motion Control videos with 24-hour turnaround, user accounts (register/login), Xendit Invoice payment integration, and verified buyer star reviews restricted strictly to logged-in users who own a paid order. It is operated as a single-tenant storefront exposed to the public internet (assumed).

## Principals
- P1 Anonymous internet visitor: any unauthenticated browser or HTTP client. Controls: HTTP headers, request paths, query params, JSON bodies, register/login credentials. Trusted for: browsing catalog/reviews and registering/authenticating only.
- P2 Authenticated user: a logged-in customer holding an `HttpOnly` `serupai_session` cookie and session-bound `X-CSRF-Token`. Controls: own order creation, viewing own orders, submitting at most one verified review per paid order they own. Trusted for: actions strictly scoped to `req.authUser.id`.
- P3 Xendit webhook caller: Xendit payment infrastructure delivering invoice callbacks to `/api/webhooks/xendit`. Controls: webhook payload and `x-callback-token` header. Trusted for: advancing payment status only after constant-time callback token, invoice ID, amount, and currency verification.
- P4 Studio operator: host administrator managing `.env` secrets (`XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`, `APP_ORIGIN`, `PUBLIC_BASE_URL`, `TRUST_PROXY`). Trusted for: deployment configuration and secrets.

## Assets
- A1 Account credentials & sessions: protecting user passwords (`scrypt` salted hashes), `HttpOnly` session tokens, and preventing session fixation, CSRF, or cross-user takeover.
- A2 Payment & pricing integrity: preventing forged or discounted orders, spoofed payment confirmations, or state rollbacks.
- A3 Review integrity: ensuring only logged-in buyers who own a PAID order can submit a star review, strictly once per order.
- A4 Customer PII & cross-tenant isolation: preventing User B from viewing or acting on User A's orders, emails, WhatsApp numbers, or briefs (anti-IDOR).
- A5 Xendit API secrets & browser safety: preventing credential leakage, XSS, clickjacking, and malicious redirects.

## Wanted
- W1 Auth bypass, session fixation, CSRF on state-changing routes, or password-hash leakage. Where: S0, S1, S3. Why: compromises user accounts and order/review ownership (assumed).
- W2 Cross-user IDOR (User B viewing, simulating payment on, or posting a review for User A's order). Where: S1, S2, S3. Why: violates account isolation and review trust (assumed).
- W3 Price tampering or payment-state forgery. Where: S1, S2. Why: directly causes financial loss and unauthorized review access (assumed).
- W4 Unauthenticated, unpaid, or duplicate review submission. Where: S3. Why: undermines public trust in verified buyer ratings (assumed).
- W5 Stored/DOM XSS, unsafe external redirect, or sandbox bypass in production. Where: S2, S4. Why: compromises visitors or live payments (assumed).

## Not wanted
- N1 Missing HSTS or TLS termination details in local Node HTTP listener.
  Reason: handled by reverse proxy / CDN edge in deployment (assumed). Source: deployment architecture.

## Validation
- V1 Every finding must name the principal, HTTP request or DOM source, handler/file path, missing or bypassed control, and concrete security outcome.
- V2 Run `npm run test:security` locally to verify all 18 auth, CSRF, IDOR, pricing, webhook, review, and header assertions.

## Surfaces
### S0 Authentication & session lifecycle
- paths: `server/app.ts`, `server/crypto.ts`, `server/db.ts`, `server/validation.ts`
- reached by: P1, P2
- input: email, password, name, WhatsApp, `serupai_session` cookie, `X-CSRF-Token` header
- invariants:
  - I12 Passwords are hashed with `crypto.scrypt` (`N=16384, r=8, p=1`) + unique 16-byte random salt, verified with `crypto.timingSafeEqual`, with dummy `scrypt` work on missing users and uniform `401` login errors. Enforced: `server/crypto.ts` `hashPassword`, `verifyPassword`, `server/app.ts` `/api/auth/login`.
  - I13 Session tokens are 256-bit CSPRNG values stored only as SHA-256 digests in `sessions`, rotated on login, invalidated in DB on logout, and delivered in `HttpOnly; SameSite=Lax` cookies (`Secure` in production/HTTPS). Enforced: `server/app.ts` `setSessionCookie`, `/api/auth/login`, `/api/auth/logout`.
  - I14 Every cookie-authenticated state-changing route enforces `requireAuth`, exact `Origin` check, and constant-time session-bound `X-CSRF-Token` check. Enforced: `server/app.ts` `requireAuth`, `requireCsrf`, `verifyAllowedOriginIfPresent`.
- sinks: SQLite `users` and `sessions` tables, `Set-Cookie` response header.

### S1 Order creation & user order list API
- paths: `server/app.ts`, `server/pricing.ts`, `server/validation.ts`, `server/xendit.ts`, `shared/catalog.ts`
- reached by: P2
- input: JSON order line items, add-on IDs, customer brief
- invariants:
  - I1 Client-supplied prices are rejected by strict Zod schema and all amounts are recomputed server-side from canonical catalog integer prices. Enforced: `server/validation.ts` `createOrderSchema`, `server/pricing.ts` `computeAuthoritativeQuote`.
  - I2 Orders are strictly bound to `req.authUser.id`; `GET /api/orders/mine` returns only rows where `user_id = req.authUser.id`. Enforced: `server/app.ts` `/api/orders`, `/api/orders/mine`, `server/db.ts` `listOrdersByUserId`.
  - I3 Xendit redirect URLs use configured `PUBLIC_BASE_URL`, `should_send_email: false`, and strict checkout URL host allowlist. Enforced: `server/xendit.ts` `createPaymentInvoice`, `isAllowedXenditCheckoutUrl`.
- sinks: SQLite `orders` table writes, outbound HTTPS call to fixed `https://api.xendit.co/v2/invoices`.

### S2 Xendit webhook & sandbox simulator
- paths: `server/app.ts`, `server/config.ts`, `server/db.ts`, `server/crypto.ts`
- reached by: P2, P3
- input: `x-callback-token` header, webhook JSON body, sandbox orderCode
- invariants:
  - I4 Webhook handler fails closed when `XENDIT_WEBHOOK_TOKEN` is unset and verifies `x-callback-token` in constant time with isolated rate-limit buckets. Enforced: `server/app.ts` `/api/webhooks/xendit`, `webhookLimiter`.
  - I5 Webhook events require explicit `currency`, exact integer `amount === total_idr`, and `xendit_invoice_id` binding before deduplication, moving status forward-only from `PENDING_PAYMENT`. Enforced: `server/validation.ts` `xenditWebhookSchema`, `server/db.ts` `recordWebhookAndAdvanceOrder`.
  - I6 Sandbox simulator mounts only under strict local allowlist (`development`/`test` + `localhost`/`127.0.0.1` + no live key) and requires authenticated owner (`order.userId === req.authUser.id`) + valid CSRF token. Enforced: `server/config.ts` `isSandboxSimulatorEnabled`, `server/app.ts` `/api/sandbox/simulate-payment`.
- sinks: SQLite `orders` status transition, `webhook_events` insert.

### S3 Verified reviews API
- paths: `server/app.ts`, `server/db.ts`, `server/validation.ts`
- reached by: P1, P2
- input: `orderCode`, `rating`, `displayName`, `comment`, query `service` and `limit`
- invariants:
  - I7 Review creation requires authenticated session + CSRF token, verifies `order.userId === req.authUser.id` and `PAID`/`IN_PRODUCTION`/`DELIVERED` status, and atomically updates `review_submitted = 1` inside a serialized transaction with `UNIQUE(order_id)`. Enforced: `server/app.ts` `/api/reviews`, `server/db.ts` `createVerifiedReviewAtomic`.
  - I8 Public `GET /api/reviews` selects only explicitly allowlisted non-PII columns and caps `limit <= 50`. Enforced: `server/db.ts` `listPublicReviews`.
- sinks: SQLite `reviews` table, public JSON response.

### S4 React SPA client
- paths: `src/**/*.ts`, `src/**/*.tsx`, `index.html`, `vite.config.ts`
- reached by: P1, P2
- input: server JSON responses, user form inputs
- invariants:
  - I9 All user-generated text renders through React text escaping with zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`. Enforced: `src/components/*.tsx`.
  - I10 External Xendit links are validated against exact HTTPS allowlist and opened with `rel="noopener noreferrer"`. Enforced: `src/lib/api.ts` `isSafeXenditCheckoutUrl`.
  - I11 Production builds omit source maps (`sourcemap: false`) and backend sets Helmet CSP (`frame-ancestors 'none'`, `object-src 'none'`). Enforced: `vite.config.ts`, `server/app.ts`.
- sinks: DOM rendering, external checkout navigation.

## Global invariants
- G1 Every SQL statement uses parameterized bindings and serialized atomic writes via `withDbLock`. Enforced: `server/db.ts`.
- G2 JSON POST mutations require exact `application/json` content type, 32 KB body cap (`413`), and per-route rate limiting with validated `TRUST_PROXY`. Enforced: `server/app.ts`.
