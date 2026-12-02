import React from 'react';
import { AutoScrollMode } from '../types/splitWindow';

interface HeaderProps {
  autoScrollMode: AutoScrollMode;
  onToggleCruise: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  autoScrollMode,
  onToggleCruise,
}) => {
  const isActive = autoScrollMode !== 'off';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-5 py-3">
        <a
          href="#workspace"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          DuoRoue
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <a
            href="#workspace"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Fenêtres
          </a>
          <a
            href="#guide-molette"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Contrôle molette
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleCruise}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {isActive ? 'Arrêter la descente' : 'Descente auto'}
          </button>
        </div>
      </div>
    </header>
  );
};
