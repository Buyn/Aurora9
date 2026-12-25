import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Command,
  Glasses,
  HelpCircle,
  Map as MapIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { registerShipAFrameComponents } from './aframe/components';
import {
  ROOM_FOG,
  buildHolodeckRoom,
  buildPersistentSceneMarkup,
  buildRoomContentMarkup,
} from './aframe/sceneTemplates';
import { shipAudio } from './aframe/audio';
import {
  HOLODECK_PROGRAMS,
  ROOMS,
  ROOM_ORDER,
  buildRoomUrl,
  getActiveHolodeckProgram,
  getArrivalContext,
  getHolodeckSpawn,
  getRoomIdFromPathname,
  isFantasyProgram,
  isTropicalProgram,
  markRoomVisited,
  setActiveHolodeckProgram,
  type HolodeckProgramId,
  type RoomId,
} from './ship/rooms';
import { crewSim } from './ship/crewSim';
import { DeckMapModal } from './components/DeckMapModal';
import { ControlsModal } from './components/ControlsModal';

interface AppProps {
  roomId: RoomId;
}

export default function App({ roomId: initialRoomId }: AppProps) {
  const [activeRoomId, setActiveRoomId] = useState<RoomId>(initialRoomId);
  const activeRoomRef = useRef<RoomId>(initialRoomId);
  const sceneMountRef = useRef<HTMLDivElement | null>(null);
  const transitioningRef = useRef(false);

  const room = ROOMS[activeRoomId];

  const [visitedRooms, setVisitedRooms] = useState<RoomId[]>(() => markRoomVisited(initialRoomId));
  const [holodeckProgram, setHolodeckProgram] = useState<HolodeckProgramId>(() =>
    getActiveHolodeckProgram()
  );
  const holodeckProgramRef = useRef<HolodeckProgramId>(getActiveHolodeckProgram());
  const [dockOpen, setDockOpen] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(() => shipAudio.isEnabled());
  const [transitionTarget, setTransitionTarget] = useState<RoomId | null>(null);
  const [holoTransitionTarget, setHoloTransitionTarget] = useState<HolodeckProgramId | null>(null);
  const [arrivalFade, setArrivalFade] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [inVrMode, setInVrMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  // Seamless in-VR Holodeck simulation world switcher (never exits Oculus Quest XRSession!)
  const switchHolodeckProgram = useCallback(
    (targetProgram: HolodeckProgramId, fromProgram?: HolodeckProgramId) => {
      if (transitioningRef.current) return;
      if (activeRoomRef.current === 'holodeck' && holodeckProgramRef.current === targetProgram) return;
      transitioningRef.current = true;

      const prevProg = fromProgram || holodeckProgramRef.current;
      setMapOpen(false);
      setControlsOpen(false);
      setHoloTransitionTarget(targetProgram);

      // 1. Trigger 3D in-VR fade-to-black sphere inside headset
      window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 1, speed: 6.5 } }));

      window.setTimeout(() => {
        const sceneEl = sceneMountRef.current?.querySelector('a-scene') as any;
        const contentEl = sceneEl?.querySelector('#roomContent') as HTMLElement | null;
        const rigEl = sceneEl?.querySelector('#rig') as any;

        setActiveHolodeckProgram(targetProgram);
        holodeckProgramRef.current = targetProgram;
        setHolodeckProgram(targetProgram);

        const progDef = HOLODECK_PROGRAMS[targetProgram];
        const spawn = getHolodeckSpawn(targetProgram, prevProg);
        const [sx, sy, sz] = spawn.position;
        crewSim.onPlayerEnterHolodeckProgram(targetProgram, sx, sz);

        if (sceneEl && contentEl && rigEl) {
          // 2. Swap entire Holodeck 3D simulation world in place inside live WebXR <a-scene>
          contentEl.innerHTML = buildHolodeckRoom(targetProgram);

          // 3. Place VR rig at the exact arrival terrain elevation & orientation for this realm
          rigEl.object3D.position.set(sx, sy, sz);
          rigEl.object3D.rotation.set(0, (spawn.rotationY * Math.PI) / 180, 0);
          rigEl.setAttribute('quest-teleport', { roomId: 'holodeck' });

          // Update Quest laser pointer accent colors for the active fantasy world
          const leftHand = rigEl.querySelector('#leftHand');
          const rightHand = rigEl.querySelector('#rightHand');
          if (leftHand) {
            leftHand.setAttribute(
              'raycaster',
              `objects: .clickable; far: 55; lineColor: ${progDef.accentHex}; lineOpacity: 0.78`
            );
          }
          if (rightHand) {
            rightHand.setAttribute(
              'raycaster',
              `objects: .clickable; far: 55; lineColor: ${progDef.accentHex}; lineOpacity: 0.78`
            );
          }

          // Update atmospheric fog to match the chosen realm (Castle sky, Forest mist, or Dragon Cave)
          sceneEl.setAttribute('ship-environment', {
            fogColor: progDef.fogColor,
            fogDensity: progDef.fogDensity,
            exposure: 1.15,
          });

          window.requestAnimationFrame(() => {
            const rcEls = sceneEl.querySelectorAll('[raycaster]');
            rcEls.forEach((el: any) => {
              el.components?.raycaster?.refreshObjects?.();
            });
          });
        }

        document.title = `Aurora-9 — Holodeck: ${progDef.title} (WebXR)`;
        shipAudio.setHolodeckProgram(targetProgram);

        // 4. Fade smoothly back into the newly materialized simulation world
        window.setTimeout(() => {
          setHoloTransitionTarget(null);
          window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 0, speed: 5.5 } }));
          transitioningRef.current = false;
        }, 180);
      }, 420);
    },
    []
  );

  // Seamless in-session room page swap — keeps Oculus Quest XRSession 100% alive while updating the page URL!
  const swapRoomInSession = useCallback(
    (targetId: RoomId, fromId: RoomId, pushHistory: boolean) => {
      if (transitioningRef.current || targetId === activeRoomRef.current) return;
      transitioningRef.current = true;

      setMapOpen(false);
      setControlsOpen(false);
      setTransitionTarget(targetId);

      // 1. Trigger 3D in-VR fade-to-black sphere inside headset (plus 2D curtain on desktop)
      window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 1, speed: 6.5 } }));

      window.setTimeout(() => {
        const sceneEl = sceneMountRef.current?.querySelector('a-scene') as any;
        const contentEl = sceneEl?.querySelector('#roomContent') as HTMLElement | null;
        const rigEl = sceneEl?.querySelector('#rig') as any;

        // Entering Holodeck fresh from ship always initializes the iconic Star Trek grid first
        if (targetId === 'holodeck') {
          setActiveHolodeckProgram('grid');
          holodeckProgramRef.current = 'grid';
          setHolodeckProgram('grid');
        }

        const targetRoom = ROOMS[targetId];
        const spawn = targetRoom.spawnFrom[fromId] || targetRoom.defaultSpawn;
        const [sx, sy, sz] = spawn.position;
        // Move any escorting crew member seamlessly into the newly entered compartment & persist to localStorage
        crewSim.onPlayerEnterRoom(targetId, sx, sz);

        if (sceneEl && contentEl && rigEl) {
          // 2. Swap room 3D content inside the live WebXR <a-scene> (never destroys XRSession!)
          contentEl.innerHTML = buildRoomContentMarkup(
            targetId,
            targetId === 'holodeck' ? 'grid' : undefined
          );

          // 3. Position VR rig at the exact entrance doorway matching where the user came from
          rigEl.object3D.position.set(sx, sy, sz);
          rigEl.object3D.rotation.set(0, (spawn.rotationY * Math.PI) / 180, 0);
          rigEl.setAttribute('quest-teleport', { roomId: targetId });

          // Update Quest laser pointer accent colors for the new compartment
          const leftHand = rigEl.querySelector('#leftHand');
          const rightHand = rigEl.querySelector('#rightHand');
          if (leftHand) {
            leftHand.setAttribute('raycaster', `objects: .clickable; far: 55; lineColor: ${targetRoom.accentHex}; lineOpacity: 0.78`);
          }
          if (rightHand) {
            rightHand.setAttribute('raycaster', `objects: .clickable; far: 55; lineColor: ${targetRoom.accentHex}; lineOpacity: 0.78`);
          }

          // Update atmospheric fog to match the new room
          const fog =
            targetId === 'holodeck'
              ? {
                  color: HOLODECK_PROGRAMS.grid.fogColor,
                  density: HOLODECK_PROGRAMS.grid.fogDensity,
                }
              : ROOM_FOG[targetId];
          sceneEl.setAttribute('ship-environment', {
            fogColor: fog.color,
            fogDensity: fog.density,
            exposure: 1.15,
          });

          // Refresh raycaster caches on Quest controllers and desktop cursor once new room meshes mount
          window.requestAnimationFrame(() => {
            const rcEls = sceneEl.querySelectorAll('[raycaster]');
            rcEls.forEach((el: any) => {
              el.components?.raycaster?.refreshObjects?.();
            });
          });
        }

        // 4. Sync real page URL (/corridor.html, /holodeck.html, etc.), document title, audio & visited state
        if (pushHistory) {
          const nextUrl = buildRoomUrl(targetId, fromId);
          window.history.pushState({ roomId: targetId, fromId }, '', nextUrl);
        }
        document.documentElement.dataset.room = targetId;
        document.title = `Aurora-9 — ${ROOMS[targetId].title} (WebXR)`;
        activeRoomRef.current = targetId;
        setActiveRoomId(targetId);
        setVisitedRooms(markRoomVisited(targetId));
        shipAudio.setRoom(targetId);

        // 5. Fade smoothly back into the newly loaded compartment inside VR & desktop
        window.setTimeout(() => {
          setTransitionTarget(null);
          window.dispatchEvent(new CustomEvent('ship-vr-fade', { detail: { opacity: 0, speed: 5.5 } }));
          transitioningRef.current = false;
        }, 180);
      }, 460);
    },
    []
  );

  // Mount the persistent A-Frame WebXR scene ONCE on boot (survives all room transitions in VR!)
  useEffect(() => {
    registerShipAFrameComponents();
    shipAudio.setRoom(initialRoomId);
    setVisitedRooms(markRoomVisited(initialRoomId));

    const arrival = getArrivalContext(initialRoomId);
    crewSim.start(initialRoomId);
    crewSim.onPlayerEnterRoom(initialRoomId, arrival.spawn.position[0], arrival.spawn.position[2]);

    const mountEl = sceneMountRef.current;
    if (!mountEl) return;

    mountEl.innerHTML = buildPersistentSceneMarkup(initialRoomId, arrival.spawn);
    const sceneEl = mountEl.querySelector('a-scene') as any;

    const fadeTimer = window.setTimeout(() => {
      setArrivalFade(false);
    }, 180);

    const onEnterVr = () => setInVrMode(true);
    const onExitVr = () => setInVrMode(false);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);

    if (sceneEl) {
      sceneEl.addEventListener('enter-vr', onEnterVr);
      sceneEl.addEventListener('exit-vr', onExitVr);

      const attachCanvasListeners = () => {
        const canvas = sceneEl.canvas as HTMLCanvasElement | undefined;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', onContextLost);
          canvas.addEventListener('webglcontextrestored', onContextRestored);
        }
      };

      if (sceneEl.hasLoaded) {
        attachCanvasListeners();
      } else {
        sceneEl.addEventListener('renderstart', attachCanvasListeners, { once: true });
      }
    }

    return () => {
      window.clearTimeout(fadeTimer);
      if (sceneEl) {
        sceneEl.removeEventListener('enter-vr', onEnterVr);
        sceneEl.removeEventListener('exit-vr', onExitVr);
        const canvas = sceneEl.canvas as HTMLCanvasElement | undefined;
        if (canvas) {
          canvas.removeEventListener('webglcontextlost', onContextLost);
          canvas.removeEventListener('webglcontextrestored', onContextRestored);
        }
      }
      mountEl.innerHTML = '';
    };
  }, [initialRoomId]);

  // Listen to 3D bulkhead portal clicks, proximity warnings, browser back/forward, and hotkeys
  useEffect(() => {
    const onShipNavigate = (e: Event) => {
      const detail = (e as CustomEvent).detail as { target?: RoomId; from?: RoomId } | undefined;
      if (detail?.target && ROOMS[detail.target]) {
        swapRoomInSession(detail.target, detail.from || activeRoomRef.current, true);
      }
    };

    const onDoorTooFar = (e: Event) => {
      const detail = (e as CustomEvent).detail as { targetTitle?: string } | undefined;
      setNotice(
        `Move closer to the "${detail?.targetTitle || 'bay'}" airlock — teleport near the entrance to open the door.`
      );
    };

    const onPopState = () => {
      const target = getRoomIdFromPathname(window.location.pathname);
      if (target && target !== activeRoomRef.current) {
        swapRoomInSession(target, activeRoomRef.current, false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'KeyM') {
        setMapOpen((prev) => !prev);
      } else if (e.code === 'KeyC') {
        window.dispatchEvent(new CustomEvent('ship-toggle-context-menu'));
      } else if (e.code === 'Escape') {
        setMapOpen(false);
        setControlsOpen(false);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (e.target instanceof HTMLCanvasElement) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('ship-toggle-context-menu'));
      }
    };

    const onShipNotice = (e: Event) => {
      const msg = (e as CustomEvent).detail?.message;
      if (typeof msg === 'string' && msg.trim()) {
        setNotice(msg);
      }
    };

    const onHolodeckProgram = (e: Event) => {
      const detail = (e as CustomEvent).detail as
        | { target?: HolodeckProgramId; from?: HolodeckProgramId }
        | undefined;
      if (detail?.target && HOLODECK_PROGRAMS[detail.target]) {
        switchHolodeckProgram(detail.target, detail.from);
      }
    };

    const onGotoCastle = () => switchHolodeckProgram('castle');
    const onGotoForest = () => switchHolodeckProgram('forest');
    const onGotoCave = () => switchHolodeckProgram('dragon_cave');
    const onGotoBeach = () => switchHolodeckProgram('beach');
    const onGotoSanctuary = () => switchHolodeckProgram('beach_sanctuary');
    const onGotoBodyArt = () => switchHolodeckProgram('beach_bodyart');
    const onGotoGrid = () => switchHolodeckProgram('grid');

    window.addEventListener('ship-navigate', onShipNavigate);
    window.addEventListener('ship-holodeck-program', onHolodeckProgram);
    window.addEventListener('holo-goto-castle', onGotoCastle);
    window.addEventListener('holo-goto-forest', onGotoForest);
    window.addEventListener('holo-goto-dragon_cave', onGotoCave);
    window.addEventListener('holo-goto-beach', onGotoBeach);
    window.addEventListener('holo-goto-beach_sanctuary', onGotoSanctuary);
    window.addEventListener('holo-goto-beach_bodyart', onGotoBodyArt);
    window.addEventListener('holo-goto-grid', onGotoGrid);
    window.addEventListener('ship-door-too-far', onDoorTooFar);
    window.addEventListener('ship-notice', onShipNotice);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('contextmenu', onContextMenu);
    return () => {
      window.removeEventListener('ship-navigate', onShipNavigate);
      window.removeEventListener('ship-holodeck-program', onHolodeckProgram);
      window.removeEventListener('holo-goto-castle', onGotoCastle);
      window.removeEventListener('holo-goto-forest', onGotoForest);
      window.removeEventListener('holo-goto-dragon_cave', onGotoCave);
      window.removeEventListener('holo-goto-beach', onGotoBeach);
      window.removeEventListener('holo-goto-beach_sanctuary', onGotoSanctuary);
      window.removeEventListener('holo-goto-beach_bodyart', onGotoBodyArt);
      window.removeEventListener('holo-goto-grid', onGotoGrid);
      window.removeEventListener('ship-door-too-far', onDoorTooFar);
      window.removeEventListener('ship-notice', onShipNotice);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [swapRoomInSession, switchHolodeckProgram]);

  // Auto-dismiss transient notice
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const handleEnterVr = async () => {
    shipAudio.unlockIfEnabled();
    const sceneEl = sceneMountRef.current?.querySelector('a-scene') as any;
    if (!sceneEl) return;

    const xr = (navigator as any).xr;
    if (!xr || typeof xr.isSessionSupported !== 'function') {
      setNotice('WebXR was not detected in this browser. Open this link in Meta Quest Browser, or click the deck floor to teleport.');
      return;
    }

    try {
      const supported = await xr.isSessionSupported('immersive-vr');
      if (!supported) {
        setNotice('No VR headset detected. On Oculus Quest, open this page in the Quest Browser and tap "Enter VR".');
        return;
      }
      await sceneEl.enterVR();
    } catch {
      setNotice('Could not start VR session. Check WebXR permissions in your Quest headset.');
    }
  };

  const handleToggleAudio = () => {
    const next = shipAudio.toggle();
    setAudioEnabled(next);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050811] select-none">
      {/* Dedicated isolated A-Frame WebGL mount container */}
      <div ref={sceneMountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* Graceful WebGL Context Loss Fallback */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b14] p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-700 bg-[#0d1526] p-6">
            <h2 className="font-display text-lg font-bold text-white">WebGL Context Paused</h2>
            <p className="mt-2 text-sm text-slate-300">
              Reload the compartment page to restore the 3D scene.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              Reload Compartment
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Deck & Page Indicator (+ Holodeck Program Bar when in Holodeck) */}
      {!inVrMode && (
        <div className="fixed top-4 left-4 z-20 flex flex-col gap-2">
          <header className="pointer-events-none flex flex-col gap-0.5 rounded-lg border border-slate-700/60 bg-[#080d18]/88 px-4 py-2.5">
            <div className="flex items-center gap-2.5 text-xs text-slate-400">
              <span className="font-display font-bold tracking-wider text-slate-200">Aurora-9</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeRoomId === 'holodeck'
                  ? holodeckProgram === 'grid'
                    ? 'Holodeck · Standby'
                    : isTropicalProgram(holodeckProgram)
                      ? 'Holodeck · Tropical Realm'
                      : 'Holodeck · Fantasy Realm'
                  : room.deck}
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-display text-base font-bold tracking-wide text-white sm:text-lg">
                {activeRoomId === 'holodeck'
                  ? HOLODECK_PROGRAMS[holodeckProgram].title
                  : room.title}
              </h1>
              <span
                className="font-mono-num text-xs font-medium"
                style={{
                  color:
                    activeRoomId === 'holodeck'
                      ? HOLODECK_PROGRAMS[holodeckProgram].accentHex
                      : room.accentHex,
                }}
              >
                /{room.file}
              </span>
            </div>
          </header>

          {activeRoomId === 'holodeck' && (
            <div className="flex flex-col gap-1.5">
              <div
                role="group"
                aria-label="Holodeck Simulation Programs"
                className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/65 bg-[#080d18]/92 p-1.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (holodeckProgram === 'grid') return;
                    shipAudio.unlockIfEnabled();
                    shipAudio.playMagicPortal();
                    switchHolodeckProgram('grid', holodeckProgram);
                  }}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    holodeckProgram === 'grid'
                      ? 'bg-slate-800 text-white ring-1 ring-slate-600'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span className="inline-block h-2 w-2 shrink-0 rounded-xs bg-[#facc15]" />
                  <span>Hologrid</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isFantasyProgram(holodeckProgram)) return;
                    shipAudio.unlockIfEnabled();
                    shipAudio.playMagicPortal();
                    switchHolodeckProgram('castle', holodeckProgram);
                  }}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isFantasyProgram(holodeckProgram)
                      ? 'bg-slate-800 text-white ring-1 ring-slate-600'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span className="inline-block h-2 w-2 shrink-0 rounded-xs bg-[#f59e0b]" />
                  <span>Fantasy Realm</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isTropicalProgram(holodeckProgram)) return;
                    shipAudio.unlockIfEnabled();
                    shipAudio.playMagicPortal();
                    switchHolodeckProgram('beach', holodeckProgram);
                  }}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                    isTropicalProgram(holodeckProgram)
                      ? 'bg-slate-800 text-white ring-1 ring-slate-600'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span className="inline-block h-2 w-2 shrink-0 rounded-xs bg-[#06b6d4]" />
                  <span>Tropical Realm</span>
                </button>
              </div>

              {isTropicalProgram(holodeckProgram) && (
                <div
                  role="group"
                  aria-label="Tropical Realm Coves"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/55 bg-[#080d18]/88 p-1"
                >
                  {(
                    [
                      { id: 'beach', label: 'Sunny Cove', col: '#06b6d4' },
                      { id: 'beach_sanctuary', label: 'Solstice Sanctuary', col: '#f59e0b' },
                      { id: 'beach_bodyart', label: 'Painted Sands (Body-Art)', col: '#ec4899' },
                    ] as const
                  ).map((cove) => (
                    <button
                      key={cove.id}
                      type="button"
                      onClick={() => {
                        if (holodeckProgram === cove.id) return;
                        shipAudio.unlockIfEnabled();
                        shipAudio.playMagicPortal();
                        switchHolodeckProgram(cove.id, holodeckProgram);
                      }}
                      className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors ${
                        holodeckProgram === cove.id
                          ? 'bg-slate-800 text-white ring-1 ring-slate-600'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                      }`}
                    >
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-xs"
                        style={{ backgroundColor: cove.col }}
                      />
                      <span>{cove.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Subtle Transient Notice (Proximity hint / VR guidance) */}
      {notice && !inVrMode && (
        <div
          role="status"
          className="fixed top-4 right-4 z-30 max-w-sm rounded-lg border border-slate-700/80 bg-[#0b1220]/95 px-4 py-3 text-xs leading-relaxed text-slate-200 shadow-lg"
        >
          {notice}
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {!inVrMode && (
        <div
          className={`fixed bottom-4 left-1/2 z-20 w-[min(960px,95vw)] -translate-x-1/2 transition-transform duration-200 ease-out ${
            dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              aria-expanded={dockOpen}
              className="flex h-8 items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700/70 bg-[#090f1b]/92 px-3.5 text-xs font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">Hide Panel</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">Show Panel</span>
                </>
              )}
            </button>
          </div>

          <nav
            aria-label="Compartment navigation and controls"
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-700/70 bg-[#090f1b]/92 px-3 py-2.5 shadow-2xl sm:flex-nowrap sm:px-4"
          >
            <div className="flex items-center gap-1 overflow-x-auto py-0.5">
              {ROOM_ORDER.map((id) => {
                const target = ROOMS[id];
                const isActive = id === activeRoomId;
                return (
                  <a
                    key={id}
                    href={buildRoomUrl(id, activeRoomId)}
                    onClick={(e) => {
                      e.preventDefault();
                      if (!isActive) {
                        shipAudio.unlockIfEnabled();
                        shipAudio.playAirlockTransition();
                        swapRoomInSession(id, activeRoomId, true);
                      }
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      isActive
                        ? 'bg-slate-800 text-white ring-1 ring-slate-600'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-xs"
                      style={{ backgroundColor: target.accentHex }}
                    />
                    <span>{target.shortTitle}</span>
                  </a>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 border-t border-slate-800 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('ship-toggle-context-menu'))}
                title="Context Commands (C or Right-Click)"
                className="flex h-10 items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/12 px-3 text-xs font-medium whitespace-nowrap text-amber-200 transition-colors hover:bg-amber-500/22 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <Command className="h-3.5 w-3.5" />
                <span>Commands</span>
              </button>

              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/90 px-3 text-xs font-medium whitespace-nowrap text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Deck Map</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={audioEnabled ? 'Mute audio' : 'Unmute audio'}
                title={audioEnabled ? 'Mute audio' : 'Unmute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/90 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {audioEnabled ? <Volume2 className="h-4 w-4 text-sky-400" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                aria-label="Controls guide"
                title="Controls"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/90 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleEnterVr}
                className="flex h-10 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 text-xs font-semibold whitespace-nowrap text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-white"
              >
                <Glasses className="h-4 w-4" />
                <span>Enter VR</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Deck Blueprint Modal */}
      {mapOpen && (
        <DeckMapModal
          currentRoom={activeRoomId}
          visitedRooms={visitedRooms}
          onClose={() => setMapOpen(false)}
          onNavigate={(target) => {
            shipAudio.unlockIfEnabled();
            shipAudio.playAirlockTransition();
            swapRoomInSession(target, activeRoomId, true);
          }}
        />
      )}

      {/* Controls Modal */}
      {controlsOpen && <ControlsModal onClose={() => setControlsOpen(false)} />}

      {/* Smooth Desktop Transition Curtain (In VR, the 3D vr-fader sphere handles transitions natively!) */}
      {!inVrMode && (
        <div
          aria-hidden={!transitionTarget && !holoTransitionTarget && !arrivalFade}
          className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04070f] transition-opacity duration-300 ${
            transitionTarget || holoTransitionTarget || arrivalFade ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {transitionTarget && (
            <div className="text-center">
              <p className="text-xs font-medium tracking-wider text-slate-400">
                Entering Airlock
              </p>
              <p className="font-display mt-1.5 text-2xl font-bold text-white">
                {ROOMS[transitionTarget].title}
              </p>
              <p
                className="font-mono-num mt-1 text-xs"
                style={{ color: ROOMS[transitionTarget].accentHex }}
              >
                /{ROOMS[transitionTarget].file}
              </p>
            </div>
          )}
          {!transitionTarget && holoTransitionTarget && (
            <div className="text-center">
              <p className="text-xs font-medium tracking-wider text-amber-300/80">
                {holoTransitionTarget === 'grid'
                  ? 'Ending Holodeck Program'
                  : isTropicalProgram(holoTransitionTarget)
                    ? isTropicalProgram(holodeckProgram)
                      ? 'Entering Coastal Cove Portal'
                      : 'Loading Holodeck Program · Tropical Realm'
                    : isFantasyProgram(holodeckProgram)
                      ? 'Entering Realm Portal'
                      : 'Loading Holodeck Program · Fantasy Realm'}
              </p>
              <p className="font-display mt-1.5 text-2xl font-bold text-white">
                {HOLODECK_PROGRAMS[holoTransitionTarget].title}
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: HOLODECK_PROGRAMS[holoTransitionTarget].accentHex }}
              >
                {HOLODECK_PROGRAMS[holoTransitionTarget].subtitle}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
