import { useCallback, useEffect, useRef, useState } from 'react';
import { AutoScrollReticle } from './components/AutoScrollReticle';
import { Header } from './components/Header';
import { SplitPaneCard } from './components/SplitPaneCard';
import { SplitToolbar } from './components/SplitToolbar';
import { VirtualMouseDock } from './components/VirtualMouseDock';
import { createDefaultPanes } from './data/splitPresets';
import {
  AnchorPoint,
  AutoScrollMode,
  CruiseSpeed,
  PaneItem,
  PaneMode,
  ScrollEndBehavior,
  SplitCount,
  SplitPane,
  VirtualMouseConfig,
  VirtualMouseDirection,
} from './types/splitWindow';
import { playMiddleClickAck, playWheelTick, playWinChord } from './utils/sound';

const STORAGE_KEY = 'duoroue_autoscroll_v6';

const CRUISE_SPEED_PX: Record<CruiseSpeed, number> = {
  slow: 48,
  medium: 98,
  fast: 190,
};

function createDefaultVirtualMice(): VirtualMouseConfig[] {
  return [
    {
      id: 'vm-1',
      name: 'Souris Virtuelle 01',
      active: false,
      speedPx: 70,
      direction: 'down',
      assignedPaneIds: ['pane-1', 'pane-3', 'pane-5'],
    },
    {
      id: 'vm-2',
      name: 'Souris Virtuelle 02',
      active: false,
      speedPx: 95,
      direction: 'down',
      assignedPaneIds: ['pane-2', 'pane-4', 'pane-6'],
    },
  ];
}

function createSixDedicatedMice(): VirtualMouseConfig[] {
  const speeds = [60, 75, 90, 65, 85, 70];
  return speeds.map((speed, idx) => ({
    id: `vm-six-${idx + 1}`,
    name: `Souris 0${idx + 1} · F0${idx + 1}`,
    active: true,
    speedPx: speed,
    direction: 'down',
    assignedPaneIds: [`pane-${idx + 1}`],
  }));
}

interface PersistedState {
  splitCount: SplitCount;
  syncWheel: boolean;
  cruiseSpeed: CruiseSpeed;
  endBehavior: ScrollEndBehavior;
  panes: SplitPane[];
  slots: number[];
  soundEnabled: boolean;
  virtualMice: VirtualMouseConfig[];
}

function loadInitialState(): PersistedState {
  const defaults: PersistedState = {
    splitCount: 2,
    syncWheel: true,
    cruiseSpeed: 'medium',
    endBehavior: 'bounce',
    panes: createDefaultPanes(),
    slots: [0, 1, 2, 3, 4, 5],
    soundEnabled: true,
    virtualMice: createDefaultVirtualMice(),
  };

  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const savedPanes =
      Array.isArray(parsed.panes) && parsed.panes.length === 6
        ? parsed.panes
        : defaults.panes;
    const savedSlots =
      Array.isArray(parsed.slots) && parsed.slots.length === 6
        ? parsed.slots
        : defaults.slots;
    const savedMice = Array.isArray(parsed.virtualMice)
      ? parsed.virtualMice
          .filter((m) => !m.spawned)
          .map((m) => ({ ...m, active: false }))
      : defaults.virtualMice;

    return {
      splitCount:
        parsed.splitCount === 4 || parsed.splitCount === 6
          ? parsed.splitCount
          : 2,
      syncWheel: typeof parsed.syncWheel === 'boolean' ? parsed.syncWheel : true,
      cruiseSpeed:
        parsed.cruiseSpeed === 'slow' || parsed.cruiseSpeed === 'fast'
          ? parsed.cruiseSpeed
          : 'medium',
      endBehavior:
        parsed.endBehavior === 'loop' || parsed.endBehavior === 'stop'
          ? parsed.endBehavior
          : 'bounce',
      panes: savedPanes,
      slots: savedSlots,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      virtualMice: savedMice.length >= 1 ? savedMice : defaults.virtualMice,
    };
  } catch {
    return defaults;
  }
}

function computeAnchorSpeedPx(deltaY: number): number {
  const deadzone = 14;
  if (Math.abs(deltaY) <= deadzone) return 0;
  const effective = deltaY > 0 ? deltaY - deadzone : deltaY + deadzone;
  const magnitude = Math.min(920, Math.pow(Math.abs(effective), 1.3) * 2.1);
  return Math.round(Math.sign(effective) * magnitude);
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [splitCount, setSplitCount] = useState<SplitCount>(initial.splitCount);
  const [syncWheel, setSyncWheel] = useState<boolean>(initial.syncWheel);
  const [cruiseSpeed, setCruiseSpeed] = useState<CruiseSpeed>(
    initial.cruiseSpeed
  );
  const [endBehavior, setEndBehavior] = useState<ScrollEndBehavior>(
    initial.endBehavior
  );
  const [panes, setPanes] = useState<SplitPane[]>(initial.panes);
  const [slots, setSlots] = useState<number[]>(initial.slots);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    initial.soundEnabled
  );
  const [virtualMice, setVirtualMice] = useState<VirtualMouseConfig[]>(
    initial.virtualMice
  );

  const [autoScrollMode, setAutoScrollMode] = useState<AutoScrollMode>('off');
  const [anchor, setAnchor] = useState<AnchorPoint | null>(null);
  const [anchorDeltaY, setAnchorDeltaY] = useState<number>(0);
  const [currentSpeedPx, setCurrentSpeedPx] = useState<number>(0);
  const [scrollPercents, setScrollPercents] = useState<Record<string, number>>(
    {}
  );

  const scrollElsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const lastScrollTopRef = useRef<Record<string, number>>({});
  const fracScrollRef = useRef<Record<string, number>>({});
  const isProgrammaticScrollRef = useRef<boolean>(false);

  const autoScrollModeRef = useRef<AutoScrollMode>(autoScrollMode);
  const anchorRef = useRef<AnchorPoint | null>(anchor);
  const anchorPaneRef = useRef<{
    paneId: string | null;
    relX: number;
    relY: number;
  }>({ paneId: null, relX: 40, relY: 40 });
  const mouseYRef = useRef<number>(0);
  const cruiseDirRef = useRef<1 | -1>(1);

  const splitCountRef = useRef<SplitCount>(splitCount);
  const syncWheelRef = useRef<boolean>(syncWheel);
  const cruiseSpeedRef = useRef<CruiseSpeed>(cruiseSpeed);
  const endBehaviorRef = useRef<ScrollEndBehavior>(endBehavior);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const panesRef = useRef<SplitPane[]>(panes);
  const virtualMiceRef = useRef<VirtualMouseConfig[]>(virtualMice);
  const spawnedCounterRef = useRef<number>(0);

  useEffect(() => {
    autoScrollModeRef.current = autoScrollMode;
  }, [autoScrollMode]);

  useEffect(() => {
    anchorRef.current = anchor;
  }, [anchor]);

  useEffect(() => {
    splitCountRef.current = splitCount;
  }, [splitCount]);

  useEffect(() => {
    syncWheelRef.current = syncWheel;
  }, [syncWheel]);

  useEffect(() => {
    cruiseSpeedRef.current = cruiseSpeed;
  }, [cruiseSpeed]);

  useEffect(() => {
    endBehaviorRef.current = endBehavior;
  }, [endBehavior]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    panesRef.current = panes;
  }, [panes]);

  useEffect(() => {
    virtualMiceRef.current = virtualMice;
  }, [virtualMice]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        splitCount,
        syncWheel,
        cruiseSpeed,
        endBehavior,
        panes,
        slots,
        soundEnabled,
        virtualMice: virtualMice.filter((m) => !m.spawned),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    splitCount,
    syncWheel,
    cruiseSpeed,
    endBehavior,
    panes,
    slots,
    soundEnabled,
    virtualMice,
  ]);

  const stopAutoScroll = useCallback(() => {
    setAutoScrollMode('off');
    setAnchor(null);
    setAnchorDeltaY(0);
    setCurrentSpeedPx(0);
  }, []);

  const stopAllFlows = useCallback(() => {
    stopAutoScroll();
    setVirtualMice((prev) =>
      prev.filter((m) => !m.spawned).map((m) => ({ ...m, active: false }))
    );
  }, [stopAutoScroll]);

  const toggleCruiseMode = useCallback(() => {
    const anyVirtualActive = virtualMiceRef.current.some((m) => m.active);
    if (autoScrollModeRef.current !== 'off' || anyVirtualActive) {
      stopAllFlows();
    } else {
      cruiseDirRef.current = 1;
      setAnchor(null);
      setAnchorDeltaY(0);
      setAutoScrollMode('cruise');
      playWinChord(soundEnabledRef.current);
    }
  }, [stopAllFlows]);

  const updateScrollPercentForEl = useCallback(
    (paneId: string, el: HTMLDivElement) => {
      const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
      const pct =
        maxScroll > 0 ? Math.round((el.scrollTop / maxScroll) * 100) : 0;
      setScrollPercents((prev) =>
        prev[paneId] === pct ? prev : { ...prev, [paneId]: pct }
      );
    },
    []
  );

  const anyVirtualActive = virtualMice.some((m) => m.active);
  const isLoopNeeded = autoScrollMode !== 'off' || anyVirtualActive;

  // Background-safe dual-timer engine: 60fps requestAnimationFrame when visible + 50ms interval fallback when tab is hidden
  useEffect(() => {
    if (!isLoopNeeded) return;

    let rafId: number | null = null;
    let intervalId: number | null = null;
    let lastTime = performance.now();

    const stepScrollFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      let physicalSpeed = 0;
      if (autoScrollModeRef.current === 'anchor' && anchorRef.current) {
        const dy = mouseYRef.current - anchorRef.current.y;
        physicalSpeed = computeAnchorSpeedPx(dy);
      } else if (autoScrollModeRef.current === 'cruise') {
        physicalSpeed =
          CRUISE_SPEED_PX[cruiseSpeedRef.current] * cruiseDirRef.current;
      }

      setCurrentSpeedPx((prev) =>
        prev === physicalSpeed ? prev : physicalSpeed
      );

      const visiblePanes = panesRef.current.slice(0, splitCountRef.current);
      const activeMice = virtualMiceRef.current.filter((m) => m.active);
      const endMode = endBehaviorRef.current;

      isProgrammaticScrollRef.current = true;
      let allPhysicalAtBoundary = physicalSpeed !== 0;

      for (const pane of visiblePanes) {
        const el = scrollElsRef.current[pane.id];
        if (!el) continue;

        const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
        if (maxScroll <= 0) continue;

        let paneSpeed = physicalSpeed;
        for (const vm of activeMice) {
          if (vm.assignedPaneIds.includes(pane.id)) {
            paneSpeed += vm.direction === 'down' ? vm.speedPx : -vm.speedPx;
          }
        }

        if (paneSpeed !== 0) {
          const prevFrac = fracScrollRef.current[pane.id] ?? el.scrollTop;
          const nextFrac = Math.min(
            maxScroll,
            Math.max(0, prevFrac + paneSpeed * dt)
          );
          fracScrollRef.current[pane.id] = nextFrac;
          el.scrollTop = nextFrac;
          lastScrollTopRef.current[pane.id] = el.scrollTop;
          updateScrollPercentForEl(pane.id, el);
        }

        if (physicalSpeed > 0 && el.scrollTop < maxScroll - 1) {
          allPhysicalAtBoundary = false;
        } else if (physicalSpeed < 0 && el.scrollTop > 1) {
          allPhysicalAtBoundary = false;
        }
      }

      const mouseUpdates: Record<
        string,
        { active?: boolean; direction?: VirtualMouseDirection }
      > = {};

      for (const vm of activeMice) {
        const visibleTargets = visiblePanes.filter((p) =>
          vm.assignedPaneIds.includes(p.id)
        );
        if (visibleTargets.length === 0) continue;

        const allAtEnd = visibleTargets.every((p) => {
          const el = scrollElsRef.current[p.id];
          if (!el) return true;
          const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
          if (maxScroll <= 0) return true;
          return vm.direction === 'down'
            ? el.scrollTop >= maxScroll - 1
            : el.scrollTop <= 1;
        });

        if (allAtEnd) {
          if (endMode === 'bounce') {
            mouseUpdates[vm.id] = {
              direction: vm.direction === 'down' ? 'up' : 'down',
            };
          } else if (endMode === 'loop') {
            for (const p of visibleTargets) {
              const el = scrollElsRef.current[p.id];
              if (!el) continue;
              const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
              const resetVal = vm.direction === 'down' ? 0 : maxScroll;
              el.scrollTop = resetVal;
              fracScrollRef.current[p.id] = resetVal;
              lastScrollTopRef.current[p.id] = resetVal;
              updateScrollPercentForEl(p.id, el);
            }
          } else {
            mouseUpdates[vm.id] = { active: false };
          }
        }
      }

      window.requestAnimationFrame(() => {
        isProgrammaticScrollRef.current = false;
      });

      if (autoScrollModeRef.current === 'cruise' && allPhysicalAtBoundary) {
        if (endMode === 'bounce') {
          cruiseDirRef.current = cruiseDirRef.current === 1 ? -1 : 1;
        } else if (endMode === 'loop') {
          for (const pane of visiblePanes) {
            const el = scrollElsRef.current[pane.id];
            if (!el) continue;
            const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
            const resetVal = cruiseDirRef.current === 1 ? 0 : maxScroll;
            el.scrollTop = resetVal;
            fracScrollRef.current[pane.id] = resetVal;
            lastScrollTopRef.current[pane.id] = resetVal;
            updateScrollPercentForEl(pane.id, el);
          }
        } else {
          stopAutoScroll();
        }
      }

      if (Object.keys(mouseUpdates).length > 0) {
        setVirtualMice((prev) =>
          prev.map((m) =>
            mouseUpdates[m.id] ? { ...m, ...mouseUpdates[m.id] } : m
          )
        );
      }
    };

    const startRaf = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      const loop = (now: number) => {
        stepScrollFrame(now);
        if (!document.hidden) {
          rafId = window.requestAnimationFrame(loop);
        } else {
          rafId = null;
        }
      };
      rafId = window.requestAnimationFrame(loop);
    };

    const startBackgroundInterval = () => {
      if (intervalId !== null) return;
      lastTime = performance.now();
      intervalId = window.setInterval(() => {
        stepScrollFrame(performance.now());
      }, 50);
    };

    const syncTimerMode = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        startBackgroundInterval();
      } else {
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
        startRaf();
      }
    };

    syncTimerMode();
    document.addEventListener('visibilitychange', syncTimerMode);

    return () => {
      document.removeEventListener('visibilitychange', syncTimerMode);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [isLoopNeeded, stopAutoScroll, updateScrollPercentForEl]);

  // Global mouse & keyboard listeners:
  // - 1st middle-click: starts anchor auto-scroll
  // - 2nd middle-click: creates a new Virtual Mouse with active flow (unlimited!)
  // - Left-click anywhere inside a pane: erases spawned virtual mice in that pane
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;

      if (e.button === 0) {
        if (autoScrollModeRef.current === 'anchor') {
          e.preventDefault();
          stopAutoScroll();
          return;
        }

        const paneEl = targetEl?.closest('[data-pane-id]');
        const paneId = paneEl?.getAttribute('data-pane-id');
        if (paneId) {
          const isExplicitControl = Boolean(
            targetEl?.closest('button, a, input, textarea, select')
          );
          if (!isExplicitControl) {
            const hasSpawnedForPane = virtualMiceRef.current.some(
              (m) => m.spawned && m.assignedPaneIds.includes(paneId)
            );
            if (hasSpawnedForPane) {
              setVirtualMice((prev) =>
                prev
                  .map((m) => {
                    if (!m.spawned || !m.assignedPaneIds.includes(paneId)) {
                      return m;
                    }
                    const remaining = m.assignedPaneIds.filter(
                      (id) => id !== paneId
                    );
                    if (remaining.length === 0) return null;
                    return { ...m, assignedPaneIds: remaining };
                  })
                  .filter((m): m is VirtualMouseConfig => m !== null)
              );
              playWheelTick(soundEnabledRef.current, 0.75);
            }
          }
        }
        return;
      }

      if (e.button !== 1) return;

      if (
        autoScrollModeRef.current === 'off' &&
        targetEl?.closest('a[href^="http"]')
      ) {
        return;
      }

      e.preventDefault();

      if (autoScrollModeRef.current === 'anchor' && anchorRef.current) {
        const dy = mouseYRef.current - anchorRef.current.y;
        const rawSpeed = computeAnchorSpeedPx(dy);
        const direction: VirtualMouseDirection =
          rawSpeed < -35 ? 'up' : 'down';
        const speedPx =
          Math.abs(rawSpeed) >= 35
            ? Math.min(280, Math.abs(rawSpeed))
            : 85;

        const targetPaneId = anchorPaneRef.current.paneId;
        const visibleIds = panesRef.current
          .slice(0, splitCountRef.current)
          .map((p) => p.id);
        const assignedPaneIds = targetPaneId ? [targetPaneId] : visibleIds;

        spawnedCounterRef.current += 1;
        const paneIdx = targetPaneId
          ? panesRef.current.findIndex((p) => p.id === targetPaneId)
          : -1;
        const labelSuffix =
          paneIdx >= 0
            ? `F${String(paneIdx + 1).padStart(2, '0')}`
            : `#${spawnedCounterRef.current}`;

        const newMouse: VirtualMouseConfig = {
          id: `vm-spawned-${Date.now()}-${spawnedCounterRef.current}`,
          name: `Souris ${labelSuffix}`,
          active: true,
          speedPx,
          direction,
          assignedPaneIds,
          spawned: true,
          anchorPos: targetPaneId
            ? {
                paneId: targetPaneId,
                x: anchorPaneRef.current.relX,
                y: anchorPaneRef.current.relY,
              }
            : undefined,
        };

        setVirtualMice((prev) => [...prev, newMouse]);
        stopAutoScroll();
        playWinChord(soundEnabledRef.current);
        return;
      }

      if (autoScrollModeRef.current === 'cruise') {
        stopAutoScroll();
        return;
      }

      const paneEl = targetEl?.closest('[data-pane-id]');
      const paneId = paneEl?.getAttribute('data-pane-id') ?? null;
      let relX = 40;
      let relY = 40;
      if (paneId) {
        const scrollEl = scrollElsRef.current[paneId];
        const rect = scrollEl?.getBoundingClientRect();
        if (rect) {
          relX = Math.max(28, Math.min(rect.width - 28, e.clientX - rect.left));
          relY = Math.max(28, Math.min(rect.height - 28, e.clientY - rect.top));
        }
      }
      anchorPaneRef.current = { paneId, relX, relY };

      for (const pane of panesRef.current.slice(0, splitCountRef.current)) {
        const el = scrollElsRef.current[pane.id];
        if (el) {
          fracScrollRef.current[pane.id] = el.scrollTop;
        }
      }

      mouseYRef.current = e.clientY;
      setAnchor({ x: e.clientX, y: e.clientY });
      setAnchorDeltaY(0);
      setAutoScrollMode('anchor');
      playMiddleClickAck(soundEnabledRef.current);
    };

    const handleAuxClick = (e: MouseEvent) => {
      if (e.button !== 1) return;
      const targetEl = e.target instanceof Element ? e.target : null;
      if (!targetEl?.closest('a[href^="http"]')) {
        e.preventDefault();
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (autoScrollModeRef.current !== 'anchor' || !anchorRef.current) return;
      mouseYRef.current = e.clientY;
      setAnchorDeltaY(e.clientY - anchorRef.current.y);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAllFlows();
      }
    };

    window.addEventListener('mousedown', handleMouseDown, { passive: false });
    window.addEventListener('auxclick', handleAuxClick, { passive: false });
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('auxclick', handleAuxClick);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [stopAutoScroll, stopAllFlows]);

  const registerScrollRef = useCallback(
    (paneId: string, el: HTMLDivElement | null) => {
      scrollElsRef.current[paneId] = el;
      if (el) {
        lastScrollTopRef.current[paneId] = el.scrollTop;
        fracScrollRef.current[paneId] = el.scrollTop;
      }
    },
    []
  );

  const handlePaneScroll = useCallback(
    (
      paneId: string,
      scrollTop: number,
      scrollHeight: number,
      clientHeight: number
    ) => {
      const maxScroll = Math.max(scrollHeight - clientHeight, 0);
      const pct = maxScroll > 0 ? Math.round((scrollTop / maxScroll) * 100) : 0;
      setScrollPercents((prev) =>
        prev[paneId] === pct ? prev : { ...prev, [paneId]: pct }
      );

      if (isProgrammaticScrollRef.current) return;

      const prevTop = lastScrollTopRef.current[paneId] ?? 0;
      const delta = scrollTop - prevTop;
      lastScrollTopRef.current[paneId] = scrollTop;
      fracScrollRef.current[paneId] = scrollTop;

      if (!syncWheelRef.current || delta === 0) return;

      isProgrammaticScrollRef.current = true;
      for (const pane of panesRef.current.slice(0, splitCountRef.current)) {
        if (pane.id === paneId) continue;
        const otherEl = scrollElsRef.current[pane.id];
        if (!otherEl) continue;

        const otherMax = Math.max(
          otherEl.scrollHeight - otherEl.clientHeight,
          0
        );
        const nextTop = Math.min(
          otherMax,
          Math.max(0, otherEl.scrollTop + delta)
        );
        otherEl.scrollTop = nextTop;
        lastScrollTopRef.current[pane.id] = nextTop;
        fracScrollRef.current[pane.id] = nextTop;
        updateScrollPercentForEl(pane.id, otherEl);
      }
      window.requestAnimationFrame(() => {
        isProgrammaticScrollRef.current = false;
      });
    },
    [updateScrollPercentForEl]
  );

  const handleToggleVirtualMouse = (mouseId: string) => {
    for (const pane of panes.slice(0, splitCount)) {
      const el = scrollElsRef.current[pane.id];
      if (el) {
        fracScrollRef.current[pane.id] = el.scrollTop;
      }
    }
    setVirtualMice((prev) =>
      prev.map((m) => (m.id === mouseId ? { ...m, active: !m.active } : m))
    );
    playMiddleClickAck(soundEnabled);
  };

  const handleChangeVirtualSpeed = (mouseId: string, speedPx: number) => {
    setVirtualMice((prev) =>
      prev.map((m) => (m.id === mouseId ? { ...m, speedPx } : m))
    );
  };

  const handleChangeVirtualDirection = (
    mouseId: string,
    direction: VirtualMouseDirection
  ) => {
    setVirtualMice((prev) =>
      prev.map((m) => (m.id === mouseId ? { ...m, direction } : m))
    );
  };

  const handleToggleVirtualAssignedPane = (mouseId: string, paneId: string) => {
    setVirtualMice((prev) =>
      prev.map((m) => {
        if (m.id !== mouseId) return m;
        const exists = m.assignedPaneIds.includes(paneId);
        const nextIds = exists
          ? m.assignedPaneIds.filter((id) => id !== paneId)
          : [...m.assignedPaneIds, paneId];
        return {
          ...m,
          assignedPaneIds: nextIds.length > 0 ? nextIds : m.assignedPaneIds,
        };
      })
    );
  };

  const handleStepVirtualScroll = (mouseId: string, deltaPx: number) => {
    const vm = virtualMice.find((m) => m.id === mouseId);
    if (!vm) return;

    isProgrammaticScrollRef.current = true;
    for (const pane of panes.slice(0, splitCount)) {
      if (!vm.assignedPaneIds.includes(pane.id)) continue;
      const el = scrollElsRef.current[pane.id];
      if (!el) continue;
      const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 0);
      const nextTop = Math.min(maxScroll, Math.max(0, el.scrollTop + deltaPx));
      el.scrollTo({ top: nextTop, behavior: 'smooth' });
      fracScrollRef.current[pane.id] = nextTop;
      lastScrollTopRef.current[pane.id] = nextTop;
    }
    window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 320);
    playWheelTick(soundEnabled, deltaPx > 0 ? 0.9 : 1.1);
  };

  const handleResetVirtualMouseTop = (mouseId: string) => {
    const vm = virtualMice.find((m) => m.id === mouseId);
    if (!vm) return;

    setVirtualMice((prev) =>
      prev.map((m) => (m.id === mouseId ? { ...m, active: false } : m))
    );

    isProgrammaticScrollRef.current = true;
    for (const pane of panes.slice(0, splitCount)) {
      if (!vm.assignedPaneIds.includes(pane.id)) continue;
      const el = scrollElsRef.current[pane.id];
      if (!el) continue;
      el.scrollTo({ top: 0, behavior: 'smooth' });
      fracScrollRef.current[pane.id] = 0;
      lastScrollTopRef.current[pane.id] = 0;
    }
    window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 350);
  };

  const handleRemoveVirtualMouse = (mouseId: string) => {
    setVirtualMice((prev) => prev.filter((m) => m.id !== mouseId));
    playWheelTick(soundEnabled, 0.75);
  };

  const handleAddVirtualMouse = () => {
    const nextNumber = virtualMice.length + 1;
    const targetPaneIndex = (nextNumber - 1) % splitCount;
    const targetPaneId = panes[targetPaneIndex]?.id ?? 'pane-1';
    const created: VirtualMouseConfig = {
      id: `vm-added-${Date.now()}-${nextNumber}`,
      name: `Souris Virtuelle ${String(nextNumber).padStart(2, '0')}`,
      active: true,
      speedPx: 75 + ((nextNumber * 10) % 50),
      direction: 'down',
      assignedPaneIds: [targetPaneId],
    };
    setVirtualMice((prev) => [...prev, created]);
    playMiddleClickAck(soundEnabled);
  };

  const handleSetupSixMiceAndLaunch = () => {
    stopAutoScroll();
    setSplitCount(6);
    setSlots([0, 1, 2, 3, 4, 5]);
    for (const pane of panes) {
      const el = scrollElsRef.current[pane.id];
      if (el) {
        fracScrollRef.current[pane.id] = el.scrollTop;
      }
    }
    setVirtualMice(createSixDedicatedMice());
    playWinChord(soundEnabled);
  };

  const handleToggleAllMice = (active: boolean) => {
    if (active) {
      for (const pane of panes.slice(0, splitCount)) {
        const el = scrollElsRef.current[pane.id];
        if (el) {
          fracScrollRef.current[pane.id] = el.scrollTop;
        }
      }
    }
    setVirtualMice((prev) => prev.map((m) => ({ ...m, active })));
    playMiddleClickAck(soundEnabled);
  };

  const handleChangeMode = (paneId: string, mode: PaneMode) => {
    setPanes((prev) =>
      prev.map((pane) => (pane.id === paneId ? { ...pane, mode } : pane))
    );
  };

  const handleAddItem = (paneId: string, item: Omit<PaneItem, 'id'>) => {
    setPanes((prev) =>
      prev.map((pane) => {
        if (pane.id !== paneId) return pane;
        const created: PaneItem = {
          ...item,
          id: `${pane.id}-${Date.now()}`,
        };
        return { ...pane, items: [created, ...pane.items] };
      })
    );
  };

  const handleRemoveItem = (paneId: string, itemId: string) => {
    setPanes((prev) =>
      prev.map((pane) => {
        if (pane.id !== paneId || pane.items.length <= 1) return pane;
        return { ...pane, items: pane.items.filter((it) => it.id !== itemId) };
      })
    );
  };

  const handleScrollPaneToTop = (paneId: string) => {
    const el = scrollElsRef.current[paneId];
    if (!el) return;
    isProgrammaticScrollRef.current = true;
    el.scrollTo({ top: 0, behavior: 'smooth' });
    fracScrollRef.current[paneId] = 0;
    lastScrollTopRef.current[paneId] = 0;
    window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 350);
  };

  const handleScrollAllTop = () => {
    stopAllFlows();
    isProgrammaticScrollRef.current = true;
    for (const pane of panes.slice(0, splitCount)) {
      const el = scrollElsRef.current[pane.id];
      if (!el) continue;
      el.scrollTo({ top: 0, behavior: 'smooth' });
      fracScrollRef.current[pane.id] = 0;
      lastScrollTopRef.current[pane.id] = 0;
    }
    window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 350);
  };

  const handleRotatePanes = () => {
    setSlots((prev) => {
      const next = [...prev];
      if (splitCount === 2) {
        next[0] = (prev[0] + 1) % 2;
        next[1] = (prev[1] + 1) % 2;
        return next;
      }
      if (splitCount === 4) {
        for (let i = 0; i < 4; i++) next[i] = (prev[i] + 1) % 4;
        return next;
      }
      for (let i = 0; i < 6; i++) next[i] = (prev[i] + 1) % 6;
      return next;
    });
    playWheelTick(soundEnabled, 1.0);
  };

  const handleResetAll = () => {
    stopAllFlows();
    setPanes(createDefaultPanes());
    setVirtualMice(createDefaultVirtualMice());
    setSlots([0, 1, 2, 3, 4, 5]);
    handleScrollAllTop();
  };

  const visiblePanes = panes.slice(0, splitCount);
  const gridColsRowsClass =
    splitCount === 6
      ? 'lg:grid-cols-3 lg:grid-rows-2'
      : splitCount === 4
        ? 'lg:grid-cols-2 lg:grid-rows-2'
        : 'lg:grid-cols-2 lg:grid-rows-1';

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      <Header
        autoScrollMode={anyVirtualActive ? 'cruise' : autoScrollMode}
        onToggleCruise={toggleCruiseMode}
      />

      <AutoScrollReticle
        mode={autoScrollMode}
        anchor={anchor}
        deltaY={anchorDeltaY}
        onStop={stopAutoScroll}
      />

      <main className="mx-auto max-w-[1440px] space-y-4 px-5 py-4 pb-12">
        <section id="workspace" className="scroll-mt-20 space-y-4">
          <SplitToolbar
            splitCount={splitCount}
            onChangeSplitCount={(count) => {
              stopAllFlows();
              setSplitCount(count);
              setSlots([0, 1, 2, 3, 4, 5]);
            }}
            syncWheel={syncWheel}
            onToggleSyncWheel={() => setSyncWheel((prev) => !prev)}
            cruiseSpeed={cruiseSpeed}
            onChangeCruiseSpeed={setCruiseSpeed}
            endBehavior={endBehavior}
            onChangeEndBehavior={setEndBehavior}
            autoScrollMode={autoScrollMode}
            currentSpeedPx={currentSpeedPx}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onRotatePanes={handleRotatePanes}
            onScrollAllTop={handleScrollAllTop}
            onResetAll={handleResetAll}
          />

          <VirtualMouseDock
            mice={virtualMice}
            panes={panes}
            splitCount={splitCount}
            onToggleActive={handleToggleVirtualMouse}
            onChangeSpeed={handleChangeVirtualSpeed}
            onChangeDirection={handleChangeVirtualDirection}
            onToggleAssignedPane={handleToggleVirtualAssignedPane}
            onResetMiceFlows={handleResetVirtualMouseTop}
            onStepScroll={handleStepVirtualScroll}
            onRemoveMouse={handleRemoveVirtualMouse}
            onAddVirtualMouse={handleAddVirtualMouse}
            onSetupSixMiceAndLaunch={handleSetupSixMiceAndLaunch}
            onToggleAllMice={handleToggleAllMice}
          />

          <div className={`grid grid-cols-1 gap-4 ${gridColsRowsClass}`}>
            {visiblePanes.map((pane, idx) => {
              const slot =
                splitCount === 2
                  ? slots[idx] % 2
                  : splitCount === 4
                    ? slots[idx] % 4
                    : slots[idx] % 6;
              const isDrivenByVirtual = virtualMice.some(
                (m) => m.active && m.assignedPaneIds.includes(pane.id)
              );
              const spawnedForPane = virtualMice.filter(
                (m) => m.spawned && m.assignedPaneIds.includes(pane.id)
              );

              return (
                <SplitPaneCard
                  key={pane.id}
                  pane={pane}
                  slotIndex={slot}
                  splitCount={splitCount}
                  scrollPercent={scrollPercents[pane.id] ?? 0}
                  isAutoScrolling={autoScrollMode !== 'off' || isDrivenByVirtual}
                  spawnedMice={spawnedForPane}
                  registerScrollRef={registerScrollRef}
                  onPaneScroll={handlePaneScroll}
                  onChangeMode={handleChangeMode}
                  onAddItem={handleAddItem}
                  onRemoveItem={handleRemoveItem}
                  onScrollToTop={handleScrollPaneToTop}
                />
              );
            })}
          </div>
        </section>

        <section
          id="guide-molette"
          className="scroll-mt-20 grid grid-cols-1 gap-6 border-t border-slate-800/90 pt-5 md:grid-cols-3"
        >
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              01. 6 fenêtres &amp; 6 souris actives
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Cliquez sur « 6 fenêtres + 6 souris actives » ou double-cliquez la molette dans chaque fenêtre : toutes défilent en même temps pendant que votre souris physique reste libre.
            </p>
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              02. Travail sur autre chose en continu
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Avec le mode Aller-retour ou Boucle, les souris virtuelles continuent de faire défiler les fenêtres sans s’arrêter, même si vous changez d’onglet ou d’application.
            </p>
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              03. Effacer par simple clic gauche
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Pour supprimer une souris virtuelle créée par double-clic molette dans une fenêtre, cliquez gauche n’importe où dans cette fenêtre.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
