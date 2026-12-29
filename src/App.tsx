// src/App.tsx
import { useEffect, useMemo, useState } from 'react';
import { ComboBookModal } from './components/ComboBookModal';
import { EventSheet } from './components/EventSheet';
import { MainMenu } from './components/MainMenu';
import { PrepScreen } from './components/PrepScreen';
import { PrologScreen } from './components/PrologScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { CLIENTS, COMBOS, EVENTS, VENDORS } from './core/data';
import { resolveWeek, rollEvents } from './core/engine';
import type { GameEvent, LayoutConfig, Slot, UpgradeLevels, Vendor } from './core/types';
import {
  createFreshActiveRun,
  DEFAULT_LAYOUT,
  DEFAULT_UPGRADES,
  loadPlaytestState,
  resetAllPlaytestData,
  savePlaytestState,
  type ActiveRunState,
  type PersistedPlaytestState,
  type WebScreen,
} from './storage';

const UPGRADE_COSTS = [40, 75, 120] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getClientForWeek(weekIndex: number, weekSeed: number) {
  const idx = (weekIndex + (weekSeed % CLIENTS.length)) % CLIENTS.length;
  return CLIENTS[idx];
}

function collectSelectedVendors(run: ActiveRunState): Vendor[] {
  const slots: Slot[] = ['katering', 'dekor', 'mua', 'hiburan'];
  const list: Vendor[] = [];
  for (const s of slots) {
    const id = run.selectedVendorIds[s];
    if (!id) continue;
    const found = VENDORS.find((v) => v.id === id);
    if (found) list.push(found);
  }
  return list;
}

export function App() {
  const [state, setState] = useState<PersistedPlaytestState>(() =>
    loadPlaytestState()
  );
  const [screen, setScreen] = useState<WebScreen>(() => {
    const initial = loadPlaytestState();
    return initial.activeRun ? initial.activeRun.screen : 'menu';
  });
  const [albumOpen, setAlbumOpen] = useState(false);

  const commitState = (
    updater: (prev: PersistedPlaytestState) => PersistedPlaytestState,
    nextScreen?: WebScreen
  ) => {
    setState((prev) => {
      const updated = updater(prev);
      savePlaytestState(updated);
      return updated;
    });
    if (nextScreen) {
      setScreen(nextScreen);
    }
  };

  useEffect(() => {
    if (!state.activeRun) return;
    if (
      screen === 'prep' ||
      screen === 'event' ||
      screen === 'summary' ||
      screen === 'end'
    ) {
      if (state.activeRun.screen !== screen) {
        const synced: PersistedPlaytestState = {
          ...state,
          activeRun: { ...state.activeRun, screen },
        };
        savePlaytestState(synced);
      }
    }
  }, [screen, state]);

  const activeRun = state.activeRun;

  const currentClient = useMemo(() => {
    if (!activeRun) return CLIENTS[0];
    const seed = activeRun.weekSeeds[activeRun.weekIndex] ?? activeRun.campaignSeed;
    return getClientForWeek(activeRun.weekIndex, seed);
  }, [activeRun]);

  const rolledEvents = useMemo<GameEvent[]>(() => {
    if (!activeRun || activeRun.rolledEventIds.length === 0) return [];
    return activeRun.rolledEventIds
      .map((id) => EVENTS.find((e) => e.id === id))
      .filter((e): e is GameEvent => Boolean(e));
  }, [activeRun]);

  const handleStartNewRun = () => {
    const freshRun = createFreshActiveRun(8, 120);
    commitState(
      (prev) => ({
        ...prev,
        activeRun: freshRun,
      }),
      state.prologSeen ? 'prep' : 'prolog'
    );
  };

  const handleContinueRun = () => {
    if (!state.activeRun) return;
    setScreen(state.activeRun.screen);
  };

  const handleSelectVendor = (slot: Slot, vendorId: string) => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: {
          ...prev.activeRun,
          selectedVendorIds: {
            ...prev.activeRun.selectedVendorIds,
            [slot]: vendorId,
          },
        },
      };
    });
  };

  const handleChangeLayout = (layout: LayoutConfig) => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: {
          ...prev.activeRun,
          layout,
        },
      };
    });
  };

  const handleUpgrade = (kind: keyof UpgradeLevels) => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      const run = prev.activeRun;
      const currentUpgrades = run.upgrades ?? DEFAULT_UPGRADES;
      const currentLv = currentUpgrades[kind];
      if (currentLv >= 3) return prev;
      const cost = UPGRADE_COSTS[currentLv];
      if (run.campaign.cash < cost) return prev;

      return {
        ...prev,
        activeRun: {
          ...run,
          upgrades: {
            ...currentUpgrades,
            [kind]: currentLv + 1,
          },
          campaign: {
            ...run.campaign,
            cash: run.campaign.cash - cost,
          },
        },
      };
    });
  };

  const handleSubmitPrep = () => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      const run = prev.activeRun;
      const weekSeed = run.weekSeeds[run.weekIndex] ?? run.campaignSeed;
      const client = getClientForWeek(run.weekIndex, weekSeed);
      const vendors = collectSelectedVendors(run);
      const rng = mulberry32(weekSeed + run.weekIndex * 9973);
      const events = rollEvents(client, vendors, EVENTS, rng);
      const defaultChoices: Record<string, number> = {};
      for (const ev of events) {
        defaultChoices[ev.id] = 0;
      }
      return {
        ...prev,
        activeRun: {
          ...run,
          rolledEventIds: events.map((e) => e.id),
          eventChoices: defaultChoices,
          screen: 'event',
        },
      };
    }, 'event');
  };

  const handlePickEventChoice = (eventId: string, choiceIndex: number) => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: {
          ...prev.activeRun,
          eventChoices: {
            ...prev.activeRun.eventChoices,
            [eventId]: choiceIndex,
          },
        },
      };
    });
  };

  const handleResolveWeek = () => {
    let nextScreen: WebScreen = 'summary';
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      const run = prev.activeRun;
      const weekNum = run.weekIndex + 1;
      const weekSeed = run.weekSeeds[run.weekIndex] ?? run.campaignSeed;
      const client = getClientForWeek(run.weekIndex, weekSeed);
      const vendors = collectSelectedVendors(run);

      const nextCampaign = {
        cash: run.campaign.cash,
        reputation: run.campaign.reputation,
        history: [...run.campaign.history],
      };
      const nextAlbum = {
        discoveredIds: [...prev.album.discoveredIds],
        updatedAt: prev.album.updatedAt,
      };

      const prepSeconds = run.prepStartedAt
        ? Math.max(1, (Date.now() - run.prepStartedAt) / 1000)
        : undefined;

      resolveWeek(
        nextCampaign,
        nextAlbum,
        weekNum,
        client,
        vendors,
        run.layout,
        COMBOS,
        rolledEvents,
        run.eventChoices,
        { prepSeconds, weekSeed, upgrades: run.upgrades ?? DEFAULT_UPGRADES }
      );

      const isDone = nextCampaign.history.length >= run.weekSeeds.length;
      const updatedRun: ActiveRunState = {
        ...run,
        campaign: nextCampaign,
        screen: isDone ? 'end' : 'summary',
      };
      nextScreen = updatedRun.screen;

      return {
        ...prev,
        album: nextAlbum,
        activeRun: updatedRun,
        lastCompletedRun: isDone ? updatedRun : prev.lastCompletedRun,
      };
    }, nextScreen);
  };

  const handleNextWeek = () => {
    commitState((prev) => {
      if (!prev.activeRun) return prev;
      const nextIndex = prev.activeRun.weekIndex + 1;
      return {
        ...prev,
        activeRun: {
          ...prev.activeRun,
          weekIndex: nextIndex,
          selectedVendorIds: {},
          layout: { ...DEFAULT_LAYOUT },
          rolledEventIds: [],
          eventChoices: {},
          prepStartedAt: Date.now(),
          screen: 'prep',
        },
      };
    }, 'prep');
  };

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          state={state}
          onContinueRun={handleContinueRun}
          onStartNewRun={handleStartNewRun}
          onOpenProlog={() => setScreen('prolog')}
          onOpenAlbum={() => setAlbumOpen(true)}
          onOpenLastReport={() => {
            if (state.lastCompletedRun) {
              setScreen('end');
            }
          }}
          onResetAll={() => {
            const reset = resetAllPlaytestData();
            setState(reset);
            setScreen('menu');
          }}
        />
      )}

      {screen === 'prolog' && (
        <PrologScreen
          onBackToMenu={() => setScreen('menu')}
          onSkipOrStart={() => {
            commitState(
              (prev) => ({
                ...prev,
                prologSeen: true,
                activeRun: prev.activeRun
                  ? { ...prev.activeRun, prepStartedAt: Date.now(), screen: 'prep' }
                  : createFreshActiveRun(8, 120),
              }),
              'prep'
            );
          }}
        />
      )}

      {screen === 'prep' && activeRun && (
        <PrepScreen
          run={activeRun}
          client={currentClient}
          albumCount={state.album.discoveredIds.length}
          comboTotal={COMBOS.length}
          onSelectVendor={handleSelectVendor}
          onChangeLayout={handleChangeLayout}
          onUpgrade={handleUpgrade}
          onOpenAlbum={() => setAlbumOpen(true)}
          onBackToMenu={() => setScreen('menu')}
          onSubmitPrep={handleSubmitPrep}
        />
      )}

      {screen === 'event' && activeRun && (
        <EventSheet
          run={activeRun}
          client={currentClient}
          events={rolledEvents}
          choices={activeRun.eventChoices}
          currentCash={activeRun.campaign.cash}
          onPickChoice={handlePickEventChoice}
          onResolveWeek={handleResolveWeek}
          onBackToPrep={() => setScreen('prep')}
        />
      )}

      {(screen === 'summary' || screen === 'end') && (() => {
        const targetRun = screen === 'end' && !activeRun ? state.lastCompletedRun : activeRun;
        const latestResult = targetRun?.campaign.history[targetRun.campaign.history.length - 1];
        if (!targetRun || !latestResult) return null;

        return (
          <SummaryScreen
            state={state}
            run={targetRun}
            result={latestResult}
            isFinalScreen={screen === 'end'}
            onNextWeek={handleNextWeek}
            onOpenAlbum={() => setAlbumOpen(true)}
            onBackToMenu={() => setScreen('menu')}
            onStartNewRun={handleStartNewRun}
            onUpdateNotes={(notes) =>
              commitState((prev) => ({ ...prev, testerNotes: notes }))
            }
          />
        );
      })()}

      <ComboBookModal
        open={albumOpen}
        discoveredIds={state.album.discoveredIds}
        onClose={() => setAlbumOpen(false)}
      />
    </>
  );
}

export default App;