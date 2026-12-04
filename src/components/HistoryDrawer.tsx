import { useEffect } from 'react';
import { ArrowRight, Clock, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types/freight';
import { FIXED_DESTINATION, formatDateTime } from '../utils/freight';

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onSelect: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  open,
  entries,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}: HistoryDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0B2154]/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Search history"
        className="relative z-10 w-full max-w-md bg-white h-full border-l border-[#E5E7EB] flex flex-col shadow-xl"
      >
        <div className="px-5 py-4 border-b border-[var(--hte-navy-deep)] flex items-center justify-between gap-3 bg-[var(--hte-navy)] text-white">
          <div>
            <h2 className="text-base font-semibold text-white">Recent Searches</h2>
            <p className="text-xs text-[var(--hte-sky)]">Last {entries.length} of 10 saved locally</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="p-2 rounded-[5px] text-white/90 hover:bg-[var(--hte-navy-deep)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hte-sky)]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[var(--hte-surface)]">
          {entries.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--hte-navy)]">No saved searches yet</p>
              <p className="text-xs text-[var(--hte-muted)] leading-relaxed">
                Completed analyses and demo previews are automatically kept here so you can reopen
                them anytime.
              </p>
            </div>
          ) : (
            entries.map((entry) => {
              const title = entry.data.po.poNumber || entry.data.fileName || 'Freight analysis';
              return (
                <div
                  key={entry.id}
                  className="group border border-[#E5E7EB] hover:border-[var(--hte-blue)] rounded-[6px] bg-white shadow-[0_2px_8px_rgba(14,43,92,0.05)] transition-colors flex items-stretch overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(entry)}
                    className="flex-1 text-left p-3.5 hover:bg-[#EEF5FC]/50 transition-colors min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--hte-navy)] truncate">
                        {title}
                      </span>
                      {entry.isDemo && (
                        <span className="text-[11px] font-semibold text-[var(--hte-blue)] bg-[#EEF5FC] px-1.5 py-0.5 rounded-[4px] shrink-0">
                          Demo
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--hte-text-dark)]">
                      <span className="truncate">{entry.data.origin || 'Origin per PO'}</span>
                      <ArrowRight
                        className="w-3 h-3 text-[var(--hte-blue)] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="shrink-0">{FIXED_DESTINATION}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[var(--hte-muted)] tabular-nums">
                      <span>{formatDateTime(entry.data.generatedAt || entry.savedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.data.options.length} options</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    aria-label={`Delete ${title}`}
                    className="px-3 text-slate-400 hover:text-red-700 hover:bg-red-50 border-l border-[#E5E7EB] transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {entries.length > 0 && (
          <div className="p-4 border-t border-[#E5E7EB] bg-white flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--hte-muted)]">Stored in this browser only</span>
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 rounded-[5px] transition-colors whitespace-nowrap"
            >
              Clear history
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
