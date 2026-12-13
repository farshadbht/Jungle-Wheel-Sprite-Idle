import * as THREE from 'three';
import { PALETTE, addInkOutline, createToonMaterial } from './palette';
import { ClearingEventId } from './types';

export type SurpriseKind = 'lotus' | 'log';

export interface SurpriseTapResult {
  kind: SurpriseKind;
  worldX: number;
  worldY: number;
  worldZ: number;
}

interface BurstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

export interface StreamSurprisesContext {
  getHitTargets: () => THREE.Object3D[];
  isActiveSurpriseObject: (obj: THREE.Object3D) => boolean;
  tapHitObject: (obj: THREE.Object3D) => SurpriseTapResult | null;
  spawnShockwaveBurst: (rimRadius: number) => void;
  update: (
    dt: number,
    elapsed: number,
    activeEvent: ClearingEventId | null,
    petalFrenzyActive: boolean,
    spawnRateMult?: number
  ) => void;
  reset: () => void;
}

export function buildStreamSurprises(scene: THREE.Scene): StreamSurprisesContext {
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const cedarDarkMat = createToonMaterial(PALETTE.cedarDark);
  const mossMidMat = createToonMaterial(PALETTE.mossMid);
  const mossLightMat = createToonMaterial(PALETTE.mossLight);
  const creamMat = createToonMaterial(PALETTE.cream);
  const lotusPadMat = createToonMaterial(PALETTE.lotusPadRim);
  const goldMat = createToonMaterial(0xffd166, {
    emissive: 0xffd166,
    emissiveIntensity: 0.48,
  });
  const stamenMat = createToonMaterial(0xfff4b8, {
    emissive: 0xffe478,
    emissiveIntensity: 0.85,
  });

  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // 1. Floating Golden Lotus Blossom (Composite 3D Model)
  const lotusGroup = new THREE.Group();
  lotusGroup.visible = false;
  rootGroup.add(lotusGroup);

  const lotusBasePad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.52, 0.1, 14, 1, false, 0.18, Math.PI * 1.9),
    lotusPadMat
  );
  lotusBasePad.position.y = 0.02;
  lotusBasePad.castShadow = true;
  addInkOutline(lotusBasePad, 1.07);
  lotusGroup.add(lotusBasePad);

  const outerPetalGeo = new THREE.ConeGeometry(0.22, 0.52, 6);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(outerPetalGeo, creamMat);
    petal.position.set(Math.cos(a) * 0.34, 0.2, Math.sin(a) * 0.34);
    petal.rotation.z = -Math.cos(a) * 0.85;
    petal.rotation.x = Math.sin(a) * 0.85;
    petal.castShadow = true;
    addInkOutline(petal, 1.08);
    lotusGroup.add(petal);
  }

  const innerPetalGeo = new THREE.ConeGeometry(0.17, 0.46, 6);
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.3;
    const petal = new THREE.Mesh(innerPetalGeo, goldMat);
    petal.position.set(Math.cos(a) * 0.19, 0.29, Math.sin(a) * 0.19);
    petal.rotation.z = -Math.cos(a) * 0.48;
    petal.rotation.x = Math.sin(a) * 0.48;
    petal.castShadow = true;
    addInkOutline(petal, 1.08);
    lotusGroup.add(petal);
  }

  const lotusOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.19, 0),
    stamenMat
  );
  lotusOrb.position.y = 0.42;
  addInkOutline(lotusOrb, 1.1);
  lotusGroup.add(lotusOrb);

  const lotusRippleMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const lotusRipple = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.84, 24),
    lotusRippleMat
  );
  lotusRipple.rotation.x = -Math.PI / 2;
  lotusRipple.position.y = -0.02;
  lotusGroup.add(lotusRipple);

  const lotusHitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 10, 8),
    hitMat
  );
  lotusHitProxy.position.y = 0.25;
  lotusHitProxy.userData.surpriseKind = 'lotus';
  lotusGroup.add(lotusHitProxy);

  // 2. Drifting Mossy Log (Composite 3D Model)
  const logGroup = new THREE.Group();
  logGroup.visible = false;
  rootGroup.add(logGroup);

  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 2.25, 9),
    cedarDarkMat
  );
  trunkMesh.rotation.x = Math.PI / 2;
  trunkMesh.position.y = 0.08;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  addInkOutline(trunkMesh, 1.06);
  logGroup.add(trunkMesh);

  const stubMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 0.62, 7),
    cedarDarkMat
  );
  stubMesh.position.set(0.2, 0.34, -0.35);
  stubMesh.rotation.z = -0.58;
  stubMesh.rotation.x = -0.22;
  stubMesh.castShadow = true;
  addInkOutline(stubMesh, 1.08);
  logGroup.add(stubMesh);

  const mossPatches = [
    { x: -0.04, y: 0.34, z: 0.38, sx: 0.95, sy: 0.45, sz: 1.3 },
    { x: 0.06, y: 0.35, z: -0.18, sx: 1.05, sy: 0.48, sz: 1.15 },
    { x: -0.05, y: 0.31, z: -0.72, sx: 0.8, sy: 0.4, sz: 0.9 },
  ];
  const mossGeo = new THREE.DodecahedronGeometry(0.26, 0);
  mossPatches.forEach((mp, idx) => {
    const patch = new THREE.Mesh(
      mossGeo,
      idx % 2 === 0 ? mossLightMat : mossMidMat
    );
    patch.position.set(mp.x, mp.y, mp.z);
    patch.scale.set(mp.sx, mp.sy, mp.sz);
    patch.castShadow = true;
    addInkOutline(patch, 1.08);
    logGroup.add(patch);
  });

  const mushroomCapGeo = new THREE.ConeGeometry(0.085, 0.16, 6);
  for (const [mx, mz] of [
    [-0.1, 0.46],
    [0.08, 0.32],
  ]) {
    const cap = new THREE.Mesh(mushroomCapGeo, creamMat);
    cap.position.set(mx, 0.48, mz);
    addInkOutline(cap, 1.1);
    logGroup.add(cap);
  }

  const logWakeMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const logWake = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.72, 20),
    logWakeMat
  );
  logWake.rotation.x = -Math.PI / 2;
  logWake.scale.set(0.78, 2.05, 1);
  logWake.position.y = -0.02;
  logGroup.add(logWake);

  const logHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.35, 2.7),
    hitMat
  );
  logHitProxy.position.y = 0.25;
  logHitProxy.userData.surpriseKind = 'log';
  logGroup.add(logHitProxy);

  // 3. Zero-Allocation Celebratory Burst & Ambient Frenzy Petal Particle Pool
  const MAX_PARTICLES = 110;
  const particleGeo = new THREE.OctahedronGeometry(0.12, 0);
  const particleMat = createToonMaterial(0xffffff, {
    emissive: 0xffd166,
    emissiveIntensity: 0.25,
  });
  const particleInst = new THREE.InstancedMesh(
    particleGeo,
    particleMat,
    MAX_PARTICLES
  );
  particleInst.frustumCulled = false;

  const initColor = new THREE.Color(0xffd166);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particleInst.setColorAt(i, initColor);
  }
  if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;
  rootGroup.add(particleInst);

  const particles: BurstParticle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      x: 0,
      y: -30,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotSpeedX: 3,
      rotSpeedY: 4,
      rx: 0,
      ry: 0,
      life: 1,
      maxLife: 1,
      baseScale: 1,
    });
  }

  const pColor = new THREE.Color();
  const pDummy = new THREE.Object3D();

  function emitParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    paletteHexes: number[],
    speedScale = 1,
    gravityLift = 5.4,
    scaleRange = 1.0
  ): void {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = particles[i];
      if (p.life < p.maxLife) continue;
      const angle = Math.random() * Math.PI * 2;
      const horiz = (1.6 + Math.random() * 3.6) * speedScale;
      p.x = x + (Math.random() - 0.5) * 0.45;
      p.y = y + Math.random() * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.45;
      p.vx = Math.cos(angle) * horiz;
      p.vz = Math.sin(angle) * horiz;
      p.vy = gravityLift + Math.random() * 3.2;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rotSpeedX = (Math.random() - 0.5) * 11;
      p.rotSpeedY = (Math.random() - 0.5) * 11;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.45;
      p.baseScale = (0.75 + Math.random() * 0.7) * scaleRange;

      pColor.setHex(paletteHexes[spawned % paletteHexes.length]);
      particleInst.setColorAt(i, pColor);
      spawned++;
    }
    if (spawned > 0 && particleInst.instanceColor) {
      particleInst.instanceColor.needsUpdate = true;
    }
  }

  function spawnShockwaveBurst(rimRadius: number): void {
    const palette = [0xffd166, 0xf2e8cf, 0x6ee7b7, 0xf7fbff];
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2;
      emitParticles(
        Math.cos(a) * rimRadius,
        0.35,
        -Math.sin(a) * rimRadius,
        3,
        palette,
        1.15,
        5.8,
        1.05
      );
    }
  }

  // Active Floating Surprise State
  let lotusActive = false;
  let lotusZ = -15.5;
  let lotusLaneX = 1.55;

  let logActive = false;
  let logZ = -15.5;
  let logLaneX = 2.02;

  let nextSpawnAt = 6.5;
  let spawnToggle = 0;
  let frenzyPetalAccum = 0;
  let lastElapsed = 0;

  const spawnLotus = () => {
    lotusActive = true;
    lotusZ = -15.5;
    lotusLaneX = spawnToggle % 3 === 1 ? -1.45 : 1.52;
    lotusGroup.visible = true;
    lotusGroup.position.set(lotusLaneX, -0.09, lotusZ);
  };

  const spawnLog = () => {
    logActive = true;
    logZ = -15.5;
    logLaneX = spawnToggle % 2 === 0 ? 2.04 : -2.06;
    logGroup.visible = true;
    logGroup.position.set(logLaneX, -0.1, logZ);
  };

  const hitTargets: THREE.Object3D[] = [];
  const getHitTargets = (): THREE.Object3D[] => {
    hitTargets.length = 0;
    if (lotusActive) hitTargets.push(lotusHitProxy);
    if (logActive) hitTargets.push(logHitProxy);
    return hitTargets;
  };

  const isActiveSurpriseObject = (obj: THREE.Object3D): boolean => {
    const kind = obj.userData?.surpriseKind;
    if (kind === 'lotus') return lotusActive;
    if (kind === 'log') return logActive;
    return false;
  };

  const tapHitObject = (obj: THREE.Object3D): SurpriseTapResult | null => {
    const kind = obj.userData?.surpriseKind as SurpriseKind | undefined;
    if (kind === 'lotus' && lotusActive) {
      const worldX = lotusGroup.position.x;
      const worldY = lotusGroup.position.y + 0.45;
      const worldZ = lotusGroup.position.z;
      lotusActive = false;
      lotusGroup.visible = false;
      emitParticles(
        worldX,
        worldY,
        worldZ,
        34,
        [0xffd166, 0xf2e8cf, 0xffe478, 0xf48fb1],
        1.25,
        6.2,
        1.22
      );
      return { kind: 'lotus', worldX, worldY, worldZ };
    }
    if (kind === 'log' && logActive) {
      const worldX = logGroup.position.x;
      const worldY = logGroup.position.y + 0.4;
      const worldZ = logGroup.position.z;
      logActive = false;
      logGroup.visible = false;
      emitParticles(
        worldX,
        worldY,
        worldZ,
        24,
        [0x6a994e, 0x8ab160, 0xa97142, 0xf7fbff],
        1.05,
        5.2,
        1.05
      );
      return { kind: 'log', worldX, worldY, worldZ };
    }
    return null;
  };

  const update = (
    dt: number,
    elapsed: number,
    activeEvent: ClearingEventId | null,
    petalFrenzyActive: boolean,
    spawnRateMult = 1
  ) => {
    lastElapsed = elapsed;
    const rateMult = Math.max(1, spawnRateMult);
    // Periodic spawn scheduler for Golden Lotus Blossoms & Mossy Logs
    if (elapsed >= nextSpawnAt) {
      const eventBoost =
        activeEvent === 'sunbeam' || activeEvent === 'monsoon' ? 0.72 : 1.0;
      nextSpawnAt =
        elapsed + ((14.5 + Math.random() * 6.5) * eventBoost) / rateMult;
      spawnToggle++;

      const wantLotus =
        activeEvent === 'sunbeam'
          ? !lotusActive
          : spawnToggle % 2 === 1
            ? !lotusActive
            : logActive;

      if (wantLotus && !lotusActive) {
        spawnLotus();
      } else if (!logActive) {
        spawnLog();
      }
    }

    const currentMult = activeEvent === 'monsoon' ? 1.45 : 1.0;

    if (lotusActive) {
      // Glide slightly quicker underneath wheel canopy so it stays prominent in sunlit zones
      const underWheelBoost = Math.abs(lotusZ) < 4.1 ? 2.2 : 1.0;
      lotusZ += 1.55 * currentMult * underWheelBoost * dt;
      const swayX = lotusLaneX + Math.sin(elapsed * 1.45) * 0.24;
      const bobY = -0.09 + Math.sin(elapsed * 3.1) * 0.045;
      lotusGroup.position.set(swayX, bobY, lotusZ);
      lotusGroup.rotation.y = elapsed * 0.65;
      lotusOrb.rotation.y = -elapsed * 1.8;

      const ripplePulse = 0.85 + Math.sin(elapsed * 3.4) * 0.14;
      lotusRipple.scale.setScalar(ripplePulse);
      lotusRippleMat.opacity = 0.55 + Math.sin(elapsed * 3.4) * 0.22;

      if (lotusZ > 15.8) {
        lotusActive = false;
        lotusGroup.visible = false;
      }
    }

    if (logActive) {
      const underWheelBoost = Math.abs(logZ) < 4.1 ? 2.1 : 1.0;
      logZ += 1.28 * currentMult * underWheelBoost * dt;
      const swayX = logLaneX + Math.sin(elapsed * 1.05 + 1.2) * 0.12;
      const bobY = -0.1 + Math.sin(elapsed * 2.4 + 0.8) * 0.04;
      logGroup.position.set(swayX, bobY, logZ);
      logGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.08;
      logGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
      logWakeMat.opacity = 0.52 + Math.sin(elapsed * 2.8) * 0.16;

      if (logZ > 15.8) {
        logActive = false;
        logGroup.visible = false;
      }
    }

    // Subtle swirling cream/gold petals around wheel during Petal Frenzy
    if (petalFrenzyActive) {
      frenzyPetalAccum += dt * 14;
      while (frenzyPetalAccum >= 1) {
        frenzyPetalAccum -= 1;
        const angle = Math.random() * Math.PI * 2;
        const r = 1.4 + Math.random() * 3.2;
        emitParticles(
          Math.cos(angle) * r,
          0.35 + Math.random() * 0.5,
          -Math.sin(angle) * r,
          1,
          [0xffd166, 0xf2e8cf, 0xf48fb1],
          0.55,
          3.4,
          0.85
        );
      }
    }

    // Update Instanced Particle Pool
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (p.life < p.maxLife) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 11.2 * dt;
        p.rx += p.rotSpeedX * dt;
        p.ry += p.rotSpeedY * dt;

        const t = p.life / p.maxLife;
        const s = Math.max(0.01, Math.sin((1 - t * 0.85) * (Math.PI * 0.5)) * p.baseScale);
        pDummy.position.set(p.x, p.y, p.z);
        pDummy.rotation.set(p.rx, p.ry, 0);
        pDummy.scale.set(s * 1.25, s * 0.55, s * 0.9);
      } else {
        pDummy.position.set(0, -35, 0);
        pDummy.rotation.set(0, 0, 0);
        pDummy.scale.setScalar(0.001);
      }
      pDummy.updateMatrix();
      particleInst.setMatrixAt(i, pDummy.matrix);
    }
    particleInst.instanceMatrix.needsUpdate = true;
  };

  const reset = () => {
    lotusActive = false;
    logActive = false;
    lotusGroup.visible = false;
    logGroup.visible = false;
    nextSpawnAt = lastElapsed + 6.5;
    spawnToggle = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particles[i].life = 1;
      particles[i].maxLife = 1;
    }
  };

  return {
    getHitTargets,
    isActiveSurpriseObject,
    tapHitObject,
    spawnShockwaveBurst,
    update,
    reset,
  };
}
