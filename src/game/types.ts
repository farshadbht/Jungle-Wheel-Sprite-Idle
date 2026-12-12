export const AUTO_STREAM_UNLOCK_COST = 18;

export type GameSpeed = 1 | 2 | 3;

export const GAME_SPEEDS: GameSpeed[] = [1, 2, 3];

export type DensityPreset = 'performance' | 'balanced' | 'ultra';

export const DENSITY_CAPS: Record<
  DensityPreset,
  { label: string; cap: number; desc: string }
> = {
  performance: {
    label: 'Performance',
    cap: 400,
    desc: 'Max 400 sprites',
  },
  balanced: {
    label: 'Balanced',
    cap: 800,
    desc: 'Max 800 sprites',
  },
  ultra: {
    label: 'Ultra',
    cap: 1500,
    desc: 'Max 1,500 sprites',
  },
};

export function getDefaultDensityPreset(): DensityPreset {
  if (typeof window === 'undefined') return 'balanced';
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchViewport =
    ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
    window.innerWidth <= 1024;
  return coarsePointer || touchViewport ? 'performance' : 'balanced';
}

export type BladeTier = 1 | 2 | 3;

export interface BladeTierSpec {
  tier: BladeTier;
  name: string;
  shortDesc: string;
  cost: number;
  wheelRadius: number;
  catchRadius: number;
  bayCapacity: number;
  dewdropValue: number;
  flingSpeedBoost: number;
  flingThreshold: number;
}

export const BLADE_TIERS: Record<BladeTier, BladeTierSpec> = {
  1: {
    tier: 1,
    name: 'Rough Bamboo Paddles',
    shortDesc: 'Baseline scoop · +1 Dewdrop',
    cost: 0,
    wheelRadius: 3.65,
    catchRadius: 4.1,
    bayCapacity: 4,
    dewdropValue: 1,
    flingSpeedBoost: 1.0,
    flingThreshold: 3.65,
  },
  2: {
    tier: 2,
    name: 'Broad Cedar Scoops',
    shortDesc: 'Wide buckets · +2 Dewdrops',
    cost: 175,
    wheelRadius: 3.9,
    catchRadius: 4.45,
    bayCapacity: 7,
    dewdropValue: 2,
    flingSpeedBoost: 1.12,
    flingThreshold: 3.55,
  },
  3: {
    tier: 3,
    name: 'Lotus Hydro-Turbine',
    shortDesc: 'Extended leaf tips · +4 Dewdrops & turbo fling',
    cost: 1050,
    wheelRadius: 4.3,
    catchRadius: 4.9,
    bayCapacity: 10,
    dewdropValue: 4,
    flingSpeedBoost: 1.34,
    flingThreshold: 3.25,
  },
};

export type SanctuaryUpgradeKey = 'arrival' | 'path' | 'sluice' | 'hearth';

export interface SanctuaryUpgradeSpec {
  key: SanctuaryUpgradeKey;
  name: string;
  effectLabel: string;
  maxLevel: number;
  costs: number[];
}

function buildExponentialCosts(
  baseCost: number,
  exponent: number,
  levels: number
): number[] {
  return Array.from({ length: levels }, (_, lvl) =>
    Math.ceil(baseCost * Math.pow(exponent, lvl))
  );
}

export const SANCTUARY_UPGRADES: Record<SanctuaryUpgradeKey, SanctuaryUpgradeSpec> = {
  arrival: {
    key: 'arrival',
    name: 'Canoe & Trail Waves',
    effectLabel: 'Steadier trail groups into river canoes',
    maxLevel: 6,
    costs: buildExponentialCosts(24, 1.68, 6),
  },
  path: {
    key: 'path',
    name: 'Lanterns & Path Stones',
    effectLabel: '+20% sprite walk speed & lit path',
    maxLevel: 5,
    costs: buildExponentialCosts(38, 1.62, 5),
  },
  sluice: {
    key: 'sluice',
    name: 'Sluice Channel Tuning',
    effectLabel: 'Less water drag & faster Auto-Stream',
    maxLevel: 5,
    costs: buildExponentialCosts(56, 1.65, 5),
  },
  hearth: {
    key: 'hearth',
    name: 'Cabin Hearth Expansion',
    effectLabel: '+35% Dewdrop yield & cozy veranda',
    maxLevel: 5,
    costs: buildExponentialCosts(88, 1.72, 5),
  },
};

export interface ArrivalWaveSpec {
  intervalSec: number;
  trailOnlyCount: number;
  canoeBatch: number;
  trailBatch: number;
  isTwin: boolean;
  avgSpritesPerWave: number;
}

const ARRIVAL_WAVE_SPECS: ArrivalWaveSpec[] = [
  // Lv 0: 1 sprite every 7.5s (~8/min)
  { intervalSec: 7.5, trailOnlyCount: 1, canoeBatch: 0, trailBatch: 0, isTwin: false, avgSpritesPerWave: 1.0 },
  // Lv 1: 2 sprites every 7.2s (~17/min, +9/min)
  { intervalSec: 7.2, trailOnlyCount: 2, canoeBatch: 0, trailBatch: 0, isTwin: false, avgSpritesPerWave: 2.0 },
  // Lv 2: 3 sprites every 6.8s (~26/min, +9/min)
  { intervalSec: 6.8, trailOnlyCount: 3, canoeBatch: 0, trailBatch: 0, isTwin: false, avgSpritesPerWave: 3.0 },
  // Lv 3: 4 sprites every 6.6s (~36/min, +10/min)
  { intervalSec: 6.6, trailOnlyCount: 4, canoeBatch: 0, trailBatch: 0, isTwin: false, avgSpritesPerWave: 4.0 },
  // Lv 4: Small canoe (4+3=7) alternating with trail (5) every 6.8s (~53/min)
  { intervalSec: 6.8, trailOnlyCount: 5, canoeBatch: 4, trailBatch: 3, isTwin: false, avgSpritesPerWave: 6.0 },
  // Lv 5: River canoe (7) + trail (4) every 6.5s (~102/min)
  { intervalSec: 6.5, trailOnlyCount: 11, canoeBatch: 7, trailBatch: 4, isTwin: false, avgSpritesPerWave: 11.0 },
  // Lv 6: Twin canoes (2x9) + trail (6) every 6.0s (~240/min)
  { intervalSec: 6.0, trailOnlyCount: 24, canoeBatch: 9, trailBatch: 6, isTwin: true, avgSpritesPerWave: 24.0 },
];

export function getArrivalWaveSpec(arrivalLevel: number): ArrivalWaveSpec {
  const idx = Math.max(0, Math.min(ARRIVAL_WAVE_SPECS.length - 1, Math.floor(arrivalLevel)));
  return ARRIVAL_WAVE_SPECS[idx];
}

export function getArrivalRatePerMin(
  arrivalLevel: number,
  canoeSurgeActive = false
): number {
  const spec = getArrivalWaveSpec(arrivalLevel);
  const effInterval = canoeSurgeActive ? spec.intervalSec * 0.55 : spec.intervalSec;
  return Math.round((spec.avgSpritesPerWave * 60) / effInterval);
}

export function getBloomMilestoneForCount(sanctuaryBlooms: number): number {
  return Math.round(3250 * Math.pow(1.92, sanctuaryBlooms));
}

export interface SanctuaryLevels {
  arrival: number;
  path: number;
  sluice: number;
  hearth: number;
}

export type SpriteVariant = 'leaf' | 'acorn' | 'sprout';

export interface SpriteVariantSpec {
  id: SpriteVariant;
  name: string;
  spawnShare: string;
  trait: string;
  rewardNote: string;
}

export const SPRITE_VARIANTS: SpriteVariantSpec[] = [
  {
    id: 'leaf',
    name: 'Leaf-Hat Sprite',
    spawnShare: '70%',
    trait: 'Balanced speed & wheel grip',
    rewardNote: '1× Dewdrops',
  },
  {
    id: 'acorn',
    name: 'Chubby Acorn',
    spawnShare: '20%',
    trait: 'Heavy · resists flinging until high RPM',
    rewardNote: '3× Cabin Dewdrops',
  },
  {
    id: 'sprout',
    name: 'Firefly Sprout',
    spawnShare: '10%',
    trait: 'Nimble · launches early & soars high',
    rewardNote: '2× Canopy Bounce',
  },
];

export type ClearingEventId = 'monsoon' | 'sunbeam' | 'twilight';

export interface ClearingEventSpec {
  id: ClearingEventId;
  name: string;
  effectShort: string;
  durationSec: number;
}

export const CLEARING_EVENTS: Record<ClearingEventId, ClearingEventSpec> = {
  monsoon: {
    id: 'monsoon',
    name: 'Monsoon Surge',
    effectShort: 'Faster stream spin & rapid river canoes',
    durationSec: 20,
  },
  sunbeam: {
    id: 'sunbeam',
    name: 'Golden Sunbeam',
    effectShort: '2× Canopy Bounce Dewdrops & extra Sprouts',
    durationSec: 20,
  },
  twilight: {
    id: 'twilight',
    name: 'Twilight Firefly Rush',
    effectShort: 'Lantern trail crowd & 1.75× cabin Dewdrops',
    durationSec: 20,
  },
};

export interface ActiveClearingEvent {
  id: ClearingEventId;
  name: string;
  effectShort: string;
  remainingSec: number;
  durationSec: number;
}

export interface MilestoneSpec {
  id: string;
  name: string;
  description: string;
  bonusPct: number;
  target: number;
  kind: 'admissions' | 'combo' | 'blade' | 'bloom' | 'hearth';
}

export const MILESTONES: MilestoneSpec[] = [
  {
    id: 'admit_100',
    name: 'First 100 Admitted',
    description: 'Welcome 100 forest sprites into the cabin',
    bonusPct: 0.1,
    target: 100,
    kind: 'admissions',
  },
  {
    id: 'bounce_10',
    name: 'Canopy Bounce ×10',
    description: 'Chain a 10× lotus pad bounce combo',
    bonusPct: 0.15,
    target: 10,
    kind: 'combo',
  },
  {
    id: 'turbine_3',
    name: 'Lotus Hydro-Turbine',
    description: 'Upgrade the waterwheel to Tier 3 blades',
    bonusPct: 0.15,
    target: 3,
    kind: 'blade',
  },
  {
    id: 'bloom_1',
    name: 'First Sanctuary Bloom',
    description: 'Complete your first Sanctuary Bloom prestige',
    bonusPct: 0.2,
    target: 1,
    kind: 'bloom',
  },
  {
    id: 'hearth_max',
    name: 'Cozy Hearth Master',
    description: 'Max out Cabin Hearth Expansion (Lv 5)',
    bonusPct: 0.15,
    target: 5,
    kind: 'hearth',
  },
  {
    id: 'admit_1500',
    name: 'Lantern Keeper',
    description: 'Admit 1,500 lifetime forest sprites',
    bonusPct: 0.25,
    target: 1500,
    kind: 'admissions',
  },
  {
    id: 'admit_10000',
    name: '10,000 Total Sprites',
    description: 'Admit 10,000 lifetime forest sprites',
    bonusPct: 0.5,
    target: 10000,
    kind: 'admissions',
  },
];

export interface OfflineEarnings {
  elapsedSec: number;
  dewdrops: number;
}

export interface FloatingPopup {
  id: number;
  text: string;
  subtext?: string;
  screenX: number;
  screenY: number;
  variant: 'dewdrop' | 'bounce' | 'wave' | 'bloom';
  createdAt: number;
}

export interface WorldPopupEvent {
  text: string;
  subtext?: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  variant: 'dewdrop' | 'bounce' | 'wave' | 'bloom';
}

export type BloomSkillKey =
  | 'twinWheel'
  | 'lilyNetwork'
  | 'acornMagnet'
  | 'overdriveFlywheel';

export interface BloomSkillSpec {
  key: BloomSkillKey;
  name: string;
  cost: number;
  effectShort: string;
  detail: string;
  branch: string;
}

export const BLOOM_SKILLS: Record<BloomSkillKey, BloomSkillSpec> = {
  twinWheel: {
    key: 'twinWheel',
    name: 'Twin Creek Side-Wheel',
    cost: 1,
    effectShort: 'Upstream wheel funnels overflow to sluice',
    detail: 'Builds a secondary paddle-wheel & bamboo flume upstream that bypasses dock crowds.',
    branch: 'Stream Flow',
  },
  lilyNetwork: {
    key: 'lilyNetwork',
    name: 'Spring-Loaded Lily Network',
    cost: 1,
    effectShort: '+3 high-tension pads & wider ricochets',
    detail: 'Adds 3 outer lotus pads, expands chain radius, and adds +2 Canopy Bounce ricochets.',
    branch: 'Canopy Network',
  },
  acornMagnet: {
    key: 'acornMagnet',
    name: 'Golden Acorn Magnet',
    cost: 2,
    effectShort: 'Pulls 3× Acorns into paddle centers',
    detail: 'Guides high-value Chubby Acorns smoothly into scoops so they rarely miss admission.',
    branch: 'Scout Guidance',
  },
  overdriveFlywheel: {
    key: 'overdriveFlywheel',
    name: 'Overdrive Flywheel',
    cost: 2,
    effectShort: 'Higher max RPM & lower water drag',
    detail: 'Raises top wheel speed by 55% and cuts water friction for massive bounce chains.',
    branch: 'Flywheel Core',
  },
};

export interface BloomSkillsState {
  twinWheel: boolean;
  lilyNetwork: boolean;
  acornMagnet: boolean;
  overdriveFlywheel: boolean;
}

export interface GameMetrics {
  spritesAdmitted: number;
  totalAdmissions: number;
  dewdrops: number;
  totalDewdropsEarned: number;
  rpm: number;
  canopyCombo: number;
  bestBounceCombo: number;
  canopyComboExpiresAt: number;
  isSpinningFast: boolean;
  bladeTier: BladeTier;
  activeWaveLabel: string | null;
  activeEvent: ActiveClearingEvent | null;
  sanctuaryLevels: SanctuaryLevels;
  sanctuaryBlooms: number;
  availableBlooms: number;
  bloomSkills: BloomSkillsState;
  bloomMilestone: number;
  bloomsToGain: number;
  dewdropMultiplier: number;
  unlockedMilestones: string[];
  milestoneBonusPct: number;
  activeSpriteCap: number;
  petalFrenzyRemaining: number;
  canoeSurgeRemaining: number;
  overchargeProgress: number;
  autoStreamUnlocked: boolean;
  arrivalRatePerMin: number;
}
