import * as THREE from 'three';
import {
  PALETTE,
  createContactShadowTexture,
  createToonMaterial,
} from './palette';
import { EnvironmentContext } from './sceneEnvironment';
import {
  WHEEL_PADDLE_COUNT,
  WaterwheelContext,
} from './waterwheel';
import {
  AUTO_STREAM_UNLOCK_COST,
  ActiveClearingEvent,
  BLOOM_SKILLS,
  BloomSkillKey,
  BloomSkillsState,
  CLEARING_EVENTS,
  ClearingEventId,
  DENSITY_CAPS,
  DensityPreset,
  MILESTONES,
  SANCTUARY_UPGRADES,
  SanctuaryLevels,
  SanctuaryUpgradeKey,
  SpriteVariant,
  WorldPopupEvent,
  getArrivalRatePerMin,
  getArrivalWaveSpec,
  getBloomMilestoneForCount,
  getDefaultDensityPreset,
} from './types';
import {
  DEFAULT_BLOOM_SKILLS,
  SavedGameState,
  computeMilestoneBonusPct,
} from './persistence';
import { soundEngine } from './audio';

export const MAX_SPRITE_COUNT = 1500;
const LEAF_COUNT = 1050;
const ACORN_COUNT = 300;
const SPROUT_COUNT = 150;

type SpriteState =
  | 'pooled'
  | 'canoe'
  | 'canoe2'
  | 'path'
  | 'queue'
  | 'wheel'
  | 'twinWheel'
  | 'flume'
  | 'sluice'
  | 'flung'
  | 'returning';

interface SpriteAgent {
  variant: SpriteVariant;
  variantIndex: number;
  state: SpriteState;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  phase: number;
  speed: number;
  scale: number;
  pathIndex: number;
  bayOffsetAngle: number;
  wheelRadius: number;
  bouncesLeft: number;
  lastPadIndex: number;
  targetPadIndex: number;
  returnWaypointX: number;
  returnWaypointZ: number;
  canoeOffsetX: number;
  canoeOffsetZ: number;
  pooledHidden: boolean;
}

export interface SpritesEngineContext {
  update: (dt: number, elapsed: number, skipVisualSync?: boolean) => void;
  getActiveEventId: () => ClearingEventId | null;
  isPetalFrenzyActive: () => boolean;
  triggerGoldenLotusTap: (worldX: number, worldY: number, worldZ: number) => void;
  triggerMossyLogTap: (worldX: number, worldY: number, worldZ: number) => void;
  spendDewdrops: (amount: number) => boolean;
  unlockAutoStream: () => boolean;
  setDensityPreset: (preset: DensityPreset) => void;
  upgradeSanctuary: (key: SanctuaryUpgradeKey) => boolean;
  unlockBloomSkill: (key: BloomSkillKey) => boolean;
  bloomSanctuary: () => boolean;
  evaluateMilestones: () => void;
  collectOfflineDewdrops: (amount: number) => void;
  hardReset: () => void;
  getStats: () => {
    spritesAdmitted: number;
    totalAdmissions: number;
    dewdrops: number;
    totalDewdropsEarned: number;
    canopyCombo: number;
    bestBounceCombo: number;
    canopyComboExpiresAt: number;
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
  };
}

const WAYPOINTS: Array<{ x: number; z: number }> = [
  { x: -14.2, z: 7.9 },
  { x: -12.3, z: 6.7 },
  { x: -10.5, z: 5.5 },
  { x: -8.8, z: 4.3 },
  { x: -7.1, z: 3.1 },
  { x: -5.8, z: 1.8 },
  { x: -4.7, z: 0.6 },
];

const LEAF_BODY_COLORS = [0xf2e8cf, 0xcfe1b9, 0xd8e8d2, 0xe8eed4];
const LEAF_CAP_COLORS = [0x6a994e, 0x4b9272, 0x76a655, 0xd96b43];

const ACORN_BODY_COLORS = [0xebd0a3, 0xdfb97d, 0xf2dab2];
const ACORN_CAP_COLORS = [0x7c4019, 0x985122, 0x6b3514, 0xa85f28];

const SPROUT_BODY_COLORS = [0xfbf7dc, 0xeaf4b8, 0xf7eec4];
const SPROUT_CAP_COLORS = [0xfff099, 0xffe478, 0xfaf0b8];

function getVariantForSlot(i: number): SpriteVariant {
  const mod = i % 10;
  if (mod === 3 || mod === 7) return 'acorn';
  if (mod === 9) return 'sprout';
  return 'leaf';
}

function normalizeAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res > Math.PI) res -= Math.PI * 2;
  if (res < -Math.PI) res += Math.PI * 2;
  return res;
}

function groundHeightAt(x: number, z: number): number {
  const dx = x - -8.8;
  const dz = z - 4.3;
  const cos = Math.cos(-0.58);
  const sin = Math.sin(-0.58);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  if (Math.abs(lx) < 1.65 && Math.abs(lz) < 0.85) {
    const t = lx / 3.1;
    return Math.cos(t * Math.PI) * 0.44 + 0.12;
  }

  if (x >= -5.45 && x <= -3.25 && Math.abs(z) <= 1.5) {
    return 0.16;
  }

  if (x >= 3.1 && x <= 6.3 && z >= -0.8 && z <= 1.4) {
    return 0.16;
  }

  if (Math.abs(x) < 2.55) {
    return -0.16;
  }

  return 0.02;
}

export function buildSpritesEngine(
  scene: THREE.Scene,
  env: EnvironmentContext,
  wheel: WaterwheelContext,
  onWorldPopup: (popup: WorldPopupEvent) => void,
  initialSave: SavedGameState | null = null,
  onMilestoneOrSave?: () => void,
  onOverchargeShockwave?: (rimRadius: number) => void,
  onSpriteLanding?: (x: number, z: number) => void
): SpritesEngineContext {
  const bodyGeo = new THREE.CapsuleGeometry(0.14, 0.17, 4, 10);
  bodyGeo.translate(0, 0.22, 0);

  // 1. Leaf-Hat Cap (Standard 70%)
  const leafCapPoints = [
    new THREE.Vector2(0.0, 0.57),
    new THREE.Vector2(0.12, 0.55),
    new THREE.Vector2(0.22, 0.47),
    new THREE.Vector2(0.245, 0.40),
    new THREE.Vector2(0.11, 0.39),
    new THREE.Vector2(0.0, 0.39),
  ];
  const leafCapGeo = new THREE.LatheGeometry(leafCapPoints, 12);

  const leafCapOutlinePoints = [
    new THREE.Vector2(0.0, 0.60),
    new THREE.Vector2(0.145, 0.58),
    new THREE.Vector2(0.255, 0.485),
    new THREE.Vector2(0.275, 0.39),
    new THREE.Vector2(0.125, 0.375),
    new THREE.Vector2(0.0, 0.375),
  ];
  const leafCapOutlineGeo = new THREE.LatheGeometry(leafCapOutlinePoints, 10);

  // 2. Chubby Acorn Cap with knobby twig stem (20%)
  const acornCapPoints = [
    new THREE.Vector2(0.0, 0.69),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.042, 0.59),
    new THREE.Vector2(0.165, 0.57),
    new THREE.Vector2(0.26, 0.48),
    new THREE.Vector2(0.285, 0.38),
    new THREE.Vector2(0.245, 0.35),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.0, 0.36),
  ];
  const acornCapGeo = new THREE.LatheGeometry(acornCapPoints, 12);

  const acornCapOutlinePoints = [
    new THREE.Vector2(0.0, 0.72),
    new THREE.Vector2(0.06, 0.71),
    new THREE.Vector2(0.068, 0.61),
    new THREE.Vector2(0.19, 0.595),
    new THREE.Vector2(0.295, 0.49),
    new THREE.Vector2(0.318, 0.375),
    new THREE.Vector2(0.268, 0.33),
    new THREE.Vector2(0.13, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const acornCapOutlineGeo = new THREE.LatheGeometry(acornCapOutlinePoints, 10);

  // 3. Firefly / Sprout Stalk + Glowing Cream/Gold Bulb (10%)
  const sproutCapPoints = [
    new THREE.Vector2(0.0, 0.80),
    new THREE.Vector2(0.095, 0.77),
    new THREE.Vector2(0.145, 0.68),
    new THREE.Vector2(0.10, 0.59),
    new THREE.Vector2(0.04, 0.55),
    new THREE.Vector2(0.045, 0.46),
    new THREE.Vector2(0.175, 0.42),
    new THREE.Vector2(0.15, 0.38),
    new THREE.Vector2(0.0, 0.38),
  ];
  const sproutCapGeo = new THREE.LatheGeometry(sproutCapPoints, 12);

  const sproutCapOutlinePoints = [
    new THREE.Vector2(0.0, 0.83),
    new THREE.Vector2(0.12, 0.80),
    new THREE.Vector2(0.175, 0.68),
    new THREE.Vector2(0.125, 0.58),
    new THREE.Vector2(0.068, 0.54),
    new THREE.Vector2(0.072, 0.475),
    new THREE.Vector2(0.205, 0.425),
    new THREE.Vector2(0.17, 0.36),
    new THREE.Vector2(0.0, 0.36),
  ];
  const sproutCapOutlineGeo = new THREE.LatheGeometry(sproutCapOutlinePoints, 10);

  const bodyOutlineGeo = new THREE.CapsuleGeometry(0.168, 0.18, 4, 8);
  bodyOutlineGeo.translate(0, 0.225, 0);

  const shadowGeo = new THREE.CircleGeometry(0.22, 12);
  shadowGeo.rotateX(-Math.PI / 2);

  const bodyMat = createToonMaterial(0xffffff);
  const leafCapMat = createToonMaterial(0xffffff);
  const acornCapMat = createToonMaterial(0xffffff);
  const sproutCapMat = createToonMaterial(0xffffff, {
    emissive: 0xffd166,
    emissiveIntensity: 0.72,
  });
  const outlineMat = new THREE.MeshBasicMaterial({
    color: PALETTE.ink,
    side: THREE.BackSide,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });

  const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_SPRITE_COUNT);
  const bodyOutlineInst = new THREE.InstancedMesh(
    bodyOutlineGeo,
    outlineMat,
    MAX_SPRITE_COUNT
  );
  const shadowInst = new THREE.InstancedMesh(
    shadowGeo,
    shadowMat,
    MAX_SPRITE_COUNT
  );

  const leafCapInst = new THREE.InstancedMesh(
    leafCapGeo,
    leafCapMat,
    LEAF_COUNT
  );
  const leafCapOutlineInst = new THREE.InstancedMesh(
    leafCapOutlineGeo,
    outlineMat,
    LEAF_COUNT
  );

  const acornCapInst = new THREE.InstancedMesh(
    acornCapGeo,
    acornCapMat,
    ACORN_COUNT
  );
  const acornCapOutlineInst = new THREE.InstancedMesh(
    acornCapOutlineGeo,
    outlineMat,
    ACORN_COUNT
  );

  const sproutCapInst = new THREE.InstancedMesh(
    sproutCapGeo,
    sproutCapMat,
    SPROUT_COUNT
  );
  const sproutCapOutlineInst = new THREE.InstancedMesh(
    sproutCapOutlineGeo,
    outlineMat,
    SPROUT_COUNT
  );

  bodyInst.castShadow = true;
  leafCapInst.castShadow = true;
  acornCapInst.castShadow = true;
  sproutCapInst.castShadow = true;

  bodyInst.frustumCulled = false;
  bodyOutlineInst.frustumCulled = false;
  shadowInst.frustumCulled = false;
  leafCapInst.frustumCulled = false;
  leafCapOutlineInst.frustumCulled = false;
  acornCapInst.frustumCulled = false;
  acornCapOutlineInst.frustumCulled = false;
  sproutCapInst.frustumCulled = false;
  sproutCapOutlineInst.frustumCulled = false;

  const slotVariants: SpriteVariant[] = [];
  const slotVariantIndices: number[] = [];
  let leafIdx = 0;
  let acornIdx = 0;
  let sproutIdx = 0;
  const tmpColor = new THREE.Color();

  for (let i = 0; i < MAX_SPRITE_COUNT; i++) {
    const variant = getVariantForSlot(i);
    slotVariants.push(variant);

    if (variant === 'acorn') {
      const vIdx = acornIdx++;
      slotVariantIndices.push(vIdx);
      tmpColor.setHex(ACORN_BODY_COLORS[vIdx % ACORN_BODY_COLORS.length]);
      bodyInst.setColorAt(i, tmpColor);
      tmpColor.setHex(ACORN_CAP_COLORS[vIdx % ACORN_CAP_COLORS.length]);
      acornCapInst.setColorAt(vIdx, tmpColor);
    } else if (variant === 'sprout') {
      const vIdx = sproutIdx++;
      slotVariantIndices.push(vIdx);
      tmpColor.setHex(SPROUT_BODY_COLORS[vIdx % SPROUT_BODY_COLORS.length]);
      bodyInst.setColorAt(i, tmpColor);
      tmpColor.setHex(SPROUT_CAP_COLORS[vIdx % SPROUT_CAP_COLORS.length]);
      sproutCapInst.setColorAt(vIdx, tmpColor);
    } else {
      const vIdx = leafIdx++;
      slotVariantIndices.push(vIdx);
      tmpColor.setHex(LEAF_BODY_COLORS[vIdx % LEAF_BODY_COLORS.length]);
      bodyInst.setColorAt(i, tmpColor);
      tmpColor.setHex(
        LEAF_CAP_COLORS[(vIdx * 3 + Math.floor(vIdx / 7)) % LEAF_CAP_COLORS.length]
      );
      leafCapInst.setColorAt(vIdx, tmpColor);
    }
  }
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
  if (leafCapInst.instanceColor) leafCapInst.instanceColor.needsUpdate = true;
  if (acornCapInst.instanceColor) acornCapInst.instanceColor.needsUpdate = true;
  if (sproutCapInst.instanceColor) sproutCapInst.instanceColor.needsUpdate = true;

  scene.add(
    shadowInst,
    bodyOutlineInst,
    leafCapOutlineInst,
    acornCapOutlineInst,
    sproutCapOutlineInst,
    bodyInst,
    leafCapInst,
    acornCapInst,
    sproutCapInst
  );

  let spritesAdmitted = initialSave?.spritesAdmitted ?? 0;
  let totalAdmissions = initialSave?.totalAdmissions ?? 0;
  let dewdrops = initialSave?.dewdrops ?? 0;
  let totalDewdropsEarned = initialSave?.totalDewdropsEarned ?? 0;
  let canopyCombo = 0;
  let bestBounceCombo = initialSave?.bestBounceCombo ?? 0;
  let canopyComboExpiresAt = 0;
  let autoStreamUnlocked = initialSave?.autoStreamUnlocked ?? false;
  let densityPreset: DensityPreset =
    initialSave?.densityPreset ?? getDefaultDensityPreset();

  // Sanctuary Upgrades, Prestige Blooms, Bloom Skill Tree & Milestones
  const sanctuaryLevels: SanctuaryLevels = {
    arrival: initialSave?.arrivalUpgrades ?? 0,
    path: initialSave?.cabinUpgrades.path ?? 0,
    sluice: initialSave?.cabinUpgrades.sluice ?? 0,
    hearth: initialSave?.cabinUpgrades.hearth ?? 0,
  };
  let sanctuaryBlooms = initialSave?.sanctuaryBlooms ?? 0;
  let availableBlooms = initialSave?.availableBlooms ?? sanctuaryBlooms;
  const bloomSkills: BloomSkillsState = initialSave?.bloomSkills
    ? { ...initialSave.bloomSkills }
    : { ...DEFAULT_BLOOM_SKILLS };
  const unlockedMilestones: string[] = initialSave?.unlockedMilestones
    ? [...initialSave.unlockedMilestones]
    : [];

  const agents: SpriteAgent[] = [];

  function initAgentPositions(): void {
    agents.length = 0;
    const isFreshRun =
      sanctuaryLevels.arrival === 0 &&
      spritesAdmitted === 0 &&
      sanctuaryBlooms === 0;
    const initialActive = isFreshRun
      ? 1
      : Math.min(18, 2 + sanctuaryLevels.arrival * 3);

    for (let i = 0; i < MAX_SPRITE_COUNT; i++) {
      const variant = slotVariants[i];
      const variantIndex = slotVariantIndices[i];
      const scale = 0.9 + (i % 5) * 0.045;
      const phase = (i * 0.73) % (Math.PI * 2);
      const speed = 2.05 + (i % 7) * 0.16;

      if (i < initialActive) {
        if (isFreshRun) {
          const wp = WAYPOINTS[3];
          agents.push({
            variant,
            variantIndex,
            state: 'path',
            x: wp.x,
            y: groundHeightAt(wp.x, wp.z),
            z: wp.z,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: -0.6,
            phase,
            speed,
            scale,
            pathIndex: 4,
            bayOffsetAngle: 0,
            wheelRadius: 2.4,
            bouncesLeft: 0,
            lastPadIndex: -1,
            targetPadIndex: -1,
            returnWaypointX: -5.2,
            returnWaypointZ: 0.6,
            canoeOffsetX: 0,
            canoeOffsetZ: 0,
            pooledHidden: false,
          });
        } else if (i < 4) {
          const qx = -3.85 - Math.random() * 1.4;
          const qz = (Math.random() - 0.5) * 1.4;
          agents.push({
            variant,
            variantIndex,
            state: 'queue',
            x: qx,
            y: groundHeightAt(qx, qz),
            z: qz,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: 0,
            phase,
            speed,
            scale,
            pathIndex: WAYPOINTS.length - 1,
            bayOffsetAngle: 0,
            wheelRadius: 2.4,
            bouncesLeft: 0,
            lastPadIndex: -1,
            targetPadIndex: -1,
            returnWaypointX: -5.2,
            returnWaypointZ: 0.6,
            canoeOffsetX: 0,
            canoeOffsetZ: 0,
            pooledHidden: false,
          });
        } else {
          const t = (i - 4) / Math.max(1, initialActive - 4);
          const segFloat = t * (WAYPOINTS.length - 1);
          const idx = Math.min(Math.floor(segFloat), WAYPOINTS.length - 2);
          const frac = segFloat - idx;
          const p0 = WAYPOINTS[idx];
          const p1 = WAYPOINTS[idx + 1];
          const x =
            THREE.MathUtils.lerp(p0.x, p1.x, frac) +
            (Math.random() - 0.5) * 0.7;
          const z =
            THREE.MathUtils.lerp(p0.z, p1.z, frac) +
            (Math.random() - 0.5) * 0.7;
          agents.push({
            variant,
            variantIndex,
            state: 'path',
            x,
            y: groundHeightAt(x, z),
            z,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: -0.6,
            phase,
            speed,
            scale,
            pathIndex: idx + 1,
            bayOffsetAngle: 0,
            wheelRadius: 2.4,
            bouncesLeft: 0,
            lastPadIndex: -1,
            targetPadIndex: -1,
            returnWaypointX: -5.2,
            returnWaypointZ: 0.6,
            canoeOffsetX: 0,
            canoeOffsetZ: 0,
            pooledHidden: false,
          });
        }
      } else {
        agents.push({
          variant,
          variantIndex,
          state: 'pooled',
          x: 0,
          y: -25,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: 0,
          phase,
          speed,
          scale,
          pathIndex: 1,
          bayOffsetAngle: 0,
          wheelRadius: 2.4,
          bouncesLeft: 0,
          lastPadIndex: -1,
          targetPadIndex: -1,
          returnWaypointX: -5.2,
          returnWaypointZ: 0.6,
          canoeOffsetX: 0,
          canoeOffsetZ: 0,
          pooledHidden: false,
        });
      }
    }
  }

  initAgentPositions();

  function computeActiveSpriteCap(): number {
    return Math.min(
      MAX_SPRITE_COUNT,
      Math.max(400, DENSITY_CAPS[densityPreset].cap)
    );
  }

  let activeSpriteCap = computeActiveSpriteCap();

  function applyInstancedCounts(cap: number): void {
    const blocks = Math.floor(cap / 10);
    bodyInst.count = cap;
    bodyOutlineInst.count = cap;
    shadowInst.count = cap;
    leafCapInst.count = blocks * 7;
    leafCapOutlineInst.count = blocks * 7;
    acornCapInst.count = blocks * 2;
    acornCapOutlineInst.count = blocks * 2;
    sproutCapInst.count = blocks;
    sproutCapOutlineInst.count = blocks;
  }

  applyInstancedCounts(activeSpriteCap);

  if (initialSave) {
    wheel.setBladeTier(initialSave.bladeTier);
    wheel.setSluiceLevel(sanctuaryLevels.sluice);
  }
  wheel.setOverdrive(bloomSkills.overdriveFlywheel);
  env.syncVisualUpgrades(sanctuaryLevels, sanctuaryBlooms, bloomSkills);

  function refreshActiveCapAndPopulate(): void {
    const nextCap = computeActiveSpriteCap();
    if (nextCap < activeSpriteCap) {
      for (let i = nextCap; i < activeSpriteCap; i++) {
        const a = agents[i];
        if (a && a.state !== 'pooled') {
          a.state = 'pooled';
          a.pooledHidden = false;
          a.x = 0;
          a.y = -25;
          a.z = 0;
        }
      }
    }
    activeSpriteCap = nextCap;
    applyInstancedCounts(activeSpriteCap);
  }

  function evaluateMilestones(): void {
    let unlockedAny = false;
    for (const m of MILESTONES) {
      if (unlockedMilestones.includes(m.id)) continue;
      let reached = false;
      if (m.kind === 'admissions') reached = totalAdmissions >= m.target;
      else if (m.kind === 'combo') reached = bestBounceCombo >= m.target;
      else if (m.kind === 'blade') reached = wheel.bladeTier >= m.target;
      else if (m.kind === 'bloom') reached = sanctuaryBlooms >= m.target;
      else if (m.kind === 'hearth') reached = sanctuaryLevels.hearth >= m.target;

      if (reached) {
        unlockedMilestones.push(m.id);
        unlockedAny = true;
        soundEngine.playUpgrade();
        onWorldPopup({
          text: `Milestone: ${m.name}`,
          subtext: `Permanent +${Math.round(m.bonusPct * 100)}% Dewdrops`,
          worldX: 0,
          worldY: 2.55,
          worldZ: 0,
          variant: 'bloom',
        });
      }
    }
    if (unlockedAny) {
      onMilestoneOrSave?.();
    }
  }

  function getBloomMilestone(): number {
    return getBloomMilestoneForCount(sanctuaryBlooms);
  }

  function getBloomsToGain(): number {
    const milestone = getBloomMilestone();
    if (totalDewdropsEarned < milestone) return 0;
    return Math.max(1, Math.floor(totalDewdropsEarned / milestone));
  }

  function getDewdropMultiplier(): number {
    const hearthMult = 1 + sanctuaryLevels.hearth * 0.35;
    const bloomMult = 1 + sanctuaryBlooms * 0.5;
    const milestoneMult = 1 + computeMilestoneBonusPct(unlockedMilestones);
    return hearthMult * bloomMult * milestoneMult;
  }

  // Periodic Stream Canoe & Trail Wave Scheduler
  type CanoePhase = 'idle' | 'approaching' | 'docked' | 'departing';
  let canoePhase: CanoePhase = 'idle';
  let canoeZ = -24;
  let canoeZ2 = -29;
  let canoe2Active = false;
  let canoeTimer = 0;
  let nextWaveAt = 7.5;
  let waveCount = 0;
  let activeWaveLabel: string | null = null;
  let waveBannerExpiresAt = 0;

  // Periodic Jungle Clearing Events (Every 60-90 Seconds; first event after ~38s)
  const EVENT_CYCLE: ClearingEventId[] = ['monsoon', 'sunbeam', 'twilight'];
  let eventCursor = 0;
  let activeEventId: ClearingEventId | null = null;
  let eventRemainingSec = 0;
  let nextEventAt = 38.0;
  let monsoonNextCanoeAt = 0;
  let twilightNextBurstAt = 0;

  // Stream Surprises & Wheel Overcharge State
  let petalFrenzyRemaining = 0;
  let canoeSurgeRemaining = 0;
  let overchargeSec = 0;
  let overchargeGraceSec = 0;
  let overchargeHoldAtFull = 0;
  let lastOverchargeStep = 0;
  let overchargeCooldown = 0;
  let lastElapsed = 0;

  const GRAVITY = 17.5;

  function getWaveInterval(): number {
    const base = getArrivalWaveSpec(sanctuaryLevels.arrival).intervalSec;
    return canoeSurgeRemaining > 0 ? base * 0.55 : base;
  }

  function pickBestLotusPad(
    fromX: number,
    fromZ: number,
    dirX: number,
    dirZ: number,
    excludeIndex: number
  ): number {
    let bestIdx = 0;
    let bestScore = -Infinity;
    const len = Math.hypot(dirX, dirZ) || 1;
    const ndx = dirX / len;
    const ndz = dirZ / len;
    const wideChain = bloomSkills.lilyNetwork;

    for (let i = 0; i < env.lotusPads.length; i++) {
      if (i === excludeIndex) continue;
      const pad = env.lotusPads[i];
      if (!pad.enabled) continue;
      const px = pad.position.x - fromX;
      const pz = pad.position.z - fromZ;
      const dist = Math.hypot(px, pz);
      if (dist < 1.5) continue;
      const dot = (px / dist) * ndx + (pz / dist) * ndz;
      const idealSpan = wideChain ? 8.6 : 5.8;
      const maxSpan = wideChain ? 24 : 14;
      const distScore = 1 - Math.abs(dist - idealSpan) / maxSpan;
      const outerBonus = wideChain && pad.isNetworkPad ? 0.55 : 0;
      const score = dot * (wideChain ? 1.85 : 2.2) + distScore + outerBonus;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function launchParabolicToPad(
    agent: SpriteAgent,
    padIndex: number,
    vyInitial: number
  ): void {
    const pad = env.lotusPads[padIndex];
    const targetX = pad.position.x + (Math.random() - 0.5) * 0.65;
    const targetZ = pad.position.z + (Math.random() - 0.5) * 0.65;
    const targetY = pad.position.y + 0.14;

    const dy = agent.y - targetY;
    const disc = Math.max(0.1, vyInitial * vyInitial + 2 * GRAVITY * dy);
    const flightTime = (vyInitial + Math.sqrt(disc)) / GRAVITY;

    agent.vx = (targetX - agent.x) / flightTime;
    agent.vz = (targetZ - agent.z) / flightTime;
    agent.vy = vyInitial;
    agent.targetPadIndex = padIndex;
    agent.state = 'flung';
  }

  let framePooledCount = 0;

  function respawnOrPool(agent: SpriteAgent): void {
    agent.state = 'pooled';
    agent.pooledHidden = false;
    agent.x = 0;
    agent.y = -25;
    agent.z = 0;
    framePooledCount++;
  }

  function spawnTrailBurst(count: number, preferSprouts = false): number {
    let spawned = 0;
    const start = WAYPOINTS[0];
    if (preferSprouts) {
      for (let i = 0; i < activeSpriteCap && spawned < count; i++) {
        const a = agents[i];
        if (a.state === 'pooled' && a.variant === 'sprout') {
          a.state = 'path';
          a.pathIndex = 1;
          a.x = start.x + (Math.random() - 0.5) * 2.1;
          a.z = start.z + (Math.random() - 0.5) * 2.1;
          a.y = groundHeightAt(a.x, a.z);
          a.vx = 0;
          a.vy = 0;
          a.vz = 0;
          spawned++;
        }
      }
    }
    for (let i = 0; i < activeSpriteCap && spawned < count; i++) {
      const a = agents[i];
      if (a.state === 'pooled') {
        a.state = 'path';
        a.pathIndex = 1;
        a.x = start.x + (Math.random() - 0.5) * 2.1;
        a.z = start.z + (Math.random() - 0.5) * 2.1;
        a.y = groundHeightAt(a.x, a.z);
        a.vx = 0;
        a.vy = 0;
        a.vz = 0;
        spawned++;
      }
    }
    return spawned;
  }

  function launchStreamCanoes(countPerCanoe: number, useTwin: boolean): void {
    canoePhase = 'approaching';
    canoeZ = -22;
    canoeZ2 = -26.5;
    canoe2Active = useTwin;
    canoeTimer = 0;
    env.canoeGroup.visible = true;
    env.canoeGroup.position.set(-1.55, -0.08, canoeZ);
    env.canoeGroup2.visible = useTwin;
    env.canoeGroup2.position.set(-1.05, -0.08, canoeZ2);

    let boarded1 = 0;
    let boarded2 = 0;
    for (let i = 0; i < activeSpriteCap; i++) {
      const a = agents[i];
      if (a.state !== 'pooled') continue;
      if (boarded1 < countPerCanoe) {
        a.state = 'canoe';
        a.canoeOffsetX = ((boarded1 % 3) - 1) * 0.22;
        a.canoeOffsetZ = -0.75 + Math.floor(boarded1 / 3) * 0.34;
        a.x = -1.55 + a.canoeOffsetX;
        a.z = canoeZ + a.canoeOffsetZ;
        a.y = 0.22;
        a.yaw = 0;
        boarded1++;
      } else if (useTwin && boarded2 < countPerCanoe) {
        a.state = 'canoe2';
        a.canoeOffsetX = ((boarded2 % 3) - 1) * 0.22;
        a.canoeOffsetZ = -0.75 + Math.floor(boarded2 / 3) * 0.34;
        a.x = -1.05 + a.canoeOffsetX;
        a.z = canoeZ2 + a.canoeOffsetZ;
        a.y = 0.22;
        a.yaw = 0;
        boarded2++;
      } else {
        break;
      }
    }
  }

  // Zero-Allocation 2D Spatial Hash Grid for Crowd Bunching (60 FPS at 1,260 sprites)
  const GRID_MIN_X = -18;
  const GRID_MIN_Z = -14;
  const GRID_CELL = 0.65;
  const GRID_COLS = 48;
  const GRID_ROWS = 44;
  const gridHead = new Int32Array(GRID_COLS * GRID_ROWS);
  const gridNext = new Int32Array(MAX_SPRITE_COUNT);

  const dummyMat = new THREE.Matrix4();
  const pooledHiddenMat = new THREE.Matrix4().compose(
    new THREE.Vector3(0, -30, 0),
    new THREE.Quaternion(),
    new THREE.Vector3(0.001, 0.001, 0.001)
  );
  const posVec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scaleVec = new THREE.Vector3();
  const bayCounts = new Int32Array(WHEEL_PADDLE_COUNT);
  let lastDewPopupAt = 0;
  let lastBouncePopupAt = 0;
  let twinFeedAccum = 0;
  let twinQueueCursor = 0;
  let twinPoolCursor = 0;

  function fireOverchargeShockwave(): void {
    const bladeSpec = wheel.getBladeSpec();
    wheel.triggerShockwaveRipple();
    soundEngine.playOverchargeShockwave();
    onOverchargeShockwave?.(bladeSpec.wheelRadius);

    let launchedCount = 0;
    const nowMs = performance.now();
    const petalFrenzyActive = petalFrenzyRemaining > 0;
    const networkBonus = bloomSkills.lilyNetwork ? 2 : 0;

    // Launch all sprites currently on the wheel (outer & mid bays)
    for (let i = 0; i < activeSpriteCap; i++) {
      const a = agents[i];
      if (a.state !== 'wheel') continue;
      const worldAngle = wheel.angle + a.bayOffsetAngle;
      a.x = Math.cos(worldAngle) * Math.max(a.wheelRadius, bladeSpec.wheelRadius * 0.72);
      a.z = -Math.sin(worldAngle) * Math.max(a.wheelRadius, bladeSpec.wheelRadius * 0.72);
      a.y = 0.22;

      const tangentX = -Math.sin(worldAngle) * Math.sign(wheel.omega || 1);
      const tangentZ = -Math.cos(worldAngle) * Math.sign(wheel.omega || 1);
      const dirX = tangentX * 0.58 + Math.cos(worldAngle) * 0.82;
      const dirZ = tangentZ * 0.58 - Math.sin(worldAngle) * 0.82;

      const padIdx = pickBestLotusPad(a.x, a.z, dirX, dirZ, -1);
      a.bouncesLeft =
        (a.variant === 'sprout' ? 3 : 2) +
        networkBonus +
        (petalFrenzyActive ? 1 : 0);
      a.lastPadIndex = -1;
      const staggerArc =
        (7.9 + (launchedCount % 6) * 0.24) *
        bladeSpec.flingSpeedBoost *
        (a.variant === 'sprout' ? 1.18 : 1.0);
      launchParabolicToPad(a, padIdx, staggerArc);
      launchedCount++;
    }

    // If wheel had fewer than 6 sprites, pull rim-side queue sprites into the shockwave
    if (launchedCount < 6) {
      for (let i = 0; i < activeSpriteCap && launchedCount < 10; i++) {
        const a = agents[i];
        if (a.state !== 'queue' || a.x < -bladeSpec.catchRadius - 0.85) continue;
        const worldAngle = Math.PI - Math.atan2(a.z, -a.x) * 0.35;
        const dirX = Math.cos(worldAngle) * 0.65;
        const dirZ = -Math.sin(worldAngle) * 0.75 + (launchedCount % 2 === 0 ? 0.55 : -0.55);
        const padIdx = pickBestLotusPad(a.x, a.z, dirX, dirZ, -1);
        a.bouncesLeft = 2 + networkBonus + (petalFrenzyActive ? 1 : 0);
        a.lastPadIndex = -1;
        launchParabolicToPad(a, padIdx, (8.0 + (launchedCount % 4) * 0.25) * bladeSpec.flingSpeedBoost);
        launchedCount++;
      }
    }

    if (launchedCount > 0) {
      canopyCombo = Math.max(canopyCombo + 1, 1);
      if (canopyCombo > bestBounceCombo) {
        bestBounceCombo = canopyCombo;
      }
      canopyComboExpiresAt = nowMs + 4800;
      evaluateMilestones();
    }

    onWorldPopup({
      text: 'Overcharge Shockwave!',
      subtext:
        launchedCount > 0
          ? `${launchedCount} Sprites Canopy Burst!`
          : 'Hub Shockwave Released!',
      worldX: 0,
      worldY: 2.35,
      worldZ: 0,
      variant: 'bounce',
    });

    overchargeSec = 0;
    overchargeGraceSec = 0;
    overchargeHoldAtFull = 0;
    lastOverchargeStep = 0;
    overchargeCooldown = 0.85;
  }

  const update = (dt: number, elapsed: number, skipVisualSync = false) => {
    lastElapsed = elapsed;
    const nowMs = performance.now();
    if (petalFrenzyRemaining > 0) {
      petalFrenzyRemaining = Math.max(0, petalFrenzyRemaining - dt);
    }
    if (canoeSurgeRemaining > 0) {
      canoeSurgeRemaining = Math.max(0, canoeSurgeRemaining - dt);
    }
    if (overchargeCooldown > 0) {
      overchargeCooldown = Math.max(0, overchargeCooldown - dt);
    }

    if (canopyCombo > 0 && nowMs > canopyComboExpiresAt) {
      canopyCombo = 0;
    }
    if (activeWaveLabel && nowMs > waveBannerExpiresAt) {
      activeWaveLabel = null;
    }

    // Periodic Jungle Clearing Event Scheduler (60-90s cycle)
    if (activeEventId !== null) {
      eventRemainingSec = Math.max(0, eventRemainingSec - dt);
      if (eventRemainingSec <= 0) {
        activeEventId = null;
      }
    } else if (elapsed >= nextEventAt) {
      const picked = EVENT_CYCLE[eventCursor % EVENT_CYCLE.length];
      eventCursor++;
      const spec = CLEARING_EVENTS[picked];
      activeEventId = picked;
      eventRemainingSec = spec.durationSec;
      nextEventAt = elapsed + 60 + Math.random() * 28;
      soundEngine.playEventStart(picked);

      onWorldPopup({
        text: spec.name,
        subtext: spec.effectShort,
        worldX: 0,
        worldY: 2.3,
        worldZ: 0,
        variant: picked === 'sunbeam' ? 'bounce' : 'wave',
      });

      if (picked === 'monsoon') {
        monsoonNextCanoeAt = elapsed + 0.25;
      } else if (picked === 'sunbeam') {
        spawnTrailBurst(18, true);
      } else if (picked === 'twilight') {
        spawnTrailBurst(22, true);
        twilightNextBurstAt = elapsed + 3.4;
      }
    }

    // Boost Firefly/Sprout glow organically during Golden Sunbeam & Twilight Rush
    const targetSproutEmissive =
      activeEventId === 'twilight'
        ? 1.35
        : activeEventId === 'sunbeam'
          ? 1.05
          : 0.72;
    sproutCapMat.emissiveIntensity = THREE.MathUtils.damp(
      sproutCapMat.emissiveIntensity,
      targetSproutEmissive,
      2.5,
      dt
    );

    // Event-Specific Crowd & Canoe Wave Boosts (scaled cleanly to arrival tier)
    const arrivalLvl = sanctuaryLevels.arrival;
    if (
      activeEventId === 'monsoon' &&
      canoePhase === 'idle' &&
      elapsed >= monsoonNextCanoeAt
    ) {
      monsoonNextCanoeAt = elapsed + (arrivalLvl >= 4 ? 1.8 : 3.2);
      nextWaveAt = Math.max(nextWaveAt, elapsed + 3.6);
      soundEngine.playWaveArrival();
      const useTwinMonsoon = arrivalLvl >= 4;
      const monsoonBatch = useTwinMonsoon ? 7 + arrivalLvl * 2 : 4;
      launchStreamCanoes(monsoonBatch, useTwinMonsoon);
      activeWaveLabel = 'Monsoon Canoe Surge';
      waveBannerExpiresAt = nowMs + 3400;
    } else if (
      activeEventId === 'twilight' &&
      elapsed >= twilightNextBurstAt
    ) {
      twilightNextBurstAt = elapsed + 3.6;
      const twilightCount =
        arrivalLvl === 0 ? 2 : arrivalLvl <= 2 ? 4 : 6 + arrivalLvl * 2;
      spawnTrailBurst(twilightCount, true);
    }

    // Gradual Incremental Arrival Curve: 1/7.5s (~8/min) -> 2 -> 3 -> 4 -> Small Canoe -> River Canoe -> Twin Canoes
    if (elapsed >= nextWaveAt && canoePhase === 'idle') {
      waveCount++;
      nextWaveAt = elapsed + getWaveInterval();
      const preferSprouts = activeEventId === 'sunbeam';
      const waveSpec = getArrivalWaveSpec(arrivalLvl);

      if (arrivalLvl <= 3) {
        spawnTrailBurst(waveSpec.trailOnlyCount, preferSprouts);
        if (arrivalLvl === 3 && waveCount % 3 === 1) {
          soundEngine.playWaveArrival();
          activeWaveLabel = 'Trail Group Arriving';
          waveBannerExpiresAt = nowMs + 3200;
        }
      } else {
        soundEngine.playWaveArrival();
        const isTwin = waveSpec.isTwin;
        const canoeBatch = waveSpec.canoeBatch;
        const trailBatch = waveSpec.trailBatch;

        if (waveCount % 2 === 1 || arrivalLvl >= 5) {
          launchStreamCanoes(canoeBatch, isTwin);
          spawnTrailBurst(trailBatch, preferSprouts);
          activeWaveLabel = isTwin
            ? 'Twin Canoes Arriving'
            : arrivalLvl === 4
              ? 'Small River Canoe'
              : 'River Canoe Arriving';
          waveBannerExpiresAt = nowMs + 3800;
          onWorldPopup({
            text: isTwin
              ? 'Twin Canoes!'
              : arrivalLvl === 4
                ? 'Small Canoe!'
                : 'River Canoe Wave!',
            worldX: -1.6,
            worldY: 1.4,
            worldZ: -7.5,
            variant: 'wave',
          });
        } else {
          spawnTrailBurst(waveSpec.trailOnlyCount, preferSprouts);
          activeWaveLabel = 'Trail Crowd Wave';
          waveBannerExpiresAt = nowMs + 3400;
          onWorldPopup({
            text: 'Trail Crowd Wave!',
            worldX: -10.5,
            worldY: 1.6,
            worldZ: 5.5,
            variant: 'wave',
          });
        }
      }
    }

    // Update Stream Canoes movement (boosted cleanly during Mossy Log Canoe Surge)
    const canoeSpeedMult = canoeSurgeRemaining > 0 ? 1.72 : 1.0;
    if (canoePhase !== 'idle') {
      const bob = Math.sin(elapsed * 3.2) * 0.04;
      const bob2 = Math.sin(elapsed * 3.2 + 1.4) * 0.04;
      if (canoePhase === 'approaching') {
        canoeZ += 5.8 * canoeSpeedMult * dt;
        canoeZ2 += 5.8 * canoeSpeedMult * dt;
        env.canoeGroup.position.set(-1.55, -0.08 + bob, canoeZ);
        if (canoe2Active) {
          env.canoeGroup2.position.set(-1.05, -0.08 + bob2, canoeZ2);
        }
        if (canoeZ >= -3.8) {
          canoePhase = 'docked';
          canoeTimer = 0;
          for (let i = 0; i < activeSpriteCap; i++) {
            const a = agents[i];
            if (a.state === 'canoe' || a.state === 'canoe2') {
              a.state = 'returning';
              a.y = 0.28;
              a.vy = 4.6 + Math.random() * 1.4;
              const destX = -4.35 + (Math.random() - 0.5) * 0.85;
              const destZ = -0.3 + (Math.random() - 0.5) * 1.45;
              const flightT = (a.vy + Math.sqrt(a.vy * a.vy + 2 * GRAVITY * 0.1)) / GRAVITY;
              a.vx = (destX - a.x) / flightT;
              a.vz = (destZ - a.z) / flightT;
              a.returnWaypointX = destX;
              a.returnWaypointZ = destZ;
            }
          }
        }
      } else if (canoePhase === 'docked') {
        canoeTimer += dt * canoeSpeedMult;
        env.canoeGroup.position.set(-1.55, -0.08 + bob, canoeZ);
        if (canoe2Active) {
          env.canoeGroup2.position.set(-1.05, -0.08 + bob2, canoeZ2);
        }
        if (canoeTimer >= 1.1) {
          canoePhase = 'departing';
        }
      } else if (canoePhase === 'departing') {
        canoeZ += 6.5 * canoeSpeedMult * dt;
        canoeZ2 += 6.5 * canoeSpeedMult * dt;
        env.canoeGroup.position.set(-1.55, -0.08 + bob, canoeZ);
        if (canoe2Active) {
          env.canoeGroup2.position.set(-1.05, -0.08 + bob2, canoeZ2);
        }
        if (canoeZ2 > 24 && canoeZ > 24) {
          canoePhase = 'idle';
          env.canoeGroup.visible = false;
          env.canoeGroup2.visible = false;
        }
      }
    }

    const bladeSpec = wheel.getBladeSpec();
    const walkSpeedBoost = 1 + sanctuaryLevels.path * 0.2;
    const dewMult = getDewdropMultiplier();
    const wheelOmega = wheel.omega;
    const wheelSpeedAbs = Math.abs(wheelOmega);
    const twinWheelAngle = env.getTwinWheelAngle();
    const petalFrenzyActive = petalFrenzyRemaining > 0;

    // Track 5-Second Sustained High Manual RPM for Wheel Overcharge Ring
    const highManualRpmThreshold = Math.max(3.45, bladeSpec.flingThreshold * 0.96);
    const isManualHighSpin =
      wheel.isManualActive(1500) && wheelSpeedAbs >= highManualRpmThreshold;

    if (overchargeCooldown <= 0) {
      if (isManualHighSpin) {
        overchargeGraceSec = 0.45;
        overchargeSec = Math.min(5.0, overchargeSec + dt);
        const step = Math.floor((overchargeSec / 5.0) * 4);
        if (step > lastOverchargeStep && step >= 1) {
          lastOverchargeStep = step;
          soundEngine.playOverchargeTick(step - 1);
        }
      } else if (overchargeGraceSec > 0) {
        overchargeGraceSec -= dt;
      } else {
        overchargeSec = Math.max(0, overchargeSec - dt * 1.4);
        lastOverchargeStep = Math.floor((overchargeSec / 5.0) * 4);
      }

      if (overchargeSec >= 5.0) {
        if (wheel.wasRecentlyReleased(360)) {
          fireOverchargeShockwave();
        } else if (isManualHighSpin) {
          overchargeHoldAtFull += dt;
          if (overchargeHoldAtFull >= 0.35) {
            fireOverchargeShockwave();
          }
        }
      } else {
        overchargeHoldAtFull = 0;
      }
    }
    wheel.setOverchargeVisual(overchargeSec / 5.0);

    bayCounts.fill(0);
    gridHead.fill(-1);
    let queueCount = 0;
    let twinWheelCount = 0;
    framePooledCount = 0;

    for (let i = 0; i < activeSpriteCap; i++) {
      const a = agents[i];
      if (a.state === 'wheel') {
        const bay =
          Math.floor(
            ((a.bayOffsetAngle % (Math.PI * 2)) + Math.PI * 2) /
              ((Math.PI * 2) / WHEEL_PADDLE_COUNT)
          ) % WHEEL_PADDLE_COUNT;
        bayCounts[bay]++;
      } else if (a.state === 'twinWheel') {
        twinWheelCount++;
      } else if (a.state === 'pooled') {
        framePooledCount++;
      } else if (a.state === 'queue' || a.state === 'path') {
        if (a.state === 'queue') queueCount++;
        const cx = Math.floor((a.x - GRID_MIN_X) / GRID_CELL);
        const cz = Math.floor((a.z - GRID_MIN_Z) / GRID_CELL);
        if (cx >= 0 && cx < GRID_COLS && cz >= 0 && cz < GRID_ROWS) {
          const cell = cz * GRID_COLS + cx;
          gridNext[i] = gridHead[cell];
          gridHead[cell] = i;
        }
      }
    }

    // Twin Creek Side-Wheel funnels overflow & pooled sprites upstream into the main sluice
    if (bloomSkills.twinWheel && twinWheelCount < 16) {
      const feedRate = activeEventId === 'monsoon' ? 9.5 : 5.5;
      twinFeedAccum += dt * feedRate;
      while (twinFeedAccum >= 1 && twinWheelCount < 16) {
        twinFeedAccum -= 1;
        let candidate: SpriteAgent | null = null;
        if (queueCount > 28) {
          for (let step = 0; step < activeSpriteCap; step++) {
            const idx = (twinQueueCursor + step) % activeSpriteCap;
            const ag = agents[idx];
            if (ag.state === 'queue' && ag.x < -4.2) {
              candidate = ag;
              twinQueueCursor = (idx + 1) % activeSpriteCap;
              queueCount--;
              break;
            }
          }
        }
        if (!candidate && framePooledCount > 0) {
          for (let step = 0; step < activeSpriteCap; step++) {
            const idx = (twinPoolCursor + step) % activeSpriteCap;
            if (agents[idx].state === 'pooled') {
              candidate = agents[idx];
              twinPoolCursor = (idx + 1) % activeSpriteCap;
              framePooledCount--;
              break;
            }
          }
        }
        if (!candidate) break;

        candidate.state = 'twinWheel';
        candidate.pooledHidden = false;
        candidate.bayOffsetAngle =
          Math.PI * 0.9 + (Math.random() - 0.5) * 0.65 - twinWheelAngle;
        candidate.wheelRadius = 1.05 + Math.random() * 0.72;
        twinWheelCount++;
      }
    }

    const effectiveBayCap =
      bladeSpec.bayCapacity + Math.floor((activeSpriteCap - 300) / 140);

    const admitSprite = (a: SpriteAgent, worldX: number) => {
      const acornMult = a.variant === 'acorn' ? 3 : 1;
      const twilightMult = activeEventId === 'twilight' ? 1.75 : 1;
      const reward = Math.max(
        1,
        Math.round(bladeSpec.dewdropValue * acornMult * dewMult * twilightMult)
      );
      spritesAdmitted += 1;
      totalAdmissions += 1;
      dewdrops += reward;
      totalDewdropsEarned += reward;
      soundEngine.playDewdrop();
      evaluateMilestones();
      if (nowMs - lastDewPopupAt >= 95) {
        lastDewPopupAt = nowMs;
        onWorldPopup({
          text: `+${reward} Dewdrop${reward > 1 ? 's' : ''}`,
          subtext:
            a.variant === 'acorn'
              ? 'Acorn 3×!'
              : activeEventId === 'twilight'
                ? 'Twilight Bonus'
                : undefined,
          worldX,
          worldY: 2.1,
          worldZ: (Math.random() - 0.5) * 0.6,
          variant: 'dewdrop',
        });
      }
      respawnOrPool(a);
    };

    for (let i = 0; i < activeSpriteCap; i++) {
      const a = agents[i];

      if (a.state === 'pooled') {
        if (!skipVisualSync && !a.pooledHidden) {
          a.pooledHidden = true;
          bodyInst.setMatrixAt(i, pooledHiddenMat);
          bodyOutlineInst.setMatrixAt(i, pooledHiddenMat);
          shadowInst.setMatrixAt(i, pooledHiddenMat);
          if (a.variant === 'acorn') {
            acornCapInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
            acornCapOutlineInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
          } else if (a.variant === 'sprout') {
            sproutCapInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
            sproutCapOutlineInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
          } else {
            leafCapInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
            leafCapOutlineInst.setMatrixAt(a.variantIndex, pooledHiddenMat);
          }
        }
        continue;
      }
      a.pooledHidden = false;

      const variantWalkFactor =
        a.variant === 'acorn'
          ? bloomSkills.acornMagnet
            ? 1.12
            : 0.78
          : a.variant === 'sprout'
            ? 1.24
            : 1.0;
      const effectiveWalkSpeed = walkSpeedBoost * variantWalkFactor;

      a.phase += dt * (a.state === 'wheel' || a.state === 'twinWheel' ? 4.2 : 9.5 * effectiveWalkSpeed);
      let bobY = 0;
      let waddleRoll = 0;

      if (a.state === 'canoe') {
        a.x = -1.55 + a.canoeOffsetX;
        a.z = canoeZ + a.canoeOffsetZ;
        a.y = 0.2 + Math.sin(elapsed * 3.2) * 0.04;
        a.yaw = 0;
        bobY = Math.abs(Math.sin(a.phase * 0.5)) * 0.025;
      } else if (a.state === 'canoe2') {
        a.x = -1.05 + a.canoeOffsetX;
        a.z = canoeZ2 + a.canoeOffsetZ;
        a.y = 0.2 + Math.sin(elapsed * 3.2 + 1.4) * 0.04;
        a.yaw = 0;
        bobY = Math.abs(Math.sin(a.phase * 0.5)) * 0.025;
      } else if (a.state === 'path') {
        const target = WAYPOINTS[a.pathIndex] ?? WAYPOINTS[WAYPOINTS.length - 1];
        const dx = target.x - a.x;
        const dz = target.z - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.55) {
          if (a.pathIndex < WAYPOINTS.length - 1) {
            a.pathIndex++;
          } else {
            a.state = 'queue';
          }
        } else {
          const step = a.speed * effectiveWalkSpeed * dt;
          a.x += (dx / dist) * step;
          a.z += (dz / dist) * step;
          a.yaw = Math.atan2(dx, dz);
        }

        a.y = groundHeightAt(a.x, a.z);
        bobY = Math.abs(Math.sin(a.phase)) * 0.085;
        waddleRoll = Math.sin(a.phase) * 0.14;
      } else if (a.state === 'queue') {
        const magnetizedAcorn =
          bloomSkills.acornMagnet && a.variant === 'acorn';
        const targetX = magnetizedAcorn ? -3.45 : -3.65;
        const targetZ = magnetizedAcorn
          ? 0.0
          : Math.sin(i * 1.9) * (bladeSpec.tier >= 2 ? 1.1 : 0.85);
        const dx = targetX - a.x;
        const dz = targetZ - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.25) {
          const step = Math.min(
            dist,
            a.speed * (magnetizedAcorn ? 1.2 : 0.85) * effectiveWalkSpeed * dt
          );
          a.x += (dx / dist) * step;
          a.z += (dz / dist) * step;
          a.yaw = Math.atan2(dx, dz);
          bobY = Math.abs(Math.sin(a.phase)) * 0.05;
        } else {
          a.yaw = Math.PI / 2;
          bobY = Math.abs(Math.sin(a.phase * 0.6)) * 0.03;
        }

        // O(1) Spatial Grid Crowd Separation (prevents tight stacking at 1,200+ sprites)
        const cx = Math.floor((a.x - GRID_MIN_X) / GRID_CELL);
        const cz = Math.floor((a.z - GRID_MIN_Z) / GRID_CELL);
        if (cx >= 0 && cx < GRID_COLS && cz >= 0 && cz < GRID_ROWS) {
          let sepX = 0;
          let sepZ = 0;
          let checked = 0;
          for (let ox = -1; ox <= 1 && checked < 6; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= GRID_COLS) continue;
            for (let oz = -1; oz <= 1 && checked < 6; oz++) {
              const nz = cz + oz;
              if (nz < 0 || nz >= GRID_ROWS) continue;
              let otherIdx = gridHead[nz * GRID_COLS + nx];
              while (otherIdx !== -1 && checked < 6) {
                if (otherIdx !== i) {
                  const o = agents[otherIdx];
                  const sx = a.x - o.x;
                  const sz = a.z - o.z;
                  const dSq = sx * sx + sz * sz;
                  if (dSq > 0.0001 && dSq < 0.16) {
                    const d = Math.sqrt(dSq);
                    const push = (0.4 - d) * 2.2;
                    sepX += (sx / d) * push;
                    sepZ += (sz / d) * push;
                  }
                  checked++;
                }
                otherIdx = gridNext[otherIdx];
              }
            }
          }
          a.x = Math.min(-3.3, Math.max(-7.6, a.x + sepX * dt));
          a.z = Math.min(2.6, Math.max(-2.6, a.z + sepZ * dt));
        }

        a.y = groundHeightAt(a.x, a.z);

        const catchStretch = magnetizedAcorn ? 0.95 : 0.35;
        if (
          a.x > -bladeSpec.catchRadius - catchStretch &&
          Math.abs(a.z) < (magnetizedAcorn ? 1.85 : 1.45) &&
          wheelSpeedAbs > 0.22
        ) {
          const intakeWorldAngle = Math.PI - Math.atan2(a.z, -a.x) * 0.25;
          const relAngle = normalizeAngle(intakeWorldAngle - wheel.angle);
          const positiveRel = (relAngle + Math.PI * 2) % (Math.PI * 2);
          const bayIndex =
            Math.floor((positiveRel / (Math.PI * 2)) * WHEEL_PADDLE_COUNT) %
            WHEEL_PADDLE_COUNT;

          if (bayCounts[bayIndex] < effectiveBayCap || magnetizedAcorn) {
            bayCounts[bayIndex]++;
            const bayCenter =
              ((bayIndex + 0.5) / WHEEL_PADDLE_COUNT) * Math.PI * 2;
            a.bayOffsetAngle =
              bayCenter + (magnetizedAcorn ? 0 : (Math.random() - 0.5) * 0.28);
            a.wheelRadius = magnetizedAcorn
              ? 2.25
              : 1.55 + Math.random() * (bladeSpec.wheelRadius - 1.85);
            a.state = 'wheel';
          }
        }
      } else if (a.state === 'twinWheel') {
        const worldAngle = twinWheelAngle + a.bayOffsetAngle;
        a.x = env.twinWheelCenter.x + Math.cos(worldAngle) * a.wheelRadius;
        a.z = env.twinWheelCenter.z - Math.sin(worldAngle) * a.wheelRadius;
        a.y = 0.26;
        a.yaw = worldAngle + Math.PI;
        bobY = Math.abs(Math.sin(a.phase)) * 0.03;

        const exitDist = Math.abs(normalizeAngle(worldAngle));
        if (exitDist < 0.42) {
          a.state = 'flume';
          a.pathIndex = 0;
        }
      } else if (a.state === 'flume') {
        const target =
          env.flumeWaypoints[a.pathIndex] ??
          env.flumeWaypoints[env.flumeWaypoints.length - 1];
        const dx = target.x - a.x;
        const dy = target.y - a.y;
        const dz = target.z - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.35) {
          if (a.pathIndex < env.flumeWaypoints.length - 1) {
            a.pathIndex++;
          } else {
            admitSprite(a, 5.75);
          }
        } else {
          const flumeSpeed = 5.4 * (1 + sanctuaryLevels.sluice * 0.14);
          a.x += (dx / dist) * flumeSpeed * dt;
          a.z += (dz / dist) * flumeSpeed * dt;
          a.y += THREE.MathUtils.clamp(dy * 5 * dt, -0.25, 0.25);
          a.yaw = Math.atan2(dx, dz);
          bobY = Math.abs(Math.sin(a.phase)) * 0.04;
        }
      } else if (a.state === 'wheel') {
        const worldAngle = wheel.angle + a.bayOffsetAngle;
        const magnetizedAcorn =
          bloomSkills.acornMagnet && a.variant === 'acorn';
        if (magnetizedAcorn) {
          a.wheelRadius = THREE.MathUtils.lerp(a.wheelRadius, 2.25, 2.6 * dt);
        }

        const acornResist = magnetizedAcorn ? 2.15 : 1.38;
        const frenzyFlingAssist = petalFrenzyActive ? 0.78 : 1.0;
        const variantThreshold =
          bladeSpec.flingThreshold *
          frenzyFlingAssist *
          (a.variant === 'acorn'
            ? acornResist
            : a.variant === 'sprout'
              ? 0.72
              : 1.0);
        const isFlingSpeed = wheelSpeedAbs > variantThreshold;

        if (isFlingSpeed) {
          const excess = wheelSpeedAbs - variantThreshold;
          const radialRate =
            a.variant === 'acorn' ? 0.65 : a.variant === 'sprout' ? 1.35 : 1.0;
          a.wheelRadius +=
            (1.15 + excess * 0.8) *
            bladeSpec.flingSpeedBoost *
            (petalFrenzyActive ? 1.35 : 1.0) *
            radialRate *
            dt;
        }

        a.x = Math.cos(worldAngle) * a.wheelRadius;
        a.z = -Math.sin(worldAngle) * a.wheelRadius;
        a.y = 0.16;
        a.yaw = worldAngle + (wheelOmega >= 0 ? Math.PI : 0);
        bobY = Math.abs(Math.sin(a.phase)) * 0.035;

        if (isFlingSpeed && a.wheelRadius >= bladeSpec.wheelRadius - 0.18) {
          const tangentX = -Math.sin(worldAngle) * Math.sign(wheelOmega);
          const tangentZ = -Math.cos(worldAngle) * Math.sign(wheelOmega);
          const dirX = tangentX * 0.75 + Math.cos(worldAngle) * 0.65;
          const dirZ = tangentZ * 0.75 - Math.sin(worldAngle) * 0.65;

          const padIdx = pickBestLotusPad(a.x, a.z, dirX, dirZ, -1);
          const networkBonusBounces = bloomSkills.lilyNetwork ? 2 : 0;
          const baseBounces =
            (a.variant === 'sprout'
              ? Math.random() < 0.45
                ? 3
                : 2
              : a.variant === 'acorn'
                ? 1
                : Math.random() < 0.68
                  ? 2
                  : 1) + networkBonusBounces;
          a.bouncesLeft = petalFrenzyActive ? Math.max(2, baseBounces) + 1 : baseBounces;
          a.lastPadIndex = -1;
          const arcBoost =
            (a.variant === 'sprout' ? 1.28 : a.variant === 'acorn' ? 0.86 : 1.0) *
            (bloomSkills.lilyNetwork ? 1.08 : 1.0);
          const launchVy =
            (7.1 + Math.random() * 2.4) * bladeSpec.flingSpeedBoost * arcBoost;
          launchParabolicToPad(a, padIdx, launchVy);
        } else {
          const exitDist = Math.abs(normalizeAngle(worldAngle));
          if (exitDist < 0.36) {
            a.state = 'sluice';
            a.y = 0.16;
          }
        }
      } else if (a.state === 'sluice') {
        const targetX = 6.15;
        const targetZ = 0.0;
        const dx = targetX - a.x;
        const dz = targetZ - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.25 || a.x >= 5.95) {
          admitSprite(a, 5.75);
        } else {
          const step = a.speed * 1.18 * effectiveWalkSpeed * dt;
          a.x += (dx / dist) * step;
          a.z += (dz / dist) * step;
          a.y = groundHeightAt(a.x, a.z);
          a.yaw = Math.atan2(dx, dz);
          bobY = Math.abs(Math.sin(a.phase)) * 0.09;
          waddleRoll = Math.sin(a.phase) * 0.15;
        }
      } else if (a.state === 'flung') {
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        a.y += a.vy * dt;
        a.vy -= GRAVITY * dt;
        a.yaw += dt * 7.5;

        const pad = env.lotusPads[a.targetPadIndex];
        const padTopY = pad ? pad.position.y + 0.14 : 0.3;
        const captureScale =
          (bloomSkills.lilyNetwork ? 1.62 : 1.38) *
          (petalFrenzyActive ? 1.28 : 1.0);

        if (a.vy < 0 && pad && pad.enabled && a.y <= padTopY) {
          const distToPad = Math.hypot(
            a.x - pad.position.x,
            a.z - pad.position.z
          );
          if (distToPad <= pad.radius * captureScale) {
            const isSprout = a.variant === 'sprout';
            env.triggerLotusBounce(a.targetPadIndex, isSprout ? 1.45 : 1.25);
            onSpriteLanding?.(pad.position.x, pad.position.z);
            canopyCombo += isSprout ? 2 : 1;
            if (canopyCombo > bestBounceCombo) {
              bestBounceCombo = canopyCombo;
            }
            canopyComboExpiresAt = nowMs + (petalFrenzyActive ? 4800 : 3600);
            evaluateMilestones();
            const comboFactor = isSprout ? canopyCombo * 2 : canopyCombo;
            const sunbeamBounceMult = activeEventId === 'sunbeam' ? 2 : 1;
            const bonusDew = Math.max(
              1,
              Math.round(
                Math.min(
                  isSprout ? 18 : 10,
                  comboFactor * 0.65 * bladeSpec.dewdropValue
                ) *
                  dewMult *
                  sunbeamBounceMult
              )
            );
            dewdrops += bonusDew;
            totalDewdropsEarned += bonusDew;
            soundEngine.playLotusBounce(canopyCombo);

            if (nowMs - lastBouncePopupAt >= 75) {
              lastBouncePopupAt = nowMs;
              onWorldPopup({
                text: `CANOPY BOUNCE ×${canopyCombo}`,
                subtext:
                  isSprout && activeEventId === 'sunbeam'
                    ? `+${bonusDew} Dew · Sunbeam & Firefly`
                    : isSprout
                      ? `+${bonusDew} Dew · 2× Firefly`
                      : activeEventId === 'sunbeam'
                        ? `+${bonusDew} Dew · 2× Sunbeam`
                        : `+${bonusDew} Dewdrop${bonusDew > 1 ? 's' : ''}`,
                worldX: pad.position.x,
                worldY: pad.position.y + 1.55,
                worldZ: pad.position.z,
                variant: 'bounce',
              });
            }

            if (a.bouncesLeft > 1) {
              a.bouncesLeft--;
              a.lastPadIndex = a.targetPadIndex;
              const nextPad = pickBestLotusPad(
                a.x,
                a.z,
                -a.x,
                -a.z,
                a.lastPadIndex
              );
              const tensionMult = bloomSkills.lilyNetwork ? 1.12 : 1.0;
              const chainArc =
                (6.4 + Math.random() * 1.8) *
                (isSprout ? 1.22 : 1.0) *
                tensionMult;
              launchParabolicToPad(a, nextPad, chainArc);
            } else {
              a.y = padTopY;
              a.vy = isSprout ? 5.6 : 4.6;
              const toQueueX = -5.4 - a.x;
              const toQueueZ =
                (bloomSkills.acornMagnet && a.variant === 'acorn' ? 0 : 0.6) - a.z;
              const qLen = Math.hypot(toQueueX, toQueueZ) || 1;
              a.vx = (toQueueX / qLen) * 4.0;
              a.vz = (toQueueZ / qLen) * 4.0;
              a.state = 'returning';
              a.returnWaypointX =
                bloomSkills.acornMagnet && a.variant === 'acorn' ? -4.2 : -5.2;
              a.returnWaypointZ =
                bloomSkills.acornMagnet && a.variant === 'acorn'
                  ? 0
                  : 0.6 + (Math.random() - 0.5) * 1.2;
            }
          }
        }

        const gY = groundHeightAt(a.x, a.z);
        if (a.state === 'flung' && a.vy < 0 && a.y <= gY) {
          a.y = gY;
          a.vy = 0;
          a.state = 'returning';
          onSpriteLanding?.(a.x, a.z);
          a.returnWaypointX =
            bloomSkills.acornMagnet && a.variant === 'acorn' ? -4.2 : -5.2;
          a.returnWaypointZ =
            bloomSkills.acornMagnet && a.variant === 'acorn'
              ? 0
              : 0.6 + (Math.random() - 0.5) * 1.2;
        }
      } else if (a.state === 'returning') {
        const gY = groundHeightAt(a.x, a.z);
        if (a.y > gY + 0.02 || a.vy > 0) {
          a.x += a.vx * dt;
          a.z += a.vz * dt;
          a.y += a.vy * dt;
          a.vy -= GRAVITY * dt;
          if (a.y <= gY) {
            a.y = gY;
            a.vy = 0;
          }
        } else {
          const dx = a.returnWaypointX - a.x;
          const dz = a.returnWaypointZ - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.6) {
            a.state = 'queue';
          } else {
            const runSpeed = a.speed * 1.65 * effectiveWalkSpeed;
            a.x += (dx / dist) * runSpeed * dt;
            a.z += (dz / dist) * runSpeed * dt;
            const overStream = Math.abs(a.x) < 2.6;
            a.y = overStream ? 0.15 + Math.abs(Math.sin(a.phase * 1.3)) * 0.45 : gY;
            a.yaw = Math.atan2(dx, dz);
            bobY = Math.abs(Math.sin(a.phase * 1.4)) * 0.12;
            waddleRoll = Math.sin(a.phase * 1.4) * 0.18;
          }
        }
      }

      if (!skipVisualSync) {
        const visualY = a.y + bobY;
        posVec.set(a.x, visualY, a.z);
        euler.set(0, a.yaw, waddleRoll);
        quat.setFromEuler(euler);

        if (a.variant === 'acorn') {
          scaleVec.set(a.scale * 1.42, a.scale * 0.92, a.scale * 1.42);
        } else if (a.variant === 'sprout') {
          scaleVec.set(a.scale * 0.80, a.scale * 0.86, a.scale * 0.80);
        } else {
          scaleVec.setScalar(a.scale);
        }

        dummyMat.compose(posVec, quat, scaleVec);
        bodyInst.setMatrixAt(i, dummyMat);
        bodyOutlineInst.setMatrixAt(i, dummyMat);

        if (a.variant === 'acorn') {
          scaleVec.set(a.scale * 1.36, a.scale * 1.08, a.scale * 1.36);
          dummyMat.compose(posVec, quat, scaleVec);
          acornCapInst.setMatrixAt(a.variantIndex, dummyMat);
          acornCapOutlineInst.setMatrixAt(a.variantIndex, dummyMat);
        } else if (a.variant === 'sprout') {
          const pulse = 1 + Math.sin(elapsed * 5.2 + a.phase) * 0.08;
          scaleVec.set(
            a.scale * 0.92 * pulse,
            a.scale * 0.96 * pulse,
            a.scale * 0.92 * pulse
          );
          dummyMat.compose(posVec, quat, scaleVec);
          sproutCapInst.setMatrixAt(a.variantIndex, dummyMat);
          sproutCapOutlineInst.setMatrixAt(a.variantIndex, dummyMat);
        } else {
          leafCapInst.setMatrixAt(a.variantIndex, dummyMat);
          leafCapOutlineInst.setMatrixAt(a.variantIndex, dummyMat);
        }

        let shadowGroundY = groundHeightAt(a.x, a.z) + 0.028;
        if (a.state === 'flung' || a.state === 'returning') {
          for (let p = 0; p < env.lotusPads.length; p++) {
            const pad = env.lotusPads[p];
            if (!pad.enabled) continue;
            const dxPad = a.x - pad.position.x;
            const dzPad = a.z - pad.position.z;
            const maxR = pad.radius * 0.98;
            if (dxPad * dxPad + dzPad * dzPad < maxR * maxR) {
              shadowGroundY = Math.max(shadowGroundY, pad.group.position.y + 0.13);
            }
          }
        }
        const altitude = Math.max(0, visualY - shadowGroundY);
        const variantShadowMult =
          a.variant === 'acorn' ? 1.35 : a.variant === 'sprout' ? 0.78 : 1.0;
        const shadowScale =
          a.scale * variantShadowMult * Math.max(0.42, 1 - altitude * 0.09);
        posVec.set(a.x, shadowGroundY, a.z);
        quat.identity();
        scaleVec.setScalar(shadowScale);
        dummyMat.compose(posVec, quat, scaleVec);
        shadowInst.setMatrixAt(i, dummyMat);
      }
    }

    if (!skipVisualSync) {
      bodyInst.instanceMatrix.needsUpdate = true;
      bodyOutlineInst.instanceMatrix.needsUpdate = true;
      leafCapInst.instanceMatrix.needsUpdate = true;
      leafCapOutlineInst.instanceMatrix.needsUpdate = true;
      acornCapInst.instanceMatrix.needsUpdate = true;
      acornCapOutlineInst.instanceMatrix.needsUpdate = true;
      sproutCapInst.instanceMatrix.needsUpdate = true;
      sproutCapOutlineInst.instanceMatrix.needsUpdate = true;
      shadowInst.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    update,
    getActiveEventId: () => activeEventId,
    isPetalFrenzyActive: () => petalFrenzyRemaining > 0,
    triggerGoldenLotusTap: (worldX: number, worldY: number, worldZ: number) => {
      const bladeSpec = wheel.getBladeSpec();
      const dewMult = getDewdropMultiplier();
      const burstDew = Math.max(
        15,
        Math.round(
          20 *
            bladeSpec.dewdropValue *
            dewMult *
            (1 + sanctuaryLevels.arrival * 0.18)
        )
      );
      dewdrops += burstDew;
      totalDewdropsEarned += burstDew;
      petalFrenzyRemaining = 10.0;
      canopyComboExpiresAt = Math.max(
        canopyComboExpiresAt,
        performance.now() + 4800
      );
      soundEngine.playGoldenLotusBurst();
      onWorldPopup({
        text: 'Petal Frenzy!',
        subtext: `+${burstDew.toLocaleString()} Dew · 10s Turbo & Bounces`,
        worldX,
        worldY: worldY + 0.7,
        worldZ,
        variant: 'bloom',
      });
      onMilestoneOrSave?.();
    },
    triggerMossyLogTap: (worldX: number, worldY: number, worldZ: number) => {
      const bladeSpec = wheel.getBladeSpec();
      const dewMult = getDewdropMultiplier();
      const bonusDew = Math.max(
        5,
        Math.round(8 * bladeSpec.dewdropValue * dewMult)
      );
      dewdrops += bonusDew;
      totalDewdropsEarned += bonusDew;
      canoeSurgeRemaining = 12.0;
      if (canoePhase === 'idle') {
        nextWaveAt = Math.min(nextWaveAt, lastElapsed + 0.25);
      }
      soundEngine.playLogClear();
      onWorldPopup({
        text: 'Log Cleared!',
        subtext: `+${bonusDew.toLocaleString()} Dew · Canoe Surge (12s)`,
        worldX,
        worldY: worldY + 0.65,
        worldZ,
        variant: 'wave',
      });
      onMilestoneOrSave?.();
    },
    spendDewdrops: (amount: number) => {
      if (dewdrops < amount) return false;
      dewdrops -= amount;
      return true;
    },
    unlockAutoStream: () => {
      if (autoStreamUnlocked) return false;
      if (dewdrops < AUTO_STREAM_UNLOCK_COST) return false;
      dewdrops -= AUTO_STREAM_UNLOCK_COST;
      autoStreamUnlocked = true;
      wheel.setAutoSpin(true);
      soundEngine.playUpgrade();
      onWorldPopup({
        text: 'Auto-Stream Unlocked!',
        subtext: 'Waterwheel turns passively',
        worldX: 0,
        worldY: 1.9,
        worldZ: 0,
        variant: 'bounce',
      });
      onMilestoneOrSave?.();
      return true;
    },
    setDensityPreset: (preset: DensityPreset) => {
      densityPreset = preset;
      refreshActiveCapAndPopulate();
      onMilestoneOrSave?.();
    },
    upgradeSanctuary: (key: SanctuaryUpgradeKey) => {
      const spec = SANCTUARY_UPGRADES[key];
      const currentLevel = sanctuaryLevels[key];
      if (currentLevel >= spec.maxLevel) return false;
      const cost = spec.costs[currentLevel];
      if (dewdrops < cost) return false;
      dewdrops -= cost;
      sanctuaryLevels[key] = currentLevel + 1;
      if (key === 'sluice') {
        wheel.setSluiceLevel(sanctuaryLevels.sluice);
      }
      env.syncVisualUpgrades(sanctuaryLevels, sanctuaryBlooms, bloomSkills);
      refreshActiveCapAndPopulate();
      evaluateMilestones();
      onMilestoneOrSave?.();
      return true;
    },
    unlockBloomSkill: (key: BloomSkillKey) => {
      if (bloomSkills[key]) return false;
      const spec = BLOOM_SKILLS[key];
      if (availableBlooms < spec.cost) return false;
      availableBlooms -= spec.cost;
      bloomSkills[key] = true;
      wheel.setOverdrive(bloomSkills.overdriveFlywheel);
      env.syncVisualUpgrades(sanctuaryLevels, sanctuaryBlooms, bloomSkills);
      refreshActiveCapAndPopulate();
      onMilestoneOrSave?.();
      return true;
    },
    bloomSanctuary: () => {
      const bloomsGained = getBloomsToGain();
      if (bloomsGained <= 0) return false;
      sanctuaryBlooms += bloomsGained;
      availableBlooms += bloomsGained;
      spritesAdmitted = 0;
      dewdrops = 0;
      totalDewdropsEarned = 0;
      canopyCombo = 0;
      autoStreamUnlocked = false;
      petalFrenzyRemaining = 0;
      canoeSurgeRemaining = 0;
      overchargeSec = 0;
      overchargeHoldAtFull = 0;
      lastOverchargeStep = 0;
      waveCount = 0;
      nextWaveAt = lastElapsed + 7.5;
      nextEventAt = lastElapsed + 38.0;
      activeWaveLabel = null;
      sanctuaryLevels.arrival = 0;
      sanctuaryLevels.path = 0;
      sanctuaryLevels.sluice = 0;
      sanctuaryLevels.hearth = 0;
      canoePhase = 'idle';
      env.canoeGroup.visible = false;
      env.canoeGroup2.visible = false;
      wheel.resetToTier1();
      wheel.setOverdrive(bloomSkills.overdriveFlywheel);
      wheel.setOverchargeVisual(0);
      env.syncVisualUpgrades(sanctuaryLevels, sanctuaryBlooms, bloomSkills);
      initAgentPositions();
      refreshActiveCapAndPopulate();
      evaluateMilestones();
      onMilestoneOrSave?.();
      return true;
    },
    evaluateMilestones,
    collectOfflineDewdrops: (amount: number) => {
      if (amount <= 0) return;
      dewdrops += amount;
      totalDewdropsEarned += amount;
      onMilestoneOrSave?.();
    },
    hardReset: () => {
      spritesAdmitted = 0;
      totalAdmissions = 0;
      dewdrops = 0;
      totalDewdropsEarned = 0;
      canopyCombo = 0;
      bestBounceCombo = 0;
      sanctuaryBlooms = 0;
      availableBlooms = 0;
      autoStreamUnlocked = false;
      bloomSkills.twinWheel = false;
      bloomSkills.lilyNetwork = false;
      bloomSkills.acornMagnet = false;
      bloomSkills.overdriveFlywheel = false;
      unlockedMilestones.length = 0;
      sanctuaryLevels.arrival = 0;
      sanctuaryLevels.path = 0;
      sanctuaryLevels.sluice = 0;
      sanctuaryLevels.hearth = 0;
      canoePhase = 'idle';
      activeEventId = null;
      eventRemainingSec = 0;
      petalFrenzyRemaining = 0;
      canoeSurgeRemaining = 0;
      overchargeSec = 0;
      overchargeHoldAtFull = 0;
      lastOverchargeStep = 0;
      waveCount = 0;
      nextWaveAt = lastElapsed + 7.5;
      nextEventAt = lastElapsed + 38.0;
      activeWaveLabel = null;
      env.canoeGroup.visible = false;
      env.canoeGroup2.visible = false;
      wheel.resetToTier1();
      wheel.setOverdrive(false);
      wheel.setOverchargeVisual(0);
      env.syncVisualUpgrades(sanctuaryLevels, sanctuaryBlooms, bloomSkills);
      initAgentPositions();
      activeSpriteCap = computeActiveSpriteCap();
      applyInstancedCounts(activeSpriteCap);
    },
    getStats: () => ({
      spritesAdmitted,
      totalAdmissions,
      dewdrops,
      totalDewdropsEarned,
      canopyCombo,
      bestBounceCombo,
      canopyComboExpiresAt,
      activeWaveLabel,
      activeEvent:
        activeEventId !== null
          ? {
              ...CLEARING_EVENTS[activeEventId],
              remainingSec: eventRemainingSec,
            }
          : null,
      sanctuaryLevels: { ...sanctuaryLevels },
      sanctuaryBlooms,
      availableBlooms,
      bloomSkills: { ...bloomSkills },
      bloomMilestone: getBloomMilestone(),
      bloomsToGain: getBloomsToGain(),
      dewdropMultiplier: getDewdropMultiplier(),
      unlockedMilestones: [...unlockedMilestones],
      milestoneBonusPct: computeMilestoneBonusPct(unlockedMilestones),
      activeSpriteCap,
      petalFrenzyRemaining,
      canoeSurgeRemaining,
      overchargeProgress: Math.min(1, overchargeSec / 5.0),
      autoStreamUnlocked,
      arrivalRatePerMin: getArrivalRatePerMin(
        sanctuaryLevels.arrival,
        canoeSurgeRemaining > 0
      ),
    }),
  };
}
