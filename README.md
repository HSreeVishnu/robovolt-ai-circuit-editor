# RoboVolt

An independent, local-first electronics development environment with an embedded C/C++ code editor, a visual breadboard-style wiring workspace, starter templates for Arduino Uno, ESP32, and Raspberry Pi Pico, and an optional Bring-Your-Own-Key (BYOK) AI coding assistant.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (Express API proxy + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   npm start
   ```
4. Run unit tests:
   ```bash
   npx --yes tsx --test server/security.test.ts src/lib/circuitLogic.test.ts src/lib/projectSchema.test.ts src/lib/demoAssistant.test.ts
   ```

## Features Included in v1

- **Project Dashboard & Local Persistence**: Create starter projects, browse sample projects (Arduino Uno, ESP32, Raspberry Pi Pico), save to browser `localStorage`, and export/import projects as `.robovolt.json`.
- **CodeMirror 6 Embedded C/C++ Editor**: Syntax highlighting, line numbers, folding, bracket matching, search (`Ctrl/Cmd+F`), copy, save, template insertion, and single-file download.
- **Visual Circuit Workspace**: Searchable library of common educational components (Arduino Uno, ESP32 DevKit, Raspberry Pi Pico, half breadboard, 220Ω resistor, red/cyan/green LEDs, push button, potentiometer, DHT22, HC-SR04, LDR). Add, drag/move (with optional 20px grid snap), select, wire pins together with color-coded wires, remove, reset, or clear the canvas.
- **Optional BYOK AI Assistant**:
  - Works out of the box in **no-key demo mode** with deterministic, board-aware educational explanations.
  - Supports user-supplied keys for **Google Gemini**, **OpenAI**, **Anthropic Claude**, and **Custom OpenAI-compatible HTTPS endpoints**.
  - Quick context actions: Explain code, Generate example, Find bug, and Improve comments.
- **First-Run Guided Tour & Settings**: Customize editor font size, tab size, word wrap, grid snapping, and BYOK provider settings.

## Security & Privacy Notes

- **Session-Only Keys**: API keys are held strictly in browser memory for the current tab session. Refreshing or closing the page clears your key completely.
- **No Persistent Key Storage**: Keys are never saved to `localStorage`, cookies, URLs, databases, or server logs.
- **Transient Server Proxy**: `/api/ai/test` and `/api/ai/chat` validate inputs, block private/loopback/link-local/metadata IP ranges (via syntax and DNS checks) for custom endpoints, enforce HTTPS, apply request timeouts and response size caps, and redact secrets from error messages.
- **No Silent Paid Fallback**: RoboVolt never falls back to a server environment key or paid service when your key fails or exceeds free quota.

## Zero-Cost & Free-Tier Notes

- No paid subscriptions, databases, Firebase, or billing integrations are required to open or use the editor and circuit workspace.
- **Google Gemini**: Offers a rate-limited free tier via Google AI Studio for eligible models (subject to Google's current quota limits).
- **OpenAI / Anthropic**: API access generally requires a funded developer balance or trial credits.
- **Custom OpenAI-compatible**: Works with public HTTPS gateways that expose `/chat/completions`. Local/LAN gateways (`localhost`, `127.0.0.1`, RFC1918) are blocked by the server proxy for security.

## Honest Limitations (v1)

- **No Firmware Compilation**: Code is not compiled in the browser. Download your source files and compile with Arduino IDE, PlatformIO, or the Pico SDK.
- **No Hardware Flashing / Live Serial Monitor**: WebSerial uploading and live serial port monitoring are not implemented in v1.
- **No Electrical / SPICE Simulation**: The circuit workspace is a visual wiring diagram editor only. It does not simulate voltage, current, timing, or GPIO state.
- **Unverified AI Suggestions**: AI responses (both demo mode and live BYOK) are suggestions and must be verified with a real compiler and datasheet checks before powering physical hardware.
