import { COMPONENT_MAP } from '../../lib/circuitLogic';
import type { CircuitComponent, ComponentKind } from '../../types';

/** 1px in 2D schematic coordinates = 0.025 meters (2.5 cm scaled visual unit) on the 3D bench */
export const WORLD_SCALE = 0.025;
export const CANVAS_2D_WIDTH = 680;
export const CANVAS_2D_HEIGHT = 480;

/**
 * Returns the physical PCB/socket top height where a Dupont jumper wire terminates
 * for a given component kind.
 */
export function getPinSocketHeight(kind: ComponentKind): number {
  switch (kind) {
    case 'arduino-uno':
      return 0.56;
    case 'esp32':
      return 0.44;
    case 'rpi-pico':
      return 0.36;
    case 'raspberry-pi-5':
      return 0.62;
    case 'breadboard':
    case 'breadboard-mini':
      return 0.34;
    case 'resistor':
    case 'diode':
    case 'ldr':
      return 0.24;
    case 'capacitor':
      return 0.28;
    case 'battery-9v':
      return 0.72;
    case 'npn-transistor':
    case 'ic-555':
      return 0.26;
    case 'led-red':
    case 'led-cyan':
    case 'led-green':
    case 'led-yellow':
      return 0.24;
    case 'buzzer':
    case 'servo':
    case 'oled-display':
    case 'lcd-16x2':
      return 0.3;
    case 'push-button':
    case 'toggle-switch':
    case 'potentiometer':
    case 'dht22':
    case 'hc-sr04':
    case 'pir-sensor':
      return 0.26;
    case 'arduino-nano':
      return 0.44;
    case 'breadboard-full':
      return 0.34;
    case 'ceramic-capacitor':
    case 'inductor':
    case 'rgb-led':
    case 'mosfet':
    case 'voltage-regulator':
    case 'op-amp':
      return 0.26;
    case 'coin-cell':
      return 0.28;
    case 'relay-module':
    case 'buck-converter':
      return 0.32;
    case 'dc-motor':
    case 'stepper-motor':
      return 0.28;
    case 'seven-segment':
      return 0.38;
    case 'joystick':
    case 'keypad-4x4':
    case 'soil-sensor':
    case 'mpu6050':
      return 0.26;
  }
}

/** Converts a 2D canvas coordinate (top-left origin) to 3D workbench X/Z (centered). */
export function canvasToWorldXZ(x2d: number, y2d: number): { x: number; z: number } {
  return {
    x: (x2d - CANVAS_2D_WIDTH / 2) * WORLD_SCALE,
    z: (y2d - CANVAS_2D_HEIGHT / 2) * WORLD_SCALE,
  };
}

/** Converts a 3D workbench X/Z point back to 2D canvas coordinates (top-left origin). */
export function worldToCanvasXY(x3d: number, z3d: number): { x: number; y: number } {
  return {
    x: x3d / WORLD_SCALE + CANVAS_2D_WIDTH / 2,
    y: z3d / WORLD_SCALE + CANVAS_2D_HEIGHT / 2,
  };
}

/** Returns the 3D world center position for a component placed on the workbench mat. */
export function getComponentWorldCenter(comp: CircuitComponent): { x: number; z: number } {
  const def = COMPONENT_MAP[comp.kind];
  return canvasToWorldXZ(comp.x + def.width / 2, comp.y + def.height / 2);
}

/** Returns the exact 3D world pin socket anchor point for realistic Dupont wire termination. */
export function getPinWorldPosition(
  comp: CircuitComponent,
  pinId: string
): { x: number; y: number; z: number } | null {
  const def = COMPONENT_MAP[comp.kind];
  if (!def) return null;
  const pin = def.pins.find((p) => p.id === pinId);
  if (!pin) return null;
  const xz = canvasToWorldXZ(comp.x + pin.x, comp.y + pin.y);
  return {
    x: xz.x,
    y: getPinSocketHeight(comp.kind),
    z: xz.z,
  };
}
