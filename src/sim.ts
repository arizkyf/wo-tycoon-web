import { CLIENTS, COMBOS, EVENTS, VENDORS } from './core/data';
import { computeEffectiveBudget, createAlbum, createCampaign, resolveWeek, rollEvents } from './core/engine';
import type { GameEvent, LayoutConfig, Slot, Vendor } from './core/types';

type Style = 'always_pay' | 'always_free' | 'random' | 'capped_15';
const SLOTS: Slot[] = ['katering', 'dekor', 'mua', 'hiburan'];
const SCHEDULE = [0, 1, 2, 3, 4, 5, 4, 1].map((i) => CLIENTS[i]);
const LAYOUTS: LayoutConfig[] = [
  { katering: 'tengah', pelaminan: 'belakang', pintu_masuk: 'depan' },
  { katering: 'depan', pelaminan: 'belakang', pintu_masuk: 'depan' },
  { katering: 'belakang', pelaminan: 'belakang', pintu_masuk: 'depan' },
];

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pilih berdasarkan BIAYA, bukan urutan indeks
function choose(style: Style, ev: GameEvent, rng: () => number): number {
  const paid = ev.choices[1].cost > ev.choices[0].cost ? 1 : 0;
  const free = 1 - paid;
  if (style === 'always_pay') return paid;
  if (style === 'always_free') return free;
  if (style === 'capped_15') return ev.choices[paid].cost <= 15 ? paid : free;
  return rng() < 0.5 ? 0 : 1;
}

function campaign(style: Style, seed: number) {
  // rng terpisah, supaya keempat gaya mendapat vendor dan event yang sama
  const pickRng = mulberry32(seed);
  const eventRng = mulberry32(seed + 1_000_000);
  const choiceRng = mulberry32(seed + 2_000_000);
  const state = createCampaign(120);
  const album = createAlbum();
  let score = 0, combos = 0, bailouts = 0, raised = 0, cut = 0;

  SCHEDULE.forEach((client, i) => {
    const vendors: Vendor[] = SLOTS.map((slot) =>
      VENDORS.filter((v) => v.slot === slot)
        .map((v) => ({
          v,
          rank: (v.tags.includes(client.taste) ? 3 : 0) + v.quality - v.cost / 15 + pickRng() * 3,
        }))
        .sort((a, b) => b.rank - a.rank)[0].v
    );
    const { repMod } = computeEffectiveBudget(state, client);
    if (repMod > 1) raised++;
    if (repMod < 1) cut++;

    const rolled = rollEvents(client, vendors, EVENTS, eventRng);
    const choices: Record<string, number> = {};
    for (const ev of rolled) choices[ev.id] = choose(style, ev, choiceRng);

    const res = resolveWeek(state, album, i + 1, client, vendors, LAYOUTS[i % 3], COMBOS, rolled, choices);
    score += res.totalScore / 3;
    combos += res.triggeredCombos.length;
    if (res.bailedOut) bailouts++;
  });

  return {
    cash: state.cash,
    avgScore: score / SCHEDULE.length,
    combosPerWeek: combos / SCHEDULE.length,
    unique: album.discoveredIds.length,
    bailed: bailouts > 0 ? 1 : 0,
    raised,
    cut,
  };
}

const rows = (['always_pay', 'always_free', 'random', 'capped_15'] as Style[]).map((style) => {
  const runs = Array.from({ length: 500 }, (_, i) => campaign(style, 1000 + i));
  const avg = (k: keyof (typeof runs)[0]) =>
    Number((runs.reduce((s, r) => s + r[k], 0) / runs.length).toFixed(2));
  return {
    style,
    avgCash: avg('cash'),
    avgScore: avg('avgScore'),
    bailoutRate: avg('bailed'),
    weeksBudgetUp: avg('raised'),
    weeksBudgetCut: avg('cut'),
    combosPerWeek: avg('combosPerWeek'),
    uniqueCombos: avg('unique'),
  };
});
console.table(rows);