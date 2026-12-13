import {
  BLADE_TIERS,
  BLOOM_DEW_BONUS_PER_BLOOM,
  BladeTier,
  BloomSkillsState,
  DensityPreset,
  GameSpeed,
  HEARTH_DEW_BONUS_PER_LEVEL,
  HudScale,
  MILESTONES,
  OfflineEarnings,
  RestorationKey,
  SANCTUARY_UPGRADES,
  getDefaultDensityPreset,
  getDefaultHudScale,
} from './types';

const STORAGE_KEY = 'willowwheel_clearing_save_v1';
const MAX_OFFLINE_SEC = 8 * 60 * 60; // 8 hours cap

export const DEFAULT_BLOOM_SKILLS: BloomSkillsState = {
  twinWheel: false,
  lilyNetwork: false,
  acornMagnet: false,
  overdriveFlywheel: false,
  resonantChimes: false,
  otterHerders: false,
  everflowLatch: false,
  sanctuaryRelic: false,
};

export const DEFAULT_RESTORATIONS: Record<RestorationKey, number> = {
  stoneBridge: 0,
  mossShrine: 0,
  redwoodLookout: 0,
  beaverDam: 0,
};

export interface SavedGameState {
  version: 1;
  dewdrops: number;
  totalDewdropsEarned: number;
  amberSap: number;
  totalAmberSapEarned: number;
  spritesAdmitted: number;
  totalAdmissions: number;
  sanctuaryBlooms: number;
  availableBlooms: number;
  bloomSkills: BloomSkillsState;
  restorations: Record<RestorationKey, number>;
  bladeTier: BladeTier;
  cabinUpgrades: {
    path: number;
    sluice: number;
    hearth: number;
  };
  arrivalUpgrades: number;
  bestBounceCombo: number;
  unlockedMilestones: string[];
  autoStreamUnlocked: boolean;
  autoSpin: boolean;
  muted: boolean;
  sfxVolume: number;
  densityPreset: DensityPreset;
  hudScale: HudScale;
  showFloatingPopups: boolean;
  gameSpeed: GameSpeed;
  lastSavedTimestamp: number;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

export function loadGameState(): SavedGameState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedGameState>;
    if (!parsed || typeof parsed !== 'object') return null;

    const bladeTier = clampInt(parsed.bladeTier, 1, 6, 1) as BladeTier;

    const cabinRaw = parsed.cabinUpgrades ?? { path: 0, sluice: 0, hearth: 0 };
    const validMilestoneIds = new Set(MILESTONES.map((m) => m.id));
    const unlockedMilestones = Array.isArray(parsed.unlockedMilestones)
      ? parsed.unlockedMilestones.filter(
          (id): id is string => typeof id === 'string' && validMilestoneIds.has(id)
        )
      : [];

    const sanctuaryBlooms = clampInt(parsed.sanctuaryBlooms, 0, 10000, 0);
    const skillsRaw = parsed.bloomSkills;
    const bloomSkills: BloomSkillsState = {
      twinWheel: Boolean(skillsRaw?.twinWheel),
      lilyNetwork: Boolean(skillsRaw?.lilyNetwork),
      acornMagnet: Boolean(skillsRaw?.acornMagnet),
      overdriveFlywheel: Boolean(skillsRaw?.overdriveFlywheel),
      resonantChimes: Boolean(skillsRaw?.resonantChimes),
      otterHerders: Boolean(skillsRaw?.otterHerders),
      everflowLatch: Boolean(skillsRaw?.everflowLatch),
      sanctuaryRelic: Boolean(skillsRaw?.sanctuaryRelic),
    };

    const availableBlooms =
      typeof parsed.availableBlooms === 'number' &&
      Number.isFinite(parsed.availableBlooms)
        ? clampInt(parsed.availableBlooms, 0, 10000, sanctuaryBlooms)
        : sanctuaryBlooms;

    const rawDensity = parsed.densityPreset;
    const densityPreset: DensityPreset =
      rawDensity === 'performance' ||
      rawDensity === 'balanced' ||
      rawDensity === 'ultra'
        ? rawDensity
        : getDefaultDensityPreset();

    const rawHudScale = parsed.hudScale;
    const hudScale: HudScale =
      rawHudScale === 'tiny' ||
      rawHudScale === 'compact' ||
      rawHudScale === 'normal' ||
      rawHudScale === 'large'
        ? rawHudScale
        : getDefaultHudScale();

    const sfxVolume =
      typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
        ? Math.max(0, Math.min(1, parsed.sfxVolume))
        : 0.8;

    const totalAdmissions = clampInt(parsed.totalAdmissions, 0, 1e12, 0);
    const autoStreamUnlocked =
      typeof parsed.autoStreamUnlocked === 'boolean'
        ? parsed.autoStreamUnlocked
        : Boolean(parsed.autoSpin && totalAdmissions >= 12);
    const gameSpeed: GameSpeed =
      parsed.gameSpeed === 2 || parsed.gameSpeed === 3 ? parsed.gameSpeed : 1;

    const restorationsRaw = parsed.restorations;
    const restorations: Record<RestorationKey, number> = {
      stoneBridge: clampInt(restorationsRaw?.stoneBridge, 0, 3, 0),
      mossShrine: clampInt(restorationsRaw?.mossShrine, 0, 3, 0),
      redwoodLookout: clampInt(restorationsRaw?.redwoodLookout, 0, 3, 0),
      beaverDam: clampInt(restorationsRaw?.beaverDam, 0, 3, 0),
    };

    return {
      version: 1,
      dewdrops: clampInt(parsed.dewdrops, 0, 1e15, 0),
      totalDewdropsEarned: clampInt(parsed.totalDewdropsEarned, 0, 1e15, 0),
      amberSap: clampInt(parsed.amberSap, 0, 1e12, 0),
      totalAmberSapEarned: clampInt(parsed.totalAmberSapEarned, 0, 1e12, 0),
      spritesAdmitted: clampInt(parsed.spritesAdmitted, 0, 1e12, 0),
      totalAdmissions,
      sanctuaryBlooms,
      availableBlooms,
      bloomSkills,
      restorations,
      bladeTier,
      cabinUpgrades: {
        path: clampInt(cabinRaw.path, 0, SANCTUARY_UPGRADES.path.maxLevel, 0),
        sluice: clampInt(cabinRaw.sluice, 0, SANCTUARY_UPGRADES.sluice.maxLevel, 0),
        hearth: clampInt(cabinRaw.hearth, 0, SANCTUARY_UPGRADES.hearth.maxLevel, 0),
      },
      arrivalUpgrades: clampInt(
        parsed.arrivalUpgrades,
        0,
        SANCTUARY_UPGRADES.arrival.maxLevel,
        0
      ),
      bestBounceCombo: clampInt(parsed.bestBounceCombo, 0, 100000, 0),
      unlockedMilestones: Array.from(new Set(unlockedMilestones)),
      autoStreamUnlocked,
      autoSpin:
        autoStreamUnlocked && typeof parsed.autoSpin === 'boolean'
          ? parsed.autoSpin
          : false,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      sfxVolume,
      densityPreset,
      hudScale,
      showFloatingPopups:
        typeof parsed.showFloatingPopups === 'boolean'
          ? parsed.showFloatingPopups
          : true,
      gameSpeed,
      lastSavedTimestamp:
        typeof parsed.lastSavedTimestamp === 'number' &&
        Number.isFinite(parsed.lastSavedTimestamp)
          ? parsed.lastSavedTimestamp
          : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveGameState(state: SavedGameState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function clearGameState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function computeMilestoneBonusPct(unlockedIds: string[]): number {
  let sum = 0;
  for (const m of MILESTONES) {
    if (unlockedIds.includes(m.id)) {
      sum += m.bonusPct;
    }
  }
  return sum;
}

export function computeOfflineEarnings(
  saved: SavedGameState,
  nowMs = Date.now()
): OfflineEarnings | null {
  if (!saved.autoStreamUnlocked || !saved.autoSpin) return null;
  const rawElapsedSec = Math.floor((nowMs - saved.lastSavedTimestamp) / 1000);
  if (rawElapsedSec <= 60) return null;

  const cappedSec = Math.min(rawElapsedSec, MAX_OFFLINE_SEC);
  const bladeSpec = BLADE_TIERS[saved.bladeTier];

  const overdriveAutoMult = saved.bloomSkills?.overdriveFlywheel ? 1.35 : 1.0;
  const everflowAutoMult = saved.bloomSkills?.everflowLatch ? 1.25 : 1.0;
  const beaverDamTorqueMult = 1 + (saved.restorations?.beaverDam ?? 0) * 0.2;
  const twinWheelMult = saved.bloomSkills?.twinWheel ? 1.35 : 1.0;
  const acornMult = saved.bloomSkills?.acornMagnet ? 1.15 : 1.0;
  const relicMult = saved.bloomSkills?.sanctuaryRelic ? 2.25 : 1.0;
  const autoOmega =
    (1.35 + saved.cabinUpgrades.sluice * 0.24) *
    overdriveAutoMult *
    everflowAutoMult *
    beaverDamTorqueMult;
  const arrivalBoost = 1 + saved.arrivalUpgrades * 0.2;
  const admissionsPerSec =
    (0.18 + saved.bladeTier * 0.08) *
    (autoOmega / 1.35) *
    arrivalBoost *
    twinWheelMult;

  const hearthMult = 1 + saved.cabinUpgrades.hearth * HEARTH_DEW_BONUS_PER_LEVEL;
  const bloomMult = 1 + saved.sanctuaryBlooms * BLOOM_DEW_BONUS_PER_BLOOM;
  const milestoneMult = 1 + computeMilestoneBonusPct(saved.unlockedMilestones);
  const avgDewPerAdmit =
    bladeSpec.dewdropValue *
    1.35 *
    hearthMult *
    bloomMult *
    milestoneMult *
    acornMult *
    relicMult;

  const dewdrops = Math.max(
    1,
    Math.floor(cappedSec * admissionsPerSec * avgDewPerAdmit * 0.65)
  );

  return {
    elapsedSec: cappedSec,
    dewdrops,
  };
}

export function formatDurationShort(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}
