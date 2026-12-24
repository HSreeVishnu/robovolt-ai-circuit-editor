import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  ChevronLeft,
  Cpu,
  Download,
  PanelLeft,
  Save,
  Settings,
  Upload,
} from 'lucide-react';
import { AIAssistantPanel } from './components/AIAssistantPanel';
import { CircuitWorkspace } from './components/CircuitWorkspace';
import { CodeEditorPane } from './components/CodeEditorPane';
import { ConsolePanel } from './components/ConsolePanel';
import { GuidedTourModal } from './components/GuidedTourModal';
import { PiDesktopWorkspace } from './components/PiDesktopWorkspace';
import { ProjectSidebar } from './components/ProjectSidebar';
import { SettingsModal } from './components/SettingsModal';
import { SimulationWorkspace } from './components/SimulationWorkspace';
import { WelcomeDashboard } from './components/WelcomeDashboard';
import { BOARDS } from './data/boards';
import { buildCircuitSummary } from './lib/circuitLogic';
import { buildDemoAssistantReply, type QuickActionType } from './lib/demoAssistant';
import {
  ACTIVE_PROJECT_KEY,
  PREFERENCES_KEY,
  STORAGE_KEY,
  TOUR_SEEN_KEY,
  createProject,
  createSampleProjects,
  safeFileDownloadName,
  serializeProjectForExport,
  validateAndParseProjectJson,
} from './lib/projectSchema';
import { PROVIDER_CATALOG } from './lib/providerConfig';
import type {
  AIChatMessage,
  AIProviderSessionConfig,
  BoardId,
  CircuitProject,
  CircuitState,
  ConsoleEntry,
  EditorPreferences,
  ProjectFile,
  TemplateId,
  WorkspaceLayoutMode,
} from './types';

const DEFAULT_PREFS: EditorPreferences = {
  fontSize: 13,
  tabSize: 2,
  wordWrap: false,
  snapToGrid: true,
};

function loadInitialProjects(): CircuitProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as CircuitProject[];
      }
    }
  } catch {
    // Fallback cleanly to sample starters
  }
  return createSampleProjects();
}

function loadInitialPreferences(): EditorPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EditorPreferences>;
      return {
        fontSize: typeof parsed.fontSize === 'number' ? parsed.fontSize : DEFAULT_PREFS.fontSize,
        tabSize: parsed.tabSize === 4 ? 4 : 2,
        wordWrap: Boolean(parsed.wordWrap),
        snapToGrid: parsed.snapToGrid !== false,
      };
    }
  } catch {
    // Ignore invalid prefs JSON
  }
  return DEFAULT_PREFS;
}

function timeStamp(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function triggerDownload(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [projects, setProjects] = useState<CircuitProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_PROJECT_KEY);
      if (saved) return saved;
    } catch {
      // Ignore storage access errors
    }
    return null;
  });
  const [view, setView] = useState<'dashboard' | 'workspace'>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'workspace';
    return 'dashboard';
  });

  const [preferences, setPreferences] = useState<EditorPreferences>(loadInitialPreferences);
  // Session-only BYOK credentials held strictly in React memory (never persisted).
  const [providerConfig, setProviderConfig] = useState<AIProviderSessionConfig>({
    provider: 'gemini',
    model: PROVIDER_CATALOG.gemini.defaultModel,
    apiKey: '',
    customBaseUrl: '',
  });

  const [layoutMode, setLayoutMode] = useState<WorkspaceLayoutMode>('split');
  const [splitPercent, setSplitPercent] = useState(50);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiOpen, setAiOpen] = useState(true);
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'files' | 'code' | 'circuit' | 'simulate' | 'desktop' | 'ai'>('code');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [dirtyProjectIds, setDirtyProjectIds] = useState<Set<string>>(new Set());
  const [importError, setImportError] = useState<string | null>(null);

  const [chatMessagesByProject, setChatMessagesByProject] = useState<Record<string, AIChatMessage[]>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([
    {
      id: 'init-1',
      timestamp: timeStamp(),
      level: 'info',
      source: 'studio',
      message: 'RoboVolt ready in local-first mode. Projects are stored in your browser.',
    },
  ]);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const resizingSplitRef = useRef(false);

  const activeProject = useMemo(() => {
    if (!activeProjectId) return projects[0] ?? null;
    return projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;
  }, [projects, activeProjectId]);

  const activeFile = useMemo(() => {
    if (!activeProject) return undefined;
    return activeProject.files.find((f) => f.id === activeProject.activeFileId) ?? activeProject.files[0];
  }, [activeProject]);

  const hasLiveKey = Boolean(providerConfig.apiKey.trim());
  const isDirty = activeProject ? dirtyProjectIds.has(activeProject.id) : false;

  const logConsole = useCallback(
    (message: string, level: ConsoleEntry['level'] = 'info', source = 'workspace') => {
      setConsoleEntries((prev) => [
        ...prev.slice(-80),
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: timeStamp(),
          level,
          source,
          message,
        },
      ]);
    },
    []
  );

  // Persist projects (never API keys!) to localStorage
  const persistProjects = useCallback((nextProjects: CircuitProject[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProjects));
    } catch {
      logConsole('Could not persist projects to browser localStorage (storage may be full).', 'error', 'storage');
    }
  }, [logConsole]);

  useEffect(() => {
    persistProjects(projects);
  }, [projects, persistProjects]);

  useEffect(() => {
    if (activeProject?.id) {
      try {
        localStorage.setItem(ACTIVE_PROJECT_KEY, activeProject.id);
      } catch {
        // Ignore storage error
      }
    }
  }, [activeProject?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage error
    }
  }, [preferences]);

  // Drag handle for resizable code / circuit split pane on desktop
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!resizingSplitRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const raw = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      setSplitPercent(Math.max(25, Math.min(75, raw)));
    };
    const onUp = () => {
      resizingSplitRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const markDirty = (projectId: string) => {
    setDirtyProjectIds((prev) => {
      const next = new Set(prev);
      next.add(projectId);
      return next;
    });
  };

  const updateActiveProject = (updater: (proj: CircuitProject) => CircuitProject) => {
    if (!activeProject) return;
    setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? updater(p) : p)));
  };

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setView('workspace');
    setImportError(null);
    const target = projects.find((p) => p.id === projectId);
    if (target) {
      logConsole(`Opened "${target.name}" (${BOARDS[target.boardId].name}).`, 'info', 'project');
    }
  };

  const handleCreateProject = (params: {
    name: string;
    boardId: BoardId;
    templateId: TemplateId;
    description: string;
  }) => {
    const created = createProject({ ...params, isSample: false });
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setView('workspace');
    setImportError(null);
    logConsole(`Created project "${created.name}" for ${BOARDS[created.boardId].name}.`, 'action', 'project');
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
    if (target) {
      logConsole(`Deleted local project "${target.name}".`, 'warning', 'project');
    }
  };

  const handleSaveProject = () => {
    if (!activeProject) return;
    const now = new Date().toISOString();
    const updatedList = projects.map((p) =>
      p.id === activeProject.id ? { ...p, updatedAt: now, isSample: false } : p
    );
    setProjects(updatedList);
    persistProjects(updatedList);
    setDirtyProjectIds((prev) => {
      const next = new Set(prev);
      next.delete(activeProject.id);
      return next;
    });
    logConsole(`Saved "${activeProject.name}" locally in browser storage.`, 'action', 'storage');
  };

  const handleExportProject = (project: CircuitProject) => {
    const json = serializeProjectForExport(project);
    const filename = `${safeFileDownloadName(project.name)}.robovolt.json`;
    triggerDownload(filename, json, 'application/json');
    logConsole(`Exported project as ${filename}.`, 'action', 'export');
  };

  const handleImportFile = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = validateAndParseProjectJson(text);
      if (!parsed.ok || !parsed.project) {
        setImportError(parsed.error ?? 'Could not parse project JSON.');
        logConsole(parsed.error ?? 'Import failed.', 'error', 'import');
        return;
      }
      setProjects((prev) => [parsed.project!, ...prev]);
      setActiveProjectId(parsed.project.id);
      setView('workspace');
      logConsole(`Imported "${parsed.project.name}" (${BOARDS[parsed.project.boardId].name}).`, 'action', 'import');
    } catch {
      setImportError('Failed to read the selected file.');
    }
  };

  const handleDownloadActiveFile = (file: ProjectFile) => {
    triggerDownload(file.name, file.content, 'text/plain;charset=utf-8');
    logConsole(`Downloaded source file ${file.name}.`, 'action', 'export');
  };

  const handleChangeBoard = (nextBoardId: BoardId) => {
    if (!activeProject || activeProject.boardId === nextBoardId) return;
    updateActiveProject((proj) => ({
      ...proj,
      boardId: nextBoardId,
      updatedAt: new Date().toISOString(),
    }));
    markDirty(activeProject.id);
    logConsole(
      `Switched target board to ${BOARDS[nextBoardId].name} (${BOARDS[nextBoardId].logicVoltage}). Review pin mappings or insert a matching template.`,
      'action',
      'board'
    );
  };

  const handleApplyTemplate = (templateId: TemplateId) => {
    if (!activeProject || !activeFile) return;
    const tpl = BOARDS[activeProject.boardId].templates[templateId];
    const now = new Date().toISOString();
    updateActiveProject((proj) => ({
      ...proj,
      files: proj.files.map((f) =>
        f.id === activeFile.id ? { ...f, content: tpl.code, updatedAt: now } : f
      ),
      updatedAt: now,
    }));
    markDirty(activeProject.id);
    logConsole(`Loaded "${tpl.label}" template for ${BOARDS[activeProject.boardId].name}.`, 'action', 'editor');
  };

  const handleChangeFileContent = (fileId: string, newContent: string) => {
    if (!activeProject) return;
    updateActiveProject((proj) => ({
      ...proj,
      files: proj.files.map((f) =>
        f.id === fileId ? { ...f, content: newContent, updatedAt: new Date().toISOString() } : f
      ),
    }));
    markDirty(activeProject.id);
  };

  const handleAddFile = (rawName: string) => {
    if (!activeProject) return;
    const cleanName = rawName.replace(/[/\\:*?"<>|]/g, '').trim() || 'module.h';
    const ext = cleanName.split('.').pop()?.toLowerCase();
    const language: ProjectFile['language'] =
      ext === 'md' ? 'md' : ext === 'txt' ? 'txt' : ext === 'h' || ext === 'hpp' ? 'h' : 'cpp';
    const newFile: ProjectFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      language,
      content:
        language === 'h'
          ? `// ${cleanName} — header file for ${BOARDS[activeProject.boardId].name}\n#pragma once\n`
          : language === 'md'
            ? `# Notes\n\nDocument wiring assumptions here.\n`
            : `// ${cleanName}\n`,
      updatedAt: new Date().toISOString(),
    };
    updateActiveProject((proj) => ({
      ...proj,
      files: [...proj.files, newFile],
      activeFileId: newFile.id,
    }));
    markDirty(activeProject.id);
    logConsole(`Created file ${cleanName}.`, 'action', 'explorer');
  };

  const handleDeleteFile = (fileId: string) => {
    if (!activeProject || activeProject.files.length <= 1) return;
    const target = activeProject.files.find((f) => f.id === fileId);
    const remaining = activeProject.files.filter((f) => f.id !== fileId);
    updateActiveProject((proj) => ({
      ...proj,
      files: remaining,
      activeFileId: proj.activeFileId === fileId ? remaining[0].id : proj.activeFileId,
    }));
    markDirty(activeProject.id);
    if (target) logConsole(`Deleted file ${target.name}.`, 'warning', 'explorer');
  };

  const handleChangeCircuit = (nextCircuit: CircuitState) => {
    if (!activeProject) return;
    updateActiveProject((proj) => ({
      ...proj,
      circuit: nextCircuit,
      updatedAt: new Date().toISOString(),
    }));
    markDirty(activeProject.id);
  };

  const handleResetSamples = () => {
    const defaults = createSampleProjects();
    setProjects((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const missing = defaults.filter((s) => !existingIds.has(s.id));
      return [...prev, ...missing];
    });
    logConsole('Restored default sample projects.', 'info', 'storage');
  };

  const handleSendPrompt = async (prompt: string, action?: QuickActionType) => {
    if (!activeProject || !activeFile) return;
    const projectId = activeProject.id;
    const circuitSummary = buildCircuitSummary(
      activeProject.circuit.components,
      activeProject.circuit.wires
    );

    const userMsg: AIChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: prompt,
      mode: hasLiveKey ? 'live' : 'demo',
      timestamp: timeStamp(),
    };

    const existingThread = chatMessagesByProject[projectId] ?? [];
    setChatMessagesByProject((prev) => ({
      ...prev,
      [projectId]: [...existingThread, userMsg],
    }));

    // Zero-cost no-key demo mode
    if (!hasLiveKey) {
      const demoReply = buildDemoAssistantReply(prompt, action, {
        boardId: activeProject.boardId,
        activeFileName: activeFile.name,
        code: activeFile.content,
        componentCount: activeProject.circuit.components.length,
        wireCount: activeProject.circuit.wires.length,
        circuitSummary,
      });
      const assistantMsg: AIChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: demoReply,
        mode: 'demo',
        timestamp: timeStamp(),
        disclaimer: 'Demo-mode static explanation — not a live LLM call, compiler check, or circuit simulation.',
      };
      setChatMessagesByProject((prev) => ({
        ...prev,
        [projectId]: [...(prev[projectId] ?? []), assistantMsg],
      }));
      logConsole('AI assistant answered in no-key demo mode.', 'info', 'ai');
      return;
    }

    // Live BYOK request forwarded transiently through server proxy
    setAiLoading(true);
    try {
      const conversation = [...existingThread, userMsg]
        .filter((m) => !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: providerConfig.provider,
          model: providerConfig.model,
          apiKey: providerConfig.apiKey,
          customBaseUrl: providerConfig.provider === 'custom' ? providerConfig.customBaseUrl : undefined,
          messages: conversation,
          context: {
            boardId: activeProject.boardId,
            boardName: `${BOARDS[activeProject.boardId].name} (${BOARDS[activeProject.boardId].logicVoltage})`,
            activeFileName: activeFile.name,
            code: activeFile.content,
            circuitSummary,
          },
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        reply?: string;
        error?: string;
        disclaimer?: string;
      };

      if (!response.ok || !data.ok || !data.reply) {
        const errText = data.error ?? `Provider returned HTTP ${response.status}. No automatic fallback was used.`;
        setChatMessagesByProject((prev) => ({
          ...prev,
          [projectId]: [
            ...(prev[projectId] ?? []),
            {
              id: `msg-e-${Date.now()}`,
              role: 'assistant',
              content: errText,
              mode: 'live',
              isError: true,
              timestamp: timeStamp(),
            },
          ],
        }));
        logConsole(errText, 'error', 'ai');
        return;
      }

      setChatMessagesByProject((prev) => ({
        ...prev,
        [projectId]: [
          ...(prev[projectId] ?? []),
          {
            id: `msg-a-${Date.now()}`,
            role: 'assistant',
            content: data.reply!,
            mode: 'live',
            providerLabel: PROVIDER_CATALOG[providerConfig.provider].label,
            timestamp: timeStamp(),
            disclaimer:
              data.disclaimer ??
              'AI-generated suggestion. Not compiled, electrically simulated, or verified on physical hardware.',
          },
        ],
      }));
      logConsole(
        `Received reply from ${PROVIDER_CATALOG[providerConfig.provider].label} (${providerConfig.model}).`,
        'action',
        'ai'
      );
    } catch {
      const msg = 'Unable to reach the local AI proxy route. Check your connection and try again.';
      setChatMessagesByProject((prev) => ({
        ...prev,
        [projectId]: [
          ...(prev[projectId] ?? []),
          {
            id: `msg-e-${Date.now()}`,
            role: 'assistant',
            content: msg,
            mode: 'live',
            isError: true,
            timestamp: timeStamp(),
          },
        ],
      }));
      logConsole(msg, 'error', 'ai');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCloseTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(TOUR_SEEN_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  const currentMessages = activeProject ? chatMessagesByProject[activeProject.id] ?? [] : [];

  return (
    <>
      {view === 'dashboard' || !activeProject ? (
        <WelcomeDashboard
          projects={projects}
          activeProjectId={activeProject?.id ?? null}
          hasLiveKey={hasLiveKey}
          onOpenProject={handleOpenProject}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          onExportProject={handleExportProject}
          onImportProjectFile={handleImportFile}
          onOpenSettings={() => setSettingsOpen(true)}
          onStartTour={() => setTourOpen(true)}
          importError={importError}
        />
      ) : (
        <div className="flex h-screen flex-col overflow-hidden bg-[#0d1117] text-[#e6edf3]">
          {/* IDE Top Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#273242] bg-[#131922] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#93a1b5] transition-colors hover:bg-[#1f2937] hover:text-white whitespace-nowrap shrink-0"
                aria-label="Back to dashboard"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Projects</span>
              </button>
              <span className="text-[#334155]" aria-hidden="true">/</span>
              <div className="flex min-w-0 items-center gap-2">
                <Cpu className="hidden h-4 w-4 shrink-0 text-cyan-400 sm:block" aria-hidden="true" />
                <span className="truncate text-sm font-semibold text-white">{activeProject.name}</span>
                <span className="hidden text-[#475569] md:inline" aria-hidden="true">·</span>
                <span className="hidden whitespace-nowrap text-xs text-[#93a1b5] md:inline">
                  {BOARDS[activeProject.boardId].name}
                </span>
              </div>
            </div>

            {/* Desktop layout segmented control */}
            <div className="hidden items-center rounded border border-[#273242] bg-[#0d1117] p-0.5 lg:flex" role="group" aria-label="Workspace layout">
              {(
                [
                  { id: 'code', label: 'Code' },
                  { id: 'split', label: 'Split' },
                  { id: 'circuit', label: 'Circuit' },
                  { id: 'simulate', label: 'Simulate' },
                  { id: 'desktop', label: 'Desktop' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayoutMode(mode.id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    layoutMode === mode.id
                      ? 'bg-[#1f2937] text-cyan-300'
                      : 'text-[#93a1b5] hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((p) => !p)}
                className={`hidden rounded border p-1.5 transition-colors lg:inline-flex ${
                  sidebarOpen
                    ? 'border-[#273242] bg-[#18202c] text-cyan-300'
                    : 'border-[#273242] text-[#93a1b5] hover:text-white'
                }`}
                aria-label={sidebarOpen ? 'Hide project sidebar' : 'Show project sidebar'}
                aria-pressed={sidebarOpen}
              >
                <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setAiOpen((p) => !p)}
                className={`hidden rounded border p-1.5 transition-colors lg:inline-flex ${
                  aiOpen
                    ? 'border-[#273242] bg-[#18202c] text-cyan-300'
                    : 'border-[#273242] text-[#93a1b5] hover:text-white'
                }`}
                aria-label={aiOpen ? 'Hide AI assistant' : 'Show AI assistant'}
                aria-pressed={aiOpen}
              >
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleSaveProject}
                className="inline-flex h-7 items-center gap-1 rounded bg-cyan-400 px-2.5 text-xs font-semibold text-[#06131a] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{isDirty ? 'Save*' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportProject(activeProject)}
                className="hidden h-7 items-center gap-1 rounded border border-[#273242] bg-[#18202c] px-2.5 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white sm:inline-flex whitespace-nowrap shrink-0"
                aria-label="Export project JSON"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Export</span>
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="hidden h-7 items-center gap-1 rounded border border-[#273242] bg-[#18202c] px-2 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white xl:inline-flex whitespace-nowrap shrink-0"
                aria-label="Import project JSON"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import project JSON file"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) handleImportFile(selected);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#273242] bg-[#18202c] px-2.5 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white whitespace-nowrap shrink-0"
                aria-label="Open settings and BYOK providers"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{hasLiveKey ? 'BYOK' : 'Settings'}</span>
              </button>
            </div>
          </header>

          {/* Mobile / Tablet Pane Switcher */}
          <nav
            className="flex shrink-0 border-b border-[#273242] bg-[#0f141c] lg:hidden"
            aria-label="Mobile workspace tabs"
          >
            {(
              [
                { id: 'files', label: 'Files' },
                { id: 'code', label: 'Code' },
                { id: 'circuit', label: 'Circuit' },
                { id: 'simulate', label: 'Sim' },
                { id: 'desktop', label: 'Desktop' },
                { id: 'ai', label: 'AI' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                className={`flex-1 border-b-2 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mobileTab === tab.id
                    ? 'border-cyan-400 text-cyan-300'
                    : 'border-transparent text-[#93a1b5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Desktop Workbench Body */}
          <div className="hidden min-h-0 flex-1 overflow-hidden lg:flex">
            {sidebarOpen && (
              <div className="w-52 shrink-0 min-h-0">
                <ProjectSidebar
                  project={activeProject}
                  onSelectFile={(fileId) =>
                    updateActiveProject((proj) => ({ ...proj, activeFileId: fileId }))
                  }
                  onAddFile={handleAddFile}
                  onDeleteFile={handleDeleteFile}
                  onChangeBoard={handleChangeBoard}
                />
              </div>
            )}

            {/* Central Resizable Code + Circuit */}
            <div ref={splitContainerRef} className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
              {(layoutMode === 'split' || layoutMode === 'code') && (
                <div
                  className="min-h-0 min-w-0 overflow-hidden"
                  style={{ width: layoutMode === 'split' ? `${splitPercent}%` : '100%' }}
                >
                  <CodeEditorPane
                    file={activeFile}
                    boardId={activeProject.boardId}
                    preferences={preferences}
                    isDirty={isDirty}
                    onChangeContent={handleChangeFileContent}
                    onSaveProject={handleSaveProject}
                    onDownloadFile={handleDownloadActiveFile}
                    onApplyTemplate={handleApplyTemplate}
                    onNotify={(msg, level) => logConsole(msg, level ?? 'info', 'editor')}
                  />
                </div>
              )}

              {layoutMode === 'split' && (
                <button
                  type="button"
                  aria-label="Resize code and circuit panes"
                  title="Drag to resize panes"
                  onPointerDown={() => {
                    resizingSplitRef.current = true;
                  }}
                  className="group flex w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-[#1e2734] transition-colors hover:bg-cyan-400/60"
                >
                  <span className="h-8 w-0.5 rounded bg-[#475569] group-hover:bg-white" aria-hidden="true" />
                </button>
              )}

              {(layoutMode === 'split' || layoutMode === 'circuit') && (
                <div
                  className="min-h-0 min-w-0 overflow-hidden"
                  style={{ width: layoutMode === 'split' ? `${100 - splitPercent}%` : '100%' }}
                >
                  <CircuitWorkspace
                    boardId={activeProject.boardId}
                    circuit={activeProject.circuit}
                    code={activeFile?.content ?? ''}
                    snapEnabled={preferences.snapToGrid}
                    onChangeCircuit={handleChangeCircuit}
                    onNotify={(msg, level) => logConsole(msg, level ?? 'info', 'circuit')}
                  />
                </div>
              )}

              {layoutMode === 'simulate' && (
                <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                  <SimulationWorkspace
                    project={activeProject}
                    activeFile={activeFile ?? null}
                    onSwitchToCircuit={() => setLayoutMode('circuit')}
                  />
                </div>
              )}

              {layoutMode === 'desktop' && (
                <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                  <PiDesktopWorkspace
                    project={activeProject}
                    activeFile={activeFile ?? null}
                    onChangeFileContent={handleChangeFileContent}
                    onSelectFile={(fileId) =>
                      updateActiveProject((proj) => ({ ...proj, activeFileId: fileId }))
                    }
                    onSwitchToCircuit={() => setLayoutMode('circuit')}
                  />
                </div>
              )}
            </div>

            {aiOpen && (
              <div className="w-72 shrink-0 min-h-0">
                <AIAssistantPanel
                  boardId={activeProject.boardId}
                  activeFileName={activeFile?.name ?? 'none'}
                  componentCount={activeProject.circuit.components.length}
                  wireCount={activeProject.circuit.wires.length}
                  messages={currentMessages}
                  isLoading={aiLoading}
                  providerConfig={providerConfig}
                  onSendPrompt={handleSendPrompt}
                  onClearChat={() =>
                    setChatMessagesByProject((prev) => ({ ...prev, [activeProject.id]: [] }))
                  }
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              </div>
            )}
          </div>

          {/* Mobile / Tablet Single-Pane Body */}
          <div className="flex min-h-0 flex-1 overflow-hidden lg:hidden">
            {mobileTab === 'files' && (
              <ProjectSidebar
                project={activeProject}
                onSelectFile={(fileId) => {
                  updateActiveProject((proj) => ({ ...proj, activeFileId: fileId }));
                  setMobileTab('code');
                }}
                onAddFile={handleAddFile}
                onDeleteFile={handleDeleteFile}
                onChangeBoard={handleChangeBoard}
              />
            )}
            {mobileTab === 'code' && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <CodeEditorPane
                  file={activeFile}
                  boardId={activeProject.boardId}
                  preferences={preferences}
                  isDirty={isDirty}
                  onChangeContent={handleChangeFileContent}
                  onSaveProject={handleSaveProject}
                  onDownloadFile={handleDownloadActiveFile}
                  onApplyTemplate={handleApplyTemplate}
                  onNotify={(msg, level) => logConsole(msg, level ?? 'info', 'editor')}
                />
              </div>
            )}
            {mobileTab === 'circuit' && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <CircuitWorkspace
                  boardId={activeProject.boardId}
                  circuit={activeProject.circuit}
                  code={activeFile?.content ?? ''}
                  snapEnabled={preferences.snapToGrid}
                  onChangeCircuit={handleChangeCircuit}
                  onNotify={(msg, level) => logConsole(msg, level ?? 'info', 'circuit')}
                />
              </div>
            )}
            {mobileTab === 'simulate' && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <SimulationWorkspace
                  project={activeProject}
                  activeFile={activeFile ?? null}
                  onSwitchToCircuit={() => setMobileTab('circuit')}
                />
              </div>
            )}
            {mobileTab === 'desktop' && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <PiDesktopWorkspace
                  project={activeProject}
                  activeFile={activeFile ?? null}
                  onChangeFileContent={handleChangeFileContent}
                  onSelectFile={(fileId) =>
                    updateActiveProject((proj) => ({ ...proj, activeFileId: fileId }))
                  }
                  onSwitchToCircuit={() => setMobileTab('circuit')}
                />
              </div>
            )}
            {mobileTab === 'ai' && (
              <AIAssistantPanel
                boardId={activeProject.boardId}
                activeFileName={activeFile?.name ?? 'none'}
                componentCount={activeProject.circuit.components.length}
                wireCount={activeProject.circuit.wires.length}
                messages={currentMessages}
                isLoading={aiLoading}
                providerConfig={providerConfig}
                onSendPrompt={handleSendPrompt}
                onClearChat={() =>
                  setChatMessagesByProject((prev) => ({ ...prev, [activeProject.id]: [] }))
                }
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}
          </div>

          {/* Bottom Console / Netlist / Serial Monitor */}
          <ConsolePanel
            entries={consoleEntries}
            circuit={activeProject.circuit}
            collapsed={consoleCollapsed}
            onToggleCollapse={() => setConsoleCollapsed((p) => !p)}
            onClearEntries={() => setConsoleEntries([])}
          />
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        providerConfig={providerConfig}
        preferences={preferences}
        onClose={() => setSettingsOpen(false)}
        onSaveProviderConfig={(next) => {
          setProviderConfig(next);
          logConsole(
            next.apiKey
              ? `Configured session-only BYOK provider: ${PROVIDER_CATALOG[next.provider].label} (${next.model}).`
              : 'Cleared session API key. Active mode: No-key demo assistant.',
            'info',
            'settings'
          );
        }}
        onSavePreferences={setPreferences}
        onResetSamples={handleResetSamples}
      />

      <GuidedTourModal
        open={tourOpen}
        onClose={handleCloseTour}
        onEnterSampleWorkspace={() => {
          const sample = projects.find((p) => p.isSample) ?? projects[0];
          if (sample) handleOpenProject(sample.id);
        }}
      />
    </>
  );
}
