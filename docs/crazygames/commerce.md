# CrazyGames shop

The CrazyGames target uses the native Store beta for the main game's coin packs and permanent interstitial-ad removal. Native checkout and provider inventory never mint currency themselves. The authoritative Firebase backend verifies signed Xsolla notifications, grants each order once, and reverses refunded grants. Paid commerce remains disabled until the real invited Store project, catalog and webhook configuration are supplied and accepted on the provider.

## Official contract

Reviewed 30 November 2026:

- [CrazyGames Store](https://docs.crazygames.com/sdk/store/): invite-only beta, `getCatalogItems`, `getPlayerInventory`, `buyItem`, `consumeItem`, and `setSandbox`. The current SDK provides `store.isAvailable`; availability must also hold for the current device and signed-in session. Personalized native catalog prices are loaded afresh.
- [CrazyGames in-game purchases](https://docs.crazygames.com/sdk/in-game-purchases/): approved Xsolla integration and platform availability.
- [Xsolla webhook listener and signature](https://developers.xsolla.com/webhooks/overview/#webhook-listener): SHA-1 of the exact raw body followed by the project's secret, sent as `Authorization: Signature …`. It is not an HMAC and the JSON must not be reserialized before verification.
- [Xsolla user validation](https://developers.xsolla.com/webhooks/user-validation/user-validation): signed `user_validation`, whose player field is `user.id`.
- [Successful order payment](https://developers.xsolla.com/webhooks/combined-webhooks/successful-order-payment) and [order cancellation](https://developers.xsolla.com/webhooks/combined-webhooks/order-cancellation): combined `order_paid` / `order_canceled`, whose player field is `user.external_id`. Both contain project, order, transaction and item data.

The compiled implementation supports that combined webhook contract. Separate legacy payment/inventory notifications, subscriptions, bundles, virtual-currency orders and preorders are not silently treated as coin packs. They require their own approved fulfillment contract before appearing in this shop. The current game shop needs consumable coin packs and a durable ad entitlement; a free/native inventory item does not grant either.

## Runtime and authority

`src/commerce/CrazyGamesCommerce.ts` exposes the shared commerce capability, purchase request, refresh and retirement methods. It requires the verified Firebase UID/account generation and current-session callback supplied by the CrazyGames host. Shop work is serialized; session retirement prevents later SDK calls or UI publication. A different account cannot receive the earlier account's result.

The native catalog is paginated in batches of 50, checked for duplicate SKUs and intersected with the server-approved mapping. Inventory is also paginated. Both scans stop at 5,000 items and fail rather than present partial results. Prices come from the current user's native catalog; unavailable, free, missing-price and unconfigured items are omitted. Already-owned ad removal is omitted from sale.

Every checkout first reserves one outstanding purchase for that account generation. `buyItem` accepts only an item ID: the API supplies neither an order receipt nor a custom reservation token. The code does not invent either. Reservation recovery matches a verified order for the same owner and SKU after the server's start cutoff, rounded up to the next second. The client waits beyond that boundary before opening native checkout. If more than one eligible receipt exists, the reservation becomes ambiguous and no new payment opens. Independently verified orders still receive their legitimate grants.

A successful native callback waits for signed webhook settlement. An explicit native `purchaseCancelled` releases the reservation. Unknown outcomes, missing webhooks, tab closure and network failures leave it reserved. Reopening the shop recovers verified fulfillment before allowing another charge. A reservation left before native payment opened may require operator reconciliation; there is intentionally no timed release that could charge an uncertain purchase twice. Resolve such a record only after checking the actual provider order history.

The webhook validates raw-body signature, configured project, production/sandbox mode, signed user identity, supported item SKUs and quantities, order/transaction identity and payment time. It rechecks the current account generation, canonical profile and permanent deletion guard inside the grant transaction. Payment timestamps predating the account generation cannot fund a newly created account. No raw token or external user ID is stored.

Order and line hashes are derived from actual verified provider identifiers. Duplicate paid/refund delivery is idempotent. Refund-before-payment writes a tombstone that prevents a later grant. Refunds remove available coins first and retain any remainder as debt; future purchases repay debt before increasing spendable coins. Multiple durable receipts are tracked independently, so refunding one does not revoke another valid entitlement.

Native consumption is cleanup after a verified grant. Because `consumeItem(sku, quantity)` has no receipt/idempotency key, the backend grants an at-most-once consumption claim. The browser only consumes when native inventory contains enough units. A timeout or crash after claiming remains `claimed`/`uncertain`; automatically repeating it could consume a later purchase, so recovery does not retry it blindly. This never affects the already-authoritative coin grant. Inspect the provider inventory/order history before resolving uncertain cleanup.

Account deletion removes checkout/account data and strips the UID/generation from retained order/receipt tombstones. Replay protection survives deletion. Refunded and deleted receipts never grant value again.

## Provider activation

Do not fill these fields with invented or example identifiers. Before enabling paid checkout, record the actual Store invitation, CrazyGames game ID, Xsolla project and configured items from their consoles. Confirm that Xsolla `user.id` / `user.external_id` are the same verified CrazyGames user identifier used by the authentication integration.

Server-only runtime configuration:

| Setting | Required value |
| --- | --- |
| `CRAZYGAMES_GAME_ID` | The actual game ID shared with the authentication integration. |
| `CRAZYGAMES_COMMERCE_ENABLED` | `1` only after provider activation and hosted acceptance. Omit or use another value to stop new checkout. |
| `CRAZYGAMES_XSOLLA_WEBHOOK_SECRET` | Actual project webhook signing secret stored in Firebase Secret Manager and bound only to the webhook function. |
| `CRAZYGAMES_COMMERCE_CONFIGURATION` | JSON with `projectId` (positive integer), `gameId` (same string as auth), `mode` (`default` or `sandbox`), `webhookVariant` (`combined`), `verifiedAt` (past ISO timestamp), and `products`. |
| `products` | One to 32 mappings: `sku`, `itemId`, `kind` (`consumable`/`durable`), `coins`, `entitlement` (`none`/`remove_interstitial_ads`). Use actual Xsolla IDs and fixed approved game grants; do not configure prices here. |
| `CRAZYGAMES_SANDBOX_FIREBASE_PROJECT_ID` | For sandbox mode only: the separately provisioned Firebase project whose ID must equal `GCLOUD_PROJECT`. Emulator mode may also exercise sandbox. Never route sandbox purchases into the production economy. |

Consumables require positive coins and no entitlement. Durables require zero coins and `remove_interstitial_ads`. SKU and item IDs must be unique. Coin grants are bounded at one million per item; webhook quantity at 100, durable quantity at one. Maintain the item-to-SKU relationship in the actual provider catalog. Do not change a SKU's grant meaning after sale: use a newly provisioned SKU for a different product.

Set the Xsolla project's combined webhook URL to the deployed `crazyGamesXsollaWebhook` HTTPS endpoint. User validation, paid orders and cancellations must all reach that endpoint. Configure the least-sensitive webhook payload fields the provider supports. Missing configuration rejects checkout; malformed/unsigned payloads do not grant anything. The checkout kill switch does not disable settlement and refunds for existing signed orders while valid project configuration remains installed.

Deploy the eight commerce functions exported by `server/commerce/index.ts`, the shared authentication functions, and the Firestore indexes for `crazyGamesCommerceReceipts` (`ownerUid`, `purchasedAtMs`) and (`ownerUid`, `consumption`). Keep these collections server-only; they do not require browser read/write rules. The account deletion pipeline calls `anonymizeCrazyGamesCommerce`.

Before production activation, observe the exact hosted artifact with the actual provisioned Store account: fresh personalized catalog, successful signed order, duplicate delivery, explicit cancellation, delayed payment recovery, refund, account retirement/deletion, and unsupported mobile availability. This implementation has had static/type validation; no live paid checkout or provider acceptance is implied by a successful build.
