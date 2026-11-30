# Stripe ledger review cases

The stable financial account is keyed by the HMAC of the verified Google subject. Game UIDs belong to individual generations. The ledger never copies guest coins or retired generation credit into a current game balance.

An order snapshots its price and the maximum existing debt it may repay at first settlement. Catalog displays the gross pack, debt adjustment and net coins. A SHA-256 quote fingerprint covers product/Stripe Product/Price IDs, amount, currency, gross/debt/net coins, tax policy/behavior, merchant account, live/test mode, settlement currency and return origin. Checkout creation compares that fingerprint to the complete server-derived current quote or immutable pending order inside the provisioning transaction. First settlement can grant more than the quoted net if another transaction already cleared debt, but newly incurred debt cannot reduce that accepted net. Refunds after settlement adjust the full gross entitlement. All calculations use integer minor units and BigInt proportional rounding up for revoked coins.

Only fetched, exact, paid receipts settle. Each order has a 100-second fenced lease; remote work has an 85-second deadline and each Stripe request an 8-second timeout. A stale lease holder cannot commit. These callables do not create permanent canonical operation leases. Lease registry entries are bounded and reclaimed only with their observed update-time precondition.

## Worked cases

| Case | Initial state and events | Result |
| --- | --- | --- |
| Partial refund after spending | 1,000-coin pack granted; current balance 100; a successful 50% refund | 500 coins revoked: balance becomes 0 and identity debt becomes 400. Duplicate events change nothing. |
| New debt while Checkout is open | Pack 1,000; accepted debt 300/net 700; another reversal increases debt to 500 before payment | First settlement repays at most the accepted 300, grants 700 and leaves debt 200. |
| Two different products concurrently | Two 1,000-coin orders each accepted debt 300/net 700 | The first pays debt 300 and grants 700; the second finds debt 0 and grants 1,000. Total credit is 1,700; debt is repaid once. |
| Same product on two devices | Both devices request another UUID while the first order is pending | The per-generation product slot returns the same order and immutable quote. It cannot create two simultaneous Checkout Sessions. |
| Verified expiry | Fetched Stripe Session is expired/unpaid and no coins were applied | Ledger marks the order expired. The next attempt may replace its product slot. |
| Ambiguous creation | Stripe creation response is lost and no session ID reached Firestore | Retry uses identical parameters/idempotency key before 23 hours. Later recovery only scans bounded complete Checkout history. Missing/incomplete evidence stays pending for operator recovery; no second creation after key expiry. |
| Deletion before settlement | An unfulfilled order remains pending when deletion fences and drains game writes | Deletion expires an open session or waits for fixed expiry of an ambiguous creation. A paid result arriving after the fence is recorded without a coin grant. The payment requires billing review/refund; it never funds a recreated account. |
| Deletion with debt | Canonical balance 100 and stable identity debt 400 | Retirement consumes the 100 against debt, retaining debt 300 and retired credit 0. Deleting/recreating cannot discard this debt. |
| Old-generation refund after recreation | Old generation has retired credit 100; an already-granted old order loses 250 coins of entitlement | Retired credit absorbs 100; stable identity debt increases by 150. The new generation's spendable balance is unchanged. |
| Old-generation restoration | The previous 250-coin reversal is overturned | Restoration repays up to 250 of stable debt, then increases only old retired credit. It never grants coins to a new generation. Any billing claim involving retired credits needs operator review. |

Before the retirement snapshot, provider status and canonical deletion guard block new game writes, canonical operations drain, and unexpired order leases must drain. The financial snapshot is created once. Later financial callbacks read that snapshot and the stable debt in the same transaction, so they cannot overwrite one another or recreate the user profile.

Refund amounts come only from successful refunds. Dispute amounts come from gross balance-transaction withdrawals less reinstatements, excluding fees; combined reversals are capped at the original charge. This matters because a dispute can remain `lost` after a partial reinstatement. Catalog and settlement currency must match the configured Stripe account's default currency; actual charge and dispute balance transactions must also match. Currency conversion and history beyond the bounded complete scan fail closed for billing review.

No payment is attempted in this engineering unit. Real Stripe keys, webhook secret, account ID, Price/Product catalog, explicit tax policy, identity configuration and hosted verification remain activation prerequisites.
