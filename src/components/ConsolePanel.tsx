import { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, Trash2 } from 'lucide-react';
import { buildCircuitSummary } from '../lib/circuitLogic';
import type { CircuitState, ConsoleEntry } from '../types';

type ConsoleTab = 'output' | 'netlist' | 'serial';

interface ConsolePanelProps {
  entries: ConsoleEntry[];
  circuit: CircuitState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClearEntries: () => void;
}

export function ConsolePanel({
  entries,
  circuit,
  collapsed,
  onToggleCollapse,
  onClearEntries,
}: ConsolePanelProps) {
  const [activeTab, setActiveTab] = useState<ConsoleTab>('output');

  const netlistText = buildCircuitSummary(circuit.components, circuit.wires);

  return (
    <section
      className="flex flex-col border-t border-[#273242] bg-[#0f141c]"
      aria-label="Console and serial monitor"
    >
      {/* Header / tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1e2734] px-3 py-1.5">
        <div className="flex items-center gap-1" role="tablist" aria-label="Console panels">
          <Terminal className="mr-1.5 h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          {(
            [
              { id: 'output', label: `Output (${entries.length})` },
              { id: 'netlist', label: `Netlist (${circuit.wires.length})` },
              { id: 'serial', label: 'Serial Monitor' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (collapsed) onToggleCollapse();
              }}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id && !collapsed
                  ? 'bg-[#1b2432] text-white'
                  : 'text-[#93a1b5] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {!collapsed && activeTab === 'output' && (
            <button
              type="button"
              onClick={onClearEntries}
              className="rounded p-1 text-[#7f90a6] transition-colors hover:bg-[#1b2432] hover:text-white"
              aria-label="Clear console output"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded p-1 text-[#7f90a6] transition-colors hover:bg-[#1b2432] hover:text-white"
            aria-label={collapsed ? 'Expand console panel' : 'Collapse console panel'}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="h-36 overflow-y-auto px-3 py-2 font-mono text-xs">
          {activeTab === 'output' &&
            (entries.length === 0 ? (
              <p className="text-[#68778c]">No workspace events logged yet.</p>
            ) : (
              <ul className="space-y-1">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2.5 leading-snug">
                    <span className="shrink-0 tabular-nums text-[#68778c]">{entry.timestamp}</span>
                    <span
                      className={`shrink-0 ${
                        entry.level === 'error'
                          ? 'text-red-400'
                          : entry.level === 'warning'
                            ? 'text-amber-300'
                            : entry.level === 'action'
                              ? 'text-cyan-400'
                              : 'text-[#93a1b5]'
                      }`}
                    >
                      [{entry.source}]
                    </span>
                    <span className="text-[#e6edf3]">{entry.message}</span>
                  </li>
                ))}
              </ul>
            ))}

          {activeTab === 'netlist' && (
            <pre className="whitespace-pre-wrap leading-relaxed text-[#cbd5e1]">{netlistText}</pre>
          )}

          {activeTab === 'serial' && (
            <div className="space-y-2 text-[#93a1b5]">
              <p className="text-[#cbd5e1]">Hardware Serial Monitor is offline in v1.</p>
              <p className="leading-relaxed">
                RoboVolt does not include WebSerial flashing, compilation, or simulated serial output. After
                downloading your source files and uploading via Arduino IDE, PlatformIO, or the Pico SDK, open that
                tool&apos;s Serial Monitor (9600 baud for Arduino Uno starters, 115200 baud for ESP32 / Pico starters).
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
