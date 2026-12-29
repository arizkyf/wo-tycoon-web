// src/storage.ts
import { createAlbum, createCampaign } from './core/engine';
import type { CampaignState, ComboAlbum, LayoutConfig, Slot } from './core/types';

export type WebScreen = 'menu' | 'prolog' | 'prep' | 'event' | 'summary' | 'end';

export interface ActiveRunState {
  campaignSeed: number;
  weekSeeds: number[]; // 8 seed tetap per kampanye
  weekIndex: number; // 0..7
  screen: Extract<WebScreen, 'prep' | 'event' | 'summary' | 'end'>;
  selectedVendorIds: Partial<Record<Slot, string>>;
  layout: LayoutConfig;
  rolledEventIds: string[];
  eventChoices: Record<string, number>;
  prepStartedAt: number | null;
  campaign: CampaignState;
}

export interface PersistedPlaytestState {
  version: 1;
  album: ComboAlbum;
  prologSeen: boolean;
  activeRun: ActiveRunState | null;
  lastCompletedRun: ActiveRunState | null;
  testerNotes: {
    mostFun: string;
    mostConfusing: string;
    replayAnswer: 'ya' | 'tidak' | '';
    replayReason: string;
  };
}

const STORAGE_KEY = 'wo_tycoon_playtest_v1';

export const DEFAULT_LAYOUT: LayoutConfig = {
  katering: 'tengah',
  pelaminan: 'belakang',
  pintu_masuk: 'depan',
};

export function generateSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % 900000) + 100000;
  }
  return Math.floor(Math.random() * 900000) + 100000;
}

export function createCampaignSeeds(
  weeks = 8,
  baseSeed = generateSeed()
): { campaignSeed: number; weekSeeds: number[] } {
  const weekSeeds: number[] = [];
  for (let i = 0; i < weeks; i++) {
    const derived = (((baseSeed * 1664525 + (i + 1) * 1013904223) >>> 0) % 900000) + 100000;
    weekSeeds.push(derived);
  }
  return { campaignSeed: baseSeed, weekSeeds };
}

export function createFreshActiveRun(weeks = 8, startCash = 120): ActiveRunState {
  const { campaignSeed, weekSeeds } = createCampaignSeeds(weeks);
  return {
    campaignSeed,
    weekSeeds,
    weekIndex: 0,
    screen: 'prep',
    selectedVendorIds: {},
    layout: { ...DEFAULT_LAYOUT },
    rolledEventIds: [],
    eventChoices: {},
    prepStartedAt: Date.now(),
    campaign: createCampaign(startCash),
  };
}

export function createDefaultPersistedState(): PersistedPlaytestState {
  return {
    version: 1,
    album: createAlbum(),
    prologSeen: false,
    activeRun: null,
    lastCompletedRun: null,
    testerNotes: {
      mostFun: '',
      mostConfusing: '',
      replayAnswer: '',
      replayReason: '',
    },
  };
}

export function loadPlaytestState(): PersistedPlaytestState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedPlaytestState>;
    const fallback = createDefaultPersistedState();

    return {
      version: 1,
      album: parsed.album?.discoveredIds
        ? {
            discoveredIds: Array.from(new Set(parsed.album.discoveredIds)),
            updatedAt: parsed.album.updatedAt ?? fallback.album.updatedAt,
          }
        : fallback.album,
      prologSeen: Boolean(parsed.prologSeen),
      activeRun: parsed.activeRun ?? null,
      lastCompletedRun: parsed.lastCompletedRun ?? null,
      testerNotes: {
        mostFun: parsed.testerNotes?.mostFun ?? '',
        mostConfusing: parsed.testerNotes?.mostConfusing ?? '',
        replayAnswer: parsed.testerNotes?.replayAnswer ?? '',
        replayReason: parsed.testerNotes?.replayReason ?? '',
      },
    };
  } catch {
    return createDefaultPersistedState();
  }
}

export function savePlaytestState(state: PersistedPlaytestState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan error quota/private mode agar gameplay tidak macet
  }
}

export function clearActiveRunKeepAlbum(
  state: PersistedPlaytestState
): PersistedPlaytestState {
  const next: PersistedPlaytestState = {
    ...state,
    activeRun: null,
  };
  savePlaytestState(next);
  return next;
}

export function resetAllPlaytestData(): PersistedPlaytestState {
  const fresh = createDefaultPersistedState();
  savePlaytestState(fresh);
  return fresh;
}