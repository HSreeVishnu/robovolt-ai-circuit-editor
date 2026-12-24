import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Settings, Trash2 } from 'lucide-react';
import { BOARDS } from '../data/boards';
import type { QuickActionType } from '../lib/demoAssistant';
import { PROVIDER_CATALOG } from '../lib/providerConfig';
import type { AIChatMessage, AIProviderSessionConfig, BoardId } from '../types';

interface AIAssistantPanelProps {
  boardId: BoardId;
  activeFileName: string;
  componentCount: number;
  wireCount: number;
  messages: AIChatMessage[];
  isLoading: boolean;
  providerConfig: AIProviderSessionConfig;
  onSendPrompt: (prompt: string, action?: QuickActionType) => void;
  onClearChat: () => void;
  onOpenSettings: () => void;
}

const QUICK_ACTIONS: Array<{ id: QuickActionType; label: string; prompt: string }> = [
  { id: 'explain', label: 'Explain code', prompt: 'Explain how the active code works for this board.' },
  { id: 'generate', label: 'Generate example', prompt: 'Generate a beginner-friendly non-blocking example for this board.' },
  { id: 'debug', label: 'Find bug', prompt: 'Review the active code and visual wiring notes for common bugs or voltage issues.' },
  { id: 'comments', label: 'Improve comments', prompt: 'Suggest clearer comments and a header block documenting pin assumptions.' },
];

function renderSafeMessageBody(content: string) {
  // Split fenced code blocks safely using React nodes (no HTML injection)
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const inner = part.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '');
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded border border-[#273242] bg-[#0b0f15] p-2.5 font-mono text-[11px] leading-relaxed text-[#e6edf3]"
        >
          <code>{inner}</code>
        </pre>
      );
    }
    return (
      <p key={idx} className="whitespace-pre-wrap text-xs leading-relaxed">
        {part}
      </p>
    );
  });
}

export function AIAssistantPanel({
  boardId,
  activeFileName,
  componentCount,
  wireCount,
  messages,
  isLoading,
  providerConfig,
  onSendPrompt,
  onClearChat,
  onOpenSettings,
}: AIAssistantPanelProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const hasLiveKey = Boolean(providerConfig.apiKey.trim());
  const providerMeta = PROVIDER_CATALOG[providerConfig.provider];
  const board = BOARDS[boardId];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendPrompt(trimmed);
    setInput('');
  };

  return (
    <aside
      className="flex h-full min-h-0 w-full flex-col border-l border-[#273242] bg-[#131922]"
      aria-label="AI coding assistant"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#273242] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Bot className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="truncate text-xs font-semibold text-white">AI Coding Assistant</h2>
            <p className="truncate text-[11px] text-[#93a1b5]">
              {hasLiveKey
                ? `${providerMeta.label} · ${providerConfig.model || 'custom'}`
                : 'No-key demo mode · Static guidance'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="rounded p-1.5 text-[#7f90a6] transition-colors hover:bg-[#1f2937] hover:text-white"
              aria-label="Clear assistant conversation"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded p-1.5 text-[#93a1b5] transition-colors hover:bg-[#1f2937] hover:text-white"
            aria-label="Configure BYOK AI provider"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Active context strip */}
      <div className="border-b border-[#1e2734] bg-[#0f141c] px-3 py-1.5 text-[11px] text-[#7f90a6]">
        Context: <span className="text-[#cbd5e1]">{board.name}</span>
        <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
        <span className="font-mono text-[#cbd5e1]">{activeFileName}</span>
        <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{componentCount}p / {wireCount}w</span>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-1.5 border-b border-[#1e2734] p-2.5">
        {QUICK_ACTIONS.map((qa) => (
          <button
            key={qa.id}
            type="button"
            disabled={isLoading}
            onClick={() => onSendPrompt(qa.prompt, qa.id)}
            className="rounded border border-[#273242] bg-[#18202c] px-2 py-1.5 text-left text-[11px] font-medium text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white disabled:opacity-50 whitespace-nowrap truncate"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="space-y-3 pt-4 text-xs text-[#93a1b5]">
            <p className="leading-relaxed">
              Ask about embedded C/C++, pin mappings, or your visual wiring layout. Quick actions above include your
              current board, active file, and circuit netlist automatically.
            </p>
            {!hasLiveKey && (
              <div className="rounded border border-[#273242] bg-[#0d1117] p-2.5 text-[11px] leading-relaxed text-[#93a1b5]">
                No API key is set, so replies use built-in educational rules. To use OpenAI, Gemini, Anthropic, or a
                custom HTTPS gateway, open{' '}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="font-medium text-cyan-400 underline-offset-2 hover:underline"
                >
                  Settings & BYOK
                </button>
                . Keys stay in browser memory for this session only.
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-md border p-2.5 ${
                msg.role === 'user'
                  ? 'border-[#273242] bg-[#18202c] text-[#e6edf3]'
                  : msg.isError
                    ? 'border-red-500/40 bg-red-950/30 text-red-100'
                    : 'border-[#1e2734] bg-[#0d1117] text-[#dce4ee]'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-[#7f90a6]">
                <span className="font-medium text-[#93a1b5]">
                  {msg.role === 'user'
                    ? 'You'
                    : msg.isError
                      ? 'Provider Error'
                      : msg.mode === 'demo'
                        ? 'Assistant · Demo Mode'
                        : `Assistant · ${msg.providerLabel ?? 'Live BYOK'}`}
                </span>
                <span className="font-mono tabular-nums">{msg.timestamp}</span>
              </div>
              {renderSafeMessageBody(msg.content)}
              {msg.disclaimer && (
                <p className="mt-2 border-t border-[#1e2734] pt-1.5 text-[10px] text-[#7f90a6]">
                  {msg.disclaimer}
                </p>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="rounded-md border border-[#1e2734] bg-[#0d1117] px-3 py-2 text-xs text-cyan-300">
            Waiting for response...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="border-t border-[#273242] p-2.5 space-y-1.5">
        <div className="flex items-end gap-1.5">
          <label htmlFor="ai-prompt-input" className="sr-only">
            Ask the AI coding assistant
          </label>
          <textarea
            id="ai-prompt-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask to explain, debug, or write C/C++..."
            className="min-h-[44px] flex-1 resize-none rounded border border-[#273242] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-cyan-400 text-[#06131a] transition-colors hover:bg-cyan-300 disabled:opacity-40"
            aria-label="Send message to AI assistant"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="text-[10px] text-[#68778c]">
          Suggestions are not verified by a compiler or simulator.
        </p>
      </form>
    </aside>
  );
}
