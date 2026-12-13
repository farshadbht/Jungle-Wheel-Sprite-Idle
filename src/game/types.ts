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

export type HudScale = 'tiny' | 'compact' | 'normal' | 'large';

export const HUD_SCALES: { value: HudScale; label: string; desc: string }[] = [
  { value: 'tiny', label: 'Tiny', desc: 'Micro HUD' },
  { value: 'compact', label: 'Compact', desc: 'Small default' },
  { value: 'normal', label: 'Normal', desc: 'Balanced' },
  { value: 'large', label: 'Large', desc: 'Easier taps' },
];

export function getDefaultHudScale(): HudScale {
  return 'compact';
}

export type BladeTier = 1 | 2 | 3 | 4 | 5 | 6;

export interface BladeTierSpec {
  tier: BladeTier;
  name: string;
  shortDesc: string;
  cost: number;
  amberSapCost?: number;
  wheelRadius: number;
  catchRadius: number;
  bayCapacity: number;
  dewdropValue: number;
  flingSpeedBoost: number;
  flingThreshold: number;
}

export const HEARTH_DEW_BONUS_PER_LEVEL = 0.25;
export const BLOOM_DEW_BONUS_PER_BLOOM = 0.3;

export const BLADE_TIERS: Record<BladeTier, BladeTierSpec> = {
  1: {
    tier: 1,
    name: 'Rough Bamboo Paddles',
    shortDesc: 'Baseline scoop · +1 Dewdrop',
    cost: 0,
    amberSapCost: 0,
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
    cost: 220,
    amberSapCost: 0,
    wheelRadius: 3.85,
    catchRadius: 4.4,
    bayCapacity: 7,
    dewdropValue: 2,
    flingSpeedBoost: 1.12,
    flingThreshold: 3.55,
  },
  3: {
    tier: 3,
    name: 'Lotus Hydro-Turbine',
    shortDesc: 'Extended leaf tips · +4 Dewdrops & brisk fling',
    cost: 2800,
    amberSapCost: 0,
    wheelRadius: 4.15,
    catchRadius: 4.75,
    bayCapacity: 10,
    dewdropValue: 4,
    flingSpeedBoost: 1.3,
    flingThreshold: 3.3,
  },
  4: {
    tier: 4,
    name: 'Carved Basalt Pelton Wheel',
    shortDesc: 'Heavy stone cups · +10 Dewdrops',
    cost: 38000,
    amberSapCost: 65,
    wheelRadius: 4.35,
    catchRadius: 5.0,
    bayCapacity: 14,
    dewdropValue: 10,
    flingSpeedBoost: 1.48,
    flingThreshold: 3.1,
  },
  5: {
    tier: 5,
    name: 'Bioluminescent Mycelium Rotor',
    shortDesc: 'Spore-lit fins · +28 Dewdrops & deep reach',
    cost: 620000,
    amberSapCost: 420,
    wheelRadius: 4.55,
    catchRadius: 5.25,
    bayCapacity: 18,
    dewdropValue: 28,
    flingSpeedBoost: 1.68,
    flingThreshold: 2.9,
  },
  6: {
    tier: 6,
    name: 'Ancient Canopy Astrolabe Wheel',
    shortDesc: 'Celestial brass rings · +80 Dewdrops & turbo fling',
    cost: 12500000,
    amberSapCost: 2400,
    wheelRadius: 4.75,
    catchRadius: 5.5,
    bayCapacity: 24,
    dewdropValue: 80,
    flingSpeedBoost: 1.9,
    flingThreshold: 2.7,
  },
};

export type SanctuaryUpgradeKey = 'arrival' | 'path' | 'sluice' | 'hearth';

export interface SanctuaryUpgradeSpec {
  key: SanctuaryUpgradeKey;
  name: string;
  effectLabel: string;
  maxLevel: number;
  costs: number[];
  amberSapCosts?: number[];
}

function buildTieredExponentialCosts(
  baseCost: number,
  earlyExp: number,
  midExp: number,
  lateExp: number,
  midPivot: number,
  latePivot: number,
  maxLevel: number
): number[] {
  const costs: number[] = [];
  let current = baseCost;
  for (let lvl = 0; lvl < maxLevel; lvl++) {
    if (lvl > 0) {
      const mult =
        lvl < midPivot ? earlyExp : lvl < latePivot ? midExp : lateExp;
      current *= mult;
    }
    costs.push(Math.ceil(current));
  }
  return costs;
}

function buildAmberSapCosts(
  startLevel: number,
  startCost: number,
  exp: number,
  maxLevel: number
): number[] {
  const costs: number[] = [];
  let current = startCost;
  for (let lvl = 0; lvl < maxLevel; lvl++) {
    if (lvl < startLevel) {
      costs.push(0);
    } else {
      if (lvl > startLevel) {
        current *= exp;
      }
      costs.push(Math.round(current));
    }
  }
  return costs;
}

export const SANCTUARY_UPGRADES: Record<SanctuaryUpgradeKey, SanctuaryUpgradeSpec> = {
  arrival: {
    key: 'arrival',
    name: 'Canoe & Trail Waves',
    effectLabel: 'Steadier trail groups into river canoes',
    maxLevel: 12,
    costs: buildTieredExponentialCosts(28, 1.55, 2.05, 2.55, 4, 7, 12),
    amberSapCosts: buildAmberSapCosts(6, 12, 1.75, 12),
  },
  path: {
    key: 'path',
    name: 'Lanterns & Path Stones',
    effectLabel: '+20% sprite walk speed & lit path',
    maxLevel: 15,
    costs: buildTieredExponentialCosts(45, 1.54, 2.1, 2.6, 4, 7, 15),
    amberSapCosts: buildAmberSapCosts(6, 12, 1.72, 15),
  },
  sluice: {
    key: 'sluice',
    name: 'Sluice Channel Tuning',
    effectLabel: 'Less water drag & faster Auto-Stream',
    maxLevel: 15,
    costs: buildTieredExponentialCosts(65, 1.56, 2.15, 2.65, 4, 7, 15),
    amberSapCosts: buildAmberSapCosts(6, 14, 1.74, 15),
  },
  hearth: {
    key: 'hearth',
    name: 'Cabin Hearth Expansion',
    effectLabel: '+25% Dewdrop yield & cozy veranda',
    maxLevel: 15,
    costs: buildTieredExponentialCosts(110, 1.58, 2.2, 2.75, 4, 7, 15),
    amberSapCosts: buildAmberSapCosts(6, 16, 1.76, 15),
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
  // Lv 7: Twin canoes (2x10) + trail (7) every 5.7s (~284/min)
  { intervalSec: 5.7, trailOnlyCount: 27, canoeBatch: 10, trailBatch: 7, isTwin: true, avgSpritesPerWave: 27.0 },
  // Lv 8: Twin canoes (2x11) + trail (8) every 5.4s (~333/min)
  { intervalSec: 5.4, trailOnlyCount: 30, canoeBatch: 11, trailBatch: 8, isTwin: true, avgSpritesPerWave: 30.0 },
  // Lv 9: Twin canoes (2x12) + trail (9) every 5.1s (~388/min)
  { intervalSec: 5.1, trailOnlyCount: 33, canoeBatch: 12, trailBatch: 9, isTwin: true, avgSpritesPerWave: 33.0 },
  // Lv 10: Twin canoes (2x13) + trail (10) every 4.8s (~450/min)
  { intervalSec: 4.8, trailOnlyCount: 36, canoeBatch: 13, trailBatch: 10, isTwin: true, avgSpritesPerWave: 36.0 },
  // Lv 11: Twin canoes (2x15) + trail (10) every 4.5s (~533/min)
  { intervalSec: 4.5, trailOnlyCount: 40, canoeBatch: 15, trailBatch: 10, isTwin: true, avgSpritesPerWave: 40.0 },
  // Lv 12: Twin canoes (2x16) + trail (12) every 4.2s (~629/min)
  { intervalSec: 4.2, trailOnlyCount: 44, canoeBatch: 16, trailBatch: 12, isTwin: true, avgSpritesPerWave: 44.0 },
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
  const safeBlooms = Number.isFinite(sanctuaryBlooms)
    ? Math.max(0, Math.min(25, Math.floor(sanctuaryBlooms)))
    : 0;
  return Math.min(
    Number.MAX_SAFE_INTEGER,
    Math.round(60000 * Math.pow(3.5, safeBlooms))
  );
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
    bonusPct: 0.08,
    target: 100,
    kind: 'admissions',
  },
  {
    id: 'bounce_10',
    name: 'Canopy Bounce ×10',
    description: 'Chain a 10× lotus pad bounce combo',
    bonusPct: 0.1,
    target: 10,
    kind: 'combo',
  },
  {
    id: 'turbine_3',
    name: 'Lotus Hydro-Turbine',
    description: 'Upgrade the waterwheel to Tier 3 blades',
    bonusPct: 0.1,
    target: 3,
    kind: 'blade',
  },
  {
    id: 'bloom_1',
    name: 'First Sanctuary Bloom',
    description: 'Complete your first Sanctuary Bloom prestige',
    bonusPct: 0.12,
    target: 1,
    kind: 'bloom',
  },
  {
    id: 'hearth_max',
    name: 'Cozy Hearth Master',
    description: 'Max out Cabin Hearth Expansion (Lv 5)',
    bonusPct: 0.1,
    target: 5,
    kind: 'hearth',
  },
  {
    id: 'admit_1500',
    name: 'Lantern Keeper',
    description: 'Admit 1,500 lifetime forest sprites',
    bonusPct: 0.15,
    target: 1500,
    kind: 'admissions',
  },
  {
    id: 'admit_10000',
    name: '10,000 Total Sprites',
    description: 'Admit 10,000 lifetime forest sprites',
    bonusPct: 0.22,
    target: 10000,
    kind: 'admissions',
  },
  {
    id: 'combo_35',
    name: 'Canopy Resonance ×35',
    description: 'Chain a 35× lotus pad bounce combo',
    bonusPct: 0.18,
    target: 35,
    kind: 'combo',
  },
  {
    id: 'astrolabe_6',
    name: 'Canopy Astrolabe Wheel',
    description: 'Upgrade the waterwheel to Tier 6 blades',
    bonusPct: 0.25,
    target: 6,
    kind: 'blade',
  },
  {
    id: 'bloom_3',
    name: 'Triple Sanctuary Bloom',
    description: 'Complete 3 Sanctuary Bloom prestiges',
    bonusPct: 0.2,
    target: 3,
    kind: 'bloom',
  },
  {
    id: 'bloom_6',
    name: 'Eternal Grove Bloom',
    description: 'Complete 6 Sanctuary Bloom prestiges',
    bonusPct: 0.3,
    target: 6,
    kind: 'bloom',
  },
  {
    id: 'admit_50000',
    name: 'Ancient Clearing Elder',
    description: 'Admit 50,000 lifetime forest sprites',
    bonusPct: 0.25,
    target: 50000,
    kind: 'admissions',
  },
  {
    id: 'admit_250000',
    name: 'Mythic Canopy Sovereign',
    description: 'Admit 250,000 lifetime forest sprites',
    bonusPct: 0.35,
    target: 250000,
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
  variant: 'dewdrop' | 'bounce' | 'wave' | 'bloom' | 'amber';
  createdAt: number;
}

export interface WorldPopupEvent {
  text: string;
  subtext?: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  variant: 'dewdrop' | 'bounce' | 'wave' | 'bloom' | 'amber';
}

export type BloomSkillKey =
  | 'twinWheel'
  | 'lilyNetwork'
  | 'acornMagnet'
  | 'overdriveFlywheel'
  | 'resonantChimes'
  | 'otterHerders'
  | 'everflowLatch'
  | 'sanctuaryRelic';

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
  resonantChimes: {
    key: 'resonantChimes',
    name: 'Resonant Canopy Chimes',
    cost: 2,
    effectShort: '2× Bounce Dew scaling & +1.5s combo',
    detail: 'Doubles Canopy Bounce combo Dewdrop scaling and extends combo decay timer by +1.5s.',
    branch: 'Canopy Network',
  },
  otterHerders: {
    key: 'otterHerders',
    name: 'River Otter Herders',
    cost: 3,
    effectShort: '35% of returning sprites re-bounce',
    detail: 'River otters automatically redirect 35% of returning sprites directly back onto the nearest Lotus Bounce Pad.',
    branch: 'Scout Guidance',
  },
  everflowLatch: {
    key: 'everflowLatch',
    name: 'Everflow Sluice Latch',
    cost: 3,
    effectShort: 'Keep Auto-Stream on Bloom & +25% RPM',
    detail: 'Keeps Auto-Stream permanently unlocked across Sanctuary Bloom prestige resets and boosts passive Auto-Stream RPM by +25%.',
    branch: 'Stream Flow',
  },
  sanctuaryRelic: {
    key: 'sanctuaryRelic',
    name: 'Sanctuary Heart Relic',
    cost: 5,
    effectShort: '2.25× all Dewdrops & +1 start Blade Tier',
    detail: 'Multiplies all Dewdrop gains by 2.25× and grants +1 starting Blade Tier after prestige.',
    branch: 'Flywheel Core',
  },
};

export interface BloomSkillsState {
  twinWheel: boolean;
  lilyNetwork: boolean;
  acornMagnet: boolean;
  overdriveFlywheel: boolean;
  resonantChimes: boolean;
  otterHerders: boolean;
  everflowLatch: boolean;
  sanctuaryRelic: boolean;
}

export type RestorationKey =
  | 'stoneBridge'
  | 'mossShrine'
  | 'redwoodLookout'
  | 'beaverDam';

export const RESTORATION_STAGE_NAMES = [
  'Overgrown Ruin',
  'Cleared Foundation',
  'Timber & Stone Frame',
  'Restored Landmark',
] as const;

export interface RestorationSpec {
  key: RestorationKey;
  name: string;
  effectLabel: string;
  detail: string;
  maxStage: 3;
  stageNames: readonly [string, string, string, string];
  dewdropCosts: readonly [number, number, number];
  amberSapCosts: readonly [number, number, number];
}

export const RESTORATIONS: Record<RestorationKey, RestorationSpec> = {
  stoneBridge: {
    key: 'stoneBridge',
    name: 'Stone River Bridge',
    effectLabel: '+15% walk & canoe speed per stage',
    detail: 'Rebuilds the downstream mossy arch bridge, speeding sprite footsteps and river canoe arrivals.',
    maxStage: 3,
    stageNames: RESTORATION_STAGE_NAMES,
    dewdropCosts: [2200, 32000, 380000],
    amberSapCosts: [14, 80, 360],
  },
  mossShrine: {
    key: 'mossShrine',
    name: 'Moss Spirit Shrine',
    effectLabel: '+12% event freq & +20% duration per stage',
    detail: 'Restores the north-east clearing shrine, calling Clearing Events more often and extending their glow.',
    maxStage: 3,
    stageNames: RESTORATION_STAGE_NAMES,
    dewdropCosts: [3400, 52000, 620000],
    amberSapCosts: [20, 115, 520],
  },
  redwoodLookout: {
    key: 'redwoodLookout',
    name: 'Redwood Lookout',
    effectLabel: '+15% surprise spawns & +25% tap reward',
    detail: 'Raises a western timber watchtower that spots more Golden Lotuses & Mossy Logs and boosts tap rewards.',
    maxStage: 3,
    stageNames: RESTORATION_STAGE_NAMES,
    dewdropCosts: [5200, 84000, 980000],
    amberSapCosts: [28, 165, 760],
  },
  beaverDam: {
    key: 'beaverDam',
    name: 'Upstream Beaver Dam',
    effectLabel: '+20% Auto-Stream torque & +15% Amber Sap',
    detail: 'Reinforces the upstream timber weir to drive stronger passive wheel torque and richer Amber Sap.',
    maxStage: 3,
    stageNames: RESTORATION_STAGE_NAMES,
    dewdropCosts: [7500, 125000, 1550000],
    amberSapCosts: [40, 240, 1100],
  },
};

export interface GameMetrics {
  spritesAdmitted: number;
  totalAdmissions: number;
  dewdrops: number;
  totalDewdropsEarned: number;
  amberSap: number;
  totalAmberSapEarned: number;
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
  restorations: Record<RestorationKey, number>;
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
