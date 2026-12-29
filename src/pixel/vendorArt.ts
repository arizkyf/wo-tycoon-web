// src/pixel/vendorArt.ts
import type { Slot } from '../core/types';

export type VendorId =
  | 'kat_1'
  | 'kat_2'
  | 'kat_3'
  | 'kat_4'
  | 'dek_1'
  | 'dek_2'
  | 'dek_3'
  | 'dek_4'
  | 'mua_1'
  | 'mua_2'
  | 'mua_3'
  | 'mua_4'
  | 'hib_1'
  | 'hib_2'
  | 'hib_3'
  | 'hib_4';

export interface VendorArtMeta {
  id: VendorId;
  slot: Slot;
  label: string;
  assetPath: string;
}

export const VENDOR_ART_META: Record<VendorId, VendorArtMeta> = {
  kat_1: { id: 'kat_1', slot: 'katering', label: 'Katering Bu Yanti', assetPath: '/pixel/vendors/kat_1.png' },
  kat_2: { id: 'kat_2', slot: 'katering', label: 'Gubukan Mas Adit', assetPath: '/pixel/vendors/kat_2.png' },
  kat_3: { id: 'kat_3', slot: 'katering', label: 'Royal Banquet', assetPath: '/pixel/vendors/kat_3.png' },
  kat_4: { id: 'kat_4', slot: 'katering', label: 'Nusantara Feast', assetPath: '/pixel/vendors/kat_4.png' },

  dek_1: { id: 'dek_1', slot: 'dekor', label: 'Gebyok Kayu Jati', assetPath: '/pixel/vendors/dek_1.png' },
  dek_2: { id: 'dek_2', slot: 'dekor', label: 'Minimalis Dry-Flower', assetPath: '/pixel/vendors/dek_2.png' },
  dek_3: { id: 'dek_3', slot: 'dekor', label: 'Taman Lampu Gantung', assetPath: '/pixel/vendors/dek_3.png' },
  dek_4: { id: 'dek_4', slot: 'dekor', label: 'Backdrop Seadanya', assetPath: '/pixel/vendors/dek_4.png' },

  mua_1: { id: 'mua_1', slot: 'mua', label: 'Paes Ageng Mbak Retno', assetPath: '/pixel/vendors/mua_1.png' },
  mua_2: { id: 'mua_2', slot: 'mua', label: 'Glow Studio', assetPath: '/pixel/vendors/mua_2.png' },
  mua_3: { id: 'mua_3', slot: 'mua', label: 'Natural 30 Menit', assetPath: '/pixel/vendors/mua_3.png' },
  mua_4: { id: 'mua_4', slot: 'mua', label: 'Sanggar Rias Lokal', assetPath: '/pixel/vendors/mua_4.png' },

  hib_1: { id: 'hib_1', slot: 'hiburan', label: 'Gamelan Live', assetPath: '/pixel/vendors/hib_1.png' },
  hib_2: { id: 'hib_2', slot: 'hiburan', label: 'Quartet Akustik', assetPath: '/pixel/vendors/hib_2.png' },
  hib_3: { id: 'hib_3', slot: 'hiburan', label: 'Orkes Pantura', assetPath: '/pixel/vendors/hib_3.png' },
  hib_4: { id: 'hib_4', slot: 'hiburan', label: 'String Orchestra', assetPath: '/pixel/vendors/hib_4.png' },
};

/**
 * Menggambar booth vendor dalam koordinat lokal kotak (0,0) -> (w,h).
 * Dipakai sebagai artwork aktif sekaligus fallback kalau PNG/Aseprite belum tersedia.
 */
export function drawVendorArt(
  ctx: CanvasRenderingContext2D,
  vendorId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  tick = 0
): void {
  const px = (lx: number, ly: number, lw: number, lh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + lx * w),
      Math.round(y + ly * h),
      Math.max(1, Math.round(lw * w)),
      Math.max(1, Math.round(lh * h))
    );
  };

  ctx.save();
  // Bayangan dasar booth
  px(0.06, 0.84, 0.88, 0.14, 'rgba(0,0,0,0.32)');

  switch (vendorId) {
    // --- KATERING ---
    case 'kat_1': {
      // Katering Bu Yanti: meja prasmanan + 2 panci stainless + termos nasi
      px(0.08, 0.52, 0.84, 0.34, '#7c2d12');
      px(0.08, 0.46, 0.84, 0.1, '#fef3c7');
      px(0.16, 0.3, 0.24, 0.18, '#cbd5e1');
      px(0.14, 0.26, 0.28, 0.06, '#94a3b8');
      px(0.46, 0.3, 0.24, 0.18, '#cbd5e1');
      px(0.44, 0.26, 0.28, 0.06, '#94a3b8');
      px(0.75, 0.24, 0.14, 0.24, '#ef4444');
      break;
    }
    case 'kat_2': {
      // Gubukan Mas Adit: tenda/gerobak kayu + asap sate kecil
      px(0.1, 0.26, 0.06, 0.6, '#78350f');
      px(0.84, 0.26, 0.06, 0.6, '#78350f');
      px(0.06, 0.12, 0.88, 0.18, '#d97706');
      px(0.06, 0.24, 0.88, 0.06, '#fef3c7');
      px(0.12, 0.52, 0.76, 0.34, '#92400e');
      px(0.24, 0.42, 0.52, 0.1, '#292524');
      const drift = (tick % 30) / 30;
      px(0.32, 0.3 - drift * 0.14, 0.07, 0.07, 'rgba(255,255,255,0.65)');
      px(0.56, 0.34 - drift * 0.14, 0.07, 0.07, 'rgba(255,255,255,0.5)');
      break;
    }
    case 'kat_3': {
      // Royal Banquet: meja taplak putih + perak + menara emas
      px(0.08, 0.5, 0.84, 0.36, '#f8fafc');
      px(0.08, 0.46, 0.84, 0.08, '#eab308');
      px(0.2, 0.34, 0.22, 0.14, '#e2e8f0');
      px(0.58, 0.34, 0.22, 0.14, '#e2e8f0');
      px(0.42, 0.18, 0.16, 0.3, '#facc15');
      px(0.38, 0.14, 0.24, 0.06, '#fef08a');
      break;
    }
    case 'kat_4': {
      // Nusantara Feast: meja batik + nampan daun + tumpeng
      px(0.08, 0.54, 0.84, 0.32, '#7c2d12');
      px(0.14, 0.48, 0.72, 0.08, '#16a34a');
      px(0.32, 0.38, 0.36, 0.1, '#facc15');
      px(0.37, 0.28, 0.26, 0.1, '#eab308');
      px(0.42, 0.18, 0.16, 0.1, '#fde047');
      px(0.47, 0.1, 0.06, 0.08, '#ef4444');
      break;
    }

    // --- DEKOR ---
    case 'dek_1': {
      // Gebyok Kayu Jati: panel ukir cokelat tua + bingkai ganda
      px(0.08, 0.1, 0.84, 0.76, '#451a03');
      px(0.14, 0.16, 0.72, 0.64, '#78350f');
      px(0.2, 0.22, 0.26, 0.52, '#92400e');
      px(0.54, 0.22, 0.26, 0.52, '#92400e');
      px(0.46, 0.12, 0.08, 0.72, '#fbbf24');
      px(0.12, 0.1, 0.76, 0.08, '#b45309');
      break;
    }
    case 'dek_2': {
      // Minimalis Dry-Flower: lengkung krem + rumpun bunga kering
      px(0.18, 0.14, 0.64, 0.72, '#e7e5e4');
      px(0.28, 0.24, 0.44, 0.62, '#1c1917');
      px(0.1, 0.56, 0.16, 0.3, '#d6d3d1');
      px(0.08, 0.4, 0.2, 0.18, '#c29b6b');
      px(0.74, 0.56, 0.16, 0.3, '#d6d3d1');
      px(0.72, 0.4, 0.2, 0.18, '#a16207');
      break;
    }
    case 'dek_3': {
      // Taman Lampu Gantung: pergola hijau + string lights kedip
      px(0.08, 0.14, 0.08, 0.72, '#713f12');
      px(0.84, 0.14, 0.08, 0.72, '#713f12');
      px(0.06, 0.12, 0.88, 0.1, '#3f6212');
      px(0.16, 0.22, 0.68, 0.06, '#65a30d');
      const blink = Math.floor(tick / 18) % 2 === 0;
      const bulb = blink ? '#fef08a' : '#facc15';
      px(0.22, 0.28, 0.08, 0.08, bulb);
      px(0.4, 0.32, 0.08, 0.08, bulb);
      px(0.58, 0.32, 0.08, 0.08, bulb);
      px(0.74, 0.28, 0.08, 0.08, bulb);
      break;
    }
    case 'dek_4': {
      // Backdrop Seadanya: tiang tipis + spanduk miring
      px(0.14, 0.2, 0.05, 0.66, '#64748b');
      px(0.81, 0.26, 0.05, 0.6, '#64748b');
      ctx.save();
      ctx.translate(x + w * 0.5, y + h * 0.45);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-w * 0.34, -h * 0.2, w * 0.68, h * 0.42);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-w * 0.24, -h * 0.08, w * 0.48, h * 0.08);
      ctx.restore();
      break;
    }

    // --- MUA ---
    case 'mua_1': {
      // Paes Ageng Mbak Retno: cermin emas + set paes/mahkota
      px(0.14, 0.56, 0.72, 0.3, '#7c2d12');
      px(0.28, 0.14, 0.44, 0.42, '#eab308');
      px(0.34, 0.2, 0.32, 0.3, '#bae6fd');
      px(0.42, 0.08, 0.16, 0.08, '#facc15');
      px(0.2, 0.48, 0.16, 0.1, '#dc2626');
      break;
    }
    case 'mua_2': {
      // Glow Studio: meja putih + ring light
      px(0.14, 0.56, 0.72, 0.3, '#f4f4f5');
      px(0.14, 0.52, 0.72, 0.06, '#f472b6');
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = Math.max(2, Math.round(w * 0.07));
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.32, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'mua_3': {
      // Natural 30 Menit: koper rias biru ringkas + cermin kecil
      px(0.18, 0.48, 0.64, 0.38, '#2563eb');
      px(0.24, 0.54, 0.52, 0.26, '#93c5fd');
      px(0.36, 0.38, 0.28, 0.12, '#1e3a8a');
      px(0.56, 0.58, 0.14, 0.14, '#e0f2fe');
      break;
    }
    case 'mua_4': {
      // Sanggar Rias Lokal: peti kayu + kain warna-warni
      px(0.12, 0.5, 0.76, 0.36, '#92400e');
      px(0.16, 0.2, 0.18, 0.32, '#fb7185');
      px(0.38, 0.16, 0.18, 0.36, '#fde047');
      px(0.6, 0.22, 0.2, 0.3, '#34d399');
      break;
    }

    // --- HIBURAN ---
    case 'hib_1': {
      // Gamelan Live: gong gantung + saron
      px(0.12, 0.14, 0.06, 0.72, '#451a03');
      px(0.5, 0.14, 0.06, 0.72, '#451a03');
      px(0.1, 0.14, 0.48, 0.08, '#78350f');
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(x + w * 0.34, y + h * 0.48, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      px(0.58, 0.56, 0.34, 0.28, '#92400e');
      px(0.6, 0.5, 0.3, 0.08, '#facc15');
      break;
    }
    case 'hib_2': {
      // Quartet Akustik: panggung kayu + 4 siluet pemain/stand
      px(0.08, 0.62, 0.84, 0.24, '#78350f');
      const cols = ['#e2e8f0', '#cbd5e1', '#e2e8f0', '#cbd5e1'];
      cols.forEach((c, i) => {
        const lx = 0.16 + i * 0.18;
        px(lx, 0.34, 0.12, 0.28, c);
        px(lx + 0.02, 0.22, 0.08, 0.12, '#fed7aa');
      });
      px(0.18, 0.46, 0.1, 0.08, '#b45309');
      break;
    }
    case 'hib_3': {
      // Orkes Pantura: panggung disko + speaker besar + biduan
      px(0.06, 0.62, 0.88, 0.24, '#1e1b4b');
      px(0.08, 0.26, 0.18, 0.38, '#18181b');
      px(0.12, 0.32, 0.1, 0.1, '#52525b');
      px(0.12, 0.46, 0.1, 0.1, '#52525b');
      px(0.74, 0.26, 0.18, 0.38, '#18181b');
      px(0.78, 0.32, 0.1, 0.1, '#52525b');
      px(0.78, 0.46, 0.1, 0.1, '#52525b');
      px(0.42, 0.36, 0.16, 0.28, '#ec4899');
      px(0.45, 0.24, 0.1, 0.12, '#fed7aa');
      const light = Math.floor(tick / 12) % 2 === 0 ? '#22d3ee' : '#f472b6';
      px(0.32, 0.12, 0.36, 0.08, light);
      break;
    }
    case 'hib_4': {
      // String Orchestra: karpet merah + barisan biola emas
      px(0.06, 0.64, 0.88, 0.22, '#991b1b');
      [0.18, 0.38, 0.58, 0.74].forEach((lx) => {
        px(lx, 0.36, 0.1, 0.28, '#1c1917');
        px(lx + 0.01, 0.24, 0.08, 0.12, '#fed7aa');
        px(lx - 0.02, 0.42, 0.08, 0.08, '#d97706');
      });
      break;
    }
  }

  ctx.restore();
}