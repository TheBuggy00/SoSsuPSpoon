import React from 'react';
import {
  ArrowUpToLine,
  Columns2,
  Grid2x2,
  Grid3x3,
  Link2,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AutoScrollMode,
  CruiseSpeed,
  ScrollEndBehavior,
  SplitCount,
} from '../types/splitWindow';

interface SplitToolbarProps {
  splitCount: SplitCount;
  onChangeSplitCount: (count: SplitCount) => void;
  syncWheel: boolean;
  onToggleSyncWheel: () => void;
  cruiseSpeed: CruiseSpeed;
  onChangeCruiseSpeed: (speed: CruiseSpeed) => void;
  endBehavior: ScrollEndBehavior;
  onChangeEndBehavior: (behavior: ScrollEndBehavior) => void;
  autoScrollMode: AutoScrollMode;
  currentSpeedPx: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRotatePanes: () => void;
  onScrollAllTop: () => void;
  onResetAll: () => void;
}

const SPEED_OPTIONS: { value: CruiseSpeed; label: string }[] = [
  { value: 'slow', label: 'Lente' },
  { value: 'medium', label: 'Normale' },
  { value: 'fast', label: 'Rapide' },
];

const END_BEHAVIOR_OPTIONS: { value: ScrollEndBehavior; label: string }[] = [
  { value: 'bounce', label: 'Aller-retour' },
  { value: 'loop', label: 'Boucle' },
  { value: 'stop', label: 'Stop' },
];

export const SplitToolbar: React.FC<SplitToolbarProps> = ({
  splitCount,
  onChangeSplitCount,
  syncWheel,
  onToggleSyncWheel,
  cruiseSpeed,
  onChangeCruiseSpeed,
  endBehavior,
  onChangeEndBehavior,
  autoScrollMode,
  currentSpeedPx,
  soundEnabled,
  onToggleSound,
  onRotatePanes,
  onScrollAllTop,
  onResetAll,
}) => {
  const wheelColor =
    autoScrollMode === 'cruise'
      ? '#10B981'
      : autoScrollMode === 'anchor'
        ? '#F59E0B'
        : '#94A3B8';

  const statusLabel =
    autoScrollMode === 'cruise'
      ? 'Descente continue active'
      : autoScrollMode === 'anchor'
        ? 'Ancre active · 2e clic molette = créer souris virtuelle'
        : '1× clic molette = descendre · 2× = créer souris virtuelle';

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Split count (2 / 4 / 6), Wheel sync, Speed, End behavior */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Nombre de fenêtres"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1"
          >
            <button
              type="button"
              onClick={() => onChangeSplitCount(2)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                splitCount === 2
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>2 fenêtres</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSplitCount(4)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                splitCount === 4
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              <span>4 fenêtres</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSplitCount(6)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                splitCount === 6
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              <span>6 fenêtres</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSyncWheel}
            aria-pressed={syncWheel}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              syncWheel
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:text-white'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>{syncWheel ? 'Molette liée' : 'Molette séparée'}</span>
          </button>

          <div
            role="group"
            aria-label="Vitesse de descente"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1"
          >
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeCruiseSpeed(opt.value)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cruiseSpeed === opt.value
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Comportement en fin de page"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1"
          >
            {END_BEHAVIOR_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeEndBehavior(opt.value)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  endBehavior === opt.value
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Mouse status + Utility actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs mr-1">
            <svg
              width="18"
              height="22"
              viewBox="0 0 28 34"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="2"
                width="22"
                height="30"
                rx="11"
                stroke="#64748B"
                strokeWidth="2"
              />
              <rect
                x="11.5"
                y="5.5"
                width="5"
                height="8"
                rx="2.5"
                fill={wheelColor}
              />
            </svg>
            <span
              className={
                autoScrollMode === 'cruise'
                  ? 'font-medium text-emerald-400'
                  : autoScrollMode === 'anchor'
                    ? 'font-medium text-amber-400'
                    : 'text-slate-300'
              }
            >
              {statusLabel}
            </span>
            {autoScrollMode !== 'off' && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {currentSpeedPx > 0 ? `+${currentSpeedPx}` : currentSpeedPx} px/s
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onScrollAllTop}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpToLine className="h-3.5 w-3.5" />
            <span>Haut</span>
          </button>

          <button
            type="button"
            onClick={onRotatePanes}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Permuter</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{soundEnabled ? 'Son' : 'Muet'}</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  );
};
