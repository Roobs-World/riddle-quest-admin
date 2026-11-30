# Web accounts and Stripe

Status: implementation and coordinator security review complete; exact-source evidence is retained by the release command. No live configuration or payment activation.

## Work phases

- [x] Ground: traced local entry/save key, shared HostedPlaySession, Firebase host services, canonical deletion leases and provider race scoping.
- [x] Sketch: compared direct Firebase Google accounts against a nonce-bound Google identity bridge.
- [x] Agree: coordinator security review of identity and financial boundaries.
- [x] Implement: identity, hosted game, commerce, build contract.
- [x] Scrap: temporary scaffolding removed; release packaging retains immutable exact-source artifact evidence.

## Identity decision

Direct Firebase Google accounts would reuse the authentication UID as the game account. This is shorter but lets the raw Google principal reach game callables before provider provisioning and makes generation separation depend on mutable claims. Instead, Google Identity Services supplies an OIDC ID token containing a one-use server nonce. The server verifies Google's signature, audience, issuer, expiry and immutable `sub`, then provisions a pseudonymous `web_` UID for one account generation. No Google access token, email or guest balance is persisted.

`beginWebIdentity({recreate}) -> {challengeId, nonce}` creates an expiring challenge bound to the exact allowed Origin and explicit recreation intent. `exchangeWebIdentity({challengeId, credential}) -> {customToken, appCheckToken, uid, generation}` consumes it atomically with the permanent provider identity record and canonical profile. A later generation requires a challenge created after completed deletion; a prior challenge cannot revive it. Authenticated App Check renewal checks the same active generation. Google sign-in is recoverable on another device. Game auth stays in memory and account changes retire earlier work.

The existing guest key `riddle-quest:web:save:v1` remains untouched. Signed-in projection recovery is namespaced by UID/generation and contains preferences and display state only. Firebase owns progression, scores, purchases and multiplayer.

## Commerce decision

Redirect-driven grants and metadata-only webhook grants were rejected. A server-created order instead snapshots an explicitly configured Stripe account, mode, Price, Product, currency, amount, tax policy, coin quantity and provider generation. The client selects an offer carrying a server-derived fingerprint of every economic term, together with a retry UUID. Stripe Checkout uses the configured Price and fixed allowlisted return URLs.

`createWebStripeCheckout({productId, attemptId, quoteFingerprint}) -> {orderId, url}` creates/reuses the immutable order. `reconcileWebStripeCheckout({orderId})` serializes remote reads with a fenced order lease, fetches the Checkout Session and complete line items, PaymentIntent, charge, refunds and disputes, and validates them against that snapshot. The raw-body signed webhook resolves a server-owned order and calls the same reconciliation. Return URLs never grant anything.

The ledger applies the difference between prior and current verified coin entitlement transactionally. Successful partial refunds and active/lost disputes reduce entitlement proportionally, capped at the gross amount; won disputes restore it. Spent reversals become stable identity debt. Later paid grants repay up to the debt accepted in the immutable quote, preserving its displayed net grant if debt increases while Checkout is open. Account deletion prevents new grants and leaves only purpose-limited payment/tombstone records. Pending fulfillment can be retried from a signed-in account and by Stripe webhook redelivery. Out-of-order events are hints to fetch current state, never ordering authority.

Checkout remains disabled without real credentials, expected account/mode, approved origin and catalog, and an explicitly chosen supported tax policy. No managed payments, advertising rewards or tax compliance claims are inferred.

## Module ownership

- `platforms/web/web/server/auth`: Google proof, challenges, generation records, renewal and deletion.
- `platforms/web/web/server/commerce`: configuration/catalog, Stripe transport, order verification and transactional ledger.
- `platforms/web/web/src`: identity UI, hosted game adapter, storage and checkout consumers.
- Shared source changes are limited to provider admission, existing host adapters and deployment/build boundaries. No provider SDK is copied into another target.

## Primary contracts checked 30 November 2026

- [Google JS reference](https://developers.google.com/identity/gsi/web/reference/js-reference): ID credential callback, signed nonce and rendered sign-in button.
- [Google server verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token): signature/audience/issuer/expiry and stable subject validation.
- [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment?ui=full-page): fetched session/line items, concurrent idempotent fulfillment and mandatory webhook recovery.
- [Stripe webhooks](https://docs.stripe.com/webhooks): raw-body signature validation, duplicate delivery and no event ordering guarantee.
- Installed Stripe SDK: 23.2.0, generated API version `2026-11-18.endive`; implementation follows installed types.

The architecture skill's external Claude/Grok arena runners were unavailable in this tool session. The two structural designs above and coordinator review provide the design comparison without pretending that unavailable runners executed. No tests, browser harnesses, provider writes or deployment are part of this implementation unit.
