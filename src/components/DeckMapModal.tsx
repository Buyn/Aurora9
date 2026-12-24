import { X, ArrowUpRight, Check } from 'lucide-react';
import { ROOMS, ROOM_ORDER, SHIP_EDGES, type RoomId } from '../ship/rooms';

interface DeckMapModalProps {
  currentRoom: RoomId;
  visitedRooms: RoomId[];
  onClose: () => void;
  onNavigate: (target: RoomId) => void;
}

export function DeckMapModal({
  currentRoom,
  visitedRooms,
  onClose,
  onNavigate,
}: DeckMapModalProps) {
  const visitedSet = new Set(visitedRooms);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Схема отсеков корабля"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-xl border border-slate-700/80 bg-[#0b111e] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              Схема отсеков корабля «Аврора-9»
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Каждый отсек — отдельная A-Frame веб-страница. Выберите отсек для перехода.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карту"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-12">
          {/* Interactive Hull Blueprint SVG */}
          <div className="md:col-span-6">
            <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#060a12] p-4">
              <svg
                viewBox="0 0 100 100"
                className="mx-auto h-72 w-full max-w-[290px]"
                aria-label="План палубы Аврора-9"
              >
                {/* Ship outer silhouette enclosing all 8 compartments */}
                <path
                  d="M50 3 L74 16 L95 24 L95 78 L74 88 L59 97 L41 97 L26 88 L5 74 L5 28 L26 16 Z"
                  fill="#0d1626"
                  stroke="#243550"
                  strokeWidth="0.9"
                />

                {/* Connections between room pages */}
                {SHIP_EDGES.map(([a, b]) => {
                  const ra = ROOMS[a];
                  const rb = ROOMS[b];
                  const isAdjacentToCurrent = a === currentRoom || b === currentRoom;
                  return (
                    <line
                      key={`${a}-${b}`}
                      x1={ra.mapPos.x}
                      y1={ra.mapPos.y}
                      x2={rb.mapPos.x}
                      y2={rb.mapPos.y}
                      stroke={isAdjacentToCurrent ? '#38bdf8' : '#334155'}
                      strokeWidth={isAdjacentToCurrent ? '1.35' : '0.9'}
                      strokeDasharray={isAdjacentToCurrent ? undefined : '2 1.5'}
                    />
                  );
                })}

                {/* Clickable Room Nodes */}
                {ROOM_ORDER.map((id) => {
                  const room = ROOMS[id];
                  const isCurrent = id === currentRoom;
                  const isVisited = visitedSet.has(id);
                  return (
                    <g
                      key={id}
                      className="cursor-pointer"
                      onClick={() => {
                        if (!isCurrent) onNavigate(id);
                      }}
                    >
                      <circle
                        cx={room.mapPos.x}
                        cy={room.mapPos.y}
                        r={isCurrent ? 6.6 : 5.4}
                        fill={isCurrent ? room.accentHex : '#131f33'}
                        stroke={isCurrent ? '#ffffff' : isVisited ? room.accentHex : '#475569'}
                        strokeWidth={isCurrent ? '1.2' : '0.9'}
                      />
                      <text
                        x={room.mapPos.x}
                        y={room.mapPos.y + 10.5}
                        textAnchor="middle"
                        fill={isCurrent ? '#ffffff' : '#cbd5e1'}
                        fontSize="4.1"
                        fontWeight={isCurrent ? '700' : '500'}
                      >
                        {room.shortTitle}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
                <span>Посещено отсеков: {visitedRooms.length} из {ROOM_ORDER.length}</span>
                <span className="font-mono-num text-slate-300">/{ROOMS[currentRoom].file}</span>
              </div>
            </div>
          </div>

          {/* Room Page Directory List */}
          <div className="flex flex-col justify-between gap-2 md:col-span-6">
            <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
              {ROOM_ORDER.map((id) => {
                const room = ROOMS[id];
                const isCurrent = id === currentRoom;
                const isVisited = visitedSet.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onNavigate(id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      isCurrent
                        ? 'border-sky-500/70 bg-sky-950/40 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
                          style={{ backgroundColor: room.accentHex }}
                        />
                        <span className="truncate text-sm font-semibold">{room.title}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono-num text-slate-300">/{room.file}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{room.deck}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-xs">
                      {isCurrent ? (
                        <span className="font-medium text-sky-300">Вы здесь</span>
                      ) : (
                        <>
                          {isVisited && <Check className="h-3.5 w-3.5 text-slate-400" />}
                          <ArrowUpRight className="h-4 w-4 text-slate-400" />
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
