import {
  HOLODECK_PROGRAMS,
  getHolodeckHeight,
  type HolodeckProgramId,
} from '../ship/rooms';
import { shipAudio } from './audio';
import {
  createHolodeckButtonTexture,
  createHolodeckHeaderTexture,
  createPortalBannerTexture,
  getCastleStoneTexture,
  getGrassTexture,
} from './textures';

let holodeckRegistered = false;

export function registerHolodeckAFrameComponents() {
  if (holodeckRegistered || typeof window === 'undefined' || !window.AFRAME) return;
  holodeckRegistered = true;

  const AFRAME = window.AFRAME;
  const THREE = AFRAME.THREE;

  // 1. Star Trek Holodeck Simulation Computer Arch & Interactive 3D Program Selector Terminal
  AFRAME.registerComponent('holodeck-terminal', {
    schema: {
      activeProgram: { type: 'string', default: 'grid' },
    },
    init: function () {
      const activeId = (this.data.activeProgram || 'grid') as HolodeckProgramId;
      const activeDef = HOLODECK_PROGRAMS[activeId] || HOLODECK_PROGRAMS.grid;

      const group = new THREE.Group();
      const chassisMat = new THREE.MeshStandardMaterial({
        color: 0x172030,
        metalness: 0.78,
        roughness: 0.3,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 1.15,
        metalness: 0.4,
        roughness: 0.25,
      });

      // Sleek LCARS-style vertical computer arch frame
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 0.68), chassisMat);
      base.position.set(0, 0.1, 0);
      group.add(base);

      [-1.22, 1.22].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 0.42), chassisMat);
        pillar.position.set(px, 1.48, -0.06);
        group.add(pillar);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.55, 0.05), goldMat);
        strip.position.set(px * 0.88, 1.48, 0.15);
        group.add(strip);
      });

      const crown = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.22, 0.48), chassisMat);
      crown.position.set(0, 2.94, -0.04);
      group.add(crown);

      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.66, 0.14), chassisMat);
      backPanel.position.set(0, 1.52, -0.14);
      group.add(backPanel);

      // Header status banner
      const headerTex = createHolodeckHeaderTexture(activeDef.title, activeDef.accentHex);
      const headerMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.12, 0.56),
        new THREE.MeshBasicMaterial({ map: headerTex })
      );
      headerMesh.position.set(0, 2.48, -0.05);
      group.add(headerMesh);

      this.el.setObject3D('mesh', group);

      // Build 4 interactive 3D clickable program selector buttons directly on the console
      const programs: Array<{
        id: HolodeckProgramId;
        title: string;
        subtitle: string;
        accent: string;
      }> = [
        {
          id: 'castle',
          title: "KNIGHTS' CASTLE",
          subtitle: 'Stone fortress, royal court & soaring dragon',
          accent: '#ef4444',
        },
        {
          id: 'forest',
          title: 'MAGIC FOREST',
          subtitle: 'Ancient Spirit Tree, fairies & glowing mushrooms',
          accent: '#34d399',
        },
        {
          id: 'dragon_cave',
          title: "DRAGON'S CAVE",
          subtitle: 'Fire dragon Ignis, lava rivers & golden hoard',
          accent: '#fb923c',
        },
        {
          id: 'grid',
          title: 'RESET · HOLOGRID',
          subtitle: 'End simulation and restore holodeck grid',
          accent: '#facc15',
        },
      ];

      this.pointerDown = { x: 0, y: 0 };
      this.onMouseDown = (e: MouseEvent) => {
        this.pointerDown.x = e.clientX;
        this.pointerDown.y = e.clientY;
      };
      window.addEventListener('mousedown', this.onMouseDown);

      programs.forEach((prog, idx) => {
        const isCurrent = prog.id === activeId;
        const btn = document.createElement('a-plane') as any;
        btn.setAttribute('width', '2.04');
        btn.setAttribute('height', '0.43');
        btn.setAttribute('position', `0 ${(1.92 - idx * 0.47).toFixed(2)} -0.02`);
        btn.setAttribute('material', 'shader: flat; transparent: true; side: double');
        btn.classList.add('clickable');

        const applyTex = (hovered: boolean) => {
          const mesh = btn.getObject3D('mesh');
          if (!mesh) return;
          mesh.material.map = createHolodeckButtonTexture(
            prog.title,
            prog.subtitle,
            prog.accent,
            isCurrent,
            hovered
          );
          mesh.material.needsUpdate = true;
        };

        btn.addEventListener('object3dset', () => applyTex(false), { once: true });
        btn.addEventListener('mouseenter', () => applyTex(true));
        btn.addEventListener('mouseleave', () => applyTex(false));
        btn.addEventListener('click', (evt: any) => {
          evt.stopPropagation();
          const distDragged = Math.hypot(
            (evt.detail?.mouseEvent?.clientX ?? this.pointerDown.x) - this.pointerDown.x,
            (evt.detail?.mouseEvent?.clientY ?? this.pointerDown.y) - this.pointerDown.y
          );
          if (distDragged > 8) return;
          shipAudio.unlockIfEnabled();
          shipAudio.playMagicPortal();
          window.dispatchEvent(
            new CustomEvent('ship-holodeck-program', {
              detail: { target: prog.id, from: activeId },
            })
          );
        });

        this.el.appendChild(btn);
      });

      // Refresh raycasters once buttons mount
      window.requestAnimationFrame(() => {
        const sceneEl = this.el.sceneEl;
        if (!sceneEl) return;
        sceneEl.querySelectorAll('[raycaster]').forEach((rcEl: any) => {
          rcEl.components?.raycaster?.refreshObjects?.();
        });
      });
    },
    remove: function () {
      window.removeEventListener('mousedown', this.onMouseDown);
    },
  });

  // 2. Inter-Realm Fantasy Stone / Runic Archway Portal (Walk/Click to jump between Castle ↔ Magic Forest ↔ Dragon Cave!)
  AFRAME.registerComponent('holo-realm-portal', {
    schema: {
      target: { type: 'string', default: 'forest' },
      from: { type: 'string', default: 'castle' },
      title: { type: 'string', default: 'MAGIC FOREST' },
      subtitle: { type: 'string', default: 'Click to enter another realm' },
      accent: { type: 'color', default: '#34d399' },
    },
    init: function () {
      const { target, from, title, subtitle, accent } = this.data;
      const accentColor = new THREE.Color(accent);
      const group = new THREE.Group();

      const stoneMat = new THREE.MeshStandardMaterial({
        map: getCastleStoneTexture(2, 3),
        color: 0x94a3b8,
        roughness: 0.75,
        metalness: 0.15,
      });
      const runeMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      });

      // Twin carved stone monolith pillars + arched lintel
      [-2.15, 2.15].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.85), stoneMat);
        pillar.position.set(px, 2.3, 0);
        group.add(pillar);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 1.0), stoneMat);
        cap.position.set(px, 4.65, 0);
        group.add(cap);

        const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.9), runeMat);
        runeStrip.position.set(px * 0.84, 2.25, 0);
        group.add(runeStrip);
      });

      const archTop = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.42, 10, 24, Math.PI), stoneMat);
      archTop.position.set(0, 4.45, 0);
      group.add(archTop);

      const archGlow = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.08, 8, 32, Math.PI), runeMat);
      archGlow.position.set(0, 4.45, 0.05);
      group.add(archGlow);

      // Animated GLSL swirling magical portal vortex energy veil
      this.portalUniforms = {
        uTime: { value: 0 },
        uColor: { value: accentColor.clone() },
        uBoost: { value: 0 },
      };
      const vortexMat = new THREE.ShaderMaterial({
        uniforms: this.portalUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uBoost;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float a = atan(p.y, p.x);
            float swirl = sin(r * 10.0 - uTime * 3.2 + a * 3.0) * 0.5 + 0.5;
            float ring = smoothstep(0.98, 0.25, r);
            float core = smoothstep(0.55, 0.0, r);
            vec3 col = mix(uColor * 0.55, vec3(0.98, 0.99, 1.0), swirl * 0.45 + core * 0.5 + uBoost * 0.25);
            float alpha = ring * (0.58 + swirl * 0.34);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const vortex = new THREE.Mesh(new THREE.CircleGeometry(2.05, 32), vortexMat);
      vortex.scale.set(0.92, 1.32, 1);
      vortex.position.set(0, 2.75, 0);
      group.add(vortex);

      // Overhead Cyrillic Destination Signboard (double-sided)
      const signTex = createPortalBannerTexture(title, subtitle, accent);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.08), signMat);
      sign.position.set(0, 6.25, 0.08);
      group.add(sign);

      // Invisible generous raycast hitbox
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 6.2, 1.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(0, 3.1, 0);
      group.add(hit);

      this.el.setObject3D('mesh', group);
      this.el.classList.add('clickable');
      this.runeMat = runeMat;
      this.hovered = false;
      this.pointerDown = { x: 0, y: 0 };

      this.onMouseDown = (e: MouseEvent) => {
        this.pointerDown.x = e.clientX;
        this.pointerDown.y = e.clientY;
      };
      this.onEnter = () => {
        this.hovered = true;
        this.runeMat.emissiveIntensity = 2.6;
        this.portalUniforms.uBoost.value = 1.0;
      };
      this.onLeave = () => {
        this.hovered = false;
        this.runeMat.emissiveIntensity = 1.4;
        this.portalUniforms.uBoost.value = 0.0;
      };
      this.onClick = (evt: any) => {
        const distDragged = Math.hypot(
          (evt.detail?.mouseEvent?.clientX ?? this.pointerDown.x) - this.pointerDown.x,
          (evt.detail?.mouseEvent?.clientY ?? this.pointerDown.y) - this.pointerDown.y
        );
        if (distDragged > 8) return;
        shipAudio.unlockIfEnabled();
        shipAudio.playMagicPortal();
        window.dispatchEvent(
          new CustomEvent('ship-holodeck-program', {
            detail: { target, from },
          })
        );
      };

      window.addEventListener('mousedown', this.onMouseDown);
      this.el.addEventListener('mouseenter', this.onEnter);
      this.el.addEventListener('mouseleave', this.onLeave);
      this.el.addEventListener('click', this.onClick);
    },
    tick: function (time: number) {
      this.portalUniforms.uTime.value = time * 0.001;
    },
    remove: function () {
      window.removeEventListener('mousedown', this.onMouseDown);
      this.el.removeEventListener('mouseenter', this.onEnter);
      this.el.removeEventListener('mouseleave', this.onLeave);
      this.el.removeEventListener('click', this.onClick);
    },
  });

  // 3. Massive Sculpted 3D Fantasy Terrain Mesh (92m x 92m Castle / Forest or 84m x 84m Volcanic Cavern)
  AFRAME.registerComponent('holo-terrain', {
    schema: {
      program: { type: 'string', default: 'castle' },
    },
    init: function () {
      const prog = this.data.program as HolodeckProgramId;
      const size = prog === 'dragon_cave' ? 84 : 92;
      const segs = 76;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getHolodeckHeight(prog, vx, vz);
        pos.setY(i, vy);

        if (prog === 'castle') {
          const onRoad = Math.abs(vx) < 3.8 && vz > -34 && vz < 18;
          const inCourtyard = Math.abs(vx) < 11.5 && vz > -35 && vz < -16;
          if (vy < -0.22 && Math.abs(vx) > 4.4) {
            col.setRGB(0.22, 0.36, 0.44); // moat bed
          } else if (onRoad || inCourtyard) {
            col.setRGB(0.68, 0.67, 0.62); // warm medieval cobblestone
          } else if (vy > 2.2) {
            col.setRGB(0.56, 0.78, 0.42); // sunlit grassy ridge
          } else {
            col.setRGB(0.46, 0.72, 0.36); // lush castle valley grass
          }
        } else if (prog === 'forest') {
          if (vy < -0.18) {
            col.setRGB(0.14, 0.38, 0.46); // fairy pool bed
          } else if (Math.hypot(vx, vz + 3) < 8.5) {
            col.setRGB(0.36, 0.74, 0.58); // luminous mossy fairy glade
          } else if (vy > 2.0) {
            col.setRGB(0.24, 0.56, 0.48); // twilight wooded hill
          } else {
            col.setRGB(0.22, 0.52, 0.4); // deep forest floor
          }
        } else {
          // dragon_cave volcanic basalt & glowing gold hoard
          const onCauseway = Math.abs(vx) < 5.5 && vz >= -6 && vz <= 22;
          const onHoard = Math.hypot(vx, vz + 17) < 7.2;
          if (vy < -0.12) {
            col.setRGB(0.42, 0.1, 0.04); // deep lava channel bed
          } else if (onHoard) {
            col.setRGB(0.95, 0.74, 0.22); // gleaming dragon gold hoard mound
          } else if (onCauseway) {
            col.setRGB(0.32, 0.3, 0.33); // carved basalt stone causeway
          } else {
            col.setRGB(0.2, 0.17, 0.19); // dark volcanic obsidian stone
          }
        }

        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: prog === 'dragon_cave' ? getCastleStoneTexture(16, 16) : getGrassTexture(18, 18),
        vertexColors: true,
        roughness: prog === 'dragon_cave' ? 0.82 : 0.88,
        metalness: prog === 'dragon_cave' ? 0.18 : 0.04,
      });

      const mesh = new THREE.Mesh(geo, mat);
      this.el.setObject3D('mesh', mesh);
    },
  });

  // 4. Grand Medieval Fantasy Castle Fortress (4 Towers, Battlements, Gatehouse, Throne Pavilion, Banquet Table, Moat & Bridge)
  AFRAME.registerComponent('medieval-castle-keep', {
    init: function () {
      const group = new THREE.Group();
      const baseY = getHolodeckHeight('castle', 0, -26);

      const stoneMat = new THREE.MeshStandardMaterial({
        map: getCastleStoneTexture(4, 3),
        color: 0xcbd5e1,
        roughness: 0.78,
        metalness: 0.1,
      });
      const darkStoneMat = new THREE.MeshStandardMaterial({
        map: getCastleStoneTexture(2, 2),
        color: 0x64748b,
        roughness: 0.82,
        metalness: 0.12,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        roughness: 0.55,
        metalness: 0.2,
      });
      const bannerMat = new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        roughness: 0.7,
        side: THREE.DoubleSide,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.82,
        roughness: 0.25,
      });
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x6b4423,
        roughness: 0.75,
        metalness: 0.06,
      });
      const ironMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.86,
        roughness: 0.32,
      });
      const fireMat = new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 2.2,
      });

      this.banners = [] as any[];
      this.flames = [] as any[];

      // Helper: Build tall crenelated medieval corner watchtower
      const addTower = (tx: number, tz: number, height: number, radius: number) => {
        const ty = getHolodeckHeight('castle', tx, tz);
        const tower = new THREE.Group();
        tower.position.set(tx, ty - 0.5, tz);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 14), stoneMat);
        shaft.position.y = height / 2;
        tower.add(shaft);

        const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.04, 0.9, 14), darkStoneMat);
        collar.position.y = height;
        tower.add(collar);

        // Conical medieval spire roof
        const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.24, 5.4, 14), roofMat);
        spire.position.y = height + 3.1;
        tower.add(spire);

        // Flagpole & fluttering royal crimson pennant
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 6), goldMat);
        pole.position.y = height + 6.4;
        tower.add(pole);

        const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), bannerMat);
        flag.position.set(1.1, height + 7.1, 0);
        tower.add(flag);
        this.banners.push(flag);

        group.add(tower);
      };

      // 4 Grand Corner Watchtowers framing a 24m x 20m inner castle courtyard!
      addTower(-12, -16, 13.5, 2.35);
      addTower(12, -16, 13.5, 2.35);
      addTower(-12, -36, 16.5, 2.65);
      addTower(12, -36, 16.5, 2.65);
      // Central Tall Sovereign Keep Spire rising behind the Royal Throne Pavilion
      addTower(0, -39, 21.0, 3.4);

      // Curtain Walls with Crenellations (Merlons)
      const addWall = (x: number, z: number, w: number, h: number, d: number) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
        wall.position.set(x, baseY + h / 2 - 0.4, z);
        group.add(wall);

        // Add stone crenellations along top
        const isWideX = w >= d;
        const span = isWideX ? w : d;
        const count = Math.max(2, Math.floor(span / 1.8));
        for (let i = 0; i < count; i++) {
          const offset = -span / 2 + 0.9 + (i * (span - 1.8)) / Math.max(1, count - 1);
          const merlon = new THREE.Mesh(
            new THREE.BoxGeometry(isWideX ? 0.95 : d + 0.14, 0.95, isWideX ? d + 0.14 : 0.95),
            darkStoneMat
          );
          merlon.position.set(
            isWideX ? x + offset : x,
            baseY + h + 0.05,
            isWideX ? z : z + offset
          );
          group.add(merlon);
        }
      };

      // Left, Right & Back Fortress Curtain Walls
      addWall(-12, -26, 1.5, 8.6, 19.0);
      addWall(12, -26, 1.5, 8.6, 19.0);
      addWall(0, -36, 22.0, 9.6, 1.6);

      // Front Curtain Wall split cleanly around the 6.4m wide Grand Arched Gatehouse!
      addWall(-7.6, -16, 7.6, 8.6, 1.5);
      addWall(7.6, -16, 7.6, 8.6, 1.5);

      // Gatehouse Overhead Battlement Bridge & Raised Iron Portcullis
      const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.6, 2.3), darkStoneMat);
      gateLintel.position.set(0, baseY + 7.2, -16);
      group.add(gateLintel);

      // Iron portcullis spikes hanging above open entrance
      for (let gx = -2.6; gx <= 2.6; gx += 0.65) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), ironMat);
        bar.position.set(gx, baseY + 4.9, -15.2);
        group.add(bar);
      }

      // Flanking Royal Banners & Fire Braziers at the Gatehouse
      [-4.2, 4.2].forEach((bx) => {
        const wallBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.8), bannerMat);
        wallBanner.position.set(bx, baseY + 4.8, -15.15);
        group.add(wallBanner);

        const goldTrim = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.25), goldMat);
        goldTrim.position.set(bx, baseY + 5.6, -15.12);
        group.add(goldTrim);

        // Flaming medieval brazier pedestal
        const by = getHolodeckHeight('castle', bx, -13.4);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.28, 1.05, 8), ironMat);
        bowl.position.set(bx, by + 0.52, -13.4);
        group.add(bowl);

        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), fireMat);
        flame.position.set(bx, by + 1.25, -13.4);
        group.add(flame);
        this.flames.push(flame);
      });

      // Shimmering Moat Water Channels flanking the Stone Drawbridge at z = -8.5
      const moatMat = new THREE.MeshStandardMaterial({
        color: 0x0e7490,
        roughness: 0.2,
        metalness: 0.3,
        transparent: true,
        opacity: 0.84,
      });
      [-14.5, 14.5].forEach((mx) => {
        const moat = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 6.2), moatMat);
        moat.rotation.x = -Math.PI / 2;
        moat.position.set(mx, -0.18, -8.5);
        group.add(moat);
      });

      // Stone Drawbridge Parapets crossing z = -11..-6
      [-4.4, 4.4].forEach((px) => {
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 6.8), darkStoneMat);
        parapet.position.set(px, getHolodeckHeight('castle', px, -8.5) + 0.52, -8.5);
        group.add(parapet);
      });

      // INNER COURTYARD: Royal Sovereign Throne Dais & Golden Throne (at (0, baseY, -31.8))
      const throneDais = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.34, 4.2), darkStoneMat);
      throneDais.position.set(0, baseY + 0.17, -31.8);
      group.add(throneDais);

      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 13.5), bannerMat);
      carpet.rotation.x = -Math.PI / 2;
      carpet.position.set(0, baseY + 0.04, -24.2);
      group.add(carpet);

      // Ornate Golden King's Throne
      const throne = new THREE.Group();
      throne.position.set(0, baseY + 0.34, -32.2);
      const tSeat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.92), woodMat);
      tSeat.position.y = 0.26;
      throne.add(tSeat);
      const tCushion = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.78), bannerMat);
      tCushion.position.y = 0.54;
      throne.add(tCushion);
      const tBack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.18), woodMat);
      tBack.position.set(0, 1.15, -0.38);
      throne.add(tBack);
      const tCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
      tCrown.position.set(0, 2.25, -0.38);
      throne.add(tCrown);
      [-0.55, 0.55].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.88), goldMat);
        arm.position.set(ax, 0.62, 0);
        throne.add(arm);
      });
      group.add(throne);

      // Courtyard Medieval Feast Table & Long Wooden Benches (at (-6.2, baseY, -25.0))
      const table = new THREE.Group();
      table.position.set(-6.2, baseY, -25.0);
      const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 4.4), woodMat);
      tTop.position.y = 0.82;
      table.add(tTop);
      [-1.6, 1.6].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.18), woodMat);
        leg.position.set(0, 0.4, lz);
        table.add(leg);
      });
      // Golden goblets on table
      [-1.1, 0, 1.1].forEach((gz) => {
        const goblet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.22, 10), goldMat);
        goblet.position.set(0.15, 0.98, gz);
        table.add(goblet);
      });
      // Twin Feast Benches flanking table
      [-1.35, 1.35].forEach((bx) => {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 4.1), woodMat);
        bench.position.set(bx, 0.22, 0);
        table.add(bench);
      });
      group.add(table);

      // Medieval Jousting Pavilion Tent in the outer sunlit meadow (at (13.5, y, -1.5))
      const tentY = getHolodeckHeight('castle', 13.5, -1.5);
      const tent = new THREE.Group();
      tent.position.set(13.5, tentY, -1.5);
      const tentRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.8, 8), bannerMat);
      tentRoof.position.y = 3.8;
      tent.add(tentRoof);
      const tentTrim = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.35, 8, 1, true), goldMat);
      tentTrim.position.y = 2.4;
      tent.add(tentTrim);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), woodMat);
        post.position.set(Math.cos(a) * 2.8, 1.25, Math.sin(a) * 2.8);
        tent.add(post);
      }
      group.add(tent);

      // Two Polished Steel Armored Knight Guard Statues flanking the Castle Courtyard
      [-4.8, 4.8].forEach((kx) => {
        const armor = new THREE.Group();
        armor.position.set(kx, baseY, -21.5);
        const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.24 });
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), darkStoneMat);
        plinth.position.y = 0.175;
        armor.add(plinth);
        const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.85, 8), steelMat);
        legs.position.y = 0.78;
        armor.add(legs);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.32), steelMat);
        torso.position.y = 1.48;
        armor.add(torso);
        const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), steelMat);
        helm.position.y = 2.02;
        armor.add(helm);
        const halberd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), ironMat);
        halberd.position.set(kx < 0 ? 0.4 : -0.4, 1.45, 0.12);
        armor.add(halberd);
        group.add(armor);
      });

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      const t = time * 0.003;
      this.banners.forEach((b: any, i: number) => {
        b.rotation.y = Math.sin(t + i * 1.1) * 0.24;
      });
      this.flames.forEach((f: any, i: number) => {
        const s = 0.88 + Math.sin(t * 4.5 + i * 2.1) * 0.2;
        f.scale.set(s, 1.15 + Math.cos(t * 5.2 + i) * 0.25, s);
        f.rotation.y = t * 1.5;
      });
    },
  });

  // 5. Colossal Articulated 3D Animated Dragon (mode: 'flying' over Castle OR 'perched' on Gold Hoard with Interactive Fire Breath!)
  AFRAME.registerComponent('holo-dragon', {
    schema: {
      mode: { type: 'string', default: 'perched' }, // 'perched' | 'flying'
      scale: { type: 'number', default: 1.0 },
      bodyColor: { type: 'color', default: '#991b1b' },
      accentColor: { type: 'color', default: '#f59e0b' },
      orbitRadius: { type: 'number', default: 26 },
      orbitHeight: { type: 'number', default: 22 },
      orbitSpeed: { type: 'number', default: 0.24 },
    },
    init: function () {
      const { mode, scale, bodyColor, accentColor } = this.data;
      const root = new THREE.Group();
      root.scale.setScalar(scale);

      const scaleMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(bodyColor),
        roughness: 0.46,
        metalness: 0.34,
        flatShading: true,
      });
      const bellyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentColor),
        roughness: 0.52,
        metalness: 0.28,
        flatShading: true,
      });
      const wingMembraneMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(bodyColor).offsetHSL(0.02, 0.05, -0.1),
        roughness: 0.62,
        side: THREE.DoubleSide,
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.38,
        metalness: 0.2,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 2.6,
      });

      this.dragonRig = new THREE.Group();
      root.add(this.dragonRig);

      // Sculpted Dragon Torso & Armored Chest
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), scaleMat);
      torso.scale.set(0.95, 0.85, 1.65);
      torso.position.set(0, 2.2, 0);
      this.dragonRig.add(torso);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), bellyMat);
      belly.scale.set(0.82, 0.55, 1.45);
      belly.position.set(0, 1.55, 0.25);
      this.dragonRig.add(belly);

      // Articulated Neck & Horned Head Group
      this.neckPivot = new THREE.Group();
      this.neckPivot.position.set(0, 2.8, 2.2);
      this.dragonRig.add(this.neckPivot);

      const neck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 2.3, 10), scaleMat);
      neck1.rotation.x = 0.55;
      neck1.position.set(0, 0.9, 0.75);
      this.neckPivot.add(neck1);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.05, 1.65);
      this.neckPivot.add(headGroup);

      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 1.55), scaleMat);
      headGroup.add(skull);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 1.35), scaleMat);
      snout.position.set(0, -0.06, 1.25);
      headGroup.add(snout);

      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.15), bellyMat);
      jaw.position.set(0, -0.44, 1.05);
      headGroup.add(jaw);
      this.jaw = jaw;

      // Glowing golden dragon eyes & swept horns
      [-0.44, 0.44].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeMat);
        eye.position.set(ex, 0.16, 0.62);
        headGroup.add(eye);

        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.45, 7), hornMat);
        horn.position.set(ex * 0.95, 0.65, -0.68);
        horn.rotation.x = -0.95;
        horn.rotation.z = ex > 0 ? -0.25 : 0.25;
        headGroup.add(horn);
      });

      // Fiery Breath Cone Plume (hidden until roar!)
      this.fireMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.firePlume = new THREE.Mesh(new THREE.ConeGeometry(1.85, 10.5, 14, 1, true), this.fireMat);
      this.firePlume.rotation.x = -Math.PI / 2;
      this.firePlume.position.set(0, -0.2, 6.8);
      this.firePlume.visible = false;
      headGroup.add(this.firePlume);

      this.fireCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.fireCore = new THREE.Mesh(new THREE.ConeGeometry(0.95, 8.8, 12, 1, true), this.fireCoreMat);
      this.fireCore.rotation.x = -Math.PI / 2;
      this.fireCore.position.set(0, -0.2, 5.9);
      this.fireCore.visible = false;
      headGroup.add(this.fireCore);

      // Sweeping Articulated Dragon Wings (14m wingspan!)
      const buildWing = (side: -1 | 1) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 1.35, 2.75, 0.4);

        const spar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 4.2, 8), scaleMat);
        spar1.rotation.z = -side * 1.2;
        spar1.position.set(side * 1.9, 0.9, -0.1);
        pivot.add(spar1);

        const spar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 4.4, 8), scaleMat);
        spar2.rotation.z = -side * 1.55;
        spar2.position.set(side * 5.2, 1.55, -0.6);
        pivot.add(spar2);

        const webShape = new THREE.Shape();
        webShape.moveTo(0, 0);
        webShape.lineTo(side * 3.6, 1.6);
        webShape.lineTo(side * 7.2, 1.2);
        webShape.lineTo(side * 5.4, -1.7);
        webShape.lineTo(side * 2.6, -1.2);
        webShape.lineTo(0, -1.8);
        webShape.closePath();

        const web = new THREE.Mesh(new THREE.ShapeGeometry(webShape), wingMembraneMat);
        web.rotation.x = -0.35;
        web.position.set(0, 0.1, -0.25);
        pivot.add(web);

        this.dragonRig.add(pivot);
        return pivot;
      };

      this.leftWing = buildWing(-1);
      this.rightWing = buildWing(1);

      // Articulated Spiked Tail
      this.tailPivot = new THREE.Group();
      this.tailPivot.position.set(0, 1.9, -2.5);
      this.dragonRig.add(this.tailPivot);
      for (let s = 0; s < 5; s++) {
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56 - s * 0.09, 0.68 - s * 0.09, 1.45, 8),
          scaleMat
        );
        seg.rotation.x = Math.PI / 2;
        seg.position.set(0, -s * 0.14, -s * 1.25 - 0.6);
        this.tailPivot.add(seg);
      }

      // Perched Dragon Legs & Glittering Golden Treasure Hoard Pile
      if (mode === 'perched') {
        [-1.35, 1.35].forEach((lx) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 2.2, 8), scaleMat);
          leg.position.set(lx, 1.1, 0.7);
          this.dragonRig.add(leg);
        });

        // Glittering gold coin & gemstone hoard scatter around the dragon
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.22 });
        const rubyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.18 });
        const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.18 });
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const r = 2.4 + (i % 4) * 1.15;
          const gem = new THREE.Mesh(
            i % 3 === 0 ? new THREE.OctahedronGeometry(0.28 + (i % 2) * 0.14, 0) : new THREE.CylinderGeometry(0.35, 0.48, 0.22, 8),
            i % 5 === 0 ? rubyMat : i % 7 === 0 ? emeraldMat : goldMat
          );
          gem.position.set(Math.cos(a) * r, 0.15 + (i % 3) * 0.1, Math.sin(a) * r);
          root.add(gem);
        }

        // Warm firelight illuminating Ignis & the gold hoard
        this.fireLight = new THREE.PointLight(0xfb923c, 3.2, 26, 1.4);
        this.fireLight.position.set(0, 4.5, 4.5);
        root.add(this.fireLight);
      }

      this.el.setObject3D('mesh', root);
      this.roarEnergy = 0;

      this.triggerRoar = () => {
        this.roarEnergy = 1.0;
        shipAudio.unlockIfEnabled();
        shipAudio.playDragonRoar();
      };

      if (mode === 'perched') {
        this.el.classList.add('clickable');
        this.el.addEventListener('click', this.triggerRoar);
        window.addEventListener('holo-dragon-roar', this.triggerRoar);
      }
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      const t = time * 0.001;

      if (this.data.mode === 'flying') {
        const angle = t * this.data.orbitSpeed;
        const r = this.data.orbitRadius;
        const x = Math.cos(angle) * r;
        const z = -14 + Math.sin(angle) * r;
        const y = this.data.orbitHeight + Math.sin(t * 0.9) * 2.4;
        this.el.object3D.position.set(x, y, z);
        // Face tangent direction of flight
        this.el.object3D.rotation.y = -angle;
        const flap = Math.sin(t * 4.4) * 0.52;
        this.leftWing.rotation.z = flap;
        this.rightWing.rotation.z = -flap;
        this.tailPivot.rotation.y = Math.sin(t * 3.1) * 0.26;
        return;
      }

      // Perched Ignis idle breathing + interactive fire-breath roar animation!
      if (this.roarEnergy > 0.001) {
        this.roarEnergy = Math.max(0, this.roarEnergy - dt * 0.55);
      }
      const roarBoost = Math.sin(this.roarEnergy * Math.PI);

      const wingFlap = Math.sin(t * 1.4) * 0.12 + roarBoost * 0.42;
      this.leftWing.rotation.z = 0.25 + wingFlap;
      this.rightWing.rotation.z = -0.25 - wingFlap;
      this.neckPivot.rotation.x = -0.06 + Math.sin(t * 1.2) * 0.06 - roarBoost * 0.22;
      this.neckPivot.rotation.y = Math.sin(t * 0.6) * 0.16;
      this.jaw.rotation.x = roarBoost * 0.52;
      this.tailPivot.rotation.y = Math.sin(t * 1.1) * 0.22;

      const showFire = roarBoost > 0.08;
      this.firePlume.visible = showFire;
      this.fireCore.visible = showFire;
      if (showFire) {
        this.fireMat.opacity = roarBoost * 0.78;
        this.fireCoreMat.opacity = roarBoost * 0.92;
        const flicker = 0.9 + Math.sin(t * 38) * 0.16;
        this.firePlume.scale.set(flicker, 0.75 + roarBoost * 0.55, flicker);
        this.fireCore.scale.set(flicker, 0.7 + roarBoost * 0.5, flicker);
      }
      if (this.fireLight) {
        this.fireLight.intensity = 3.2 + roarBoost * 7.5;
      }
    },
    remove: function () {
      if (this.data.mode === 'perched') {
        this.el.removeEventListener('click', this.triggerRoar);
        window.removeEventListener('holo-dragon-roar', this.triggerRoar);
      }
    },
  });

  // 6. Colossal Enchanted Forest Ancient Spirit Tree (22m tall bioluminescent centerpiece)
  AFRAME.registerComponent('magic-spirit-tree', {
    init: function () {
      const group = new THREE.Group();
      const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a26, roughness: 0.86, flatShading: true });
      const glowCanopyA = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.65,
        flatShading: true,
      });
      const glowCanopyB = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.52,
        roughness: 0.6,
        flatShading: true,
      });
      const lanternMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 2.2,
      });

      // Massive gnarled trunk & 6 spreading buttress roots
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.6, 13.5, 10), barkMat);
      trunk.position.y = 6.4;
      group.add(trunk);

      for (let r = 0; r < 6; r++) {
        const a = (r / 6) * Math.PI * 2;
        const root = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 5.2, 7), barkMat);
        root.position.set(Math.cos(a) * 2.5, 1.1, Math.sin(a) * 2.5);
        root.rotation.z = -Math.cos(a) * 0.95;
        root.rotation.x = Math.sin(a) * 0.95;
        group.add(root);
      }

      // Soaring bioluminescent multi-cluster canopy + hanging fairy lanterns
      this.canopy = new THREE.Group();
      this.canopy.position.y = 14.5;
      const clusters = [
        { x: 0, y: 2.8, z: 0, r: 6.2, mat: glowCanopyA },
        { x: 5.2, y: 0.4, z: 2.4, r: 4.4, mat: glowCanopyB },
        { x: -5.4, y: 0.6, z: -2.2, r: 4.6, mat: glowCanopyA },
        { x: 2.2, y: 1.0, z: -5.2, r: 4.1, mat: glowCanopyB },
        { x: -2.4, y: 0.2, z: 5.0, r: 4.3, mat: glowCanopyA },
      ];
      clusters.forEach((c) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(c.r, 1), c.mat);
        puff.position.set(c.x, c.y, c.z);
        this.canopy.add(puff);
      });
      group.add(this.canopy);

      // 8 Glowing Hanging Fairy Lantern Orbs beneath the canopy
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 4.5 + (i % 2) * 2.1;
        const y = 7.4 + (i % 3) * 1.4;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lanternMat);
        orb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        group.add(orb);
      }

      const treeLight = new THREE.PointLight(0x34d399, 4.2, 34, 1.3);
      treeLight.position.set(0, 9.5, 0);
      group.add(treeLight);

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      this.canopy.rotation.y = Math.sin(time * 0.0003) * 0.05;
    },
  });

  // 7. Giant Glowing Enchanted Fairy Mushroom
  AFRAME.registerComponent('giant-fairy-mushroom', {
    schema: {
      scale: { type: 'number', default: 1.0 },
      capColor: { type: 'color', default: '#a855f7' },
      glowColor: { type: 'color', default: '#38bdf8' },
    },
    init: function () {
      const { scale, capColor, glowColor } = this.data;
      const group = new THREE.Group();
      group.scale.setScalar(scale);

      const stalkMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
      const capMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(capColor),
        emissive: new THREE.Color(capColor),
        emissiveIntensity: 0.35,
        roughness: 0.5,
        flatShading: true,
      });
      const spotMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(glowColor),
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 1.6,
      });

      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 2.2, 10), stalkMat);
      stalk.position.y = 1.1;
      group.add(stalk);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        capMat
      );
      cap.position.y = 1.85;
      group.add(cap);

      const gills = new THREE.Mesh(new THREE.CircleGeometry(1.42, 14), spotMat);
      gills.rotation.x = Math.PI / 2;
      gills.position.y = 2.02;
      group.add(gills);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), spotMat);
        spot.position.set(Math.cos(a) * 0.95, 2.72 + (i % 2) * 0.25, Math.sin(a) * 0.95);
        group.add(spot);
      }

      this.el.setObject3D('mesh', group);
    },
  });

  // 8. Animated Swarm of 36 Fluttering 3D Enchanted Fairies (Glowing Orbs + Flapping Translucent Wings!)
  AFRAME.registerComponent('fairy-swarm', {
    schema: {
      count: { type: 'number', default: 36 },
    },
    init: function () {
      const count = this.data.count;
      const group = new THREE.Group();
      this.fairies = [] as Array<{
        root: any;
        leftW: any;
        rightW: any;
        cx: number;
        cy: number;
        cz: number;
        rx: number;
        rz: number;
        speed: number;
        phase: number;
      }>;

      const palette = [0x67e8f9, 0xfef08a, 0xe879f9, 0x6ee7b7, 0xfda4af];
      const bodyGeo = new THREE.SphereGeometry(0.11, 8, 8);
      const wingGeo = new THREE.PlaneGeometry(0.32, 0.22);

      let seed = 7331;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < count; i++) {
        const hex = palette[i % palette.length];
        const bodyMat = new THREE.MeshBasicMaterial({ color: hex });
        const wingMat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        });

        const fRoot = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        fRoot.add(body);

        const leftW = new THREE.Mesh(wingGeo, wingMat);
        leftW.position.set(-0.18, 0.04, 0);
        fRoot.add(leftW);

        const rightW = new THREE.Mesh(wingGeo, wingMat);
        rightW.position.set(0.18, 0.04, 0);
        fRoot.add(rightW);

        const cx = (rand() - 0.5) * 44;
        const cz = (rand() - 0.5) * 44;
        const groundY = getHolodeckHeight('forest', cx, cz);
        const cy = groundY + 1.5 + rand() * 5.2;

        fRoot.position.set(cx, cy, cz);
        group.add(fRoot);

        this.fairies.push({
          root: fRoot,
          leftW,
          rightW,
          cx,
          cy,
          cz,
          rx: 1.8 + rand() * 3.2,
          rz: 1.8 + rand() * 3.2,
          speed: 0.45 + rand() * 0.65,
          phase: rand() * Math.PI * 2,
        });
      }

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number) {
      const t = time * 0.001;
      for (const f of this.fairies) {
        const a = t * f.speed + f.phase;
        const nx = f.cx + Math.cos(a) * f.rx;
        const nz = f.cz + Math.sin(a * 1.15) * f.rz;
        const ny = f.cy + Math.sin(t * 2.2 + f.phase) * 0.55;
        f.root.position.set(nx, ny, nz);
        f.root.rotation.y = -a;
        const flap = Math.sin(t * 22 + f.phase) * 0.85;
        f.leftW.rotation.y = flap;
        f.rightW.rotation.y = -flap;
      }
    },
  });

  // 9. Volcanic Dragon Cavern Environment (Basalt Dome, Stalactites, Animated GLSL Molten Lava Pools, Crystals & Dragon Throne)
  AFRAME.registerComponent('lava-cavern-env', {
    init: function () {
      const group = new THREE.Group();

      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x261d1c,
        roughness: 0.9,
        metalness: 0.12,
        flatShading: true,
      });
      const crystalA = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.3,
        roughness: 0.25,
      });
      const crystalB = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 1.1,
        roughness: 0.25,
      });

      // Soaring Volcanic Cavern Roof Dome (radius 44m, flattened arch 25m high)
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(44, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({
          color: 0x1c1414,
          roughness: 0.92,
          side: THREE.BackSide,
          flatShading: true,
        })
      );
      dome.scale.set(1, 0.58, 1);
      dome.position.y = -1.0;
      group.add(dome);

      // Hanging Basalt Stalactites & Perimeter Rock Pillars
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const r = 14 + (i % 4) * 7.5;
        const stal = new THREE.Mesh(
          new THREE.ConeGeometry(1.1 + (i % 3) * 0.65, 5.5 + (i % 4) * 2.4, 7),
          rockMat
        );
        stal.rotation.x = Math.PI;
        stal.position.set(Math.cos(a) * r, 21.5 - (r * 0.16), Math.sin(a) * r);
        group.add(stal);
      }

      // Glowing Volcanic Crystals scattered along ledges
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.2;
        const r = 20 + (i % 3) * 4.5;
        const cx = Math.cos(a) * r;
        const cz = Math.sin(a) * r;
        const cy = getHolodeckHeight('dragon_cave', cx, cz);
        const crys = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.85 + (i % 3) * 0.35, 0),
          i % 2 === 0 ? crystalA : crystalB
        );
        crys.scale.set(0.65, 2.1, 0.65);
        crys.position.set(cx, cy + 1.1, cz);
        crys.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.2;
        group.add(crys);
      }

      // Animated GLSL Molten Flowing Lava Sea beneath the basalt causeway (sits at y = -0.22)
      this.lavaUniforms = { uTime: { value: 0 } };
      const lavaMat = new THREE.ShaderMaterial({
        uniforms: this.lavaUniforms,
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
            vec2 p = vUv * 12.0;
            float w1 = sin(p.x * 1.4 + uTime * 0.8 + cos(p.y * 1.2 - uTime * 0.6));
            float w2 = cos(p.y * 1.9 - uTime * 0.5 + sin(p.x * 1.1));
            float heat = smoothstep(-0.7, 0.85, w1 * 0.55 + w2 * 0.45);
            vec3 crust = vec3(0.28, 0.05, 0.02);
            vec3 magma = vec3(0.95, 0.28, 0.04);
            vec3 bright = vec3(1.0, 0.82, 0.22);
            vec3 col = mix(crust, magma, heat);
            col = mix(col, bright, smoothstep(0.72, 0.98, heat));
            gl_FragColor = vec4(col, 0.96);
          }
        `,
      });
      const lavaPlane = new THREE.Mesh(new THREE.PlaneGeometry(66, 48), lavaMat);
      lavaPlane.rotation.x = -Math.PI / 2;
      lavaPlane.position.set(0, -0.22, 4);
      group.add(lavaPlane);

      // Carved Stone Dragon-Watcher Observation Throne overlooking Ignis (at (8.5, y, -4.5))
      const throneY = getHolodeckHeight('dragon_cave', 8.5, -4.5);
      const stoneThrone = new THREE.Group();
      stoneThrone.position.set(8.5, throneY, -4.5);
      stoneThrone.rotation.y = 0.65;
      const stSeat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.95), rockMat);
      stSeat.position.y = 0.28;
      stoneThrone.add(stSeat);
      const stBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.55, 0.24), rockMat);
      stBack.position.set(0, 1.05, 0.36);
      stoneThrone.add(stBack);
      const stCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalA);
      stCrystal.position.set(0, 1.95, 0.36);
      stoneThrone.add(stCrystal);
      group.add(stoneThrone);

      // Rising volcanic ember particles
      const emberCount = 85;
      const emberGeo = new THREE.SphereGeometry(0.06, 5, 5);
      const emberMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
      this.embers = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
      this.emberSeeds = new Float32Array(emberCount * 3);
      this.dummy = new THREE.Object3D();
      for (let i = 0; i < emberCount; i++) {
        this.emberSeeds[i * 3] = (Math.random() - 0.5) * 46;
        this.emberSeeds[i * 3 + 1] = Math.random() * 16;
        this.emberSeeds[i * 3 + 2] = (Math.random() - 0.5) * 44;
      }
      group.add(this.embers);

      this.el.setObject3D('mesh', group);
    },
    tick: function (time: number, deltaMs: number) {
      const dt = Math.min(deltaMs / 1000, 0.08);
      this.lavaUniforms.uTime.value = time * 0.001;
      for (let i = 0; i < 85; i++) {
        this.emberSeeds[i * 3 + 1] += dt * (1.2 + (i % 4) * 0.35);
        if (this.emberSeeds[i * 3 + 1] > 16) this.emberSeeds[i * 3 + 1] = 0.2;
        this.dummy.position.set(
          this.emberSeeds[i * 3] + Math.sin(time * 0.001 + i) * 0.6,
          this.emberSeeds[i * 3 + 1],
          this.emberSeeds[i * 3 + 2]
        );
        this.dummy.updateMatrix();
        this.embers.setMatrixAt(i, this.dummy.matrix);
      }
      this.embers.instanceMatrix.needsUpdate = true;
    },
  });
}
