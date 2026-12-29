# kz-toolkit

[![CI](https://github.com/Bulatovv8/kz-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/Bulatovv8/kz-toolkit/actions/workflows/ci.yml)
[![Live NBK feed](https://github.com/Bulatovv8/kz-toolkit/actions/workflows/live-nbk.yml/badge.svg)](https://github.com/Bulatovv8/kz-toolkit/actions/workflows/live-nbk.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Dependencies](https://img.shields.io/badge/dependencies-0-2ea44f)
![License](https://img.shields.io/badge/license-MIT-blue)

Zero-dependency TypeScript utilities for building software in **Kazakhstan**: validate IIN/BIN and IBAN, read birth date from an IIN, parse fiscal receipt QR codes and get official National Bank exchange rates.

Extracted from production code of [Moneybek](https://apps.apple.com/kz/app/moneybek-expense-tracker/id6825653018) (personal finance app) and SENIM AI (invoice fraud checks). Runs in Node 18+, Deno, browsers, React Native and edge runtimes.

## Install

```bash
npm install github:Bulatovv8/kz-toolkit
```

## Usage

### IIN / BIN

```ts
import { isValidIdNumber, parseIin, binKind } from 'kz-toolkit';

isValidIdNumber('900101300126');   // checksum of the 12th digit (both passes)
parseIin('900101300126');          // { birthDate: '1990-01-01', sex: 'male' }
binKind('150140000121');           // 'resident-legal-entity'
```

### IBAN and BIK

```ts
import { isValidKzIban, ibanBankCode, formatIban, buildKzIban, isValidBik } from 'kz-toolkit';

isValidKzIban('kz86 125k zt50 0410 0100'); // true — ISO 13616 mod-97, KZ structure
ibanBankCode('KZ86125KZT5004100100');      // '125'
formatIban('KZ86125KZT5004100100');        // 'KZ86 125K ZT50 0410 0100'
buildKzIban('125KZT5004100100');           // 'KZ86125KZT5004100100'
isValidBik('HALYKZKA');                    // true
```

### Fiscal receipt QR (OFD)

```ts
import { parseReceiptQr, receiptKey } from 'kz-toolkit';

const receipt = parseReceiptQr('http://consumer.oofd.kz?i=1234567890&f=600300000001&s=1500.50&t=20261120T183015');
// { amount: 150050, occurredAt: '2026-11-20T…', operator: 'oofd.kz', fiscalSign: '1234567890' }

receiptKey(receipt!); // stable key — scanning the same receipt twice won't create a duplicate
```

Amounts are in minor units (tiyn) to avoid floating-point errors. Unknown hosts, look-alike domains and malformed totals return `null` instead of a guess.

### National Bank exchange rates

```ts
import { fetchNbkRates, convert } from 'kz-toolkit';

const rates = await fetchNbkRates();          // today's official rates, ~48 currencies
convert(100, 'USD', 'KZT', rates);            // tenge
convert(10_000, 'KZT', 'EUR', rates);         // through tenge, null if a rate is missing
```

Rates are normalised per one unit (the feed quotes some currencies per 100).

## Design

- **No dependencies**, tree-shakeable ES modules, strict TypeScript with bundled types.
- **Fails closed**: anything that cannot be parsed returns `null`; malformed arguments throw `TypeError`.
- **Offline-first**: everything except `fetchNbkRates` is pure; `fetchNbkRates` accepts an injected `fetch` for testing.
- A valid checksum proves a number is well-formed — not that the person, company or account exists.

## Development

```bash
npm install
npm test          # vitest
npm run typecheck
npm run build
```

## License

MIT
