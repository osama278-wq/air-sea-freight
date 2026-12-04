import { ArrowRight, Check, Clock, Info, Loader2 } from 'lucide-react';
import {
  FIXED_DESTINATION,
  WORKING_STEPS,
  formatElapsedTime,
  getWorkingStepIndex,
} from '../utils/freight';

interface WorkingScreenProps {
  fileName: string;
  origin: string;
  elapsedSeconds: number;
  onCancel: () => void;
}

export function WorkingScreen({
  fileName,
  origin,
  elapsedSeconds,
  onCancel,
}: WorkingScreenProps) {
  const activeIndex = getWorkingStepIndex(elapsedSeconds);
  const progressPercent = Math.min(95, Math.max(8, Math.round((elapsedSeconds / 180) * 100)));

  return (
    <main className="max-w-2xl mx-auto px-3 sm:px-6 py-8 sm:py-14">
      <div className="mb-5">
        <p className="text-[15px] font-semibold text-[var(--hte-blue)]">Processing</p>
        <h1 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
          Analyzing Purchase Order
        </h1>
      </div>

      <section aria-live="polite" className="hte-card overflow-hidden">
        <div className="p-5 sm:p-7 border-b border-[#E5E7EB]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm sm:text-[15px] text-[var(--hte-text)] flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
              <span className="font-semibold text-[var(--hte-navy)] break-all">{fileName}</span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span>{origin.trim() ? origin.trim() : 'Origin from PO'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--hte-blue)] shrink-0" aria-hidden="true" />
                <span>{FIXED_DESTINATION}</span>
              </span>
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[5px] bg-[#EEF5FC] border border-[var(--hte-blue)]/25 text-[var(--hte-navy)] font-semibold text-sm tabular-nums self-start sm:self-auto whitespace-nowrap shrink-0">
              <Clock className="w-4 h-4 text-[var(--hte-blue)] shrink-0" aria-hidden="true" />
              <span>{formatElapsedTime(elapsedSeconds)}</span>
            </div>
          </div>

          {/* Progress Bar in --hte-blue */}
          <div className="mt-5">
            <div className="h-2 w-full bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--hte-blue)] rounded-full transition-[width] duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4 Timed Steps */}
        <ol className="divide-y divide-[#E5E7EB] px-5 sm:px-7 py-1">
          {WORKING_STEPS.map((step, index) => {
            const isCompleted = index < activeIndex;
            const isActive = index === activeIndex;

            return (
              <li
                key={step.id}
                className="py-4 flex items-center justify-between gap-3 sm:gap-4"
                data-step-status={isCompleted ? 'completed' : isActive ? 'active' : 'pending'}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold tabular-nums ${
                      isCompleted
                        ? 'bg-[var(--hte-blue)] text-white'
                        : isActive
                          ? 'bg-[#EEF5FC] text-[var(--hte-blue)] border-2 border-[var(--hte-blue)]'
                          : 'bg-[#F5F5F5] text-[var(--hte-muted)] border border-[#E5E7EB]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : isActive ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-sm sm:text-[15px] ${
                        isActive
                          ? 'text-[var(--hte-blue)] font-semibold'
                          : isCompleted
                            ? 'text-[var(--hte-navy)] font-medium'
                            : 'text-[var(--hte-muted)]'
                      }`}
                    >
                      {step.label}
                    </p>
                    {isActive && (
                      <p className="text-xs text-[var(--hte-blue)] mt-0.5 font-medium">
                        In progress…
                      </p>
                    )}
                  </div>
                </div>

                <span className="text-xs font-medium text-[var(--hte-muted)] tabular-nums whitespace-nowrap shrink-0">
                  {step.timeRangeLabel}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Idle Server Note & Cancel */}
        <div className="px-5 sm:px-7 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--hte-text)] leading-relaxed">
            <Info className="w-4 h-4 text-[var(--hte-blue)] shrink-0 mt-0.5" aria-hidden="true" />
            <p>First run after idle can take an extra minute while the server wakes up.</p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="hte-btn-secondary text-sm whitespace-nowrap shrink-0 self-start sm:self-auto !py-2 !px-4"
          >
            Cancel
          </button>
        </div>
      </section>
    </main>
  );
}
