// src/components/VenueScene.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Client, GameEvent, LayoutConfig, Slot, Vendor, ZonePos } from '../core/types';
import { drawVendorArt, VENDOR_ART_META, type VendorId } from '../pixel/vendorArt';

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
  activeEvent,
  dispatchSignal,
  compact = false,
}: VenueSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Record<string, HTMLImageElement | 'failed'>>({});

  const [selectedActorId, setSelectedActorId] = useState<ActorBox['id'] | null>(null);
  const [portraitOpen, setPortraitOpen] = useState(false);

  const crewStateRef = useRef<{
    kru_1: { x: number; y: number; tx: number; ty: number };
    kru_2: { x: number; y: number; tx: number; ty: number };
    lastSeq: number;
    activeLabel: string | null;
  }>({
    kru_1: { x: 180, y: 120, tx: 180, ty: 120 },
    kru_2: { x: 220, y: 130, tx: 220, ty: 130 },
    lastSeq: 0,
    activeLabel: null,
  });

  const vendorBySlot = useMemo(() => {
    const map: Partial<Record<Slot, Vendor>> = {};
    for (const v of vendors) map[v.slot] = v;
    return map;
  }, [vendors]);

  const pScore = scores?.pengantin ?? 65;
  const kScore = scores?.keluarga ?? 62;
  const tScore = scores?.tamu ?? 60;

  const pMood = scoreToMood(pScore);
  const kMood = scoreToMood(kScore);
  const tMood = scoreToMood(tScore);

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

    const anchor = zoneToAnchor(dispatchSignal.zone, canvas.width, canvas.height);
    crewStateRef.current.lastSeq = dispatchSignal.seq;
    crewStateRef.current.kru_1.tx = anchor.x - 16;
    crewStateRef.current.kru_1.ty = anchor.y + 6;
    crewStateRef.current.kru_2.tx = anchor.x + 18;
    crewStateRef.current.kru_2.ty = anchor.y + 10;
    crewStateRef.current.activeLabel = dispatchSignal.label ?? 'Kru meluncur!';
  }, [dispatchSignal]);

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

      const sky = activeEvent?.id === 'ev_hujan' ? '#1e293b' : '#1c1917';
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
      const lerpCrew = (k: 'kru_1' | 'kru_2') => {
        const cur = crew[k];
        cur.x += (cur.tx - cur.x) * 0.08;
        cur.y += (cur.ty - cur.y) * 0.08;
      };
      lerpCrew('kru_1');
      lerpCrew('kru_2');

      const k1Walking = Math.hypot(crew.kru_1.tx - crew.kru_1.x, crew.kru_1.ty - crew.kru_1.y) > 2;
      const k2Walking = Math.hypot(crew.kru_2.tx - crew.kru_2.x, crew.kru_2.ty - crew.kru_2.y) > 2;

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
          homeX: crew.kru_1.x || cssWidth * 0.32,
          homeY: crew.kru_1.y || cssHeight * 0.56,
          x: crew.kru_1.x || cssWidth * 0.32,
          y: crew.kru_1.y || cssHeight * 0.56,
          mood: 'senang',
          line: crew.activeLabel || 'Siap bantu alur tamu.',
        },
        {
          id: 'kru_2',
          name: 'Kru WO 2',
          role: 'kru',
          zone: layoutPosToZone(layout.pelaminan),
          homeX: crew.kru_2.x || cssWidth * 0.64,
          homeY: crew.kru_2.y || cssHeight * 0.56,
          x: crew.kru_2.x || cssWidth * 0.64,
          y: crew.kru_2.y || cssHeight * 0.56,
          mood: 'biasa',
          line: 'Walkie-talkie standby.',
        },
      ];

      actorsRef.current = actors;

      for (const actor of actors) {
        const isWalking =
          (actor.id === 'kru_1' && k1Walking) || (actor.id === 'kru_2' && k2Walking);
        drawPixelCharacter(ctx, actor, tick, isWalking, actor.id === selectedActorId);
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

      ctx.fillStyle = 'rgba(12, 10, 9, 0.78)';
      ctx.fillRect(0, 0, cssWidth, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`KAS ${cash}`, 8, 14);
      ctx.fillStyle = '#e7e5e4';
      ctx.textAlign = 'right';
      ctx.fillText(
        `P:${Math.round(pScore)} K:${Math.round(kScore)} T:${Math.round(tScore)}`,
        cssWidth - 8,
        14
      );

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeEvent,
    cash,
    client.name,
    compact,
    kMood,
    kScore,
    layout,
    pMood,
    pScore,
    selectedActorId,
    tMood,
    tScore,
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