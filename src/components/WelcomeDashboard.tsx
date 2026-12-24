import { useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Cpu,
  Download,
  FolderOpen,
  Plus,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { BOARD_ORDER, BOARDS, TEMPLATE_ORDER } from '../data/boards';
import type { BoardId, CircuitProject, TemplateId } from '../types';

interface WelcomeDashboardProps {
  projects: CircuitProject[];
  activeProjectId: string | null;
  hasLiveKey: boolean;
  onOpenProject: (projectId: string) => void;
  onCreateProject: (params: { name: string; boardId: BoardId; templateId: TemplateId; description: string }) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProject: (project: CircuitProject) => void;
  onImportProjectFile: (file: File) => void;
  onOpenSettings: () => void;
  onStartTour: () => void;
  importError: string | null;
}

export function WelcomeDashboard({
  projects,
  activeProjectId,
  hasLiveKey,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onExportProject,
  onImportProjectFile,
  onOpenSettings,
  onStartTour,
  importError,
}: WelcomeDashboardProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [boardId, setBoardId] = useState<BoardId>('arduino-uno');
  const [templateId, setTemplateId] = useState<TemplateId>('led-blink');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const savedProjects = projects.filter((p) => !p.isSample);
  const sampleProjects = projects.filter((p) => p.isSample);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const board = BOARDS[boardId];
    const tpl = board.templates[templateId];
    onCreateProject({
      name: name.trim() || `${board.name} ${tpl.label}`,
      description: description.trim() || `${tpl.description} (${board.logicVoltage})`,
      boardId,
      templateId,
    });
    setName('');
    setDescription('');
  };

  return (
    <div className="blueprint-subtle-bg min-h-screen text-[#e6edf3]">
      {/* Single-row top navigation */}
      <header className="border-b border-[#273242] bg-[#0d1117]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <Cpu className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <span className="text-base font-semibold tracking-tight text-white">RoboVolt</span>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-[#93a1b5] md:flex" aria-label="Dashboard navigation">
            <a href="#create-project" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              New Project
            </a>
            <a href="#sample-projects" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              Samples
            </a>
            <a href="#saved-projects" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              Saved
            </a>
            <button
              type="button"
              onClick={onStartTour}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              Guided Tour
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#273242] bg-[#131922] px-3 py-1.5 text-xs font-medium text-[#e6edf3] transition-colors hover:border-cyan-400/70 hover:text-white whitespace-nowrap shrink-0"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{hasLiveKey ? 'AI Settings' : 'Settings & BYOK'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 space-y-12">
        {/* Hero + New Project split */}
        <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            <p className="text-xs font-medium text-cyan-400">
              Local-first electronics workbench · No account or API key required
            </p>
            <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-4xl">
              Write embedded C/C++ and plan breadboard wiring in one focused workspace.
            </h1>
            <p className="max-w-2xl text-[15px] leading-relaxed text-[#93a1b5]">
              Start with Arduino Uno, ESP32, Raspberry Pi Pico, or Raspberry Pi 5 templates. Organize your code and visual pin
              connections locally in your browser, export projects as JSON, and optionally connect your own AI API key
              for session-only code guidance.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {activeProjectId && (
                <button
                  type="button"
                  onClick={() => onOpenProject(activeProjectId)}
                  className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#06131a] transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0"
                >
                  <span>Resume Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-md border border-[#273242] bg-[#131922] px-4 py-2 text-sm font-medium text-[#e6edf3] transition-colors hover:border-cyan-400/60 hover:text-white whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import project JSON file"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) onImportProjectFile(selected);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={onStartTour}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[#93a1b5] transition-colors hover:text-white whitespace-nowrap shrink-0"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Take Guided Tour</span>
              </button>
            </div>

            {importError && (
              <div
                role="alert"
                className="rounded-md border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-200"
              >
                Import error: {importError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#1e2734] pt-4 text-xs text-[#7f90a6]">
              <span className="whitespace-nowrap">Local-only storage</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Interactive logic preview (not SPICE)</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {hasLiveKey ? 'BYOK live key in session memory' : 'No-key demo AI mode'}
              </span>
            </div>
          </div>

          {/* New Project form */}
          <form
            id="create-project"
            onSubmit={handleSubmit}
            className="space-y-4 rounded-lg border border-[#273242] bg-[#131922] p-5 lg:col-span-5"
          >
            <div>
              <h2 className="text-base font-semibold text-white">Create Starter Project</h2>
              <p className="mt-0.5 text-xs text-[#93a1b5]">
                Generates matched C/C++ code, README notes, and an initial wiring layout.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-project-name" className="block text-xs font-medium text-[#cbd5e1]">
                Project Name
              </label>
              <input
                id="new-project-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Desk Light Sensor"
                maxLength={80}
                className="w-full rounded-md border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="new-project-board" className="block text-xs font-medium text-[#cbd5e1]">
                  Target Board
                </label>
                <select
                  id="new-project-board"
                  value={boardId}
                  onChange={(e) => setBoardId(e.target.value as BoardId)}
                  className="w-full rounded-md border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
                >
                  {BOARD_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {BOARDS[id].name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-project-template" className="block text-xs font-medium text-[#cbd5e1]">
                  Starter Example
                </label>
                <select
                  id="new-project-template"
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value as TemplateId)}
                  className="w-full rounded-md border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
                >
                  {TEMPLATE_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {BOARDS[boardId].templates[id].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded border border-[#1e2734] bg-[#0d1117] px-3 py-2 text-xs text-[#93a1b5]">
              <span className="font-medium text-[#cbd5e1]">{BOARDS[boardId].logicVoltage}</span>
              <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
              <span>LED {BOARDS[boardId].defaultLedPin}</span>
              <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
              <span>BTN {BOARDS[boardId].defaultButtonPin}</span>
              <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
              <span>ADC {BOARDS[boardId].defaultSensorPin}</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-project-desc" className="block text-xs font-medium text-[#cbd5e1]">
                Notes (Optional)
              </label>
              <input
                id="new-project-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Wiring assumptions or sensor model"
                maxLength={200}
                className="w-full rounded-md border border-[#273242] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#06131a] transition-colors hover:bg-cyan-300"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create & Open Project</span>
            </button>
          </form>
        </section>

        {/* Sample Projects */}
        <section id="sample-projects" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1e2734] pb-3">
            <h2 className="text-lg font-semibold text-white">Sample Starter Projects</h2>
            <p className="text-xs text-[#93a1b5]">
              Arduino Uno · ESP32 · Raspberry Pi Pico · Raspberry Pi 5
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sampleProjects.map((proj) => {
              const board = BOARDS[proj.boardId];
              return (
                <article
                  key={proj.id}
                  className="flex flex-col justify-between rounded-lg border border-[#273242] bg-[#131922] p-4 transition-colors hover:border-[#3b4a60]"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-[#93a1b5]">
                      <span>{board.name}</span>
                      <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
                      <span>{board.logicVoltage.split(' ')[0]}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{proj.name}</h3>
                    <p className="text-xs leading-relaxed text-[#93a1b5]">{proj.description}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#1e2734] pt-3 text-xs">
                    <span className="font-mono tabular-nums text-[#7f90a6]">
                      {proj.circuit.components.length} parts · {proj.circuit.wires.length} wires
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj.id)}
                      className="inline-flex items-center gap-1 font-medium text-cyan-400 transition-colors hover:text-cyan-300 whitespace-nowrap shrink-0"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Saved User Projects */}
        <section id="saved-projects" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1e2734] pb-3">
            <h2 className="text-lg font-semibold text-white">Your Local Projects</h2>
            <p className="text-xs text-[#93a1b5]">
              Stored in this browser · Export JSON to back up or share
            </p>
          </div>

          {savedProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#273242] bg-[#131922]/60 px-6 py-10 text-center">
              <FolderOpen className="mb-2 h-6 w-6 text-[#5b6a7e]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#cbd5e1]">No custom projects saved yet</p>
              <p className="mt-1 max-w-md text-xs text-[#7f90a6]">
                Use the starter form above, open any sample project, or import an exported RoboVolt JSON file.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#273242] bg-[#131922]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#273242] text-xs text-[#93a1b5]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Project</th>
                    <th className="px-4 py-3 font-medium">Board</th>
                    <th className="px-4 py-3 font-medium text-right">Files</th>
                    <th className="px-4 py-3 font-medium text-right">Parts</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e2734]">
                  {savedProjects.map((proj) => (
                    <tr key={proj.id} className="transition-colors hover:bg-[#18202c]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{proj.name}</div>
                        <div className="max-w-xs truncate text-xs text-[#7f90a6]">{proj.description}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#cbd5e1] whitespace-nowrap">
                        {BOARDS[proj.boardId].name}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#93a1b5]">
                        {proj.files.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#93a1b5]">
                        {proj.circuit.components.length}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#7f90a6] whitespace-nowrap">
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.id)}
                            className="rounded border border-[#273242] bg-[#18202c] px-2.5 py-1 text-xs font-medium text-cyan-400 transition-colors hover:border-cyan-400/60"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportProject(proj)}
                            className="rounded border border-[#273242] p-1.5 text-[#93a1b5] transition-colors hover:border-cyan-400/60 hover:text-white"
                            aria-label={`Export ${proj.name} as JSON`}
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj.id)}
                            className="rounded border border-[#273242] p-1.5 text-[#93a1b5] transition-colors hover:border-red-500/60 hover:text-red-300"
                            aria-label={`Delete ${proj.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
