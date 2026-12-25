import {
  HOLODECK_PROGRAMS,
  ROOMS,
  getActiveHolodeckProgram,
  getHolodeckHeight,
  getHydroponicsHeight,
  getRoomFloorHeight,
  type HolodeckProgramId,
  type RoomId,
  type SpawnPoint,
} from '../ship/rooms';

export const ROOM_FOG: Record<RoomId, { color: string; density: number }> = {
  bridge: { color: '#060b14', density: 0.012 },
  corridor: { color: '#060c17', density: 0.022 },
  hydroponics: { color: '#0a1c17', density: 0.008 },
  holodeck: { color: '#050608', density: 0.008 },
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
        <a-entity cursor="fuse: false; rayOrigin: mouse" raycaster="objects: .clickable; far: 65"></a-entity>
      </a-camera>
      <a-entity id="leftHand"
        laser-controls="hand: left"
        raycaster="objects: .clickable; far: 55; lineColor: ${accentHex}; lineOpacity: 0.78">
      </a-entity>
      <a-entity id="rightHand"
        laser-controls="hand: right"
        raycaster="objects: .clickable; far: 55; lineColor: ${accentHex}; lineOpacity: 0.78">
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

    <!-- Full-Wall Floor-to-Ceiling Panoramic Bridge Viewport (z = -5.0, Razor-Slim Perimeter Frame Only) -->
    <a-box position="0 0.07 -5.0" width="12.4" height="0.14" depth="0.34"
      material="color: #162233; metalness: 0.82; roughness: 0.28"></a-box>
    <a-box position="0 4.33 -5.0" width="12.4" height="0.14" depth="0.34"
      material="color: #162233; metalness: 0.82; roughness: 0.28"></a-box>
    <a-box position="-6.04 2.2 -5.0" width="0.16" height="4.4" depth="0.34"
      material="color: #162233; metalness: 0.82; roughness: 0.28"></a-box>
    <a-box position="6.04 2.2 -5.0" width="0.16" height="4.4" depth="0.34"
      material="color: #162233; metalness: 0.82; roughness: 0.28"></a-box>
    <a-plane position="0 2.2 -4.96" width="11.96" height="4.14"
      material="color: #7dd3fc; opacity: 0.06; transparent: true; roughness: 0.08; metalness: 0.18; depthWrite: false"></a-plane>

    <!-- Structural Hull Rib Arches -->
    <a-entity position="0 0 -3.2" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 -0.2" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 3.6" hull-rib-arch="width: 11.8; height: 4.35; accent: #38bdf8"></a-entity>

    <!-- Hero Centerpiece: Curved Helm Console with Live Real-Time Raised Monitors + Hyperjump Switch -->
    <a-entity position="0 0 -2.1" helm-console></a-entity>
    <a-entity position="0 0.94 -1.78" rotation="-34 0 0"
      ship-switch="event: ship-hyperjump; label: HYPERJUMP; accent: #38bdf8"></a-entity>

    <!-- Port & Starboard Live Real-Time Telemetry Wall Displays -->
    <a-entity position="-5.9 1.9 -1.65" rotation="0 90 0"
      console-display="channel: nav; title: COURSE & NAVIGATION; accent: #38bdf8; graph: orbit; width: 2.2; height: 1.35"></a-entity>
    <a-entity position="5.9 1.9 -1.65" rotation="0 -90 0"
      console-display="channel: deck; title: DECK TELEMETRY; line3: 9 Bays · Bio-Dome 780 m² · Holodeck; accent: #f59e0b; graph: bars; width: 2.2; height: 1.35"></a-entity>

    <!-- First Officer & visiting crew are spawned dynamically via room-crew-manager -->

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

    <!-- Port Bulkhead Wall (Hosts Hydroponics, Holodeck & Airlock Doors) -->
    <a-box position="-3.35 2.1 0" width="0.28" height="4.2" depth="16.4"
      procedural-material="kind: hull-dark; repeatX: 7; repeatY: 2"></a-box>

    <!-- Structural Vaulted Hull Arches (Cleanly clear of all doors and screens) -->
    <a-entity position="0 0 -6.35" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 -2.85" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 2.85" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>
    <a-entity position="0 0 6.35" hull-rib-arch="width: 6.4; height: 4.15; accent: #60a5fa"></a-entity>

    <!-- Live Real-Time Corridor Telemetry & Deck Directory Screen -->
    <a-entity position="3.12 1.85 -1.95" rotation="0 -90 0"
      console-display="channel: corridor; title: DECK #1 DIRECTORY; line3: Port: Bio-Dome, Holodeck, Airlock · Starboard: Observatory, Lounge, Cryobay; accent: #60a5fa; graph: bars; width: 1.24; height: 0.88"></a-entity>

    <!-- Low-Poly Patrolling Corridor Service Drone -->
    <a-entity position="0 1.65 0"
      ship-drone="name: Drone Spark-4; accent: #60a5fa; patrolAxis: z; patrolRange: 4.6; height: 1.68; greeting: Beep-beep! Welcome aboard, Captain! All 9 bays of Aurora-9 are sealed, and the Holodeck is open to port!"></a-entity>

    <!-- All 8 Bulkhead Door Portals (Proximity Required) -->
    <a-entity position="0 0 -7.8" rotation="0 0 0"
      bulkhead-portal="target: bridge; from: corridor; accent: #38bdf8"></a-entity>
    <a-entity position="0 0 7.8" rotation="0 180 0"
      bulkhead-portal="target: engineering; from: corridor; accent: #f59e0b"></a-entity>
    <a-entity position="-3.12 0 -4.4" rotation="0 90 0"
      bulkhead-portal="target: hydroponics; from: corridor; accent: #34d399"></a-entity>
    <a-entity position="-3.12 0 0" rotation="0 90 0"
      bulkhead-portal="target: holodeck; from: corridor; accent: #facc15"></a-entity>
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
    <a-entity position="-1.35 0 0" teleport-pad="accent: #facc15"></a-entity>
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
    // Deep Forest Grove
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

    <!-- Grand Bio-Dome Structural Rib Arches & Overhead Glass Skylight (Positioned cleanly clear of East Doors at z = ±3.2) -->
    <a-entity position="0 0 -10.2" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 -6.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 6.0" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-entity position="0 0 10.2" hull-rib-arch="width: 29.4; height: 10.5; accent: #34d399"></a-entity>
    <a-plane position="0 10.48 0" rotation="90 0 0" width="29.4" height="25.6"
      material="color: #a7f3d0; opacity: 0.11; transparent: true; depthWrite: false"></a-plane>

    <!-- ZONE 1: Water Zone — Large Animated Lagoon, Lily Pads, Fountain & Walkable Wooden Footbridge -->
    <a-entity garden-lagoon teleport-floor></a-entity>

    <!-- ZONE 2: Meadow & Hydroponics Zone — Golden Meadow, Wildflowers & 5 Hydroponic Grow Towers -->
    <a-entity garden-meadow-patch></a-entity>
    ${towerMarkup}

    <!-- ZONE 3: Forest Zone — 16 Sculpted Multi-Tone Trees Placed Flush on Terrain -->
    ${treeMarkup}

    <!-- ZONE 4: Hills Zone — Scenic Summit Overlook Bench (y = +2.65m!) with Seated Teleport Pads -->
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
      garden-signpost="title: FOREST ZONE; subtitle: Shaded grove & emerald moss; accent: #22c55e"></a-entity>
    <a-entity position="${pt(5.8, -4.4)}" rotation="0 -28 0"
      garden-signpost="title: MEADOW ZONE; subtitle: Wildflowers & hydro towers; accent: #eab308"></a-entity>
    <a-entity position="${pt(8.2, 2.2)}" rotation="0 -55 0"
      garden-signpost="title: WATER ZONE; subtitle: Lagoon & wooden footbridge; accent: #38bdf8"></a-entity>
    <a-entity position="${pt(-3.6, 5.2)}" rotation="0 52 0"
      garden-signpost="title: HILLS ZONE; subtitle: Summit overlook +2.7 m; accent: #34d399"></a-entity>

    <!-- Gentle Golden Fireflies Drifting Across All 4 Zones -->
    <a-entity garden-fireflies="count: 95; spreadX: 25; spreadZ: 21"></a-entity>

    <!-- Live Real-Time Climate Telemetry Display & Light Mode Switch on East Arrival Terrace -->
    <a-entity id="gardenClimateScreen" position="14.62 2.25 0" rotation="0 -90 0"
      console-display="channel: garden; title: BIO-DOME · CLIMATE CONTROL; accent: #34d399; graph: wave; width: 2.2; height: 1.32"></a-entity>
    <a-entity position="14.56 1.25 0" rotation="0 -90 0"
      ship-switch="event: ship-cycle-garden; label: LIGHT MODE; accent: #34d399"></a-entity>

    <!-- Hover Drone (Crew members spawn dynamically via room-crew-manager) -->
    <a-entity position="3.4 2.4 4.4"
      ship-drone="name: Drone Flora; accent: #34d399; patrolAxis: circle; patrolRange: 4.8; height: 2.6; greeting: Pollination across all 4 Bio-Dome zones is complete, Captain! Try wading in the lagoon or teleporting up to the summit!"></a-entity>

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

    <!-- Walkable Free-Teleport D-Shaped Floor (Non-Overlapping West Vestibule x<=0 + East Semicircle x>=0 — Zero Z-Fighting!) -->
    <a-plane position="-2.59 0 0" rotation="-90 0 0" width="5.18" height="12.16"
      teleport-floor
      procedural-material="kind: deck; accent: #818cf8; repeatX: 2.55; repeatY: 6; metalness: 0.5; roughness: 0.45"></a-plane>
    <a-circle position="0 0 0" rotation="-90 0 0" radius="6.08" segments="36" theta-start="-90" theta-length="180"
      teleport-floor
      procedural-material="kind: deck; accent: #818cf8; repeatX: 6; repeatY: 6; metalness: 0.5; roughness: 0.45"></a-circle>
    <a-cylinder position="0 -0.14 0" radius="6.08" height="0.2" segments-radial="36"
      material="color: #131c2e; metalness: 0.65; roughness: 0.5"></a-cylinder>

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
      console-display="channel: orrery; title: STELLAR ORRERY; accent: #818cf8; graph: orbit; width: 1.55; height: 1.0"></a-entity>

    <!-- Crew members spawn dynamically via room-crew-manager -->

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
      console-display="channel: galley; title: GALLEY · SYNTHESIZER; accent: #fbbf24; graph: bars; width: 2.2; height: 1.2"></a-entity>
    <a-entity position="0.5 1.12 -3.55" rotation="-24 0 0"
      ship-switch="event: ship-brew-drink; label: BREW DRINK; accent: #fbbf24"></a-entity>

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

    <!-- Crew members spawn dynamically via room-crew-manager -->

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

    <!-- 6 Interactive Crew Stasis Cryo-Pods (Reserve Shift Officers — No Captain Pod!) -->
    <a-entity position="-2.2 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: S. Ripley; role: First Officer (XO); temp: -141.8 °C · 4 BPM"></a-entity>
    <a-entity position="0.6 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: Z. Granger; role: Chief Botanist; temp: -142.3 °C · 5 BPM"></a-entity>
    <a-entity position="3.4 0 -3.4" rotation="0 0 0"
      cryo-pod="crewName: M. Organa; role: Chief Astrophysicist; temp: -142.1 °C · 4 BPM"></a-entity>

    <a-entity position="-2.2 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: G. Croft; role: Chief Engineer; temp: -141.9 °C · 5 BPM"></a-entity>
    <a-entity position="0.6 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: N. Arwen; role: Chief Medical Officer; temp: -142.6 °C · 4 BPM"></a-entity>
    <a-entity position="3.4 0 3.4" rotation="0 180 0"
      cryo-pod="crewName: A. Everdeen; role: Head Culinary Officer; temp: -142.0 °C · 4 BPM"></a-entity>

    <!-- Medical Monitoring Hover Drone -->
    <a-entity position="0.6 1.72 0"
      ship-drone="name: Med-Drone Pulse; accent: #22d3ee; patrolAxis: x; patrolRange: 2.6; height: 1.72; greeting: All 6 crew stasis pods are nominal, Captain. Click any pod to inspect live ECG vitals on the monitor!"></a-entity>

    <!-- East End Live Real-Time Biometric ECG Diagnostic Console -->
    <a-box position="5.35 0.55 0" width="0.85" height="1.1" depth="2.3"
      material="color: #1c2b3d; metalness: 0.65; roughness: 0.38"></a-box>
    <a-entity id="cryoDiagnosticScreen" position="5.78 1.95 0" rotation="0 -90 0"
      console-display="channel: cryo; title: CREW STASIS MONITOR; accent: #22d3ee; graph: vitals; width: 2.35; height: 1.45"></a-entity>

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
      console-display="channel: airlock; title: EVA AIRLOCK BAY #2; accent: #fb923c; graph: wave; width: 1.75; height: 1.1"></a-entity>
    <a-entity position="3.6 1.25 -5.02"
      ship-switch="event: ship-toggle-shutter; label: BLAST SHUTTER; accent: #fb923c"></a-entity>

    <!-- Port Wall EVA Spacesuit Lockers -->
    <a-entity position="-4.95 0 -1.5" rotation="0 90 0"
      eva-suit-locker="suitColor: #e2e8f0; stripeColor: #f97316"></a-entity>
    <a-entity position="-4.95 0 1.3" rotation="0 90 0"
      eva-suit-locker="suitColor: #cbd5e1; stripeColor: #38bdf8"></a-entity>

    <!-- Low-Poly EVA Technical Hover Drone -->
    <a-entity position="-2.2 1.68 -1.2"
      ship-drone="name: Tech-Drone Airlock-2; accent: #fb923c; patrolAxis: z; patrolRange: 2.0; height: 1.68; greeting: EVA spacesuits verified, Captain! Press the switch on the right to open the exterior blast shutter."></a-entity>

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
      console-display="channel: reactor; title: FUSION REACTOR CORE; accent: #0ea5e9; graph: wave; width: 1.8; height: 1.05"></a-entity>
    <a-entity position="0 0.96 -3.54" rotation="-22 180 0"
      ship-switch="event: ship-cycle-reactor; label: REACTOR MODE; accent: #f59e0b"></a-entity>

    <!-- Crew members spawn dynamically via room-crew-manager -->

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

export function buildHolodeckRoom(program: HolodeckProgramId = getActiveHolodeckProgram()): string {
  const hPt = (prog: HolodeckProgramId, x: number, z: number, dy = 0) =>
    `${x} ${(getHolodeckHeight(prog, x, z) + dy).toFixed(2)} ${z}`;

  // 1. DEFAULT STAR TREK WIREFRAME GRID CHAMBER (when no simulation program is active)
  if (program === 'grid') {
    return `
      <a-sky color="#040507"></a-sky>

      <!-- Crisp Star Trek Holodeck Grid Lighting -->
      <a-entity light="type: hemisphere; color: #fef3c7; groundColor: #14120c; intensity: 0.92"></a-entity>
      <a-entity light="type: directional; color: #fde68a; intensity: 0.72" position="4 7 2"></a-entity>
      <a-entity light="type: point; color: #facc15; intensity: 1.45; distance: 18" position="0 5.4 0"></a-entity>
      <a-entity light="type: point; color: #fde047; intensity: 1.1; distance: 14" position="5.2 3.2 0"></a-entity>

      <!-- Walkable 18m x 18m Black-and-Gold Holodeck Grid Floor & Ceiling -->
      <a-plane position="0 0 0" rotation="-90 0 0" width="18" height="18"
        teleport-floor
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 12; metalness: 0.25; roughness: 0.52; emissive: #ca8a04; emissiveIntensity: 0.14"></a-plane>
      <a-plane position="0 7.5 0" rotation="90 0 0" width="18" height="18"
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 12; metalness: 0.25; roughness: 0.55; emissive: #ca8a04; emissiveIntensity: 0.12"></a-plane>

      <!-- Four Iconic Grid Walls (18m x 7.5m) -->
      <a-box position="0 3.75 -9.0" width="18.2" height="7.5" depth="0.28"
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 5; metalness: 0.25; roughness: 0.52; emissive: #ca8a04; emissiveIntensity: 0.14"></a-box>
      <a-box position="0 3.75 9.0" width="18.2" height="7.5" depth="0.28"
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 5; metalness: 0.25; roughness: 0.52; emissive: #ca8a04; emissiveIntensity: 0.14"></a-box>
      <a-box position="-9.0 3.75 0" width="0.28" height="7.5" depth="18.2"
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 5; metalness: 0.25; roughness: 0.52; emissive: #ca8a04; emissiveIntensity: 0.14"></a-box>
      <a-box position="9.0 3.75 0" width="0.28" height="7.5" depth="18.2"
        procedural-material="kind: holodeck-grid; repeatX: 12; repeatY: 5; metalness: 0.25; roughness: 0.52; emissive: #ca8a04; emissiveIntensity: 0.14"></a-box>

      <!-- Glowing Perimeter Floor Accent Rails -->
      <a-box position="0 0.02 -8.8" width="17.6" height="0.04" depth="0.08"
        material="color: #facc15; emissive: #eab308; emissiveIntensity: 1.4"></a-box>
      <a-box position="0 0.02 8.8" width="17.6" height="0.04" depth="0.08"
        material="color: #facc15; emissive: #eab308; emissiveIntensity: 1.4"></a-box>
      <a-box position="-8.8 0.02 0" width="0.08" height="0.04" depth="17.6"
        material="color: #facc15; emissive: #eab308; emissiveIntensity: 1.4"></a-box>

      <!-- Interactive Star Trek Holodeck Program Computer Arch (Front & Center on Arrival!) -->
      <a-entity id="holodeckArchGroup" position="0.4 0 -1.6" rotation="0 62 0"
        holodeck-terminal="activeProgram: grid"></a-entity>

      <!-- Patrolling Holodeck Projection Calibration Drone -->
      <a-entity position="-3.2 2.2 2.4"
        ship-drone="name: Holo-Drone Prism; accent: #facc15; patrolAxis: circle; patrolRange: 3.4; height: 2.3; greeting: Holographic grid online, Captain! Launch Fantasy Realm or Tropical Beach at the arch, or press the Context Command button anytime to summon the Arch!"></a-entity>

      <!-- East Bulkhead Airlock Door Back to Ship Corridor -->
      <a-entity position="8.68 0 0" rotation="0 -90 0"
        bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>

      <!-- Magnetic Teleport Waypoints -->
      <a-entity position="7.1 0 0" teleport-pad="accent: #60a5fa"></a-entity>
      <a-entity position="2.8 0 -0.4" teleport-pad="accent: #facc15; snapRadius: 1.25"></a-entity>
      <a-entity position="-3.6 0 0" teleport-pad="accent: #facc15"></a-entity>
    `;
  }

  // 2. MASSIVE MEDIEVAL FANTASY WORLD: KNIGHTS' CASTLE (92m x 92m = 8,464 m²)
  if (program === 'castle') {
    const castleBaseY = getHolodeckHeight('castle', 0, -26);
    const controlY = getHolodeckHeight('castle', 14, 14);
    const forestPortalY = getHolodeckHeight('castle', -26, 4);
    const cavePortalY = getHolodeckHeight('castle', 26, -20);

    const valleyTrees: Array<{ x: number; z: number; scale: number; tint: string }> = [
      { x: -24, z: 18, scale: 2.1, tint: '#15803d' },
      { x: -32, z: 10, scale: 2.3, tint: '#166534' },
      { x: -30, z: -8, scale: 2.4, tint: '#15803d' },
      { x: -25, z: -22, scale: 2.2, tint: '#16a34a' },
      { x: -28, z: -34, scale: 2.5, tint: '#14532d' },
      { x: -18, z: 24, scale: 1.9, tint: '#16a34a' },
      { x: -12, z: 12, scale: 1.7, tint: '#22c55e' },
      { x: 22, z: 22, scale: 2.0, tint: '#15803d' },
      { x: 30, z: 10, scale: 2.3, tint: '#166534' },
      { x: 26, z: -4, scale: 2.1, tint: '#15803d' },
      { x: 32, z: -28, scale: 2.4, tint: '#14532d' },
      { x: 18, z: -38, scale: 2.2, tint: '#166534' },
      { x: -16, z: -40, scale: 2.1, tint: '#15803d' },
      { x: 9, z: 26, scale: 1.85, tint: '#16a34a' },
      { x: -9, z: 28, scale: 1.95, tint: '#15803d' },
    ];
    const treeHtml = valleyTrees
      .map(
        (tr) =>
          `<a-entity position="${hPt('castle', tr.x, tr.z, -0.08)}" garden-tree="scale: ${tr.scale}; tint: ${tr.tint}"></a-entity>`
      )
      .join('\n      ');

    return `
      <!-- Golden Sunlit Medieval Valley Sky -->
      <a-sky radius="165" procedural-material="kind: sky-castle; side: back"></a-sky>

      <!-- Warm Medieval Daylight & Torch Lighting -->
      <a-entity light="type: hemisphere; color: #dbeafe; groundColor: #2a3b1f; intensity: 1.05"></a-entity>
      <a-entity light="type: directional; color: #fef3c7; intensity: 1.25" position="26 42 18"></a-entity>
      <a-entity light="type: point; color: #fb923c; intensity: 2.2; distance: 26" position="0 ${(castleBaseY + 5.5).toFixed(2)} -24"></a-entity>
      <a-entity light="type: point; color: #fde68a; intensity: 1.6; distance: 22" position="0 ${(castleBaseY + 4.5).toFixed(2)} -12"></a-entity>

      <!-- Massive 92m x 92m Sculpted Medieval Valley Terrain (Freely Teleportable!) -->
      <a-entity holo-terrain="program: castle" teleport-floor></a-entity>

      <!-- Medieval Stone Castle Fortress, Towers, Moat, Drawbridge, Royal Throne & Feast Table -->
      <a-entity medieval-castle-keep></a-entity>

      <!-- Soaring 3D Animated Dragon Circling Overhead Above the Castle Keep -->
      <a-entity holo-dragon="mode: flying; scale: 1.05; orbitRadius: 24; orbitHeight: 21; orbitSpeed: 0.24"></a-entity>

      <!-- Valley Trees Framing the Castle Approaches -->
      ${treeHtml}

      <!-- Fantasy Castle Heroines: Dame Charlize Targaryen & Lady Keira Galadriel (4-Directional Billboards) -->
      <a-entity position="${hPt('castle', -3.8, -3.5)}" crew-sprite="profileId: charlize; facing: 25"></a-entity>
      <a-entity position="${hPt('castle', 3.6, -23.5)}" crew-sprite="profileId: keira; facing: -25"></a-entity>

      <!-- SEATED MAGNETIC TELEPORT PADS: Sovereign's Golden Throne & Courtyard Feast Benches -->
      <a-entity position="0 ${(castleBaseY + 0.94).toFixed(2)} -32.2" rotation="0 180 0"
        teleport-pad="accent: #fde047; seat: true; seatOffsetY: 0.04; radius: 0.3; snapRadius: 1.25; useFaceYaw: true"></a-entity>
      <a-entity position="-7.55 ${(castleBaseY + 0.45).toFixed(2)} -26.1" rotation="0 -90 0"
        teleport-pad="accent: #f59e0b; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      <a-entity position="-7.55 ${(castleBaseY + 0.45).toFixed(2)} -23.9" rotation="0 -90 0"
        teleport-pad="accent: #f59e0b; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      <a-entity position="-4.85 ${(castleBaseY + 0.45).toFixed(2)} -26.1" rotation="0 90 0"
        teleport-pad="accent: #f59e0b; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      <a-entity position="-4.85 ${(castleBaseY + 0.45).toFixed(2)} -23.9" rotation="0 90 0"
        teleport-pad="accent: #f59e0b; seat: true; seatOffsetY: -0.34; radius: 0.24; snapRadius: 0.9; useFaceYaw: true"></a-entity>

      <!-- INTER-REALM PORTAL ARCHWAYS: Direct Travel to Magic Forest & Dragon's Cave -->
      <a-entity position="-26 ${forestPortalY.toFixed(2)} 4" rotation="0 65 0"
        holo-realm-portal="target: forest; from: castle; title: MAGIC FOREST; subtitle: Trail to the Tree of Light & fairy glade; accent: #34d399"></a-entity>
      <a-entity position="26 ${cavePortalY.toFixed(2)} -20" rotation="0 -55 0"
        holo-realm-portal="target: dragon_cave; from: castle; title: DRAGON'S CAVE; subtitle: Volcanic lair of the fire dragon Ignis; accent: #fb923c"></a-entity>

      <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit (Summonable/Dismissable via Context Command!) -->
      <a-entity id="holodeckArchGroup" position="14 ${controlY.toFixed(2)} 14" rotation="0 -145 0"
        holodeck-arch-controller="autoHideSec: 22">
        <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: castle"></a-entity>
        <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
      </a-entity>

      <!-- Landmark Magnetic Teleport Waypoints -->
      <a-entity position="${hPt('castle', 0, 12, 0.02)}" teleport-pad="accent: #ef4444; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('castle', 0, -8.5, 0.02)}" teleport-pad="accent: #f59e0b; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('castle', 0, -24.5, 0.02)}" teleport-pad="accent: #fde047; snapRadius: 1.45"></a-entity>
      <a-entity position="${hPt('castle', 10.5, -1.5, 0.02)}" teleport-pad="accent: #ef4444; snapRadius: 1.3"></a-entity>
      <a-entity position="${hPt('castle', 12.2, 11.8, 0.02)}" teleport-pad="accent: #facc15; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('castle', -23.0, 4.8, 0.02)}" teleport-pad="accent: #34d399; snapRadius: 1.45"></a-entity>
      <a-entity position="${hPt('castle', 23.2, -18.2, 0.02)}" teleport-pad="accent: #fb923c; snapRadius: 1.45"></a-entity>
    `;
  }

  // 3. MASSIVE ENCHANTED WOODLAND: MAGIC FOREST (92m x 92m = 8,464 m²)
  if (program === 'forest') {
    const treeCenterY = getHolodeckHeight('forest', 0, -5);
    const controlY = getHolodeckHeight('forest', 14, 14);
    const castlePortalY = getHolodeckHeight('forest', 28, 4);
    const cavePortalY = getHolodeckHeight('forest', -26, -20);

    const mushrooms: Array<{ x: number; z: number; scale: number; capColor: string }> = [
      { x: -6.2, z: -2.2, scale: 1.35, capColor: '#a855f7' },
      { x: -5.1, z: -10.4, scale: 1.15, capColor: '#22d3ee' },
      { x: 6.4, z: -9.8, scale: 1.45, capColor: '#ec4899' },
      { x: 8.8, z: -2.8, scale: 1.2, capColor: '#34d399' },
      { x: -16.5, z: -1.5, scale: 1.6, capColor: '#a855f7' },
      { x: -14.8, z: -12.6, scale: 1.3, capColor: '#22d3ee' },
      { x: 4.5, z: 7.2, scale: 1.1, capColor: '#ec4899' },
      { x: -6.8, z: 9.4, scale: 1.4, capColor: '#34d399' },
      { x: 16.5, z: -8.5, scale: 1.55, capColor: '#a855f7' },
      { x: -17.2, z: 9.5, scale: 1.25, capColor: '#22d3ee' },
      { x: 12.2, z: -18.5, scale: 1.5, capColor: '#ec4899' },
      { x: -9.5, z: -20.5, scale: 1.35, capColor: '#34d399' },
    ];
    const mushroomHtml = mushrooms
      .map(
        (m) =>
          `<a-entity position="${hPt('forest', m.x, m.z, -0.04)}" giant-fairy-mushroom="scale: ${m.scale}; capColor: ${m.capColor}"></a-entity>`
      )
      .join('\n      ');

    const forestTrees: Array<{ x: number; z: number; scale: number; tint: string }> = [
      { x: -24, z: 16, scale: 2.3, tint: '#059669' },
      { x: -14, z: 22, scale: 2.1, tint: '#10b981' },
      { x: -6, z: 26, scale: 2.4, tint: '#047857' },
      { x: 8, z: 25, scale: 2.2, tint: '#059669' },
      { x: 24, z: 18, scale: 2.3, tint: '#047857' },
      { x: 32, z: 12, scale: 2.5, tint: '#065f46' },
      { x: 22, z: -6, scale: 2.1, tint: '#10b981' },
      { x: 31, z: -12, scale: 2.4, tint: '#059669' },
      { x: 24, z: -24, scale: 2.3, tint: '#047857' },
      { x: 14, z: -28, scale: 2.5, tint: '#065f46' },
      { x: 2, z: -26, scale: 2.2, tint: '#059669' },
      { x: -10, z: -28, scale: 2.4, tint: '#047857' },
      { x: -22, z: -32, scale: 2.5, tint: '#065f46' },
      { x: -34, z: -12, scale: 2.3, tint: '#059669' },
      { x: -28, z: 4, scale: 2.2, tint: '#10b981' },
      { x: -33, z: 14, scale: 2.4, tint: '#047857' },
      { x: 14, z: -14, scale: 1.85, tint: '#34d399' },
      { x: -19, z: -10, scale: 1.95, tint: '#10b981' },
      { x: 11, z: 4, scale: 1.75, tint: '#059669' },
      { x: -12, z: 14, scale: 1.85, tint: '#10b981' },
    ];
    const forestTreeHtml = forestTrees
      .map(
        (tr) =>
          `<a-entity position="${hPt('forest', tr.x, tr.z, -0.08)}" garden-tree="scale: ${tr.scale}; tint: ${tr.tint}"></a-entity>`
      )
      .join('\n      ');

    const bench1Y = getHolodeckHeight('forest', 6.8, 3.6);
    const bench2Y = getHolodeckHeight('forest', -5.4, 2.2);

    return `
      <!-- Enchanted Twilight Bioluminescent Forest Sky -->
      <a-sky radius="165" procedural-material="kind: sky-forest; side: back"></a-sky>

      <!-- Bioluminescent Twilight Moonlight & Fairy Glow Lighting -->
      <a-entity light="type: hemisphere; color: #a7f3d0; groundColor: #13222b; intensity: 0.98"></a-entity>
      <a-entity light="type: directional; color: #bae6fd; intensity: 0.78" position="-18 32 14"></a-entity>
      <a-entity light="type: point; color: #34d399; intensity: 2.6; distance: 34" position="0 ${(treeCenterY + 9).toFixed(2)} -5"></a-entity>
      <a-entity light="type: point; color: #a855f7; intensity: 1.9; distance: 26" position="-11.5 3.2 -5.5"></a-entity>
      <a-entity light="type: point; color: #fde68a; intensity: 1.4; distance: 22" position="6 4 6"></a-entity>

      <!-- Massive 92m x 92m Sculpted Woodland Glade Terrain (Freely Teleportable!) -->
      <a-entity holo-terrain="program: forest" teleport-floor></a-entity>

      <!-- Shimmering Bioluminescent Fairy Reflecting Pool (Freely Teleportable!) -->
      <a-circle position="-11.5 -0.14 -5.5" rotation="-90 0 0" radius="6.35" segments="36"
        teleport-floor
        material="color: #22d3ee; emissive: #0e7490; emissiveIntensity: 0.75; opacity: 0.78; transparent: true; roughness: 0.14; metalness: 0.35"></a-circle>

      <!-- 22m Bioluminescent Ancient Spirit Tree (Tree of Light) -->
      <a-entity position="0 ${treeCenterY.toFixed(2)} -5" magic-spirit-tree></a-entity>

      <!-- 36 Animated Winged Fairies & 110 Golden Forest Fireflies -->
      <a-entity fairy-swarm="count: 36"></a-entity>
      <a-entity garden-fireflies="count: 110; spreadX: 52; spreadZ: 52"></a-entity>

      <!-- Glowing Giant Fairy Mushrooms & Enchanted Woodland Canopy -->
      ${mushroomHtml}
      ${forestTreeHtml}

      <!-- Woodland Fairy Guardian Emma Fey (4-Directional Billboard) -->
      <a-entity position="${hPt('forest', 4.4, -1.2)}" crew-sprite="profileId: emma; facing: -35"></a-entity>

      <!-- Mossy Woodland Rest Benches with Seated Magnetic Teleport Pads -->
      <a-entity position="6.8 ${bench1Y.toFixed(2)} 3.6" rotation="0 42 0">
        <a-box position="0 0.38 0" width="2.5" height="0.14" depth="0.64"
          material="color: #4d3826; roughness: 0.85"></a-box>
        <a-box position="-0.95 0.19 0" width="0.22" height="0.38" depth="0.52"
          material="color: #2c4a38; roughness: 0.9"></a-box>
        <a-box position="0.95 0.19 0" width="0.22" height="0.38" depth="0.52"
          material="color: #2c4a38; roughness: 0.9"></a-box>
        <a-entity position="-0.6 0.46 0" rotation="0 0 0"
          teleport-pad="accent: #34d399; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.95; useFaceYaw: true"></a-entity>
        <a-entity position="0.6 0.46 0" rotation="0 0 0"
          teleport-pad="accent: #34d399; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.95; useFaceYaw: true"></a-entity>
      </a-entity>

      <a-entity position="-5.4 ${bench2Y.toFixed(2)} 2.2" rotation="0 -52 0">
        <a-box position="0 0.38 0" width="2.4" height="0.14" depth="0.62"
          material="color: #4d3826; roughness: 0.85"></a-box>
        <a-box position="-0.9 0.19 0" width="0.22" height="0.38" depth="0.5"
          material="color: #2c4a38; roughness: 0.9"></a-box>
        <a-box position="0.9 0.19 0" width="0.22" height="0.38" depth="0.5"
          material="color: #2c4a38; roughness: 0.9"></a-box>
        <a-entity position="-0.56 0.46 0" rotation="0 0 0"
          teleport-pad="accent: #22d3ee; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.95; useFaceYaw: true"></a-entity>
        <a-entity position="0.56 0.46 0" rotation="0 0 0"
          teleport-pad="accent: #22d3ee; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.95; useFaceYaw: true"></a-entity>
      </a-entity>

      <!-- INTER-REALM PORTAL ARCHWAYS: Direct Travel to Castle & Dragon's Cave -->
      <a-entity position="28 ${castlePortalY.toFixed(2)} 4" rotation="0 -72 0"
        holo-realm-portal="target: castle; from: forest; title: KNIGHTS' CASTLE; subtitle: Medieval fortress & sunlit valley; accent: #ef4444"></a-entity>
      <a-entity position="-26 ${cavePortalY.toFixed(2)} -20" rotation="0 52 0"
        holo-realm-portal="target: dragon_cave; from: forest; title: DRAGON'S CAVE; subtitle: Volcanic grotto of Ignis; accent: #fb923c"></a-entity>

      <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit (Summonable/Dismissable via Context Command!) -->
      <a-entity id="holodeckArchGroup" position="14 ${controlY.toFixed(2)} 14" rotation="0 -145 0"
        holodeck-arch-controller="autoHideSec: 22">
        <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: forest"></a-entity>
        <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
      </a-entity>

      <!-- Landmark Magnetic Teleport Waypoints -->
      <a-entity position="${hPt('forest', 0, 12.5, 0.02)}" teleport-pad="accent: #34d399; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('forest', 0, 2.2, 0.02)}" teleport-pad="accent: #fde047; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('forest', -4.2, -5.5, 0.02)}" teleport-pad="accent: #22d3ee; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('forest', 12.2, 11.8, 0.02)}" teleport-pad="accent: #facc15; snapRadius: 1.35"></a-entity>
      <a-entity position="${hPt('forest', 25.0, 4.6, 0.02)}" teleport-pad="accent: #ef4444; snapRadius: 1.45"></a-entity>
      <a-entity position="${hPt('forest', -23.2, -18.0, 0.02)}" teleport-pad="accent: #fb923c; snapRadius: 1.45"></a-entity>
    `;
  }

  // 4. SUNNY COVE TROPICAL BEACH (92m x 92m Golden Bay, Swimmable Turquoise Ocean, Coastal Portals to Sanctuary & Body-Art Cove!)
  if (program === 'beach') {
    const controlY = getHolodeckHeight('beach', 18, 20);
    const sanctPortalY = getHolodeckHeight('beach', -25.5, 10.5);
    const bodyartPortalY = getHolodeckHeight('beach', 25.5, 10.5);
    const bPt = (x: number, z: number, dy = 0) =>
      `${x} ${(getRoomFloorHeight('holodeck', x, z, 'beach') + dy).toFixed(2)} ${z}`;

    const sunbedCabanas = [
      { x: -6.5, z: 11.2, rotDeg: 8.6, accent: '#f43f5e' },
      { x: 4.8, z: 11.4, rotDeg: -6.9, accent: '#06b6d4' },
      { x: 10.6, z: 12.2, rotDeg: -14.3, accent: '#f59e0b' },
      { x: -2.0, z: 13.6, rotDeg: 2.9, accent: '#8b5cf6' },
    ];
    const sunbedPadsHtml = sunbedCabanas
      .map((cb) => {
        const cy = getHolodeckHeight('beach', cb.x, cb.z);
        return `
      <a-entity position="${cb.x} ${cy.toFixed(2)} ${cb.z}" rotation="0 ${cb.rotDeg} 0">
        <a-entity position="-0.95 0.52 0.1" rotation="0 0 0"
          teleport-pad="accent: ${cb.accent}; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
        <a-entity position="0.95 0.52 0.1" rotation="0 0 0"
          teleport-pad="accent: ${cb.accent}; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      </a-entity>`;
      })
      .join('');

    return `
      <!-- Sunlit Tropical Sky Dome with Fluffy Clouds & Distant Islands -->
      <a-sky radius="175" procedural-material="kind: sky-beach; side: back"></a-sky>

      <!-- Warm Tropical Sunshine & Turquoise Ocean Bounce Lighting -->
      <a-entity light="type: hemisphere; color: #e0f7ff; groundColor: #c8a26d; intensity: 1.12"></a-entity>
      <a-entity light="type: directional; color: #fff7d6; intensity: 1.38" position="-24 44 -28"></a-entity>
      <a-entity light="type: point; color: #38bdf8; intensity: 1.35; distance: 45" position="0 4.5 -10"></a-entity>

      <!-- Massive 92m x 92m Sculpted Golden Sandy Cove & Sloping Seabed (Freely Teleportable!) -->
      <a-entity holo-terrain="program: beach" teleport-floor></a-entity>

      <!-- Animated GLSL Turquoise Ocean, Walkable Pier, Swaying Palms, Umbrellas, Sunbeds & Beach Balls -->
      <a-entity tropical-beach-env="variant: sunny" teleport-floor></a-entity>

      <!-- 12 Bustling Animated Short-Haired Beach Swimmers Gliding Across the Turquoise Bay! -->
      <a-entity beach-swimmer-crowd="mode: sunny"></a-entity>

      <!-- 5 Interactive Photorealistic Short-Haired Beach Swimmers -->
      <a-entity position="${bPt(3.4, 5.2)}" crew-sprite="profileId: sydney; facing: 15"></a-entity>
      <a-entity position="${bPt(-4.8, -2.5)}" crew-sprite="profileId: chloe; facing: 25"></a-entity>
      <a-entity position="${bPt(8.2, 9.6)}" crew-sprite="profileId: florence; facing: -30"></a-entity>
      <a-entity position="${bPt(1.5, -8.5)}" crew-sprite="profileId: ana; facing: 10"></a-entity>
      <a-entity position="${bPt(11.8, -6.2)}" crew-sprite="profileId: zoe; facing: -25"></a-entity>

      <!-- 8 Seated Magnetic Sunbed Lounger Pads Facing the Ocean -->
      ${sunbedPadsHtml}

      <!-- COASTAL TROPICAL SUB-REALM PORTALS: Travel Directly to Solstice Sanctuary & Painted Sands Body-Art Cove! -->
      <a-entity position="-25.5 ${sanctPortalY.toFixed(2)} 10.5" rotation="0 74 0"
        holo-realm-portal="target: beach_sanctuary; from: beach; title: SOLSTICE COVE; subtitle: Clothing-optional sunset sun sanctuary; accent: #f59e0b"></a-entity>
      <a-entity position="25.5 ${bodyartPortalY.toFixed(2)} 10.5" rotation="0 -74 0"
        holo-realm-portal="target: beach_bodyart; from: beach; title: PAINTED SANDS; subtitle: Tropical UV body-art festival beach; accent: #ec4899"></a-entity>

      <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit (Summonable/Dismissable via Context Command!) -->
      <a-entity id="holodeckArchGroup" position="18 ${controlY.toFixed(2)} 20" rotation="0 -145 0"
        holodeck-arch-controller="autoHideSec: 22">
        <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: beach"></a-entity>
        <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
      </a-entity>

      <!-- Landmark Magnetic Teleport Waypoints -->
      <a-entity position="${bPt(0, 15, 0.02)}" teleport-pad="accent: #06b6d4; snapRadius: 1.35"></a-entity>
      <a-entity position="${bPt(0, 5.4, 0.02)}" teleport-pad="accent: #38bdf8; snapRadius: 1.35"></a-entity>
      <a-entity position="-12.5 0.50 1.5" teleport-pad="accent: #f59e0b; snapRadius: 1.3"></a-entity>
      <a-entity position="-12.5 0.50 -9.5" teleport-pad="accent: #f59e0b; snapRadius: 1.35"></a-entity>
      <a-entity position="0 0.03 -5.5" teleport-pad="accent: #22d3ee; snapRadius: 1.45"></a-entity>
      <a-entity position="6.2 0.03 -11.5" teleport-pad="accent: #06b6d4; snapRadius: 1.45"></a-entity>
      <a-entity position="${bPt(-22.0, 10.6, 0.02)}" teleport-pad="accent: #f59e0b; snapRadius: 1.45"></a-entity>
      <a-entity position="${bPt(22.0, 10.6, 0.02)}" teleport-pad="accent: #ec4899; snapRadius: 1.45"></a-entity>
    `;
  }

  // 4B. SOLSTICE COVE · CLOTHING-OPTIONAL SUN SANCTUARY (Golden-Hour Secluded Bay, Bamboo Cabanas & Sunset Driftwood Deck!)
  if (program === 'beach_sanctuary') {
    const controlY = getHolodeckHeight('beach_sanctuary', 16, 19);
    const sunnyPortalY = getHolodeckHeight('beach_sanctuary', 25.5, 10.5);
    const bodyartPortalY = getHolodeckHeight('beach_sanctuary', -25.5, 10.5);
    const sPt = (x: number, z: number, dy = 0) =>
      `${x} ${(getRoomFloorHeight('holodeck', x, z, 'beach_sanctuary') + dy).toFixed(2)} ${z}`;

    const sanctuaryCabanas = [
      { x: -7.2, z: 11.4, rotDeg: 10.3, accent: '#f59e0b' },
      { x: -1.4, z: 12.6, rotDeg: 2.3, accent: '#fb923c' },
      { x: 4.8, z: 11.6, rotDeg: -8.0, accent: '#f472b6' },
    ];
    const sanctuaryPadsHtml = sanctuaryCabanas
      .map((cb) => {
        const cy = getHolodeckHeight('beach_sanctuary', cb.x, cb.z);
        return `
      <a-entity position="${cb.x} ${cy.toFixed(2)} ${cb.z}" rotation="0 ${cb.rotDeg} 0">
        <a-entity position="-0.92 0.52 0.1" rotation="0 0 0"
          teleport-pad="accent: ${cb.accent}; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
        <a-entity position="0.92 0.52 0.1" rotation="0 0 0"
          teleport-pad="accent: ${cb.accent}; seat: true; seatOffsetY: -0.34; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      </a-entity>`;
      })
      .join('');

    return `
      <!-- Warm Golden-Hour Sunset Sky Over Secluded Sanctuary Bay -->
      <a-sky radius="175" procedural-material="kind: sky-beach-sunset; side: back"></a-sky>

      <!-- Warm Golden Sunset, Amber Lantern & Coral Ocean Lighting -->
      <a-entity light="type: hemisphere; color: #ffedd5; groundColor: #9a5b38; intensity: 1.08"></a-entity>
      <a-entity light="type: directional; color: #fed7aa; intensity: 1.32" position="0 18 -36"></a-entity>
      <a-entity light="type: point; color: #fb923c; intensity: 1.8; distance: 38" position="0 4.5 11"></a-entity>
      <a-entity light="type: point; color: #fde68a; intensity: 1.4; distance: 32" position="11 3.5 -2"></a-entity>

      <!-- Sculpted Secluded Crescent Sanctuary Bay & Sheltering Bluffs -->
      <a-entity holo-terrain="program: beach_sanctuary" teleport-floor></a-entity>

      <!-- Sunset Coral-Turquoise GLSL Ocean, Driftwood Sun-Deck, Bamboo Privacy Screens & Draped Linen Cabanas -->
      <a-entity tropical-beach-env="variant: sanctuary" teleport-floor></a-entity>

      <!-- 8 Relaxed Animated Lagoon Swimmers in the Warm Sunset Surf -->
      <a-entity beach-swimmer-crowd="mode: sanctuary"></a-entity>

      <!-- 3 Interactive Free-Spirit Sanctuary Guests: Hailey Monroe, Bella Sol & Kendall Star -->
      <a-entity position="${sPt(-2.8, 6.2)}" crew-sprite="profileId: hailey; facing: 15"></a-entity>
      <a-entity position="10.8 0.46 -3.8" crew-sprite="profileId: bella; facing: -28"></a-entity>
      <a-entity position="${sPt(3.2, -4.8)}" crew-sprite="profileId: kendall; facing: 12"></a-entity>

      <!-- 6 Seated Bohemian Linen Cabana Lounger Teleport Pads -->
      ${sanctuaryPadsHtml}

      <!-- COASTAL PORTALS: Return to Sunny Cove or Enter Painted Sands Body-Art Cove -->
      <a-entity position="25.5 ${sunnyPortalY.toFixed(2)} 10.5" rotation="0 -74 0"
        holo-realm-portal="target: beach; from: beach_sanctuary; title: SUNNY COVE; subtitle: Bright midday turquoise bay & timber pier; accent: #06b6d4"></a-entity>
      <a-entity position="-25.5 ${bodyartPortalY.toFixed(2)} 10.5" rotation="0 74 0"
        holo-realm-portal="target: beach_bodyart; from: beach_sanctuary; title: PAINTED SANDS; subtitle: Neon tropical body-art festival beach; accent: #ec4899"></a-entity>

      <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit -->
      <a-entity id="holodeckArchGroup" position="16 ${controlY.toFixed(2)} 19" rotation="0 -145 0"
        holodeck-arch-controller="autoHideSec: 22">
        <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: beach_sanctuary"></a-entity>
        <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
      </a-entity>

      <!-- Landmark Magnetic Teleport Waypoints (Shoreline, Driftwood Sunset Deck, Cabanas & Lagoon) -->
      <a-entity position="${sPt(0, 14.5, 0.02)}" teleport-pad="accent: #f59e0b; snapRadius: 1.35"></a-entity>
      <a-entity position="${sPt(0, 5.2, 0.02)}" teleport-pad="accent: #fb923c; snapRadius: 1.35"></a-entity>
      <a-entity position="11.0 0.48 1.4" teleport-pad="accent: #fde047; snapRadius: 1.3"></a-entity>
      <a-entity position="11.0 0.48 -7.4" teleport-pad="accent: #fde047; snapRadius: 1.35"></a-entity>
      <a-entity position="-1.2 0.03 -5.8" teleport-pad="accent: #f472b6; snapRadius: 1.45"></a-entity>
      <a-entity position="${sPt(22.0, 10.6, 0.02)}" teleport-pad="accent: #06b6d4; snapRadius: 1.45"></a-entity>
      <a-entity position="${sPt(-22.0, 10.6, 0.02)}" teleport-pad="accent: #ec4899; snapRadius: 1.45"></a-entity>
    `;
  }

  // 4C. PAINTED SANDS · TROPICAL BODY-ART FESTIVAL COVE (Twilight UV Paint Studios, Neon Boardwalk & Bioluminescent Lagoon!)
  if (program === 'beach_bodyart') {
    const controlY = getHolodeckHeight('beach_bodyart', 16, 19);
    const sunnyPortalY = getHolodeckHeight('beach_bodyart', -25.5, 10.5);
    const sanctPortalY = getHolodeckHeight('beach_bodyart', 25.5, 10.5);
    const aPt = (x: number, z: number, dy = 0) =>
      `${x} ${(getRoomFloorHeight('holodeck', x, z, 'beach_bodyart') + dy).toFixed(2)} ${z}`;

    const festivalLounges = [
      { x: -5.6, z: 10.8, accent: '#ec4899' },
      { x: 1.6, z: 12.2, accent: '#a855f7' },
      { x: 7.4, z: 10.6, accent: '#22d3ee' },
    ];
    const festivalPadsHtml = festivalLounges
      .map((fl) => {
        const cy = getHolodeckHeight('beach_bodyart', fl.x, fl.z);
        return `
      <a-entity position="${fl.x} ${cy.toFixed(2)} ${fl.z}">
        <a-entity position="-0.95 0.42 0" rotation="0 0 0"
          teleport-pad="accent: ${fl.accent}; seat: true; seatOffsetY: -0.36; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
        <a-entity position="0.95 0.42 0" rotation="0 0 0"
          teleport-pad="accent: ${fl.accent}; seat: true; seatOffsetY: -0.36; radius: 0.25; snapRadius: 0.9; useFaceYaw: true"></a-entity>
      </a-entity>`;
      })
      .join('');

    return `
      <!-- Radiant Violet-Magenta Tropical Festival Dusk Sky -->
      <a-sky radius="175" procedural-material="kind: sky-beach-bodyart; side: back"></a-sky>

      <!-- Vibrant UV Festival Lighting, Neon Tiki Glow & Bioluminescent Lagoon Bounce -->
      <a-entity light="type: hemisphere; color: #f5d0fe; groundColor: #2e1065; intensity: 1.0"></a-entity>
      <a-entity light="type: directional; color: #fbcfe8; intensity: 0.95" position="14 28 -26"></a-entity>
      <a-entity light="type: point; color: #ec4899; intensity: 2.3; distance: 36" position="-11 4.2 14"></a-entity>
      <a-entity light="type: point; color: #22d3ee; intensity: 2.3; distance: 36" position="10 4.2 13"></a-entity>
      <a-entity light="type: point; color: #a855f7; intensity: 1.9; distance: 40" position="0 5.0 -6"></a-entity>

      <!-- Sculpted Festival Sand Amphitheater & Bioluminescent Lagoon Seabed -->
      <a-entity holo-terrain="program: beach_bodyart" teleport-floor></a-entity>

      <!-- Bioluminescent GLSL Ocean, Neon Festival Boardwalk, UV Body-Art Tiki Paint Studios & Glowing Orbs -->
      <a-entity tropical-beach-env="variant: bodyart" teleport-floor></a-entity>

      <!-- 9 Luminous Body-Art Swimmers Gliding Through the Bioluminescent Lagoon -->
      <a-entity beach-swimmer-crowd="mode: bodyart"></a-entity>

      <!-- 3 Interactive Body-Art Festival Guests: Dua Vega, Cara Skye & Lily Breeze -->
      <a-entity position="${aPt(2.4, 6.2)}" crew-sprite="profileId: dua; facing: -14"></a-entity>
      <a-entity position="${aPt(-4.4, 7.6)}" crew-sprite="profileId: cara; facing: 22"></a-entity>
      <a-entity position="${aPt(-1.6, -4.4)}" crew-sprite="profileId: lily; facing: 10"></a-entity>

      <!-- 6 Seated Neon Festival Lounge Cushion Teleport Pads -->
      ${festivalPadsHtml}

      <!-- COASTAL PORTALS: Travel to Sunny Cove or Solstice Sanctuary -->
      <a-entity position="-25.5 ${sunnyPortalY.toFixed(2)} 10.5" rotation="0 74 0"
        holo-realm-portal="target: beach; from: beach_bodyart; title: SUNNY COVE; subtitle: Bright midday turquoise bay & timber pier; accent: #06b6d4"></a-entity>
      <a-entity position="25.5 ${sanctPortalY.toFixed(2)} 10.5" rotation="0 -74 0"
        holo-realm-portal="target: beach_sanctuary; from: beach_bodyart; title: SOLSTICE COVE; subtitle: Clothing-optional sunset sun sanctuary; accent: #f59e0b"></a-entity>

      <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit -->
      <a-entity id="holodeckArchGroup" position="16 ${controlY.toFixed(2)} 19" rotation="0 -145 0"
        holodeck-arch-controller="autoHideSec: 22">
        <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: beach_bodyart"></a-entity>
        <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
      </a-entity>

      <!-- Landmark Magnetic Teleport Waypoints (Shoreline, Illuminated Boardwalk, Paint Tiki Studios & Lagoon) -->
      <a-entity position="${aPt(0, 14.5, 0.02)}" teleport-pad="accent: #ec4899; snapRadius: 1.35"></a-entity>
      <a-entity position="${aPt(0, 5.2, 0.02)}" teleport-pad="accent: #22d3ee; snapRadius: 1.35"></a-entity>
      <a-entity position="-11.0 0.50 1.2" teleport-pad="accent: #ec4899; snapRadius: 1.3"></a-entity>
      <a-entity position="-11.0 0.50 -7.2" teleport-pad="accent: #22d3ee; snapRadius: 1.35"></a-entity>
      <a-entity position="1.5 0.03 -6.4" teleport-pad="accent: #a855f7; snapRadius: 1.45"></a-entity>
      <a-entity position="${aPt(-22.0, 10.6, 0.02)}" teleport-pad="accent: #06b6d4; snapRadius: 1.45"></a-entity>
      <a-entity position="${aPt(22.0, 10.6, 0.02)}" teleport-pad="accent: #f59e0b; snapRadius: 1.45"></a-entity>
    `;
  }

  // 5. VOLCANIC BASALT CAVERN: DRAGON'S CAVE (84m x 84m x 24m)
  const dragonHoardY = getHolodeckHeight('dragon_cave', 0, -17);
  const stoneThroneY = getHolodeckHeight('dragon_cave', 8.5, -4.5);
  const castlePortalY = getHolodeckHeight('dragon_cave', -22, 20);
  const forestPortalY = getHolodeckHeight('dragon_cave', 22, 20);
  const controlY = getHolodeckHeight('dragon_cave', 0, 28.5);

  return `
    <!-- Volcanic Magma Cavern Sky -->
    <a-sky radius="155" procedural-material="kind: sky-cavern; side: back"></a-sky>

    <!-- Dramatic Volcanic Firelight & Lava Under-Glow -->
    <a-entity light="type: hemisphere; color: #fdba74; groundColor: #450a0a; intensity: 0.9"></a-entity>
    <a-entity light="type: point; color: #fb923c; intensity: 3.2; distance: 38" position="0 ${(dragonHoardY + 7.5).toFixed(2)} -15"></a-entity>
    <a-entity light="type: point; color: #f97316; intensity: 2.3; distance: 30" position="-14 4.5 2"></a-entity>
    <a-entity light="type: point; color: #f97316; intensity: 2.3; distance: 30" position="14 4.5 2"></a-entity>
    <a-entity light="type: point; color: #facc15; intensity: 1.7; distance: 26" position="0 5.5 22"></a-entity>

    <!-- Massive 84m x 84m Sculpted Basalt Causeway & Cavern Floor (Freely Teleportable!) -->
    <a-entity holo-terrain="program: dragon_cave" teleport-floor></a-entity>

    <!-- Volcanic Dome Vault, Stalactites, Glowing Crystals, Animated Lava Sea, Embers & Stone Throne -->
    <a-entity lava-cavern-env></a-entity>

    <!-- Colossal Animated 3D Fire Dragon IGNIS Perched on Golden Hoard (Clickable for Roar & Fire Breath!) -->
    <a-entity position="0 ${dragonHoardY.toFixed(2)} -17"
      holo-dragon="mode: perched; scale: 1.35"></a-entity>

    <!-- Second Fire Drake Gliding High Under the Stalactite Vault -->
    <a-entity holo-dragon="mode: flying; scale: 0.52; orbitRadius: 17; orbitHeight: 15.2; orbitSpeed: 0.34"></a-entity>

    <!-- Flame Sorceress Anya Yennefer (4-Directional Billboard) -->
    <a-entity position="${hPt('dragon_cave', -6.2, -5.8)}" crew-sprite="profileId: anya; facing: 35"></a-entity>

    <!-- SEATED MAGNETIC TELEPORT PAD on Carved Stone Dragon-Watcher Throne -->
    <a-entity position="8.5 ${(stoneThroneY + 0.58).toFixed(2)} -4.5" rotation="0 37 0"
      teleport-pad="accent: #fb923c; seat: true; seatOffsetY: -0.24; radius: 0.28; snapRadius: 1.15; useFaceYaw: true"></a-entity>

    <!-- INTER-REALM PORTAL ARCHWAYS: Direct Travel Back to Castle & Magic Forest -->
    <a-entity position="-22 ${castlePortalY.toFixed(2)} 20" rotation="0 35 0"
      holo-realm-portal="target: castle; from: dragon_cave; title: KNIGHTS' CASTLE; subtitle: Return to the sunlit castle valley; accent: #ef4444"></a-entity>
    <a-entity position="22 ${forestPortalY.toFixed(2)} 20" rotation="0 -35 0"
      holo-realm-portal="target: forest; from: dragon_cave; title: MAGIC FOREST; subtitle: Step toward the Tree of Light & fairies; accent: #34d399"></a-entity>

    <!-- Star Trek Auto-Fading Holodeck Computer Arch & Ship Exit (Summonable/Dismissable via Context Command!) -->
    <a-entity id="holodeckArchGroup" position="0 ${controlY.toFixed(2)} 28.5" rotation="0 180 0"
      holodeck-arch-controller="autoHideSec: 22">
      <a-entity position="-1.55 0 0" holodeck-terminal="activeProgram: dragon_cave"></a-entity>
      <a-entity position="1.55 0 0" bulkhead-portal="target: corridor; from: holodeck; accent: #60a5fa"></a-entity>
    </a-entity>

    <!-- Landmark Magnetic Teleport Waypoints Along the Basalt Bridge & Cavern Overlook -->
    <a-entity position="${hPt('dragon_cave', 0, 20, 0.02)}" teleport-pad="accent: #fb923c; snapRadius: 1.35"></a-entity>
    <a-entity position="${hPt('dragon_cave', 0, 8, 0.02)}" teleport-pad="accent: #f97316; snapRadius: 1.35"></a-entity>
    <a-entity position="${hPt('dragon_cave', 0, -4.5, 0.02)}" teleport-pad="accent: #fde047; snapRadius: 1.45"></a-entity>
    <a-entity position="${hPt('dragon_cave', 0, 26.2, 0.02)}" teleport-pad="accent: #facc15; snapRadius: 1.35"></a-entity>
    <a-entity position="${hPt('dragon_cave', -19.5, 18.2, 0.02)}" teleport-pad="accent: #ef4444; snapRadius: 1.45"></a-entity>
    <a-entity position="${hPt('dragon_cave', 19.5, 18.2, 0.02)}" teleport-pad="accent: #34d399; snapRadius: 1.45"></a-entity>
  `;
}

export function buildRoomContentMarkup(roomId: RoomId, holodeckProgram?: HolodeckProgramId): string {
  let body = '';
  switch (roomId) {
    case 'bridge':
      body = buildBridgeRoom();
      break;
    case 'corridor':
      body = buildCorridorRoom();
      break;
    case 'hydroponics':
      body = buildHydroponicsRoom();
      break;
    case 'holodeck':
      body = buildHolodeckRoom(holodeckProgram || getActiveHolodeckProgram());
      break;
    case 'observatory':
      body = buildObservatoryRoom();
      break;
    case 'lounge':
      body = buildLoungeRoom();
      break;
    case 'cryobay':
      body = buildCryobayRoom();
      break;
    case 'airlock':
      body = buildAirlockRoom();
      break;
    case 'engineering':
      body = buildEngineeringRoom();
      break;
  }
  return `${body}
    <!-- Dynamic Autonomous & Following Ship Crew Host -->
    <a-entity id="dynamicCrewHost" room-crew-manager="roomId: ${roomId}"></a-entity>
  `;
}

export function buildPersistentSceneMarkup(initialRoom: RoomId, spawn: SpawnPoint): string {
  const fog =
    initialRoom === 'holodeck'
      ? {
          color: HOLODECK_PROGRAMS[getActiveHolodeckProgram()].fogColor,
          density: HOLODECK_PROGRAMS[getActiveHolodeckProgram()].fogDensity,
        }
      : ROOM_FOG[initialRoom];
  return `
    <a-scene
      id="shipScene"
      renderer="antialias: true; colorManagement: true; physicallyCorrectLights: true;"
      vr-mode-ui="enabled: true"
      webxr="referenceSpaceType: local-floor; optionalFeatures: local-floor, bounded-floor"
      ship-environment="fogColor: ${fog.color}; fogDensity: ${fog.density}; exposure: 1.15">
      ${buildRigMarkup(initialRoom, spawn)}
      <a-entity id="contextCommandMenu" context-command-menu></a-entity>
      <a-entity id="roomContent">
        ${buildRoomContentMarkup(initialRoom)}
      </a-entity>
    </a-scene>
  `;
}
