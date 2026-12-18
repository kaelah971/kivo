'use client';

import { Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { contactTag, payoutSummary } from '@/lib/corridor';
import { avatarFor, initials } from '@/lib/format';
import type { SavedContact } from '@/lib/fiber/types';

/** Manage saved contacts: list with masked payout details, Edit, Delete, Add. */
export default function ContactsSheet({
  open,
  onClose,
  onAdd,
  onEdit,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: () => void;
  onEdit: (contact: SavedContact) => void;
}) {
  const { contacts, removeContact, isDemo } = useWallet();

  return (
    <Sheet open={open} onClose={onClose} title="Saved contacts">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
            Saved contacts
          </h2>
          <p className="mt-0.5 text-[11px] text-cream-mute">
            {isDemo
              ? 'Demo wallet · sample contacts seeded for the tour'
              : 'Only contacts you save appear here'}
          </p>
        </div>
        <button type="button" onClick={onAdd} className="btn-secondary h-10 shrink-0 px-3.5 text-[12px]">
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {contacts.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-black/[0.12] bg-black/[0.025] px-4 py-6 text-center">
          <UserRound className="mx-auto h-6 w-6 text-cream-mute" />
          <p className="mt-2 text-[12.5px] font-bold text-cream">No saved contacts yet</p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream-mute">
            Add someone with their bank or mobile money details to pick them on the Send screen.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {contacts.map((contact) => {
            const colors = avatarFor(contact.name);
            return (
              <div
                key={contact.id}
                className="flex items-start gap-3 rounded-2xl border border-black/[0.07] bg-black/[0.03] px-3.5 py-3"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
                  style={{ backgroundColor: colors.bg, color: colors.fg }}
                >
                  {initials(contact.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-cream">{contact.name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-cream-mute">
                    {contactTag(contact)}
                    {contact.country ? ` · ${contact.country}` : ''}
                  </p>
                  <p className="mt-1 truncate text-[11.5px] font-semibold text-cream-dim">
                    {payoutSummary(contact)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEdit(contact)}
                    aria-label={`Edit ${contact.name}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-black/[0.08] bg-black/[0.045] px-2.5 text-[11px] font-bold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeContact(contact.id)}
                    aria-label={`Delete ${contact.name}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-danger/25 bg-danger/10 px-2.5 text-[11px] font-bold text-danger transition-colors hover:bg-danger/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-[10.5px] leading-relaxed text-cream-mute">
        Account &amp; mobile money numbers stay in this wallet’s ledger on this device, receipts
        only keep the last 4 digits. Bank &amp; mobile money payout rails are coming soon; sends
        settle in Test Dollars over Fiber.
      </p>
    </Sheet>
  );
}
