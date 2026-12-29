import { describe, expect, it } from 'vitest';
import { parseAmount, parseReceiptQr, parseReceiptTime, receiptKey } from '../src/index.js';

// Synthetic QR contents in the shape of an operator's check link.
describe('parseReceiptQr', () => {
  it('reads total, time, operator and fiscal sign', () => {
    const qr = parseReceiptQr('http://consumer.oofd.kz?i=1234567890&f=600300000001&s=1500.50&t=20261120T183015');
    expect(qr).toMatchObject({ amount: 150050, operator: 'oofd.kz', fiscalSign: '1234567890' });
    expect(new Date(qr!.occurredAt!).getHours()).toBe(18);
  });

  it('accepts other operators and a comma in the sum', () => {
    expect(parseReceiptQr('https://consumer.kofd.kz/?i=1&f=2&s=2000,00&t=20261120T0910')?.amount).toBe(200000);
    expect(parseReceiptQr('https://ofd1.kz/t/?i=1&s=99')?.occurredAt).toBeNull();
  });

  it('refuses anything that is not a receipt link instead of guessing', () => {
    expect(parseReceiptQr('https://kaspi.kz/pay?s=1500')).toBeNull();
    expect(parseReceiptQr('http://consumer.oofd.kz?i=1&f=2')).toBeNull();
    expect(parseReceiptQr('http://consumer.oofd.kz?s=-5')).toBeNull();
    expect(parseReceiptQr('hello')).toBeNull();
    expect(parseReceiptQr('http://evil.example/?x=consumer.oofd.kz&s=10')).toBeNull();
    expect(parseReceiptQr('http://oofd.kz.evil.example/?s=10')).toBeNull();
  });

  it('gives the same receipt the same key', () => {
    const url = 'http://consumer.oofd.kz?i=777&f=1&s=1500&t=20261120T183015';
    expect(receiptKey(parseReceiptQr(url)!)).toBe(receiptKey(parseReceiptQr(url)!));
    expect(receiptKey(parseReceiptQr('http://consumer.oofd.kz?s=1500')!)).toBeNull();
  });
});

describe('helpers', () => {
  it('parses amounts into minor units', () => {
    expect(parseAmount('1 500.5')).toBe(150050);
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount(null)).toBeNull();
  });

  it('parses the three time formats and rejects impossible dates', () => {
    expect(parseReceiptTime('2026-11-20T18:30:15')).not.toBeNull();
    expect(parseReceiptTime('20.11.2026 18:30')).not.toBeNull();
    expect(parseReceiptTime('20260231T120000')).toBeNull();
    expect(parseReceiptTime('20261120T250000')).toBeNull();
  });
});
