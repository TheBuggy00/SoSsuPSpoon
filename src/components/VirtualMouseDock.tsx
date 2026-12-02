import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  SplitCount,
  SplitPane,
  VirtualMouseConfig,
  VirtualMouseDirection,
} from '../types/splitWindow';

interface VirtualMouseDockProps {
  mice: VirtualMouseConfig[];
  panes: SplitPane[];
  splitCount: SplitCount;
  onToggleActive: (mouseId: string) => void;
  onChangeSpeed: (mouseId: string, speedPx: number) => void;
  onChangeDirection: (mouseId: string, direction: VirtualMouseDirection) => void;
  onToggleAssignedPane: (mouseId: string, paneId: string) => void;
  onResetMiceFlows: (mouseId: string) => void;
  onStepScroll: (mouseId: string, deltaPx: number) => void;
  onRemoveMouse: (mouseId: string) => void;
  onAddVirtualMouse: () => void;
  onSetupSixMiceAndLaunch: () => void;
  onToggleAllMice: (active: boolean) => void;
}

export const VirtualMouseDock: React.FC<VirtualMouseDockProps> = ({
  mice,
  panes,
  splitCount,
  onToggleActive,
  onChangeSpeed,
  onChangeDirection,
  onToggleAssignedPane,
  onResetMiceFlows,
  onStepScroll,
  onRemoveMouse,
  onAddVirtualMouse,
  onSetupSixMiceAndLaunch,
  onToggleAllMice,
}) => {
  const visiblePanes = panes.slice(0, splitCount);
  const activeCount = mice.filter((m) => m.active).length;

  return (
    <section
      aria-label="Souris virtuelles multi-tâches"
      className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
    >
      {/* Compact Dock Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display text-sm font-semibold text-white">
            Souris virtuelles
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            {activeCount} actives / {mice.length}
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-slate-400">
            Continuent en arrière-plan pendant que vous travaillez ailleurs
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSetupSixMiceAndLaunch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>6 fenêtres + 6 souris actives</span>
          </button>

          <button
            type="button"
            onClick={onAddVirtualMouse}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter souris</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleAllMice(activeCount < mice.length)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeCount > 0 && activeCount === mice.length ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                <span>Tout stopper</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tout lancer</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Virtual Mice Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {mice.map((mouse, idx) => {
          const activeVisibleTargets = mouse.assignedPaneIds.filter((id) =>
            visiblePanes.some((p) => p.id === id)
          );
          const isSpawned = Boolean(mouse.spawned);
          const isEven = idx % 2 === 0;
          const accentHex = isSpawned
            ? '#10B981'
            : isEven
              ? '#F59E0B'
              : '#38BDF8';

          return (
            <div
              key={mouse.id}
              className={`flex items-center gap-3 rounded-xl border bg-slate-950/65 px-3 py-2.5 transition-colors ${
                mouse.active
                  ? isSpawned
                    ? 'border-emerald-500/75'
                    : isEven
                      ? 'border-amber-500/70'
                      : 'border-sky-500/70'
                  : 'border-slate-800'
              }`}
            >
              {/* Compact Interactive Virtual Mouse SVG */}
              <div className="shrink-0">
                <svg
                  width="42"
                  height="56"
                  viewBox="0 0 54 70"
                  className="select-none"
                  role="group"
                  aria-label={`${mouse.name} interactive`}
                >
                  <rect
                    x="3"
                    y="3"
                    width="48"
                    height="64"
                    rx="24"
                    fill="#0B1120"
                    stroke={mouse.active ? accentHex : '#475569'}
                    strokeWidth="2.2"
                  />
                  <path
                    d="M 5 26 L 5 25 A 22 22 0 0 1 25 5 L 25 26 Z"
                    fill="#1E293B"
                    className="cursor-pointer hover:fill-slate-700 transition-colors"
                    onClick={() => onStepScroll(mouse.id, -140)}
                  >
                    <title>Clic gauche : remonter les fenêtres assignées</title>
                  </path>
                  <path
                    d="M 29 5 A 22 22 0 0 1 49 25 L 49 26 L 29 26 Z"
                    fill="#1E293B"
                    className="cursor-pointer hover:fill-slate-700 transition-colors"
                    onClick={() => onStepScroll(mouse.id, 140)}
                  >
                    <title>Clic droit : descendre les fenêtres assignées</title>
                  </path>
                  <line
                    x1="4"
                    y1="27"
                    x2="50"
                    y2="27"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="22"
                    y="9"
                    width="10"
                    height="16"
                    rx="5"
                    fill={mouse.active ? accentHex : '#94A3B8'}
                    className="cursor-pointer transition-colors"
                    onClick={() => onToggleActive(mouse.id)}
                    onWheel={(e) => {
                      e.preventDefault();
                      const step = e.deltaY > 0 ? 15 : -15;
                      const next = Math.min(
                        280,
                        Math.max(20, mouse.speedPx + step)
                      );
                      onChangeSpeed(mouse.id, next);
                    }}
                  >
                    <title>
                      Molette virtuelle : cliquer pour démarrer/arrêter, scroller pour ajuster la vitesse
                    </title>
                  </rect>
                  <text
                    x="27"
                    y="48"
                    fill="#94A3B8"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="middle"
                  >
                    {`SV${String(idx + 1).padStart(2, '0')}`}
                  </text>
                </svg>
              </div>

              {/* Controls */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 truncate text-xs">
                    <span className="font-display font-semibold text-white">
                      {mouse.name}
                    </span>
                    <span className="mx-1.5 text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {mouse.direction === 'down' ? '+' : '−'}
                      {mouse.speedPx} px/s
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDirection(
                          mouse.id,
                          mouse.direction === 'down' ? 'up' : 'down'
                        )
                      }
                      aria-label={`Inverser le sens de ${mouse.name}`}
                      className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 transition-colors hover:text-white cursor-pointer"
                    >
                      {mouse.direction === 'down' ? (
                        <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUp className="h-3 w-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleActive(mouse.id)}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mouse.active
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : isEven
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {mouse.active ? (
                        <>
                          <Pause className="h-3 w-3" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" />
                          <span>Lancer</span>
                        </>
                      )}
                    </button>

                    {mice.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveMouse(mouse.id)}
                        title="Supprimer cette souris virtuelle"
                        aria-label={`Supprimer ${mouse.name}`}
                        className="rounded border border-slate-800 bg-slate-900 p-1 text-slate-400 transition-colors hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Target panes + Speed range */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label={`Fenêtres assignées à ${mouse.name}`}
                    className="flex flex-wrap items-center gap-1"
                  >
                    {visiblePanes.map((pane, pIdx) => {
                      const assigned = activeVisibleTargets.includes(pane.id);
                      return (
                        <button
                          key={pane.id}
                          type="button"
                          onClick={() => onToggleAssignedPane(mouse.id, pane.id)}
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                            assigned
                              ? isSpawned
                                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/50'
                                : isEven
                                  ? 'bg-amber-500/25 text-amber-200 border border-amber-500/50'
                                  : 'bg-sky-500/25 text-sky-200 border border-sky-500/50'
                              : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
                          }`}
                        >
                          F{String(pIdx + 1).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="range"
                      min={20}
                      max={280}
                      step={5}
                      value={mouse.speedPx}
                      aria-label={`Vitesse de ${mouse.name}`}
                      onChange={(e) =>
                        onChangeSpeed(mouse.id, Number(e.target.value))
                      }
                      className="h-1.5 w-16 accent-amber-500 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onResetMiceFlows(mouse.id)}
                      title="Remonter les fenêtres assignées en haut"
                      aria-label={`Remonter les fenêtres de ${mouse.name}`}
                      className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
