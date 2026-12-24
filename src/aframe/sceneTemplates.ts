import {
  ROOMS,
  getHydroponicsHeight,
  getRoomFloorHeight,
  type RoomId,
  type SpawnPoint,
} from '../ship/rooms';

export const ROOM_FOG: Record<RoomId, { color: string; density: number }> = {
  bridge: { color: '#060b14', density: 0.012 },
  corridor: { color: '#060c17', density: 0.022 },
  hydroponics: { color: '#0a1c17', density: 0.008 },
  observatory: { color: '#050812', density: 0.008 },
  lounge: { color: '#14100b', density: 0.014 },
  cryobay: { color: '#06111c', density: 0.022 },
  airlock: { color: '#0a0b10', density: 0.018 },
  engineering: { color: '#0a0b10', density: 0.024 },
};

function buildRigMarkup(roomId: RoomId, spawn: SpawnPoint): string {
  const { accentHex } = ROOMS[roomId];
  const [x, y, z] = spawn.position;
  return `
    <a-entity id="rig"
      position="${x} ${y} ${z}"
      rotation="0 ${spawn.rotationY} 0"
      quest-teleport="roomId: ${roomId};">
      <a-camera position="0 1.6 0" fov="74" look-controls="pointerLockEnabled: false" wasd-controls="enabled: false">
        <a-entity vr-fader></a-entity>
        <a-entity cursor="fuse: false; rayOrigin: mouse" raycaster="objects: .clickable; far: 42"></a-entity>
      </a-camera>
      <a-entity id="leftHand"
        laser-controls="hand: left"
        raycaster="objects: .clickable; far: 36; lineColor: ${accentHex}; lineOpacity: 0.78">
      </a-entity>
      <a-entity id="rightHand"
        laser-controls="hand: right"
        raycaster="objects: .clickable; far: 36; lineColor: ${accentHex}; lineOpacity: 0.78">
      </a-entity>
    </a-entity>
  `;
}

function buildBridgeRoom(): string {
  return `
    <!-- Deep Space Nebula Sky + Exterior Ringed Planet + Exterior-Only Hyperjump Streaks -->
    <a-sky radius="95" procedural-material="kind: sky-nebula; side: back"></a-sky>
    <a-entity warp-stars="count: 220"></a-entity>

    <a-entity position="-15 5.5 -42" slow-spin="speedY: 0.025">
      <a-sphere radius="9.5" segments-width="36" segments-height="24"
        procedural-material="kind: gas-giant; roughness: 0.82; metalness: 0.05"></a-sphere>
      <a-ring radius-inner="12.5" radius-outer="21.0" segments-theta="64" rotation="74 18 14"
        procedural-material="kind: planet-ring; side: double"></a-ring>
    </a-entity>

    <!-- Lighting Rig -->
    <a-entity light="type: hemisphere; color: #b8dcff; groundColor: #141e30; intensity: 0.9"></a-entity>
    <a-entity light="type: directional; color: #ffe4c4; intensity: 0.85" position="4 5 2"></a-entity>
    <a-entity light="type: point; color: #38bdf8; intensity: 1.8; distance: 12" position="0 3.2 -1.8"></a-entity>
    <a-entity light="type: point; color: #f59e0b; intensity: 1.1; distance: 10" position="0 2.8 3.6"></a-entity>

    <!-- Walkable Free-Teleport Deck Floor & Ceiling -->
    <a-plane position="0 0 0.5" rotation="-90 0 0" width="12.4" height="11.2"
      teleport-floor
      procedural-material="kind: deck; accent: #38bdf8; repeatX: 5; repeatY: 5; metalness: 0.55; roughness: 0.45"></a-plane>
    <a-plane position="0 4.4 0.5" rotation="90 0 0" width="12.4" height="11.2"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 4; metalness: 0.6; roughness: 0.48"></a-plane>

    <!-- Side & Aft Armored Bulkhead Walls -->
    <a-box position="0 2.2 5.9" width="12.4" height="4.4" depth="0.28"
      procedural-material="kind: hull-dark; repeatX: 5; repeatY: 2; metalness: 0.6; roughness: 0.44"></a-box>
    <a-box position="-6.1 2.2 0.5" width="0.28" height="4.4" depth="11.2"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 2; metalness: 0.6; roughness: 0.44"></a-box>
    <a-box position="6.1 2.2 0.5" width="0.28" height="4.4" depth="11.2"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 2; metalness: 0.6; roughness: 0.44"></a-box>

    <!-- Forward Panoramic Viewport Frame (z = -5.0) -->
    <a-box position="0 0.52 -5.0" width="12.4" height="1.04" depth="0.46"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 1; metalness: 0.68; roughness: 0.36"></a-box>
    <a-box position="0 4.02 -5.0" width="12.4" height="0.78" depth="0.46"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 1; metalness: 0.68; roughness: 0.36"></a-box>
    <a-box position="-5.6 2.35 -5.0" width="1.1" height="2.7" depth="0.42"
      material="color: #182334; metalness: 0.78; roughness: 0.32"></a-box>
    <a-box position="5.6 2.35 -5.0" width="1.1" height="2.7" depth="0.42"
      material="color: #182334; metalness: 0.78; roughness: 0.32"></a-box>
    <a-box position="-2.3 2.35 -4.98" width="0.16" height="2.7" depth="0.24"
      material="color: #1e2c40; metalness: 0.82; roughness: 0.28"></a-box>
    <a-box position="2.3 2.35 -4.98" width="0.16" height="2.7" depth="0.24"
      material="color: #1e2c40; metalness: 0.82; roughness: 0.28"></a-box>
    <a-plane position="0 2.35 -4.96" width="10.2" height="2.65"
      material="color: #7dd3fc; opacity: 0.08; transparent: true; roughness: 0.1; metalness: 0.2; depthWrite: false"></a-plane>

    <!-- Structural Hull Rib Arches -->
    <a-entity position="0 0 -3.2" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 -0.2" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 3.6" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>

    <!-- Hero Centerpiece: Curved Helm Console with Live Real-Time Raised Monitors + Hyperjump Switch -->
    <a-entity position="0 0 -2.1" helm-console></a-entity>
    <a-entity position="0 0.94 -1.78" rotation="-34 0 0"
      ship-switch="event: ship-hyperjump; label: ГИПЕРПРЫЖОК; accent: #38bdf8"></a-entity>

    <!-- Port & Starboard Live Real-Time Telemetry Wall Displays -->
    <a-entity position="-5.9 1.9 -1.65" rotation="0 90 0"
      console-display="channel: nav; title: КУРС И НАВИГАЦИЯ; accent: #38bdf8; graph: orbit; width: 2.2; height: 1.35"></a-entity>
    <a-entity position="5.9 1.9 -1.65" rotation="0 -90 0"
      console-display="channel: deck; title: ТЕЛЕМЕТРИЯ ПАЛУБЫ; line3: 8 отсеков · Биокупол 780 м²; accent: #f59e0b; graph: bars; width: 2.2; height: 1.35"></a-entity>

    <!-- Photorealistic Captain Crew Member with Interactive 3D Branching Dialogue -->
    <a-entity position="-2.45 0 1.25" crew-sprite="profileId: anna"></a-entity>

    <!-- Bulkhead Portal Doors (Proximity Required) -->
    <a-entity position="0 0 5.65" rotation="0 180 0"
      bulkhead-portal="target: corridor; from: bridge; accent: #60a5fa"></a-entity>
    <a-entity position="5.85 0 1.6" rotation="0 -90 0"
      bulkhead-portal="target: observatory; from: bridge; accent: #818cf8"></a-entity>
    <a-entity position="-5.85 0 1.6" rotation="0 90 0"
      bulkhead-portal="target: hydroponics; from: bridge; accent: #34d399"></a-entity>

    <!-- Magnetic Seating Teleport Points: Pilot Chair, Navigator Chair & Central Captain's Chair -->
    <a-entity position="-1.05 0.55 -0.85" rotation="0 0 0"
      teleport-pad="accent: #38bdf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.92; useFaceYaw: true"></a-entity>
    <a-entity position="1.05 0.55 -0.85" rotation="0 0 0"
      teleport-pad="accent: #38bdf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.92; useFaceYaw: true"></a-entity>
    <a-entity position="0 0.63 0.95" rotation="0 0 0"
      teleport-pad="accent: #fde047; seat: true; seatOffsetY: -0.26; radius: 0.28; snapRadius: 1.05; useFaceYaw: true"></a-entity>

    <!-- Suggested Threshold & Vantage Magnetic Teleport Pads -->
    <a-entity position="0 0 2.55" teleport-pad="accent: #38bdf8; snapRadius: 0.95"></a-entity>
    <a-entity position="-4.2 0 1.6" teleport-pad="accent: #34d399"></a-entity>
    <a-entity position="4.2 0 1.6" teleport-pad="accent: #818cf8"></a-entity>
    <a-entity position="0 0 4.1" teleport-pad="accent: #60a5fa"></a-entity>
  `;
}

function buildCorridorRoom(): string {
  return `
    <!-- Deep Space Sky & Gas Giant visible through Port Observation Window -->
    <a-sky radius="95" procedural-material="kind: sky-deep; side: back"></a-sky>
    <a-entity position="-32 3 -1" slow-spin="speedY: 0.02">
      <a-sphere radius="11" segments-width="32" segments-height="24"
        procedural-material="kind: gas-giant; roughness: 0.85; metalness: 0.05"></a-sphere>
      <a-ring radius-inner="14" radius-outer="22" segments-theta="64" rotation="72 15 -18"
        procedural-material="kind: planet-ring; side: double"></a-ring>
    </a-entity>

    <!-- Lighting -->
    <a-entity light="type: hemisphere; color: #a7d4ff; groundColor: #131c2b; intensity: 0.9"></a-entity>
    <a-entity light="type: point; color: #60a5fa; intensity: 1.5; distance: 12" position="0 3.4 -4.8"></a-entity>
    <a-entity light="type: point; color: #ffe1b5; intensity: 1.4; distance: 12" position="0 3.4 0"></a-entity>
    <a-entity light="type: point; color: #60a5fa; intensity: 1.5; distance: 12" position="0 3.4 4.8"></a-entity>

    <!-- Walkable Free-Teleport Floor & Ceiling -->
    <a-plane position="0 0 0" rotation="-90 0 0" width="6.8" height="16.4"
      teleport-floor
      procedural-material="kind: deck; accent: #60a5fa; repeatX: 3; repeatY: 7; metalness: 0.58; roughness: 0.44"></a-plane>
    <a-plane position="0 4.2 0" rotation="90 0 0" width="6.8" height="16.4"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 7; metalness: 0.6; roughness: 0.48"></a-plane>

    <!-- Illuminated Floor Guide Strips -->
    <a-box position="-1.1 0.015 0" width="0.06" height="0.02" depth="14.5"
      material="color: #60a5fa; emissive: #3b82f6; emissiveIntensity: 1.0"></a-box>
    <a-box position="1.1 0.015 0" width="0.06" height="0.02" depth="14.5"
      material="color: #60a5fa; emissive: #3b82f6; emissiveIntensity: 1.0"></a-box>

    <!-- End & Starboard Bulkhead Walls -->
    <a-box position="0 2.1 -8.05" width="6.8" height="4.2" depth="0.28"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 2"></a-box>
    <a-box position="0 2.1 8.05" width="6.8" height="4.2" depth="0.28"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 2"></a-box>
    <a-box position="3.35 2.1 0" width="0.28" height="4.2" depth="16.4"
      procedural-material="kind: hull-dark; repeatX: 7; repeatY: 2"></a-box>

    <!-- Port Wall with Central Space Observation Window (z = -2.0 .. +2.0) & Solid Door Sections -->
    <a-box position="-3.35 2.1 -5.1" width="0.28" height="4.2" depth="6.2"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 2"></a-box>
    <a-box position="-3.35 2.1 5.1" width="0.28" height="4.2" depth="6.2"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 2"></a-box>
    <a-box position="-3.35 0.55 0" width="0.4" height="1.1" depth="4.0"
      material="color: #182334; metalness: 0.72; roughness: 0.35"></a-box>
    <a-box position="-3.35 3.65 0" width="0.4" height="1.1" depth="4.0"
      material="color: #182334; metalness: 0.72; roughness: 0.35"></a-box>
    <a-plane position="-3.3 2.1 0" rotation="0 90 0" width="3.9" height="2.1"
      material="color: #93c5fd; opacity: 0.1; transparent: true; depthWrite: false"></a-plane>

    <!-- Structural Vaulted Hull Arches (Cleanly clear of all doors and screens) -->
    <a-entity position="0 0 -6.35" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 -2.85" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 2.85" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 6.35" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>

    <!-- Live Real-Time Corridor Telemetry & Deck Directory Screen -->
    <a-entity position="3.12 1.85 -1.95" rotation="0 -90 0"
      console-display="channel: corridor; title: СХЕМА ПАЛУБЫ №1; line3: Левый борт: Биокупол и Шлюз · Правый: Обсерватория, Камбуз, Криоотсек; accent: #60a5fa; graph: bars; width: 1.24; height: 0.88"></a-entity>

    <!-- Low-Poly Patrolling Corridor Service Drone -->
    <a-entity position="0 1.65 0"
      ship-drone="name: Дрон «Искра-4»; accent: #60a5fa; patrolAxis: z; patrolRange: 4.6; height: 1.68; greeting: Бип-бип! Все 8 отсеков «Авроры-9» герметичны. Загляните в новый огромный биокупол!"></a-entity>

    <!-- All 7 Bulkhead Door Portals (Proximity Required) -->
    <a-entity position="0 0 -7.8" rotation="0 0 0"
      bulkhead-portal="target: bridge; from: corridor; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 7.8" rotation="0 180 0"
      bulkhead-portal="target: engineering; from: corridor; accent: #f59e0b"></a-entity>
    <a-entity position="-3.12 0 -4.4" rotation="0 90 0"
      bulkhead-portal="target: hydroponics; from: corridor; accent: #34d399"></a-entity>
    <a-entity position="-3.12 0 4.4" rotation="0 90 0"
      bulkhead-portal="target: airlock; from: corridor; accent: #fb923c"></a-entity>
    <a-entity position="3.12 0 -4.4" rotation="0 -90 0"
      bulkhead-portal="target: observatory; from: corridor; accent: #818cf8"></a-entity>
    <a-entity position="3.12 0 0" rotation="0 -90 0"
      bulkhead-portal="target: lounge; from: corridor; accent: #fbbf24"></a-entity>
    <a-entity position="3.12 0 4.4" rotation="0 -90 0"
      bulkhead-portal="target: cryobay; from: corridor; accent: #22d3ee"></a-entity>

    <!-- Suggested Threshold Teleport Pads -->
    <a-entity position="0 0 -6.1" teleport-pad="accent: #38bdf8"></a-entity>
    <a-entity position="0 0 -4.4" teleport-pad="accent: #34d399"></a-entity>
    <a-entity position="1.35 0 0" teleport-pad="accent: #fbbf24"></a-entity>
    <a-entity position="0 0 4.4" teleport-pad="accent: #22d3ee"></a-entity>
    <a-entity position="0 0 6.1" teleport-pad="accent: #f59e0b"></a-entity>
  `;
}

function buildHydroponicsRoom(): string {
  // Helper to place any entity flush on the sculpted 30m x 26m elevation terrain
  const pt = (x: number, z: number, dy = 0) => `${x} ${(getHydroponicsHeight(x, z) + dy).toFixed(2)} ${z}`;

  // Forest Zone (North-West) + Hilltop & Park Perimeter Trees
  const trees: Array<{ x: number; z: number; scale: number; tint: string }> = [
    // Deep Forest Grove (Зона леса)
    { x: -12.4, z: -10.2, scale: 1.75, tint: '#15803d' },
    { x: -9.8, z: -9.4, scale: 1.55, tint: '#16a34a' },
    { x: -6.4, z: -10.4, scale: 1.65, tint: '#22c55e' },
    { x: -3.2, z: -9.2, scale: 1.35, tint: '#10b981' },
    { x: -12.8, z: -6.2, scale: 1.85, tint: '#166534' },
    { x: -9.4, z: -5.8, scale: 1.6, tint: '#22c55e' },
    { x: -6.2, z: -6.5, scale: 1.45, tint: '#16a34a' },
    { x: -3.4, z: -5.1, scale: 1.25, tint: '#34d399' },
    { x: -11.5, z: -2.4, scale: 1.5, tint: '#15803d' },
    { x: -7.8, z: -2.6, scale: 1.32, tint: '#10b981' },
    { x: -4.4, z: -1.8, scale: 1.12, tint: '#4ade80' },
    // Scenic Hilltop & Lakeside Accent Trees
    { x: -12.6, z: 5.2, scale: 1.42, tint: '#22c55e' },
    { x: -11.8, z: 9.8, scale: 1.35, tint: '#16a34a' },
    { x: -5.2, z: 10.6, scale: 1.22, tint: '#34d399' },
    { x: 8.6, z: 8.8, scale: 1.28, tint: '#10b981' },
    { x: 9.8, z: 5.8, scale: 1.05, tint: '#22c55e' },
  ];

  const treeMarkup = trees
    .map(
      (tr) =>
        `<a-entity position="${pt(tr.x, tr.z, -0.06)}" garden-tree="scale: ${tr.scale}; tint: ${tr.tint}"></a-entity>`
    )
    .join('\n    ');

  // 5 Vertical Hydroponic Grow Towers along the Northern Fields Terrace
  const towerXs = [1.4, 3.4, 5.4, 7.4, 9.2];
  const towerMarkup = towerXs
    .map((tx) => `<a-entity position="${pt(tx, -11.2)}" hydroponic-tower></a-entity>`)
    .join('\n    ');

  const hilltopY = getHydroponicsHeight(-8.4, 7.0);
  const bridgeMidY = getRoomFloorHeight('hydroponics', 0, 4.4);

  return `
    <!-- Deep Space Nebula Visible Through Soaring 10.6m Glass Bio-Dome Skylight -->
    <a-sky radius="120" procedural-material="kind: sky-nebula; side: back"></a-sky>
    <a-entity garden-climate-controller></a-entity>

    <!-- Expansive Botanical Park Daylight Lighting Rig -->
    <a-entity id="gardenHemiLight" light="type: hemisphere; color: #d1fae5; groundColor: #12291e; intensity: 1.02"></a-entity>
    <a-entity light="type: directional; color: #fef9c3; intensity: 1.05" position="8 14 -6"></a-entity>
    <a-entity id="gardenSunLight" light="type: point; color: #fef3c7; intensity: 2.3; distance: 34" position="0 8.8 0"></a-entity>
    <a-entity light="type: point; color: #34d399; intensity: 1.5; distance: 22" position="-8 5.2 -6"></a-entity>
    <a-entity light="type: point; color: #fde68a; intensity: 1.4; distance: 22" position="-7 6.2 7"></a-entity>

    <!-- Sculpted 30m x 26m Multi-Biome 3D Elevation Terrain (Freely Teleportable Everywhere!) -->
    <a-entity botanical-terrain teleport-floor></a-entity>

    <!-- Flat East Arrival Deck Strip Around Bulkhead Doors (x = 11.4..14.9) -->
    <a-box position="13.15 0.015 0" width="3.5" height="0.03" depth="24.5"
      teleport-floor
      procedural-material="kind: deck; accent: #34d399; repeatX: 2; repeatY: 10; metalness: 0.45; roughness: 0.48"></a-box>

    <!-- Perimeter Bio-Dome Enclosure Walls (30m x 26m, 10.6m tall) -->
    <a-box position="14.9 5.3 0" width="0.34" height="10.6" depth="26.2"
      procedural-material="kind: hull-light; repeatX: 10; repeatY: 4"></a-box>
    <a-box position="-14.9 1.6 0" width="0.34" height="3.2" depth="26.2"
      procedural-material="kind: hull-dark; repeatX: 10; repeatY: 1"></a-box>
    <a-plane position="-14.72 6.8 0" rotation="0 90 0" width="25.8" height="7.4"
      material="color: #93c5fd; opacity: 0.09; transparent: true; depthWrite: false"></a-plane>

    <a-box position="0 2.0 -12.9" width="30.0" height="4.0" depth="0.34"
      procedural-material="kind: hull-light; repeatX: 11; repeatY: 2"></a-box>
    <a-plane position="0 7.2 -12.72" width="29.6" height="6.6"
      material="color: #a7f3d0; opacity: 0.09; transparent: true; depthWrite: false"></a-plane>

    <a-box position="0 2.0 12.9" width="30.0" height="4.0" depth="0.34"
      procedural-material="kind: hull-light; repeatX: 11; repeatY: 2"></a-box>
    <a-plane position="0 7.2 12.72" rotation="0 180 0" width="29.6" height="6.6"
      material="color: #a7f3d0; opacity: 0.09; transparent: true; depthWrite: false"></a-plane>

    <!-- Grand Bio-Dome Structural Rib Arches & Overhead Glass Skylight -->
    <a-entity position="0 0 -9.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 -3.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 3.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 9.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-plane position="0 10.48 0" rotation="90 0 0" width="29.4" height="25.6"
      material="color: #a7f3d0; opacity: 0.11; transparent: true; depthWrite: false"></a-plane>

    <!-- ZONE 1: Зона воды — Large Animated Lagoon, Lily Pads, Fountain & Walkable Wooden Footbridge -->
    <a-entity garden-lagoon teleport-floor></a-entity>

    <!-- ZONE 2: Зона полей и гидропоники — Golden Meadow, Wildflowers & 5 Hydroponic Grow Towers -->
    <a-entity garden-meadow-patch></a-entity>
    ${towerMarkup}

    <!-- ZONE 3: Зона леса — 16 Sculpted Multi-Tone Trees Placed Flush on Terrain -->
    ${treeMarkup}

    <!-- ZONE 4: Зона холмов — Scenic Summit Overlook Bench (y = +2.65m!) with Seated Teleport Pads -->
    <a-entity position="-8.4 ${hilltopY.toFixed(2)} 7.0" rotation="0 132 0">
      <a-box position="0 0.36 0" width="2.4" height="0.1" depth="0.62"
        material="color: #7c5233; roughness: 0.72; metalness: 0.08"></a-box>
      <a-box position="-0.95 0.18 0" width="0.14" height="0.36" depth="0.52"
        material="color: #243245; metalness: 0.65; roughness: 0.4"></a-box>
      <a-box position="0.95 0.18 0" width="0.14" height="0.36" depth="0.52"
        material="color: #243245; metalness: 0.65; roughness: 0.4"></a-box>
      <a-entity position="-0.58 0.42 0" rotation="0 180 0"
        teleport-pad="accent: #34d399; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
      <a-entity position="0.58 0.42 0" rotation="0 180 0"
        teleport-pad="accent: #34d399; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
    </a-entity>

    <!-- Lakeside Park Bench Overlooking the Water Lagoon with Seated Teleport Pads -->
    <a-entity position="${pt(6.8, 1.1)}" rotation="0 138 0">
      <a-box position="0 0.36 0" width="2.2" height="0.1" depth="0.6"
        material="color: #7c5233; roughness: 0.72; metalness: 0.08"></a-box>
      <a-box position="-0.85 0.18 0" width="0.14" height="0.36" depth="0.5"
        material="color: #243245; metalness: 0.65; roughness: 0.4"></a-box>
      <a-box position="0.85 0.18 0" width="0.14" height="0.36" depth="0.5"
        material="color: #243245; metalness: 0.65; roughness: 0.4"></a-box>
      <a-entity position="-0.54 0.42 0" rotation="0 0 0"
        teleport-pad="accent: #38bdf8; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.82; useFaceYaw: true"></a-entity>
      <a-entity position="0.54 0.42 0" rotation="0 0 0"
        teleport-pad="accent: #38bdf8; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.82; useFaceYaw: true"></a-entity>
    </a-entity>

    <!-- Park Zone Wayfinding Signposts Placed Flush on Terrain -->
    <a-entity position="${pt(-3.2, -3.2)}" rotation="0 42 0"
      garden-signpost="title: ЗОНА ЛЕСА; subtitle: Тенистая роща и мхи; accent: #22c55e"></a-entity>
    <a-entity position="${pt(5.8, -4.4)}" rotation="0 -28 0"
      garden-signpost="title: ЗОНА ПОЛЕЙ; subtitle: Луга, цветы и гидропоника; accent: #eab308"></a-entity>
    <a-entity position="${pt(8.2, 2.2)}" rotation="0 -55 0"
      garden-signpost="title: ЗОНА ВОДЫ; subtitle: Лагуна и деревянный мост; accent: #38bdf8"></a-entity>
    <a-entity position="${pt(-3.6, 5.2)}" rotation="0 52 0"
      garden-signpost="title: ЗОНА ХОЛМОВ; subtitle: Смотровая вершина +2.7 м; accent: #34d399"></a-entity>

    <!-- Gentle Golden Fireflies Drifting Across All 4 Zones -->
    <a-entity garden-fireflies="count: 95; spreadX: 25; spreadZ: 21"></a-entity>

    <!-- Live Real-Time Climate Telemetry Display & Light Mode Switch on East Arrival Terrace -->
    <a-entity id="gardenClimateScreen" position="14.62 2.25 0" rotation="0 -90 0"
      console-display="channel: garden; title: БИОКУПОЛ · КЛИМАТ-КОНТРОЛЬ; accent: #34d399; graph: wave; width: 2.2; height: 1.32"></a-entity>
    <a-entity position="14.56 1.25 0" rotation="0 -90 0"
      ship-switch="event: ship-cycle-garden; label: РЕЖИМ СВЕТА; accent: #34d399"></a-entity>

    <!-- Photorealistic Botanist Kira Savelyeva (With Interactive 3D Branching Dialogue) & Hover Drone -->
    <a-entity position="${pt(8.6, -0.7)}" crew-sprite="profileId: kira"></a-entity>
    <a-entity position="3.4 2.4 4.4"
      ship-drone="name: Дрон «Флора»; accent: #34d399; patrolAxis: circle; patrolRange: 4.8; height: 2.6; greeting: Опыление во всех 4 зонах биокупола завершено! Попробуйте подняться на холмы!"></a-entity>

    <!-- East Wall Bulkhead Portals to Bridge & Corridor -->
    <a-entity position="14.68 0 -3.2" rotation="0 -90 0"
      bulkhead-portal="target: bridge; from: hydroponics; accent: #38bdf8"></a-entity>
    <a-entity position="14.68 0 3.2" rotation="0 -90 0"
      bulkhead-portal="target: corridor; from: hydroponics; accent: #60a5fa"></a-entity>

    <!-- Suggested Landmark Teleport Pads (Doors, Bridge, Fields, Forest, & Hilltop Overlook!) -->
    <a-entity position="12.8 0 -3.2" teleport-pad="accent: #38bdf8"></a-entity>
    <a-entity position="12.8 0 3.2" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="0 ${bridgeMidY.toFixed(2)} 4.4" teleport-pad="accent: #38bdf8"></a-entity>
    <a-entity position="${pt(4.6, -5.8, 0.02)}" teleport-pad="accent: #eab308"></a-entity>
    <a-entity position="${pt(-6.8, -4.6, 0.02)}" teleport-pad="accent: #22c55e"></a-entity>
    <a-entity position="${pt(-6.4, 5.1, 0.02)}" teleport-pad="accent: #34d399"></a-entity>
  `;
}

function buildObservatoryRoom(): string {
  return `
    <!-- Calm Luminous Nebula Sky & Ringed Gas Giant + Moon -->
    <a-sky radius="110" procedural-material="kind: sky-amber; side: back"></a-sky>

    <a-entity position="24 7 -22" slow-spin="speedY: 0.022">
      <a-sphere radius="10.5" segments-width="36" segments-height="26"
        procedural-material="kind: gas-giant; roughness: 0.82; metalness: 0.04"></a-sphere>
      <a-ring radius-inner="13.5" radius-outer="22.5" segments-theta="64" rotation="70 -20 12"
        procedural-material="kind: planet-ring; side: double"></a-ring>
    </a-entity>
    <a-sphere position="14 10 -34" radius="1.9" material="color: #cbd5e1; roughness: 0.9; metalness: 0.05"></a-sphere>

    <!-- Ambient Starlight + Warm Dome Rim Light -->
    <a-entity light="type: hemisphere; color: #c7d2fe; groundColor: #141c2c; intensity: 0.95"></a-entity>
    <a-entity light="type: directional; color: #fde68a; intensity: 0.9" position="8 6 -6"></a-entity>
    <a-entity light="type: point; color: #818cf8; intensity: 1.8; distance: 12" position="0.4 2.4 0"></a-entity>

    <!-- Walkable Free-Teleport D-Shaped Floor -->
    <a-plane position="-2.55 0 0" rotation="-90 0 0" width="5.35" height="12.1"
      teleport-floor
      procedural-material="kind: deck; accent: #818cf8; repeatX: 3; repeatY: 6; metalness: 0.5; roughness: 0.45"></a-plane>
    <a-cylinder position="0 -0.1 0" radius="6.08" height="0.2" segments-radial="24"
      teleport-floor
      procedural-material="kind: deck; accent: #818cf8; repeatX: 5; repeatY: 5; metalness: 0.5; roughness: 0.45"></a-cylinder>

    <!-- Clean Unobstructed West Bulkhead Vestibule (Zero Ring Overlap on Doors!) -->
    <a-box position="-5.18 2.35 0" width="0.3" height="4.72" depth="12.15"
      procedural-material="kind: hull-dark; repeatX: 5; repeatY: 2"></a-box>
    <a-plane position="-2.58 4.65 0" rotation="90 0 0" width="5.28" height="12.1"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 5"></a-plane>

    <a-box position="-2.58 0.45 -5.95" width="5.28" height="0.9" depth="0.3"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 1"></a-box>
    <a-box position="-2.58 4.2 -5.95" width="5.28" height="0.9" depth="0.3"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 1"></a-box>
    <a-plane position="-2.58 2.32 -5.92" width="5.1" height="2.88"
      material="color: #93c5fd; opacity: 0.08; transparent: true; depthWrite: false"></a-plane>

    <a-box position="-2.58 0.45 5.95" width="5.28" height="0.9" depth="0.3"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 1"></a-box>
    <a-box position="-2.58 4.2 5.95" width="5.28" height="0.9" depth="0.3"
      procedural-material="kind: hull-dark; repeatX: 3; repeatY: 1"></a-box>
    <a-plane position="-2.58 2.32 5.92" rotation="0 180 0" width="5.1" height="2.88"
      material="color: #93c5fd; opacity: 0.08; transparent: true; depthWrite: false"></a-plane>

    <!-- Semicircular East Space Dome Structure (Strictly x >= 0) -->
    <a-torus position="0 0.7 0" rotation="0 90 0" scale="1 0.66 1" radius="5.95" radius-tubular="0.16" arc="180" segments-tubular="36"
      material="color: #1c273b; metalness: 0.8; roughness: 0.28"></a-torus>
    <a-torus position="0 0.72 0" rotation="90 0 -90" radius="5.95" radius-tubular="0.22" arc="180" segments-tubular="36"
      material="color: #1c273b; metalness: 0.78; roughness: 0.3"></a-torus>
    <a-torus position="0 3.48 0" rotation="90 0 -90" radius="4.21" radius-tubular="0.09" arc="180" segments-tubular="32"
      material="color: #24334a; metalness: 0.8; roughness: 0.28"></a-torus>

    <a-torus position="0 0.7 0" rotation="0 0 0" scale="1 0.66 1" radius="5.95" radius-tubular="0.11" arc="90" segments-tubular="24"
      material="color: #24334a; metalness: 0.8; roughness: 0.28"></a-torus>
    <a-torus position="0 0.7 0" rotation="0 45 0" scale="1 0.66 1" radius="5.95" radius-tubular="0.11" arc="90" segments-tubular="24"
      material="color: #24334a; metalness: 0.8; roughness: 0.28"></a-torus>
    <a-torus position="0 0.7 0" rotation="0 -45 0" scale="1 0.66 1" radius="5.95" radius-tubular="0.11" arc="90" segments-tubular="24"
      material="color: #24334a; metalness: 0.8; roughness: 0.28"></a-torus>

    <a-sphere position="0 0.7 0" scale="1 0.66 1" radius="5.92" phi-start="90" phi-length="180" theta-length="90"
      material="color: #93c5fd; opacity: 0.08; transparent: true; side: back; depthWrite: false"></a-sphere>

    <!-- Curved Observation Benches Inside East Dome with Seated Magnetic Teleport Pads -->
    <a-entity position="3.6 0 -2.8" rotation="0 -42 0">
      <a-box position="0 0.34 0" width="2.2" height="0.46" depth="0.68"
        material="color: #253348; metalness: 0.45; roughness: 0.55"></a-box>
      <a-entity position="-0.55 0.58 0" rotation="0 0 0"
        teleport-pad="accent: #818cf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
      <a-entity position="0.55 0.58 0" rotation="0 0 0"
        teleport-pad="accent: #818cf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
    </a-entity>
    <a-entity position="3.6 0 2.8" rotation="0 42 0">
      <a-box position="0 0.34 0" width="2.2" height="0.46" depth="0.68"
        material="color: #253348; metalness: 0.45; roughness: 0.55"></a-box>
      <a-entity position="-0.55 0.58 0" rotation="0 0 0"
        teleport-pad="accent: #818cf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
      <a-entity position="0.55 0.58 0" rotation="0 0 0"
        teleport-pad="accent: #818cf8; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.85; useFaceYaw: true"></a-entity>
    </a-entity>

    <!-- Hero Centerpiece: Interactive Holographic Star Orrery -->
    <a-entity position="0.45 0 0" star-orrery></a-entity>

    <!-- Live Real-Time Observatory Diagnostic Display Mounted Between West Doors -->
    <a-entity id="orreryScreen" position="-4.94 1.85 0.2" rotation="0 90 0"
      console-display="channel: orrery; title: ЗВЁЗДНЫЙ ПЛАНЕТАРИЙ; accent: #818cf8; graph: orbit; width: 1.55; height: 1.0"></a-entity>

    <!-- Photorealistic Astrophysicist Elena Morozova with Interactive Branching Dialogue -->
    <a-entity position="-1.75 0 2.35" crew-sprite="profileId: elena"></a-entity>

    <!-- Bulkhead Portals Cleanly Mounted on Straight West Hull Wall -->
    <a-entity position="-4.94 0 -2.0" rotation="0 90 0"
      bulkhead-portal="target: bridge; from: observatory; accent: #38bdf8"></a-entity>
    <a-entity position="-4.94 0 2.4" rotation="0 90 0"
      bulkhead-portal="target: corridor; from: observatory; accent: #60a5fa"></a-entity>

    <!-- Suggested Threshold & Dome Teleport Pads -->
    <a-entity position="-3.8 0 -2.0" teleport-pad="accent: #38bdf8"></a-entity>
    <a-entity position="-3.8 0 2.4" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="3.1 0 0" teleport-pad="accent: #818cf8"></a-entity>
  `;
}

function buildLoungeRoom(): string {
  return `
    <!-- Warm Deep Space Sky Outside East Panoramic Window -->
    <a-sky radius="95" procedural-material="kind: sky-amber; side: back"></a-sky>

    <!-- Cozy Warm Amber & Soft Daylight Galley Lighting -->
    <a-entity light="type: hemisphere; color: #ffedd5; groundColor: #261a12; intensity: 0.96"></a-entity>
    <a-entity light="type: directional; color: #fde68a; intensity: 0.85" position="4 5 1"></a-entity>
    <a-entity light="type: point; color: #fbbf24; intensity: 1.7; distance: 14" position="0.5 3.3 -3.2"></a-entity>
    <a-entity light="type: point; color: #f59e0b; intensity: 1.5; distance: 13" position="1.6 3.0 0.8"></a-entity>
    <a-entity light="type: point; color: #fed7aa; intensity: 1.3; distance: 12" position="-2.0 3.0 2.2"></a-entity>

    <!-- Walkable Warm Wood Deck Floor & Acoustic Ceiling -->
    <a-plane position="0 0 0" rotation="-90 0 0" width="11.6" height="11.2"
      teleport-floor
      procedural-material="kind: warm-wood; repeatX: 5; repeatY: 5; metalness: 0.14; roughness: 0.54"></a-plane>
    <a-plane position="0 4.35 0" rotation="90 0 0" width="11.6" height="11.2"
      procedural-material="kind: hull-light; repeatX: 4; repeatY: 4; metalness: 0.4; roughness: 0.52"></a-plane>

    <!-- Warm Perimeter Bulkhead Walls -->
    <a-box position="0 2.18 -5.55" width="11.6" height="4.36" depth="0.28"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="0 2.18 5.55" width="11.6" height="4.36" depth="0.28"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="-5.75 2.18 0" width="0.28" height="4.36" depth="11.2"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>

    <!-- East Wall with Wide Panoramic Space Window -->
    <a-box position="5.75 0.58 0" width="0.34" height="1.16" depth="11.2"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 1"></a-box>
    <a-box position="5.75 3.88 0" width="0.34" height="0.96" depth="11.2"
      procedural-material="kind: hull-dark; repeatX: 4; repeatY: 1"></a-box>
    <a-box position="5.75 2.25 -4.6" width="0.34" height="2.4" depth="2.0"
      procedural-material="kind: hull-dark; repeatX: 1; repeatY: 2"></a-box>
    <a-box position="5.75 2.25 4.6" width="0.34" height="2.4" depth="2.0"
      procedural-material="kind: hull-dark; repeatX: 1; repeatY: 2"></a-box>
    <a-plane position="5.68 2.25 0" rotation="0 -90 0" width="7.2" height="2.35"
      material="color: #fde68a; opacity: 0.08; transparent: true; depthWrite: false"></a-plane>

    <!-- Structural Lounge Arches with Warm Amber Accent Strips -->
    <a-entity position="0 0 -2.1" hull-rib-arch="width: 11.1; height: 4.3; accent: #fbbf24"></a-entity>
    <a-entity position="0 0 2.4" hull-rib-arch="width: 11.1; height: 4.3; accent: #fbbf24"></a-entity>

    <!-- Hero Centerpiece: North Galley Counter & Live Real-Time Beverage Synthesizer + 3 Seated Bar Stools -->
    <a-entity position="0.5 0 -4.25" galley-counter>
      <a-entity position="-1.4 0.76 0.88" rotation="0 0 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.18; radius: 0.21; snapRadius: 0.75; useFaceYaw: true"></a-entity>
      <a-entity position="0 0.76 0.88" rotation="0 0 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.18; radius: 0.21; snapRadius: 0.75; useFaceYaw: true"></a-entity>
      <a-entity position="1.4 0.76 0.88" rotation="0 0 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.18; radius: 0.21; snapRadius: 0.75; useFaceYaw: true"></a-entity>
    </a-entity>
    <a-entity id="galleyMenuScreen" position="0.5 2.42 -5.34"
      console-display="channel: galley; title: КАМБУЗ · СИНТЕЗАТОР; accent: #fbbf24; graph: bars; width: 2.2; height: 1.2"></a-entity>
    <a-entity position="0.5 1.12 -3.55" rotation="-24 0 0"
      ship-switch="event: ship-brew-drink; label: НОВЫЙ НАПИТОК; accent: #fbbf24"></a-entity>

    <!-- Two Cozy Social Lounge Booths & Tables with Seated Magnetic Teleport Pads (Sofa Left/Right + Armchair) -->
    <a-entity position="1.9 0 0.3" rotation="0 -25 0" lounge-booth>
      <a-entity position="-0.56 0.48 -1.12" rotation="0 180 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.76; useFaceYaw: true"></a-entity>
      <a-entity position="0.56 0.48 -1.12" rotation="0 180 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.76; useFaceYaw: true"></a-entity>
      <a-entity position="0 0.45 1.12" rotation="0 0 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.82; useFaceYaw: true"></a-entity>
    </a-entity>
    <a-entity position="-1.6 0 2.2" rotation="0 25 0" lounge-booth>
      <a-entity position="-0.56 0.48 -1.12" rotation="0 180 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.76; useFaceYaw: true"></a-entity>
      <a-entity position="0.56 0.48 -1.12" rotation="0 180 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.76; useFaceYaw: true"></a-entity>
      <a-entity position="0 0.45 1.12" rotation="0 0 0"
        teleport-pad="accent: #fbbf24; seat: true; seatOffsetY: -0.38; radius: 0.24; snapRadius: 0.82; useFaceYaw: true"></a-entity>
    </a-entity>

    <!-- Decorative Corner Potted Tree From Hydroponics -->
    <a-entity position="4.55 0 -4.35" garden-tree="scale: 0.56; tint: #22c55e"></a-entity>

    <!-- Photorealistic Crew Members Socializing in the Lounge (Interactive 3D Branching Dialogues!) -->
    <a-entity position="-2.05 0 -3.2" crew-sprite="profileId: maksim"></a-entity>
    <a-entity position="-0.15 0 1.35" crew-sprite="profileId: maria"></a-entity>

    <!-- Bulkhead Portals to Corridor & Cryobay -->
    <a-entity position="-5.5 0 -0.6" rotation="0 90 0"
      bulkhead-portal="target: corridor; from: lounge; accent: #60a5fa"></a-entity>
    <a-entity position="0.4 0 5.3" rotation="0 180 0"
      bulkhead-portal="target: cryobay; from: lounge; accent: #22d3ee"></a-entity>

    <!-- Suggested Threshold & Galley Magnetic Teleport Pads -->
    <a-entity position="-4.1 0 -0.6" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="0.5 0 -2.05" teleport-pad="accent: #fbbf24; snapRadius: 0.85"></a-entity>
    <a-entity position="0.4 0 3.9" teleport-pad="accent: #22d3ee"></a-entity>
  `;
}

function buildCryobayRoom(): string {
  return `
    <a-sky color="#050b14"></a-sky>

    <!-- Lighting -->
    <a-entity light="type: hemisphere; color: #cffafe; groundColor: #132236; intensity: 0.92"></a-entity>
    <a-entity light="type: directional; color: #e0f2fe; intensity: 0.72" position="-2 5 3"></a-entity>
    <a-entity light="type: point; color: #22d3ee; intensity: 1.6; distance: 12" position="-1.2 3.2 0"></a-entity>
    <a-entity light="type: point; color: #22d3ee; intensity: 1.6; distance: 12" position="2.8 3.2 0"></a-entity>

    <!-- Walkable Free-Teleport Floor & Ceiling -->
    <a-plane position="0 0 0" rotation="-90 0 0" width="12.2" height="11.2"
      teleport-floor
      procedural-material="kind: deck; accent: #22d3ee; repeatX: 5; repeatY: 5; metalness: 0.45; roughness: 0.42"></a-plane>
    <a-plane position="0 4.3 0" rotation="90 0 0" width="12.2" height="11.2"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 4; metalness: 0.45; roughness: 0.48"></a-plane>

    <!-- Four Acoustic Cryo-Deck Walls -->
    <a-box position="0 2.15 -5.55" width="12.2" height="4.3" depth="0.28"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="0 2.15 5.55" width="12.2" height="4.3" depth="0.28"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="-6.05 2.15 0" width="0.28" height="4.3" depth="11.2"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="6.05 2.15 0" width="0.28" height="4.3" depth="11.2"
      procedural-material="kind: hull-light; repeatX: 5; repeatY: 2"></a-box>

    <!-- Structural Arches -->
    <a-entity position="-2.8 0 0" rotation="0 90 0" hull-rib-arch="width: 10.8; height: 4.25; accent: #22d3ee"></a-entity>
    <a-entity position="0.4 0 0" rotation="0 90 0" hull-rib-arch="width: 10.8; height: 4.25; accent: #22d3ee"></a-entity>
    <a-entity position="3.6 0 0" rotation="0 90 0" hull-rib-arch="width: 10.8; height: 4.25; accent: #22d3ee"></a-entity>

    <!-- 6 Interactive Crew Stasis Cryo-Pods -->
    <a-entity position="-2.2 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: А. Волкова; role: Командир экспедиции; temp: -141.8 °C · Пульс 4 уд/мин"></a-entity>
    <a-entity position="0.6 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: К. Савельева; role: Главный ботаник; temp: -142.3 °C · Пульс 5 уд/мин"></a-entity>
    <a-entity position="3.4 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: Е. Морозова; role: Астрофизик; temp: -142.1 °C · Пульс 4 уд/мин"></a-entity>

    <a-entity position="-2.2 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: И. Громов; role: Главный инженер; temp: -141.9 °C · Пульс 5 уд/мин"></a-entity>
    <a-entity position="0.6 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: М. Лебедева; role: Бортовой врач; temp: -142.6 °C · Пульс 4 уд/мин"></a-entity>
    <a-entity position="3.4 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: М. Белов; role: Шеф-повар камбуза; temp: -142.0 °C · Пульс 4 уд/мин"></a-entity>

    <!-- Medical Monitoring Hover Drone -->
    <a-entity position="0.6 1.72 0"
      ship-drone="name: Мед-дрон «Пульс»; accent: #22d3ee; patrolAxis: x; patrolRange: 2.6; height: 1.72; greeting: Все 6 стазис-капсул в норме. Нажмите на любую капсулу — на экране справа видна живая ЭКГ!"></a-entity>

    <!-- East End Live Real-Time Biometric ECG Diagnostic Console -->
    <a-box position="5.35 0.55 0" width="0.85" height="1.1" depth="2.3"
      material="color: #1c2b3d; metalness: 0.65; roughness: 0.38"></a-box>
    <a-entity id="cryoDiagnosticScreen" position="5.78 1.95 0" rotation="0 -90 0"
      console-display="channel: cryo; title: СТАЗИС-МОНИТОР ЭКИПАЖА; accent: #22d3ee; graph: vitals; width: 2.35; height: 1.45"></a-entity>

    <!-- West & North-West Bulkhead Portals (Corridor & Lounge) -->
    <a-entity position="-5.82 0 0" rotation="0 90 0"
      bulkhead-portal="target: corridor; from: cryobay; accent: #60a5fa"></a-entity>
    <a-entity position="-4.2 0 -5.32" rotation="0 0 0"
      bulkhead-portal="target: lounge; from: cryobay; accent: #fbbf24"></a-entity>

    <!-- Suggested Threshold & Aisle Teleport Pads -->
    <a-entity position="-4.3 0 0" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="-4.2 0 -3.5" teleport-pad="accent: #fbbf24"></a-entity>
    <a-entity position="0.6 0 0" teleport-pad="accent: #22d3ee"></a-entity>
    <a-entity position="3.4 0 0" teleport-pad="accent: #22d3ee"></a-entity>
  `;
}

function buildAirlockRoom(): string {
  return `
    <!-- Calm Deep Space & Exterior Hull Docking Truss -->
    <a-sky radius="95" procedural-material="kind: sky-deep; side: back"></a-sky>

    <a-entity position="0 1.4 -12">
      <a-box position="0 -1.2 0" width="9" height="0.32" depth="4.2"
        material="color: #334155; metalness: 0.85; roughness: 0.35"></a-box>
      <a-cylinder position="-3.8 1.2 -1.2" radius="0.14" height="5.2"
        material="color: #475569; metalness: 0.82; roughness: 0.35"></a-cylinder>
      <a-cylinder position="3.8 1.2 -1.2" radius="0.14" height="5.2"
        material="color: #475569; metalness: 0.82; roughness: 0.35"></a-cylinder>
      <a-sphere position="-3.8 3.9 -1.2" radius="0.22"
        material="color: #f97316; emissive: #f97316; emissiveIntensity: 2.0"></a-sphere>
      <a-sphere position="3.8 3.9 -1.2" radius="0.22"
        material="color: #38bdf8; emissive: #38bdf8; emissiveIntensity: 2.0"></a-sphere>
    </a-entity>

    <!-- Lighting -->
    <a-entity light="type: hemisphere; color: #fed7aa; groundColor: #141923; intensity: 0.85"></a-entity>
    <a-entity light="type: directional; color: #ffedd5; intensity: 0.78" position="3 5 3"></a-entity>
    <a-entity light="type: point; color: #fb923c; intensity: 1.7; distance: 12" position="0 3.5 -2.5"></a-entity>
    <a-entity light="type: point; color: #60a5fa; intensity: 1.1; distance: 11" position="-3.2 2.8 0.5"></a-entity>

    <!-- Walkable Free-Teleport Floor & Ceiling -->
    <a-plane position="0 0 0" rotation="-90 0 0" width="11.2" height="11.2"
      teleport-floor
      procedural-material="kind: deck; accent: #fb923c; repeatX: 5; repeatY: 5; metalness: 0.65; roughness: 0.44"></a-plane>
    <a-plane position="0 4.4 0" rotation="90 0 0" width="11.2" height="11.2"
      procedural-material="kind: hull-industrial; repeatX: 4; repeatY: 4; metalness: 0.7; roughness: 0.44"></a-plane>

    <!-- Hazard Floor Boundary -->
    <a-box position="0 0.02 -3.7" width="6.2" height="0.03" depth="0.32"
      procedural-material="kind: hazard; repeatX: 6; metalness: 0.35; roughness: 0.55"></a-box>

    <!-- Walls -->
    <a-box position="0 2.2 5.55" width="11.2" height="4.4" depth="0.28"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="-5.55 2.2 0" width="0.28" height="4.4" depth="11.2"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 2"></a-box>
    <a-box position="5.55 2.2 0" width="0.28" height="4.4" depth="11.2"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 2"></a-box>

    <a-box position="-4.05 2.2 -5.3" width="3.1" height="4.4" depth="0.34"
      procedural-material="kind: hull-industrial; repeatX: 2; repeatY: 2"></a-box>
    <a-box position="4.05 2.2 -5.3" width="3.1" height="4.4" depth="0.34"
      procedural-material="kind: hull-industrial; repeatX: 2; repeatY: 2"></a-box>
    <a-box position="0 3.92 -5.3" width="5.2" height="0.96" depth="0.34"
      procedural-material="kind: hull-industrial; repeatX: 3; repeatY: 1"></a-box>
    <a-box position="0 0.32 -5.3" width="5.2" height="0.64" depth="0.34"
      procedural-material="kind: hull-industrial; repeatX: 3; repeatY: 1"></a-box>

    <!-- Structural Arches -->
    <a-entity position="0 0 -2.4" hull-rib-arch="width: 10.7; height: 4.35; accent: #fb923c"></a-entity>
    <a-entity position="0 0 2.4" hull-rib-arch="width: 10.7; height: 4.35; accent: #fb923c"></a-entity>

    <!-- Hero Centerpiece: Animated Outer Blast Shutter -->
    <a-entity position="0 0 -5.28" eva-airlock-shutter></a-entity>

    <!-- Live Real-Time Pressure Display & Interactive Shutter Switch -->
    <a-entity id="airlockStatusScreen" position="3.6 2.15 -5.05"
      console-display="channel: airlock; title: ШЛЮЗОВАЯ КАМЕРА №2; accent: #fb923c; graph: wave; width: 1.75; height: 1.1"></a-entity>
    <a-entity position="3.6 1.25 -5.02"
      ship-switch="event: ship-toggle-shutter; label: ЗАСЛОНКА ШЛЮЗА; accent: #fb923c"></a-entity>

    <!-- Port Wall EVA Spacesuit Lockers -->
    <a-entity position="-4.95 0 -1.5" rotation="0 90 0"
      eva-suit-locker="suitColor: #e2e8f0; stripeColor: #f97316"></a-entity>
    <a-entity position="-4.95 0 1.3" rotation="0 90 0"
      eva-suit-locker="suitColor: #cbd5e1; stripeColor: #38bdf8"></a-entity>

    <!-- Low-Poly EVA Technical Hover Drone -->
    <a-entity position="-2.2 1.68 -1.2"
      ship-drone="name: Тех-дрон «Шлюз-2»; accent: #fb923c; patrolAxis: z; patrolRange: 2.0; height: 1.68; greeting: Скафандры проверены! Нажмите кнопку справа, чтобы открыть внешнюю бронезаслонку."></a-entity>

    <!-- Bulkhead Portals -->
    <a-entity position="5.32 0 -1.6" rotation="0 -90 0"
      bulkhead-portal="target: corridor; from: airlock; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 5.32" rotation="0 180 0"
      bulkhead-portal="target: engineering; from: airlock; accent: #f59e0b"></a-entity>

    <!-- Suggested Threshold & Suit Bay Teleport Pads -->
    <a-entity position="0 0 -2.6" teleport-pad="accent: #fb923c"></a-entity>
    <a-entity position="3.8 0 -1.6" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="0 0 3.8" teleport-pad="accent: #f59e0b"></a-entity>
  `;
}

function buildEngineeringRoom(): string {
  return `
    <a-sky color="#060910"></a-sky>

    <!-- Lighting -->
    <a-entity light="type: hemisphere; color: #94c5ff; groundColor: #241910; intensity: 0.78"></a-entity>
    <a-entity light="type: directional; color: #ffd096; intensity: 0.85" position="-4 5 -4"></a-entity>
    <a-entity light="type: point; color: #f59e0b; intensity: 1.6; distance: 14" position="4.5 4.2 -3.5"></a-entity>
    <a-entity light="type: point; color: #f59e0b; intensity: 1.5; distance: 14" position="-4.5 4.2 3.5"></a-entity>

    <!-- Walkable Free-Teleport Floor & Ceiling -->
    <a-plane position="0 0 0" rotation="-90 0 0" width="13.2" height="13.2"
      teleport-floor
      procedural-material="kind: deck; accent: #f59e0b; repeatX: 6; repeatY: 6; metalness: 0.64; roughness: 0.44"></a-plane>
    <a-plane position="0 6.0 0" rotation="90 0 0" width="13.2" height="13.2"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 5; metalness: 0.7; roughness: 0.42"></a-plane>

    <!-- Four Industrial Chamber Walls -->
    <a-box position="0 3.0 -6.5" width="13.2" height="6.0" depth="0.3"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 3"></a-box>
    <a-box position="0 3.0 6.5" width="13.2" height="6.0" depth="0.3"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 3"></a-box>
    <a-box position="-6.5 3.0 0" width="0.3" height="6.0" depth="13.2"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 3"></a-box>
    <a-box position="6.5 3.0 0" width="0.3" height="6.0" depth="13.2"
      procedural-material="kind: hull-industrial; repeatX: 5; repeatY: 3"></a-box>

    <!-- Hazard Floor Perimeter Bands -->
    <a-box position="0 0.02 -2.6" width="5.2" height="0.03" depth="0.24"
      procedural-material="kind: hazard; repeatX: 5; metalness: 0.35; roughness: 0.55"></a-box>
    <a-box position="0 0.02 3.6" width="5.2" height="0.03" depth="0.24"
      procedural-material="kind: hazard; repeatX: 5; metalness: 0.35; roughness: 0.55"></a-box>

    <!-- Structural Industrial Arches -->
    <a-entity position="0 0 -4.2" hull-rib-arch="width: 12.6; height: 5.9; accent: #f59e0b"></a-entity>
    <a-entity position="0 0 4.6" hull-rib-arch="width: 12.6; height: 5.9; accent: #f59e0b"></a-entity>

    <!-- Overhead Coolant Conduits -->
    <a-cylinder position="3.8 5.2 0.5" rotation="0 0 90" radius="0.24" height="4.8"
      material="color: #475569; metalness: 0.85; roughness: 0.28"></a-cylinder>
    <a-cylinder position="-3.8 5.2 0.5" rotation="0 0 90" radius="0.24" height="4.8"
      material="color: #475569; metalness: 0.85; roughness: 0.28"></a-cylinder>
    <a-cylinder position="5.8 2.8 -1.8" radius="0.32" height="5.6"
      material="color: #334155; metalness: 0.82; roughness: 0.32"></a-cylinder>
    <a-cylinder position="5.8 2.8 2.4" radius="0.32" height="5.6"
      material="color: #334155; metalness: 0.82; roughness: 0.32"></a-cylinder>

    <!-- Hero Centerpiece: Fusion Reactor Core -->
    <a-entity position="0 0 0.5" reactor-core></a-entity>

    <!-- Live Real-Time Reactor Thermal Monitor & Mode Control Pedestal -->
    <a-box position="0 0.55 -3.1" width="1.95" height="1.1" depth="0.72"
      material="color: #1c2431; metalness: 0.78; roughness: 0.32"></a-box>
    <a-entity id="reactorStatusScreen" position="0 1.76 -2.92" rotation="0 180 0"
      console-display="channel: reactor; title: ТЕРМОЯДЕРНЫЙ РЕАКТОР; accent: #0ea5e9; graph: wave; width: 1.8; height: 1.05"></a-entity>
    <a-entity position="0 0.96 -3.54" rotation="-22 180 0"
      ship-switch="event: ship-cycle-reactor; label: РЕЖИМ РЕАКТОРА; accent: #f59e0b"></a-entity>

    <!-- Photorealistic Chief Engineer Igor Gromov with Interactive Branching Dialogue -->
    <a-entity position="2.95 0 -2.75" crew-sprite="profileId: igor"></a-entity>

    <!-- Bulkhead Portals -->
    <a-entity position="0 0 -6.28" rotation="0 0 0"
      bulkhead-portal="target: corridor; from: engineering; accent: #60a5fa"></a-entity>
    <a-entity position="-6.28 0 1.2" rotation="0 90 0"
      bulkhead-portal="target: airlock; from: engineering; accent: #fb923c"></a-entity>

    <!-- Suggested Threshold & Core Vantage Teleport Pads -->
    <a-entity position="0 0 -4.8" teleport-pad="accent: #60a5fa"></a-entity>
    <a-entity position="3.8 0 0.5" teleport-pad="accent: #f59e0b"></a-entity>
    <a-entity position="-4.6 0 1.2" teleport-pad="accent: #fb923c"></a-entity>
  `;
}

export function buildRoomContentMarkup(roomId: RoomId): string {
  switch (roomId) {
    case 'bridge':
      return buildBridgeRoom();
    case 'corridor':
      return buildCorridorRoom();
    case 'hydroponics':
      return buildHydroponicsRoom();
    case 'observatory':
      return buildObservatoryRoom();
    case 'lounge':
      return buildLoungeRoom();
    case 'cryobay':
      return buildCryobayRoom();
    case 'airlock':
      return buildAirlockRoom();
    case 'engineering':
      return buildEngineeringRoom();
  }
}

export function buildPersistentSceneMarkup(initialRoom: RoomId, spawn: SpawnPoint): string {
  const fog = ROOM_FOG[initialRoom];
  return `
    <a-scene
      id="shipScene"
      renderer="antialias: true; colorManagement: true; physicallyCorrectLights: true;"
      vr-mode-ui="enabled: true"
      webxr="referenceSpaceType: local-floor; optionalFeatures: local-floor, bounded-floor"
      ship-environment="fogColor: ${fog.color}; fogDensity: ${fog.density}; exposure: 1.15">
      ${buildRigMarkup(initialRoom, spawn)}
      <a-entity id="roomContent">
        ${buildRoomContentMarkup(initialRoom)}
      </a-entity>
    </a-scene>
  `;
}
