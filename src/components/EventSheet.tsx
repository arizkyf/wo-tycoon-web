// src/components/EventSheet.tsx
import React from 'react';
import type { GameEvent } from '../core/types';

interface EventSheetProps {
  events: GameEvent[];
  choices: Record<string, number>;
  currentCash: number;
  onPickChoice: (eventId: string, choiceIndex: number) => void;
  onResolveWeek: () => void;
  onBackToPrep: () => void;
}

export const EventSheet: React.FC<EventSheetProps> = ({
  events,
  choices,
  currentCash,
  onPickChoice,
  onResolveWeek,
  onBackToPrep,
}) => {
  const totalExtraCost = events.reduce((sum, ev) => {
    const idx = choices[ev.id] ?? 0;
    const choice = ev.choices[idx] ?? ev.choices[0];
    return sum + (choice?.cost ?? 0);
  }, 0);

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col justify-between max-w-md mx-auto px-4 py-5">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToPrep}
            className="text-xs text-stone-400 hover:text-stone-200"
          >
            ← Ubah Persiapan
          </button>
          <span className="text-xs text-stone-400">Kas saat ini: {currentCash}</span>
        </div>

        <div>
          <div className="text-xs uppercase tracking-wider text-amber-400">
            Drama Hari-H
          </div>
          <h2 className="text-2xl font-bold text-white mt-0.5">
            {events.length > 0
              ? `${events.length} Kejadian Muncul`
              : 'Hari-H Berjalan Mulus'}
          </h2>
          <p className="text-xs text-stone-400 mt-1">
            Biaya opsi terlihat di depan; efek skor baru terbuka di Ringkasan Minggu.
          </p>
        </div>

        {events.length === 0 ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-sm text-emerald-200">
            Tidak ada drama tak terduga yang meledak minggu ini. Siap tutup acara.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => {
              const selectedIdx = choices[ev.id] ?? 0;
              return (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-stone-800 bg-stone-900/90 p-4 space-y-2.5"
                >
                  <div className="text-sm font-bold text-white">{ev.title}</div>
                  <div className="space-y-2">
                    {ev.choices.map((ch, idx) => {
                      const active = selectedIdx === idx;
                      return (
                        <button
                          key={ch.label}
                          type="button"
                          onClick={() => onPickChoice(ev.id, idx)}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition ${
                            active
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-stone-800 bg-stone-950 text-stone-300 hover:border-stone-700'
                          }`}
                        >
                          <span className="text-xs font-medium">{ch.label}</span>
                          <span className="text-xs font-semibold text-amber-300 shrink-0">
                            {ch.cost > 0 ? `-${ch.cost}` : '0'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-6 space-y-2.5 border-t border-stone-900 mt-6">
        <div className="flex items-center justify-between text-xs text-stone-400">
          <span>Tambahan biaya event</span>
          <span className="font-semibold text-amber-300">-{totalExtraCost}</span>
        </div>
        <button
          type="button"
          onClick={onResolveWeek}
          className="w-full rounded-2xl bg-amber-400 px-5 py-4 text-base font-bold text-stone-950 hover:bg-amber-300 transition"
        >
          Selesaikan Minggu Ini
        </button>
      </div>
    </div>
  );
};