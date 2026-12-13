import * as THREE from 'three';
import { PALETTE, addInkOutline, createToonMaterial } from './palette';
import { soundEngine } from './audio';
import {
  BLADE_TIERS,
  BladeTier,
  BladeTierSpec,
  ClearingEventId,
} from './types';

export const WHEEL_RADIUS = 3.75;
export const WHEEL_HUB_RADIUS = 0.98;
export const WHEEL_PADDLE_COUNT = 10;
export const FLING_OMEGA_THRESHOLD = 3.55;

export interface WaterwheelContext {
  group: THREE.Group;
  rotor: THREE.Group;
  angle: number;
  omega: number;
  autoSpin: boolean;
  isDragging: boolean;
  bladeTier: BladeTier;
  setAutoSpin: (enabled: boolean) => void;
  setBladeTier: (tier: BladeTier) => void;
  setSluiceLevel: (level: number) => void;
  setOverdrive: (enabled: boolean) => void;
  setEverflow: (enabled: boolean) => void;
  setBeaverDamLevel: (level: number) => void;
  getMaxOmega: () => number;
  resetToTier1: (startTier?: BladeTier, keepAutoSpin?: boolean) => void;
  getBladeSpec: () => BladeTierSpec;
  applyDragDeltaAngle: (deltaAngle: number, dt: number) => void;
  startDrag: () => void;
  endDrag: () => void;
  isManualActive: (windowMs?: number) => boolean;
  wasRecentlyReleased: (windowMs?: number) => boolean;
  setOverchargeVisual: (progress: number) => void;
  triggerShockwaveRipple: () => void;
  update: (
    dt: number,
    activeEvent?: ClearingEventId | null,
    petalFrenzyActive?: boolean,
    skipVisualSync?: boolean
  ) => void;
  getRPM: () => number;
  dispose: () => void;
}

interface SplashDrop {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export function buildWaterwheel(scene: THREE.Scene): WaterwheelContext {
  const group = new THREE.Group();
  group.position.set(0, 0.14, 0);
  scene.add(group);

  const trackedGeometries: THREE.BufferGeometry[] = [];
  const trackedMaterials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    trackedGeometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    trackedMaterials.push(mat);
    return mat;
  };

  const cedarMat = trackMat(createToonMaterial(PALETTE.cedar));
  const cedarDarkMat = trackMat(createToonMaterial(PALETTE.cedarDark));
  const bambooMat = trackMat(createToonMaterial(PALETTE.bamboo));
  const creamMat = trackMat(createToonMaterial(PALETTE.cream));
  const stoneMat = trackMat(createToonMaterial(PALETTE.stone));
  const stoneWarmMat = trackMat(createToonMaterial(PALETTE.stoneWarm));
  const leafTipMat = trackMat(createToonMaterial(PALETTE.lotusPadRim));
  const leafDarkMat = trackMat(createToonMaterial(PALETTE.mossMid));
  const mossLightMat = trackMat(createToonMaterial(PALETTE.mossLight));
  const mossDarkMat = trackMat(createToonMaterial(PALETTE.mossDark));
  const basaltMat = trackMat(
    createToonMaterial(
      new THREE.Color(PALETTE.stone).lerp(new THREE.Color(PALETTE.ink), 0.46)
    )
  );
  const sporeGlowMat = trackMat(
    createToonMaterial(PALETTE.water, {
      emissive: PALETTE.water,
      emissiveIntensity: 0.48,
    })
  );
  const sporeGoldMat = trackMat(
    createToonMaterial(PALETTE.windowGlow, {
      emissive: PALETTE.windowGlow,
      emissiveIntensity: 0.42,
    })
  );
  const astrolabeBrassMat = trackMat(
    createToonMaterial(
      new THREE.Color(PALETTE.windowGlow).lerp(new THREE.Color(PALETTE.cedar), 0.22),
      {
        emissive: PALETTE.windowGlow,
        emissiveIntensity: 0.22,
      }
    )
  );
  const astrolabeJewelMat = trackMat(
    createToonMaterial(PALETTE.water, {
      emissive: PALETTE.water,
      emissiveIntensity: 0.4,
    })
  );

  // Stationary central stone & cedar bearing pier
  const pier = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.72, 0.92, 0.9, 10)),
    stoneMat
  );
  pier.position.y = -0.3;
  pier.receiveShadow = true;
  pier.castShadow = true;
  addInkOutline(pier, 1.06);
  group.add(pier);

  // Rotating Wheel Assembly
  const rotor = new THREE.Group();
  group.add(rotor);

  // Central Wooden Hub Drum
  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 1.02, 0.65, 12)),
    cedarDarkMat
  );
  hub.position.y = 0.15;
  hub.castShadow = true;
  hub.receiveShadow = true;
  addInkOutline(hub, 1.05);
  rotor.add(hub);

  const hubCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.28, 12)),
    creamMat
  );
  hubCap.position.y = 0.56;
  hubCap.castShadow = true;
  addInkOutline(hubCap, 1.07);
  rotor.add(hubCap);

  const finial = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
    bambooMat
  );
  finial.position.y = 0.78;
  addInkOutline(finial, 1.1);
  rotor.add(finial);

  // Inner Guide Ring & Wooden Slatted Carrier Ring
  const innerRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.1, 0.09, 7, 28)),
    bambooMat
  );
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.y = 0.06;
  innerRim.castShadow = true;
  addInkOutline(innerRim, 1.06);
  rotor.add(innerRim);

  const deckRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.05, 3.55, 30)),
    trackMat(
      createToonMaterial(PALETTE.cedar, {
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    )
  );
  deckRing.rotation.x = -Math.PI / 2;
  deckRing.position.y = 0.02;
  deckRing.receiveShadow = true;
  rotor.add(deckRing);

  // Outer Structural Rims per tier (toggled smoothly)
  const rimTier12 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.6, 0.12, 8, 36)),
    cedarDarkMat
  );
  rimTier12.rotation.x = Math.PI / 2;
  rimTier12.position.y = 0.12;
  rimTier12.castShadow = true;
  addInkOutline(rimTier12, 1.05);
  rotor.add(rimTier12);

  const rimTier3 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.15, 0.13, 8, 36)),
    leafDarkMat
  );
  rimTier3.rotation.x = Math.PI / 2;
  rimTier3.position.y = 0.12;
  rimTier3.castShadow = true;
  rimTier3.visible = false;
  addInkOutline(rimTier3, 1.05);
  rotor.add(rimTier3);

  // Tier 4 Outer Basalt Rim + Moss Keystones
  const rimTier4Group = new THREE.Group();
  rimTier4Group.visible = false;
  rotor.add(rimTier4Group);

  const rimTier4 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.32, 0.16, 8, 36)),
    basaltMat
  );
  rimTier4.rotation.x = Math.PI / 2;
  rimTier4.position.y = 0.13;
  rimTier4.castShadow = true;
  addInkOutline(rimTier4, 1.05);
  rimTier4Group.add(rimTier4);

  const t4KeystoneGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.42));
  for (let k = 0; k < WHEEL_PADDLE_COUNT; k++) {
    const ka = ((k + 0.5) / WHEEL_PADDLE_COUNT) * Math.PI * 2;
    const keystone = new THREE.Mesh(t4KeystoneGeo, leafDarkMat);
    keystone.position.set(Math.cos(ka) * 4.32, 0.16, -Math.sin(ka) * 4.32);
    keystone.rotation.y = ka;
    keystone.castShadow = true;
    addInkOutline(keystone, 1.07);
    rimTier4Group.add(keystone);
  }

  // Tier 5 Outer Mycelium Rim + Bioluminescent Spore Beads
  const rimTier5Group = new THREE.Group();
  rimTier5Group.visible = false;
  rotor.add(rimTier5Group);

  const rimTier5 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.5, 0.13, 8, 40)),
    mossDarkMat
  );
  rimTier5.rotation.x = Math.PI / 2;
  rimTier5.position.y = 0.12;
  rimTier5.castShadow = true;
  addInkOutline(rimTier5, 1.05);
  rimTier5Group.add(rimTier5);

  const t5RimSporeGeo = trackGeo(new THREE.SphereGeometry(0.14, 8, 8));
  for (let n = 0; n < WHEEL_PADDLE_COUNT * 2; n++) {
    const na = (n / (WHEEL_PADDLE_COUNT * 2)) * Math.PI * 2;
    const node = new THREE.Mesh(
      t5RimSporeGeo,
      n % 2 === 0 ? sporeGlowMat : sporeGoldMat
    );
    node.position.set(Math.cos(na) * 4.5, 0.22, -Math.sin(na) * 4.5);
    addInkOutline(node, 1.09);
    rimTier5Group.add(node);
  }

  // Tier 6 Outer Astrolabe Rim + Concentric Counter-Rotating Inner & Outer Ring Segments
  const rimTier6Group = new THREE.Group();
  rimTier6Group.visible = false;
  rotor.add(rimTier6Group);

  const rimTier6Base = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.7, 0.13, 8, 44)),
    cedarDarkMat
  );
  rimTier6Base.rotation.x = Math.PI / 2;
  rimTier6Base.position.y = 0.11;
  rimTier6Base.castShadow = true;
  addInkOutline(rimTier6Base, 1.05);
  rimTier6Group.add(rimTier6Base);

  const astrolabeInnerRingGroup = new THREE.Group();
  rimTier6Group.add(astrolabeInnerRingGroup);

  const astrolabeInnerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.55, 0.085, 8, 36)),
    astrolabeBrassMat
  );
  astrolabeInnerRing.rotation.x = Math.PI / 2;
  astrolabeInnerRing.position.y = 0.28;
  astrolabeInnerRing.castShadow = true;
  addInkOutline(astrolabeInnerRing, 1.06);
  astrolabeInnerRingGroup.add(astrolabeInnerRing);

  const astrolabeInnerArcGeo = trackGeo(
    new THREE.TorusGeometry(2.55, 0.13, 7, 12, Math.PI * 0.24)
  );
  const astrolabeGemGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
  for (let a = 0; a < 4; a++) {
    const aa = (a / 4) * Math.PI * 2;
    const innerArc = new THREE.Mesh(astrolabeInnerArcGeo, cedarMat);
    innerArc.rotation.x = Math.PI / 2;
    innerArc.rotation.z = aa;
    innerArc.position.y = 0.29;
    addInkOutline(innerArc, 1.07);
    astrolabeInnerRingGroup.add(innerArc);

    const gem = new THREE.Mesh(astrolabeGemGeo, astrolabeJewelMat);
    gem.position.set(Math.cos(aa) * 2.55, 0.36, -Math.sin(aa) * 2.55);
    addInkOutline(gem, 1.09);
    astrolabeInnerRingGroup.add(gem);
  }

  const astrolabeOuterRingGroup = new THREE.Group();
  rimTier6Group.add(astrolabeOuterRingGroup);

  const astrolabeOuterArcGeo = trackGeo(
    new THREE.TorusGeometry(4.72, 0.18, 8, 14, Math.PI * 0.22)
  );
  const astrolabeFinialGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 8));
  for (let o = 0; o < 5; o++) {
    const oa = (o / 5) * Math.PI * 2;
    const outerArc = new THREE.Mesh(astrolabeOuterArcGeo, astrolabeBrassMat);
    outerArc.rotation.x = Math.PI / 2;
    outerArc.rotation.z = oa;
    outerArc.position.y = 0.24;
    outerArc.castShadow = true;
    addInkOutline(outerArc, 1.06);
    astrolabeOuterRingGroup.add(outerArc);

    const orb = new THREE.Mesh(astrolabeFinialGeo, creamMat);
    orb.position.set(
      Math.cos(oa + Math.PI * 0.11) * 4.72,
      0.34,
      -Math.sin(oa + Math.PI * 0.11) * 4.72
    );
    addInkOutline(orb, 1.09);
    astrolabeOuterRingGroup.add(orb);
  }

  // Overdrive Flywheel 3D Brass Rim & Counterweights
  const overdriveGroup = new THREE.Group();
  overdriveGroup.visible = false;
  rotor.add(overdriveGroup);

  const brassMat = trackMat(
    createToonMaterial(0xf3b844, {
      emissive: 0xffd166,
      emissiveIntensity: 0.22,
    })
  );
  const flywheelBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.14, 0.13, 8, 32)),
    brassMat
  );
  flywheelBand.rotation.x = Math.PI / 2;
  flywheelBand.position.y = 0.2;
  flywheelBand.castShadow = true;
  addInkOutline(flywheelBand, 1.07);
  overdriveGroup.add(flywheelBand);

  const counterweightGeo = trackGeo(
    new THREE.CylinderGeometry(0.22, 0.24, 0.26, 8)
  );
  for (let w = 0; w < 5; w++) {
    const wa = (w / 5) * Math.PI * 2;
    const weight = new THREE.Mesh(counterweightGeo, brassMat);
    weight.position.set(Math.cos(wa) * 2.14, 0.22, Math.sin(wa) * 2.14);
    weight.castShadow = true;
    addInkOutline(weight, 1.08);
    overdriveGroup.add(weight);
  }

  // Hub Overcharge Ring (charges over 5s of sustained high manual RPM)
  const overchargeGroup = new THREE.Group();
  overchargeGroup.position.y = 0.34;
  group.add(overchargeGroup);

  const overchargeBaseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const overchargeBaseRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.28, 0.045, 8, 36)),
    overchargeBaseMat
  );
  overchargeBaseRing.rotation.x = Math.PI / 2;
  overchargeGroup.add(overchargeBaseRing);

  const OVERCHARGE_SEGMENTS = 16;
  const overchargeSegGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.075, 0.24));
  const overchargeSegments: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  for (let s = 0; s < OVERCHARGE_SEGMENTS; s++) {
    const segAngle = (s / OVERCHARGE_SEGMENTS) * Math.PI * 2;
    const segMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const segMesh = new THREE.Mesh(overchargeSegGeo, segMat);
    segMesh.position.set(Math.cos(segAngle) * 1.28, 0.02, -Math.sin(segAngle) * 1.28);
    segMesh.rotation.y = segAngle;
    segMesh.visible = false;
    overchargeGroup.add(segMesh);
    overchargeSegments.push({ mesh: segMesh, mat: segMat });
  }

  // Shockwave Ripple Expanding Ring (launches outer-rim sprites on trigger)
  const shockwaveGroup = new THREE.Group();
  shockwaveGroup.position.y = 0.26;
  shockwaveGroup.visible = false;
  group.add(shockwaveGroup);

  const shockwaveDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf7fbff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const shockwaveDisc = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.86, 1.22, 42)),
    shockwaveDiscMat
  );
  shockwaveDisc.rotation.x = -Math.PI / 2;
  shockwaveGroup.add(shockwaveDisc);

  const shockwaveTorusMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const shockwaveTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.04, 0.06, 8, 42)),
    shockwaveTorusMat
  );
  shockwaveTorus.rotation.x = Math.PI / 2;
  shockwaveGroup.add(shockwaveTorus);

  // Leaf-accented tip geometry for Tier 3 Lotus Hydro-Turbine
  const leafTipShape = new THREE.Shape();
  leafTipShape.moveTo(0, -0.26);
  leafTipShape.quadraticCurveTo(0.45, -0.2, 0.78, 0);
  leafTipShape.quadraticCurveTo(0.45, 0.2, 0, 0.26);
  leafTipShape.closePath();
  const leafTipGeo = trackGeo(
    new THREE.ExtrudeGeometry(leafTipShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    })
  );
  leafTipGeo.center();

  // Curved organic spore-fin shape for Tier 5 Bioluminescent Mycelium Rotor
  const sporeFinShape = new THREE.Shape();
  sporeFinShape.moveTo(0, -0.14);
  sporeFinShape.quadraticCurveTo(1.15, -0.34, 2.55, -0.18);
  sporeFinShape.quadraticCurveTo(2.95, -0.02, 2.7, 0.24);
  sporeFinShape.quadraticCurveTo(1.5, 0.16, 0, 0.14);
  sporeFinShape.closePath();
  const t5SporeFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(sporeFinShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 1,
    })
  );

  // Celestial astrolabe fin shape for Tier 6 Ancient Canopy Astrolabe Wheel
  const astrolabeFinShape = new THREE.Shape();
  astrolabeFinShape.moveTo(0, -0.12);
  astrolabeFinShape.lineTo(2.75, -0.28);
  astrolabeFinShape.quadraticCurveTo(3.25, 0, 2.85, 0.26);
  astrolabeFinShape.lineTo(0, 0.12);
  astrolabeFinShape.closePath();
  const t6FinGeo = trackGeo(
    new THREE.ExtrudeGeometry(astrolabeFinShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    })
  );

  // Build 10 Radial Spokes + 6 Distinct Blade Tier Assemblies
  const tier1Groups: THREE.Group[] = [];
  const tier2Groups: THREE.Group[] = [];
  const tier3Groups: THREE.Group[] = [];
  const tier4Groups: THREE.Group[] = [];
  const tier5Groups: THREE.Group[] = [];
  const tier6Groups: THREE.Group[] = [];

  const spokeBaseGeo = trackGeo(new THREE.BoxGeometry(2.75, 0.11, 0.17));
  const t1PaddleGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.42, 0.11));
  const t1BandGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.16));

  const t2BackGeo = trackGeo(new THREE.BoxGeometry(2.68, 0.58, 0.14));
  const t2FloorGeo = trackGeo(new THREE.BoxGeometry(2.68, 0.12, 0.56));
  const t2CheekGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.56));
  const t2TrimGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.6, 0.16));

  const t3ArmGeo = trackGeo(new THREE.BoxGeometry(3.25, 0.5, 0.14));
  const t3ScoopGeo = trackGeo(new THREE.BoxGeometry(3.1, 0.12, 0.58));
  const t3SpineGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.08, 0.08));

  const t4SpokeGeo = trackGeo(new THREE.BoxGeometry(3.35, 0.2, 0.3));
  const t4CupGeo = trackGeo(
    new THREE.CylinderGeometry(0.27, 0.24, 1.08, 8, 1, false, 0, Math.PI)
  );
  const t4SplitterGeo = trackGeo(new THREE.BoxGeometry(1.14, 0.46, 0.12));
  const t4FloorGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.12, 0.72));
  const t4MossLipGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.1, 0.68));

  const t5StemGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.16, 0.22));
  const t5GillGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.1, 0.12));
  const t5CapGeo = trackGeo(new THREE.SphereGeometry(0.22, 9, 7));
  const t5BulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));

  const t6SpokeGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.15, 0.22));
  const t6BracketGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.46, 0.52));
  const t6InlayGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.09, 0.14));
  const t6StarGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));

  for (let i = 0; i < WHEEL_PADDLE_COUNT; i++) {
    const theta = (i / WHEEL_PADDLE_COUNT) * Math.PI * 2;
    const bayGroup = new THREE.Group();
    bayGroup.rotation.y = theta;
    rotor.add(bayGroup);

    const spoke = new THREE.Mesh(spokeBaseGeo, bambooMat);
    spoke.position.set(2.25, 0.08, 0);
    spoke.castShadow = true;
    addInkOutline(spoke, 1.07);
    bayGroup.add(spoke);

    // --- Tier 1: Rough Bamboo Paddles ---
    const t1 = new THREE.Group();
    const t1Paddle = new THREE.Mesh(t1PaddleGeo, bambooMat);
    t1Paddle.position.set(2.35, 0.14, 0);
    t1Paddle.rotation.x = 0.24;
    t1Paddle.castShadow = true;
    t1Paddle.receiveShadow = true;
    addInkOutline(t1Paddle, 1.06);
    t1.add(t1Paddle);

    for (const bx of [1.65, 2.95]) {
      const band = new THREE.Mesh(t1BandGeo, cedarDarkMat);
      band.position.set(bx, 0.14, 0);
      band.rotation.x = 0.24;
      addInkOutline(band, 1.08);
      t1.add(band);
    }
    bayGroup.add(t1);
    tier1Groups.push(t1);

    // --- Tier 2: Broad Cedar Scoops ---
    const t2 = new THREE.Group();
    t2.visible = false;
    const t2Back = new THREE.Mesh(t2BackGeo, cedarMat);
    t2Back.position.set(2.5, 0.22, -0.18);
    t2Back.rotation.x = 0.18;
    t2Back.castShadow = true;
    t2Back.receiveShadow = true;
    addInkOutline(t2Back, 1.05);
    t2.add(t2Back);

    const t2Floor = new THREE.Mesh(t2FloorGeo, cedarDarkMat);
    t2Floor.position.set(2.5, 0.03, 0.04);
    t2Floor.castShadow = true;
    t2Floor.receiveShadow = true;
    addInkOutline(t2Floor, 1.05);
    t2.add(t2Floor);

    const t2OuterCheek = new THREE.Mesh(t2CheekGeo, cedarMat);
    t2OuterCheek.position.set(3.78, 0.16, 0.04);
    addInkOutline(t2OuterCheek, 1.07);
    t2.add(t2OuterCheek);

    const t2Trim = new THREE.Mesh(t2TrimGeo, creamMat);
    t2Trim.position.set(3.84, 0.22, -0.18);
    t2Trim.rotation.x = 0.18;
    addInkOutline(t2Trim, 1.08);
    t2.add(t2Trim);

    bayGroup.add(t2);
    tier2Groups.push(t2);

    // --- Tier 3: Lotus Hydro-Turbine (Extended Blades + Leaf Tips) ---
    const t3 = new THREE.Group();
    t3.visible = false;

    const t3Arm = new THREE.Mesh(t3ArmGeo, leafDarkMat);
    t3Arm.position.set(2.68, 0.22, -0.14);
    t3Arm.rotation.x = 0.28;
    t3Arm.castShadow = true;
    addInkOutline(t3Arm, 1.05);
    t3.add(t3Arm);

    const t3Scoop = new THREE.Mesh(t3ScoopGeo, cedarMat);
    t3Scoop.position.set(2.75, 0.04, 0.08);
    t3Scoop.castShadow = true;
    addInkOutline(t3Scoop, 1.05);
    t3.add(t3Scoop);

    const leafTip = new THREE.Mesh(leafTipGeo, leafTipMat);
    leafTip.position.set(4.32, 0.24, 0.0);
    leafTip.rotation.x = Math.PI / 2 - 0.25;
    leafTip.rotation.z = 0.18;
    leafTip.castShadow = true;
    addInkOutline(leafTip, 1.08);
    t3.add(leafTip);

    const creamSpine = new THREE.Mesh(t3SpineGeo, creamMat);
    creamSpine.position.set(4.24, 0.29, 0.0);
    creamSpine.rotation.y = -0.15;
    addInkOutline(creamSpine, 1.08);
    t3.add(creamSpine);

    bayGroup.add(t3);
    tier3Groups.push(t3);

    // --- Tier 4: Carved Basalt Pelton Wheel ---
    const t4 = new THREE.Group();
    t4.visible = false;

    const t4Spoke = new THREE.Mesh(t4SpokeGeo, basaltMat);
    t4Spoke.position.set(2.58, 0.09, 0);
    t4Spoke.castShadow = true;
    addInkOutline(t4Spoke, 1.06);
    t4.add(t4Spoke);

    const t4Floor = new THREE.Mesh(t4FloorGeo, basaltMat);
    t4Floor.position.set(3.45, 0.04, 0.0);
    t4Floor.castShadow = true;
    t4Floor.receiveShadow = true;
    addInkOutline(t4Floor, 1.05);
    t4.add(t4Floor);

    for (const cz of [-0.22, 0.22]) {
      const cup = new THREE.Mesh(t4CupGeo, basaltMat);
      cup.position.set(3.48, 0.18, cz);
      cup.rotation.z = Math.PI / 2;
      cup.rotation.x = 0.35;
      cup.castShadow = true;
      addInkOutline(cup, 1.06);
      t4.add(cup);
    }

    const t4Splitter = new THREE.Mesh(t4SplitterGeo, stoneWarmMat);
    t4Splitter.position.set(3.48, 0.24, 0);
    t4Splitter.castShadow = true;
    addInkOutline(t4Splitter, 1.07);
    t4.add(t4Splitter);

    const t4MossLip = new THREE.Mesh(t4MossLipGeo, mossLightMat);
    t4MossLip.position.set(3.52, 0.31, -0.12);
    t4MossLip.rotation.x = 0.22;
    addInkOutline(t4MossLip, 1.07);
    t4.add(t4MossLip);

    bayGroup.add(t4);
    tier4Groups.push(t4);

    // --- Tier 5: Bioluminescent Mycelium Rotor ---
    const t5 = new THREE.Group();
    t5.visible = false;

    const t5Stem = new THREE.Mesh(t5StemGeo, mossDarkMat);
    t5Stem.position.set(2.62, 0.08, 0);
    t5Stem.castShadow = true;
    addInkOutline(t5Stem, 1.06);
    t5.add(t5Stem);

    const t5Fin = new THREE.Mesh(t5SporeFinGeo, cedarDarkMat);
    t5Fin.position.set(1.58, 0.12, 0.02);
    t5Fin.rotation.x = Math.PI / 2 - 0.22;
    t5Fin.castShadow = true;
    addInkOutline(t5Fin, 1.06);
    t5.add(t5Fin);

    const t5Gill = new THREE.Mesh(t5GillGeo, sporeGlowMat);
    t5Gill.position.set(2.85, 0.22, -0.06);
    t5Gill.rotation.y = 0.06;
    addInkOutline(t5Gill, 1.08);
    t5.add(t5Gill);

    const t5Cap = new THREE.Mesh(t5CapGeo, sporeGlowMat);
    t5Cap.position.set(4.3, 0.24, 0.04);
    t5Cap.scale.set(1.25, 0.72, 1.1);
    t5Cap.castShadow = true;
    addInkOutline(t5Cap, 1.08);
    t5.add(t5Cap);

    const t5Bulb = new THREE.Mesh(t5BulbGeo, sporeGoldMat);
    t5Bulb.position.set(3.75, 0.28, -0.18);
    addInkOutline(t5Bulb, 1.1);
    t5.add(t5Bulb);

    bayGroup.add(t5);
    tier5Groups.push(t5);

    // --- Tier 6: Ancient Canopy Astrolabe Wheel ---
    const t6 = new THREE.Group();
    t6.visible = false;

    const t6Spoke = new THREE.Mesh(t6SpokeGeo, cedarDarkMat);
    t6Spoke.position.set(2.78, 0.09, 0);
    t6Spoke.castShadow = true;
    addInkOutline(t6Spoke, 1.06);
    t6.add(t6Spoke);

    const t6Fin = new THREE.Mesh(t6FinGeo, cedarMat);
    t6Fin.position.set(1.52, 0.13, 0.0);
    t6Fin.rotation.x = Math.PI / 2 - 0.24;
    t6Fin.castShadow = true;
    addInkOutline(t6Fin, 1.055);
    t6.add(t6Fin);

    const t6Inlay = new THREE.Mesh(t6InlayGeo, astrolabeBrassMat);
    t6Inlay.position.set(2.92, 0.22, -0.02);
    t6Inlay.castShadow = true;
    addInkOutline(t6Inlay, 1.07);
    t6.add(t6Inlay);

    const t6Bracket = new THREE.Mesh(t6BracketGeo, astrolabeBrassMat);
    t6Bracket.position.set(4.02, 0.2, 0.0);
    addInkOutline(t6Bracket, 1.07);
    t6.add(t6Bracket);

    const t6Star = new THREE.Mesh(t6StarGeo, astrolabeJewelMat);
    t6Star.position.set(4.56, 0.28, 0.0);
    addInkOutline(t6Star, 1.09);
    t6.add(t6Star);

    bayGroup.add(t6);
    tier6Groups.push(t6);
  }

  // Dynamic Water Splash Droplets (InstancedMesh)
  const MAX_SPLASH = 36;
  const splashGeo = trackGeo(new THREE.SphereGeometry(0.11, 6, 6));
  const splashMat = trackMat(
    new THREE.MeshBasicMaterial({ color: PALETTE.waterFoam })
  );
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, MAX_SPLASH);
  splashInst.frustumCulled = false;
  scene.add(splashInst);

  const splashes: SplashDrop[] = [];
  for (let i = 0; i < MAX_SPLASH; i++) {
    splashes.push({
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 1,
      maxLife: 1,
    });
  }
  const splashDummy = new THREE.Object3D();
  let splashAccum = 0;

  // Dynamic Surface Water Foam Trails behind spinning paddles
  const PADDLE_WAKE_COUNT = 32;
  const wakeGeo = trackGeo(new THREE.SphereGeometry(0.18, 7, 5));
  const wakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: PALETTE.waterFoam,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const wakeInst = new THREE.InstancedMesh(wakeGeo, wakeMat, PADDLE_WAKE_COUNT);
  wakeInst.frustumCulled = false;
  scene.add(wakeInst);

  const wakePuffs: Array<{
    x: number;
    z: number;
    vx: number;
    vz: number;
    life: number;
    maxLife: number;
    size: number;
  }> = [];
  for (let i = 0; i < PADDLE_WAKE_COUNT; i++) {
    wakePuffs.push({
      x: 0,
      z: -30,
      vx: 0,
      vz: 0,
      life: 1,
      maxLife: 1,
      size: 1,
    });
  }
  let wakeAccum = 0;

  // Physics & Upgrade State (starts idle until player spins or unlocks Auto-Stream)
  let angle = 0;
  let omega = 0;
  let autoSpin = false;
  let bladeTier: BladeTier = 1;
  let sluiceLevel = 0;
  let overdriveEnabled = false;
  let everflowEnabled = false;
  let beaverDamLevel = 0;
  let upgradePopScale = 1.0;
  let isDragging = false;
  let lastDragTime = 0;
  let lastManualSpinMs = -10000;
  let lastReleaseMs = -10000;
  let smoothedDragOmega = 0;
  let paddleSoundAngle = 0;
  let overchargeVisualProgress = 0;
  let shockwaveElapsed = -1;
  let myceliumPulseTime = 0;
  const SHOCKWAVE_DURATION = 0.72;

  const BASE_MAX_OMEGA = 12.2;
  const OVERDRIVE_MAX_OMEGA = 19.2;
  const getMaxOmega = () =>
    overdriveEnabled ? OVERDRIVE_MAX_OMEGA : BASE_MAX_OMEGA;

  const setAutoSpin = (enabled: boolean) => {
    autoSpin = enabled;
  };

  const setSluiceLevel = (level: number) => {
    sluiceLevel = Math.max(0, Math.min(15, level));
  };

  const setOverdrive = (enabled: boolean) => {
    if (overdriveEnabled !== enabled && enabled) {
      upgradePopScale = 1.12;
    }
    overdriveEnabled = enabled;
    overdriveGroup.visible = enabled;
  };

  const setEverflow = (enabled: boolean) => {
    everflowEnabled = enabled;
  };

  const setBeaverDamLevel = (level: number) => {
    beaverDamLevel = Math.max(0, Math.min(3, level));
  };

  const setBladeTier = (tier: BladeTier) => {
    if (bladeTier === tier) return;
    bladeTier = tier;
    const spec = BLADE_TIERS[tier];
    rimTier12.visible = tier <= 2;
    rimTier3.visible = tier === 3;
    rimTier4Group.visible = tier === 4;
    rimTier5Group.visible = tier === 5;
    rimTier6Group.visible = tier === 6;
    deckRing.scale.setScalar(spec.wheelRadius / 3.65);

    for (let i = 0; i < WHEEL_PADDLE_COUNT; i++) {
      tier1Groups[i].visible = tier === 1;
      tier2Groups[i].visible = tier === 2;
      tier3Groups[i].visible = tier === 3;
      tier4Groups[i].visible = tier === 4;
      tier5Groups[i].visible = tier === 5;
      tier6Groups[i].visible = tier === 6;
    }

    upgradePopScale = 1.14;
    omega += Math.sign(omega || 1) * 1.1;
  };

  const resetToTier1 = (startTier: BladeTier = 1, keepAutoSpin = false) => {
    setBladeTier(startTier);
    sluiceLevel = 0;
    if (!keepAutoSpin) {
      autoSpin = false;
    }
    upgradePopScale = 1.18;
    omega = 0;
  };

  const getBladeSpec = () => BLADE_TIERS[bladeTier];

  const startDrag = () => {
    isDragging = true;
    smoothedDragOmega = omega;
    const now = performance.now();
    lastDragTime = now;
    lastManualSpinMs = now;
  };

  const applyDragDeltaAngle = (deltaAngle: number, dt: number) => {
    angle += deltaAngle;
    const safeDt = Math.max(dt, 0.008);
    const maxOmega = getMaxOmega();
    const instantOmega = THREE.MathUtils.clamp(
      deltaAngle / safeDt,
      -maxOmega,
      maxOmega
    );
    smoothedDragOmega = THREE.MathUtils.lerp(
      smoothedDragOmega,
      instantOmega,
      overdriveEnabled ? 0.56 : 0.45
    );
    omega = smoothedDragOmega;
    const now = performance.now();
    lastDragTime = now;
    if (Math.abs(deltaAngle) > 0.002) {
      lastManualSpinMs = now;
    }
  };

  const endDrag = () => {
    isDragging = false;
    const now = performance.now();
    lastReleaseMs = now;
    if (now - lastDragTime > 90) {
      omega *= 0.4;
    } else if (Math.abs(omega) > 2.2) {
      lastManualSpinMs = now;
    }
  };

  const isManualActive = (windowMs = 1550) =>
    isDragging || performance.now() - lastManualSpinMs <= windowMs;

  const wasRecentlyReleased = (windowMs = 340) =>
    !isDragging && performance.now() - lastReleaseMs <= windowMs;

  const setOverchargeVisual = (progress: number) => {
    overchargeVisualProgress = THREE.MathUtils.clamp(progress, 0, 1);
  };

  const triggerShockwaveRipple = () => {
    shockwaveElapsed = 0;
    shockwaveGroup.visible = true;
    upgradePopScale = 1.13;
  };

  const spawnWakeFoam = (worldAngle: number, speedAbs: number) => {
    const rMax = getBladeSpec().wheelRadius;
    const r = Math.min(2.55, 1.5 + Math.random() * (rMax - 1.5));
    const wx = Math.cos(worldAngle) * r;
    if (Math.abs(wx) > 2.45) return;
    const wz = -Math.sin(worldAngle) * r;
    for (let i = 0; i < PADDLE_WAKE_COUNT; i++) {
      const w = wakePuffs[i];
      if (w.life < w.maxLife) continue;
      const dirSign = Math.sign(omega || 1);
      const tx = -Math.sin(worldAngle) * dirSign;
      const tz = -Math.cos(worldAngle) * dirSign;
      w.x = wx;
      w.z = wz;
      w.vx = -tx * (0.45 + speedAbs * 0.14) + (Math.random() - 0.5) * 0.3;
      w.vz = -tz * (0.45 + speedAbs * 0.14) + 1.05;
      w.life = 0;
      w.maxLife = 0.55 + Math.random() * 0.28;
      w.size = 0.8 + Math.min(0.65, speedAbs * 0.08);
      return;
    }
  };

  const spawnSplash = (worldAngle: number, speedAbs: number) => {
    const rMax = getBladeSpec().wheelRadius;
    for (let i = 0; i < MAX_SPLASH; i++) {
      const s = splashes[i];
      if (s.life >= s.maxLife) {
        const r = 1.6 + Math.random() * (rMax - 1.5);
        s.x = Math.cos(worldAngle) * r;
        s.z = -Math.sin(worldAngle) * r;
        s.y = -0.04;
        const tangentX = -Math.sin(worldAngle) * Math.sign(omega || 1);
        const tangentZ = -Math.cos(worldAngle) * Math.sign(omega || 1);
        s.vx = tangentX * (0.8 + speedAbs * 0.25) + (Math.random() - 0.5) * 0.9;
        s.vz = tangentZ * (0.8 + speedAbs * 0.25) + (Math.random() - 0.5) * 0.9;
        s.vy = 1.6 + Math.random() * (1.2 + speedAbs * 0.25);
        s.life = 0;
        s.maxLife = 0.35 + Math.random() * 0.25;
        return;
      }
    }
  };

  const update = (
    dt: number,
    activeEvent: ClearingEventId | null = null,
    petalFrenzyActive = false,
    skipVisualSync = false
  ) => {
    if (!isDragging) {
      // Sluice Channel Tuning & Overdrive Flywheel reduce water drag so spins glide longer
      const dragReduction =
        Math.max(0.22, 1 - sluiceLevel * 0.045) *
        (overdriveEnabled ? 0.56 : 1.0) *
        (petalFrenzyActive ? 0.65 : 1.0);
      const waterDrag = (Math.abs(omega) > 2.0 ? 0.92 : 0.68) * dragReduction;
      omega *= Math.exp(-waterDrag * dt);

      const monsoonMult = activeEvent === 'monsoon' ? 1.8 : 1.0;
      const overdriveAutoMult = overdriveEnabled ? 1.35 : 1.0;
      const everflowAutoMult = everflowEnabled ? 1.25 : 1.0;

      if (petalFrenzyActive) {
        const spec = getBladeSpec();
        const frenzyTarget =
          Math.max(4.6, spec.flingThreshold * 1.32) *
          (activeEvent === 'monsoon' ? 1.2 : 1.0) *
          (overdriveEnabled ? 1.18 : 1.0);
        const dir = omega < -0.2 ? -1 : 1;
        if (Math.abs(omega) < frenzyTarget) {
          omega = THREE.MathUtils.damp(omega, dir * frenzyTarget, 3.2, dt);
        }
      } else if (autoSpin) {
        const beaverDamTorqueMult = 1 + beaverDamLevel * 0.2;
        const autoTarget =
          (1.35 + sluiceLevel * 0.24) *
          monsoonMult *
          overdriveAutoMult *
          everflowAutoMult *
          beaverDamTorqueMult;
        const target = omega < -0.2 ? -autoTarget : autoTarget;
        omega = THREE.MathUtils.damp(
          omega,
          target,
          1.45 * beaverDamTorqueMult,
          dt
        );
      } else if (activeEvent === 'monsoon') {
        const surgeTarget = 1.65 * overdriveAutoMult;
        const dir = omega < -0.2 ? -1 : 1;
        if (Math.abs(omega) < surgeTarget) {
          omega = THREE.MathUtils.damp(omega, dir * surgeTarget, 1.1, dt);
        }
      } else if (Math.abs(omega) < 0.015) {
        omega = 0;
      }

      angle += omega * dt;
    }

    if (!skipVisualSync) {
      rotor.rotation.y = angle;
    }
    upgradePopScale = THREE.MathUtils.damp(upgradePopScale, 1.0, 9.5, dt);
    const speedNow = Math.abs(omega);
    if (bladeTier === 5) {
      myceliumPulseTime += dt * (1.8 + speedNow * 0.45);
    }
    if (!skipVisualSync) {
      rotor.scale.setScalar(upgradePopScale);
      if (bladeTier === 5) {
        const rpmBoost = Math.min(0.75, speedNow * 0.065);
        sporeGlowMat.emissiveIntensity =
          0.42 + rpmBoost + Math.sin(myceliumPulseTime) * 0.18;
        sporeGoldMat.emissiveIntensity =
          0.38 + rpmBoost * 0.85 + Math.cos(myceliumPulseTime * 1.15) * 0.16;
      } else if (bladeTier === 6) {
        astrolabeInnerRingGroup.rotation.y = -angle * 1.72;
        astrolabeOuterRingGroup.rotation.y = -angle * 1.32;
      }
    }

    // Animate Hub Overcharge Ring
    if (!skipVisualSync) {
      if (overchargeVisualProgress > 0.01) {
        overchargeGroup.visible = true;
        overchargeGroup.rotation.y += dt * (0.9 + overchargeVisualProgress * 2.2);
        overchargeBaseMat.opacity = 0.14 + overchargeVisualProgress * 0.42;
        overchargeBaseMat.color.setHex(
          overchargeVisualProgress >= 0.99 ? 0xf7fbff : 0xffd166
        );
        const exactLit = overchargeVisualProgress * OVERCHARGE_SEGMENTS;
        for (let s = 0; s < OVERCHARGE_SEGMENTS; s++) {
          const seg = overchargeSegments[s];
          const segFill = THREE.MathUtils.clamp(exactLit - s, 0, 1);
          if (segFill > 0.02) {
            seg.mesh.visible = true;
            seg.mat.opacity = 0.35 + segFill * 0.62;
            seg.mat.color.setHex(
              overchargeVisualProgress >= 0.99 ? 0x6ee7b7 : s % 2 === 0 ? 0xffd166 : 0xf2e8cf
            );
            const pulse =
              overchargeVisualProgress >= 0.99
                ? 1.15 + Math.sin(performance.now() * 0.015 + s * 0.4) * 0.12
                : 0.75 + segFill * 0.3;
            seg.mesh.scale.setScalar(pulse);
          } else {
            seg.mesh.visible = false;
          }
        }
      } else {
        overchargeGroup.visible = false;
      }
    }

    // Animate Expanding Shockwave Ripple
    if (shockwaveElapsed >= 0) {
      shockwaveElapsed += dt;
      const p = shockwaveElapsed / SHOCKWAVE_DURATION;
      if (p >= 1) {
        shockwaveElapsed = -1;
        shockwaveGroup.visible = false;
      } else if (!skipVisualSync) {
        const eased = 1 - Math.pow(1 - p, 2.2);
        const expandScale = 1 + eased * 3.85;
        shockwaveGroup.scale.set(expandScale, 1, expandScale);
        const fade = Math.pow(1 - p, 1.4);
        shockwaveDiscMat.opacity = fade * 0.65;
        shockwaveTorusMat.opacity = fade * 0.9;
      }
    }

    const stepAngle = (Math.PI * 2) / WHEEL_PADDLE_COUNT;
    if (Math.abs(angle - paddleSoundAngle) >= stepAngle) {
      paddleSoundAngle = angle;
      if (Math.abs(omega) > 0.65) {
        soundEngine.playPaddleSplash(Math.abs(omega) / 4);
      }
    }

    const speedAbs = Math.abs(omega);
    if (speedAbs > 0.65) {
      wakeAccum += dt * (4.5 + speedAbs * 3.8);
      while (wakeAccum >= 1) {
        wakeAccum -= 1;
        const paddleIdx = Math.floor(Math.random() * WHEEL_PADDLE_COUNT);
        const worldAngle = angle + (paddleIdx / WHEEL_PADDLE_COUNT) * Math.PI * 2;
        spawnWakeFoam(worldAngle, speedAbs);
      }
    }
    if (speedAbs > 1.0) {
      splashAccum += dt * speedAbs * 4.5;
      while (splashAccum >= 1) {
        splashAccum -= 1;
        const paddleIdx = Math.floor(Math.random() * WHEEL_PADDLE_COUNT);
        const worldAngle = angle + (paddleIdx / WHEEL_PADDLE_COUNT) * Math.PI * 2;
        if (Math.abs(Math.cos(worldAngle) * 2.8) < 2.5) {
          spawnSplash(worldAngle, speedAbs);
        }
      }
    }

    for (let i = 0; i < PADDLE_WAKE_COUNT; i++) {
      const w = wakePuffs[i];
      if (w.life < w.maxLife) {
        w.life += dt;
        w.x += w.vx * dt;
        w.z += w.vz * dt;
        if (!skipVisualSync) {
          const prog = w.life / w.maxLife;
          const s = Math.max(0.01, Math.sin(prog * Math.PI) * w.size);
          splashDummy.position.set(w.x, -0.125, w.z);
          splashDummy.scale.set(s * 1.4, s * 0.24, s * 1.4);
        }
      } else if (!skipVisualSync) {
        splashDummy.position.set(0, -25, 0);
        splashDummy.scale.setScalar(0.001);
      }
      if (!skipVisualSync) {
        splashDummy.updateMatrix();
        wakeInst.setMatrixAt(i, splashDummy.matrix);
      }
    }
    if (!skipVisualSync) {
      wakeInst.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < MAX_SPLASH; i++) {
      const s = splashes[i];
      if (s.life < s.maxLife) {
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.vy -= 9.5 * dt;
        if (!skipVisualSync) {
          const progress = s.life / s.maxLife;
          const scale = Math.max(0.01, (1 - progress) * 1.15);
          splashDummy.position.set(s.x, s.y, s.z);
          splashDummy.scale.setScalar(scale);
        }
      } else if (!skipVisualSync) {
        splashDummy.position.set(0, -20, 0);
        splashDummy.scale.setScalar(0.001);
      }
      if (!skipVisualSync) {
        splashDummy.updateMatrix();
        splashInst.setMatrixAt(i, splashDummy.matrix);
      }
    }
    if (!skipVisualSync) {
      splashInst.instanceMatrix.needsUpdate = true;
    }
  };

  const getRPM = () => (Math.abs(omega) * 60) / (Math.PI * 2);

  const dispose = () => {
    for (const geo of trackedGeometries) {
      geo.dispose();
    }
    for (const mat of trackedMaterials) {
      mat.dispose();
    }
    trackedGeometries.length = 0;
    trackedMaterials.length = 0;
  };

  return {
    group,
    rotor,
    get angle() {
      return angle;
    },
    get omega() {
      return omega;
    },
    get autoSpin() {
      return autoSpin;
    },
    get isDragging() {
      return isDragging;
    },
    get bladeTier() {
      return bladeTier;
    },
    setAutoSpin,
    setBladeTier,
    setSluiceLevel,
    setOverdrive,
    setEverflow,
    setBeaverDamLevel,
    getMaxOmega,
    resetToTier1,
    getBladeSpec,
    applyDragDeltaAngle,
    startDrag,
    endDrag,
    isManualActive,
    wasRecentlyReleased,
    setOverchargeVisual,
    triggerShockwaveRipple,
    update,
    getRPM,
    dispose,
  };
}
