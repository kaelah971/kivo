/** Playful profile stickers the owner can pick on Home (stored in the wallet ledger). */
export const STICKERS = [
  '🦊',
  '🐼',
  '🐸',
  '🐙',
  '🦄',
  '🐯',
  '🐨',
  '🐵',
  '🐰',
  '🐻',
  '🐥',
  '🐳',
] as const;

export function isValidSticker(value: unknown): value is string {
  return typeof value === 'string' && (STICKERS as readonly string[]).includes(value);
}
