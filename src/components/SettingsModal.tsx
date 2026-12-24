import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  PROVIDER_CATALOG,
  PROVIDER_ORDER,
  validateProviderForm,
  type ProviderFormErrors,
} from '../lib/providerConfig';
import type { AIProviderId, AIProviderSessionConfig, EditorPreferences } from '../types';

interface SettingsModalProps {
  open: boolean;
  providerConfig: AIProviderSessionConfig;
  preferences: EditorPreferences;
  onClose: () => void;
  onSaveProviderConfig: (next: AIProviderSessionConfig) => void;
  onSavePreferences: (next: EditorPreferences) => void;
  onResetSamples: () => void;
}

export function SettingsModal({
  open,
  providerConfig,
  preferences,
  onClose,
  onSaveProviderConfig,
  onSavePreferences,
  onResetSamples,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'byok' | 'editor' | 'privacy'>('byok');
  const [draft, setDraft] = useState<AIProviderSessionConfig>(providerConfig);
  const [showKey, setShowKey] = useState(false);
  const [errors, setErrors] = useState<ProviderFormErrors>({});
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(providerConfig);
      setErrors({});
      setTestResult(null);
      setSavedNotice(false);
    }
  }, [open, providerConfig]);

  if (!open) return null;

  const meta = PROVIDER_CATALOG[draft.provider];

  const handleProviderChange = (nextProvider: AIProviderId) => {
    setDraft((prev) => ({
      ...prev,
      provider: nextProvider,
      model: PROVIDER_CATALOG[nextProvider].defaultModel,
    }));
    setErrors({});
    setTestResult(null);
    setSavedNotice(false);
  };

  const handleTestConnection = async () => {
    const formErrors = validateProviderForm(draft);
    setErrors(formErrors);
    setTestResult(null);
    if (Object.keys(formErrors).length > 0) {
      return;
    }

    setTesting(true);
    try {
      const response = await fetch('/api/ai/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: draft.provider,
          model: draft.model.trim(),
          apiKey: draft.apiKey.trim(),
          customBaseUrl: draft.provider === 'custom' ? draft.customBaseUrl.trim() : undefined,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string; error?: string };
      if (response.ok && data.ok) {
        setTestResult({
          ok: true,
          message: data.message ?? 'Connection succeeded. API key was not saved on the server.',
        });
      } else {
        setTestResult({
          ok: false,
          message: data.message ?? data.error ?? `Connection test failed (HTTP ${response.status}).`,
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: 'Could not reach the local server endpoint to perform the connection test.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleApplyProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.apiKey.trim()) {
      // Allow clearing key back to Demo Mode cleanly
      onSaveProviderConfig({
        ...draft,
        apiKey: '',
        model: draft.model.trim() || PROVIDER_CATALOG[draft.provider].defaultModel,
      });
      setErrors({});
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
      return;
    }

    const formErrors = validateProviderForm(draft);
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    onSaveProviderConfig({
      provider: draft.provider,
      model: draft.model.trim(),
      apiKey: draft.apiKey.trim(),
      customBaseUrl: draft.customBaseUrl.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleClearKey = () => {
    const cleared: AIProviderSessionConfig = {
      ...draft,
      apiKey: '',
    };
    setDraft(cleared);
    onSaveProviderConfig(cleared);
    setErrors({});
    setTestResult({ ok: true, message: 'Session API key cleared. Returned to no-key demo mode.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#273242] bg-[#131922] text-[#e6edf3]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#273242] px-5 py-3.5">
          <div>
            <h2 id="settings-modal-title" className="text-base font-semibold text-white">
              Settings & BYOK AI Providers
            </h2>
            <p className="text-xs text-[#93a1b5]">
              Optional user-supplied API keys stay in browser memory for this session only.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-[#93a1b5] transition-colors hover:bg-[#1f2937] hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#273242] bg-[#0f141c] px-5" role="tablist">
          {(
            [
              { id: 'byok', label: 'AI Provider (BYOK)' },
              { id: 'editor', label: 'Editor & Grid' },
              { id: 'privacy', label: 'Privacy & Data' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'border-cyan-400 text-white'
                  : 'border-transparent text-[#93a1b5] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {activeTab === 'byok' && (
            <form onSubmit={handleApplyProvider} className="space-y-4" noValidate>
              <div className="rounded border border-[#273242] bg-[#0d1117] px-3.5 py-2.5 text-xs leading-relaxed text-[#93a1b5]">
                <div className="mb-1 flex items-center gap-1.5 font-medium text-[#e6edf3]">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  <span>Session-only key handling</span>
                </div>
                Keys are held in memory for this tab only and cleared immediately when you refresh the page. Requests
                are forwarded transiently to your chosen provider without saving keys to localStorage, cookies,
                databases, or server logs. Leaving the key blank keeps you in zero-cost demo mode.
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="byok-provider" className="block text-xs font-medium text-[#cbd5e1]">
                    AI Provider
                  </label>
                  <select
                    id="byok-provider"
                    value={draft.provider}
                    onChange={(e) => handleProviderChange(e.target.value as AIProviderId)}
                    className="w-full rounded border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
                  >
                    {PROVIDER_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {PROVIDER_CATALOG[id].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="byok-model" className="block text-xs font-medium text-[#cbd5e1]">
                    Model ID
                  </label>
                  <input
                    id="byok-model"
                    type="text"
                    value={draft.model}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, model: e.target.value }));
                      setErrors((prev) => ({ ...prev, model: undefined }));
                    }}
                    placeholder={meta.defaultModel || 'e.g. llama-3.3-70b-versatile'}
                    className="w-full rounded border border-[#273242] bg-[#0d1117] px-3 py-2 font-mono text-xs text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
                  />
                  {errors.model && (
                    <p role="alert" className="text-[11px] text-red-300">
                      {errors.model}
                    </p>
                  )}
                </div>
              </div>

              {draft.provider === 'custom' && (
                <div className="space-y-1.5">
                  <label htmlFor="byok-base-url" className="block text-xs font-medium text-[#cbd5e1]">
                    Custom Base URL (HTTPS, OpenAI-compatible)
                  </label>
                  <input
                    id="byok-base-url"
                    type="url"
                    value={draft.customBaseUrl}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, customBaseUrl: e.target.value }));
                      setErrors((prev) => ({ ...prev, customBaseUrl: undefined }));
                    }}
                    placeholder="https://api.example.com/v1"
                    className="w-full rounded border border-[#273242] bg-[#0d1117] px-3 py-2 font-mono text-xs text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
                  />
                  {errors.customBaseUrl && (
                    <p role="alert" className="text-[11px] text-red-300">
                      {errors.customBaseUrl}
                    </p>
                  )}
                  <p className="text-[11px] text-[#7f90a6]">
                    Localhost, private IP ranges, and non-HTTPS URLs are blocked by server validation.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="byok-api-key" className="block text-xs font-medium text-[#cbd5e1]">
                    API Key (Session Memory Only)
                  </label>
                  {draft.apiKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="text-[11px] text-[#93a1b5] hover:text-red-300"
                    >
                      Clear key
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#68778c]" aria-hidden="true" />
                  <input
                    id="byok-api-key"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={draft.apiKey}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, apiKey: e.target.value }));
                      setErrors((prev) => ({ ...prev, apiKey: undefined }));
                    }}
                    placeholder={meta.placeholderKey}
                    className="w-full rounded border border-[#273242] bg-[#0d1117] py-2 pl-9 pr-10 font-mono text-xs text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-2 top-1.5 rounded p-1 text-[#93a1b5] hover:text-white"
                  >
                    {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                {errors.apiKey && (
                  <p role="alert" className="text-[11px] text-red-300">
                    {errors.apiKey}
                  </p>
                )}
                <p className="text-[11px] text-[#7f90a6]">{meta.freeTierNote}</p>
              </div>

              {testResult && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded border px-3 py-2 text-xs leading-relaxed ${
                    testResult.ok
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                      : 'border-red-500/40 bg-red-950/30 text-red-200'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1e2734] pt-4">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="inline-flex items-center gap-1.5 rounded border border-[#273242] bg-[#18202c] px-3 py-2 text-xs font-medium text-[#e6edf3] transition-colors hover:border-cyan-400/60 disabled:opacity-50"
                >
                  {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>{testing ? 'Testing...' : 'Test Connection'}</span>
                </button>

                <div className="flex items-center gap-2">
                  {savedNotice && <span className="text-xs text-emerald-400">Saved for session</span>}
                  <button
                    type="submit"
                    className="rounded bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#06131a] transition-colors hover:bg-cyan-300"
                  >
                    Apply Session Config
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'editor' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="pref-font-size" className="block text-xs font-medium text-[#cbd5e1]">
                    Editor Font Size (px)
                  </label>
                  <select
                    id="pref-font-size"
                    value={preferences.fontSize}
                    onChange={(e) => onSavePreferences({ ...preferences, fontSize: Number(e.target.value) })}
                    className="w-full rounded border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
                  >
                    {[12, 13, 14, 15, 16].map((sz) => (
                      <option key={sz} value={sz}>
                        {sz} px
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pref-tab-size" className="block text-xs font-medium text-[#cbd5e1]">
                    Tab Width
                  </label>
                  <select
                    id="pref-tab-size"
                    value={preferences.tabSize}
                    onChange={(e) => onSavePreferences({ ...preferences, tabSize: Number(e.target.value) })}
                    className="w-full rounded border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
                  >
                    <option value={2}>2 spaces</option>
                    <option value={4}>4 spaces</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between rounded border border-[#273242] bg-[#0d1117] px-3.5 py-3 text-sm">
                <div>
                  <div className="font-medium text-white">Word Wrap in Code Editor</div>
                  <div className="text-xs text-[#93a1b5]">Wrap long comments and strings inside the viewport.</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.wordWrap}
                  onChange={(e) => onSavePreferences({ ...preferences, wordWrap: e.target.checked })}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <label className="flex items-center justify-between rounded border border-[#273242] bg-[#0d1117] px-3.5 py-3 text-sm">
                <div>
                  <div className="font-medium text-white">Snap Components to 20px Grid</div>
                  <div className="text-xs text-[#93a1b5]">Aligns parts neatly on the circuit wiring canvas.</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.snapToGrid}
                  onChange={(e) => onSavePreferences({ ...preferences, snapToGrid: e.target.checked })}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4 text-xs leading-relaxed text-[#93a1b5]">
              <div className="space-y-2 rounded border border-[#273242] bg-[#0d1117] p-4">
                <h3 className="text-sm font-semibold text-white">Privacy & Storage Summary</h3>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>
                    <strong className="text-[#e6edf3]">Projects & Preferences:</strong> Stored locally in your browser&apos;s{' '}
                    <code className="font-mono text-cyan-300">localStorage</code>. No database or cloud sync is enabled.
                  </li>
                  <li>
                    <strong className="text-[#e6edf3]">API Keys:</strong> Kept strictly in React session memory. Refreshing
                    or closing the tab clears your key completely.
                  </li>
                  <li>
                    <strong className="text-[#e6edf3]">No Silent Paid Fallback:</strong> If your provider rejects a key or
                    runs out of free quota, RoboVolt surfaces the error directly and never switches providers.
                  </li>
                  <li>
                    <strong className="text-[#e6edf3]">Transient Proxy:</strong> The backend only forwards the single
                    request over HTTPS with strict timeouts, payload caps, and private-IP blocking. Secrets are never logged.
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#273242] bg-[#0d1117] p-4">
                <div>
                  <div className="text-sm font-medium text-white">Restore Default Sample Projects</div>
                  <div className="text-xs text-[#93a1b5]">
                    Re-adds the starter Uno, ESP32, and Pico examples without deleting your custom projects.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetSamples}
                  className="inline-flex items-center gap-1.5 rounded border border-[#273242] bg-[#18202c] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-cyan-400/60"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore Samples</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
