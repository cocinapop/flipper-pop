import type { ScoopHoleId, TargetZoneId } from './types';

export const TABLE_WIDTH = 5.6;
export const TABLE_LENGTH = 10.8;
export const TABLE_TILT_RAD = (6.5 * Math.PI) / 180;
export const BALL_RADIUS = 0.18;

export const PLAYFIELD_LEFT = -2.68;
export const PLAYFIELD_RIGHT = 2.12;
export const SHOOTER_DIVIDER_X = 2.18;
export const SHOOTER_OUTER_X = 2.68;
export const SHOOTER_CENTER_X = 2.44;
export const PLAYFIELD_CENTER_X = (PLAYFIELD_LEFT + PLAYFIELD_RIGHT) * 0.5; // -0.28

export const FLIPPER_LEFT_PIVOT = { x: -1.44, z: 3.86 };
export const FLIPPER_RIGHT_PIVOT = { x: 0.88, z: 3.86 };
export const FLIPPER_LENGTH = 0.88;
export const FLIPPER_LEFT_REST = -0.45;
export const FLIPPER_LEFT_UP = 0.52;
export const FLIPPER_RIGHT_REST = Math.PI + 0.45;
export const FLIPPER_RIGHT_UP = Math.PI - 0.52;

// Smaller upper playfield mini-flippers for keeping the ball in the upper zone & aiming upper shots
export const UPPER_FLIPPER_LEFT_PIVOT = { x: -2.34, z: 0.24 };
export const UPPER_FLIPPER_RIGHT_PIVOT = { x: 1.78, z: 0.24 };
export const UPPER_FLIPPER_LENGTH = 0.58;

export interface BumperDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  color: number;
  emissive: number;
  points: number;
  propKind: 'skillet' | 'pizza' | 'burger';
}

export const BUMPERS: BumperDef[] = [
  { id: 'bumper_yellow', x: -1.08, z: -1.78, radius: 0.44, color: 0xffd000, emissive: 0xff9500, points: 250, propKind: 'skillet' },
  { id: 'bumper_red', x: 0.52, z: -1.90, radius: 0.44, color: 0xff1e56, emissive: 0xff0a45, points: 350, propKind: 'pizza' },
  { id: 'bumper_blue', x: -0.26, z: -0.82, radius: 0.44, color: 0x00d2ff, emissive: 0x0090ff, points: 300, propKind: 'burger' },
];

export interface SlingshotDef {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  cx: number;
  cz: number;
  kickX: number;
  kickZ: number;
}

export const SLINGSHOTS: SlingshotDef[] = [
  {
    id: 'sling_left',
    ax: -1.94, az: 1.88,
    bx: -1.94, bz: 2.66,
    cx: -1.32, cz: 3.05,
    kickX: 8.6, kickZ: -6.3,
  },
  {
    id: 'sling_right',
    ax: 1.38, az: 1.88,
    bx: 1.38, bz: 2.66,
    cx: 0.76, cz: 3.05,
    kickX: -8.6, kickZ: -6.3,
  },
];

export interface StandupTargetDef {
  id: string;
  zone: TargetZoneId;
  x: number;
  z: number;
  angle: number;
  color: number;
  propKind: 'ketchup' | 'mustard' | 'chili' | 'slice' | 'donut' | 'cheese';
}

export const STANDUP_TARGETS: StandupTargetDef[] = [
  { id: 'lt_0', zone: 'left_targets', x: -2.56, z: -1.38, angle: 0.12, color: 0xff2266, propKind: 'ketchup' },
  { id: 'lt_1', zone: 'left_targets', x: -2.58, z: -0.88, angle: 0.0, color: 0xffd000, propKind: 'mustard' },
  { id: 'lt_2', zone: 'left_targets', x: -2.56, z: -0.38, angle: -0.12, color: 0x39ff5a, propKind: 'chili' },
  { id: 'rt_0', zone: 'right_targets', x: 2.00, z: -1.38, angle: -0.12, color: 0x00d8ff, propKind: 'slice' },
  { id: 'rt_1', zone: 'right_targets', x: 2.02, z: -0.88, angle: 0.0, color: 0xff6b00, propKind: 'donut' },
  { id: 'rt_2', zone: 'right_targets', x: 2.00, z: -0.38, angle: 0.12, color: 0xff2a9d, propKind: 'cheese' },
];

export interface RolloverLaneDef {
  id: string;
  x: number;
  z: number;
  label: string;
}

export const TOP_ROLLOVERS: RolloverLaneDef[] = [
  { id: 'top_0', x: -1.05, z: -4.15, label: 'P' },
  { id: 'top_1', x: -0.28, z: -4.22, label: 'O' },
  { id: 'top_2', x: 0.49, z: -4.15, label: 'P' },
];

export interface ScoopHoleDef {
  id: ScoopHoleId;
  name: string;
  pairId: ScoopHoleId;
  x: number;
  z: number;
  radius: number;
  color: number;
  emissive: number;
  ejectVx: number;
  ejectVz: number;
}

export const SCOOP_HOLES: ScoopHoleDef[] = [
  {
    id: 'pasa_platos',
    name: 'PASA-PLATOS',
    pairId: 'tubo_pedidos',
    x: -1.88,
    z: 1.18,
    radius: 0.27,
    color: 0x00f5d4,
    emissive: 0x00e5ff,
    ejectVx: 4.6,
    ejectVz: -6.4,
  },
  {
    id: 'tubo_pedidos',
    name: 'TUBO DE PEDIDOS',
    pairId: 'pasa_platos',
    x: 1.34,
    z: 1.18,
    radius: 0.27,
    color: 0xff2e93,
    emissive: 0xff6b00,
    ejectVx: -4.6,
    ejectVz: -6.4,
  },
];

export const SERVICE_LAMPS: { x: number; z: number }[] = [
  { x: -0.78, z: 1.62 },
  { x: -0.28, z: 1.54 },
  { x: 0.22, z: 1.62 },
];

export const PLAYFIELD_POTS: { x: number; z: number; color: number }[] = [
  { x: -2.26, z: -3.12, color: 0xff5500 },
  { x: 1.70, z: -3.12, color: 0x00d8ff },
];

export interface RampEntryDef {
  id: 'left_ramp' | 'right_ramp';
  x: number;
  z: number;
  radius: number;
  points: [number, number, number][];
  exitVx: number;
  exitVz: number;
}

export const RAMP_ENTRIES: RampEntryDef[] = [
  {
    id: 'left_ramp',
    x: -1.96,
    z: -2.45,
    radius: 0.46,
    points: [
      [-1.96, 0.22, -2.45],
      [-2.18, 0.72, -3.75],
      [-1.45, 0.96, -4.52],
      [-2.28, 0.84, -2.95],
      [-2.38, 0.58, -0.85],
      [-2.35, 0.34, 1.15],
      [-2.31, 0.19, 2.15],
    ],
    exitVx: 0.26,
    exitVz: 2.45,
  },
  {
    id: 'right_ramp',
    x: 1.42,
    z: -2.45,
    radius: 0.46,
    points: [
      [1.42, 0.22, -2.45],
      [1.72, 0.78, -3.58],
      [1.08, 1.26, -4.48],
      [0.24, 1.48, -3.96],
      [0.72, 1.42, -3.12],
      [1.62, 1.22, -3.38],
      [1.92, 0.94, -2.28],
      [1.38, 0.68, -1.08],
      [1.92, 0.46, 0.14],
      [1.52, 0.29, 1.24],
      [1.75, 0.19, 2.15],
    ],
    exitVx: -0.32,
    exitVz: 2.55,
  },
];

// Dispositivo guarda-bolas ("Olla a Presión Lock") con 3 cargas -> Multiball explosivo
export const BALL_LOCK_POS = {
  x: 1.02,
  z: -0.22,
  radius: 0.30,
  ejectVx: -3.8,
  ejectVz: 6.4,
};

// Sartén central retráctil ("Sartén Pop") que emerge del centro del tablero para cocinar bolas
export const SKILLET_POP_POS = {
  x: -0.28,
  z: 0.78,
  radius: 0.54,
};

// Valla protectora temporal en la salida durante Multiball épico
export const DRAIN_BARRIER_POS = {
  x: PLAYFIELD_CENTER_X,
  z: 4.66,
  halfWidth: 0.56,
  halfThick: 0.08,
};

export const CART_TRACK_Z = -3.08;
export const CART_MIN_X = -1.25;
export const CART_MAX_X = 0.69;

export interface InsertArrowDef {
  zone: TargetZoneId;
  x: number;
  z: number;
  rotY: number;
  color: number;
}

export const INSERT_ARROWS: InsertArrowDef[] = [
  { zone: 'left_targets', x: -1.96, z: -0.88, rotY: Math.PI * 0.5, color: 0xff3b9a },
  { zone: 'left_ramp', x: -1.78, z: -1.65, rotY: 0.22, color: 0x6dff6b },
  { zone: 'bumpers', x: -0.28, z: 0.08, rotY: 0.0, color: 0xffe033 },
  { zone: 'right_ramp', x: 1.24, z: -1.65, rotY: -0.22, color: 0x00f5d4 },
  { zone: 'right_targets', x: 1.42, z: -0.88, rotY: -Math.PI * 0.5, color: 0x18dcff },
  { zone: 'top_orbit', x: -0.28, z: -3.45, rotY: 0.0, color: 0x00f5d4 },
];

export interface TargetBeaconAnchor {
  x: number;
  z: number;
  radius: number;
  color: number;
  label: string;
}

export const TARGET_BEACONS: Record<TargetZoneId, TargetBeaconAnchor> = {
  left_targets: { x: -2.42, z: -0.88, radius: 0.62, color: 0xff3b9a, label: 'OBJETIVOS IZQ' },
  left_ramp: { x: -1.96, z: -2.45, radius: 0.56, color: 0x52ff78, label: 'RAMPA IZQ' },
  bumpers: { x: -0.28, z: -1.50, radius: 1.18, color: 0xffe033, label: 'PARACHOQUES' },
  right_ramp: { x: 1.42, z: -2.45, radius: 0.56, color: 0x00f5d4, label: 'RAMPA DER' },
  right_targets: { x: 1.86, z: -0.88, radius: 0.62, color: 0x18dcff, label: 'OBJETIVOS DER' },
  top_orbit: { x: -0.28, z: -4.15, radius: 0.88, color: 0x00f5d4, label: 'CARRIL SUPERIOR' },
  left_lane: { x: -2.15, z: -0.85, radius: 0.55, color: 0xff3b9a, label: 'CARRIL IZQ' },
};
