import * as THREE from 'three';

function finalizeTexture(canvas: HTMLCanvasElement, anisotropy: number, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, Math.min(anisotropy, 16));
  tex.needsUpdate = true;
  return tex;
}

/** Realistic dark slate-teal anti-static ESD silicone soldering mat with metric ruler & grid. */
export function createEsdMatTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Matte silicone base with very subtle radial vignette
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, '#182b37');
  grad.addColorStop(1, '#0e1921');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine rubber micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.015)';
  for (let i = 0; i < 4500; i++) {
    const gx = (i * 197) % w;
    const gy = (i * 353) % h;
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }

  // Outer recessed mat frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // Minor grid (1cm visual ticks)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let x = 26; x <= w - 26; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x, h - 26);
    ctx.stroke();
  }
  for (let y = 26; y <= h - 26; y += step) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(w - 26, y);
    ctx.stroke();
  }

  // Major grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.17)';
  ctx.lineWidth = 1.2;
  for (let x = 26; x <= w - 26; x += step * 4) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x, h - 26);
    ctx.stroke();
  }
  for (let y = 26; y <= h - 26; y += step * 4) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(w - 26, y);
    ctx.stroke();
  }

  // Bottom millimeter/cm ruler strip
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  let cm = 0;
  for (let x = 58; x <= w - 58; x += step * 2) {
    ctx.fillRect(x, h - 38, 1.5, 12);
    if (cm % 2 === 0) ctx.fillText(String(cm), x, h - 42);
    cm += 1;
  }

  // Subtle corner mat markings
  ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ESD SAFE MAT · 10⁶–10⁸ Ω', 44, 52);
  ctx.textAlign = 'right';
  ctx.fillText('CIRCUITAI WORKBENCH', w - 44, 52);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Arduino Uno teal-blue PCB top silkscreen & copper trace pattern. */
export function createArduinoUnoTexture(anisotropy: number, label: string): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e5a6f';
  ctx.fillRect(0, 0, w, h);

  // Subtle lighter copper traces under solder mask
  ctx.strokeStyle = '#14748d';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(80 + i * 26, 30);
    ctx.lineTo(140 + i * 18, 145);
    ctx.lineTo(250 + i * 14, 145);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(60, 260 + i * 16);
    ctx.lineTo(180 + i * 16, 260 + i * 16);
    ctx.lineTo(220 + i * 12, 220);
    ctx.stroke();
  }

  // Crisp white silkscreen border & branding
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('UNO R3', 180, 74);
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(`${label} · 5V LOGIC`, 180, 98);

  // Pin labels along left & right edges
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  const leftLabels = ['5V', '3.3V', 'GND', 'A0', 'A1'];
  const leftY = [92, 144, 194, 262, 312];
  ctx.textAlign = 'left';
  leftLabels.forEach((lbl, idx) => ctx.fillText(lbl, 26, leftY[idx]));

  const rightLabels = ['D13', 'D12', 'D9~', 'D2', 'GND'];
  const rightY = [66, 118, 170, 220, 286];
  ctx.textAlign = 'right';
  rightLabels.forEach((lbl, idx) => ctx.fillText(lbl, w - 26, rightY[idx]));

  return finalizeTexture(canvas, anisotropy, true);
}

/** ESP32 DevKit dark matte charcoal PCB texture with gold Wi-Fi meander antenna & silkscreen. */
export function createEsp32Texture(anisotropy: number, label: string): THREE.CanvasTexture {
  const w = 512;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#191f28';
  ctx.fillRect(0, 0, w, h);

  // Subtle dark copper pours
  ctx.strokeStyle = '#252f3d';
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(60, 110 + i * 48);
    ctx.lineTo(w - 60, 110 + i * 48);
    ctx.stroke();
  }

  // Gold meander antenna trace at top
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(150, 56);
  ctx.lineTo(150, 24);
  ctx.lineTo(200, 24);
  ctx.lineTo(200, 52);
  ctx.lineTo(250, 52);
  ctx.lineTo(250, 24);
  ctx.lineTo(300, 24);
  ctx.lineTo(300, 52);
  ctx.lineTo(350, 52);
  ctx.lineTo(350, 24);
  ctx.stroke();

  // Silkscreen markings
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESP32 DEVKIT', w / 2, 336);
  ctx.fillStyle = '#67e8f9';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(`${label} · 3.3V ONLY`, w / 2, 362);

  // Side pin labels
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ['3V3', 'GND', 'GP34', 'GP35'].forEach((t, i) => ctx.fillText(t, 28, 108 + i * 74));
  ctx.textAlign = 'right';
  ['GP2', 'GP4', 'GP16', 'GP17', 'GND'].forEach((t, i) => ctx.fillText(t, w - 28, 92 + i * 68));

  return finalizeTexture(canvas, anisotropy, true);
}

/** Etched metallic RF shield texture for ESP-WROOM-32. */
export function createRfShieldTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#c6ced6');
  grad.addColorStop(0.5, '#e2e8ee');
  grad.addColorStop(1, '#a8b2bc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText('ESP-WROOM-32', w / 2, 114);
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('Wi-Fi · BLE · 240MHz', w / 2, 144);
  ctx.fillText('2.4 GHz ISM', w / 2, 170);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Raspberry Pi Pico classic deep emerald PCB top silkscreen. */
export function createPicoTexture(anisotropy: number, label: string): THREE.CanvasTexture {
  const w = 512;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f5c3e';
  ctx.fillRect(0, 0, w, h);

  // Subtle emerald trace lines
  ctx.strokeStyle = '#187c54';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(64, 90 + i * 52);
    ctx.lineTo(w - 64, 90 + i * 52);
    ctx.stroke();
  }

  // Gold edge castellation pads along left and right edges
  ctx.fillStyle = '#d4af37';
  for (let y = 42; y < h - 30; y += 28) {
    ctx.fillRect(0, y, 16, 14);
    ctx.fillRect(w - 16, y, 16, 14);
  }

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Raspberry Pi Pico', w / 2, 114);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(`${label} · RP2040 · 3.3V`, w / 2, 376);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ['3V3', 'GND', 'GP26', 'GP27'].forEach((t, i) => ctx.fillText(t, 28, 108 + i * 74));
  ctx.textAlign = 'right';
  ['GP14', 'GP15', 'GP16', 'GP25', 'GND'].forEach((t, i) => ctx.fillText(t, w - 28, 92 + i * 68));

  return finalizeTexture(canvas, anisotropy, true);
}

/** High-clarity pure white ABS solderless half breadboard (400-pt) with crisp sockets, rails, and labels. */
export function createBreadboardTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Pure satin-white laboratory ABS base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed border frame
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle power-rail tint strips for ultra-clear scanning
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(48, 36, w - 96, 132);
  ctx.fillRect(48, h - 168, w - 96, 132);

  // Crisp red (+) and blue (-) rail lines
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(80, 56, w - 160, 12);
  ctx.fillRect(80, h - 154, w - 160, 12);

  ctx.fillStyle = '#2563eb';
  ctx.fillRect(80, 148, w - 160, 12);
  ctx.fillRect(80, h - 62, w - 160, 12);

  // Bold plus/minus signs on both sides
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('+', 46, 62);
  ctx.fillText('+', w - 46, 62);
  ctx.fillText('+', 46, h - 148);
  ctx.fillText('+', w - 46, h - 148);
  ctx.fillStyle = '#2563eb';
  ctx.fillText('−', 46, 154);
  ctx.fillText('−', w - 46, 154);
  ctx.fillText('−', 46, h - 56);
  ctx.fillText('−', w - 46, h - 56);

  // Embossed center DIP ravine channel
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(52, h / 2 - 34, w - 104, 68);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, h / 2 - 34, w - 104, 68);

  // High-contrast square socket holes with internal metallic spring clip gleam
  const drawSocket = (cx: number, cy: number) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 12, cy - 12, 24, 24);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 9, cy - 9, 18, 18);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 4, cy - 3, 8, 5);
  };

  for (let col = 0; col < 30; col++) {
    const x = 132 + col * 61.5;
    // Top & bottom power rails (grouped in blocks of 5)
    if (col % 6 !== 5) {
      drawSocket(x, 86);
      drawSocket(x, 122);
      drawSocket(x, h - 122);
      drawSocket(x, h - 86);
    }
    // Terminal strips: rows A-E above ravine, F-J below ravine
    for (let r = 0; r < 5; r++) {
      drawSocket(x, 232 + r * 38);
      drawSocket(x, 536 + r * 38);
    }
  }

  // Row letters (a-e, f-j) on left & right margins
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  const topRows = ['a', 'b', 'c', 'd', 'e'];
  const botRows = ['f', 'g', 'h', 'i', 'j'];
  topRows.forEach((lbl, r) => {
    ctx.fillText(lbl, 74, 232 + r * 38);
    ctx.fillText(lbl, w - 74, 232 + r * 38);
  });
  botRows.forEach((lbl, r) => {
    ctx.fillText(lbl, 74, 536 + r * 38);
    ctx.fillText(lbl, w - 74, 536 + r * 38);
  });

  // Crisp column numbers (1, 5, 10, 15, 20, 25, 30)
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  [0, 4, 9, 14, 19, 24, 29].forEach((col) => {
    const x = 132 + col * 61.5;
    ctx.fillText(String(col + 1), x, 196);
    ctx.fillText(String(col + 1), x, h - 196);
  });

  return finalizeTexture(canvas, anisotropy, true);
}

/** Compact white 170-point mini solderless breadboard texture. */
export function createMiniBreadboardTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(40, h / 2 - 28, w - 80, 56);

  const drawSocket = (cx: number, cy: number) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 11, cy - 11, 22, 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 8, cy - 8, 16, 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 3, cy - 2, 6, 4);
  };

  for (let col = 0; col < 17; col++) {
    const x = 92 + col * 52.5;
    for (let r = 0; r < 5; r++) {
      drawSocket(x, 82 + r * 42);
      drawSocket(x, 386 + r * 42);
    }
  }
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  [0, 4, 9, 14].forEach((c) => ctx.fillText(String(c + 1), 92 + c * 52.5, 42));

  return finalizeTexture(canvas, anisotropy, true);
}

/** Raspberry Pi 5 authentic emerald PCB top silkscreen & copper routing. */
export function createRaspberryPi5Texture(anisotropy: number, label: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 700;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f7a38';
  ctx.fillRect(0, 0, w, h);

  // Subtle lighter PCB routing traces
  ctx.strokeStyle = '#189649';
  ctx.lineWidth = 6;
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(140, 180 + i * 44);
    ctx.lineTo(580, 180 + i * 44);
    ctx.lineTo(660, 220 + i * 32);
    ctx.stroke();
  }

  // Gold plated corner mounting holes
  const holes = [
    [48, 48],
    [710, 48],
    [48, h - 48],
    [710, h - 48],
  ];
  holes.forEach(([hx, hy]) => {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(hx, hy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(hx, hy, 15, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silkscreen branding placed cleanly below SoC/RAM/RP1 chips
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Raspberry Pi 5', 112, 540);
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText(`${label} · BCM2712 · 8GB · 3.3V GPIO`, 112, 584);
  ctx.font = '20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#f1f5f9';
  ctx.fillText('40-PIN GPIO HEADER', 180, 138);
  ctx.fillText('PCIe FPC', 72, 290);
  ctx.fillText('USB 3.0', 760, 148);
  ctx.fillText('GbE', 790, 550);

  return finalizeTexture(canvas, anisotropy, true);
}

/** 0.96" SSD1306 OLED screen showing crisp yellow top bar & cyan telemetry readout. */
export function createOledDisplayTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, w, h);

  // Classic dual-color yellow header zone
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CIRCUITAI  I2C:0x3C', 24, 44);
  ctx.fillRect(20, 58, w - 40, 3);

  // Cyan pixel readout area
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText('STATUS: READY', 24, 114);
  ctx.font = '22px "JetBrains Mono", monospace';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('VCC: 3.3V   BUS: OK', 24, 160);
  ctx.fillText('128 x 64  SSD1306', 24, 204);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Classic backlit green-lime 16x2 character LCD readout. */
export function createLcd16x2Texture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9bd12f';
  ctx.fillRect(0, 0, w, h);

  // Faint 16x2 character dot-matrix cells
  ctx.fillStyle = 'rgba(20, 40, 10, 0.12)';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 16; col++) {
      ctx.fillRect(18 + col * 30, 26 + row * 78, 24, 58);
    }
  }

  ctx.fillStyle = '#142608';
  ctx.font = 'bold 40px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('RoboVolt Ready', 26, 70);
  ctx.fillText('I2C LCD  16x2', 26, 146);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Industrial matte black + copper-gold 9V battery sleeve texture. */
export function createBattery9vTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, w, 92);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 64px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('9V', w / 2, 168);
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('ALKALINE DC', w / 2, 208);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Matte epoxy DIP-8 NE555P timer IC top marking. */
export function createIc555Texture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, w, h);
  // Semicircle orientation notch on top
  ctx.fillStyle = '#2a303c';
  ctx.beginPath();
  ctx.arc(w / 2, 8, 28, 0, Math.PI);
  ctx.fill();
  // Pin 1 indicator dot
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(44, 48, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NE555P', w / 2, 134);
  ctx.font = '18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TIMER IC · DIP-8', w / 2, 174);

  return finalizeTexture(canvas, anisotropy, true);
}

/** Electrolytic capacitor sleeve with negative polarity stripe. */
export function createCapacitorTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 52, h);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (let y = 48; y < h; y += 64) {
    ctx.fillText('−', 26, y);
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText('100µF', 152, 118);
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillText('25V', 152, 158);

  return finalizeTexture(canvas, anisotropy, true);
}

/** 220Ω axial resistor ceramic band texture (Red - Red - Brown - Gold). */
export function createResistorBandTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d9bf94';
  ctx.fillRect(0, 0, w, h);

  // Subtle ceramic speckle
  ctx.fillStyle = 'rgba(120, 90, 50, 0.08)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
  }

  // Bands run horizontally along V (which maps along resistor length in LatheGeometry)
  ctx.fillStyle = '#dc2626'; // 2 (Red)
  ctx.fillRect(0, h * 0.2, w, h * 0.09);
  ctx.fillStyle = '#dc2626'; // 2 (Red)
  ctx.fillRect(0, h * 0.36, w, h * 0.09);
  ctx.fillStyle = '#713f12'; // x10 (Brown)
  ctx.fillRect(0, h * 0.52, w, h * 0.09);
  ctx.fillStyle = '#d4af37'; // ±5% (Gold)
  ctx.fillRect(0, h * 0.72, w, h * 0.08);

  return finalizeTexture(canvas, anisotropy, true);
}

/** DHT22 white louvered temperature/humidity housing face. */
export function createDht22GrilleTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfd4dc';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#334155';
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillRect(36 + col * 38, 34 + row * 28, 28, 12);
    }
  }

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DHT22 / AM2302', w / 2, 224);

  return finalizeTexture(canvas, anisotropy, true);
}

/** CdS photoresistor serpentine golden-amber top surface. */
export function createLdrTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9a3412';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const y = 44 + i * 34;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(216, y);
    ctx.stroke();
    if (i < 5) {
      ctx.beginPath();
      const sideX = i % 2 === 0 ? 216 : 40;
      ctx.arc(sideX, y + 17, 17, -Math.PI / 2, Math.PI / 2, i % 2 !== 0);
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, anisotropy, true);
}

/** Soft elliptical ambient-occlusion contact shadow texture drawn beneath components on the mat. */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(3, 8, 14, 0.58)');
  grad.addColorStop(0.55, 'rgba(3, 8, 14, 0.28)');
  grad.addColorStop(1, 'rgba(3, 8, 14, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Arduino Nano V3 classic blue PCB silkscreen. */
export function createArduinoNanoTexture(anisotropy: number, label: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f5e70';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1b8299';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  // Gold pad rows along top & bottom
  ctx.fillStyle = '#eab308';
  for (let i = 0; i < 15; i++) {
    const px = 38 + i * 31;
    ctx.beginPath();
    ctx.arc(px, 24, 6, 0, Math.PI * 2);
    ctx.arc(px, h - 24, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ARDUINO NANO', w / 2 + 28, 66);
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  ctx.fillText(`${label} · ATmega328P · 5V`, w / 2 + 28, 198);
  return finalizeTexture(canvas, anisotropy, true);
}

/** Full-size 830-point white solderless breadboard texture with crisp 63-col rows & red/blue rails. */
export function createFullBreadboardTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle tinted power rail strips
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(34, 24, w - 68, 112);
  ctx.fillRect(34, h - 136, w - 68, 112);

  // Split red (+) and blue (-) rail bars (two banks left & right like authentic 830-pt)
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(60, 40, w / 2 - 104, 10);
  ctx.fillRect(w / 2 + 44, 40, w / 2 - 104, 10);
  ctx.fillRect(60, h - 124, w / 2 - 104, 10);
  ctx.fillRect(w / 2 + 44, h - 124, w / 2 - 104, 10);

  ctx.fillStyle = '#2563eb';
  ctx.fillRect(60, 118, w / 2 - 104, 10);
  ctx.fillRect(w / 2 + 44, 118, w / 2 - 104, 10);
  ctx.fillRect(60, h - 46, w / 2 - 104, 10);
  ctx.fillRect(w / 2 + 44, h - 46, w / 2 - 104, 10);

  // Center DIP channel
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(36, h / 2 - 28, w - 72, 56);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, h / 2 - 28, w - 72, 56);

  const drawSocket = (cx: number, cy: number) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 8, cy - 8, 16, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 6, cy - 6, 12, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 2, cy - 2, 4, 3);
  };

  for (let col = 0; col < 56; col++) {
    const x = 86 + col * 34;
    if (col % 6 !== 5 && col !== 27 && col !== 28) {
      drawSocket(x, 66);
      drawSocket(x, 96);
      drawSocket(x, h - 96);
      drawSocket(x, h - 66);
    }
    for (let r = 0; r < 5; r++) {
      drawSocket(x, 192 + r * 31);
      drawSocket(x, 452 + r * 31);
    }
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  [0, 4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 54].forEach((c) => {
    const x = 86 + c * 34;
    ctx.fillText(String(c + 1), x, 164);
    ctx.fillText(String(c + 1), x, h - 150);
  });

  return finalizeTexture(canvas, anisotropy, true);
}

/** Single-digit red 7-segment LED display face. */
export function createSevenSegmentTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181a20';
  ctx.fillRect(0, 0, w, h);

  const seg = (x: number, y: number, sw: number, sh: number, lit: boolean) => {
    ctx.fillStyle = lit ? '#ef4444' : '#301417';
    if (lit) {
      ctx.shadowColor = '#f87171';
      ctx.shadowBlur = 16;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, sw, sh, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
  };
  // Draw glowing "5." or "8." — let's show classic "8." with dim/lit clarity
  seg(68, 36, 108, 22, true); // A
  seg(170, 56, 22, 92, true); // B
  seg(166, 174, 22, 92, true); // C
  seg(62, 260, 108, 22, true); // D
  seg(44, 174, 22, 92, false); // E
  seg(48, 56, 22, 92, true); // F
  seg(66, 148, 104, 22, true); // G -> displays glowing "9."
  ctx.fillStyle = '#ef4444';
  ctx.shadowColor = '#f87171';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(216, 268, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  return finalizeTexture(canvas, anisotropy, true);
}

/** Authentic blue/red 4x4 matrix membrane keypad overlay. */
export function createKeypad4x4Texture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  const keys = [
    ['1', '2', '3', 'A'],
    ['4', '5', '6', 'B'],
    ['7', '8', '9', 'C'],
    ['*', '0', '#', 'D'],
  ];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const kx = 36 + c * 112;
      const ky = 36 + r * 112;
      const isAlpha = c === 3;
      ctx.fillStyle = isAlpha ? '#b91c1c' : '#1d4ed8';
      ctx.beginPath();
      ctx.roundRect(kx, ky, 98, 98, 14);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(keys[r][c], kx + 49, ky + 50);
    }
  }
  return finalizeTexture(canvas, anisotropy, true);
}

/** Blue Songle 5V electromechanical relay cube marking. */
export function createRelayTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SONGLE', w / 2, 74);
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.fillText('SRD-05VDC', w / 2, 126);
  ctx.font = '18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('10A 250VAC', w / 2, 168);
  ctx.fillText('SL-C', w / 2, 204);
  return finalizeTexture(canvas, anisotropy, true);
}

/** MPU-6050 / GY-521 6-axis IMU blue PCB silkscreen with X/Y orientation arrows. */
export function createMpu6050Texture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GY-521', 36, 98);
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('MPU-6050 IMU', 36, 138);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(360, 260);
  ctx.lineTo(448, 260);
  ctx.moveTo(360, 260);
  ctx.lineTo(360, 178);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText('X', 456, 268);
  ctx.fillText('Y', 350, 164);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px "JetBrains Mono", monospace';
  ctx.fillText('VCC  GND  SCL  SDA', 48, 36);
  return finalizeTexture(canvas, anisotropy, true);
}

/** LM358N DIP-8 dual op-amp top marking. */
export function createLm358Texture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a303c';
  ctx.beginPath();
  ctx.arc(w / 2, 8, 28, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(44, 48, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LM358N', w / 2, 134);
  ctx.font = '18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('OP-AMP · DIP-8', w / 2, 174);
  return finalizeTexture(canvas, anisotropy, true);
}
