// src/components/ComboBookModal.tsx
import React from 'react';
import { COMBOS } from '../core/data';

interface ComboBookModalProps {
  open: boolean;
  discoveredIds: string[];
  onClose: () => void;
}

export const ComboBookModal: React.FC<ComboBookModalProps> = ({
  open,
  discoveredIds,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Buku Combo"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-stone-800 bg-stone-950 text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-white">Buku Combo</h3>
            <p className="text-xs text-stone-400">
              {discoveredIds.length} dari {COMBOS.length} terbuka (resep dirahasiakan)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-stone-800 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700"
          >
            Tutup
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-2.5">
          {COMBOS.map((combo) => {
            const isOpen = discoveredIds.includes(combo.id);
            if (!isOpen) {
              return (
                <div
                  key={combo.id}
                  className="rounded-2xl border border-stone-800/80 bg-stone-900/40 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-stone-500">
                      [???] Belum Terbuka
                    </span>
                    <span className="text-[11px] text-stone-600">Misteri</span>
                  </div>
                  <p className="mt-1 text-xs text-stone-400">{combo.hint}</p>
                </div>
              );
            }

            return (
              <div
                key={combo.id}
                className={`rounded-2xl border p-3.5 ${
                  combo.isTrap
                    ? 'border-rose-500/40 bg-rose-950/20'
                    : 'border-emerald-500/40 bg-emerald-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    {combo.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      combo.isTrap
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {combo.isTrap ? 'JEBAKAN' : 'BONUS'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-300">{combo.hint}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};