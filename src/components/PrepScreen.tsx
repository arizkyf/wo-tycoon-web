// src/components/PrepScreen.tsx
import React, { useMemo, useState } from 'react';
import { VENDORS } from '../core/data';
import { computeEffectiveBudget, computeVendorCost, layoutEffect } from '../core/engine';
import type { Client, LayoutConfig, Slot, UpgradeLevels, Vendor, ZonePos } from '../core/types';
import type { ActiveRunState } from '../storage';

interface PrepScreenProps {
  run: ActiveRunState;
  client: Client;
  albumCount: number;
  comboTotal: number;
  onSelectVendor: (slot: Slot, vendorId: string) => void;
  onChangeLayout: (layout: LayoutConfig) => void;
  onUpgrade: (kind: keyof UpgradeLevels) => void;
  onOpenAlbum: () => void;
  onBackToMenu: () => void;
  onSubmitPrep: () => void;
}

const SLOTS: { id: Slot; label: string }[] = [
  { id: 'katering', label: 'Katering' },
  { id: 'dekor', label: 'Dekor' },
  { id: 'mua', label: 'MUA' },
  { id: 'hiburan', label: 'Hiburan' },
];

const ZONES: { id: ZonePos; label: string }[] = [
  { id: 'depan', label: 'Depan' },
  { id: 'tengah', label: 'Tengah' },
  { id: 'belakang', label: 'Belakang' },
];

const UPGRADE_COSTS = [40, 75, 120] as const;

export const PrepScreen: React.FC<PrepScreenProps> = ({
  run,
  client,
  albumCount,
  comboTotal,
  onSelectVendor,
  onChangeLayout,
  onUpgrade,
  onOpenAlbum,
  onBackToMenu,
  onSubmitPrep,
}) => {
  const [activeTab, setActiveTab] = useState<Slot>('katering');

  const weekNum = run.weekIndex + 1;
  const totalWeeks = run.weekSeeds.length;

  const budgetInfo = useMemo(
    () => computeEffectiveBudget(run.campaign, client),
    [run.campaign, client]
  );

  const selectedBySlot = useMemo(() => {
    const map: Partial<Record<Slot, Vendor>> = {};
    for (const s of SLOTS) {
      const id = run.selectedVendorIds[s.id];
      if (!id) continue;
      const found = VENDORS.find((v) => v.id === id);
      if (found) map[s.id] = found;
    }
    return map;
  }, [run.selectedVendorIds]);

  const selectedVendors = useMemo<Vendor[]>(
    () => SLOTS.map((s) => selectedBySlot[s.id]).filter((v): v is Vendor => Boolean(v)),
    [selectedBySlot]
  );

  const totalVendorCost = useMemo(
    () => computeVendorCost(selectedVendors, client.guests),
    [selectedVendors, client.guests]
  );

  const tasteMatchCount = useMemo(
    () => selectedVendors.filter((v) => v.tags.includes(client.taste)).length,
    [selectedVendors, client.taste]
  );

  const hasOutdoorVendor = useMemo(
    () => selectedVendors.some((v) => v.tags.includes('outdoor')),
    [selectedVendors]
  );

  const layoutHint = useMemo(
    () => layoutEffect(run.layout, client.guests),
    [run.layout, client.guests]
  );

  const allSlotsFilled = SLOTS.every((s) => Boolean(run.selectedVendorIds[s.id]));
  const vendorsForTab = VENDORS.filter((v) => v.slot === activeTab);
  const overBudget = totalVendorCost > budgetInfo.budget;

  const kruLv = run.upgrades?.kru ?? 0;
  const boothLv = run.upgrades?.booth ?? 0;
  const kruCost = kruLv < 3 ? UPGRADE_COSTS[kruLv] : null;
  const boothCost = boothLv < 3 ? UPGRADE_COSTS[boothLv] : null;

  const setZone = (key: keyof LayoutConfig, pos: ZonePos) => {
    onChangeLayout({ ...run.layout, [key]: pos });
  };

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col max-w-md mx-auto pb-28">
      <header className="sticky top-0 z-20 border-b border-stone-800/90 bg-stone-950/95 backdrop-blur px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={onBackToMenu}
            className="text-stone-400 hover:text-stone-200"
          >
            ← Menu
          </button>
          <span className="font-semibold text-amber-300">
            Minggu {weekNum}/{totalWeeks}
          </span>
          <button
            type="button"
            onClick={onOpenAlbum}
            className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-stone-200"
          >
            Combo {albumCount}/{comboTotal}
          </button>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-white">{client.name}</div>
              <div className="text-xs text-stone-400">
                {client.guests} tamu • Selera{' '}
                <span className="text-amber-300 font-medium">{client.taste}</span> •
                Chaos {client.chaos}/5
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-stone-400">Budget Klien</div>
              <div className="text-sm font-bold text-emerald-300">
                {budgetInfo.budget}
              </div>
            </div>
          </div>

          {budgetInfo.banner && (
            <div
              className={`mt-2 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                budgetInfo.repMod > 1
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {budgetInfo.banner}
            </div>
          )}

          {(hasOutdoorVendor && client.rainRisk >= 0.25) || client.chaos >= 4 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {hasOutdoorVendor && client.rainRisk >= 0.25 && (
                <span className="rounded-lg bg-sky-500/15 border border-sky-500/30 px-2 py-1 text-[11px] text-sky-200">
                  Risiko hujan ({Math.round(client.rainRisk * 100)}%) — ada vendor outdoor
                </span>
              )}
              {client.chaos >= 4 && (
                <span className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-2 py-1 text-[11px] text-amber-200">
                  Chaos tinggi — peluang semua event naik
                </span>
              )}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {SLOTS.map((s) => {
            const isActive = activeTab === s.id;
            const hasPick = Boolean(selectedBySlot[s.id]);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveTab(s.id)}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition border ${
                  isActive
                    ? 'border-amber-400 bg-amber-400 text-stone-950'
                    : hasPick
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    : 'border-stone-800 bg-stone-900 text-stone-400'
                }`}
              >
                {s.label}
                <span className="block text-[10px] font-normal opacity-80">
                  {hasPick ? 'Terpilih' : 'Kosong'}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 px-4 py-4 space-y-4">
        <section className="rounded-2xl border border-stone-800/90 bg-stone-900/50 p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Tag Vendor Terpilih (Per Slot)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SLOTS.map((s) => {
              const v = selectedBySlot[s.id];
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-stone-800/80 bg-stone-950 px-2.5 py-2"
                >
                  <div className="flex items-center justify-between text-[10px] text-stone-500">
                    <span>{s.label}</span>
                    {v && <span className="text-stone-400 truncate max-w-[90px]">{v.name}</span>}
                  </div>
                  {v ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {v.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            tag === client.taste
                              ? 'bg-amber-400/20 text-amber-300 font-semibold'
                              : 'bg-stone-800 text-stone-300'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 text-[11px] text-stone-600">Belum dipilih</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Pilih 1 Vendor — {SLOTS.find((s) => s.id === activeTab)?.label}
            </h2>
            <span className="text-[11px] text-stone-500">
              Katering ikut skala tamu
            </span>
          </div>

          {vendorsForTab.map((vendor) => {
            const isSelected = run.selectedVendorIds[activeTab] === vendor.id;
            const effectiveCost = computeVendorCost([vendor], client.guests);
            const matchesTaste = vendor.tags.includes(client.taste);

            return (
              <button
                key={vendor.id}
                type="button"
                onClick={() => onSelectVendor(activeTab, vendor.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-stone-800 bg-stone-900/80 hover:border-stone-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {vendor.name}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-300">
                        Kualitas {vendor.quality}/10
                      </span>
                      {vendor.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                            tag === client.taste
                              ? 'bg-amber-400/20 text-amber-300 font-semibold'
                              : 'bg-stone-800/70 text-stone-400'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-amber-300">
                      {effectiveCost}
                    </div>
                    {matchesTaste && (
                      <div className="text-[10px] text-emerald-300">Cocok selera</div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-300">
              Denah 3 Zona
            </h3>
            <span className="text-[11px] text-stone-400">{layoutHint.note}</span>
          </div>

          {(
            [
              { key: 'katering', label: 'Katering' },
              { key: 'pelaminan', label: 'Pelaminan' },
              { key: 'pintu_masuk', label: 'Pintu Masuk' },
            ] as const
          ).map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-300 w-24">{row.label}</span>
              <div className="grid grid-cols-3 gap-1.5 flex-1">
                {ZONES.map((z) => {
                  const active = run.layout[row.key] === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setZone(row.key, z.id)}
                      className={`rounded-lg py-1.5 text-xs font-medium border transition ${
                        active
                          ? 'border-amber-400 bg-amber-400 text-stone-950'
                          : 'border-stone-800 bg-stone-950 text-stone-400'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-stone-800 bg-stone-900/70 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Upgrade Kru & Booth
            </h3>
            <span className="text-[11px] text-stone-400">Lv. 0–3</span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-950 px-3 py-2.5">
            <div>
              <div className="text-xs font-semibold text-white">
                Kru WO • Lv.{kruLv}
              </div>
              <div className="text-[11px] text-stone-400">
                Diskon biaya drama -{Math.min(24, kruLv * 8)}%
              </div>
            </div>
            <button
              type="button"
              disabled={kruCost === null || run.campaign.cash < kruCost}
              onClick={() => onUpgrade('kru')}
              className="rounded-lg border border-amber-400/60 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 disabled:border-stone-800 disabled:bg-stone-900 disabled:text-stone-500"
            >
              {kruCost === null ? 'Max' : `Upgrade (-${kruCost})`}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-950 px-3 py-2.5">
            <div>
              <div className="text-xs font-semibold text-white">
                Booth & Alat • Lv.{boothLv}
              </div>
              <div className="text-[11px] text-stone-400">
                Kualitas dasar +{(boothLv * 0.35).toFixed(2)}
              </div>
            </div>
            <button
              type="button"
              disabled={boothCost === null || run.campaign.cash < boothCost}
              onClick={() => onUpgrade('booth')}
              className="rounded-lg border border-amber-400/60 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 disabled:border-stone-800 disabled:bg-stone-900 disabled:text-stone-500"
            >
              {boothCost === null ? 'Max' : `Upgrade (-${boothCost})`}
            </button>
          </div>
        </section>
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-stone-800 bg-stone-950/95 backdrop-blur">
        <div className="max-w-md mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="text-stone-400">Kas: </span>
              <span className="font-semibold text-white">{run.campaign.cash}</span>
              <span className="text-stone-600 mx-1.5">•</span>
              <span className="text-stone-400">Cocok selera: </span>
              <span className="font-semibold text-emerald-300">
                {tasteMatchCount}/4
              </span>
            </div>
            <div className={overBudget ? 'text-rose-400 font-semibold' : 'text-amber-300 font-semibold'}>
              Biaya {totalVendorCost} / {budgetInfo.budget}
            </div>
          </div>

          <button
            type="button"
            disabled={!allSlotsFilled}
            onClick={onSubmitPrep}
            className="w-full rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-bold text-stone-950 disabled:bg-stone-800 disabled:text-stone-500 transition"
          >
            {allSlotsFilled
              ? 'Mulai Hari-H (Cek Drama)'
              : `Pilih semua vendor (${selectedVendors.length}/4)`}
          </button>
        </div>
      </div>
    </div>
  );
};