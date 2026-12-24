import type { ComponentKind } from '../types';

interface CircuitComponentArtworkProps {
  kind: ComponentKind;
  width: number;
  height: number;
  label: string;
  ledLit?: boolean;
}

/**
 * Clean, original engineering SVG graphics for each educational component.
 */
export function CircuitComponentArtwork({
  kind,
  width,
  height,
  label,
  ledLit = true,
}: CircuitComponentArtworkProps) {
  switch (kind) {
    case 'arduino-uno':
      return (
        <g>
          <rect
            width={width}
            height={height}
            rx={8}
            fill="#12303c"
            stroke="#2a687d"
            strokeWidth={1.5}
          />
          {/* USB port silhouette */}
          <rect x={68} y={-4} width={44} height={22} rx={3} fill="#64748b" stroke="#94a3b8" strokeWidth={1} />
          {/* Barrel jack */}
          <rect x={16} y={-2} width={28} height={24} rx={2} fill="#1f2937" stroke="#475569" strokeWidth={1} />
          {/* DIP ATmega328P chip */}
          <rect x={62} y={56} width={72} height={34} rx={3} fill="#0f172a" stroke="#334155" strokeWidth={1} />
          <text x={98} y={76} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            ATmega328P
          </text>
          <text x={98} y={38} textAnchor="middle" fill="#e2f1f8" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Arduino Uno
          </text>
          <text x={98} y={136} textAnchor="middle" fill="#67e8f9" fontSize="9" fontFamily="JetBrains Mono, monospace">
            {label} · 5V Logic
          </text>
        </g>
      );

    case 'esp32':
      return (
        <g>
          <rect width={width} height={height} rx={8} fill="#18202c" stroke="#3f4d63" strokeWidth={1.5} />
          {/* RF shield can */}
          <rect x={50} y={24} width={84} height={64} rx={4} fill="#334155" stroke="#64748b" strokeWidth={1} />
          <text x={92} y={55} textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            ESP-WROOM
          </text>
          <text x={92} y={69} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
            Wi-Fi / BLE
          </text>
          {/* Antenna trace */}
          <path d="M 62 12 H 122 M 72 12 V 20 M 88 12 V 20 M 104 12 V 20" stroke="#f59e0b" strokeWidth={1.5} opacity={0.8} />
          {/* Micro USB */}
          <rect x={70} y={height - 14} width={44} height={14} rx={2} fill="#64748b" />
          <text x={92} y={110} textAnchor="middle" fill="#e6edf3" fontSize="10.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            ESP32 DevKit
          </text>
          <text x={92} y={128} textAnchor="middle" fill="#67e8f9" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · 3.3V Logic
          </text>
        </g>
      );

    case 'rpi-pico':
      return (
        <g>
          <rect width={width} height={height} rx={8} fill="#133326" stroke="#2f7056" strokeWidth={1.5} />
          {/* USB port */}
          <rect x={70} y={-2} width={46} height={16} rx={2} fill="#64748b" stroke="#94a3b8" strokeWidth={1} />
          {/* RP2040 die */}
          <rect x={70} y={58} width={46} height={46} rx={3} fill="#0f172a" stroke="#334155" strokeWidth={1} />
          <text x={93} y={84} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            RP2040
          </text>
          <text x={93} y={36} textAnchor="middle" fill="#d1fae5" fontSize="10.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Pi Pico
          </text>
          <text x={93} y={132} textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · 3.3V Logic
          </text>
        </g>
      );

    case 'raspberry-pi-5':
      return (
        <g>
          <rect width={width} height={height} rx={8} fill="#0f7a38" stroke="#22c55e" strokeWidth={1.5} />
          {/* 40-pin GPIO header */}
          <rect x={22} y={8} width={128} height={14} rx={2} fill="#111827" stroke="#eab308" strokeWidth={0.8} />
          {/* BCM2712 SoC heat spreader */}
          <rect x={54} y={54} width={44} height={44} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <text x={76} y={79} textAnchor="middle" fill="#0f172a" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            BCM2712
          </text>
          {/* USB & Ethernet cages */}
          <rect x={width - 34} y={18} width={36} height={32} rx={2} fill="#94a3b8" stroke="#475569" strokeWidth={1} />
          <rect x={width - 34} y={58} width={36} height={32} rx={2} fill="#0284c7" stroke="#94a3b8" strokeWidth={1} />
          <rect x={width - 34} y={98} width={36} height={36} rx={2} fill="#94a3b8" stroke="#475569" strokeWidth={1} />
          <text x={96} y={122} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Raspberry Pi 5
          </text>
          <text x={96} y={139} textAnchor="middle" fill="#bbf7d0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · 8GB · 3.3V GPIO
          </text>
        </g>
      );

    case 'breadboard':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1.5} />
          <line x1={16} y1={14} x2={width - 16} y2={14} stroke="#dc2626" strokeWidth={2} />
          <line x1={16} y1={26} x2={width - 16} y2={26} stroke="#2563eb" strokeWidth={2} />
          <line x1={16} y1={height - 26} x2={width - 16} y2={height - 26} stroke="#dc2626" strokeWidth={2} />
          <line x1={16} y1={height - 14} x2={width - 16} y2={height - 14} stroke="#2563eb" strokeWidth={2} />
          <rect x={16} y={53} width={width - 32} height={12} rx={2} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.8} />
          {Array.from({ length: 14 }).map((_, col) => {
            const cx = 26 + col * 16;
            return (
              <g key={col} fill="#0f172a" stroke="#94a3b8" strokeWidth={0.6}>
                <rect x={cx - 2} y={36} width={4} height={4} rx={0.5} />
                <rect x={cx - 2} y={44} width={4} height={4} rx={0.5} />
                <rect x={cx - 2} y={70} width={4} height={4} rx={0.5} />
                <rect x={cx - 2} y={78} width={4} height={4} rx={0.5} />
              </g>
            );
          })}
          <rect x={width / 2 - 78} y={51} width={156} height={16} rx={3} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.8} />
          <text x={width / 2} y={62} textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {label} · White 400-pt
          </text>
        </g>
      );

    case 'breadboard-mini':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1.5} />
          <rect x={10} y={43} width={width - 20} height={12} rx={2} fill="#e2e8f0" />
          {Array.from({ length: 8 }).map((_, col) => {
            const cx = 20 + col * 16;
            return (
              <g key={col} fill="#0f172a">
                <rect x={cx - 2} y={18} width={4} height={4} />
                <rect x={cx - 2} y={28} width={4} height={4} />
                <rect x={cx - 2} y={64} width={4} height={4} />
                <rect x={cx - 2} y={74} width={4} height={4} />
              </g>
            );
          })}
          <text x={width / 2} y={52} textAnchor="middle" fill="#334155" fontSize="7.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            {label} · 170-pt
          </text>
        </g>
      );

    case 'resistor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#2b3748" strokeWidth={1} />
          <line x1={0} y1={23} x2={22} y2={23} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={88} y1={23} x2={110} y2={23} stroke="#94a3b8" strokeWidth={2.5} />
          {/* Ceramic axial body */}
          <rect x={22} y={12} width={66} height={22} rx={8} fill="#d6b88e" stroke="#9e8159" strokeWidth={1} />
          {/* 220Ω bands: Red, Red, Brown, Gold */}
          <rect x={34} y={12} width={6} height={22} fill="#dc2626" />
          <rect x={46} y={12} width={6} height={22} fill="#dc2626" />
          <rect x={58} y={12} width={6} height={22} fill="#78350f" />
          <rect x={74} y={12} width={5} height={22} fill="#d97706" />
          <text x={55} y={42} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · 220Ω
          </text>
        </g>
      );

    case 'led-red':
    case 'led-cyan':
    case 'led-green':
    case 'led-yellow': {
      const palette =
        kind === 'led-red'
          ? { fill: ledLit ? '#ef4444' : '#4a1c1c', rim: ledLit ? '#fca5a5' : '#7f2d2d', glow: 'rgba(248,113,113,0.42)' }
          : kind === 'led-cyan'
            ? { fill: ledLit ? '#22d3ee' : '#13424c', rim: ledLit ? '#a5f3fc' : '#266977', glow: 'rgba(34,211,238,0.42)' }
            : kind === 'led-yellow'
              ? { fill: ledLit ? '#facc15' : '#4f4012', rim: ledLit ? '#fef08a' : '#856c20', glow: 'rgba(250,204,21,0.45)' }
              : { fill: ledLit ? '#22c55e' : '#153e25', rim: ledLit ? '#86efac' : '#266a41', glow: 'rgba(52,211,153,0.42)' };
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#2b3748" strokeWidth={1} />
          <line x1={0} y1={32} x2={26} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={62} y1={32} x2={88} y2={32} stroke="#94a3b8" strokeWidth={2} />
          {ledLit && <circle cx={44} cy={28} r={22} fill={palette.glow} />}
          <circle cx={44} cy={28} r={13} fill={palette.fill} stroke={palette.rim} strokeWidth={ledLit ? 2 : 1.2} />
          <circle cx={39} cy={23} r={3.5} fill="#ffffff" opacity={ledLit ? 0.65 : 0.14} />
          <text x={44} y={56} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );
    }

    case 'push-button':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#161f2b" stroke="#334155" strokeWidth={1.2} />
          <line x1={0} y1={34} x2={24} y2={34} stroke="#94a3b8" strokeWidth={2} />
          <line x1={70} y1={34} x2={94} y2={34} stroke="#94a3b8" strokeWidth={2} />
          <rect x={24} y={14} width={46} height={40} rx={5} fill="#253142" stroke="#475569" strokeWidth={1} />
          <circle cx={47} cy={34} r={11} fill="#0f172a" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={47} cy={34} r={6} fill="#22d3ee" opacity={0.75} />
          <text x={47} y={63} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · Tactile
          </text>
        </g>
      );

    case 'potentiometer':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#152232" stroke="#2c445e" strokeWidth={1.2} />
          <circle cx={54} cy={34} r={22} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <circle cx={54} cy={34} r={14} fill="#1e293b" stroke="#64748b" strokeWidth={1} />
          <line x1={54} y1={34} x2={64} y2={22} stroke="#fbbf24" strokeWidth={2.5} strokeLinecap="round" />
          <text x={54} y={60} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · 10kΩ
          </text>
        </g>
      );

    case 'dht22':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.2} opacity={0.14} />
          <rect width={width} height={height} rx={6} fill="#1c2735" stroke="#4f6b8a" strokeWidth={1.2} />
          <rect x={16} y={12} width={72} height={42} rx={3} fill="#0f172a" stroke="#334155" strokeWidth={1} />
          {[0, 1, 2, 3].map((row) => (
            <line
              key={row}
              x1={24}
              y1={20 + row * 8}
              x2={80}
              y2={20 + row * 8}
              stroke="#475569"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
          ))}
          <text x={52} y={63} textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · DHT22
          </text>
        </g>
      );

    case 'hc-sr04':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#152b44" stroke="#2d5a8a" strokeWidth={1.2} />
          {/* Two ultrasonic transducers */}
          <circle cx={38} cy={32} r={19} fill="#334155" stroke="#94a3b8" strokeWidth={1.5} />
          <circle cx={38} cy={32} r={11} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
          <circle cx={94} cy={32} r={19} fill="#334155" stroke="#94a3b8" strokeWidth={1.5} />
          <circle cx={94} cy={32} r={11} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
          <text x={66} y={58} textAnchor="middle" fill="#bfdbfe" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · HC-SR04
          </text>
        </g>
      );

    case 'ldr':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1a1f29" stroke="#3c485a" strokeWidth={1.2} />
          <line x1={0} y1={34} x2={26} y2={34} stroke="#94a3b8" strokeWidth={2} />
          <line x1={76} y1={34} x2={102} y2={34} stroke="#94a3b8" strokeWidth={2} />
          <circle cx={51} cy={30} r={16} fill="#7c2d12" stroke="#f59e0b" strokeWidth={1.2} />
          <path d="M 41 24 H 61 M 41 30 H 61 M 41 36 H 61" stroke="#fde68a" strokeWidth={1.2} opacity={0.85} />
          <text x={51} y={59} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {label} · LDR
          </text>
        </g>
      );

    case 'capacitor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#162130" stroke="#334155" strokeWidth={1.2} />
          <circle cx={width / 2} cy={32} r={19} fill="#1e3a5f" stroke="#cbd5e1" strokeWidth={1.5} />
          <path d={`M ${width / 2 - 19} 32 A 19 19 0 0 0 ${width / 2 + 19} 32`} fill="none" stroke="#94a3b8" strokeWidth={1} />
          <text x={width / 2} y={35} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            100µF
          </text>
          <text x={width / 2} y={60} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );

    case 'diode':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#2b3748" strokeWidth={1} />
          <line x1={0} y1={23} x2={26} y2={23} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={82} y1={23} x2={108} y2={23} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={26} y={13} width={56} height={20} rx={4} fill="#0f172a" stroke="#475569" strokeWidth={1} />
          <rect x={66} y={13} width={8} height={20} fill="#cbd5e1" />
          <text x={54} y={42} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · 1N4007
          </text>
        </g>
      );

    case 'battery-9v':
      return (
        <g>
          <rect x={6} y={10} width={width - 12} height={height - 16} rx={6} fill="#18181b" stroke="#52525b" strokeWidth={1.5} />
          <rect x={6} y={10} width={width - 12} height={36} rx={5} fill="#d97706" />
          <rect x={24} y={0} width={12} height={10} rx={2} fill="#eab308" />
          <rect x={60} y={0} width={12} height={10} rx={2} fill="#94a3b8" />
          <text x={width / 2} y={76} textAnchor="middle" fill="#f8fafc" fontSize="18" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            9V
          </text>
          <text x={width / 2} y={96} textAnchor="middle" fill="#fbbf24" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · DC
          </text>
        </g>
      );

    case 'npn-transistor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#161d27" stroke="#334155" strokeWidth={1.2} />
          <path d="M 24 44 A 22 22 0 0 1 68 44 Z" fill="#0f172a" stroke="#64748b" strokeWidth={1.4} />
          <text x={width / 2} y={39} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            2N2222
          </text>
          <text x={width / 2} y={59} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · NPN
          </text>
        </g>
      );

    case 'ic-555':
      return (
        <g>
          <rect x={18} y={6} width={width - 36} height={height - 12} rx={4} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <circle cx={32} cy={18} r={3} fill="#cbd5e1" />
          <text x={width / 2} y={40} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            NE555
          </text>
          <text x={width / 2} y={56} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · DIP-8
          </text>
        </g>
      );

    case 'buzzer':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141a23" stroke="#334155" strokeWidth={1.2} />
          <circle cx={width / 2} cy={34} r={22} fill="#0f172a" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={width / 2} cy={34} r={6} fill="#d4af37" />
          <text x={width / 2} y={62} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · Piezo
          </text>
        </g>
      );

    case 'servo':
      return (
        <g>
          <rect x={6} y={14} width={width - 12} height={46} rx={5} fill="#1d4ed8" stroke="#60a5fa" strokeWidth={1.2} />
          <circle cx={34} cy={36} r={11} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.2} />
          <rect x={28} y={18} width={12} height={36} rx={3} fill="#f8fafc" opacity={0.9} />
          <text x={74} y={40} textAnchor="middle" fill="#eff6ff" fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            SG90
          </text>
          <text x={width / 2} y={68} textAnchor="middle" fill="#bfdbfe" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · Servo
          </text>
        </g>
      );

    case 'oled-display':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1e3a8a" stroke="#60a5fa" strokeWidth={1.2} />
          <rect x={14} y={6} width={width - 28} height={8} rx={2} fill="#0f172a" stroke="#eab308" strokeWidth={0.6} />
          <rect x={10} y={20} width={width - 20} height={58} rx={3} fill="#05080f" stroke="#334155" strokeWidth={1} />
          <text x={width / 2} y={36} textAnchor="middle" fill="#facc15" fontSize="8" fontFamily="JetBrains Mono, monospace">
            I2C 0x3C · OLED
          </text>
          <text x={width / 2} y={54} textAnchor="middle" fill="#22d3ee" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            STATUS: READY
          </text>
          <text x={width / 2} y={90} textAnchor="middle" fill="#e2e8f0" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · 128×64
          </text>
        </g>
      );

    case 'lcd-16x2':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#0f5c3e" stroke="#34d399" strokeWidth={1.2} />
          <rect x={14} y={12} width={width - 28} height={48} rx={3} fill="#9bd12f" stroke="#0f172a" strokeWidth={2} />
          <text x={26} y={32} fill="#142608" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            RoboVolt Ready
          </text>
          <text x={26} y={50} fill="#142608" fontSize="10" fontFamily="JetBrains Mono, monospace">
            I2C LCD  16x2
          </text>
          <text x={width / 2} y={74} textAnchor="middle" fill="#d1fae5" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · HD44780
          </text>
        </g>
      );

    case 'toggle-switch':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1a222d" stroke="#475569" strokeWidth={1.2} />
          <rect x={16} y={16} width={width - 32} height={22} rx={3} fill="#94a3b8" />
          <rect x={24} y={19} width={22} height={16} rx={2} fill="#0f172a" />
          <text x={width / 2} y={48} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · SPDT
          </text>
        </g>
      );

    case 'pir-sensor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#15803d" stroke="#4ade80" strokeWidth={1.2} />
          <circle cx={width / 2} cy={38} r={26} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1.5} />
          <circle cx={width / 2} cy={38} r={14} fill="none" stroke="#cbd5e1" strokeWidth={1} strokeDasharray="3 3" />
          <text x={width / 2} y={76} textAnchor="middle" fill="#dcfce7" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · PIR
          </text>
        </g>
      );

    case 'arduino-nano':
      return (
        <g>
          <rect width={width} height={height} rx={5} fill="#0f5e70" stroke="#22d3ee" strokeWidth={1.2} />
          <rect x={-4} y={24} width={22} height={28} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <rect x={68} y={24} width={26} height={26} rx={2} fill="#0f172a" stroke="#475569" strokeWidth={1} transform="rotate(45 81 37)" />
          <text x={118} y={32} textAnchor="middle" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Nano
          </text>
          <text x={118} y={54} textAnchor="middle" fill="#a5f3fc" fontSize="7" fontFamily="JetBrains Mono, monospace">
            {label} · 5V
          </text>
        </g>
      );

    case 'breadboard-full':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1.5} />
          <line x1={16} y1={14} x2={width / 2 - 12} y2={14} stroke="#dc2626" strokeWidth={2} />
          <line x1={width / 2 + 12} y1={14} x2={width - 16} y2={14} stroke="#dc2626" strokeWidth={2} />
          <line x1={16} y1={26} x2={width / 2 - 12} y2={26} stroke="#2563eb" strokeWidth={2} />
          <line x1={width / 2 + 12} y1={26} x2={width - 16} y2={26} stroke="#2563eb" strokeWidth={2} />
          <line x1={16} y1={height - 26} x2={width / 2 - 12} y2={height - 26} stroke="#dc2626" strokeWidth={2} />
          <line x1={width / 2 + 12} y1={height - 26} x2={width - 16} y2={height - 26} stroke="#dc2626" strokeWidth={2} />
          <line x1={16} y1={height - 14} x2={width / 2 - 12} y2={height - 14} stroke="#2563eb" strokeWidth={2} />
          <line x1={width / 2 + 12} y1={height - 14} x2={width - 16} y2={height - 14} stroke="#2563eb" strokeWidth={2} />
          <rect x={16} y={55} width={width - 32} height={12} rx={2} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.8} />
          {Array.from({ length: 21 }).map((_, col) => {
            const cx = 24 + col * 14.8;
            return (
              <g key={col} fill="#0f172a">
                <rect x={cx - 1.5} y={38} width={3} height={3} />
                <rect x={cx - 1.5} y={46} width={3} height={3} />
                <rect x={cx - 1.5} y={74} width={3} height={3} />
                <rect x={cx - 1.5} y={82} width={3} height={3} />
              </g>
            );
          })}
          <rect x={width / 2 - 80} y={53} width={160} height={16} rx={3} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.8} />
          <text x={width / 2} y={64} textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {label} · White 830-pt
          </text>
        </g>
      );

    case 'ceramic-capacitor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#2b3748" strokeWidth={1} />
          <line x1={0} y1={31} x2={22} y2={31} stroke="#94a3b8" strokeWidth={2} />
          <line x1={60} y1={31} x2={82} y2={31} stroke="#94a3b8" strokeWidth={2} />
          <circle cx={width / 2} cy={28} r={16} fill="#d97706" stroke="#fbbf24" strokeWidth={1.2} />
          <text x={width / 2} y={31} textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            104
          </text>
          <text x={width / 2} y={55} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );

    case 'inductor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#2b3748" strokeWidth={1} />
          <line x1={0} y1={24} x2={22} y2={24} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={90} y1={24} x2={112} y2={24} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={22} y={12} width={68} height={24} rx={8} fill="#0d9488" stroke="#2dd4bf" strokeWidth={1} />
          <rect x={36} y={12} width={6} height={24} fill="#78350f" />
          <rect x={52} y={12} width={6} height={24} fill="#0f172a" />
          <rect x={68} y={12} width={6} height={24} fill="#78350f" />
          <text x={56} y={44} textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · 100µH
          </text>
        </g>
      );

    case 'relay-module':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#0f5c3e" stroke="#34d399" strokeWidth={1.2} />
          <rect x={22} y={12} width={66} height={54} rx={4} fill="#0284c7" stroke="#7dd3fc" strokeWidth={1} />
          <text x={55} y={36} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            SONGLE
          </text>
          <text x={55} y={50} textAnchor="middle" fill="#e0f2fe" fontSize="7" fontFamily="JetBrains Mono, monospace">
            5V RELAY
          </text>
          <rect x={96} y={14} width={22} height={58} rx={3} fill="#16a34a" stroke="#bbf7d0" strokeWidth={1} />
          <text x={width / 2} y={78} textAnchor="middle" fill="#d1fae5" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · 10A
          </text>
        </g>
      );

    case 'coin-cell':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#161f2b" stroke="#334155" strokeWidth={1.2} />
          <circle cx={width / 2} cy={44} r={30} fill="#cbd5e1" stroke="#64748b" strokeWidth={2} />
          <text x={width / 2} y={42} textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            CR2032
          </text>
          <text x={width / 2} y={54} textAnchor="middle" fill="#334155" fontSize="8" fontFamily="JetBrains Mono, monospace">
            3V +
          </text>
          <text x={width / 2} y={84} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );

    case 'buck-converter':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1d4ed8" stroke="#60a5fa" strokeWidth={1.2} />
          <circle cx={28} cy={44} r={14} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={54} y={18} width={28} height={24} rx={2} fill="#2563eb" stroke="#93c5fd" strokeWidth={1} />
          <circle cx={73} cy={26} r={3} fill="#eab308" />
          <rect x={92} y={24} width={34} height={34} rx={4} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
          <text x={width / 2} y={74} textAnchor="middle" fill="#dbeafe" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · LM2596
          </text>
        </g>
      );

    case 'mosfet':
    case 'voltage-regulator':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#151d28" stroke="#334155" strokeWidth={1.2} />
          <rect x={22} y={12} width={52} height={18} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <circle cx={width / 2} cy={21} r={5} fill="#0f172a" />
          <rect x={22} y={30} width={52} height={34} rx={2} fill="#0f172a" stroke="#475569" strokeWidth={1} />
          <text x={width / 2} y={50} textAnchor="middle" fill="#e2e8f0" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {kind === 'mosfet' ? 'IRLZ44N' : 'L7805CV'}
          </text>
          <text x={width / 2} y={76} textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · TO-220
          </text>
        </g>
      );

    case 'op-amp':
      return (
        <g>
          <rect x={18} y={6} width={width - 36} height={height - 12} rx={4} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <circle cx={32} cy={18} r={3} fill="#cbd5e1" />
          <text x={width / 2} y={40} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            LM358
          </text>
          <text x={width / 2} y={56} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {label} · Op-Amp
          </text>
        </g>
      );

    case 'rgb-led':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#141b24" stroke="#334155" strokeWidth={1.2} />
          {ledLit && <circle cx={width / 2} cy={34} r={22} fill="rgba(168,85,247,0.4)" />}
          <circle cx={width / 2} cy={34} r={14} fill={ledLit ? '#f3e8ff' : '#2d2638'} stroke={ledLit ? '#c084fc' : '#524763'} strokeWidth={2} />
          <circle cx={width / 2 - 5} cy={32} r={3} fill="#ef4444" opacity={ledLit ? 1 : 0.25} />
          <circle cx={width / 2 + 5} cy={32} r={3} fill="#22c55e" opacity={ledLit ? 1 : 0.25} />
          <circle cx={width / 2} cy={39} r={3} fill="#38bdf8" opacity={ledLit ? 1 : 0.25} />
          <text x={width / 2} y={66} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · RGB
          </text>
        </g>
      );

    case 'dc-motor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#151f2b" stroke="#334155" strokeWidth={1.2} />
          <rect x={16} y={16} width={66} height={46} rx={6} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.4} />
          <rect x={82} y={33} width={22} height={12} rx={2} fill="#94a3b8" />
          <text x={49} y={42} textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
          <text x={width / 2} y={71} textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            DC Motor
          </text>
        </g>
      );

    case 'stepper-motor':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#151f2b" stroke="#334155" strokeWidth={1.2} />
          <circle cx={width / 2} cy={40} r={30} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={width / 2} cy={34} r={6} fill="#eab308" />
          <rect x={width / 2 - 22} y={66} width={44} height={22} rx={3} fill="#2563eb" stroke="#93c5fd" strokeWidth={1} />
          <text x={width / 2} y={80} textAnchor="middle" fill="#eff6ff" fontSize="7" fontFamily="JetBrains Mono, monospace">
            28BYJ
          </text>
        </g>
      );

    case 'seven-segment':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#181a20" stroke="#64748b" strokeWidth={1.5} />
          <rect x={22} y={14} width={40} height={8} rx={3} fill="#ef4444" />
          <rect x={58} y={22} width={8} height={28} rx={3} fill="#ef4444" />
          <rect x={58} y={56} width={8} height={28} rx={3} fill="#ef4444" />
          <rect x={22} y={84} width={40} height={8} rx={3} fill="#ef4444" />
          <rect x={16} y={22} width={8} height={28} rx={3} fill="#ef4444" />
          <rect x={22} y={50} width={40} height={8} rx={3} fill="#ef4444" />
          <circle cx={72} cy={88} r={4} fill="#ef4444" />
          <text x={width / 2} y={96} textAnchor="middle" fill="#94a3b8" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );

    case 'joystick':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1a222d" stroke="#475569" strokeWidth={1.2} />
          <text x={width / 2} y={12} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · XY
          </text>
          <rect x={24} y={18} width={64} height={62} rx={4} fill="#334155" stroke="#64748b" strokeWidth={1} />
          <circle cx={width / 2} cy={49} r={22} fill="#0f172a" stroke="#94a3b8" strokeWidth={1.5} />
          <circle cx={width / 2} cy={49} r={11} fill="#1e293b" stroke="#475569" strokeWidth={1} />
        </g>
      );

    case 'keypad-4x4':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1e293b" stroke="#475569" strokeWidth={1.4} />
          {['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'].map((k, idx) => {
            const col = idx % 4;
            const row = Math.floor(idx / 4);
            return (
              <g key={k}>
                <rect
                  x={10 + col * 25.5}
                  y={8 + row * 24.5}
                  width={22}
                  height={21}
                  rx={3}
                  fill={col === 3 ? '#b91c1c' : '#1d4ed8'}
                  stroke="#e2e8f0"
                  strokeWidth={0.8}
                />
                <text
                  x={21 + col * 25.5}
                  y={22 + row * 24.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {k}
                </text>
              </g>
            );
          })}
          <text x={width / 2} y={115} textAnchor="middle" fill="#cbd5e1" fontSize="7" fontFamily="JetBrains Mono, monospace">
            {label} · 4×4
          </text>
        </g>
      );

    case 'soil-sensor':
      return (
        <g>
          <rect x={10} y={8} width={58} height={30} rx={4} fill="#1f2937" stroke="#64748b" strokeWidth={1.2} />
          <rect x={16} y={38} width={16} height={76} rx={4} fill="#d4af37" stroke="#eab308" strokeWidth={1} />
          <rect x={46} y={38} width={16} height={76} rx={4} fill="#d4af37" stroke="#eab308" strokeWidth={1} />
          <text x={width / 2} y={26} textAnchor="middle" fill="#f8fafc" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );

    case 'mpu6050':
      return (
        <g>
          <rect width={width} height={height} rx={6} fill="#1e3a8a" stroke="#60a5fa" strokeWidth={1.2} />
          <rect x={42} y={32} width={28} height={22} rx={2} fill="#0f172a" stroke="#475569" strokeWidth={1} />
          <text x={width / 2} y={25} textAnchor="middle" fill="#93c5fd" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            GY-521
          </text>
          <text x={width / 2} y={66} textAnchor="middle" fill="#f8fafc" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {label} · MPU6050
          </text>
        </g>
      );
  }
}
