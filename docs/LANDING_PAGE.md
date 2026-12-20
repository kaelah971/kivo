# Landing page: judge tour, screen map, copy rules and verification

`/` is the locked landing page (`src/components/landing/LandingPage.tsx`). When a wallet is unlocked, `/` is the app Home; the landing only shows while locked or when no session is open. Mock phone screens live in `src/components/landing/PhoneMocks.tsx`. Page metadata (`title`, description, Open Graph, Twitter) is in `src/app/layout.tsx`.

_Last updated: 20 December 2026 (Judge Tour + screen map + demo deep links)._

## Judge entry points

The landing is built so a judge can see the whole product in about 60 seconds without signup or passkey, while staying honest about what is hosted (Interactive Sandbox) and what is film (Local Fiber Testnet, recorded on two local nodes).

| Entry point | Where | What it does |
| --- | --- | --- |
| **Take the 60-second tour** | Hero button row (`tour-cta-hero`), header **60-sec tour** pill (`tour-cta-header`, md+), mobile menu, screen-map section (`tour-cta-map`), `#start` section (`tour-cta-start`) | Opens the 10-step tour overlay (`/` + `?tour=1&step=<id>` in the URL). Closing removes `tour`/`step` again. |
| **60-second path** chips | Hero, under the CTA row (`fast-path`): Keys & limits → $1.50 settles → $12.00 refused → Freeze everything → Fiber Testnet film | Each chip opens the tour directly on that step, then **See all 12 screens ↓** jumps to `#app-map`. |
| **`?tour=1` / `?tour=1&step=<id>`** | Direct URL (landing opens when locked) | Opens the tour on step 1 or on the named step (`home`, `keys`, `within-cap`, `refusal`, `rules`, `pay`, `recovery`, `shop`, `previews`, `film`; a 1-based number also works; unknown values fall back to step 1). Autoplay starts unless the visitor prefers reduced motion. |
| **`/?demo=<surface>`** | Any card's shareable `href` (`${base}/?demo=keys`, `?demo=keys-refusal`, ...) | Bootstraps the seeded demo wallet (no passkey) and replaces the URL with the target screen; a `?tip=` parameter shows a one-line judge tip. Unknown ids are ignored. |
| **Screen map** (`#app-map`) | Header nav **Screen map**, hero **See all 12 screens ↓**, footer **Screen map** | 14 cards with a mode tag and an **Open this screen** link. |
| **In-app judge chip** | Top of every unlocked demo screen (`data-testid="app-tour-chip"`, inside `MobileShell`), hidden on `/join`, `/restore`, `/stall*` | Reopens the same tour over the app; **Open this screen** navigates the already-unlocked demo directly and closes the tour. |

### Above the fold (measured on the deployed build)

- Desktop 1440x900: **Take the 60-second tour** sits in the hero button row between **Create my wallet** and **Open a shop** (y 575-629), and the **60-second path** row (y 729-799) is fully in the first viewport.
- Mobile 390x844: **Take the 60-second tour** is fully visible in the first 844 px (y 729-783). The 60-second path row sits below the fold on phones and is repeated as the **60-second route** row at the top of the screen map.
- Header shows **Screen map** and **Help** links plus the **60-sec tour** pill (md+) and **Open Kivo**; the mobile menu adds Screen map and Take the 60-second tour.

## The 10-step, 60-second Judge Tour

`src/components/JudgeTour.tsx` renders a `role="dialog" aria-modal="true"` overlay (portal to `document.body`, z-100) from the pure config in `src/lib/judge-tour.ts`. Autoplay durations sum to exactly 60,000 ms.

| # | Step id | Title | Mode tag | Autoplay | **Open this screen** target |
| --- | --- | --- | --- | --- | --- |
| 1 | `home` | One wallet for the whole family | Interactive Sandbox | 6.0 s | `/` (Home) |
| 2 | `keys` | Give out a key, not your wallet | Interactive Sandbox | 6.0 s | `/keys` |
| 3 | `within-cap` | $1.50 settles, and a receipt opens | Interactive Sandbox | 6.5 s | `/keys?tip=within-cap` |
| 4 | `refusal` | $12.00 is refused before anything moves | Interactive Sandbox | 6.5 s | `/keys?tip=refusal` |
| 5 | `rules` | Freeze every key in one tap | Interactive Sandbox | 6.0 s | `/me/rules?tip=freeze` |
| 6 | `pay` | Tap, scan, send or show your Kivo Code | Interactive Sandbox (note: cross-border FX/payout is a Simulated preview) | 5.5 s | `/pay?tab=send&to=Ada&tip=corridor` |
| 7 | `recovery` | Lose your phone, keep your wallet | Interactive Sandbox | 5.5 s | `/restore?tip=restore` |
| 8 | `shop` | A till with limits you control | Test preview (note: real merchant acquiring is roadmap) | 6.0 s | `/shop?tip=shop` |
| 9 | `previews` | Savings and card stay honest previews | Simulated preview (note: CKB page and Activity are Interactive Sandbox; card issuing is roadmap) | 6.0 s | `/savings?tip=savings` |
| 10 | `film` | Two local Fiber Testnet nodes, on film | Local Fiber Testnet (film/recorded) | 6.0 s | Release MP4 in a new tab (`window.open(..., 'noopener,noreferrer')`); the tour stays open |

**Behaviour**

- **Autoplay:** `requestAnimationFrame` timer per step; the progress bar (`role="progressbar"`, `aria-valuenow`) and the step counter fill in. It stops on step 10 (status "Finished", button becomes **Replay tour**); **Replay** restarts from step 1. Step changes update `/?tour=1&step=<id>` with `history.replaceState` (no extra history entries; closing strips `tour`/`step`).
- **Controls:** Prev / Play-Pause / Next, ten dot buttons (`aria-current="step"` on the active dot; only the active dot is in the tab order), and touch swipe left/right (> 48 px, horizontal) on the body for phones.
- **Keyboard:** `Escape` closes, `ArrowLeft` / `ArrowRight` change step, `Tab` / `Shift+Tab` wrap inside the dialog. Focus moves to the dialog on open and returns to the trigger on close (click, Esc or backdrop). Body scroll is locked while open.
- **Reduced motion:** `prefers-reduced-motion: reduce` opens the tour paused (button says **Play tour**); pressing Play starts autoplay.
- **Layout:** desktop two columns (phone screenshot on a warm stage, copy on the right, controls in a white footer with a 3 px progress track). Mobile stacks image above copy; the dialog fits inside 390x844 on steps 1 and 4 with the action button visible without scrolling.
- **Images:** 780x1688 WebP screenshots (`/tour/*.webp`) captured from the real app; step 10 uses the existing `/demo-poster.webp` poster on a dark stage. Every `<img>` has descriptive alt text. All ten step images are preloaded when the tour opens, so switching steps paints the screenshot immediately even on a slow connection.
- **Copy:** no em dashes; every step has a checked proof chip with only recorded or seeded numbers ($45.00 seeded balance, $30.00 weekly / $10.00 per-tap cap, $1.50 sandbox settle, $12.00 refusal with $0.00 moved, 205 ms / $0.00 measured fee / hash `0xb3ff…eea3` from the recorded two-node film run). Steps that mix in preview surfaces carry a visible `modeNote`; the hosted demo is never described as live Fiber.

## Screen map: "See the whole app" (`#app-map`)

Placed directly after the hero so it is the first section below the fold. It has the heading "Every screen, labelled and one tap away.", the `SCREEN_MAP_APP_COUNT` line ("12 real app screens, the recorded Fiber Testnet film and the roadmap"), a **Start the 60-second tour** button, the **60-second route** row, then a 3-column grid (`md:grid-cols-2 lg:grid-cols-3`) of 14 cards rendered by `ScreenMapCardView` in `LandingPage.tsx`:

- **12 app cards** (`home`, `keys`, `rules`, `pay`, `corridor`, `activity`, `restore`, `recovery`, `shop`, `savings`, `card`, `ckb`): phone screenshot (lazy-loaded, `width=780 height=1688`, cropped top 312 px in the card), mode tag, title, one-line description, optional honesty note, and **Open this screen** (`DemoLink`).
- **Roadmap card** (text only, spans two columns): real merchant acquiring, real card issuing, FX/payout rails, multi-payee routing, production custody/API keys/webhooks. No link.
- **Film card**: `/demo-poster.webp` (1920 px) linking to the release MP4; mode tag `Local Fiber Testnet (film/recorded)`.

Mode tags use one shared component (`src/components/JudgeModeTag.tsx`) with exactly five labels: `Interactive Sandbox`, `Local Fiber Testnet (film/recorded)`, `Test preview`, `Simulated preview`, `Roadmap`. Sandbox cards: Home, Keys & limits, Wallet Rules, Pay/Scan/Receive, Activity & receipts, Restore wallet, Recovery phrase, CKB & Fiber. Preview cards: Cross-border preview (Simulated), Shop & till (Test), Savings pots (Simulated), Dollar Card (Simulated). The film and roadmap cards are labelled as such.

## Deep links and judge tips

`DemoLink` (`src/components/DemoLink.tsx`) renders a Next `<Link href="/?demo=<id>">`. A plain left click calls `unlockWithDemo()` (seeded `kivo.wallet.demo.v3` + `kivo.session.v2` session, owner profile, no passkey), scrolls to the top and pushes the target path. Modified clicks (new tab, copy link) fall through to `/?demo=<id>`, which `LandingPage` resolves in a mount effect; `?demo=home` clears the query, external surfaces redirect, unknown ids are ignored.

| Surface id | Opens (after unlock) | Judge tip shown (`?tip=`) |
| --- | --- | --- |
| `home` | `/` | none |
| `keys` | `/keys` | none |
| `keys-within-cap` | `/keys?tip=within-cap` | "Try a $1.50 tap inside the cap" |
| `keys-refusal` | `/keys?tip=refusal` | "Try a $12.00 tap over the cap" |
| `rules-freeze` | `/me/rules?tip=freeze` | "Freeze every key in one tap" |
| `pay` | `/pay?tab=send` | none |
| `pay-corridor` | `/pay?tab=send&to=Ada&tip=corridor` | "Preview a cross-border corridor" |
| `activity` | `/activity?tip=activity` | "Receipts with mode labels" |
| `recovery` | `/recovery?tip=recovery` | "Demo wallets skip backup" |
| `restore` | `/restore?tip=restore` | "Try the restore screen" |
| `shop` | `/shop?tip=shop` | "Test-mode shop preview" |
| `savings` | `/savings?tip=savings` | "Simulated test yield" |
| `card` | `/card?tip=card` | "Test card, real issuing is roadmap" |
| `ckb` | `/ckb?tip=ckb` | "Honest CKB status" |
| `film` | Release MP4 (new tab) | none |

`JudgeTip` (`src/components/JudgeTip.tsx`, rendered by `MobileShell` above page content on unlocked pages and public `/restore`) reads the `tip` query param with `useSearchParams` inside a `<Suspense>` boundary. It only renders when the tip's route matches the current pathname, shows a dismiss button (which also strips `tip` from the URL with `replaceState`), and never mutates app state. Tips only tell the judge which real control to press; they never fake a settled or refused state. The refusal and receipt screenshots in the tour were captured by pressing the real **Try $12.00** and **Spend $1.50** buttons.

`AppTourChip` (`src/components/AppTourChip.tsx`) is rendered inline at the top of `<main>` in `MobileShell` when the unlocked wallet is the demo (`isDemo`) and the route is not `/join`, `/restore` or `/stall*`. It is a right-aligned pill row ("Judge tour · 60s"), so it never floats over buttons or cards. Pressing the pill opens `JudgeTour` over the app; step actions skip `unlockWithDemo()` when already unlocked as demo owner and `router.push` straight to the target.

## Capturing the screenshots

`scripts/capture-tour.mjs` regenerates the 15 images in `public/tour/` from the real production build (no mock-ups or edited screenshots):

```bash
npm run build
node scripts/capture-tour.mjs
```

What it does:

1. Starts `next start` on a free local port with `NODE_ENV=production` (or uses `TOUR_BASE_URL` if set).
2. Launches headless Chromium through `playwright-core` + `scripts/lib/find-chrome.mjs` at 390x844, DPR 2 (780x1688 pixels), `reducedMotion: 'reduce'`, light scheme. The floating in-app judge bar is hidden by one CSS rule (`[data-testid="app-tour-bar"]{display:none}`) for clean captures; nothing else is altered.
3. Opens the landing, presses **Try the demo** (no passkey), scrolls to the top and captures: `home`; `/keys` (`keys`); then presses **Spend $1.50** and waits for the real receipt sheet (`keys-settled`); closes it, presses **Try $12.00** and captures the Policy Layer refusal (`keys-refused`); `/activity` (now listing both real attempts, `activity`); `/me/rules` (`rules`), toggles **Panic Switch: Freeze All Keys** on (`rules-frozen`), then back off; `/pay?tab=send&to=Ada` (`pay`), fills `25` and centres the quote box (`corridor`); `/recovery`, `/shop`, `/savings`, `/card`, `/ckb` (waits for "no live CKB data"). `/restore` is captured in a second, fresh context with no wallet (`restore`).
4. Converts the PNGs to WebP with Pillow through `scripts/lib/webp_pack.py` (`quality=72`, `method=6`, 140 KB per-file limit, prints the total) and reports any browser console/page errors (expected 403/401 network logs from the refusal and pre-session probes are filtered).

Current output: 15 files, 780x1688, **710.7 KB total** (`activity` 45.6, `card` 48.3, `ckb` 55.4, `corridor` 45.1, `home` 58.7, `keys` 47.4, `keys-refused` 46.4, `keys-settled` 33.5, `pay` 42.5, `recovery` 31.9, `restore` 44.3, `rules` 52.1, `rules-frozen` 62.3, `savings` 39.9, `shop` 57.2 KB). The film card and tour step 10 reuse `public/demo-poster.webp`. All captures use synthetic seeded demo data (Kivo Owner, Sam (Uni Brother), Campus Cafe, demo contacts); no recovery phrase, passkey, token, secret or real personal data is on screen. Vitest checks the image headers and sizes (`src/lib/__tests__/judge-tour.test.ts`).

## Copy rules

- Never describe the hosted link (`kivo-ashen.vercel.app`) as live Fiber. It runs in Interactive Sandbox; live mode is the local two-node testnet shown in the film and receipts.
- Keep "Test Dollars only" above the fold. Every tour step, screen-map card and tip uses one of the five mode labels; preview surfaces (shop/till, savings, card, corridor FX/payout) say preview, simulated or test-mode wherever they appear, and FX/payout is never described as paid out.
- Previews (card, savings, shop, stall, cash out, FX/payout) stay labelled test-mode, simulated, demo or roadmap. Do not imply real FX, real card issuing, real yield or real payee routing.
- Live routing honesty: every live payment settles to the single configured recipient node; the payee is a policy label, not a routed destination. Multi-payee routing is roadmap.
- Do not claim "Only you can move your money" or "Limits that hold". Say what the code does: rules are checked before dispatch, refused spends move $0.00, and the threat-model line names what is still roadmap.
- Developer samples must match the real API: intent-only pay body (no `rules`, `key` or `ownerBalanceUsd`), real recorded hashes only, context caption for any live example.
- Plain English, no em dashes, no hype. Do not invent user counts, testimonials, logos, partners or stats. Tour/screen-map copy and UI use only seeded demo numbers or numbers in `evidence/claims.json`.

## Verification (20 December 2026, deployed production)

The tour, screen map and deep links were verified against the deployed site, not only a local build. Production deployment for commits `3524b8f` (tour + screen map), `c6d8674` (docs/evidence), `f12e416` (preloaded tour images) and `d4566b2`: `kivo-ckkmiqrln-kaelah-s-projects.vercel.app` (`dpl_TDzppDS6VHT5EJjpCggeqBTiH8s4`, Ready, aliased to `https://kivo-ashen.vercel.app`); the hosted receipts in `evidence/receipts/` were refreshed against that deployment.

- **Hosted tour + screen map check (C11, `scripts/tour-browser-check.mjs --base-url https://kivo-ashen.vercel.app --write-receipts --out evidence/receipts/tour/hosted`, 490 assertions pass, 0 unexpected console/page errors, 7 shots):** receipt `evidence/receipts/tour/hosted/tour-check.txt`, shots in `evidence/receipts/tour/hosted/shots/`. Recorded 2026-12-20T07:48:33Z.
  - Landing 1440x900 and 390x844: H1 unchanged ("Give out a key, / not your wallet."), no horizontal overflow, no em dashes, mode pill and Test Dollars disclaimer intact; hero tour CTA fully in the first viewport (desktop y 575-629; mobile y 729-783); desktop fast-path row in the first 900 px (y 729-799); five chips in order; header pill visible.
  - Screen map: 14 cards; of the 12 app cards, 8 are tagged Interactive Sandbox, shop is Test preview, and savings, card and corridor are Simulated preview; film card tagged Local Fiber Testnet (film/recorded) with MP4 link; roadmap card tagged Roadmap with no link or image; all 13 images load (12 at 780x1688, poster 1920 px); every app card `href` is `/?demo=<surface>`.
  - Tour behaviour: hero/header/map/start triggers open it; counter "1 / 10", step titles and mode tags match the table above; `?tour=1&step=home`; autoplay advances step 1 → 2 on its own and updates `?step=keys`; Pause freezes for 6.8 s and Play resumes into step 3; Next/Prev, dots, ArrowLeft/ArrowRight; the dialog and copy are labelled (`aria-labelledby` / `aria-describedby`), focus moves in, `Shift+Tab` wraps to Next and 26 `Tab` presses stay inside; body scroll locked; Esc closes, strips `tour`/`step` and returns focus to the hero trigger; backdrop click returns focus to the header trigger; Close returns focus; the step screenshot image is loaded when the step is shown; step 10 finishes after 6 s to "Finished" / **Replay tour**, never loops, and Replay restarts at step 1; with `prefers-reduced-motion: reduce` the tour opens paused (Play tour) and Play starts autoplay.
  - Fresh-context deep links: each of the 10 steps via `/?tour=1&step=<id>` then **Open this screen**, each of the 12 app screen-map cards, all 14 app `/?demo=<id>` links and one mobile card (`keys`) land on the expected pathname/query with the tip id (when expected), the screen content visible, the tour closed, `localStorage` demo wallet + `sessionStorage` `demo` session present, the judge chip visible (except `/restore`) and no horizontal overflow. Step 10 and the film card open the release MP4 URL in a new tab (the URL is fulfilled with a stub page so the MP4 is not downloaded; asset reachability is probed separately).
  - In-app flows: **Try the demo** lands at the top of Home (`scrollY` 0) with the judge chip; the chip opens the tour over the app, step 4 navigates to `/keys?tip=refusal`, the tip dismisses and strips `tip`; then the real **Spend $1.50** opens the Interactive Sandbox receipt ("simulated for this demo. No testnet funds moved.", `$0.00` fee, Campus Cafe) with `/api/fiber/pay` returning 200 `mode: "sandbox"`, `recipientMode: "single_configured_demo_node"`, and **Try $12.00** shows the Policy Layer refusal with HTTP 403 `KEY_TAP_LIMIT`.
  - Mobile 390x844: tour dialog fits the viewport on steps 1 and 4, dots/Next/Close work, the action button is visible without scrolling, 14 screen-map cards stack in one column without overflow.
  - Local run on the same build (`node scripts/tour-browser-check.mjs --serve --write-receipts`): 490 assertions pass, 0 unexpected console errors (recorded 2026-12-20T07:44:06Z).
- **Hosted browser check (C10, `scripts/hosted-browser-check.mjs --write-receipts` re-run on the same deployment):** 61 assertions pass; receipt `evidence/receipts/hosted/hosted-playwright.txt` and refreshed `screenshots/`.
- **Hosted HTTP probes (C9, `node scripts/hosted-evidence.mjs --check all` re-run on the same deployment):** 9/9 pass.
- **Vitest (C4, `npm test`):** 263 tests in 10 files pass, including 23 new checks in `src/lib/__tests__/judge-tour.test.ts`: mode labels, honesty/forbidden-copy scans (no em dashes, no "pay anyone", no unqualified Live outside the film), 10 steps / order / slugs / distinct existing images / durations summing to 60,000 ms, query parsing and URL builders, 15 surfaces with valid routes and tips, 14 screen-map cards covering the 12 app screens, every tip reachable, and WebP header/size limits for the tour images. Receipt `evidence/receipts/npm-test.txt`.
- **Earlier audit-fix checks remain:** landing copy rules (no "Kivo settles on Fiber Testnet", "Only you can move your money", "Limits that hold" or fake `0x3f7a…` hash), film poster and release assets, hosted sandbox flow and the recorded live testnet UI run are unchanged and still covered by C1-C10.

## Files

- `src/components/landing/LandingPage.tsx`: content arrays (`CODE_TABS`, `FAQS`, `SECURITY_POINTS`, `FILM_URL`, `FILM_RELEASE_URL`, `FAST_PATH`), header, hero (tour CTA + 60-second path), screen map (`ScreenMapCardView`), film section, sections, FAQ, footer, `JudgeTour` host, `?tour`/`?demo` URL handling.
- `src/components/landing/PhoneMocks.tsx`: phone mock-ups (hero activity labelled Sandbox; paid receipt mock labelled "Live Fiber Testnet · film").
- `src/lib/judge-tour.ts`: pure config for `TOUR_MODES`, `TOUR_STEPS` (10 steps, 60,000 ms), `DEMO_SURFACES`, `JUDGE_TIPS`, `SCREEN_MAP` (14 cards), plus `parseTourSearch`, `tourUrl`, `resolveTourStepId`, `resolveDemoEntry`, `demoBootstrapHref`, `getDemoSurface`.
- `src/components/JudgeTour.tsx`: tour dialog (autoplay, pause/replay, dots, arrows, swipe, focus trap/return, reduced motion).
- `src/components/DemoLink.tsx`: deep link that unlocks the demo or falls through to `/?demo=<id>`.
- `src/components/JudgeTip.tsx`: `?tip=` banner (route-matched, dismissible).
- `src/components/AppTourChip.tsx`: inline in-app judge chip + tour host (`MobileShell` renders it inside `<main>` for unlocked demo sessions, and `JudgeTip` above page content).
- `src/components/JudgeModeTag.tsx`: the five mode labels.
- `public/tour/*.webp`: 15 captured app screens (780x1688, 710.7 KB total); `public/demo-poster.webp` is the film poster.
- `scripts/capture-tour.mjs` + `scripts/lib/webp_pack.py`: capture + WebP packing.
- `scripts/tour-browser-check.mjs`: 490-assertion Playwright check (local `--serve` or `--base-url`; `--write-receipts --out <dir>` writes `tour-check.txt` + `shots/`).
- `scripts/lib/find-chrome.mjs`: Chromium lookup shared by the browser scripts.
- `src/lib/__tests__/judge-tour.test.ts`: 23 Vitest checks for the tour config, deep links, tips, screen map and images.
- `evidence/claims.json` (C4, C11), `evidence/receipts/tour/hosted/` (receipt + 7 shots), `evidence/receipts/npm-test.txt`, `README.md` ("For judges: 60-second path", "All screens at a glance", proof table).
- `src/app/layout.tsx`: title, description, Open Graph and Twitter metadata (names Interactive Sandbox and Test Dollars only).
