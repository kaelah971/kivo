# Kivo Shop (test) — a family-run shop with limits

For families whose kids are abroad or busy running a business: someone at home can help run the shop, take payments at a till, and share a stall menu — while the owner keeps **limits**, sees **money flowing in**, and can **pause everything in one tap**. Inspired by the reference Shop / Stall screens (Taken today, Payments, Average, Fees, setup checklist, Charge keypad, Stall menu on a link + QR, helper "own key", Settings).

> **Honest status — test shop, demo & live.** Kivo has no merchant acquiring partner yet, so **till sales are simulated Test Dollar ledger credits to the shop's own balance** in both the demo wallet and the live app. They are **not** real customer payments and are **never** Fiber payments. The owner withdraws the **shop balance → main Kivo balance** anytime (test ledger move). Each shop also gets its **own Fiber-style test address** (QR + copy) where customers pay into conceptually; it is a generated test address, not yet backed by a per-shop Fiber node. Real merchant acquiring, per-shop Fiber receiving and multi-device order/helper sync are **coming soon**. Stall links open Kivo Pay on the customer's phone (existing `/pay` flow, Interactive Sandbox or Live Fiber Testnet), but external stall orders do not sync back into this ledger yet. See [WALLET_ADDRESS.md](WALLET_ADDRESS.md).

## Feature map (reference → Kivo)

| Reference | Kivo implementation |
|---|---|
| Home "Run a shop? Open a shop — Take payments into this wallet" | Owner Home **Kivo Shop · Test shop** card + `/shop` landing ("Run a shop? Open a shop") with 5 feature cards and test-shop disclosure |
| Blos shop header / Today dashboard | Shop identity strip (name, tagline, Open/Paused chip) + internal tabs **Today · Sales · Charge · Stall · More** (helper: Today · Sales · Charge · Stall) |
| **Taken today $0.00**, Payments, Average, Card fees | **Taken today** hero + tiles **Payments / Average / Fees $0.00** (test shop — no fees); owner also gets a **Shop balance** card with **Withdraw to Kivo** |
| Shop wallet address | **Shop address on Fiber** card (Today): `Fiber Testnet` chip, short `0x….…....` address, **Copy shop address**, QR + note. Also in More → Shop status |
| **Withdraw shop balance → main Kivo balance** | Owner taps **Withdraw to Kivo** on the Shop balance card → sheet with amount (default full balance), **Use full balance**, live “Main Kivo balance after” preview → **Withdraw $X to Kivo balance** → receipt "Shop balance withdrawn"; helper cannot withdraw |
| Setup checklist (Shop opened, Phone paired, First payment, Webhook added) | 4-step checklist: **Shop opened · Helper paired · Stall ready · First payment** with filled/dashed pills |
| **Charge** keypad (amount, "What's it for? (optional)", big charge button) | **Till** tab: big amount, product quick-picks, optional note, 3×4 keypad (1–9, ., 0, backspace), **Charge $X** button |
| **Stall** — menu on a link / QR | **Stall** tab: stall QR + shareable link (`/stall?s=…`), menu products (owner add/remove), public stall menu page reusing Kivo Pay |
| **Add a terminal — its own key** | **Helper key · its own key**: owner pairs a Family Allowance key (e.g. Sam) as shop helper; helper can take payments and view sales on this browser and nothing else |
| Instant removal / money never stops there | **Remove helper** in one tap → helper card + till disappear; every sale credits the **shop balance** (withdrawn only by the owner to their main Kivo balance), never the helper's |
| Settings (shop name, where money lands, mode, fees, Shop ID) | **More** tab: Shop details, **Limits** (per-sale + daily), Helper key, Shop status (shop balance → withdrawn to main Kivo balance, fees $0.00, shop address, Shop ID), **Pause / Reopen shop** |

## Limits (checked before every till sale)

Defaults set when opening a shop: **$25.00 per sale** and **$100.00 per day** (editable in More → Limits; daily must be ≥ per-sale).

`recordShopSale` checks in order:

1. Shop exists and current profile is the owner or the paired helper key.
2. Amount `> 0`.
3. Shop is **not paused** → otherwise `Blocked: {shop} is paused — reopen the shop to take payments.`
4. `amount ≤ perSaleLimitUsd` → otherwise `Blocked: Exceeds shop’s $X per-sale limit.`
5. `settled shop sales today + amount ≤ dailyLimitUsd` → otherwise `Blocked: Exceeds shop’s $X daily sales limit ($Y left today).`

Allowed: credits the **shop balance** (`shop.balanceUsd += amount`) and logs a settled `shop_sale` tx (`amountUsd: +amount`, `mode: 'test'`), opens a receipt, updates today's stats. The main Kivo balance is unchanged until the owner withdraws.

### Withdrawing the shop balance to main Kivo balance

- Owner-only `withdrawShopBalance(amountUsd)`: validates owner role, shop exists, `amount > 0`, `amount ≤ shop.balanceUsd` (and gives `You can withdraw up to $X from the shop balance.` / `Shop balance is empty — take a payment first.` errors).
- Success: `shop.balanceUsd −= amount` (zeroed when taking all), owner `balanceUsd += amount`, logs a settled `shop_withdraw` tx (`amountUsd: +amount`, `mode: 'test'`, title `Shop balance → Kivo wallet`), receipt “Shop balance withdrawn” (test-shop note), toast `Withdrew $X from {shop} to Kivo balance`.
- Helper/dependent profiles are blocked by the context guard (`Only the shop owner can withdraw the shop balance.`) and never see the Withdraw button or Shop balance card.

Refused: logs a refused `shop_sale` tx (`amountUsd: -amount`, `mode: 'test'`, `refusalReason`), moves **$0.00**, and shows the reason inline on the till.

**Pause in one tap:** owner pauses/reopens in More; while paused every till sale is refused (helper sees "Shop paused by {ownerName} — charging is blocked until the owner reopens it.").

## Helper key (family handles it, owner sees everything)

- Owner pairs **one Family Allowance key** (existing Keys → Family Allowance, e.g. `Sam (Uni Brother)`) as shop helper in `/shop` → More → Helper key → **Pair helper**. Remove with **Remove helper** (one tap).
- When that dependent opens their wallet (Open Sam's wallet → `/shop`), they see:
  - **Today**: Taken today, Payments, Average, Fees, **Shop balance** + Withdraw to Kivo (owner only), shop address card, checklist, limits summary, recent sales, and the helper note ("You can take payments and see sales — only {ownerName} can change limits, products, helpers or pause the shop. Money lands in the owner's shop balance, never on this profile.").
  - **Sales**: all shop sales incl. refused attempts.
  - **Charge**: the till (same shop limits apply); sale memo records `by Sam`.
  - **Stall**: stall link/QR + menu read-only (no add/remove product, no More/settings).
- Helper is blocked from `openShop`, `updateShopSettings`, `setShopPaused`, `addShopProduct`, `removeShopProduct`, `setShopHelper` in the context guards as well as in the UI.
- Dependent Home shows a **Shop helper · {shop}** card when paired; it disappears immediately after removal and `/shop` shows the owner guard ("Shop is run by {ownerName}").
- **Limit:** helper access uses the same-browser shared ledger; a standalone invite wallet can only view a guard card (cross-device helper sync needs a backend — coming soon).

## Stall menu & Kivo Pay

- Owner adds menu items (name + Test Dollar price; up to 24) in Stall → menu. The stall link is `/stall?s=<base64url>` carrying only `{ v:1, n: shop name, t: tagline, p: [{n, priceUsd}] }` — no keys, balance or receipts.
- `/stall` is a public route (no unlock needed, like `/join`): shows shop name, tagline and menu; each item has **Pay with Kivo** linking to `/pay?to=<shop>&amount=<price>&memo=<item>`, which opens Kivo Pay's scanned-payment sheet for that shop/item (payer can pay from wallet or allowance key — live/sandbox as usual).
- QR uses the same stall link; Copy link / Share buttons included.
- **Coming soon:** external stall orders (paid on the customer's phone) do not sync back to the owner's shop ledger / checklist; till sales on the device are recorded instantly. This is stated on the Stall tab and stall page.

## Receipts & Activity

- Types `shop_sale` and `shop_withdraw`, always `mode: 'test'`; `shop_sale` has `title: "{shop name} · Shop sale"`, memo `Till sale[ · by {helper}][ · {note}]`; `shop_withdraw` has `title: "Shop balance → Kivo wallet"`, memo `Shop withdrawal · test`, positive amount.
- TxRow: sky Store icon, label **SHOP** (refused → **REFUSED**).
- ReceiptModal: shop sale settled → **Shop sale recorded**, sky note *"Test shop sale — simulated customer payment credited to your shop balance in Test Dollars. Withdraw it to your main Kivo balance anytime. No real customer, real money or Fiber payment is involved. Real merchant acquiring is coming soon."*; shop withdrawal → **Shop balance withdrawn** (*"Test shop withdrawal — moved Test Dollars from your shop balance to your main Kivo balance…"*); refused → **Blocked by shop limits** (*"No test sale was recorded. $0.00 moved."*). Mode chip **Shop · test (simulated)**, From **Customer (test sale)** / **Shop balance (test)**, Sale check / Withdrawal, Routing fee **$0.00 (test shop — no fee)**.
- Activity: settled shop sales count as **money in**; `shop_withdraw` is excluded from the summary as an internal move so withdrawals are not double-counted; refused attempts are excluded and shown under Refused. `My Spend` includes shop sales and withdrawals.
- **Zero `/api/fiber/pay` calls** are made by shop till/stall/withdraw operations in live mode.

## Data model & storage

Stored inside the wallet ledger (`WalletData.shop` in `kivo.wallet.v3` real / `kivo.wallet.demo.v3` demo; synced across tabs via `storage` events):

```ts
interface ShopProduct { id: string; name: string; priceUsd: number; }
interface ShopState {
  id: string;                 // "shop_…"
  name: string; tagline: string; openedAt: string;
  paused: boolean;
  perSaleLimitUsd: number;    // default 25
  dailyLimitUsd: number;      // default 100
  products: ShopProduct[];    // max 24
  helperKeyId: string | null; // paired Family Allowance key id
  balanceUsd: number;         // shop balance — till sales credit this; withdraw to main Kivo balance
  address: string;            // shop's own Fiber-style test address (0x02…/0x03… 66 hex)
}
```

Existing wallets without `shop` normalise to `null`; existing shops normalise missing `balanceUsd` to `0` and generate an `address`. Stats are derived from `txs` via `shopSalesToday(txs)`. Wallet-level `address`/`createdAt` live on `WalletData` (see [WALLET_ADDRESS.md](WALLET_ADDRESS.md)).

## Code map

- `src/lib/shop.ts` — shop types/constants, stall payload encode/decode (`buildStallLink`, `decodeStallToken`), `shopSalesToday`.
- `src/lib/address.ts` — Fiber-style test address generation/formatting (`generateFiberAddress`, `shortAddress`), also used for shop addresses (see [WALLET_ADDRESS.md](WALLET_ADDRESS.md)).
- `src/context/WalletContext.tsx` — `shop`, `isShopHelper`, today totals, `openShop`, `updateShopSettings`, `setShopPaused`, `addShopProduct`, `removeShopProduct`, `setShopHelper`, `recordShopSale` (credits `shop.balanceUsd`), `withdrawShopBalance` (shop balance → `balanceUsd`), normalisation.
- `src/app/shop/page.tsx` — landing + open-shop sheet, workspace (Today/Sales/Charge/Stall/More), helper guard/role, settings, limits, helper pairing, pause.
- `src/app/stall/page.tsx` — public stall menu with Kivo Pay links.
- `src/components/MobileShell.tsx` — `/stall` public route alongside `/join`.
- `src/components/ReceiptModal.tsx`, `src/components/TxRow.tsx`, `src/app/activity/page.tsx` — shop receipts/labels/summary.
- `src/app/page.tsx`, `src/app/me/page.tsx`, `src/components/DependentHome.tsx` — Home/Me/dependent Home entries.

## Verification

Playwright (`shop-test.mjs`) — local live-mode app + demo, **all 14 sections passed with zero page/console errors** and **zero `/api/fiber/pay` calls**:

- Landing + test-shop disclosure → opened **Blos shop** with default $25/$100 limits; own separate Fiber address + $0.00 shop balance; Taken today $0.00, checklist 1 of 4.
- First till sale **$12.50** (keypad + note "Bread + milk") → receipt "Shop sale recorded" labelled `Shop · test (simulated)` and “credited to your shop balance”; **shop balance $12.50, main Kivo balance $0.00**; checklist 2 of 4; shop address short + QR + Copy copies full address.
- **$30 refused** over $25 per-sale limit, logged refused, $0.00 moved; 3 × $25 accepted; **$15 refused** ($12.50 left today); **$12.50 accepted** → Taken today **$100.00**, 5 payments, shop balance $100, main balance $0; Withdraw to Kivo button visible.
- **Pause** → $5 refused (`Blos shop is paused`), logged; **Reopen** restores; limits edited to **$40 / $150**.
- Stall: added **Jollof rice $8.50** + **Chicken $6.00**; QR + `/stall?s=…` link; clean tab (no wallet) opened stall menu; **Pay with Kivo** href = `/pay?to=Blos%20shop&amount=8.50&memo=Jollof%20rice`; opening it showed the Kivo Pay sheet for Blos shop $8.50.
- Paired **Sam** as helper key; Sam's Home showed Shop helper card; helper `/shop` had no More tab, no Withdraw button, read-only menu, charged **$6.00** → receipt, **shop balance $106**, main Kivo balance $0, memo `· by Sam`; helper note visible.
- **Remove helper** → helper card + till gone, Sam's `/shop` shows owner guard.
- **Withdraw**: owner withdrew **$50** → receipt “Shop balance withdrawn”, main Kivo balance **$50**, shop balance **$56**, `shop_withdraw` logged (mode test); **Use full balance** $56 → main Kivo balance **$106**, shop balance **$0**.
- Activity: 6 settled sales + 2 withdrawals labelled **SHOP**, 3 refusals logged; summary **net +$106.00, money out $0.00** (withdrawals not double-counted — not +$212.00); zero Fiber pay calls.
- Demo: opened **Mama's Kitchen**, charged **$10** → demo shop balance **$10**, main demo balance stays **$45**, stored in demo storage only, zero Fiber pay calls.

Screenshots: `shots/shop-01-landing.png` … `shots/shop-18-demo-today.png`, plus `shop-19-shop-address.png`, `shop-20-withdraw-receipt.png`, `shop-21-shop-balance-cleared.png` (and production `shots/prod-shop-*.png`).
