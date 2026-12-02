import { create } from 'zustand';
import type { TrackPoint } from '../engine/analysis';

export interface TrackerState {
  pt: { x: number; y: number; clipId: string; srcT: number } | null;
  data: { clipId: string; pts: TrackPoint[] } | null;
  set: (p: Partial<TrackerState>) => void;
}
export const useTracker = create<TrackerState>((set) => ({ pt: null, data: null, set: (p) => set(p) }));
