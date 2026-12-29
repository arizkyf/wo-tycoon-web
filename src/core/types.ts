export type Slot = 'katering' | 'dekor' | 'mua' | 'hiburan';
export type ZonePos = 'depan' | 'tengah' | 'belakang';
export type Tag =
  | 'adat'
  | 'modern'
  | 'outdoor'
  | 'indoor'
  | 'prasmanan'
  | 'gubukan'
  | 'mewah'
  | 'hemat'
  | 'akustik'
  | 'dangdut'
  | 'akrab';

export interface UpgradeLevels {
  kru: number;   // 0..3 (mengurangi biaya ekstra event)
  booth: number; // 0..3 (menambah bonus kualitas dasar)
}

export interface Score {
  pengantin: number;
  keluarga: number;
  tamu: number;
}

export interface Vendor {
  id: string;
  name: string;
  slot: Slot;
  cost: number;
  quality: number;
  tags: Tag[];
}

export interface Client {
  id: string;
  name: string;
  budget: number;
  guests: number;
  taste: Tag;
  chaos: number; // 1..5
  rainRisk: number; // 0..1
}

export interface Combo {
  id: string;
  name: string;
  needs: [Slot, Tag][];
  effect: Partial<Score>;
  isTrap?: boolean;
  hint: string;
}

export interface EventChoice {
  label: string;
  cost: number;
  effect: Partial<Score>;
}

export interface GameEvent {
  id: string;
  title: string;
  trigger: Tag[];
  chance: number; // 0..1
  choices: EventChoice[];
}

export interface LayoutConfig {
  katering: ZonePos;
  pelaminan: ZonePos;
  pintu_masuk: ZonePos;
}

export interface ScoreBreakdown {
  baseQuality: number;
  taste: number;
  combos: number;
  layout: number;
  events: number;
}

export interface EventOutcome {
  eventId: string;
  title: string;
  choiceIndex: number;
  choiceLabel: string;
  cost: number;
  effect: Partial<Score>;
}

export interface WeekSubmission {
  vendorIds: string[];
  layout: LayoutConfig;
  choices: Record<string, number>;
  prepSeconds?: number;
  weekSeed?: number;
}

export interface WeekResult {
  week: number;
  client: Client;
  netProfit: number;
  score: Score;
  totalScore: number;
  triggeredCombos: Combo[];
  triggeredEvents: string[];
  log: string[];
  baseBudget?: number;
  effectiveBudget?: number;
  repMod?: number;
  payout?: number;
  vendorCost?: number;
  extraCost?: number;
  tasteMatches?: number;
  breakdown?: ScoreBreakdown;
  eventOutcomes?: EventOutcome[];
  bailedOut?: boolean;
  bailoutAmount?: number;
  submission?: WeekSubmission;
}

export interface ComboAlbum {
  discoveredIds: string[];
  updatedAt: string;
}

export interface CampaignState {
  cash: number;
  reputation: number;
  history: WeekResult[];
}