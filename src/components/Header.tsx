import { useState } from 'react';
import { Clock, History, MapPin } from 'lucide-react';
import type { AppScreen } from '../types/freight';

const HTE_LOGO_URL = 'https://www.hteoman.com/wp-content/uploads/2024/11/logo-white.png';

interface HeaderProps {
  screen: AppScreen;
  hasActiveResult: boolean;
  historyCount: number;
  onNavigateUpload: () => void;
  onNavigateResults: () => void;
  onOpenHistory: () => void;
}

export function Header({
  screen,
  hasActiveResult,
  historyCount,
  onNavigateUpload,
  onNavigateResults,
  onOpenHistory,
}: HeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="no-print sticky top-0 z-30">
      {/* Thin Top Utility Bar */}
      <div className="bg-[var(--hte-text-dark)] text-white text-[12px] sm:text-[13px] leading-tight">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[36px] py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="inline-flex items-center gap-1.5 text-white/90">
            <Clock className="w-3.5 h-3.5 text-[var(--hte-sky)] shrink-0" aria-hidden="true" />
            <span>Sat – Thu : 9:00 AM – 5:00 PM</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-white/90">
            <MapPin className="w-3.5 h-3.5 text-[var(--hte-sky)] shrink-0" aria-hidden="true" />
            <span>Muscat, Sultanate of Oman</span>
          </div>
        </div>
      </div>

      {/* Main HTE Navy Header */}
      <header className="bg-[var(--hte-navy)] text-white border-b border-[var(--hte-navy-deep)] shadow-[0_2px_8px_rgba(11,33,84,0.18)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[68px] py-2.5 flex items-center justify-between gap-3 sm:gap-6">
          {/* Left: HTE Logo + Vertical Divider + Product Name & Subtitle */}
          <button
            type="button"
            onClick={onNavigateUpload}
            disabled={screen === 'working'}
            className="inline-flex items-center gap-2.5 sm:gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hte-sky)] rounded-[5px] py-0.5 shrink-0 disabled:cursor-default"
          >
            {!logoFailed ? (
              <img
                src={HTE_LOGO_URL}
                alt="HTE"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-8 sm:h-10 w-auto object-contain shrink-0"
              />
            ) : (
              <span className="text-xl sm:text-2xl font-bold tracking-wide text-white leading-none shrink-0">
                HTE
              </span>
            )}

            <span className="h-7 sm:h-8 w-px bg-white/25 shrink-0" aria-hidden="true" />

            <span className="flex flex-col leading-tight">
              <span className="text-sm sm:text-[17px] font-semibold text-white whitespace-nowrap">
                FreightIQ Agent
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-[var(--hte-sky)] whitespace-nowrap mt-0.5">
                Freight Price Intelligence
              </span>
            </span>
          </button>

          {/* Center: Clean Desktop Navigation */}
          <nav
            aria-label="Workspace navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={onNavigateUpload}
              disabled={screen === 'working'}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                screen === 'upload'
                  ? 'border-[var(--hte-sky)] text-[var(--hte-sky)]'
                  : 'border-transparent text-white/85 hover:text-[var(--hte-sky)] disabled:opacity-50'
              }`}
            >
              New Search
            </button>
            {hasActiveResult && (
              <button
                type="button"
                onClick={onNavigateResults}
                disabled={screen === 'working'}
                className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  screen === 'results'
                    ? 'border-[var(--hte-sky)] text-[var(--hte-sky)]'
                    : 'border-transparent text-white/85 hover:text-[var(--hte-sky)] disabled:opacity-50'
                }`}
              >
                Current Results
              </button>
            )}
          </nav>

          {/* Right: Outlined White History Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-transparent hover:bg-[var(--hte-navy-deep)] border border-white/80 hover:border-white rounded-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hte-sky)] whitespace-nowrap shrink-0"
            >
              <History className="w-4 h-4 text-[var(--hte-sky)] shrink-0" aria-hidden="true" />
              <span>History</span>
              {historyCount > 0 && (
                <span className="text-xs text-[var(--hte-sky)] tabular-nums">({historyCount})</span>
              )}
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}
