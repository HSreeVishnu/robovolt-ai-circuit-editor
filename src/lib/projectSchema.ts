import { BOARDS, createReadmeForBoard } from '../data/boards';
import type { BoardId, CircuitComponent, CircuitProject, ProjectFile, TemplateId, WireConnection } from '../types';
import { COMPONENT_MAP } from './circuitLogic';

export const STORAGE_KEY = 'circuitai_studio_projects_v1';
export const ACTIVE_PROJECT_KEY = 'circuitai_studio_active_project_v1';
export const PREFERENCES_KEY = 'circuitai_studio_prefs_v1';
export const TOUR_SEEN_KEY = 'circuitai_studio_tour_seen_v1';

const VALID_BOARDS = new Set<BoardId>(['arduino-uno', 'esp32', 'rpi-pico', 'raspberry-pi-5']);
const VALID_LANGUAGES = new Set<ProjectFile['language']>(['cpp', 'h', 'py', 'md', 'txt']);

export function createStarterCircuit(boardId: BoardId, templateId: TemplateId): {
  components: CircuitComponent[];
  wires: WireConnection[];
} {
  const boardKind = boardId;
  const boardDef = COMPONENT_MAP[boardKind];
  const boardIdComp = `comp-${boardId}-1`;

  if (boardId === 'raspberry-pi-5') {
    if (templateId === 'button-input') {
      return {
        components: [
          { id: boardIdComp, kind: 'raspberry-pi-5', label: 'RPI5', x: 80, y: 120 },
          { id: 'comp-sw-1', kind: 'push-button', label: 'SW1', x: 380, y: 180 },
          { id: 'comp-r-1', kind: 'resistor', label: 'R1', x: 380, y: 80 },
          { id: 'comp-led-1', kind: 'led-cyan', label: 'LED1', x: 540, y: 72 },
          { id: 'comp-bb-1', kind: 'breadboard', label: 'BB1', x: 180, y: 326 },
        ],
        wires: [
          { id: 'w-1', fromComponentId: boardIdComp, fromPinId: 'GPIO17', toComponentId: 'comp-r-1', toPinId: 'P1', color: '#22d3ee' },
          { id: 'w-2', fromComponentId: 'comp-r-1', fromPinId: 'P2', toComponentId: 'comp-led-1', toPinId: 'A', color: '#22d3ee' },
          { id: 'w-3', fromComponentId: 'comp-led-1', fromPinId: 'K', toComponentId: boardIdComp, toPinId: 'GND_T', color: '#94a3b8' },
          { id: 'w-4', fromComponentId: boardIdComp, fromPinId: 'GPIO27', toComponentId: 'comp-sw-1', toPinId: 'SIG', color: '#34d399' },
          { id: 'w-5', fromComponentId: 'comp-sw-1', fromPinId: 'GND', toComponentId: boardIdComp, toPinId: 'GND_L', color: '#94a3b8' },
        ],
      };
    }
    return {
      components: [
        { id: boardIdComp, kind: 'raspberry-pi-5', label: 'RPI5', x: 112, y: 112 },
        { id: 'comp-oled-1', kind: 'oled-display', label: 'OLED1', x: 420, y: 136 },
        { id: 'comp-led-1', kind: 'led-green', label: 'LED1', x: 36, y: 344 },
        { id: 'comp-bb-1', kind: 'breadboard', label: 'BB1', x: 204, y: 326 },
      ],
      wires: [
        { id: 'w-1', fromComponentId: boardIdComp, fromPinId: '3V3', toComponentId: 'comp-oled-1', toPinId: 'VCC', color: '#f87171' },
        { id: 'w-2', fromComponentId: boardIdComp, fromPinId: 'GND_T', toComponentId: 'comp-oled-1', toPinId: 'GND', color: '#94a3b8' },
        { id: 'w-3', fromComponentId: boardIdComp, fromPinId: 'GPIO2', toComponentId: 'comp-oled-1', toPinId: 'SDA', color: '#22d3ee' },
        { id: 'w-4', fromComponentId: boardIdComp, fromPinId: 'GPIO3', toComponentId: 'comp-oled-1', toPinId: 'SCL', color: '#fbbf24' },
        { id: 'w-5', fromComponentId: boardIdComp, fromPinId: 'GPIO17', toComponentId: 'comp-led-1', toPinId: 'A', color: '#34d399' },
      ],
    };
  }

  if (templateId === 'button-input') {
    const btnPin = boardId === 'arduino-uno' ? 'D2' : boardId === 'esp32' ? 'GPIO4' : 'GP14';
    const ledPin = boardId === 'arduino-uno' ? 'D13' : boardId === 'esp32' ? 'GPIO2' : 'GP15';
    return {
      components: [
        { id: boardIdComp, kind: boardKind, label: boardDef.defaultLabel, x: 60, y: 120 },
        { id: 'comp-sw-1', kind: 'push-button', label: 'SW1', x: 340, y: 200 },
        { id: 'comp-r-1', kind: 'resistor', label: 'R1', x: 340, y: 96 },
        { id: 'comp-led-1', kind: 'led-cyan', label: 'LED1', x: 520, y: 86 },
      ],
      wires: [
        { id: 'w-1', fromComponentId: boardIdComp, fromPinId: ledPin, toComponentId: 'comp-r-1', toPinId: 'P1', color: '#22d3ee' },
        { id: 'w-2', fromComponentId: 'comp-r-1', fromPinId: 'P2', toComponentId: 'comp-led-1', toPinId: 'A', color: '#22d3ee' },
        { id: 'w-3', fromComponentId: 'comp-led-1', fromPinId: 'K', toComponentId: boardIdComp, toPinId: boardId === 'arduino-uno' ? 'GND2' : 'GND_R', color: '#94a3b8' },
        { id: 'w-4', fromComponentId: boardIdComp, fromPinId: btnPin, toComponentId: 'comp-sw-1', toPinId: 'SIG', color: '#34d399' },
        { id: 'w-5', fromComponentId: 'comp-sw-1', fromPinId: 'GND', toComponentId: boardIdComp, toPinId: boardId === 'arduino-uno' ? 'GND2' : 'GND_R', color: '#94a3b8' },
      ],
    };
  }

  if (templateId === 'sensor-reading') {
    const pwrPin = boardId === 'arduino-uno' ? '5V' : '3V3';
    const adcPin = boardId === 'arduino-uno' ? 'A0' : boardId === 'esp32' ? 'GPIO34' : 'GP26';
    const gndLeft = boardId === 'arduino-uno' ? 'GND1' : 'GND_L';
    return {
      components: [
        { id: boardIdComp, kind: boardKind, label: boardDef.defaultLabel, x: 260, y: 120 },
        { id: 'comp-pot-1', kind: 'potentiometer', label: 'POT1', x: 60, y: 100 },
        { id: 'comp-bb-1', kind: 'breadboard', label: 'BB1', x: 140, y: 340 },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'comp-pot-1', fromPinId: 'VCC', toComponentId: boardIdComp, toPinId: pwrPin, color: '#f87171' },
        { id: 'w-2', fromComponentId: 'comp-pot-1', fromPinId: 'WIPER', toComponentId: boardIdComp, toPinId: adcPin, color: '#fbbf24' },
        { id: 'w-3', fromComponentId: 'comp-pot-1', fromPinId: 'GND', toComponentId: boardIdComp, toPinId: gndLeft, color: '#94a3b8' },
      ],
    };
  }

  // Default: LED Blink
  const ledPin = boardId === 'arduino-uno' ? 'D13' : boardId === 'esp32' ? 'GPIO2' : 'GP15';
  const gndPin = boardId === 'arduino-uno' ? 'GND2' : 'GND_R';
  return {
    components: [
      { id: boardIdComp, kind: boardKind, label: boardDef.defaultLabel, x: 80, y: 120 },
      { id: 'comp-r-1', kind: 'resistor', label: 'R1', x: 340, y: 120 },
      { id: 'comp-led-1', kind: 'led-red', label: 'LED1', x: 520, y: 112 },
      { id: 'comp-bb-1', kind: 'breadboard', label: 'BB1', x: 180, y: 320 },
    ],
    wires: [
      { id: 'w-1', fromComponentId: boardIdComp, fromPinId: ledPin, toComponentId: 'comp-r-1', toPinId: 'P1', color: '#22d3ee' },
      { id: 'w-2', fromComponentId: 'comp-r-1', fromPinId: 'P2', toComponentId: 'comp-led-1', toPinId: 'A', color: '#22d3ee' },
      { id: 'w-3', fromComponentId: 'comp-led-1', fromPinId: 'K', toComponentId: boardIdComp, toPinId: gndPin, color: '#94a3b8' },
    ],
  };
}

export function createProject(params: {
  name: string;
  description?: string;
  boardId: BoardId;
  templateId: TemplateId;
  isSample?: boolean;
  id?: string;
}): CircuitProject {
  const board = BOARDS[params.boardId];
  const tpl = board.templates[params.templateId];
  const now = new Date().toISOString();
  const mainFileId = `file-main-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const readmeFileId = `file-readme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    schemaVersion: 1,
    id: params.id ?? `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: params.name.trim() || `${board.name} ${tpl.label}`,
    description: params.description?.trim() || `${tpl.description} (${board.logicVoltage})`,
    boardId: params.boardId,
    files: [
      {
        id: mainFileId,
        name: tpl.fileName,
        language: tpl.fileName.endsWith('.py') ? 'py' : 'cpp',
        content: tpl.code,
        updatedAt: now,
      },
      {
        id: readmeFileId,
        name: 'README.md',
        language: 'md',
        content: createReadmeForBoard(params.boardId, params.name.trim() || `${board.name} ${tpl.label}`),
        updatedAt: now,
      },
    ],
    activeFileId: mainFileId,
    circuit: createStarterCircuit(params.boardId, params.templateId),
    createdAt: now,
    updatedAt: now,
    isSample: params.isSample,
  };
}

export function createSampleProjects(): CircuitProject[] {
  return [
    createProject({
      id: 'sample-uno-blink',
      name: 'Uno Status LED Blink',
      description: 'Beginner 5V starter blinking an external red LED through a 220Ω resistor on D13.',
      boardId: 'arduino-uno',
      templateId: 'led-blink',
      isSample: true,
    }),
    createProject({
      id: 'sample-esp32-button',
      name: 'ESP32 Button Toggle',
      description: 'Debounced active-LOW push button on GPIO4 toggling an indicator LED on GPIO2.',
      boardId: 'esp32',
      templateId: 'button-input',
      isSample: true,
    }),
    createProject({
      id: 'sample-pico-sensor',
      name: 'Pico Analog Sensor Read',
      description: '12-bit ADC0 voltage reading from a potentiometer on GP26 (3.3V logic).',
      boardId: 'rpi-pico',
      templateId: 'sensor-reading',
      isSample: true,
    }),
    createProject({
      id: 'sample-pi5-desktop',
      name: 'Pi 5 Desktop & I2C OLED',
      description: 'Linux SBC with 40-pin GPIO, OLED display, white breadboard, and interactive simulated Desktop UI.',
      boardId: 'raspberry-pi-5',
      templateId: 'led-blink',
      isSample: true,
    }),
  ];
}

export function serializeProjectForExport(project: CircuitProject): string {
  const payload: CircuitProject = {
    ...project,
    schemaVersion: 1,
    isSample: false,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateAndParseProjectJson(rawJson: string): {
  ok: boolean;
  project?: CircuitProject;
  error?: string;
} {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: 'Project JSON file is empty.' };
  }
  if (rawJson.length > 2 * 1024 * 1024) {
    return { ok: false, error: 'Project JSON exceeds the 2MB import limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Project JSON must be an object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { ok: false, error: 'Project JSON is missing a valid "name" string.' };
  }
  if (typeof obj.boardId !== 'string' || !VALID_BOARDS.has(obj.boardId as BoardId)) {
    return { ok: false, error: 'Project JSON has an unsupported "boardId" (use arduino-uno, esp32, rpi-pico, or raspberry-pi-5).' };
  }
  if (!Array.isArray(obj.files) || obj.files.length === 0) {
    return { ok: false, error: 'Project JSON must contain a non-empty "files" array.' };
  }

  const files: ProjectFile[] = [];
  for (const rawFile of obj.files.slice(0, 50)) {
    if (!rawFile || typeof rawFile !== 'object') {
      return { ok: false, error: 'Invalid file entry in project JSON.' };
    }
    const f = rawFile as Record<string, unknown>;
    if (typeof f.name !== 'string' || !f.name.trim() || typeof f.content !== 'string') {
      return { ok: false, error: 'Every file entry must include string "name" and "content" fields.' };
    }
    const lang = VALID_LANGUAGES.has(f.language as ProjectFile['language'])
      ? (f.language as ProjectFile['language'])
      : 'cpp';
    files.push({
      id: typeof f.id === 'string' && f.id.trim() ? f.id.trim() : `file-${files.length + 1}`,
      name: f.name.trim().slice(0, 80),
      language: lang,
      content: f.content.slice(0, 200_000),
      updatedAt: typeof f.updatedAt === 'string' ? f.updatedAt : new Date().toISOString(),
    });
  }

  const rawCircuit = (obj.circuit ?? {}) as Record<string, unknown>;
  const components: CircuitComponent[] = [];
  if (Array.isArray(rawCircuit.components)) {
    for (const rawComp of rawCircuit.components.slice(0, 100)) {
      if (!rawComp || typeof rawComp !== 'object') continue;
      const c = rawComp as Record<string, unknown>;
      if (typeof c.id !== 'string' || typeof c.kind !== 'string' || !(c.kind in COMPONENT_MAP)) continue;
      if (typeof c.x !== 'number' || typeof c.y !== 'number' || !Number.isFinite(c.x) || !Number.isFinite(c.y)) {
        continue;
      }
      components.push({
        id: c.id,
        kind: c.kind as CircuitComponent['kind'],
        label: typeof c.label === 'string' && c.label.trim() ? c.label.trim().slice(0, 24) : COMPONENT_MAP[c.kind as CircuitComponent['kind']].defaultLabel,
        x: Math.max(0, Math.min(2000, Math.round(c.x))),
        y: Math.max(0, Math.min(1600, Math.round(c.y))),
        note: typeof c.note === 'string' ? c.note.slice(0, 200) : undefined,
      });
    }
  }

  const validCompIds = new Set(components.map((c) => c.id));
  const wires: WireConnection[] = [];
  if (Array.isArray(rawCircuit.wires)) {
    for (const rawWire of rawCircuit.wires.slice(0, 200)) {
      if (!rawWire || typeof rawWire !== 'object') continue;
      const w = rawWire as Record<string, unknown>;
      if (
        typeof w.id !== 'string' ||
        typeof w.fromComponentId !== 'string' ||
        typeof w.toComponentId !== 'string' ||
        typeof w.fromPinId !== 'string' ||
        typeof w.toPinId !== 'string'
      ) {
        continue;
      }
      if (!validCompIds.has(w.fromComponentId) || !validCompIds.has(w.toComponentId)) continue;
      wires.push({
        id: w.id,
        fromComponentId: w.fromComponentId,
        fromPinId: w.fromPinId,
        toComponentId: w.toComponentId,
        toPinId: w.toPinId,
        color: typeof w.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(w.color) ? w.color : '#22d3ee',
      });
    }
  }

  const activeFileId =
    typeof obj.activeFileId === 'string' && files.some((f) => f.id === obj.activeFileId)
      ? obj.activeFileId
      : files[0].id;

  const now = new Date().toISOString();
  return {
    ok: true,
    project: {
      schemaVersion: 1,
      id: `proj-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: obj.name.trim().slice(0, 80),
      description: typeof obj.description === 'string' ? obj.description.trim().slice(0, 240) : 'Imported project',
      boardId: obj.boardId as BoardId,
      files,
      activeFileId,
      circuit: { components, wires },
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
      updatedAt: now,
      isSample: false,
    },
  };
}

export function safeFileDownloadName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'robovolt-project';
}
