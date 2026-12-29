/**
 * Kazakhstan IBAN (20 characters: KZ + 2 check digits + 3-digit bank code + 13 account characters)
 * and BIK (SWIFT-style bank code). A valid checksum does not prove who owns the account.
 */

const KZ_IBAN = /^KZ\d{2}\d{3}[0-9A-Z]{13}$/;
const BIK = /^[A-Z]{4}KZ[0-9A-Z]{2}([0-9A-Z]{3})?$/;

/** Removes spaces and upper-cases: "kz86 125k zt50 0410 0100" → "KZ86125KZT5004100100". */
export function normalizeIban(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/** ISO 13616 mod-97 remainder of the rearranged IBAN, computed in chunks (no BigInt needed). */
function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const n = parseInt(ch, 36);
    remainder = (remainder * (n > 9 ? 100 : 10) + n) % 97;
  }
  return remainder;
}

/** True for a well-formed Kazakhstan IBAN with correct check digits. Spaces and lower case are accepted. */
export function isValidKzIban(value: string): boolean {
  const iban = normalizeIban(value);
  return KZ_IBAN.test(iban) && mod97(iban) === 1;
}

/** The 3-digit bank code (IBAN positions 5–7), or null for an invalid IBAN. */
export function ibanBankCode(value: string): string | null {
  return isValidKzIban(value) ? normalizeIban(value).slice(4, 7) : null;
}

/** Builds a KZ IBAN with correct check digits from a 16-character BBAN (bank code + account). */
export function buildKzIban(bban: string): string {
  const b = bban.toUpperCase();
  if (!/^\d{3}[0-9A-Z]{13}$/.test(b)) throw new TypeError('BBAN must be 3 digits + 13 alphanumerics');
  const check = 98 - mod97(`KZ00${b}`);
  return `KZ${String(check).padStart(2, '0')}${b}`;
}

/** Groups an IBAN by 4 for display: "KZ86 125K ZT50 0410 0100". */
export function formatIban(value: string): string {
  return normalizeIban(value).replace(/(.{4})(?=.)/g, '$1 ');
}

/** True for an 8- or 11-character Kazakhstan BIK / SWIFT code, e.g. "KCJBKZKX". */
export function isValidBik(value: string): boolean {
  return BIK.test(value.trim().toUpperCase());
}
