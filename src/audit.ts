import { CLIENTS, COMBOS, EVENTS, VENDORS } from './core/data';
import { createAlbum, createCampaign, resolveWeek, rollEvents } from './core/engine';
import type { Slot, Vendor, ZonePos } from './core/types';

const SEEDS = 32;
const SLOTS: Slot[] = ['katering', 'dekor', 'mua', 'hiburan'];
const ZONES: ZonePos[] = ['depan', 'tengah', 'belakang'];

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cartesian = <T>(a: T[][]) =>
  a.reduce<T[][]>((acc, cur) => acc.flatMap((x) => cur.map((y) => [...x, y])), [[]]);

const vendorSets: Vendor[][] = cartesian<Vendor>(SLOTS.map((s) => VENDORS.filter((v) => v.slot === s)));
const layouts = cartesian<ZonePos>([ZONES, ZONES, ZONES]).map(([katering, pelaminan, pintu_masuk]) => ({
  katering, pelaminan, pintu_masuk,
}));
const loadouts = vendorSets.flatMap((vendors) => layouts.map((layout) => ({ vendors, layout })));

const top5 = Math.floor(loadouts.length * 0.05);
const top10 = Math.floor(loadouts.length * 0.1);
const top5Count = new Array<number>(loadouts.length).fill(0);
const share = new Map<string, number[]>(VENDORS.map((v) => [v.id, []]));
const traps = COMBOS.filter((c) => c.isTrap).map((c) => ({ c, n: 0, dScore: 0, dProfit: 0 }));
const best: object[] = [];

CLIENTS.forEach((client, ci) => {
  const rows = loadouts.map((lo, li) => {
    let wins = 0, score = 0, profit = 0;
    for (let s = 0; s < SEEDS; s++) {
      const seed = ci * 1000 + s;
      const rolled = rollEvents(client, lo.vendors, EVENTS, mulberry32(seed));
      const pick = mulberry32(seed + 1_000_000);
      const choices: Record<string, number> = {};
      for (const ev of rolled) choices[ev.id] = pick() < 0.5 ? 0 : 1;
      const run = (combos: typeof COMBOS) =>
        resolveWeek(createCampaign(9999), createAlbum(), 1, client, lo.vendors, lo.layout, combos, rolled, choices);

      const res = run(COMBOS);
      const { pengantin, keluarga, tamu } = res.score;
      if (res.netProfit > 0 && Math.min(pengantin, keluarga, tamu) >= 55) wins++;
      score += res.totalScore;
      profit += res.netProfit;

      for (const t of traps) {
        if (!res.triggeredCombos.some((c) => c.id === t.c.id)) continue;
        const without = run(COMBOS.filter((c) => c.id !== t.c.id));
        t.n++;
        t.dScore += res.totalScore - without.totalScore;
        t.dProfit += res.netProfit - without.netProfit;
      }
    }
    return { li, wins, score: score / SEEDS, profit: profit / SEEDS };
  });

  rows.sort((a, b) => b.wins - a.wins || b.score + b.profit * 0.3 - (a.score + a.profit * 0.3));
  rows.slice(0, top5).forEach((r) => top5Count[r.li]++);
  for (const v of VENDORS) {
    const n = rows.slice(0, top10).filter((r) => loadouts[r.li].vendors.some((x) => x.id === v.id)).length;
    share.get(v.id)!.push(Math.round((n / top10) * 100));
  }
  const b = rows[0];
  best.push({
    client: client.name,
    vendors: loadouts[b.li].vendors.map((v) => v.id).join(' '),
    winRate: Math.round((b.wins / SEEDS) * 100),
    avgProfit: Math.round(b.profit),
  });
});

console.log({
  maxLoadoutClientsInTop5: Math.max(...top5Count),
  metaLoadouts: top5Count.filter((n) => n > 3).length,
});
console.table(best);
console.table(traps.map((t) => ({
  id: t.c.id, n: t.n,
  dScore: Number((t.dScore / t.n).toFixed(1)),
  dProfit: Number((t.dProfit / t.n).toFixed(1)),
})));
console.log('Porsi vendor di top 10% per klien (%), urutan cl_1..cl_6');
console.table(VENDORS.map((v) => ({ id: v.id, share: share.get(v.id)!.join(' / ') })));