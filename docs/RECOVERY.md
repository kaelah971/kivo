# Recovery phrase & encrypted backup

**Lose your phone, keep your wallet.** Every new real Kivo wallet gets a **12-word recovery phrase** and an **encrypted backup file** so it can come back on a new device at the same address, with its balance, keys, receipts, contacts, savings, card and shop.

- Reference: the backup screens of [renpay.app](https://renpay.app/) (“Lose your phone, keep your wallet.”), rebuilt in Kivo's own light style and backed by a real, working recovery mechanism rather than a placeholder card.
- Scope: real wallets (`mode: 'wallet'`), including wallets restored from backup and scoped invite wallets created on a new device. The demo wallet uses sample data and never gets a phrase or a backup prompt.

## The 60-second tour

1. **Onboarding.** After **Create with my passkey**, a new wallet lands on the **Back up your wallet** screen (`RecoveryBackup`): “Lose your phone, keep your wallet.”, the 12 numbered words, **Copy phrase**, **Download backup**, **Copy backup code instead**, **I’ve saved my recovery phrase** and **Do this later in Me**.
   - Confirming marks `recovery.confirmedAt` and opens Home.
   - Skipping lasts for the browser tab and drops a **Save your recovery phrase** banner on Home.
2. **Home banner.** Until the phrase is confirmed and a backup file has been downloaded, Home shows one butter nudge: **Add a recovery phrase** (older wallets), **Save your recovery phrase**, or **Back up your wallet**. It disappears once both are done.
3. **Me → Recovery phrase** (`/recovery`). Shows the masked 12-word grid behind **Reveal recovery phrase**, the copy / download / backup-code actions, the timestamps (“Created …”, “Last backup file …”), how recovery works in three steps, and a link to the restore page. Older wallets without a phrase get **Create recovery phrase** here.
4. **Restore** (`/restore`, public while locked). Enter the 12 words (live counter + BIP39 checksum check), choose the backup file or paste the backup code, tap **Unlock my backup** → decrypted preview (name, same address, balance, keys, receipts) → **Create my passkey & restore wallet** → Home, now unlocked with a brand-new passkey for this device.
5. **Entry points:** landing hero (“Lost your device? Restore a wallet with your recovery phrase”), landing footer **Restore a wallet**, the compact gate on locked non-landing routes (e.g. `/pay`, `/me`), and the **Open the restore page** row on `/recovery`.

## How it really works (no fake seed phrase)

- **Phrase:** 12 words from the official **BIP39 English wordlist** (2048 words, vendored in `src/lib/bip39-wordlist.ts`, SHA-256 `2f5eed53…24dbda`), generated from 128 bits of `crypto.getRandomValues` entropy plus the 4-bit SHA-256 checksum. Validation checks word count, wordlist membership and the checksum and gives specific messages (“Word 6 isn’t in the recovery word list…”, “That phrase doesn’t pass its checksum…”). Tested against official BIP39 vectors.
- **Backup file:** `kivo-backup-<name>.kivo.txt`, a JSON envelope:
  ```json
  {
    "format": "kivo-backup", "v": 1,
    "kdf": "PBKDF2-SHA256", "iterations": 210000, "salt": "…16 bytes…",
    "iv": "…12 bytes…", "cipher": "AES-256-GCM",
    "createdAt": "…",
    "hint": { "ownerName": "Amara", "address": "0x03…", "createdAt": "…" },
    "ciphertext": "…"
  }
  ```
  The archive is the wallet ledger (everything stored under `kivo.wallet.v3`, including the recovery phrase) encrypted with **AES-256-GCM**. The key is derived locally with **PBKDF2-SHA256, 210,000 iterations** and a fresh random 16-byte salt from the normalized phrase; the 12-byte IV is fresh per backup and `kivo-backup-v1` is bound as additional authenticated data. The plaintext `hint` (name, address) only lets the restore page say “Backup for Amara · 0x03b1…48be” before decrypting; no balance, keys or receipts are readable without the phrase.
- **Backup code:** `KIVO-BACKUP-1.` + base64url of the same envelope, for pasting instead of uploading a file.
- **Restore:** `parseBackupText` accepts the file text or the code, validates the envelope, PBKDF2 + AES-GCM decrypts in the browser, `summarizeBackupData` previews the wallet, then `restoreWalletFromBackup` runs `normalizeData`, registers a new WebAuthn passkey, replaces the real wallet on this device (and clears any old backup passkey) and opens the restored session. A wrong (but valid) phrase fails GCM authentication with “That recovery phrase doesn’t open this backup.”
- **Libraries:** everything runs client-side with Web Crypto and the vendored wordlist; no server call, no analytics, no upload. New files: `src/lib/recovery.ts`, `src/lib/bip39-wordlist.ts`, `src/components/RecoveryKit.tsx`, `src/components/RecoveryBackup.tsx`, `src/app/recovery/page.tsx`, `src/app/restore/page.tsx`.

## Wallet data

```ts
interface RecoveryInfo {
  phrase: string;        // normalized 12-word BIP39 phrase
  createdAt: string;     // when generated
  confirmedAt?: string;  // when the owner confirmed they saved it
  backupAt?: string;     // when an encrypted backup was last created
}
// WalletData.recovery?: RecoveryInfo (real wallets only; dropped from demo data by normalizeRecovery)
```

- `kivo.recovery.skip.v1` in `sessionStorage` remembers a per-tab **Do this later in Me** so Home stays reachable until the tab closes.
- Recovery phrases are generated in `createWallet`, `completeWalletSetup`, `acceptInvite` (standalone scoped wallet) and kept/refreshed on restore.
- `pendingRecoveryOnboarding` (context) drives the post-onboarding gate in `MobileShell`: unlocked + real wallet + not standalone + phrase not yet confirmed and not skipped.

## Honest limits

- **The phrase and backup file are both required** to move a wallet to a new device. The phrase alone does not contain the ledger and cannot fetch it. There is no account recovery, no backend database and no server-side copy of the phrase; Kivo cannot recover wallets for users. (The app's API routes handle policy checks and local Fiber RPC only, and the hosted demo runs in Interactive Sandbox.)
- **The backup is a snapshot.** Changes made after the backup (new keys, spends, savings, shop sales) are only included in a new backup file. `/recovery` says “Download a fresh one after big changes” and Home nudges until a first backup exists. Live cross-device sync of changes is still on the roadmap.
- **Phrase storage:** the phrase is stored in this device’s wallet ledger (`kivo.wallet.v3`) so the owner can reveal it again in Me. Anyone using the already-unlocked browser can open `/recovery` and reveal it; **Lock Kivo** when stepping away. This is a local-first hackathon build, not a hardware-backed keystore.
- **Restore replaces the wallet on this browser.** The restore preview warns when this browser already has a Kivo wallet; the old wallet’s own phrase + backup still open it elsewhere. A new passkey is always created for the restoring device; old passkeys stay on the old device and are not revoked (there are no accounts or server-side passkey registry in this build).
- **Passkey sync vs. recovery:** passkeys can still sync through iCloud Keychain / Google Password Manager and a backup passkey can be added in Me for the same device family. The recovery phrase covers the “lost phone / new device” case.
- **Web Crypto** (AES-GCM, PBKDF2) is required; it is available on `https://` (Vercel) and `localhost`, matching the WebAuthn requirement.
- **Not on-chain social recovery:** guardian recovery, multi-party approval and on-chain recovery contracts are roadmap; nothing here is claimed to be audited.
- **Demo wallet:** no phrase, no backup; `/recovery` explains that demo data is sample-only.

## Routes & entry points

| Route / control | Behaviour |
|---|---|
| `/` landing | Hero link “Lost your device? Restore a wallet with your recovery phrase” → `/restore`; footer column **Kivo → Restore a wallet**; security point updated to “Passkey unlock, plus a recovery phrase”; FAQ “What if I get a new phone?” explains phrase + backup file |
| Locked non-landing routes | Compact `PasskeyGate` welcome links **Restore a wallet with a recovery phrase** → `/restore` |
| `/` new wallet onboarding | After **Create with my passkey**, the `RecoveryBackup` gate appears instead of Home until **I’ve saved my recovery phrase** or **Do this later in Me** |
| `/restore` (public) | Full restore flow (phrase + file/code → decrypt → preview → new passkey → Home); works locked or unlocked; warns before replacing an existing wallet |
| `/recovery` (in-app) | Owner (or standalone wallet): create / reveal / copy / download / copy backup code, timestamps, how-it-works. Dependent profiles get an owner-only guard; demo gets an explanatory card |
| `/me` | New **Recovery phrase** row with status chip (**Backed up**, **Backup pending**, **Not set**) → `/recovery`; passkey copy updated (no more “no seed phrase”) |

## Verification

**Committed automated coverage** (`npm test`, 263 tests in 10 files) includes `src/lib/__tests__/recovery.test.ts`: BIP39 vectors, phrase normalization and validation (wrong checksum, unknown word, wrong length), encrypt/decrypt round-trip, rejection of a different valid phrase, rejection of tampered ciphertext and tampered salt, invalid phrase rejection before decryption, backup file/code parsing, filename and summary helpers. `src/lib/__tests__/policy-snapshot.test.ts` and the API route tests cover the server-side session that a restored wallet opens.

**Manual browser check (19 December 2026, local production build, headless Chromium with a local audit script not committed; the committed browser harnesses `scripts/hosted-browser-check.mjs` and `scripts/live-testnet-check.mjs` cover the hosted sandbox demo flow and local live Fiber UI run, not the full `/restore` flow):**

- Fresh onboarding showed 12 words; **Download backup** saved an encrypted `kivo-backup` file. After confirming, Home opened in Interactive Sandbox.
- After a faucet top-up ($25) and creating the Sam (Uni Brother) key, `/recovery` exported a fresh encrypted backup with the new state.
- `/restore` on a fresh browser: a different valid phrase could not decrypt the backup; the real phrase + file showed **Backup unlocked** with the preview (Amara, $25.00, Ready to restore); **Create my passkey & restore wallet** opened Home with the same address, $25.00 balance and Sam key, and the restored wallet opened its own server session at the same address.
- Earlier development runs also exercised backup codes, the "Do this later in Me" banner, the owner-only guard on dependent profiles and the demo explanatory card. Those Playwright scripts and screenshots were local working files and are not committed in this repository.

**Not claimed:** a committed full `/restore` Playwright test (the recovery-specific audit script was local), or remote revocation of old passkeys.
