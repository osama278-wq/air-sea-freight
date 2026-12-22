export type IncotermOption =
  | 'EXW'
  | 'FOB'
  | 'FCA'
  | 'CFR'
  | 'CIF'
  | 'DAP'
  | 'DDP'
  | 'unknown';

export type FreightModeOption = 'compare' | 'air' | 'sea';

export interface UploadFormValues {
  files: File[];
  origin: string;
  readyDate: string;
  incoterm: IncotermOption;
  mode: FreightModeOption;
  notes: string;
}

export interface FreightPoItem {
  line: number;
  description: string;
  quantity: number;
  unit: string;
  totalWeightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  dimensionsApplyTo: string;
  dangerousGoods: boolean;
}

export interface FreightPo {
  poNumber?: string;
  supplierName?: string;
  items: FreightPoItem[];
}

export interface FreightTotals {
  totalWeightKg: number;
  totalCbm: number;
  totalPackages: number | null;
  airChargeableKg: number;
  expressChargeableKg: number;
  seaRevenueTons: number;
  dangerousGoods: boolean;
  suggestedModes: string[];
}

export interface FreightOption {
  provider: string;
  providerType?: string;
  website?: string;
  omanPresence?: string;
  mode?: string;
  service?: string;
  indicativePrice?: number | null;
  currency?: string;
  priceBasis?: string;
  priceType?: string;
  estimatedTotal?: number | null;
  transitDays?: number | null;
  contactEmail?: string | null;
  sourceUrl?: string;
  confidence?: string;
  score?: number;
  notes?: string;
}

export interface FreightSource {
  title: string;
  uri: string;
}

export interface MarketRate {
  mode: string;
  lane: string;
  low: number;
  high: number;
  currency: string;
  unit: string;
  period: string;
  exactLane: boolean;
  scope: string;
  /** true = the workflow opened the source page and found these numbers on it */
  confirmed: boolean;
  quantity: number;
  estimateLow: number;
  estimateHigh: number;
  sourceTitle: string;
  sourceUrl: string;
}

export interface FreightEmailDraft {
  provider: string;
  to: string;
  subject: string;
  body: string;
  missingRecipient: boolean;
  gmailDraftId: string | null;
  draftError: string | null;
  /** 'found' = the address appears on the provider's own website */
  recipientStatus?: 'found' | 'check' | null;
  recipientFoundOn?: string;
}

export interface FreightResponse {
  ok: boolean;
  /** Number of uploaded files the n8n workflow actually read */
  filesRead?: number;
  fileName: string;
  generatedAt: string;
  po: FreightPo;
  totals: FreightTotals;
  origin: string;
  incoterm: string;
  readyDate: string;
  warnings: string[];
  advisories: string[];
  laneSummary: string;
  recommendation: string;
  options: FreightOption[];
  top3: string[];
  sources: FreightSource[];
  emails: FreightEmailDraft[];
}

export interface NormalizedPoItem {
  line: number | null;
  description: string;
  quantity: number | null;
  unit: string;
  totalWeightKg: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  dimensionsApplyTo: string;
  dangerousGoods: boolean;
}

export interface NormalizedTotals {
  totalWeightKg: number | null;
  totalCbm: number | null;
  totalPackages: number | null;
  airChargeableKg: number | null;
  expressChargeableKg: number | null;
  seaRevenueTons: number | null;
  dangerousGoods: boolean;
  suggestedModes: string[];
}

export interface NormalizedFreightOption {
  provider: string;
  providerType: string;
  website: string;
  omanPresence: string;
  mode: string;
  service: string;
  indicativePrice: number | null;
  currency: string;
  priceBasis: string;
  priceType: string;
  estimatedTotal: number | null;
  transitDays: number | null;
  transitEstimated: boolean;
  contactEmail: string | null;
  sourceUrl: string;
  confidence: string;
  score: number | null;
  notes: string;
}

export interface NormalizedFreightResponse {
  ok: boolean;
  fileName: string;
  generatedAt: string;
  po: {
    poNumber: string;
    supplierName: string;
    items: NormalizedPoItem[];
  };
  totals: NormalizedTotals;
  origin: string;
  incoterm: string;
  readyDate: string;
  warnings: string[];
  advisories: string[];
  laneSummary: string;
  recommendation: string;
  options: NormalizedFreightOption[];
  top3: string[];
  sources: FreightSource[];
  emails: FreightEmailDraft[];
  /** null for reports made before the price guide existed */
  marketRates: MarketRate[] | null;
  raw: unknown;
}

export interface HistoryEntry {
  id: string;
  savedAt: string;
  isDemo?: boolean;
  data: NormalizedFreightResponse;
}

export type AppScreen = 'upload' | 'working' | 'results';
