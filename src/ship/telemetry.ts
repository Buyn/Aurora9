// Real-time spaceship telemetry simulation driving live 3D console graphs & crew dialogue readouts

export type TelemetryChannel =
  | 'nav'
  | 'deck'
  | 'reactor'
  | 'garden'
  | 'galley'
  | 'cryo'
  | 'airlock'
  | 'orrery'
  | 'corridor'
  | 'sensors'
  | 'power';

interface ReactorModeDef {
  name: string;
  targetTemp: number;
  targetPower: number;
  accent: string;
}

const REACTOR_MODES: ReactorModeDef[] = [
  { name: 'Nominal Mode', targetTemp: 4820, targetPower: 82, accent: '#0ea5e9' },
  { name: 'Overdrive Mode', targetTemp: 7940, targetPower: 118, accent: '#f59e0b' },
  { name: 'Silent Running', targetTemp: 2110, targetPower: 34, accent: '#818cf8' },
];

const GARDEN_MODES = [
  { name: 'Morning Sun', targetO2: 22.4, targetHum: 68, targetTemp: 22.1, accent: '#34d399' },
  { name: 'Golden Sunset', targetO2: 21.8, targetHum: 64, targetTemp: 24.3, accent: '#f59e0b' },
  { name: 'Bioluminescence', targetO2: 23.5, targetHum: 74, targetTemp: 20.6, accent: '#22d3ee' },
];

const DRINKS = [
  { name: 'Aurora Espresso', temp: 78, desc: 'Freshly roasted starship espresso' },
  { name: 'Garden Mint Tea', temp: 72, desc: 'Harvested from the Bio-Dome fields' },
  { name: 'Spiced Space Cocoa', temp: 75, desc: 'Rich cocoa with cinnamon cream' },
];

const ORRERY_SYSTEMS = [
  { name: 'Aurora System', info: 'Binary star · 4 planets' },
  { name: 'Kepler-186 System', info: 'Red dwarf · 582 light-years' },
  { name: 'Orion Nebula', info: 'Blue supergiant · Protoplanetary disk' },
];

const HISTORY_LEN = 36;

class ShipTelemetryEngine {
  reactorModeIdx = 0;
  gardenModeIdx = 0;
  drinkIdx = 0;
  orreryIdx = 0;
  shutterOpen = false;
  hyperjumpPulse = 0;

  // Live physical metrics
  reactorTemp = 4820; // Kelvin
  reactorPower = 82; // %
  reactorMw = 48.2; // MW
  hyperFlux = 12.4; // TW
  hullPressure = 101.3; // kPa
  gardenO2 = 22.4; // %
  gardenHumidity = 68.0; // %
  gardenTemp = 22.1; // °C
  cryoTemp = -142.1; // °C
  galleyTemp = 78.0; // °C
  selectedCryoName = 'All 6 Pods';
  selectedCryoRole = 'Stasis Stable';

  // Rolling real-time chart histories
  reactorTempHistory: number[] = [];
  powerHistory: number[] = [];
  fluxHistory: number[] = [];
  gardenO2History: number[] = [];
  cryoVitalsHistory: number[] = [];
  pressureHistory: number[] = [];

  private started = false;
  private tickCount = 0;
  private timerId: number | null = null;

  constructor() {
    for (let i = 0; i < HISTORY_LEN; i++) {
      this.reactorTempHistory.push(4820 + Math.sin(i * 0.4) * 90);
      this.powerHistory.push(82 + Math.cos(i * 0.35) * 3.5);
      this.fluxHistory.push(12 + Math.sin(i * 0.5) * 2.5);
      this.gardenO2History.push(22.4 + Math.sin(i * 0.3) * 0.3);
      this.cryoVitalsHistory.push(this.sampleEcg(i));
      this.pressureHistory.push(101.3 + Math.sin(i * 0.25) * 0.15);
    }
  }

  private sampleEcg(step: number): number {
    const phase = step % 12;
    if (phase === 4) return 0.92;
    if (phase === 5) return -0.42;
    if (phase === 6) return 0.28;
    if (phase === 8) return 0.22;
    return Math.sin(step * 0.6) * 0.06;
  }

  start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    window.addEventListener('ship-cycle-reactor', () => {
      this.reactorModeIdx = (this.reactorModeIdx + 1) % REACTOR_MODES.length;
    });
    window.addEventListener('ship-cycle-garden', () => {
      this.gardenModeIdx = (this.gardenModeIdx + 1) % GARDEN_MODES.length;
    });
    window.addEventListener('ship-brew-drink', () => {
      this.drinkIdx = (this.drinkIdx + 1) % DRINKS.length;
      this.galleyTemp = DRINKS[this.drinkIdx].temp + 6.5; // heat burst when brewing
    });
    window.addEventListener('ship-toggle-shutter', () => {
      this.shutterOpen = !this.shutterOpen;
      this.hullPressure = this.shutterOpen ? 100.6 : 101.5;
    });
    window.addEventListener('ship-hyperjump', () => {
      this.hyperjumpPulse = 1.0;
    });
    window.addEventListener('ship-orrery-change', (e: Event) => {
      const idx = (e as CustomEvent).detail?.index;
      if (typeof idx === 'number') this.orreryIdx = idx % ORRERY_SYSTEMS.length;
    });
    window.addEventListener('ship-cryo-select', (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d?.crewName) {
        this.selectedCryoName = d.crewName;
        this.selectedCryoRole = d.role || 'Stasis Stable';
      }
    });

    this.timerId = window.setInterval(() => this.step(), 250);
  }

  private pushHistory(arr: number[], val: number) {
    arr.push(val);
    if (arr.length > HISTORY_LEN) arr.shift();
  }

  step() {
    this.tickCount++;
    const t = this.tickCount * 0.25;

    if (this.hyperjumpPulse > 0.005) {
      this.hyperjumpPulse = Math.max(0, this.hyperjumpPulse - 0.08);
    }

    const rMode = REACTOR_MODES[this.reactorModeIdx];
    const gMode = GARDEN_MODES[this.gardenModeIdx];
    const drink = DRINKS[this.drinkIdx];

    // Smoothly approach targets with realistic physical oscillation
    const targetTemp = rMode.targetTemp + this.hyperjumpPulse * 1450 + Math.sin(t * 1.4) * 85;
    this.reactorTemp += (targetTemp - this.reactorTemp) * 0.22;

    const targetPower = rMode.targetPower + this.hyperjumpPulse * 28 + Math.cos(t * 1.1) * 2.4;
    this.reactorPower += (targetPower - this.reactorPower) * 0.24;
    this.reactorMw = +(this.reactorPower * 0.59).toFixed(1);

    const targetFlux = 12.2 + this.hyperjumpPulse * 86 + Math.sin(t * 2.2) * 1.8;
    this.hyperFlux += (targetFlux - this.hyperFlux) * 0.32;

    const targetPressure = (this.shutterOpen ? 100.9 : 101.3) + Math.sin(t * 0.7) * 0.14;
    this.hullPressure += (targetPressure - this.hullPressure) * 0.18;

    this.gardenO2 += (gMode.targetO2 + Math.sin(t * 0.6) * 0.28 - this.gardenO2) * 0.16;
    this.gardenHumidity += (gMode.targetHum + Math.cos(t * 0.45) * 1.1 - this.gardenHumidity) * 0.15;
    this.gardenTemp += (gMode.targetTemp + Math.sin(t * 0.35) * 0.25 - this.gardenTemp) * 0.15;

    this.cryoTemp += (-142.1 + Math.sin(t * 0.5) * 0.28 - this.cryoTemp) * 0.2;
    this.galleyTemp += (drink.temp + Math.sin(t * 0.9) * 0.6 - this.galleyTemp) * 0.16;

    this.pushHistory(this.reactorTempHistory, this.reactorTemp);
    this.pushHistory(this.powerHistory, this.reactorPower);
    this.pushHistory(this.fluxHistory, this.hyperFlux);
    this.pushHistory(this.gardenO2History, this.gardenO2);
    this.pushHistory(this.cryoVitalsHistory, this.sampleEcg(this.tickCount));
    this.pushHistory(this.pressureHistory, this.hullPressure);
  }

  getReactorMode() {
    return REACTOR_MODES[this.reactorModeIdx];
  }

  getGardenMode() {
    return GARDEN_MODES[this.gardenModeIdx];
  }

  getCurrentDrink() {
    return DRINKS[this.drinkIdx];
  }

  getCurrentOrrery() {
    return ORRERY_SYSTEMS[this.orreryIdx];
  }

  getTick() {
    return this.tickCount;
  }

  stop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
      this.started = false;
    }
  }
}

export const shipTelemetry = new ShipTelemetryEngine();
