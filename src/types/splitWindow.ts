export type PaneCategory = 'text' | 'youtube' | 'facebook';

export type PaneMode = 'mix' | 'text' | 'youtube' | 'facebook';

export type SplitCount = 2 | 4 | 6;

export type AutoScrollMode = 'off' | 'anchor' | 'cruise';

export type CruiseSpeed = 'slow' | 'medium' | 'fast';

export type ScrollEndBehavior = 'bounce' | 'loop' | 'stop';

export interface PaneItem {
  id: string;
  category: PaneCategory;
  title: string;
  content: string;
  url?: string;
}

export interface SplitPane {
  id: string;
  name: string;
  mode: PaneMode;
  items: PaneItem[];
}

export interface AnchorPoint {
  x: number;
  y: number;
}

export type VirtualMouseDirection = 'down' | 'up';

export interface VirtualMouseConfig {
  id: string;
  name: string;
  active: boolean;
  speedPx: number;
  direction: VirtualMouseDirection;
  assignedPaneIds: string[];
  spawned?: boolean;
  anchorPos?: {
    paneId: string;
    x: number;
    y: number;
  };
}
