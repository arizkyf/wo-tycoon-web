// src/pixel/crewLife.ts
// Murni kosmetik: jangan impor engine, jangan pakai RNG mingguan (seed).

export interface Station {
  i: number;
  j: number;
  tags: string[];
}

export interface CrewActor {
  i: number;
  j: number;
}

export interface CrewState {
  target: number;
  mode: 'walk' | 'work';
  timer: number;
  tag: string;
  tagAge: number;
}

const SPEED = 1.4;
const TAG_MS = 1400;
const pick = (n: number) => Math.floor(Math.random() * n);

export function createCrewState(index: number): CrewState {
  return { target: index, mode: 'walk', timer: 0, tag: '', tagAge: TAG_MS };
}

export function stepCrew(
  actor: CrewActor,
  s: CrewState,
  stations: Station[],
  dtMs: number
): void {
  if (stations.length === 0) return;
  const dt = Math.min(dtMs, 100);
  s.tagAge += dt;
  const st = stations[s.target % stations.length];

  if (s.mode === 'work') {
    s.timer -= dt;
    if (s.timer <= 0) {
      s.target = (s.target + 1 + pick(Math.max(1, stations.length - 1))) % stations.length;
      s.mode = 'walk';
    }
    return;
  }

  const di = st.i - actor.i;
  const dj = st.j - actor.j;
  const dist = Math.hypot(di, dj);
  const move = (SPEED * dt) / 1000;
  if (dist <= move) {
    actor.i = st.i;
    actor.j = st.j;
    s.mode = 'work';
    s.timer = 1800 + pick(1800);
    s.tag = st.tags[pick(st.tags.length)] ?? '';
    s.tagAge = 0;
  } else {
    actor.i += (di / dist) * move;
    actor.j += (dj / dist) * move;
  }
}

export function crewBob(s: CrewState, timeMs: number): number {
  const period = s.mode === 'walk' ? 140 : 320;
  return Math.floor(timeMs / period) % 2 ? -1 : 0;
}

export function drawCrewTag(
  ctx: CanvasRenderingContext2D,
  s: CrewState,
  x: number,
  y: number
): void {
  if (!s.tag || s.tagAge >= TAG_MS) return;
  const rise = Math.floor((s.tagAge / TAG_MS) * 8);
  ctx.save();
  ctx.font = '7px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3b2418';
  ctx.fillText(s.tag, Math.round(x) + 1, Math.round(y) - 17 - rise);
  ctx.fillStyle = '#fff36b';
  ctx.fillText(s.tag, Math.round(x), Math.round(y) - 18 - rise);
  ctx.restore();
}