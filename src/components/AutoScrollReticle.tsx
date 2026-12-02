import React from 'react';
import { AnchorPoint, AutoScrollMode } from '../types/splitWindow';

interface AutoScrollReticleProps {
  mode: AutoScrollMode;
  anchor: AnchorPoint | null;
  deltaY: number;
  onStop: () => void;
}

export const AutoScrollReticle: React.FC<AutoScrollReticleProps> = ({
  mode,
  anchor,
  deltaY,
  onStop,
}) => {
  if (mode !== 'anchor' || !anchor) return null;

  const movingDown = deltaY > 10;
  const movingUp = deltaY < -10;
  const cursorClass = movingDown
    ? 'cursor-s-resize'
    : movingUp
      ? 'cursor-n-resize'
      : 'cursor-ns-resize';

  return (
    <>
      {/* Full-viewport capture backdrop so iframes never steal mousemove while panning */}
      <div
        className={`fixed inset-0 z-40 ${cursorClass}`}
        aria-label="Zone active de défilement automatique — cliquez pour arrêter"
      />

      {/* Native-style SVG anchor reticle drawn at exact pointer coordinates */}
      <svg
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
        aria-hidden="true"
      >
        <g transform={`translate(${anchor.x}, ${anchor.y})`}>
          {/* Outer ring */}
          <circle
            cx="0"
            cy="0"
            r="20"
            fill="#0F172A"
            fillOpacity="0.92"
            stroke="#F59E0B"
            strokeWidth="2"
          />
          {/* Up arrow */}
          <polygon
            points="0,-14 -4.5,-8 4.5,-8"
            fill={movingUp ? '#F59E0B' : '#94A3B8'}
          />
          {/* Center dot */}
          <circle cx="0" cy="0" r="3" fill="#F8FAFC" />
          {/* Down arrow */}
          <polygon
            points="0,14 -4.5,8 4.5,8"
            fill={movingDown ? '#F59E0B' : '#94A3B8'}
          />
        </g>
      </svg>
    </>
  );
};
