// src/components/VenueScene.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Client, GameEvent, LayoutConfig, Slot, Vendor, ZonePos } from '../core/types';
import { drawVendorArt, VENDOR_ART_META, type VendorId } from '../pixel/vendorArt';
import { createCrewState, stepCrew, crewBob, drawCrewTag } from '../pixel/crewLife';
import { drawGuests, drawComboFloats, type Pt } from '../pixel/guestFlow';

const UNIT = 30;      // 1 satuan crewLife = 30 px CSS
const HOLD_MS = 2500; // lama kru bekerja di lokasi event

export type VenueZoneKey = 'pintu_masuk' | 'katering' | 'pelaminan';
export type MoodKind = 'senang' | 'biasa' | 'kesal';

interface VenueSceneProps {
  client: Client;
  vendors: Vendor[];
  layout: LayoutConfig;
  cash: number;
  scores?: {
    pengantin: number;
    keluarga: number;
    tamu: number;
  };
  triggeredCombos?: string[];
  revealReview?: boolean;
  activeEvent?: GameEvent | null;
  dispatchSignal?: {
    zone: VenueZoneKey;
    seq: number;
    label?: string;
  } | null;
  compact?: boolean;
}

interface ActorBox {
  id: 'pengantin' | 'mertua' | 'tamu_1' | 'tamu_2' | 'kru_1' | 'kru_2';
  name: string;
  role: 'pengantin' | 'mertua' | 'tamu' | 'kru';
  zone: VenueZoneKey;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  mood: MoodKind;
  line: string;
}

function isVendorId(id: string): id is VendorId {
  return Object.prototype.hasOwnProperty.call(VENDOR_ART_META, id);
}

function scoreToMood(val: number): MoodKind {
  if (val >= 68) return 'senang';
  if (val >= 48) return 'biasa';
  return 'kesal';
}

function zoneToAnchor(zone: VenueZoneKey, w: number, h: number): { x: number; y: number } {
  const cy = h * 0.56;
  if (zone === 'pintu_masuk') return { x: w * 0.2, y: cy + h * 0.08 };
  if (zone === 'katering') return { x: w * 0.52, y: cy - h * 0.04 };
  return { x: w * 0.8, y: cy + h * 0.06 };
}

function layoutPosToZone(pos: ZonePos): VenueZoneKey {
  if (pos === 'depan') return 'pintu_masuk';
  if (pos === 'tengah') return 'katering';
  return 'pelaminan';
}

function drawIsoTile(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke: string
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawFaceBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mood: MoodKind
) {
  ctx.save();
  ctx.fillStyle = mood === 'senang' ? '#16a34a' : mood === 'biasa' ? '#eab308' : '#dc2626';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2.5, y - 1.5, 1.5, 1.5);
  ctx.fillRect(x + 1, y - 1.5, 1.5, 1.5);
  if (mood === 'senang') {
    ctx.fillRect(x - 2, y + 1.5, 4, 1.2);
  } else if (mood === 'kesal') {
    ctx.fillRect(x - 2, y + 2, 4, 1.2);
  }
  ctx.restore();
}

function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  actor: ActorBox,
  tick: number,
  walking: boolean,
  selected: boolean
) {
  const bob = walking ? Math.sin(tick * 0.45) * 2.5 : Math.sin(tick * 0.08) * 0.8;
  const x = Math.round(actor.x);
  const y = Math.round(actor.y + bob);

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x - 7, Math.round(actor.y + 8), 14, 4);

  const step = walking ? Math.round(Math.sin(tick * 0.5) * 3) : 0;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 5, y + 3 + step, 3, 6);
  ctx.fillRect(x + 2, y + 3 - step, 3, 6);

  const bodyColor =
    actor.role === 'kru'
      ? '#0ea5e9'
      : actor.role === 'pengantin'
      ? '#f8fafc'
      : actor.role === 'mertua'
      ? '#7c2d12'
      : '#d97706';
  ctx.fillStyle = bodyColor;
  ctx.fillRect(x - 6, y - 6, 12, 10);

  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x - 5, y - 16, 10, 10);

  ctx.fillStyle =
    actor.role === 'kru'
      ? '#facc15'
      : actor.role === 'pengantin'
      ? '#eab308'
      : '#292524';
  ctx.fillRect(x - 5, y - 18, 10, 3);

  drawFaceBadge(ctx, x + 8, y - 16, actor.mood);

  if (selected) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 10, y - 22, 20, 34);
  }
  ctx.restore();
}

export function VenueScene({
  client,
  vendors,
  layout,
  cash,
  scores,
  triggeredCombos = [],
  revealReview = false,
  activeEvent,
  dispatchSignal,
  compact = false,
}: VenueSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Record<string, HTMLImageElement | 'failed'>>({});

  const [selectedActorId, setSelectedActorId] = useState<ActorBox['id'] | null>(null);
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [reviewStep, setReviewStep] = useState(revealReview ? 0 : 3);

  const crewStateRef = useRef<{
    kru_1: { x: number; y: number; tx: number; ty: number };
    kru_2: { x: number; y: number; tx: number; ty: number };
    lastSeq: number;
    activeLabel: string | null;
  }>({
    kru_1: { x: 120, y: 120, tx: 120, ty: 120 },
    kru_2: { x: 180, y: 125, tx: 180, ty: 125 },
    lastSeq: 0,
    activeLabel: null,
  });

  const patrolRef = useRef([createCrewState(0), createCrewState(1)]);
  const dispatchLeftRef = useRef(0);
  const dispatchArrivedRef = useRef(false);
  const lastTimeRef = useRef(0);

  const guestsRef = useRef<Pt[]>([]);
  const comboStartRef = useRef(0);
  const comboKey = triggeredCombos.join('|');

  useEffect(() => {
    comboStartRef.current = performance.now();
  }, [comboKey]);

  useEffect(() => {
    if (!revealReview) {
      setReviewStep(3);
      return;
    }
    setReviewStep(0);
    const t1 = window.setTimeout(() => setReviewStep(1), 450);
    const t2 = window.setTimeout(() => setReviewStep(2), 950);
    const t3 = window.setTimeout(() => setReviewStep(3), 1450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [revealReview, scores?.pengantin, scores?.keluarga, scores?.tamu]);

  const vendorBySlot = useMemo(() => {
    const map: Partial<Record<Slot, Vendor>> = {};
    for (const v of vendors) map[v.slot] = v;
    return map;
  }, [vendors]);

  const hasDramaMood = Boolean(
    activeEvent &&
      (activeEvent.id === 'ev_bungkus' ||
        activeEvent.id === 'ev_membludak' ||
        activeEvent.id === 'ev_mertua' ||
        activeEvent.id === 'ev_sound')
  );

  const rawPScore = scores?.pengantin ?? 65;
  const rawKScore = scores?.keluarga ?? 62;
  const rawTScore = scores?.tamu ?? 60;

  const pMoodScore = rawPScore - (activeEvent?.id === 'ev_mertua' ? 20 : 0);
  const kMoodScore = rawKScore - (activeEvent?.id === 'ev_mertua' ? 22 : 0);
  const tMoodScore = rawTScore - (hasDramaMood ? 15 : 0);

  const pMood = scoreToMood(pMoodScore);
  const kMood = scoreToMood(kMoodScore);
  const tMood = scoreToMood(tMoodScore);

  const showPortrait =
    portraitOpen ||
    Boolean(
      activeEvent &&
        (activeEvent.id === 'ev_mertua' ||
          activeEvent.id === 'ev_amplop' ||
          activeEvent.id === 'ev_hujan')
    );

  useEffect(() => {
    const ids = Object.keys(VENDOR_ART_META).filter(isVendorId);
    for (const id of ids) {
      const path = VENDOR_ART_META[id].assetPath;
      if (imageCacheRef.current[path]) continue;
      const img = new Image();
      img.onload = () => {
        imageCacheRef.current[path] = img;
      };
      img.onerror = () => {
        imageCacheRef.current[path] = 'failed';
      };
      img.src = path;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dispatchSignal) return;
    if (dispatchSignal.seq === crewStateRef.current.lastSeq) return;

    const anchor = zoneToAnchor(
      dispatchSignal.zone,
      canvas.clientWidth || 360,
      canvas.clientHeight || (compact ? 190 : 230)
    );
    crewStateRef.current.lastSeq = dispatchSignal.seq;
    crewStateRef.current.kru_1.tx = anchor.x - 16;
    crewStateRef.current.kru_1.ty = anchor.y + 6;
    crewStateRef.current.kru_2.tx = anchor.x + 18;
    crewStateRef.current.kru_2.ty = anchor.y + 10;
    crewStateRef.current.activeLabel = dispatchSignal.label ?? 'Kru meluncur!';
    dispatchLeftRef.current = HOLD_MS;
    dispatchArrivedRef.current = false;
  }, [dispatchSignal, compact]);

  const actorsRef = useRef<ActorBox[]>([]);

  useEffect(() => {
    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = canvas.clientWidth || 360;
      const cssHeight = canvas.clientHeight || (compact ? 190 : 230);
      const targetW = Math.round(cssWidth * dpr);
      const targetH = Math.round(cssHeight * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      const sky =
        activeEvent?.id === 'ev_hujan'
          ? '#1e293b'
          : triggeredCombos.length > 0
          ? '#261f18'
          : '#1c1917';
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      const zones: { key: VenueZoneKey; label: string; cx: number; cy: number }[] = [
        { key: 'pintu_masuk', label: 'Masuk', cx: cssWidth * 0.2, cy: cssHeight * 0.62 },
        { key: 'katering', label: 'Katering', cx: cssWidth * 0.5, cy: cssHeight * 0.52 },
        { key: 'pelaminan', label: 'Pelaminan', cx: cssWidth * 0.8, cy: cssHeight * 0.62 },
      ];

      zones.forEach((z, idx) => {
        const fill = idx === 1 ? '#3f3f46' : '#292524';
        drawIsoTile(ctx, z.cx, z.cy, cssWidth * 0.16, cssHeight * 0.14, fill, '#57534e');
        ctx.fillStyle = '#a8a29e';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(z.label, z.cx, z.cy + cssHeight * 0.19);
      });

      const drawBoothSlot = (slot: Slot, pos: ZonePos, dx: number, dy: number) => {
        const v = vendorBySlot[slot];
        if (!v) return;
        const zKey = layoutPosToZone(pos);
        const anchor = zoneToAnchor(zKey, cssWidth, cssHeight);
        const bw = 46;
        const bh = 38;
        const bx = anchor.x + dx - bw / 2;
        const by = anchor.y + dy - bh;

        const artMeta = isVendorId(v.id) ? VENDOR_ART_META[v.id] : undefined;
        const cached = artMeta ? imageCacheRef.current[artMeta.assetPath] : undefined;
        if (cached && cached !== 'failed') {
          ctx.drawImage(cached, bx, by, bw, bh);
        } else {
          drawVendorArt(ctx, v.id, bx, by, bw, bh, tick);
        }
      };

      drawBoothSlot('dekor', layout.pelaminan, 0, -28);
      drawBoothSlot('katering', layout.katering, -12, -22);
      drawBoothSlot('hiburan', layout.katering, 24, -18);
      drawBoothSlot('mua', layout.pintu_masuk, 0, -22);

      const crew = crewStateRef.current;
      const now = performance.now();
      const dt = Math.min(now - (lastTimeRef.current || now), 100);
      lastTimeRef.current = now;

      const stations = (['pintu_masuk', 'katering', 'pelaminan'] as const).map((z) => {
        const a = zoneToAnchor(z, cssWidth, cssHeight);
        const tags = [
          ...(layoutPosToZone(layout.katering) === z ? ['Cek porsi', 'Isi ulang'] : []),
          ...(layoutPosToZone(layout.pelaminan) === z ? ['Rapikan bunga', 'Cek kursi'] : []),
          ...(layoutPosToZone(layout.pintu_masuk) === z ? ['Sambut tamu', 'Atur antrean'] : []),
        ];
        return { i: a.x / UNIT, j: (a.y + 12) / UNIT, tags: tags.length ? tags : ['Cek alur'] };
      });

      const dispatched = dispatchLeftRef.current > 0;
      const walking = [false, false];

      (['kru_1', 'kru_2'] as const).forEach((key, k) => {
        const cur = crew[key];
        const s = patrolRef.current[k];
        if (dispatched) {
          const ease = 1 - Math.pow(0.92, dt / 16.7);
          cur.x += (cur.tx - cur.x) * ease;
          cur.y += (cur.ty - cur.y) * ease;
          walking[k] = Math.hypot(cur.tx - cur.x, cur.ty - cur.y) > 2;
          s.tagAge += dt;
        } else {
          const pos = { i: cur.x / UNIT, j: cur.y / UNIT };
          const own = stations.map((st) => ({ ...st, i: st.i + (k ? 0.5 : -0.5) }));
          stepCrew(pos, s, own, dt);
          cur.x = pos.i * UNIT;
          cur.y = pos.j * UNIT;
          walking[k] = s.mode === 'walk';
        }
      });

      if (dispatched && !walking[0] && !walking[1]) {
        if (!dispatchArrivedRef.current) {
          dispatchArrivedRef.current = true;
          patrolRef.current[0].tag = 'Beres!';
          patrolRef.current[0].tagAge = 0;
        }
        dispatchLeftRef.current -= dt;
        if (dispatchLeftRef.current <= 0) {
          crew.activeLabel = null;
          patrolRef.current.forEach((s) => {
            s.mode = 'walk';
            s.tag = '';
          });
        }
      }
      const [k1Walking, k2Walking] = walking;

      const actors: ActorBox[] = [
        {
          id: 'pengantin',
          name: client.name.split('&')[0]?.trim() || 'Pengantin',
          role: 'pengantin',
          zone: 'pelaminan',
          homeX: cssWidth * 0.76,
          homeY: cssHeight * 0.63,
          x: cssWidth * 0.76,
          y: cssHeight * 0.63,
          mood: pMood,
          line:
            pMood === 'kesal'
              ? 'Foto kita kok buru-buru?'
              : pMood === 'senang'
              ? 'Estetik banget hari ini!'
              : 'Semoga aman sampai resepsi.',
        },
        {
          id: 'mertua',
          name: 'Mertua',
          role: 'mertua',
          zone: 'pelaminan',
          homeX: cssWidth * 0.86,
          homeY: cssHeight * 0.6,
          x: cssWidth * 0.86,
          y: cssHeight * 0.6,
          mood: kMood,
          line:
            kMood === 'kesal'
              ? 'Tetangga pada nanya tuh!'
              : kMood === 'senang'
              ? 'Nah, gini baru kelihatan niat.'
              : 'Pantau terus antrean salamannya.',
        },
        {
          id: 'tamu_1',
          name: 'Tamu Antre',
          role: 'tamu',
          zone: 'pintu_masuk',
          homeX: cssWidth * 0.16,
          homeY: cssHeight * 0.68,
          x: cssWidth * 0.16,
          y: cssHeight * 0.68,
          mood: tMood,
          line: activeEvent?.id === 'ev_bungkus' ? 'Rendang habis!' : 'Antreannya jalan kan?',
        },
        {
          id: 'tamu_2',
          name: 'Tamu Cicip',
          role: 'tamu',
          zone: 'katering',
          homeX: cssWidth * 0.48,
          homeY: cssHeight * 0.64,
          x: cssWidth * 0.48,
          y: cssHeight * 0.64,
          mood: tMood,
          line: tMood === 'kesal' ? 'Kurang porsi nih.' : 'Gubukannya mantap.',
        },
        {
          id: 'kru_1',
          name: 'Kru WO 1',
          role: 'kru',
          zone: layoutPosToZone(layout.pintu_masuk),
          homeX: crew.kru_1.x,
          homeY: crew.kru_1.y,
          x: crew.kru_1.x,
          y: crew.kru_1.y,
          mood: 'senang',
          line: crew.activeLabel || 'Siap bantu alur tamu.',
        },
        {
          id: 'kru_2',
          name: 'Kru WO 2',
          role: 'kru',
          zone: layoutPosToZone(layout.pelaminan),
          homeX: crew.kru_2.x,
          homeY: crew.kru_2.y,
          x: crew.kru_2.x,
          y: crew.kru_2.y,
          mood: 'biasa',
          line: 'Walkie-talkie standby.',
        },
      ];

      actorsRef.current = actors;

      const queueAt =
        activeEvent?.id === 'ev_membludak'
          ? 0
          : activeEvent?.id === 'ev_bungkus'
          ? 1
          : activeEvent?.id === 'ev_antrean'
          ? 2
          : -1;
      const path = (['pintu_masuk', 'katering', 'pelaminan'] as const).map((z) =>
        zoneToAnchor(z, cssWidth, cssHeight)
      ) as [Pt, Pt, Pt];
      drawGuests(ctx, guestsRef.current, path, now, dt, queueAt, tMood === 'kesal');

      for (const actor of actors) {
        const k = actor.id === 'kru_1' ? 0 : actor.id === 'kru_2' ? 1 : -1;
        const isWalking = (k === 0 && k1Walking) || (k === 1 && k2Walking);
        const shown =
          k >= 0 && !isWalking
            ? { ...actor, y: actor.y + crewBob(patrolRef.current[k], now) * 2 }
            : actor;
        drawPixelCharacter(ctx, shown, tick, isWalking, actor.id === selectedActorId);
      }

      patrolRef.current.forEach((s, k) => {
        const c = k ? crew.kru_2 : crew.kru_1;
        drawCrewTag(ctx, s, c.x, c.y - 6);
      });

      if (triggeredCombos.length > 0) {
        const pulse = 0.35 + 0.25 * Math.sin(tick * 0.12);
        ctx.save();
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        const count = Math.min(18, triggeredCombos.length * 6 + 6);
        for (let i = 0; i < count; i++) {
          const sx = ((i * 53 + tick * 2) % Math.max(1, cssWidth - 16)) + 8;
          const sy =
            28 +
            ((i * 29 + Math.round(Math.sin(tick * 0.08 + i) * 10)) %
              Math.max(24, cssHeight * 0.42));
          ctx.fillRect(sx, sy, 3, 3);
        }
        ctx.restore();
      }

      if (activeEvent?.id === 'ev_hujan') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        for (let i = 0; i < 24; i++) {
          const rx = (i * 37 + tick * 6) % cssWidth;
          const ry = (i * 23 + tick * 11) % cssHeight;
          ctx.fillRect(rx, ry, 2, 7);
        }
      }

      const picked = actors.find((a) => a.id === selectedActorId);
      if (picked) {
        const bw = Math.min(180, Math.max(96, picked.line.length * 6.5 + 18));
        const bx = Math.max(8, Math.min(cssWidth - bw - 8, picked.x - bw / 2));
        const by = Math.max(26, picked.y - 48);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(bx, by, bw, 22);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, 22);
        ctx.fillStyle = '#1c1917';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(picked.line, bx + 6, by + 14);
      }

      drawComboFloats(ctx, triggeredCombos, now - comboStartRef.current, cssWidth / 2, 52);

      // HUD bar + ulasan bertahap ala rilis (memakai skor asli tanpa penalti tampilan)
      ctx.fillStyle = 'rgba(12, 10, 9, 0.78)';
      ctx.fillRect(0, 0, cssWidth, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`KAS ${cash}`, 8, 14);

      const pText = reviewStep >= 1 ? `${Math.round(rawPScore)}` : '..';
      const kText = reviewStep >= 2 ? `${Math.round(rawKScore)}` : '..';
      const tText = reviewStep >= 3 ? `${Math.round(rawTScore)}` : '..';

      ctx.fillStyle = '#e7e5e4';
      ctx.textAlign = 'right';
      ctx.fillText(`P:${pText} K:${kText} T:${tText}`, cssWidth - 8, 14);

      if (revealReview && reviewStep < 3) {
        const label =
          reviewStep === 0
            ? 'Menilai Pengantin...'
            : reviewStep === 1
            ? 'Menilai Keluarga...'
            : 'Menilai Tamu...';
        ctx.fillStyle = 'rgba(28, 25, 23, 0.9)';
        ctx.fillRect(8, 28, 138, 18);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.strokeRect(8, 28, 138, 18);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, 14, 40);
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeEvent,
    cash,
    client.name,
    comboKey,
    compact,
    kMood,
    layout,
    pMood,
    rawKScore,
    rawPScore,
    rawTScore,
    revealReview,
    reviewStep,
    selectedActorId,
    tMood,
    triggeredCombos,
    vendorBySlot,
  ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    let closest: ActorBox | null = null;
    let bestDist = 28;
    for (const a of actorsRef.current) {
      const d = Math.hypot(a.x - px, a.y - 6 - py);
      if (d < bestDist) {
        bestDist = d;
        closest = a;
      }
    }

    if (closest) {
      setSelectedActorId(closest.id);
      if (closest.role === 'pengantin' || closest.role === 'mertua') {
        setPortraitOpen(true);
      }
    } else {
      setSelectedActorId(null);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-amber-500/40 bg-stone-900 overflow-hidden space-y-2">
      <div className="relative">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`w-full block cursor-pointer ${compact ? 'h-44' : 'h-56'}`}
          style={{ imageRendering: 'pixelated' }}
        />
        <button
          type="button"
          onClick={() => setPortraitOpen((prev) => !prev)}
          className="absolute bottom-2 right-2 rounded-lg border border-amber-400/60 bg-stone-950/90 px-2 py-1 text-[10px] font-semibold text-amber-300"
        >
          {showPortrait ? 'Tutup Potret' : 'Potret P/M'}
        </button>
      </div>

      {showPortrait && (
        <div className="grid grid-cols-2 gap-2 px-2.5 pb-2.5 text-xs">
          <div className="rounded-xl border border-stone-700 bg-stone-950 p-2.5 flex items-center gap-2.5">
            <div className="h-11 w-11 shrink-0 rounded-lg border-2 border-amber-300 bg-stone-100 flex items-center justify-center font-mono text-xs font-bold text-stone-900">
              {pMood === 'senang' ? '^_^' : pMood === 'kesal' ? '>_<' : '-_-'}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white truncate">Pengantin</div>
              <div className="text-[11px] text-stone-400 capitalize">{pMood}</div>
            </div>
          </div>
          <div className="rounded-xl border border-stone-700 bg-stone-950 p-2.5 flex items-center gap-2.5">
            <div className="h-11 w-11 shrink-0 rounded-lg border-2 border-amber-600 bg-amber-950 flex items-center justify-center font-mono text-xs font-bold text-amber-200">
              {kMood === 'senang' ? '^_^' : kMood === 'kesal' ? 'T_T' : 'o_o'}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white truncate">Mertua</div>
              <div className="text-[11px] text-stone-400 capitalize">{kMood}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}