export type RoomId =
  | 'bridge'
  | 'corridor'
  | 'hydroponics'
  | 'holodeck'
  | 'observatory'
  | 'lounge'
  | 'cryobay'
  | 'airlock'
  | 'engineering';

export type HolodeckProgramId =
  | 'grid'
  | 'castle'
  | 'forest'
  | 'dragon_cave'
  | 'beach'
  | 'beach_sanctuary'
  | 'beach_bodyart';

export function isFantasyProgram(program: HolodeckProgramId): boolean {
  return program === 'castle' || program === 'forest' || program === 'dragon_cave';
}

export function isTropicalProgram(program: HolodeckProgramId): boolean {
  return program === 'beach' || program === 'beach_sanctuary' || program === 'beach_bodyart';
}

export interface HolodeckProgramDef {
  id: HolodeckProgramId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentHex: string;
  fogColor: string;
  fogDensity: number;
  bounds: RoomBounds;
  defaultSpawn: SpawnPoint;
  spawnFromProgram: Partial<Record<HolodeckProgramId, SpawnPoint>>;
}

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

let activeHolodeckProgram: HolodeckProgramId = 'grid';

export function getActiveHolodeckProgram(): HolodeckProgramId {
  return activeHolodeckProgram;
}

export function setActiveHolodeckProgram(program: HolodeckProgramId): void {
  activeHolodeckProgram = program;
}

/**
 * Analytical terrain elevation function for each huge Holodeck fantasy realm.
 * Guarantees 100% flush placement of towers, trees, NPCs, dragons, benches, and VR teleport landing.
 */
export function getHolodeckHeight(program: HolodeckProgramId, x: number, z: number): number {
  if (program === 'grid') return 0;

  if (program === 'castle') {
    // Smooth plateau for the southern arrival meadow & cobblestone road (z in [2..24], x in [-10..18])
    // Castle Citadel Hill rises smoothly in the North (z <= -10) up to +2.4m for the Royal Keep
    const citadelT = Math.max(0, Math.min(1, (-10 - z) / 10));
    const citadelHill = 2.4 * citadelT * citadelT * (3 - 2 * citadelT);

    // Scenic rolling emerald hills along the outer flanks (West, East, South-West)
    const westHill = 3.8 * Math.exp(-(((x + 34) * (x + 34)) / 180 + ((z - 16) * (z - 16)) / 220));
    const eastHill = 4.2 * Math.exp(-(((x - 35) * (x - 35)) / 180 + ((z + 6) * (z + 6)) / 240));
    const northRidge = 3.2 * Math.exp(-(((x - 24) * (x - 24)) / 200 + ((z + 36) * (z + 36)) / 160));
    const swKnoll = 2.1 * Math.exp(-(((x + 26) * (x + 26)) / 160 + ((z + 24) * (z + 24)) / 160));

    // Gentle moat channel at z ≈ -8 on flanks (flattened across the wide stone drawbridge x in [-5..5])
    const bridgeMask = Math.max(0, Math.min(1, (Math.abs(x) - 4.4) / 2.4));
    const moatDip = -0.95 * Math.exp(-(((z + 8.5) * (z + 8.5)) / 7.5)) * bridgeMask * (Math.abs(x) < 23 ? 1 : 0.25);

    // Flatten the south-east holodeck arch terrace around (14, 14) so the exit arch stands cleanly level
    const archDist = Math.hypot(x - 14, z - 14);
    const archFlat = Math.max(0, Math.min(1, (archDist - 4.5) / 4.0));

    const ripple = 0.14 * Math.sin(x * 0.16) * Math.cos(z * 0.16) * archFlat;
    return (citadelHill + (westHill + eastHill + northRidge + swKnoll) * archFlat + moatDip + ripple);
  }

  if (program === 'forest') {
    // Central luminous Spirit Tree glade around (0, -4) stays gently open and terraced
    const centerDist = Math.hypot(x, z + 2);
    const gladeMask = Math.max(0, Math.min(1, (centerDist - 8.5) / 10.0));

    const nwHill = 4.2 * Math.exp(-(((x + 30) * (x + 30)) / 220 + ((z + 28) * (z + 28)) / 220));
    const neHill = 3.6 * Math.exp(-(((x - 30) * (x - 30)) / 200 + ((z + 26) * (z + 26)) / 200));
    const swHill = 3.4 * Math.exp(-(((x + 32) * (x + 32)) / 220 + ((z - 22) * (z - 22)) / 220));
    const seKnoll = 2.4 * Math.exp(-(((x - 28) * (x - 28)) / 180 + ((z - 26) * (z - 26)) / 180));

    // Sparkling fairy reflecting pool in the West-Center glade around (-11, -5)
    const poolDistSq = ((x + 11.5) * (x + 11.5)) / 26 + ((z + 5.5) * (z + 5.5)) / 18;
    const poolDip = -0.82 * Math.exp(-poolDistSq * 1.35);

    // Keep Holodeck Arch terrace at (14, 14) flat
    const archFlat = Math.max(0, Math.min(1, (Math.hypot(x - 14, z - 14) - 4.2) / 3.8));
    const undulation = (0.35 * Math.sin(x * 0.18) * Math.cos(z * 0.15) + 0.16 * Math.sin((x + z) * 0.28)) * gladeMask * archFlat;

    return (nwHill + neHill + swHill + seKnoll) * archFlat + poolDip + undulation;
  }

  // dragon_cave: Volcanic basalt cavern with wide central causeway over molten lava rivers + elevated Dragon Treasure Sanctuary
  if (program === 'dragon_cave') {
    // Central basalt causeway bridge (x in [-5.4..5.4], z in [-5..22]) stays cleanly above lava at y = 0.55
    const onCauseway = Math.abs(x) < 5.6 && z >= -6 && z <= 22;
    // South arrival cavern terrace (z >= 15)
    const southTerraceT = Math.max(0, Math.min(1, (z - 13) / 5));
    const southTerrace = 0.55 * southTerraceT;

    // North-Central Dragon Sanctuary amphitheater (centered at (0, -14))
    const sanctDist = Math.hypot(x * 0.72, z + 14);
    const sanctPlateau = 1.65 * Math.exp(-(sanctDist * sanctDist) / 260);
    // Golden treasure mound right under Ignis at (0, -17)
    const hoardMound = 2.1 * Math.exp(-(((x * x) / 38) + (((z + 17) * (z + 17)) / 32)));

    // Molten lava channels flanking the basalt causeway (z in [-2..14], |x| in [5.6..22])
    const lavaChannelL = -1.15 * Math.exp(-(((x + 13) * (x + 13)) / 42 + ((z - 5) * (z - 5)) / 52));
    const lavaChannelR = -1.15 * Math.exp(-(((x - 13) * (x - 13)) / 42 + ((z - 5) * (z - 5)) / 52));

    // Outer volcanic basalt cliffs rising around perimeter
    const rimDist = Math.hypot(x, z);
    const outerRise = rimDist > 26 ? Math.min(5.2, (rimDist - 26) * 0.32) : 0;

    // Keep Holodeck Arch at (0, 29) flat
    const archFlat = Math.max(0, Math.min(1, (Math.hypot(x, z - 29) - 4.5) / 4.0));
    const raw = southTerrace + sanctPlateau + hoardMound + (lavaChannelL + lavaChannelR) * archFlat + outerRise * archFlat;
    if (onCauseway) {
      return Math.max(0.55, raw);
    }
    return raw;
  }

  // beach: Tropical sunlit sandy bay sloping smoothly into a wide turquoise ocean cove
  if (program === 'beach') {
    // Shoreline curve bows gently around z ≈ 3.0 (north z < 3 is turquoise sea, south z > 3 is golden beach & palm dunes)
    const shoreZ = 3.2 + Math.sin(x * 0.08) * 2.2 - (x * x) * 0.0032;
    const rel = z - shoreZ;
    let baseH = 0;
    if (rel >= 0) {
      // Dry golden beach rising gently toward palm dunes
      baseH = Math.min(2.15, rel * 0.068 + 0.0014 * rel * rel);
    } else {
      // Smooth sandy seabed sloping into wading shallows (-0.3..-0.85m) and deep swim bay (-1.55m)
      baseH = Math.max(-1.65, rel * 0.088);
    }

    // Scenic rocky headland hills framing the far east & west ends of the bay
    const westHeadland = 3.4 * Math.exp(-(((x + 36) * (x + 36)) / 140 + ((z - 12) * (z - 12)) / 240));
    const eastHeadland = 3.1 * Math.exp(-(((x - 36) * (x - 36)) / 140 + ((z - 14) * (z - 14)) / 240));

    // Keep Holodeck Arch terrace at (18, 20) gently flat
    const archFlat = Math.max(0, Math.min(1, (Math.hypot(x - 18, z - 20) - 4.5) / 4.2));
    const gentleRipple = 0.09 * Math.sin(x * 0.14) * Math.cos(z * 0.15) * archFlat;
    return baseH + (westHeadland + eastHeadland) * archFlat + gentleRipple;
  }

  // beach_sanctuary: Secluded crescent golden-hour sun sanctuary with calm sheltered lagoon & gentle sand dunes
  if (program === 'beach_sanctuary') {
    const shoreZ = 2.4 + Math.cos(x * 0.075) * 2.6 - (x * x) * 0.0038;
    const rel = z - shoreZ;
    let baseH = 0;
    if (rel >= 0) {
      baseH = Math.min(2.35, rel * 0.064 + 0.0015 * rel * rel);
    } else {
      baseH = Math.max(-1.55, rel * 0.082);
    }

    // Sheltering lush privacy bluffs wrapping the east & west sides of the cove
    const westBluff = 4.2 * Math.exp(-(((x + 34) * (x + 34)) / 130 + ((z - 10) * (z - 10)) / 220));
    const eastBluff = 4.0 * Math.exp(-(((x - 35) * (x - 35)) / 130 + ((z - 11) * (z - 11)) / 220));
    const southDune = 1.6 * Math.exp(-(((x * x) / 360) + (((z - 32) * (z - 32)) / 95)));

    const archFlat = Math.max(0, Math.min(1, (Math.hypot(x - 16, z - 19) - 4.5) / 4.2));
    const gentleRipple = 0.08 * Math.sin(x * 0.13) * Math.cos(z * 0.14) * archFlat;
    return baseH + (westBluff + eastBluff + southDune) * archFlat + gentleRipple;
  }

  // beach_bodyart: Vibrant tropical twilight festival lagoon with amphitheater sand terrace & glowing shallows
  if (program === 'beach_bodyart') {
    const shoreZ = 2.8 - Math.sin(x * 0.09) * 2.1 - (x * x) * 0.0034;
    const rel = z - shoreZ;
    let baseH = 0;
    if (rel >= 0) {
      baseH = Math.min(2.1, rel * 0.062 + 0.0013 * rel * rel);
    } else {
      baseH = Math.max(-1.6, rel * 0.085);
    }

    const westRock = 3.6 * Math.exp(-(((x + 35) * (x + 35)) / 135 + ((z - 13) * (z - 13)) / 210));
    const eastRock = 3.8 * Math.exp(-(((x - 35) * (x - 35)) / 135 + ((z - 12) * (z - 12)) / 210));

    const archFlat = Math.max(0, Math.min(1, (Math.hypot(x - 16, z - 19) - 4.5) / 4.2));
    const gentleRipple = 0.09 * Math.sin(x * 0.15) * Math.cos(z * 0.15) * archFlat;
    return baseH + (westRock + eastRock) * archFlat + gentleRipple;
  }

  return 0;
}

export const HOLODECK_PROGRAMS: Record<HolodeckProgramId, HolodeckProgramDef> = {
  grid: {
    id: 'grid',
    title: 'Hologrid · Standby',
    shortTitle: 'Hologrid',
    subtitle: 'Select a simulation program on the Holodeck terminal',
    accentHex: '#facc15',
    fogColor: '#050608',
    fogDensity: 0.012,
    bounds: { minX: -8.2, maxX: 8.2, minZ: -8.2, maxZ: 8.2 },
    defaultSpawn: { position: [6.2, 0, 0], rotationY: 90 },
    spawnFromProgram: {},
  },
  castle: {
    id: 'castle',
    title: "Knights' Castle",
    shortTitle: 'Castle',
    subtitle: 'Medieval stone fortress, royal court, and soaring dragon',
    accentHex: '#ef4444',
    fogColor: '#8eb6db',
    fogDensity: 0.0055,
    bounds: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 },
    defaultSpawn: { position: [0, 0, 12], rotationY: 0 },
    spawnFromProgram: {
      forest: { position: [-21, 0.5, 4], rotationY: -90 },
      dragon_cave: { position: [21, 1.4, -18], rotationY: 50 },
    },
  },
  forest: {
    id: 'forest',
    title: 'Magic Forest',
    shortTitle: 'Magic Forest',
    subtitle: 'Ancient Spirit Tree, fluttering fairies, and glowing mushrooms',
    accentHex: '#34d399',
    fogColor: '#0f242c',
    fogDensity: 0.0095,
    bounds: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 },
    defaultSpawn: { position: [0, 0, 13], rotationY: 0 },
    spawnFromProgram: {
      castle: { position: [22, 0.4, 4], rotationY: 90 },
      dragon_cave: { position: [-20, 1.2, -17], rotationY: -135 },
    },
  },
  dragon_cave: {
    id: 'dragon_cave',
    title: "Dragon's Cave",
    shortTitle: "Dragon's Cave",
    subtitle: 'Volcanic cavern, molten lava rivers, and Ignis’s treasure hoard',
    accentHex: '#fb923c',
    fogColor: '#1b0a06',
    fogDensity: 0.011,
    bounds: { minX: -37, maxX: 37, minZ: -37, maxZ: 37 },
    defaultSpawn: { position: [0, 0.55, 20], rotationY: 0 },
    spawnFromProgram: {
      castle: { position: [-17, 0.7, 17], rotationY: -35 },
      forest: { position: [17, 0.7, 17], rotationY: 35 },
    },
  },
  beach: {
    id: 'beach',
    title: 'Sunny Cove Beach',
    shortTitle: 'Sunny Cove',
    subtitle: 'Golden sandy bay, warm turquoise ocean, and bustling swimmers',
    accentHex: '#06b6d4',
    fogColor: '#9edef5',
    fogDensity: 0.004,
    bounds: { minX: -42, maxX: 42, minZ: -40, maxZ: 38 },
    defaultSpawn: { position: [0, 0.8, 15], rotationY: 0 },
    spawnFromProgram: {
      beach_sanctuary: { position: [-21, 0.9, 10.5], rotationY: -78 },
      beach_bodyart: { position: [21, 0.9, 10.5], rotationY: 78 },
    },
  },
  beach_sanctuary: {
    id: 'beach_sanctuary',
    title: 'Solstice Cove · Sun Sanctuary',
    shortTitle: 'Solstice Cove',
    subtitle: 'Secluded golden-hour clothing-optional bay, bamboo cabanas & calm sunset surf',
    accentHex: '#f59e0b',
    fogColor: '#e8b589',
    fogDensity: 0.0046,
    bounds: { minX: -42, maxX: 42, minZ: -40, maxZ: 38 },
    defaultSpawn: { position: [0, 0.8, 14.5], rotationY: 0 },
    spawnFromProgram: {
      beach: { position: [20.5, 0.9, 10.5], rotationY: 78 },
      beach_bodyart: { position: [-20.5, 0.9, 10.5], rotationY: -78 },
    },
  },
  beach_bodyart: {
    id: 'beach_bodyart',
    title: 'Painted Sands · Body-Art Cove',
    shortTitle: 'Painted Sands',
    subtitle: 'Neon tropical body-art festival beach, UV paint studios & bioluminescent lagoon',
    accentHex: '#ec4899',
    fogColor: '#2c1646',
    fogDensity: 0.0062,
    bounds: { minX: -42, maxX: 42, minZ: -40, maxZ: 38 },
    defaultSpawn: { position: [0, 0.8, 14.5], rotationY: 0 },
    spawnFromProgram: {
      beach: { position: [-20.5, 0.9, 10.5], rotationY: -78 },
      beach_sanctuary: { position: [20.5, 0.9, 10.5], rotationY: 78 },
    },
  },
};

export function getHolodeckSpawn(target: HolodeckProgramId, fromProgram?: HolodeckProgramId): SpawnPoint {
  const def = HOLODECK_PROGRAMS[target];
  const base = (fromProgram && def.spawnFromProgram[fromProgram]) || def.defaultSpawn;
  const [sx, , sz] = base.position;
  return {
    position: [sx, getRoomFloorHeight('holodeck', sx, sz, target), sz],
    rotationY: base.rotationY,
  };
}

export function isPointInWater(
  roomId: RoomId,
  x: number,
  z: number,
  programOverride?: HolodeckProgramId
): boolean {
  if (roomId === 'hydroponics') {
    const onBridge = x >= -1.15 && x <= 1.15 && z >= 2.1 && z <= 6.7;
    return !onBridge && getHydroponicsHeight(x, z) < -0.14;
  }
  if (roomId === 'holodeck') {
    const prog = programOverride ?? activeHolodeckProgram;
    const h = getHolodeckHeight(prog, x, z);
    if (prog === 'beach') {
      const onPier = x >= -14.4 && x <= -10.6 && z >= -12.2 && z <= 6.5;
      return !onPier && h < 0.0;
    }
    if (prog === 'beach_sanctuary') {
      const onDeck = x >= 8.2 && x <= 13.8 && z >= -9.2 && z <= 5.8;
      return !onDeck && h < 0.0;
    }
    if (prog === 'beach_bodyart') {
      const onStage = x >= -13.6 && x <= -8.4 && z >= -8.8 && z <= 5.6;
      return !onStage && h < 0.0;
    }
    if (prog === 'castle') {
      return Math.abs(x) > 4.6 && h < -0.18;
    }
    if (prog === 'forest') {
      return h < -0.14;
    }
  }
  return false;
}

export function getRoomFloorHeight(
  roomId: RoomId,
  x: number,
  z: number,
  programOverride?: HolodeckProgramId
): number {
  if (roomId === 'hydroponics') {
    // Keep wooden footbridge deck across the narrow west edge of the lagoon elevated cleanly above water
    if (x >= -1.2 && x <= 1.2 && z >= 2.1 && z <= 6.7) {
      const bridgeArc = Math.cos(((z - 4.4) / 2.3) * (Math.PI / 2));
      return Math.max(getHydroponicsHeight(x, z), 0.14 + bridgeArc * 0.28);
    }
    // Wading comfortably inside the Bio-Dome lagoon keeps head & shoulders above water surface (-0.14m)
    return Math.max(getHydroponicsHeight(x, z), -0.68);
  }
  if (roomId === 'holodeck') {
    const prog = programOverride ?? activeHolodeckProgram;
    if (prog === 'beach') {
      // Walkable wooden pier extending into the turquoise bay at x in [-14.4..-10.6], z in [-12.2..6.5]
      if (x >= -14.4 && x <= -10.6 && z >= -12.2 && z <= 6.5) {
        return Math.max(getHolodeckHeight('beach', x, z), 0.48);
      }
      // Natural ocean swimming buoyancy: wade on seabed in shallows, float/swim with eyes comfortably above waves in deeper water!
      return Math.max(getHolodeckHeight('beach', x, z), -1.05);
    }
    if (prog === 'beach_sanctuary') {
      // Walkable driftwood sunset sun-deck extending into the calm sanctuary lagoon
      if (x >= 8.2 && x <= 13.8 && z >= -9.2 && z <= 5.8) {
        return Math.max(getHolodeckHeight('beach_sanctuary', x, z), 0.46);
      }
      return Math.max(getHolodeckHeight('beach_sanctuary', x, z), -1.02);
    }
    if (prog === 'beach_bodyart') {
      // Walkable illuminated festival boardwalk deck extending into the bioluminescent lagoon
      if (x >= -13.6 && x <= -8.4 && z >= -8.8 && z <= 5.6) {
        return Math.max(getHolodeckHeight('beach_bodyart', x, z), 0.48);
      }
      return Math.max(getHolodeckHeight('beach_bodyart', x, z), -1.04);
    }
    if (prog === 'castle') {
      return Math.max(getHolodeckHeight('castle', x, z), -0.82);
    }
    if (prog === 'forest') {
      return Math.max(getHolodeckHeight('forest', x, z), -0.78);
    }
    return getHolodeckHeight(prog, x, z);
  }
  return 0;
}

export const ROOMS: Record<RoomId, RoomDefinition> = {
  bridge: {
    id: 'bridge',
    file: 'index.html',
    title: 'Command Bridge',
    shortTitle: 'Bridge',
    deck: 'Deck 1 · Forward Sector',
    summary: 'Full-wall panoramic viewport, helm telemetry console, and hyperjump controls.',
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
    title: 'Main Corridor',
    shortTitle: 'Corridor',
    deck: 'Deck 1 · Central Gallery',
    summary: 'Central spine linking every compartment across the starship.',
    accentHex: '#60a5fa',
    connections: ['bridge', 'hydroponics', 'holodeck', 'observatory', 'lounge', 'cryobay', 'airlock', 'engineering'],
    bounds: { minX: -2.35, maxX: 2.35, minZ: -6.85, maxZ: 6.85 },
    obstacles: [],
    defaultSpawn: { position: [0, 0, 0], rotationY: 0 },
    spawnFrom: {
      bridge: { position: [0, 0, -6.2], rotationY: 180 },
      engineering: { position: [0, 0, 6.2], rotationY: 0 },
      hydroponics: { position: [-1.85, 0, -4.4], rotationY: -90 },
      holodeck: { position: [-1.85, 0, 0], rotationY: -90 },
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
    title: 'Botanical Bio-Dome',
    shortTitle: 'Bio-Dome',
    deck: 'Deck 1 · Port Bio-Park (780 m²)',
    summary: 'Expansive multi-zone garden with forest, meadows, lagoon, and scenic hills.',
    accentHex: '#34d399',
    connections: ['bridge', 'corridor'],
    bounds: { minX: -14.0, maxX: 13.8, minZ: -12.0, maxZ: 12.0 },
    obstacles: [
      { minX: 0.4, maxX: 9.8, minZ: -12.4, maxZ: -10.3 },
    ],
    defaultSpawn: { position: [12.4, 0, 0.2], rotationY: 90 },
    spawnFrom: {
      bridge: { position: [12.8, 0, -3.2], rotationY: 95 },
      corridor: { position: [12.8, 0, 3.2], rotationY: 85 },
    },
    mapPos: { x: 17, y: 31 },
  },
  holodeck: {
    id: 'holodeck',
    file: 'holodeck.html',
    title: 'Holodeck Simulator',
    shortTitle: 'Holodeck',
    deck: 'Deck 1 · Port Simulation Bay',
    summary: 'Holographic simulation chamber featuring Fantasy Realm and Sunny Cove Beach programs.',
    accentHex: '#facc15',
    connections: ['corridor'],
    bounds: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 },
    obstacles: [],
    defaultSpawn: { position: [6.2, 0, 0], rotationY: 90 },
    spawnFrom: {
      corridor: { position: [6.2, 0, 0], rotationY: 90 },
    },
    mapPos: { x: 17, y: 50 },
  },
  observatory: {
    id: 'observatory',
    file: 'observatory.html',
    title: 'Star Observatory',
    shortTitle: 'Observatory',
    deck: 'Deck 1 · Starboard Dome',
    summary: 'Glass observation dome overlooking Aurora-IV with an interactive holographic orrery.',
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
    title: 'Crew Lounge & Galley',
    shortTitle: 'Galley',
    deck: 'Deck 1 · Starboard Lounge',
    summary: 'Warm social lounge, culinary beverage synthesizer, and crew booths.',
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
    title: 'Cryostasis Bay',
    shortTitle: 'Cryobay',
    deck: 'Deck 1 · Aft Starboard',
    summary: 'Six reserve stasis pods with live ECG biometric diagnostics.',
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
    title: 'EVA Airlock Bay',
    shortTitle: 'Airlock',
    deck: 'Deck 2 · Port Docking',
    summary: 'Docking node, EVA suits, and armored outer blast shutter.',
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
    title: 'Engineering Core',
    shortTitle: 'Reactor',
    deck: 'Deck 2 · Aft Engineering',
    summary: 'Fusion reactor core, magnetic containment rings, and power mode controls.',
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
  'holodeck',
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
  ['corridor', 'holodeck'],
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

  // Holodeck uses dynamic program bounds — ALL water (moat, fairy pool, ocean bay) is freely teleportable!
  if (roomId === 'holodeck') {
    const prog = HOLODECK_PROGRAMS[activeHolodeckProgram];
    if (
      x < prog.bounds.minX ||
      x > prog.bounds.maxX ||
      z < prog.bounds.minZ ||
      z > prog.bounds.maxZ
    ) {
      return false;
    }
    const h = getHolodeckHeight(activeHolodeckProgram, x, z);
    if (activeHolodeckProgram === 'castle') {
      // Moat water is fully swimmable/wadeable; only solid stone tower footprints block teleport
      const towers = [
        [-12, -16],
        [12, -16],
        [-12, -36],
        [12, -36],
      ];
      for (const [tx, tz] of towers) {
        if (Math.hypot(x - tx, z - tz) < 2.8) return false;
      }
    } else if (activeHolodeckProgram === 'forest') {
      // Fairy reflecting pool is fully wadeable; only solid Spirit Tree trunk blocks teleport
      if (Math.hypot(x, z + 5) < 2.4) return false;
    } else if (activeHolodeckProgram === 'dragon_cave') {
      // Keep player out of glowing molten lava pools and the center of Ignis's dragon body
      if (h < -0.1) return false;
      if (Math.hypot(x, z + 17) < 4.4) return false;
    }
    // 'beach' & 'grid': entire beach and turquoise ocean bay are freely teleportable!
    return true;
  }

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
  // Hydroponics Water Lagoon is now freely walkable/wadeable!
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
