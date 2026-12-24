import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Glasses,
  HelpCircle,
  Map as MapIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { registerShipAFrameComponents } from './aframe/components';
import {
  ROOM_FOG,
  buildPersistentSceneMarkup,
  buildRoomContentMarkup,
} from './aframe/sceneTemplates';
import { shipAudio } from './aframe/audio';
import {
  ROOMS,
  ROOM_ORDER,
  buildRoomUrl,
  getArrivalContext,
  getRoomIdFromPathname,
  markRoomVisited,
  type RoomId,
} from './ship/rooms';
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
  const [dockOpen, setDockOpen] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(() => shipAudio.isEnabled());
  const [transitionTarget, setTransitionTarget] = useState<RoomId | null>(null);
  const [arrivalFade, setArrivalFade] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [inVrMode, setInVrMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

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

        if (sceneEl && contentEl && rigEl) {
          // 2. Swap room 3D content inside the live WebXR <a-scene> (never destroys XRSession!)
          contentEl.innerHTML = buildRoomContentMarkup(targetId);

          // 3. Position VR rig at the exact entrance doorway matching where the user came from
          const targetRoom = ROOMS[targetId];
          const spawn = targetRoom.spawnFrom[fromId] || targetRoom.defaultSpawn;
          const [sx, sy, sz] = spawn.position;
          rigEl.object3D.position.set(sx, sy, sz);
          rigEl.object3D.rotation.set(0, (spawn.rotationY * Math.PI) / 180, 0);
          rigEl.setAttribute('quest-teleport', { roomId: targetId });

          // Update Quest laser pointer accent colors for the new compartment
          const leftHand = rigEl.querySelector('#leftHand');
          const rightHand = rigEl.querySelector('#rightHand');
          if (leftHand) {
            leftHand.setAttribute('raycaster', `objects: .clickable; far: 36; lineColor: ${targetRoom.accentHex}; lineOpacity: 0.78`);
          }
          if (rightHand) {
            rightHand.setAttribute('raycaster', `objects: .clickable; far: 36; lineColor: ${targetRoom.accentHex}; lineOpacity: 0.78`);
          }

          // Update atmospheric fog to match the new room
          const fog = ROOM_FOG[targetId];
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

        // 4. Sync real page URL (/corridor.html, /engineering.html, etc.), document title, audio & visited state
        if (pushHistory) {
          const nextUrl = buildRoomUrl(targetId, fromId);
          window.history.pushState({ roomId: targetId, fromId }, '', nextUrl);
        }
        document.documentElement.dataset.room = targetId;
        document.title = `Аврора-9 — ${ROOMS[targetId].title} (WebXR)`;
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
        `Подойдите ближе к шлюзу «${detail?.targetTitle || 'отсека'}» — телепортируйтесь ко входу, чтобы открыть дверь.`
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
      } else if (e.code === 'Escape') {
        setMapOpen(false);
        setControlsOpen(false);
      }
    };

    window.addEventListener('ship-navigate', onShipNavigate);
    window.addEventListener('ship-door-too-far', onDoorTooFar);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('ship-navigate', onShipNavigate);
      window.removeEventListener('ship-door-too-far', onDoorTooFar);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [swapRoomInSession]);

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
      setNotice('WebXR не обнаружен в этом браузере. Откройте ссылку в Meta Quest Browser или кликайте по полу для телепортации.');
      return;
    }

    try {
      const supported = await xr.isSessionSupported('immersive-vr');
      if (!supported) {
        setNotice('VR-шлем не подключён. В Oculus Quest нажмите «Войти в VR» в встроенном браузере.');
        return;
      }
      await sceneEl.enterVR();
    } catch {
      setNotice('Не удалось запустить VR-сессию. Проверьте разрешение WebXR в шлеме Quest.');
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
            <h2 className="font-display text-lg font-bold text-white">Контекст WebGL приостановлен</h2>
            <p className="mt-2 text-sm text-slate-300">
              Перезагрузите страницу отсека, чтобы восстановить 3D-сцену.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              Перезагрузить отсек
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Deck & Page Indicator */}
      {!inVrMode && (
        <header className="pointer-events-none fixed top-4 left-4 z-20 flex flex-col gap-0.5 rounded-lg border border-slate-700/60 bg-[#080d18]/88 px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <span className="font-display font-bold tracking-wider text-slate-200">Аврора-9</span>
            <span aria-hidden="true">·</span>
            <span>{room.deck}</span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-display text-base font-bold tracking-wide text-white sm:text-lg">
              {room.title}
            </h1>
            <span
              className="font-mono-num text-xs font-medium"
              style={{ color: room.accentHex }}
            >
              /{room.file}
            </span>
          </div>
        </header>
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
                  <span className="whitespace-nowrap">Скрыть панель</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">Показать панель</span>
                </>
              )}
            </button>
          </div>

          <nav
            aria-label="Навигация по отсекам и управлению"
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
                onClick={() => setMapOpen(true)}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/90 px-3 text-xs font-medium whitespace-nowrap text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Карта</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={audioEnabled ? 'Выключить звук' : 'Включить звук'}
                title={audioEnabled ? 'Выключить звук' : 'Включить звук'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/90 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {audioEnabled ? <Volume2 className="h-4 w-4 text-sky-400" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                aria-label="Справка по управлению"
                title="Управление"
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
                <span>Войти в VR</span>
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
          aria-hidden={!transitionTarget && !arrivalFade}
          className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04070f] transition-opacity duration-300 ${
            transitionTarget || arrivalFade ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {transitionTarget && (
            <div className="text-center">
              <p className="text-xs font-medium tracking-wider text-slate-400">
                Переход через шлюз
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
        </div>
      )}
    </div>
  );
}
