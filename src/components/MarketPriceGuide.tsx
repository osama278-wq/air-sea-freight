import { ExternalLink } from 'lucide-react';
import type { MarketRate } from '../types/freight';
import { formatNumber, getSafeHttpUrl, selectReliableRates } from '../utils/freight';
import { SectionHeading } from './SectionHeading';

const range = (low: number, high: number, digits = 2) =>
  high > low
    ? `${formatNumber(low, digits)} – ${formatNumber(high, digits)}`
    : formatNumber(low, digits);

export function MarketPriceGuide({ rates: allRates }: { rates: MarketRate[] }) {
  const rates = selectReliableRates(allRates);
  const hidden = allRates.length - rates.length;

  return (
    <section className="print-section space-y-4">
      <SectionHeading eyebrow="Budget" title="Market Price Guide">
        Published market rates found on Google, applied to this cargo. Port-to-port rates exclude
        port charges, customs and delivery, which can cost more than the freight itself. Use this to
        judge the formal offers.
      </SectionHeading>

      <div className="hte-card overflow-hidden">
        {rates.length === 0 ? (
          <p className="p-6 text-sm text-[var(--hte-muted)]">
            No published market rate with a source was found for this route. The RFQ emails will give
            you real prices.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--hte-navy)] text-white text-xs font-semibold">
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4">Route of the rate</th>
                  <th className="py-3.5 px-4 text-right">Market rate</th>
                  <th className="py-3.5 px-4 text-right">Estimate for this cargo</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {rates.map((rate, index) => {
                  const url = getSafeHttpUrl(rate.sourceUrl);
                  return (
                    <tr key={index} className="odd:bg-white even:bg-[#F8FAFC] align-top">
                      <td className="py-3.5 px-4 font-semibold text-[var(--hte-navy)] whitespace-nowrap">
                        {rate.mode}
                        {(rate.scope === 'port-to-port' || rate.scope === 'door-to-door') && (
                          <span className="block text-xs font-normal text-[var(--hte-muted)]">
                            {rate.scope === 'door-to-door' ? 'Door to door' : 'Port to port'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 min-w-[170px]">
                        {rate.lane}
                        {!rate.exactLane && (
                          <span className="block text-xs text-amber-800">
                            Similar route, not this exact one
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                        {rate.currency} {range(rate.low, rate.high)} / {rate.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[var(--hte-navy)] tabular-nums whitespace-nowrap">
                        {rate.currency} {range(rate.estimateLow, rate.estimateHigh, 0)}
                        <span className="block text-xs font-normal text-[var(--hte-muted)]">
                          × {formatNumber(rate.quantity)} {rate.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">{rate.period || 'Not stated'}</td>
                      <td className="py-3.5 px-4">
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--hte-blue)] hover:underline"
                          >
                            {rate.sourceTitle || 'Source'}
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          '—'
                        )}
                        <span
                          className={`block text-xs ${rate.confirmed ? 'text-emerald-800' : 'text-amber-800'}`}
                        >
                          {rate.confirmed ? 'Price seen on page' : 'Open and check'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {hidden > 0 && (
        <p className="text-xs text-[var(--hte-muted)]">
          {hidden} {hidden === 1 ? 'rate is' : 'rates are'} not shown because the source page could
          not be opened to confirm the price.
        </p>
      )}
    </section>
  );
}
