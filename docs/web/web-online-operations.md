# Web identity, multiplayer and Stripe operations

The source implements these services, but `platforms/web/web/online.config.json` remains `disabled`. The package currently runs guest Classic/Daily without Google, Firebase or Stripe requests. Backend deployment, real configuration and hosted acceptance are separate steps owned by the release coordinator. Google H5 advertising retains its independent [approval and consent gate](google-h5-api.md).

## Identity and hosted game

Configure a real Google Identity Services web client for the exact HTTPS origin. Public build configuration accepts `status: configured`, `origin`, `googleClientId` and Firebase `apiKey`, `appId`, `projectId`, `authDomain`, `messagingSenderId` and `databaseUrl`. These are public application identifiers, never payment keys or Google client secrets. Build validation restricts the Firebase domain/database host; runtime also checks the exact current origin. Rebuild and retain a new receipt after configuration changes.

Backend configuration is `WEB_GOOGLE_CLIENT_ID`, `WEB_FIREBASE_APP_ID` and comma-separated exact HTTPS `WEB_GAME_ORIGINS`. Secret Manager supplies a random `WEB_UID_SECRET` of at least 32 bytes. It determines permanent pseudonymous identities, per-generation UIDs and financial-account keys: keep it stable and backed up; rotation requires a reviewed data migration. Configure the backend service account's Firebase custom-token and App Check signing permissions. Public endpoints are `beginWebIdentity`, `exchangeWebIdentity` and `renewWebAppCheck`; normal game calls retain their authenticated/App Check contracts.

Google credentials require Google's signature, exact audience/issuer, verified subject/email status, a five-minute proof age and a one-use server nonce. No Google password, access token or ID credential is persisted. Authentication stays in memory. Explicit recreation requires a challenge issued after completed deletion. An interrupted deletion can resume with fresh Google proof. Never bypass permanent provider identity/deletion records for recovery.

Configure Firestore TTL on `expiresAt` for `webIdentityChallenges` and `webIdentityRateLimits`; application checks enforce expiry independently. Keep those collections, provider identity and payment records server-only under existing deny-by-default rules. Hosted multiplayer additionally requires existing database rules, indexes, canonical content and rollout configuration; source admission of provider `web` does not itself enable rollout.

The adapter uses canonical Classic/Daily, profile/economy, achievements, leaderboard, recorded/live matchmaking, history/rematches and direct username invitations with block/report controls. Guest key `riddle-quest:web:save:v1` stays separate. Signed-in preferences/display projections use UID/generation keys and never import a client balance, award or guest result. Deletion clears only signed-in local data, retains its deletion epoch and preserves the guest save.

## Stripe configuration

Installed Stripe SDK is `23.2.0`, with implementation API `2026-11-18.endive`. Secret Manager supplies `WEB_STRIPE_SECRET_KEY` and `WEB_STRIPE_WEBHOOK_SECRET`. Secret/restricted keys must match test/live mode and permit the exact account, Price, Checkout, PaymentIntent, charge, refund, dispute and balance-transaction operations. No Stripe secret or SDK enters the browser.

Server-only `WEB_STRIPE_CONFIG` JSON requires `enabled: true`, actual `accountId`, `livemode`, allowlisted return `origin`, `settlementCurrency`, explicit `taxPolicy` and one to twelve `products`. Each product has game `id`, actual `priceId`/`productId`, `currency`, integer minor-unit `unitAmount`, integer `coins` and `taxBehavior` (`inclusive` or `exclusive`). Supported currencies are GBP, USD, EUR and JPY. All prices and actual settlement transactions must match the configured account currency. Fetched account identity and charges-enabled status must match. Currency conversion fails closed.

Choose `automatic` or `merchant-confirmed-no-tax` explicitly. Automatic tax requires actual merchant tax setup, product tax configuration and registrations; the code does not establish tax readiness. No managed-payments or tax exemption assumption is made. The shop displays price, gross/net coins, existing reversal adjustment and tax treatment. The rendered opaque offer carries a server-derived fingerprint of every economic term; stale offers require refresh. Checkout uses only the configured Price and fixed return URLs.

Protected callables are `getWebStripeCatalog`, `createWebStripeCheckout`, `listPendingWebStripeCheckouts` and `reconcileWebStripeCheckout`. Public signed endpoint `webStripeWebhook` runs in `us-central1`. Register its exact deployed URL and matching-mode signing secret. Subscribe to:

- `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`;
- `payment_intent.succeeded`, `charge.refunded`, `refund.created`, `refund.updated`, `refund.failed`;
- `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`, `charge.dispute.funds_withdrawn`, `charge.dispute.funds_reinstated`.

The handler checks raw-body signatures, bounded size/age and exact mode, rejects Connect events, then fetches current remote state. Exact session, complete line items, Price/Product, quantity, amount, tax, currency, PaymentIntent and captured charge must match the immutable order. Redirects and metadata alone never grant coins. Duplicate/out-of-order events reconcile the same permanent receipt. Uncertain results remain retryable; never acknowledge them as settled or manually credit a client balance.

## Recovery, refunds and deletion

One server pending slot per generation/product prevents concurrent duplicate sessions across devices even when browser storage is denied. Local attempt keys are only conveniences. Signed-in recovery and webhook redelivery share reconciliation. Verified expired/unpaid sessions release slots for later attempts. Ambiguous creation retries identical parameters/idempotency keys before 23 hours; later recovery reads bounded complete Checkout history. Missing/incomplete evidence stays pending for operator review. Never create a second payment to resolve an ambiguous one.

Integer coin reversals derive from successful refunds and net dispute withdrawals/reinstatements, excluding fees and capping overlapping reversals. Spent reversals become stable identity debt. First settlement cannot reduce an accepted net quote because debt increased while Checkout was open. See [worked ledger cases](stripe-ledger-invariants.md).

Deletion fences/drains canonical writes and active orders, creates one financial retirement snapshot, expires open sessions in bounded batches, then deletes the game generation. Ambiguous creation may require waiting for fixed 24-hour expiry plus safety margin. Expiring fenced payment leases can be reclaimed; killed payment requests cannot leave permanent leases blocking deletion. Resume interrupted deletion with fresh Google proof rather than editing guards.

Purpose-limited financial receipts, tombstones and debt survive deletion under the pseudonymous identity. Retired credit never becomes a recreated generation's spendable balance. A payment first settled after deletion records no grant and requires billing review/refund. Old refunds/restorations affect stable debt and retired credit only. Do not erase those records or rotate the identity secret as an account-reset shortcut.

## Release verification

Immutable receipts bind the source commit, every runtime file, configuration hashes and dependency evidence. Engineering checks cover frontend types/build, complete content/locales, target ownership/dependencies, backend build/capacity/layout and Node 22 type/lint compatibility. They do not prove payment or hosted acceptance. Real test-mode sign-in/recovery/deletion, multiplayer and payment/refund/dispute journeys require observation against the exact configured hosted build before live activation. Existing Android observations concern the older deployed guest artifact, not this dormant integration.

Primary contracts: [Google nonce/credential API](https://developers.google.com/identity/gsi/web/reference/js-reference), [Google token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment), [raw-body webhooks](https://docs.stripe.com/webhooks), [dispute transactions](https://docs.stripe.com/api/disputes/object) and [price tax behavior](https://docs.stripe.com/tax/products-prices-tax-codes-tax-behavior).
