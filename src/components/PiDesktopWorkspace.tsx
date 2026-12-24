import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Cpu,
  FileCode2,
  FolderOpen,
  Grid,
  Minus,
  Monitor,
  Play,
  Terminal,
  X,
} from 'lucide-react';
import { BOARDS } from '../data/boards';
import { COMPONENT_MAP } from '../lib/circuitLogic';
import type { CircuitProject, ProjectFile } from '../types';

type DesktopAppId = 'terminal' | 'editor' | 'gpio' | 'files' | 'sysinfo' | 'docs';

interface WindowState {
  id: DesktopAppId;
  title: string;
  open: boolean;
  minimized: boolean;
  z: number;
}

interface TermLine {
  id: string;
  kind: 'cmd' | 'out' | 'info' | 'warn';
  text: string;
}

interface PiDesktopWorkspaceProps {
  project: CircuitProject;
  activeFile: ProjectFile | null;
  onChangeFileContent: (fileId: string, content: string) => void;
  onSelectFile: (fileId: string) => void;
  onSwitchToCircuit: () => void;
}

const PI5_HEADER_ROWS: Array<{
  leftPin: number;
  leftName: string;
  leftType: 'power' | 'gnd' | 'gpio' | 'i2c' | 'spi' | 'uart';
  rightPin: number;
  rightName: string;
  rightType: 'power' | 'gnd' | 'gpio' | 'i2c' | 'spi' | 'uart';
}> = [
  { leftPin: 1, leftName: '3V3', leftType: 'power', rightPin: 2, rightName: '5V', rightType: 'power' },
  { leftPin: 3, leftName: 'GPIO2 (SDA)', leftType: 'i2c', rightPin: 4, rightName: '5V', rightType: 'power' },
  { leftPin: 5, leftName: 'GPIO3 (SCL)', leftType: 'i2c', rightPin: 6, rightName: 'GND', rightType: 'gnd' },
  { leftPin: 7, leftName: 'GPIO4', leftType: 'gpio', rightPin: 8, rightName: 'GPIO14 (TX)', rightType: 'uart' },
  { leftPin: 9, leftName: 'GND', leftType: 'gnd', rightPin: 10, rightName: 'GPIO15 (RX)', rightType: 'uart' },
  { leftPin: 11, leftName: 'GPIO17', leftType: 'gpio', rightPin: 12, rightName: 'GPIO18 (PWM)', rightType: 'gpio' },
  { leftPin: 13, leftName: 'GPIO27', leftType: 'gpio', rightPin: 14, rightName: 'GND', rightType: 'gnd' },
  { leftPin: 15, leftName: 'GPIO22', leftType: 'gpio', rightPin: 16, rightName: 'GPIO23', rightType: 'gpio' },
  { leftPin: 17, leftName: '3V3', leftType: 'power', rightPin: 18, rightName: 'GPIO24', rightType: 'gpio' },
  { leftPin: 19, leftName: 'GPIO10 (MOSI)', leftType: 'spi', rightPin: 20, rightName: 'GND', rightType: 'gnd' },
  { leftPin: 21, leftName: 'GPIO9 (MISO)', leftType: 'spi', rightPin: 22, rightName: 'GPIO25', rightType: 'gpio' },
  { leftPin: 23, leftName: 'GPIO11 (SCLK)', leftType: 'spi', rightPin: 24, rightName: 'GPIO8 (CE0)', rightType: 'spi' },
  { leftPin: 25, leftName: 'GND', leftType: 'gnd', rightPin: 26, rightName: 'GPIO7 (CE1)', rightType: 'spi' },
  { leftPin: 27, leftName: 'GPIO0 (ID_SD)', leftType: 'i2c', rightPin: 28, rightName: 'GPIO1 (ID_SC)', rightType: 'i2c' },
  { leftPin: 29, leftName: 'GPIO5', leftType: 'gpio', rightPin: 30, rightName: 'GND', rightType: 'gnd' },
  { leftPin: 31, leftName: 'GPIO6', leftType: 'gpio', rightPin: 32, rightName: 'GPIO12 (PWM)', rightType: 'gpio' },
  { leftPin: 33, leftName: 'GPIO13 (PWM)', leftType: 'gpio', rightPin: 34, rightName: 'GND', rightType: 'gnd' },
  { leftPin: 35, leftName: 'GPIO19', leftType: 'gpio', rightPin: 36, rightName: 'GPIO16', rightType: 'gpio' },
  { leftPin: 37, leftName: 'GPIO26', leftType: 'gpio', rightPin: 38, rightName: 'GPIO20', rightType: 'gpio' },
  { leftPin: 39, leftName: 'GND', leftType: 'gnd', rightPin: 40, rightName: 'GPIO21', rightType: 'gpio' },
];

function pinTypeClass(type: string, wired: boolean): string {
  if (wired) return 'border-cyan-300 bg-cyan-400/30 text-cyan-100';
  switch (type) {
    case 'power':
      return 'border-red-500/40 bg-red-950/40 text-red-200';
    case 'gnd':
      return 'border-slate-500/40 bg-slate-800/70 text-slate-300';
    case 'i2c':
      return 'border-amber-500/40 bg-amber-950/35 text-amber-200';
    case 'spi':
      return 'border-purple-500/40 bg-purple-950/35 text-purple-200';
    case 'uart':
      return 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200';
    default:
      return 'border-[#2f455e] bg-[#13202e] text-[#cbd5e1]';
  }
}

export function PiDesktopWorkspace({
  project,
  activeFile,
  onChangeFileContent,
  onSelectFile,
  onSwitchToCircuit,
}: PiDesktopWorkspaceProps) {
  const board = BOARDS[project.boardId];
  const [nowClock, setNowClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [zCounter, setZCounter] = useState(10);
  const [windows, setWindows] = useState<WindowState[]>([
    { id: 'terminal', title: 'Terminal — pi@robovolt:~', open: true, minimized: false, z: 3 },
    { id: 'editor', title: `Python IDE — ${activeFile?.name ?? 'main.py'}`, open: true, minimized: false, z: 2 },
    { id: 'gpio', title: '40-Pin GPIO Inspector', open: false, minimized: false, z: 1 },
    { id: 'files', title: 'File Manager', open: false, minimized: false, z: 1 },
    { id: 'sysinfo', title: 'System Information', open: false, minimized: false, z: 1 },
    { id: 'docs', title: 'GPIO & OS Reference', open: false, minimized: false, z: 1 },
  ]);
  const [termInput, setTermInput] = useState('');
  const [termHistory, setTermHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [termLines, setTermLines] = useState<TermLine[]>([
    {
      id: 'init-1',
      kind: 'info',
      text: `RoboVolt PiOS Desktop Preview — Board: ${board.name} (${board.mcu})`,
    },
    {
      id: 'init-2',
      kind: 'warn',
      text: 'NOTE: Simulated educational OS interface. Commands inspect your local project & circuit — no real Linux kernel or live GPIO hardware.',
    },
    {
      id: 'init-3',
      kind: 'out',
      text: 'Type "help" for available commands, "gpio readall" to inspect mapped pins, or "python3 main.py" to preview your script.',
    },
  ]);

  const termScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = termScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    const ro = new ResizeObserver(() => {
      el.scrollTop = el.scrollHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [termLines]);

  // Compute wired board pins from actual 3D/2D circuit state so GPIO Inspector & terminal match!
  const wiredPinSummary = useMemo(() => {
    const compMap = new Map(project.circuit.components.map((c) => [c.id, c]));
    const activePins = new Set<string>();
    const wireDescriptions: string[] = [];

    for (const w of project.circuit.wires) {
      const fromC = compMap.get(w.fromComponentId);
      const toC = compMap.get(w.toComponentId);
      if (!fromC || !toC) continue;
      const fromDef = COMPONENT_MAP[fromC.kind];
      const toDef = COMPONENT_MAP[toC.kind];
      const fromPin = fromDef?.pins.find((p) => p.id === w.fromPinId);
      const toPin = toDef?.pins.find((p) => p.id === w.toPinId);
      if (fromC.kind === 'raspberry-pi-5' || fromC.kind === project.boardId) {
        activePins.add(w.fromPinId);
      }
      if (toC.kind === 'raspberry-pi-5' || toC.kind === project.boardId) {
        activePins.add(w.toPinId);
      }
      wireDescriptions.push(
        `${fromC.label}.${fromPin?.label ?? w.fromPinId}  <-->  ${toC.label}.${toPin?.label ?? w.toPinId}`
      );
    }
    return { activePins, wireDescriptions };
  }, [project.circuit, project.boardId]);

  const isHeaderPinWired = (label: string): boolean => {
    const headerToken = label.split(' ')[0];
    for (const wiredId of wiredPinSummary.activePins) {
      const normalized = wiredId.replace(/_[TLRB]$/, '');
      if (headerToken === normalized) {
        return true;
      }
    }
    return false;
  };

  const openWindow = (id: DesktopAppId) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setMenuOpen(false);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, open: true, minimized: false, z: nextZ } : w))
    );
  };

  const focusWindow = (id: DesktopAppId) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: false, z: nextZ } : w)));
  };

  const toggleMinimize = (id: DesktopAppId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w))
    );
  };

  const closeWindow = (id: DesktopAppId) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, open: false } : w)));
  };

  const appendTerm = (entries: Omit<TermLine, 'id'>[]) => {
    setTermLines((prev) => [
      ...prev,
      ...entries.map((e, i) => ({
        ...e,
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      })),
    ]);
  };

  const runPreviewExecution = (file: ProjectFile | null) => {
    openWindow('terminal');
    if (!file) {
      appendTerm([{ kind: 'warn', text: 'No active file selected.' }]);
      return;
    }
    const prints = Array.from(file.content.matchAll(/print\((?:f?["']([^"']*)["'])\)/g)).map((m) => m[1]);
    const serials = Array.from(file.content.matchAll(/Serial\.println\(["']([^"']*)["']\)/g)).map((m) => m[1]);
    const extracted = [...prints, ...serials].slice(0, 6);
    appendTerm([
      { kind: 'cmd', text: `pi@robovolt:~ $ ${file.name.endsWith('.py') ? `python3 ${file.name}` : `preview ${file.name}`}` },
      { kind: 'warn', text: `[Simulated preview — static inspection only; not executed on real hardware]` },
      ...(extracted.length > 0
        ? extracted.map((line) => ({ kind: 'out' as const, text: `> ${line}` }))
        : [{ kind: 'out' as const, text: `> Parsed ${file.content.split('\n').length} lines in ${file.name}.` }]),
      { kind: 'info', text: `Circuit context: ${project.circuit.components.length} components, ${project.circuit.wires.length} visual wires.` },
    ]);
  };

  const executeCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setTermHistory((prev) => [cmd, ...prev.slice(0, 30)]);
    setHistoryIdx(-1);

    if (cmd === 'clear') {
      setTermLines([]);
      return;
    }

    const lines: Omit<TermLine, 'id'>[] = [{ kind: 'cmd', text: `pi@robovolt:~ $ ${cmd}` }];
    const [head, ...rest] = cmd.split(/\s+/);
    const arg = rest.join(' ');

    switch (head) {
      case 'help':
        lines.push({
          kind: 'out',
          text: [
            'Available commands (simulated PiOS shell):',
            '  help                 Show this command list',
            '  ls                   List files in active project',
            '  cat <filename>       Display project file contents',
            '  python3 <file>       Static dry-run preview of a script',
            '  gpio readall         Inspect 3D/2D circuit wires mapped to GPIO',
            '  pinout               Show quick Raspberry Pi 5 header summary',
            '  neofetch             Display board hardware specifications',
            '  uname -a             Show simulated OS identifier',
            '  pwd / whoami / date  Basic shell utilities',
            '  clear                Clear terminal output',
          ].join('\n'),
        });
        break;
      case 'ls':
        lines.push({
          kind: 'out',
          text: project.files.map((f) => f.name).join('    '),
        });
        break;
      case 'pwd':
        lines.push({ kind: 'out', text: `/home/pi/projects/${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` });
        break;
      case 'whoami':
        lines.push({ kind: 'out', text: 'pi' });
        break;
      case 'date':
        lines.push({ kind: 'out', text: new Date().toString() });
        break;
      case 'echo':
        lines.push({ kind: 'out', text: arg });
        break;
      case 'uname':
        lines.push({
          kind: 'out',
          text: 'Linux robovolt-pi5 6.6-preview aarch64 (Simulated Educational Shell)',
        });
        break;
      case 'neofetch':
      case 'sysinfo':
        lines.push({
          kind: 'info',
          text: [
            `  .~~.   .~~.     pi@robovolt`,
            ` ' \\ ' ' / '    -------------------------`,
            `  .~ .~~~..~.     Board: ${board.name}`,
            ` : .~.'~'.~. :    CPU/MCU: ${board.mcu}`,
            `~ (   ) (   ) ~   Clock: ${board.clockSpeed}`,
            `( : '~'.~.'~' : ) Logic: ${board.logicVoltage}`,
            ` ~ .~ (   ) ~. ~  Project: ${project.name}`,
            `  (  : '~' :  )   Wiring: ${project.circuit.components.length} parts / ${project.circuit.wires.length} wires`,
            `   '~ .~~~. ~'    Mode: Simulated Preview UI`,
          ].join('\n'),
        });
        break;
      case 'pinout':
        lines.push({
          kind: 'out',
          text: board.pinMappings.map((p) => `${p.pin.padEnd(26)} ${p.function} — ${p.notes}`).join('\n'),
        });
        break;
      case 'gpio':
        if (wiredPinSummary.wireDescriptions.length === 0) {
          lines.push({ kind: 'out', text: 'No visual wires connected yet. Switch to the Circuit tab to wire components.' });
        } else {
          lines.push({
            kind: 'out',
            text: `Visual Circuit Connections (${wiredPinSummary.wireDescriptions.length}):\n${wiredPinSummary.wireDescriptions.map((l) => `  • ${l}`).join('\n')}`,
          });
        }
        break;
      case 'cat': {
        const target = project.files.find((f) => f.name === arg);
        if (!target) {
          lines.push({ kind: 'warn', text: `cat: ${arg || '<missing>'}: No such file in project` });
        } else {
          lines.push({ kind: 'out', text: target.content.slice(0, 1400) });
        }
        break;
      }
      case 'python':
      case 'python3': {
        const target = project.files.find((f) => f.name === arg) ?? activeFile;
        runPreviewExecution(target ?? null);
        return;
      }
      default:
        lines.push({
          kind: 'warn',
          text: `bash: ${head}: command not available in simulated preview. Type "help".`,
        });
    }
    appendTerm(lines);
  };

  const openWindows = windows.filter((w) => w.open && !w.minimized);
  const topZ = Math.max(0, ...openWindows.map((w) => w.z));

  const renderWindowContent = (id: DesktopAppId) => {
    switch (id) {
      case 'terminal':
        return (
          <div className="flex h-full min-h-0 flex-col bg-[#080d14] font-mono text-xs">
            <div ref={termScrollRef} className="min-h-0 flex-1 overflow-y-auto p-3 space-y-1.5">
              {termLines.map((line) => (
                <pre
                  key={line.id}
                  className={`whitespace-pre-wrap break-words leading-relaxed ${
                    line.kind === 'cmd'
                      ? 'font-semibold text-emerald-300'
                      : line.kind === 'warn'
                        ? 'text-amber-300'
                        : line.kind === 'info'
                          ? 'text-cyan-300'
                          : 'text-[#d8e3ee]'
                  }`}
                >
                  {line.text}
                </pre>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(termInput);
                setTermInput('');
              }}
              className="flex shrink-0 items-center gap-2 border-t border-[#1e2c3d] bg-[#0b121b] px-3 py-2"
            >
              <span className="shrink-0 text-emerald-400">pi@robovolt:~ $</span>
              <input
                type="text"
                data-testid="pi-terminal-input"
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && termHistory.length > 0) {
                    e.preventDefault();
                    const nextIdx = Math.min(historyIdx + 1, termHistory.length - 1);
                    setHistoryIdx(nextIdx);
                    setTermInput(termHistory[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const nextIdx = historyIdx - 1;
                    if (nextIdx < 0) {
                      setHistoryIdx(-1);
                      setTermInput('');
                    } else {
                      setHistoryIdx(nextIdx);
                      setTermInput(termHistory[nextIdx]);
                    }
                  }
                }}
                placeholder="Type help, neofetch, gpio readall..."
                aria-label="Simulated terminal command input"
                className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder-[#52657c] focus:outline-none"
              />
            </form>
          </div>
        );

      case 'editor':
        return (
          <div className="flex h-full min-h-0 flex-col bg-[#0d131c]">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1f2d3e] bg-[#141d28] px-3 py-1.5">
              <div className="flex items-center gap-2 text-xs text-[#cbd5e1]">
                <FileCode2 className="h-3.5 w-3.5 text-cyan-300" />
                <span className="font-mono">{activeFile?.name ?? 'No file'}</span>
              </div>
              <button
                type="button"
                onClick={() => runPreviewExecution(activeFile)}
                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500"
              >
                <Play className="h-3 w-3" />
                <span>Run Preview</span>
              </button>
            </div>
            <textarea
              value={activeFile?.content ?? ''}
              onChange={(e) => activeFile && onChangeFileContent(activeFile.id, e.target.value)}
              spellCheck={false}
              aria-label="Desktop Python and code editor"
              className="min-h-0 flex-1 resize-none bg-[#0a0f16] p-3 font-mono text-xs leading-relaxed text-[#e6edf3] focus:outline-none"
            />
          </div>
        );

      case 'gpio':
        return (
          <div className="flex h-full min-h-0 flex-col overflow-y-auto bg-[#0c121b] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">Raspberry Pi 5 — 40-Pin Header</div>
                <div className="text-[11px] text-[#7f93aa]">
                  3.3V logic only · Highlighted cyan pins match wires in your 3D/2D circuit
                </div>
              </div>
              <button
                type="button"
                onClick={onSwitchToCircuit}
                className="shrink-0 rounded border border-cyan-400/50 bg-cyan-400/12 px-2 py-1 text-[11px] text-cyan-200 hover:bg-cyan-400/20"
              >
                Open 3D Wiring
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              {PI5_HEADER_ROWS.map((row) => (
                <div key={row.leftPin} className="contents">
                  <div
                    className={`flex items-center justify-between rounded border px-2 py-1 ${pinTypeClass(
                      row.leftType,
                      isHeaderPinWired(row.leftName.split(' ')[0])
                    )}`}
                  >
                    <span className="truncate">{row.leftName}</span>
                    <span className="ml-1 opacity-70">{row.leftPin}</span>
                  </div>
                  <div
                    className={`flex items-center justify-between rounded border px-2 py-1 ${pinTypeClass(
                      row.rightType,
                      isHeaderPinWired(row.rightName.split(' ')[0])
                    )}`}
                  >
                    <span className="mr-1 opacity-70">{row.rightPin}</span>
                    <span className="truncate">{row.rightName}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'files':
        return (
          <div className="h-full overflow-y-auto bg-[#0c121b] p-3">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#7f93aa]">
              /home/pi/projects/{project.name}
            </div>
            <div className="space-y-1">
              {project.files.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => {
                    onSelectFile(file.id);
                    openWindow('editor');
                  }}
                  className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-left text-xs transition-colors ${
                    file.id === activeFile?.id
                      ? 'border-cyan-400/50 bg-cyan-400/12 text-cyan-100'
                      : 'border-[#1f2d3e] bg-[#121a25] text-[#cbd5e1] hover:border-[#32465e]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-mono">
                    <FileCode2 className="h-3.5 w-3.5 text-cyan-300" />
                    {file.name}
                  </span>
                  <span className="text-[10px] text-[#7f93aa]">{file.content.split('\n').length} lines</span>
                </button>
              ))}
            </div>
          </div>
        );

      case 'sysinfo':
        return (
          <div className="h-full overflow-y-auto bg-[#0c121b] p-4 text-xs text-[#cbd5e1] space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-950/50 text-emerald-300">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{board.name}</div>
                <div className="text-[11px] text-[#8ea0b5]">{board.mcu}</div>
              </div>
            </div>
            <div className="rounded border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-[11px] text-amber-200">
              Reference specification preview only — RoboVolt does not emulate ARM64 Linux or measure real CPU/RAM usage.
            </div>
            <dl className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded border border-[#1f2d3e] bg-[#121a25] p-2">
                <dt className="text-[#7f93aa]">Clock</dt>
                <dd className="text-white">{board.clockSpeed}</dd>
              </div>
              <div className="rounded border border-[#1f2d3e] bg-[#121a25] p-2">
                <dt className="text-[#7f93aa]">GPIO Logic</dt>
                <dd className="text-white">{board.logicVoltage}</dd>
              </div>
              <div className="rounded border border-[#1f2d3e] bg-[#121a25] p-2">
                <dt className="text-[#7f93aa]">Circuit Parts</dt>
                <dd className="text-white">{project.circuit.components.length} components</dd>
              </div>
              <div className="rounded border border-[#1f2d3e] bg-[#121a25] p-2">
                <dt className="text-[#7f93aa]">Visual Wires</dt>
                <dd className="text-white">{project.circuit.wires.length} connections</dd>
              </div>
            </dl>
          </div>
        );

      case 'docs':
        return (
          <div className="h-full overflow-y-auto bg-[#0c121b] p-4 text-xs text-[#cbd5e1] space-y-3">
            <h3 className="text-sm font-semibold text-white">SBC & GPIO Quick Reference</h3>
            <p className="text-[#8ea0b5] leading-relaxed">{board.frameworkNote}</p>
            <ul className="list-disc space-y-1.5 pl-4 text-[#cbd5e1]">
              {board.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <div className="rounded border border-[#1f2d3e] bg-[#121a25] p-3 font-mono text-[11px] text-cyan-200">
              {`from gpiozero import LED, Button\nled = LED(17)\nbtn = Button(27)\nbtn.when_pressed = led.toggle`}
            </div>
          </div>
        );
    }
  };

  return (
    <section
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#0a1522]"
      data-testid="pi-desktop-workspace"
      aria-label="Simulated computer board desktop interface"
    >
      {/* Top OS Panel Bar */}
      <div className="z-30 flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[#25364a] bg-[#0e1722]/98 px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-6 items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 shrink-0"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>PiOS</span>
          </button>

          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            {windows
              .filter((w) => w.open)
              .map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => (w.minimized ? focusWindow(w.id) : w.z === topZ ? toggleMinimize(w.id) : focusWindow(w.id))}
                  className={`inline-flex h-6 max-w-[160px] items-center truncate rounded border px-2 text-[11px] transition-colors shrink-0 ${
                    !w.minimized && w.z === topZ
                      ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-100'
                      : 'border-[#223142] bg-[#141f2c] text-[#8ea0b5] hover:text-white'
                  }`}
                >
                  {w.id === 'terminal'
                    ? 'Terminal'
                    : w.id === 'editor'
                      ? 'Python IDE'
                      : w.id === 'gpio'
                        ? 'GPIO'
                        : w.id === 'files'
                          ? 'Files'
                          : w.id === 'sysinfo'
                            ? 'System'
                            : 'Docs'}
                </button>
              ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden rounded border border-amber-500/35 bg-amber-950/35 px-1.5 py-0.5 text-[10px] font-medium text-amber-200 md:inline">
            Simulated Preview OS
          </span>
          <button
            type="button"
            onClick={() => openWindow('gpio')}
            className="inline-flex h-6 items-center gap-1 rounded border border-[#243548] bg-[#14202e] px-2 font-mono text-[10px] text-cyan-200 hover:border-cyan-400/50"
          >
            <Grid className="h-3 w-3" />
            <span>{project.circuit.wires.length} wires</span>
          </button>
          <span className="font-mono text-[11px] text-[#cbd5e1]">{nowClock}</span>
        </div>
      </div>

      {/* App Launcher Menu */}
      {menuOpen && (
        <div className="absolute left-2.5 top-10 z-40 w-52 rounded-lg border border-[#2b3f56] bg-[#0f1823] p-1.5 shadow-2xl">
          {(
            [
              { id: 'terminal', label: 'Terminal (bash)', icon: Terminal },
              { id: 'editor', label: 'Python IDE', icon: FileCode2 },
              { id: 'gpio', label: '40-Pin GPIO Inspector', icon: Grid },
              { id: 'files', label: 'File Manager', icon: FolderOpen },
              { id: 'sysinfo', label: 'System Information', icon: Cpu },
              { id: 'docs', label: 'GPIO & OS Reference', icon: BookOpen },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openWindow(item.id)}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-[#d8e3ee] hover:bg-cyan-400/15 hover:text-white"
              >
                <Icon className="h-3.5 w-3.5 text-cyan-300" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Desktop Wallpaper Canvas */}
      <div
        className="relative flex min-h-0 flex-1 overflow-hidden p-3"
        style={{
          background:
            'radial-gradient(circle at 70% 25%, rgba(16, 185, 129, 0.14), transparent 46%), radial-gradient(circle at 20% 80%, rgba(14, 165, 233, 0.18), transparent 48%), linear-gradient(135deg, #09131e 0%, #0d1d2f 55%, #09141f 100%)',
        }}
        onClick={() => menuOpen && setMenuOpen(false)}
      >
        {/* Left Desktop Shortcut Icons */}
        <div className="hidden w-24 shrink-0 flex-col gap-3 pr-2 sm:flex">
          {(
            [
              { id: 'terminal', label: 'Terminal', icon: Terminal, tone: 'text-emerald-300' },
              { id: 'editor', label: 'Python IDE', icon: FileCode2, tone: 'text-cyan-300' },
              { id: 'gpio', label: 'GPIO Map', icon: Grid, tone: 'text-amber-300' },
              { id: 'files', label: 'Files', icon: FolderOpen, tone: 'text-sky-300' },
              { id: 'sysinfo', label: 'System', icon: Cpu, tone: 'text-purple-300' },
              { id: 'docs', label: 'Docs', icon: BookOpen, tone: 'text-slate-300' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openWindow(item.id)}
                className="flex flex-col items-center gap-1 rounded-lg border border-transparent p-2 text-center transition-colors hover:border-[#2c435a] hover:bg-white/5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a3f54] bg-[#0f1a28]/90 shadow">
                  <Icon className={`h-5 w-5 ${item.tone}`} />
                </div>
                <span className="text-[11px] font-medium text-[#d8e3ee]">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tiled / Layered Responsive Desktop Windows Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto pr-0.5 auto-rows-[minmax(256px,1fr)] lg:grid-cols-2">
          {openWindows.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center gap-2 text-center text-[#8ea0b5]">
              <Monitor className="h-10 w-10 text-emerald-400/50" />
              <p className="text-sm font-medium text-[#cbd5e1]">All windows closed</p>
              <p className="text-xs">Click an icon on the left or open PiOS menu to launch Terminal, Python IDE, or GPIO Inspector.</p>
            </div>
          ) : (
            openWindows
              .sort((a, b) => a.z - b.z)
              .map((win) => (
                <div
                  key={win.id}
                  onMouseDown={() => focusWindow(win.id)}
                  className={`flex min-h-[240px] flex-col overflow-hidden rounded-lg border shadow-2xl ${
                    win.z === topZ ? 'border-cyan-400/50' : 'border-[#263649]'
                  }`}
                >
                  <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#203042] bg-[#14202e] px-2.5">
                    <span className="truncate text-xs font-medium text-[#e6edf3]">{win.title}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMinimize(win.id);
                        }}
                        aria-label={`Minimize ${win.title}`}
                        className="rounded p-1 text-[#8ea0b5] hover:bg-[#223244] hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeWindow(win.id);
                        }}
                        aria-label={`Close ${win.title}`}
                        className="rounded p-1 text-[#8ea0b5] hover:bg-red-900/60 hover:text-red-200"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 overflow-hidden">{renderWindowContent(win.id)}</div>
                </div>
              ))
          )}
        </div>
      </div>
    </section>
  );
}
