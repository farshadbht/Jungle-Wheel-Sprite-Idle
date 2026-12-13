import { useState } from 'react';
import {
  Check,
  Cog,
  Droplets,
  Eye,
  EyeOff,
  Flower2,
  Gauge,
  GitBranch,
  Home,
  Landmark,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BLADE_TIERS,
  BLOOM_SKILLS,
  BloomSkillKey,
  DENSITY_CAPS,
  DensityPreset,
  GAME_SPEEDS,
  GameMetrics,
  GameSpeed,
  HUD_SCALES,
  HudScale,
  MILESTONES,
  MilestoneSpec,
  RESTORATIONS,
  RestorationKey,
} from '../game/types';

interface MainMenuModalProps {
  metrics: GameMetrics;
  muted: boolean;
  onToggleMute: () => void;
  sfxVolume: number;
  onChangeSfxVolume: (volume: number) => void;
  autoZoom: boolean;
  onToggleAutoZoom: () => void;
  onResetCameraView: () => void;
  densityPreset: DensityPreset;
  onChangeDensityPreset: (preset: DensityPreset) => void;
  hudScale: HudScale;
  onChangeHudScale: (scale: HudScale) => void;
  showFloatingPopups: boolean;
  onToggleFloatingPopups: () => void;
  gameSpeed: GameSpeed;
  onChangeGameSpeed: (speed: GameSpeed) => void;
  onSaveNow: () => void;
  onHardReset: () => void;
  onResume: () => void;
}

const SPEED_LABELS: Record<GameSpeed, string> = {
  1: 'Default',
  2: 'Brisk',
  3: 'Fast',
};

const DENSITY_ORDER: DensityPreset[] = ['performance', 'balanced', 'ultra'];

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

export function MainMenuModal({
  metrics,
  muted,
  onToggleMute,
  sfxVolume,
  onChangeSfxVolume,
  autoZoom,
  onToggleAutoZoom,
  onResetCameraView,
  densityPreset,
  onChangeDensityPreset,
  hudScale,
  onChangeHudScale,
  showFloatingPopups,
  onToggleFloatingPopups,
  gameSpeed,
  onChangeGameSpeed,
  onSaveNow,
  onHardReset,
  onResume,
}: MainMenuModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const isTinyModal = hudScale === 'tiny';
  const isCompactModal = hudScale === 'compact' || isTinyModal;
  const isLargeModal = hudScale === 'large';

  const unlockedSkillCount = (
    Object.keys(BLOOM_SKILLS) as BloomSkillKey[]
  ).filter((k) => metrics.bloomSkills[k]).length;
  const totalRestorationStages = (
    Object.keys(RESTORATIONS) as RestorationKey[]
  ).reduce((sum, k) => sum + metrics.restorations[k], 0);
  const currentBladeSpec = BLADE_TIERS[metrics.bladeTier];

  const handleManualSave = () => {
    onSaveNow();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sanctuary Menu & Settings"
      onClick={onResume}
      className="safe-modal-pad fixed inset-0 z-40 flex items-center justify-center bg-[#141A17]/38"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border border-[rgba(20,26,23,0.4)] bg-[rgba(244,238,220,0.9)] shadow-xl backdrop-blur-[6px] ${
          isTinyModal
            ? 'max-w-[500px]'
            : isCompactModal
              ? 'max-w-[560px]'
              : isLargeModal
                ? 'max-w-[700px]'
                : 'max-w-[640px]'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(20,26,23,0.2)] bg-[rgba(234,224,197,0.72)] ${
            isTinyModal
              ? 'px-2.5 py-1.5'
              : isCompactModal
                ? 'px-3 py-2'
                : isLargeModal
                  ? 'px-5 py-4'
                  : 'px-4 py-3 sm:px-5 sm:py-3.5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(20,26,23,0.35)] bg-[#386641] text-[#F4EEDC]">
              <Home className="h-4 w-4" strokeWidth={2.3} />
            </div>
            <div className="leading-tight">
              <h2 className="font-display text-base font-extrabold text-[#141A17] sm:text-lg">
                Sanctuary Menu
              </h2>
              <p className="text-[11px] font-semibold text-[#386641]">
                Settings, Stats &amp; Save Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResume}
              className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[rgba(20,26,23,0.35)] bg-[#6A994E] px-3 py-1 text-xs font-bold text-[#F4EEDC] transition-colors hover:bg-[#5E8C44]"
            >
              <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2.3} />
              <span>Resume Sanctuary</span>
            </button>

            <button
              type="button"
              onClick={onResume}
              aria-label="Close menu"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[rgba(20,26,23,0.35)] bg-[rgba(244,238,220,0.72)] text-[#141A17] transition-colors hover:bg-[rgba(244,238,220,0.95)]"
            >
              <X className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className={`touch-pan-y overflow-y-auto ${
            isTinyModal
              ? 'space-y-2 p-2'
              : isCompactModal
                ? 'space-y-2.5 p-2.5'
                : isLargeModal
                  ? 'space-y-5 p-5 sm:p-6'
                  : 'space-y-4 p-4 sm:p-5'
          }`}
        >
          {/* 1. Settings & Controls */}
          <section
            className={`rounded-2xl border-2 border-[#141A17] bg-[#E8DEC3] ${
              isTinyModal
                ? 'space-y-1.5 p-2'
                : isCompactModal
                  ? 'space-y-2 p-2.5'
                  : isLargeModal
                    ? 'space-y-3.5 p-4 sm:p-5'
                    : 'space-y-3 p-3.5 sm:p-4'
            }`}
          >
            <h3 className="font-display text-sm font-extrabold text-[#141A17]">
              Settings &amp; Controls
            </h3>

            {/* Master Audio & SFX Volume */}
            <div className="flex flex-col gap-2.5 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex min-h-[36px] shrink-0 cursor-pointer items-center gap-2 rounded-lg border-2 border-[#141A17] px-3 py-1 text-xs font-bold transition-transform active:translate-y-0.5 ${
                  muted
                    ? 'bg-[#DDD3B8] text-[#141A17]'
                    : 'bg-[#4EA8DE] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                }`}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" strokeWidth={2.3} />
                ) : (
                  <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                )}
                <span>{muted ? 'Master Sound: Muted' : 'Master Sound: On'}</span>
              </button>

              <div className="flex flex-1 items-center gap-3 sm:max-w-[260px]">
                <label
                  htmlFor="sfx-volume-slider"
                  className="shrink-0 text-xs font-bold text-[#386641]"
                >
                  SFX Vol
                </label>
                <input
                  id="sfx-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(sfxVolume * 100)}
                  onChange={(e) =>
                    onChangeSfxVolume(Number(e.target.value) / 100)
                  }
                  className="h-2 w-full cursor-pointer accent-[#386641]"
                />
                <span className="font-mono-tabular w-9 shrink-0 text-right text-xs font-bold text-[#141A17]">
                  {Math.round(sfxVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Camera Zoom Mode & Reset */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3">
              <div className="leading-tight">
                <div className="text-xs font-bold text-[#141A17]">
                  Camera Zoom Mode
                </div>
                <div className="text-[11px] font-medium text-[#386641]">
                  Scroll wheel or pinch to zoom manually anytime
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleAutoZoom}
                  className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#141A17] px-3 py-1 text-xs font-bold transition-transform active:translate-y-0.5 ${
                    autoZoom
                      ? 'bg-[#6A994E] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                      : 'bg-[#FFD166] text-[#141A17] shadow-[0_2px_0_#141A17]'
                  }`}
                >
                  <ZoomIn className="h-3.5 w-3.5" strokeWidth={2.4} />
                  <span>{autoZoom ? 'Auto-Framing' : 'Manual Wheel'}</span>
                </button>

                <button
                  type="button"
                  onClick={onResetCameraView}
                  className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#141A17] bg-[#E5DAC0] px-3 py-1 text-xs font-bold text-[#141A17] hover:bg-[#DDD0B1] active:translate-y-0.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.3} />
                  <span>Reset View</span>
                </button>
              </div>
            </div>

            {/* Graphics / Crowd Density Cap */}
            <div className="space-y-2 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#141A17]">
                  <Users className="h-3.5 w-3.5 text-[#386641]" strokeWidth={2.4} />
                  <span>Crowd Density Cap</span>
                </div>
                <span className="font-mono-tabular text-[11px] font-semibold text-[#386641]">
                  Current limit: {DENSITY_CAPS[densityPreset].cap.toLocaleString()} sprites
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {DENSITY_ORDER.map((preset) => {
                  const spec = DENSITY_CAPS[preset];
                  const active = densityPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeDensityPreset(preset)}
                      className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-[#141A17] px-2 py-1.5 text-center transition-transform active:translate-y-0.5 ${
                        active
                          ? 'bg-[#386641] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                          : 'bg-[#E5DAC0] text-[#141A17] hover:bg-[#DDD0B1]'
                      }`}
                    >
                      <span className="text-xs font-bold">{spec.label}</span>
                      <span className="font-mono-tabular text-[10px] opacity-90">
                        {spec.cap.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simulation Speed Selector */}
            <div className="space-y-2 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#141A17]">
                  <Gauge className="h-3.5 w-3.5 text-[#386641]" strokeWidth={2.4} />
                  <span>Simulation Speed</span>
                </div>
                <span className="font-mono-tabular text-[11px] font-semibold text-[#386641]">
                  Current pace: {gameSpeed}x ({SPEED_LABELS[gameSpeed]})
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {GAME_SPEEDS.map((spd) => {
                  const active = gameSpeed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onChangeGameSpeed(spd)}
                      aria-pressed={active}
                      className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-[#141A17] px-2 py-1.5 text-center transition-transform active:translate-y-0.5 ${
                        active
                          ? 'bg-[#386641] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                          : 'bg-[#E5DAC0] text-[#141A17] hover:bg-[#DDD0B1]'
                      }`}
                    >
                      <span className="font-mono-tabular text-xs font-bold">
                        {spd}x
                      </span>
                      <span className="text-[10px] opacity-90">
                        {SPEED_LABELS[spd]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* HUD Size Selector */}
            <div className="space-y-2 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#141A17]">
                  <SlidersHorizontal
                    className="h-3.5 w-3.5 text-[#386641]"
                    strokeWidth={2.4}
                  />
                  <span>HUD Size</span>
                </div>
                <span className="text-[11px] font-semibold text-[#386641]">
                  Current: {HUD_SCALES.find((o) => o.value === hudScale)?.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {HUD_SCALES.map((opt) => {
                  const active = hudScale === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeHudScale(opt.value)}
                      aria-pressed={active}
                      className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-[#141A17] px-2 py-1.5 text-center transition-transform active:translate-y-0.5 ${
                        active
                          ? 'bg-[#386641] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                          : 'bg-[#E5DAC0] text-[#141A17] hover:bg-[#DDD0B1]'
                      }`}
                    >
                      <span className="text-xs font-bold">{opt.label}</span>
                      <span className="text-[10px] opacity-90">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floating Numbers Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] p-3">
              <div className="leading-tight">
                <div className="text-xs font-bold text-[#141A17]">
                  Floating Numbers &amp; Bounce Popups
                </div>
                <div className="text-[11px] font-medium text-[#386641]">
                  Display +Dewdrop and Canopy Bounce popups in 3D space
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleFloatingPopups}
                className={`flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#141A17] px-3 py-1 text-xs font-bold transition-transform active:translate-y-0.5 ${
                  showFloatingPopups
                    ? 'bg-[#6A994E] text-[#F2E8CF] shadow-[0_2px_0_#141A17]'
                    : 'bg-[#DDD3B8] text-[#141A17]'
                }`}
              >
                {showFloatingPopups ? (
                  <Eye className="h-3.5 w-3.5" strokeWidth={2.4} />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={2.4} />
                )}
                <span>{showFloatingPopups ? 'Shown' : 'Hidden'}</span>
              </button>
            </div>
          </section>

          {/* 2. Sanctuary Stats & Milestones */}
          <section className="space-y-3 rounded-2xl border-2 border-[#141A17] bg-[#E8DEC3] p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-[#141A17]">
                Sanctuary Stats &amp; Milestones
              </h3>
              <span className="font-mono-tabular text-[11px] font-bold text-[#386641]">
                {metrics.unlockedMilestones.length}/{MILESTONES.length} unlocked (+
                {Math.round(metrics.milestoneBonusPct * 100)}% yield)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#386641]">
                  <Home className="h-3 w-3" strokeWidth={2.4} />
                  <span>Lifetime Sprites</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {metrics.totalAdmissions.toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#7C4D2B]">
                  <Sparkles className="h-3 w-3" strokeWidth={2.4} />
                  <span>Best Bounce</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  ×{metrics.bestBounceCombo}
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#D85C8A]">
                  <Flower2 className="h-3 w-3" strokeWidth={2.4} />
                  <span>Blooms</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {metrics.sanctuaryBlooms}
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#4EA8DE]">
                  <Droplets className="h-3 w-3" strokeWidth={2.4} />
                  <span>Yield Mult</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  ×{metrics.dewdropMultiplier.toFixed(1)}
                </div>
              </div>

              <div
                className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2"
                title={`Current turbine: ${currentBladeSpec.name}`}
              >
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#386641]">
                  <Cog className="h-3 w-3" strokeWidth={2.4} />
                  <span>Wheel Tier</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {metrics.bladeTier}/6
                </div>
              </div>

              <div
                className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2"
                title="Lifetime Amber Sap refined from 3+ bounces & Acorns"
              >
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#D97706]">
                  <Sparkles className="h-3 w-3" strokeWidth={2.4} />
                  <span>Amber Sap</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {metrics.totalAmberSapEarned.toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#7C4D2B]">
                  <GitBranch className="h-3 w-3" strokeWidth={2.4} />
                  <span>Bloom Skills</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {unlockedSkillCount}/8
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#985122]">
                  <Landmark className="h-3 w-3" strokeWidth={2.4} />
                  <span>Restorations</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#141A17]">
                  {totalRestorationStages}/12
                </div>
              </div>
            </div>

            <div className="max-h-[190px] space-y-1.5 overflow-y-auto pr-1">
              {MILESTONES.map((m) => {
                const unlocked = metrics.unlockedMilestones.includes(m.id);
                const current = Math.min(
                  m.target,
                  getMilestoneProgress(m, metrics)
                );
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border-2 border-[#141A17] px-2.5 py-1.5 ${
                      unlocked ? 'bg-[#FFD166]/75' : 'bg-[#F2E8CF]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#141A17] ${
                          unlocked
                            ? 'bg-[#6A994E] text-[#F2E8CF]'
                            : 'bg-[#DDD3B8] text-[#141A17]/50'
                        }`}
                      >
                        {unlocked ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                        ) : (
                          <Trophy className="h-3 w-3" strokeWidth={2.4} />
                        )}
                      </div>
                      <div className="min-w-0 leading-tight">
                        <div className="font-display truncate text-xs font-bold text-[#141A17]">
                          {m.name}
                        </div>
                        <div className="truncate text-[10px] font-medium text-[#386641]">
                          {m.description}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right leading-tight">
                      <div className="font-mono-tabular text-[11px] font-bold text-[#7C4D2B]">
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
          </section>

          {/* 3. Save Management */}
          <section className="space-y-2.5 rounded-2xl border-2 border-[#141A17] bg-[#E8DEC3] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-[#141A17]">
                Save Management
              </h3>
              <span className="text-[11px] font-semibold text-[#386641]">
                Auto-saved locally every 4 seconds
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleManualSave}
                className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#141A17] bg-[#6A994E] px-3.5 py-1.5 text-xs font-bold text-[#F2E8CF] shadow-[0_2px_0_#141A17] hover:bg-[#5E8C44] active:translate-y-0.5"
              >
                {savedFeedback ? (
                  <Check className="h-4 w-4" strokeWidth={2.6} />
                ) : (
                  <Save className="h-4 w-4" strokeWidth={2.3} />
                )}
                <span>{savedFeedback ? 'Saved to Browser!' : 'Save Now'}</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#141A17] bg-[#F5D6BA] px-3.5 py-1.5 text-xs font-bold text-[#7C2D12] shadow-[0_2px_0_#141A17] hover:bg-[#EEBF97] active:translate-y-0.5"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.3} />
                  <span>Hard Reset Save</span>
                </button>
              ) : (
                <div className="flex flex-1 flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#141A17] bg-[#F5D6BA] px-3 py-1.5">
                  <span className="text-[11px] font-bold text-[#7C2D12]">
                    Erase all Dewdrops, Blooms, upgrades &amp; milestones?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer rounded-lg border-2 border-[#141A17] bg-[#F2E8CF] px-2.5 py-1 text-xs font-bold text-[#141A17]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onHardReset();
                        setConfirmReset(false);
                        onResume();
                      }}
                      className="cursor-pointer rounded-lg border-2 border-[#141A17] bg-[#C94C38] px-2.5 py-1 text-xs font-bold text-[#F2E8CF]"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
