import { useEffect, useRef, useState } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  dropCursor,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, openSearchPanel, highlightSelectionMatches } from '@codemirror/search';
import { syntaxHighlighting, HighlightStyle, indentOnInput, bracketMatching, foldGutter } from '@codemirror/language';
import { cpp } from '@codemirror/lang-cpp';
import { tags as t } from '@lezer/highlight';
import { Check, Copy, Download, Save, Search, FileCode2 } from 'lucide-react';
import { BOARDS, TEMPLATE_ORDER } from '../data/boards';
import type { BoardId, EditorPreferences, ProjectFile, TemplateId } from '../types';

const circuitHighlightStyle = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword], color: '#38bdf8', fontWeight: '500' },
  { tag: [t.typeName, t.standard(t.typeName), t.className], color: '#67e8f9' },
  { tag: [t.string, t.special(t.string), t.character], color: '#86efac' },
  { tag: [t.number, t.bool, t.null, t.atom], color: '#fbbf24' },
  { tag: [t.function(t.variableName), t.labelName], color: '#c4b5fd' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: '#64748b', fontStyle: 'italic' },
  { tag: [t.processingInstruction, t.meta, t.macroName], color: '#f472b6' },
  { tag: [t.operator, t.punctuation], color: '#94a3b8' },
  { tag: t.variableName, color: '#e6edf3' },
]);

function buildEditorTheme(fontSize: number) {
  return EditorView.theme(
    {
      '&': {
        height: '100%',
        backgroundColor: '#0d1117',
        color: '#e6edf3',
        fontSize: `${fontSize}px`,
        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      },
      '.cm-scroller': {
        overflow: 'auto',
        lineHeight: '1.6',
        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      },
      '.cm-content': {
        padding: '14px 0',
        caretColor: '#22d3ee',
      },
      '.cm-gutters': {
        backgroundColor: '#0f141c',
        color: '#5b6a7e',
        borderRight: '1px solid #1e2734',
        minWidth: '48px',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#161e29',
        color: '#cbd5e1',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(34, 211, 238, 0.05)',
      },
      '&.cm-focused .cm-cursor': {
        borderLeftColor: '#22d3ee',
        borderLeftWidth: '2px',
      },
      '&.cm-focused .cm-selectionBackground, ::selection': {
        backgroundColor: 'rgba(34, 211, 238, 0.22)',
      },
      '.cm-selectionBackground': {
        backgroundColor: 'rgba(34, 211, 238, 0.14)',
      },
      '.cm-matchingBracket': {
        backgroundColor: 'rgba(34, 211, 238, 0.2)',
        outline: '1px solid rgba(34, 211, 238, 0.5)',
      },
      '.cm-searchMatch': {
        backgroundColor: 'rgba(251, 191, 36, 0.24)',
        outline: '1px solid rgba(251, 191, 36, 0.5)',
      },
      '.cm-panels': {
        backgroundColor: '#131922',
        color: '#e6edf3',
        borderBottom: '1px solid #273242',
      },
      '.cm-panels input, .cm-panels button': {
        backgroundColor: '#0d1117',
        color: '#e6edf3',
        border: '1px solid #273242',
        borderRadius: '4px',
        padding: '2px 8px',
        fontSize: '12px',
      },
      '.cm-panels button:hover': {
        borderColor: '#22d3ee',
      },
      '.cm-tooltip': {
        backgroundColor: '#131922',
        border: '1px solid #273242',
        color: '#e6edf3',
      },
    },
    { dark: true }
  );
}

interface CodeEditorPaneProps {
  file: ProjectFile | undefined;
  boardId: BoardId;
  preferences: EditorPreferences;
  isDirty: boolean;
  onChangeContent: (fileId: string, newContent: string) => void;
  onSaveProject: () => void;
  onDownloadFile: (file: ProjectFile) => void;
  onApplyTemplate: (templateId: TemplateId) => void;
  onNotify: (message: string, level?: 'info' | 'warning' | 'action') => void;
}

export function CodeEditorPane({
  file,
  boardId,
  preferences,
  isDirty,
  onChangeContent,
  onSaveProject,
  onDownloadFile,
  onApplyTemplate,
  onNotify,
}: CodeEditorPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const activeFileIdRef = useRef<string | undefined>(file?.id);
  const onChangeRef = useRef(onChangeContent);
  const onSaveRef = useRef(onSaveProject);
  const themeCompartmentRef = useRef(new Compartment());
  const wrapCompartmentRef = useRef(new Compartment());
  const tabCompartmentRef = useRef(new Compartment());
  const [copied, setCopied] = useState(false);

  onChangeRef.current = onChangeContent;
  onSaveRef.current = onSaveProject;
  activeFileIdRef.current = file?.id;

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: file?.content ?? '',
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        foldGutter(),
        history(),
        drawSelection(),
        dropCursor(),
        indentOnInput(),
        bracketMatching(),
        highlightSelectionMatches(),
        cpp(),
        syntaxHighlighting(circuitHighlightStyle),
        themeCompartmentRef.current.of(buildEditorTheme(preferences.fontSize)),
        wrapCompartmentRef.current.of(preferences.wordWrap ? EditorView.lineWrapping : []),
        tabCompartmentRef.current.of(EditorState.tabSize.of(preferences.tabSize)),
        keymap.of([
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab,
          {
            key: 'Mod-s',
            run: () => {
              onSaveRef.current();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && activeFileIdRef.current) {
            onChangeRef.current(activeFileIdRef.current, update.state.doc.toString());
          }
        }),
        EditorView.contentAttributes.of({
          'aria-label': 'Embedded C/C++ code editor',
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount CodeMirror once; sync file switches and preferences via transactions below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync editor document when active file changes or external template replaces content
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const nextDoc = file?.content ?? '';
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== nextDoc) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: nextDoc },
      });
    }
  }, [file?.id, file?.content]);

  // Reconfigure dynamic editor preferences
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        themeCompartmentRef.current.reconfigure(buildEditorTheme(preferences.fontSize)),
        wrapCompartmentRef.current.reconfigure(preferences.wordWrap ? EditorView.lineWrapping : []),
        tabCompartmentRef.current.reconfigure(EditorState.tabSize.of(preferences.tabSize)),
      ],
    });
  }, [preferences.fontSize, preferences.wordWrap, preferences.tabSize]);

  const handleCopy = async () => {
    if (!file) return;
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      onNotify(`Copied ${file.name} to clipboard.`, 'info');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access was denied by your browser.', 'warning');
    }
  };

  const handleOpenSearch = () => {
    if (viewRef.current) {
      openSearchPanel(viewRef.current);
      viewRef.current.focus();
    }
  };

  const board = BOARDS[boardId];

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-[#0d1117]"
      aria-label="Code editor workspace"
    >
      {/* Editor toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[#273242] bg-[#131922] px-3">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
          <span className="truncate font-mono font-medium text-[#e6edf3]">
            {file?.name ?? 'No file selected'}
          </span>
          {isDirty && (
            <>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-amber-300">Unsaved</span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <label htmlFor="editor-template-select" className="sr-only">
            Load starter template
          </label>
          <select
            id="editor-template-select"
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value as TemplateId | '';
              if (val) {
                onApplyTemplate(val);
                e.target.value = '';
              }
            }}
            aria-label="Insert starter template"
            className="h-7 max-w-[132px] rounded border border-[#273242] bg-[#0d1117] px-2 text-xs text-[#cbd5e1] transition-colors hover:border-[#3b4a60] focus:border-cyan-400 focus:outline-none"
          >
            <option value="">Template...</option>
            {TEMPLATE_ORDER.map((tplId) => (
              <option key={tplId} value={tplId}>
                {board.templates[tplId].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleOpenSearch}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#273242] bg-[#18202c] text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white shrink-0"
            title="Search in code (Ctrl/Cmd+F)"
            aria-label="Search in code"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!file}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#273242] bg-[#18202c] text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white disabled:opacity-40 shrink-0"
            title={copied ? 'Copied!' : 'Copy source code'}
            aria-label="Copy source code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#273242] bg-[#18202c] text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white shrink-0"
            title="Save project locally"
            aria-label="Save project locally"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => file && onDownloadFile(file)}
            disabled={!file}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#273242] bg-[#18202c] px-2 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
            title="Download active source file"
            aria-label="Download active source file"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Export</span>
          </button>
        </div>
      </div>

      {/* CodeMirror surface */}
      {file ? (
        <div
          ref={containerRef}
          data-testid="codemirror-editor"
          className="min-h-0 flex-1 overflow-hidden"
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-[#93a1b5]">
          <p>Select a file in the project explorer or create a new source file to start editing.</p>
        </div>
      )}

      {/* Honest footer note */}
      <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-t border-[#1e2734] bg-[#0f141c] px-3 text-[11px] text-[#7f90a6]">
        <span className="truncate">
          {board.shortName} · Compile &amp; upload externally (Arduino IDE / PlatformIO)
        </span>
        <span className="shrink-0 font-mono tabular-nums text-[#93a1b5]">
          {file ? `${file.content.split('\n').length} ln` : '0 ln'}
        </span>
      </div>
    </section>
  );
}
