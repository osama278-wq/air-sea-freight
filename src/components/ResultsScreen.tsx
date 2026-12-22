import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Plus,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type { FreightEmailDraft, NormalizedFreightResponse } from '../types/freight';
import {
  FIXED_DESTINATION,
  buildClipboardEmailText,
  buildJsonDownloadFilename,
  formatDateTime,
  formatDimensions,
  formatIndicativePrice,
  formatNumber,
  getSafeHttpUrl,
  isTop3Provider,
  normalizeConfidence,
  sortOptionsByScore,
} from '../utils/freight';

import { MarketPriceGuide } from './MarketPriceGuide';
import { QuoteComparison } from './QuoteComparison';

const GMAIL_DRAFTS_URL = 'https://mail.google.com/mail/u/0/#drafts';

interface ResultsScreenProps {
  result: NormalizedFreightResponse;
  isDemo?: boolean;
  onNewSearch: () => void;
}

export function ResultsScreen({ result, isDemo = false, onNewSearch }: ResultsScreenProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const sortedOptions = sortOptionsByScore(result.options);
  const hasWarningsOrAdvisories = result.warnings.length > 0 || result.advisories.length > 0;

  const handleDownloadJson = () => {
    try {
      const payload = JSON.stringify(result.raw ?? result, null, 2);
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildJsonDownloadFilename(result);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Fail safely if Blob download is blocked
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyEmail = async (email: FreightEmailDraft, index: number) => {
    const text = buildClipboardEmailText(email);
    let copied = false;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((current) => (current === index ? null : current));
      }, 2000);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-8">
      {/* Print-Only HTE Branded Header */}
      <div className="print-only pb-3 mb-4 border-b-2 border-[var(--hte-navy)]">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-base font-bold text-[var(--hte-navy)]">
              High Tower Engineering L.L.C (HTE)
            </p>
            <p className="text-xs text-[var(--hte-muted)]">
              Muscat, Sultanate of Oman · FreightIQ Agent — Freight Price Intelligence
            </p>
          </div>
          <p className="text-xs font-medium text-[var(--hte-navy)] tabular-nums">
            {formatDateTime(result.generatedAt)}
          </p>
        </div>
      </div>

      {/* 1. Header & Action Controls */}
      <section className="print-section hte-card p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[15px] font-semibold text-[var(--hte-blue)]">
                Procurement Freight Report
              </p>
              {isDemo && (
                <span className="text-xs font-semibold text-[var(--hte-blue)] bg-[#EEF5FC] border border-[var(--hte-blue)]/25 px-2.5 py-0.5 rounded-[4px]">
                  Demo preview
                </span>
              )}
            </div>

            <h1 className="text-[26px] sm:text-[34px] font-medium text-[var(--hte-navy)] tracking-tight leading-tight break-words">
              {result.po.poNumber || 'Freight Quote Analysis'}
            </h1>

            {/* Clean unboxed metadata strip */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-[15px] text-[var(--hte-text-dark)]">
              <span className="font-semibold text-[var(--hte-navy)] inline-flex items-center gap-1.5">
                <span>{result.origin || 'Origin not specified'}</span>
                <ArrowRight
                  className="w-4 h-4 text-[var(--hte-blue)] shrink-0"
                  aria-hidden="true"
                />
                <span>{FIXED_DESTINATION}</span>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Incoterm:{' '}
                <strong className="font-semibold text-[var(--hte-navy)]">
                  {result.incoterm || '—'}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">
                Ready:{' '}
                <strong className="font-semibold text-[var(--hte-navy)]">
                  {result.readyDate || '—'}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[var(--hte-muted)]">
              <span className="break-all">File: {result.fileName || '—'}</span>
              {result.po.supplierName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Supplier: {result.po.supplierName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Generated: {formatDateTime(result.generatedAt)}</span>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="hte-btn-secondary !py-2.5 !px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download JSON</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="hte-btn-secondary !py-2.5 !px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onNewSearch}
              className="hte-btn-primary !py-2.5 !px-5 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>New search</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Warnings & Advisories Box (Semantic Amber) */}
      {hasWarningsOrAdvisories && (
        <section
          aria-label="Warnings and advisories"
          className="print-section print-break-inside-avoid bg-amber-50 border border-amber-300 rounded-[6px] p-4 sm:p-5 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-3 min-w-0 flex-1">
              <h2 className="text-base font-semibold text-amber-950">Warnings &amp; Advisories</h2>

              {result.warnings.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-amber-900 mb-1">Warnings</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm sm:text-[15px] text-amber-950 leading-[1.65]">
                    {result.warnings.map((warning, idx) => (
                      <li key={`warn-${idx}`}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.advisories.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-amber-900 mb-1">Advisories</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm sm:text-[15px] text-amber-900 leading-[1.65]">
                    {result.advisories.map((advisory, idx) => (
                      <li key={`adv-${idx}`}>{advisory}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Cargo Summary (4 HTE Stat Cards with 3px --hte-blue top border + Suggested Modes) */}
      <section className="print-section print-break-inside-avoid space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">Shipment Metrics</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Cargo Summary
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[var(--hte-muted)] tabular-nums">
            {result.totals.totalPackages !== null && (
              <span>Packages: {formatNumber(result.totals.totalPackages, 0)}</span>
            )}
            {result.totals.expressChargeableKg !== null && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span>Express chargeable: {formatNumber(result.totals.expressChargeableKg)} kg</span>
              </>
            )}
            {result.totals.dangerousGoods && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Contains Dangerous Goods
                </span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="hte-card border-t-[3px] border-t-[var(--hte-blue)] p-4 sm:p-5">
            <p className="text-xs sm:text-[13px] font-medium text-[var(--hte-muted)]">
              Total weight
            </p>
            <p className="mt-2 text-2xl sm:text-[28px] font-semibold text-[var(--hte-navy)] tabular-nums leading-none">
              {formatNumber(result.totals.totalWeightKg)}
              <span className="ml-1.5 text-sm font-medium text-[var(--hte-muted)]">kg</span>
            </p>
          </div>
          <div className="hte-card border-t-[3px] border-t-[var(--hte-blue)] p-4 sm:p-5">
            <p className="text-xs sm:text-[13px] font-medium text-[var(--hte-muted)]">Total CBM</p>
            <p className="mt-2 text-2xl sm:text-[28px] font-semibold text-[var(--hte-navy)] tabular-nums leading-none">
              {formatNumber(result.totals.totalCbm)}
              <span className="ml-1.5 text-sm font-medium text-[var(--hte-muted)]">m³</span>
            </p>
          </div>
          <div className="hte-card border-t-[3px] border-t-[var(--hte-blue)] p-4 sm:p-5">
            <p className="text-xs sm:text-[13px] font-medium text-[var(--hte-muted)]">
              Air chargeable
            </p>
            <p className="mt-2 text-2xl sm:text-[28px] font-semibold text-[var(--hte-navy)] tabular-nums leading-none">
              {formatNumber(result.totals.airChargeableKg)}
              <span className="ml-1.5 text-sm font-medium text-[var(--hte-muted)]">kg</span>
            </p>
          </div>
          <div className="hte-card border-t-[3px] border-t-[var(--hte-blue)] p-4 sm:p-5">
            <p className="text-xs sm:text-[13px] font-medium text-[var(--hte-muted)]">Sea W/M</p>
            <p className="mt-2 text-2xl sm:text-[28px] font-semibold text-[var(--hte-navy)] tabular-nums leading-none">
              {formatNumber(result.totals.seaRevenueTons)}
              <span className="ml-1.5 text-sm font-medium text-[var(--hte-muted)]">W/M</span>
            </p>
          </div>
        </div>

        {result.totals.suggestedModes.length > 0 && (
          <div className="hte-card px-4 sm:px-5 py-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs sm:text-sm font-semibold text-[var(--hte-navy)] mr-1">
              Suggested modes:
            </span>
            {result.totals.suggestedModes.map((mode, idx) => (
              <span
                key={`mode-${idx}`}
                className="inline-flex items-center px-3 py-1 text-xs font-semibold text-[var(--hte-navy)] bg-[#EEF5FC] border border-[var(--hte-blue)]/25 rounded-[4px] whitespace-nowrap"
              >
                {mode}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 4. Goods Table */}
      <section className="print-section space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">Purchase Order</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Goods Line Items
            </h2>
          </div>
          <span className="text-xs sm:text-sm font-medium text-[var(--hte-muted)] tabular-nums">
            {result.po.items.length} {result.po.items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="hte-card overflow-hidden">
          {result.po.items.length === 0 ? (
            <div className="p-6 text-sm text-[var(--hte-muted)]">
              No individual line items were extracted from this purchase order.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--hte-navy)] text-white text-xs font-semibold">
                    <th className="py-3.5 px-4 w-14">Line</th>
                    <th className="py-3.5 px-4">Description</th>
                    <th className="py-3.5 px-4 text-right">Qty</th>
                    <th className="py-3.5 px-4">Unit</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Weight (kg)</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Dimensions (L × W × H cm)</th>
                    <th className="py-3.5 px-4 text-center w-20">DG</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-sm">
                  {result.po.items.map((item, idx) => (
                    <tr
                      key={`item-${item.line ?? idx}-${idx}`}
                      className="odd:bg-white even:bg-[#F8FAFC] hover:bg-[#EEF5FC]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-xs text-[var(--hte-muted)] tabular-nums">
                        {item.line ?? idx + 1}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--hte-text-dark)] font-medium min-w-[220px] max-w-md leading-snug">
                        {item.description}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[var(--hte-navy)]">
                        {formatNumber(item.quantity, 2)}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--hte-text)] whitespace-nowrap">
                        {item.unit || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[var(--hte-navy)] whitespace-nowrap">
                        {formatNumber(item.totalWeightKg)}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--hte-text-dark)]">
                        <div className="font-medium text-xs tabular-nums whitespace-nowrap">
                          {formatDimensions(item.lengthCm, item.widthCm, item.heightCm)}
                        </div>
                        {item.dimensionsApplyTo && (
                          <div className="text-xs text-[var(--hte-muted)] mt-0.5">
                            {item.dimensionsApplyTo}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {item.dangerousGoods ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-red-800 bg-red-100 border border-red-200 rounded-[4px] whitespace-nowrap">
                            <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                            DG
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 5. Lane Summary & Recommendation */}
      {(result.laneSummary || result.recommendation) && (
        <section className="print-section print-break-inside-avoid space-y-4">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">Assessment</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Lane Summary &amp; Recommendation
            </h2>
          </div>

          <div className="hte-card overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
              <div className="p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[var(--hte-navy)] mb-2.5">
                  Lane summary
                </h3>
                <p className="text-[15px] text-[var(--hte-text-dark)] leading-[1.7] whitespace-pre-line">
                  {result.laneSummary || 'No lane summary provided.'}
                </p>
              </div>
              <div className="p-5 sm:p-6 bg-[#F8FAFC]">
                <h3 className="text-base font-semibold text-[var(--hte-navy)] mb-2.5">
                  Recommendation
                </h3>
                <p className="text-[15px] text-[var(--hte-text-dark)] leading-[1.7] whitespace-pre-line">
                  {result.recommendation || 'No recommendation provided.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {result.marketRates && <MarketPriceGuide rates={result.marketRates} />}

      {/* 6. Freight Options Table (Sorted by Score, Top 3 Highlighted with 3px --hte-blue left border + #EEF5FC) */}
      <section className="print-section space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">Results</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Freight Options
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--hte-muted)]">
              Indicative public prices only - formal quotes come from the RFQ emails.
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--hte-muted)] whitespace-nowrap">
            Sorted by score · Top 3 highlighted
          </span>
        </div>

        <div className="hte-card overflow-hidden">
          {sortedOptions.length === 0 ? (
            <div className="p-6 text-sm text-[var(--hte-muted)]">
              No freight provider options were returned for this search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--hte-navy)] text-white text-xs font-semibold">
                    <th className="py-3.5 px-3.5">Provider</th>
                    <th className="py-3.5 px-3">Type</th>
                    <th className="py-3.5 px-3">Mode</th>
                    <th className="py-3.5 px-3">Service</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Indicative price</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Transit</th>
                    <th className="py-3.5 px-3">Oman presence</th>
                    <th className="py-3.5 px-3">Price confidence</th>
                    <th className="py-3.5 px-3 text-right">Score</th>
                    <th className="py-3.5 px-3.5">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-sm">
                  {sortedOptions.map((option, idx) => {
                    const highlighted = isTop3Provider(option.provider, result.top3);
                    const safeWebsite = getSafeHttpUrl(option.website);
                    const safeSource = getSafeHttpUrl(option.sourceUrl);
                    const confidenceLevel = normalizeConfidence(option.confidence);

                    return (
                      <tr
                        key={`opt-${option.provider}-${idx}`}
                        data-top3={highlighted ? 'true' : 'false'}
                        className={
                          highlighted
                            ? 'bg-[#EEF5FC] hover:bg-[#E2EFFB] transition-colors'
                            : 'odd:bg-white even:bg-[#F8FAFC] hover:bg-[#EEF5FC]/50 transition-colors'
                        }
                      >
                        <td
                          className={`py-3.5 pl-4 pr-3.5 align-top min-w-[190px] ${
                            highlighted
                              ? 'shadow-[inset_3px_0_0_var(--hte-blue)]'
                              : ''
                          }`}
                        >
                          <div className="space-y-1">
                            <div>
                              {safeWebsite ? (
                                <a
                                  href={safeWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[var(--hte-blue)] hover:text-[var(--hte-blue-hover)] hover:underline"
                                >
                                  {option.provider}
                                  <ExternalLink
                                    className="inline w-3 h-3 ml-1 -mt-0.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : (
                                <span className="font-semibold text-[var(--hte-navy)]">
                                  {option.provider}
                                </span>
                              )}
                            </div>
                            {highlighted && (
                              <div>
                                <span className="inline-block text-[11px] font-semibold text-white bg-[var(--hte-blue)] px-2 py-0.5 rounded-[4px] whitespace-nowrap">
                                  Top 3
                                </span>
                              </div>
                            )}
                          </div>
                          {option.notes && (
                            <p className="text-xs text-[var(--hte-text)] mt-1.5 max-w-xs leading-snug">
                              {option.notes}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-top text-xs text-[var(--hte-text)] min-w-[105px]">
                          {option.providerType || '—'}
                        </td>

                        <td className="py-3.5 px-3 align-top text-xs font-semibold text-[var(--hte-navy)] whitespace-nowrap">
                          {option.mode || '—'}
                        </td>

                        <td className="py-3.5 px-3 align-top text-xs text-[var(--hte-text-dark)] min-w-[165px] max-w-[240px]">
                          {option.service || '—'}
                        </td>

                        <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                          <div className="text-xs font-semibold text-[var(--hte-navy)] tabular-nums">
                            {formatIndicativePrice(
                              option.indicativePrice,
                              option.currency,
                              option.priceBasis
                            )}
                          </div>
                          {option.estimatedTotal !== null && (
                            <div className="text-[11px] text-[var(--hte-muted)] tabular-nums mt-0.5">
                              Est. {option.currency || 'USD'} {formatNumber(option.estimatedTotal, 0)}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-top text-right text-xs font-medium text-[var(--hte-text-dark)] tabular-nums whitespace-nowrap">
                          {option.transitDays !== null
                            ? `${formatNumber(option.transitDays, 0)} d`
                            : '—'}
                          {option.transitDays !== null && option.transitEstimated && (
                            <span className="block text-[11px] font-normal text-[var(--hte-muted)]">
                              estimate
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-top text-xs text-[var(--hte-text)] min-w-[140px] max-w-[195px]">
                          {option.omanPresence || '—'}
                        </td>

                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {option.indicativePrice === null ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-[4px] border ${
                                confidenceLevel === 'high'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : confidenceLevel === 'medium'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {confidenceLevel === 'high'
                                ? 'High'
                                : confidenceLevel === 'medium'
                                  ? 'Medium'
                                  : 'Low'}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-top text-right text-sm font-semibold text-[var(--hte-navy)] tabular-nums whitespace-nowrap">
                          {option.score !== null ? formatNumber(option.score, 0) : '—'}
                        </td>

                        <td className="py-3.5 px-3.5 align-top whitespace-nowrap">
                          {safeSource ? (
                            <a
                              href={safeSource}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hte-blue)] hover:text-[var(--hte-blue-hover)] hover:underline"
                            >
                              <span>Source</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 7. RFQ Email Drafts */}
      <section className="print-section space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">RFQ</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Email Drafts
            </h2>
          </div>
          <span className="text-xs sm:text-sm font-medium text-[var(--hte-muted)]">
            {result.emails.length} {result.emails.length === 1 ? 'draft' : 'drafts'} prepared
          </span>
        </div>

        {result.emails.length === 0 ? (
          <div className="hte-card p-6 text-sm text-[var(--hte-muted)]">
            No RFQ email drafts were included in this response.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {result.emails.map((email, index) => {
              const isCopied = copiedIndex === index;

              return (
                <article
                  key={`email-${email.provider}-${index}`}
                  className="print-break-inside-avoid hte-card flex flex-col overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="p-4 sm:p-5 border-b border-[#E5E7EB] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-semibold text-[var(--hte-navy)] leading-snug">
                        {email.provider}
                      </h3>
                      {email.gmailDraftId && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[4px] whitespace-nowrap shrink-0">
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Saved to Gmail
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--hte-muted)]">To:</span>
                        {email.missingRecipient ? (
                          <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold text-red-800 bg-red-100 border border-red-200 rounded-[4px]">
                            Add recipient
                          </span>
                        ) : (
                          <span className="font-mono text-[var(--hte-text-dark)] break-all">
                            {email.to}
                          </span>
                        )}
                        {email.recipientStatus === 'found' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[4px]">
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Found on {email.recipientFoundOn}
                          </span>
                        )}
                        {email.recipientStatus === 'check' && (
                          <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 rounded-[4px]">
                            Check first
                          </span>
                        )}
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="font-semibold text-[var(--hte-muted)] shrink-0">
                          Subject:
                        </span>
                        <span className="font-medium text-[var(--hte-text-dark)] leading-snug">
                          {email.subject || '—'}
                        </span>
                      </div>
                    </div>

                    {email.draftError && (
                      <p
                        role="status"
                        className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-[4px] px-2.5 py-2 leading-snug"
                      >
                        {email.draftError}
                      </p>
                    )}
                  </div>

                  {/* Scrollable Pre-Wrap Body */}
                  <div className="p-4 sm:p-5 flex-1">
                    <div className="print-expand max-h-72 overflow-y-auto rounded-[5px] bg-[#F8FAFC] border border-[#E5E7EB] p-3.5 text-xs text-[var(--hte-text-dark)] leading-relaxed whitespace-pre-wrap">
                      {email.body || 'No email body provided.'}
                    </div>
                  </div>

                  {/* Card Footer Buttons */}
                  <div className="no-print px-4 sm:px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(email, index)}
                      className="hte-btn-secondary !py-2 !px-3.5 inline-flex items-center justify-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy email</span>
                        </>
                      )}
                    </button>

                    <a
                      href={GMAIL_DRAFTS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hte-btn-primary !py-2 !px-3.5 inline-flex items-center justify-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Gmail drafts</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {!isDemo && (
        <QuoteComparison
          reportKey={`${result.po.poNumber}|${result.generatedAt}`}
          providers={[...new Set(result.options.map((option) => option.provider))]}
        />
      )}

      {/* 8. Sources */}
      {result.sources.length > 0 && (
        <section className="print-section print-break-inside-avoid space-y-4">
          <div>
            <p className="text-[15px] font-semibold text-[var(--hte-blue)]">References</p>
            <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
              Sources
            </h2>
          </div>

          <div className="hte-card p-4 sm:p-6">
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm">
              {result.sources.map((source, idx) => {
                const safeUri = getSafeHttpUrl(source.uri);
                return (
                  <li key={`src-${idx}`} className="min-w-0">
                    {safeUri ? (
                      <a
                        href={safeUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 max-w-full font-medium text-[var(--hte-blue)] hover:text-[var(--hte-blue-hover)] hover:underline"
                      >
                        <span className="break-words min-w-0">{source.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span>{source.title}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* 9. Bottom Action Bar */}
      <div className="no-print pt-2 pb-4 flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={handleDownloadJson}
          className="hte-btn-secondary !py-2.5 !px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Download JSON</span>
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="hte-btn-secondary !py-2.5 !px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Print / Save as PDF</span>
        </button>
        <button
          type="button"
          onClick={onNewSearch}
          className="hte-btn-primary !py-2.5 !px-5 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>New search</span>
        </button>
      </div>
    </main>
  );
}
