export type QuoteCurrency = 'OMR' | 'USD' | 'AED';

/** The cost headings the RFQ emails ask every forwarder to use. */
export const COST_FIELDS = [
  { key: 'freight', label: 'Freight' },
  { key: 'origin', label: 'Origin charges' },
  { key: 'port', label: 'Oman port / airport' },
  { key: 'customs', label: 'Customs clearance' },
  { key: 'delivery', label: 'Delivery to Muscat' },
] as const;

export type CostKey = (typeof COST_FIELDS)[number]['key'];

export interface ReceivedQuote {
  id: string;
  provider: string;
  mode: string;
  currency: QuoteCurrency;
  /** null = the forwarder did not state this cost; 0 = included or not applicable */
  costs: Record<CostKey, number | null>;
  transitDays: number | null;
  validUntil: string;
}

export interface RankedQuote extends ReceivedQuote {
  totalOmr: number;
  totalUsd: number;
  missing: string[];
  expired: boolean;
  /** 1 = lowest; null when the quote is incomplete or expired, because it cannot be compared fairly */
  rank: number | null;
  aboveLowestOmr: number | null;
}

// OMR and AED are pegged to the US dollar, so these rates are fixed
const USD_PER_UNIT: Record<QuoteCurrency, number> = {
  USD: 1,
  OMR: 1 / 0.3845,
  AED: 1 / 3.6725,
};

export const EMPTY_COSTS: Record<CostKey, number | null> = {
  freight: null,
  origin: null,
  port: null,
  customs: null,
  delivery: null,
};

/** Accepts "1,250.50"; returns null for blank and undefined for anything that is not a valid amount. */
export function parseAmount(text: string): number | null | undefined {
  const clean = text.trim().replace(/,/g, '');
  if (!clean) return null;
  if (!/^\d+(\.\d+)?$/.test(clean)) return undefined;
  return Number(clean);
}

export function rankQuotes(quotes: ReceivedQuote[], today: string): RankedQuote[] {
  const rows = quotes.map((quote): RankedQuote => {
    const sum = COST_FIELDS.reduce((total, { key }) => total + (quote.costs[key] ?? 0), 0);
    const totalUsd = sum * USD_PER_UNIT[quote.currency];
    return {
      ...quote,
      totalUsd,
      totalOmr: totalUsd / USD_PER_UNIT.OMR,
      missing: COST_FIELDS.filter(({ key }) => quote.costs[key] === null).map((f) => f.label),
      expired: Boolean(quote.validUntil) && quote.validUntil < today,
      rank: null,
      aboveLowestOmr: null,
    };
  });

  const comparable = rows
    .filter((row) => row.missing.length === 0 && !row.expired)
    .sort((a, b) => a.totalUsd - b.totalUsd);
  comparable.forEach((row, index) => {
    row.rank = index + 1;
    row.aboveLowestOmr = row.totalOmr - comparable[0].totalOmr;
  });

  return [...comparable, ...rows.filter((row) => row.rank === null)];
}

const STORAGE_PREFIX = 'freightiq_quotes_v1:';

export function loadQuotes(reportKey: string): ReceivedQuote[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + reportKey) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((q) => q && typeof q.provider === 'string' && q.currency in USD_PER_UNIT)
      .map((q) => ({ ...q, costs: { ...EMPTY_COSTS, ...q.costs } }));
  } catch {
    return [];
  }
}

export function saveQuotes(reportKey: string, quotes: ReceivedQuote[]): boolean {
  try {
    if (quotes.length === 0) window.localStorage.removeItem(STORAGE_PREFIX + reportKey);
    else window.localStorage.setItem(STORAGE_PREFIX + reportKey, JSON.stringify(quotes));
    return true;
  } catch {
    return false;
  }
}
