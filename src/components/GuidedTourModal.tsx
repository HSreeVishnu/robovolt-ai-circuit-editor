import { useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

interface GuidedTourModalProps {
  open: boolean;
  onClose: () => void;
  onEnterSampleWorkspace: () => void;
}

const TOUR_STEPS = [
  {
    title: '1. Choose a Board & Starter',
    body: 'RoboVolt supports Arduino Uno (5V), ESP32 (3.3V), Raspberry Pi Pico (3.3V), and Raspberry Pi 5 (3.3V). Pick a board on the dashboard or switch it in the sidebar to see matching pin assumptions and starter examples.',
  },
  {
    title: '2. Edit Embedded C/C++ Code',
    body: 'Use the CodeMirror editor for syntax highlighting, line numbers, search (Ctrl/Cmd+F), copy, save to local browser storage, and single-file downloads. Compilation and flashing happen externally in Arduino IDE or PlatformIO.',
  },
  {
    title: '3. Plan Visual Breadboard Wiring',
    body: 'Open the Parts drawer to add boards, resistors, LEDs, buttons, potentiometers, and sensors. Drag parts on the grid, click pin dots to draw wires, or remove items with Delete. This is a visual wiring editor, not an electrical simulator.',
  },
  {
    title: '4. Optional BYOK AI Coding Assistant',
    body: 'Run completely free in no-key demo mode using built-in educational guidance. Whenever you want live help from OpenAI, Gemini, Anthropic, or a custom HTTPS gateway, add a session-only API key in Settings. Reloading clears it.',
  },
];

export function GuidedTourModal({ open, onClose, onEnterSampleWorkspace }: GuidedTourModalProps) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#273242] bg-[#131922] p-5 text-[#e6edf3]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-cyan-400">
              Guided Tour · Step {step + 1} of {TOUR_STEPS.length}
            </p>
            <h2 id="guided-tour-title" className="text-lg font-semibold text-white">
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#93a1b5] hover:bg-[#1f2937] hover:text-white"
            aria-label="Close guided tour"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#cbd5e1]">{current.body}</p>

        {/* Progress bars */}
        <div className="mt-5 flex gap-1.5" aria-hidden="true">
          {TOUR_STEPS.map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full ${idx <= step ? 'bg-cyan-400' : 'bg-[#273242]'}`}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1 rounded border border-[#273242] bg-[#18202c] px-3 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 text-xs text-[#93a1b5] hover:text-white"
            >
              Skip
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterSampleWorkspace();
                }}
                className="inline-flex items-center gap-1.5 rounded bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-[#06131a] hover:bg-cyan-300"
              >
                <span>Open Sample Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-[#06131a] hover:bg-cyan-300"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
