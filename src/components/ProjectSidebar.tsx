import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  FilePlus2,
  FileText,
  Trash2,
} from 'lucide-react';
import { BOARD_ORDER, BOARDS } from '../data/boards';
import type { BoardId, CircuitProject, ProjectFile } from '../types';

interface ProjectSidebarProps {
  project: CircuitProject;
  onSelectFile: (fileId: string) => void;
  onAddFile: (name: string) => void;
  onDeleteFile: (fileId: string) => void;
  onChangeBoard: (boardId: BoardId) => void;
}

export function ProjectSidebar({
  project,
  onSelectFile,
  onAddFile,
  onDeleteFile,
  onChangeBoard,
}: ProjectSidebarProps) {
  const [newFileName, setNewFileName] = useState('');
  const [addingFile, setAddingFile] = useState(false);
  const [pinsExpanded, setPinsExpanded] = useState(true);

  const board = BOARDS[project.boardId];

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFileName.trim();
    if (!cleaned) return;
    onAddFile(cleaned);
    setNewFileName('');
    setAddingFile(false);
  };

  const renderFileIcon = (file: ProjectFile) => {
    if (file.language === 'md' || file.language === 'txt') {
      return <FileText className="h-3.5 w-3.5 shrink-0 text-[#93a1b5]" aria-hidden="true" />;
    }
    return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />;
  };

  return (
    <aside
      className="flex h-full min-h-0 w-full flex-col overflow-y-auto border-r border-[#273242] bg-[#131922]"
      aria-label="Project explorer and board reference"
    >
      {/* Board Selector */}
      <div className="border-b border-[#1e2734] p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e6edf3]">
          <Cpu className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>Target Board</span>
        </div>
        <label htmlFor="sidebar-board-select" className="sr-only">
          Select target board
        </label>
        <select
          id="sidebar-board-select"
          value={project.boardId}
          onChange={(e) => onChangeBoard(e.target.value as BoardId)}
          className="w-full rounded border border-[#273242] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#e6edf3] focus:border-cyan-400 focus:outline-none"
        >
          {BOARD_ORDER.map((id) => (
            <option key={id} value={id}>
              {BOARDS[id].name} ({BOARDS[id].logicVoltage.split(' ')[0]})
            </option>
          ))}
        </select>
        <p className="text-[11px] leading-snug text-[#93a1b5]">
          {board.mcu} · {board.logicVoltage}
        </p>
      </div>

      {/* Project Files */}
      <div className="border-b border-[#1e2734] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#e6edf3]">Project Files</span>
          <button
            type="button"
            onClick={() => setAddingFile((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#93a1b5] transition-colors hover:bg-[#1f2937] hover:text-white"
            aria-label="Add new file"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>

        {addingFile && (
          <form onSubmit={handleCreateFile} className="flex items-center gap-1.5">
            <label htmlFor="new-file-input" className="sr-only">
              New file name
            </label>
            <input
              id="new-file-input"
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="sensors.h"
              autoFocus
              className="min-w-0 flex-1 rounded border border-[#273242] bg-[#0d1117] px-2 py-1 text-xs font-mono text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-cyan-400 px-2 py-1 text-[11px] font-semibold text-[#06131a] hover:bg-cyan-300"
            >
              Add
            </button>
          </form>
        )}

        <ul className="space-y-0.5" role="list">
          {project.files.map((file) => {
            const isActive = file.id === project.activeFileId;
            return (
              <li key={file.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectFile(file.id)}
                  className={`flex min-w-0 flex-1 items-center gap-2 rounded px-2 py-1.5 text-left text-xs font-mono transition-colors ${
                    isActive
                      ? 'bg-cyan-400/12 text-cyan-200'
                      : 'text-[#cbd5e1] hover:bg-[#1a2330] hover:text-white'
                  }`}
                >
                  {renderFileIcon(file)}
                  <span className="truncate">{file.name}</span>
                </button>
                {project.files.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteFile(file.id)}
                    className="rounded p-1 text-[#68778c] opacity-0 transition-opacity hover:text-red-300 focus:opacity-100 group-hover:opacity-100"
                    aria-label={`Delete file ${file.name}`}
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Board Assumptions & Pin Mappings */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={() => setPinsExpanded((prev) => !prev)}
          aria-expanded={pinsExpanded}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#e6edf3]"
        >
          <span>Pin Reference</span>
          {pinsExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-[#93a1b5]" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[#93a1b5]" aria-hidden="true" />
          )}
        </button>

        {pinsExpanded && (
          <div className="space-y-3">
            <ul className="divide-y divide-[#1e2734] text-[11px]">
              {board.pinMappings.map((pm) => (
                <li key={pm.pin} className="py-1.5 space-y-0.5">
                  <div className="font-mono font-medium text-cyan-300">{pm.pin}</div>
                  <div className="text-[#cbd5e1]">{pm.function}</div>
                  <p className="text-[#7f90a6]">{pm.notes}</p>
                </li>
              ))}
            </ul>

            <div className="rounded border border-[#273242] bg-[#0d1117] p-2.5 text-[11px] leading-relaxed text-[#93a1b5]">
              <p className="mb-1 font-medium text-[#cbd5e1]">Board assumptions</p>
              <ul className="list-disc space-y-1 pl-4">
                {board.assumptions.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
