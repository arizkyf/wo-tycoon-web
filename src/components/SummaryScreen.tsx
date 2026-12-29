// src/components/SummaryScreen.tsx
import React, { useMemo, useState } from 'react';
import { COMBOS, VENDORS } from '../core/data';
import type { Slot, Vendor, WeekResult } from '../core/types';
import { buildPlaytestReport } from '../share';
import type { ActiveRunState, PersistedPlaytestState } from '../storage';
import { VenueScene } from './VenueScene';

interface SummaryScreenProps {
  state: PersistedPlaytestState;
  run: ActiveRunState;
  result: WeekResult;
  isFinalScreen: boolean;
  onNextWeek: () => void;
  onOpenAlbum: () => void;
  onBackToMenu: () => void;
  onStartNewRun: () => void;
  onUpdateNotes: (notes: PersistedPlaytestState['testerNotes']) => void;
}

const SLOTS: Slot[] = ['katering', 'dekor', 'mua', 'hiburan'];

function fmtDelta(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

function collectVendors(run: ActiveRunState, result: WeekResult): Vendor[] {
  const ids = result.submission?.vendorIds;
  if (ids && ids.length > 0) {
    return ids
      .map((id) => VENDORS.find((v) => v.id === id))
      .filter((v): v is Vendor => Boolean(v));
  }
  return SLOTS.map((s) => run.selectedVendorIds[s])
    .filter((id): id is string => Boolean(id))
    .map((id) => VENDORS.find((v) => v.id === id))
    .filter((v): v is Vendor => Boolean(v));
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  state,
  run,
  result,
  isFinalScreen,
  onNextWeek,
  onOpenAlbum,
  onBackToMenu,
  onStartNewRun,
  onUpdateNotes,
}) => {
  const [copied, setCopied] = useState(false);

  const reportText = useMemo(
    () => buildPlaytestReport(state, run),
    [state, run]
  );

  const vendors = useMemo(() => collectVendors(run, result), [run, result]);
  const comboKeys = useMemo(
    () => result.triggeredCombos.map((c) => c.id),
    [result.triggeredCombos]
  );

  const totalWeeks = run.weekSeeds.length;
  const completedCount = run.campaign.history.length;
  const hasMoreWeeks = completedCount < totalWeeks;

  const avgScore = Math.round(result.totalScore / 3);
  const breakdown = result.breakdown;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 max-w-md mx-auto px-4 py-5 space-y-4 pb-10">
      <header className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={onBackToMenu}
          className="text-stone-400 hover:text-stone-200"
        >
          ← Menu
        </button>
        <span className="font-semibold text-amber-300">
          {isFinalScreen
            ? `Rekap Akhir (${completedCount}/${totalWeeks})`
            : `Ringkasan Minggu ${result.week}/${totalWeeks}`}
        </span>
        <button
          type="button"
          onClick={onOpenAlbum}
          className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-stone-200"
        >
          Combo {state.album.discoveredIds.length}/{COMBOS.length}
        </button>
      </header>

      <VenueScene
        client={result.client}
        vendors={vendors}
        layout={result.submission?.layout ?? run.layout}
        cash={run.campaign.cash}
        scores={result.score}
        triggeredCombos={comboKeys}
        revealReview={!isFinalScreen}
        compact
      />

      <section className="rounded-2xl border border-stone-800 bg-stone-900/90 p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-stone-400">{result.client.name}</div>
            <h2 className="text-xl font-bold text-white">
              Rata-rata Skor {avgScore}
            </h2>
          </div>
          <div className="text-right">
            <div className="text-xs text-stone-400">Profit Bersih</div>
            <div
              className={`text-lg font-bold ${
                result.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {fmtDelta(result.netProfit)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-stone-950 p-2.5 border border-stone-800/80">
            <div className="text-[11px] text-stone-400">Pengantin</div>
            <div className="text-base font-bold text-white">
              {Math.round(result.score.pengantin)}
            </div>
          </div>
          <div className="rounded-xl bg-stone-950 p-2.5 border border-stone-800/80">
            <div className="text-[11px] text-stone-400">Keluarga</div>
            <div className="text-base font-bold text-white">
              {Math.round(result.score.keluarga)}
            </div>
          </div>
          <div className="rounded-xl bg-stone-950 p-2.5 border border-stone-800/80">
            <div className="text-[11px] text-stone-400">Tamu</div>
            <div className="text-base font-bold text-white">
              {Math.round(result.score.tamu)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-400 pt-1 border-t border-stone-800/80">
          <span>Kas sekarang: <strong className="text-white">{run.campaign.cash}</strong></span>
          <span>Bayaran: <strong className="text-emerald-300">{result.payout ?? 0}</strong></span>
          <span>Vendor: <strong className="text-amber-300">-{result.vendorCost ?? 0}</strong></span>
        </div>

        {result.bailedOut && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Talangan darurat aktif: kas sempat minus, suntikan +{result.bailoutAmount ?? 100}.
          </div>
        )}
      </section>

      {breakdown && (
        <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Rincian Sumber Skor
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between rounded-lg bg-stone-950 px-3 py-2">
              <span className="text-stone-400">Kualitas dasar</span>
              <span className="font-semibold text-white">{fmtDelta(breakdown.baseQuality)}</span>
            </div>
            <div className="flex justify-between rounded-lg bg-stone-950 px-3 py-2">
              <span className="text-stone-400">Selera klien</span>
              <span className="font-semibold text-white">{fmtDelta(breakdown.taste)}</span>
            </div>
            <div className="flex justify-between rounded-lg bg-stone-950 px-3 py-2">
              <span className="text-stone-400">Combo</span>
              <span className="font-semibold text-white">{fmtDelta(breakdown.combos)}</span>
            </div>
            <div className="flex justify-between rounded-lg bg-stone-950 px-3 py-2">
              <span className="text-stone-400">Denah</span>
              <span className="font-semibold text-white">{fmtDelta(breakdown.layout)}</span>
            </div>
            <div className="col-span-2 flex justify-between rounded-lg bg-stone-950 px-3 py-2">
              <span className="text-stone-400">Drama Hari-H</span>
              <span className="font-semibold text-white">{fmtDelta(breakdown.events)}</span>
            </div>
          </div>
        </section>
      )}

      {result.eventOutcomes && result.eventOutcomes.length > 0 && (
        <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Efek Event Terbuka
          </h3>
          {result.eventOutcomes.map((ev) => (
            <div
              key={ev.eventId}
              className="rounded-xl bg-stone-950 border border-stone-800/80 px-3 py-2.5 text-xs space-y-1"
            >
              <div className="font-semibold text-white">{ev.title}</div>
              <div className="text-stone-400">
                Pilihan: {ev.choiceLabel} ({ev.cost > 0 ? `-${ev.cost}` : '0'})
              </div>
              <div className="text-amber-300">
                Efek: P {fmtDelta(ev.effect.pengantin ?? 0)} / K{' '}
                {fmtDelta(ev.effect.keluarga ?? 0)} / T {fmtDelta(ev.effect.tamu ?? 0)}
              </div>
            </div>
          ))}
        </section>
      )}

      {result.triggeredCombos.length > 0 && (
        <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Combo Terpicu
          </h3>
          {result.triggeredCombos.map((combo) => (
            <div
              key={combo.id}
              className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between ${
                combo.isTrap
                  ? 'border-rose-500/40 bg-rose-950/20 text-rose-200'
                  : 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
              }`}
            >
              <span className="font-semibold">{combo.name}</span>
              <span className="uppercase text-[10px] font-bold">
                {combo.isTrap ? 'Jebakan' : 'Bonus'}
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-300">
            Catatan Playtest & Laporan
          </h3>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-stone-800 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-stone-700"
          >
            {copied ? 'Tersalin!' : 'Salin Laporan'}
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <input
            type="text"
            value={state.testerNotes.mostFun}
            onChange={(e) =>
              onUpdateNotes({ ...state.testerNotes, mostFun: e.target.value })
            }
            placeholder="Bagian paling seru..."
            className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-stone-100 placeholder:text-stone-600"
          />
          <input
            type="text"
            value={state.testerNotes.mostConfusing}
            onChange={(e) =>
              onUpdateNotes({ ...state.testerNotes, mostConfusing: e.target.value })
            }
            placeholder="Bagian paling bikin bingung..."
            className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-stone-100 placeholder:text-stone-600"
          />
          <div className="flex gap-2">
            {(['ya', 'tidak'] as const).map((ans) => (
              <button
                key={ans}
                type="button"
                onClick={() =>
                  onUpdateNotes({ ...state.testerNotes, replayAnswer: ans })
                }
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize ${
                  state.testerNotes.replayAnswer === ans
                    ? 'border-amber-400 bg-amber-400 text-stone-950'
                    : 'border-stone-800 bg-stone-950 text-stone-400'
                }`}
              >
                Mau main lagi: {ans}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={state.testerNotes.replayReason}
            onChange={(e) =>
              onUpdateNotes({ ...state.testerNotes, replayReason: e.target.value })
            }
            placeholder="Alasan singkat..."
            className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-stone-100 placeholder:text-stone-600"
          />
        </div>

        <textarea
          readOnly
          rows={5}
          value={reportText}
          aria-label="Teks laporan playtest manual"
          className="w-full rounded-xl border border-stone-800 bg-stone-950 p-2.5 font-mono text-[11px] text-stone-300"
        />
      </section>

      <div className="space-y-2.5 pt-1">
        {hasMoreWeeks ? (
          <button
            type="button"
            onClick={onNextWeek}
            className="w-full rounded-2xl bg-amber-400 px-5 py-4 text-base font-bold text-stone-950 hover:bg-amber-300 transition"
          >
            Lanjut ke Minggu {completedCount + 1}
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartNewRun}
            className="w-full rounded-2xl bg-amber-400 px-5 py-4 text-base font-bold text-stone-950 hover:bg-amber-300 transition"
          >
            Main Kampanye Baru (8 Minggu)
          </button>
        )}
      </div>
    </div>
  );
};