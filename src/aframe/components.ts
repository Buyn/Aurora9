import {
  HOLODECK_PROGRAMS,
  ROOMS,
  getActiveHolodeckProgram,
  getHydroponicsHeight,
  getRoomFloorHeight,
  isFantasyProgram,
  isPointInWater,
  isPointWalkable,
  isTropicalProgram,
  type RoomId,
} from '../ship/rooms';
import { shipTelemetry, type TelemetryChannel } from '../ship/telemetry';
import { CREW_PROFILES, type DialogueChoice } from '../ship/dialogues';
import { crewSim } from '../ship/crewSim';
import { shipAudio } from './audio';
import {
  createContextMenuHeaderTexture,
  createContextMenuItemTexture,
  createCrewLocatorBoardTexture,
  createDialogueBoardTexture,
  createDialogueChoiceTexture,
  createDoorSignTexture,
  createDirectionalCrewTextures,
  createPlanetRingTexture,
  createSpeechBubbleTexture,
  createZoneSignTexture,
  drawLiveTelemetryScreen,
  getCastleStoneTexture,
  getDeckFloorTexture,
  getFantasySkyTexture,
  getGasGiantTexture,
  getGrassTexture,
  getHazardStripeTexture,
  getHolodeckGridTexture,
  getHullPanelTexture,
  getSpaceSkyTexture,
  getWarmWoodDeckTexture,
} from './textures';
import { registerHolodeckAFrameComponents } from './holodeckComponents';

let registered = false;

const MAX_DOOR_DISTANCE = 2.75; // meters — user must teleport near the bulkhead door to open it

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createCabinEnvironmentTexture(THREE: any, renderer: any) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1220);

  const lightMatCool = new THREE.MeshBasicMaterial({ color: 0xbfe8ff });
  const lightMatWarm = new THREE.MeshBasicMaterial({ color: 0xffd7a1 });
  const wallMat = new THREE.MeshBasicMaterial({ color: 0x1c2a40, side: THREE.BackSide });

  const box = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 16), wallMat);
  envScene.add(box);

  for (let z = -5; z <= 5; z += 5) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.7), lightMatCool);
    strip.position.set(0, 4.8, z);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }

  const warmPanelLeft = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), lightMatWarm);
  warmPanelLeft.position.set(-7.6, 1.5, 0);
  warmPanelLeft.rotation.y = Math.PI / 2;
  envScene.add(warmPanelLeft);

  const coolPanelRight = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), lightMatCool);
  coolPanelRight.position.set(7.6, 2.0, 0);
  coolPanelRight.rotation.y = -Math.PI / 2;
  envScene.add(coolPanelRight);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

function createProximityWarningTexture(THREE: any) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181008';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 752, 176);

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 40px "Chakra Petch", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MOVE CLOSER TO AIRLOCK', 384, 74);

  ctx.fillStyle = '#fdba74';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Teleport near the entrance to open the door', 384, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function registerShipAFrameComponents() {
  if (registered || typeof window === 'undefined' || !window.AFRAME) return;
  registered = true;
  shipTelemetry.start();
  registerHolodeckAFrameComponents();

  const AFRAME = window.AFRAME;
  const THREE = AFRAME.THREE;
  // Live registry of all active teleport pads in the currently mounted room (used for magnetic cursor snapping)
  const activeTeleportPads = new Set<any>();
  // Live hovered NPC tracking for Context Command Menu (updated by both Quest VR laser pointers & Desktop mouse cursor)
  let hoveredNpcId: string | null = null;
  let hoveredNpcEl: any = null;
  let lastContextToggleAt = 0;
  const triggerContextMenuToggle = () => {
    const now = performance.now();
    if (now - lastContextToggleAt < 240) return;
    lastContextToggleAt = now;
    window.dispatchEvent(new CustomEvent('ship-toggle-context-menu'));
  };

  // 1. Studio PBR Environment & Renderer calibration (also supports live fog switching on room swap)
  AFRAME.registerComponent('ship-environment', {
    schema: {
      fogColor: { type: 'color', default: '#070c16' },
      fogDensity: { type: 'number', default: 0.024 },
      exposure: { type: 'number', default: 1.15 },
    },
    init: function () {
      this.initializedRenderer = false;
      const setup = () => {
        const sceneEl = this.el;
        const renderer = sceneEl.renderer;
        const scene = sceneEl.object3D;
        if (!renderer || !scene) return;

        if (!this.initializedRenderer) {
          this.initializedRenderer = true;
          const isSoftware = detectSoftwareGl();
          renderer.outputColorSpace = THREE.SRGBColorSpace;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = this.data.exposure;
          renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));

          try {
            scene.environment = createCabinEnvironmentTexture(THREE, renderer);
          } catch {
            // Graceful fallback
          }
        }
        this.applyFog();
      };

      if (this.el.hasLoaded) {
        setup();
      } else {
        this.el.addEventListener('renderstart', setup, { once: true });
      }
    },
    update: function () {
      this.applyFog();
    },
    applyFog: function () {
      const scene = this.el.object3D;
      if (!scene) return;
      if (this.data.fogDensity > 0) {
        scene.fog = new THREE.FogExp2(new THREE.Color(this.data.fogColor), this.data.fogDensity);
      } else {
        scene.fog = null;
      }
    },
  });

  // 2. 3D In-VR Fade Sphere (renders smoothly inside Oculus Quest headset without exiting VR)
  AFRAME.registerComponent('vr-fader', {
    init: function () {
      const geo = new THREE.SphereGeometry(0.32, 16, 12);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x04070f,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 9999;
      mesh.frustumCulled = false;
      mesh.visible = false;

      this.el.setObject3D('mesh', mesh);
      this.mat = mat;
      this.mesh = mesh;
      this.currentOpacity = 0;
      this.targetOpacity = 0;
      this.fadeSpeed = 6.5;

      this.onFadeEvent = (e: Event) => {
        const detail = (e as CustomEvent).detail || {};
        if (typeof detail.opacity === 'number') {
          this.targetOpacity = detail.opacity;
          this.fadeSpeed = detail.speed || 6.5;
        }
      };

      window.addEventListener('ship-vr-fade', this.onFadeEvent);
    },
    tick: function (_t: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      if (Math.abs(this.currentOpacity - this.targetOpacity) > 0.004) {
        this.currentOpacity = THREE.MathUtils.damp(
          this.currentOpacity,
          this.targetOpacity,
          this.fadeSpeed,
          dt
        );
      } else {
        this.currentOpacity = this.targetOpacity;
      }
      this.mat.opacity = this.currentOpacity;
      this.mesh.visible = this.currentOpacity > 0.008;
    },
    remove: function () {
      window.removeEventListener('ship-vr-fade', this.onFadeEvent);
    },
  });

  // 3. Procedural PBR Material helper
  AFRAME.registerComponent('procedural-material', {
    schema: {
      kind: { type: 'string', default: 'hull-dark' },
      accent: { type: 'color', default: '#38bdf8' },
      repeatX: { type: 'number', default: 4 },
      repeatY: { type: 'number', default: 2 },
      metalness: { type: 'number', default: 0.55 },
      roughness: { type: 'number', default: 0.45 },
      side: { type: 'string', default: 'front' },
      emissive: { type: 'color', default: '#000000' },
      emissiveIntensity: { type: 'number', default: 0 },
    },
    init: function () {
      const apply = () => {
        const mesh = this.el.getObject3D('mesh');
        if (!mesh) return;
        const { kind, accent, repeatX, repeatY, metalness, roughness, side, emissive, emissiveIntensity } = this.data;

        let map = null;
        let isUnlit = false;
        let transparent = false;

        if (kind === 'hull-dark') map = getHullPanelTexture('dark', repeatX, repeatY);
        else if (kind === 'hull-light') map = getHullPanelTexture('light', repeatX, repeatY);
        else if (kind === 'hull-industrial') map = getHullPanelTexture('industrial', repeatX, repeatY);
        else if (kind === 'deck') map = getDeckFloorTexture(accent, repeatX, repeatY);
        else if (kind === 'grass') map = getGrassTexture(repeatX, repeatY);
        else if (kind === 'warm-wood') map = getWarmWoodDeckTexture(repeatX, repeatY);
        else if (kind === 'holodeck-grid') map = getHolodeckGridTexture(repeatX, repeatY);
        else if (kind === 'castle-stone') map = getCastleStoneTexture(repeatX, repeatY);
        else if (kind === 'hazard') map = getHazardStripeTexture(repeatX);
        else if (kind === 'sky-nebula') {
          map = getSpaceSkyTexture('nebula');
          isUnlit = true;
        } else if (kind === 'sky-amber') {
          map = getSpaceSkyTexture('amber');
          isUnlit = true;
        } else if (kind === 'sky-deep') {
          map = getSpaceSkyTexture('deep');
          isUnlit = true;
        } else if (kind === 'sky-castle') {
          map = getFantasySkyTexture('castle');
          isUnlit = true;
        } else if (kind === 'sky-forest') {
          map = getFantasySkyTexture('forest');
          isUnlit = true;
        } else if (kind === 'sky-cavern') {
          map = getFantasySkyTexture('cavern');
          isUnlit = true;
        } else if (kind === 'sky-beach') {
          map = getFantasySkyTexture('beach');
          isUnlit = true;
        } else if (kind === 'sky-beach-sunset') {
          map = getFantasySkyTexture('beach-sunset');
          isUnlit = true;
        } else if (kind === 'sky-beach-bodyart') {
          map = getFantasySkyTexture('beach-bodyart');
          isUnlit = true;
        } else if (kind === 'gas-giant') {
          map = getGasGiantTexture();
        } else if (kind === 'planet-ring') {
          map = createPlanetRingTexture();
          isUnlit = true;
          transparent = true;
        }

        const threeSide =
          side === 'back' ? THREE.BackSide : side === 'double' ? THREE.DoubleSide : THREE.FrontSide;

        const mat = isUnlit
          ? new THREE.MeshBasicMaterial({
              map,
              side: threeSide,
              transparent,
              depthWrite: !transparent,
              fog: false,
            })
          : new THREE.MeshStandardMaterial({
              map,
              metalness,
              roughness,
              side: threeSide,
              emissive: new THREE.Color(emissive),
              emissiveIntensity,
            });

        mesh.material = mat;
      };

      if (this.el.getObject3D('mesh')) {
        apply();
      } else {
        this.el.addEventListener('object3dset', apply, { once: true });
      }
    },
  });

  // 4. Oculus Quest Parabolic Arc Free Teleportation + Magnetic Teleport Pad Snapping + Desktop Free/Seated Teleport
  AFRAME.registerComponent('quest-teleport', {
    schema: {
      roomId: { type: 'string', default: 'bridge' },
    },
    init: function () {
      this.activeHand = null as null | 'left' | 'right';
      this.leftAxes = [0, 0];
      this.rightAxes = [0, 0];
      this.snapReady = true;
      this.arcValid = false;
      this.arcLanding = new THREE.Vector3();
      this.snappedPad = null as any;
      this.directHoveredPad = null as any;
      this.lockedPadVisual = null as any;
      this.blinkTimer = 0;

      // Pre-allocated vectors (zero GC in tick)
      this._origin = new THREE.Vector3();
      this._dir = new THREE.Vector3();
      this._quat = new THREE.Quaternion();
      this._pt = new THREE.Vector3();
      this._camLocalPos = new THREE.Vector3();
      this._playerPos = new THREE.Vector3();
      this._padPos = new THREE.Vector3();
      this._snappedPos = new THREE.Vector3();
      this._arcSamples = Array.from({ length: 32 }, () => new THREE.Vector3());

      // Build 3D Subtle-Arc (10% Curve) + Floor Target Reticle in world space (attached to scene)
      const ARC_STEPS = 32;
      this.arcSteps = ARC_STEPS;
      const arcPositions = new Float32Array(ARC_STEPS * 3);
      const arcGeo = new THREE.BufferGeometry();
      arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
      this.arcMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
      });
      this.arcLine = new THREE.Line(arcGeo, this.arcMat);
      this.arcLine.frustumCulled = false;
      this.arcLine.visible = false;

      // Landing Ring Reticle on Floor / Snapped Pad
      const reticleGroup = new THREE.Group();
      this.reticleMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const outer = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 32), this.reticleMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.03;
      reticleGroup.add(outer);

      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 20),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.032;
      reticleGroup.add(inner);

      this.beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.28, 0.55, 20, 1, true),
        this.beamMat
      );
      beam.position.y = 0.3;
      reticleGroup.add(beam);
      reticleGroup.visible = false;
      this.reticleGroup = reticleGroup;

      const mountVisuals = () => {
        const sceneObj = this.el.sceneEl?.object3D;
        if (sceneObj) {
          sceneObj.add(this.arcLine);
          sceneObj.add(this.reticleGroup);
        }
      };
      if (this.el.sceneEl?.hasLoaded) mountVisuals();
      else this.el.sceneEl?.addEventListener('loaded', mountVisuals, { once: true });

      // Update magnet-lock visual state across active teleport pads
      this.setLockedPadVisual = (nextPad: any | null) => {
        if (this.lockedPadVisual === nextPad) return;
        if (this.lockedPadVisual && typeof this.lockedPadVisual.setMagnetLocked === 'function') {
          this.lockedPadVisual.setMagnetLocked(false);
        }
        this.lockedPadVisual = nextPad;
        if (nextPad && typeof nextPad.setMagnetLocked === 'function') {
          nextPad.setMagnetLocked(true);
          shipAudio.playSnapTick(Boolean(nextPad.data?.seat));
        }
      };

      // Helper to read current player horizontal world position (headset or rig)
      this.getPlayerWorldPos = (out: any) => {
        const cam = this.el.sceneEl?.camera;
        if (cam) {
          cam.getWorldPosition(out);
        } else {
          this.el.object3D.getWorldPosition(out);
        }
        return out;
      };

      // Distance-scaled snap radius: never traps the pad you are already on (< 1.15m),
      // stays light up close, and grows more helpful the farther away the target pad is.
      this.getEffectiveSnapRadius = (pad: any, playerPos: any, padPos: any) => {
        const playerDist = Math.hypot(padPos.x - playerPos.x, padPos.z - playerPos.z);
        if (playerDist < 1.15) return 0; // Do not stick to the spot the player is already standing/sitting on
        const baseSnapR = pad.data?.snapRadius ?? 1.15;
        const distScale = THREE.MathUtils.clamp(0.24 + ((playerDist - 1.15) / 5.5) * 1.06, 0.24, 1.35);
        return baseSnapR * distScale;
      };

      // Find nearest magnetic teleport pad to a ground/cursor point (2D horizontal proximity, distance-scaled)
      this.findMagneticPadNearPoint = (x: number, z: number) => {
        this.getPlayerWorldPos(this._playerPos);
        let bestPad: any = null;
        let bestDist = Infinity;
        activeTeleportPads.forEach((pad) => {
          if (!pad?.el?.object3D) return;
          pad.getWorldPos(this._padPos);
          const snapR = this.getEffectiveSnapRadius(pad, this._playerPos, this._padPos);
          if (snapR <= 0) return;
          const dist = Math.hypot(x - this._padPos.x, z - this._padPos.z);
          if (dist <= snapR && dist < bestDist) {
            bestDist = dist;
            bestPad = pad;
          }
        });
        return bestPad;
      };

      // Find nearest magnetic teleport pad in VR (checks landing & 3D arc proximity, distance-scaled & ignores current pad)
      this.findMagneticPadForArc = (landX: number, landZ: number, sampleCount: number) => {
        this.getPlayerWorldPos(this._playerPos);
        let bestPad: any = null;
        let bestScore = Infinity;
        activeTeleportPads.forEach((pad) => {
          if (!pad?.el?.object3D) return;
          pad.getWorldPos(this._padPos);
          const snapR = this.getEffectiveSnapRadius(pad, this._playerPos, this._padPos);
          if (snapR <= 0) return;

          const landDist = Math.hypot(landX - this._padPos.x, landZ - this._padPos.z);
          let minArcDist = Infinity;
          // Skip initial beam segment near hand so close pads never steal distant aim
          const startIdx = Math.min(7, sampleCount - 1);
          for (let i = startIdx; i < sampleCount; i++) {
            const d3 = this._arcSamples[i].distanceTo(this._padPos);
            if (d3 < minArcDist) minArcDist = d3;
          }

          // Seat pads slightly above floor benefit from 3D beam proximity
          const score = Math.min(landDist, minArcDist * 1.12);
          if (score <= snapR && score < bestScore) {
            bestScore = score;
            bestPad = pad;
          }
        });
        return bestPad;
      };

      // Instant comfort-blink teleport helper with exact 3D terrain elevation + seated posture support
      this.executeTeleport = (targetX: number, targetZ: number, snappedPad: any = null) => {
        const currentRoom = this.data.roomId as RoomId;
        let destX = targetX;
        let destZ = targetZ;
        let seatOffsetY = 0;
        let targetFaceYaw: number | null = null;

        if (snappedPad && snappedPad.el?.object3D) {
          snappedPad.getWorldPos(this._snappedPos);
          destX = this._snappedPos.x;
          destZ = this._snappedPos.z;
          if (snappedPad.data?.seat) {
            seatOffsetY = snappedPad.data.seatOffsetY ?? -0.35;
            if (snappedPad.data.useFaceYaw) {
              targetFaceYaw = snappedPad.getWorldFaceYaw();
            }
          }
        } else if (!isPointWalkable(currentRoom, destX, destZ)) {
          return;
        }

        const floorY = getRoomFloorHeight(currentRoom, destX, destZ);
        const targetY = floorY + seatOffsetY;
        const rig = this.el.object3D;
        const camEl = this.el.querySelector('[camera]');

        // Crisp 120ms comfort blink so Quest VR feels super comfortable
        window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 0.65, speed: 24 } }));
        window.setTimeout(() => {
          if (targetFaceYaw !== null) {
            const isVr = Boolean(this.el.sceneEl?.is('vr-mode'));
            const lookCtrl = camEl?.components?.['look-controls'];
            const camLocalYaw = isVr
              ? (camEl?.object3D?.rotation?.y || 0)
              : (lookCtrl?.yawObject?.rotation?.y || 0);
            rig.rotation.y = targetFaceYaw - camLocalYaw;
          }

          // Account for user's physical HMD offset inside VR playspace (after any seated yaw alignment)
          let offsetX = 0;
          let offsetZ = 0;
          if (camEl && camEl.object3D && this.el.sceneEl?.is('vr-mode')) {
            this._camLocalPos.copy(camEl.object3D.position);
            this._camLocalPos.y = 0;
            this._camLocalPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), rig.rotation.y);
            offsetX = this._camLocalPos.x;
            offsetZ = this._camLocalPos.z;
          }

          rig.position.set(destX - offsetX, targetY, destZ - offsetZ);
          window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 0, speed: 14 } }));
        }, 65);

        shipAudio.unlockIfEnabled();
        if (!snappedPad?.data?.seat && isPointInWater(currentRoom, destX, destZ)) {
          shipAudio.playWaterSplash();
        } else {
          shipAudio.playChime(snappedPad?.data?.seat ? 480 : 410, snappedPad?.data?.seat ? 700 : 620);
        }
        window.dispatchEvent(
          new CustomEvent('ship-player-teleported', {
            detail: { roomId: currentRoom, x: destX, z: destZ },
          })
        );
      };

      // Listen for floor click / teleport pad events (with magnetic snap on floor clicks!)
      this.onTeleportEvent = (e: Event) => {
        const detail = (e as CustomEvent).detail;
        if (!detail) return;
        if (detail.pad) {
          this.executeTeleport(detail.x ?? 0, detail.z ?? 0, detail.pad);
          return;
        }
        if (typeof detail.x === 'number' && typeof detail.z === 'number') {
          const snapped = detail.allowSnap ? this.findMagneticPadNearPoint(detail.x, detail.z) : null;
          this.executeTeleport(detail.x, detail.z, snapped);
        }
      };

      // Desktop comfort snap-turn only (Q / E or Left / Right arrows — no continuous walking!)
      this.onKeyDown = (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        const rig = this.el.object3D;
        if (e.code === 'KeyQ' || e.code === 'ArrowLeft') {
          rig.rotation.y += THREE.MathUtils.degToRad(30);
        } else if (e.code === 'KeyE' || e.code === 'ArrowRight') {
          rig.rotation.y -= THREE.MathUtils.degToRad(30);
        }
      };

      // Direct hover on a teleport-pad (Desktop & VR laser pointer — ignores pad player is already occupying)
      this.onPadHover = (e: Event) => {
        if (this.activeHand) return;
        const detail = (e as CustomEvent).detail;
        if (detail && detail.visible && detail.pad?.el?.object3D) {
          detail.pad.getWorldPos(this._snappedPos);
          this.getPlayerWorldPos(this._playerPos);
          const playerDist = Math.hypot(
            this._snappedPos.x - this._playerPos.x,
            this._snappedPos.z - this._playerPos.z
          );
          if (playerDist < 0.85) return; // Don't grab cursor onto the pad right beneath you
          this.directHoveredPad = detail.pad;
          const isSeat = Boolean(detail.pad.data?.seat);
          const lockHex = isSeat ? 0xfde047 : 0x67e8f9;
          this.reticleGroup.position.set(this._snappedPos.x, this._snappedPos.y + 0.025, this._snappedPos.z);
          this.reticleGroup.scale.setScalar(isSeat ? 0.88 : 1.12);
          this.reticleMat.color.setHex(lockHex);
          this.beamMat.color.setHex(lockHex);
          this.reticleGroup.visible = true;
          this.setLockedPadVisual(detail.pad);
        } else if (detail && detail.pad === this.directHoveredPad) {
          this.directHoveredPad = null;
          this.setLockedPadVisual(null);
          this.reticleGroup.visible = false;
        }
      };

      // Floor hover preview for Desktop mouse users (with instant magnetic snapping onto nearby teleport pads!)
      this.onFloorHover = (e: Event) => {
        if (this.activeHand || this.directHoveredPad) return;
        const detail = (e as CustomEvent).detail;
        if (!detail || !detail.visible) {
          this.reticleGroup.visible = false;
          this.setLockedPadVisual(null);
          return;
        }
        const roomId = this.data.roomId as RoomId;
        const snapped = this.findMagneticPadNearPoint(detail.x, detail.z);
        if (snapped) {
          snapped.getWorldPos(this._snappedPos);
          const isSeat = Boolean(snapped.data?.seat);
          const lockHex = isSeat ? 0xfde047 : 0x67e8f9;
          this.reticleGroup.position.set(this._snappedPos.x, this._snappedPos.y + 0.025, this._snappedPos.z);
          this.reticleGroup.scale.setScalar(isSeat ? 0.88 : 1.12);
          this.reticleMat.color.setHex(lockHex);
          this.beamMat.color.setHex(lockHex);
          this.reticleGroup.visible = true;
          this.setLockedPadVisual(snapped);
          return;
        }

        this.setLockedPadVisual(null);
        const valid = isPointWalkable(roomId, detail.x, detail.z);
        const groundY = getRoomFloorHeight(roomId, detail.x, detail.z);
        const colorHex = valid ? 0x38bdf8 : 0xf97316;
        this.reticleGroup.position.set(detail.x, groundY + 0.02, detail.z);
        this.reticleGroup.scale.setScalar(1.0);
        this.reticleMat.color.setHex(colorHex);
        this.beamMat.color.setHex(colorHex);
        this.reticleGroup.visible = true;
      };

      window.addEventListener('ship-teleport', this.onTeleportEvent);
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('ship-floor-hover', this.onFloorHover);
      window.addEventListener('ship-pad-hover', this.onPadHover);

      // Attach Oculus Quest Touch thumbstick & Context Command buttons (Y on Left, B on Right)
      this.attachControllers = () => {
        const left = this.el.querySelector('#leftHand');
        const right = this.el.querySelector('#rightHand');

        if (left) {
          left.addEventListener('thumbstickmoved', (evt: any) => {
            this.leftAxes[0] = evt.detail.x || 0;
            this.leftAxes[1] = evt.detail.y || 0;
            this.handleStickTeleportState('left', this.leftAxes[1]);
          });
          left.addEventListener('ybuttondown', () => triggerContextMenuToggle());
        }
        if (right) {
          right.addEventListener('thumbstickmoved', (evt: any) => {
            this.rightAxes[0] = evt.detail.x || 0;
            this.rightAxes[1] = evt.detail.y || 0;
            this.handleStickTeleportState('right', this.rightAxes[1]);
          });
          right.addEventListener('bbuttondown', () => triggerContextMenuToggle());
        }
      };

      this.handleStickTeleportState = (hand: 'left' | 'right', axisY: number) => {
        // Push thumbstick forward (negative Y on Quest Touch) to aim parabolic teleport arc
        if (axisY < -0.45) {
          if (!this.activeHand) {
            this.activeHand = hand;
          }
        } else if (this.activeHand === hand && axisY > -0.25) {
          // Released thumbstick → execute teleport directly to snapped pad or aimed floor point!
          if (this.arcValid) {
            this.executeTeleport(this.arcLanding.x, this.arcLanding.z, this.snappedPad);
          }
          this.activeHand = null;
          this.snappedPad = null;
          this.setLockedPadVisual(null);
          this.arcLine.visible = false;
          this.reticleGroup.visible = false;
        }
      };

      setTimeout(this.attachControllers, 160);
    },
    update: function () {
      // Clear any stale snapped pad reference when switching rooms
      this.snappedPad = null;
      this.directHoveredPad = null;
      this.setLockedPadVisual?.(null);
      if (this.reticleGroup) this.reticleGroup.visible = false;
    },
    remove: function () {
      window.removeEventListener('ship-teleport', this.onTeleportEvent);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('ship-floor-hover', this.onFloorHover);
      window.removeEventListener('ship-pad-hover', this.onPadHover);
      const sceneObj = this.el.sceneEl?.object3D;
      if (sceneObj) {
        sceneObj.remove(this.arcLine);
        sceneObj.remove(this.reticleGroup);
      }
    },
    tick: function () {
      const rig = this.el.object3D;

      // Right thumbstick horizontal snap-turn (30 degrees) when not aiming teleport
      const rx = this.rightAxes[0];
      const ry = this.rightAxes[1];
      if (Math.abs(ry) < 0.35) {
        if (Math.abs(rx) > 0.65 && this.snapReady) {
          rig.rotation.y -= Math.sign(rx) * THREE.MathUtils.degToRad(30);
          this.snapReady = false;
        } else if (Math.abs(rx) < 0.25) {
          this.snapReady = true;
        }
      }

      // Compute & draw live Quest parabolic teleport arc aligned to the laser pointer (+10° launch pitch)
      if (this.activeHand) {
        const handEl = this.el.querySelector(this.activeHand === 'left' ? '#leftHand' : '#rightHand');
        if (!handEl || !handEl.object3D) return;

        // Read the exact world-space origin & direction from laser-controls' raycaster so the arc matches the pointer ray
        const rcRay = handEl.components?.raycaster?.raycaster?.ray;
        if (rcRay) {
          this._origin.copy(rcRay.origin);
          this._dir.copy(rcRay.direction).normalize();
        } else {
          handEl.object3D.getWorldPosition(this._origin);
          handEl.object3D.getWorldQuaternion(this._quat);
          this._dir.set(0, 0, -1).applyQuaternion(this._quat).normalize();
        }

        // Pitch the launch vector upward by exactly 10° relative to the controller's pointer ray
        if (!this._upAxis) this._upAxis = new THREE.Vector3(0, 1, 0);
        if (!this._rightAxis) this._rightAxis = new THREE.Vector3();
        this._rightAxis.crossVectors(this._dir, this._upAxis);
        if (this._rightAxis.lengthSq() > 0.0001) {
          this._rightAxis.normalize();
          this._dir.applyAxisAngle(this._rightAxis, THREE.MathUtils.degToRad(10)).normalize();
        }

        // Start cleanly at the front tip of the controller pointer
        this._origin.addScaledVector(this._dir, 0.045);

        const roomId = this.data.roomId as RoomId;
        // Clean parabolic curve starting at 10° above the pointer ray, terrain-aware up to ~25m
        const speed = 14.0;
        const gravity = -5.4;
        const vx = this._dir.x * speed;
        const vy = this._dir.y * speed;
        const vz = this._dir.z * speed;
        const halfG = 0.5 * gravity;

        // Ray-march along the curve to find exact terrain/deck ground intersection
        const maxT = roomId === 'holodeck' ? 2.65 : 1.85;
        const marchSteps = roomId === 'holodeck' ? 64 : 48;
        let tHit = maxT;
        let prevT = 0;
        for (let s = 1; s <= marchSteps; s++) {
          const t = (s / marchSteps) * maxT;
          const sx = this._origin.x + vx * t;
          const sy = this._origin.y + vy * t + halfG * t * t;
          const sz = this._origin.z + vz * t;
          const groundY = getRoomFloorHeight(roomId, sx, sz);
          if (sy <= groundY) {
            // Binary refine for exact flush landing on hills & sloped terrain
            let lo = prevT;
            let hi = t;
            for (let b = 0; b < 5; b++) {
              const mid = 0.5 * (lo + hi);
              const mx = this._origin.x + vx * mid;
              const my = this._origin.y + vy * mid + halfG * mid * mid;
              const mz = this._origin.z + vz * mid;
              if (my <= getRoomFloorHeight(roomId, mx, mz)) hi = mid;
              else lo = mid;
            }
            tHit = hi;
            break;
          }
          prevT = t;
        }

        // First pass: sample raw gentle 10%-curved beam points
        for (let i = 0; i < this.arcSteps; i++) {
          const frac = i / (this.arcSteps - 1);
          const t = frac * tHit;
          const px = this._origin.x + vx * t;
          const pz = this._origin.z + vz * t;
          const gY = getRoomFloorHeight(roomId, px, pz);
          const py = Math.max(gY + 0.02, this._origin.y + vy * t + halfG * t * t);
          this._arcSamples[i].set(px, py, pz);
        }

        const rawEnd = this._arcSamples[this.arcSteps - 1];
        const snapped = this.findMagneticPadForArc(rawEnd.x, rawEnd.z, this.arcSteps);
        this.snappedPad = snapped;
        this.setLockedPadVisual(snapped);

        const posAttr = this.arcLine.geometry.getAttribute('position');
        if (snapped) {
          snapped.getWorldPos(this._snappedPos);
          const targetX = this._snappedPos.x;
          const targetY = this._snappedPos.y + 0.025;
          const targetZ = this._snappedPos.z;
          const dx = targetX - rawEnd.x;
          const dy = targetY - rawEnd.y;
          const dz = targetZ - rawEnd.z;

          // Smoothly pull the tip of the arc magnetically right onto the pad center!
          for (let i = 0; i < this.arcSteps; i++) {
            const frac = i / (this.arcSteps - 1);
            const pull = frac * frac;
            const s = this._arcSamples[i];
            posAttr.setXYZ(i, s.x + dx * pull, s.y + dy * pull, s.z + dz * pull);
          }
          this.arcLanding.set(targetX, targetY, targetZ);
          this.arcValid = true;
          const isSeat = Boolean(snapped.data?.seat);
          const lockHex = isSeat ? 0xfde047 : 0x67e8f9;
          this.arcMat.color.setHex(lockHex);
          this.reticleMat.color.setHex(lockHex);
          this.beamMat.color.setHex(lockHex);
          this.reticleGroup.scale.setScalar(isSeat ? 0.88 : 1.12);
        } else {
          for (let i = 0; i < this.arcSteps; i++) {
            const s = this._arcSamples[i];
            posAttr.setXYZ(i, s.x, s.y, s.z);
          }
          this.arcLanding.copy(rawEnd);
          const valid = isPointWalkable(roomId, this.arcLanding.x, this.arcLanding.z);
          this.arcValid = valid;
          const colorHex = valid ? 0x38bdf8 : 0xf97316;
          this.arcMat.color.setHex(colorHex);
          this.reticleMat.color.setHex(colorHex);
          this.beamMat.color.setHex(colorHex);
          this.reticleGroup.scale.setScalar(1.0);
        }
        posAttr.needsUpdate = true;

        this.arcLine.visible = true;
        this.reticleGroup.position.copy(this.arcLanding);
        this.reticleGroup.visible = true;
      }
    },
  });

  // 5. Walkable Floor Free-Teleport Surface (Desktop click-to-teleport + magnetic pad snapping + live hover reticle)
  AFRAME.registerComponent('teleport-floor', {
    init: function () {
      this.el.classList.add('clickable');
      this.el.classList.add('teleportable');
      this.pointerDownPos = { x: 0, y: 0 };
      this.activeRaycasterEl = null as any;

      this.onMouseDown = (e: MouseEvent) => {
        this.pointerDownPos.x = e.clientX;
        this.pointerDownPos.y = e.clientY;
      };

      this.onClick = (evt: any) => {
        const distDragged = Math.hypot(
          (evt.detail?.mouseEvent?.clientX ?? this.pointerDownPos.x) - this.pointerDownPos.x,
          (evt.detail?.mouseEvent?.clientY ?? this.pointerDownPos.y) - this.pointerDownPos.y
        );
        if (distDragged > 8) return;

        const pt = evt.detail?.intersection?.point;
        if (!pt) return;
        window.dispatchEvent(
          new CustomEvent('ship-teleport', {
            detail: { x: pt.x, z: pt.z, allowSnap: true },
          })
        );
      };

      this.onIntersected = (evt: any) => {
        this.activeRaycasterEl = evt.detail?.el || null;
      };

      this.onCleared = () => {
        this.activeRaycasterEl = null;
        window.dispatchEvent(
          new CustomEvent('ship-floor-hover', {
            detail: { visible: false },
          })
        );
      };

      window.addEventListener('mousedown', this.onMouseDown);
      this.el.addEventListener('click', this.onClick);
      this.el.addEventListener('raycaster-intersected', this.onIntersected);
      this.el.addEventListener('raycaster-intersected-cleared', this.onCleared);
    },
    tick: function () {
      if (!this.activeRaycasterEl || this.el.sceneEl?.is('vr-mode')) return;
      const rc = this.activeRaycasterEl.components?.raycaster;
      if (!rc) return;
      const hit = rc.getIntersection(this.el);
      if (hit?.point) {
        window.dispatchEvent(
          new CustomEvent('ship-floor-hover', {
            detail: { visible: true, x: hit.point.x, z: hit.point.z },
          })
        );
      }
    },
    remove: function () {
      window.removeEventListener('mousedown', this.onMouseDown);
      this.el.removeEventListener('click', this.onClick);
      this.el.removeEventListener('raycaster-intersected', this.onIntersected);
      this.el.removeEventListener('raycaster-intersected-cleared', this.onCleared);
    },
  });

  // 6. Composite 10-Part Bulkhead Airlock Portal Door (Requires Proximity <= 2.75m!)
  AFRAME.registerComponent('bulkhead-portal', {
    schema: {
      target: { type: 'string', default: 'corridor' },
      from: { type: 'string', default: 'bridge' },
      accent: { type: 'color', default: '#38bdf8' },
    },
    init: function () {
      const targetId = this.data.target as RoomId;
      const room = ROOMS[targetId];
      if (!room) return;

      const accentColor = new THREE.Color(this.data.accent || room.accentHex);
      const group = new THREE.Group();

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.78,
        roughness: 0.32,
      });
      const doorLeafMat = new THREE.MeshStandardMaterial({
        map: getHullPanelTexture('dark', 1, 2),
        color: 0x94a3b8,
        metalness: 0.65,
        roughness: 0.42,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.35,
        metalness: 0.3,
        roughness: 0.25,
      });
      const recessGlowMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.18,
      });

      const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.38), frameMat);
      leftJamb.position.set(-1.14, 1.375, 0);
      group.add(leftJamb);

      const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.38), frameMat);
      rightJamb.position.set(1.14, 1.375, 0);
      group.add(rightJamb);

      const topLintel = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.32, 0.42), frameMat);
      topLintel.position.set(0, 2.72, 0);
      group.add(topLintel);

      const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.44), frameMat);
      threshold.position.set(0, 0.025, 0);
      group.add(threshold);

      const floorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 0.08), trimMat);
      floorGlow.position.set(0, 0.055, 0.16);
      group.add(floorGlow);

      const leftLightBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.35, 0.05), trimMat);
      leftLightBar.position.set(-0.98, 1.3, 0.18);
      group.add(leftLightBar);

      const rightLightBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.35, 0.05), trimMat);
      rightLightBar.position.set(0.98, 1.3, 0.18);
      group.add(rightLightBar);

      const recessPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 2.52), recessGlowMat);
      recessPlane.position.set(0, 1.3, -0.14);
      group.add(recessPlane);

      const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.99, 2.5, 0.14), doorLeafMat);
      leftLeaf.position.set(-0.5, 1.3, 0);
      group.add(leftLeaf);

      const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.99, 2.5, 0.14), doorLeafMat);
      rightLeaf.position.set(0.5, 1.3, 0);
      group.add(rightLeaf);

      const seamBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.16), trimMat);
      seamBar.position.set(0, 1.35, 0.01);
      group.add(seamBar);

      // Overhead Cyrillic Destination Signboard
      const signTex = createDoorSignTexture(room.title, room.file, room.accentHex);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.54), signMat);
      signMesh.position.set(0, 3.16, 0.16);
      group.add(signMesh);

      const signBacking = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.64, 0.12), frameMat);
      signBacking.position.set(0, 3.16, 0.09);
      group.add(signBacking);

      // 3D Diegetic Proximity Warning Plaque (appears directly on the door if clicked from too far away)
      const warnTex = createProximityWarningTexture(THREE);
      const warnMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 0.46),
        new THREE.MeshBasicMaterial({ map: warnTex, transparent: true, opacity: 0.96 })
      );
      warnMesh.position.set(0, 1.65, 0.24);
      warnMesh.visible = false;
      group.add(warnMesh);

      // Raycast hitbox
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 0.5), hitMat);
      hitBox.position.set(0, 1.7, 0.05);
      group.add(hitBox);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');

      this.leftLeaf = leftLeaf;
      this.rightLeaf = rightLeaf;
      this.seamBar = seamBar;
      this.trimMat = trimMat;
      this.recessGlowMat = recessGlowMat;
      this.warnMesh = warnMesh;
      this.warnTimer = 0;
      this.opening = false;
      this.openProgress = 0;
      this.hovered = false;
      this.inRange = false;

      // Pre-allocated vectors for distance check
      this._doorPos = new THREE.Vector3();
      this._camPos = new THREE.Vector3();

      this.checkProximity = () => {
        const cam = this.el.sceneEl?.camera;
        if (!cam) return true;
        this.el.object3D.getWorldPosition(this._doorPos);
        cam.getWorldPosition(this._camPos);
        const dist = Math.hypot(this._doorPos.x - this._camPos.x, this._doorPos.z - this._camPos.z);
        return dist <= MAX_DOOR_DISTANCE;
      };

      this.onEnter = () => {
        this.hovered = true;
      };
      this.onLeave = () => {
        this.hovered = false;
      };
      this.onClick = () => {
        if (this.opening) return;

        // Enforce proximity: user must teleport close to this bulkhead door!
        if (!this.checkProximity()) {
          shipAudio.unlockIfEnabled();
          shipAudio.playLockedTone();
          this.warnMesh.visible = true;
          this.warnTimer = 2.4;
          window.dispatchEvent(
            new CustomEvent('ship-door-too-far', {
              detail: { targetTitle: room.title },
            })
          );
          return;
        }

        this.opening = true;
        this.warnMesh.visible = false;
        shipAudio.unlockIfEnabled();
        shipAudio.playAirlockTransition();
        this.trimMat.emissiveIntensity = 2.6;
        this.recessGlowMat.opacity = 0.8;

        window.dispatchEvent(
          new CustomEvent('ship-navigate', {
            detail: { target: targetId, from: this.data.from },
          })
        );
      };

      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    tick: function (_t: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);

      // Update live proximity glow feedback
      const near = this.checkProximity();
      this.inRange = near;
      if (near && this.warnMesh.visible) {
        this.warnMesh.visible = false;
        this.warnTimer = 0;
      }

      if (this.warnTimer > 0) {
        this.warnTimer -= dt;
        if (this.warnTimer <= 0) {
          this.warnMesh.visible = false;
        }
      }

      if (!this.opening) {
        const targetIntensity = near ? (this.hovered ? 2.2 : 1.15) : this.hovered ? 0.65 : 0.28;
        this.trimMat.emissiveIntensity = THREE.MathUtils.damp(
          this.trimMat.emissiveIntensity,
          targetIntensity,
          8,
          dt
        );
        this.recessGlowMat.opacity = near ? (this.hovered ? 0.5 : 0.3) : 0.12;
        return;
      }

      this.openProgress = Math.min(1, this.openProgress + dt * 2.4);
      const ease = 1 - Math.pow(1 - this.openProgress, 3);
      this.leftLeaf.position.x = -0.5 - ease * 0.85;
      this.rightLeaf.position.x = 0.5 + ease * 0.85;
      this.seamBar.visible = this.openProgress < 0.08;
    },
    remove: function () {
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 7. Magnetic Teleport Waypoint & Seating Pad (Cursor magnetically snaps right onto pad center!)
  AFRAME.registerComponent('teleport-pad', {
    schema: {
      accent: { type: 'color', default: '#38bdf8' },
      seat: { type: 'boolean', default: false },
      seatOffsetY: { type: 'number', default: -0.35 },
      radius: { type: 'number', default: 0.36 },
      snapRadius: { type: 'number', default: 1.15 },
      useFaceYaw: { type: 'boolean', default: false },
    },
    init: function () {
      const { accent, seat, radius } = this.data;
      const color = new THREE.Color(accent);
      const group = new THREE.Group();
      this.magnetLocked = false;
      this._worldQuat = new THREE.Quaternion();
      this._fwdVec = new THREE.Vector3();

      const ringMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: seat ? 0.9 : 0.75,
        metalness: 0.35,
        roughness: 0.28,
      });

      if (seat) {
        // Sleek low-profile cushion beacon for chairs, sofas, benches & bar stools
        const discMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.88, 24), discMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.012;
        group.add(disc);
        this.discMat = discMat;

        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 10, 32), ringMat);
        outerRing.rotation.x = Math.PI / 2;
        outerRing.position.y = 0.02;
        group.add(outerRing);
        this.outerRing = outerRing;

        // Subtle forward-pointing direction chevron indicating seating orientation (-Z)
        const arrowGeo = new THREE.ConeGeometry(radius * 0.22, radius * 0.32, 3);
        arrowGeo.rotateX(-Math.PI / 2);
        const arrow = new THREE.Mesh(arrowGeo, ringMat);
        arrow.position.set(0, 0.022, -radius * 0.42);
        group.add(arrow);
      } else {
        const baseMat = new THREE.MeshStandardMaterial({
          color: 0x162030,
          metalness: 0.7,
          roughness: 0.4,
        });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.06, radius + 0.1, 0.025, 24), baseMat);
        base.position.y = 0.013;
        group.add(base);

        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 10, 32), ringMat);
        outerRing.rotation.x = Math.PI / 2;
        outerRing.position.y = 0.03;
        group.add(outerRing);
        this.outerRing = outerRing;
      }

      // Generous invisible hitbox so laser pointers and desktop clicks hit chair/floor pads effortlessly
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.12, radius + 0.12, seat ? 0.22 : 0.1, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = seat ? 0.08 : 0.05;
      group.add(hitMesh);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');
      this.ringMat = ringMat;
      this.baseColor = color;

      // Register in live room pad set for magnetic snapping
      activeTeleportPads.add(this);

      this.getWorldPos = (outVec: any) => {
        this.el.object3D.updateWorldMatrix(true, false);
        return this.el.object3D.getWorldPosition(outVec);
      };

      this.getWorldFaceYaw = () => {
        this.el.object3D.updateWorldMatrix(true, false);
        this.el.object3D.getWorldQuaternion(this._worldQuat);
        this._fwdVec.set(0, 0, -1).applyQuaternion(this._worldQuat);
        return Math.atan2(-this._fwdVec.x, -this._fwdVec.z);
      };

      this.setMagnetLocked = (locked: boolean) => {
        this.magnetLocked = locked;
        if (!locked) {
          this.ringMat.emissiveIntensity = this.data.seat ? 0.9 : 0.75;
          if (this.discMat) this.discMat.opacity = 0.22;
          if (this.outerRing) this.outerRing.scale.setScalar(1.0);
        }
      };

      this.pointerDownPos = { x: 0, y: 0 };
      this.onMouseDown = (e: MouseEvent) => {
        this.pointerDownPos.x = e.clientX;
        this.pointerDownPos.y = e.clientY;
      };
      this.onEnter = () => {
        window.dispatchEvent(new CustomEvent('ship-pad-hover', { detail: { visible: true, pad: this } }));
      };
      this.onLeave = () => {
        window.dispatchEvent(new CustomEvent('ship-pad-hover', { detail: { visible: false, pad: this } }));
      };
      this.onClick = (evt: any) => {
        evt.stopPropagation();
        const distDragged = Math.hypot(
          (evt.detail?.mouseEvent?.clientX ?? this.pointerDownPos.x) - this.pointerDownPos.x,
          (evt.detail?.mouseEvent?.clientY ?? this.pointerDownPos.y) - this.pointerDownPos.y
        );
        if (distDragged > 8) return;
        const wp = this.getWorldPos(new THREE.Vector3());
        window.dispatchEvent(
          new CustomEvent('ship-teleport', {
            detail: { x: wp.x, z: wp.z, pad: this },
          })
        );
      };

      window.addEventListener('mousedown', this.onMouseDown);
      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    tick: function (time: number) {
      if (this.magnetLocked) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.01);
        this.ringMat.emissiveIntensity = 1.9 + pulse * 0.95;
        if (this.discMat) this.discMat.opacity = 0.36 + pulse * 0.16;
        if (this.outerRing) this.outerRing.scale.setScalar(1.04 + pulse * 0.06);
      }
    },
    remove: function () {
      activeTeleportPads.delete(this);
      window.removeEventListener('mousedown', this.onMouseDown);
      window.dispatchEvent(new CustomEvent('ship-pad-hover', { detail: { visible: false, pad: this } }));
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 8. Composite Structural Hull Rib Arch
  AFRAME.registerComponent('hull-rib-arch', {
    schema: {
      width: { type: 'number', default: 6.4 },
      height: { type: 'number', default: 4.2 },
      accent: { type: 'color', default: '#38bdf8' },
    },
    init: function () {
      const { width, height, accent } = this.data;
      const halfW = width / 2;
      const group = new THREE.Group();

      const ribMat = new THREE.MeshStandardMaterial({
        color: 0x223044,
        metalness: 0.72,
        roughness: 0.34,
      });
      const darkTrimMat = new THREE.MeshStandardMaterial({
        color: 0x111926,
        metalness: 0.82,
        roughness: 0.28,
      });
      const lightMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accent),
        emissive: new THREE.Color(accent),
        emissiveIntensity: 1.4,
      });

      const pillarH = height * 0.76;
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, pillarH, 0.42), ribMat);
      leftPillar.position.set(-halfW + 0.16, pillarH / 2, 0);
      group.add(leftPillar);

      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, pillarH, 0.42), ribMat);
      rightPillar.position.set(halfW - 0.16, pillarH / 2, 0);
      group.add(rightPillar);

      const gussetLen = Math.hypot(0.85, height - pillarH);
      const gussetAngle = Math.atan2(height - pillarH, 0.85);

      const leftGusset = new THREE.Mesh(new THREE.BoxGeometry(gussetLen, 0.3, 0.4), darkTrimMat);
      leftGusset.position.set(-halfW + 0.56, pillarH + (height - pillarH) * 0.46, 0);
      leftGusset.rotation.z = gussetAngle;
      group.add(leftGusset);

      const rightGusset = new THREE.Mesh(new THREE.BoxGeometry(gussetLen, 0.3, 0.4), darkTrimMat);
      rightGusset.position.set(halfW - 0.56, pillarH + (height - pillarH) * 0.46, 0);
      rightGusset.rotation.z = -gussetAngle;
      group.add(rightGusset);

      const topSpan = Math.max(1, width - 1.7);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(topSpan, 0.28, 0.44), ribMat);
      topBeam.position.set(0, height - 0.14, 0);
      group.add(topBeam);

      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(topSpan * 0.72, 0.05, 0.12), lightMat);
      ledStrip.position.set(0, height - 0.29, 0);
      group.add(ledStrip);

      this.el.setObject3D('mesh', group);
    },
  });

  // 9. Live Real-Time 3D Telemetry Console Display Panel (Redraws live graphs at ~4 Hz)
  AFRAME.registerComponent('console-display', {
    schema: {
      title: { type: 'string', default: 'SHIP SYSTEMS' },
      line1: { type: 'string', default: 'Sector: Aurora Nebula' },
      line2: { type: 'string', default: 'Hull: 100% · Gravity: 1.0 G' },
      line3: { type: 'string', default: 'Airlocks synchronized' },
      accent: { type: 'color', default: '#38bdf8' },
      graph: { type: 'string', default: 'orbit' },
      channel: { type: 'string', default: 'deck' },
      width: { type: 'number', default: 1.6 },
      height: { type: 'number', default: 1.05 },
    },
    init: function () {
      const { width, height } = this.data;
      this.canvas = document.createElement('canvas');
      this.canvas.width = 768;
      this.canvas.height = 512;
      this.screenTex = new THREE.CanvasTexture(this.canvas);
      this.screenTex.colorSpace = THREE.SRGBColorSpace;
      this.screenTex.anisotropy = 4;
      this.lastDraw = 0;

      const group = new THREE.Group();
      const bezelMat = new THREE.MeshStandardMaterial({
        color: 0x162030,
        metalness: 0.75,
        roughness: 0.3,
      });
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.07), bezelMat);
      group.add(bezel);

      const screenMat = new THREE.MeshBasicMaterial({ map: this.screenTex });
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
      screenMesh.position.z = 0.038;
      group.add(screenMesh);

      this.el.setObject3D('mesh', group);
      this.redrawNow();
    },
    update: function () {
      if (this.canvas) this.redrawNow();
    },
    redrawNow: function () {
      const { title, line1, line2, line3, accent, graph, channel } = this.data;
      drawLiveTelemetryScreen(
        this.canvas,
        channel as TelemetryChannel,
        title,
        [line1, line2, line3].filter(Boolean),
        accent,
        graph as 'orbit' | 'wave' | 'bars' | 'vitals'
      );
      this.screenTex.needsUpdate = true;
    },
    tick: function (time: number) {
      if (time - this.lastDraw >= 260) {
        this.lastDraw = time;
        this.redrawNow();
      }
    },
    remove: function () {
      this.screenTex?.dispose?.();
    },
  });

  // 10. Engineering Fusion Reactor Core (Custom GLSL Plasma + Counter-Rotating Rings + Interactive Power Mode)
  AFRAME.registerComponent('reactor-core', {
    init: function () {
      const group = new THREE.Group();
      this.modeIndex = 0;
      this.modes = [
        {
          name: 'Nominal Mode',
          colorA: new THREE.Color(0x0ea5e9),
          colorB: new THREE.Color(0x7dd3fc),
          speed: 1.0,
          pitch: 1.0,
          temp: '4,820 K · Output 82%',
        },
        {
          name: 'Overdrive Mode',
          colorA: new THREE.Color(0xd97706),
          colorB: new THREE.Color(0xfef08a),
          speed: 2.6,
          pitch: 1.38,
          temp: '7,940 K · Output 118%',
        },
        {
          name: 'Silent Running',
          colorA: new THREE.Color(0x4f46e5),
          colorB: new THREE.Color(0xa5b4fc),
          speed: 0.4,
          pitch: 0.72,
          temp: '2,110 K · Output 34%',
        },
      ];

      const darkSteel = new THREE.MeshStandardMaterial({
        color: 0x1e2633,
        metalness: 0.85,
        roughness: 0.28,
      });
      const brushedAlloy = new THREE.MeshStandardMaterial({
        color: 0x52647d,
        metalness: 0.8,
        roughness: 0.35,
      });
      const hazardMat = new THREE.MeshStandardMaterial({
        map: getHazardStripeTexture(4),
        metalness: 0.35,
        roughness: 0.55,
      });

      const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.72, 8), darkSteel);
      basePlinth.position.y = 0.36;
      group.add(basePlinth);

      const hazardCollar = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.16, 0.16, 16), hazardMat);
      hazardCollar.position.y = 0.78;
      group.add(hazardCollar);

      const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.9, 0.85, 8), darkSteel);
      upperCrown.position.y = 5.45;
      group.add(upperCrown);

      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.6, 12), brushedAlloy);
        strut.position.set(Math.cos(angle) * 1.65, 3.0, Math.sin(angle) * 1.65);
        group.add(strut);
      }

      this.plasmaUniforms = {
        uTime: { value: 0 },
        uColorA: { value: this.modes[0].colorA.clone() },
        uColorB: { value: this.modes[0].colorB.clone() },
      };

      const plasmaMat = new THREE.ShaderMaterial({
        uniforms: this.plasmaUniforms,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          varying vec3 vNormal;
          void main() {
            float wave1 = sin(vUv.y * 18.0 - uTime * 3.6 + sin(vUv.x * 12.56 + uTime) * 1.4);
            float wave2 = cos(vUv.y * 30.0 + uTime * 2.2);
            float band = smoothstep(-0.3, 0.9, wave1 * 0.6 + wave2 * 0.4);
            float fresnel = pow(1.0 - abs(vNormal.z), 1.6);
            vec3 col = mix(uColorA, uColorB, band * 0.72 + fresnel * 0.45);
            gl_FragColor = vec4(col, 0.92);
          }
        `,
        transparent: true,
      });

      const plasmaColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 4.45, 28, 24, true), plasmaMat);
      plasmaColumn.position.y = 3.02;
      group.add(plasmaColumn);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        metalness: 0.1,
        roughness: 0.08,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      const glassTube = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.45, 24, 1, true), glassMat);
      glassTube.position.y = 3.02;
      glassTube.renderOrder = 4;
      group.add(glassTube);

      this.ringMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: this.modes[0].colorA.clone(),
        emissiveIntensity: 0.75,
        metalness: 0.86,
        roughness: 0.24,
      });

      this.rings = [] as any[];
      const ringHeights = [1.85, 3.05, 4.25];
      ringHeights.forEach((y, idx) => {
        const ringGroup = new THREE.Group();
        ringGroup.position.y = y;
        const torus = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.08, 12, 36), this.ringMat);
        torus.rotation.x = Math.PI / 2 + (idx - 1) * 0.18;
        ringGroup.add(torus);

        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          const node = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), brushedAlloy);
          node.position.set(Math.cos(a) * 1.26, 0, Math.sin(a) * 1.26);
          node.rotation.y = -a;
          ringGroup.add(node);
        }

        group.add(ringGroup);
        this.rings.push(ringGroup);
      });

      this.coreLight = new THREE.PointLight(0x38bdf8, 4.2, 16, 1.5);
      this.coreLight.position.set(0, 3.0, 0);
      group.add(this.coreLight);

      this.el.setObject3D('mesh', group);

      this.onCycleMode = () => {
        this.modeIndex = (this.modeIndex + 1) % this.modes.length;
        const mode = this.modes[this.modeIndex];
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(320 + this.modeIndex * 110, 540 + this.modeIndex * 110);
        shipAudio.setReactorPitch(mode.pitch);

        const screenEl = document.querySelector('#reactorStatusScreen') as any;
        if (screenEl) {
          screenEl.setAttribute('console-display', {
            title: 'FUSION REACTOR CORE',
            line1: `Mode: ${mode.name}`,
            line2: mode.temp,
            line3: 'Press button to switch reactor mode',
            accent: `#${mode.colorA.getHexString()}`,
            graph: 'wave',
          });
        }
      };

      window.addEventListener('ship-cycle-reactor', this.onCycleMode);
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      const mode = this.modes[this.modeIndex];
      this.plasmaUniforms.uTime.value = time * 0.001 * mode.speed;
      this.plasmaUniforms.uColorA.value.lerp(mode.colorA, Math.min(1, dt * 4));
      this.plasmaUniforms.uColorB.value.lerp(mode.colorB, Math.min(1, dt * 4));
      this.ringMat.emissive.lerp(mode.colorA, Math.min(1, dt * 4));
      this.coreLight.color.lerp(mode.colorA, Math.min(1, dt * 4));

      this.rings[0].rotation.y += dt * 0.55 * mode.speed;
      this.rings[1].rotation.y -= dt * 0.85 * mode.speed;
      this.rings[2].rotation.y += dt * 0.65 * mode.speed;
    },
    remove: function () {
      window.removeEventListener('ship-cycle-reactor', this.onCycleMode);
    },
  });

  // 11. Observatory Interactive Holographic Star Orrery
  AFRAME.registerComponent('star-orrery', {
    init: function () {
      const group = new THREE.Group();
      this.systemIndex = 0;
      this.systems = [
        {
          name: 'Aurora System',
          info: 'Binary Star · 4 Planets · Active Course',
          starColor: 0xfde047,
          planets: [
            { r: 0.52, size: 0.055, speed: 1.1, color: 0x94a3b8, ring: false },
            { r: 0.84, size: 0.085, speed: 0.72, color: 0x38bdf8, ring: false },
            { r: 1.24, size: 0.13, speed: 0.42, color: 0xf59e0b, ring: true },
            { r: 1.62, size: 0.075, speed: 0.25, color: 0x818cf8, ring: false },
          ],
        },
        {
          name: 'Kepler-186 System',
          info: 'Red Dwarf · Habitable Zone · 582 ly',
          starColor: 0xf97316,
          planets: [
            { r: 0.48, size: 0.06, speed: 1.4, color: 0xfb923c, ring: false },
            { r: 0.82, size: 0.075, speed: 0.9, color: 0x34d399, ring: false },
            { r: 1.18, size: 0.09, speed: 0.52, color: 0x60a5fa, ring: false },
            { r: 1.56, size: 0.11, speed: 0.31, color: 0xe2e8f0, ring: true },
          ],
        },
        {
          name: 'Orion Nebula',
          info: 'Blue Supergiant · Protoplanetary Disk',
          starColor: 0x38bdf8,
          planets: [
            { r: 0.58, size: 0.07, speed: 1.25, color: 0x7dd3fc, ring: false },
            { r: 0.96, size: 0.12, speed: 0.64, color: 0xa78bfa, ring: true },
            { r: 1.38, size: 0.095, speed: 0.38, color: 0x22d3ee, ring: false },
            { r: 1.72, size: 0.065, speed: 0.22, color: 0xf472b6, ring: false },
          ],
        },
      ];

      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x1a2436,
        metalness: 0.78,
        roughness: 0.28,
      });
      const emitterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.4,
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.82, 8), pedMat);
      base.position.y = 0.41;
      group.add(base);

      const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 10, 32), emitterMat);
      lensRing.rotation.x = Math.PI / 2;
      lensRing.position.y = 0.84;
      group.add(lensRing);

      this.holoRoot = new THREE.Group();
      this.holoRoot.position.y = 2.05;
      group.add(this.holoRoot);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');
      this.orbitNodes = [] as Array<{ pivot: any; speed: number }>;

      this.buildSystem = (idx: number) => {
        while (this.holoRoot.children.length > 0) {
          this.holoRoot.remove(this.holoRoot.children[0]);
        }
        this.orbitNodes = [];

        const sys = this.systems[idx];
        const starMat = new THREE.MeshBasicMaterial({ color: sys.starColor });
        const star = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), starMat);
        this.holoRoot.add(star);

        const haloMat = new THREE.MeshBasicMaterial({
          color: sys.starColor,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), haloMat);
        this.holoRoot.add(halo);

        const ringLineMat = new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.32,
        });

        sys.planets.forEach((p: any, i: number) => {
          const track = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.006, 6, 48), ringLineMat);
          track.rotation.x = Math.PI / 2;
          this.holoRoot.add(track);

          const pivot = new THREE.Group();
          pivot.rotation.y = i * 1.7;
          const planetMesh = new THREE.Mesh(
            new THREE.SphereGeometry(p.size, 18, 18),
            new THREE.MeshStandardMaterial({
              color: p.color,
              emissive: p.color,
              emissiveIntensity: 0.35,
              roughness: 0.45,
              metalness: 0.2,
            })
          );
          planetMesh.position.x = p.r;
          pivot.add(planetMesh);

          if (p.ring) {
            const pRing = new THREE.Mesh(
              new THREE.RingGeometry(p.size * 1.4, p.size * 2.3, 32),
              new THREE.MeshBasicMaterial({
                color: 0xe2e8f0,
                transparent: true,
                opacity: 0.55,
                side: THREE.DoubleSide,
              })
            );
            pRing.rotation.x = Math.PI / 2.4;
            pRing.position.x = p.r;
            pivot.add(pRing);
          }

          this.holoRoot.add(pivot);
          this.orbitNodes.push({ pivot, speed: p.speed });
        });

        const screen = document.querySelector('#orreryScreen') as any;
        if (screen) {
          screen.setAttribute('console-display', {
            title: 'STELLAR ORRERY',
            line1: sys.name,
            line2: sys.info,
            line3: 'Click the orrery to switch star system',
            accent: '#818cf8',
            graph: 'orbit',
          });
        }
      };

      this.buildSystem(0);

      this.onClick = () => {
        this.systemIndex = (this.systemIndex + 1) % this.systems.length;
        this.buildSystem(this.systemIndex);
        window.dispatchEvent(new CustomEvent('ship-orrery-change', { detail: { index: this.systemIndex } }));
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(480, 740);
      };

      this.el.addEventListener('click', this.onClick);
    },
    tick: function (_t: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      for (const node of this.orbitNodes) {
        node.pivot.rotation.y += dt * node.speed * 0.65;
      }
      this.holoRoot.rotation.z = Math.sin(_t * 0.0004) * 0.06;
    },
    remove: function () {
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 12. Bridge Curved Helm Console — Rebuilt with Raised Monitor Stands (Zero Desk Clipping!)
  AFRAME.registerComponent('helm-console', {
    init: function () {
      const group = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x1a2538,
        metalness: 0.72,
        roughness: 0.34,
      });
      const darkAccent = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.85,
        roughness: 0.25,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
      });

      // Helper: builds a desk section + raised dual-arm monitor stand + crisp framed display strictly ABOVE the desk
      const createConsoleUnit = (
        deskW: number,
        deskD: number,
        screenW: number,
        screenH: number,
        tex: any
      ) => {
        const unit = new THREE.Group();
        const deskH = 0.84;

        // Solid console base (top strictly at y = 0.84)
        const base = new THREE.Mesh(new THREE.BoxGeometry(deskW, deskH, deskD), bodyMat);
        base.position.set(0, deskH / 2, 0);
        unit.add(base);

        // Sleek chamfered top edge trim
        const topLip = new THREE.Mesh(new THREE.BoxGeometry(deskW + 0.04, 0.04, deskD + 0.04), darkAccent);
        topLip.position.set(0, deskH, 0);
        unit.add(topLip);

        // Front accent light bar under console edge
        const frontGlow = new THREE.Mesh(new THREE.BoxGeometry(deskW - 0.16, 0.03, 0.03), glowMat);
        frontGlow.position.set(0, 0.22, deskD / 2 + 0.015);
        unit.add(frontGlow);

        // Twin metallic monitor stand risers sitting on y = 0.86
        const riserH = 0.28;
        [-screenW * 0.28, screenW * 0.28].forEach((rx) => {
          const riser = new THREE.Mesh(new THREE.BoxGeometry(0.08, riserH, 0.08), darkAccent);
          riser.position.set(rx, deskH + riserH / 2, -0.14);
          unit.add(riser);
        });

        // Raised Monitor Assembly (bottom edge sits well above y = 0.86 with zero intersection!)
        const monitorGroup = new THREE.Group();
        monitorGroup.position.set(0, deskH + 0.44, -0.06);
        monitorGroup.rotation.x = -0.44; // ~25 deg ergonomic tilt toward user

        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.05),
          darkAccent
        );
        monitorGroup.add(bezel);

        const screenMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(screenW, screenH),
          new THREE.MeshBasicMaterial({ map: tex })
        );
        screenMesh.position.z = 0.028;
        monitorGroup.add(screenMesh);

        unit.add(monitorGroup);
        return unit;
      };

      // Three Live Real-Time Telemetry Monitors on the Raised Helm Console
      const makeLiveMonitor = (channel: TelemetryChannel, accent: string, graph: 'orbit' | 'bars' | 'wave') => {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 512;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        drawLiveTelemetryScreen(canvas, channel, '', [], accent, graph);
        return { canvas, tex, channel, accent, graph };
      };

      this.liveMonitors = [
        makeLiveMonitor('nav', '#38bdf8', 'orbit'),
        makeLiveMonitor('sensors', '#22d3ee', 'bars'),
        makeLiveMonitor('power', '#f59e0b', 'wave'),
      ];
      this.lastRedraw = 0;

      const centerUnit = createConsoleUnit(2.35, 0.86, 1.64, 0.68, this.liveMonitors[0].tex);
      group.add(centerUnit);

      const leftUnit = createConsoleUnit(1.68, 0.78, 1.32, 0.62, this.liveMonitors[1].tex);
      leftUnit.position.set(-1.92, 0, 0.42);
      leftUnit.rotation.y = 0.45;
      group.add(leftUnit);

      const rightUnit = createConsoleUnit(1.68, 0.78, 1.32, 0.62, this.liveMonitors[2].tex);
      rightUnit.position.set(1.92, 0, 0.42);
      rightUnit.rotation.y = -0.45;
      group.add(rightUnit);

      // Pilot & Navigator Helm Chairs (composite 4-part)
      const createChair = (x: number, z: number, isCaptain = false) => {
        const chair = new THREE.Group();
        chair.position.set(x, 0, z);
        const daisH = isCaptain ? 0.08 : 0;
        if (isCaptain) {
          const dais = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, daisH, 24), darkAccent);
          dais.position.y = daisH / 2;
          chair.add(dais);
          const daisRing = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.014, 8, 32), glowMat);
          daisRing.rotation.x = Math.PI / 2;
          daisRing.position.y = daisH + 0.005;
          chair.add(daisRing);
        }
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.46, 12), darkAccent);
        ped.position.y = daisH + 0.23;
        chair.add(ped);
        const seatW = isCaptain ? 0.72 : 0.62;
        const seatD = isCaptain ? 0.62 : 0.56;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(seatW, 0.12, seatD), bodyMat);
        seat.position.y = daisH + 0.48;
        chair.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(seatW - 0.04, isCaptain ? 0.86 : 0.78, 0.12), bodyMat);
        back.position.set(0, daisH + (isCaptain ? 0.92 : 0.88), seatD / 2 - 0.04);
        back.rotation.x = 0.14;
        chair.add(back);
        const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), darkAccent);
        headrest.position.set(0, daisH + (isCaptain ? 1.4 : 1.32), seatD / 2 + 0.02);
        chair.add(headrest);
        if (isCaptain) {
          [-0.38, 0.38].forEach((ax) => {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.52), darkAccent);
            arm.position.set(ax, daisH + 0.68, 0.02);
            chair.add(arm);
            const armTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.34), glowMat);
            armTrim.position.set(ax, daisH + 0.75, -0.02);
            chair.add(armTrim);
          });
        }
        return chair;
      };
      group.add(createChair(-1.05, 1.25, false));
      group.add(createChair(1.05, 1.25, false));
      // Central Captain's Command Chair on elevated circular dais (world position: 0, 0, 0.95)
      group.add(createChair(0, 3.05, true));

      // Floating miniature holographic trajectory ring safely ABOVE the raised monitor
      this.holoRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.011, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.68 })
      );
      this.holoRing.position.set(0, 1.92, -0.18);
      this.holoRing.rotation.x = Math.PI / 2.6;
      group.add(this.holoRing);

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      this.holoRing.rotation.z += dt * 0.7;
      if (time - this.lastRedraw >= 280) {
        this.lastRedraw = time;
        for (const m of this.liveMonitors) {
          drawLiveTelemetryScreen(m.canvas, m.channel, '', [], m.accent, m.graph);
          m.tex.needsUpdate = true;
        }
      }
    },
    remove: function () {
      if (this.liveMonitors) {
        for (const m of this.liveMonitors) m.tex?.dispose?.();
      }
    },
  });

  // 13. Interactive Trigger Button (Hyperjump / Reactor Mode / Airlock Shutter)
  AFRAME.registerComponent('ship-switch', {
    schema: {
      event: { type: 'string', default: 'ship-hyperjump' },
      label: { type: 'string', default: 'ACTIVATE' },
      accent: { type: 'color', default: '#f59e0b' },
    },
    init: function () {
      const color = new THREE.Color(this.data.accent);
      const group = new THREE.Group();

      const housingMat = new THREE.MeshStandardMaterial({
        color: 0x162030,
        metalness: 0.78,
        roughness: 0.3,
      });
      const btnMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.0,
        metalness: 0.3,
        roughness: 0.25,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.12), housingMat);
      group.add(base);

      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#090f1a';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = this.data.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 34px "Chakra Petch", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.data.label, 256, 66);

      const labelTex = new THREE.CanvasTexture(canvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;

      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.6, 0.15),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      face.position.z = 0.065;
      group.add(face);

      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.025), btnMat);
      bar.position.set(0, -0.09, 0.064);
      group.add(bar);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');
      this.btnMat = btnMat;

      this.onEnter = () => {
        this.btnMat.emissiveIntensity = 2.2;
      };
      this.onLeave = () => {
        this.btnMat.emissiveIntensity = 1.0;
      };
      this.onClick = () => {
        shipAudio.unlockIfEnabled();
        window.dispatchEvent(new CustomEvent(this.data.event));
      };

      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    remove: function () {
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 14. Warp Stars — Visible ONLY During Active Hyperjump Impulse & Strictly Outside Ship Hull Envelope!
  AFRAME.registerComponent('warp-stars', {
    schema: {
      count: { type: 'number', default: 220 },
    },
    init: function () {
      const count = this.data.count;
      const geo = new THREE.BoxGeometry(0.055, 0.055, 1.2);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0,
      });
      const instanced = new THREE.InstancedMesh(geo, mat, count);
      instanced.frustumCulled = false;
      instanced.visible = false; // Completely invisible when ship is stationary!

      this.positions = new Float32Array(count * 3);
      this.dummy = new THREE.Object3D();
      this.warpEnergy = 0;
      this.mat = mat;

      // Spawn strictly in a wide exterior ring OUTSIDE the hull exclusion cylinder (r >= 15.5m)
      // and strictly AHEAD of the Bridge forward viewport (z strictly in [-92, -16])!
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const r = 15.5 + Math.random() * 34;
        this.positions[i * 3] = Math.cos(theta) * r;
        this.positions[i * 3 + 1] = 2.2 + Math.sin(theta) * r * 0.72;
        this.positions[i * 3 + 2] = -16 - Math.random() * 76;
      }

      this.instanced = instanced;
      this.el.setObject3D('mesh', instanced);

      this.onHyperjump = () => {
        this.warpEnergy = 1.0;
        this.instanced.visible = true;
        shipAudio.playHyperjump();
      };
      window.addEventListener('ship-hyperjump', this.onHyperjump);
    },
    tick: function (_t: number, deltaMs: number) {
      if (this.warpEnergy <= 0.001) {
        if (this.instanced.visible) {
          this.instanced.visible = false;
        }
        return;
      }

      const dt = Math.min(deltaMs / 1000, 0.08);
      this.warpEnergy = Math.max(0, this.warpEnergy - dt * 0.38);

      const intensity = Math.sin(this.warpEnergy * Math.PI); // smooth ramp up & ramp down
      this.mat.opacity = Math.min(0.92, intensity * 1.15);

      const speed = 18 + intensity * 85;
      const stretchZ = 1.5 + intensity * 16;
      const count = this.data.count;

      for (let i = 0; i < count; i++) {
        let z = this.positions[i * 3 + 2] + speed * dt;
        // Recycle strictly at z = -15 (10 meters OUTSIDE the z = -5 Bridge glass!) so zero particles ever enter the ship
        if (z > -15) z = -92;
        this.positions[i * 3 + 2] = z;

        this.dummy.position.set(this.positions[i * 3], this.positions[i * 3 + 1], z);
        this.dummy.scale.set(1, 1, stretchZ);
        this.dummy.updateMatrix();
        this.instanced.setMatrixAt(i, this.dummy.matrix);
      }
      this.instanced.instanceMatrix.needsUpdate = true;
    },
    remove: function () {
      window.removeEventListener('ship-hyperjump', this.onHyperjump);
    },
  });

  // 15. Cryo-Bay Interactive Stasis Pod
  AFRAME.registerComponent('cryo-pod', {
    schema: {
      crewName: { type: 'string', default: 'Pod #1' },
      role: { type: 'string', default: 'Flight Officer' },
      temp: { type: 'string', default: '-142.4 °C · 4 BPM' },
    },
    init: function () {
      const group = new THREE.Group();
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0x29374c,
        metalness: 0.62,
        roughness: 0.36,
      });
      const cradleMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.4,
        roughness: 0.6,
      });
      const mistMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.52,
      });
      const canopyMat = new THREE.MeshPhysicalMaterial({
        color: 0xcffafe,
        metalness: 0.08,
        roughness: 0.16,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });

      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 2.28), shellMat);
      ped.position.y = 0.36;
      group.add(ped);

      const headCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.76, 0.34), shellMat);
      headCap.position.set(0, 0.98, -0.98);
      group.add(headCap);

      const footCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.28), shellMat);
      footCap.position.set(0, 0.88, 1.0);
      group.add(footCap);

      const bed = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 1.85), cradleMat);
      bed.position.set(0, 0.78, 0);
      group.add(bed);

      const mist = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.65, 16), mistMat);
      mist.rotation.x = Math.PI / 2;
      mist.position.set(0, 0.96, 0);
      group.add(mist);

      const canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.49, 0.49, 1.75, 20, 1, false, -Math.PI / 2, Math.PI),
        canopyMat
      );
      canopy.rotation.x = Math.PI / 2;
      canopy.rotation.z = Math.PI / 2;
      canopy.position.set(0, 0.86, 0);
      canopy.renderOrder = 3;
      group.add(canopy);

      this.stripMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.9,
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.05), this.stripMat);
      strip.position.set(0, 0.62, 1.15);
      group.add(strip);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');

      this.onEnter = () => {
        this.stripMat.emissiveIntensity = 2.1;
      };
      this.onLeave = () => {
        this.stripMat.emissiveIntensity = 0.9;
      };
      this.onClick = () => {
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(520, 680);
        window.dispatchEvent(
          new CustomEvent('ship-cryo-select', {
            detail: { crewName: this.data.crewName, role: this.data.role },
          })
        );
      };

      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    remove: function () {
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 16. Airlock Armored Blast Shutter
  AFRAME.registerComponent('eva-airlock-shutter', {
    init: function () {
      const group = new THREE.Group();
      this.isOpen = false;
      this.progress = 0;

      const armorMat = new THREE.MeshStandardMaterial({
        map: getHullPanelTexture('industrial', 2, 2),
        metalness: 0.72,
        roughness: 0.38,
      });
      const hazardMat = new THREE.MeshStandardMaterial({
        map: getHazardStripeTexture(4),
        metalness: 0.35,
        roughness: 0.52,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x1b222c,
        metalness: 0.8,
        roughness: 0.32,
      });

      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 0.45), frameMat);
      topFrame.position.set(0, 3.25, 0);
      group.add(topFrame);

      const botFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 0.45), hazardMat);
      botFrame.position.set(0, 0.75, 0);
      group.add(botFrame);

      const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.9, 0.45), frameMat);
      leftFrame.position.set(-2.38, 2.0, 0);
      group.add(leftFrame);

      const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.9, 0.45), frameMat);
      rightFrame.position.set(2.38, 2.0, 0);
      group.add(rightFrame);

      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 2.2),
        new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.14,
          roughness: 0.08,
          metalness: 0.1,
          depthWrite: false,
        })
      );
      glass.position.set(0, 2.0, -0.08);
      group.add(glass);

      this.topLeaf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.12, 0.18), armorMat);
      this.topLeaf.position.set(0, 2.55, 0.06);
      group.add(this.topLeaf);

      this.botLeaf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.12, 0.18), armorMat);
      this.botLeaf.position.set(0, 1.45, 0.06);
      group.add(this.botLeaf);

      this.el.setObject3D('mesh', group);

      this.onToggle = () => {
        this.isOpen = !this.isOpen;
        shipAudio.unlockIfEnabled();
        shipAudio.playAirlockTransition();

        const screen = document.querySelector('#airlockStatusScreen') as any;
        if (screen) {
          screen.setAttribute('console-display', {
            title: 'EVA AIRLOCK BAY #2',
            line1: this.isOpen ? 'Blast Shutter: OPEN' : 'Blast Shutter: CLOSED',
            line2: 'Compartment Seal: 100%',
            line3: this.isOpen
              ? 'Direct visual docking bay inspection'
              : 'Activate shutter for exterior space view',
            accent: '#fb923c',
            graph: 'bars',
          });
        }
      };

      window.addEventListener('ship-toggle-shutter', this.onToggle);
    },
    tick: function (_t: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      const target = this.isOpen ? 1 : 0;
      this.progress = THREE.MathUtils.damp(this.progress, target, 3.6, dt);
      this.topLeaf.position.y = 2.55 + this.progress * 1.12;
      this.botLeaf.position.y = 1.45 - this.progress * 1.12;
    },
    remove: function () {
      window.removeEventListener('ship-toggle-shutter', this.onToggle);
    },
  });

  // 17. Airlock EVA Spacesuit Display Locker
  AFRAME.registerComponent('eva-suit-locker', {
    schema: {
      suitColor: { type: 'color', default: '#e2e8f0' },
      stripeColor: { type: 'color', default: '#f59e0b' },
    },
    init: function () {
      const group = new THREE.Group();
      const cabinetMat = new THREE.MeshStandardMaterial({
        color: 0x1b2432,
        metalness: 0.72,
        roughness: 0.36,
      });
      const suitMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.data.suitColor),
        metalness: 0.18,
        roughness: 0.58,
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.data.stripeColor),
        metalness: 0.25,
        roughness: 0.45,
      });
      const visorMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.94,
        roughness: 0.12,
      });

      const back = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.12), cabinetMat);
      back.position.set(0, 1.175, -0.32);
      group.add(back);

      const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.76), cabinetMat);
      leftSide.position.set(-0.56, 1.175, 0);
      group.add(leftSide);

      const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.76), cabinetMat);
      rightSide.position.set(0.56, 1.175, 0);
      group.add(rightSide);

      const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.78), cabinetMat);
      topCap.position.set(0, 2.32, 0);
      group.add(topCap);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.28), suitMat);
      torso.position.set(0, 1.32, -0.05);
      group.add(torso);

      const chestPack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.1), stripeMat);
      chestPack.position.set(0, 1.36, 0.11);
      group.add(chestPack);

      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), suitMat);
      helmet.position.set(0, 1.82, -0.04);
      group.add(helmet);

      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16, -0.9, 1.8, 0.9, 1.2), visorMat);
      visor.position.set(0, 1.82, 0.01);
      group.add(visor);

      const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.78, 12), suitMat);
      leftLeg.position.set(-0.13, 0.62, -0.05);
      group.add(leftLeg);

      const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.78, 12), suitMat);
      rightLeg.position.set(0.13, 0.62, -0.05);
      group.add(rightLeg);

      const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.62, 10), suitMat);
      leftArm.position.set(-0.31, 1.28, -0.04);
      leftArm.rotation.z = 0.14;
      group.add(leftArm);

      const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.62, 10), suitMat);
      rightArm.position.set(0.31, 1.28, -0.04);
      rightArm.rotation.z = -0.14;
      group.add(rightArm);

      this.el.setObject3D('mesh', group);
    },
  });

  // 18. Slow continuous rotation helper
  AFRAME.registerComponent('slow-spin', {
    schema: {
      speedY: { type: 'number', default: 0.04 },
      speedX: { type: 'number', default: 0 },
    },
    tick: function (_t: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      this.el.object3D.rotation.y += this.data.speedY * dt;
      this.el.object3D.rotation.x += this.data.speedX * dt;
    },
  });

  // 19. 4-Directional Photorealistic Billboard Crew Member + Quick Speech Bubble + Context Command Dialogue & Autonomous/Following Movement
  AFRAME.registerComponent('crew-sprite', {
    schema: {
      profileId: { type: 'string', default: 'scarlett' },
      facing: { type: 'number', default: 0 }, // World facing yaw in degrees (0 = +Z, 90 = +X, 180 = -Z, -90 = -X)
    },
    init: function () {
      const profile = CREW_PROFILES[this.data.profileId] || CREW_PROFILES.scarlett;
      this.profile = profile;
      this.isShipCrew = crewSim.isShipCrew(profile.id);
      this.localFollow = false;
      this.quickPhraseIdx = 0;
      this.bubbleTimer = 0;
      this.chatPartnerId = null as string | null;
      this.chatTurnTimer = 0;
      this.baseFacingRad = (this.data.facing * Math.PI) / 180;
      this.facingRad = this.baseFacingRad;
      this.currentViewIdx = 0;
      this.dialogOpen = false;
      this.currentNodeId = profile.startNodeId;
      this._camPos = new THREE.Vector3();
      this._selfPos = new THREE.Vector3();
      this.phaseOffset = Math.random() * Math.PI * 2;
      this.choiceEls = [] as any[];
      // Deterministic personal offset angle so multiple followers stand side-by-side naturally
      let hash = 0;
      for (let i = 0; i < profile.id.length; i++) hash = (hash * 31 + profile.id.charCodeAt(i)) % 360;
      this.followAngleOffset = ((hash % 6) - 2.5) * 0.52;

      const group = new THREE.Group();

      // Ground contact shadow disc (hidden automatically while swimming in water)
      this.shadowMesh = new THREE.Mesh(
        new THREE.CircleGeometry(0.48, 24),
        new THREE.MeshBasicMaterial({
          color: 0x000000,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
        })
      );
      this.shadowMesh.rotation.x = -Math.PI / 2;
      this.shadowMesh.position.y = 0.015;
      group.add(this.shadowMesh);

      // Interactive floor / water-surface ring beneath crew member + subtle facing direction chevron
      this.ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(profile.accent),
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      });
      this.ringGroup = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.52, 28), this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.022;
      this.ringGroup.add(ring);

      const chevronPivot = new THREE.Group();
      chevronPivot.rotation.y = this.facingRad;
      const chevron = new THREE.Mesh(new THREE.CircleGeometry(0.085, 3), this.ringMat);
      chevron.rotation.x = -Math.PI / 2;
      chevron.rotation.z = -Math.PI / 2;
      chevron.position.set(0, 0.024, 0.57);
      chevronPivot.add(chevron);
      this.ringGroup.add(chevronPivot);
      this.chevronPivot = chevronPivot;
      group.add(this.ringGroup);

      // 4-Directional Photorealistic Billboard Container (0: Front, 1: Right, 2: Back, 3: Left)
      this.billboard = new THREE.Group();
      group.add(this.billboard);

      this.dirTextures = createDirectionalCrewTextures(
        profile.photoUrl,
        profile.chromaKey,
        profile.viewCrops,
        profile.name,
        profile.role,
        profile.accent,
        profile.holoTint,
        profile.bodyArtStyle
      );
      this.spriteMat = new THREE.MeshBasicMaterial({
        map: this.dirTextures[0],
        transparent: true,
        alphaTest: 0.14,
        side: THREE.DoubleSide,
      });
      this.spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.84), this.spriteMat);
      this.spriteMesh.position.y = 0.92;
      this.billboard.add(this.spriteMesh);

      // Floating Quick-Phrase 3D Speech Bubble (shown on normal click or command acknowledgment!)
      this.bubbleMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
      });
      this.bubbleMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.62), this.bubbleMat);
      this.bubbleMesh.position.set(0, 2.22, 0.06);
      this.bubbleMesh.visible = false;
      this.billboard.add(this.bubbleMesh);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');
      this.el.dataset.crewProfileId = profile.id;

      // 3D Interactive Floating Dialogue Panel (Opened via Context Command Button -> Open Dialogue!)
      const panelRoot = document.createElement('a-entity') as any;
      panelRoot.setAttribute('visible', 'false');
      panelRoot.setAttribute('position', '0 0 0');
      this.el.appendChild(panelRoot);
      this.panelRoot = panelRoot;

      const boardEl = document.createElement('a-plane') as any;
      boardEl.setAttribute('width', '1.96');
      boardEl.setAttribute('height', '0.78');
      boardEl.setAttribute('position', '1.35 1.88 0.18');
      boardEl.setAttribute('material', 'shader: flat; transparent: true; side: double');
      panelRoot.appendChild(boardEl);
      this.boardEl = boardEl;

      this.refreshRaycasters = () => {
        window.requestAnimationFrame(() => {
          const sceneEl = this.el.sceneEl;
          if (!sceneEl) return;
          sceneEl.querySelectorAll('[raycaster]').forEach((rcEl: any) => {
            rcEl.components?.raycaster?.refreshObjects?.();
          });
        });
      };

      const buildChoiceButton = (slotIdx: number, isClose: boolean) => {
        const btn = document.createElement('a-plane') as any;
        const yPos = isClose ? 0.56 : 1.32 - slotIdx * 0.25;
        btn.setAttribute('width', isClose ? '1.15' : '1.92');
        btn.setAttribute('height', '0.21');
        btn.setAttribute('position', `1.35 ${yPos} 0.2`);
        btn.setAttribute('material', 'shader: flat; transparent: true; side: double');
        btn.dataset.choiceLabel = isClose ? 'End Dialogue' : '';

        const setTex = (label: string, hovered: boolean) => {
          const mesh = btn.getObject3D('mesh');
          if (!mesh) return;
          const tex = createDialogueChoiceTexture(label, profile.accent, hovered, isClose);
          mesh.material.map = tex;
          mesh.material.needsUpdate = true;
        };

        btn.addEventListener('mouseenter', () => {
          if (btn.getAttribute('visible') === false) return;
          setTex(btn.dataset.choiceLabel || '', true);
        });
        btn.addEventListener('mouseleave', () => {
          if (btn.getAttribute('visible') === false) return;
          setTex(btn.dataset.choiceLabel || '', false);
        });
        btn.addEventListener('click', (evt: Event) => {
          evt.stopPropagation();
          if (!this.dialogOpen) return;
          shipAudio.unlockIfEnabled();
          if (isClose) {
            shipAudio.playChime(380, 290);
            this.closeDialogue();
            return;
          }
          const choice: DialogueChoice | undefined = btn._choiceData;
          if (!choice) return;
          shipAudio.playChime(520, 780);
          if (choice.actionEvent) {
            window.dispatchEvent(new CustomEvent(choice.actionEvent));
          }
          if (choice.nextNodeId && this.profile.nodes[choice.nextNodeId]) {
            window.setTimeout(() => this.renderNode(choice.nextNodeId!), choice.actionEvent ? 80 : 0);
          } else {
            this.closeDialogue();
          }
        });

        panelRoot.appendChild(btn);
        return { el: btn, setTex, isClose };
      };

      this.choiceSlots = [
        buildChoiceButton(0, false),
        buildChoiceButton(1, false),
        buildChoiceButton(2, false),
      ];
      this.closeSlot = buildChoiceButton(3, true);

      this.getCurrentRoomId = (): RoomId => {
        const r = document.documentElement.dataset.room as RoomId | undefined;
        return r && ROOMS[r] ? r : 'bridge';
      };

      this.showQuickPhrase = (customText?: string, durationSec = 5.2, turnToCaptain = true) => {
        const fallback = 'Good to see you, Captain! Press the Command button if you want to talk or give orders.';
        let phrase: string;
        if (customText) {
          phrase = customText;
        } else {
          const pool =
            this.profile.quickLines && this.profile.quickLines.length > 0
              ? this.profile.quickLines
              : [fallback];
          phrase = pool[this.quickPhraseIdx % pool.length] || fallback;
          this.quickPhraseIdx++;
        }
        if (this.bubbleMat.map) {
          this.bubbleMat.map.dispose();
        }
        this.bubbleMat.map = createSpeechBubbleTexture(
          this.profile.name,
          this.profile.role,
          phrase,
          this.profile.accent
        );
        this.bubbleMat.needsUpdate = true;
        this.bubbleMesh.visible = true;
        this.bubbleTimer = durationSec;

        // Turn immediately toward Captain while speaking directly to Captain
        if (turnToCaptain) {
          const cam = this.el.sceneEl?.camera;
          if (cam) {
            cam.getWorldPosition(this._camPos);
            this.el.object3D.getWorldPosition(this._selfPos);
            this.facingRad = Math.atan2(
              this._camPos.x - this._selfPos.x,
              this._camPos.z - this._selfPos.z
            );
            if (this.chevronPivot) this.chevronPivot.rotation.y = this.facingRad;
          }
        }
      };

      this.renderNode = (nodeId: string) => {
        const node = this.profile.nodes[nodeId];
        if (!node) return;
        this.currentNodeId = nodeId;
        const replyText = typeof node.text === 'function' ? node.text() : node.text;

        const applyTextures = () => {
          const boardMesh = this.boardEl.getObject3D('mesh');
          if (boardMesh) {
            boardMesh.material.map = createDialogueBoardTexture(
              this.profile.name,
              this.profile.role,
              replyText,
              this.profile.accent
            );
            boardMesh.material.needsUpdate = true;
          }

          this.choiceSlots.forEach((slot: any, idx: number) => {
            const ch = node.choices[idx];
            if (ch) {
              slot.el.setAttribute('visible', 'true');
              slot.el.classList.add('clickable');
              slot.el.dataset.choiceLabel = ch.label;
              slot.el._choiceData = ch;
              slot.setTex(ch.label, false);
            } else {
              slot.el.setAttribute('visible', 'false');
              slot.el.classList.remove('clickable');
              slot.el._choiceData = null;
            }
          });

          this.closeSlot.el.setAttribute('visible', 'true');
          this.closeSlot.el.classList.add('clickable');
          this.closeSlot.el.dataset.choiceLabel = 'End Dialogue';
          this.closeSlot.setTex('End Dialogue', false);
          this.refreshRaycasters();
        };

        if (this.boardEl.getObject3D('mesh')) applyTextures();
        else window.setTimeout(applyTextures, 60);
      };

      this.openDialogue = () => {
        if (this.isShipCrew) crewSim.cancelEncounterFor(this.profile.id);
        this.chatPartnerId = null;
        this.chatTurnTimer = 0;
        window.dispatchEvent(new CustomEvent('ship-dialogue-opened', { detail: { id: this.profile.id } }));
        this.dialogOpen = true;
        this.bubbleMesh.visible = false;
        this.bubbleTimer = 0;

        // Turn immediately to face the Captain when conversation begins
        const cam = this.el.sceneEl?.camera;
        if (cam) {
          cam.getWorldPosition(this._camPos);
          this.el.object3D.getWorldPosition(this._selfPos);
          this.facingRad = Math.atan2(
            this._camPos.x - this._selfPos.x,
            this._camPos.z - this._selfPos.z
          );
          if (this.chevronPivot) this.chevronPivot.rotation.y = this.facingRad;
          if (this.currentViewIdx !== 0 && this.dirTextures?.[0]) {
            this.currentViewIdx = 0;
            this.spriteMat.map = this.dirTextures[0];
            this.spriteMat.needsUpdate = true;
          }
        }
        this.panelRoot.setAttribute('visible', 'true');
        this.renderNode(this.profile.startNodeId);
      };

      this.closeDialogue = () => {
        this.dialogOpen = false;
        this.panelRoot.setAttribute('visible', 'false');
        this.choiceSlots.forEach((s: any) => s.el.classList.remove('clickable'));
        this.closeSlot.el.classList.remove('clickable');
        this.refreshRaycasters();
      };

      this.onOtherDialogueOpened = (e: Event) => {
        const openedId = (e as CustomEvent).detail?.id;
        if (openedId !== this.profile.id && this.dialogOpen) {
          this.closeDialogue();
        }
      };

      this.onOpenNpcDialogue = (e: Event) => {
        const targetId = (e as CustomEvent).detail?.profileId;
        if (targetId === this.profile.id) {
          shipAudio.unlockIfEnabled();
          shipAudio.playChime(500, 760);
          this.openDialogue();
        }
      };

      this.onNpcCommand = (e: Event) => {
        const detail = (e as CustomEvent).detail as { profileId?: string; action?: string } | undefined;
        if (!detail || detail.profileId !== this.profile.id) return;
        const pos = this.el.object3D.position;
        const roomId = this.getCurrentRoomId();
        const facingDeg = (this.facingRad * 180) / Math.PI;
        this.chatPartnerId = null;
        this.chatTurnTimer = 0;

        if (detail.action === 'follow') {
          if (this.isShipCrew) {
            crewSim.setCrewMode(this.profile.id, 'following', roomId, pos.x, pos.z, facingDeg);
          } else {
            this.localFollow = true;
          }
          this.showQuickPhrase('Right behind you, Captain! Lead the way — I will follow you anywhere.');
        } else if (detail.action === 'wait') {
          if (this.isShipCrew) {
            crewSim.setCrewMode(this.profile.id, 'waiting', roomId, pos.x, pos.z, facingDeg);
          } else {
            this.localFollow = false;
          }
          this.showQuickPhrase('Understood, Captain! I will hold position right here until you need me.');
        } else if (detail.action === 'schedule') {
          if (this.isShipCrew) {
            const st = crewSim.setCrewMode(this.profile.id, 'schedule', roomId, pos.x, pos.z, facingDeg);
            this.showQuickPhrase(`Aye, Captain! Returning to my duty schedule: ${st?.currentTask || 'ship patrol'}.`);
          }
        } else if (detail.action === 'status') {
          if (this.isShipCrew) {
            const st = crewSim.getCrewState(this.profile.id);
            const modeLabel =
              st?.mode === 'following'
                ? 'Escorting Captain'
                : st?.mode === 'waiting'
                  ? 'Standing By'
                  : 'Autonomous Duty Schedule';
            this.showQuickPhrase(`Status: ${modeLabel}. Current task: ${st?.currentTask || 'On watch'}.`, 6.2);
          } else {
            this.showQuickPhrase(`${this.profile.role} · ${this.localFollow ? 'Currently accompanying you!' : 'Relaxing in the simulation.'}`, 5.5);
          }
        }
      };

      this.onCrewChatter = (e: Event) => {
        const detail = (e as CustomEvent).detail as
          | { speakerId?: string; partnerId?: string; text?: string; durationSec?: number }
          | undefined;
        if (!detail || this.dialogOpen) return;
        const dur = detail.durationSec || 4.1;
        if (detail.speakerId === this.profile.id && detail.text) {
          this.chatPartnerId = detail.partnerId || null;
          this.chatTurnTimer = dur + 0.8;
          this.showQuickPhrase(detail.text, dur, false);
        } else if (detail.partnerId === this.profile.id) {
          this.chatPartnerId = detail.speakerId || null;
          this.chatTurnTimer = dur + 0.8;
        }
      };

      this.onEnter = () => {
        this.ringMat.opacity = 0.92;
        hoveredNpcId = this.profile.id;
        hoveredNpcEl = this.el;
      };
      this.onLeave = () => {
        this.ringMat.opacity = 0.42;
        if (hoveredNpcEl === this.el) {
          hoveredNpcId = null;
          hoveredNpcEl = null;
        }
      };
      // Normal click speaks a quick conversational greeting bubble; Context Command Button opens full Dialogue & Orders!
      this.onClick = (evt: Event) => {
        if (evt.target !== this.el) return;
        shipAudio.unlockIfEnabled();
        if (this.isShipCrew) crewSim.cancelEncounterFor(this.profile.id);
        this.chatPartnerId = null;
        this.chatTurnTimer = 0;
        if (this.dialogOpen) {
          shipAudio.playChime(380, 300);
          this.closeDialogue();
        } else {
          shipAudio.playChime(470, 680);
          this.showQuickPhrase();
        }
      };

      window.addEventListener('ship-dialogue-opened', this.onOtherDialogueOpened);
      window.addEventListener('ship-open-npc-dialogue', this.onOpenNpcDialogue);
      window.addEventListener('ship-npc-command', this.onNpcCommand);
      window.addEventListener('ship-crew-chatter', this.onCrewChatter);
      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min((deltaMs || 16) / 1000, 0.08);
      const cam = this.el.sceneEl?.camera;
      const roomId = this.getCurrentRoomId();
      const pos = this.el.object3D.position;

      // Hide quick speech bubble after timeout
      if (this.bubbleTimer > 0) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          this.bubbleMesh.visible = false;
        }
      }
      if (this.chatTurnTimer > 0) {
        this.chatTurnTimer -= dt;
        if (this.chatTurnTimer <= 0) {
          this.chatPartnerId = null;
        }
      }

      // Autonomous walking & Follow Me navigation (runs smoothly in real time!)
      let isMoving = false;
      let moveYaw = this.facingRad;
      const shipState = this.isShipCrew ? crewSim.getCrewState(this.profile.id) : undefined;
      const activeEnc = this.isShipCrew ? crewSim.getActiveEncounterFor(this.profile.id) : null;
      const isChattingNow = activeEnc?.stage === 'chatting';
      const isFollowing = shipState ? shipState.mode === 'following' : this.localFollow;

      if (isFollowing && cam && !this.dialogOpen) {
        cam.getWorldPosition(this._camPos);
        const dxToPlayer = this._camPos.x - pos.x;
        const dzToPlayer = this._camPos.z - pos.z;
        const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer);

        if (distToPlayer > 2.25) {
          const approachAngle = Math.atan2(dxToPlayer, dzToPlayer) + this.followAngleOffset * 0.35;
          const desiredX = this._camPos.x - Math.sin(approachAngle) * 1.75;
          const desiredZ = this._camPos.z - Math.cos(approachAngle) * 1.75;
          const mdx = desiredX - pos.x;
          const mdz = desiredZ - pos.z;
          const mDist = Math.hypot(mdx, mdz);
          if (mDist > 0.15) {
            const speed = distToPlayer > 7.5 ? 3.8 : 2.15;
            const step = Math.min(mDist, speed * dt);
            const nx = pos.x + (mdx / mDist) * step;
            const nz = pos.z + (mdz / mDist) * step;
            if (isPointWalkable(roomId, nx, nz) || distToPlayer > 5.0) {
              pos.x = nx;
              pos.z = nz;
              pos.y = getRoomFloorHeight(roomId, nx, nz);
              isMoving = true;
              moveYaw = Math.atan2(mdx, mdz);
              if (this.isShipCrew) {
                crewSim.updateLivePosition(
                  this.profile.id,
                  roomId,
                  nx,
                  nz,
                  (moveYaw * 180) / Math.PI
                );
              }
            }
          }
        }
      } else if (
        shipState &&
        shipState.mode === 'schedule' &&
        !this.dialogOpen &&
        !isChattingNow &&
        !(this.bubbleTimer > 0 && !this.chatPartnerId)
      ) {
        const dx = shipState.targetX - pos.x;
        const dz = shipState.targetZ - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          const speed = 1.25;
          const step = Math.min(dist, speed * dt);
          const nx = pos.x + (dx / dist) * step;
          const nz = pos.z + (dz / dist) * step;
          pos.x = nx;
          pos.z = nz;
          pos.y = getRoomFloorHeight(roomId, nx, nz);
          isMoving = true;
          moveYaw = Math.atan2(dx, dz);
          crewSim.updateLivePosition(
            this.profile.id,
            roomId,
            nx,
            nz,
            (moveYaw * 180) / Math.PI
          );
        } else if (shipState.exitingToRoom) {
          // Reached the exit bulkhead doorway -> transition cleanly into the next compartment!
          crewSim.completeRoomExit(this.profile.id);
          return;
        } else {
          this.baseFacingRad = (shipState.targetFacing * Math.PI) / 180;
        }
      }

      if (cam) {
        cam.getWorldPosition(this._camPos);
        this.el.object3D.getWorldPosition(this._selfPos);
        const camAngle = Math.atan2(
          this._camPos.x - this._selfPos.x,
          this._camPos.z - this._selfPos.z
        );
        this.billboard.rotation.y = camAngle;
        if (this.panelRoot?.object3D) {
          this.panelRoot.object3D.rotation.y = camAngle;
        }

        // If engaged in a crew-to-crew social conversation, face her conversation partner!
        let partnerAngle: number | null = null;
        if (!this.dialogOpen && !isMoving && this.isShipCrew) {
          const pid = isChattingNow && activeEnc
            ? activeEnc.partnerId
            : this.chatTurnTimer > 0
              ? this.chatPartnerId
              : null;
          if (pid) {
            const pState = crewSim.getCrewState(pid);
            if (pState && pState.roomId === roomId) {
              partnerAngle = Math.atan2(pState.x - pos.x, pState.z - pos.z);
            }
          }
        }

        // Turn toward Captain while talking/greeting, face partner during crew chat, face walk yaw while moving
        const desiredFacing = this.dialogOpen
          ? camAngle
          : partnerAngle !== null
            ? partnerAngle
            : this.bubbleTimer > 0
              ? camAngle
              : isMoving
                ? moveYaw
                : isFollowing
                  ? camAngle
                  : this.baseFacingRad;

        let turnDiff = desiredFacing - this.facingRad;
        while (turnDiff > Math.PI) turnDiff -= Math.PI * 2;
        while (turnDiff < -Math.PI) turnDiff += Math.PI * 2;
        this.facingRad += turnDiff * Math.min(1, dt * (this.dialogOpen || isMoving || partnerAngle !== null ? 9 : 3.8));
        if (this.chevronPivot) {
          this.chevronPivot.rotation.y = this.facingRad;
        }

        // Compute camera angle relative to the character's current facing orientation
        let rel = camAngle - this.facingRad;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;

        // Select the matching directional view (0: Front, 1: Right Profile, 2: Back, 3: Left Profile)
        let viewIdx = 0;
        if (Math.abs(rel) <= Math.PI * 0.25) {
          viewIdx = 0;
        } else if (rel < -Math.PI * 0.25 && rel >= -Math.PI * 0.75) {
          viewIdx = 1;
        } else if (Math.abs(rel) > Math.PI * 0.75) {
          viewIdx = 2;
        } else {
          viewIdx = 3;
        }

        if (viewIdx !== this.currentViewIdx && this.dirTextures?.[viewIdx]) {
          this.currentViewIdx = viewIdx;
          this.spriteMat.map = this.dirTextures[viewIdx];
          this.spriteMat.needsUpdate = true;
        }
      }

      // Water buoyancy & gentle walking/swimming bob
      const inWater = isPointInWater(roomId, pos.x, pos.z);
      if (this.shadowMesh) this.shadowMesh.visible = !inWater;
      if (this.ringGroup) {
        this.ringGroup.position.y = inWater ? Math.max(0.02, -pos.y + 0.03) : 0;
      }

      const t = time * 0.002 + this.phaseOffset;
      const walkBob = isMoving ? Math.abs(Math.sin(time * 0.011 + this.phaseOffset)) * 0.048 : 0;
      const waterBob = inWater ? Math.sin(t * 1.4) * 0.045 : Math.sin(t) * 0.015;
      this.spriteMesh.position.y = 0.92 + waterBob + walkBob;
    },
    remove: function () {
      if (hoveredNpcEl === this.el) {
        hoveredNpcId = null;
        hoveredNpcEl = null;
      }
      window.removeEventListener('ship-dialogue-opened', this.onOtherDialogueOpened);
      window.removeEventListener('ship-open-npc-dialogue', this.onOpenNpcDialogue);
      window.removeEventListener('ship-npc-command', this.onNpcCommand);
      window.removeEventListener('ship-crew-chatter', this.onCrewChatter);
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
      if (this.bubbleMat?.map) this.bubbleMat.map.dispose();
      if (this.dirTextures) {
        this.dirTextures.forEach((tex: any) => tex?.dispose?.());
      }
    },
  });

  // 20. Low-Poly Floating Service / Botanical / Medical Ship Drone Entity
  AFRAME.registerComponent('ship-drone', {
    schema: {
      name: { type: 'string', default: 'Drone Spark-4' },
      accent: { type: 'color', default: '#38bdf8' },
      patrolAxis: { type: 'string', default: 'z' },
      patrolRange: { type: 'number', default: 2.2 },
      height: { type: 'number', default: 1.55 },
      greeting: { type: 'string', default: 'Beep-beep! Deck scan complete, Captain — all systems clear.' },
    },
    init: function () {
      const group = new THREE.Group();
      const accentColor = new THREE.Color(this.data.accent);
      this.basePos = this.el.object3D.position.clone();
      this.bubbleTimer = 0;
      this._camPos = new THREE.Vector3();
      this._selfPos = new THREE.Vector3();

      const shellMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.45,
        roughness: 0.3,
      });
      const darkMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.78,
        roughness: 0.32,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.6,
      });

      this.body = new THREE.Group();
      group.add(this.body);

      // Composite 6-part low-poly spherical helper bot
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 2), shellMat);
      this.body.add(core);

      const equatorialBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 24), darkMat);
      equatorialBand.rotation.x = Math.PI / 2;
      this.body.add(equatorialBand);

      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), darkMat);
      visor.rotation.x = Math.PI / 2;
      visor.position.set(0, 0.02, 0.24);
      this.body.add(visor);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), eyeMat);
      eye.position.set(0, 0.02, 0.27);
      this.body.add(eye);

      // Twin side stabilizer winglets
      [-0.34, 0.34].forEach((sideX) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.16), darkMat);
        wing.position.set(sideX, 0, 0);
        this.body.add(wing);
      });

      // Lower hover thruster ring
      const thruster = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), eyeMat);
      thruster.rotation.x = Math.PI / 2;
      thruster.position.y = -0.26;
      this.body.add(thruster);

      // Greeting bubble billboard
      this.bubbleMat = new THREE.MeshBasicMaterial({
        map: createSpeechBubbleTexture(this.data.name, 'Ship Drone', this.data.greeting, this.data.accent),
        transparent: true,
        side: THREE.DoubleSide,
      });
      this.bubbleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.5), this.bubbleMat);
      this.bubbleMesh.position.set(0, 0.72, 0);
      this.bubbleMesh.visible = false;
      group.add(this.bubbleMesh);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');

      this.onClick = () => {
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(680, 980);
        this.bubbleMesh.visible = true;
        this.bubbleTimer = 5.2;
      };
      this.el.addEventListener('click', this.onClick);
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      const t = time * 0.001;
      const obj = this.el.object3D;

      // Smooth gentle patrol & hover bobbing
      const offset = Math.sin(t * 0.45) * this.data.patrolRange;
      if (this.data.patrolAxis === 'z') {
        obj.position.z = this.basePos.z + offset;
      } else if (this.data.patrolAxis === 'x') {
        obj.position.x = this.basePos.x + offset;
      } else if (this.data.patrolAxis === 'circle') {
        obj.position.x = this.basePos.x + Math.cos(t * 0.5) * this.data.patrolRange;
        obj.position.z = this.basePos.z + Math.sin(t * 0.5) * this.data.patrolRange;
      }
      obj.position.y = this.data.height + Math.sin(t * 2.2) * 0.08;

      const cam = this.el.sceneEl?.camera;
      if (cam) {
        cam.getWorldPosition(this._camPos);
        obj.getWorldPosition(this._selfPos);
        const angle = Math.atan2(
          this._camPos.x - this._selfPos.x,
          this._camPos.z - this._selfPos.z
        );
        this.body.rotation.y = THREE.MathUtils.damp(this.body.rotation.y, angle, 3.5, dt);
        this.bubbleMesh.rotation.y = angle;
      }

      if (this.bubbleTimer > 0) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          this.bubbleMesh.visible = false;
        }
      }
    },
    remove: function () {
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 21. Hydroponics Central Garden Pond (Animated GLSL Shimmering Water + Lily Pads + Blossoms + Mist Fountain)
  AFRAME.registerComponent('hydroponic-pond', {
    init: function () {
      const group = new THREE.Group();

      const rimMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.42,
        roughness: 0.55,
      });
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.15,
        roughness: 0.78,
      });
      const glowTrimMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
      });

      // Outer terraced stone/titanium basin wall
      const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.18, 12, 36), rimMat);
      outerRim.rotation.x = Math.PI / 2;
      outerRim.position.y = 0.16;
      group.add(outerRim);

      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.028, 8, 36), glowTrimMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.y = 0.22;
      group.add(glowRing);

      // Dark pebble basin bed
      const bed = new THREE.Mesh(
        new THREE.CylinderGeometry(1.72, 1.72, 0.08, 32),
        new THREE.MeshStandardMaterial({ color: 0x0b2524, roughness: 0.9 })
      );
      bed.position.y = 0.04;
      group.add(bed);

      // Animated GLSL rippling water disc
      this.waterUniforms = {
        uTime: { value: 0 },
      };
      const waterMat = new THREE.ShaderMaterial({
        uniforms: this.waterUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float r = length(p);
            float ripple1 = sin(r * 42.0 - uTime * 2.8) * 0.5 + 0.5;
            float ripple2 = sin((p.x * 16.0 + p.y * 12.0) + uTime * 1.4) * 0.5 + 0.5;
            vec3 deep = vec3(0.05, 0.25, 0.30);
            vec3 shallow = vec3(0.14, 0.56, 0.52);
            vec3 foam = vec3(0.65, 0.95, 0.90);
            vec3 col = mix(deep, shallow, ripple2 * 0.65 + (1.0 - r * 1.6) * 0.35);
            col = mix(col, foam, smoothstep(0.76, 0.96, ripple1) * (1.0 - r * 1.5) * 0.45);
            gl_FragColor = vec4(col, 0.88);
          }
        `,
        transparent: true,
      });

      const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(1.66, 36), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = 0.2;
      group.add(waterMesh);

      // Decorative mossy stepping stones inside/around pond
      const rocks = [
        { x: -0.95, z: -0.55, r: 0.28 },
        { x: 1.05, z: 0.45, r: 0.24 },
        { x: 0.42, z: -1.05, r: 0.22 },
      ];
      rocks.forEach((rk) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rk.r, 0), stoneMat);
        rock.scale.set(1.2, 0.65, 1.0);
        rock.position.set(rk.x, 0.2, rk.z);
        group.add(rock);
      });

      // Floating green lily pads + lotus blossoms
      const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
      const flowerMat = new THREE.MeshStandardMaterial({
        color: 0xf9a8d4,
        emissive: 0xf472b6,
        emissiveIntensity: 0.35,
      });
      const pads = [
        { x: -0.62, z: 0.68, s: 0.24, flower: true },
        { x: -0.22, z: 0.92, s: 0.19, flower: false },
        { x: 0.72, z: -0.45, s: 0.26, flower: true },
        { x: 0.95, z: -0.1, s: 0.17, flower: false },
      ];
      pads.forEach((pd) => {
        const pad = new THREE.Mesh(
          new THREE.CircleGeometry(pd.s, 14, 0.25, Math.PI * 1.85),
          padMat
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(pd.x, 0.215, pd.z);
        group.add(pad);
        if (pd.flower) {
          const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), flowerMat);
          blossom.position.set(pd.x, 0.26, pd.z);
          group.add(blossom);
        }
      });

      // Central Zen Water Fountain Spire
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.45, 12), rimMat);
      spout.position.y = 0.26;
      group.add(spout);

      this.mistCrown = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.48, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xa7f3d0,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.mistCrown.position.y = 0.56;
      group.add(this.mistCrown);

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      this.waterUniforms.uTime.value = time * 0.001;
      this.mistCrown.rotation.y = time * 0.0008;
      this.mistCrown.scale.setScalar(0.95 + Math.sin(time * 0.003) * 0.08);
    },
  });

  // 22. Sculpted Low-Poly Botanical Tree (Composite 8-Part Trunk, Branches & Multi-Tone Foliage)
  AFRAME.registerComponent('garden-tree', {
    schema: {
      scale: { type: 'number', default: 1.0 },
      tint: { type: 'color', default: '#22c55e' },
    },
    init: function () {
      const group = new THREE.Group();
      const s = this.data.scale;

      const barkMat = new THREE.MeshStandardMaterial({
        color: 0x5c4033,
        roughness: 0.88,
        metalness: 0.05,
      });
      const leafMain = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.data.tint),
        roughness: 0.72,
        metalness: 0.05,
        flatShading: true,
      });
      const leafLight = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.data.tint).offsetHSL(0.03, 0.05, 0.1),
        roughness: 0.68,
        metalness: 0.05,
        flatShading: true,
      });

      // Raised planter ring at base
      const planter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55 * s, 0.62 * s, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: 0x263244, metalness: 0.5, roughness: 0.45 })
      );
      planter.position.y = 0.12;
      group.add(planter);

      // Tapered trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.2 * s, 1.55 * s, 8), barkMat);
      trunk.position.y = 0.88 * s;
      group.add(trunk);

      // Two angled branches
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.85 * s, 7), barkMat);
      b1.position.set(0.28 * s, 1.48 * s, 0.1 * s);
      b1.rotation.z = -0.62;
      group.add(b1);

      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.78 * s, 7), barkMat);
      b2.position.set(-0.26 * s, 1.42 * s, -0.14 * s);
      b2.rotation.z = 0.58;
      group.add(b2);

      // Multi-cluster low-poly foliage canopy
      this.canopy = new THREE.Group();
      this.canopy.position.y = 1.95 * s;
      const puffs = [
        { x: 0, y: 0.35, z: 0, r: 0.72, mat: leafMain },
        { x: 0.52, y: -0.05, z: 0.22, r: 0.54, mat: leafLight },
        { x: -0.48, y: -0.08, z: -0.2, r: 0.52, mat: leafMain },
        { x: 0.12, y: 0.08, z: -0.48, r: 0.46, mat: leafLight },
        { x: -0.16, y: 0.02, z: 0.46, r: 0.48, mat: leafMain },
      ];
      puffs.forEach((pf) => {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(pf.r * s, 1), pf.mat);
        crown.position.set(pf.x * s, pf.y * s, pf.z * s);
        this.canopy.add(crown);
      });
      group.add(this.canopy);

      this.phase = Math.random() * Math.PI * 2;
      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      const t = time * 0.001 + this.phase;
      this.canopy.rotation.z = Math.sin(t * 0.9) * 0.025;
      this.canopy.rotation.x = Math.cos(t * 0.7) * 0.018;
    },
  });

  // 23. Vertical Sci-Fi Hydroponic Grow Tower
  AFRAME.registerComponent('hydroponic-tower', {
    init: function () {
      const group = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x243245,
        metalness: 0.72,
        roughness: 0.35,
      });
      const growLightMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      });
      const herbMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.7,
        flatShading: true,
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.32, 12), frameMat);
      base.position.y = 0.16;
      group.add(base);

      const coreLight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.7, 12), growLightMat);
      coreLight.position.y = 1.65;
      group.add(coreLight);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.18, 12), frameMat);
      cap.position.y = 3.05;
      group.add(cap);

      // 4 Terraced hydroponic trays filled with lush herbs
      [0.75, 1.35, 1.95, 2.55].forEach((y, idx) => {
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.14, 12), frameMat);
        tray.position.y = y;
        group.add(tray);

        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + idx * 0.6;
          const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), herbMat);
          tuft.position.set(Math.cos(a) * 0.34, y + 0.12, Math.sin(a) * 0.34);
          group.add(tuft);
        }
      });

      this.el.setObject3D('mesh', group);
    },
  });

  // 24. Gentle Golden Garden Firefly Motes (Scalable across the 30m x 26m Botanical Bio-Dome)
  AFRAME.registerComponent('garden-fireflies', {
    schema: {
      count: { type: 'number', default: 90 },
      spreadX: { type: 'number', default: 24 },
      spreadZ: { type: 'number', default: 20 },
    },
    init: function () {
      const count = this.data.count;
      const geo = new THREE.SphereGeometry(0.032, 6, 6);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.78,
      });
      const inst = new THREE.InstancedMesh(geo, mat, count);
      inst.frustumCulled = false;

      this.seeds = new Float32Array(count * 4);
      this.dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const sx = (Math.random() - 0.5) * this.data.spreadX;
        const sz = (Math.random() - 0.5) * this.data.spreadZ;
        const groundY = getHydroponicsHeight(sx, sz);
        this.seeds[i * 4] = sx;
        this.seeds[i * 4 + 1] = groundY + 0.75 + Math.random() * 2.8;
        this.seeds[i * 4 + 2] = sz;
        this.seeds[i * 4 + 3] = Math.random() * Math.PI * 2;
      }

      this.inst = inst;
      this.count = count;
      this.el.setObject3D('mesh', inst);
    },
    tick: function (time: number) {
      const t = time * 0.001;
      for (let i = 0; i < this.count; i++) {
        const bx = this.seeds[i * 4];
        const by = this.seeds[i * 4 + 1];
        const bz = this.seeds[i * 4 + 2];
        const ph = this.seeds[i * 4 + 3];
        this.dummy.position.set(
          bx + Math.sin(t * 0.55 + ph) * 0.48,
          by + Math.sin(t * 1.1 + ph * 1.7) * 0.25,
          bz + Math.cos(t * 0.5 + ph) * 0.48
        );
        const s = 0.75 + Math.sin(t * 2.4 + ph) * 0.35;
        this.dummy.scale.setScalar(s);
        this.dummy.updateMatrix();
        this.inst.setMatrixAt(i, this.dummy.matrix);
      }
      this.inst.instanceMatrix.needsUpdate = true;
    },
  });

  // 25. Galley Counter & Interactive Beverage Synthesizer (Lounge & Galley)
  AFRAME.registerComponent('galley-counter', {
    init: function () {
      const group = new THREE.Group();
      this.drinkIndex = 0;
      this.drinks = [
        { name: 'Aurora Espresso', color: 0x78350f, desc: 'Fresh-roasted double shot · 78 °C' },
        { name: 'Bio-Dome Mint Tea', color: 0x10b981, desc: 'Picked fresh in Hydroponics · 72 °C' },
        { name: 'Starlight Spiced Cocoa', color: 0x9a3412, desc: 'With cinnamon & velvet cream · 75 °C' },
      ];

      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x4a3525,
        roughness: 0.62,
        metalness: 0.12,
      });
      const counterTopMat = new THREE.MeshStandardMaterial({
        color: 0xd6d3d1,
        roughness: 0.28,
        metalness: 0.35,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.82,
        roughness: 0.28,
      });
      const warmGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      });

      // Main bar counter base & stone top
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.96, 0.92), woodMat);
      base.position.set(0, 0.48, 0);
      group.add(base);

      const top = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.08, 1.08), counterTopMat);
      top.position.set(0, 1.0, 0.05);
      group.add(top);

      // Under-counter warm amber strip
      const underStrip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 0.04), warmGlowMat);
      underStrip.position.set(0, 0.9, 0.5);
      group.add(underStrip);

      // Back beverage synthesizer machine alcove
      const machine = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.52), steelMat);
      machine.position.set(0, 1.46, -0.2);
      group.add(machine);

      const alcoveGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), warmGlowMat);
      alcoveGlow.position.set(0, 1.38, 0.07);
      group.add(alcoveGlow);

      // Fresh brewed ceramic mug on the counter
      const mugGroup = new THREE.Group();
      mugGroup.position.set(0, 1.12, 0.26);
      const mugBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.052, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      mugGroup.add(mugBody);
      this.liquidMat = new THREE.MeshStandardMaterial({
        color: this.drinks[0].color,
        roughness: 0.15,
      });
      const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), this.liquidMat);
      liquid.rotation.x = -Math.PI / 2;
      liquid.position.y = 0.068;
      mugGroup.add(liquid);
      group.add(mugGroup);
      this.mugGroup = mugGroup;

      // 3 Sleek Bar Stools in front of counter
      [-1.4, 0, 1.4].forEach((sx) => {
        const stool = new THREE.Group();
        stool.position.set(sx, 0, 0.88);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.66, 12), steelMat);
        leg.position.y = 0.33;
        stool.add(leg);
        const cushion = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.09, 16),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
        );
        cushion.position.y = 0.7;
        stool.add(cushion);
        group.add(stool);
      });

      this.el.setObject3D('mesh', group);

      this.onBrew = () => {
        this.drinkIndex = (this.drinkIndex + 1) % this.drinks.length;
        const d = this.drinks[this.drinkIndex];
        this.liquidMat.color.setHex(d.color);
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(460, 760);

        const screen = document.querySelector('#galleyMenuScreen') as any;
        if (screen) {
          screen.setAttribute('console-display', {
            title: 'GALLEY · SYNTHESIZER',
            line1: `Served: ${d.name}`,
            line2: d.desc,
            line3: 'Press button to brew another beverage',
            accent: '#fbbf24',
            graph: 'bars',
          });
        }
      };
      window.addEventListener('ship-brew-drink', this.onBrew);
    },
    remove: function () {
      window.removeEventListener('ship-brew-drink', this.onBrew);
    },
  });

  // 26. Cozy Lounge Social Table & Curved Booth Seating
  AFRAME.registerComponent('lounge-booth', {
    init: function () {
      const group = new THREE.Group();

      const tableTopMat = new THREE.MeshStandardMaterial({
        color: 0x5c4033,
        roughness: 0.45,
        metalness: 0.15,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.72,
        roughness: 0.35,
      });
      const fabricMat = new THREE.MeshStandardMaterial({
        color: 0x3b4d66,
        roughness: 0.82,
        metalness: 0.05,
      });

      // Round dining / social table
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.74, 14), frameMat);
      ped.position.y = 0.37;
      group.add(ped);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 24), tableTopMat);
      top.position.y = 0.76;
      group.add(top);

      // Warm table lantern centerpiece + two mugs
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 0.22, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.2,
        })
      );
      lamp.position.y = 0.9;
      group.add(lamp);

      [
        [-0.36, 0.22],
        [0.34, -0.26],
      ].forEach(([mx, mz]) => {
        const mug = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.042, 0.11, 12),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })
        );
        mug.position.set(mx, 0.85, mz);
        group.add(mug);
      });

      // Curved sofa bench behind table
      const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.68), fabricMat);
      sofaSeat.position.set(0, 0.26, -1.16);
      group.add(sofaSeat);

      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 0.18), fabricMat);
      sofaBack.position.set(0, 0.72, -1.44);
      group.add(sofaBack);

      // Opposite cozy armchair
      const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.62), fabricMat);
      chairSeat.position.set(0, 0.25, 1.15);
      group.add(chairSeat);

      const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.14), fabricMat);
      chairBack.position.set(0, 0.65, 1.42);
      group.add(chairBack);

      this.el.setObject3D('mesh', group);
    },
  });

  // 27. Hydroponics Climate Lighting Mood Switcher
  AFRAME.registerComponent('garden-climate-controller', {
    init: function () {
      this.mode = 0;
      this.modes = [
        { name: 'Morning Sunlight', hemi: '#d1fae5', point: '#fef3c7', accent: '#34d399' },
        { name: 'Golden Sunset', hemi: '#fed7aa', point: '#fb923c', accent: '#f59e0b' },
        { name: 'Bioluminescence', hemi: '#a5f3fc', point: '#34d399', accent: '#22d3ee' },
      ];
      this.onCycle = () => {
        this.mode = (this.mode + 1) % this.modes.length;
        const m = this.modes[this.mode];
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(440 + this.mode * 90, 680 + this.mode * 90);

        const hemiEl = document.querySelector('#gardenHemiLight');
        const sunEl = document.querySelector('#gardenSunLight');
        if (hemiEl) hemiEl.setAttribute('light', `type: hemisphere; color: ${m.hemi}; groundColor: #12291e; intensity: 1.02`);
        if (sunEl) sunEl.setAttribute('light', `type: point; color: ${m.point}; intensity: 2.3; distance: 34`);
      };
      window.addEventListener('ship-cycle-garden', this.onCycle);
    },
    remove: function () {
      window.removeEventListener('ship-cycle-garden', this.onCycle);
    },
  });

  // 28. Massive Sculpted Multi-Biome 30m x 26m Botanical Terrain Mesh (Forest, Fields, Water Basin, Hills)
  AFRAME.registerComponent('botanical-terrain', {
    init: function () {
      const width = 30;
      const depth = 26;
      const segW = 72;
      const segD = 64;
      const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getHydroponicsHeight(vx, vz);
        pos.setY(i, vy);

        // Multi-zone biome shading blended with grass texture
        if (vx > 10.6) {
          // East arrival stone terrace
          col.setRGB(0.66, 0.72, 0.76);
        } else if (vy < -0.18) {
          // Lagoon underwater pebble bed
          col.setRGB(0.28, 0.45, 0.44);
        } else if (vy < 0.04 && Math.hypot(vx - 3.4, vz - 4.4) < 6.4) {
          // Warm sandy/pebble lakeside beach shore
          col.setRGB(0.84, 0.82, 0.64);
        } else if (vy > 1.45) {
          // Sunlit alpine hilltop emerald & warm meadow highlights
          col.setRGB(0.76, 0.94, 0.64);
        } else if (vx < -0.5 && vz < -0.5) {
          // Deep mossy Forest Zone
          col.setRGB(0.56, 0.82, 0.58);
        } else if (vx >= -0.5 && vz < -0.5) {
          // Golden sunlit Fields & Meadow Zone
          col.setRGB(0.92, 0.96, 0.64);
        } else {
          // Lush park grass slopes
          col.setRGB(0.74, 0.92, 0.66);
        }

        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: getGrassTexture(12, 10),
        vertexColors: true,
        roughness: 0.86,
        metalness: 0.04,
      });

      const mesh = new THREE.Mesh(geo, mat);
      this.el.setObject3D('mesh', mesh);
    },
  });

  // 29. Large Botanical Lagoon, Arched Wooden Footbridge, Lily Pads, Reeds & Hillside Cascade (Water Zone)
  AFRAME.registerComponent('garden-lagoon', {
    init: function () {
      const group = new THREE.Group();

      // Animated GLSL shimmering lagoon surface (sits cleanly at y = -0.14 inside the sculpted valley)
      this.waterUniforms = { uTime: { value: 0 } };
      const waterMat = new THREE.ShaderMaterial({
        uniforms: this.waterUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float r = length(p);
            float ripple1 = sin(r * 46.0 - uTime * 2.4) * 0.5 + 0.5;
            float ripple2 = sin((p.x * 20.0 + p.y * 16.0) + uTime * 1.5) * 0.5 + 0.5;
            vec3 deep = vec3(0.04, 0.24, 0.34);
            vec3 shallow = vec3(0.12, 0.56, 0.54);
            vec3 foam = vec3(0.72, 0.96, 0.94);
            vec3 col = mix(deep, shallow, ripple2 * 0.62 + (1.0 - r * 1.5) * 0.38);
            col = mix(col, foam, smoothstep(0.76, 0.96, ripple1) * (1.0 - r * 1.35) * 0.42);
            gl_FragColor = vec4(col, 0.86);
          }
        `,
        transparent: true,
      });

      const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(5.1, 48), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.scale.set(1.08, 0.86, 1);
      waterMesh.position.set(3.4, -0.14, 4.4);
      group.add(waterMesh);

      // Walkable arched wooden footbridge crossing the western neck of the lagoon (x = 0, z in [2.1..6.7])
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5233, roughness: 0.72, metalness: 0.08 });
      const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3120, roughness: 0.78 });
      const plankCount = 15;
      for (let i = 0; i < plankCount; i++) {
        const frac = i / (plankCount - 1);
        const pz = 2.1 + frac * 4.6;
        const arcY = 0.14 + Math.cos(((pz - 4.4) / 2.3) * (Math.PI / 2)) * 0.28;
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.27), woodMat);
        plank.position.set(0, arcY - 0.04, pz);
        group.add(plank);

        if (i % 3 === 0) {
          [-0.88, 0.88].forEach((rx) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 8), postMat);
            post.position.set(rx, arcY + 0.38, pz);
            group.add(post);
          });
        }
      }
      // Side handrails along the footbridge
      [-0.88, 0.88].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4.6), postMat);
        rail.position.set(rx, 0.96, 4.4);
        group.add(rail);
      });

      // Shoreline mossy boulders & lakeside cattail reeds
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x526072, roughness: 0.82, flatShading: true });
      const boulders = [
        { x: 7.4, z: 3.1, s: 0.65 },
        { x: 6.8, z: 6.4, s: 0.55 },
        { x: 2.1, z: 7.4, s: 0.6 },
        { x: 1.5, z: 1.4, s: 0.48 },
        { x: 5.5, z: 1.3, s: 0.52 },
        { x: -1.6, z: 5.8, s: 0.78 },
      ];
      boulders.forEach((b) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(b.s, 0), stoneMat);
        rock.scale.set(1.25, 0.68, 1.0);
        rock.position.set(b.x, getHydroponicsHeight(b.x, b.z) + b.s * 0.22, b.z);
        group.add(rock);
      });

      // Floating lily pads + pink/white lotus blossoms on the lagoon
      const padMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
      const flowerMat = new THREE.MeshStandardMaterial({
        color: 0xf9a8d4,
        emissive: 0xf472b6,
        emissiveIntensity: 0.35,
      });
      const pads = [
        { x: 2.4, z: 3.5, s: 0.36, flower: true },
        { x: 3.1, z: 3.1, s: 0.26, flower: false },
        { x: 4.9, z: 5.3, s: 0.38, flower: true },
        { x: 5.4, z: 4.7, s: 0.24, flower: false },
        { x: 3.8, z: 6.1, s: 0.32, flower: true },
        { x: 2.2, z: 5.4, s: 0.28, flower: false },
      ];
      pads.forEach((pd) => {
        const pad = new THREE.Mesh(new THREE.CircleGeometry(pd.s, 14, 0.25, Math.PI * 1.85), padMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(pd.x, -0.125, pd.z);
        group.add(pad);
        if (pd.flower) {
          const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), flowerMat);
          blossom.position.set(pd.x, -0.06, pd.z);
          group.add(blossom);
        }
      });

      // Central lagoon water fountain spire + gentle animated mist plume
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.55, 12), stoneMat);
      spout.position.set(3.8, -0.05, 4.4);
      group.add(spout);

      this.mistCrown = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.72, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xa7f3d0,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.mistCrown.position.set(3.8, 0.42, 4.4);
      group.add(this.mistCrown);

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      this.waterUniforms.uTime.value = time * 0.001;
      this.mistCrown.rotation.y = time * 0.0008;
      this.mistCrown.scale.setScalar(0.94 + Math.sin(time * 0.003) * 0.09);
    },
  });

  // 30. Instanced Golden Meadow & Wildflower Patches (Fields Zone)
  AFRAME.registerComponent('garden-meadow-patch', {
    init: function () {
      const group = new THREE.Group();
      const stalkCount = 240;
      const flowerCount = 130;

      const stalkGeo = new THREE.ConeGeometry(0.055, 0.42, 5);
      const stalkMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78, flatShading: true });
      const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, stalkCount);

      const flowerGeo = new THREE.OctahedronGeometry(0.085, 0);
      const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.55, flatShading: true });
      const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

      const dummy = new THREE.Object3D();
      const palette = [
        new THREE.Color(0xfef08a),
        new THREE.Color(0xc084fc),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0xfb7185),
        new THREE.Color(0xf8fafc),
      ];

      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < stalkCount; i++) {
        const fx = 0.6 + rand() * 9.0;
        const fz = -9.6 + rand() * 7.8;
        const fy = getHydroponicsHeight(fx, fz);
        dummy.position.set(fx, fy + 0.19, fz);
        dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
        const s = 0.75 + rand() * 0.65;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        stalks.setMatrixAt(i, dummy.matrix);
      }

      for (let i = 0; i < flowerCount; i++) {
        // Scatter flowers across Fields Zone and sunny Hill slopes
        const onHill = i > 85;
        const fx = onHill ? -11.5 + rand() * 8.5 : 0.4 + rand() * 9.4;
        const fz = onHill ? 3.5 + rand() * 7.5 : -9.8 + rand() * 8.4;
        const fy = getHydroponicsHeight(fx, fz);
        dummy.position.set(fx, fy + 0.24, fz);
        dummy.rotation.set(rand(), rand(), rand());
        const s = 0.75 + rand() * 0.6;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        flowers.setMatrixAt(i, dummy.matrix);
        flowers.setColorAt(i, palette[i % palette.length]);
      }

      group.add(stalks);
      group.add(flowers);
      this.el.setObject3D('mesh', group);
    },
  });

  // 31. Botanical Park Zone Wayfinding Signpost
  AFRAME.registerComponent('garden-signpost', {
    schema: {
      title: { type: 'string', default: 'FOREST ZONE' },
      subtitle: { type: 'string', default: 'Shaded conifer and fern grove' },
      accent: { type: 'color', default: '#34d399' },
    },
    init: function () {
      const group = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.48, 10), postMat);
      post.position.y = 0.74;
      group.add(post);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 0.08), postMat);
      frame.position.set(0, 1.56, 0);
      group.add(frame);

      const tex = createZoneSignTexture(this.data.title, this.data.subtitle, this.data.accent);
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.45), faceMat);
      front.position.set(0, 1.56, 0.045);
      group.add(front);

      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.45), faceMat);
      back.rotation.y = Math.PI;
      back.position.set(0, 1.56, -0.045);
      group.add(back);

      this.el.setObject3D('mesh', group);
    },
  });

  // 32. Dynamic Autonomous & Persistent Ship Crew Spawner (Renders whichever of the 6 ship crew are currently in this room!)
  AFRAME.registerComponent('room-crew-manager', {
    schema: {
      roomId: { type: 'string', default: 'bridge' },
    },
    init: function () {
      this.spawnedMap = new Map<string, HTMLElement>();

      this.syncCrew = () => {
        const roomId = this.data.roomId as RoomId;
        const present = crewSim.getCrewInRoom(roomId);
        const presentIds = new Set(present.map((c) => c.id));
        let changed = false;

        // Remove crew who walked out through a doorway into another room
        this.spawnedMap.forEach((el: HTMLElement, id: string) => {
          if (!presentIds.has(id)) {
            if (el.parentNode) el.parentNode.removeChild(el);
            this.spawnedMap.delete(id);
            changed = true;
          }
        });

        // Spawn crew currently in (or newly arriving to) this compartment
        present.forEach((st) => {
          if (!this.spawnedMap.has(st.id)) {
            const crewEl = document.createElement('a-entity');
            const y = getRoomFloorHeight(roomId, st.x, st.z);
            crewEl.setAttribute('position', `${st.x.toFixed(2)} ${y.toFixed(2)} ${st.z.toFixed(2)}`);
            crewEl.setAttribute('crew-sprite', `profileId: ${st.id}; facing: ${st.facing}`);
            this.el.appendChild(crewEl);
            this.spawnedMap.set(st.id, crewEl);
            changed = true;
          }
        });

        if (changed) {
          window.requestAnimationFrame(() => {
            const sceneEl = this.el.sceneEl;
            if (!sceneEl) return;
            sceneEl.querySelectorAll('[raycaster]').forEach((rcEl: any) => {
              rcEl.components?.raycaster?.refreshObjects?.();
            });
          });
        }
      };

      this.unsubscribe = crewSim.subscribe(this.syncCrew);
      this.syncCrew();
    },
    remove: function () {
      this.unsubscribe?.();
      this.spawnedMap?.clear?.();
    },
  });

  // 33. Universal 3D Spatial Context Command Menu & 3D VR Crew Locator (Quest B Right / Y Left & Desktop C / Right-Click / Dock Button!)
  AFRAME.registerComponent('context-command-menu', {
    init: function () {
      this.isOpen = false;
      this.locatorOpen = false;
      this._camPos = new THREE.Vector3();
      this._camDir = new THREE.Vector3();
      this._camQuat = new THREE.Quaternion();
      this.activeItems = [] as Array<{
        label: string;
        sublabel: string;
        accent: string;
        isClose?: boolean;
        onSelect: () => void;
      }>;

      const root = document.createElement('a-entity') as any;
      root.setAttribute('visible', 'false');
      this.el.appendChild(root);
      this.root = root;

      // Header Plaque (depthTest: false + high renderOrder so NPCs or walls NEVER occlude it in VR!)
      const headerEl = document.createElement('a-plane') as any;
      headerEl.setAttribute('width', '1.56');
      headerEl.setAttribute('height', '0.32');
      headerEl.setAttribute('position', '0 0.58 0');
      headerEl.setAttribute('material', 'shader: flat; transparent: true; side: double; depthTest: false; depthWrite: false');
      root.appendChild(headerEl);
      this.headerEl = headerEl;

      // 7 Reusable Interactive Command Slots
      const MAX_SLOTS = 7;
      this.slots = [];
      for (let i = 0; i < MAX_SLOTS; i++) {
        const btn = document.createElement('a-plane') as any;
        btn.setAttribute('width', '1.56');
        btn.setAttribute('height', '0.22');
        btn.setAttribute('position', `0 ${(0.28 - i * 0.242).toFixed(3)} 0.01`);
        btn.setAttribute('material', 'shader: flat; transparent: true; side: double; depthTest: false; depthWrite: false');
        btn.setAttribute('visible', 'false');

        const setTex = (
          label: string,
          sublabel: string,
          accent: string,
          hovered: boolean,
          isClose: boolean
        ) => {
          const mesh = btn.getObject3D('mesh');
          if (!mesh) return;
          mesh.renderOrder = 1802;
          if (mesh.material.map) mesh.material.map.dispose();
          mesh.material.map = createContextMenuItemTexture(label, sublabel, accent, hovered, isClose);
          mesh.material.needsUpdate = true;
        };

        btn.addEventListener('mouseenter', () => {
          const item = this.activeItems[i];
          if (!item || !this.isOpen || this.locatorOpen) return;
          setTex(item.label, item.sublabel, item.accent, true, Boolean(item.isClose));
        });
        btn.addEventListener('mouseleave', () => {
          const item = this.activeItems[i];
          if (!item || !this.isOpen || this.locatorOpen) return;
          setTex(item.label, item.sublabel, item.accent, false, Boolean(item.isClose));
        });
        btn.addEventListener('click', (evt: Event) => {
          evt.stopPropagation();
          const item = this.activeItems[i];
          if (!item || !this.isOpen || this.locatorOpen) return;
          shipAudio.unlockIfEnabled();
          if (item.isClose) {
            shipAudio.playChime(360, 260);
            this.closeMenu();
          } else {
            shipAudio.playChime(540, 820);
            this.closeMenu();
            item.onSelect();
          }
        });

        root.appendChild(btn);
        this.slots.push({ el: btn, setTex });
      }

      // Dedicated 3D Holographic Crew Locator Board (always rendered cleanly on top in VR — never hidden behind NPCs!)
      const locatorBoardEl = document.createElement('a-plane') as any;
      locatorBoardEl.setAttribute('width', '2.04');
      locatorBoardEl.setAttribute('height', '1.53');
      locatorBoardEl.setAttribute('position', '0 0.14 0');
      locatorBoardEl.setAttribute(
        'material',
        'shader: flat; transparent: true; side: double; depthTest: false; depthWrite: false'
      );
      locatorBoardEl.setAttribute('visible', 'false');
      root.appendChild(locatorBoardEl);
      this.locatorBoardEl = locatorBoardEl;

      const locatorCloseEl = document.createElement('a-plane') as any;
      locatorCloseEl.setAttribute('width', '1.18');
      locatorCloseEl.setAttribute('height', '0.23');
      locatorCloseEl.setAttribute('position', '0 -0.78 0.02');
      locatorCloseEl.setAttribute(
        'material',
        'shader: flat; transparent: true; side: double; depthTest: false; depthWrite: false'
      );
      locatorCloseEl.setAttribute('visible', 'false');

      const setLocatorCloseTex = (hovered: boolean) => {
        const mesh = locatorCloseEl.getObject3D('mesh');
        if (!mesh) return;
        mesh.renderOrder = 1805;
        if (mesh.material.map) mesh.material.map.dispose();
        mesh.material.map = createContextMenuItemTexture('CLOSE CREW LOCATOR', '', '#38bdf8', hovered, true);
        mesh.material.needsUpdate = true;
      };
      this.setLocatorCloseTex = setLocatorCloseTex;

      locatorCloseEl.addEventListener('mouseenter', () => {
        if (!this.locatorOpen) return;
        setLocatorCloseTex(true);
      });
      locatorCloseEl.addEventListener('mouseleave', () => {
        if (!this.locatorOpen) return;
        setLocatorCloseTex(false);
      });
      locatorCloseEl.addEventListener('click', (evt: Event) => {
        evt.stopPropagation();
        if (!this.locatorOpen) return;
        shipAudio.unlockIfEnabled();
        shipAudio.playChime(360, 260);
        this.closeMenu();
      });
      root.appendChild(locatorCloseEl);
      this.locatorCloseEl = locatorCloseEl;

      this.refreshRaycasters = () => {
        window.requestAnimationFrame(() => {
          const sceneEl = this.el.sceneEl;
          if (!sceneEl) return;
          sceneEl.querySelectorAll('[raycaster]').forEach((rcEl: any) => {
            rcEl.components?.raycaster?.refreshObjects?.();
          });
        });
      };

      // Helper to position floating 3D panel directly in front of camera at eye level
      this.placeInFrontOfCamera = (distance: number, yOffset: number) => {
        const cam = this.el.sceneEl?.camera;
        if (!cam) return false;
        cam.getWorldPosition(this._camPos);
        cam.getWorldQuaternion(this._camQuat);
        this._camDir.set(0, 0, -1).applyQuaternion(this._camQuat);
        this._camDir.y = 0;
        if (this._camDir.lengthSq() < 0.001) this._camDir.set(0, 0, -1);
        this._camDir.normalize();

        const mx = this._camPos.x + this._camDir.x * distance;
        const my = this._camPos.y + yOffset;
        const mz = this._camPos.z + this._camDir.z * distance;
        const faceYaw = Math.atan2(this._camPos.x - mx, this._camPos.z - mz);

        this.root.object3D.position.set(mx, my, mz);
        this.root.object3D.rotation.set(0, faceYaw, 0);
        return true;
      };

      // Detect if player's Quest laser pointer OR Desktop mouse cursor is currently pointing at an NPC
      this.detectPointedNpc = (): { profileId: string; el: any } | null => {
        const sceneEl = this.el.sceneEl;
        if (sceneEl) {
          const rcEls = sceneEl.querySelectorAll('[raycaster]');
          for (let i = 0; i < rcEls.length; i++) {
            const rc = (rcEls[i] as any).components?.raycaster;
            const hitEls: any[] = rc?.intersectedEls || [];
            for (const h of hitEls) {
              const pid = h?.dataset?.crewProfileId || h?.components?.['crew-sprite']?.data?.profileId;
              if (pid) return { profileId: pid, el: h };
            }
          }
        }
        if (hoveredNpcId && hoveredNpcEl && hoveredNpcEl.isConnected) {
          return { profileId: hoveredNpcId, el: hoveredNpcEl };
        }
        return null;
      };

      // Detect if player's Quest laser pointer OR Desktop mouse cursor is currently pointing at the Holodeck Arch
      this.detectPointedArch = (): boolean => {
        const sceneEl = this.el.sceneEl;
        if (!sceneEl) return false;
        const archEl = document.querySelector('#holodeckArchGroup') as any;
        if (!archEl || archEl.object3D?.visible === false || archEl.getAttribute('visible') === false || archEl.getAttribute('visible') === 'false') {
          return false;
        }
        const rcEls = sceneEl.querySelectorAll('[raycaster]');
        for (let i = 0; i < rcEls.length; i++) {
          const rc = (rcEls[i] as any).components?.raycaster;
          const hitEls: any[] = rc?.intersectedEls || [];
          for (const h of hitEls) {
            if (h === archEl || h?.dataset?.isHolodeckArch === 'true' || h?.closest?.('#holodeckArchGroup')) {
              return true;
            }
          }
        }
        return false;
      };

      this.summonHolodeckArch = () => {
        const archEl = document.querySelector('#holodeckArchGroup') as any;
        if (!archEl || !archEl.components?.['holodeck-arch-controller']) {
          window.dispatchEvent(
            new CustomEvent('ship-notice', {
              detail: { message: 'Holodeck Arch is already materialized inside the Hologrid.' },
            })
          );
          return;
        }
        window.dispatchEvent(new CustomEvent('ship-summon-holodeck-arch', { detail: { moveInFront: true } }));
      };

      this.dismissHolodeckArch = () => {
        window.dispatchEvent(new CustomEvent('ship-dismiss-holodeck-arch'));
      };

      this.renderLocatorBoardTexture = () => {
        const bMesh = this.locatorBoardEl.getObject3D('mesh');
        if (!bMesh) return false;
        bMesh.renderOrder = 1800;
        if (bMesh.material.map) bMesh.material.map.dispose();
        bMesh.material.map = createCrewLocatorBoardTexture(crewSim.getCrewLocatorRows());
        bMesh.material.needsUpdate = true;
        return true;
      };

      this.showCrewLocator = () => {
        if (!this.placeInFrontOfCamera(2.35, -0.02)) return;
        this.headerEl.setAttribute('visible', 'false');
        this.slots.forEach((s: any) => {
          s.el.setAttribute('visible', 'false');
          s.el.classList.remove('clickable');
        });
        this.locatorBoardEl.setAttribute('visible', 'true');
        this.locatorCloseEl.setAttribute('visible', 'true');
        this.locatorCloseEl.classList.add('clickable');
        this.root.setAttribute('visible', 'true');
        this.isOpen = true;
        this.locatorOpen = true;

        const applyLocatorVisuals = () => {
          this.renderLocatorBoardTexture();
          this.setLocatorCloseTex(false);
          this.refreshRaycasters();
        };

        if (this.locatorBoardEl.getObject3D('mesh')) applyLocatorVisuals();
        else window.setTimeout(applyLocatorVisuals, 40);
      };

      this.closeMenu = () => {
        this.isOpen = false;
        this.locatorOpen = false;
        this.root.setAttribute('visible', 'false');
        this.headerEl.setAttribute('visible', 'false');
        this.locatorBoardEl.setAttribute('visible', 'false');
        this.locatorCloseEl.setAttribute('visible', 'false');
        this.locatorCloseEl.classList.remove('clickable');
        this.slots.forEach((s: any) => {
          s.el.setAttribute('visible', 'false');
          s.el.classList.remove('clickable');
        });
        this.refreshRaycasters();
      };

      this.openMenu = () => {
        if (!this.placeInFrontOfCamera(2.15, -0.08)) return;

        const roomId = (document.documentElement.dataset.room as RoomId) || 'bridge';
        const room = ROOMS[roomId] || ROOMS.bridge;
        const pointedNpc = this.detectPointedNpc();

        let headerTitle = room.title.toUpperCase();
        let headerSub = 'Room Context Commands';
        let headerAccent = room.accentHex;
        const items: Array<{
          label: string;
          sublabel: string;
          accent: string;
          isClose?: boolean;
          onSelect: () => void;
        }> = [];

        if (pointedNpc) {
          const profile = CREW_PROFILES[pointedNpc.profileId];
          const isShipCrew = crewSim.isShipCrew(pointedNpc.profileId);
          const shipState = isShipCrew ? crewSim.getCrewState(pointedNpc.profileId) : undefined;
          const comp = pointedNpc.el?.components?.['crew-sprite'];
          const isFollowing = shipState ? shipState.mode === 'following' : Boolean(comp?.localFollow);

          headerTitle = (profile?.name || 'Crew Member').toUpperCase();
          headerSub = `${profile?.role || 'Officer'} · Target Commands`;
          headerAccent = profile?.accent || '#38bdf8';

          items.push({
            label: 'OPEN DIALOGUE',
            sublabel: 'Start full interactive branching conversation',
            accent: headerAccent,
            onSelect: () => {
              window.dispatchEvent(
                new CustomEvent('ship-open-npc-dialogue', { detail: { profileId: pointedNpc.profileId } })
              );
            },
          });

          if (isFollowing) {
            items.push({
              label: 'STAY HERE',
              sublabel: 'Hold current position & save coordinates',
              accent: '#f59e0b',
              onSelect: () => {
                window.dispatchEvent(
                  new CustomEvent('ship-npc-command', {
                    detail: { profileId: pointedNpc.profileId, action: 'wait' },
                  })
                );
              },
            });
          } else {
            items.push({
              label: 'FOLLOW ME',
              sublabel: isShipCrew
                ? 'Escort Captain across rooms & save location'
                : 'Walk / swim alongside you in this simulation',
              accent: '#34d399',
              onSelect: () => {
                window.dispatchEvent(
                  new CustomEvent('ship-npc-command', {
                    detail: { profileId: pointedNpc.profileId, action: 'follow' },
                  })
                );
              },
            });
          }

          if (isShipCrew && shipState && shipState.mode !== 'schedule') {
            items.push({
              label: 'RETURN TO SCHEDULE',
              sublabel: 'Resume autonomous ship patrol & daily chores',
              accent: '#60a5fa',
              onSelect: () => {
                window.dispatchEvent(
                  new CustomEvent('ship-npc-command', {
                    detail: { profileId: pointedNpc.profileId, action: 'schedule' },
                  })
                );
              },
            });
          }

          items.push({
            label: 'DUTY & TASK STATUS',
            sublabel: 'Ask about current assignment and schedule',
            accent: '#a855f7',
            onSelect: () => {
              window.dispatchEvent(
                new CustomEvent('ship-npc-command', {
                  detail: { profileId: pointedNpc.profileId, action: 'status' },
                })
              );
            },
          });
        } else if (roomId === 'holodeck') {
          const prog = getActiveHolodeckProgram();
          const progDef = HOLODECK_PROGRAMS[prog];
          const archEl = document.querySelector('#holodeckArchGroup') as any;
          const archCtrl = archEl?.components?.['holodeck-arch-controller'];
          const archVisible = archCtrl ? Boolean(archCtrl.isArchVisible?.()) : false;
          const pointedArch = prog !== 'grid' && archVisible && this.detectPointedArch();

          if (pointedArch) {
            headerTitle = 'HOLODECK ARCH';
            headerSub = 'Star Trek Arch Target Commands';
            headerAccent = '#facc15';

            items.push({
              label: 'DISMISS ARCH',
              sublabel: 'Dematerialize & hide the Holodeck Arch now',
              accent: '#f43f5e',
              onSelect: () => this.dismissHolodeckArch(),
            });
            items.push({
              label: 'SUMMON ARCH CLOSER',
              sublabel: 'Move Arch cleanly in front of you & reset 22s timer',
              accent: '#facc15',
              onSelect: () => this.summonHolodeckArch(),
            });
            items.push({
              label: 'EXIT TO SHIP CORRIDOR',
              sublabel: 'Step through bulkhead back aboard Aurora-9',
              accent: '#60a5fa',
              onSelect: () =>
                window.dispatchEvent(
                  new CustomEvent('ship-navigate', { detail: { target: 'corridor', from: 'holodeck' } })
                ),
            });
            items.push({
              label: 'END PROGRAM · HOLOGRID',
              sublabel: 'Dismiss simulation & return to Hologrid standby',
              accent: '#94a3b8',
              onSelect: () => {
                shipAudio.playMagicPortal();
                window.dispatchEvent(new CustomEvent('holo-goto-grid'));
              },
            });
          } else {
            headerTitle = `HOLODECK · ${progDef.shortTitle.toUpperCase()}`;
            headerSub = 'Computer Voice & Arch Commands';
            headerAccent = progDef.accentHex;

            if (prog !== 'grid') {
              if (archVisible) {
                items.push({
                  label: 'ARCH · DISMISS NOW',
                  sublabel: 'Dematerialize Holodeck Arch immediately',
                  accent: '#f43f5e',
                  onSelect: () => this.dismissHolodeckArch(),
                });
                items.push({
                  label: 'ARCH · MOVE HERE',
                  sublabel: 'Re-position Arch in front of you & reset 22s timer',
                  accent: '#facc15',
                  onSelect: () => this.summonHolodeckArch(),
                });
              } else {
                items.push({
                  label: 'ARCH · SUMMON HERE',
                  sublabel: 'Materialize Holodeck Arch & Exit (auto-fades in 22s)',
                  accent: '#facc15',
                  onSelect: () => this.summonHolodeckArch(),
                });
              }
            }

            if (isTropicalProgram(prog)) {
              if (prog !== 'beach') {
                items.push({
                  label: 'COVE · SUNNY COVE',
                  sublabel: 'Bright midday turquoise bay & timber pier',
                  accent: '#06b6d4',
                  onSelect: () => {
                    shipAudio.playMagicPortal();
                    window.dispatchEvent(new CustomEvent('holo-goto-beach'));
                  },
                });
              }
              if (prog !== 'beach_sanctuary') {
                items.push({
                  label: 'COVE · SOLSTICE SANCTUARY',
                  sublabel: 'Clothing-optional golden sunset bay & linen cabanas',
                  accent: '#f59e0b',
                  onSelect: () => {
                    shipAudio.playMagicPortal();
                    window.dispatchEvent(new CustomEvent('holo-goto-beach_sanctuary'));
                  },
                });
              }
              if (prog !== 'beach_bodyart') {
                items.push({
                  label: 'COVE · PAINTED SANDS',
                  sublabel: 'Tropical UV body-art festival beach & glowing lagoon',
                  accent: '#ec4899',
                  onSelect: () => {
                    shipAudio.playMagicPortal();
                    window.dispatchEvent(new CustomEvent('holo-goto-beach_bodyart'));
                  },
                });
              }
            } else {
              if (!isFantasyProgram(prog)) {
                items.push({
                  label: 'COMPUTER · FANTASY REALM',
                  sublabel: 'Load Knights’ Castle, Magic Forest & Dragon’s Cave',
                  accent: '#ef4444',
                  onSelect: () => {
                    shipAudio.playMagicPortal();
                    window.dispatchEvent(new CustomEvent('holo-goto-castle'));
                  },
                });
              }
              items.push({
                label: 'COMPUTER · TROPICAL REALM',
                sublabel: '3 linked beaches: Sunny Cove, Sanctuary & Body-Art',
                accent: '#06b6d4',
                onSelect: () => {
                  shipAudio.playMagicPortal();
                  window.dispatchEvent(new CustomEvent('holo-goto-beach'));
                },
              });
            }

            if (prog !== 'grid' && items.length < MAX_SLOTS - 2) {
              items.push({
                label: 'COMPUTER · END PROGRAM',
                sublabel: 'Dismiss simulation & return to Hologrid standby',
                accent: '#94a3b8',
                onSelect: () => {
                  shipAudio.playMagicPortal();
                  window.dispatchEvent(new CustomEvent('holo-goto-grid'));
                },
              });
            }

            if (items.length < MAX_SLOTS - 1) {
              items.push({
                label: 'CREW LOCATOR',
                sublabel: 'Open 3D holographic ship-wide crew tracker',
                accent: '#38bdf8',
                onSelect: () => this.showCrewLocator(),
              });
            }
          }
        } else {
          // Ship Compartment Context Commands
          if (roomId === 'bridge') {
            items.push({
              label: 'ENGAGE HYPERJUMP',
              sublabel: 'Trigger warp streak pulse outside viewport',
              accent: '#38bdf8',
              onSelect: () => window.dispatchEvent(new CustomEvent('ship-hyperjump')),
            });
            items.push({
              label: "CAPTAIN'S CHAIR",
              sublabel: 'Teleport directly to the center command chair',
              accent: '#fde047',
              onSelect: () =>
                window.dispatchEvent(new CustomEvent('ship-teleport', { detail: { x: 0, z: 0.95, allowSnap: true } })),
            });
          } else if (roomId === 'hydroponics') {
            items.push({
              label: 'CYCLE BIO-DOME LIGHTS',
              sublabel: 'Switch Morning Sun / Golden Sunset / Bioluminescence',
              accent: '#34d399',
              onSelect: () => window.dispatchEvent(new CustomEvent('ship-cycle-garden')),
            });
            items.push({
              label: 'WADE INTO LAGOON',
              sublabel: 'Teleport into the Bio-Dome water lagoon',
              accent: '#22d3ee',
              onSelect: () =>
                window.dispatchEvent(new CustomEvent('ship-teleport', { detail: { x: 3.6, z: 4.4, allowSnap: false } })),
            });
            items.push({
              label: 'SUMMIT OVERLOOK (+2.7M)',
              sublabel: 'Teleport to the scenic hilltop bench',
              accent: '#10b981',
              onSelect: () =>
                window.dispatchEvent(new CustomEvent('ship-teleport', { detail: { x: -6.4, z: 5.1, allowSnap: true } })),
            });
          } else if (roomId === 'lounge') {
            items.push({
              label: 'BREW GALLEY BEVERAGE',
              sublabel: 'Synthesize a fresh drink at the counter',
              accent: '#fbbf24',
              onSelect: () => window.dispatchEvent(new CustomEvent('ship-brew-drink')),
            });
          } else if (roomId === 'engineering') {
            items.push({
              label: 'CYCLE REACTOR MODE',
              sublabel: 'Switch Cruise / Overdrive / Stealth containment',
              accent: '#f59e0b',
              onSelect: () => window.dispatchEvent(new CustomEvent('ship-cycle-reactor')),
            });
          } else if (roomId === 'observatory') {
            items.push({
              label: 'CYCLE STELLAR ORRERY',
              sublabel: 'Inspect next star sector projection',
              accent: '#818cf8',
              onSelect: () => {
                const orr = document.querySelector('[star-orrery]') as any;
                orr?.emit?.('click');
              },
            });
          } else if (roomId === 'airlock') {
            items.push({
              label: 'TOGGLE BLAST SHUTTER',
              sublabel: 'Open or seal the exterior docking view',
              accent: '#fb923c',
              onSelect: () => window.dispatchEvent(new CustomEvent('ship-toggle-shutter')),
            });
          }

          // Universal 3D VR Ship Crew Locator Command
          items.push({
            label: 'CREW LOCATOR',
            sublabel: 'Open 3D holographic ship-wide crew tracker',
            accent: '#38bdf8',
            onSelect: () => this.showCrewLocator(),
          });

          const followers = crewSim.getFollowers();
          if (followers.length > 0 && items.length < MAX_SLOTS - 1) {
            const firstName = CREW_PROFILES[followers[0].id]?.name.split(' ')[0] || 'Crew';
            items.push({
              label: `HOLD POSITION (${firstName.toUpperCase()})`,
              sublabel: 'Tell escorting crew to stay in this compartment',
              accent: '#f59e0b',
              onSelect: () => {
                followers.forEach((f) => {
                  window.dispatchEvent(
                    new CustomEvent('ship-npc-command', { detail: { profileId: f.id, action: 'wait' } })
                  );
                });
              },
            });
          }
        }

        // Always include Close slot at bottom
        items.push({
          label: 'CLOSE MENU',
          sublabel: '',
          accent: '#64748b',
          isClose: true,
          onSelect: () => {},
        });

        this.activeItems = items.slice(0, MAX_SLOTS);
        this.locatorOpen = false;
        this.locatorBoardEl.setAttribute('visible', 'false');
        this.locatorCloseEl.setAttribute('visible', 'false');
        this.locatorCloseEl.classList.remove('clickable');
        this.headerEl.setAttribute('visible', 'true');
        this.root.setAttribute('visible', 'true');
        this.isOpen = true;

        const applyVisuals = () => {
          const hMesh = this.headerEl.getObject3D('mesh');
          if (hMesh) {
            hMesh.renderOrder = 1800;
            if (hMesh.material.map) hMesh.material.map.dispose();
            hMesh.material.map = createContextMenuHeaderTexture(headerTitle, headerSub, headerAccent);
            hMesh.material.needsUpdate = true;
          }
          this.slots.forEach((slot: any, idx: number) => {
            const item = this.activeItems[idx];
            if (item) {
              slot.el.setAttribute('visible', 'true');
              slot.el.classList.add('clickable');
              slot.setTex(item.label, item.sublabel, item.accent, false, Boolean(item.isClose));
            } else {
              slot.el.setAttribute('visible', 'false');
              slot.el.classList.remove('clickable');
            }
          });
          this.refreshRaycasters();
        };

        if (this.headerEl.getObject3D('mesh')) applyVisuals();
        else window.setTimeout(applyVisuals, 40);
      };

      this.onToggle = () => {
        shipAudio.unlockIfEnabled();
        if (this.isOpen) {
          shipAudio.playChime(360, 260);
          this.closeMenu();
        } else {
          shipAudio.playChime(460, 700);
          this.openMenu();
        }
      };

      this.onCloseExternal = () => {
        if (this.isOpen) this.closeMenu();
      };

      // Live-update 3D Crew Locator board whenever a crew member moves rooms or starts a conversation
      this.unsubCrew = crewSim.subscribe(() => {
        if (this.locatorOpen) {
          this.renderLocatorBoardTexture();
        }
      });

      window.addEventListener('ship-toggle-context-menu', this.onToggle);
      window.addEventListener('ship-navigate', this.onCloseExternal);
      window.addEventListener('ship-holodeck-program', this.onCloseExternal);
      window.addEventListener('ship-dialogue-opened', this.onCloseExternal);
    },
    remove: function () {
      this.unsubCrew?.();
      window.removeEventListener('ship-toggle-context-menu', this.onToggle);
      window.removeEventListener('ship-navigate', this.onCloseExternal);
      window.removeEventListener('ship-holodeck-program', this.onCloseExternal);
      window.removeEventListener('ship-dialogue-opened', this.onCloseExternal);
    },
  });
}
