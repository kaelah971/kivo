# Landing page: Ren-style, in Kivo brand colors

The locked `/` route used to show the compact mobile welcome gate. It is now a full-width, responsive landing page laid out **screen by screen after [renpay.app](https://renpay.app/)** and dressed entirely in Kivo's own brand: warm paper, ink text, white cards and the butter / orange / lime / sky / teal sticker palette from the app. No Ren assets, copy, pink or dark theme were copied, only the page pattern, section order and type scale.

- **Kivo palette used:** paper `#F3EFE8`, ink `#16130F`, white cards, butter `#FFC531` primary, burnt orange `#C2410C` accent text, orange `#FF6A1A`, lime `#BFE84E`, sky `#A9DBFF`, teal `#7CC7BA`, ink code panel and ink rounded footer.
- **Type:** Manrope, with a 104px desktop / 44px mobile hero, 62px section headings and 64px carousel heading to match Ren's scale.
- **Scope:** the landing only replaces the locked gate on `/`. The compact `PasskeyGate` welcome screen (Open my wallet / Create my wallet / Try the demo) still renders on every other locked route (`/me`, `/pay`, `/keys`, `/shop`, `/ckb`, ... after **Lock Kivo**), and `/join` and `/stall` are untouched.

## Screen by screen

| # | Ren screen | Kivo screen (brand colors) | What it does |
|---|---|---|---|
| 1 | Pill nav with dropdowns, Log in, Open Ren | Header: KivoMark + `kivo`, white pill nav (**Personal** → Keys with limits, Pay a shop, Every way to move money, Security; **Shops** → Your phone is the till, How the till works, Open a shop; **Developers** → One POST to pay, Receive on Fiber, GitHub) + **Help**, then **Log in** (only when a passkey exists) and the butter **Open Kivo** pill. Mobile: logo + Open Kivo + hamburger sheet with the same three groups and Help | Dropdowns close on Escape, hover-out or after choosing a link; header turns frosted paper on scroll |
| 2 | Hero: live pill, huge headline, sub, two buttons, floating coins / plane / card / characters | Live pill **“Kivo settles on Fiber Testnet”**, H1 **“Give out a key, not your wallet.”** (second line in burnt orange), sub-line, primary **Create my wallet** / **Open my wallet**, ink **Open a shop** (`/shop`), **Try the demo**, floating `$`, `₦`, `€`, `🪙` coins, foxy chip, paper plane, tilted orange **Family key** card. On phones the foxy, card and coins sit above the fold like Ren's mobile hero | Every button wires into the existing wallet flows (see below) |
| 3 | Rounded phone showcase panel with three app screens and floating chips | Ink stage with three handcrafted HTML previews of the real light Kivo app (Home `$65.00`, Keys with Sam & Claude, Activity `+$44.50`) plus chips **Sam's allowance** and **4 sales at Blos shop · test-mode preview** | Decorative (`aria-hidden`), no fake buttons or form fields in the accessibility tree |
| 4 | Keys with limits: text left, phone panel right | **Keys with limits**, **“Give out a key, not your wallet.”**, 3 butter check lines, white panel with the Keys phone, floating butter Family key card, sparkles | Matches the real allowance / agent / terminal key model |
| 5 | Pay: phone panel left, text right | White panel with the **Paid!** receipt phone (`0.4s`, `$0.00`, `Sam`, Live Fiber Testnet) and floating `$` / `₦` coins; **Pay**, **“Pay a shop in about a second.”**, 3 check lines | Copy is accurate for live Fiber Testnet and Sandbox |
| 6 | “Get to know” horizontal carousel with colored cards, progress bar, arrows | **Get to know Kivo**, **“One wallet. Every way you move money.”**, five brand-color cards: Allowances (butter), AI agents (lime), Cross-border (orange), Get paid (teal), Family shop (sky, **Test-mode preview**), each with a phone preview; progress bar + **Previous / Next features** buttons | Snap scroll on touch/trackpad, arrows scroll one card, edge states disable arrows |
| 7 | “Yours to read”: centered heading, two-tab pill, 3-column tiles | **Yours to read**, **“Dollars, shown in your own money.”**, tabs **Show it in** (US dollars, Euros, British pounds, Naira, Kenyan shillings, Indonesian rupiah, Singapore dollars, Reference rates, Shown, not exchanged) and **How it settles** (Test Dollars, Fiber channel, Policy Layer, One-time invoices, Real payment hash, Live / Sandbox) | Tabs swap the tile set (`role="tablist"`), footnote: “Shown at Kivo's reference rates. Payments always settle in Test Dollars.” |
| 8 | Security: mascot in dashed rings left, 2×2 checklist right | White panel with 🦊 in butter circle inside dashed rings, floating 🔑 / 🪙 chips; **Security**, **“Only you can move your money.”**, 4 points: Face ID, no seed phrase · Limits that hold · Checked before every tap · Straight to the recipient | Honest wording: Policy Layer checks first, live sends settle to the recipient node |
| 9 | Shops panel: heading + buttons, 3 step cards, 4 feature columns | **Kivo for shops**, **“Your phone is the till.”**, **Open a shop** + **See how the till works**, step cards **01 Ring it up**, **02 Paid in a second**, **03 See your day at a glance** with till / shop sale / shop today phones, then **Staff phones**, **Your stall online**, **Every sale, listed**, **Straight to your Kivo** | Labelled as a test-mode preview; sale receipt shows `Shop · test (simulated)` |
| 10 | Developers: copy left, code panel with tabs right | **For developers**, **“One POST to pay. A real hash back.”**, **Read the docs** (GitHub API section) + **View on GitHub**; ink code panel with **Charge / Receive / Status** tabs showing real `/api/fiber/pay`, `/api/fiber/receive` requests and responses (`paymentHash`, `latencyMs`, `routingFeeUsd`, `expirySeconds`) | Copy states API keys, webhooks and machine payments are on the roadmap |
| 11 | Help: heading + quickest-answer card left, FAQ accordion right | **Help**, **“Questions, answered.”**, quickest-answer card (runs the primary CTA), seven FAQs: What is Kivo? · What is a key? · Where does my money sit? · What is real and what is a preview? · What does it cost? · What if I get a new phone? · Is Kivo a bank? | First FAQ open by default; one open at a time (`aria-expanded`, `aria-controls`) |
| 12 | Giant “Get started. Open ___.” CTA with two stacked pills | **Get started.** (stone) / **Open 🦊 Kivo.** with butter highlight, **No download · Open Kivo on the web** (butter, primary) and **Free to start · Open a shop** (ink) | Buttons stack on mobile like Ren |
| 13 | Dark rounded footer with 4 link columns + legal line | Ink rounded footer: logo + tagline, **Personal / Shops / Developers / Kivo** columns, `© 2026 Kivo`, `Built on Nervos CKB · Fiber Network testnet` (+ `· live` when `fiberMode === 'live'`), and the honesty paragraph (hackathon prototype, not a bank, Test Dollars are demo USD units, Shop/Savings/Card are test-mode previews, Cash out is a roadmap, hosted link = Interactive Sandbox) | Same honesty rules as the rest of the app |

## How the CTAs wire into the wallet

| Control | Fresh browser | Passkey exists (locked) |
|---|---|---|
| Hero primary (also header **Open Kivo**, **Log in**, FAQ quickest answer, **Open Kivo on the web**) | **Create my wallet** → opens the existing `PasskeyGate` directly on its **onboard** step: `#onboard-name`, currency radios, **Create with my passkey**. **Back** returns to the landing | **Open my wallet** → `unlockWithWebAuthn()` (primary or backup passkey). If a legacy passkey exists without wallet data, it opens the onboard step in legacy mode |
| **Try the demo** | `unlockWithDemo()` → demo wallet in `kivo.wallet.demo.v3`, no passkey, zero `/api/fiber/pay` calls | Same; demo never touches real wallet storage |
| **Open a shop**, **Free to start · Open a shop** | `Link` to `/shop` (locked `/shop` shows the compact gate) | Same |
| Nav / footer links | In-page anchors (`#keys`, `#pay`, `#more`, `#details`, `#security`, `#business`, `#developers`, `#faq`, `#start`) or GitHub | Same |

### Code changes

- `src/components/landing/LandingPage.tsx`: the landing page (header, hero, 13 sections, state for views, tabs, FAQ, carousel and dropdowns).
- `src/components/landing/PhoneMocks.tsx`: decorative HTML phone previews used by the hero stage, section panels, carousel and shop steps (no screenshots, no external images).
- `src/components/MobileShell.tsx`: when `hydrated && !unlocked && pathname === '/'`, renders `<LandingPage />` full-width (outside the 430px phone column). Everything else is unchanged.
- `src/components/PasskeyGate.tsx`: new optional props `startStep` (`'welcome' | 'onboard'`), `startIntent` (`'create' | 'legacy'`) and `onBackToWelcome`. Defaults keep the previous behaviour, so the compact gate on other locked routes is unchanged. `onBackToWelcome` makes the onboard **Back** button return to the landing.
- `src/app/globals.css`: `landing-float`, `landing-float-slow`, `landing-twinkle` keyframes (all disabled under `prefers-reduced-motion`).

## Honesty rules kept

- No claim that unbuilt features are live: API keys, webhooks, machine payments, cross-device sync, cash out, real card issuing and licensed payouts are explicitly roadmap or coming soon.
- Live Fiber wording is tied to the local two-node testnet; the hosted Vercel link is described as **Interactive Sandbox** in the settlement tile, FAQ and footer.
- Test Dollars are always named as demo USD units with no real value; the footer repeats “not a bank”.
- **No em dashes** in any landing copy, source, docs or tests (checked by `landing-test.mjs` and the repo sweep).

## Accessibility & mobile

- Semantic `header`, `nav[aria-label="Landing sections"]`, `main`, `section[id]`, `footer`; one `h1`, `h2` per section, `h3` for cards/steps/FAQ questions are buttons with `aria-expanded`.
- Tabs use `role="tablist"` / `role="tab"` / `aria-selected`; the nav dropdown buttons expose `aria-expanded` / `aria-haspopup` and close on Escape; the mobile menu button exposes `aria-expanded` and `aria-label`.
- Every decorative coin, card, mascot and phone preview is `aria-hidden`; all real controls are native buttons, links or tabs with visible `focus-visible` rings.
- Contrast on the paper background: ink `#16130F` on `#F3EFE8`, burnt orange `#C2410C` for accent text, ink on butter `#FFC531` pills, cream on ink pills.
- Mobile (390×844): no horizontal overflow (`scrollWidth === clientWidth`), 44px hero headline, hamburger sheet, art cluster above the fold, carousel snap scroll, stacked final CTA buttons.

## Verification

**Local live run (18 Dec 2026, `npm start` on port 3000, Fiber `mode: live`, `ChannelReady`):**

- `landing-test.mjs` (50 assertions, 0 console errors): fresh desktop landing structure and brand colors, heading checks, live pill, honesty footer, no em dashes, no horizontal overflow; details tabs, developer code tabs, FAQ accordion, carousel arrows, nav dropdown + Escape + anchor jump; **Create my wallet → `#onboard-name` → Create with my passkey → Home**; **Back** returns to landing; lock on `/me` keeps the compact gate and unlocks with the passkey; locked `/` shows **Open my wallet** + **Log in** and unlocks with the passkey; unlocked `/` is the app Home; mobile 390×844 layout, menu open/jump/close, and **Try the demo** opening the seeded demo wallet in demo storage only.
- Regression suites (all passed, 0 page errors): `onboarding-household-test`, `ui-test`, `fix-ui-test`, `address-test`, `money-test`, `corridor-test` (2 live Fiber sends), `ckb-test` (1 live Fiber send), `dollar-card-test`, `savings-test`, `shop-test`.
- Production (Vercel, commit `6c72ea2`, deployment `kivo-78meuq3eq-kaelah-s-projects.vercel.app` aliased to https://kivo-ashen.vercel.app, Interactive Sandbox): `prod-landing-check.mjs` passed with 0 console errors (fresh landing copy and brand colors, tabs, code tabs, FAQ, carousel, nav dropdown + Escape, **Create my wallet** → onboard → **Back** → onboard → fresh `$0.00` wallet labelled **Interactive Sandbox**, lock on `/me` keeps the compact gate, locked `/` shows **Open my wallet** + **Log in** and unlocks with the passkey, mobile 390×844 landing + menu + **Try the demo** into demo-only storage). All other prod checks passed on the same deployment: `prod-onboarding-check`, `prod-money-check`, `prod-fix-check`, `prod-corridor-check`, `prod-ckb-check`, `prod-savings-check`, `prod-card-check`, `prod-shop-check`.
- Prod evidence: [prod-landing-01-fresh-desktop.png](../shots/prod-landing-01-fresh-desktop.png), [prod-landing-02-onboard.png](../shots/prod-landing-02-onboard.png), [prod-landing-03-home-sandbox.png](../shots/prod-landing-03-home-sandbox.png), [prod-landing-04-locked-with-wallet.png](../shots/prod-landing-04-locked-with-wallet.png), [prod-landing-05-mobile-hero.png](../shots/prod-landing-05-mobile-hero.png), [prod-landing-06-mobile-menu.png](../shots/prod-landing-06-mobile-menu.png), [prod-landing-07-mobile-demo-home.png](../shots/prod-landing-07-mobile-demo-home.png).

**Screenshots:**

- Desktop: [desktop-hero.png](../shots/landing/desktop-hero.png), [desktop-full.png](../shots/landing/desktop-full.png), [desktop-keys.png](../shots/landing/desktop-keys.png), [desktop-pay.png](../shots/landing/desktop-pay.png), [desktop-more.png](../shots/landing/desktop-more.png), [desktop-details.png](../shots/landing/desktop-details.png), [desktop-security.png](../shots/landing/desktop-security.png), [desktop-business.png](../shots/landing/desktop-business.png), [desktop-developers.png](../shots/landing/desktop-developers.png), [desktop-faq.png](../shots/landing/desktop-faq.png), [desktop-start.png](../shots/landing/desktop-start.png), [desktop-footer.png](../shots/landing/desktop-footer.png)
- Mobile 390×844: [mobile-hero.png](../shots/landing/mobile-hero.png), [mobile-full.png](../shots/landing/mobile-full.png), [mobile-menu.png](../shots/landing/mobile-menu.png), [mobile-keys.png](../shots/landing/mobile-keys.png), [mobile-more.png](../shots/landing/mobile-more.png), [mobile-details.png](../shots/landing/mobile-details.png), [mobile-business.png](../shots/landing/mobile-business.png), [mobile-developers.png](../shots/landing/mobile-developers.png), [mobile-start.png](../shots/landing/mobile-start.png)
- Flows: [landing-test-01-fresh-desktop.png](../shots/landing-test-01-fresh-desktop.png), [landing-test-02-onboard.png](../shots/landing-test-02-onboard.png), [landing-test-04-locked-with-wallet.png](../shots/landing-test-04-locked-with-wallet.png), [landing-test-06-mobile-demo-home.png](../shots/landing-test-06-mobile-demo-home.png), plus the refreshed 430×932 welcome captures [ui-00-landing.png](../shots/ui-00-landing.png) and [household-01-welcome.png](../shots/household-01-welcome.png).

## Reference captures

Ren's page was captured on 18 Dec 2026 for layout reference only (`shots/ren/`, local and gitignored: not copied into the app or published).
