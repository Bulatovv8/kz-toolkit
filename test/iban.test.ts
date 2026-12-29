import { describe, expect, it } from 'vitest';
import { buildKzIban, formatIban, ibanBankCode, isValidBik, isValidKzIban, normalizeIban } from '../src/index.js';

// Example IBAN from the SWIFT IBAN registry, not a real account.
const EXAMPLE = 'KZ86125KZT5004100100';

describe('KZ IBAN', () => {
  it('accepts the registry example in any spacing and case', () => {
    expect(isValidKzIban(EXAMPLE)).toBe(true);
    expect(isValidKzIban('kz86 125k zt50 0410 0100')).toBe(true);
  });

  it('rejects a changed character, wrong country and wrong length', () => {
    expect(isValidKzIban('KZ86125KZT5004100101')).toBe(false);
    expect(isValidKzIban('DE86125KZT5004100100')).toBe(false);
    expect(isValidKzIban('KZ86125KZT50041001')).toBe(false);
  });

  it('extracts the bank code', () => {
    expect(ibanBankCode(EXAMPLE)).toBe('125');
    expect(ibanBankCode('nonsense')).toBeNull();
  });

  it('builds IBANs that validate (round trip)', () => {
    expect(buildKzIban('125KZT5004100100')).toBe(EXAMPLE);
    for (const bban of ['7220000000000001', '601ABCDEFGHIJKLM', '9990000000000000']) {
      expect(isValidKzIban(buildKzIban(bban))).toBe(true);
    }
    expect(() => buildKzIban('12')).toThrow(TypeError);
  });

  it('formats for display', () => {
    expect(formatIban(EXAMPLE)).toBe('KZ86 125K ZT50 0410 0100');
    expect(normalizeIban(formatIban(EXAMPLE))).toBe(EXAMPLE);
  });
});

describe('BIK', () => {
  it('accepts 8- and 11-character Kazakhstan codes', () => {
    expect(isValidBik('KCJBKZKX')).toBe(true);
    expect(isValidBik('halykzka')).toBe(true);
    expect(isValidBik('CASPKZKAXXX')).toBe(true);
  });

  it('rejects non-KZ and malformed codes', () => {
    expect(isValidBik('DEUTDEFF')).toBe(false);
    expect(isValidBik('KCJBKZ')).toBe(false);
  });
});
