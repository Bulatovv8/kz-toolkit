// Contract check against the real National Bank feed: fails loudly if the format changes.
import assert from 'node:assert/strict';
import { fetchNbkRates, convert } from '../dist/index.js';

const rates = await fetchNbkRates();
assert.ok(rates.length >= 20, `expected 20+ currencies, got ${rates.length}`);
for (const code of ['USD', 'EUR', 'RUB', 'CNY']) {
  const r = rates.find((x) => x.currency === code);
  assert.ok(r, `${code} missing from the feed`);
  assert.ok(r.rateToKzt > 0 && Number.isFinite(r.rateToKzt), `${code} rate is not a positive number`);
}
const usd = rates.find((x) => x.currency === 'USD').rateToKzt;
assert.ok(usd > 100 && usd < 5000, `USD rate ${usd} is outside a sane range`);
assert.ok(Math.abs(convert(1, 'USD', 'KZT', rates) - usd) < 1e-9);
console.log(`OK: ${rates.length} currencies, USD = ${usd} KZT`);
