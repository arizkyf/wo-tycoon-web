// src/core/data.ts
import type { Client, Combo, GameEvent, Vendor } from './types';

export const VENDORS: Vendor[] = [
  // Katering (4)
  {
    id: 'kat_1',
    name: 'Katering Bu Yanti',
    slot: 'katering',
    cost: 42,
    quality: 6,
    tags: ['hemat', 'prasmanan', 'akrab'],
  },
  {
    id: 'kat_2',
    name: 'Gubukan Mas Adit',
    slot: 'katering',
    cost: 56,
    quality: 7,
    tags: ['gubukan', 'akrab', 'outdoor'],
  },
  {
    id: 'kat_3',
    name: 'Royal Banquet',
    slot: 'katering',
    cost: 95,
    quality: 9,
    tags: ['mewah', 'indoor', 'prasmanan'],
  },
  {
    id: 'kat_4',
    name: 'Nusantara Feast',
    slot: 'katering',
    cost: 72,
    quality: 8,
    tags: ['adat', 'prasmanan', 'indoor'],
  },

  // Dekor (4)
  {
    id: 'dek_1',
    name: 'Gebyok Kayu Jati',
    slot: 'dekor',
    cost: 52,
    quality: 8,
    tags: ['adat', 'indoor'],
  },
  {
    id: 'dek_2',
    name: 'Minimalis Dry-Flower',
    slot: 'dekor',
    cost: 48,
    quality: 7,
    tags: ['modern', 'akrab'],
  },
  {
    id: 'dek_3',
    name: 'Taman Lampu Gantung',
    slot: 'dekor',
    cost: 74,
    quality: 9,
    tags: ['outdoor', 'modern', 'mewah'],
  },
  {
    id: 'dek_4',
    name: 'Backdrop Seadanya',
    slot: 'dekor',
    cost: 24,
    quality: 5,
    tags: ['hemat', 'akrab'],
  },

  // MUA (4)
  {
    id: 'mua_1',
    name: 'Paes Ageng Mbak Retno',
    slot: 'mua',
    cost: 46,
    quality: 8,
    tags: ['adat', 'mewah'],
  },
  {
    id: 'mua_2',
    name: 'Glow Studio',
    slot: 'mua',
    cost: 44,
    quality: 7,
    tags: ['modern', 'indoor'],
  },
  {
    id: 'mua_3',
    name: 'Natural 30 Menit',
    slot: 'mua',
    cost: 26,
    quality: 6,
    tags: ['hemat', 'outdoor'],
  },
  {
    id: 'mua_4',
    name: 'Sanggar Rias Lokal',
    slot: 'mua',
    cost: 36,
    quality: 7,
    tags: ['adat', 'akrab'],
  },

  // Hiburan (4)
  {
    id: 'hib_1',
    name: 'Gamelan Live',
    slot: 'hiburan',
    cost: 34,
    quality: 7,
    tags: ['adat', 'indoor'],
  },
  {
    id: 'hib_2',
    name: 'Quartet Akustik',
    slot: 'hiburan',
    cost: 40,
    quality: 8,
    tags: ['modern', 'akustik', 'outdoor'],
  },
  {
    id: 'hib_3',
    name: 'Orkes Pantura',
    slot: 'hiburan',
    cost: 32,
    quality: 7,
    tags: ['dangdut', 'akrab', 'outdoor'],
  },
  {
    id: 'hib_4',
    name: 'String Orchestra',
    slot: 'hiburan',
    cost: 76,
    quality: 9,
    tags: ['mewah', 'akustik', 'indoor'],
  },
];

export const CLIENTS: Client[] = [
  {
    id: 'cl_1',
    name: 'Raka & Nina',
    budget: 140,
    guests: 380,
    taste: 'modern',
    chaos: 2,
    rainRisk: 0.25,
  },
  {
    id: 'cl_2',
    name: 'Budi & Sari',
    budget: 165,
    guests: 460,
    taste: 'adat',
    chaos: 3,
    rainRisk: 0.3,
  },
  {
    id: 'cl_3',
    name: 'Dimas & Lala',
    budget: 120,
    guests: 350,
    taste: 'hemat',
    chaos: 4,
    rainRisk: 0.35,
  },
  {
    id: 'cl_4',
    name: 'Kevin & Clara',
    budget: 230,
    guests: 540,
    taste: 'mewah',
    chaos: 2,
    rainRisk: 0.15,
  },
  {
    id: 'cl_5',
    name: 'Bayu & Tari',
    budget: 150,
    guests: 620,
    taste: 'dangdut',
    chaos: 5,
    rainRisk: 0.55,
  },
  {
    id: 'cl_6',
    name: 'Arif & Dewi',
    budget: 175,
    guests: 420,
    taste: 'akrab',
    chaos: 3,
    rainRisk: 0.35,
  },
];

export const COMBOS: Combo[] = [
  {
    id: 'c_adat_otentik',
    name: 'Adat Otentik',
    needs: [
      ['dekor', 'adat'],
      ['mua', 'adat'],
    ],
    effect: { pengantin: 12, keluarga: 14 },
    hint: 'Padukan dekor dan rias yang berakar tradisi.',
  },
  {
    id: 'c_editorial_intimate',
    name: 'Editorial Intimate',
    needs: [
      ['dekor', 'modern'],
      ['mua', 'modern'],
    ],
    effect: { pengantin: 15, tamu: 6 },
    hint: 'Gaya visual seragam yang bersih dan kekinian.',
  },
  {
    id: 'c_golden_hour',
    name: 'Golden Hour',
    needs: [
      ['dekor', 'outdoor'],
      ['hiburan', 'akustik'],
    ],
    effect: { pengantin: 10, tamu: 10 },
    hint: 'Ruang terbuka bertemu alunan senja.',
  },
  {
    id: 'c_lapis_legit',
    name: 'Lapis Legit',
    needs: [
      ['katering', 'adat'],
      ['hiburan', 'adat'],
    ],
    effect: { keluarga: 16, tamu: 8 },
    hint: 'Sajian khas daerah ditemani iringan pusaka.',
  },
  {
    id: 'c_ballroom_sultan',
    name: 'Ballroom Sultan',
    needs: [
      ['katering', 'mewah'],
      ['hiburan', 'mewah'],
    ],
    effect: { pengantin: 14, keluarga: 12, tamu: 10 },
    hint: 'Skala jamuan penuh dan hiburan kelas atas.',
  },
  {
    id: 'c_hangat_sekampung',
    name: 'Hangat Sekampung',
    needs: [
      ['katering', 'akrab'],
      ['hiburan', 'dangdut'],
    ],
    effect: { tamu: 18, keluarga: 6 },
    hint: 'Suasana merakyat yang bikin semua ikut goyang.',
  },
  {
    id: 'c_lesehan_gubukan',
    name: 'Lesehan Gubukan',
    needs: [
      ['katering', 'gubukan'],
      ['dekor', 'akrab'],
    ],
    effect: { tamu: 14, keluarga: 8 },
    hint: 'Titik cicip tersebar di area yang santai.',
  },
  {
    id: 'c_akad_syahdu',
    name: 'Akad Syahdu',
    needs: [
      ['mua', 'indoor'],
      ['hiburan', 'akustik'],
    ],
    effect: { pengantin: 10, keluarga: 10 },
    hint: 'Riasan tenang di ruang teduh dengan petikan lembut.',
  },
  {
    id: 'c_irits',
    name: 'Hemat Pangkal Ribut',
    needs: [
      ['katering', 'hemat'],
      ['dekor', 'hemat'],
    ],
    effect: { pengantin: -14, keluarga: -14, tamu: -10 },
    isTrap: true,
    hint: 'Terlalu irit di dua lini utama bisa memicu protes.',
  },
  {
    id: 'c_bentrok1',
    name: 'Geger Selera',
    needs: [
      ['dekor', 'adat'],
      ['hiburan', 'dangdut'],
    ],
    effect: { pengantin: -12, keluarga: -16 },
    isTrap: true,
    hint: 'Kontras tajam antara panggung sakral dan joget.',
  },
  {
    id: 'c_bentrok2',
    name: 'Kaku Banget',
    needs: [
      ['mua', 'mewah'],
      ['katering', 'hemat'],
    ],
    effect: { keluarga: -10, tamu: -14 },
    isTrap: true,
    hint: 'Tampilan glamor tapi jamuan terasa tanggung.',
  },
];

export const EVENTS: GameEvent[] = [
  {
    id: 'ev_hujan',
    title: 'Hujan deras pas akad',
    trigger: ['outdoor', 'hemat'],
    chance: 0.45,
    choices: [
      { label: 'Biarin basah dikit', cost: 0, effect: { pengantin: -14, tamu: -12 } },
      { label: 'Sewa tenda darurat', cost: 20, effect: { pengantin: 6, tamu: 8 } },
    ],
  },
  {
    id: 'ev_bungkus',
    title: 'Tamu bungkus rendang',
    trigger: ['prasmanan', 'gubukan', 'hemat'],
    chance: 0.4,
    choices: [
      { label: 'Tutup gubukan lebih cepat', cost: 0, effect: { tamu: -16, keluarga: -6 } },
      { label: 'Tambah porsi cadangan', cost: 18, effect: { tamu: 12, keluarga: 6 } },
    ],
  },
  {
    id: 'ev_amplop',
    title: 'Amplop kosong & papan salah nama',
    trigger: ['adat', 'modern', 'mewah'],
    chance: 0.3,
    choices: [
      { label: 'Biarin jalan terus', cost: 0, effect: { keluarga: -14, pengantin: -8 } },
      { label: 'Cetak ulang papan kilat', cost: 12, effect: { keluarga: 10, pengantin: 8 } },
    ],
  },
  {
    id: 'ev_antrean',
    title: 'Antrean foto mengular 45 menit',
    trigger: ['modern', 'mewah', 'akrab'],
    chance: 0.35,
    choices: [
      { label: 'Percepat sesi salaman', cost: 0, effect: { pengantin: -10, tamu: -8 } },
      { label: 'Bagi souvenir di antrean', cost: 9, effect: { tamu: 11, keluarga: 4 } },
    ],
  },
  {
    id: 'ev_om_lagu',
    title: 'Om nyumbang 5 lagu',
    trigger: ['dangdut', 'akrab', 'adat'],
    chance: 0.35,
    choices: [
      { label: 'Tolak tegas di mic', cost: 0, effect: { keluarga: -18, tamu: -4 } },
      { label: 'Kasih slot khusus + MC meredam', cost: 8, effect: { keluarga: 8, tamu: 5 } },
    ],
  },
  {
    id: 'ev_mertua',
    title: 'Mertua minta ganti warna H-1',
    trigger: ['adat', 'mewah', 'indoor'],
    chance: 0.3,
    choices: [
      { label: 'Tolak halus pakai alasan vendor', cost: 0, effect: { keluarga: -16, pengantin: 4 } },
      { label: 'Tambal kain & pita darurat', cost: 14, effect: { keluarga: 12, pengantin: 6 } },
    ],
  },
  {
    id: 'ev_membludak',
    title: 'Undangan 300, datang 700',
    trigger: ['dangdut', 'hemat', 'akrab', 'prasmanan'],
    chance: 0.32,
    choices: [
      { label: 'Biarkan berdiri di belakang', cost: 0, effect: { tamu: -15, keluarga: -8 } },
      { label: 'Buka kursi lipat + snack box', cost: 15, effect: { tamu: 10, keluarga: 7 } },
    ],
  },
  {
    id: 'ev_sound',
    title: 'Sound feedback pas sambutan',
    trigger: ['akustik', 'dangdut', 'indoor', 'modern'],
    chance: 0.28,
    choices: [
      { label: 'Lanjut seadanya', cost: 0, effect: { pengantin: -8, tamu: -10 } },
      { label: 'Panggil teknisi cadangan', cost: 10, effect: { pengantin: 7, tamu: 8 } },
    ],
  },
];