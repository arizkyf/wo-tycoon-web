// src/share.ts
import { COMBOS } from './core/data';
import type { LayoutConfig, ZonePos } from './core/types';
import type { ActiveRunState, PersistedPlaytestState } from './storage';

function zoneCode(pos: ZonePos): string {
  if (pos === 'depan') return 'D';
  if (pos === 'tengah') return 'T';
  return 'B';
}

function formatLayoutShort(layout: LayoutConfig): string {
  return `${zoneCode(layout.katering)}-${zoneCode(layout.pelaminan)}-${zoneCode(layout.pintu_masuk)}`;
}

export function buildPlaytestReport(
  state: PersistedPlaytestState,
  run: ActiveRunState
): string {
  const totalWeeks = run.weekSeeds.length;
  const doneWeeks = run.campaign.history.length;
  const header = `WO-TYCOON v0.1 | seed ${run.campaignSeed} | selesai ${doneWeeks}/${totalWeeks} | kas ${run.campaign.cash} | album ${state.album.discoveredIds.length}/${COMBOS.length}`;

  let runningCash = 120;
  const lines = run.campaign.history.map((res, idx) => {
    const sub = res.submission;
    const vendorsShort = sub?.vendorIds?.length ? sub.vendorIds.join(',') : '-';
    const layoutShort = sub?.layout ? formatLayoutShort(sub.layout) : '-';

    const evShort =
      res.eventOutcomes && res.eventOutcomes.length > 0
        ? res.eventOutcomes
            .map((o) => `${o.eventId.replace(/^ev_/, '')}=${o.choiceIndex}`)
            .join(', ')
        : 'none';

    const p = Math.round(res.score.pengantin);
    const k = Math.round(res.score.keluarga);
    const t = Math.round(res.score.tamu);

    const prevIds = new Set(
      run.campaign.history
        .slice(0, idx)
        .flatMap((h) => h.triggeredCombos.map((c) => c.id))
    );
    const newCombos = res.triggeredCombos
      .map((c) => c.id)
      .filter((id) => !prevIds.has(id));
    const comboField = newCombos.length > 0 ? newCombos.join(',') : '-';

    const prepSec =
      typeof sub?.prepSeconds === 'number' ? `${Math.round(sub.prepSeconds)}dtk` : '-';

    runningCash += res.netProfit;
    if (res.bailedOut) {
      runningCash += res.bailoutAmount ?? 100;
    }
    const bailoutFlag = res.bailedOut ? ' | bailout+100' : '';

    return `M${res.week} ${vendorsShort} | ${layoutShort} | ev: ${evShort} | P${p}/K${k}/T${t} | profit ${res.netProfit} | kas ${runningCash}${bailoutFlag} | combo baru: ${comboField} | prep ${prepSec}`;
  });

  const notes = state.testerNotes;
  const replayLine = notes.replayAnswer
    ? `${notes.replayAnswer}${notes.replayReason ? ` (${notes.replayReason})` : ''}`
    : '';

  return [
    header,
    ...lines,
    `Paling seru: ${notes.mostFun}`,
    `Paling bingung: ${notes.mostConfusing}`,
    `Mau main lagi? ${replayLine}`,
  ].join('\n');
}