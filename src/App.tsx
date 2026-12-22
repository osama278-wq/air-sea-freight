import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ResultsScreen } from './components/ResultsScreen';
import { UploadScreen } from './components/UploadScreen';
import { WorkingScreen } from './components/WorkingScreen';
import { DEMO_FREIGHT_RESPONSE } from './data/demoResponse';
import type {
  AppScreen,
  HistoryEntry,
  NormalizedFreightResponse,
  UploadFormValues,
} from './types/freight';
import {
  REQUEST_TIMEOUT_MS,
  applySubmittedFiles,
  checkWebhookConfig,
  normalizeFreightResponse,
} from './utils/freight';
import { appendDocuments, getDocumentKind, validateFiles } from './utils/documents';
import {
  clearHistory,
  loadHistory,
  removeHistoryEntry,
  saveHistoryEntry,
} from './utils/storage';

const INITIAL_FORM_VALUES: UploadFormValues = {
  files: [],
  origin: '',
  readyDate: '',
  incoterm: 'unknown',
  mode: 'compare',
  notes: '',
};

export default function App() {
  const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL as string | undefined;
  const sharedKey = import.meta.env.VITE_FREIGHTIQ_KEY as string | undefined;
  const webhookConfig = checkWebhookConfig(webhookUrl, sharedKey);

  const [screen, setScreen] = useState<AppScreen>('upload');
  const [formValues, setFormValues] = useState<UploadFormValues>(INITIAL_FORM_VALUES);
  const [activeResult, setActiveResult] = useState<NormalizedFreightResponse | null>(null);
  const [activeIsDemo, setActiveIsDemo] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [historyOpen, setHistoryOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutIdRef = useRef<number | null>(null);
  const canceledByUserRef = useRef(false);

  // Live 1-second timer while on Screen 2 (Working)
  useEffect(() => {
    if (screen !== 'working') return;
    setElapsedSeconds(0);
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen]);

  // Clean up any pending request on unmount
  useEffect(() => {
    return () => {
      if (timeoutIdRef.current !== null) {
        window.clearTimeout(timeoutIdRef.current);
      }
      abortControllerRef.current?.abort();
    };
  }, []);

  const clearPendingRequest = () => {
    if (timeoutIdRef.current !== null) {
      window.clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
    abortControllerRef.current = null;
  };

  const handleSubmit = async () => {
    const files = formValues.files;
    const filesError = validateFiles(files);
    if (filesError) {
      setErrorMessage(filesError);
      return;
    }

    if (!webhookConfig.configured || !webhookUrl || !sharedKey) {
      setErrorMessage(
        `Webhook is not configured. Please set ${webhookConfig.missingVars.join(' and ')} in your environment, or click Demo to preview results.`
      );
      return;
    }

    setErrorMessage(null);
    setScreen('working');
    canceledByUserRef.current = false;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    timeoutIdRef.current = window.setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const formData = new FormData();
      await appendDocuments(formData, files);
      formData.append('key', sharedKey.trim());
      formData.append('origin', formValues.origin.trim());
      formData.append('readyDate', formValues.readyDate.trim());
      formData.append('incoterm', formValues.incoterm);
      formData.append('mode', formValues.mode);
      formData.append('notes', formValues.notes.trim());

      // IMPORTANT: Do NOT set Content-Type manually or add custom headers (avoids CORS preflight)
      const response = await fetch(webhookUrl.trim(), {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const responseText = await response.text();
      let parsed: unknown = null;
      if (responseText.trim()) {
        try {
          parsed = JSON.parse(responseText);
        } catch {
          if (!response.ok) {
            throw new Error(
              `Server returned HTTP ${response.status}: ${responseText.slice(0, 300)}`
            );
          }
          throw new Error('The webhook returned a non-JSON response.');
        }
      }

      if (!response.ok) {
        const errObj =
          parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
        const serverMsg =
          (errObj && typeof errObj.error === 'string' && errObj.error) ||
          (errObj && typeof errObj.message === 'string' && errObj.message) ||
          responseText.slice(0, 300) ||
          response.statusText;
        throw new Error(`Request failed (HTTP ${response.status}): ${serverMsg}`);
      }

      if (
        parsed &&
        typeof parsed === 'object' &&
        'ok' in parsed &&
        (parsed as { ok: unknown }).ok === false
      ) {
        const errObj = parsed as Record<string, unknown>;
        const detail =
          (typeof errObj.error === 'string' && errObj.error) ||
          (typeof errObj.message === 'string' && errObj.message) ||
          'The backend reported ok: false without details.';
        throw new Error(detail);
      }

      const normalized = applySubmittedFiles(
        normalizeFreightResponse(parsed),
        files.map((file) => ({ name: file.name, isPdf: getDocumentKind(file) === 'pdf' }))
      );
      setActiveResult(normalized);
      setActiveIsDemo(false);
      setHistory(saveHistoryEntry(normalized, { isDemo: false }));
      setScreen('results');
    } catch (err) {
      if (canceledByUserRef.current) {
        setScreen('upload');
        return;
      }

      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage(
          'The request timed out after 300 seconds. The n8n server may still be waking up — click Try again to resubmit with your current form details.'
        );
      } else if (err instanceof Error) {
        setErrorMessage(err.message || 'Unable to contact the freight webhook.');
      } else {
        setErrorMessage('An unexpected network error occurred while fetching freight offers.');
      }
      setScreen('upload');
    } finally {
      clearPendingRequest();
    }
  };

  const handleCancelWorking = () => {
    canceledByUserRef.current = true;
    abortControllerRef.current?.abort();
    clearPendingRequest();
    setScreen('upload');
  };

  const handleLoadDemo = () => {
    const normalized = normalizeFreightResponse(DEMO_FREIGHT_RESPONSE);
    setErrorMessage(null);
    setActiveResult(normalized);
    setActiveIsDemo(true);
    setHistory(saveHistoryEntry(normalized, { isDemo: true }));
    setScreen('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHistoryEntry = (entry: HistoryEntry) => {
    setActiveResult(entry.data);
    setActiveIsDemo(Boolean(entry.isDemo));
    setErrorMessage(null);
    setHistoryOpen(false);
    setScreen('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistory(removeHistoryEntry(id));
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--hte-surface)] text-[var(--hte-text)]">
      <Header
        screen={screen}
        hasActiveResult={activeResult !== null}
        historyCount={history.length}
        onNavigateUpload={() => setScreen('upload')}
        onNavigateResults={() => {
          if (activeResult) setScreen('results');
        }}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <div className="flex-1">
        {screen === 'upload' && (
          <UploadScreen
            values={formValues}
            onChange={setFormValues}
            onSubmit={handleSubmit}
            onLoadDemo={handleLoadDemo}
            errorMessage={errorMessage}
            onClearError={() => setErrorMessage(null)}
            missingEnvVars={webhookConfig.missingVars}
          />
        )}

        {screen === 'working' && (
          <WorkingScreen
            fileName={formValues.files.map((file) => file.name).join(', ')}
            origin={formValues.origin}
            elapsedSeconds={elapsedSeconds}
            onCancel={handleCancelWorking}
          />
        )}

        {screen === 'results' && activeResult && (
          <ResultsScreen
            key={`${activeResult.po.poNumber}|${activeResult.generatedAt}`}
            result={activeResult}
            isDemo={activeIsDemo}
            onNewSearch={() => {
              setScreen('upload');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>

      <footer className="no-print bg-[var(--hte-navy-deep)] text-white/70 mt-auto">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 text-center sm:text-left text-xs sm:text-[13px] leading-relaxed">
          © High Tower Engineering L.L.C — Muscat, Sultanate of Oman · FreightIQ Agent (internal
          tool)
        </div>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onSelect={handleSelectHistoryEntry}
        onDelete={handleDeleteHistoryEntry}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
