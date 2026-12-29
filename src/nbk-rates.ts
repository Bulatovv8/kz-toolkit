/**
 * Official exchange rates of the National Bank of Kazakhstan (NBK).
 * Feed: https://nationalbank.kz/rss/get_rates.cfm?fdate=DD.MM.YYYY
 */

export type NbkRate = {
  /** ISO 4217 code, e.g. "USD". */
  currency: string;
  /** Tenge per ONE unit of the currency (the feed's price divided by its quantity). */
  rateToKzt: number;
};

export const NBK_RATES_URL = 'https://nationalbank.kz/rss/get_rates.cfm';

/** Parses the NBK XML feed. Plain string parsing, so it runs in Node, Deno, browsers and edge runtimes. */
export function parseNbkRates(xml: string): NbkRate[] {
  const rates: NbkRate[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const field = (name: string) => item.match(new RegExp(`<${name}>\\s*([^<]*?)\\s*</${name}>`))?.[1];
    const currency = field('title');
    const price = Number(field('description'));
    const quantity = Number(field('quant'));
    if (!currency || !/^[A-Z]{3}$/.test(currency)) continue;
    if (!(price > 0) || !(quantity > 0)) continue;
    rates.push({ currency, rateToKzt: price / quantity });
  }
  return rates;
}

/** The feed expects DD.MM.YYYY (UTC date parts). */
export function nbkFeedDate(date: Date): string {
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

/**
 * Downloads and parses the rates for a date (default: today). Uses the global fetch
 * (Node 18+, Deno, browsers); pass your own fetch for tests or custom transport.
 */
export async function fetchNbkRates(date: Date = new Date(), fetchImpl: typeof fetch = fetch): Promise<NbkRate[]> {
  const res = await fetchImpl(`${NBK_RATES_URL}?fdate=${nbkFeedDate(date)}`);
  if (!res.ok) throw new Error(`NBK feed responded with HTTP ${res.status}`);
  return parseNbkRates(await res.text());
}

/** Converts between two currencies (or KZT) using NBK rates. Null when a rate is missing. */
export function convert(amount: number, from: string, to: string, rates: NbkRate[]): number | null {
  const toKzt = (code: string) => (code === 'KZT' ? 1 : rates.find((r) => r.currency === code)?.rateToKzt ?? null);
  const a = toKzt(from);
  const b = toKzt(to);
  return a === null || b === null ? null : (amount * a) / b;
}
