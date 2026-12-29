/**
 * IIN (individual identification number) and BIN (business identification number) of Kazakhstan.
 * Both are 12 digits; the 12th is a control digit computed with two weight passes.
 * A valid checksum proves the number is well-formed, not that it exists or who owns it.
 */

const W1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const W2 = [3, 4, 5, 6, 7, 8, 9, 10, 11, 1, 2];

/** Keeps digits only: " 900 101 300 123 " → "900101300123". */
export function normalizeIdNumber(value: string): string {
  return value.replace(/\D/g, '');
}

/** Control digit for the first 11 digits, or null when no valid number has that prefix. */
export function idControlDigit(first11: string): number | null {
  if (!/^\d{11}$/.test(first11)) throw new TypeError('expected exactly 11 digits');
  const d = [...first11].map(Number);
  let s = d.reduce((acc, x, i) => acc + x * W1[i], 0) % 11;
  if (s === 10) {
    s = d.reduce((acc, x, i) => acc + x * W2[i], 0) % 11;
    if (s === 10) return null;
  }
  return s;
}

/** True when the value is 12 digits with a correct control digit. Works for both IIN and BIN. */
export function isValidIdNumber(value: string): boolean {
  const v = normalizeIdNumber(value);
  if (v.length !== 12 || v !== value.replace(/\s/g, '')) return false;
  return idControlDigit(v.slice(0, 11)) === Number(v[11]);
}

export type Sex = 'male' | 'female';

export type IinInfo = {
  /** YYYY-MM-DD */
  birthDate: string;
  sex: Sex;
};

/**
 * Reads birth date and sex from a valid IIN. The 7th digit encodes century and sex:
 * 1/2 → 1800s, 3/4 → 1900s, 5/6 → 2000s; odd = male, even = female.
 * Returns null for an invalid IIN or one whose date part is not a real date (e.g. a BIN).
 */
export function parseIin(value: string): IinInfo | null {
  if (!isValidIdNumber(value)) return null;
  const v = normalizeIdNumber(value);
  const code = Number(v[6]);
  if (code < 1 || code > 6) return null;
  const year = 1800 + Math.ceil(code / 2) * 100 - 100 + Number(v.slice(0, 2));
  const month = Number(v.slice(2, 4));
  const day = Number(v.slice(4, 6));
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return {
    birthDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    sex: code % 2 === 1 ? 'male' : 'female',
  };
}

export type BinKind = 'resident-legal-entity' | 'non-resident-legal-entity' | 'individual-entrepreneur-joint';

/**
 * Reads the entity type from a valid BIN (5th digit): 4 resident legal entity,
 * 5 non-resident legal entity, 6 joint individual entrepreneurship. Null otherwise.
 */
export function binKind(value: string): BinKind | null {
  if (!isValidIdNumber(value)) return null;
  const kinds: Record<string, BinKind> = {
    '4': 'resident-legal-entity',
    '5': 'non-resident-legal-entity',
    '6': 'individual-entrepreneur-joint',
  };
  return kinds[normalizeIdNumber(value)[4]] ?? null;
}
