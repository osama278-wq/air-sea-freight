import type {
  FreightEmailDraft,
  FreightSource,
  IncotermOption,
  MarketRate,
  NormalizedFreightOption,
  NormalizedFreightResponse,
  NormalizedPoItem,
} from '../types/freight';

export const REQUEST_TIMEOUT_MS = 300_000; // 300 seconds
export const FIXED_DESTINATION = 'Muscat, Oman';

export const INCOTERM_OPTIONS: { value: IncotermOption; label: string }[] = [
  { value: 'unknown', label: 'Unknown / Per PO' },
  { value: 'EXW', label: 'EXW — Ex Works' },
  { value: 'FOB', label: 'FOB — Free On Board' },
  { value: 'FCA', label: 'FCA — Free Carrier' },
  { value: 'CFR', label: 'CFR — Cost and Freight' },
  { value: 'CIF', label: 'CIF — Cost, Insurance & Freight' },
  { value: 'DAP', label: 'DAP — Delivered at Place' },
  { value: 'DDP', label: 'DDP — Delivered Duty Paid' },
];

export interface WorkingStep {
  id: string;
  label: string;
  timeRangeLabel: string;
  startSec: number;
  endSec: number | null;
}

export const WORKING_STEPS: WorkingStep[] = [
  {
    id: 'read-po',
    label: 'Reading purchase order',
    timeRangeLabel: '0–20s',
    startSec: 0,
    endSec: 20,
  },
  {
    id: 'calc-weights',
    label: 'Calculating weights and volume',
    timeRangeLabel: '20–30s',
    startSec: 20,
    endSec: 30,
  },
  {
    id: 'research-providers',
    label: 'Researching providers and prices',
    timeRangeLabel: '30–150s',
    startSec: 30,
    endSec: 150,
  },
  {
    id: 'draft-rfqs',
    label: 'Drafting RFQ emails',
    timeRangeLabel: '150s+',
    startSec: 150,
    endSec: null,
  },
];

export function getWorkingStepIndex(elapsedSeconds: number): number {
  const sec = Number.isFinite(elapsedSeconds) && elapsedSeconds > 0 ? elapsedSeconds : 0;
  if (sec < 20) return 0;
  if (sec < 30) return 1;
  if (sec < 150) return 2;
  return 3;
}

export function formatElapsedTime(elapsedSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getSafeHttpUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    // Allow bare domains like "www.dhl.com" only if they have no protocol scheme
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
      try {
        const parsed = new URL(`https://${trimmed}`);
        return parsed.toString();
      } catch {
        return null;
      }
    }
    return null;
  }
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value.toLowerCase() === 'yes';
  }
  return false;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => asString(entry))
    .filter((entry) => entry.length > 0);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function normalizeFreightResponse(raw: unknown): NormalizedFreightResponse {
  const root = asRecord(raw);
  const poRaw = asRecord(root.po);
  const totalsRaw = asRecord(root.totals);

  const items: NormalizedPoItem[] = Array.isArray(poRaw.items)
    ? poRaw.items.map((itemRaw, index) => {
        const item = asRecord(itemRaw);
        return {
          line: asNullableNumber(item.line) ?? index + 1,
          description: asString(item.description, 'Unspecified item'),
          quantity: asNullableNumber(item.quantity),
          unit: asString(item.unit, 'pcs'),
          totalWeightKg: asNullableNumber(item.totalWeightKg),
          lengthCm: asNullableNumber(item.lengthCm),
          widthCm: asNullableNumber(item.widthCm),
          heightCm: asNullableNumber(item.heightCm),
          dimensionsApplyTo: asString(item.dimensionsApplyTo),
          dangerousGoods: asBoolean(item.dangerousGoods),
        };
      })
    : [];

  const options: NormalizedFreightOption[] = Array.isArray(root.options)
    ? root.options.map((optRaw) => {
        const opt = asRecord(optRaw);
        const emailVal = asString(opt.contactEmail);
        return {
          provider: asString(opt.provider, 'Unnamed provider'),
          providerType: asString(opt.providerType),
          website: asString(opt.website),
          omanPresence: asString(opt.omanPresence),
          mode: asString(opt.mode),
          service: asString(opt.service),
          indicativePrice: asNullableNumber(opt.indicativePrice),
          currency: asString(opt.currency),
          priceBasis: asString(opt.priceBasis),
          priceType: asString(opt.priceType),
          estimatedTotal: asNullableNumber(opt.estimatedTotal),
          transitDays: asNullableNumber(opt.transitDays),
          transitEstimated: asBoolean(opt.transitEstimated),
          contactEmail: emailVal || null,
          sourceUrl: asString(opt.sourceUrl),
          confidence: asString(opt.confidence),
          score: asNullableNumber(opt.score),
          notes: asString(opt.notes),
        };
      })
    : [];

  const sources: FreightSource[] = Array.isArray(root.sources)
    ? root.sources
        .map((srcRaw) => {
          const src = asRecord(srcRaw);
          const uri = asString(src.uri);
          const title = asString(src.title) || uri;
          return { title, uri };
        })
        .filter((src) => src.title.length > 0 || src.uri.length > 0)
    : [];

  const emails: FreightEmailDraft[] = Array.isArray(root.emails)
    ? root.emails.map((emailRaw) => {
        const email = asRecord(emailRaw);
        const to = asString(email.to);
        const gmailDraftId = asString(email.gmailDraftId) || null;
        const draftError = asString(email.draftError) || null;
        return {
          provider: asString(email.provider, 'Freight provider'),
          to,
          subject: asString(email.subject, 'Freight RFQ — Muscat, Oman'),
          body: typeof email.body === 'string' ? email.body : '',
          missingRecipient: asBoolean(email.missingRecipient) || to.length === 0,
          gmailDraftId,
          draftError,
          recipientStatus:
            email.recipientStatus === 'found' || email.recipientStatus === 'check'
              ? email.recipientStatus
              : null,
          recipientFoundOn: asString(email.recipientFoundOn),
        };
      })
    : [];

  const marketRates: MarketRate[] | null = Array.isArray(root.marketRates)
    ? root.marketRates.flatMap((rateRaw) => {
        const rate = asRecord(rateRaw);
        const low = asNullableNumber(rate.low);
        const estimateLow = asNullableNumber(rate.estimateLow);
        if (low === null || estimateLow === null) return [];
        return [
          {
            mode: asString(rate.mode),
            lane: asString(rate.lane),
            low,
            high: asNullableNumber(rate.high) ?? low,
            currency: asString(rate.currency, 'USD'),
            unit: asString(rate.unit),
            period: asString(rate.period),
            exactLane: asBoolean(rate.exactLane),
            scope: asString(rate.scope),
            confirmed: asBoolean(rate.confirmed),
            quantity: asNullableNumber(rate.quantity) ?? 1,
            estimateLow,
            estimateHigh: asNullableNumber(rate.estimateHigh) ?? estimateLow,
            sourceTitle: asString(rate.sourceTitle),
            sourceUrl: asString(rate.sourceUrl),
          },
        ];
      })
    : null;

  return {
    ok: root.ok === undefined ? true : Boolean(root.ok),
    fileName: asString(root.fileName, 'purchase-order.pdf'),
    generatedAt: asString(root.generatedAt),
    po: {
      poNumber: asString(poRaw.poNumber),
      supplierName: asString(poRaw.supplierName),
      items,
    },
    totals: {
      totalWeightKg: asNullableNumber(totalsRaw.totalWeightKg),
      totalCbm: asNullableNumber(totalsRaw.totalCbm),
      totalPackages: asNullableNumber(totalsRaw.totalPackages),
      airChargeableKg: asNullableNumber(totalsRaw.airChargeableKg),
      expressChargeableKg: asNullableNumber(totalsRaw.expressChargeableKg),
      seaRevenueTons: asNullableNumber(totalsRaw.seaRevenueTons),
      dangerousGoods: asBoolean(totalsRaw.dangerousGoods),
      suggestedModes: asStringArray(totalsRaw.suggestedModes),
    },
    origin: asString(root.origin),
    incoterm: asString(root.incoterm),
    readyDate: asString(root.readyDate),
    warnings: asStringArray(root.warnings),
    advisories: asStringArray(root.advisories),
    laneSummary: asString(root.laneSummary),
    recommendation: asString(root.recommendation),
    options,
    top3: asStringArray(root.top3),
    sources,
    emails,
    marketRates,
    raw,
  };
}

/**
 * Records which files were submitted and warns when the backend has not confirmed reading
 * all of them, so freight totals are never silently based on a partial order.
 */
export function applySubmittedFiles(
  result: NormalizedFreightResponse,
  files: { name: string; isPdf: boolean }[]
): NormalizedFreightResponse {
  const fileName = files.map((file) => file.name).join(', ') || result.fileName;
  const isSinglePdf = files.length === 1 && files[0].isPdf;
  const filesRead = asNullableNumber(asRecord(result.raw).filesRead);
  if (filesRead === null ? isSinglePdf : filesRead >= files.length) {
    return { ...result, fileName };
  }

  const warning =
    filesRead === null
      ? `The n8n workflow did not confirm that it read all submitted files (${fileName}). Check the line items and totals against your documents before using these results.`
      : `The n8n workflow read only ${filesRead} of ${files.length} submitted files (${fileName}). Weights, volume and prices may be incomplete.`;
  return { ...result, fileName, warnings: [warning, ...result.warnings] };
}

export function sortOptionsByScore(
  options: NormalizedFreightOption[]
): NormalizedFreightOption[] {
  return options
    .map((option, index) => ({ option, index }))
    .sort((a, b) => {
      const scoreA = a.option.score;
      const scoreB = b.option.score;
      if (scoreA === null && scoreB === null) return a.index - b.index;
      if (scoreA === null) return 1;
      if (scoreB === null) return -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.index - b.index;
    })
    .map((entry) => entry.option);
}

/** Leaves out unconfirmed rates when the same transport mode has a confirmed one. */
export function selectReliableRates(rates: MarketRate[]): MarketRate[] {
  const confirmedModes = new Set(rates.filter((rate) => rate.confirmed).map((rate) => rate.mode));
  return rates.filter((rate) => rate.confirmed || !confirmedModes.has(rate.mode));
}

export function isTop3Provider(provider: string, top3: string[]): boolean {
  const normalizedTarget = provider.trim().toLowerCase();
  if (!normalizedTarget || !Array.isArray(top3) || top3.length === 0) return false;
  return top3.some((name) => name.trim().toLowerCase() === normalizedTarget);
}

export function normalizeConfidence(
  confidence: string | null | undefined
): 'high' | 'medium' | 'low' {
  const val = (confidence || '').trim().toLowerCase();
  if (val === 'high') return 'high';
  if (val === 'medium' || val === 'med' || val === 'moderate') return 'medium';
  return 'low';
}

export function formatNumber(
  value: number | null | undefined,
  maxFractionDigits = 2
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatDimensions(
  lengthCm: number | null | undefined,
  widthCm: number | null | undefined,
  heightCm: number | null | undefined
): string {
  if (
    lengthCm === null ||
    lengthCm === undefined ||
    widthCm === null ||
    widthCm === undefined ||
    heightCm === null ||
    heightCm === undefined
  ) {
    return '—';
  }
  return `${formatNumber(lengthCm, 1)} × ${formatNumber(widthCm, 1)} × ${formatNumber(heightCm, 1)} cm`;
}

export function formatIndicativePrice(
  price: number | null | undefined,
  currency: string | null | undefined,
  priceBasis: string | null | undefined
): string {
  if (price === null || price === undefined || !Number.isFinite(price)) {
    return 'Quote on request';
  }
  const curr = (currency || 'USD').trim();
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: price % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(price);
  const basis = (priceBasis || '').trim();
  return basis ? `${curr} ${formatted} / ${basis}` : `${curr} ${formatted}`;
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function buildClipboardEmailText(email: FreightEmailDraft): string {
  const lines = [
    `To: ${email.to || '[Add recipient]'}`,
    `Subject: ${email.subject || ''}`,
    '',
    email.body || '',
  ];
  return lines.join('\n');
}

export function buildJsonDownloadFilename(result: NormalizedFreightResponse): string {
  const base = (result.po.poNumber || result.fileName || 'freightiq-result')
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'freightiq-result'}-freightiq.json`;
}

export function checkWebhookConfig(
  webhookUrl: string | undefined,
  sharedKey: string | undefined
): { configured: boolean; missingVars: string[] } {
  const missingVars: string[] = [];
  if (!webhookUrl || webhookUrl.trim().length === 0) {
    missingVars.push('VITE_N8N_WEBHOOK_URL');
  }
  if (!sharedKey || sharedKey.trim().length === 0) {
    missingVars.push('VITE_FREIGHTIQ_KEY');
  }
  return {
    configured: missingVars.length === 0,
    missingVars,
  };
}
