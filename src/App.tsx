import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { MainMenuModal } from './components/MainMenuModal';
import { TitleIntro } from './components/TitleIntro';
import { soundEngine } from './game/audio';
import {
  DEFAULT_BLOOM_SKILLS,
  DEFAULT_RESTORATIONS,
  computeMilestoneBonusPct,
  computeOfflineEarnings,
  loadGameState,
} from './game/persistence';
import {
  BLOOM_DEW_BONUS_PER_BLOOM,
  BloomSkillKey,
  DENSITY_CAPS,
  DensityPreset,
  FloatingPopup,
  GameMetrics,
  GameSpeed,
  HEARTH_DEW_BONUS_PER_LEVEL,
  HudScale,
  OfflineEarnings,
  RestorationKey,
  SanctuaryUpgradeKey,
  getArrivalRatePerMin,
  getBloomMilestoneForCount,
  getDefaultDensityPreset,
  getDefaultHudScale,
} from './game/types';

export default function App() {
  const initialSave = useMemo(() => loadGameState(), []);
  const initialOffline = useMemo(
    () => (initialSave ? computeOfflineEarnings(initialSave) : null),
    [initialSave]
  );

  const [showTitleIntro, setShowTitleIntro] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const [autoStreamUnlocked, setAutoStreamUnlocked] = useState(
    initialSave?.autoStreamUnlocked ?? false
  );
  const [autoSpin, setAutoSpin] = useState(
    initialSave
      ? initialSave.autoStreamUnlocked && initialSave.autoSpin
      : false
  );
  const [autoZoom, setAutoZoom] = useState(true);
  const [muted, setMuted] = useState(() => {
    const m = initialSave?.muted ?? false;
    soundEngine.setMuted(m);
    return m;
  });
  const [sfxVolume, setSfxVolume] = useState(() => {
    const v = initialSave?.sfxVolume ?? 0.8;
    soundEngine.setVolume(v);
    return v;
  });
  const defaultDensity = useMemo(() => getDefaultDensityPreset(), []);
  const defaultHudScale = useMemo(() => getDefaultHudScale(), []);
  const [densityPreset, setDensityPreset] = useState<DensityPreset>(
    initialSave?.densityPreset ?? defaultDensity
  );
  const [hudScale, setHudScale] = useState<HudScale>(
    initialSave?.hudScale ?? defaultHudScale
  );
  const [showFloatingPopups, setShowFloatingPopups] = useState(
    initialSave?.showFloatingPopups ?? true
  );
  const [gameSpeed, setGameSpeed] = useState<GameSpeed>(
    initialSave?.gameSpeed ?? 1
  );

  const [showHint, setShowHint] = useState(!initialSave);
  const [zenMode, setZenMode] = useState(false);

  const showTitleIntroRef = useRef(true);
  const menuOpenRef = useRef(false);
  const zenModeRef = useRef(false);
  const showFloatingPopupsRef = useRef(showFloatingPopups);
  showTitleIntroRef.current = showTitleIntro;
  menuOpenRef.current = menuOpen;
  zenModeRef.current = zenMode;
  showFloatingPopupsRef.current = showFloatingPopups;

  const [offlineEarnings, setOfflineEarnings] =
    useState<OfflineEarnings | null>(initialOffline);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  const upgradeFnRef = useRef<(() => boolean) | null>(null);
  const unlockAutoStreamFnRef = useRef<(() => boolean) | null>(null);
  const setDensityPresetFnRef = useRef<((preset: DensityPreset) => void) | null>(
    null
  );
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const saveNowFnRef = useRef<(() => void) | null>(null);
  const sanctuaryUpgradeFnRef = useRef<
    ((key: SanctuaryUpgradeKey) => boolean) | null
  >(null);
  const unlockBloomSkillFnRef = useRef<
    ((key: BloomSkillKey) => boolean) | null
  >(null);
  const restoreLandmarkFnRef = useRef<
    ((key: RestorationKey) => boolean) | null
  >(null);
  const bloomFnRef = useRef<(() => boolean) | null>(null);
  const collectOfflineFnRef = useRef<((amount: number) => void) | null>(null);
  const hardResetFnRef = useRef<(() => void) | null>(null);

  const [metrics, setMetrics] = useState<GameMetrics>(() => {
    const unlocked = initialSave?.unlockedMilestones ?? [];
    const bonusPct = computeMilestoneBonusPct(unlocked);
    const hearth = initialSave?.cabinUpgrades.hearth ?? 0;
    const arrival = initialSave?.arrivalUpgrades ?? 0;
    const blooms = initialSave?.sanctuaryBlooms ?? 0;
    const skills = initialSave?.bloomSkills
      ? { ...initialSave.bloomSkills }
      : { ...DEFAULT_BLOOM_SKILLS };
    const initialPreset: DensityPreset =
      initialSave?.densityPreset ?? defaultDensity;
    return {
      spritesAdmitted: initialSave?.spritesAdmitted ?? 0,
      totalAdmissions: initialSave?.totalAdmissions ?? 0,
      dewdrops: initialSave?.dewdrops ?? 0,
      totalDewdropsEarned: initialSave?.totalDewdropsEarned ?? 0,
      amberSap: initialSave?.amberSap ?? 0,
      totalAmberSapEarned: initialSave?.totalAmberSapEarned ?? 0,
      rpm: 0,
      canopyCombo: 0,
      bestBounceCombo: initialSave?.bestBounceCombo ?? 0,
      canopyComboExpiresAt: 0,
      isSpinningFast: false,
      bladeTier: initialSave?.bladeTier ?? 1,
      activeWaveLabel: null,
      activeEvent: null,
      sanctuaryLevels: {
        arrival,
        path: initialSave?.cabinUpgrades.path ?? 0,
        sluice: initialSave?.cabinUpgrades.sluice ?? 0,
        hearth,
      },
      sanctuaryBlooms: blooms,
      availableBlooms: initialSave?.availableBlooms ?? blooms,
      bloomSkills: skills,
      restorations: initialSave?.restorations
        ? { ...initialSave.restorations }
        : { ...DEFAULT_RESTORATIONS },
      bloomMilestone: getBloomMilestoneForCount(blooms),
      bloomsToGain: 0,
      dewdropMultiplier:
        (1 + hearth * HEARTH_DEW_BONUS_PER_LEVEL) *
        (1 + blooms * BLOOM_DEW_BONUS_PER_BLOOM) *
        (1 + bonusPct) *
        (skills.sanctuaryRelic ? 2.25 : 1),
      unlockedMilestones: unlocked,
      milestoneBonusPct: bonusPct,
      activeSpriteCap: DENSITY_CAPS[initialPreset].cap,
      petalFrenzyRemaining: 0,
      canoeSurgeRemaining: 0,
      overchargeProgress: 0,
      autoStreamUnlocked: initialSave?.autoStreamUnlocked ?? false,
      arrivalRatePerMin: getArrivalRatePerMin(arrival, false),
    };
  });

  const handleMetricsUpdate = useCallback((next: GameMetrics) => {
    setMetrics(next);
    setAutoStreamUnlocked((prev) =>
      prev === next.autoStreamUnlocked ? prev : next.autoStreamUnlocked
    );
  }, []);

  const requestMobileBrowserFullscreen = useCallback(() => {
    if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return;
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    if (isStandalone || doc.fullscreenElement || doc.webkitFullscreenElement) {
      return;
    }
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (typeof el.requestFullscreen === 'function') {
        Promise.resolve(
          el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions)
        )
          .catch(() => el.requestFullscreen())
          .catch(() => {
            // Ignore if browser or iframe blocks fullscreen
          });
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        Promise.resolve(el.webkitRequestFullscreen()).catch(() => {
          // Ignore
        });
      }
    } catch {
      // Ignore
    }
  }, []);

  const handleEnterSanctuary = useCallback(() => {
    if (!showTitleIntroRef.current) return;
    soundEngine.unlock();
    soundEngine.playEnterSanctuary();
    requestMobileBrowserFullscreen();
    setShowTitleIntro(false);
  }, [requestMobileBrowserFullscreen]);

  const handleToggleAutoSpin = useCallback(() => {
    soundEngine.unlock();
    setAutoSpin((prev) => !prev);
  }, []);

  const handleUnlockAutoStream = useCallback(() => {
    soundEngine.unlock();
    if (unlockAutoStreamFnRef.current?.()) {
      setAutoStreamUnlocked(true);
      setAutoSpin(true);
    }
  }, []);

  const handleToggleAutoZoom = useCallback(() => {
    soundEngine.unlock();
    setAutoZoom((prev) => !prev);
  }, []);

  const handleResetCameraView = useCallback(() => {
    soundEngine.unlock();
    resetCameraFnRef.current?.();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeSfxVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setSfxVolume(clamped);
    soundEngine.setVolume(clamped);
    if (clamped > 0) {
      soundEngine.unlock();
    }
  }, []);

  const handleChangeDensityPreset = useCallback((preset: DensityPreset) => {
    setDensityPreset(preset);
    setDensityPresetFnRef.current?.(preset);
  }, []);

  const handleChangeHudScale = useCallback((scale: HudScale) => {
    setHudScale(scale);
  }, []);

  const handleToggleFloatingPopups = useCallback(() => {
    setShowFloatingPopups((prev) => {
      const next = !prev;
      if (!next) setPopups([]);
      return next;
    });
  }, []);

  const handleChangeGameSpeed = useCallback((speed: GameSpeed) => {
    soundEngine.unlock();
    setGameSpeed(speed);
  }, []);

  const handleSaveNow = useCallback(() => {
    saveNowFnRef.current?.();
  }, []);

  const handleUserSpun = useCallback(() => {
    setShowHint(false);
  }, []);

  const handleToggleZenMode = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      if (next) {
        setPopups([]);
        setMenuOpen(false);
      }
      return next;
    });
  }, []);

  const registerUpgradeFn = useCallback((fn: () => boolean) => {
    upgradeFnRef.current = fn;
  }, []);

  const registerUnlockAutoStreamFn = useCallback((fn: () => boolean) => {
    unlockAutoStreamFnRef.current = fn;
  }, []);

  const registerSetDensityPresetFn = useCallback(
    (fn: (preset: DensityPreset) => void) => {
      setDensityPresetFnRef.current = fn;
    },
    []
  );

  const registerResetCameraFn = useCallback((fn: () => void) => {
    resetCameraFnRef.current = fn;
  }, []);

  const registerSaveNowFn = useCallback((fn: () => void) => {
    saveNowFnRef.current = fn;
  }, []);

  const registerSanctuaryUpgradeFn = useCallback(
    (fn: (key: SanctuaryUpgradeKey) => boolean) => {
      sanctuaryUpgradeFnRef.current = fn;
    },
    []
  );

  const registerUnlockBloomSkillFn = useCallback(
    (fn: (key: BloomSkillKey) => boolean) => {
      unlockBloomSkillFnRef.current = fn;
    },
    []
  );

  const registerRestoreLandmarkFn = useCallback(
    (fn: (key: RestorationKey) => boolean) => {
      restoreLandmarkFnRef.current = fn;
    },
    []
  );

  const registerBloomFn = useCallback((fn: () => boolean) => {
    bloomFnRef.current = fn;
  }, []);

  const registerCollectOfflineFn = useCallback(
    (fn: (amount: number) => void) => {
      collectOfflineFnRef.current = fn;
    },
    []
  );

  const registerHardResetFn = useCallback((fn: () => void) => {
    hardResetFnRef.current = fn;
  }, []);

  const handleUpgradeBlades = useCallback(() => {
    soundEngine.unlock();
    upgradeFnRef.current?.();
  }, []);

  const handleUpgradeSanctuary = useCallback((key: SanctuaryUpgradeKey) => {
    soundEngine.unlock();
    sanctuaryUpgradeFnRef.current?.(key);
  }, []);

  const handleUnlockBloomSkill = useCallback((key: BloomSkillKey) => {
    soundEngine.unlock();
    unlockBloomSkillFnRef.current?.(key);
  }, []);

  const handleRestoreLandmark = useCallback((key: RestorationKey) => {
    soundEngine.unlock();
    restoreLandmarkFnRef.current?.(key);
  }, []);

  const handleBloomSanctuary = useCallback(() => {
    soundEngine.unlock();
    if (bloomFnRef.current?.()) {
      const keepAuto = metrics.bloomSkills.everflowLatch;
      setAutoStreamUnlocked(keepAuto);
      setAutoSpin(keepAuto);
    }
  }, [metrics.bloomSkills.everflowLatch]);

  const handleCollectOffline = useCallback(() => {
    soundEngine.unlock();
    if (!offlineEarnings) return;
    collectOfflineFnRef.current?.(offlineEarnings.dewdrops);
    setOfflineEarnings(null);
  }, [offlineEarnings]);

  const handleHardReset = useCallback(() => {
    soundEngine.unlock();
    hardResetFnRef.current?.();
    setAutoStreamUnlocked(false);
    setAutoSpin(false);
    setAutoZoom(true);
    setOfflineEarnings(null);
    setShowHint(true);
  }, []);

  const handleSpawnPopup = useCallback((popup: FloatingPopup) => {
    if (
      showTitleIntroRef.current ||
      zenModeRef.current ||
      !showFloatingPopupsRef.current
    ) {
      return;
    }
    setPopups((prev) => {
      const trimmed = prev.length >= 16 ? prev.slice(prev.length - 15) : prev;
      return [...trimmed, popup];
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showTitleIntroRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (zenModeRef.current) {
          setZenMode(false);
        } else {
          setMenuOpen((prev) => !prev);
        }
      } else if ((e.key === 'h' || e.key === 'H') && !menuOpenRef.current) {
        handleToggleZenMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleZenMode]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      setPopups((prev) => {
        if (prev.length === 0) return prev;
        const filtered = prev.filter((p) => now - p.createdAt < 1150);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 220);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const flushSave = () => {
      saveNowFnRef.current?.();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSave();
      }
    };
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const onFirstInteraction = () => {
      requestMobileBrowserFullscreen();
    };
    window.addEventListener('touchend', onFirstInteraction, {
      once: true,
      passive: true,
    });
    window.addEventListener('click', onFirstInteraction, {
      once: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('touchend', onFirstInteraction);
      window.removeEventListener('click', onFirstInteraction);
    };
  }, [requestMobileBrowserFullscreen]);

  return (
    <main className="fixed inset-0 h-dvh w-dvw touch-none overflow-hidden bg-[#26492D] select-none">
      <GameCanvas
        initialSave={initialSave}
        autoStreamUnlocked={autoStreamUnlocked}
        autoSpin={autoSpin}
        muted={muted}
        sfxVolume={sfxVolume}
        densityPreset={densityPreset}
        hudScale={hudScale}
        showFloatingPopups={showFloatingPopups}
        gameSpeed={gameSpeed}
        autoZoom={autoZoom}
        onAutoZoomChange={setAutoZoom}
        onMetricsUpdate={handleMetricsUpdate}
        onSpawnPopup={handleSpawnPopup}
        onUserSpun={handleUserSpun}
        registerUpgradeFn={registerUpgradeFn}
        registerUnlockAutoStreamFn={registerUnlockAutoStreamFn}
        registerSetDensityPresetFn={registerSetDensityPresetFn}
        registerResetCameraFn={registerResetCameraFn}
        registerSaveNowFn={registerSaveNowFn}
        registerSanctuaryUpgradeFn={registerSanctuaryUpgradeFn}
        registerUnlockBloomSkillFn={registerUnlockBloomSkillFn}
        registerRestoreLandmarkFn={registerRestoreLandmarkFn}
        registerBloomFn={registerBloomFn}
        registerCollectOfflineFn={registerCollectOfflineFn}
        registerHardResetFn={registerHardResetFn}
      />

      {showTitleIntro ? (
        <TitleIntro savedGame={initialSave} onEnter={handleEnterSanctuary} />
      ) : (
        <GameHUD
          metrics={metrics}
          hudScale={hudScale}
          autoSpin={autoSpin}
          onToggleAutoSpin={handleToggleAutoSpin}
          onUnlockAutoStream={handleUnlockAutoStream}
          autoZoom={autoZoom}
          onToggleAutoZoom={handleToggleAutoZoom}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenMenu={() => setMenuOpen(true)}
          onUpgradeBlades={handleUpgradeBlades}
          onUpgradeSanctuary={handleUpgradeSanctuary}
          onUnlockBloomSkill={handleUnlockBloomSkill}
          onRestoreLandmark={handleRestoreLandmark}
          onBloomSanctuary={handleBloomSanctuary}
          offlineEarnings={offlineEarnings}
          onCollectOffline={handleCollectOffline}
          popups={popups}
          showHint={showHint}
          zenMode={zenMode}
          onToggleZenMode={handleToggleZenMode}
          gameSpeed={gameSpeed}
          onChangeGameSpeed={handleChangeGameSpeed}
        />
      )}

      {!showTitleIntro && menuOpen && (
        <MainMenuModal
          metrics={metrics}
          muted={muted}
          onToggleMute={handleToggleMute}
          sfxVolume={sfxVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          autoZoom={autoZoom}
          onToggleAutoZoom={handleToggleAutoZoom}
          onResetCameraView={handleResetCameraView}
          densityPreset={densityPreset}
          onChangeDensityPreset={handleChangeDensityPreset}
          hudScale={hudScale}
          onChangeHudScale={handleChangeHudScale}
          showFloatingPopups={showFloatingPopups}
          onToggleFloatingPopups={handleToggleFloatingPopups}
          gameSpeed={gameSpeed}
          onChangeGameSpeed={handleChangeGameSpeed}
          onSaveNow={handleSaveNow}
          onHardReset={handleHardReset}
          onResume={() => setMenuOpen(false)}
        />
      )}
    </main>
  );
}
