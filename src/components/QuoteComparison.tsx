import { useState } from 'react';
import { AlertCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatNumber } from '../utils/freight';
import {
  COST_FIELDS,
  EMPTY_COSTS,
  loadQuotes,
  parseAmount,
  rankQuotes,
  saveQuotes,
  type CostKey,
  type QuoteCurrency,
  type ReceivedQuote,
} from '../utils/quotes';
import { SectionHeading } from './SectionHeading';

interface QuoteForm {
  id: string | null;
  provider: string;
  mode: string;
  currency: QuoteCurrency;
  costs: Record<CostKey, string>;
  transitDays: string;
  validUntil: string;
}

const EMPTY_FORM: QuoteForm = {
  id: null,
  provider: '',
  mode: 'Sea LCL',
  currency: 'OMR',
  costs: { freight: '', origin: '', port: '', customs: '', delivery: '' },
  transitDays: '',
  validUntil: '',
};

const MODES = ['Sea LCL', "Sea FCL 20'", "Sea FCL 40'", 'Air freight', 'Express'];
const inputClass =
  'w-full px-3 py-2 text-sm text-[var(--hte-text-dark)] bg-white border border-[#D1D5DB] rounded-[5px] focus:outline-none focus:ring-2 focus:ring-[var(--hte-blue)]/25 focus:border-[var(--hte-blue)]';
const labelClass = 'block text-xs font-medium text-[var(--hte-text-dark)] mb-1';

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function QuoteComparison({
  reportKey,
  providers,
}: {
  reportKey: string;
  providers: string[];
}) {
  const [quotes, setQuotes] = useState<ReceivedQuote[]>(() => loadQuotes(reportKey));
  const [form, setForm] = useState<QuoteForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ranked = rankQuotes(quotes, localToday());
  const best = ranked.find((quote) => quote.rank === 1);
  const comparableCount = ranked.filter((quote) => quote.rank !== null).length;

  const update = (next: ReceivedQuote[]) => {
    setQuotes(next);
    setError(
      saveQuotes(reportKey, next)
        ? null
        : 'This browser could not save the quotes. Print or save the report as PDF before closing it.'
    );
  };

  const openForm = (next: QuoteForm) => {
    setError(null);
    setForm(next);
  };

  const editQuote = (quote: ReceivedQuote) =>
    openForm({
      ...quote,
      costs: Object.fromEntries(
        COST_FIELDS.map(({ key }) => [key, quote.costs[key]?.toString() ?? ''])
      ) as Record<CostKey, string>,
      transitDays: quote.transitDays?.toString() ?? '',
    });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!form.provider.trim()) {
      setError('Enter the company name.');
      return;
    }

    const costs = { ...EMPTY_COSTS };
    for (const { key, label } of COST_FIELDS) {
      const amount = parseAmount(form.costs[key]);
      if (amount === undefined) {
        setError(`${label}: enter a number, for example 125 or 125.500.`);
        return;
      }
      costs[key] = amount;
    }
    if (costs.freight === null) {
      setError('Enter the freight amount.');
      return;
    }
    const transitDays = parseAmount(form.transitDays);
    if (transitDays === undefined) {
      setError('Transit days: enter a number.');
      return;
    }

    const quote: ReceivedQuote = {
      id: form.id ?? `${Date.now()}`,
      provider: form.provider.trim(),
      mode: form.mode,
      currency: form.currency,
      costs,
      transitDays,
      validUntil: form.validUntil,
    };
    update(form.id ? quotes.map((q) => (q.id === form.id ? quote : q)) : [...quotes, quote]);
    setForm(null);
  };

  return (
    <section className={`print-section space-y-4 ${quotes.length === 0 ? 'no-print' : ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <SectionHeading eyebrow="Best price" title="Compare Received Quotes">
          When the forwarders reply, enter their offers here. The app ranks them by total cost to
          Muscat, not by freight alone. Saved in this browser only.
        </SectionHeading>
        {!form && (
          <button
            type="button"
            onClick={() => openForm(EMPTY_FORM)}
            className="no-print hte-btn-primary !py-2.5 !px-5 inline-flex items-center gap-1.5 text-sm whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add quote
          </button>
        )}
      </div>

      {best && comparableCount > 1 && (
        <p className="hte-card border-l-[3px] border-l-emerald-600 px-4 py-3 text-sm text-[var(--hte-text-dark)]">
          Lowest complete offer:{' '}
          <strong className="text-[var(--hte-navy)]">
            {best.provider} at OMR {formatNumber(best.totalOmr, 0)}
          </strong>
          , OMR {formatNumber(ranked[1].aboveLowestOmr, 0)} less than the next one. Check transit time
          and terms before you decide.
        </p>
      )}

      {form && (
        <form onSubmit={submit} noValidate className="no-print hte-card p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="col-span-2">
              <label htmlFor="quote-provider" className={labelClass}>
                Company
              </label>
              <input
                id="quote-provider"
                list="quote-providers"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className={inputClass}
              />
              <datalist id="quote-providers">
                {providers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="quote-mode" className={labelClass}>
                Mode
              </label>
              <select
                id="quote-mode"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
                className={inputClass}
              >
                {MODES.map((mode) => (
                  <option key={mode}>{mode}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="quote-transit" className={labelClass}>
                Transit days
              </label>
              <input
                id="quote-transit"
                inputMode="numeric"
                value={form.transitDays}
                onChange={(e) => setForm({ ...form, transitDays: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="quote-valid" className={labelClass}>
                Valid until
              </label>
              <input
                id="quote-valid"
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label htmlFor="quote-currency" className={labelClass}>
                Currency
              </label>
              <select
                id="quote-currency"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as QuoteCurrency })}
                className={inputClass}
              >
                <option>OMR</option>
                <option>USD</option>
                <option>AED</option>
              </select>
            </div>
            {COST_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label htmlFor={`quote-${key}`} className={labelClass}>
                  {label}
                </label>
                <input
                  id={`quote-${key}`}
                  inputMode="decimal"
                  value={form.costs[key]}
                  onChange={(e) =>
                    setForm({ ...form, costs: { ...form.costs, [key]: e.target.value } })
                  }
                  className={inputClass}
                />
              </div>
            ))}
          </div>

          <p className="text-xs text-[var(--hte-muted)]">
            Type <strong>0</strong> if a cost is included or does not apply. Leave it{' '}
            <strong>blank</strong> if the company did not mention it: the offer is then marked
            incomplete until you ask.
          </p>

          <div className="flex gap-2.5">
            <button type="submit" className="hte-btn-primary !py-2 !px-5 text-sm">
              Save quote
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(null);
                setError(null);
              }}
              className="hte-btn-secondary !py-2 !px-4 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="no-print flex items-center gap-1.5 text-sm font-medium text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {ranked.length > 0 && (
        <div className="hte-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--hte-navy)] text-white text-xs font-semibold">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Total (OMR)</th>
                <th className="py-3 px-4 text-right">Total (USD)</th>
                <th className="py-3 px-4 text-right">Above lowest</th>
                <th className="py-3 px-4 text-right">Transit</th>
                <th className="py-3 px-4">Valid until</th>
                <th className="no-print py-3 px-4" aria-label="Actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm tabular-nums">
              {ranked.map((quote) => (
                <tr
                  key={quote.id}
                  className={quote.rank === 1 ? 'bg-emerald-50' : quote.rank === null ? 'bg-amber-50/60' : 'bg-white'}
                >
                  <td className="py-3 px-4 font-semibold text-[var(--hte-navy)]">
                    {quote.rank ?? '—'}
                  </td>
                  <td className="py-3 px-4 min-w-[180px]">
                    <span className="font-semibold text-[var(--hte-navy)]">{quote.provider}</span>
                    {quote.missing.length > 0 && (
                      <span className="block text-xs text-amber-800">
                        Incomplete. Ask for: {quote.missing.join(', ')}
                      </span>
                    )}
                    {quote.expired && (
                      <span className="block text-xs text-red-700">Expired. Ask for a new price</span>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{quote.mode}</td>
                  <td className="py-3 px-4 text-right font-semibold text-[var(--hte-navy)]">
                    {quote.missing.length > 0 && 'from '}
                    {formatNumber(quote.totalOmr, 0)}
                  </td>
                  <td className="py-3 px-4 text-right">{formatNumber(quote.totalUsd, 0)}</td>
                  <td className="py-3 px-4 text-right">
                    {quote.aboveLowestOmr === null
                      ? '—'
                      : quote.rank === 1
                        ? 'Lowest'
                        : `+${formatNumber(quote.aboveLowestOmr, 0)}`}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {quote.transitDays === null ? '—' : `${quote.transitDays} d`}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{quote.validUntil || '—'}</td>
                  <td className="no-print py-2 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => editQuote(quote)}
                      aria-label={`Edit quote from ${quote.provider}`}
                      className="p-1.5 text-[var(--hte-blue)] hover:bg-[#EEF5FC] rounded-[4px]"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => update(quotes.filter((q) => q.id !== quote.id))}
                      aria-label={`Delete quote from ${quote.provider}`}
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-[4px]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
