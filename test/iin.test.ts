import { describe, expect, it } from 'vitest';
import { binKind, idControlDigit, isValidIdNumber, normalizeIdNumber, parseIin } from '../src/index.js';

/** Appends the correct control digit, so tests never depend on real people's numbers. */
const withCheck = (first11: string) => first11 + idControlDigit(first11);

describe('IIN / BIN checksum', () => {
  it('accepts a number with the correct control digit', () => {
    const iin = withCheck('90010130012');
    expect(isValidIdNumber(iin)).toBe(true);
  });

  it('rejects a wrong control digit, wrong length and letters', () => {
    const iin = withCheck('90010130012');
    const wrong = iin.slice(0, 11) + ((Number(iin[11]) + 1) % 10);
    expect(isValidIdNumber(wrong)).toBe(false);
    expect(isValidIdNumber('12345')).toBe(false);
    expect(isValidIdNumber('9001013001AB')).toBe(false);
  });

  it('uses the second weight pass when the first sum gives 10', () => {
    // brute-force a prefix whose first pass hits 10, then check the result is self-consistent
    let prefix = '';
    for (let n = 0; n < 1e6 && !prefix; n++) {
      const p = String(10000000000 + n).slice(0, 11);
      const s = [...p].map(Number).reduce((a, x, i) => a + x * (i + 1), 0) % 11;
      if (s === 10 && idControlDigit(p) !== null) prefix = p;
    }
    expect(prefix).not.toBe('');
    expect(isValidIdNumber(withCheck(prefix))).toBe(true);
  });

  it('accepts spaces in input', () => {
    const iin = withCheck('90010130012');
    expect(isValidIdNumber(`${iin.slice(0, 6)} ${iin.slice(6)}`)).toBe(true);
    expect(normalizeIdNumber(' 900 101 ')).toBe('900101');
  });

  it('throws on a malformed prefix instead of guessing', () => {
    expect(() => idControlDigit('123')).toThrow(TypeError);
  });
});

describe('parseIin', () => {
  it('reads birth date and sex for each century code', () => {
    expect(parseIin(withCheck('90010130012'))).toEqual({ birthDate: '1990-01-01', sex: 'male' });
    expect(parseIin(withCheck('05123160034'))).toEqual({ birthDate: '2005-12-31', sex: 'female' });
    expect(parseIin(withCheck('99060220001'))).toEqual({ birthDate: '1899-06-02', sex: 'female' });
  });

  it('returns null for an impossible date or century code', () => {
    expect(parseIin(withCheck('90023130012'))).toBeNull(); // 31 February
    expect(parseIin(withCheck('90010190012'))).toBeNull(); // century code 9
  });
});

describe('binKind', () => {
  it('reads the entity type from the 5th digit', () => {
    expect(binKind(withCheck('15014000012'))).toBe('resident-legal-entity');
    expect(binKind(withCheck('15015000012'))).toBe('non-resident-legal-entity');
    expect(binKind(withCheck('15016000012'))).toBe('individual-entrepreneur-joint');
    expect(binKind(withCheck('15011000012'))).toBeNull();
  });
});
