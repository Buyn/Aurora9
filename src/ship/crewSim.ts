import {
  ROOMS,
  SHIP_EDGES,
  getActiveHolodeckProgram,
  getRoomFloorHeight,
  isPointWalkable,
  type HolodeckProgramId,
  type RoomId,
} from './rooms';
import { CREW_PROFILES } from './dialogues';

export type CrewMode = 'schedule' | 'following' | 'waiting';

export interface CrewScheduleStep {
  roomId: RoomId;
  x: number;
  z: number;
  facing: number; // degrees
  task: string;
  durationSec: number;
}

export interface CrewMemberState {
  id: string;
  roomId: RoomId;
  x: number;
  z: number;
  facing: number;
  mode: CrewMode;
  currentTask: string;
  scheduleIndex: number;
  stepStartedAt: number; // epoch ms
  // Live waypoint movement inside the current room
  targetX: number;
  targetZ: number;
  targetFacing: number;
  exitingToRoom: RoomId | null;
  finalDestRoom: RoomId | null;
  lastUpdatedAt: number;
}

export interface SocialEncounter {
  idA: ShipCrewId; // Visitor / initiator
  idB: ShipCrewId; // Partner being visited
  roomId: RoomId;
  stage: 'traveling' | 'approaching' | 'chatting';
  lines: Array<{ speakerId: ShipCrewId; text: string }>;
  lineIndex: number;
  nextLineAt: number;
  startedAt: number;
}

export const SHIP_CREW_IDS = ['scarlett', 'zendaya', 'margot', 'audrey', 'natalie', 'gal'] as const;
export type ShipCrewId = (typeof SHIP_CREW_IDS)[number];

const STORAGE_KEY = 'aurora9_crew_state_v1';

// Rich realistic daily duty & break schedules across all 9 compartments
export const CREW_SCHEDULES: Record<ShipCrewId, CrewScheduleStep[]> = {
  scarlett: [
    { roomId: 'bridge', x: -2.45, z: 1.25, facing: 45, task: 'Bridge Watch · Tactical & Helm Oversight', durationSec: 95 },
    { roomId: 'observatory', x: -2.1, z: -1.4, facing: 75, task: 'Astrogation Bearing Check in Observatory', durationSec: 60 },
    { roomId: 'lounge', x: 0.4, z: -1.8, facing: 180, task: 'Short Espresso Break in Crew Lounge', durationSec: 55 },
    { roomId: 'corridor', x: 0.5, z: -2.2, facing: 0, task: 'Deck 1 Bulkhead & Security Sweep', durationSec: 45 },
    { roomId: 'bridge', x: 2.35, z: 1.3, facing: -40, task: 'Reviewing Long-Range Sensor Telemetry', durationSec: 85 },
  ],
  zendaya: [
    { roomId: 'hydroponics', x: 8.6, z: -0.7, facing: -65, task: 'Tending Bio-Dome Flora & Lagoon Microclimate', durationSec: 100 },
    { roomId: 'hydroponics', x: 4.5, z: -6.2, facing: 165, task: 'Checking Hydroponic Grow Towers', durationSec: 70 },
    { roomId: 'lounge', x: -2.5, z: -1.8, facing: 25, task: 'Delivering Fresh Herbs to the Galley', durationSec: 60 },
    { roomId: 'corridor', x: -0.8, z: -3.2, facing: 180, task: 'Air Scrubbing & O₂ Duct Inspection', durationSec: 40 },
  ],
  margot: [
    { roomId: 'observatory', x: -1.75, z: 2.35, facing: 60, task: 'Charting Aurora-IV Ring Harmonics', durationSec: 95 },
    { roomId: 'bridge', x: 2.9, z: 0.4, facing: -65, task: 'Briefing Navigation Data on the Bridge', durationSec: 65 },
    { roomId: 'lounge', x: 2.6, z: 2.1, facing: -120, task: 'Reading Stellar Logs Over Tea', durationSec: 55 },
    { roomId: 'observatory', x: 2.5, z: -1.1, facing: -115, task: 'Calibrating Holographic Star Orrery', durationSec: 85 },
  ],
  audrey: [
    { roomId: 'lounge', x: -2.05, z: -3.2, facing: 20, task: 'Preparing Cinnamon Espresso at Galley Counter', durationSec: 105 },
    { roomId: 'hydroponics', x: 6.2, z: -4.2, facing: -90, task: 'Harvesting Sweet Mint & Citrus in Bio-Dome', durationSec: 65 },
    { roomId: 'lounge', x: 1.2, z: -2.4, facing: 165, task: 'Stocking Crew Lounge Beverage Synthesizer', durationSec: 85 },
    { roomId: 'corridor', x: 0.9, z: 1.2, facing: -90, task: 'Checking Galley Supply Conveyors', durationSec: 40 },
  ],
  natalie: [
    { roomId: 'lounge', x: -0.15, z: 1.35, facing: -35, task: 'Crew Morale & Hydration Check in Lounge', durationSec: 75 },
    { roomId: 'cryobay', x: 1.8, z: 0.2, facing: 90, task: 'Inspecting Cryostasis Biometric ECG Pods', durationSec: 95 },
    { roomId: 'hydroponics', x: 9.8, z: 2.8, facing: -110, task: 'Sampling Botanical Air Quality in Bio-Dome', durationSec: 65 },
    { roomId: 'bridge', x: -3.1, z: 2.8, facing: 30, task: 'Delivering Crew Medical Clearance Report', durationSec: 55 },
  ],
  gal: [
    { roomId: 'engineering', x: 2.95, z: -2.75, facing: -45, task: 'Monitoring Fusion Reactor Containment Core', durationSec: 105 },
    { roomId: 'airlock', x: -1.2, z: -1.6, facing: 25, task: 'Checking EVA Suits & Outer Blast Shutter Seals', durationSec: 70 },
    { roomId: 'lounge', x: -2.4, z: 0.2, facing: 75, task: 'Quick Coffee Refuel in Crew Lounge', durationSec: 50 },
    { roomId: 'engineering', x: -3.2, z: -1.8, facing: 55, task: 'Tuning Plasma Coolant Conduits', durationSec: 90 },
  ],
};

// Curated 3-to-4 line social dialogues for every pair of Aurora-9 crew members!
const PAIR_DIALOGUES: Record<string, Array<[0 | 1, string]>> = {
  'audrey+zendaya': [
    [0, 'Zendaya! That fresh mint from the Bio-Dome turned my iced citrus tea into a shipwide favorite.'],
    [1, 'Wait until you taste the honey basil ripening near the lagoon — I saved a whole basket for you!'],
    [0, 'You are an angel. Stop by the Galley later and I will brew you a cinnamon latte on the house.'],
    [1, 'Deal! Let me finish checking the moisture sensors and I will be right there.'],
  ],
  'margot+scarlett': [
    [0, 'Scarlett, the outer dust rings of Aurora-IV shifted two arcseconds — totally clear for hyperjump.'],
    [1, 'Music to my ears, Margot. I will log your bearing into the helm nav buffer right away.'],
    [0, 'Thanks! Have you tried the new Tropical Beach program on the Holodeck yet?'],
    [1, 'Not yet — right after this watch shift, though, I am definitely claiming a sunbed!'],
  ],
  'gal+natalie': [
    [0, 'Hey Doc! Before you ask — yes, I drank water today and no, I did not touch a live plasma coil.'],
    [1, 'Ha! Your biometric watch still says four espressos since breakfast, Gal.'],
    [0, 'Okay, fair... maybe three and a half. The fusion core loves high-energy company!'],
    [1, 'Promise me a real lunch in the Lounge after your next reactor check, okay?'],
  ],
  'gal+scarlett': [
    [0, 'Chief! How are the containment rings holding up after our last warp pulse?'],
    [1, 'Purring like a kitten, XO. Zero harmonic drift and coolant temps are ice cold.'],
    [0, 'That is why you run the cleanest engine room in the fleet. Catch you at shift change!'],
  ],
  'audrey+natalie': [
    [0, 'Natalie! I whipped up a vitamin berry smoothie with Bio-Dome greens — want to sample it?'],
    [1, 'Ooh, yes please! Honestly, half my medical job is just thanking you for keeping morale sky-high.'],
    [0, 'Team effort! Wait until tonight — I am testing warm vanilla waffles on the synthesizer.'],
  ],
  'natalie+zendaya': [
    [0, 'Zendaya, the oxygen purity coming out of your Bio-Dome is off the charts today.'],
    [1, 'The lotus blossoms around the lagoon are in full bloom! Even the Captain was admiring them.'],
    [0, 'I should prescribe ten minutes by your hillside bench to the entire bridge crew!'],
  ],
  'audrey+scarlett': [
    [0, 'XO, you look like you need a double cinnamon espresso — rough tactical sweep?'],
    [1, 'Nothing a cup of your magic cannot fix, Audrey. All nine compartments are green across the board.'],
    [0, 'Coming right up! Take five minutes off your feet while I get it ready.'],
  ],
  'margot+zendaya': [
    [0, 'You know, Margot, watching the nebula shine through the Bio-Dome skylight is my favorite view on the ship.'],
    [1, 'Same! Though my Observatory dome gives it a little friendly competition when Aurora-IV rises.'],
    [0, 'True — we should stargaze from the hilltop bench together after dinner!'],
  ],
  'gal+margot': [
    [0, 'Margot, did your orrery pick up that tiny magnetic ripple two minutes ago?'],
    [1, 'I did! Was that you cycling the fusion core into Overdrive mode?'],
    [0, 'Guilty! Just testing peak torque. Thanks for confirming the shields did not even blink!'],
  ],
  'natalie+scarlett': [
    [0, 'All six reserve stasis pods in Cryobay checked out at 100%, Scarlett.'],
    [1, 'Good to hear, Natalie. How are the active watch officers holding up?'],
    [0, 'Everyone is sharp and relaxed — especially since the Holodeck Beach opened up!'],
  ],
  'audrey+margot': [
    [0, 'Margot! You left your star-chart tablet by the booth last night — I kept it safe behind the bar.'],
    [1, 'Oh thank goodness! I thought I dropped it near the Observatory door. You are a lifesaver, Audrey!'],
    [0, 'Anytime! Grab a warm tea before you head back to the orrery.'],
  ],
  'gal+zendaya': [
    [0, 'Hey Zendaya, I tuned the Bio-Dome water pump for the lagoon fountain — smoother flow now!'],
    [1, 'I noticed right away, Gal! The ripples look gorgeous and the humidity is spot-on.'],
    [0, 'Awesome. Call me anytime if a grow-tower valve ever squeaks!'],
  ],
  'scarlett+zendaya': [
    [0, 'Just checking in on the Bio-Dome, Zendaya — how is the hilltop overlook holding up?'],
    [1, 'Lush and sunny, Scarlett! Everything is blooming right on schedule.'],
    [0, 'Love it. Keep up the amazing work — see you in the Lounge later!'],
  ],
  'audrey+gal': [
    [0, 'Gal! Please tell me you are actually stopping for a break instead of just passing through.'],
    [1, 'Five minutes, I swear! One quick dark roast and I am back to inspect the airlock seals.'],
    [0, 'Here — take a warm croissant too. Chief Engineer orders!'],
  ],
  'margot+natalie': [
    [0, 'Natalie, have you seen the sunset reflection on Aurora-IV from the Observatory today?'],
    [1, 'Not yet — I just finished rounds in Cryobay. Is it worth a quick detour?'],
    [0, 'Totally worth it! The gold rings are glowing right across the dome glass.'],
  ],
};

function getPairDialogue(idA: ShipCrewId, idB: ShipCrewId): Array<{ speakerId: ShipCrewId; text: string }> {
  const sorted = [idA, idB].sort() as [ShipCrewId, ShipCrewId];
  const key = `${sorted[0]}+${sorted[1]}`;
  const raw = PAIR_DIALOGUES[key];
  if (raw) {
    return raw.map(([who, text]) => ({
      speakerId: sorted[who],
      text,
    }));
  }
  const nameA = CREW_PROFILES[idA]?.name.split(' ')[0] || idA;
  const nameB = CREW_PROFILES[idB]?.name.split(' ')[0] || idB;
  return [
    { speakerId: idA, text: `Hey ${nameB}! Just stopped by to see how your shift is going.` },
    { speakerId: idB, text: `Hi ${nameA}! Everything is running smoothly — great seeing you!` },
    { speakerId: idA, text: 'Awesome! I will catch up with you again in the Lounge later.' },
  ];
}

// Build adjacency map from SHIP_EDGES for shortest-path room routing
const ADJACENCY: Record<RoomId, RoomId[]> = {
  bridge: [],
  corridor: [],
  hydroponics: [],
  holodeck: [],
  observatory: [],
  lounge: [],
  cryobay: [],
  airlock: [],
  engineering: [],
};

SHIP_EDGES.forEach(([a, b]) => {
  if (!ADJACENCY[a].includes(b)) ADJACENCY[a].push(b);
  if (!ADJACENCY[b].includes(a)) ADJACENCY[b].push(a);
});

export function getNextRoomStep(from: RoomId, to: RoomId): RoomId | null {
  if (from === to) return null;
  const visited = new Set<RoomId>([from]);
  const queue: Array<{ room: RoomId; firstStep: RoomId | null }> = [{ room: from, firstStep: null }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of ADJACENCY[cur.room]) {
      if (visited.has(next)) continue;
      const step = cur.firstStep || next;
      if (next === to) return step;
      visited.add(next);
      queue.push({ room: next, firstStep: step });
    }
  }
  return null;
}

function getDoorAnchor(inRoom: RoomId, towardRoom: RoomId): { x: number; z: number; facing: number } {
  const room = ROOMS[inRoom];
  const sp = room.spawnFrom[towardRoom] || room.defaultSpawn;
  return {
    x: sp.position[0],
    z: sp.position[2],
    facing: sp.rotationY,
  };
}

class CrewSimulationManager {
  private states = new Map<ShipCrewId, CrewMemberState>();
  private listeners = new Set<() => void>();
  private loadedRoomId: RoomId = 'bridge';
  private timer: number | null = null;
  private started = false;
  private lastSaveAt = 0;

  // Social visits & crew-to-crew conversation coordinator
  private activeEncounter: SocialEncounter | null = null;
  private nextEncounterAt = Date.now() + 10000; // First friendly visit/chat triggers ~10s after boot!

  constructor() {
    this.initDefaults();
    this.loadFromStorage();
  }

  private initDefaults() {
    const now = Date.now();
    for (const id of SHIP_CREW_IDS) {
      const first = CREW_SCHEDULES[id][0];
      this.states.set(id, {
        id,
        roomId: first.roomId,
        x: first.x,
        z: first.z,
        facing: first.facing,
        mode: 'schedule',
        currentTask: first.task,
        scheduleIndex: 0,
        stepStartedAt: now - Math.floor(Math.random() * 25000),
        targetX: first.x,
        targetZ: first.z,
        targetFacing: first.facing,
        exitingToRoom: null,
        finalDestRoom: null,
        lastUpdatedAt: now,
      });
    }
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<ShipCrewId, Partial<CrewMemberState>>>;
      const now = Date.now();

      for (const id of SHIP_CREW_IDS) {
        const saved = parsed[id];
        if (!saved || !saved.roomId || !ROOMS[saved.roomId]) continue;
        const schedule = CREW_SCHEDULES[id];
        const sIdx =
          typeof saved.scheduleIndex === 'number' && saved.scheduleIndex >= 0
            ? saved.scheduleIndex % schedule.length
            : 0;
        const mode: CrewMode =
          saved.mode === 'following' || saved.mode === 'waiting' || saved.mode === 'schedule'
            ? saved.mode
            : 'schedule';

        const state: CrewMemberState = {
          id,
          roomId: saved.roomId,
          x: typeof saved.x === 'number' ? saved.x : schedule[sIdx].x,
          z: typeof saved.z === 'number' ? saved.z : schedule[sIdx].z,
          facing: typeof saved.facing === 'number' ? saved.facing : schedule[sIdx].facing,
          mode,
          currentTask: typeof saved.currentTask === 'string' ? saved.currentTask : schedule[sIdx].task,
          scheduleIndex: sIdx,
          stepStartedAt: typeof saved.stepStartedAt === 'number' ? saved.stepStartedAt : now,
          targetX: typeof saved.targetX === 'number' ? saved.targetX : (typeof saved.x === 'number' ? saved.x : schedule[sIdx].x),
          targetZ: typeof saved.targetZ === 'number' ? saved.targetZ : (typeof saved.z === 'number' ? saved.z : schedule[sIdx].z),
          targetFacing: typeof saved.targetFacing === 'number' ? saved.targetFacing : (typeof saved.facing === 'number' ? saved.facing : schedule[sIdx].facing),
          exitingToRoom: saved.exitingToRoom && ROOMS[saved.exitingToRoom] ? saved.exitingToRoom : null,
          finalDestRoom: saved.finalDestRoom && ROOMS[saved.finalDestRoom] ? saved.finalDestRoom : null,
          lastUpdatedAt: typeof saved.lastUpdatedAt === 'number' ? saved.lastUpdatedAt : now,
        };

        // Offline catch-up for autonomous crew on schedule while tab was closed!
        if (state.mode === 'schedule') {
          const elapsedSec = Math.max(0, (now - state.lastUpdatedAt) / 1000);
          if (elapsedSec > 8) {
            let rem = elapsedSec;
            let idx = state.scheduleIndex;
            const totalCycle = schedule.reduce((acc, s) => acc + s.durationSec, 0);
            rem = rem % totalCycle;
            while (rem > schedule[idx].durationSec) {
              rem -= schedule[idx].durationSec;
              idx = (idx + 1) % schedule.length;
            }
            const curStep = schedule[idx];
            state.scheduleIndex = idx;
            state.roomId = curStep.roomId;
            state.x = curStep.x;
            state.z = curStep.z;
            state.facing = curStep.facing;
            state.targetX = curStep.x;
            state.targetZ = curStep.z;
            state.targetFacing = curStep.facing;
            state.currentTask = curStep.task;
            state.exitingToRoom = null;
            state.finalDestRoom = null;
            state.stepStartedAt = now - rem * 1000;
          }
        }

        state.lastUpdatedAt = now;
        this.states.set(id, state);
      }
    } catch {
      // Ignore malformed storage and keep defaults
    }
  }

  private saveToStorage(force = false) {
    if (typeof window === 'undefined') return;
    const now = Date.now();
    if (!force && now - this.lastSaveAt < 1200) return;
    this.lastSaveAt = now;
    try {
      const payload: Record<string, CrewMemberState> = {};
      this.states.forEach((st, id) => {
        payload[id] = st;
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  start(initialRoomId: RoomId) {
    this.loadedRoomId = initialRoomId;
    if (this.started) return;
    this.started = true;
    this.saveToStorage(true);
    // Tick autonomous movement & social encounters across ALL rooms (loaded + unloaded) every 1.2s
    this.timer = window.setInterval(() => this.tickBackground(), 1200);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.started = false;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setLoadedRoom(roomId: RoomId) {
    this.loadedRoomId = roomId;
  }

  isShipCrew(id: string): id is ShipCrewId {
    return (SHIP_CREW_IDS as readonly string[]).includes(id);
  }

  getCrewState(id: string): CrewMemberState | undefined {
    return this.states.get(id as ShipCrewId);
  }

  getAllCrewStates(): CrewMemberState[] {
    return SHIP_CREW_IDS.map((id) => this.states.get(id)!);
  }

  getCrewInRoom(roomId: RoomId): CrewMemberState[] {
    return this.getAllCrewStates().filter((st) => st.roomId === roomId);
  }

  getFollowers(): CrewMemberState[] {
    return this.getAllCrewStates().filter((st) => st.mode === 'following');
  }

  getActiveEncounterFor(id: string): { partnerId: ShipCrewId; stage: SocialEncounter['stage'] } | null {
    const enc = this.activeEncounter;
    if (!enc) return null;
    if (enc.idA === id) return { partnerId: enc.idB, stage: enc.stage };
    if (enc.idB === id) return { partnerId: enc.idA, stage: enc.stage };
    return null;
  }

  cancelEncounterFor(id: string) {
    const enc = this.activeEncounter;
    if (!enc) return;
    if (enc.idA === id || enc.idB === id) {
      this.finishEncounter(false);
    }
  }

  private findNearbyWalkable(roomId: RoomId, px: number, pz: number, slotIdx: number): { x: number; z: number } {
    const offsets: Array<[number, number]> = [
      [-1.35, -0.95],
      [1.35, -0.95],
      [-1.55, 0.85],
      [1.55, 0.85],
      [0.0, 1.55],
      [0.0, -1.55],
      [-0.95, 0.1],
      [0.95, 0.1],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const [ox, oz] = offsets[(slotIdx + i) % offsets.length];
      const cx = px + ox;
      const cz = pz + oz;
      if (isPointWalkable(roomId, cx, cz)) {
        return { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
      }
    }
    return { x: Number(px.toFixed(2)), z: Number(pz.toFixed(2)) };
  }

  onPlayerEnterRoom(roomId: RoomId, spawnX: number, spawnZ: number) {
    this.loadedRoomId = roomId;
    const now = Date.now();
    let changed = false;
    let slot = 0;

    this.states.forEach((st) => {
      if (st.mode === 'following') {
        const spot = this.findNearbyWalkable(roomId, spawnX, spawnZ, slot++);
        st.roomId = roomId;
        st.x = spot.x;
        st.z = spot.z;
        st.targetX = spot.x;
        st.targetZ = spot.z;
        st.exitingToRoom = null;
        st.finalDestRoom = null;
        st.currentTask = `Following the Captain (${ROOMS[roomId].shortTitle})`;
        st.lastUpdatedAt = now;
        changed = true;
      }
    });

    if (changed) {
      this.saveToStorage(true);
      this.emit();
    }
  }

  onPlayerEnterHolodeckProgram(program: HolodeckProgramId, spawnX: number, spawnZ: number) {
    this.loadedRoomId = 'holodeck';
    const now = Date.now();
    let changed = false;
    let slot = 0;

    this.states.forEach((st) => {
      if (st.mode === 'following') {
        const spot = this.findNearbyWalkable('holodeck', spawnX, spawnZ, slot++);
        st.roomId = 'holodeck';
        st.x = spot.x;
        st.z = spot.z;
        st.targetX = spot.x;
        st.targetZ = spot.z;
        st.exitingToRoom = null;
        st.finalDestRoom = null;
        st.currentTask = `Following the Captain (Holodeck · ${program})`;
        st.lastUpdatedAt = now;
        changed = true;
      }
    });

    if (changed) {
      this.saveToStorage(true);
      this.emit();
    }
  }

  setCrewMode(
    id: string,
    mode: CrewMode,
    roomId?: RoomId,
    x?: number,
    z?: number,
    facing?: number
  ): CrewMemberState | null {
    if (!this.isShipCrew(id)) return null;
    const st = this.states.get(id);
    if (!st) return null;
    const now = Date.now();

    // Gracefully end any active social chat if Captain issues a direct order
    this.cancelEncounterFor(id);

    if (roomId) st.roomId = roomId;
    if (typeof x === 'number') st.x = Number(x.toFixed(2));
    if (typeof z === 'number') st.z = Number(z.toFixed(2));
    if (typeof facing === 'number') st.facing = Math.round(facing);

    st.mode = mode;
    st.exitingToRoom = null;
    st.finalDestRoom = null;
    st.lastUpdatedAt = now;

    if (mode === 'following') {
      st.currentTask = `Following the Captain (${ROOMS[st.roomId].shortTitle})`;
      st.targetX = st.x;
      st.targetZ = st.z;
      st.targetFacing = st.facing;
    } else if (mode === 'waiting') {
      st.currentTask = `Holding Position (${ROOMS[st.roomId].shortTitle})`;
      st.targetX = st.x;
      st.targetZ = st.z;
      st.targetFacing = st.facing;
    } else {
      this.routeCrewToScheduleStep(id, st.scheduleIndex, now);
    }

    this.saveToStorage(true);
    this.emit();
    return st;
  }

  private routeCrewToScheduleStep(id: ShipCrewId, nextIdx: number, now: number) {
    const st = this.states.get(id)!;
    const step = CREW_SCHEDULES[id][nextIdx];
    st.scheduleIndex = nextIdx;
    st.stepStartedAt = now;
    st.lastUpdatedAt = now;

    if (st.roomId === step.roomId) {
      st.targetX = step.x;
      st.targetZ = step.z;
      st.targetFacing = step.facing;
      st.exitingToRoom = null;
      st.finalDestRoom = null;
      st.currentTask = step.task;
    } else {
      const nextHop = getNextRoomStep(st.roomId, step.roomId);
      if (nextHop) {
        const door = getDoorAnchor(st.roomId, nextHop);
        st.targetX = door.x;
        st.targetZ = door.z;
        st.targetFacing = door.facing;
        st.exitingToRoom = nextHop;
        st.finalDestRoom = step.roomId;
        st.currentTask = `Heading to ${ROOMS[step.roomId].shortTitle} · ${step.task}`;
      }
    }
  }

  private routeCrewToRoom(id: ShipCrewId, destRoom: RoomId, taskLabel: string) {
    const st = this.states.get(id)!;
    if (st.roomId === destRoom) {
      st.exitingToRoom = null;
      st.finalDestRoom = null;
      st.currentTask = taskLabel;
      return;
    }
    const nextHop = getNextRoomStep(st.roomId, destRoom);
    if (nextHop) {
      const door = getDoorAnchor(st.roomId, nextHop);
      st.targetX = door.x;
      st.targetZ = door.z;
      st.targetFacing = door.facing;
      st.exitingToRoom = nextHop;
      st.finalDestRoom = destRoom;
      st.currentTask = taskLabel;
    }
  }

  updateLivePosition(id: string, roomId: RoomId, x: number, z: number, facingDeg: number, forceSave = false) {
    if (!this.isShipCrew(id)) return;
    const st = this.states.get(id);
    if (!st || st.roomId !== roomId) return;
    st.x = Number(x.toFixed(2));
    st.z = Number(z.toFixed(2));
    st.facing = Math.round(facingDeg);
    st.lastUpdatedAt = Date.now();
    this.saveToStorage(forceSave);
  }

  completeRoomExit(id: string) {
    if (!this.isShipCrew(id)) return;
    const st = this.states.get(id);
    if (!st || !st.exitingToRoom) return;

    const prevRoom = st.roomId;
    const nextRoom = st.exitingToRoom;
    const arrival = getDoorAnchor(nextRoom, prevRoom);

    st.roomId = nextRoom;
    st.x = arrival.x;
    st.z = arrival.z;
    st.facing = arrival.facing;
    st.lastUpdatedAt = Date.now();

    // Check if this transit is part of a social visit!
    const enc = this.activeEncounter;
    if (enc && enc.idA === id && enc.stage === 'traveling') {
      const partner = this.states.get(enc.idB)!;
      if (nextRoom === partner.roomId) {
        enc.roomId = nextRoom;
        enc.stage = 'approaching';
        const spot = this.findNearbyWalkable(nextRoom, partner.x, partner.z, 0);
        st.targetX = spot.x;
        st.targetZ = spot.z;
        st.exitingToRoom = null;
        st.finalDestRoom = null;
      } else {
        const partnerName = CREW_PROFILES[enc.idB]?.name.split(' ')[0] || enc.idB;
        this.routeCrewToRoom(id, partner.roomId, `Walking to chat with ${partnerName}`);
      }
      this.saveToStorage(true);
      this.emit();
      return;
    }

    const step = CREW_SCHEDULES[id][st.scheduleIndex];
    if (nextRoom === step.roomId) {
      st.targetX = step.x;
      st.targetZ = step.z;
      st.targetFacing = step.facing;
      st.exitingToRoom = null;
      st.finalDestRoom = null;
      st.currentTask = step.task;
    } else {
      const hopAfter = getNextRoomStep(nextRoom, step.roomId);
      if (hopAfter) {
        const door = getDoorAnchor(nextRoom, hopAfter);
        st.targetX = door.x;
        st.targetZ = door.z;
        st.targetFacing = door.facing;
        st.exitingToRoom = hopAfter;
        st.finalDestRoom = step.roomId;
      } else {
        st.exitingToRoom = null;
        st.finalDestRoom = null;
      }
    }

    this.saveToStorage(true);
    this.emit();
  }

  private tryStartSocialEncounter(now: number) {
    if (this.activeEncounter || now < this.nextEncounterAt) return;

    const available = SHIP_CREW_IDS.filter((id) => {
      const st = this.states.get(id)!;
      return st.mode === 'schedule' && st.roomId !== 'holodeck';
    });
    if (available.length < 2) return;

    // Prioritize encounters happening inside the Captain's loaded room so the player sees live visits & chats!
    const inLoaded = available.filter((id) => this.states.get(id)!.roomId === this.loadedRoomId);
    let idA: ShipCrewId;
    let idB: ShipCrewId;

    if (inLoaded.length >= 2) {
      // Two crew already in the same loaded room -> walk over to each other & chat!
      idA = inLoaded[Math.floor(Math.random() * inLoaded.length)];
      const others = inLoaded.filter((x) => x !== idA);
      idB = others[Math.floor(Math.random() * others.length)];
    } else if (inLoaded.length === 1 && this.loadedRoomId !== 'holodeck') {
      // Invite another crew member to walk into the loaded room to visit & chat with her crewmate!
      idB = inLoaded[0];
      const visitors = available.filter((x) => x !== idB);
      idA = visitors[Math.floor(Math.random() * visitors.length)];
    } else {
      // Pick any two ship crew members across the ship
      idA = available[Math.floor(Math.random() * available.length)];
      const others = available.filter((x) => x !== idA);
      idB = others[Math.floor(Math.random() * others.length)];
    }

    const stA = this.states.get(idA)!;
    const stB = this.states.get(idB)!;
    const nameA = CREW_PROFILES[idA]?.name.split(' ')[0] || idA;
    const nameB = CREW_PROFILES[idB]?.name.split(' ')[0] || idB;

    const sameRoom = stA.roomId === stB.roomId;
    const enc: SocialEncounter = {
      idA,
      idB,
      roomId: stB.roomId,
      stage: sameRoom ? 'approaching' : 'traveling',
      lines: getPairDialogue(idA, idB),
      lineIndex: 0,
      nextLineAt: now,
      startedAt: now,
    };
    this.activeEncounter = enc;

    // Host pauses briefly in her current room so her friend can meet her
    stB.exitingToRoom = null;
    stB.finalDestRoom = null;
    stB.targetX = stB.x;
    stB.targetZ = stB.z;
    stB.currentTask = sameRoom ? `Chatting with ${nameA}` : `Waiting for ${nameA} to drop by`;

    if (sameRoom) {
      const spot = this.findNearbyWalkable(stB.roomId, stB.x, stB.z, 0);
      stA.exitingToRoom = null;
      stA.finalDestRoom = null;
      stA.targetX = spot.x;
      stA.targetZ = spot.z;
      stA.currentTask = `Walking over to chat with ${nameB}`;
    } else {
      this.routeCrewToRoom(idA, stB.roomId, `Visiting ${nameB} in ${ROOMS[stB.roomId].shortTitle}`);
    }
  }

  private finishEncounter(advanceSchedules: boolean) {
    const enc = this.activeEncounter;
    if (!enc) return;
    this.activeEncounter = null;
    const now = Date.now();
    this.nextEncounterAt = now + 22000 + Math.floor(Math.random() * 18000);

    if (advanceSchedules) {
      // After a friendly chat, both crew head off to their next scheduled chore!
      [enc.idA, enc.idB].forEach((id) => {
        const st = this.states.get(id);
        if (st && st.mode === 'schedule') {
          const nextIdx = (st.scheduleIndex + 1) % CREW_SCHEDULES[id].length;
          this.routeCrewToScheduleStep(id, nextIdx, now);
        }
      });
      this.saveToStorage(true);
    }
  }

  private tickSocialEncounter(now: number) {
    const enc = this.activeEncounter;
    if (!enc) return;

    const stA = this.states.get(enc.idA)!;
    const stB = this.states.get(enc.idB)!;

    // Abort cleanly if either left schedule mode or encounter timed out (> 75s)
    if (stA.mode !== 'schedule' || stB.mode !== 'schedule' || now - enc.startedAt > 75000) {
      this.finishEncounter(false);
      return;
    }

    const nameA = CREW_PROFILES[enc.idA]?.name.split(' ')[0] || enc.idA;
    const nameB = CREW_PROFILES[enc.idB]?.name.split(' ')[0] || enc.idB;

    if (enc.stage === 'traveling') {
      if (stA.roomId === stB.roomId) {
        enc.roomId = stB.roomId;
        enc.stage = 'approaching';
        const spot = this.findNearbyWalkable(stB.roomId, stB.x, stB.z, 0);
        stA.exitingToRoom = null;
        stA.finalDestRoom = null;
        stA.targetX = spot.x;
        stA.targetZ = spot.z;
        stA.currentTask = `Walking over to chat with ${nameB}`;
      }
      return;
    }

    if (enc.stage === 'approaching') {
      const dist = Math.hypot(stA.x - stB.x, stA.z - stB.z);
      if (dist <= 2.35) {
        enc.stage = 'chatting';
        enc.lineIndex = 0;
        enc.nextLineAt = now;
        stA.targetX = stA.x;
        stA.targetZ = stA.z;
        stB.targetX = stB.x;
        stB.targetZ = stB.z;
        stA.currentTask = `Chatting with ${nameB}`;
        stB.currentTask = `Chatting with ${nameA}`;
        // Face each other!
        stA.targetFacing = Math.round((Math.atan2(stB.x - stA.x, stB.z - stA.z) * 180) / Math.PI);
        stB.targetFacing = Math.round((Math.atan2(stA.x - stB.x, stA.z - stB.z) * 180) / Math.PI);
      }
      return;
    }

    // stage === 'chatting'
    if (now >= enc.nextLineAt) {
      if (enc.lineIndex >= enc.lines.length) {
        this.finishEncounter(true);
        return;
      }
      const line = enc.lines[enc.lineIndex];
      const partnerId = line.speakerId === enc.idA ? enc.idB : enc.idA;
      enc.lineIndex++;
      enc.nextLineAt = now + 4400;

      // Broadcast 3D speech bubble chatter if they are in the currently loaded room!
      if (typeof window !== 'undefined' && stA.roomId === this.loadedRoomId) {
        window.dispatchEvent(
          new CustomEvent('ship-crew-chatter', {
            detail: {
              speakerId: line.speakerId,
              partnerId,
              text: line.text,
              durationSec: 4.1,
            },
          })
        );
      }
    }
  }

  private tickBackground() {
    const now = Date.now();
    let structuralChange = false;

    // 1. Coordinate social visits & crew-to-crew conversations
    this.tryStartSocialEncounter(now);
    this.tickSocialEncounter(now);

    for (const id of SHIP_CREW_IDS) {
      const st = this.states.get(id)!;
      if (st.mode !== 'schedule') continue;

      const inEncounter = this.activeEncounter && (this.activeEncounter.idA === id || this.activeEncounter.idB === id);
      const schedule = CREW_SCHEDULES[id];
      const curStep = schedule[st.scheduleIndex];
      const elapsedSec = (now - st.stepStartedAt) / 1000;

      // 2. Advance normal daily schedule if not in a social encounter
      if (!inEncounter && !st.exitingToRoom && st.roomId === curStep.roomId && elapsedSec >= curStep.durationSec) {
        const nextIdx = (st.scheduleIndex + 1) % schedule.length;
        this.routeCrewToScheduleStep(id, nextIdx, now);
        this.saveToStorage();
        continue;
      }

      // 3. For crew in UNLOADED rooms, simulate walking and inter-room bulkhead transit automatically!
      if (st.roomId !== this.loadedRoomId) {
        const dx = st.targetX - st.x;
        const dz = st.targetZ - st.z;
        const dist = Math.hypot(dx, dz);
        const stepSpeed = 1.65; // ~1.35 m/s over 1.2s interval

        if (dist > 0.35) {
          const ratio = Math.min(1, stepSpeed / dist);
          st.x = Number((st.x + dx * ratio).toFixed(2));
          st.z = Number((st.z + dz * ratio).toFixed(2));
          st.facing = Math.round((Math.atan2(dx, dz) * 180) / Math.PI);
          st.lastUpdatedAt = now;
        } else if (st.exitingToRoom) {
          const prevRoom = st.roomId;
          const nextRoom = st.exitingToRoom;
          const arrival = getDoorAnchor(nextRoom, prevRoom);

          st.roomId = nextRoom;
          st.x = arrival.x;
          st.z = arrival.z;
          st.facing = arrival.facing;
          st.lastUpdatedAt = now;

          const enc = this.activeEncounter;
          if (enc && enc.idA === id && enc.stage === 'traveling') {
            const partner = this.states.get(enc.idB)!;
            if (nextRoom === partner.roomId) {
              enc.roomId = nextRoom;
              enc.stage = 'approaching';
              const spot = this.findNearbyWalkable(nextRoom, partner.x, partner.z, 0);
              st.targetX = spot.x;
              st.targetZ = spot.z;
              st.exitingToRoom = null;
              st.finalDestRoom = null;
            } else {
              const partnerName = CREW_PROFILES[enc.idB]?.name.split(' ')[0] || enc.idB;
              this.routeCrewToRoom(id, partner.roomId, `Visiting ${partnerName} in ${ROOMS[partner.roomId].shortTitle}`);
            }
          } else if (nextRoom === curStep.roomId) {
            st.targetX = curStep.x;
            st.targetZ = curStep.z;
            st.targetFacing = curStep.facing;
            st.exitingToRoom = null;
            st.finalDestRoom = null;
            st.currentTask = curStep.task;
          } else {
            const hopAfter = getNextRoomStep(nextRoom, curStep.roomId);
            if (hopAfter) {
              const door = getDoorAnchor(nextRoom, hopAfter);
              st.targetX = door.x;
              st.targetZ = door.z;
              st.targetFacing = door.facing;
              st.exitingToRoom = hopAfter;
              st.finalDestRoom = curStep.roomId;
            } else {
              st.exitingToRoom = null;
              st.finalDestRoom = null;
            }
          }

          if (nextRoom === this.loadedRoomId) {
            structuralChange = true;
          }
          this.saveToStorage(true);
        } else {
          st.facing = st.targetFacing;
        }
      }
    }

    if (structuralChange) {
      this.emit();
    }
  }

  getCrewLocatorRows() {
    return SHIP_CREW_IDS.map((id) => {
      const st = this.states.get(id)!;
      const profile = CREW_PROFILES[id];
      const location =
        st.roomId === 'holodeck'
          ? `Holodeck (${getActiveHolodeckProgram()})`
          : ROOMS[st.roomId].shortTitle;
      const modeTag =
        st.mode === 'following'
          ? 'Following'
          : st.mode === 'waiting'
            ? 'Waiting'
            : this.getActiveEncounterFor(id)?.stage === 'chatting'
              ? 'Chatting'
              : 'On Duty';
      return {
        name: profile?.name || id,
        role: profile?.role || 'Officer',
        accent: profile?.accent || '#38bdf8',
        location,
        status: st.currentTask,
        modeTag,
      };
    });
  }

  getCrewRosterSummary(): string {
    return SHIP_CREW_IDS.map((id) => {
      const st = this.states.get(id)!;
      const firstName = CREW_PROFILES[id]?.name.split(' ')[0] || id;
      const roomLabel =
        st.roomId === 'holodeck'
          ? `Holodeck (${getActiveHolodeckProgram()})`
          : ROOMS[st.roomId].shortTitle;
      const tag = st.mode === 'following' ? '★' : st.mode === 'waiting' ? '•' : '';
      return `${firstName}${tag}: ${roomLabel}`;
    }).join(' · ');
  }

  getFloorY(roomId: RoomId, x: number, z: number): number {
    return getRoomFloorHeight(roomId, x, z);
  }
}

export const crewSim = new CrewSimulationManager();
