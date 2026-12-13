import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowUpCircle,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Cog,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Flower2,
  GitBranch,
  Hammer,
  Home,
  Landmark,
  Lock,
  Magnet,
  Menu,
  Moon,
  Music,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sun,
  Trees,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  AUTO_STREAM_UNLOCK_COST,
  BLADE_TIERS,
  BLOOM_DEW_BONUS_PER_BLOOM,
  BLOOM_SKILLS,
  BladeTier,
  BloomSkillKey,
  FloatingPopup,
  GAME_SPEEDS,
  GameMetrics,
  GameSpeed,
  HudScale,
  MILESTONES,
  MilestoneSpec,
  OfflineEarnings,
  RESTORATIONS,
  RESTORATION_STAGE_NAMES,
  RestorationKey,
  SANCTUARY_UPGRADES,
  SanctuaryUpgradeKey,
  SPRITE_VARIANTS,
  SpriteVariant,
} from '../game/types';
import { formatDurationShort } from '../game/persistence';

interface GameHUDProps {
  metrics: GameMetrics;
  hudScale: HudScale;
  autoSpin: boolean;
  onToggleAutoSpin: () => void;
  onUnlockAutoStream: () => void;
  autoZoom: boolean;
  onToggleAutoZoom: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onUpgradeBlades: () => void;
  onUpgradeSanctuary: (key: SanctuaryUpgradeKey) => void;
  onUnlockBloomSkill: (key: BloomSkillKey) => void;
  onRestoreLandmark: (key: RestorationKey) => void;
  onBloomSanctuary: () => void;
  offlineEarnings: OfflineEarnings | null;
  onCollectOffline: () => void;
  popups: FloatingPopup[];
  showHint: boolean;
  zenMode: boolean;
  onToggleZenMode: () => void;
  gameSpeed: GameSpeed;
  onChangeGameSpeed: (speed: GameSpeed) => void;
}

type DockTab = 'blades' | 'sanctuary' | 'landmarks' | 'bloomTree' | 'bloom';

const RESTORATION_ORDER: RestorationKey[] = [
  'stoneBridge',
  'mossShrine',
  'redwoodLookout',
  'beaverDam',
];

function getRestorationIcon(key: RestorationKey) {
  switch (key) {
    case 'stoneBridge':
      return Landmark;
    case 'mossShrine':
      return Sparkles;
    case 'redwoodLookout':
      return Trees;
    case 'beaverDam':
      return Waves;
  }
}

const SANCTUARY_ORDER: SanctuaryUpgradeKey[] = [
  'arrival',
  'path',
  'sluice',
  'hearth',
];

const BLOOM_SKILL_ORDER: BloomSkillKey[] = [
  'twinWheel',
  'lilyNetwork',
  'acornMagnet',
  'overdriveFlywheel',
  'resonantChimes',
  'otterHerders',
  'everflowLatch',
  'sanctuaryRelic',
];

function getSanctuaryIcon(key: SanctuaryUpgradeKey) {
  switch (key) {
    case 'arrival':
      return Compass;
    case 'path':
      return Flame;
    case 'sluice':
      return Wind;
    case 'hearth':
      return Home;
  }
}

function getBloomSkillIcon(key: BloomSkillKey) {
  switch (key) {
    case 'twinWheel':
      return Cog;
    case 'lilyNetwork':
      return Flower2;
    case 'acornMagnet':
      return Magnet;
    case 'overdriveFlywheel':
      return Zap;
    case 'resonantChimes':
      return Music;
    case 'otterHerders':
      return RefreshCw;
    case 'everflowLatch':
      return Waves;
    case 'sanctuaryRelic':
      return Award;
  }
}

function SpriteSwatchIcon({ variant }: { variant: SpriteVariant }) {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#141A17] bg-[#F2E8CF]">
      {variant === 'acorn' ? (
        <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
          <rect
            x="12.5"
            y="2.5"
            width="3"
            height="4"
            rx="1"
            fill="#7C4019"
            stroke="#141A17"
            strokeWidth="1.5"
          />
          <path
            d="M4.5 13 C4.5 7.5, 23.5 7.5, 23.5 13 Z"
            fill="#985122"
            stroke="#141A17"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect
            x="6.5"
            y="13"
            width="15"
            height="11.5"
            rx="7.5"
            fill="#EBD0A3"
            stroke="#141A17"
            strokeWidth="1.8"
          />
        </svg>
      ) : variant === 'sprout' ? (
        <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
          <line
            x1="14"
            y1="14"
            x2="14"
            y2="9"
            stroke="#141A17"
            strokeWidth="2"
          />
          <circle
            cx="14"
            cy="7"
            r="4.5"
            fill="#FFE478"
            stroke="#141A17"
            strokeWidth="1.7"
          />
          <path
            d="M8.5 15 Q14 11.5 19.5 15"
            fill="#76A655"
            stroke="#141A17"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <rect
            x="9.5"
            y="14.5"
            width="9"
            height="10.5"
            rx="4.5"
            fill="#FBF7DC"
            stroke="#141A17"
            strokeWidth="1.7"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
          <path
            d="M5 13.5 C5 6.5, 23 6.5, 23 13.5 Z"
            fill="#6A994E"
            stroke="#141A17"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect
            x="8.5"
            y="13.5"
            width="11"
            height="11.5"
            rx="5.5"
            fill="#F2E8CF"
            stroke="#141A17"
            strokeWidth="1.8"
          />
        </svg>
      )}
    </div>
  );
}

function getMilestoneProgress(m: MilestoneSpec, metrics: GameMetrics): number {
  switch (m.kind) {
    case 'admissions':
      return metrics.totalAdmissions;
    case 'combo':
      return metrics.bestBounceCombo;
    case 'blade':
      return metrics.bladeTier;
    case 'bloom':
      return metrics.sanctuaryBlooms;
    case 'hearth':
      return metrics.sanctuaryLevels.hearth;
  }
}

export function GameHUD({
  metrics,
  hudScale,
  autoSpin,
  onToggleAutoSpin,
  onUnlockAutoStream,
  autoZoom,
  onToggleAutoZoom,
  muted,
  onToggleMute,
  onOpenMenu,
  onUpgradeBlades,
  onUpgradeSanctuary,
  onUnlockBloomSkill,
  onRestoreLandmark,
  onBloomSanctuary,
  offlineEarnings,
  onCollectOffline,
  popups,
  showHint,
  zenMode,
  onToggleZenMode,
  gameSpeed,
  onChangeGameSpeed,
}: GameHUDProps) {
  const isTiny = hudScale === 'tiny';
  const isCompact = hudScale === 'compact';
  const isSmall = isTiny || isCompact;
  const isLarge = hudScale === 'large';

  const hud = {
    stripPad: isTiny
      ? 'gap-x-1 gap-y-0.5 rounded-md px-1 py-0.5'
      : isCompact
        ? 'gap-x-1.5 gap-y-0.5 rounded-lg px-1.5 py-0.5'
        : isLarge
          ? 'gap-x-3 gap-y-1.5 rounded-xl px-3.5 py-2'
          : 'gap-x-2.5 gap-y-1 rounded-xl px-2.5 py-1.5',
    rightStripPad: isTiny
      ? 'gap-0.5 rounded-md px-1 py-0.5'
      : isCompact
        ? 'gap-0.5 rounded-lg px-1.5 py-0.5'
        : isLarge
          ? 'gap-2 rounded-xl px-2.5 py-1.5'
          : 'gap-1 rounded-xl px-2 py-1 sm:gap-1.5',
    topIcon: isTiny
      ? 'h-2.5 w-2.5 shrink-0'
      : isCompact
        ? 'h-3 w-3 shrink-0'
        : isLarge
          ? 'h-4 w-4 shrink-0'
          : 'h-3.5 w-3.5 shrink-0',
    labelText: isTiny
      ? 'text-[8.5px] font-semibold'
      : isCompact
        ? 'text-[9.5px] font-semibold'
        : isLarge
          ? 'text-xs font-semibold'
          : 'text-[11px] font-semibold',
    valText: isTiny
      ? 'font-mono-tabular text-[10px] font-bold text-[#141A17]'
      : isCompact
        ? 'font-mono-tabular text-[11px] font-bold text-[#141A17]'
        : isLarge
          ? 'font-mono-tabular text-sm font-bold text-[#141A17] sm:text-base'
          : 'font-mono-tabular text-xs font-bold text-[#141A17] sm:text-sm',
    subNumText: isTiny
      ? 'font-mono-tabular text-[8px] font-semibold'
      : isCompact
        ? 'font-mono-tabular text-[9px] font-semibold'
        : isLarge
          ? 'font-mono-tabular text-[11px] font-semibold'
          : 'font-mono-tabular text-[10px] font-semibold',
    dividerH: isTiny ? 'h-2.5' : isCompact ? 'h-3' : isLarge ? 'h-5' : 'h-4',
    pillBtn: isTiny
      ? 'min-h-[17px] gap-0.5 px-1 py-0 text-[8.5px]'
      : isCompact
        ? 'min-h-[20px] gap-1 px-1.5 py-0 text-[9.5px]'
        : isLarge
          ? 'min-h-[30px] gap-1.5 px-3 py-1 text-xs'
          : 'min-h-[26px] gap-1.5 px-2.5 py-0.5 text-[11px]',
    pillIcon: isTiny
      ? 'h-2 w-2 shrink-0'
      : isCompact
        ? 'h-2.5 w-2.5 shrink-0'
        : isLarge
          ? 'h-3.5 w-3.5 shrink-0'
          : 'h-3 w-3 shrink-0',
    ctrlBtn: isTiny
      ? 'h-4.5 gap-0.5 rounded px-1 text-[8.5px]'
      : isCompact
        ? 'h-5.5 gap-0.5 rounded-md px-1.5 text-[9.5px]'
        : isLarge
          ? 'h-8.5 gap-1.5 rounded-lg px-2.5 text-xs'
          : 'h-7 gap-1 rounded-lg px-2 text-[11px]',
    ctrlGroup: isTiny
      ? 'h-4.5 rounded'
      : isCompact
        ? 'h-5.5 rounded-md'
        : isLarge
          ? 'h-8.5 rounded-lg'
          : 'h-7 rounded-lg',
    ctrlSpeedPad: isTiny
      ? 'px-1 text-[8.5px]'
      : isCompact
        ? 'px-1 text-[9.5px]'
        : isLarge
          ? 'px-2 text-xs'
          : 'px-1.5 text-[11px]',
    ctrlSquare: isTiny
      ? 'h-4.5 w-4.5 rounded'
      : isCompact
        ? 'h-5.5 w-5.5 rounded-md'
        : isLarge
          ? 'h-8.5 w-8.5 rounded-lg'
          : 'h-7 w-7 rounded-lg',
    ctrlIcon: isTiny
      ? 'h-2.5 w-2.5'
      : isCompact
        ? 'h-2.5 w-2.5'
        : isLarge
          ? 'h-4 w-4'
          : 'h-3.5 w-3.5',
    gaugeSvg: isTiny
      ? 'h-3.5 w-6.5 overflow-visible'
      : isCompact
        ? 'h-4.5 w-8 overflow-visible'
        : isLarge
          ? 'h-7 w-13 overflow-visible'
          : 'h-6 w-11 overflow-visible',
    zenBtn: isTiny
      ? 'h-5 gap-1 px-1.5 text-[9px]'
      : isCompact
        ? 'h-6 gap-1 px-2 text-[10px]'
        : isLarge
          ? 'h-9 gap-2 px-3.5 text-sm'
          : 'h-8 gap-1.5 px-3 text-xs',
    dockOuter: isTiny
      ? 'safe-hud-bottom pointer-events-none fixed left-1/2 flex w-[min(92vw,36rem)] -translate-x-1/2 flex-col items-center gap-0.5'
      : isCompact
        ? 'safe-hud-bottom pointer-events-none fixed left-1/2 flex w-[min(94vw,44rem)] -translate-x-1/2 flex-col items-center gap-1'
        : isLarge
          ? 'safe-hud-bottom pointer-events-none fixed left-1/2 flex w-[min(96vw,60rem)] -translate-x-1/2 flex-col items-center gap-2'
          : 'safe-hud-bottom pointer-events-none fixed left-1/2 flex w-[min(94vw,56rem)] -translate-x-1/2 flex-col items-center gap-1.5',
    dockBox: isTiny
      ? 'pointer-events-auto w-full rounded-md border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] p-0.5 shadow-sm backdrop-blur-[6px] sm:px-1.5 sm:py-0.5'
      : isCompact
        ? 'pointer-events-auto w-full rounded-lg border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] p-1 shadow-sm backdrop-blur-[6px] sm:px-2 sm:py-1'
        : isLarge
          ? 'pointer-events-auto w-full rounded-xl border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] p-2 shadow-sm backdrop-blur-[6px] sm:px-3 sm:py-2'
          : 'pointer-events-auto w-full rounded-xl border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] p-1.5 shadow-sm backdrop-blur-[6px] sm:px-2.5 sm:py-1.5',
    tabBtn: isTiny
      ? 'h-4.5 gap-0.5 rounded px-1 text-[8.5px]'
      : isCompact
        ? 'h-5.5 gap-1 rounded-md px-1.5 text-[9.5px]'
        : isLarge
          ? 'h-8.5 gap-1.5 rounded-lg px-2.5 text-xs'
          : 'h-7 gap-1 rounded-lg px-2 text-[11px]',
    tabBadge: isTiny
      ? 'px-0.5 text-[8px]'
      : isCompact
        ? 'px-1 text-[9px]'
        : 'px-1 text-[10px]',
    drawerWrap: isTiny
      ? 'mt-0.5 space-y-0.5 border-t border-[rgba(20,26,23,0.16)] pt-0.5'
      : isCompact
        ? 'mt-1 space-y-1 border-t border-[rgba(20,26,23,0.16)] pt-1'
        : isLarge
          ? 'mt-2 space-y-2 border-t border-[rgba(20,26,23,0.16)] pt-2'
          : 'mt-1.5 space-y-1.5 border-t border-[rgba(20,26,23,0.16)] pt-1.5',
    drawerGrid: isTiny
      ? 'touch-pan-y grid max-h-[13vh] grid-cols-1 gap-0.5 overflow-y-auto min-[480px]:grid-cols-2'
      : isCompact
        ? 'touch-pan-y grid max-h-[16vh] grid-cols-1 gap-1 overflow-y-auto min-[520px]:grid-cols-2'
        : isLarge
          ? 'touch-pan-y grid max-h-[26vh] grid-cols-1 gap-2 overflow-y-auto sm:max-h-none sm:grid-cols-2 sm:overflow-visible'
          : 'touch-pan-y grid max-h-[20vh] grid-cols-1 gap-1.5 overflow-y-auto min-[520px]:grid-cols-2 sm:max-h-none sm:overflow-visible',
    cardRow: isTiny
      ? 'gap-1 rounded px-1 py-0.5'
      : isCompact
        ? 'gap-1.5 rounded-md px-1.5 py-0.5'
        : isLarge
          ? 'gap-2.5 rounded-lg px-3 py-1.5'
          : 'gap-2 rounded-lg px-2.5 py-1',
    cardIconBox: isTiny
      ? 'h-4 w-4 rounded-sm'
      : isCompact
        ? 'h-5 w-5 rounded'
        : isLarge
          ? 'h-7 w-7 rounded-md'
          : 'h-6 w-6 rounded-md',
    cardTitle: isTiny
      ? 'text-[9px]'
      : isCompact
        ? 'text-[10px]'
        : isLarge
          ? 'text-xs sm:text-sm'
          : 'text-[11px]',
    cardSub: isTiny
      ? 'text-[8px]'
      : isCompact
        ? 'text-[9px]'
        : isLarge
          ? 'text-[11px]'
          : 'text-[10px]',
    actionBtn: isTiny
      ? 'h-4.5 gap-0.5 rounded px-1 text-[8.5px]'
      : isCompact
        ? 'h-5.5 gap-1 rounded px-1.5 text-[9.5px]'
        : isLarge
          ? 'h-8.5 gap-1.5 rounded-lg px-3 text-xs'
          : 'h-7 gap-1 rounded-md px-2 text-[11px]',
  };

  const [activeTab, setActiveTab] = useState<DockTab>('blades');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [milestonesOpen, setMilestonesOpen] = useState(false);
  const [portraitTipDismissed, setPortraitTipDismissed] = useState(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState(() => {
    if (typeof window === 'undefined' || Capacitor.isNativePlatform()) {
      return false;
    }
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0;
    return isTouch && window.innerHeight > window.innerWidth;
  });

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const checkPortrait = () => {
      const isTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0;
      const portrait = isTouch && window.innerHeight > window.innerWidth;
      setIsMobilePortrait(portrait);
      if (!portrait) {
        setPortraitTipDismissed(false);
      }
    };
    window.addEventListener('resize', checkPortrait);
    window.addEventListener('orientationchange', checkPortrait);
    window.visualViewport?.addEventListener('resize', checkPortrait);
    return () => {
      window.removeEventListener('resize', checkPortrait);
      window.removeEventListener('orientationchange', checkPortrait);
      window.visualViewport?.removeEventListener('resize', checkPortrait);
    };
  }, []);

  const currentSpec = BLADE_TIERS[metrics.bladeTier];
  const nextTier =
    metrics.bladeTier < 6 ? ((metrics.bladeTier + 1) as BladeTier) : null;
  const nextSpec = nextTier ? BLADE_TIERS[nextTier] : null;
  const canAffordAutoStream =
    !metrics.autoStreamUnlocked && metrics.dewdrops >= AUTO_STREAM_UNLOCK_COST;
  const canAffordBlade = nextSpec
    ? metrics.dewdrops >= nextSpec.cost &&
      metrics.amberSap >= (nextSpec.amberSapCost ?? 0)
    : false;
  const anyBladeOrLatchReady = canAffordAutoStream || canAffordBlade;

  const anySanctuaryAffordable = SANCTUARY_ORDER.some((key) => {
    const spec = SANCTUARY_UPGRADES[key];
    const lvl = metrics.sanctuaryLevels[key];
    if (lvl >= spec.maxLevel) return false;
    const dewCost = spec.costs[lvl];
    const sapCost = spec.amberSapCosts?.[lvl] ?? 0;
    return metrics.dewdrops >= dewCost && metrics.amberSap >= sapCost;
  });

  const anyBloomSkillAffordable = BLOOM_SKILL_ORDER.some(
    (key) =>
      !metrics.bloomSkills[key] &&
      metrics.availableBlooms >= BLOOM_SKILLS[key].cost
  );
  const unlockedBloomSkillCount = BLOOM_SKILL_ORDER.filter(
    (key) => metrics.bloomSkills[key]
  ).length;

  const anyRestorationAffordable = RESTORATION_ORDER.some((key) => {
    const spec = RESTORATIONS[key];
    const stage = metrics.restorations[key];
    if (stage >= spec.maxStage) return false;
    return (
      metrics.dewdrops >= spec.dewdropCosts[stage] &&
      metrics.amberSap >= spec.amberSapCosts[stage]
    );
  });
  const totalRestorationStages = RESTORATION_ORDER.reduce(
    (sum, key) => sum + metrics.restorations[key],
    0
  );

  const anyAvailableUpgradeNeedsSap =
    (nextSpec?.amberSapCost ?? 0) > 0 ||
    SANCTUARY_ORDER.some((key) => {
      const spec = SANCTUARY_UPGRADES[key];
      const lvl = metrics.sanctuaryLevels[key];
      return lvl < spec.maxLevel && (spec.amberSapCosts?.[lvl] ?? 0) > 0;
    }) ||
    activeTab === 'landmarks' ||
    totalRestorationStages > 0;

  const showAmberSapBadge =
    metrics.totalAmberSapEarned > 0 ||
    metrics.amberSap > 0 ||
    anyAvailableUpgradeNeedsSap;

  const canBloom = metrics.bloomsToGain >= 1;
  const bloomProgress = Math.min(
    1,
    metrics.totalDewdropsEarned / Math.max(1, metrics.bloomMilestone)
  );

  const maxGaugeRpm = metrics.bloomSkills.overdriveFlywheel ? 160 : 90;
  const clampedRpm = Math.min(metrics.rpm, maxGaugeRpm);
  const ratio = clampedRpm / maxGaugeRpm;
  const needleAngleDeg = -90 + ratio * 180;
  const flingThresholdRpm = (currentSpec.flingThreshold * 60) / (Math.PI * 2);
  const flingThresholdRatio = Math.min(0.95, flingThresholdRpm / maxGaugeRpm);

  if (zenMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        <div className="safe-hud-zen pointer-events-auto fixed">
          <button
            type="button"
            onClick={onToggleZenMode}
            aria-label="Restore HUD"
            title="Show HUD (H)"
            className={`flex cursor-pointer items-center rounded-full border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] font-semibold text-[#141A17] shadow-sm backdrop-blur-[6px] transition-colors hover:bg-[rgba(244,238,220,0.88)] active:bg-[rgba(244,238,220,0.92)] ${hud.zenBtn}`}
          >
            <Eye className={hud.ctrlIcon} strokeWidth={2.2} />
            <span>Show HUD</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Floating World-Space Popups */}
      {popups.map((popup) => (
        <div
          key={popup.id}
          style={{ left: `${popup.screenX}px`, top: `${popup.screenY}px` }}
          className="animate-popup-float pointer-events-none absolute z-20 whitespace-nowrap"
        >
          {popup.variant === 'bloom' ? (
            <div className="flex flex-col items-center rounded-lg border border-[rgba(20,26,23,0.4)] bg-[#F48FB1]/90 px-2.5 py-1 text-[#141A17] shadow-sm backdrop-blur-[4px]">
              <span className="font-display flex items-center gap-1 text-xs font-bold tracking-tight">
                <Flower2 className="h-3.5 w-3.5" strokeWidth={2.3} />
                {popup.text}
              </span>
              {popup.subtext && (
                <span className="font-mono-tabular text-[10px] font-bold text-[#141A17]">
                  {popup.subtext}
                </span>
              )}
            </div>
          ) : popup.variant === 'bounce' ? (
            <div className="flex flex-col items-center rounded-lg border border-[rgba(20,26,23,0.4)] bg-[#FFD166]/90 px-2 py-0.5 text-[#141A17] shadow-sm backdrop-blur-[4px]">
              <span className="font-display text-xs font-bold tracking-tight">
                {popup.text}
              </span>
              {popup.subtext && (
                <span className="font-mono-tabular text-[10px] font-bold text-[#386641]">
                  {popup.subtext}
                </span>
              )}
            </div>
          ) : popup.variant === 'wave' ? (
            <div className="flex flex-col items-center rounded-lg border border-[rgba(20,26,23,0.4)] bg-[#6A994E]/90 px-2 py-0.5 text-[#F4EEDC] shadow-sm backdrop-blur-[4px]">
              <div className="flex items-center gap-1">
                <Compass className="h-3 w-3" strokeWidth={2.4} />
                <span className="font-display text-[11px] font-bold">
                  {popup.text}
                </span>
              </div>
              {popup.subtext && (
                <span className="text-[10px] font-semibold text-[#F4EEDC]/95">
                  {popup.subtext}
                </span>
              )}
            </div>
          ) : popup.variant === 'amber' ? (
            <div className="flex flex-col items-center rounded-lg border border-[rgba(20,26,23,0.45)] bg-[#F59E0B]/92 px-2.5 py-0.5 text-[#141A17] shadow-sm backdrop-blur-[4px]">
              <div className="flex items-center gap-1">
                <Sparkles
                  className="h-3 w-3 text-[#FFF3B0]"
                  strokeWidth={2.5}
                />
                <span className="font-mono-tabular text-[11px] font-extrabold">
                  {popup.text}
                </span>
              </div>
              {popup.subtext && (
                <span className="font-mono-tabular text-[10px] font-bold text-[#451A03]">
                  {popup.subtext}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-lg border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.82)] px-2 py-0.5 text-[#141A17] shadow-sm backdrop-blur-[4px]">
              <div className="flex items-center gap-1">
                <Droplets
                  className="h-3 w-3 text-[#4EA8DE]"
                  strokeWidth={2.4}
                />
                <span className="font-mono-tabular text-[11px] font-bold">
                  {popup.text}
                </span>
              </div>
              {popup.subtext && (
                <span className="font-mono-tabular text-[10px] font-bold text-[#985122]">
                  {popup.subtext}
                </span>
              )}
            </div>
          )}
        </div>
      ))}

      {/* Top Corner HUD Row */}
      <div className="safe-hud-top flex flex-wrap items-start justify-between gap-1 sm:flex-nowrap">
        {/* Top-Left: Slim Counter Strip + Compact Pill Badges */}
        <div
          className={`pointer-events-auto order-1 flex max-w-full flex-col ${
            isTiny ? 'gap-0.5' : isCompact ? 'gap-1' : 'gap-1.5'
          }`}
        >
          <div
            className={`flex flex-wrap items-center border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] shadow-sm backdrop-blur-[6px] ${hud.stripPad}`}
          >
            <div className="flex items-center gap-1">
              <Home className={`${hud.topIcon} text-[#386641]`} strokeWidth={2.3} />
              <span className={`${hud.labelText} text-[#386641]`}>
                {isSmall ? 'Cabin' : 'Inside Cabin'}
              </span>
              <span className={hud.valText}>
                {metrics.spritesAdmitted.toLocaleString()}
              </span>
              <span
                className={`${hud.subNumText} text-[#386641]/85`}
                title="Current sprite arrival rate"
              >
                ~{metrics.arrivalRatePerMin}/m
              </span>
            </div>

            <div className={`${hud.dividerH} w-px bg-[rgba(20,26,23,0.2)]`} aria-hidden="true" />

            <div className="flex items-center gap-1">
              <Droplets className={`${hud.topIcon} text-[#2E86BA]`} strokeWidth={2.3} />
              <span className={`${hud.labelText} text-[#386641]`}>
                {isSmall ? 'Dew' : 'Dewdrops'}
              </span>
              <span className={hud.valText}>
                {metrics.dewdrops.toLocaleString()}
              </span>
            </div>

            {showAmberSapBadge && (
              <>
                <div className={`${hud.dividerH} w-px bg-[rgba(20,26,23,0.2)]`} aria-hidden="true" />

                <div
                  className="flex items-center gap-1"
                  title="Amber Sap: Refined from 3+ Lotus Bounce chains or Chubby Acorn admissions at Hearth Lv 3+"
                >
                  <Sparkles className={`${hud.topIcon} text-[#D97706]`} strokeWidth={2.3} />
                  <span className={`${hud.labelText} text-[#7C4D2B]`}>
                    {isSmall ? 'Sap' : 'Amber Sap'}
                  </span>
                  <span className={hud.valText}>
                    {metrics.amberSap.toLocaleString()}
                  </span>
                </div>
              </>
            )}

            <div className={`${hud.dividerH} w-px bg-[rgba(20,26,23,0.2)]`} aria-hidden="true" />

            <div className="flex items-center gap-1">
              <Flower2 className={`${hud.topIcon} text-[#C64D7B]`} strokeWidth={2.3} />
              <span className={`${hud.labelText} text-[#386641]`}>
                Blooms
              </span>
              <span className={hud.valText}>
                {metrics.sanctuaryBlooms}
              </span>
              {metrics.dewdropMultiplier > 1 && (
                <span className={`${hud.subNumText} font-bold text-[#7C4D2B]`}>
                  ×{metrics.dewdropMultiplier.toFixed(1)}
                </span>
              )}
              {metrics.availableBlooms > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('bloomTree');
                    setDockCollapsed(false);
                  }}
                  className={`font-mono-tabular cursor-pointer rounded-full border border-[rgba(20,26,23,0.35)] bg-[#F48FB1]/85 font-bold text-[#141A17] transition-colors hover:bg-[#F48FB1] ${
                    isTiny
                      ? 'px-1 py-0 text-[8px]'
                      : isCompact
                        ? 'px-1 py-0 text-[9px]'
                        : 'px-1.5 py-0.5 text-[10px]'
                  }`}
                  title="Spend available Sanctuary Blooms"
                >
                  +{metrics.availableBlooms}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setGuideOpen((prev) => !prev);
                setMilestonesOpen(false);
              }}
              aria-expanded={guideOpen}
              className={`flex cursor-pointer items-center rounded-full border border-[rgba(20,26,23,0.35)] font-semibold backdrop-blur-[6px] transition-colors ${hud.pillBtn} ${
                guideOpen
                  ? 'bg-[#386641]/90 text-[#F4EEDC]'
                  : 'bg-[rgba(244,238,220,0.68)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
              }`}
              title="View forest sprite variants"
            >
              <span className="flex items-center gap-0.5" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full border border-[rgba(20,26,23,0.45)] bg-[#6A994E]" />
                <span className="h-1.5 w-1.5 rounded-full border border-[rgba(20,26,23,0.45)] bg-[#985122]" />
                <span className="h-1.5 w-1.5 rounded-full border border-[rgba(20,26,23,0.45)] bg-[#FFE478]" />
              </span>
              <span>{isSmall ? 'Guide' : 'Sprite Guide'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMilestonesOpen((prev) => !prev);
                setGuideOpen(false);
              }}
              aria-expanded={milestonesOpen}
              className={`flex cursor-pointer items-center rounded-full border border-[rgba(20,26,23,0.35)] font-semibold backdrop-blur-[6px] transition-colors ${hud.pillBtn} ${
                milestonesOpen
                  ? 'bg-[#386641]/90 text-[#F4EEDC]'
                  : 'bg-[rgba(244,238,220,0.68)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
              }`}
              title="View sanctuary milestones"
            >
              <Trophy
                className={`${hud.pillIcon} ${
                  milestonesOpen ? 'text-[#FFD166]' : 'text-[#985122]'
                }`}
                strokeWidth={2.3}
              />
              <span>Milestones</span>
              <span className="font-mono-tabular opacity-85">
                {metrics.unlockedMilestones.length}/{MILESTONES.length}
              </span>
            </button>

            {metrics.canopyCombo > 0 && (
              <div
                className={`flex items-center rounded-full border border-[rgba(20,26,23,0.35)] bg-[#FFD166]/85 font-bold text-[#141A17] backdrop-blur-[6px] ${hud.pillBtn}`}
              >
                <Sparkles className={`${hud.pillIcon} text-[#7C4D2B]`} strokeWidth={2.4} />
                <span>Bounce</span>
                <span className="font-mono-tabular text-[#7C4D2B]">
                  ×{metrics.canopyCombo}
                </span>
              </div>
            )}

            {metrics.activeWaveLabel && (
              <div
                className={`flex items-center rounded-full border border-[rgba(20,26,23,0.35)] bg-[#6A994E]/88 font-semibold text-[#F4EEDC] backdrop-blur-[6px] ${hud.pillBtn}`}
              >
                <Compass className={hud.pillIcon} strokeWidth={2.3} />
                <span>{metrics.activeWaveLabel}</span>
              </div>
            )}

            {metrics.petalFrenzyRemaining > 0 && (
              <div
                className={`flex items-center rounded-full border border-[rgba(20,26,23,0.35)] bg-[#F48FB1]/88 font-bold text-[#141A17] backdrop-blur-[6px] ${hud.pillBtn}`}
              >
                <Flower2 className={hud.pillIcon} strokeWidth={2.3} />
                <span>Frenzy</span>
                <span className="font-mono-tabular">
                  {Math.ceil(metrics.petalFrenzyRemaining)}s
                </span>
              </div>
            )}

            {metrics.canoeSurgeRemaining > 0 && (
              <div
                className={`flex items-center rounded-full border border-[rgba(20,26,23,0.35)] bg-[#4EA8DE]/88 font-bold text-[#F4EEDC] backdrop-blur-[6px] ${hud.pillBtn}`}
              >
                <Waves className={hud.pillIcon} strokeWidth={2.3} />
                <span>Surge</span>
                <span className="font-mono-tabular">
                  {Math.ceil(metrics.canoeSurgeRemaining)}s
                </span>
              </div>
            )}
          </div>

          {guideOpen && (
            <div className="w-[min(86vw,310px)] rounded-xl border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.86)] p-2.5 shadow-md backdrop-blur-[6px]">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#141A17]">
                <span className="font-display">Forest Sprite Variants</span>
                <span className="font-mono-tabular text-[11px] font-semibold text-[#386641]">
                  70% · 20% · 10%
                </span>
              </div>
              <div className="space-y-1.5">
                {SPRITE_VARIANTS.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center gap-2 rounded-lg border border-[rgba(20,26,23,0.28)] bg-[rgba(244,238,220,0.62)] px-2 py-1"
                  >
                    <SpriteSwatchIcon variant={v.id} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#141A17]">
                        <span className="font-display truncate">{v.name}</span>
                        <span className="font-mono-tabular shrink-0 text-[10px] text-[#7C4D2B]">
                          {v.spawnShare} · {v.rewardNote}
                        </span>
                      </div>
                      <div className="truncate text-[10px] font-medium text-[#386641]">
                        {v.trait}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {milestonesOpen && (
            <div className="touch-pan-y max-h-[38vh] w-[min(92vw,38rem)] overflow-y-auto rounded-xl border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.86)] p-2.5 shadow-md backdrop-blur-[6px]">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold text-[#141A17]">
                    Sanctuary Milestones
                  </span>
                  <span className="font-mono-tabular text-[11px] font-bold text-[#386641]">
                    +{Math.round(metrics.milestoneBonusPct * 100)}% yield
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-semibold text-[#7C4D2B]">
                  <span className="font-mono-tabular">
                    {metrics.totalAdmissions.toLocaleString()} lifetime sprites
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Best bounce ×{metrics.bestBounceCombo}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {MILESTONES.map((m) => {
                  const unlocked = metrics.unlockedMilestones.includes(m.id);
                  const current = Math.min(
                    m.target,
                    getMilestoneProgress(m, metrics)
                  );
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border border-[rgba(20,26,23,0.28)] px-2 py-1 ${
                        unlocked
                          ? 'bg-[#FFD166]/65'
                          : 'bg-[rgba(244,238,220,0.58)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[rgba(20,26,23,0.35)] ${
                            unlocked
                              ? 'bg-[#6A994E] text-[#F4EEDC]'
                              : 'bg-[#DDD3B8] text-[#141A17]/55'
                          }`}
                        >
                          {unlocked ? (
                            <Check className="h-3 w-3" strokeWidth={2.6} />
                          ) : (
                            <Trophy className="h-2.5 w-2.5" strokeWidth={2.2} />
                          )}
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="font-display truncate text-[11px] font-bold text-[#141A17]">
                            {m.name}
                          </div>
                          <div className="truncate text-[10px] font-medium text-[#386641]">
                            {m.description}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right leading-tight">
                        <div className="font-mono-tabular text-[10px] font-bold text-[#7C4D2B]">
                          +{Math.round(m.bonusPct * 100)}%
                        </div>
                        <div className="font-mono-tabular text-[10px] font-semibold text-[#141A17]/75">
                          {unlocked
                            ? 'Done'
                            : `${current.toLocaleString()}/${m.target.toLocaleString()}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Dynamic Clearing Event Badge */}
        {metrics.activeEvent && (
          <div className="pointer-events-auto order-3 flex w-full justify-center sm:order-2 sm:w-auto">
            <div
              className={`flex flex-col gap-0.5 rounded-xl border border-[rgba(20,26,23,0.35)] shadow-sm backdrop-blur-[6px] ${
                isTiny
                  ? 'min-w-[116px] max-w-[164px] px-1.5 py-0.5'
                  : isCompact
                    ? 'min-w-[140px] max-w-[200px] px-2 py-1'
                    : 'min-w-[200px] max-w-[270px] gap-1 px-3 py-1.5'
              } ${
                metrics.activeEvent.id === 'monsoon'
                  ? 'bg-[#4EA8DE]/82 text-[#F4EEDC]'
                  : metrics.activeEvent.id === 'sunbeam'
                    ? 'bg-[#FFD166]/85 text-[#141A17]'
                    : 'bg-[#364F53]/84 text-[#F4EEDC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {metrics.activeEvent.id === 'monsoon' ? (
                    <CloudRain className={hud.pillIcon} strokeWidth={2.3} />
                  ) : metrics.activeEvent.id === 'sunbeam' ? (
                    <Sun className={hud.pillIcon} strokeWidth={2.3} />
                  ) : (
                    <Moon className={`${hud.pillIcon} text-[#FFD166]`} strokeWidth={2.3} />
                  )}
                  <span
                    className={`font-display font-bold ${
                      isTiny ? 'text-[9px]' : isCompact ? 'text-[10px]' : 'text-xs'
                    }`}
                  >
                    {metrics.activeEvent.name}
                  </span>
                </div>
                <span
                  className={`font-mono-tabular font-bold ${
                    isTiny ? 'text-[9px]' : isCompact ? 'text-[10px]' : 'text-[11px]'
                  }`}
                >
                  {Math.ceil(metrics.activeEvent.remainingSec)}s
                </span>
              </div>
              {!isSmall && (
                <div className="text-[10px] font-semibold leading-tight opacity-95">
                  {metrics.activeEvent.effectShort}
                </div>
              )}
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#141A17]/25">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    metrics.activeEvent.id === 'sunbeam'
                      ? 'bg-[#386641]'
                      : 'bg-[#FFD166]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        (metrics.activeEvent.remainingSec /
                          metrics.activeEvent.durationSec) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Top-Right: Single Sleek Strip (RPM, Auto-Stream, Auto-Zoom, Toggles & Menu) */}
        <div className="pointer-events-auto order-2 flex max-w-full flex-col items-end sm:order-3">
          <div
            className={`flex max-w-full flex-wrap items-center justify-end border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.68)] shadow-sm backdrop-blur-[6px] sm:flex-nowrap ${hud.rightStripPad}`}
          >
            <div className="flex items-center gap-1 pr-0.5">
              <svg
                viewBox="0 0 88 50"
                className={hud.gaugeSvg}
                aria-label="Waterwheel RPM gauge"
              >
                <path
                  d="M 10 44 A 34 34 0 0 1 78 44"
                  fill="none"
                  stroke="#CFC4A8"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 40.5 10.2 A 34 34 0 0 1 78 44"
                  fill="none"
                  stroke="#E9B44C"
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.6"
                />
                <path
                  d="M 10 44 A 34 34 0 0 1 78 44"
                  fill="none"
                  stroke={metrics.isSpinningFast ? '#D96B43' : '#386641'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="106.8"
                  strokeDashoffset={106.8 * (1 - ratio)}
                />
                <line
                  x1={44 + Math.cos(Math.PI - flingThresholdRatio * Math.PI) * 28}
                  y1={44 - Math.sin(Math.PI - flingThresholdRatio * Math.PI) * 28}
                  x2={44 + Math.cos(Math.PI - flingThresholdRatio * Math.PI) * 39}
                  y2={44 - Math.sin(Math.PI - flingThresholdRatio * Math.PI) * 39}
                  stroke="#141A17"
                  strokeWidth="2"
                />
                <g transform={`translate(44 44) rotate(${needleAngleDeg})`}>
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="-27"
                    stroke="#141A17"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r="4.5"
                    fill="#A97142"
                    stroke="#141A17"
                    strokeWidth="2"
                  />
                </g>
              </svg>
              <div className="leading-none">
                <div className="flex items-baseline gap-0.5">
                  <span
                    className={`font-mono-tabular font-bold text-[#141A17] ${
                      isTiny
                        ? 'text-[9px]'
                        : isCompact
                          ? 'text-[10px]'
                          : isLarge
                            ? 'text-sm sm:text-base'
                            : 'text-xs sm:text-sm'
                    }`}
                  >
                    {Math.round(metrics.rpm)}
                  </span>
                  <span
                    className={`font-semibold text-[#7C4D2B] ${
                      isTiny
                        ? 'text-[7.5px]'
                        : isCompact
                          ? 'text-[8.5px]'
                          : 'text-[10px]'
                    }`}
                  >
                    {metrics.rpm > 95
                      ? 'Max!'
                      : metrics.isSpinningFast
                        ? 'Fling'
                        : 'rpm'}
                  </span>
                </div>
                {metrics.overchargeProgress > 0.03 && (
                  <div
                    className={`mt-0.5 h-1 overflow-hidden rounded-full bg-[#141A17]/20 ${
                      isTiny ? 'w-5.5' : isCompact ? 'w-7' : 'w-10'
                    }`}
                  >
                    <div
                      className="h-full bg-[#FFD166] transition-[width] duration-100"
                      style={{
                        width: `${Math.round(metrics.overchargeProgress * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className={`${hud.dividerH} w-px bg-[rgba(20,26,23,0.2)]`} aria-hidden="true" />

            <div
              role="group"
              aria-label="Simulation speed"
              className={`flex shrink-0 items-center overflow-hidden border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.58)] ${hud.ctrlGroup}`}
            >
              {GAME_SPEEDS.map((spd, idx) => {
                const active = gameSpeed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onChangeGameSpeed(spd)}
                    aria-pressed={active}
                    title={`Set simulation speed to ${spd}x`}
                    className={`font-mono-tabular flex h-full cursor-pointer items-center justify-center font-bold transition-colors ${hud.ctrlSpeedPad} ${
                      idx > 0 ? 'border-l border-[rgba(20,26,23,0.2)]' : ''
                    } ${
                      active
                        ? 'bg-[#386641]/90 text-[#F4EEDC]'
                        : 'text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                    }`}
                  >
                    {spd}x
                  </button>
                );
              })}
            </div>

            {metrics.autoStreamUnlocked ? (
              <button
                type="button"
                onClick={onToggleAutoSpin}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.ctrlBtn} ${
                  autoSpin
                    ? 'bg-[#4EA8DE]/88 text-[#F4EEDC] hover:bg-[#4EA8DE]'
                    : 'bg-[rgba(244,238,220,0.58)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
                title="Toggle Gentle Stream Auto-Spin"
              >
                <Waves className={hud.ctrlIcon} strokeWidth={2.2} />
                <span>
                  {isSmall
                    ? autoSpin
                      ? 'Auto On'
                      : 'Auto'
                    : autoSpin
                      ? 'Auto-Stream On'
                      : 'Auto-Stream'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onUnlockAutoStream}
                disabled={!canAffordAutoStream}
                className={`flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.ctrlBtn} ${
                  canAffordAutoStream
                    ? 'cursor-pointer bg-[#FFD166]/88 text-[#141A17] hover:bg-[#FFD166]'
                    : 'cursor-not-allowed bg-[rgba(244,238,220,0.42)] text-[#141A17]/50'
                }`}
                title={`Unlock passive Auto-Stream (${AUTO_STREAM_UNLOCK_COST} Dewdrops)`}
              >
                <Lock className={hud.pillIcon} strokeWidth={2.3} />
                <span>{isSmall ? 'Auto' : 'Auto-Stream'}</span>
                <span className="font-mono-tabular flex items-center gap-0.5">
                  <Droplets className="h-2.5 w-2.5" strokeWidth={2.4} />
                  {AUTO_STREAM_UNLOCK_COST}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleAutoZoom}
              className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.ctrlBtn} ${
                autoZoom
                  ? 'bg-[#6A994E]/88 text-[#F4EEDC] hover:bg-[#6A994E]'
                  : 'bg-[#FFD166]/88 text-[#141A17] hover:bg-[#FFD166]'
              }`}
              title={
                autoZoom
                  ? 'Auto-Zoom active (scroll wheel to zoom manually)'
                  : 'Manual zoom active — click to reset to Auto-Zoom'
              }
            >
              {autoZoom ? (
                <ZoomIn className={hud.ctrlIcon} strokeWidth={2.2} />
              ) : (
                <RotateCcw className={hud.ctrlIcon} strokeWidth={2.2} />
              )}
              <span>
                {isSmall
                  ? autoZoom
                    ? 'Zoom'
                    : 'Reset'
                  : autoZoom
                    ? 'Auto-Zoom'
                    : 'Reset Auto-Zoom'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className={`flex shrink-0 cursor-pointer items-center justify-center border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.58)] text-[#141A17] transition-colors hover:bg-[rgba(244,238,220,0.88)] ${hud.ctrlSquare}`}
            >
              {muted ? (
                <VolumeX className={hud.ctrlIcon} strokeWidth={2.2} />
              ) : (
                <Volume2 className={hud.ctrlIcon} strokeWidth={2.2} />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setGuideOpen(false);
                setMilestonesOpen(false);
                onToggleZenMode();
              }}
              aria-label="Hide HUD for Photo Mode"
              title="Photo / Zen Mode (H)"
              className={`flex shrink-0 cursor-pointer items-center justify-center border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.58)] text-[#141A17] transition-colors hover:bg-[rgba(244,238,220,0.88)] ${hud.ctrlSquare}`}
            >
              <EyeOff className={hud.ctrlIcon} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => {
                setGuideOpen(false);
                setMilestonesOpen(false);
                onOpenMenu();
              }}
              aria-label="Open Sanctuary Menu and Settings"
              title="Menu & Settings (Esc)"
              className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] bg-[#386641]/90 font-semibold text-[#F4EEDC] transition-colors hover:bg-[#386641] ${hud.ctrlBtn}`}
            >
              <Menu className={hud.ctrlIcon} strokeWidth={2.3} />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Portrait Rotation Prompt Banner */}
      {isMobilePortrait && !portraitTipDismissed && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-20 w-[min(88vw,310px)] -translate-x-1/2 sm:hidden">
          <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-full border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.82)] px-3 py-1.5 text-[11px] font-semibold text-[#141A17] shadow-sm backdrop-blur-[6px]">
            <div className="flex min-w-0 items-center gap-1.5">
              <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#386641]" strokeWidth={2.3} />
              <span className="truncate">
                Rotate device to landscape for best view
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPortraitTipDismissed(true)}
              aria-label="Dismiss rotation prompt"
              className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#141A17]/70 hover:bg-[rgba(20,26,23,0.1)] hover:text-[#141A17]"
            >
              <X className="h-3 w-3" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      )}

      {/* Offline Cabin Earnings Welcome-Back Card */}
      {offlineEarnings && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-30 w-[min(90vw,340px)] -translate-x-1/2 sm:top-16">
          <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.86)] p-3 shadow-md backdrop-blur-[6px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[rgba(20,26,23,0.35)] bg-[#6A994E] text-[#F4EEDC]">
                  <Home className="h-3.5 w-3.5" strokeWidth={2.3} />
                </div>
                <div className="leading-tight">
                  <div className="font-display text-xs font-bold text-[#141A17] sm:text-sm">
                    While You Were Away
                  </div>
                  <div className="font-mono-tabular text-[10px] font-semibold text-[#386641]">
                    Away {formatDurationShort(offlineEarnings.elapsedSec)}
                    {offlineEarnings.elapsedSec >= 8 * 3600 ? ' (8h cap)' : ''}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-[rgba(20,26,23,0.3)] bg-[rgba(244,238,220,0.7)] px-2 py-0.5">
                <Droplets className="h-3.5 w-3.5 text-[#4EA8DE]" strokeWidth={2.4} />
                <span className="font-mono-tabular text-xs font-bold text-[#141A17]">
                  +{offlineEarnings.dewdrops.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCollectOffline}
              className="flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[rgba(20,26,23,0.35)] bg-[#6A994E]/90 px-3 py-1 text-xs font-bold text-[#F4EEDC] transition-colors hover:bg-[#6A994E]"
            >
              <Droplets className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>Collect Cabin Earnings</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Wide Compact Upgrade & Bloom Dock */}
      <div className={hud.dockOuter}>
        {showHint && (
          <div
            className={`rounded-full border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.62)] text-center shadow-sm backdrop-blur-[6px] ${
              isTiny ? 'px-1.5 py-0' : isCompact ? 'px-2 py-0' : 'px-3 py-0.5'
            }`}
          >
            <p
              className={`font-medium text-[#141A17] ${
                isTiny
                  ? 'text-[8.5px]'
                  : isCompact
                    ? 'text-[9.5px]'
                    : isLarge
                      ? 'text-xs'
                      : 'text-[11px]'
              }`}
            >
              {metrics.autoStreamUnlocked
                ? 'Drag in circles to spin · Hold high RPM 5s for Overcharge · Tap lotuses & logs'
                : `Drag in circles to spin by hand · Collect ${AUTO_STREAM_UNLOCK_COST} Dewdrops for Auto-Stream`}
            </p>
          </div>
        )}

        <div className={hud.dockBox}>
          {/* Tab Strip & Collapse Toggle */}
          <div className="flex items-center justify-between gap-1">
            <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('blades');
                  setDockCollapsed(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.tabBtn} ${
                  activeTab === 'blades' && !dockCollapsed
                    ? 'bg-[#386641]/90 text-[#F4EEDC]'
                    : 'bg-[rgba(244,238,220,0.55)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
              >
                <ArrowUpCircle className={hud.pillIcon} strokeWidth={2.3} />
                <span>{isSmall ? 'Blades' : 'Wheel Blades'}</span>
                {anyBladeOrLatchReady && (
                  <span
                    className={`font-mono-tabular rounded bg-[#FFD166] font-bold text-[#141A17] ${hud.tabBadge}`}
                  >
                    Ready
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('sanctuary');
                  setDockCollapsed(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.tabBtn} ${
                  activeTab === 'sanctuary' && !dockCollapsed
                    ? 'bg-[#386641]/90 text-[#F4EEDC]'
                    : 'bg-[rgba(244,238,220,0.55)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
              >
                <Home className={hud.pillIcon} strokeWidth={2.3} />
                <span>{isSmall ? 'Sanctuary' : 'Sanctuary & Waves'}</span>
                {anySanctuaryAffordable && (
                  <span
                    className={`font-mono-tabular rounded bg-[#FFD166] font-bold text-[#141A17] ${hud.tabBadge}`}
                  >
                    Ready
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('landmarks');
                  setDockCollapsed(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.tabBtn} ${
                  activeTab === 'landmarks' && !dockCollapsed
                    ? 'bg-[#985122]/92 text-[#F4EEDC]'
                    : 'bg-[rgba(244,238,220,0.55)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
              >
                <Landmark className={hud.pillIcon} strokeWidth={2.3} />
                <span>{isTiny ? 'Sites' : 'Restorations'}</span>
                {anyRestorationAffordable ? (
                  <span
                    className={`font-mono-tabular rounded bg-[#FFD166] font-bold text-[#141A17] ${hud.tabBadge}`}
                  >
                    Ready
                  </span>
                ) : (
                  <span className={`font-mono-tabular opacity-80 ${hud.cardSub}`}>
                    {totalRestorationStages}/12
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('bloomTree');
                  setDockCollapsed(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.tabBtn} ${
                  activeTab === 'bloomTree' && !dockCollapsed
                    ? 'bg-[#7C4D2B]/90 text-[#F4EEDC]'
                    : 'bg-[rgba(244,238,220,0.55)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
              >
                <GitBranch className={hud.pillIcon} strokeWidth={2.3} />
                <span>{isSmall ? 'Blooms' : 'Sanctuary Blooms'}</span>
                {anyBloomSkillAffordable ? (
                  <span
                    className={`font-mono-tabular rounded bg-[#F48FB1] font-bold text-[#141A17] ${hud.tabBadge}`}
                  >
                    {metrics.availableBlooms}
                  </span>
                ) : (
                  <span className={`font-mono-tabular opacity-80 ${hud.cardSub}`}>
                    {unlockedBloomSkillCount}/8
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('bloom');
                  setDockCollapsed(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center border border-[rgba(20,26,23,0.35)] font-semibold whitespace-nowrap transition-colors ${hud.tabBtn} ${
                  activeTab === 'bloom' && !dockCollapsed
                    ? 'bg-[#D85C8A]/90 text-[#F4EEDC]'
                    : 'bg-[rgba(244,238,220,0.55)] text-[#141A17] hover:bg-[rgba(244,238,220,0.88)]'
                }`}
              >
                <Flower2 className={hud.pillIcon} strokeWidth={2.3} />
                <span>Prestige</span>
                {canBloom && (
                  <span
                    className={`font-mono-tabular rounded bg-[#FFD166] font-bold text-[#141A17] ${hud.tabBadge}`}
                  >
                    +{metrics.bloomsToGain}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              aria-label={dockCollapsed ? 'Expand upgrade dock' : 'Collapse upgrade dock'}
              title={dockCollapsed ? 'Expand dock' : 'Collapse dock'}
              className={`flex shrink-0 cursor-pointer items-center justify-center border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.62)] text-[#141A17] transition-colors hover:bg-[rgba(244,238,220,0.88)] ${hud.ctrlSquare}`}
            >
              {dockCollapsed ? (
                <ChevronUp className={hud.ctrlIcon} strokeWidth={2.4} />
              ) : (
                <ChevronDown className={hud.ctrlIcon} strokeWidth={2.4} />
              )}
            </button>
          </div>

          {/* Active Tab Content */}
          {!dockCollapsed && activeTab === 'blades' && (
            <div
              className={`${hud.drawerWrap} grid ${
                !metrics.autoStreamUnlocked
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {!metrics.autoStreamUnlocked && (
                <div
                  className={`flex items-center justify-between border border-[rgba(20,26,23,0.3)] bg-[rgba(244,238,220,0.55)] ${hud.cardRow}`}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <div
                      className={`flex shrink-0 items-center justify-center border border-[rgba(20,26,23,0.35)] bg-[#4EA8DE] text-[#F4EEDC] ${hud.cardIconBox}`}
                    >
                      <Waves className={hud.pillIcon} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className={`font-display truncate font-bold text-[#141A17] ${hud.cardTitle}`}>
                        Auto-Stream Paddle Latch
                      </div>
                      <div className={`truncate font-medium text-[#386641] ${hud.cardSub}`}>
                        Unlocks gentle stream spin &amp; offline yield
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onUnlockAutoStream}
                    disabled={!canAffordAutoStream}
                    className={`font-mono-tabular flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${hud.actionBtn} ${
                      canAffordAutoStream
                        ? 'cursor-pointer bg-[#FFD166]/90 text-[#141A17] hover:bg-[#FFD166]'
                        : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                    }`}
                  >
                    <Droplets className={hud.pillIcon} strokeWidth={2.4} />
                    <span>Unlock · {AUTO_STREAM_UNLOCK_COST}</span>
                  </button>
                </div>
              )}

              <div
                className={`flex items-center justify-between border border-[rgba(20,26,23,0.28)] bg-[rgba(244,238,220,0.52)] ${hud.cardRow}`}
              >
                <div className="min-w-0 leading-tight">
                  <div className={`flex items-center gap-1 font-semibold text-[#386641] ${hud.cardSub}`}>
                    <span>Tier {currentSpec.tier}/6</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{currentSpec.shortDesc}</span>
                  </div>
                  <div className={`font-display truncate font-bold text-[#141A17] ${hud.cardTitle}`}>
                    {currentSpec.name}
                  </div>
                </div>

                {nextSpec ? (
                  <button
                    type="button"
                    onClick={onUpgradeBlades}
                    disabled={!canAffordBlade}
                    className={`flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${hud.actionBtn} ${
                      canAffordBlade
                        ? 'cursor-pointer bg-[#6A994E]/90 text-[#F4EEDC] hover:bg-[#6A994E]'
                        : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                    }`}
                  >
                    <ArrowUpCircle className={hud.pillIcon} strokeWidth={2.3} />
                    <span>Upgrade {nextSpec.name.split(' ')[1]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular flex items-center gap-0.5">
                      <Droplets className={hud.pillIcon} strokeWidth={2.4} />
                      {nextSpec.cost.toLocaleString()}
                    </span>
                    {(nextSpec.amberSapCost ?? 0) > 0 && (
                      <span
                        className={`font-mono-tabular flex items-center gap-0.5 ${
                          canAffordBlade ? 'text-[#FEF3C7]' : 'text-[#7C4D2B]/70'
                        }`}
                      >
                        <Sparkles
                          className={`${hud.pillIcon} ${
                            canAffordBlade ? 'text-[#FFD166]' : 'text-[#D97706]/70'
                          }`}
                          strokeWidth={2.4}
                        />
                        {(nextSpec.amberSapCost ?? 0).toLocaleString()}
                      </span>
                    )}
                  </button>
                ) : (
                  <div
                    className={`flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] bg-[#FFD166]/85 font-bold text-[#141A17] whitespace-nowrap ${hud.actionBtn}`}
                  >
                    <Sparkles className={`${hud.pillIcon} text-[#7C4D2B]`} strokeWidth={2.3} />
                    <span>Max Turbine</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {!dockCollapsed && activeTab === 'sanctuary' && (
            <div className={hud.drawerWrap}>
              <div className={`flex items-center justify-between gap-2 px-0.5 font-semibold text-[#386641] ${hud.cardSub}`}>
                <span className="flex items-center gap-1">
                  <Users className={`${hud.pillIcon} text-[#7C4D2B]`} strokeWidth={2.3} />
                  <span>Crowd Flow</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-bold text-[#141A17]">
                    ~{metrics.arrivalRatePerMin} / min
                  </span>
                </span>
                <span className="font-mono-tabular text-[#141A17]">
                  Cap {metrics.activeSpriteCap.toLocaleString()} / 1,500
                </span>
              </div>
              <div className={hud.drawerGrid}>
                {SANCTUARY_ORDER.map((key) => {
                  const spec = SANCTUARY_UPGRADES[key];
                  const level = metrics.sanctuaryLevels[key];
                  const isMaxed = level >= spec.maxLevel;
                  const cost = isMaxed ? 0 : spec.costs[level];
                  const sapCost = isMaxed ? 0 : (spec.amberSapCosts?.[level] ?? 0);
                  const canAfford =
                    !isMaxed &&
                    metrics.dewdrops >= cost &&
                    metrics.amberSap >= sapCost;
                  const Icon = getSanctuaryIcon(key);

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between border border-[rgba(20,26,23,0.3)] bg-[rgba(244,238,220,0.52)] transition-colors hover:bg-[rgba(244,238,220,0.78)] ${hud.cardRow}`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <div
                          className={`flex shrink-0 items-center justify-center border border-[rgba(20,26,23,0.35)] bg-[#6A994E] text-[#F4EEDC] ${hud.cardIconBox}`}
                        >
                          <Icon className={hud.pillIcon} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="flex items-center gap-1">
                            <span className={`font-display truncate font-bold text-[#141A17] ${hud.cardTitle}`}>
                              {spec.name}
                            </span>
                            <span className={`font-mono-tabular shrink-0 font-bold text-[#7C4D2B] ${hud.cardSub}`}>
                              Lv {level}/{spec.maxLevel}
                            </span>
                          </div>
                          <div className={`truncate font-medium text-[#386641] ${hud.cardSub}`}>
                            {spec.effectLabel}
                          </div>
                        </div>
                      </div>

                      {isMaxed ? (
                        <span className={`shrink-0 rounded-md border border-[rgba(20,26,23,0.35)] bg-[#FFD166]/85 px-1.5 py-0.5 font-bold text-[#141A17] ${hud.cardSub}`}>
                          Maxed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpgradeSanctuary(key)}
                          disabled={!canAfford}
                          className={`font-mono-tabular flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${hud.actionBtn} ${
                            canAfford
                              ? 'cursor-pointer bg-[#4EA8DE]/90 text-[#F4EEDC] hover:bg-[#4EA8DE]'
                              : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                          }`}
                        >
                          <span className="flex items-center gap-0.5">
                            <Droplets className={hud.pillIcon} strokeWidth={2.4} />
                            <span>{cost.toLocaleString()}</span>
                          </span>
                          {sapCost > 0 && (
                            <span
                              className={`flex items-center gap-0.5 ${
                                canAfford ? 'text-[#FEF3C7]' : 'text-[#7C4D2B]/70'
                              }`}
                            >
                              <Sparkles
                                className={`${hud.pillIcon} ${
                                  canAfford ? 'text-[#FFD166]' : 'text-[#D97706]/70'
                                }`}
                                strokeWidth={2.4}
                              />
                              <span>{sapCost.toLocaleString()}</span>
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!dockCollapsed && activeTab === 'landmarks' && (
            <div className={hud.drawerWrap}>
              <div className={`flex items-center justify-between gap-2 px-0.5 font-semibold text-[#386641] ${hud.cardSub}`}>
                <span className="flex items-center gap-1 text-[#141A17]">
                  <Hammer className={`${hud.pillIcon} text-[#985122]`} strokeWidth={2.3} />
                  <span className="font-display font-bold">
                    Clearing Restorations
                  </span>
                </span>
                <span className="font-mono-tabular text-[#7C4D2B]">
                  {totalRestorationStages}/12 Restored · Kept on Bloom
                </span>
              </div>

              <div className={hud.drawerGrid}>
                {RESTORATION_ORDER.map((key) => {
                  const spec = RESTORATIONS[key];
                  const stage = metrics.restorations[key];
                  const isMaxed = stage >= spec.maxStage;
                  const dewCost = isMaxed ? 0 : spec.dewdropCosts[stage];
                  const sapCost = isMaxed ? 0 : spec.amberSapCosts[stage];
                  const canAfford =
                    !isMaxed &&
                    metrics.dewdrops >= dewCost &&
                    metrics.amberSap >= sapCost;
                  const Icon = getRestorationIcon(key);

                  return (
                    <div
                      key={key}
                      title={`${spec.detail} Current: ${RESTORATION_STAGE_NAMES[stage]}`}
                      className={`flex items-center justify-between border border-[rgba(20,26,23,0.3)] transition-colors ${hud.cardRow} ${
                        isMaxed
                          ? 'bg-[#FFD166]/65'
                          : 'bg-[rgba(244,238,220,0.52)] hover:bg-[rgba(244,238,220,0.78)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <div
                          className={`flex shrink-0 items-center justify-center border border-[rgba(20,26,23,0.35)] ${hud.cardIconBox} ${
                            isMaxed
                              ? 'bg-[#6A994E] text-[#F4EEDC]'
                              : 'bg-[#985122] text-[#F4EEDC]'
                          }`}
                        >
                          <Icon className={hud.pillIcon} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="flex items-center gap-1">
                            <span className={`font-display truncate font-bold text-[#141A17] ${hud.cardTitle}`}>
                              {spec.name}
                            </span>
                            <span className={`font-mono-tabular shrink-0 font-bold text-[#7C4D2B] ${hud.cardSub}`}>
                              {stage}/{spec.maxStage}
                            </span>
                          </div>
                          <div className={`truncate font-medium text-[#386641] ${hud.cardSub}`}>
                            {RESTORATION_STAGE_NAMES[stage]} · {spec.effectLabel}
                          </div>
                        </div>
                      </div>

                      {isMaxed ? (
                        <span className={`flex shrink-0 items-center gap-1 rounded-md border border-[rgba(20,26,23,0.35)] bg-[#6A994E]/90 px-1.5 py-0.5 font-bold text-[#F4EEDC] ${hud.cardSub}`}>
                          <Check className={hud.pillIcon} strokeWidth={2.6} />
                          <span>Restored</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRestoreLandmark(key)}
                          disabled={!canAfford}
                          className={`font-mono-tabular flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${hud.actionBtn} ${
                            canAfford
                              ? 'cursor-pointer bg-[#985122]/92 text-[#F4EEDC] hover:bg-[#985122]'
                              : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                          }`}
                        >
                          <span className="flex items-center gap-0.5">
                            <Droplets className={hud.pillIcon} strokeWidth={2.4} />
                            <span>{dewCost.toLocaleString()}</span>
                          </span>
                          <span
                            className={`flex items-center gap-0.5 ${
                              canAfford ? 'text-[#FEF3C7]' : 'text-[#7C4D2B]/70'
                            }`}
                          >
                            <Sparkles
                              className={`${hud.pillIcon} ${
                                canAfford ? 'text-[#FFD166]' : 'text-[#D97706]/70'
                              }`}
                              strokeWidth={2.4}
                            />
                            <span>{sapCost.toLocaleString()}</span>
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!dockCollapsed && activeTab === 'bloomTree' && (
            <div className={hud.drawerWrap}>
              <div className={`flex items-center justify-between gap-2 px-0.5 font-semibold ${hud.cardSub}`}>
                <div className="flex items-center gap-1 text-[#141A17]">
                  <GitBranch className={`${hud.pillIcon} text-[#D85C8A]`} strokeWidth={2.3} />
                  <span className="font-display font-bold">
                    Permanent Bloom Skills
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[#386641]">
                  <span className="font-mono-tabular font-bold text-[#141A17]">
                    {metrics.availableBlooms} available
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {metrics.activeSpriteCap.toLocaleString()}/1,500
                  </span>
                </div>
              </div>

              <div className={hud.drawerGrid}>
                {BLOOM_SKILL_ORDER.map((key) => {
                  const spec = BLOOM_SKILLS[key];
                  const unlocked = metrics.bloomSkills[key];
                  const canAfford =
                    !unlocked && metrics.availableBlooms >= spec.cost;
                  const Icon = getBloomSkillIcon(key);

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between border border-[rgba(20,26,23,0.3)] transition-colors ${hud.cardRow} ${
                        unlocked
                          ? 'bg-[#FFD166]/65'
                          : 'bg-[rgba(244,238,220,0.52)] hover:bg-[rgba(244,238,220,0.78)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <div
                          className={`flex shrink-0 items-center justify-center border border-[rgba(20,26,23,0.35)] ${hud.cardIconBox} ${
                            unlocked
                              ? 'bg-[#6A994E] text-[#F4EEDC]'
                              : 'bg-[#D85C8A] text-[#F4EEDC]'
                          }`}
                        >
                          <Icon className={hud.pillIcon} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className={`font-display truncate font-bold text-[#141A17] ${hud.cardTitle}`}>
                            {spec.name}
                          </div>
                          <div
                            className={`truncate font-medium text-[#386641] ${hud.cardSub}`}
                            title={spec.detail}
                          >
                            {spec.effectShort}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <span className={`flex shrink-0 items-center gap-1 rounded-md border border-[rgba(20,26,23,0.35)] bg-[#6A994E]/90 px-1.5 py-0.5 font-bold text-[#F4EEDC] ${hud.cardSub}`}>
                          <Check className={hud.pillIcon} strokeWidth={2.6} />
                          <span>Active</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockBloomSkill(key)}
                          disabled={!canAfford}
                          className={`font-mono-tabular flex shrink-0 items-center border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${hud.actionBtn} ${
                            canAfford
                              ? 'cursor-pointer bg-[#D85C8A]/90 text-[#F4EEDC] hover:bg-[#D85C8A]'
                              : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                          }`}
                        >
                          <Flower2 className={hud.pillIcon} strokeWidth={2.4} />
                          <span>{spec.cost}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!dockCollapsed && activeTab === 'bloom' && (
            <div
              className={`${hud.drawerWrap} flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-semibold text-[#386641] ${hud.cardTitle}`}>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className={`font-display font-bold text-[#141A17] ${hud.cardTitle}`}>
                      Blooms: {metrics.sanctuaryBlooms}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#7C4D2B]">
                      ×
                      {(
                        1 +
                        metrics.sanctuaryBlooms * BLOOM_DEW_BONUS_PER_BLOOM
                      ).toFixed(1)}{' '}
                      yield
                    </span>
                    {metrics.availableBlooms > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('bloomTree')}
                          className="cursor-pointer font-bold text-[#B94672] underline underline-offset-2 hover:text-[#98355C]"
                        >
                          Spend {metrics.availableBlooms}
                        </button>
                      </>
                    )}
                  </div>

                  <div className={`flex items-center gap-x-1 font-semibold text-[#386641] ${hud.cardSub}`}>
                    <span
                      className={
                        metrics.sanctuaryBlooms >= 1
                          ? 'font-bold text-[#141A17]'
                          : 'opacity-70'
                      }
                    >
                      1·Rings
                    </span>
                    <span aria-hidden="true">/</span>
                    <span
                      className={
                        metrics.sanctuaryBlooms >= 2
                          ? 'font-bold text-[#141A17]'
                          : 'opacity-70'
                      }
                    >
                      2·Totems
                    </span>
                    <span aria-hidden="true">/</span>
                    <span
                      className={
                        metrics.sanctuaryBlooms >= 3
                          ? 'font-bold text-[#141A17]'
                          : 'opacity-70'
                      }
                    >
                      3·Orbs
                    </span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className={`flex items-center justify-between font-semibold text-[#386641] ${hud.cardSub}`}>
                    <span>Run Dewdrops to Next Bloom</span>
                    <span className="font-mono-tabular text-[#141A17]">
                      {metrics.totalDewdropsEarned.toLocaleString()} /{' '}
                      {metrics.bloomMilestone.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full border border-[rgba(20,26,23,0.3)] bg-[rgba(244,238,220,0.65)]">
                    <div
                      className="h-full bg-[#D85C8A] transition-[width] duration-200"
                      style={{ width: `${Math.round(bloomProgress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onBloomSanctuary}
                disabled={!canBloom}
                className={`flex shrink-0 flex-col items-center justify-center rounded-lg border border-[rgba(20,26,23,0.35)] font-bold whitespace-nowrap transition-colors ${
                  isTiny
                    ? 'min-h-[24px] px-1.5 py-0.5 text-[9px]'
                    : isCompact
                      ? 'min-h-[30px] px-2 py-0.5 text-[10px]'
                      : 'min-h-[36px] px-3 py-1 text-[11px]'
                } ${
                  canBloom
                    ? 'cursor-pointer bg-[#D85C8A]/90 text-[#F4EEDC] hover:bg-[#D85C8A]'
                    : 'cursor-not-allowed bg-[rgba(244,238,220,0.45)] text-[#141A17]/45'
                }`}
              >
                <span className="flex items-center gap-1">
                  <Flower2 className={hud.pillIcon} strokeWidth={2.3} />
                  <span>
                    {canBloom
                      ? `Bloom Sanctuary (+${metrics.bloomsToGain})`
                      : 'Reach Milestone'}
                  </span>
                </span>
                <span className={`font-medium opacity-90 ${hud.cardSub}`}>
                  Reset for +{Math.round(BLOOM_DEW_BONUS_PER_BLOOM * 100)}%
                  Dewdrops
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
