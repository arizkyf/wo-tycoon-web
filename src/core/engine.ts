// src/core/engine.ts
import type {
  CampaignState,
  Client,
  Combo,
  ComboAlbum,
  EventOutcome,
  GameEvent,
  LayoutConfig,
  Score,
  ScoreBreakdown,
  Tag,
  UpgradeLevels,
  Vendor,
  WeekResult,
  WeekSubmission,
} from './types';

export const BAILOUT_AMOUNT = 100;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampScore(score: Score): void {
  score.pengantin = clamp(score.pengantin, 0, 100);
  score.keluarga = clamp(score.keluarga, 0, 100);
  score.tamu = clamp(score.tamu, 0, 100);
}

function addScore(base: Score, delta: Partial<Score>): number {
  const dp = delta.pengantin ?? 0;
  const dk = delta.keluarga ?? 0;
  const dt = delta.tamu ?? 0;
  base.pengantin += dp;
  base.keluarga += dk;
  base.tamu += dt;
  return dp + dk + dt;
}

export function layoutEffect(
  layout: LayoutConfig,
  guests: number
): { delta: Partial<Score>; note: string } {
  const delta: Partial<Score> = {};
  const notes: string[] = [];

  if (layout.katering === layout.pintu_masuk) {
    delta.tamu = (delta.tamu ?? 0) + 10;
    delta.keluarga = (delta.keluarga ?? 0) - 8;
    notes.push('katering dekat pintu masuk (cepat makan, rawan bungkus)');
  }
  if (layout.pelaminan === layout.katering) {
    delta.pengantin = (delta.pengantin ?? 0) - 10;
    delta.keluarga = (delta.keluarga ?? 0) + 8;
    notes.push('pelaminan dekat katering (aroma tembus, keluarga gampang lewat)');
  }
  if (layout.pintu_masuk !== layout.pelaminan) {
    delta.pengantin = (delta.pengantin ?? 0) + 6;
    notes.push('prosesi panjang terasa megah');
  }
  if (guests > 500 && layout.katering === 'depan') {
    delta.tamu = (delta.tamu ?? 0) - 8;
    notes.push('lonjakan tamu macet di depan');
  }

  return { delta, note: notes.join('; ') || 'denah netral' };
}

export function computeVendorCost(vendors: Vendor[], guests: number): number {
  const guestFactor = guests / 400; // baseline 400 tamu
  return vendors.reduce((sum, v) => {
    if (v.slot === 'katering') {
      const scaled = v.cost * (0.4 + 0.6 * guestFactor);
      return sum + Math.round(scaled);
    }
    return sum + v.cost;
  }, 0);
}

export function computeEffectiveBudget(
  state: CampaignState,
  client: Client
): { budget: number; repMod: number; lastAvg: number | null; banner: string | null } {
  const last = state.history[state.history.length - 1];
  const lastAvg = last ? last.totalScore / 3 : null;
  const repMod =
    lastAvg === null ? 1 : lastAvg < 60 ? 0.85 : lastAvg >= 75 ? 1.1 : 1;
  const budget = Math.round(client.budget * repMod);

  let banner: string | null = null;
  if (repMod < 1) {
    banner = 'Kabar buruk menyebar: budget -15%';
  } else if (repMod > 1) {
    banner = 'Kabar baik menyebar: budget +10%';
  }

  return { budget, repMod, lastAvg, banner };
}

export function createAlbum(): ComboAlbum {
  return { discoveredIds: [], updatedAt: new Date().toISOString() };
}

export function clearAlbum(album: ComboAlbum): void {
  album.discoveredIds = [];
  album.updatedAt = new Date().toISOString();
}

export function createCampaign(startCash = 120): CampaignState {
  return { cash: startCash, reputation: 0, history: [] };
}

export function resetCampaign(startCash = 120): CampaignState {
  return createCampaign(startCash);
}

export function rollEvents(
  client: Client,
  vendors: Vendor[],
  events: GameEvent[],
  rng: () => number = Math.random
): GameEvent[] {
  const activeTags = new Set<Tag>(vendors.flatMap((v) => v.tags));
  const rolled: GameEvent[] = [];

  for (const ev of events) {
    const roll = rng();
    if (!ev.trigger.some((t) => activeTags.has(t))) continue;
    const rainBoost = ev.id === 'ev_hujan' ? client.rainRisk * 0.35 : 0;
    const chaosBoost = (client.chaos - 3) * 0.05;
    const prob = Math.min(0.95, Math.max(0.05, ev.chance + rainBoost + chaosBoost));

    if (roll < prob) {
      rolled.push(ev);
    }
  }

  return rolled;
}

export function resolveWeek(
  state: CampaignState,
  album: ComboAlbum,
  week: number,
  client: Client,
  vendors: Vendor[],
  layout: LayoutConfig,
  combos: Combo[],
  rolledEvents: GameEvent[],
  choices: Record<string, number>,
  meta?: { prepSeconds?: number; weekSeed?: number; upgrades?: UpgradeLevels }
): WeekResult {
  const log: string[] = [];
  const score: Score = { pengantin: 50, keluarga: 50, tamu: 50 };
  const breakdown: ScoreBreakdown = {
    baseQuality: 0,
    taste: 0,
    combos: 0,
    layout: 0,
    events: 0,
  };

  const boothLevel = clamp(meta?.upgrades?.booth ?? 0, 0, 3);
  const kruLevel = clamp(meta?.upgrades?.kru ?? 0, 0, 3);

  const vendorCost = computeVendorCost(vendors, client.guests);
  const rawAvgQuality =
    vendors.reduce((s, v) => s + v.quality, 0) / Math.max(1, vendors.length);
  const avgQuality = rawAvgQuality + boothLevel * 0.35;

  breakdown.baseQuality = addScore(score, {
    pengantin: Math.round((avgQuality - 6) * 4),
    keluarga: Math.round((avgQuality - 6) * 3),
    tamu: Math.round((avgQuality - 6) * 3),
  });
  if (boothLevel > 0) {
    log.push(`UPGRADE BOOTH Lv.${boothLevel}: kualitas efektif +${(boothLevel * 0.35).toFixed(2)}`);
  }

  const tasteMatches = vendors.filter((v) => v.tags.includes(client.taste)).length;
  if (tasteMatches > 0) {
    breakdown.taste = addScore(score, {
      pengantin: 10 + (tasteMatches - 1) * 6,
      keluarga: 6 + (tasteMatches - 1) * 3,
    });
    log.push(`SELERA KLIEN: ${tasteMatches} vendor cocok dengan "${client.taste}"`);
  } else {
    breakdown.taste = addScore(score, { pengantin: -10, keluarga: -6 });
    log.push(`SELERA KLIEN: tidak ada yang cocok dengan "${client.taste}"`);
  }

  const triggeredCombos: Combo[] = [];
  let albumChanged = false;
  for (const c of combos) {
    const matched = c.needs.every(([slot, tag]) =>
      vendors.some((v) => v.slot === slot && v.tags.includes(tag))
    );
    if (matched) {
      breakdown.combos += addScore(score, c.effect);
      triggeredCombos.push(c);
      if (!album.discoveredIds.includes(c.id)) {
        album.discoveredIds.push(c.id);
        albumChanged = true;
      }
      log.push(`COMBO ${c.isTrap ? '[JEBAKAN]' : '[BONUS]'} ${c.name}`);
    }
  }
  if (albumChanged) {
    album.updatedAt = new Date().toISOString();
  }

  const lay = layoutEffect(layout, client.guests);
  breakdown.layout = addScore(score, lay.delta);
  log.push(`DENAH: ${lay.note}`);

  let rawExtraCost = 0;
  const triggeredEvents: string[] = [];
  const eventOutcomes: EventOutcome[] = [];

  for (const ev of rolledEvents) {
    const idx = choices[ev.id] ?? 0;
    const choice = ev.choices[idx] ?? ev.choices[0];
    rawExtraCost += choice.cost;
    breakdown.events += addScore(score, choice.effect);
    triggeredEvents.push(ev.id);
    eventOutcomes.push({
      eventId: ev.id,
      title: ev.title,
      choiceIndex: idx,
      choiceLabel: choice.label,
      cost: choice.cost,
      effect: choice.effect,
    });
    log.push(`EVENT: ${ev.title} -> "${choice.label}" (-${choice.cost})`);
  }

  const kruDiscount = Math.max(0.7, 1 - kruLevel * 0.08);
  const extraCost = Math.round(rawExtraCost * kruDiscount);
  if (kruLevel > 0 && rawExtraCost > 0) {
    log.push(`UPGRADE KRU Lv.${kruLevel}: biaya drama ${rawExtraCost} -> ${extraCost}`);
  }

  clampScore(score);

  const { budget, repMod, banner } = computeEffectiveBudget(state, client);
  if (banner) {
    log.push(banner);
  }

  const totalScore = score.pengantin + score.keluarga + score.tamu;
  const avgScore = totalScore / 3;

  let payoutMultiplier = 1;
  let payoutNote = 'bayaran normal (100%)';
  if (avgScore < 50) {
    payoutMultiplier = 0.8;
    payoutNote = 'rata-rata skor < 50 (dipotong 20%)';
  } else if (avgScore >= 75) {
    payoutMultiplier = 1.1;
    payoutNote = 'rata-rata skor >= 75 (bonus 10%)';
  }

  const payout = Math.round(budget * payoutMultiplier);
  log.push(
    `PEMBAYARAN: ${payout} dari budget ${budget} (dasar ${client.budget}) — ${payoutNote}`
  );

  const netProfit = payout - vendorCost - extraCost;
  const repDelta = Math.round((totalScore - 150) / 15) + (netProfit >= 0 ? 2 : -3);

  state.cash += netProfit;
  state.reputation += repDelta;

  let bailedOut = false;
  let bailoutAmount = 0;
  if (state.cash < 0) {
    bailedOut = true;
    bailoutAmount = BAILOUT_AMOUNT;
    state.cash += BAILOUT_AMOUNT;
    log.push(`TALANGAN DARURAT: kas minus, suntikan +${BAILOUT_AMOUNT}`);
  }

  const submission: WeekSubmission = {
    vendorIds: vendors.map((v) => v.id),
    layout,
    choices,
    prepSeconds: meta?.prepSeconds,
    weekSeed: meta?.weekSeed,
  };

  const result: WeekResult = {
    week,
    client,
    netProfit,
    score,
    totalScore,
    triggeredCombos,
    triggeredEvents,
    log,
    baseBudget: client.budget,
    effectiveBudget: budget,
    repMod,
    payout,
    vendorCost,
    extraCost,
    tasteMatches,
    breakdown,
    eventOutcomes,
    bailedOut,
    bailoutAmount,
    submission,
  };
  state.history.push(result);
  return result;
}

export function runWeekEvent(
  state: CampaignState,
  album: ComboAlbum,
  week: number,
  client: Client,
  vendors: Vendor[],
  layout: LayoutConfig,
  combos: Combo[],
  events: GameEvent[],
  pickChoice: (ev: GameEvent) => number,
  rng: () => number = Math.random
): WeekResult {
  const rolledEvents = rollEvents(client, vendors, events, rng);
  const choices: Record<string, number> = {};
  for (const ev of rolledEvents) {
    choices[ev.id] = pickChoice(ev);
  }
  return resolveWeek(
    state,
    album,
    week,
    client,
    vendors,
    layout,
    combos,
    rolledEvents,
    choices
  );
}