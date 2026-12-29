// src/components/MainMenu.tsx
import React, { useState } from 'react';
import { COMBOS } from '../core/data';
import type { PersistedPlaytestState } from '../storage';

interface MainMenuProps {
  state: PersistedPlaytestState;
  onContinueRun: () => void;
  onStartNewRun: () => void;
  onOpenProlog: () => void;
  onOpenAlbum: () => void;
  onOpenLastReport: () => void;
  onResetAll: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  state,
  onContinueRun,
  onStartNewRun,
  onOpenProlog,
  onOpenAlbum,
  onOpenLastReport,
  onResetAll,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const discoveredCount = state.album.discoveredIds.length;
  const activeRun = state.activeRun;
  const activeWeekNum = activeRun ? activeRun.campaign.history.length + 1 : 0;

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col justify-between px-5 py-7 max-w-md mx-auto">
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          <span>WO Tycoon</span>
          <span className="text-stone-500">•</span>
          <span>Playtest v0.1</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Hajatan Berjalan
        </h1>
        <p className="text-sm leading-relaxed text-stone-400">
          Kelola 8 minggu hajatan: racik vendor, atur denah, hadapi drama hari-H, dan isi Buku Combo.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenAlbum}
            className="rounded-2xl border border-stone-800 bg-stone-900/90 p-3.5 text-left hover:border-amber-500/50 transition"
          >
            <div className="text-xs text-stone-400">Buku Combo</div>
            <div className="mt-1 text-xl font-semibold text-amber-300">
              {discoveredCount} / {COMBOS.length}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">Ketuk untuk lihat</div>
          </button>

          <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-3.5 text-left">
            <div className="text-xs text-stone-400">Kampanye Aktif</div>
            <div className="mt-1 text-xl font-semibold text-stone-100">
              {activeRun ? `Minggu ${Math.min(activeWeekNum, 8)}/8` : 'Belum ada'}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              {activeRun ? `Kas ${activeRun.campaign.cash}` : 'Siap mulai baru'}
            </div>
          </div>
        </div>
      </header>

      <main className="space-y-3 my-8">
        {activeRun && (
          <button
            type="button"
            onClick={onContinueRun}
            className="w-full rounded-2xl bg-amber-400 px-5 py-4 text-base font-semibold text-stone-950 shadow-lg shadow-amber-500/10 hover:bg-amber-300 active:scale-[0.99] transition"
          >
            Lanjutkan Kampanye (Minggu {Math.min(activeWeekNum, 8)}/8)
          </button>
        )}

        <button
          type="button"
          onClick={onStartNewRun}
          className={`w-full rounded-2xl px-5 py-4 text-base font-semibold transition active:scale-[0.99] ${
            activeRun
              ? 'border border-stone-700 bg-stone-900 text-stone-100 hover:bg-stone-800'
              : 'bg-amber-400 text-stone-950 hover:bg-amber-300'
          }`}
        >
          Mulai Kampanye Baru (8 Minggu)
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenProlog}
            className="rounded-xl border border-stone-800 bg-stone-900/70 px-4 py-3 text-sm font-medium text-stone-200 hover:bg-stone-800 transition"
          >
            Prolog & Cara Main
          </button>
          <button
            type="button"
            onClick={onOpenAlbum}
            className="rounded-xl border border-stone-800 bg-stone-900/70 px-4 py-3 text-sm font-medium text-stone-200 hover:bg-stone-800 transition"
          >
            Buka Buku Combo
          </button>
        </div>

        {state.lastCompletedRun && (
          <button
            type="button"
            onClick={onOpenLastReport}
            className="w-full rounded-xl border border-emerald-700/40 bg-emerald-950/30 px-4 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-950/50 transition"
          >
            Lihat & Salin Hasil Kampanye Terakhir
          </button>
        )}
      </main>

      <footer className="space-y-2 border-t border-stone-900 pt-4">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full py-2 text-xs text-stone-500 hover:text-rose-400 transition"
          >
            Reset semua data playtest (album & progres)
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs">
            <span className="text-rose-200">Hapus album & kampanye?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-stone-800 px-2.5 py-1 text-stone-200"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAll();
                }}
                className="rounded-lg bg-rose-500 px-2.5 py-1 font-semibold text-white"
              >
                Ya, Reset
              </button>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
};