'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Smartphone, UserPlus } from 'lucide-react';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { PAYOUT_METHOD_LABEL } from '@/lib/corridor';
import { cn } from '@/lib/format';
import type { CurrencyCode, PayoutMethod, SavedContact } from '@/lib/fiber/types';

const CONTACT_CURRENCIES: CurrencyCode[] = ['NGN', 'KES', 'IDR', 'GBP', 'EUR', 'USD', 'SGD'];

/**
 * Add / edit a saved contact in the owner wallet, name + payout details
 * (bank account or mobile money number, provider, destination currency).
 */
export default function ContactFormSheet({
  open,
  onClose,
  initial,
  defaultCurrency,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** When set, edits this saved contact instead of adding a new one. */
  initial?: SavedContact | null;
  defaultCurrency?: CurrencyCode;
  onSaved?: (contact: SavedContact) => void;
}) {
  const { addContact, updateContact } = useWallet();
  const [name, setName] = useState('');
  const [method, setMethod] = useState<PayoutMethod>('bank');
  const [provider, setProvider] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('NGN');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [error, setError] = useState<string | null>(null);

  const editing = Boolean(initial);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setMethod(initial?.method ?? 'bank');
    setProvider(initial?.provider ?? '');
    setAccountNumber(initial?.accountNumber ?? '');
    setCurrency(initial?.currency ?? defaultCurrency ?? 'NGN');
    setCity(initial?.city ?? '');
    setCountry(initial?.country ?? '');
    setError(null);
  }, [open, initial, defaultCurrency]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { name, city, country, currency, method, provider, accountNumber };
    const result = initial ? updateContact(initial.id, input) : addContact(input);
    if (!result.ok || !result.contact) {
      setError(result.error ?? 'Could not save the contact.');
      return;
    }
    onSaved?.(result.contact);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Edit contact' : 'Add contact'}>
      <div>
        <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-cream">
          {editing ? 'Edit saved contact' : 'Save a contact'}
        </h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream-dim">
          Keep their payout details on file, pick them from the Send screen next time you send
          across a corridor.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="contact-name" className="label">
            Name
          </label>
          <input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ada"
            autoComplete="off"
            maxLength={40}
            className="field h-12 text-[14px]"
          />
        </div>

        <div>
          <span className="label">Payout method</span>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Payout method">
            {(['bank', 'mobile_money'] as PayoutMethod[]).map((value) => {
              const active = method === value;
              const Icon = value === 'bank' ? Building2 : Smartphone;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMethod(value)}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                    active
                      ? 'border-butter/60 bg-butter/15 text-butter-300'
                      : 'border-black/[0.08] bg-black/[0.035] text-cream-dim hover:bg-black/[0.065] hover:text-cream',
                  )}
                >
                  <Icon className="h-4 w-4" /> {PAYOUT_METHOD_LABEL[value]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-provider" className="label">
              {method === 'bank' ? 'Bank name' : 'Mobile money provider'}{' '}
              <span className="font-medium normal-case tracking-normal text-cream-mute/80">
                (optional)
              </span>
            </label>
            <input
              id="contact-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder={method === 'bank' ? 'GTBank' : 'M-Pesa'}
              autoComplete="off"
              maxLength={40}
              className="field h-12 text-[14px]"
            />
          </div>
          <div>
            <label htmlFor="contact-account" className="label">
              {method === 'bank' ? 'Account number' : 'Mobile money number'}
            </label>
            <input
              id="contact-account"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="0123456789"
              inputMode="text"
              autoComplete="off"
              maxLength={40}
              className="field h-12 text-[14px]"
            />
          </div>
        </div>

        <div>
          <span className="label">They receive in</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Contact currency">
            {CONTACT_CURRENCIES.map((code) => {
              const active = currency === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCurrency(code)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                    active
                      ? 'border-butter/60 bg-butter/15 text-butter-300'
                      : 'border-black/[0.08] bg-black/[0.035] text-cream-dim hover:bg-black/[0.065] hover:text-cream',
                  )}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-city" className="label">
              City{' '}
              <span className="font-medium normal-case tracking-normal text-cream-mute/80">
                (optional)
              </span>
            </label>
            <input
              id="contact-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lagos"
              autoComplete="off"
              maxLength={40}
              className="field h-12 text-[14px]"
            />
          </div>
          <div>
            <label htmlFor="contact-country" className="label">
              Country{' '}
              <span className="font-medium normal-case tracking-normal text-cream-mute/80">
                (optional)
              </span>
            </label>
            <input
              id="contact-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Nigeria"
              autoComplete="off"
              maxLength={40}
              className="field h-12 text-[14px]"
            />
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-2xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
          >
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary h-12 w-full text-[14px]">
          <UserPlus className="h-4 w-4" /> {editing ? 'Save changes' : 'Save contact'}
        </button>
        <button type="button" onClick={onClose} className="btn-ghost h-11 w-full text-[13px]">
          Cancel
        </button>

        <p className="text-[10.5px] leading-relaxed text-cream-mute">
          Payout details are stored only in this wallet’s ledger on this device. Receipts keep only
          the last 4 digits. Bank &amp; mobile money payout rails are coming soon, sends settle in
          Test Dollars over Fiber.
        </p>
      </form>
    </Sheet>
  );
}
