'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CameraOff,
  Image as ImageIcon,
  Link2,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Sheet } from './ui';
import { useWallet } from '@/context/WalletContext';
import { formatUsd } from '@/lib/currency';
import { avatarFor, cn } from '@/lib/format';
import {
  buildKivoCodeLink,
  DEMO_CODES,
  parseKivoCode,
  type KivoCodePayload,
  type KivoCodeSource,
} from '@/lib/kivo-code';

interface QrScannerInstance {
  stop: () => void;
  destroy: () => void;
}

export default function ScanTab({
  active,
  onDecoded,
  onShowMyCode,
  showMyCode = true,
}: {
  active: boolean;
  onDecoded: (payload: KivoCodePayload, source: KivoCodeSource) => void;
  onShowMyCode?: () => void;
  /** Dependent allowance wallets can't receive, so hide "Show my code". */
  showMyCode?: boolean;
}) {
  const { activeReceipt } = useWallet();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<QrScannerInstance | null>(null);
  const handledRef = useRef(false);
  const messageTimer = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [camState, setCamState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [camError, setCamError] = useState<string | null>(null);
  const [camMessage, setCamMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [pasteValue, setPasteValue] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  /* Start the camera only while the Scan tab is active and nothing is covering it. */
  const canScan = active && !activeReceipt && !demoSheetOpen;

  useEffect(() => {
    if (!canScan) return;
    let cancelled = false;
    handledRef.current = false;
    setCamError(null);
    setCamMessage(null);
    setCamState('starting');

    const stopAll = () => {
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        try {
          instance.stop();
        } catch {
          /* ignore */
        }
        try {
          instance.destroy();
        } catch {
          /* ignore */
        }
      }
      const video = videoRef.current;
      try {
        const stream = video?.srcObject as MediaStream | null;
        stream?.getTracks().forEach((t) => t.stop());
      } catch {
        /* ignore */
      }
      if (video) {
        try {
          video.srcObject = null;
        } catch {
          /* ignore */
        }
      }
    };

    const start = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCamState('error');
        setCamError(
          'Camera is not available here. Camera scanning needs HTTPS (or localhost). Paste a link, upload a QR image, or use a demo code.',
        );
        return;
      }
      try {
        const { default: QrScanner } = await import('qr-scanner');
        if (cancelled) return;
        const video = videoRef.current;
        if (!video) {
          setCamState('error');
          setCamError('Camera preview unavailable. Paste a link, upload a QR image, or use a demo code.');
          return;
        }
        const instance = new QrScanner(
          video,
          (result) => {
            if (handledRef.current) return;
            const text = typeof result === 'string' ? result : result.data;
            const parsed = parseKivoCode(text);
            if (!parsed.ok) {
              if (messageTimer.current) window.clearTimeout(messageTimer.current);
              setCamMessage(parsed.error);
              messageTimer.current = window.setTimeout(() => setCamMessage(null), 2600);
              return;
            }
            handledRef.current = true;
            try {
              instance.stop();
            } catch {
              /* ignore */
            }
            onDecoded(parsed.payload, 'camera');
          },
          {
            preferredCamera: 'environment',
            maxScansPerSecond: 6,
            returnDetailedScanResult: true,
            highlightScanRegion: false,
            highlightCodeOutline: false,
          },
        );
        scannerRef.current = instance;
        await instance.start();
        if (cancelled) {
          stopAll();
          return;
        }
        setCamState('active');
      } catch (error) {
        if (cancelled) return;
        stopAll();
        const name = error instanceof Error ? error.name : '';
        const message = error instanceof Error ? error.message : '';
        setCamState('error');
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setCamError(
            'Camera permission was blocked. Allow camera access and try again, or paste a link / use a demo code below.',
          );
        } else if (name === 'NotFoundError' || /no camera|camera.*not found/i.test(message)) {
          setCamError(
            'No camera found on this device. Paste a link, upload a QR image, or use a demo code below.',
          );
        } else {
          setCamError(
            'Could not start the camera here. Paste a link, upload a QR image, or use a demo code below.',
          );
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopAll();
    };
  }, [canScan, attempt, onDecoded]);

  useEffect(() => {
    return () => {
      if (messageTimer.current) window.clearTimeout(messageTimer.current);
    };
  }, []);

  function handlePaste(event: FormEvent) {
    event.preventDefault();
    setPasteError(null);
    const parsed = parseKivoCode(pasteValue);
    if (!parsed.ok) {
      setPasteError(parsed.error);
      return;
    }
    setPasteValue('');
    onDecoded(parsed.payload, 'paste');
  }

  async function handleImageFile(file: File | undefined) {
    if (!file) return;
    setImageError(null);
    setImageBusy(true);
    try {
      const { default: QrScanner } = await import('qr-scanner');
      const result = await QrScanner.scanImage(file, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true,
      });
      const parsed = parseKivoCode(result.data);
      if (!parsed.ok) {
        setImageError(parsed.error);
        return;
      }
      onDecoded(parsed.payload, 'image');
    } catch {
      setImageError('No QR code found in that image. Try a clearer screenshot of the Kivo Code.');
    } finally {
      setImageBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Camera */}
      <section className="relative overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-card">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#070C0A]">
          <video
            ref={videoRef}
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              camState === 'active' ? 'opacity-100' : 'opacity-0',
            )}
            playsInline
            muted
            autoPlay
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(4,8,6,0.55)_100%)]"
          />

          {camState === 'active' ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2"
              >
                <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-2xl border-l-[3px] border-t-[3px] border-butter" />
                <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-2xl border-r-[3px] border-t-[3px] border-butter" />
                <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-2xl border-b-[3px] border-l-[3px] border-butter" />
                <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-2xl border-b-[3px] border-r-[3px] border-butter" />
                <span className="kivo-scan-line absolute left-[8%] right-[8%] h-[2px] rounded-full bg-butter shadow-[0_0_18px_2px_rgba(247,224,139,0.55)]" />
              </div>
              <span className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full border border-black/10 bg-white/90 px-3 py-1 text-[10.5px] font-extrabold tracking-wide text-cream backdrop-blur-sm">
                Point at a Kivo Code
              </span>
              {camMessage ? (
                <div
                  role="status"
                  className="absolute inset-x-4 bottom-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-[#FEF2F2]/95 px-3.5 py-2.5 text-[11.5px] font-semibold leading-snug text-[#B91C1C] backdrop-blur-sm"
                >
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{camMessage}</span>
                </div>
              ) : null}
            </>
          ) : camState === 'error' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white/80">
                <CameraOff className="h-5 w-5" />
              </span>
              <p className="text-[13.5px] font-bold text-white">Camera unavailable</p>
              <p className="max-w-[300px] text-[11.5px] leading-relaxed text-white/70">{camError}</p>
              <button
                type="button"
                onClick={() => setAttempt((a) => a + 1)}
                className="mt-1 inline-flex h-9 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-[11.5px] font-bold text-white transition-colors hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Try camera again
              </button>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <span className="relative flex h-14 w-14 items-center justify-center">
                <span className="absolute inset-0 animate-ring-pulse rounded-full border border-butter/50" />
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
              </span>
              <p className="text-[12px] font-bold tracking-wide text-white/70">Opening camera…</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] px-4 py-2.5">
          <span className="flex items-center gap-2 text-[11px] font-semibold text-cream-mute">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                camState === 'active'
                  ? 'animate-soft-pulse bg-mint'
                  : camState === 'error'
                    ? 'bg-danger'
                    : 'bg-butter',
              )}
            />
            {camState === 'active'
              ? 'Scanning for a Kivo Code…'
              : camState === 'error'
                ? 'Camera off · fallbacks below'
                : 'Starting camera…'}
          </span>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-cream-mute">
            <QrCode className="h-3.5 w-3.5 text-butter-300" /> Kivo Code
          </span>
        </div>
      </section>

      {/* Paste link */}
      <form
        onSubmit={handlePaste}
        className="flex items-center gap-2 rounded-2xl border border-black/[0.08] bg-black/[0.045] py-1.5 pl-3.5 pr-1.5 transition-colors focus-within:border-butter/60"
      >
        <Link2 className="h-4 w-4 shrink-0 text-cream-mute" />
        <label htmlFor="paste-code" className="sr-only">
          Paste a Kivo payment link
        </label>
        <input
          id="paste-code"
          value={pasteValue}
          onChange={(e) => {
            setPasteValue(e.target.value);
            setPasteError(null);
          }}
          placeholder="Paste a Kivo payment link"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-2 text-[13px] font-medium text-cream outline-none placeholder:text-cream-mute"
        />
        <button
          type="submit"
          disabled={!pasteValue.trim()}
          className="btn-secondary h-9 shrink-0 border-transparent bg-black/[0.07] px-3.5 text-[12px] disabled:opacity-40"
        >
          Open
        </button>
      </form>
      {pasteError ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-[11.5px] font-semibold leading-snug text-[#B91C1C]"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {pasteError}
        </p>
      ) : null}

      {/* Actions */}
      <div className={cn('grid gap-2', showMyCode && onShowMyCode ? 'grid-cols-2' : 'grid-cols-1')}>
        {showMyCode && onShowMyCode ? (
          <button type="button" onClick={onShowMyCode} className="btn-soft-butter h-11 text-[12.5px]">
            <QrCode className="h-4 w-4" /> Show my code instead
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={imageBusy}
          className="btn-secondary h-11 text-[12.5px]"
        >
          {imageBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
          Upload QR image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleImageFile(file);
          }}
        />
      </div>
      {imageError ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-[11.5px] font-semibold leading-snug text-[#B91C1C]"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {imageError}
        </p>
      ) : null}

      {/* Demo codes */}
      <section aria-labelledby="demo-codes-title">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 id="demo-codes-title" className="section-title">
            Try a demo Kivo Code
          </h2>
          <button
            type="button"
            onClick={() => setDemoSheetOpen(true)}
            className="inline-flex items-center gap-1 text-[11.5px] font-bold text-butter-300 transition-colors hover:text-butter-300"
          >
            <Sparkles className="h-3.5 w-3.5" /> Show QR codes
          </button>
        </div>
        <div className="space-y-2">
          {DEMO_CODES.map((code) => {
            const colors = avatarFor(code.payee);
            return (
              <button
                key={code.id}
                type="button"
                onClick={() =>
                  onDecoded(
                    { payee: code.payee, amountUsd: code.amountUsd, memo: code.memo, ref: code.ref },
                    'demo',
                  )
                }
                className="group flex w-full items-center gap-3 rounded-2xl border border-black/[0.07] bg-surface px-3.5 py-3 text-left transition-all hover:bg-surface-2 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
                  style={{ backgroundColor: colors.bg, color: colors.fg }}
                >
                  {code.payee.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-bold text-cream">{code.payee}</span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-cream-mute">
                    {code.memo} · {code.hint}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="tabular block text-[13.5px] font-bold text-cream">
                    {formatUsd(code.amountUsd)}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-butter-300">
                    <QrCode className="h-3 w-3" /> Tap to scan
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-cream-mute">
          No camera? Tap a demo code to see exactly what a scan returns. Demo codes, camera scans
          and pasted links all open the same confirmation sheet.
        </p>
      </section>

      {/* Demo QR codes sheet, for real scanning on a second device */}
      <Sheet open={demoSheetOpen} onClose={() => setDemoSheetOpen(false)} title="Demo Kivo Codes">
        <p className="text-[12px] leading-relaxed text-cream-dim">
          Point another phone’s camera (or a second browser tab) at any code below to test the
          scanner for real. Every code is a normal Kivo payment link.
        </p>
        <div className="mt-4 space-y-3">
          {DEMO_CODES.map((code) => {
            const link = origin
              ? buildKivoCodeLink(
                  { payee: code.payee, amountUsd: code.amountUsd, memo: code.memo, ref: code.ref },
                  origin,
                )
              : '';
            return (
              <div
                key={code.id}
                className="flex items-center gap-4 rounded-2xl border border-black/[0.07] bg-black/[0.035] p-3.5"
              >
                <div className="shrink-0 rounded-2xl bg-white p-2.5">
                  {link ? (
                    <QRCodeSVG value={link} size={106} level="M" bgColor="#FFFFFF" fgColor="#0B100E" />
                  ) : (
                    <div className="h-[106px] w-[106px] animate-soft-pulse rounded-xl bg-gray-200" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-cream">{code.payee}</p>
                  <p className="mt-0.5 text-[13px] font-bold text-butter-300">
                    {formatUsd(code.amountUsd)}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-cream-mute">
                    {code.memo} · {code.hint}
                  </p>
                  <p className="mt-1.5 break-all font-mono text-[9px] leading-relaxed text-cream-mute/70">
                    {link}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-center text-[10.5px] leading-relaxed text-cream-mute">
          Kivo Codes carry only a payee, amount and memo, never a private key.
        </p>
      </Sheet>
    </div>
  );
}
