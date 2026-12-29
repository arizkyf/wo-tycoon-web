// src/components/PrologScreen.tsx
import React from 'react';

interface PrologScreenProps {
  onSkipOrStart: () => void;
  onBackToMenu: () => void;
}

export const PrologScreen: React.FC<PrologScreenProps> = ({
  onSkipOrStart,
  onBackToMenu,
}) => {
  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col justify-between px-5 py-6 max-w-md mx-auto">
      <div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToMenu}
            className="text-xs text-stone-400 hover:text-stone-200"
          >
            ← Menu
          </button>
          <button
            type="button"
            onClick={onSkipOrStart}
            className="rounded-full border border-stone-700 px-3 py-1 text-xs font-medium text-stone-200 hover:bg-stone-800"
          >
            Lewati
          </button>
        </div>

        <div className="mt-6 space-y-3">
          <div className="text-xs uppercase tracking-wider text-amber-400">
            Prolog • ±20 detik baca
          </div>
          <h2 className="text-2xl font-bold text-white">
            Ambil alih WO, selamatkan 8 hajatan.
          </h2>
          <p className="text-sm leading-relaxed text-stone-300">
            Kamu baru memegang kendali agensi wedding organizer dengan kas awal{' '}
            <span className="font-semibold text-amber-300">120</span>. Tiap
            minggu klien menuntut skor Pengantin, Keluarga, dan Tamu—sambil
            menjaga kas tetap hidup.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-4">
            <div className="text-sm font-semibold text-amber-300">
              1. Racik 4 Vendor & Denah
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-400">
              Cocokkan selera klien, waspadai tabrakan posisi (katering,
              pelaminan, pintu masuk), dan temukan kombinasi tersembunyi.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-4">
            <div className="text-sm font-semibold text-amber-300">
              2. Respons Drama Hari-H
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-400">
              Hujan, tamu membludak, atau permintaan H-1 akan memunculkan
              pilihan. Biayanya terlihat; efek skornya baru terbuka setelah
              acara.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-800 bg-stone-900 p-4">
            <div className="text-sm font-semibold text-amber-300">
              3. Jaga Momentum Reputasi
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-400">
              Performa minggu ini bisa menggeser budget klien berikutnya.
              Perhatikan banner kabarnya tepat sebelum kamu belanja.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-6">
        <button
          type="button"
          onClick={onSkipOrStart}
          className="w-full rounded-2xl bg-amber-400 px-5 py-4 text-base font-semibold text-stone-950 hover:bg-amber-300 transition"
        >
          Mulai Minggu 1
        </button>
      </div>
    </div>
  );
};