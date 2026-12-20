# Landing page: structure, copy rules and verification

`/` is the locked landing page (`src/components/landing/LandingPage.tsx`). When a wallet is unlocked, `/` is the app Home; the landing only shows while locked or when no session is open. Mock phone screens live in `src/components/landing/PhoneMocks.tsx`. Page metadata (`title`, description, Open Graph, Twitter) is in `src/app/layout.tsx`.

_Last updated: 19 December 2026 (post-audit copy pass)._

## What is on the page

| # | Section | Current content |
| --- | --- | --- |
| 1 | Header | Kivo mark, nav dropdowns (Personal, Shops, Developers, Help), **Open Kivo** CTA, Log in when a passkey exists; hamburger menu on mobile |
| 2 | Hero | Pill: **Testnet build** · "Hosted demo runs in Interactive Sandbox" (links to `#film`), second link "See the live two-node Fiber Testnet run". H1 "Give out a key, not your wallet." Subhead: passkey family wallet built for Fiber Network testnet; 4:15 film shows a live run on two local testnet nodes; hosted demo runs in Interactive Sandbox; "Test Dollars only, no real money." Buttons: Create my wallet / Open my wallet, Open a shop, Try the demo, Restore a wallet with your recovery phrase |
| 3 | Hero phone showcase | Three phone mock-ups: Home, Keys and Activity; Activity items are labelled `Sandbox`; the paid receipt mock is labelled `Live Fiber Testnet · film` with `0xb3ff…eea3e · measured by the node` |
| 4 | Keys section | Key cards, rules chips, freeze control |
| 5 | Pay section | "Pay a shop in about a second." Copy explains the film's live two-node run vs hosted Interactive Sandbox ledger; bullets cover Kivo Codes, server policy checks before any payment, live receipts with real hash/latency (see the film), and single configured recipient node (payee is a policy label) |
| 6 | Film section (`#film`) | Dark card with the film poster (`public/demo-poster.webp`, copied from `docs/media/demo-poster.webp`) linking to the GitHub Release MP4; heading "See the live two-node Fiber Testnet run."; 205 ms / $0.00 measured fee / real payment hash; recorded hash `0xb3ff…eea3e`; single configured recipient node; hosted demo Interactive Sandbox only; buttons Watch the film (MP4) and Film + captions (Release) |
| 7 | Carousel ("Get to know Kivo") | Allowances, AI agents, Cross-border (note: "Preview · FX shown, not paid out"), Get paid, Family shop ("Test-mode preview") |
| 8 | Details / currency | Show it in / How it settles tabs; currency tiles are display only, payments settle in Test Dollars; settlement tiles label the hosted link Interactive Sandbox |
| 9 | Security | Heading **"Your device, your passkey, your rules."** Body covers passkey unlock, 12-word phrase + encrypted backup, and the threat model: hosted demo is sandbox only, policy state lives in an opaque server-side session, production custody with client-side signing is roadmap. Four points: passkey + recovery phrase; Rules checked before dispatch (server Policy Layer, moves $0.00, state from sealed session not request); Checked before every tap (no Fiber RPC on refusal); One configured recipient in this build (live settles to the single configured recipient node; multi-payee routing roadmap) |
| 10 | Kivo for shops | "Your phone is the till." Copy states shop, stall and till move Test Dollars in the local ledger and never call the Fiber pay route; test-mode preview today |
| 11 | Developers | "One POST to pay. A real hash back." Copy explains intent-only request, sealed session policy state, live hash/fee/latency, hosted sandbox returns `"mode": "sandbox"`. Tabs: Charge (intent-only curl with cookie, example from a local two-node Fiber Testnet run with the real full hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e`, `latencyMs: 205`, `routingFeeUsd: 0`, `recipientMode: "single_configured_demo_node"`), Receive (live-only, no fake hash), Status (live-only, reads the recipient node) |
| 12 | FAQ | What is Kivo; Does the hosted demo send real payments (Interactive Sandbox; server Policy Layer; 401/403 on live without owner session); Is testnet a limitation (expected environment; small group of real testnet users, owner-reported; testnet only, no real funds); What is a key; Where does my money sit; What is real and what is a preview (single configured recipient node, multi-payee routing roadmap); What does it cost; What if I get a new phone; Is Kivo a bank |
| 13 | Get started | Create my wallet / Open Kivo on the web, Open a shop |
| 14 | Footer | Link columns; `Built on Nervos CKB · Fiber Network testnet` (adds `· live` only when a local node answers); disclaimer naming prototype, no real value, test-mode previews and roadmap, FX/payout not live, single configured recipient node, multi-payee routing roadmap, hosted Interactive Sandbox, testnet expected environment |

## Copy rules

- Never describe the hosted link (`kivo-ashen.vercel.app`) as live Fiber. It runs in Interactive Sandbox; live mode is the local two-node testnet shown in the film.
- Keep "Test Dollars only, no real money" above the fold.
- Do not claim "Only you can move your money" or "Limits that hold". Say what the code does: rules are checked before dispatch, refused spends move $0.00, and the threat-model line names what is still roadmap.
- Live routing honesty: every live payment settles to the single configured recipient node; the payee is a policy label, not a routed destination. Multi-payee routing is roadmap.
- Developer samples must match the real API: intent-only pay body (no `rules`, `key` or `ownerBalanceUsd`), real recorded hashes only, context caption for any live example.
- Previews (card, savings, shop, stall, cash out, FX/payout) stay labelled test-mode, simulated, demo or roadmap. Do not imply real FX, real card issuing, real yield or real payee routing.
- Plain English, no em dashes, no hype. Do not invent user counts, testimonials, logos or partners.

## Verification (19 December 2026, deployed production)

The landing page at **https://kivo-ashen.vercel.app** (Vercel production deployment from `main`; the initial audit-fix merge HEAD was `66f9a96`, and later commits are docs/receipts plus the qualitative FAQ phrasing below) was verified from the deployed URL, not only a local build:

- **Hosted HTTP probes (C9, `scripts/hosted-evidence.mjs`, 9/9 pass):** `GET /` returns 200 with the new metadata naming Interactive Sandbox and Test Dollars only; `GET /api/fiber/status` returns `mode: "sandbox"` with both local Fiber RPCs unreachable; `POST /api/wallet/session` issues an HttpOnly; SameSite=Lax; Secure cookie with `liveAuthorized: false`; in-cap $1.50 settles in sandbox with `recipientMode: "single_configured_demo_node"` and updates server spent 1.50 -> 3.00 / balance 45 -> 43.50; $12.00 returns 403 `KEY_TAP_LIMIT` with the session unchanged; a tampered body (`key`, `rules`, `ownerBalanceUsd`) returns 400 `POLICY_STATE_NOT_ACCEPTED`; no session returns 401 `SESSION_REQUIRED`; invalid payment expiry and invalid session-snapshot expiry return 400; owner sync preserves server spent 3.00. Receipts in `evidence/receipts/hosted/`.
- **Hosted browser check (C10, `scripts/hosted-browser-check.mjs` with `playwright-core` in headless Chromium, 61 assertions pass):** desktop 1440x900, mobile 430x932 and 390x844. Hero pill says "Testnet build" / "Hosted demo runs in Interactive Sandbox"; subhead adds mode context and "Test Dollars only, no real money"; film section poster loads (1920px wide) and the demo-v2 MP4, SRT and voiceover MP3 Release links return 200/206; old strings "Kivo settles on Fiber Testnet", "Only you can move your money", "Limits that hold" and fake hash `0x3f7a9c2e` are absent; developer Charge tab shows the real full live-run hash, latencyMs 205 and `recipientMode` with no `rules` in the request; Receive/Status tabs show no old fake hash.
- **Hosted Try the demo flow (same run, no passkey):** opens the seeded demo wallet and an opaque server session (`liveAuthorized: false`); Keys -> Spend $1.50 settles in Interactive Sandbox (HTTP 200, `mode: "sandbox"`, 64-hex sandbox hash, `recipientMode`, $0.00 fee, receipt modal displays "Interactive Sandbox receipt, simulated for this demo. No testnet funds moved."); server session spent 1.50 -> 3.00 and balance 45 -> 43.50; Try $12.00 returns 403 `KEY_TAP_LIMIT` (session unchanged); Freeze key syncs `frozen: true` and the next Spend $1.50 returns 403 `KEY_FROZEN` (spent 3.00 and balance 43.50 unchanged). Mobile 390px also opened Try the demo into Home.
- Zero horizontal overflow and zero em dashes in rendered copy; zero console/page errors after filtering expected 403 refusal resource logs. Screenshots: `evidence/receipts/hosted/screenshots/`; receipt: `evidence/receipts/hosted/hosted-playwright.txt`.
- Local audit on the same build also re-verified recovery onboarding/backup download and `/restore` (62-assertion local script, not committed; see `docs/RECOVERY.md`), and the post-guard live Fiber UI run on the local live-mode build passed 52 assertions across 3 fresh synthetic test wallets (`scripts/live-testnet-check.mjs`; see `evidence/live-runs.md`).

The committed automated suite is Vitest (`npm test`: 240 tests in 9 files; see `src/lib/__tests__/` and `src/app/api/__tests__/`) plus the committed browser evidence scripts `scripts/hosted-browser-check.mjs` and `scripts/live-testnet-check.mjs` (both need Chromium and run outside CI).

## Files

- `src/components/landing/LandingPage.tsx`: content arrays (`CODE_TABS`, `FAQS`, `SECURITY_POINTS`, `FILM_URL`, `FILM_RELEASE_URL`), hero, film section, sections, footer.
- `src/components/landing/PhoneMocks.tsx`: phone mock-ups (hero activity labelled Sandbox; paid receipt mock labelled "Live Fiber Testnet · film").
- `src/app/layout.tsx`: title, description, Open Graph and Twitter metadata (names Interactive Sandbox and Test Dollars only).
- `public/demo-poster.webp`: poster shown in the film section (copied from `docs/media/demo-poster.webp`).
- Evidence for the numbers: `evidence/claims.json`, `evidence/receipts/`, `evidence/live-runs.md`.

## README screen gallery (not on the landing page)

The whole-app screenshots live in the README only, in **The whole app in 60 seconds**; the capture script, coverage and rules are documented in [README_SCREENS.md](README_SCREENS.md). The landing page described above is unchanged: no tour, screen-map section, preview row, judge deep links or screenshots are added to it.
