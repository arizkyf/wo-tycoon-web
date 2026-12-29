// src/components/EventSheet.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { VENDORS } from '../core/data';
import type { Client, GameEvent, LayoutConfig, Slot, Vendor } from '../core/types';
import type { ActiveRunState } from '../storage';
import { VenueScene, type VenueZoneKey } from './VenueScene';

export interface EventSheetProps {
  run: ActiveRunState;
  client: Client;
  events: GameEvent[];
  choices: Record<string, number>;
  currentCash: number;
  onPickChoice: (eventId: string, choiceIndex: number) => void;
  onResolveWeek: () => void;
  onBackToPrep: () => void;
}

function inferZoneForEvent(event?: GameEvent): VenueZoneKey {
  if (!event) return 'katering';
  if (event.id === 'ev_bungkus' || event.id === 'ev_membludak') return 'katering';
  if (event.id === 'ev_mertua' || event.id === 'ev_hujan' || event.id === 'ev_sound') {
    return 'pelaminan';
  }
  return 'pintu_masuk';
}

export function EventSheet({
  run,
  client,
  events,
  choices,
  currentCash,
  onPickChoice,
  onResolveWeek,
  onBackToPrep,
}: EventSheetProps) {
  const [dispatchSignal, setDispatchSignal] = useState<{
    zone: VenueZoneKey;
    seq: number;
    label?: string;
  } | null>(null);
  const seqRef = useRef(0);

  const selectedVendors = useMemo<Vendor[]>(() => {
    const slots: Slot[] = ['katering', 'dekor', 'mua', 'hiburan'];
    const list: Vendor[] = [];
    for (const s of slots) {
      const id = run.selectedVendorIds[s];
      if (!id) continue;
      const found = VENDORS.find((v) => v.id === id);
      if (found) list.push(found);
    }
    return list;
  }, [run.selectedVendorIds]);

  const primaryEvent = events[0] ?? null;

  useEffect(() => {
    if (!primaryEvent) return;
    seqRef.current += 1;
    setDispatchSignal({
      zone: inferZoneForEvent(primaryEvent),
      seq: seqRef.current,
      label: `Cek: ${primaryEvent.title}`,
    });
  }, [primaryEvent]);

  const totalChoiceCost = useMemo(() => {
    let sum = 0;
    for (const ev of events) {
      const idx = choices[ev.id] ?? 0;
      const opt = ev.choices[idx];
      if (opt) sum += opt.cost;
    }
    return sum;
  }, [events, choices]);

  const handleSelectChoice = (ev: GameEvent, choiceIndex: number) => {
    onPickChoice(ev.id, choiceIndex);
    const picked = ev.choices[choiceIndex];
    seqRef.current += 1;
    setDispatchSignal({
      zone: inferZoneForEvent(ev),
      seq: seqRef.current,
      label: picked ? `${picked.label} (${picked.cost})` : 'Kru gerak',
    });
  };

  const layout: LayoutConfig = run.layout;

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col max-w-md mx-auto pb-28">
      <header className="sticky top-0 z-20 border-b border-stone-800 bg-stone-950/95 backdrop-blur px-4 py-3 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={onBackToPrep}
          className="text-stone-400 hover:text-stone-200"
        >
          ← Persiapan
        </button>
        <span className="font-semibold text-amber-300">
          Hari-H • Minggu {run.weekIndex + 1}/{run.weekSeeds.length}
        </span>
        <span className="text-stone-400">Kas {currentCash}</span>
      </header>

      <main className="flex-1 px-4 py-4 space-y-4">
        <VenueScene
          client={client}
          vendors={selectedVendors}
          layout={layout}
          cash={currentCash}
          activeEvent={primaryEvent}
          dispatchSignal={dispatchSignal}
        />

        {events.length === 0 ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-sm text-emerald-200">
            Hari-H berjalan mulus tanpa drama dadakan. Siap tutup evaluasi minggu ini.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => {
              const activeIdx = choices[ev.id] ?? 0;
              return (
                <section
                  key={ev.id}
                  className="rounded-2xl border border-stone-800 bg-stone-900/90 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                        Drama Hari-H
                      </div>
                      <h2 className="text-sm font-bold text-white">{ev.title}</h2>
                    </div>
                    <span className="rounded-md bg-stone-800 px-2 py-0.5 text-[10px] text-stone-400">
                      {Math.round(ev.chance * 100)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {ev.choices.map((opt, idx) => {
                      const isPicked = activeIdx === idx;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleSelectChoice(ev, idx)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition flex items-center justify-between gap-2 ${
                            isPicked
                              ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                              : 'border-stone-800 bg-stone-950 text-stone-300 hover:border-stone-700'
                          }`}
                        >
                          <span className="text-xs font-semibold">{opt.label}</span>
                          <span
                            className={`text-[11px] font-mono shrink-0 ${
                              opt.cost > 0 ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            {opt.cost > 0 ? `-${opt.cost}` : 'Gratis'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-stone-800 bg-stone-950/95 backdrop-blur">
        <div className="max-w-md mx-auto px-4 py-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Total biaya respons drama</span>
            <span className="font-mono font-semibold text-amber-300">
              -{totalChoiceCost}
            </span>
          </div>
          <button
            type="button"
            onClick={onResolveWeek}
            className="w-full rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-bold text-stone-950 transition"
          >
            Selesaikan Hari-H & Evaluasi
          </button>
        </div>
      </div>
    </div>
  );
}