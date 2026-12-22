import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  MapPin,
  Play,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type { FreightModeOption, IncotermOption, UploadFormValues } from '../types/freight';
import {
  FIXED_DESTINATION,
  INCOTERM_OPTIONS,
  formatFileSize,
} from '../utils/freight';
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILES,
  addFiles,
  getDocumentKind,
  validateFiles,
} from '../utils/documents';

interface UploadScreenProps {
  values: UploadFormValues;
  onChange: (next: UploadFormValues) => void;
  onSubmit: () => void;
  onLoadDemo: () => void;
  errorMessage: string | null;
  onClearError: () => void;
  missingEnvVars: string[];
}

const MODE_OPTIONS: { value: FreightModeOption; label: string }[] = [
  { value: 'compare', label: 'Compare air & sea' },
  { value: 'air', label: 'Air only' },
  { value: 'sea', label: 'Sea only' },
];

export function UploadScreen({
  values,
  onChange,
  onSubmit,
  onLoadDemo,
  errorMessage,
  onClearError,
  missingEnvVars,
}: UploadScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  const isConfigured = missingEnvVars.length === 0;
  const hasFiles = values.files.length > 0;
  const canAddMore = values.files.length < MAX_FILES;

  const handleSelectedFiles = (candidates: File[]) => {
    if (candidates.length === 0) return;
    const { files, errors } = addFiles(values.files, candidates);
    setFileErrors(errors);
    if (files.length > values.files.length) {
      onClearError();
      onChange({ ...values, files });
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleSelectedFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleSelectedFiles(Array.from(event.dataTransfer.files));
  };

  const handleRemoveFile = (index: number) => {
    setFileErrors([]);
    onClearError();
    onChange({ ...values, files: values.files.filter((_, i) => i !== index) });
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateFiles(values.files);
    if (error) {
      setFileErrors([error]);
      return;
    }
    setFileErrors([]);
    onSubmit();
  };

  return (
    <main>
      {/* Full-Width HTE Branded Hero Band */}
      <section className="hte-hero-bg text-white border-b border-[var(--hte-navy-deep)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-9 sm:py-12">
          <h1 className="text-[26px] sm:text-[34px] font-medium tracking-tight text-white leading-[1.25]">
            Dependable{' '}
            <span className="inline-block border-b-4 border-[var(--hte-blue)] pb-0.5">Freight</span>{' '}
            Sourcing for HTE Projects
          </h1>
          <p className="mt-3 text-[15px] sm:text-base text-white/80 max-w-3xl leading-[1.7]">
            Upload supplier purchase order documents to calculate cargo metrics, compare freight
            providers to Muscat, and draft ready-to-send RFQs.
          </p>
        </div>
      </section>

      {/* Main Content Container on HTE Surface */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-10">
        {/* Section Eyebrow + Title */}
        <div className="mb-6">
          <p className="text-[15px] font-semibold text-[var(--hte-blue)] leading-snug">
            Purchase Order
          </p>
          <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
            Upload &amp; Analyse
          </h2>
        </div>

        {/* Missing Environment Configuration Setup Notice */}
        {!isConfigured && (
          <section
            aria-label="Webhook configuration required"
            className="mb-6 bg-amber-50 border border-amber-300 rounded-[6px] p-4 sm:p-5 text-amber-950"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1.5 text-[15px] min-w-0">
                <h3 className="font-semibold text-amber-950">
                  n8n webhook configuration required for live searches
                </h3>
                <p className="text-amber-900 leading-[1.7] break-words text-sm sm:text-[15px]">
                  Missing environment variable{missingEnvVars.length > 1 ? 's' : ''}:{' '}
                  <span className="font-mono font-medium text-xs sm:text-sm">
                    {missingEnvVars.join(', ')}
                  </span>
                  . Add them to your{' '}
                  <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">.env</code>{' '}
                  file and rebuild to submit live documents. You can still use the{' '}
                  <strong className="font-semibold">Demo</strong> button below to preview a full
                  Ningbo to Muscat report immediately.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Request Error Banner with Retry */}
        {errorMessage && (
          <section
            role="alert"
            className="mb-6 bg-red-50 border border-red-300 rounded-[6px] p-4 sm:p-5 text-red-950"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-sm sm:text-[15px] min-w-0">
                  <h3 className="font-semibold text-red-950">Freight search failed</h3>
                  <p className="text-red-900 whitespace-pre-wrap break-words leading-relaxed">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSubmit}
                className="hte-btn-primary inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap shrink-0 self-start"
              >
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          </section>
        )}

        {/* Main Upload & Shipment Form Card */}
        <form onSubmit={handleFormSubmit} noValidate className="hte-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
            {/* Left Column: Document Dropzone + Fixed Destination */}
            <div className="lg:col-span-5 p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <label
                    htmlFor="po-files-input"
                    className="text-sm font-semibold text-[var(--hte-navy)]"
                  >
                    Purchase Order Files <span className="text-red-700">*</span>
                  </label>
                  <span className="text-xs text-[var(--hte-muted)]">1–3 files, max 20 MB total</span>
                </div>

                <input
                  ref={fileInputRef}
                  id="po-files-input"
                  type="file"
                  multiple
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={handleFileInputChange}
                  className="sr-only"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`rounded-[6px] border-2 border-dashed p-5 sm:p-6 text-center transition-colors ${
                    isDragging
                      ? 'border-[var(--hte-blue)] bg-[#EEF5FC]'
                      : fileErrors.length > 0
                        ? 'border-red-300 bg-red-50/40'
                        : hasFiles
                          ? 'border-[var(--hte-blue)]/45 bg-[#EEF5FC]/50'
                          : 'border-slate-300 bg-[#F8FAFC] hover:border-[var(--hte-blue)]/60'
                  }`}
                >
                  {hasFiles ? (
                    <div className="space-y-3">
                      <ul className="space-y-2 text-left">
                        {values.files.map((file, index) => {
                          const kind = getDocumentKind(file);
                          const Icon = kind === 'xlsx' ? FileSpreadsheet : FileText;
                          return (
                            <li
                              key={`${file.name}-${file.size}`}
                              className="flex items-center gap-3 bg-white border border-[#E5E7EB] rounded-[5px] p-2.5"
                            >
                              <Icon
                                className="w-5 h-5 text-[var(--hte-blue)] shrink-0"
                                aria-hidden="true"
                              />
                              <div className="min-w-0 flex-1">
                                <p
                                  className="text-sm font-semibold text-[var(--hte-navy)] break-all leading-snug"
                                  data-testid="selected-file-name"
                                >
                                  {file.name}
                                </p>
                                <p className="text-xs text-[var(--hte-muted)] tabular-nums">
                                  {kind?.toUpperCase()} · {formatFileSize(file.size)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveFile(index)}
                                aria-label={`Remove ${file.name}`}
                                className="p-1.5 text-red-700 hover:bg-red-50 rounded-[4px] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {canAddMore ? (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[var(--hte-blue)] bg-white border border-[var(--hte-blue)] hover:bg-[#EEF5FC] rounded-[5px] transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            Add another file ({values.files.length} of {MAX_FILES})
                          </span>
                        </button>
                      ) : (
                        <p className="text-xs text-[var(--hte-muted)]">
                          {MAX_FILES} of {MAX_FILES} files added
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 py-2">
                      <div className="mx-auto w-11 h-11 rounded-[6px] bg-[#EEF5FC] text-[var(--hte-blue)] flex items-center justify-center">
                        <Upload className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-[var(--hte-text-dark)]">
                          Drag and drop purchase order files
                        </p>
                        <p className="text-xs text-[var(--hte-muted)]">
                          PDF, Excel (.xlsx) or Word (.docx)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[var(--hte-blue)] bg-white border border-[var(--hte-blue)] hover:bg-[#EEF5FC] rounded-[5px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hte-blue)]"
                      >
                        Select files
                      </button>
                    </div>
                  )}
                </div>

                {fileErrors.length > 0 && (
                  <ul role="alert" className="mt-2.5 space-y-1 text-xs font-medium text-red-700">
                    {fileErrors.map((error, index) => (
                      <li key={`${index}-${error}`} className="flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="break-words min-w-0">{error}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Fixed Destination Box */}
              <div className="rounded-[6px] bg-[#EEF5FC] border border-[var(--hte-blue)]/25 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--hte-blue)]">Destination</span>
                  <span className="text-xs text-[var(--hte-muted)]">Fixed for HTE Muscat</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[var(--hte-navy)] font-semibold text-base">
                  <MapPin className="w-4 h-4 text-[var(--hte-blue)] shrink-0" aria-hidden="true" />
                  <span>{FIXED_DESTINATION}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Optional Shipment Parameters */}
            <div className="lg:col-span-7 p-4 sm:p-6 lg:p-7 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--hte-navy)]">
                  Optional Shipment Overrides
                </h3>
                <span className="text-xs text-[var(--hte-muted)]">Leave blank to read from PO</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="origin-input"
                    className="block text-sm font-medium text-[var(--hte-text-dark)] mb-1.5"
                  >
                    Origin city / country
                  </label>
                  <input
                    id="origin-input"
                    type="text"
                    value={values.origin}
                    onChange={(e) => onChange({ ...values, origin: e.target.value })}
                    placeholder="e.g., Ningbo, China"
                    className="w-full px-3.5 py-2.5 text-[15px] text-[var(--hte-text-dark)] bg-white border border-[#D1D5DB] rounded-[5px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--hte-blue)]/25 focus:border-[var(--hte-blue)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ready-date-input"
                    className="block text-sm font-medium text-[var(--hte-text-dark)] mb-1.5"
                  >
                    Cargo ready date
                  </label>
                  <input
                    id="ready-date-input"
                    type="date"
                    value={values.readyDate}
                    onChange={(e) => onChange({ ...values, readyDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[15px] text-[var(--hte-text-dark)] bg-white border border-[#D1D5DB] rounded-[5px] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--hte-blue)]/25 focus:border-[var(--hte-blue)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="incoterm-select"
                    className="block text-sm font-medium text-[var(--hte-text-dark)] mb-1.5"
                  >
                    Incoterm
                  </label>
                  <select
                    id="incoterm-select"
                    value={values.incoterm}
                    onChange={(e) =>
                      onChange({ ...values, incoterm: e.target.value as IncotermOption })
                    }
                    className="w-full px-3.5 py-2.5 text-[15px] text-[var(--hte-text-dark)] bg-white border border-[#D1D5DB] rounded-[5px] focus:outline-none focus:ring-2 focus:ring-[var(--hte-blue)]/25 focus:border-[var(--hte-blue)]"
                  >
                    {INCOTERM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-[var(--hte-text-dark)] mb-1.5">
                  Preferred mode
                </span>
                <div
                  role="radiogroup"
                  aria-label="Preferred freight mode"
                  className="grid grid-cols-1 min-[480px]:grid-cols-3 gap-1 p-1 bg-[#F5F5F5] rounded-[6px] border border-[#E5E7EB]"
                >
                  {MODE_OPTIONS.map((option) => {
                    const active = values.mode === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange({ ...values, mode: option.value })}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-[4px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hte-blue)] ${
                          active
                            ? 'bg-[var(--hte-blue)] text-white shadow-xs'
                            : 'text-[var(--hte-text)] hover:text-[var(--hte-navy)] hover:bg-white'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="notes-textarea"
                  className="block text-sm font-medium text-[var(--hte-text-dark)] mb-1.5"
                >
                  Notes
                </label>
                <textarea
                  id="notes-textarea"
                  rows={3}
                  value={values.notes}
                  onChange={(e) => onChange({ ...values, notes: e.target.value })}
                  placeholder="Urgent plant delivery deadlines, customs clearance instructions, temperature/DG handling notes..."
                  className="w-full px-3.5 py-2.5 text-[15px] text-[var(--hte-text-dark)] bg-white border border-[#D1D5DB] rounded-[5px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--hte-blue)]/25 focus:border-[var(--hte-blue)] resize-y"
                />
              </div>
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="px-4 sm:px-6 lg:px-7 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLoadDemo}
                className="hte-btn-secondary inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Demo</span>
              </button>
              <span className="text-xs text-[var(--hte-muted)]">
                Preview sample Ningbo → Muscat results
              </span>
            </div>

            <button
              type="submit"
              className="hte-btn-primary inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap shrink-0 w-full sm:w-auto"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Find best freight offers</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
