import { describe, expect, it } from 'vitest';
import { convert, fetchNbkRates, nbkFeedDate, parseNbkRates } from '../src/index.js';

const FEED = `<?xml version="1.0" encoding="utf-8"?>
<rates>
  <title>Official exchange rates of National Bank of Republic Kazakhstan</title>
  <item><fullname>ДОЛЛАР США</fullname><title>USD</title><description>512.34</description><quant>1</quant></item>
  <item><fullname>УЗБЕКСКИХ СУМОВ</fullname><title>UZS</title><description>4.05</description><quant>100</quant></item>
  <item><fullname>СЛОМАННАЯ ЗАПИСЬ</fullname><title>XXX</title><description></description><quant>1</quant></item>
</rates>`;

describe('NBK rates', () => {
  it('reads rates per one unit and skips broken items', () => {
    expect(parseNbkRates(FEED)).toEqual([
      { currency: 'USD', rateToKzt: 512.34 },
      { currency: 'UZS', rateToKzt: 0.0405 },
    ]);
  });

  it('formats the feed date as DD.MM.YYYY', () => {
    expect(nbkFeedDate(new Date(Date.UTC(2026, 0, 5)))).toBe('05.01.2026');
  });

  it('converts through tenge and returns null for unknown currencies', () => {
    const rates = parseNbkRates(FEED);
    expect(convert(10, 'USD', 'KZT', rates)).toBeCloseTo(5123.4);
    expect(convert(5123.4, 'KZT', 'USD', rates)).toBeCloseTo(10);
    expect(convert(1, 'USD', 'UZS', rates)).toBeCloseTo(12650.37, 1);
    expect(convert(1, 'EUR', 'KZT', rates)).toBeNull();
  });

  it('fetches with an injected fetch and surfaces HTTP errors', async () => {
    let calledUrl = '';
    const ok = (async (url: string) => {
      calledUrl = url;
      return new Response(FEED);
    }) as unknown as typeof fetch;
    const rates = await fetchNbkRates(new Date(Date.UTC(2026, 11, 29)), ok);
    expect(calledUrl).toBe('https://nationalbank.kz/rss/get_rates.cfm?fdate=29.12.2026');
    expect(rates).toHaveLength(2);

    const fail = (async () => new Response('', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchNbkRates(new Date(), fail)).rejects.toThrow('HTTP 503');
  });
});
