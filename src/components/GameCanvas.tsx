import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PALETTE, resetPaletteCaches } from '../game/palette';
import { buildJungleEnvironment } from '../game/sceneEnvironment';
import { buildWaterwheel } from '../game/waterwheel';
import { buildSpritesEngine } from '../game/spritesEngine';
import { buildStreamSurprises } from '../game/streamSurprises';
import { buildForestWildlife } from '../game/wildlife';
import { buildClearingDetails } from '../game/clearingDetails';
import {
  BLADE_TIERS,
  BLOOM_SKILLS,
  BladeTier,
  BloomSkillKey,
  DensityPreset,
  FloatingPopup,
  GameMetrics,
  GameSpeed,
  HudScale,
  RESTORATIONS,
  RESTORATION_STAGE_NAMES,
  RestorationKey,
  SANCTUARY_UPGRADES,
  SanctuaryUpgradeKey,
  WorldPopupEvent,
} from '../game/types';
import { soundEngine } from '../game/audio';
import {
  SavedGameState,
  clearGameState,
  saveGameState,
} from '../game/persistence';

interface GameCanvasProps {
  initialSave: SavedGameState | null;
  autoStreamUnlocked: boolean;
  autoSpin: boolean;
  muted: boolean;
  sfxVolume: number;
  densityPreset: DensityPreset;
  hudScale: HudScale;
  showFloatingPopups: boolean;
  gameSpeed: GameSpeed;
  autoZoom: boolean;
  onAutoZoomChange: (enabled: boolean) => void;
  onMetricsUpdate: (metrics: GameMetrics) => void;
  onSpawnPopup: (popup: FloatingPopup) => void;
  onUserSpun: () => void;
  registerUpgradeFn: (fn: () => boolean) => void;
  registerUnlockAutoStreamFn: (fn: () => boolean) => void;
  registerSetDensityPresetFn: (fn: (preset: DensityPreset) => void) => void;
  registerResetCameraFn: (fn: () => void) => void;
  registerSaveNowFn: (fn: () => void) => void;
  registerSanctuaryUpgradeFn: (fn: (key: SanctuaryUpgradeKey) => boolean) => void;
  registerUnlockBloomSkillFn: (fn: (key: BloomSkillKey) => boolean) => void;
  registerRestoreLandmarkFn: (fn: (key: RestorationKey) => boolean) => void;
  registerBloomFn: (fn: () => boolean) => void;
  registerCollectOfflineFn: (fn: (amount: number) => void) => void;
  registerHardResetFn: (fn: () => void) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function GameCanvas({
  initialSave,
  autoStreamUnlocked,
  autoSpin,
  muted,
  sfxVolume,
  densityPreset,
  hudScale,
  showFloatingPopups,
  gameSpeed,
  autoZoom,
  onAutoZoomChange,
  onMetricsUpdate,
  onSpawnPopup,
  onUserSpun,
  registerUpgradeFn,
  registerUnlockAutoStreamFn,
  registerSetDensityPresetFn,
  registerResetCameraFn,
  registerSaveNowFn,
  registerSanctuaryUpgradeFn,
  registerUnlockBloomSkillFn,
  registerRestoreLandmarkFn,
  registerBloomFn,
  registerCollectOfflineFn,
  registerHardResetFn,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const wheelAutoSpinRef = useRef<((enabled: boolean) => void) | null>(null);
  const isManualZoomRef = useRef<boolean>(!autoZoom);
  const autoStreamUnlockedRef = useRef<boolean>(autoStreamUnlocked);
  const autoSpinRef = useRef<boolean>(autoSpin);
  const mutedRef = useRef<boolean>(muted);
  const sfxVolumeRef = useRef<number>(sfxVolume);
  const densityPresetRef = useRef<DensityPreset>(densityPreset);
  const hudScaleRef = useRef<HudScale>(hudScale);
  const showFloatingPopupsRef = useRef<boolean>(showFloatingPopups);
  const gameSpeedRef = useRef<GameSpeed>(gameSpeed);
  const initialSaveRef = useRef<SavedGameState | null>(initialSave);
  autoStreamUnlockedRef.current = autoStreamUnlocked;
  autoSpinRef.current = autoSpin;
  mutedRef.current = muted;
  sfxVolumeRef.current = sfxVolume;
  densityPresetRef.current = densityPreset;
  hudScaleRef.current = hudScale;
  showFloatingPopupsRef.current = showFloatingPopups;
  gameSpeedRef.current = gameSpeed;

  const callbacksRef = useRef({
    onAutoZoomChange,
    onMetricsUpdate,
    onSpawnPopup,
    onUserSpun,
    registerUpgradeFn,
    registerUnlockAutoStreamFn,
    registerSetDensityPresetFn,
    registerResetCameraFn,
    registerSaveNowFn,
    registerSanctuaryUpgradeFn,
    registerUnlockBloomSkillFn,
    registerRestoreLandmarkFn,
    registerBloomFn,
    registerCollectOfflineFn,
    registerHardResetFn,
  });
  callbacksRef.current = {
    onAutoZoomChange,
    onMetricsUpdate,
    onSpawnPopup,
    onUserSpun,
    registerUpgradeFn,
    registerUnlockAutoStreamFn,
    registerSetDensityPresetFn,
    registerResetCameraFn,
    registerSaveNowFn,
    registerSanctuaryUpgradeFn,
    registerUnlockBloomSkillFn,
    registerRestoreLandmarkFn,
    registerBloomFn,
    registerCollectOfflineFn,
    registerHardResetFn,
  };

  const [isDragging, setIsDragging] = useState(false);
  const [hoveringSurprise, setHoveringSurprise] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    isManualZoomRef.current = !autoZoom;
  }, [autoZoom]);

  useEffect(() => {
    wheelAutoSpinRef.current?.(autoStreamUnlocked && autoSpin);
  }, [autoSpin, autoStreamUnlocked]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(PALETTE.fog);
    scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0095);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = Math.max(0.4, width / Math.max(1, height));
    const getFrustumSize = (asp: number) => (asp < 1 ? 21.5 : 16.5);
    let frustumSize = getFrustumSize(aspect);

    const DEFAULT_PAN_X = 0.4;
    const PAN_Y = 0.4;
    const DEFAULT_PAN_Z = -0.2;
    const CAM_OFFSET_X = 22 - DEFAULT_PAN_X;
    const CAM_OFFSET_Z = 22 - DEFAULT_PAN_Z;

    // Crisp 45-degree isometric OrthographicCamera with smooth progression zoom & pan
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      120
    );
    camera.position.set(CAM_OFFSET_X + DEFAULT_PAN_X, 22, CAM_OFFSET_Z + DEFAULT_PAN_Z);
    camera.lookAt(DEFAULT_PAN_X, PAN_Y, DEFAULT_PAN_Z);
    camera.zoom = 1.1;
    camera.updateProjectionMatrix();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    renderer.domElement.style.webkitUserSelect = 'none';
    container.appendChild(renderer.domElement);

    // Studio/Natural Environment Reflection Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe5f5db, 0x26492d, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.05);
    sunLight.position.set(16, 26, 12);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    const d = 21;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    sunLight.shadow.radius = 3;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa3d8f4, 0.45);
    rimLight.position.set(-14, 12, -16);
    scene.add(rimLight);

    const cabinGlowLight = new THREE.PointLight(0xffd166, 2.6, 10, 1.5);
    cabinGlowLight.position.set(5.4, 1.4, 0.0);
    scene.add(cabinGlowLight);

    // Build World, Waterwheel, Stream Surprises & Instanced Sprites
    const env = buildJungleEnvironment(scene);
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (maxAniso > 1) {
      env.waterTexture.anisotropy = maxAniso;
      env.sideBrookTexture.anisotropy = maxAniso;
      env.mossTexture.anisotropy = maxAniso;
      env.waterTexture.needsUpdate = true;
      env.sideBrookTexture.needsUpdate = true;
      env.mossTexture.needsUpdate = true;
    }
    const wheel = buildWaterwheel(scene);
    const surprises = buildStreamSurprises(scene);
    const wildlife = buildForestWildlife(scene);
    const clearingDetails = buildClearingDetails(scene);
    wheel.setAutoSpin(autoStreamUnlockedRef.current && autoSpinRef.current);
    wheelAutoSpinRef.current = wheel.setAutoSpin;

    const dragRing = new THREE.Mesh(
      new THREE.RingGeometry(3.88, 4.1, 48),
      new THREE.MeshBasicMaterial({
        color: PALETTE.cream,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    dragRing.rotation.x = -Math.PI / 2;
    dragRing.position.set(0, 0.06, 0);
    scene.add(dragRing);

    let popupIdCounter = 1;
    const projVec = new THREE.Vector3();

    const handleWorldPopup = (event: WorldPopupEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      projVec.set(event.worldX, event.worldY, event.worldZ).project(camera);
      const screenX = ((projVec.x + 1) / 2) * rect.width + rect.left;
      const screenY = ((-projVec.y + 1) / 2) * rect.height + rect.top;

      callbacksRef.current.onSpawnPopup({
        id: popupIdCounter++,
        text: event.text,
        subtext: event.subtext,
        screenX,
        screenY,
        variant: event.variant,
        createdAt: performance.now(),
      });
    };

    let spritesRefPlaceholder: ReturnType<typeof buildSpritesEngine> | null = null;

    const saveNow = () => {
      const engine = spritesRefPlaceholder;
      if (!engine) return;
      const stats = engine.getStats();
      saveGameState({
        version: 1,
        dewdrops: stats.dewdrops,
        totalDewdropsEarned: stats.totalDewdropsEarned,
        amberSap: stats.amberSap,
        totalAmberSapEarned: stats.totalAmberSapEarned,
        spritesAdmitted: stats.spritesAdmitted,
        totalAdmissions: stats.totalAdmissions,
        sanctuaryBlooms: stats.sanctuaryBlooms,
        availableBlooms: stats.availableBlooms,
        bloomSkills: stats.bloomSkills,
        restorations: stats.restorations,
        bladeTier: wheel.bladeTier,
        cabinUpgrades: {
          path: stats.sanctuaryLevels.path,
          sluice: stats.sanctuaryLevels.sluice,
          hearth: stats.sanctuaryLevels.hearth,
        },
        arrivalUpgrades: stats.sanctuaryLevels.arrival,
        bestBounceCombo: stats.bestBounceCombo,
        unlockedMilestones: stats.unlockedMilestones,
        autoStreamUnlocked: stats.autoStreamUnlocked,
        autoSpin: stats.autoStreamUnlocked && autoSpinRef.current,
        muted: mutedRef.current,
        sfxVolume: sfxVolumeRef.current,
        densityPreset: densityPresetRef.current,
        hudScale: hudScaleRef.current,
        showFloatingPopups: showFloatingPopupsRef.current,
        gameSpeed: gameSpeedRef.current,
        lastSavedTimestamp: Date.now(),
      });
    };

    const sprites = buildSpritesEngine(
      scene,
      env,
      wheel,
      handleWorldPopup,
      initialSaveRef.current,
      saveNow,
      (rimRadius) => surprises.spawnShockwaveBurst(rimRadius),
      (x, z) => wildlife.notifyFlingImpact(x, z)
    );
    spritesRefPlaceholder = sprites;

    const DRAG_RING_SCALES: Record<BladeTier, number> = {
      1: 1.0,
      2: 1.06,
      3: 1.14,
      4: 1.2,
      5: 1.26,
      6: 1.32,
    };
    const getDragRingScale = (tier: BladeTier) => DRAG_RING_SCALES[tier];

    if (initialSaveRef.current) {
      dragRing.scale.setScalar(getDragRingScale(initialSaveRef.current.bladeTier));
    }

    // Register Blade, Sanctuary, Bloom Skill, Prestige, Offline Collect & Hard Reset Handlers
    const pushMetricsNow = () => {
      const stats = sprites.getStats();
      const spec = wheel.getBladeSpec();
      callbacksRef.current.onMetricsUpdate({
        spritesAdmitted: stats.spritesAdmitted,
        totalAdmissions: stats.totalAdmissions,
        dewdrops: stats.dewdrops,
        totalDewdropsEarned: stats.totalDewdropsEarned,
        amberSap: stats.amberSap,
        totalAmberSapEarned: stats.totalAmberSapEarned,
        rpm: wheel.getRPM(),
        canopyCombo: stats.canopyCombo,
        bestBounceCombo: stats.bestBounceCombo,
        canopyComboExpiresAt: stats.canopyComboExpiresAt,
        isSpinningFast: Math.abs(wheel.omega) > spec.flingThreshold,
        bladeTier: wheel.bladeTier,
        activeWaveLabel: stats.activeWaveLabel,
        activeEvent: stats.activeEvent,
        sanctuaryLevels: stats.sanctuaryLevels,
        sanctuaryBlooms: stats.sanctuaryBlooms,
        availableBlooms: stats.availableBlooms,
        bloomSkills: stats.bloomSkills,
        restorations: stats.restorations,
        bloomMilestone: stats.bloomMilestone,
        bloomsToGain: stats.bloomsToGain,
        dewdropMultiplier: stats.dewdropMultiplier,
        unlockedMilestones: stats.unlockedMilestones,
        milestoneBonusPct: stats.milestoneBonusPct,
        activeSpriteCap: stats.activeSpriteCap,
        petalFrenzyRemaining: stats.petalFrenzyRemaining,
        canoeSurgeRemaining: stats.canoeSurgeRemaining,
        overchargeProgress: stats.overchargeProgress,
        autoStreamUnlocked: stats.autoStreamUnlocked,
        arrivalRatePerMin: stats.arrivalRatePerMin,
      });
    };
    pushMetricsNow();

    callbacksRef.current.registerUnlockAutoStreamFn(() => {
      const ok = sprites.unlockAutoStream();
      if (!ok) return false;
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerSetDensityPresetFn((preset: DensityPreset) => {
      densityPresetRef.current = preset;
      sprites.setDensityPreset(preset);
      saveNow();
      pushMetricsNow();
    });

    callbacksRef.current.registerSaveNowFn(() => {
      saveNow();
    });

    callbacksRef.current.registerUpgradeFn(() => {
      const currentTier = wheel.bladeTier;
      if (currentTier >= 6) return false;
      const nextTier = (currentTier + 1) as BladeTier;
      const nextCost = BLADE_TIERS[nextTier].cost;
      const nextSapCost = BLADE_TIERS[nextTier].amberSapCost ?? 0;
      if (!sprites.spendResources(nextCost, nextSapCost)) return false;

      wheel.setBladeTier(nextTier);
      dragRing.scale.setScalar(getDragRingScale(nextTier));
      soundEngine.playUpgrade();
      handleWorldPopup({
        text: BLADE_TIERS[nextTier].name,
        subtext: `Tier ${nextTier} Unlocked`,
        worldX: 0,
        worldY: 1.9,
        worldZ: 0,
        variant: 'bounce',
      });
      sprites.evaluateMilestones();
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerSanctuaryUpgradeFn((key: SanctuaryUpgradeKey) => {
      const ok = sprites.upgradeSanctuary(key);
      if (!ok) return false;
      soundEngine.playUpgrade();
      const updatedStats = sprites.getStats();
      const popupTarget =
        key === 'arrival'
          ? { x: -2.2, y: 1.5, z: -3.5 }
          : key === 'path'
            ? { x: -7.5, y: 1.6, z: 3.5 }
            : key === 'sluice'
              ? { x: 2.5, y: 1.8, z: 0 }
              : { x: 6.5, y: 2.5, z: -0.3 };
      handleWorldPopup({
        text: SANCTUARY_UPGRADES[key].name,
        subtext: `Lv ${updatedStats.sanctuaryLevels[key]}`,
        worldX: popupTarget.x,
        worldY: popupTarget.y,
        worldZ: popupTarget.z,
        variant: 'bounce',
      });
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerUnlockBloomSkillFn((key: BloomSkillKey) => {
      const ok = sprites.unlockBloomSkill(key);
      if (!ok) return false;
      soundEngine.playBloomPrestige();
      const popupPos =
        key === 'twinWheel'
          ? { x: -0.3, y: 1.8, z: -11.6 }
          : key === 'lilyNetwork'
            ? { x: -6.8, y: 1.8, z: 8.8 }
            : key === 'acornMagnet'
              ? { x: -3.3, y: 2.3, z: -1.6 }
              : key === 'resonantChimes'
                ? { x: 0.4, y: 2.1, z: -7.0 }
                : key === 'otterHerders'
                  ? { x: -2.2, y: 1.6, z: 4.5 }
                  : key === 'everflowLatch'
                    ? { x: 2.2, y: 1.9, z: 0 }
                    : key === 'sanctuaryRelic'
                      ? { x: 5.8, y: 2.6, z: 0 }
                      : { x: 0, y: 2.1, z: 0 };
      handleWorldPopup({
        text: BLOOM_SKILLS[key].name,
        subtext: 'Sanctuary Bloom Skill Unlocked',
        worldX: popupPos.x,
        worldY: popupPos.y,
        worldZ: popupPos.z,
        variant: 'bloom',
      });
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerRestoreLandmarkFn((key: RestorationKey) => {
      const ok = sprites.restoreLandmark(key);
      if (!ok) return false;
      const updatedStats = sprites.getStats();
      const stage = updatedStats.restorations[key];
      if (stage >= 3) {
        soundEngine.playBloomPrestige();
      } else {
        soundEngine.playUpgrade();
      }
      const popupPos =
        key === 'stoneBridge'
          ? { x: 0.0, y: 2.3, z: 10.6 }
          : key === 'mossShrine'
            ? { x: 7.8, y: 2.5, z: -9.2 }
            : key === 'redwoodLookout'
              ? { x: -13.4, y: 3.4, z: -1.6 }
              : { x: 2.4, y: 1.8, z: -14.8 };
      handleWorldPopup({
        text: RESTORATIONS[key].name,
        subtext: `Stage ${stage}/3 · ${RESTORATION_STAGE_NAMES[stage]}`,
        worldX: popupPos.x,
        worldY: popupPos.y,
        worldZ: popupPos.z,
        variant: stage >= 3 ? 'bloom' : 'bounce',
      });
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerBloomFn(() => {
      const ok = sprites.bloomSanctuary();
      if (!ok) return false;
      surprises.reset();
      dragRing.scale.setScalar(getDragRingScale(wheel.bladeTier));
      soundEngine.playBloomPrestige();
      const updatedStats = sprites.getStats();
      if (updatedStats.bloomSkills.everflowLatch) {
        autoSpinRef.current = true;
      }
      handleWorldPopup({
        text: 'Sanctuary Bloomed!',
        subtext: `×${updatedStats.dewdropMultiplier.toFixed(1)} Dewdrops`,
        worldX: 0,
        worldY: 2.2,
        worldZ: 0,
        variant: 'bloom',
      });
      saveNow();
      pushMetricsNow();
      return true;
    });

    callbacksRef.current.registerCollectOfflineFn((amount: number) => {
      sprites.collectOfflineDewdrops(amount);
      soundEngine.playUpgrade();
      handleWorldPopup({
        text: `+${amount.toLocaleString()} Dewdrops`,
        subtext: 'Cabin Earnings Collected',
        worldX: 5.75,
        worldY: 2.4,
        worldZ: 0,
        variant: 'bounce',
      });
      saveNow();
      pushMetricsNow();
    });

    callbacksRef.current.registerHardResetFn(() => {
      sprites.hardReset();
      surprises.reset();
      dragRing.scale.setScalar(1.0);
      clearGameState();
      pushMetricsNow();
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Circular Flywheel Pointer / Touch Drag & Isometric Camera Panning
    const wheelPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.14);
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hitPoint = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const horizUp = new THREE.Vector3();

    const MIN_ZOOM = 0.50;
    const MAX_ZOOM = 2.2;
    let targetZoom = camera.zoom;

    let panX = DEFAULT_PAN_X;
    let panZ = DEFAULT_PAN_Z;
    let targetPanX = DEFAULT_PAN_X;
    let targetPanZ = DEFAULT_PAN_Z;

    const clampPanTargets = (zoomValue: number) => {
      const zoomT = THREE.MathUtils.clamp(
        (zoomValue - 0.65) / (MAX_ZOOM - 0.65),
        0,
        1
      );
      const scale = THREE.MathUtils.lerp(0.65, 1.15, zoomT);
      const minX = DEFAULT_PAN_X + (-8.5 - DEFAULT_PAN_X) * scale;
      const maxX = DEFAULT_PAN_X + (9.5 - DEFAULT_PAN_X) * scale;
      const minZ = DEFAULT_PAN_Z + (-9.5 - DEFAULT_PAN_Z) * scale;
      const maxZ = DEFAULT_PAN_Z + (9.5 - DEFAULT_PAN_Z) * scale;
      targetPanX = THREE.MathUtils.clamp(targetPanX, minX, maxX);
      targetPanZ = THREE.MathUtils.clamp(targetPanZ, minZ, maxZ);
    };

    let activePointerId: number | null = null;
    let dragMode: 'none' | 'wheel' | 'pan' = 'none';
    let prevAngle = 0;
    let prevMoveTime = 0;
    let prevPanClientX = 0;
    let prevPanClientY = 0;
    let lastHoverRaycast = 0;
    let dragHaloTargetOpacity = 0.22;

    const activeTouches = new Map<number, { x: number; y: number }>();
    let prevPinchDist: number | null = null;

    const getPinchDistance = (): number | null => {
      if (activeTouches.size < 2) return null;
      const pts = Array.from(activeTouches.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const cancelActiveDrag = () => {
      if (activePointerId !== null) {
        try {
          renderer.domElement.releasePointerCapture(activePointerId);
        } catch {
          // Ignore
        }
        if (dragMode === 'wheel') {
          wheel.endDrag();
          dragHaloTargetOpacity = 0.22;
        }
        activePointerId = null;
        dragMode = 'none';
        setIsDragging(false);
      }
    };

    const updatePointerNdc = (clientX: number, clientY: number): boolean => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const getWheelPlaneHit = (
      clientX: number,
      clientY: number
    ): THREE.Vector3 | null => {
      if (!updatePointerNdc(clientX, clientY)) return null;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.ray.intersectPlane(wheelPlane, hitPoint);
    };

    const getPolarAngleAtPointer = (
      clientX: number,
      clientY: number
    ): number | null => {
      const hit = getWheelPlaneHit(clientX, clientY);
      if (!hit) return null;
      return Math.atan2(-hit.z, hit.x);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      const isRightMouse = e.pointerType === 'mouse' && e.button === 2;
      if (e.pointerType === 'mouse' && e.button !== 0 && !isRightMouse) return;
      soundEngine.unlock();

      if (e.pointerType === 'touch') {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size >= 2) {
          cancelActiveDrag();
          prevPinchDist = getPinchDistance();
          return;
        }
      }

      if (activePointerId !== null) return;

      // Prioritize clickable stream surprises (Golden Lotus Blossoms & Mossy Logs)
      const targets = surprises.getHitTargets();
      if (!isRightMouse && targets.length > 0 && updatePointerNdc(e.clientX, e.clientY)) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const tapped = surprises.tapHitObject(hits[0].object);
          if (tapped) {
            setHoveringSurprise(false);
            if (tapped.kind === 'lotus') {
              sprites.triggerGoldenLotusTap(
                tapped.worldX,
                tapped.worldY,
                tapped.worldZ
              );
            } else {
              sprites.triggerMossyLogTap(
                tapped.worldX,
                tapped.worldY,
                tapped.worldZ
              );
            }
            saveNow();
            pushMetricsNow();
            return;
          }
        }
      }

      if (isRightMouse) {
        activePointerId = e.pointerId;
        dragMode = 'pan';
        prevPanClientX = e.clientX;
        prevPanClientY = e.clientY;
        setIsDragging(true);
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if unsupported
        }
        return;
      }

      const hit = getWheelPlaneHit(e.clientX, e.clientY);
      if (!hit) return;

      const distFromOrigin = Math.hypot(hit.x, hit.z);
      if (
        camera.zoom > 1.18 &&
        distFromOrigin > wheel.getBladeSpec().wheelRadius * 1.05
      ) {
        activePointerId = e.pointerId;
        dragMode = 'pan';
        prevPanClientX = e.clientX;
        prevPanClientY = e.clientY;
        setIsDragging(true);
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if unsupported
        }
        return;
      }

      activePointerId = e.pointerId;
      dragMode = 'wheel';
      prevAngle = Math.atan2(-hit.z, hit.x);
      prevMoveTime = performance.now();
      wheel.startDrag();
      dragHaloTargetOpacity = 0.65;
      setIsDragging(true);
      callbacksRef.current.onUserSpun();
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size >= 2) {
          const dist = getPinchDistance();
          if (dist !== null && prevPinchDist !== null && prevPinchDist > 8) {
            if (!isManualZoomRef.current) {
              isManualZoomRef.current = true;
              callbacksRef.current.onAutoZoomChange(false);
            }
            const zoomFactor = dist / prevPinchDist;
            targetZoom = THREE.MathUtils.clamp(
              targetZoom * zoomFactor,
              MIN_ZOOM,
              MAX_ZOOM
            );
            clampPanTargets(targetZoom);
          }
          prevPinchDist = dist;
          return;
        }
      }

      if (activePointerId !== e.pointerId) {
        if (e.pointerType === 'mouse') {
          const now = performance.now();
          if (activePointerId === null && now - lastHoverRaycast >= 55) {
            lastHoverRaycast = now;
            const targets = surprises.getHitTargets();
            if (targets.length === 0) {
              setHoveringSurprise(false);
            } else if (updatePointerNdc(e.clientX, e.clientY)) {
              raycaster.setFromCamera(pointerNdc, camera);
              const hits = raycaster.intersectObjects(targets, false);
              setHoveringSurprise(hits.length > 0);
            }
          }
        }
        return;
      }

      if (dragMode === 'pan') {
        const dx = e.clientX - prevPanClientX;
        const dy = e.clientY - prevPanClientY;
        prevPanClientX = e.clientX;
        prevPanClientY = e.clientY;

        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.height > 0) {
          const worldPerPixel = frustumSize / (rect.height * camera.zoom);
          const dxWorld = dx * worldPerPixel;
          const dyWorld = dy * worldPerPixel;

          camera.updateMatrixWorld();
          camera.getWorldDirection(camForward);
          camRight.setFromMatrixColumn(camera.matrixWorld, 0);
          camUp.setFromMatrixColumn(camera.matrixWorld, 1);
          const forwardY = Math.abs(camForward.y) > 0.001 ? camForward.y : -0.57;
          horizUp.copy(camUp).addScaledVector(camForward, -camUp.y / forwardY);

          targetPanX += -camRight.x * dxWorld + horizUp.x * dyWorld;
          targetPanZ += -camRight.z * dxWorld + horizUp.z * dyWorld;
          clampPanTargets(targetZoom);
        }
        return;
      }

      const angle = getPolarAngleAtPointer(e.clientX, e.clientY);
      if (angle === null) return;

      const now = performance.now();
      const dtDrag = Math.max((now - prevMoveTime) / 1000, 0.004);
      const rawDelta = angle - prevAngle;
      const delta = Math.atan2(Math.sin(rawDelta), Math.cos(rawDelta));
      wheel.applyDragDeltaAngle(delta, dtDrag);
      prevAngle = angle;
      prevMoveTime = now;
    };

    const finishDrag = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        activeTouches.delete(e.pointerId);
        if (activeTouches.size < 2) {
          prevPinchDist = null;
        }
      }
      if (activePointerId !== e.pointerId) return;
      cancelActiveDrag();
    };

    const onWindowBlur = () => {
      activeTouches.clear();
      prevPinchDist = null;
      setHoveringSurprise(false);
      cancelActiveDrag();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!isManualZoomRef.current) {
        isManualZoomRef.current = true;
        callbacksRef.current.onAutoZoomChange(false);
      }
      const delta = THREE.MathUtils.clamp(-e.deltaY * 0.0018, -0.24, 0.24);
      targetZoom = THREE.MathUtils.clamp(targetZoom + delta, MIN_ZOOM, MAX_ZOOM);
      clampPanTargets(targetZoom);
    };

    callbacksRef.current.registerResetCameraFn(() => {
      isManualZoomRef.current = false;
      callbacksRef.current.onAutoZoomChange(true);
      targetZoom = 1.08;
      targetPanX = DEFAULT_PAN_X;
      targetPanZ = DEFAULT_PAN_Z;
    });

    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', finishDrag);
    renderer.domElement.addEventListener('pointercancel', finishDrag);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('blur', onWindowBlur);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let disposed = false;
    const orientationTimeouts: number[] = [];

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = Math.max(0.4, w / Math.max(1, h));
      frustumSize = getFrustumSize(asp);
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    const onOrientationChange = () => {
      while (orientationTimeouts.length > 0) {
        const tid = orientationTimeouts.pop();
        if (tid !== undefined) window.clearTimeout(tid);
      }
      onResize();
      orientationTimeouts.push(window.setTimeout(onResize, 100));
      orientationTimeouts.push(window.setTimeout(onResize, 300));
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', onResize);

    let frameId = 0;
    const timer = new THREE.Timer();
    timer.connect(document);
    let simElapsed = 0;
    let lastHudSync = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const bgNormalColor = new THREE.Color(PALETTE.fog);
    const bgMonsoonColor = new THREE.Color(0xc1e0d6);
    const bgSunbeamColor = new THREE.Color(0xeaefc4);
    const bgTwilightColor = new THREE.Color(0x52726d);

    const sunNormalColor = new THREE.Color(0xfff4d6);
    const sunMonsoonColor = new THREE.Color(0xd8ecf8);
    const sunSunbeamColor = new THREE.Color(0xffe496);
    const sunTwilightColor = new THREE.Color(0x9cb0e8);

    const hemiSkyNormal = new THREE.Color(0xe5f5db);
    const hemiSkyMonsoon = new THREE.Color(0xc2e2ee);
    const hemiSkySunbeam = new THREE.Color(0xfff6cc);
    const hemiSkyTwilight = new THREE.Color(0x8198ce);

    const hemiGroundNormal = new THREE.Color(0x26492d);
    const hemiGroundMonsoon = new THREE.Color(0x234738);
    const hemiGroundSunbeam = new THREE.Color(0x365e32);
    const hemiGroundTwilight = new THREE.Color(0x1a2d24);

    const tick = () => {
      if (disposed) return;
      timer.update();
      const realDt = Math.min(timer.getDelta(), 0.05);
      const speed = gameSpeedRef.current;
      const simDt = realDt * speed;

      // Sub-step wheel & sprite physics at realDt increments so paddles & pads never tunnel at 2x/3x
      for (let step = 0; step < speed; step++) {
        simElapsed += realDt;
        const skipVisualSync = step < speed - 1;
        wheel.update(
          realDt,
          sprites.getActiveEventId(),
          sprites.isPetalFrenzyActive(),
          skipVisualSync
        );
        sprites.update(realDt, simElapsed, skipVisualSync);
      }

      const activeEventId = sprites.getActiveEventId();
      const petalFrenzyActive = sprites.isPetalFrenzyActive();
      const wheelSpeedAbs = Math.abs(wheel.omega);
      env.update(simDt, simElapsed, wheelSpeedAbs, activeEventId);
      wildlife.update(simDt, simElapsed, wheelSpeedAbs, activeEventId);
      clearingDetails.update(simDt, simElapsed, activeEventId);
      surprises.update(
        simDt,
        simElapsed,
        activeEventId,
        petalFrenzyActive,
        sprites.getSurpriseSpawnMult()
      );

      // Smoothly interpolate scene lighting & atmosphere during clearing events (1x real-time)
      const targetBg =
        activeEventId === 'monsoon'
          ? bgMonsoonColor
          : activeEventId === 'sunbeam'
            ? bgSunbeamColor
            : activeEventId === 'twilight'
              ? bgTwilightColor
              : bgNormalColor;
      const targetSun =
        activeEventId === 'monsoon'
          ? sunMonsoonColor
          : activeEventId === 'sunbeam'
            ? sunSunbeamColor
            : activeEventId === 'twilight'
              ? sunTwilightColor
              : sunNormalColor;
      const targetHemiSky =
        activeEventId === 'monsoon'
          ? hemiSkyMonsoon
          : activeEventId === 'sunbeam'
            ? hemiSkySunbeam
            : activeEventId === 'twilight'
              ? hemiSkyTwilight
              : hemiSkyNormal;
      const targetHemiGround =
        activeEventId === 'monsoon'
          ? hemiGroundMonsoon
          : activeEventId === 'sunbeam'
            ? hemiGroundSunbeam
            : activeEventId === 'twilight'
              ? hemiGroundTwilight
              : hemiGroundNormal;

      const lightAlpha = 1 - Math.exp(-2.2 * realDt);
      (scene.background as THREE.Color).lerp(targetBg, lightAlpha);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(targetBg, lightAlpha);
      }
      sunLight.color.lerp(targetSun, lightAlpha);
      hemiLight.color.lerp(targetHemiSky, lightAlpha);
      hemiLight.groundColor.lerp(targetHemiGround, lightAlpha);

      const targetSunIntensity =
        activeEventId === 'monsoon'
          ? 1.65
          : activeEventId === 'sunbeam'
            ? 2.75
            : activeEventId === 'twilight'
              ? 0.92
              : 2.05;
      const targetHemiIntensity =
        activeEventId === 'monsoon'
          ? 0.95
          : activeEventId === 'sunbeam'
            ? 1.24
            : activeEventId === 'twilight'
              ? 0.58
              : 1.05;
      sunLight.intensity = THREE.MathUtils.damp(
        sunLight.intensity,
        targetSunIntensity,
        2.2,
        realDt
      );
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        targetHemiIntensity,
        2.2,
        realDt
      );

      // Camera Zoom: Auto-progression zoom at 1x real-time unless manually controlled via scroll wheel
      const stats = sprites.getStats();
      const spec = wheel.getBladeSpec();
      const targetCabinGlow =
        2.6 +
        stats.sanctuaryLevels.hearth * 0.65 +
        (activeEventId === 'twilight' ? 2.4 : 0);
      cabinGlowLight.intensity = THREE.MathUtils.damp(
        cabinGlowLight.intensity,
        targetCabinGlow,
        2.5,
        realDt
      );
      if (!isManualZoomRef.current) {
        const progress = Math.min(
          1,
          (stats.totalDewdropsEarned * 0.4 + stats.spritesAdmitted) / 900
        );
        const startZoom = stats.bloomSkills.twinWheel ? 0.94 : 1.1;
        const endZoom = stats.bloomSkills.twinWheel ? 0.62 : 0.76;
        targetZoom = THREE.MathUtils.clamp(
          THREE.MathUtils.lerp(startZoom, endZoom, progress),
          MIN_ZOOM,
          MAX_ZOOM
        );
      }
      const prevZoom = camera.zoom;
      const zoomLerpAlpha = 1 - Math.pow(0.85, realDt * 60);
      camera.zoom = THREE.MathUtils.lerp(
        camera.zoom,
        targetZoom,
        Math.min(0.35, Math.max(0.15, zoomLerpAlpha))
      );
      if (Math.abs(camera.zoom - prevZoom) > 0.0001) {
        camera.updateProjectionMatrix();
      }

      clampPanTargets(camera.zoom);
      panX = THREE.MathUtils.damp(panX, targetPanX, 14, realDt);
      panZ = THREE.MathUtils.damp(panZ, targetPanZ, 14, realDt);
      camera.position.set(CAM_OFFSET_X + panX, 22, CAM_OFFSET_Z + panZ);
      camera.lookAt(panX, PAN_Y, panZ);

      const ringMat = dragRing.material as THREE.MeshBasicMaterial;
      const fastTarget =
        Math.abs(wheel.omega) > spec.flingThreshold
          ? 0.52
          : dragHaloTargetOpacity;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, fastTarget, 8, realDt);

      renderer.render(scene, camera);

      const now = performance.now();
      if (now - lastHudSync > 65) {
        lastHudSync = now;
        pushMetricsNow();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const autosaveTimer = window.setInterval(saveNow, 4000);
    const onBeforeUnload = () => saveNow();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onBeforeUnload);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('freeze', onBeforeUnload);
    document.addEventListener('pause', onBeforeUnload);

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      while (orientationTimeouts.length > 0) {
        const tid = orientationTimeouts.pop();
        if (tid !== undefined) window.clearTimeout(tid);
      }
      clearInterval(autosaveTimer);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('freeze', onBeforeUnload);
      document.removeEventListener('pause', onBeforeUnload);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', finishDrag);
      renderer.domElement.removeEventListener('pointercancel', finishDrag);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      const texProps = [
        'map',
        'alphaMap',
        'emissiveMap',
        'roughnessMap',
        'bumpMap',
        'normalMap',
        'gradientMap',
      ] as const;

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry) geometries.add(mesh.geometry);
        const matList = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const mat of matList) {
          if (!mat) continue;
          materials.add(mat);
          const record = mat as unknown as Record<string, unknown>;
          for (const prop of texProps) {
            const val = record[prop];
            if (val instanceof THREE.Texture) {
              textures.add(val);
            }
          }
        }
      });

      geometries.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      wheel.dispose();
      resetPaletteCaches();
      envTarget.dispose();
      timer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`fixed inset-0 h-dvh w-dvw overflow-hidden touch-none select-none ${
        isDragging
          ? 'cursor-grabbing'
          : hoveringSurprise
            ? 'cursor-pointer'
            : 'cursor-grab'
      }`}
    >
      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#26492D] text-[#F2E8CF]">
          <div className="rounded-2xl border-2 border-[#141A17] bg-[#386641] px-6 py-4 text-center shadow-[0_4px_0_#141A17]">
            <p className="font-display text-lg font-bold">
              Restoring 3D Clearing...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
