// src/pixel/guestFlow.ts
// Kosmetik saja: berbasis waktu, tanpa RNG, hanya MEMBACA data combo.
import { COMBOS } from '../core/data';

export interface Pt {
  x: number;
  y: number;
}

const GUESTS = 4; // ditambah 2 tamu diam = 6
const CYCLE_MS = 12000;
const SHIRTS = ['#e8a33d', '#d84c4c', '#4c7bd8', '#6bbf59'];

/** path = [pintu, katering, pelaminan]. queueAt = indeks zona yang macet, atau -1. */
export function drawGuests(
  ctx: CanvasRenderingContext2D,
  pos: Pt[],
  path: [Pt, Pt, Pt],
  now: number,
  dtMs: number,
  queueAt: number,
  upset: boolean
): void {
  for (let i = 0; i < GUESTS; i++) {
    const phase = ((now + (i * CYCLE_MS) / GUESTS) % CYCLE_MS) / CYCLE_MS;
    const stop = Math.min(2, Math.floor(phase * 3));
    const zone = queueAt >= 0 ? queueAt : stop;
    const target =
      queueAt >= 0
        ? { x: path[zone].x - 26 + i * 11, y: path[zone].y + 26 }
        : { x: path[zone].x - 12 + i * 8, y: path[zone].y + 18 + (i % 2) * 6 };

    // muncul lagi di pintu saat satu putaran selesai
    if (!pos[i] || (queueAt < 0 && phase < 0.02)) pos[i] = { ...target };
    const p = pos[i];
    const ease = 1 - Math.pow(0.95, dtMs / 16.7);
    p.x += (target.x - p.x) * ease;
    p.y += (target.y - p.y) * ease;

    const walking = Math.hypot(target.x - p.x, target.y - p.y) > 3;
    const x = Math.round(p.x);
    const y = Math.round(p.y) + (walking && Math.floor(now / 140) % 2 ? -1 : 0);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 3, y + 3, 2, 4);
    ctx.fillRect(x + 1, y + 3, 2, 4);
    ctx.fillStyle = SHIRTS[i];
    ctx.fillRect(x - 4, y - 3, 8, 6);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x - 3, y - 10, 6, 7);
    ctx.fillStyle = '#292524';
    ctx.fillRect(x - 3, y - 11, 6, 2);

    const icon = upset ? '#!' : queueAt >= 0 ? '!' : ['?', 'nyam', '\u2665'][stop];
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = upset || queueAt >= 0 ? '#f87171' : '#fde68a';
    // ikon bergantian supaya tidak penuh
    if (Math.floor(now / 900 + i) % 3 === 0) ctx.fillText(icon, x, y - 14);
  }
}

const STEP_MS = 1100;

/** Tiap combo muncul sekali, bergantian. keys boleh berisi id atau nama combo. */
export function drawComboFloats(
  ctx: CanvasRenderingContext2D,
  keys: string[],
  elapsedMs: number,
  x: number,
  y: number
): void {
  const index = Math.floor(elapsedMs / STEP_MS);
  const combo = COMBOS.find((c) => c.id === keys[index] || c.name === keys[index]);
  if (!combo) return;

  const t = (elapsedMs % STEP_MS) / STEP_MS;
  const delta = (
    [
      ['P', combo.effect.pengantin],
      ['K', combo.effect.keluarga],
      ['T', combo.effect.tamu],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}${v! > 0 ? '+' : ''}${v}`)
    .join(' ');

  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  [combo.name, delta].forEach((text, line) => {
    const ty = y - t * 14 + line * 13;
    ctx.fillStyle = '#1c1917';
    ctx.fillText(text, x + 1, ty + 1);
    ctx.fillStyle = combo.isTrap ? '#f87171' : '#86efac';
    ctx.fillText(text, x, ty);
  });
}