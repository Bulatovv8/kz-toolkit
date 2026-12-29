/**
 * The QR code on a Kazakhstan cash-register receipt links to a fiscal data operator's (OFD) check page
 * and carries the fiscal sign, total and purchase time. This parses it offline, with no request.
 *
 * Parameter names (i / fp, s / sum, t / date) follow the operators' public check forms.
 * Anything that does not parse is reported as null rather than guessed.
 */

export type ReceiptQr = {
  /** Total in minor units (tiyn): 1500.50 ₸ → 150050. */
  amount: number;
  /** Purchase time as an ISO string (interpreted in the runtime's local time zone), when present. */
  occurredAt: string | null;
  /** Operator host without "www." / "consumer.", e.g. "oofd.kz". */
  operator: string;
  fiscalSign: string | null;
};

const OPERATORS = /(^|\.)(oofd\.kz|kofd\.kz|wofd\.kz|ofd1\.kz|ofd\.kz|kazakhtelecom\.kz|ttc\.kz)$/i;

/** "1 500.50", "1500,5" → minor units; null if not a positive amount. */
export function parseAmount(text: string | null | undefined): number | null {
  if (!text) return null;
  const cleaned = text.replace(/[\s\u00a0]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const minor = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/** "20261120T183015", "2026-11-20T18:30:15", "20.11.2026 18:30" → ISO; null if unreadable. */
export function parseReceiptTime(text: string | null | undefined): string | null {
  if (!text) return null;
  const compact = /^(\d{4})(\d{2})(\d{2})T?(\d{2})(\d{2})(\d{2})?$/.exec(text)
    ?? /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text);
  let parts: number[] | null = null;
  if (compact) {
    const [, y, mo, d, h, mi, s = '0'] = compact;
    parts = [y, mo, d, h, mi, s].map(Number);
  } else {
    const dotted = /^(\d{2})\.(\d{2})\.(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text);
    if (dotted) {
      const [, d, mo, y, h, mi, s = '0'] = dotted;
      parts = [y, mo, d, h, mi, s].map(Number);
    }
  }
  if (!parts) return null;
  const [y, mo, d, h, mi, s] = parts;
  const date = new Date(y, mo - 1, d, h, mi, s);
  const real = date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d && h < 24 && mi < 60 && s < 60;
  return real ? date.toISOString() : null;
}

/** Parses the receipt QR content (a URL). Null when it is not a known OFD link or has no valid total. */
export function parseReceiptQr(data: string): ReceiptQr | null {
  let url: URL;
  try {
    url = new URL(data.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !OPERATORS.test(url.hostname)) return null;
  const params = url.searchParams;
  const amount = parseAmount(params.get('s') ?? params.get('sum'));
  if (amount === null) return null;
  return {
    amount,
    occurredAt: parseReceiptTime(params.get('t') ?? params.get('date')),
    operator: url.hostname.replace(/^(www|consumer)\./i, '').toLowerCase(),
    fiscalSign: params.get('i') ?? params.get('fp'),
  };
}

/**
 * A stable key for de-duplication: scanning the same receipt twice gives the same key.
 * Null without a fiscal sign, since the receipt cannot be identified reliably then.
 */
export function receiptKey(receipt: ReceiptQr): string | null {
  return receipt.fiscalSign
    ? ['receipt', receipt.operator, receipt.fiscalSign, receipt.amount, receipt.occurredAt ?? ''].join('|')
    : null;
}
