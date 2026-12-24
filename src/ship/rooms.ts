export type RoomId =
  | 'bridge'
  | 'corridor'
  | 'hydroponics'
  | 'observatory'
  | 'lounge'
  | 'cryobay'
  | 'airlock'
  | 'engineering';

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SpawnPoint {
  position: [number, number, number];
  rotationY: number; // degrees
}

export interface RoomDefinition {
  id: RoomId;
  file: string;
  title: string;
  shortTitle: string;
  deck: string;
  summary: string;
  accentHex: string;
  connections: RoomId[];
  bounds: RoomBounds;
  obstacles: ObstacleBox[];
  defaultSpawn: SpawnPoint;
  spawnFrom: Partial<Record<RoomId, SpawnPoint>>;
  mapPos: { x: number; y: number };
}

/**
 * Shared analytical terrain height function for the expanded 30m x 26m Botanical Bio-Dome.
 * Zones:
 *  - East Arrival Terrace (x >= 10.5): flat y = 0 for bulkhead doorways
 *  - Water Lagoon Valley (center ~ (3.4, 4.4)): gentle dip down to y = -0.68m (water surface y = -0.14m)
 *  - Hills & Overlook Zone (South-West x in [-14..-2], z in [2..12]): rolling scenic hills up to y = +2.65m
 *  - Forest Zone (North-West x in [-14..-1], z in [-12..-1]): mossy undulating forest terrain y in [0.15..1.05m]
 *  - Meadows & Hydroponics Fields (North-East x in [0..10], z in [-12..-2]): sunlit rolling meadow y in [0.05..0.52m]
 */
export function getHydroponicsHeight(x: number, z: number): number {
  // Smooth blend to 0 on the East arrival deck (x >= 10.4)
  const terraceFactor = Math.max(0, Math.min(1, (11.2 - x) / 2.6));
  const smoothTerrace = terraceFactor * terraceFactor * (3 - 2 * terraceFactor);
  if (smoothTerrace <= 0.001) return 0;

  // 1. South-West Rolling Hills Zone (tall scenic summit + ridge + knoll)
  const hillMain = 2.65 * Math.exp(-(((x + 8.6) * (x + 8.6)) / 24 + ((z - 7.0) * (z - 7.0)) / 20));
  const hillRidge = 1.65 * Math.exp(-(((x + 3.8) * (x + 3.8)) / 15 + ((z - 9.4) * (z - 9.4)) / 14));
  const hillWest = 1.35 * Math.exp(-(((x + 11.4) * (x + 11.4)) / 16 + ((z - 1.6) * (z - 1.6)) / 16));

  // 2. North-West Forest Undulations
  const forestKnoll = 0.92 * Math.exp(-(((x + 8.2) * (x + 8.2)) / 26 + ((z + 6.4) * (z + 6.4)) / 22));
  const forestEdge = 0.55 * Math.exp(-(((x + 12.2) * (x + 12.2)) / 18 + ((z + 10.0) * (z + 10.0)) / 16));

  // 3. North-East Sunlit Fields gentle swell
  const fieldSwell = 0.44 * Math.exp(-(((x - 4.4) * (x - 4.4)) / 28 + ((z + 6.8) * (z + 6.8)) / 20));

  // 4. Water Lagoon Basin (Center-South-East around (3.4, 4.4))
  const pondDistSq = ((x - 3.4) * (x - 3.4)) / 21.5 + ((z - 4.4) * (z - 4.4)) / 14.5;
  const pondDip = -0.82 * Math.exp(-pondDistSq * 1.45);

  // Subtle natural micro-undulation
  const ripple = 0.08 * Math.sin(x * 0.42) * Math.cos(z * 0.38);

  const rawHeight = hillMain + hillRidge + hillWest + forestKnoll + forestEdge + fieldSwell + pondDip + ripple;
  return rawHeight * smoothTerrace;
}

export function getRoomFloorHeight(roomId: RoomId, x: number, z: number): number {
  if (roomId === 'hydroponics') {
    // Keep wooden footbridge deck across the narrow west edge of the lagoon elevated cleanly above water
    if (x >= -1.2 && x <= 1.2 && z >= 2.1 && z <= 6.7) {
      const bridgeArc = Math.cos(((z - 4.4) / 2.3) * (Math.PI / 2));
      return Math.max(getHydroponicsHeight(x, z), 0.14 + bridgeArc * 0.28);
    }
    return getHydroponicsHeight(x, z);
  }
  return 0;
}

export const ROOMS: Record<RoomId, RoomDefinition> = {
  bridge: {
    id: 'bridge',
    file: 'index.html',
    title: 'Капитанский мостик',
    shortTitle: 'Мостик',
    deck: 'Палуба 1 · Носовой сектор',
    summary: 'Панорамный обзор, штурманский пульт и управление гиперпрыжком.',
    accentHex: '#38bdf8',
    connections: ['corridor', 'observatory', 'hydroponics'],
    bounds: { minX: -5.1, maxX: 5.1, minZ: -4.1, maxZ: 4.8 },
    obstacles: [
      { minX: -3.2, maxX: 3.2, minZ: -2.85, maxZ: -1.25 },
      { minX: -1.65, maxX: -0.45, minZ: -1.35, maxZ: -0.35 },
      { minX: 0.45, maxX: 1.65, minZ: -1.35, maxZ: -0.35 },
      { minX: -0.54, maxX: 0.54, minZ: 0.52, maxZ: 1.42 },
    ],
    defaultSpawn: { position: [0, 0, 2.5], rotationY: 0 },
    spawnFrom: {
      corridor: { position: [0, 0, 4.1], rotationY: 0 },
      observatory: { position: [4.2, 0, 1.6], rotationY: 82 },
      hydroponics: { position: [-4.2, 0, 1.6], rotationY: -82 },
    },
    mapPos: { x: 50, y: 12 },
  },
  corridor: {
    id: 'corridor',
    file: 'corridor.html',
    title: 'Центральный коридор',
    shortTitle: 'Коридор',
    deck: 'Палуба 1 · Главная галерея',
    summary: 'Центральный переход, соединяющий все отсеки корабля.',
    accentHex: '#60a5fa',
    connections: ['bridge', 'hydroponics', 'observatory', 'lounge', 'cryobay', 'airlock', 'engineering'],
    bounds: { minX: -2.35, maxX: 2.35, minZ: -6.85, maxZ: 6.85 },
    obstacles: [],
    defaultSpawn: { position: [0, 0, 0], rotationY: 0 },
    spawnFrom: {
      bridge: { position: [0, 0, -6.2], rotationY: 180 },
      engineering: { position: [0, 0, 6.2], rotationY: 0 },
      hydroponics: { position: [-1.85, 0, -4.4], rotationY: -90 },
      observatory: { position: [1.85, 0, -4.4], rotationY: 90 },
      lounge: { position: [1.85, 0, 0], rotationY: 90 },
      cryobay: { position: [1.85, 0, 4.4], rotationY: 90 },
      airlock: { position: [-1.85, 0, 4.4], rotationY: -90 },
    },
    mapPos: { x: 50, y: 50 },
  },
  hydroponics: {
    id: 'hydroponics',
    file: 'hydroponics.html',
    title: 'Ботанический биокупол',
    shortTitle: 'Биокупол',
    deck: 'Палуба 1 · Левый биопарк (780 м²)',
    summary: 'Огромный многозонный сад: лес, цветущие поля, лагуна и высокие холмы.',
    accentHex: '#34d399',
    connections: ['bridge', 'corridor'],
    bounds: { minX: -14.0, maxX: 13.8, minZ: -12.0, maxZ: 12.0 },
    obstacles: [
      // Northern hydroponic tower terrace row
      { minX: 0.4, maxX: 9.8, minZ: -12.4, maxZ: -10.3 },
    ],
    defaultSpawn: { position: [12.4, 0, 0.2], rotationY: 90 },
    spawnFrom: {
      bridge: { position: [12.8, 0, -3.2], rotationY: 95 },
      corridor: { position: [12.8, 0, 3.2], rotationY: 85 },
    },
    mapPos: { x: 17, y: 31 },
  },
  observatory: {
    id: 'observatory',
    file: 'observatory.html',
    title: 'Обсерватория',
    shortTitle: 'Обсерватория',
    deck: 'Палуба 1 · Правый купол',
    summary: 'Стеклянный купол с видом на планету и голографический планетарий.',
    accentHex: '#818cf8',
    connections: ['bridge', 'corridor'],
    bounds: { minX: -4.6, maxX: 4.7, minZ: -4.5, maxZ: 4.5 },
    obstacles: [
      { minX: -0.95, maxX: 1.85, minZ: -1.4, maxZ: 1.4 },
    ],
    defaultSpawn: { position: [-3.4, 0, 0.4], rotationY: -90 },
    spawnFrom: {
      bridge: { position: [-4.0, 0, -2.0], rotationY: -95 },
      corridor: { position: [-4.0, 0, 2.4], rotationY: -82 },
    },
    mapPos: { x: 83, y: 24 },
  },
  lounge: {
    id: 'lounge',
    file: 'lounge.html',
    title: 'Кают-компания и камбуз',
    shortTitle: 'Камбуз',
    deck: 'Палуба 1 · Правый борт',
    summary: 'Уютный отсек отдыха, камбуз с синтезатором напитков и столики экипажа.',
    accentHex: '#fbbf24',
    connections: ['corridor', 'cryobay'],
    bounds: { minX: -4.9, maxX: 4.8, minZ: -4.6, maxZ: 4.6 },
    obstacles: [
      { minX: -2.4, maxX: 3.4, minZ: -5.4, maxZ: -3.2 },
      { minX: 0.4, maxX: 3.4, minZ: -0.7, maxZ: 1.3 },
      { minX: -2.8, maxX: -0.4, minZ: 1.2, maxZ: 3.2 },
    ],
    defaultSpawn: { position: [-3.8, 0, -0.4], rotationY: -85 },
    spawnFrom: {
      corridor: { position: [-4.2, 0, -0.6], rotationY: -90 },
      cryobay: { position: [0.4, 0, 4.0], rotationY: 0 },
    },
    mapPos: { x: 83, y: 50 },
  },
  cryobay: {
    id: 'cryobay',
    file: 'cryobay.html',
    title: 'Криоотсек',
    shortTitle: 'Криоотсек',
    deck: 'Палуба 1 · Кормовой правый борт',
    summary: 'Шесть стазис-капсул экипажа с терминалом диагностики.',
    accentHex: '#22d3ee',
    connections: ['corridor', 'lounge'],
    bounds: { minX: -4.9, maxX: 4.5, minZ: -4.4, maxZ: 4.4 },
    obstacles: [
      { minX: -3.2, maxX: 4.4, minZ: -4.8, maxZ: -2.05 },
      { minX: -3.2, maxX: 4.4, minZ: 2.05, maxZ: 4.8 },
      { minX: 4.5, maxX: 6.0, minZ: -1.5, maxZ: 1.5 },
    ],
    defaultSpawn: { position: [-4.2, 0, 0], rotationY: -90 },
    spawnFrom: {
      corridor: { position: [-4.4, 0, 0], rotationY: -90 },
      lounge: { position: [-4.2, 0, -3.5], rotationY: -45 },
    },
    mapPos: { x: 83, y: 74 },
  },
  airlock: {
    id: 'airlock',
    file: 'airlock.html',
    title: 'Шлюзовая камера',
    shortTitle: 'Шлюз',
    deck: 'Палуба 2 · Левый борт',
    summary: 'Стыковочный узел, скафандры и бронезаслонка открытого космоса.',
    accentHex: '#fb923c',
    connections: ['corridor', 'engineering'],
    bounds: { minX: -4.0, maxX: 4.5, minZ: -4.2, maxZ: 4.4 },
    obstacles: [
      { minX: -5.6, maxX: -4.1, minZ: -2.4, maxZ: 2.3 },
    ],
    defaultSpawn: { position: [3.6, 0, -1.5], rotationY: 75 },
    spawnFrom: {
      corridor: { position: [4.0, 0, -1.6], rotationY: 78 },
      engineering: { position: [0, 0, 4.0], rotationY: 0 },
    },
    mapPos: { x: 17, y: 69 },
  },
  engineering: {
    id: 'engineering',
    file: 'engineering.html',
    title: 'Инженерный отсек',
    shortTitle: 'Реактор',
    deck: 'Палуба 2 · Кормовой сектор',
    summary: 'Термоядерное ядро, магнитные кольца и режимы мощности двигателя.',
    accentHex: '#f59e0b',
    connections: ['corridor', 'airlock'],
    bounds: { minX: -5.3, maxX: 5.3, minZ: -5.4, maxZ: 5.3 },
    obstacles: [
      { minX: -2.65, maxX: 2.65, minZ: -2.15, maxZ: 3.15 },
      { minX: -1.35, maxX: 1.35, minZ: -3.75, maxZ: -2.45 },
    ],
    defaultSpawn: { position: [0, 0, -4.6], rotationY: 180 },
    spawnFrom: {
      corridor: { position: [0, 0, -5.0], rotationY: 180 },
      airlock: { position: [-4.6, 0, 1.2], rotationY: -90 },
    },
    mapPos: { x: 50, y: 88 },
  },
};

export const ROOM_ORDER: RoomId[] = [
  'bridge',
  'corridor',
  'hydroponics',
  'observatory',
  'lounge',
  'cryobay',
  'airlock',
  'engineering',
];

export const SHIP_EDGES: Array<[RoomId, RoomId]> = [
  ['bridge', 'corridor'],
  ['bridge', 'hydroponics'],
  ['bridge', 'observatory'],
  ['corridor', 'hydroponics'],
  ['corridor', 'observatory'],
  ['corridor', 'lounge'],
  ['corridor', 'cryobay'],
  ['corridor', 'airlock'],
  ['corridor', 'engineering'],
  ['lounge', 'cryobay'],
  ['airlock', 'engineering'],
];

export function isPointWalkable(roomId: RoomId, x: number, z: number): boolean {
  const room = ROOMS[roomId];
  if (!room) return false;
  if (
    x < room.bounds.minX ||
    x > room.bounds.maxX ||
    z < room.bounds.minZ ||
    z > room.bounds.maxZ
  ) {
    return false;
  }
  // Observatory dome has a curved perimeter on the +X (space-facing) side
  if (roomId === 'observatory' && x > -1.0 && Math.hypot(x, z) > 5.05) {
    return false;
  }
  // Hydroponics Water Lagoon: cannot stand underwater (y < -0.14) unless standing on the wooden footbridge!
  if (roomId === 'hydroponics') {
    const onBridge = x >= -1.1 && x <= 1.1 && z >= 2.1 && z <= 6.7;
    if (!onBridge && getHydroponicsHeight(x, z) < -0.16) {
      return false;
    }
  }
  for (const box of room.obstacles) {
    if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ) {
      return false;
    }
  }
  return true;
}

const VISITED_KEY = 'aurora9_visited_rooms_v1';

export function markRoomVisited(roomId: RoomId): RoomId[] {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    const parsed: RoomId[] = raw ? JSON.parse(raw) : [];
    const set = new Set<RoomId>(parsed);
    set.add(roomId);
    const list = Array.from(set);
    localStorage.setItem(VISITED_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [roomId];
  }
}

export function getVisitedRooms(): RoomId[] {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function buildRoomUrl(targetRoom: RoomId, fromRoom?: RoomId): string {
  const def = ROOMS[targetRoom];
  const url = new URL(`./${def.file}`, window.location.href);
  url.search = '';
  if (fromRoom) {
    url.searchParams.set('from', fromRoom);
  }
  return url.toString();
}

export function getRoomIdFromPathname(pathname: string): RoomId | null {
  const clean = pathname.split('/').pop() || 'index.html';
  for (const id of ROOM_ORDER) {
    if (ROOMS[id].file === clean) return id;
  }
  if (clean === '' || clean === '/') return 'bridge';
  return null;
}

export function getArrivalContext(currentRoom: RoomId): {
  spawn: SpawnPoint;
  fromRoom: RoomId | null;
} {
  const params = new URLSearchParams(window.location.search);
  const fromParam = params.get('from') as RoomId | null;
  const def = ROOMS[currentRoom];
  const spawn =
    fromParam && def.spawnFrom[fromParam]
      ? def.spawnFrom[fromParam]!
      : def.defaultSpawn;
  return { spawn, fromRoom: fromParam };
}
