# Kivo Shop (test), family-run shop with limits, phone pairing & withdrawals

For families whose kids are abroad or busy running a business: someone at home can help run the shop from a **paired phone** with its own limits, while the owner sees **money flowing in**, keeps control, and **withdraws shop takings to their main Kivo balance** whenever they like. Inspired by the reference Shop / Stall / More / Developers screens (Taken today, Payments, Average, Fees, checklist, Charge keypad, Stall menu on a link + QR, **Terminals, pair a phone with a one-time code**, Products, Developers, Settings).

> **Honest status, test shop, demo & live.** Kivo has no merchant acquiring partner yet, so **till sales are simulated Test Dollar ledger credits to the shop's own balance** in both the demo wallet and the live app. They are **not** real customer payments and are **never** Fiber payments. The owner withdraws the **shop balance → main Kivo balance** anytime (test ledger move). Each shop also gets its **own Fiber-style test address** (QR + copy) where customers pay into conceptually; it is a generated test address, not yet backed by a per-shop Fiber node. **Phone pairing** works on this browser's shared ledger (owner shows code → helper profile enters it); cross-device phone pairing and real per-shop Fiber receiving are **coming soon**. **Developers** (API keys, webhooks, events) is shown as coming soon, no keys are issued or stored. Stall links open Kivo Pay on the customer's phone (existing `/pay` flow, Interactive Sandbox or Live Fiber Testnet), but external stall orders do not sync back into this ledger yet. See [WALLET_ADDRESS.md](WALLET_ADDRESS.md).

## Feature map (reference → Kivo)

| Reference | Kivo implementation |
|---|---|
| Home "Run a shop? Open a shop" | Owner Home **Kivo Shop · Test shop** card + `/shop` landing ("Run a shop? Open a shop") with 5 feature cards and test-shop disclosure |
| Blos shop header / Today dashboard | Shop identity strip (name, tagline, Open/Paused chip) + internal tabs **Today · Sales · Charge · Stall · More** (terminal/helper: Today · Sales · Charge · Stall) |
| **Taken today $0.00**, Payments, Average, Card fees | **Taken today** hero + tiles **Payments / Average / Fees $0.00** (test shop, no fees) |
| Shop wallet address | **Shop address on Fiber** teal card (Today): `Fiber Testnet` chip, short `0x….…....` address, **Copy shop address**, QR + note. Also in More → Shop status |
| **Shop balance + withdraw** | **Shop balance** teal card (Today, owner only) with **Withdraw to Kivo** → sheet (amount defaults to full balance, **Use full balance**, live preview) → receipt "Shop balance withdrawn"; helper/terminal cannot withdraw |
| Setup checklist (Shop opened, Phone paired, First payment, Webhook added) | 4-step checklist: **Shop opened · Phone paired · Stall open · First payment** with filled/dashed pills |
| More menu (Products, Terminals, Settings, Developers, Back to my wallet, Sign out) | **More** menu list: **Products** (→ Stall tab), **Terminals** (sheet), **Developers** (coming-soon sheet), **Back to my wallet**; then Settings sections: Shop details, Limits, Shop status & payouts + Pause, This browser |
| **Charge** keypad (amount, "What's it for? (optional)", big charge button) | **Till** tab: big amount, product quick-picks (after stall opened), optional note, 3×4 keypad (1–9, ., 0, backspace), **Charge $X** button |
| **Add a terminal, any phone becomes a till** | **Terminals → Pair a phone**: choose family key + phone name + **tighter per-sale/daily limits** → one-time **6-character code** in 6 boxes + **QR**, countdown "Works once, for 09:59", **New code** (10-minute TTL). Helper redeems on their profile (Me → Shop terminal → /shop guard, or the "Open Sam's wallet to enter code" shortcut) |
| **Its own key / Instant removal / Money never stops there** | Paired terminal = helper’s Family Allowance profile bound with its own limits. It can take payments and view sales, **not** change settings/limits/products/pair phones/withdraw. **Remove** in one tap revokes instantly. Sales credit the **shop balance**, never the helper. |
| **Stall**, "Open your first stall", "Open a stall" form, menu on a link/QR | **Stall** tab starts with onboarding ("Open your first stall" + 3 steps + **Open a stall**) → sheet (Stall name, tagline, **Open my stall**) → then QR + shareable link (`/stall?s=…`) + menu products (owner add/remove) |
| Settings / Mode / Settles in / Fees / Shop ID / This browser | **More → Settings**: Shop details, Limits, Shop status & payouts (Shop balance, Withdrawals, Mode Test shop · simulated, Fees $0.00, Shop address, Shop ID, **Pause / Reopen shop**), **This browser** note |
| Developers (cURL, secret keys, webhooks, recent events) | **More → Developers** sheet, honest **coming soon**: Secret keys, Webhooks, Recent events listed with "Soon" chips and "nothing is issued or stored yet" note |

## Limits (checked before every till sale)

Shop defaults when opening: **$25.00 per sale** and **$100.00 per day** (editable in More → Limits; daily must be ≥ per-sale). A paired terminal gets its **own tighter limits** (must be ≤ shop limits) when the owner creates the pairing code.

`recordShopSale` checks in order:

1. Shop exists and current profile is the owner or a paired terminal key.
2. Amount `> 0`.
3. Shop **not paused** → otherwise `Blocked: {shop} is paused, reopen the shop to take payments.`
4. `amount ≤ shop.perSaleLimitUsd` → otherwise `Blocked: Exceeds shop’s $X per-sale limit.`
5. `settled shop sales today + amount ≤ shop.dailyLimitUsd` → otherwise `Blocked: Exceeds shop’s $X daily sales limit ($Y left today).`
6. For a terminal: `amount ≤ terminal.perSaleLimitUsd` → otherwise `Blocked: Exceeds {phone name}’s $X per-sale limit.`
7. For a terminal: `terminal settled sales today + amount ≤ terminal.dailyLimitUsd` → otherwise `Blocked: Exceeds {phone name}’s $X daily limit ($Y left today).`

Allowed: credits the **shop balance** (`shop.balanceUsd += amount`) and logs a settled `shop_sale` tx (`amountUsd: +amount`, `mode: 'test'`, `sellerKeyId` for terminal sales, memo `Till sale[ · by {phone name}][ · {note}]`), opens a receipt, updates today's stats. The main Kivo balance is unchanged until the owner withdraws.

Refused: logs a refused `shop_sale` tx (`amountUsd: -amount`, `mode: 'test'`, `refusalReason`, `sellerKeyId` if terminal), moves **$0.00**, and shows the reason inline on the till.

**Pause in one tap:** owner pauses/reopens in More; while paused every till sale is refused (terminal sees "Shop paused by {ownerName}, charging is blocked until the owner reopens it.").

## Terminals, handover authority with limits (phone pairing)

- **Pair a phone** (owner: More → Terminals → Pair a phone):
  - Pick a Family Allowance key (e.g. `Sam (Uni Brother)`); the helper must already have a profile/key (Keys → Give an Allowance).
  - Phone name (default `Sam’s phone`), per-sale and daily limits (default = shop limits; must be within shop limits).
  - **Create pairing code** → one-time **6-character code** (alphabet without ambiguous chars), shown in 6 boxes + **QR** (`/shop?pair=CODE`). Countdown shows “Works once, for 09:59”; code expires after **10 minutes**; **New code** regenerates (replacing the pending one). Pending code is stored in the ledger (`shop.pendingPairing`) until redeemed/expired/replaced; Terminals sheet shows “Pairing code pending, View code”.
  - Helper side: helper opens their own Kivo profile (ownership flow: Keys → Open Sam's wallet) → **Me → Shop terminal** shortcut shows “Pairing code waiting, enter it in Shop” → `/shop` guard has **Pair this phone as a shop terminal** card with `#terminal-code` input → enters code → **Pair this phone**. (Owner shortcut in the code sheet: **Open {Sam}’s wallet to enter code**.) Wrong code → “That pairing code isn’t valid…”; expired → cleared + “That code expired…”; different family member → “This pairing code is for a different family member’s phone.”; one-time → consumed on success (`pendingPairing: null`, terminal appended).
  - After pairing, `/shop` renders the **terminal workspace** for that profile: Today (stats, checklist, limits + “Your terminal · Sam's phone: ≤ $20.00 per sale · ≤ $25.00 per day ($X left today)”, address), Sales, Charge, Stall (read-only menu). **No More tab; no Withdraw button; no Shop balance card; no product add/remove**; context guards block settings/pairing/products/pause/withdraw for dependent profiles.
- **Remove** in Terminals list: one tap → terminal removed, helper’s `/shop` immediately returns to the owner guard, Home card gone, Me shortcut shows “Enter a pairing code…” again.
- Helper note: “You’re using a paired terminal (Sam's phone) for Blos shop. You can take payments and see sales, only Amara can change limits, products or terminals, pause the shop or withdraw. Money lands in the owner’s shop balance, never on this profile.”
- Legacy migration: older stored `helperKeyId` normalises to one terminal named “Paired phone” with shop-level limits.
- **Limit:** pairing binds the helper’s profile on this browser’s shared ledger; standalone invite wallets cannot pair (note shown); cross-device phone pairing is coming soon.

## Withdrawing the shop balance to main Kivo balance

- Owner-only `withdrawShopBalance(amountUsd)`: validates owner role, shop exists, `amount > 0`, `amount ≤ shop.balanceUsd` (`You can withdraw up to $X…` / `Shop balance is empty, take a payment first.`).
- Success: `shop.balanceUsd −= amount` (zeroed when taking all), owner `balanceUsd += amount`, logs a settled `shop_withdraw` tx (`amountUsd: +amount`, `mode: 'test'`, title `Shop balance → Kivo wallet`), receipt **Shop balance withdrawn**, toast `Withdrew $X from {shop} to Kivo balance`.
- Sheet: amount defaults to full shop balance, **Use full balance**, live “Main Kivo balance after”, button `Withdraw $X to Kivo balance`.
- Helpers/terminals are blocked by context guard and UI.

## Stall menu & Kivo Pay

- Stall starts closed (`stallOpen: false`). Owner Stall tab shows **Open your first stall** onboarding (3 steps) + **Open a stall** sheet (Stall name/tagline prefilled from shop, **Open my stall**). Terminal sees “Stall isn’t open yet, ask the owner”.
- After opening: QR + `/stall?s=<base64url>` link (payload `{ v:1, n: shop name, t: tagline, p: [{n, priceUsd}] }`, no keys, balance or receipts), Copy/Share, menu products (owner add/remove up to 24; terminal read-only).
- `/stall` is a public route (no unlock needed): shop name, tagline, menu; each item has **Pay with Kivo** linking to `/pay?to=<shop>&amount=<price>&memo=<item>` → Kivo Pay scanned sheet (payer can pay from wallet or allowance key, live/sandbox as usual).
- **Coming soon:** external stall orders paid on the customer’s phone don’t sync back to the owner’s shop ledger/checklist; till sales on the device are recorded instantly.

## Developers (coming soon)

More → Developers opens an honest placeholder sheet: Secret keys, Webhooks, Recent events each marked **Soon**, with the note “This test shop doesn’t issue API keys, webhooks or developer events yet, nothing is stored or sent. Real developer tools arrive with the merchant acquiring backend.”

## Receipts & Activity

- Types `shop_sale` and `shop_withdraw`, always `mode: 'test'`; `shop_sale` has `title: "{shop name} · Shop sale"`, memo `Till sale[ · by {phone name}][ · {note}]`, `sellerKeyId` for terminal sales; `shop_withdraw` has `title: "Shop balance → Kivo wallet"`, memo `Shop withdrawal · test`, positive amount.
- TxRow: sky Store icon, label **SHOP** (refused → **REFUSED**).
- ReceiptModal: shop sale settled → **Shop sale recorded**, sky note *"Test shop sale, simulated customer payment credited to your shop balance in Test Dollars. Withdraw it to your main Kivo balance anytime. No real customer, real money or Fiber payment is involved. Real merchant acquiring is coming soon."*; withdrawal → **Shop balance withdrawn**; refused → **Blocked by shop limits** (*"No test sale was recorded. $0.00 moved."*). Mode chip **Shop · test (simulated)**, From **Customer (test sale)** / **Shop balance (test)**, Sale check / Withdrawal, Routing fee **$0.00 (test shop, no fee)**.
- Activity: settled shop sales count as **money in**; `shop_withdraw` is excluded from the summary as an internal move so withdrawals are not double-counted; refused attempts are excluded and shown under Refused. `My Spend` includes shop sales and withdrawals.
- **Zero `/api/fiber/pay` calls** are made by shop till/stall/withdraw/pairing operations in live mode.

## Data model & storage

Stored inside the wallet ledger (`WalletData.shop` in `kivo.wallet.v3` real / `kivo.wallet.demo.v3` demo; synced across tabs via `storage` events):

```ts
interface ShopProduct { id: string; name: string; priceUsd: number; }
interface ShopTerminal {
  id: string; keyId: string; name: string;
  perSaleLimitUsd: number; dailyLimitUsd: number; pairedAt: string;
}
interface PendingPairing {
  code: string; keyId: string; name: string;
  perSaleLimitUsd: number; dailyLimitUsd: number;
  createdAt: string; expiresAt: string; // 10-minute TTL, single use
}
interface ShopState {
  id: string; name: string; tagline: string; openedAt: string;
  paused: boolean;
  perSaleLimitUsd: number; // default 25
  dailyLimitUsd: number;   // default 100
  products: ShopProduct[]; // max 24
  terminals: ShopTerminal[]; // max 8
  pendingPairing: PendingPairing | null;
  stallOpen: boolean;
  balanceUsd: number;
  address: string;
}
```

`WalletTransaction` adds `shop_sale | shop_withdraw` types and `sellerKeyId?: string`; wallet-level `address`/`createdAt` live on `WalletData` (see [WALLET_ADDRESS.md](WALLET_ADDRESS.md)). Existing wallets/shops normalise with safe defaults (legacy `helperKeyId` → terminal; `stallOpen` falls back to `products.length > 0`).

## Code map

- `src/lib/shop.ts`, shop/terminal/pairing types, constants (`SHOP_PAIRING_TTL_MS`, `SHOP_MAX_TERMINALS`), `generatePairingCode`, `shopSalesToday`, `shopTerminalSalesToday`, stall payload encode/decode (`buildStallLink`, `decodeStallToken`).
- `src/lib/address.ts`, Fiber-style test address generation/formatting used for wallets and shops.
- `src/context/WalletContext.tsx`, `shop`, `isShopHelper`, `shopTerminal`, today totals; `openShop`, `updateShopSettings`, `setShopPaused`, `addShopProduct`, `removeShopProduct`, `openShopStall`, `createShopPairing`, `redeemShopPairing`, `removeShopTerminal`, `recordShopSale` (shop + terminal limits; credits `shop.balanceUsd`), `withdrawShopBalance`; normalisation/migration.
- `src/app/shop/page.tsx`, landing + open-shop sheet; workspace (Today/Sales/Charge/Stall/More), teal Shop balance + Shop address cards, Withdraw sheet, Stall onboarding + open sheet, Terminals sheet (list / pair form / code + QR + countdown), Developers sheet, More menu + Settings; helper guard with Pair this phone form.
- `src/app/stall/page.tsx`, public stall menu with Kivo Pay links.
- `src/app/me/page.tsx`, `src/app/page.tsx`, `src/components/DependentHome.tsx`, Me Shop terminal shortcut, Home/Me Shop entries, dependent Home Shop terminal card.
- `src/components/ReceiptModal.tsx`, `src/components/TxRow.tsx`, `src/app/activity/page.tsx`, shop receipts/labels/summary; `src/components/TealCard.tsx`, `DollarCardVisual`, `BalanceCard`, shared teal card design.

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

Playwright (`shop-test.mjs`), local live-mode app + demo, **all 14 sections passed with zero page/console errors** and **zero `/api/fiber/pay` calls**:

- Landing + test-shop disclosure → opened **Blos shop** ($25/$100 defaults; own separate address + $0 shop balance; no terminals; stall closed); checklist 1 of 4.
- First till sale **$12.50** (“Bread + milk”) → receipt “Shop sale recorded” credited to shop balance; **shop balance $12.50, main Kivo balance $0**; checklist 2 of 4; shop address short + QR + **Copy copies full address**.
- **$30 refused** (per-sale $25); 3 × $25 accepted; **$15 refused** ($12.50 left today); **$12.50 accepted** → Taken today **$100.00**, shop balance $100, main $0; Withdraw to Kivo visible.
- **Pause** → $5 refused, logged; **Reopen**; limits edited to **$40 / $150**.
- **Stall onboarding** (“Open your first stall” + 3 steps + **Open a stall**) → sheet prefilled “Blos shop” → **Open my stall** → stall QR/link + products (Jollof rice $8.50, Chicken $6.00) → public tab stall menu → **Pay with Kivo** href `/pay?to=Blos%20shop&amount=8.50&memo=Jollof%20rice` → Kivo Pay sheet for Blos shop $8.50.
- Created Sam allowance key → More → **Terminals** (empty state) → **Pair a phone** form (Sam default, phone name “Sam's phone”, limits **$20 / $25**) → **Create pairing code**: 6 boxes, code `/^[A-Z0-9]{6}$/`, QR, “Works once, for 09:59”, pending pairing stored with keyId/name/limits.
- Sam’s profile: Home terminal card absent → Me shows **Shop terminal · Pairing code waiting** → `/shop` guard “Shop is run by Amara” → wrong code `AAAAAA` refused → correct code **Pair this phone** → terminal workspace (“Paired terminal · Sam's phone for Blos shop.”), terminals[0] limits $20/$25, pending cleared, **no More tab / no Withdraw**; Today shows terminal limits ($25.00 left today) + helper note.
- Terminal till: **$25 refused** over its $20 per-sale cap (sellerKeyId logged); **$15 accepted** (shop balance $115); **$15 refused** over its $25 daily cap ($10.00 left today); **$10 accepted** → shop balance **$125**; helper/terminal never touches main balance. Checklist **4 of 4**.
- **Remove** terminal in More → Terminals → **No terminals yet**; Sam’s helper card gone, `/shop` shows owner guard, no till.
- **Withdrawals**: $50 then **Use full balance** $75 → main Kivo balance **$125**, shop balance **$0**; receipts “Shop balance withdrawn” (test shop, not Fiber).
- Activity: 7 settled sales + 2 withdrawals labelled **SHOP**, refused attempts logged; summary **net +$125.00, money out $0.00** (withdrawals excluded, not +$250.00); zero Fiber pay calls.
- Demo: **Mama’s Kitchen** opened; $10 sale → **demo shop balance $10**, main demo balance **$45** untouched, demo storage only, zero Fiber pay calls.

Related suites: `address-test.mjs` (Me You card teal card, Receive address, distinct wallet/demo/invited addresses), savings/card/onboarding-household regressions all pass.

Production (`prod-shop-check.mjs`): Me You card + copy, open shop, $12.50 till sale → shop balance, stall onboarding + product + public stall page + Pay with Kivo, Terminals empty → Pair a phone form → 6-char code + QR ($20/$25) → Sam redeems from Me → terminal till, $15 sale → shop balance $27.50, terminal has no More/Withdraw, owner removes terminal, shop address shown, withdraw $27.50 → main Kivo balance $27.50 / shop $0; demo Mama’s Kitchen $10 sale → demo shop $10 / main $45; zero errors, zero Fiber calls.
