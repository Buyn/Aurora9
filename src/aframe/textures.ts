// Procedural HTML5 Canvas PBR & UI Textures + Photorealistic Chroma-Key Crew Sprites for A-Frame / Three.js
import { shipTelemetry, type TelemetryChannel } from '../ship/telemetry';

const textureCache = new Map<string, any>();

function getThree() {
  return window.AFRAME.THREE;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  options: {
    repeatX?: number;
    repeatY?: number;
    isColor?: boolean;
    clamp?: boolean;
  } = {}
) {
  const THREE = getThree();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options.isColor === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (options.clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (options.repeatX || options.repeatY) {
      tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
    }
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function getHullPanelTexture(theme: 'dark' | 'light' | 'industrial' = 'dark', repeatX = 4, repeatY = 2) {
  const key = `hull_${theme}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const palette =
    theme === 'light'
      ? { base: '#243042', panel: '#2c3a4f', seam: '#121a26', accent: '#38bdf8', rivet: '#4c6282' }
      : theme === 'industrial'
      ? { base: '#1e2229', panel: '#272d36', seam: '#0f1217', accent: '#f59e0b', rivet: '#485261' }
      : { base: '#161e2b', panel: '#1e293b', seam: '#0b1019', accent: '#38bdf8', rivet: '#3d4f69' };

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle metallic brushed streaks
  for (let i = 0; i < 650; i++) {
    const y = Math.random() * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.024)';
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.5);
  }

  // Geometric bulkhead armor plates
  const drawPlate = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = palette.panel;
    ctx.fillRect(x, y, w, h);

    // Top bevel highlight
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y, 2, h);

    // Bottom shadow bevel
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, y + h - 2, w, 2);
    ctx.fillRect(x + w - 2, y, 2, h);

    // Corner rivets
    ctx.fillStyle = palette.rivet;
    const inset = 12;
    const coords = [
      [x + inset, y + inset],
      [x + w - inset, y + inset],
      [x + inset, y + h - inset],
      [x + w - inset, y + h - inset],
    ];
    for (const [rx, ry] of coords) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawPlate(8, 8, 240, 240);
  drawPlate(264, 8, 240, 240);
  drawPlate(8, 264, 496, 150);
  drawPlate(8, 428, 240, 76);
  drawPlate(264, 428, 240, 76);

  // Seam lines
  ctx.strokeStyle = palette.seam;
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 504, 504);

  // Subtle recessed trim stripe
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(16, 404, 480, 4);
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function getDeckFloorTexture(accentHex = '#38bdf8', repeatX = 5, repeatY = 5) {
  const key = `deck_${accentHex}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111722';
  ctx.fillRect(0, 0, 512, 512);

  // Outer deck tile frame
  ctx.fillStyle = '#1a2332';
  ctx.fillRect(6, 6, 500, 500);

  // Slotted metal anti-slip tread ribs
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = 18 + col * 122;
      const by = 18 + row * 122;
      ctx.fillStyle = '#141c28';
      ctx.fillRect(bx, by, 108, 108);

      ctx.strokeStyle = '#273449';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 108, 108);

      // Diamond/ribbed tread slits
      ctx.fillStyle = '#0c1119';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(bx + 12, by + 14 + s * 19, 84, 7);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(bx + 12, by + 13 + s * 19, 84, 1.5);
      }
    }
  }

  // Subtle deck guide hairlines
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(0, 254, 512, 4);
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function getHazardStripeTexture(repeatX = 4) {
  const key = `hazard_${repeatX}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#d97706';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle grime overlay so it looks machined, not plastic
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillRect(0, 54, 256, 10);

  const tex = finalizeTexture(canvas, { repeatX, repeatY: 1, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function createDoorSignTexture(
  roomTitle: string,
  pageFile: string,
  accentHex: string,
  subtitle = 'AIRLOCK ACCESS'
) {
  const key = `sign_${roomTitle}_${pageFile}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Deep machined dark glass plate
  ctx.fillStyle = '#090e18';
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle horizontal scanline texture
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 1024, 1);
  }

  // Crisp frame border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 236);

  // Top accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 28, 120, 8);

  // Subtitle
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, 168, 34);

  // Target HTML page path on the right
  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`/${pageFile}`, 988, 34);

  // Main Room Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 64px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(roomTitle, 512, 134);

  // Bottom prompt
  ctx.fillStyle = accentHex;
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Click airlock door to enter compartment →', 512, 206);

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function createConsoleScreenTexture(
  title: string,
  lines: string[],
  accentHex = '#38bdf8',
  graphMode: 'orbit' | 'wave' | 'bars' | 'vitals' = 'orbit'
) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070c15';
  ctx.fillRect(0, 0, 768, 512);

  // Subtle grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 768; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }

  // Border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 744, 488);

  // Header
  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 28, 712, 4);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 36px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 32, 74);

  // Info lines
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? accentHex : '#cbd5e1';
    ctx.fillText(line, 32, 130 + idx * 42);
  });

  // Visual telemetry chart area
  const gx = 32;
  const gy = 300;
  const gw = 704;
  const gh = 176;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gx, gy, gw, gh);

  if (graphMode === 'orbit') {
    const cx = gx + gw * 0.5;
    const cy = gy + gh * 0.5;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    [32, 62, 102, 150].forEach((r, i) => {
      ctx.globalAlpha = 0.75 - i * 0.14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.9, r * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(cx + 118, cy - 18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 195, cy + 28, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (graphMode === 'wave' || graphMode === 'vitals') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const px = gx + 16 + (i / 140) * (gw - 32);
      const t = i * 0.16;
      const py =
        graphMode === 'vitals'
          ? gy + gh * 0.5 - (i % 24 === 10 ? 54 : i % 24 === 12 ? -24 : Math.sin(t) * 6)
          : gy + gh * 0.5 + Math.sin(t) * 34 + Math.cos(t * 2.3) * 16;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (graphMode === 'bars') {
    const barCount = 12;
    const barW = (gw - 64) / barCount;
    for (let i = 0; i < barCount; i++) {
      const h = 36 + ((Math.sin(i * 1.3) + 1) * 0.5) * 110;
      ctx.fillStyle = i > 8 ? '#f59e0b' : accentHex;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(gx + 32 + i * barW + 4, gy + gh - h - 12, barW - 12, h);
    }
    ctx.globalAlpha = 1;
  }

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

export function getSpaceSkyTexture(tint: 'nebula' | 'amber' | 'deep' = 'nebula') {
  const key = `sky_${tint}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian space base
  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#02040a');
  bg.addColorStop(0.5, '#050b18');
  bg.addColorStop(1, '#020308');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 2048, 1024);

  // Subtle galactic nebula clouds
  const clouds =
    tint === 'amber'
      ? [
          { x: 640, y: 460, r: 420, c: 'rgba(245, 158, 11, 0.14)' },
          { x: 1220, y: 510, r: 480, c: 'rgba(56, 189, 248, 0.12)' },
          { x: 1620, y: 390, r: 360, c: 'rgba(99, 102, 241, 0.12)' },
        ]
      : tint === 'deep'
      ? [
          { x: 520, y: 480, r: 390, c: 'rgba(34, 211, 238, 0.10)' },
          { x: 1380, y: 430, r: 450, c: 'rgba(59, 130, 246, 0.11)' },
        ]
      : [
          { x: 480, y: 460, r: 450, c: 'rgba(56, 189, 248, 0.16)' },
          { x: 1020, y: 500, r: 520, c: 'rgba(99, 102, 241, 0.15)' },
          { x: 1520, y: 440, r: 410, c: 'rgba(245, 158, 11, 0.10)' },
        ];

  for (const cl of clouds) {
    const grad = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
    grad.addColorStop(0, cl.c);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cl.x - cl.r, cl.y - cl.r, cl.r * 2, cl.r * 2);
  }

  // Deterministic pseudo-random crisp starfield
  let seed = tint === 'amber' ? 7711 : tint === 'deep' ? 3319 : 1947;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * 2048;
    const y = rand() * 1024;
    const size = rand() < 0.08 ? 2.4 : rand() < 0.3 ? 1.5 : 0.9;
    const alpha = 0.35 + rand() * 0.65;
    const huePick = rand();
    const color =
      huePick < 0.15
        ? `rgba(186, 230, 253, ${alpha})`
        : huePick < 0.25
        ? `rgba(254, 240, 138, ${alpha})`
        : `rgba(248, 250, 252, ${alpha})`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function getGasGiantTexture() {
  const key = 'gas_giant_planet';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bands = [
    '#1e3a5f',
    '#2a5482',
    '#3b76a8',
    '#89b4d8',
    '#4c7da8',
    '#c89d72',
    '#2f567d',
    '#1c3556',
    '#5e8db5',
    '#26486e',
    '#162945',
  ];

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  bands.forEach((col, i) => grad.addColorStop(i / (bands.length - 1), col));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Atmospheric swirl streaks
  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(10,20,38,0.12)';
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    for (let x = 0; x <= 1024; x += 32) {
      const wave = Math.sin((x / 1024) * Math.PI * 4 + i * 0.4) * 5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Storm eye
  const eyeGrad = ctx.createRadialGradient(620, 290, 4, 620, 290, 52);
  eyeGrad.addColorStop(0, 'rgba(245, 208, 165, 0.85)');
  eyeGrad.addColorStop(0.6, 'rgba(217, 119, 6, 0.35)');
  eyeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eyeGrad;
  ctx.beginPath();
  ctx.ellipse(620, 290, 56, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = finalizeTexture(canvas, { isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function createPlanetRingTexture() {
  const key = 'planet_ring';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 64);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(148, 163, 184, 0)');
  grad.addColorStop(0.15, 'rgba(186, 230, 253, 0.55)');
  grad.addColorStop(0.38, 'rgba(226, 232, 240, 0.72)');
  grad.addColorStop(0.46, 'rgba(15, 23, 42, 0.08)');
  grad.addColorStop(0.55, 'rgba(253, 230, 138, 0.65)');
  grad.addColorStop(0.84, 'rgba(148, 163, 184, 0.42)');
  grad.addColorStop(1.0, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 64);

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function getGrassTexture(repeatX = 4, repeatY = 4) {
  const key = `grass_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b3d2b';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft mossy variation patches
  for (let i = 0; i < 48; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 24 + rand() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(52, 211, 153, 0.14)' : 'rgba(20, 83, 45, 0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Crisp layered blades of grass & clover specks
  const shades = ['#22543d', '#2f855a', '#38a169', '#48bb78', '#1c4532'];
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 5 + rand() * 11;
    const angle = (rand() - 0.5) * 0.9 - Math.PI / 2;
    ctx.strokeStyle = shades[Math.floor(rand() * shades.length)];
    ctx.lineWidth = 1.2 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Tiny wild white/golden garden blossoms
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#ecfdf5';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function getWarmWoodDeckTexture(repeatX = 4, repeatY = 4) {
  const key = `warm_wood_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#29201a';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const shade = 34 + ((row * 7 + col * 11) % 12);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade + 8}, ${shade - 4})`;
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 8 + g * 9);
        ctx.lineTo(x + 250, y + 10 + g * 9);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#18120e';
    ctx.fillRect(0, y, 512, 2);
  }

  // Subtle brass inlay seam
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.fillRect(0, 254, 512, 3);

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export type CrewDivision =
  | 'command'
  | 'engineering'
  | 'botany'
  | 'science'
  | 'medical'
  | 'galley'
  | 'eva';

export function createCrewSpriteTexture(
  name: string,
  division: CrewDivision,
  hairColor = '#1e293b',
  skinTone = '#f1c29b',
  prop: 'tablet' | 'mug' | 'plant' | 'scanner' = 'tablet',
  style: 'short' | 'long' | 'bun' = 'short'
) {
  const key = `crew_sprite_${name}_${division}_${hairColor}_${prop}_${style}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 768);

  const palettes: Record<CrewDivision, { jacket: string; trim: string; pants: string; badge: string }> = {
    command: { jacket: '#1e3a5f', trim: '#38bdf8', pants: '#131d2d', badge: '#fbbf24' },
    engineering: { jacket: '#37302a', trim: '#f59e0b', pants: '#1b1d24', badge: '#fb923c' },
    botany: { jacket: '#1d4035', trim: '#34d399', pants: '#172521', badge: '#a7f3d0' },
    science: { jacket: '#272b52', trim: '#818cf8', pants: '#161a30', badge: '#c7d2fe' },
    medical: { jacket: '#233c4c', trim: '#22d3ee', pants: '#15232e', badge: '#67e8f9' },
    galley: { jacket: '#4d2b24', trim: '#fbbf24', pants: '#231b1a', badge: '#fde68a' },
    eva: { jacket: '#473322', trim: '#fb923c', pants: '#21252e', badge: '#fdba74' },
  };
  const pal = palettes[division] || palettes.command;

  const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Subtle rim aura behind silhouette for crisp VR readability
  const aura = ctx.createRadialGradient(256, 360, 40, 256, 360, 230);
  aura.addColorStop(0, `${pal.trim}26`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 80, 512, 660);

  // Boots
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(184, 676, 62, 54, 16);
  ctx.fill();
  drawRoundedRect(266, 676, 62, 54, 16);
  ctx.fill();
  ctx.fillStyle = pal.trim;
  ctx.fillRect(192, 686, 46, 5);
  ctx.fillRect(274, 686, 46, 5);

  // Legs / Trousers
  ctx.fillStyle = pal.pants;
  drawRoundedRect(188, 466, 56, 224, 14);
  ctx.fill();
  drawRoundedRect(268, 466, 56, 224, 14);
  ctx.fill();
  // Seam stripe
  ctx.fillStyle = `${pal.trim}55`;
  ctx.fillRect(194, 480, 5, 195);
  ctx.fillRect(313, 480, 5, 195);

  // Torso / Tailored Sci-Fi Uniform Tunic
  ctx.fillStyle = pal.jacket;
  drawRoundedRect(164, 248, 184, 240, 34);
  ctx.fill();

  // Diagonal chest sash / division trim
  ctx.fillStyle = pal.trim;
  ctx.beginPath();
  ctx.moveTo(176, 270);
  ctx.lineTo(336, 270);
  ctx.lineTo(336, 290);
  ctx.lineTo(176, 290);
  ctx.closePath();
  ctx.fill();

  // Collar & center zipper
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(251, 270, 10, 214);
  drawRoundedRect(216, 234, 80, 34, 10);
  ctx.fill();

  // Division insignia on chest
  ctx.fillStyle = pal.badge;
  ctx.beginPath();
  ctx.arc(294, 326, 12, 0, Math.PI * 2);
  ctx.fill();

  // Utility belt
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(166, 452, 180, 28, 8);
  ctx.fill();
  ctx.fillStyle = pal.trim;
  drawRoundedRect(236, 456, 40, 20, 5);
  ctx.fill();

  // Left & Right Arms
  ctx.fillStyle = pal.jacket;
  drawRoundedRect(118, 260, 52, 188, 24);
  ctx.fill();
  drawRoundedRect(342, 260, 52, 178, 24);
  ctx.fill();

  // Hands
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.arc(144, 456, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(366, 444, 20, 0, Math.PI * 2);
  ctx.fill();

  // Held Prop in Right Hand
  if (prop === 'tablet') {
    ctx.save();
    ctx.translate(362, 422);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(-30, -40, 62, 76, 8);
    ctx.fill();
    ctx.fillStyle = pal.trim;
    drawRoundedRect(-23, -32, 48, 56, 4);
    ctx.fill();
    ctx.restore();
  } else if (prop === 'mug') {
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(346, 412, 38, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(386, 434, 10, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Rising warm steam curls
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(358, 404);
    ctx.quadraticCurveTo(352, 390, 362, 380);
    ctx.moveTo(372, 402);
    ctx.quadraticCurveTo(378, 388, 368, 378);
    ctx.stroke();
  } else if (prop === 'plant') {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(368, 416, 16, 28, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(382, 422, 14, 24, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'scanner') {
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(348, 406, 36, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(354, 414, 24, 18);
  }

  // Neck
  ctx.fillStyle = skinTone;
  drawRoundedRect(236, 206, 40, 38, 10);
  ctx.fill();

  // Back hair for long style
  if (style === 'long') {
    ctx.fillStyle = hairColor;
    drawRoundedRect(184, 118, 144, 140, 44);
    ctx.fill();
  } else if (style === 'bun') {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(256, 86, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(256, 158, 56, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front Hair Cap
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(256, 142, 60, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(310, 146, 294, 126);
  ctx.quadraticCurveTo(256, 118, 212, 134);
  ctx.closePath();
  ctx.fill();

  // Expressive Eyes & Warm Friendly Smile
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(234, 162, 6.5, 0, Math.PI * 2);
  ctx.arc(278, 162, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(236, 160, 2.2, 0, Math.PI * 2);
  ctx.arc(280, 160, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(256, 184, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Crisp subtle nameplate pill at the bottom of the sprite frame
  ctx.fillStyle = 'rgba(9, 14, 24, 0.88)';
  drawRoundedRect(102, 718, 308, 42, 10);
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 740);

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

export function createSpeechBubbleTexture(speaker: string, role: string, text: string, accentHex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 920;
  canvas.height = 280;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 920, 280);

  // Rounded dark translucent speech card with pointer tail
  ctx.fillStyle = 'rgba(8, 13, 24, 0.94)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;

  ctx.beginPath();
  ctx.moveTo(32, 16);
  ctx.lineTo(888, 16);
  ctx.quadraticCurveTo(904, 16, 904, 32);
  ctx.lineTo(904, 214);
  ctx.quadraticCurveTo(904, 230, 888, 230);
  ctx.lineTo(492, 230);
  ctx.lineTo(460, 266);
  ctx.lineTo(428, 230);
  ctx.lineTo(32, 230);
  ctx.quadraticCurveTo(16, 230, 16, 214);
  ctx.lineTo(16, 32);
  ctx.quadraticCurveTo(16, 16, 32, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Header line: Speaker · Role
  ctx.fillStyle = accentHex;
  ctx.font = '700 30px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${speaker}  ·  ${role}`, 42, 60);

  // Word-wrap Cyrillic dialogue cleanly into 2 lines
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '500 32px "Plus Jakarta Sans", system-ui, sans-serif';
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 830 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  lines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, 42, 122 + idx * 44);
  });

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

function drawRoundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCyrillicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Redraws a live real-time telemetry screen onto a reusable 768x512 HTML5 canvas.
 */
export function drawLiveTelemetryScreen(
  canvas: HTMLCanvasElement,
  channel: TelemetryChannel,
  staticTitle: string,
  staticLines: string[],
  accentHex: string,
  graphMode: 'orbit' | 'wave' | 'bars' | 'vitals'
) {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;
  const tick = shipTelemetry.getTick();

  // Resolve live telemetry headline, numeric badge, and dynamic lines per channel
  let title = staticTitle;
  let badge = 'LIVE';
  let liveLines = staticLines;
  let activeAccent = accentHex;
  let history: number[] = shipTelemetry.reactorTempHistory;
  let minVal = 1500;
  let maxVal = 9500;
  let unit = 'K';

  if (channel === 'reactor') {
    const mode = shipTelemetry.getReactorMode();
    activeAccent = mode.accent;
    title = 'FUSION REACTOR CORE';
    badge = `${Math.round(shipTelemetry.reactorTemp)} K`;
    liveLines = [
      `Mode: ${mode.name}`,
      `Output: ${shipTelemetry.reactorPower.toFixed(1)}% (${shipTelemetry.reactorMw} MW)`,
      'Live core plasma temperature & magnetic flux',
    ];
    history = shipTelemetry.reactorTempHistory;
    minVal = 1500;
    maxVal = 9500;
    unit = 'K';
  } else if (channel === 'nav') {
    title = 'NAVIGATION · AURORA-9';
    badge = `${shipTelemetry.hyperFlux.toFixed(1)} TW`;
    liveLines = [
      shipTelemetry.hyperjumpPulse > 0.05
        ? 'HYPERJUMP ACTIVE · PULSE ENGAGED'
        : 'Course: Cygnus Sector · Orbit Stable',
      `Hyperdrive Flux: ${shipTelemetry.hyperFlux.toFixed(1)} TW · Shields: 100%`,
      'Press HYPERJUMP to trigger warp starfield pulse',
    ];
    history = shipTelemetry.fluxHistory;
    minVal = 0;
    maxVal = 110;
    unit = 'TW';
  } else if (channel === 'sensors') {
    title = 'HULL & LIFE SENSORS';
    badge = `${shipTelemetry.hullPressure.toFixed(1)} kPa`;
    liveLines = [
      `Pressure: ${shipTelemetry.hullPressure.toFixed(2)} kPa · O₂: ${shipTelemetry.gardenO2.toFixed(1)}%`,
      `All 9 bays sealed · Bio-Dome: ${shipTelemetry.gardenTemp.toFixed(1)} °C`,
    ];
    history = shipTelemetry.pressureHistory;
    minVal = 99;
    maxVal = 103;
    unit = 'kPa';
  } else if (channel === 'power') {
    const mode = shipTelemetry.getReactorMode();
    title = 'POWER GRID';
    badge = `${shipTelemetry.reactorMw} MW`;
    liveLines = [
      `Reactor: ${mode.name} · ${Math.round(shipTelemetry.reactorTemp)} K`,
      `Grid Load: ${shipTelemetry.reactorPower.toFixed(1)}% · Reserve: 100%`,
    ];
    history = shipTelemetry.powerHistory;
    minVal = 15;
    maxVal = 145;
    unit = '%';
  } else if (channel === 'garden') {
    const gm = shipTelemetry.getGardenMode();
    activeAccent = gm.accent;
    title = 'BIO-DOME · CLIMATE CONTROL';
    badge = `O₂ ${shipTelemetry.gardenO2.toFixed(1)}%`;
    liveLines = [
      `Lighting: ${gm.name}`,
      `Temperature: ${shipTelemetry.gardenTemp.toFixed(1)} °C · Humidity: ${shipTelemetry.gardenHumidity.toFixed(0)}%`,
      '4 Biomes: Forest · Meadows · Lagoon · Hills (780 m²)',
    ];
    history = shipTelemetry.gardenO2History;
    minVal = 20;
    maxVal = 25;
    unit = '%';
  } else if (channel === 'galley') {
    const drink = shipTelemetry.getCurrentDrink();
    title = 'GALLEY · SYNTHESIZER';
    badge = `${shipTelemetry.galleyTemp.toFixed(1)} °C`;
    liveLines = [
      `Serving: ${drink.name}`,
      `${drink.desc} · Temp: ${shipTelemetry.galleyTemp.toFixed(1)} °C`,
      'Press counter switch or talk to Audrey Everdeen',
    ];
    history = shipTelemetry.powerHistory;
    minVal = 20;
    maxVal = 130;
    unit = '°C';
  } else if (channel === 'cryo') {
    title = `BIOMETRICS · ${shipTelemetry.selectedCryoName.toUpperCase()}`;
    badge = `${shipTelemetry.cryoTemp.toFixed(1)} °C`;
    liveLines = [
      `${shipTelemetry.selectedCryoRole}`,
      `Cryo Loop: ${shipTelemetry.cryoTemp.toFixed(2)} °C · Heart Rate: 4 BPM`,
      'Live stasis ECG — click any cryo-pod to inspect',
    ];
    history = shipTelemetry.cryoVitalsHistory;
    minVal = -0.6;
    maxVal = 1.1;
    unit = 'mV';
  } else if (channel === 'airlock') {
    title = 'EVA AIRLOCK BAY #2';
    badge = `${shipTelemetry.hullPressure.toFixed(1)} kPa`;
    liveLines = [
      shipTelemetry.shutterOpen ? 'Blast Shutter: OPEN' : 'Blast Shutter: SEALED',
      `Bay Pressure: ${shipTelemetry.hullPressure.toFixed(2)} kPa · Hull Seal 100%`,
      'Real-time docking pressure & EVA suit monitoring',
    ];
    history = shipTelemetry.pressureHistory;
    minVal = 99;
    maxVal = 103;
    unit = 'kPa';
  } else if (channel === 'orrery') {
    const sys = shipTelemetry.getCurrentOrrery();
    title = 'STELLAR ORRERY';
    badge = `${shipTelemetry.hyperFlux.toFixed(1)} TW`;
    liveLines = [
      sys.name,
      `${sys.info} · Sector Synchronized`,
      'Click the holographic orrery to cycle star systems',
    ];
    history = shipTelemetry.fluxHistory;
    minVal = 0;
    maxVal = 110;
    unit = 'TW';
  } else if (channel === 'deck' || channel === 'corridor') {
    badge = `${Math.round(shipTelemetry.reactorTemp)} K`;
    liveLines = [
      `Reactor: ${shipTelemetry.reactorPower.toFixed(0)}% (${Math.round(shipTelemetry.reactorTemp)} K) · O₂: ${shipTelemetry.gardenO2.toFixed(1)}%`,
      `Pressure: ${shipTelemetry.hullPressure.toFixed(1)} kPa · Bio-Dome: ${shipTelemetry.gardenTemp.toFixed(1)} °C`,
      staticLines[2] || 'All 9 compartments synchronized',
    ];
    history = shipTelemetry.powerHistory;
    minVal = 15;
    maxVal = 145;
    unit = '%';
  }

  // Dark instrumentation background
  ctx.fillStyle = '#070c15';
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Frame border
  ctx.strokeStyle = activeAccent;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // Top accent strip
  ctx.fillStyle = activeAccent;
  ctx.fillRect(28, 28, W - 56, 4);

  // Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, 32, 74);

  // Live Real-Time Numeric Telemetry Badge (Top Right)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  drawRoundedPath(ctx, W - 220, 40, 188, 46, 8);
  ctx.fill();
  ctx.strokeStyle = activeAccent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = activeAccent;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, W - 126, 64);

  // Live info lines
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  liveLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? activeAccent : '#cbd5e1';
    ctx.fillText(line, 32, 126 + idx * 38);
  });

  // Live Chart Viewport Box
  const gx = 32;
  const gy = 264;
  const gw = W - 64;
  const gh = 212;
  ctx.fillStyle = 'rgba(10, 17, 30, 0.85)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gx, gy, gw, gh);

  // Horizontal chart guide lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  for (let k = 1; k <= 3; k++) {
    const ly = gy + (gh / 4) * k;
    ctx.beginPath();
    ctx.moveTo(gx, ly);
    ctx.lineTo(gx + gw, ly);
    ctx.stroke();
  }

  if (graphMode === 'orbit') {
    // Live animated orbital radar + rotating scan sweep + live scrolling mini-flux curve on right
    const cx = gx + gw * 0.34;
    const cy = gy + gh * 0.52;
    const angle = tick * 0.14;

    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 2;
    [28, 54, 82].forEach((r, i) => {
      ctx.globalAlpha = 0.7 - i * 0.16;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.9, r * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Radar sweep line
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 145, cy + Math.sin(angle) * 66);
    ctx.stroke();

    // Central star
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();

    // Moving orbiting planets
    [
      { rx: 54, ry: 24, spd: 0.22, col: '#38bdf8', r: 6 },
      { rx: 102, ry: 46, spd: 0.13, col: '#f59e0b', r: 8 },
      { rx: 150, ry: 68, spd: 0.08, col: '#a78bfa', r: 6 },
    ].forEach((pl, idx) => {
      const a = angle * pl.spd * 4 + idx * 2.1;
      ctx.fillStyle = pl.col;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * pl.rx, cy + Math.sin(a) * pl.ry, pl.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Live mini-waveform panel on the right half
    const mx = gx + gw * 0.62;
    const mw = gw * 0.35;
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    history.forEach((v, i) => {
      const norm = Math.max(0, Math.min(1, (v - minVal) / (maxVal - minVal)));
      const px = mx + (i / (history.length - 1)) * mw;
      const py = gy + gh - 24 - norm * (gh - 52);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  } else if (graphMode === 'bars') {
    // Live multi-metric ship subsystem bar chart (real changing values!)
    const bars = [
      { label: 'CORE', pct: Math.min(1, shipTelemetry.reactorTemp / 9000), col: '#f59e0b' },
      { label: 'PWR', pct: Math.min(1, shipTelemetry.reactorPower / 130), col: activeAccent },
      { label: 'FLUX', pct: Math.min(1, shipTelemetry.hyperFlux / 100), col: '#38bdf8' },
      { label: 'PRES', pct: Math.min(1, (shipTelemetry.hullPressure - 95) / 10), col: '#60a5fa' },
      { label: 'O₂', pct: Math.min(1, (shipTelemetry.gardenO2 - 18) / 8), col: '#34d399' },
      { label: 'HUM', pct: Math.min(1, shipTelemetry.gardenHumidity / 100), col: '#22d3ee' },
      { label: 'TEMP', pct: Math.min(1, shipTelemetry.galleyTemp / 100), col: '#fbbf24' },
      { label: 'CRYO', pct: Math.min(1, (155 + shipTelemetry.cryoTemp) / 25), col: '#818cf8' },
    ];
    const barSlot = (gw - 48) / bars.length;
    bars.forEach((b, i) => {
      const bx = gx + 24 + i * barSlot + 8;
      const bw = barSlot - 16;
      const bh = Math.max(16, b.pct * (gh - 66));
      const by = gy + gh - 34 - bh;
      ctx.fillStyle = b.col;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx, by, bw, bh);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + bw / 2, gy + gh - 12);
    });
    ctx.textAlign = 'left';
  } else {
    // Live scrolling line graph ('wave' or 'vitals') with translucent area fill + glowing current tip
    ctx.beginPath();
    let lastX = gx + 16;
    let lastY = gy + gh * 0.5;
    history.forEach((v, i) => {
      const norm = Math.max(0, Math.min(1, (v - minVal) / (maxVal - minVal)));
      const px = gx + 18 + (i / (history.length - 1)) * (gw - 36);
      const py = gy + gh - 22 - norm * (gh - 48);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      lastX = px;
      lastY = py;
    });
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Subtle area fill under live curve
    ctx.lineTo(lastX, gy + gh - 10);
    ctx.lineTo(gx + 18, gy + gh - 10);
    ctx.closePath();
    ctx.fillStyle = activeAccent;
    ctx.globalAlpha = 0.14;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Live indicator dot at right-most sample
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lastX, lastY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Axis scale labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText(`${maxVal} ${unit}`, gx + 12, gy + 22);
    ctx.fillText(`${minVal} ${unit}`, gx + 12, gy + gh - 8);
  }
}

/**
 * Loads a photorealistic 4-view turnaround sheet (Front, Right, Back, Left), slices each column,
 * applies edge-aware chroma-key & despill, auto-centers each silhouette's tight bounding box so
 * boots align flush on the exact same baseline across all 4 angles, and returns 4 Three.js textures.
 */
export function createDirectionalCrewTextures(
  photoUrl: string,
  chromaKey: 'green' | 'magenta',
  viewCrops: [[number, number], [number, number], [number, number], [number, number]],
  name: string,
  role: string,
  accentHex: string,
  holoTint?: string,
  bodyArtStyle?: 'uv-tribal' | 'botanical-neon'
): any[] {
  const cacheKey = `photo_crew4_${photoUrl}_${name}_${holoTint || 'std'}_${bodyArtStyle || 'none'}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);

  const W = 512;
  const H = 768;

  const drawNameplate = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = 'rgba(8, 13, 24, 0.9)';
    drawRoundedPath(ctx, 44, 692, 424, 64, 12);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 256, 714);

    ctx.fillStyle = accentHex;
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(role, 256, 741);
  };

  // Pre-create 4 directional textures [0: Front, 1: Right, 2: Back, 3: Left]
  const canvases: HTMLCanvasElement[] = [];
  const textures: any[] = [];
  for (let v = 0; v < 4; v++) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    drawNameplate(ctx);
    canvases.push(canvas);
    textures.push(finalizeTexture(canvas, { clamp: true, isColor: true }));
  }
  textureCache.set(cacheKey, textures);

  // Parse optional subtle Holodeck tint color
  let tintR = 0;
  let tintG = 0;
  let tintB = 0;
  const hasTint = Boolean(holoTint && holoTint.startsWith('#') && holoTint.length === 7);
  if (hasTint && holoTint) {
    tintR = parseInt(holoTint.slice(1, 3), 16);
    tintG = parseInt(holoTint.slice(3, 5), 16);
    tintB = parseInt(holoTint.slice(5, 7), 16);
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;

    for (let v = 0; v < 4; v++) {
      const [x0Frac, x1Frac] = viewCrops[v];
      const sx = Math.max(0, Math.floor(iw * x0Frac));
      const sw = Math.max(32, Math.min(iw - sx, Math.ceil(iw * (x1Frac - x0Frac))));

      // Render raw slice to an offscreen buffer preserving exact native aspect ratio
      const sliceH = 720;
      const sliceW = Math.max(64, Math.round((sw / ih) * sliceH));
      const tmp = document.createElement('canvas');
      tmp.width = sliceW;
      tmp.height = sliceH;
      const tctx = tmp.getContext('2d')!;
      tctx.drawImage(img, sx, 0, sw, ih, 0, 0, sliceW, sliceH);

      const imgData = tctx.getImageData(0, 0, sliceW, sliceH);
      const d = imgData.data;

      let minX = sliceW;
      let maxX = 0;
      let minY = sliceH;
      let maxY = 0;

      for (let py = 0; py < sliceH; py++) {
        for (let px = 0; px < sliceW; px++) {
          const i = (py * sliceW + px) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          let alpha = 255;

          if (chromaKey === 'green') {
            const maxRB = Math.max(r, b);
            const excessG = g - maxRB;
            if (excessG > 38 && g > 75) {
              alpha = 0;
            } else if (excessG > 14 && g > 60) {
              alpha = Math.round(Math.max(0, Math.min(1, 1 - (excessG - 14) / 24)) * 255);
              d[i + 1] = Math.min(g, maxRB + 8);
            } else if (excessG > 6) {
              d[i + 1] = Math.min(g, maxRB + 10);
            }
          } else {
            const minRB = Math.min(r, b);
            const excessM = minRB - g;
            if (excessM > 36 && r > 85 && b > 85) {
              alpha = 0;
            } else if (excessM > 14 && r > 70 && b > 70) {
              alpha = Math.round(Math.max(0, Math.min(1, 1 - (excessM - 14) / 22)) * 255);
              const cap = g + 16;
              d[i] = Math.min(r, cap);
              d[i + 2] = Math.min(b, cap);
            } else if (excessM > 8 && r > 90 && b > 90) {
              d[i] = Math.min(r, g + 22);
              d[i + 2] = Math.min(b, g + 22);
            }
          }

          d[i + 3] = alpha;

          // Subtle Holodeck aura color-grading on fantasy projections
          if (hasTint && alpha > 24) {
            d[i] = Math.min(255, Math.round(d[i] * 0.88 + tintR * 0.14));
            d[i + 1] = Math.min(255, Math.round(d[i + 1] * 0.88 + tintG * 0.14));
            d[i + 2] = Math.min(255, Math.round(d[i + 2] * 0.88 + tintB * 0.14));
          }

          if (alpha > 120) {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }

      tctx.putImageData(imgData, 0, 0);

      const ctx = canvases[v].getContext('2d')!;
      ctx.clearRect(0, 0, W, H);

      if (maxX > minX && maxY > minY) {
        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        // Uniform height (656px) and consistent foot baseline (y = 690) across all 4 angles!
        const targetH = 656;
        const scale = Math.min(targetH / bh, (W - 36) / bw);
        const drawW = bw * scale;
        const drawH = bh * scale;
        const dx = Math.round((W - drawW) / 2);
        const dy = Math.round(690 - drawH);
        ctx.drawImage(tmp, minX, minY, bw, bh, dx, dy, drawW, drawH);

        // Optional vibrant UV Festival Body-Art overlay painted cleanly inside the body silhouette (below face!)
        if (bodyArtStyle) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-atop';
          const bodyTop = dy + drawH * 0.175;
          const bodyBot = dy + drawH * 0.94;
          const cx = dx + drawW * 0.5;
          const palette =
            bodyArtStyle === 'uv-tribal'
              ? ['#a855f7', '#ec4899', '#facc15', '#38bdf8']
              : ['#10b981', '#06b6d4', '#fb7185', '#fde047'];

          // Radiant gradient body-paint base sheen across torso & limbs (keeps face/hair untouched!)
          const bodyGrad = ctx.createLinearGradient(cx - drawW * 0.35, bodyTop, cx + drawW * 0.35, bodyBot);
          bodyGrad.addColorStop(0.0, `${palette[0]}99`);
          bodyGrad.addColorStop(0.32, `${palette[1]}a8`);
          bodyGrad.addColorStop(0.65, `${palette[3]}99`);
          bodyGrad.addColorStop(1.0, `${palette[2]}99`);
          ctx.fillStyle = bodyGrad;
          ctx.fillRect(dx, bodyTop, drawW, bodyBot - bodyTop);

          // Flowing neon wave swirls, tropical petals & gold tribal filigree across body
          for (let row = 0; row < 11; row++) {
            const ry = bodyTop + (row / 10.5) * (bodyBot - bodyTop);
            ctx.strokeStyle = palette[(row + v) % palette.length];
            ctx.lineWidth = row % 2 === 0 ? 7 : 4.5;
            ctx.beginPath();
            for (let sxPos = -drawW * 0.45; sxPos <= drawW * 0.45; sxPos += 10) {
              const waveY = ry + Math.sin(sxPos * 0.065 + row * 1.1 + v * 0.8) * 14;
              if (sxPos === -drawW * 0.45) ctx.moveTo(cx + sxPos, waveY);
              else ctx.lineTo(cx + sxPos, waveY);
            }
            ctx.stroke();

            // Glowing tropical floral / sunburst accents
            const fx = cx + Math.sin(row * 1.9 + v * 1.4) * (drawW * 0.2);
            ctx.fillStyle = palette[(row + 2) % palette.length];
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * Math.PI * 2 + row * 0.4;
              ctx.beginPath();
              ctx.ellipse(fx + Math.cos(pa) * 11, ry + Math.sin(pa) * 11, 8, 4.5, pa, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(fx, ry, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else {
        ctx.drawImage(tmp, 0, 0, W, 690);
      }

      drawNameplate(ctx);
      textures[v].needsUpdate = true;
    }
  };
  img.src = photoUrl;

  return textures;
}

/**
 * Renders the main Cyrillic Dialogue Reply Panel for a 3D VR branching conversation.
 */
export function createDialogueBoardTexture(
  speaker: string,
  role: string,
  text: string,
  accentHex: string
) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 380;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 960, 380);

  ctx.fillStyle = 'rgba(7, 12, 22, 0.96)';
  drawRoundedPath(ctx, 10, 10, 940, 360, 22);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Header divider bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(36, 84, 888, 3);

  ctx.fillStyle = accentHex;
  ctx.font = '700 32px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(speaker, 38, 50);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(role, 922, 50);

  // Wrapped Cyrillic reply text
  ctx.fillStyle = '#f8fafc';
  ctx.font = '500 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = wrapCyrillicText(ctx, text, 880);
  lines.slice(0, 5).forEach((ln, idx) => {
    ctx.fillText(ln, 38, 134 + idx * 46);
  });

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

/**
 * Renders a single clickable 3D Dialogue Choice Button.
 */
export function createDialogueChoiceTexture(
  label: string,
  accentHex: string,
  hovered = false,
  isClose = false
) {
  const canvas = document.createElement('canvas');
  canvas.width = 920;
  canvas.height = 108;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 920, 108);

  const borderCol = isClose ? '#64748b' : accentHex;
  ctx.fillStyle = hovered
    ? isClose
      ? 'rgba(51, 65, 85, 0.96)'
      : 'rgba(18, 36, 58, 0.98)'
    : 'rgba(9, 15, 27, 0.93)';

  drawRoundedPath(ctx, 8, 8, 904, 92, 16);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffffff' : borderCol;
  ctx.lineWidth = hovered ? 5 : 3.5;
  ctx.stroke();

  ctx.fillStyle = isClose ? '#cbd5e1' : hovered ? '#ffffff' : '#e2e8f0';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const prefix = isClose ? '✕  ' : '▸  ';
  ctx.fillText(`${prefix}${label}`, 34, 56);

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

/**
 * Renders a botanical garden zone directional wooden/titanium plaque.
 */
export function createZoneSignTexture(title: string, subtitle: string, accentHex: string) {
  const key = `zone_sign_${title}_${subtitle}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1917';
  ctx.fillRect(0, 0, 640, 200);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 624, 184);

  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 28, 584, 5);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 320, 86);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, 320, 144);

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Iconic Star Trek Holodeck matte black chamber tile with luminous golden-yellow gridlines.
 */
export function getHolodeckGridTexture(repeatX = 12, repeatY = 12) {
  const key = `holodeck_grid_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte panel bevel sheen
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0.035)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Secondary faint sub-grid lines
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const p = i * 128;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  // Primary bright golden-yellow Star Trek Holodeck border lines with subtle glow
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.strokeRect(3, 3, 506, 506);
  ctx.shadowBlur = 0;

  // Small intersection diamond markers
  ctx.fillStyle = '#fef08a';
  [
    [0, 0],
    [512, 0],
    [0, 512],
    [512, 512],
    [256, 256],
  ].forEach(([cx, cy]) => {
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
  });

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Medieval ashlar stone block texture for Castle walls, towers, arches, and bridges.
 */
export function getCastleStoneTexture(repeatX = 4, repeatY = 4) {
  const key = `castle_stone_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 64;
    for (let c = -1; c < 5; c++) {
      const x = c * 128 + offset;
      const shade = 92 + Math.floor(rand() * 36);
      const warm = Math.floor(rand() * 14);
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.7)}, ${shade - 4})`;
      ctx.fillRect(x + 3, y + 3, 122, rowH - 6);

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, 118, rowH - 10);
    }
  }

  // Subtle stone weathering specks
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.12)' : 'rgba(241,245,249,0.08)';
    ctx.fillRect(rand() * 512, rand() * 512, 3, 3);
  }

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Warm golden tropical beach sand texture with subtle wind/wave ripples.
 */
export function getBeachSandTexture(repeatX = 16, repeatY = 16) {
  const key = `beach_sand_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7d09c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sun-baked sand ripples
  for (let y = 0; y < 512; y += 16) {
    ctx.strokeStyle = y % 32 === 0 ? 'rgba(255, 250, 232, 0.24)' : 'rgba(180, 146, 86, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const wy = y + Math.sin((x / 512) * Math.PI * 4 + y * 0.08) * 3.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  let seed = 6217;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const pick = rand();
    ctx.fillStyle =
      pick < 0.35
        ? 'rgba(255, 251, 235, 0.28)'
        : pick < 0.75
          ? 'rgba(180, 142, 82, 0.2)'
          : 'rgba(244, 212, 152, 0.24)';
    ctx.fillRect(rand() * 512, rand() * 512, 2.2, 2.2);
  }

  const tex = finalizeTexture(canvas, { repeatX, repeatY, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Panoramic equirectangular sky dome texture for Holodeck Simulation Worlds.
 */
export function getFantasySkyTexture(
  mode: 'castle' | 'forest' | 'cavern' | 'beach' | 'beach-sunset' | 'beach-bodyart'
) {
  const key = `fantasy_sky_${mode}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (mode === 'beach') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#0284c7');
    grad.addColorStop(0.28, '#38bdf8');
    grad.addColorStop(0.5, '#bae6fd');
    grad.addColorStop(0.62, '#e0f2fe');
    grad.addColorStop(0.67, '#06b6d4');
    grad.addColorStop(0.84, '#0891b2');
    grad.addColorStop(1.0, '#0e7490');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Radiant tropical midday sun over the turquoise ocean
    const sunGrad = ctx.createRadialGradient(512, 165, 10, 512, 165, 130);
    sunGrad.addColorStop(0, 'rgba(255, 255, 245, 1)');
    sunGrad.addColorStop(0.28, 'rgba(254, 249, 195, 0.85)');
    sunGrad.addColorStop(0.6, 'rgba(254, 240, 138, 0.32)');
    sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(360, 25, 304, 280);

    // Bright fluffy tropical cumulus clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 28; i++) {
      const cx = (i * 89 + 40) % 1024;
      const cy = 105 + (i % 5) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56 + (i % 3) * 22, 15 + (i % 2) * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant lush tropical island silhouettes on horizon
    ctx.fillStyle = '#0d9488';
    const islands = [
      { x: 180, w: 120, h: 24 },
      { x: 760, w: 145, h: 30 },
    ];
    islands.forEach((isl) => {
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.w / 2, 336);
      ctx.quadraticCurveTo(isl.x, 336 - isl.h * 2, isl.x + isl.w / 2, 336);
      ctx.closePath();
      ctx.fill();
    });
  } else if (mode === 'beach-sunset') {
    // Golden-Hour Solstice Cove Sky (amber, rose-coral, and warm sunset horizon over turquoise sea)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#1e3a8a');
    grad.addColorStop(0.22, '#6366f1');
    grad.addColorStop(0.42, '#f472b6');
    grad.addColorStop(0.56, '#fb923c');
    grad.addColorStop(0.65, '#fde68a');
    grad.addColorStop(0.7, '#d97706');
    grad.addColorStop(0.84, '#0f766e');
    grad.addColorStop(1.0, '#134e4a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Glowing low golden sunset orb
    const sunGrad = ctx.createRadialGradient(512, 290, 12, 512, 290, 155);
    sunGrad.addColorStop(0, 'rgba(255, 251, 235, 1)');
    sunGrad.addColorStop(0.24, 'rgba(254, 215, 170, 0.92)');
    sunGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.42)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(340, 120, 344, 320);

    // Warm rose-gold sunset cloud bands
    ctx.fillStyle = 'rgba(255, 237, 213, 0.54)';
    for (let i = 0; i < 26; i++) {
      const cx = (i * 93 + 50) % 1024;
      const cy = 128 + (i % 5) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 68 + (i % 3) * 24, 13 + (i % 2) * 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silhouette of distant tropical volcanic islets
    ctx.fillStyle = '#4c1d95';
    [
      { x: 220, w: 145, h: 28 },
      { x: 800, w: 160, h: 34 },
    ].forEach((isl) => {
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.w / 2, 336);
      ctx.quadraticCurveTo(isl.x, 336 - isl.h * 2, isl.x + isl.w / 2, 336);
      ctx.closePath();
      ctx.fill();
    });
  } else if (mode === 'beach-bodyart') {
    // Vibrant Tropical Festival Dusk Sky (violet, electric magenta, aurora cyan & twinkling stars)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#0f0724');
    grad.addColorStop(0.24, '#2e1065');
    grad.addColorStop(0.46, '#831843');
    grad.addColorStop(0.6, '#db2777');
    grad.addColorStop(0.68, '#06b6d4');
    grad.addColorStop(0.84, '#0e7490');
    grad.addColorStop(1.0, '#164e63');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Twinkling twilight tropical stars in upper canopy
    for (let i = 0; i < 140; i++) {
      const sx = (i * 173 + 29) % 1024;
      const sy = (i * 67 + 15) % 210;
      const r = i % 5 === 0 ? 2.1 : 1.1;
      ctx.fillStyle = i % 3 === 0 ? '#67e8f9' : i % 3 === 1 ? '#f9a8d4' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neon magenta-coral dusk glow at horizon
    const glow = ctx.createRadialGradient(512, 310, 10, 512, 310, 210);
    glow.addColorStop(0, 'rgba(244, 114, 182, 0.85)');
    glow.addColorStop(0.45, 'rgba(168, 85, 247, 0.36)');
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(280, 90, 464, 340);

    // Silhouetted distant festival islands
    ctx.fillStyle = '#1e1b4b';
    [
      { x: 190, w: 135, h: 28 },
      { x: 790, w: 150, h: 32 },
    ].forEach((isl) => {
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.w / 2, 336);
      ctx.quadraticCurveTo(isl.x, 336 - isl.h * 2, isl.x + isl.w / 2, 336);
      ctx.closePath();
      ctx.fill();
    });
  } else if (mode === 'castle') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#1d4ed8');
    grad.addColorStop(0.32, '#3b82f6');
    grad.addColorStop(0.55, '#93c5fd');
    grad.addColorStop(0.7, '#fef3c7');
    grad.addColorStop(0.82, '#64748b');
    grad.addColorStop(1.0, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Warm golden sun
    const sunGrad = ctx.createRadialGradient(280, 185, 8, 280, 185, 110);
    sunGrad.addColorStop(0, 'rgba(255, 251, 235, 1)');
    sunGrad.addColorStop(0.3, 'rgba(254, 240, 138, 0.75)');
    sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(140, 60, 280, 260);

    // Soft sunlit clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    for (let i = 0; i < 24; i++) {
      const cx = (i * 97 + 60) % 1024;
      const cy = 120 + (i % 5) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62 + (i % 3) * 24, 16 + (i % 2) * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant mountain range silhouette near horizon
    ctx.fillStyle = '#47607e';
    ctx.beginPath();
    ctx.moveTo(0, 355);
    for (let x = 0; x <= 1024; x += 32) {
      const peak = Math.abs(Math.sin(x * 0.015) * 44 + Math.cos(x * 0.032) * 22);
      ctx.lineTo(x, 345 - peak);
    }
    ctx.lineTo(1024, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
  } else if (mode === 'forest') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#070b1e');
    grad.addColorStop(0.28, '#132445');
    grad.addColorStop(0.55, '#134e4a');
    grad.addColorStop(0.74, '#0f2d2e');
    grad.addColorStop(1.0, '#071417');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Enchanted emerald-violet aurora ribbons
    for (let b = 0; b < 3; b++) {
      const aGrad = ctx.createLinearGradient(0, 80 + b * 40, 1024, 160 + b * 40);
      aGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      aGrad.addColorStop(0.3, b % 2 === 0 ? 'rgba(52, 211, 153, 0.25)' : 'rgba(192, 132, 252, 0.24)');
      aGrad.addColorStop(0.7, b % 2 === 0 ? 'rgba(45, 212, 191, 0.28)' : 'rgba(129, 140, 248, 0.22)');
      aGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.strokeStyle = aGrad;
      ctx.lineWidth = 36;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 32) {
        const y = 120 + b * 36 + Math.sin(x * 0.012 + b * 1.8) * 28;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Luminous full moon
    const moonGrad = ctx.createRadialGradient(710, 145, 12, 710, 145, 86);
    moonGrad.addColorStop(0, 'rgba(236, 254, 255, 0.96)');
    moonGrad.addColorStop(0.35, 'rgba(165, 243, 252, 0.5)');
    moonGrad.addColorStop(1, 'rgba(165, 243, 252, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(610, 45, 200, 200);

    // Twinkling stars
    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 5 === 0 ? '#a7f3d0' : '#f8fafc';
      const r = 0.8 + rand() * 1.8;
      ctx.beginPath();
      ctx.arc(rand() * 1024, rand() * 310, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Volcanic dragon cavern backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#090404');
    grad.addColorStop(0.5, '#1e0b06');
    grad.addColorStop(0.85, '#451206');
    grad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
  }

  const tex = finalizeTexture(canvas, { isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Renders an LCARS / Star Trek inspired clickable Holodeck Computer Program button.
 */
export function createHolodeckButtonTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  active = false,
  hovered = false
) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = active
    ? 'rgba(30, 41, 59, 0.98)'
    : hovered
      ? 'rgba(22, 32, 50, 0.96)'
      : 'rgba(8, 12, 22, 0.94)';
  drawRoundedPath(ctx, 8, 8, 752, 160, 20);
  ctx.fill();

  ctx.strokeStyle = active || hovered ? '#ffffff' : accentHex;
  ctx.lineWidth = active ? 7 : hovered ? 5.5 : 4;
  ctx.stroke();

  // Left LCARS accent bar
  ctx.fillStyle = accentHex;
  drawRoundedPath(ctx, 22, 26, 22, 124, 10);
  ctx.fill();

  ctx.fillStyle = active ? '#fef08a' : '#f8fafc';
  ctx.font = '700 38px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 66, 68);

  ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
  ctx.font = '500 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(active ? '● ACTIVE PROGRAM' : subtitle, 66, 124);

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

/**
 * Renders the Holodeck Computer Terminal Header banner.
 */
export function createHolodeckHeaderTexture(activeTitle: string, accentHex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 768, 200);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 752, 184);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(28, 28, 712, 8);

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 38px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOLODECK COMPUTER · AURORA-9', 384, 78);

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Active Simulation: ${activeTitle}`, 384, 138);

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

/**
 * Renders an ornate fantasy archway signboard for inter-realm portals.
 */
export function createPortalBannerTexture(title: string, subtitle: string, accentHex: string) {
  const key = `portal_banner_${title}_${subtitle}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(10, 12, 22, 0.94)';
  drawRoundedPath(ctx, 10, 10, 748, 200, 22);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, 84);

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, 384, 148);

  const tex = finalizeTexture(canvas, { clamp: true, isColor: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Renders the 3D Context Command Menu header plaque (Quest VR & Desktop).
 */
export function createContextMenuHeaderTexture(
  title: string,
  subtitle: string,
  accentHex: string
) {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 840, 176);

  ctx.fillStyle = 'rgba(7, 13, 26, 0.96)';
  drawRoundedPath(ctx, 8, 8, 824, 160, 22);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(32, 30, 96, 8);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CONTEXT COMMANDS', 146, 35);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 42px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 34, 90);

  ctx.fillStyle = accentHex;
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, 34, 138);

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

/**
 * Renders a single clickable 3D Context Command Menu button.
 */
export function createContextMenuItemTexture(
  label: string,
  sublabel: string,
  accentHex: string,
  hovered = false,
  isClose = false
) {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 840, 128);

  ctx.fillStyle = hovered
    ? isClose
      ? 'rgba(51, 65, 85, 0.96)'
      : 'rgba(18, 38, 64, 0.98)'
    : 'rgba(9, 15, 28, 0.94)';
  drawRoundedPath(ctx, 8, 8, 824, 112, 18);
  ctx.fill();

  ctx.strokeStyle = hovered ? '#ffffff' : isClose ? '#64748b' : accentHex;
  ctx.lineWidth = hovered ? 5.5 : 3.5;
  ctx.stroke();

  if (!isClose) {
    ctx.fillStyle = accentHex;
    drawRoundedPath(ctx, 22, 24, 14, 80, 6);
    ctx.fill();
  }

  ctx.fillStyle = isClose ? '#cbd5e1' : hovered ? '#ffffff' : '#f1f5f9';
  ctx.font = '700 32px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(isClose ? `✕  ${label}` : label, isClose ? 40 : 54, sublabel ? 48 : 66);

  if (sublabel) {
    ctx.fillStyle = hovered ? '#e2e8f0' : '#94a3b8';
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(sublabel, 54, 88);
  }

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}

export interface CrewLocatorRow {
  name: string;
  role: string;
  accent: string;
  location: string;
  status: string;
  modeTag: string;
}

/**
 * Renders a crisp, high-legibility 3D VR Holographic Crew Locator Board listing all 6 ship crew members.
 */
export function createCrewLocatorBoardTexture(rows: CrewLocatorRow[]) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 768);

  // Outer translucent dark glass panel
  ctx.fillStyle = 'rgba(6, 12, 24, 0.96)';
  drawRoundedPath(ctx, 10, 10, 1004, 748, 28);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Header bar
  ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
  drawRoundedPath(ctx, 22, 22, 980, 96, 18);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(44, 48, 12, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('AURORA-9  ·  LIVE CREW LOCATOR', 74, 62);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Real-time shipboard transponder positions across all 9 compartments', 74, 96);

  // 6 Crew Member Rows
  const startY = 136;
  const rowH = 96;
  const gap = 8;

  rows.slice(0, 6).forEach((row, idx) => {
    const y = startY + idx * (rowH + gap);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    drawRoundedPath(ctx, 28, y, 968, rowH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left crew accent indicator bar
    ctx.fillStyle = row.accent;
    drawRoundedPath(ctx, 40, y + 14, 10, rowH - 28, 5);
    ctx.fill();

    // Name & Role
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.name, 68, y + 34);

    const nameW = ctx.measureText(row.name).width;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`·  ${row.role}`, 78 + nameW, y + 35);

    // Live activity / social status
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
    const clippedStatus = row.status.length > 56 ? `${row.status.slice(0, 55)}…` : row.status;
    ctx.fillText(clippedStatus, 68, y + 70);

    // Right Compartment Badge
    const badgeW = 224;
    const badgeX = 976 - badgeW;
    ctx.fillStyle = 'rgba(8, 15, 30, 0.96)';
    drawRoundedPath(ctx, badgeX, y + 16, badgeW, 64, 12);
    ctx.fill();
    ctx.strokeStyle = row.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 23px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(row.location.toUpperCase(), badgeX + badgeW / 2, y + 39);

    ctx.fillStyle = row.accent;
    ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(row.modeTag.toUpperCase(), badgeX + badgeW / 2, y + 64);
  });

  return finalizeTexture(canvas, { clamp: true, isColor: true });
}
