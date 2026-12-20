# README screen gallery: "The whole app in 60 seconds"

The landing page (`https://kivo-ashen.vercel.app`) stays the pre-tour landing: no tour, screen map or screenshot gallery is added to the site. The whole-app screen showcase lives in the **README only**, in the section **The whole app in 60 seconds** (`README.md`, right after "What it proves" and before the product story).

## What is in the gallery

33 real captures of the app in demo mode, saved as compressed WebP under `docs/media/screens/` (660x1428, downscaled from 390x844 viewport Chromium DPR 2 screenshots, quality 68). Gallery total: **33 files, 1,300,500 bytes (1.24 MiB / 1,270.0 KB)**, largest file 58.1 KB (`shop-stall.webp`), smallest 26.1 KB (`keys-agent-form.webp`). The committed files were captured from the hosted production deployment `https://kivo-ashen.vercel.app` (Interactive Sandbox, pre-tour landing) on 20 December 2026 with `README_BASE_URL=https://kivo-ashen.vercel.app HOSTED_IP=64.29.17.67 node scripts/capture-readme-screens.mjs`; the same command without `README_BASE_URL` regenerates them from the local production build. One further gallery cell reuses the existing recorded live-mode receipt `docs/media/receipt-live.webp` (not part of the 1.24 MiB folder).

Each cell in the README table has an image, the screen name, a mode tag and a one-line caption. Captured screens and the coverage they provide:

| README cell | File | Mode tag | What the judge sees |
| --- | --- | --- | --- |
| Home | `home.webp` | Interactive Sandbox | $45.00 Test Dollars, quick actions, savings at $0.00, Sam’s weekly allowance, Wallet Rules shortcut |
| Keys & limits | `keys.webp` | Interactive Sandbox | Sam’s allowance key: $1.50 spent of $30.00/week, $10.00 max/tap, ends Dec 20 2027, Freeze switch, Spend $1.50 / Try $12.00 |
| Give an Allowance | `allowance-form.webp` | Interactive Sandbox | Form sheet: recipient, weekly/daily period, end date, cap and max per tap, preview with the $50 global ceiling and allowlist |
| Allowed $1.50 receipt | `keys-settled.webp` | Interactive Sandbox | “Payment settled −$1.50”, “Interactive Sandbox receipt, simulated for this demo”, $0.00 fee, mode Interactive Sandbox |
| Refused $12.00 tap | `keys-refused.webp` | Interactive Sandbox | “Blocked: Exceeds Sam (Uni Brother)’s $10.00 max per tap.”, $0.00 moved |
| Wallet Rules | `rules.webp` | Interactive Sandbox | $50 global max per tap, $30 default weekly allowance, $25 passkey threshold, allowlist on |
| Panic Switch on | `rules-frozen.webp` | Interactive Sandbox | Panic Switch: Freeze All Keys on, “All keys are blocked right now, every key spend returns PANIC_FREEZE.” |
| Frozen refusal | `frozen-refusal.webp` | Interactive Sandbox | Spend $1.50 refused with “Blocked: Panic Freeze is active in Wallet Rules.” |
| Pay · Scan | `pay-scan.webp` | Interactive Sandbox | Scan tab: camera fallback, paste link, upload QR, Show my code instead, demo Kivo Codes |
| Corridor quote | `corridor.webp` | Simulated preview | Pay → Send to Ada: $25.00 ≈ ₦40,000 at 1 USD = ₦1,600, “Simulated in Interactive Sandbox” |
| Corridor receipt | `receipt-corridor.webp` | Simulated preview | $5.00 → ₦8,000 corridor band, reference rate note, Sandbox receipt notice, payout rail coming soon |
| Receive · Kivo Code | `pay-receive.webp` | Interactive Sandbox | $10.00 request, QR, Kivo Code link, share/copy |
| Receive on Fiber | `receive-invoice.webp` | Interactive Sandbox | Wallet address + “Interactive Sandbox invoice”, “not payable on Fiber Testnet” |
| Add money | `add-money.webp` | Interactive Sandbox | “Demo mode” banner, placeholder Fiber address, “Add Test Dollars” faucet button |
| Activity & receipts | `activity.webp` | Interactive Sandbox | December net +$38.50; SANDBOX and REFUSED labels, “no funds moved” on refusals |
| Recovery phrase | `recovery.webp` | Interactive Sandbox | “Demo wallets don’t need a backup” in the demo wallet |
| Restore wallet | `restore.webp` | Interactive Sandbox (works without a wallet) | Empty 12-word phrase + encrypted backup form |
| Restore preview | `restore-preview.webp` | Interactive Sandbox | Throwaway synthetic backup unlocked: “Backup unlocked · Ready to restore”, $25.00, 1 key, 1 receipt, no phrase shown |
| Shop | `shop.webp` | Test preview | “Open a shop” landing with limits, phone pairing, shop balance and stall features |
| Shop Today | `shop-today.webp` | Test preview | Demo Corner Shop after one $5.50 sale: taken today $5.50, shop balance $5.50, fees $0.00, 2 of 4 set up |
| Till keypad | `shop-till.webp` | Test preview | Charge tab: $5.50, note “Lunch”, “Customer pays $5.50 in Test Dollars · simulated” |
| Shop sale receipt | `shop-sale-receipt.webp` | Test preview | “Shop sale recorded +$5.50”, “Test shop sale, simulated customer payment…”, Mode: Shop · test (simulated) |
| Stall & QR | `shop-stall.webp` | Test preview | Stall QR + shareable link for Demo Corner Shop |
| Stall menu | `shop-menu.webp` | Test preview | Jollof rice $8.50, Grilled chicken $6.00, Fried plantain $3.00, Add to menu form |
| Staff phone terminal | `shop-terminal.webp` | Test preview | Pair a phone form: family key, phone name, per-sale/daily limits, Create pairing code (no code shown) |
| Savings | `savings.webp` | Simulated preview | Personal pot $0.00, “TEST YIELD · SIMULATED”, “About 1.2% a year lately”, not a promise |
| Family savings | `savings-family.webp` | Simulated preview | Family pot $0.00, same simulated yield labels |
| Family payout plan | `savings-payout.webp` | Simulated preview | $20 monthly on the 20th at 09:00, next payout Jan 20 2027, capped by the Family balance |
| Dollar Card | `card.webp` | Simulated preview | “Dollars for subscriptions, anywhere.”, TEST CARD, ISSUER COMING SOON, Get my card |
| Dollar Card issued | `card-issued.webp` | Simulated preview | Test card ···· 6964, balance $0.00, ID check done (test), up to $150.00/day, Top up / Freeze |
| CKB / Fiber | `ckb.webp` | Interactive Sandbox | “Interactive Sandbox · no live CKB data”, live mode note |
| Local Fiber Testnet receipt | `../receipt-live.webp` (existing) | Local Fiber Testnet (film/recorded) | Earlier recorded two-node run: $1.50 settled in 205 ms, $0.00 measured fee, full hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e` |
| New agent key | `keys-agent-form.webp` | Interactive Sandbox | “A capped key for your AI agent.”, $10/day, $2 max per request, end date |
| Agent key | `keys-agent.webp` | Interactive Sandbox | Claude Research Agent in Agent keys: $0.00 of $10.00/day, $2.00 max/tap, Spend $1.00 / Try $5.00 |

## Regenerating the captures

```bash
npm run build
node scripts/capture-readme-screens.mjs
```

- Requirements: `playwright-core` (devDependency) plus a Chromium/Chrome binary found by `scripts/lib/find-chrome.mjs` (`CHROME_PATH`, installed Chrome/Edge, or Playwright cache), and Python 3 with Pillow for `scripts/lib/webp_pack.py`.
- The script starts the local production build (`next start`) on a free port, unless `README_BASE_URL` is set. It uses `http://localhost:<port>` with `--host-resolver-rules=MAP localhost 127.0.0.1` so WebAuthn works for the throwaway wallet. To capture the same gallery from the hosted production deployment instead: `README_BASE_URL=https://kivo-ashen.vercel.app HOSTED_IP=64.29.17.67 node scripts/capture-readme-screens.mjs`.
- It unlocks the seeded demo wallet with **Try the demo** and walks the real UI: Home; Keys; Give an Allowance sheet; Spend $1.50 (receipt); Try $12.00 (refusal); Wallet Rules; Panic Switch on; Spend $1.50 while frozen; Pay Scan; Pay Receive + invoice; Add money; Savings Personal + Family + payout plan; Dollar Card before/after the test ID check; corridor quote; a $5.00 corridor send to Ada (receipt); Activity; Recovery; Shop (open Demo Corner Shop, one $5.50 till sale + receipt, open the stall, add three menu items, phone pairing form); New Agent Key form + created agent key; CKB. Toast messages are waited out so they do not cover a captured screen.
- Restore screens use clean contexts: the empty `/restore` form, then a throwaway synthetic wallet created through the real onboarding (virtual WebAuthn authenticator), named “Demo Restore”, funded $25 from the Test Dollar faucet, given one key “Demo Nephew”, and backed up from `/recovery` via **Download backup**. The backup stays in the OS temp directory and is deleted when the script ends; the 12-word phrase is only read from that throwaway browser context into memory to unlock the backup in another clean context and is never printed, logged, committed or visible in a screenshot (the preview replaces the phrase form, and the script asserts no phrase field is present before capturing).
- It packs frames with `scripts/lib/webp_pack.py` (`--quality 68 --max-width 660 --max-kb 140 --max-total-kb 1400`) and only then replaces `docs/media/screens/`. Totals and per-file sizes are printed; any browser console/page error fails the run (expected 403/401 refusal logs are filtered).

## Rules for the gallery

- Screenshots must come from the real app UI in demo mode (or the throwaway synthetic wallet for the restore preview), never mock-ups. Re-run the capture after UI copy changes instead of editing images.
- Demo data only: Kivo Owner, Sam (Uni Brother), Demo Niece, Demo Corner Shop, Demo Restore, Demo Nephew, Claude Research Agent; the phone numbers/accounts shown come from the seeded demo contacts or synthetic card details. No real recovery phrases, passkeys, tokens, cookies, pairing codes or personal data appear; the staff-terminal capture shows the pairing form, not a generated pairing code.
- Keep the folder light: the packer fails above 140 KB per file or 1.4 MB total. At the time of writing the 33 files total 1,300,500 bytes (1.24 MiB).
- Mode honesty: every cell carries a mode tag; Interactive Sandbox is the hosted demo, Test preview is the test shop ledger (no real acquiring), Simulated preview is the test card / simulated yield / FX payout preview, and the live receipt is Local Fiber Testnet (film/recorded), settling to the single configured recipient node with the payee as a policy label. API keys and webhooks stay roadmap.
- The landing page is not changed by this gallery; `docs/LANDING_PAGE.md` documents the pre-tour landing.
