import * as THREE from 'three';
import {
  PALETTE,
  addInkOutline,
  createMossClearingTexture,
  createWarmLightPoolTexture,
  createWaterTexture,
  createToonMaterial,
} from './palette';
import {
  BloomSkillsState,
  ClearingEventId,
  SanctuaryLevels,
} from './types';

export interface LotusPadNode {
  id: number;
  position: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  bouncePhase: number;
  bounceAmplitude: number;
  enabled: boolean;
  isNetworkPad: boolean;
}

export interface FoamRing {
  mesh: THREE.Mesh;
  baseScale: number;
  phase: number;
  speed: number;
  centerX: number;
  centerZ: number;
}

export interface SmokePuff {
  mesh: THREE.Mesh;
  progress: number;
  speed: number;
  driftX: number;
  driftZ: number;
}

export interface EnvironmentContext {
  lotusPads: LotusPadNode[];
  waterTexture: THREE.CanvasTexture;
  sideBrookTexture: THREE.CanvasTexture;
  mossTexture: THREE.CanvasTexture;
  foamRings: FoamRing[];
  smokePuffs: SmokePuff[];
  canoeGroup: THREE.Group;
  canoeGroup2: THREE.Group;
  cabinDoorWorld: THREE.Vector3;
  dockWorld: THREE.Vector3;
  twinWheelCenter: THREE.Vector3;
  flumeWaypoints: THREE.Vector3[];
  getTwinWheelAngle: () => number;
  triggerLotusBounce: (padIndex: number, strength?: number) => void;
  syncVisualUpgrades: (
    levels: SanctuaryLevels,
    blooms: number,
    bloomSkills?: BloomSkillsState
  ) => void;
  update: (
    dt: number,
    elapsed: number,
    wheelSpeedAbs: number,
    activeEvent?: ClearingEventId | null
  ) => void;
}

export function buildJungleEnvironment(scene: THREE.Scene): EnvironmentContext {
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  // 1. Expansive Clearing Ground & Stream Channel
  const mossTex = createMossClearingTexture();
  const groundMat = createToonMaterial(0xffffff, { map: mossTex });
  const darkMossMat = createToonMaterial(PALETTE.mossDark);
  const midMossMat = createToonMaterial(PALETTE.mossMid);
  const lightMossMat = createToonMaterial(PALETTE.mossLight);
  const cedarMat = createToonMaterial(PALETTE.cedar);
  const cedarDarkMat = createToonMaterial(PALETTE.cedarDark);
  const bambooMat = createToonMaterial(PALETTE.bamboo);
  const creamMat = createToonMaterial(PALETTE.cream);
  const stoneMat = createToonMaterial(PALETTE.stone);
  const stoneWarmMat = createToonMaterial(PALETTE.stoneWarm);

  // Stream bed underneath water (main straight channel + wide valley floor downstream)
  const streamBed = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.5, 72),
    createToonMaterial(0x285f7a)
  );
  streamBed.position.set(0, -0.78, -14);
  streamBed.receiveShadow = true;
  envGroup.add(streamBed);

  const downstreamValleyBed = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.5, 34),
    createToonMaterial(0x285f7a)
  );
  downstreamValleyBed.position.set(6, -0.78, 35);
  downstreamValleyBed.receiveShadow = true;
  envGroup.add(downstreamValleyBed);

  // Left bank (-X) and Right bank (+X) ending cleanly where downstream valley bends (+Z = 20)
  const bankWidth = 38;
  const straightBankLen = 70;
  const leftBank = new THREE.Mesh(
    new THREE.BoxGeometry(bankWidth, 0.8, straightBankLen),
    groundMat
  );
  leftBank.position.set(-2.65 - bankWidth / 2, -0.4, -15);
  leftBank.receiveShadow = true;
  envGroup.add(leftBank);

  const rightBank = new THREE.Mesh(
    new THREE.BoxGeometry(bankWidth, 0.8, straightBankLen),
    groundMat
  );
  rightBank.position.set(2.65 + bankWidth / 2, -0.4, -15);
  rightBank.receiveShadow = true;
  envGroup.add(rightBank);

  // Stream bank retaining stones (organic cel-shaded curbing along x = ±2.65)
  const curbStoneGeo = new THREE.DodecahedronGeometry(0.65, 0);
  for (let z = -34; z <= 19.5; z += 1.55) {
    // Leave clean opening around wheel sluice (-3.6 to +3.6)
    if (Math.abs(z) < 3.6) continue;
    for (const side of [-1, 1]) {
      const stone = new THREE.Mesh(
        curbStoneGeo,
        Math.abs(z) % 3 < 1.5 ? stoneMat : stoneWarmMat
      );
      const jitterX = Math.sin(z * 1.7 + side) * 0.22;
      const s = 0.75 + Math.abs(Math.cos(z * 2.1 + side)) * 0.48;
      stone.position.set(side * 2.65 + jitterX, -0.05, z);
      stone.scale.set(s * 1.15, s * 0.55, s);
      stone.rotation.y = z * 0.8 + side;
      stone.receiveShadow = true;
      stone.castShadow = true;
      addInkOutline(stone, 1.07);
      envGroup.add(stone);
    }
  }

  // Crystal-clear turquoise stream water plane (upstream cascade to valley bend transition)
  const waterTexture = createWaterTexture();
  waterTexture.repeat.set(1, 7);
  const waterMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: waterTexture,
    gradientMap: createToonMaterial(PALETTE.water).gradientMap,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 72), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.16, -14);
  waterMesh.receiveShadow = true;
  envGroup.add(waterMesh);

  // --- Upstream Stepped Mossy Rock Cascade & Springhead (z = -29.5 to -38) ---
  // Tucked cleanly behind upper treeline and upstream of canoe spawn (-26.5)
  const cascadeGroup = new THREE.Group();
  envGroup.add(cascadeGroup);

  const cascadeShelfMat = createToonMaterial(PALETTE.stone);
  const cascadeDeepMat = createToonMaterial(PALETTE.mossDark);
  const cascadeFoamMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  // Stepped rock ledges raising the upper river gorge
  const shelves = [
    { z: -30.5, y: 0.45, w: 6.4, d: 2.6 },
    { z: -33.2, y: 1.55, w: 7.4, d: 3.2 },
    { z: -36.5, y: 2.75, w: 9.2, d: 4.0 },
  ];
  for (const sh of shelves) {
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(sh.w, 1.5, sh.d),
      cascadeShelfMat
    );
    ledge.position.set(0, sh.y - 0.55, sh.z);
    ledge.castShadow = true;
    ledge.receiveShadow = true;
    addInkOutline(ledge, 1.03);
    cascadeGroup.add(ledge);
  }

  // Flanking canyon boulders & mossy crest rocks around the cascade
  const canyonRocks = [
    { x: -3.6, y: 0.7, z: -29.6, s: 1.8 },
    { x: 3.7, y: 0.8, z: -29.8, s: 1.9 },
    { x: -4.2, y: 1.8, z: -32.4, s: 2.2 },
    { x: 4.4, y: 1.9, z: -32.8, s: 2.1 },
    { x: -5.0, y: 2.9, z: -35.6, s: 2.6 },
    { x: 5.1, y: 3.0, z: -35.8, s: 2.5 },
    { x: -1.6, y: 2.7, z: -36.8, s: 1.5 },
    { x: 1.8, y: 2.75, z: -36.6, s: 1.55 },
  ];
  canyonRocks.forEach((cr, idx) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.85, 0),
      idx % 2 === 0 ? stoneMat : stoneWarmMat
    );
    rock.position.set(cr.x, cr.y, cr.z);
    rock.scale.set(cr.s * 1.15, cr.s * 0.85, cr.s);
    rock.rotation.set(idx * 0.4, idx * 1.1, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    addInkOutline(rock, 1.05);
    cascadeGroup.add(rock);

    const mossCap = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      idx % 2 === 0 ? lightMossMat : cascadeDeepMat
    );
    mossCap.position.set(cr.x, cr.y + cr.s * 0.62, cr.z);
    mossCap.scale.set(cr.s * 0.95, cr.s * 0.36, cr.s * 0.85);
    addInkOutline(mossCap, 1.06);
    cascadeGroup.add(mossCap);
  });

  // Animated waterfall spill sheets flowing down the rock steps
  const cascadeWaterTex = createWaterTexture();
  cascadeWaterTex.repeat.set(1, 2.2);
  const cascadeWaterMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: cascadeWaterTex,
    gradientMap: waterMat.gradientMap,
    transparent: true,
    opacity: 0.92,
  });

  const upperFall = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.4),
    cascadeWaterMat
  );
  upperFall.position.set(0, 1.85, -33.4);
  upperFall.rotation.x = -0.62;
  cascadeGroup.add(upperFall);

  const lowerFall = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 3.6),
    cascadeWaterMat
  );
  lowerFall.position.set(0, 0.55, -30.2);
  lowerFall.rotation.x = -0.68;
  cascadeGroup.add(lowerFall);

  // Animated foam puffs at cascade plunge pool (z = -28.4..-29.5)
  const cascadeFoamPuffs: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    phase: number;
    speed: number;
  }> = [];
  const cascadePuffGeo = new THREE.SphereGeometry(0.28, 8, 6);
  for (let i = 0; i < 10; i++) {
    const puff = new THREE.Mesh(cascadePuffGeo, cascadeFoamMat);
    const bx = -2.1 + (i / 9) * 4.2;
    const bz = -28.7 + Math.sin(i * 1.9) * 0.45;
    puff.position.set(bx, -0.05, bz);
    puff.scale.set(1.25, 0.45, 1.1);
    cascadeGroup.add(puff);
    cascadeFoamPuffs.push({
      mesh: puff,
      baseX: bx,
      baseZ: bz,
      phase: i * 0.62,
      speed: 2.2 + (i % 3) * 0.45,
    });
  }

  // --- Downstream Curved Valley Bend (z = +20 to +46 curving smoothly toward +X) ---
  const downstreamBendCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.155, 19.5),
    new THREE.Vector3(0.45, -0.155, 25.5),
    new THREE.Vector3(2.45, -0.155, 31.8),
    new THREE.Vector3(6.2, -0.155, 37.8),
    new THREE.Vector3(11.5, -0.155, 43.5),
  ]);

  const buildWaterRibbonGeometry = (
    curve: THREE.CatmullRomCurve3,
    halfWidth: number,
    segments: number
  ): THREE.BufferGeometry => {
    const pts = curve.getSpacedPoints(segments);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let cumLen = 0;
    const tang = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) cumLen += pts[i].distanceTo(pts[i - 1]);
      curve.getTangent(i / segments, tang);
      const nx = -tang.z;
      const nz = tang.x;
      const nLen = Math.hypot(nx, nz) || 1;
      const px = (nx / nLen) * halfWidth;
      const pz = (nz / nLen) * halfWidth;
      positions.push(pts[i].x - px, pts[i].y, pts[i].z - pz);
      positions.push(pts[i].x + px, pts[i].y, pts[i].z + pz);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, cumLen * 0.14, 1, cumLen * 0.14);
      if (i < pts.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  };

  const downstreamBendWater = new THREE.Mesh(
    buildWaterRibbonGeometry(downstreamBendCurve, 2.85, 22),
    waterMat
  );
  downstreamBendWater.receiveShadow = true;
  envGroup.add(downstreamBendWater);

  // Curved flanking grassy bank terraces alongside the downstream bend (y top = 0.0)
  const buildBendBankGeometry = (
    sideSign: -1 | 1,
    innerOffset: number,
    outerWidth: number,
    segments: number
  ): THREE.BufferGeometry => {
    const pts = downstreamBendCurve.getSpacedPoints(segments);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const tang = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      downstreamBendCurve.getTangent(i / segments, tang);
      const nx = -tang.z;
      const nz = tang.x;
      const nLen = Math.hypot(nx, nz) || 1;
      const ux = (nx / nLen) * sideSign;
      const uz = (nz / nLen) * sideSign;
      const ix = pts[i].x + ux * innerOffset;
      const iz = pts[i].z + uz * innerOffset;
      const ox = pts[i].x + ux * (innerOffset + outerWidth);
      const oz = pts[i].z + uz * (innerOffset + outerWidth);
      positions.push(ix, 0, iz);
      positions.push(ox, 0, oz);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(ix * 0.022, iz * 0.016, ox * 0.022, oz * 0.016);
      if (i < pts.length - 1) {
        const base = i * 2;
        if (sideSign === 1) {
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        } else {
          indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  };

  const downstreamLeftBank = new THREE.Mesh(
    buildBendBankGeometry(1, 2.75, 34, 22),
    groundMat
  );
  downstreamLeftBank.receiveShadow = true;
  envGroup.add(downstreamLeftBank);

  const downstreamRightBank = new THREE.Mesh(
    buildBendBankGeometry(-1, 2.75, 34, 22),
    groundMat
  );
  downstreamRightBank.receiveShadow = true;
  envGroup.add(downstreamRightBank);

  // Curved mossy boulders & valley bend framing stones
  for (let b = 0; b <= 10; b++) {
    const t = b / 10;
    const pt = downstreamBendCurve.getPoint(t);
    const tang = downstreamBendCurve.getTangent(t);
    const nx = -tang.z;
    const nz = tang.x;
    for (const side of [-1, 1]) {
      const rock = new THREE.Mesh(
        curbStoneGeo,
        b % 2 === 0 ? stoneMat : stoneWarmMat
      );
      const offset = 3.15 + (b % 3) * 0.25;
      rock.position.set(
        pt.x + nx * side * offset,
        0.04,
        pt.z + nz * side * offset
      );
      const sc = 1.05 + (b % 3) * 0.25;
      rock.scale.set(sc * 1.25, sc * 0.65, sc);
      rock.rotation.y = b * 0.9 + side;
      rock.castShadow = true;
      rock.receiveShadow = true;
      addInkOutline(rock, 1.06);
      envGroup.add(rock);
    }
  }

  // --- Continuous Winding Side Brook on Left Bank (Mossy Springhead -> Under Footbridge -> Main Stream Confluence) ---
  const sideBrookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.2, 0.015, -7.8),
    new THREE.Vector3(-11.0, 0.015, -3.2),
    new THREE.Vector3(-9.7, 0.015, 1.2),
    new THREE.Vector3(-8.8, 0.015, 4.3),
    new THREE.Vector3(-8.1, 0.015, 8.6),
    new THREE.Vector3(-6.8, 0.015, 13.6),
    new THREE.Vector3(-4.0, 0.015, 17.8),
    new THREE.Vector3(-2.65, 0.0, 19.4),
    new THREE.Vector3(-1.3, -0.145, 21.0),
  ]);

  const sideBrookTexture = createWaterTexture();
  sideBrookTexture.repeat.set(1, 1.2);
  const sideBrookMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: sideBrookTexture,
    gradientMap: waterMat.gradientMap,
    transparent: true,
    opacity: 0.88,
  });
  const sideBrook = new THREE.Mesh(
    buildWaterRibbonGeometry(sideBrookCurve, 1.08, 32),
    sideBrookMat
  );
  sideBrook.receiveShadow = true;
  envGroup.add(sideBrook);

  // Side brook stone border & mossy springhead grotto at (-12.2, -7.8)
  const springRocks = [
    { x: -12.7, z: -8.6, s: 1.25, y: 0.38 },
    { x: -11.4, z: -8.7, s: 1.05, y: 0.32 },
    { x: -13.4, z: -7.5, s: 0.95, y: 0.28 },
    { x: -12.3, z: -8.1, s: 0.75, y: 0.62 },
  ];
  springRocks.forEach((sr, idx) => {
    const r = new THREE.Mesh(
      curbStoneGeo,
      idx % 2 === 0 ? stoneMat : stoneWarmMat
    );
    r.position.set(sr.x, sr.y, sr.z);
    r.scale.set(sr.s * 1.2, sr.s * 0.72, sr.s);
    r.rotation.y = idx * 1.1;
    r.castShadow = true;
    r.receiveShadow = true;
    addInkOutline(r, 1.07);
    envGroup.add(r);
  });

  for (let i = 1; i <= 14; i++) {
    const t = i / 15;
    // Leave footbridge clearance around t ~ 0.38..0.48
    if (t > 0.36 && t < 0.5) continue;
    const pt = sideBrookCurve.getPoint(t);
    const tang = sideBrookCurve.getTangent(t);
    const nx = -tang.z;
    const nz = tang.x;
    const side = i % 2 === 0 ? 1 : -1;
    const edgeRock = new THREE.Mesh(
      curbStoneGeo,
      i % 3 === 0 ? stoneWarmMat : stoneMat
    );
    const sc = 0.45 + (i % 3) * 0.16;
    edgeRock.position.set(
      pt.x + nx * side * 1.22,
      Math.max(-0.08, pt.y - 0.02),
      pt.z + nz * side * 1.22
    );
    edgeRock.scale.set(sc * 1.2, sc * 0.55, sc);
    edgeRock.rotation.y = i * 0.75;
    edgeRock.receiveShadow = true;
    addInkOutline(edgeRock, 1.08);
    envGroup.add(edgeRock);
  }

  // 2. White Ink Foam Rings on the Water Surface (including upstream cascade & side brook spring)
  const foamRings: FoamRing[] = [];
  const foamGeo = new THREE.RingGeometry(0.45, 0.58, 24);
  const foamMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const ringSpots = [
    { x: 0, z: 0, scale: 3.4, speed: 0.55 },
    { x: 0, z: 0, scale: 2.2, speed: 0.72 },
    { x: -1.1, z: 4.5, scale: 0.9, speed: 0.8 },
    { x: 1.2, z: -4.8, scale: 0.95, speed: 0.75 },
    { x: 0.5, z: 7.4, scale: 1.1, speed: 0.68 },
    { x: -0.7, z: -7.5, scale: 1.05, speed: 0.64 },
    { x: 0.2, z: -16.5, scale: 1.15, speed: 0.7 },
    { x: -0.3, z: -27.8, scale: 2.0, speed: 0.95 },
    { x: 0.9, z: 16.0, scale: 1.05, speed: 0.65 },
    { x: -1.3, z: 21.8, scale: 1.1, speed: 0.72 },
    { x: -11.9, z: -7.2, scale: 0.75, speed: 0.85 },
  ];
  ringSpots.forEach((spot, idx) => {
    const ring = new THREE.Mesh(foamGeo, foamMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(spot.x, spot.x < -5 ? 0.03 : -0.135, spot.z);
    envGroup.add(ring);
    foamRings.push({
      mesh: ring,
      baseScale: spot.scale,
      phase: idx * 0.37,
      speed: spot.speed,
      centerX: spot.x,
      centerZ: spot.z,
    });
  });

  // 3. Mossy Stepping Stones & Arched Wooden Footbridge (Left Bank)
  const pathPoints = [
    new THREE.Vector3(-13.8, 0.02, 7.6),
    new THREE.Vector3(-12.3, 0.02, 6.7),
    new THREE.Vector3(-10.8, 0.02, 5.8),
    // Footbridge spans -10.2 to -7.4 around z=4.6..3.2
    new THREE.Vector3(-6.8, 0.02, 2.5),
    new THREE.Vector3(-5.6, 0.02, 1.5),
    new THREE.Vector3(-4.6, 0.02, 0.6),
  ];

  const flagstoneGeo = new THREE.CylinderGeometry(0.62, 0.7, 0.09, 7);
  pathPoints.forEach((pt, idx) => {
    const stone = new THREE.Mesh(
      flagstoneGeo,
      idx % 2 === 0 ? stoneWarmMat : stoneMat
    );
    stone.position.set(pt.x, 0.025, pt.z);
    stone.rotation.y = idx * 0.9;
    stone.scale.set(1.1, 1, 0.88);
    stone.receiveShadow = true;
    addInkOutline(stone, 1.06);
    envGroup.add(stone);
  });

  // Arched Wooden Footbridge spanning the side-brook at (-8.8, 0, 4.3)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-8.8, 0.0, 4.3);
  bridgeGroup.rotation.y = 0.58; // aligned from (-10.4, 5.4) toward (-7.2, 3.2)
  envGroup.add(bridgeGroup);

  const plankCount = 9;
  const plankGeo = new THREE.BoxGeometry(0.36, 0.09, 1.55);
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1) - 0.5; // -0.5 to 0.5
    const x = t * 3.1;
    const archY = Math.cos(t * Math.PI) * 0.44 + 0.06;
    const plank = new THREE.Mesh(
      plankGeo,
      i % 2 === 0 ? cedarMat : bambooMat
    );
    plank.position.set(x, archY, 0);
    plank.rotation.z = -Math.sin(t * Math.PI) * 0.35;
    plank.castShadow = true;
    plank.receiveShadow = true;
    addInkOutline(plank, 1.07);
    bridgeGroup.add(plank);
  }

  // Bridge posts & curved handrails
  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.95, 7);
  for (const xPos of [-1.45, 0, 1.45]) {
    const archOffset = xPos === 0 ? 0.44 : 0.1;
    for (const zSide of [-0.75, 0.75]) {
      const post = new THREE.Mesh(postGeo, cedarDarkMat);
      post.position.set(xPos, 0.48 + archOffset, zSide);
      post.castShadow = true;
      addInkOutline(post, 1.08);
      bridgeGroup.add(post);
    }
  }
  for (const zSide of [-0.75, 0.75]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 0.96, zSide),
      new THREE.Vector3(0, 1.38, zSide),
      new THREE.Vector3(1.55, 0.96, zSide),
    ]);
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(railCurve, 12, 0.055, 6, false),
      bambooMat
    );
    rail.castShadow = true;
    addInkOutline(rail, 1.08);
    bridgeGroup.add(rail);
  }

  // 4. Entry Dock (-X bank edge at x = -4.2, z = 0)
  const dockGroup = new THREE.Group();
  dockGroup.position.set(-4.35, 0.0, 0);
  envGroup.add(dockGroup);

  const dockDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.16, 3.0),
    cedarMat
  );
  dockDeck.position.set(0, 0.08, 0);
  dockDeck.receiveShadow = true;
  dockDeck.castShadow = true;
  addInkOutline(dockDeck, 1.04);
  dockGroup.add(dockDeck);

  // Dock bollards & lantern post
  for (const zPos of [-1.3, 1.3]) {
    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.75, 8),
      cedarDarkMat
    );
    bollard.position.set(0.85, 0.42, zPos);
    bollard.castShadow = true;
    addInkOutline(bollard, 1.08);
    dockGroup.add(bollard);
  }
  const dockLanternMat = createToonMaterial(PALETTE.windowGlow, {
    emissive: PALETTE.windowGlow,
    emissiveIntensity: 0.75,
  });
  const dockLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    dockLanternMat
  );
  dockLantern.position.set(0.85, 0.88, 1.3);
  addInkOutline(dockLantern, 1.1);
  dockGroup.add(dockLantern);

  // Soft Warm Ground Light Pools (zero-cost radial glow discs under lanterns & cabin)
  const warmGlowTex = createWarmLightPoolTexture();
  const warmPoolGeo = new THREE.PlaneGeometry(3.2, 3.2);
  const warmPools: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseOpacity: number;
    phase: number;
    parentGroup?: THREE.Group;
  }> = [];

  const addGroundLightPool = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    scale: number,
    baseOpacity: number,
    phase: number
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(warmPoolGeo, mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, y, z);
    disc.scale.setScalar(scale);
    parent.add(disc);
    warmPools.push({ mesh: disc, mat, baseOpacity, phase, parentGroup: parent });
  };

  addGroundLightPool(dockGroup, 0.85, 0.175, 1.3, 0.95, 0.42, 0.4);

  // 5. Cabin Sluice Porch & Cozy Overgrown A-Frame Jungle Cabin (+X bank)
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(6.9, 0, -0.3);
  envGroup.add(cabinGroup);

  // Porch deck + sluice bridge extending toward wheel exit (+3.7, 0, 0)
  const sluiceDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.16, 2.2),
    cedarMat
  );
  sluiceDeck.position.set(-2.2, 0.08, 0.3);
  sluiceDeck.receiveShadow = true;
  sluiceDeck.castShadow = true;
  addInkOutline(sluiceDeck, 1.04);
  cabinGroup.add(sluiceDeck);

  // Sluice wooden guide rails
  for (const zRail of [-0.68, 1.28]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.24, 0.12),
      bambooMat
    );
    rail.position.set(-2.1, 0.28, zRail);
    rail.castShadow = true;
    addInkOutline(rail, 1.08);
    cabinGroup.add(rail);
  }

  // Stone Cabin Foundation Plinth
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.42, 4.8),
    stoneMat
  );
  foundation.position.set(0.8, 0.21, 0);
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  addInkOutline(foundation, 1.03);
  cabinGroup.add(foundation);

  // Cabin Inner Walls (warm sunlit cream + cedar trim)
  const cabinBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.1, 3.8),
    creamMat
  );
  cabinBody.position.set(0.8, 1.45, 0);
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  addInkOutline(cabinBody, 1.03);
  cabinGroup.add(cabinBody);

  // Steep A-frame Pitched Roof (ExtrudeGeometry triangular cross-section)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.75, 0);
  roofShape.lineTo(0, 3.9);
  roofShape.lineTo(2.75, 0);
  roofShape.lineTo(2.2, 0);
  roofShape.lineTo(0, 3.25);
  roofShape.lineTo(-2.2, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 4.7,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.center();
  const roofMesh = new THREE.Mesh(roofGeo, cedarDarkMat);
  roofMesh.position.set(0.8, 2.55, 0);
  roofMesh.rotation.y = Math.PI / 2;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  addInkOutline(roofMesh, 1.025);
  cabinGroup.add(roofMesh);

  // Ridge beam accent & roof moss pads
  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.24, 0.28),
    bambooMat
  );
  ridgeBeam.position.set(0.8, 4.45, 0);
  ridgeBeam.castShadow = true;
  addInkOutline(ridgeBeam, 1.07);
  cabinGroup.add(ridgeBeam);

  const roofMoss1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75, 0),
    lightMossMat
  );
  roofMoss1.position.set(0.3, 3.3, 1.2);
  roofMoss1.scale.set(1.4, 0.45, 1.1);
  roofMoss1.rotation.x = 0.65;
  addInkOutline(roofMoss1, 1.07);
  cabinGroup.add(roofMoss1);

  const roofMoss2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.6, 0),
    midMossMat
  );
  roofMoss2.position.set(1.5, 2.7, 1.55);
  roofMoss2.scale.set(1.3, 0.4, 1.0);
  roofMoss2.rotation.x = 0.65;
  addInkOutline(roofMoss2, 1.07);
  cabinGroup.add(roofMoss2);

  // Warm Glowing Arched Doorway facing the sluice (-X side of cabin)
  const glowWindowMat = createToonMaterial(PALETTE.windowGlow, {
    emissive: PALETTE.windowGlow,
    emissiveIntensity: 0.85,
  });

  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 1.45, 1.25),
    cedarDarkMat
  );
  doorFrame.position.set(-0.98, 1.12, 0.3);
  addInkOutline(doorFrame, 1.06);
  cabinGroup.add(doorFrame);

  const doorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 1.22, 0.94),
    glowWindowMat
  );
  doorGlow.position.set(-1.0, 1.03, 0.3);
  cabinGroup.add(doorGlow);

  // Upper gable round window + front-facing (+Z) cozy window
  const gableWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.25, 16),
    glowWindowMat
  );
  gableWindow.rotation.z = Math.PI / 2;
  gableWindow.position.set(-1.02, 2.65, 0);
  addInkOutline(gableWindow, 1.08);
  cabinGroup.add(gableWindow);

  const sideWindow = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.88, 0.22),
    glowWindowMat
  );
  sideWindow.position.set(0.85, 1.45, 1.9);
  addInkOutline(sideWindow, 1.07);
  cabinGroup.add(sideWindow);

  // Window mullions
  const mullionV = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.9, 0.28),
    cedarDarkMat
  );
  mullionV.position.set(0.85, 1.45, 1.91);
  cabinGroup.add(mullionV);
  const mullionH = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.1, 0.28),
    cedarDarkMat
  );
  mullionH.position.set(0.85, 1.45, 1.91);
  cabinGroup.add(mullionH);

  // Cozy Hanging Eave & Sluice Porch Lanterns + Ground Light Pools
  const hangingLanternSpots = [
    { x: -1.18, y: 1.92, z: -1.45, poolY: 0.04, poolScale: 1.05 },
    { x: -1.18, y: 1.92, z: 1.75, poolY: 0.04, poolScale: 1.05 },
    { x: -3.25, y: 1.45, z: -0.68, poolY: 0.18, poolScale: 0.85 },
    { x: -3.25, y: 1.45, z: 1.28, poolY: 0.18, poolScale: 0.85 },
    { x: 2.35, y: 1.9, z: 1.95, poolY: 0.04, poolScale: 1.1 },
  ];
  hangingLanternSpots.forEach((hl, idx) => {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.08),
      cedarDarkMat
    );
    bracket.position.set(hl.x, hl.y + 0.16, hl.z);
    addInkOutline(bracket, 1.08);
    cabinGroup.add(bracket);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.14, 6),
      cedarDarkMat
    );
    cap.position.set(hl.x, hl.y + 0.08, hl.z);
    addInkOutline(cap, 1.09);
    cabinGroup.add(cap);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 9, 9),
      dockLanternMat
    );
    bulb.position.set(hl.x, hl.y - 0.05, hl.z);
    addInkOutline(bulb, 1.1);
    cabinGroup.add(bulb);

    addGroundLightPool(cabinGroup, hl.x, hl.poolY, hl.z, hl.poolScale, 0.36, idx * 1.1);
  });

  // Warm light pools under cabin doorway & front window
  addGroundLightPool(cabinGroup, -1.6, 0.175, 0.3, 1.35, 0.48, 2.2);
  addGroundLightPool(cabinGroup, 0.85, 0.05, 2.55, 1.25, 0.42, 3.1);

  // Stone Chimney + Rising Cel-Shaded Smoke Puffs
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 2.4, 0.75),
    stoneWarmMat
  );
  chimney.position.set(1.65, 3.85, -1.15);
  chimney.castShadow = true;
  addInkOutline(chimney, 1.06);
  cabinGroup.add(chimney);

  const smokePuffs: SmokePuff[] = [];
  const smokeGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const smokeMat = createToonMaterial(PALETTE.cream, {
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.position.set(1.65, 5.2, -1.15);
    addInkOutline(puff, 1.08);
    cabinGroup.add(puff);
    smokePuffs.push({
      mesh: puff,
      progress: i / 6,
      speed: 0.28 + (i % 2) * 0.05,
      driftX: 0.35 + (i % 3) * 0.15,
      driftZ: -0.25 + (i % 2) * 0.2,
    });
  }

  // 6. Springy Oversized Lotus Leaves (5 Base + 3 Spring-Loaded Lily Network Pads)
  const lotusCoords: Array<{ pos: THREE.Vector3; isNetworkPad: boolean }> = [
    { pos: new THREE.Vector3(-6.2, 0.34, -5.6), isNetworkPad: false },
    { pos: new THREE.Vector3(-0.4, 0.20, -7.8), isNetworkPad: false },
    { pos: new THREE.Vector3(5.0, 0.34, -7.0), isNetworkPad: false },
    { pos: new THREE.Vector3(5.8, 0.34, 5.5), isNetworkPad: false },
    { pos: new THREE.Vector3(-1.2, 0.20, 7.6), isNetworkPad: false },
    // Spring-Loaded Lily Network (outer clearing high-tension pads)
    { pos: new THREE.Vector3(-9.8, 0.44, -7.2), isNetworkPad: true },
    { pos: new THREE.Vector3(9.8, 0.44, -6.2), isNetworkPad: true },
    { pos: new THREE.Vector3(-6.8, 0.44, 8.8), isNetworkPad: true },
  ];

  const lotusPads: LotusPadNode[] = [];
  const padGeo = new THREE.CylinderGeometry(1.52, 1.22, 0.24, 20, 1, false, 0.22, Math.PI * 1.88);
  const padMat = createToonMaterial(PALETTE.lotusPad);
  const padRimMat = createToonMaterial(PALETTE.lotusPadRim, {
    emissive: PALETTE.windowGlow,
    emissiveIntensity: 0,
  });
  const lotusPetalMat = createToonMaterial(PALETTE.lotusPink);
  const stemMat = createToonMaterial(PALETTE.mossMid);
  const springCoilMat = createToonMaterial(0xffd166);

  lotusCoords.forEach((entry, idx) => {
    const pos = entry.pos;
    const isNetworkPad = entry.isNetworkPad;
    const group = new THREE.Group();
    group.position.copy(pos);
    group.visible = !isNetworkPad;
    envGroup.add(group);

    // Thick springy stalk beneath lotus pad
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.3, pos.y + 0.48, 8),
      stemMat
    );
    stalk.position.y = -(pos.y + 0.15) / 2;
    addInkOutline(stalk, 1.09);
    group.add(stalk);

    // High-tension coiled spring ring for Spring-Loaded Lily Network pads
    if (isNetworkPad) {
      const coilRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.08, 7, 16),
        springCoilMat
      );
      coilRing.rotation.x = Math.PI / 2;
      coilRing.position.y = -0.18;
      addInkOutline(coilRing, 1.1);
      group.add(coilRing);

      const tensionTrim = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.075, 7, 24),
        lotusPetalMat
      );
      tensionTrim.rotation.x = Math.PI / 2;
      tensionTrim.position.y = 0.08;
      addInkOutline(tensionTrim, 1.07);
      group.add(tensionTrim);
    }

    // Oversized sculpted lotus pad with characteristic V-notch
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.rotation.y = idx * 1.25;
    padMesh.castShadow = true;
    padMesh.receiveShadow = true;
    addInkOutline(padMesh, 1.055);
    group.add(padMesh);

    // Bright green inner disc + sunlit cream botanical vein rays
    const innerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 0.06, 16),
      padRimMat
    );
    innerPad.position.y = 0.105;
    group.add(innerPad);

    const centerCream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12),
      creamMat
    );
    centerCream.position.y = 0.12;
    addInkOutline(centerCream, 1.08);
    group.add(centerCream);

    for (let v = 0; v < 5; v++) {
      const vein = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.04, 0.92),
        creamMat
      );
      const va = idx * 1.25 + 0.55 + (v / 5) * Math.PI * 1.7;
      vein.position.set(Math.sin(va) * 0.62, 0.128, Math.cos(va) * 0.62);
      vein.rotation.y = va;
      group.add(vein);
    }

    // Cute lotus blossom bud on outer edge of pad
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(Math.cos(idx * 1.3) * 0.78, 0.24, Math.sin(idx * 1.3) * 0.78);
    for (let p = 0; p < 5; p++) {
      const petal = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.35, 6),
        lotusPetalMat
      );
      const a = (p / 5) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12);
      petal.rotation.z = -Math.cos(a) * 0.45;
      petal.rotation.x = Math.sin(a) * 0.45;
      addInkOutline(petal, 1.09);
      flowerGroup.add(petal);
    }
    group.add(flowerGroup);

    lotusPads.push({
      id: idx,
      position: pos.clone(),
      radius: isNetworkPad ? 1.66 : 1.56,
      group,
      bouncePhase: 0,
      bounceAmplitude: 0,
      enabled: !isNetworkPad,
      isNetworkPad,
    });
  });

  // 6b. Stream Canoes for Periodic Arrival Waves
  const createStreamCanoe = (): THREE.Group => {
    const cg = new THREE.Group();
    cg.position.set(-1.55, -0.08, -26);
    cg.visible = false;
    envGroup.add(cg);

    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -1.65);
    hullShape.quadraticCurveTo(0.62, -0.7, 0.56, 0);
    hullShape.quadraticCurveTo(0.62, 0.7, 0, 1.65);
    hullShape.quadraticCurveTo(-0.62, 0.7, -0.56, 0);
    hullShape.quadraticCurveTo(-0.62, -0.7, 0, -1.65);

    const canoeHullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    canoeHullGeo.rotateX(Math.PI / 2);
    const canoeHull = new THREE.Mesh(canoeHullGeo, cedarMat);
    canoeHull.position.y = 0.22;
    canoeHull.castShadow = true;
    addInkOutline(canoeHull, 1.055);
    cg.add(canoeHull);

    const canoeFloor = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.08, 2.0),
      bambooMat
    );
    canoeFloor.position.set(0, 0.12, 0);
    cg.add(canoeFloor);

    for (const bz of [-0.55, 0.45]) {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.08, 0.24),
        creamMat
      );
      bench.position.set(0, 0.24, bz);
      addInkOutline(bench, 1.07);
      cg.add(bench);
    }

    const bowLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      glowWindowMat
    );
    bowLantern.position.set(0, 0.42, 1.38);
    addInkOutline(bowLantern, 1.1);
    cg.add(bowLantern);

    const wakeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 16),
      new THREE.MeshBasicMaterial({
        color: PALETTE.waterFoam,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    wakeRing.rotation.x = -Math.PI / 2;
    wakeRing.position.set(0, -0.05, 0);
    wakeRing.scale.set(0.9, 1.85, 1);
    cg.add(wakeRing);
    return cg;
  };

  const canoeGroup = createStreamCanoe();
  const canoeGroup2 = createStreamCanoe();

  // 6c. Upgradeable 3D Sanctuary Visuals & Bloom Prestige Milestones
  // --- Path & Lanterns Upgrades ---
  const pathLanternsGroup = new THREE.Group();
  pathLanternsGroup.visible = false;
  envGroup.add(pathLanternsGroup);

  const lanternPositions = [
    { x: -13.1, z: 6.4 },
    { x: -10.5, z: 4.5 },
    { x: -7.0, z: 1.7 },
    { x: -5.2, z: 1.4 },
  ];
  for (const lp of lanternPositions) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.05, 7),
      cedarDarkMat
    );
    post.position.set(lp.x, 0.52, lp.z);
    post.castShadow = true;
    addInkOutline(post, 1.08);
    pathLanternsGroup.add(post);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 10, 10),
      glowWindowMat
    );
    bulb.position.set(lp.x, 1.12, lp.z);
    addInkOutline(bulb, 1.1);
    pathLanternsGroup.add(bulb);

    addGroundLightPool(pathLanternsGroup, lp.x, 0.04, lp.z, 0.92, 0.38, lp.x * 0.5);
  }

  const widePathGroup = new THREE.Group();
  widePathGroup.visible = false;
  envGroup.add(widePathGroup);
  for (let idx = 0; idx < pathPoints.length; idx++) {
    const pt = pathPoints[idx];
    const trimStone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.96, 0.06, 8),
      creamMat
    );
    trimStone.position.set(pt.x, 0.015, pt.z);
    trimStone.rotation.y = idx * 0.7;
    trimStone.receiveShadow = true;
    addInkOutline(trimStone, 1.05);
    widePathGroup.add(trimStone);
  }

  const dockArchGroup = new THREE.Group();
  dockArchGroup.visible = false;
  dockGroup.add(dockArchGroup);
  for (const zSide of [-1.35, 1.35]) {
    const tallPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 1.9, 8),
      cedarDarkMat
    );
    tallPost.position.set(0.25, 0.95, zSide);
    tallPost.castShadow = true;
    addInkOutline(tallPost, 1.07);
    dockArchGroup.add(tallPost);
  }
  const dockCrossbeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.2, 3.1),
    bambooMat
  );
  dockCrossbeam.position.set(0.25, 1.95, 0);
  dockCrossbeam.castShadow = true;
  addInkOutline(dockCrossbeam, 1.07);
  dockArchGroup.add(dockCrossbeam);
  const centerDockLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    glowWindowMat
  );
  centerDockLantern.position.set(0.25, 1.68, 0);
  addInkOutline(centerDockLantern, 1.1);
  dockArchGroup.add(centerDockLantern);

  // --- Sluice Channel Tuning Upgrades ---
  const sluiceGatesGroup = new THREE.Group();
  sluiceGatesGroup.visible = false;
  cabinGroup.add(sluiceGatesGroup);
  for (const zGate of [-0.82, 1.42]) {
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.34, 0.14),
      cedarDarkMat
    );
    runner.position.set(-2.1, 0.38, zGate);
    runner.castShadow = true;
    addInkOutline(runner, 1.07);
    sluiceGatesGroup.add(runner);
  }

  const sluiceFoamGroup = new THREE.Group();
  sluiceFoamGroup.visible = false;
  envGroup.add(sluiceFoamGroup);
  const sluiceChevrons: THREE.Mesh[] = [];
  const chevronMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    transparent: true,
    opacity: 0.85,
  });
  for (let c = 0; c < 4; c++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.03, 0.8),
      chevronMat
    );
    bar.position.set(1.2 + c * 0.65, -0.1, 0);
    sluiceFoamGroup.add(bar);
    sluiceChevrons.push(bar);
  }

  const sluiceArchGroup = new THREE.Group();
  sluiceArchGroup.visible = false;
  cabinGroup.add(sluiceArchGroup);
  for (const zCol of [-0.95, 1.55]) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 2.2, 7),
      stoneWarmMat
    );
    col.position.set(-3.1, 1.1, zCol);
    col.castShadow = true;
    addInkOutline(col, 1.07);
    sluiceArchGroup.add(col);
  }
  const archBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.32, 2.9),
    cedarDarkMat
  );
  archBeam.position.set(-3.1, 2.25, 0.3);
  archBeam.castShadow = true;
  addInkOutline(archBeam, 1.06);
  sluiceArchGroup.add(archBeam);

  // --- Cabin Hearth Expansion Upgrades ---
  const hearthVerandaGroup = new THREE.Group();
  hearthVerandaGroup.visible = false;
  cabinGroup.add(hearthVerandaGroup);
  const verandaDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.16, 1.65),
    cedarMat
  );
  verandaDeck.position.set(0.85, 0.34, 2.85);
  verandaDeck.receiveShadow = true;
  verandaDeck.castShadow = true;
  addInkOutline(verandaDeck, 1.04);
  hearthVerandaGroup.add(verandaDeck);
  const hearthLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 10),
    glowWindowMat
  );
  hearthLantern.position.set(1.95, 1.18, 3.2);
  addInkOutline(hearthLantern, 1.1);
  hearthVerandaGroup.add(hearthLantern);

  const hearthGardenGroup = new THREE.Group();
  hearthGardenGroup.visible = false;
  cabinGroup.add(hearthGardenGroup);
  const planter = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.36, 0.72),
    cedarDarkMat
  );
  planter.position.set(0.85, 0.56, 3.35);
  planter.castShadow = true;
  addInkOutline(planter, 1.06);
  hearthGardenGroup.add(planter);
  for (let b = 0; b < 5; b++) {
    const bloom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      b % 2 === 0 ? lotusPetalMat : creamMat
    );
    bloom.position.set(-0.05 + b * 0.45, 0.84, 3.35);
    addInkOutline(bloom, 1.09);
    hearthGardenGroup.add(bloom);
  }

  const hearthDormerGroup = new THREE.Group();
  hearthDormerGroup.visible = false;
  cabinGroup.add(hearthDormerGroup);
  const dormerBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.85, 1.2),
    cedarMat
  );
  dormerBox.position.set(0.7, 3.1, 1.15);
  dormerBox.castShadow = true;
  addInkOutline(dormerBox, 1.06);
  hearthDormerGroup.add(dormerBox);
  const dormerGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.52, 0.18),
    glowWindowMat
  );
  dormerGlow.position.set(0.7, 3.1, 1.72);
  addInkOutline(dormerGlow, 1.08);
  hearthDormerGroup.add(dormerGlow);

  // --- Permanent Sanctuary Bloom Milestones ---
  // Milestone 1: Blooming Lotus Rings around the stream & wheel eddies
  const bloomLotusRingsGroup = new THREE.Group();
  bloomLotusRingsGroup.visible = false;
  envGroup.add(bloomLotusRingsGroup);
  const bloomRingSpots = [
    { x: -1.9, z: -5.4 },
    { x: 1.8, z: -5.6 },
    { x: 1.7, z: 5.8 },
    { x: -1.8, z: 5.5 },
  ];
  for (const bs of bloomRingSpots) {
    const ringPad = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.14, 7, 16),
      padRimMat
    );
    ringPad.rotation.x = Math.PI / 2;
    ringPad.position.set(bs.x, -0.1, bs.z);
    addInkOutline(ringPad, 1.08);
    bloomLotusRingsGroup.add(ringPad);

    const centerFlower = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      lotusPetalMat
    );
    centerFlower.position.set(bs.x, 0.08, bs.z);
    addInkOutline(centerFlower, 1.1);
    bloomLotusRingsGroup.add(centerFlower);
  }

  // Milestone 2: Carved Stone Totems with Glowing Turquoise/Amber Rune Inlays
  const bloomTotemsGroup = new THREE.Group();
  bloomTotemsGroup.visible = false;
  envGroup.add(bloomTotemsGroup);
  const totemSpots = [
    { x: -4.2, z: -4.2 },
    { x: 4.1, z: -4.1 },
    { x: 4.2, z: 4.2 },
    { x: -4.4, z: 3.9 },
  ];
  const runeWaterMat = createToonMaterial(PALETTE.water, {
    emissive: PALETTE.water,
    emissiveIntensity: 0.7,
  });
  for (const ts of totemSpots) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.48, 1.85, 6),
      stoneMat
    );
    base.position.set(ts.x, 0.92, ts.z);
    base.castShadow = true;
    base.receiveShadow = true;
    addInkOutline(base, 1.06);
    bloomTotemsGroup.add(base);

    const rune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      runeWaterMat
    );
    rune.position.set(ts.x, 2.08, ts.z);
    addInkOutline(rune, 1.1);
    bloomTotemsGroup.add(rune);
  }

  // Milestone 3: Drifting Golden Sanctuary Blossom Orbs
  const bloomCrownGroup = new THREE.Group();
  bloomCrownGroup.visible = false;
  envGroup.add(bloomCrownGroup);
  const fireflyOrbs: Array<{ mesh: THREE.Mesh; radius: number; speed: number; offset: number; baseY: number }> = [];
  for (let f = 0; f < 10; f++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      glowWindowMat
    );
    addInkOutline(orb, 1.12);
    bloomCrownGroup.add(orb);
    fireflyOrbs.push({
      mesh: orb,
      radius: 4.5 + (f % 3) * 2.2,
      speed: 0.35 + (f % 4) * 0.1,
      offset: (f / 10) * Math.PI * 2,
      baseY: 2.0 + (f % 3) * 0.9,
    });
  }

  // --- Sanctuary Bloom Permanent Skill Tree 3D Structures ---
  // 1. Twin Creek Side-Wheel & Elevated Bamboo Overflow Flume
  const twinWheelCenter = new THREE.Vector3(-0.3, 0.16, -12.0);
  const flumeWaypoints: THREE.Vector3[] = [
    new THREE.Vector3(1.5, 0.52, -11.4),
    new THREE.Vector3(2.45, 0.52, -8.4),
    new THREE.Vector3(2.72, 0.44, -4.4),
    new THREE.Vector3(3.45, 0.28, -0.45),
    new THREE.Vector3(5.95, 0.18, 0.0),
  ];

  const twinWheelGroup = new THREE.Group();
  twinWheelGroup.visible = false;
  envGroup.add(twinWheelGroup);

  const twinPier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.62, 0.8, 8),
    stoneMat
  );
  twinPier.position.set(twinWheelCenter.x, -0.25, twinWheelCenter.z);
  twinPier.castShadow = true;
  twinPier.receiveShadow = true;
  addInkOutline(twinPier, 1.07);
  twinWheelGroup.add(twinPier);

  const twinRotor = new THREE.Group();
  twinRotor.position.copy(twinWheelCenter);
  twinWheelGroup.add(twinRotor);

  const twinHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.64, 0.46, 10),
    cedarDarkMat
  );
  twinHub.position.y = 0.08;
  twinHub.castShadow = true;
  addInkOutline(twinHub, 1.06);
  twinRotor.add(twinHub);

  const twinCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.46, 0.2, 10),
    creamMat
  );
  twinCap.position.y = 0.36;
  addInkOutline(twinCap, 1.08);
  twinRotor.add(twinCap);

  const twinRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.0, 0.09, 7, 28),
    cedarMat
  );
  twinRim.rotation.x = Math.PI / 2;
  twinRim.position.y = 0.06;
  twinRim.castShadow = true;
  addInkOutline(twinRim, 1.06);
  twinRotor.add(twinRim);

  const twinPaddleGeo = new THREE.BoxGeometry(1.42, 0.32, 0.1);
  for (let p = 0; p < 8; p++) {
    const theta = (p / 8) * Math.PI * 2;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = theta;
    const paddle = new THREE.Mesh(twinPaddleGeo, bambooMat);
    paddle.position.set(1.32, 0.1, 0);
    paddle.rotation.x = 0.22;
    paddle.castShadow = true;
    addInkOutline(paddle, 1.07);
    armGroup.add(paddle);
    twinRotor.add(armGroup);
  }

  // Elevated Bamboo Flume connecting Twin Wheel to Main Sluice Porch
  const flumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.5, 0.45, -11.4),
    new THREE.Vector3(2.45, 0.45, -8.4),
    new THREE.Vector3(2.72, 0.37, -4.4),
    new THREE.Vector3(3.45, 0.21, -0.45),
  ]);
  const flumeBaseGeo = new THREE.TubeGeometry(flumeCurve, 22, 0.36, 7, false);
  const flumeBase = new THREE.Mesh(flumeBaseGeo, bambooMat);
  flumeBase.scale.set(1, 0.32, 1);
  flumeBase.position.y = 0.22;
  flumeBase.castShadow = true;
  flumeBase.receiveShadow = true;
  addInkOutline(flumeBase, 1.055);
  twinWheelGroup.add(flumeBase);

  const flumeWaterMat = createToonMaterial(PALETTE.water, {
    emissive: PALETTE.water,
    emissiveIntensity: 0.15,
  });
  const flumeWater = new THREE.Mesh(
    new THREE.TubeGeometry(flumeCurve, 20, 0.22, 6, false),
    flumeWaterMat
  );
  flumeWater.scale.set(1, 0.2, 1);
  flumeWater.position.y = 0.33;
  twinWheelGroup.add(flumeWater);

  for (const legPt of [
    { x: 1.7, z: -10.8, h: 0.65 },
    { x: 2.52, z: -7.6, h: 0.62 },
    { x: 2.75, z: -3.8, h: 0.52 },
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, legPt.h, 6),
      cedarDarkMat
    );
    leg.position.set(legPt.x, legPt.h * 0.4 - 0.12, legPt.z);
    leg.castShadow = true;
    addInkOutline(leg, 1.08);
    twinWheelGroup.add(leg);
  }

  // 2. Golden Acorn Magnet Beacon Ring near Intake Dock & Wheel Hub
  const acornMagnetGroup = new THREE.Group();
  acornMagnetGroup.visible = false;
  envGroup.add(acornMagnetGroup);

  const goldMat = createToonMaterial(0xf3b844, {
    emissive: 0xffd166,
    emissiveIntensity: 0.45,
  });
  const magnetPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 1.65, 8),
    cedarDarkMat
  );
  magnetPost.position.set(-3.3, 0.82, -1.65);
  magnetPost.castShadow = true;
  addInkOutline(magnetPost, 1.07);
  acornMagnetGroup.add(magnetPost);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.09, 8, 18),
    goldMat
  );
  magnetRing.position.set(-3.3, 1.82, -1.65);
  magnetRing.rotation.y = Math.PI / 4;
  addInkOutline(magnetRing, 1.09);
  acornMagnetGroup.add(magnetRing);

  const magnetCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    glowWindowMat
  );
  magnetCore.position.set(-3.3, 1.82, -1.65);
  addInkOutline(magnetCore, 1.1);
  acornMagnetGroup.add(magnetCore);

  let twinWheelAngle = 0;

  const syncVisualUpgrades = (
    levels: SanctuaryLevels,
    blooms: number,
    bloomSkills?: BloomSkillsState
  ) => {
    pathLanternsGroup.visible = levels.path >= 1;
    widePathGroup.visible = levels.path >= 3;
    dockArchGroup.visible = levels.path >= 5;

    sluiceGatesGroup.visible = levels.sluice >= 1;
    sluiceFoamGroup.visible = levels.sluice >= 3;
    sluiceArchGroup.visible = levels.sluice >= 5;

    hearthVerandaGroup.visible = levels.hearth >= 1;
    hearthGardenGroup.visible = levels.hearth >= 3;
    hearthDormerGroup.visible = levels.hearth >= 5;

    bloomLotusRingsGroup.visible = blooms >= 1;
    bloomTotemsGroup.visible = blooms >= 2;
    bloomCrownGroup.visible = blooms >= 3;

    const skills = bloomSkills ?? {
      twinWheel: false,
      lilyNetwork: false,
      acornMagnet: false,
      overdriveFlywheel: false,
    };

    twinWheelGroup.visible = skills.twinWheel;
    acornMagnetGroup.visible = skills.acornMagnet;

    for (const pad of lotusPads) {
      if (pad.isNetworkPad) {
        const wasEnabled = pad.enabled;
        pad.enabled = skills.lilyNetwork;
        pad.group.visible = skills.lilyNetwork;
        if (!wasEnabled && skills.lilyNetwork) {
          pad.bouncePhase = 0.001;
          pad.bounceAmplitude = 0.5;
        }
      }
    }
  };

  // 7. Lush Jungle Perimeter: Monstera Leaves, Ferns, Canopy Trees & Mossy Boulders
  // Surrounding Monstera & Fern Clusters around cabin & clearing edges
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.65, 0.45, 0.55, 1.15);
  leafShape.quadraticCurveTo(0.25, 1.45, 0, 1.6);
  leafShape.quadraticCurveTo(-0.25, 1.45, -0.55, 1.15);
  leafShape.quadraticCurveTo(-0.65, 0.45, 0, 0);

  const monsteraGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  const monsteraSpots = [
    { x: 5.5, z: -3.2, s: 1.1, r: -0.4 },
    { x: 9.6, z: -2.4, s: 1.35, r: 0.8 },
    { x: 9.8, z: 2.3, s: 1.25, r: 2.1 },
    { x: 5.8, z: 2.6, s: 1.0, r: 2.7 },
    { x: -5.4, z: -2.8, s: 1.1, r: -1.1 },
    { x: -6.2, z: 3.1, s: 1.05, r: 1.5 },
    { x: -11.4, z: 1.6, s: 1.2, r: 0.3 },
    { x: 3.8, z: -4.2, s: 0.9, r: -0.7 },
  ];
  const fernFronds: Array<{
    mesh: THREE.Mesh;
    baseRotX: number;
    baseRotY: number;
    baseScale: number;
    phase: number;
  }> = [];

  monsteraSpots.forEach((spot, idx) => {
    const fernGroup = new THREE.Group();
    fernGroup.position.set(spot.x, 0, spot.z);
    fernGroup.rotation.y = spot.r;
    const count = 4;
    for (let k = 0; k < count; k++) {
      const leaf = new THREE.Mesh(
        monsteraGeo,
        (idx + k) % 2 === 0 ? midMossMat : lightMossMat
      );
      const a = (k / count) * Math.PI * 2;
      const baseRotX = 0.72 + (k % 2) * 0.16;
      const baseScale = spot.s * (0.85 + (k % 2) * 0.2);
      leaf.rotation.y = a;
      leaf.rotation.x = baseRotX;
      leaf.scale.setScalar(baseScale);
      leaf.castShadow = true;
      addInkOutline(leaf, 1.06);
      fernGroup.add(leaf);
      fernFronds.push({
        mesh: leaf,
        baseRotX,
        baseRotY: a,
        baseScale,
        phase: idx * 0.85 + k * 1.35,
      });
    }
    envGroup.add(fernGroup);
  });

  // Outer Jungle Canopy Trees & Mossy Boulders (InstancedMesh for crisp 60 FPS framing)
  const treePositions: Array<{ x: number; z: number; s: number }> = [
    { x: -13.5, z: -9.5, s: 1.35 },
    { x: -9.5, z: -11.5, s: 1.2 },
    { x: -4.8, z: -12.8, s: 1.1 },
    { x: 4.5, z: -13.0, s: 1.3 },
    { x: 10.5, z: -11.0, s: 1.45 },
    { x: 13.5, z: -6.5, s: 1.25 },
    { x: 14.0, z: 3.8, s: 1.3 },
    { x: 11.5, z: 9.2, s: 1.2 },
    { x: 4.8, z: 12.2, s: 1.1 },
    { x: -5.5, z: 12.4, s: 1.2 },
    { x: -12.5, z: 11.2, s: 1.35 },
    { x: -15.5, z: 1.5, s: 1.4 },
    { x: -15.0, z: -4.5, s: 1.25 },
    { x: 15.2, z: -1.5, s: 1.35 },
    { x: -16.8, z: 6.5, s: 1.5 },
    { x: 9.0, z: -14.5, s: 1.4 },
    { x: -2.0, z: -15.5, s: 1.2 },
    { x: 14.8, z: 8.5, s: 1.5 },
    // Upstream cascade & downstream bend canopy framing
    { x: -6.5, z: -24.0, s: 1.45 },
    { x: 6.8, z: -23.5, s: 1.4 },
    { x: -8.2, z: -31.5, s: 1.6 },
    { x: 8.4, z: -30.5, s: 1.55 },
    { x: -5.4, z: 25.0, s: 1.35 },
    { x: 6.8, z: 23.0, s: 1.4 },
    { x: 11.5, z: 28.5, s: 1.5 },
    { x: -1.5, z: 31.5, s: 1.45 },
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 2.8, 7);
  const crownGeo = new THREE.DodecahedronGeometry(1.75, 1);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, cedarDarkMat, treePositions.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, darkMossMat, treePositions.length);
  const crownOutlineInst = new THREE.InstancedMesh(
    crownGeo,
    new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide }),
    treePositions.length
  );
  const upperCrownInst = new THREE.InstancedMesh(crownGeo, lightMossMat, treePositions.length);

  const dummy = new THREE.Object3D();
  const crownColor = new THREE.Color();
  treePositions.forEach((tp, i) => {
    dummy.position.set(tp.x, 1.4 * tp.s, tp.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(tp.s, tp.s, tp.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tp.x, 3.3 * tp.s, tp.z);
    dummy.scale.set(tp.s * 1.1, tp.s * 0.85, tp.s * 1.1);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(tp.s * 1.16, tp.s * 0.91, tp.s * 1.16);
    dummy.updateMatrix();
    crownOutlineInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tp.x + 0.35 * tp.s, 4.35 * tp.s, tp.z - 0.25 * tp.s);
    dummy.scale.set(tp.s * 0.72, tp.s * 0.62, tp.s * 0.72);
    dummy.updateMatrix();
    upperCrownInst.setMatrixAt(i, dummy.matrix);

    crownColor.setHex(i % 2 === 0 ? PALETTE.mossMid : PALETTE.mossLight);
    upperCrownInst.setColorAt(i, crownColor);
  });

  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  upperCrownInst.castShadow = true;
  trunkInst.receiveShadow = true;
  crownInst.receiveShadow = true;
  envGroup.add(trunkInst, crownInst, crownOutlineInst, upperCrownInst);

  // Decorative clearing boulders
  const boulderSpots = [
    { x: -4.8, z: -8.6, s: 1.15 },
    { x: 4.5, z: -9.5, s: 1.0 },
    { x: 9.2, z: 5.5, s: 1.3 },
    { x: -9.5, z: -3.2, s: 0.95 },
    { x: 3.9, z: 8.6, s: 1.1 },
  ];
  boulderSpots.forEach((b, idx) => {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.85, 0),
      idx % 2 === 0 ? stoneMat : stoneWarmMat
    );
    mesh.position.set(b.x, 0.32 * b.s, b.z);
    mesh.scale.set(b.s * 1.2, b.s * 0.65, b.s);
    mesh.rotation.y = idx * 1.3;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addInkOutline(mesh, 1.07);
    envGroup.add(mesh);
  });

  // 8. Dynamic Clearing Weather & Lighting Event Visuals (Zero-Allocation Pools)
  // 8a. Monsoon Surge Rain Streaks (InstancedMesh)
  const RAIN_COUNT = 44;
  const rainGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.85, 4);
  const rainMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainInst.visible = false;
  rainInst.frustumCulled = false;
  envGroup.add(rainInst);

  const rainDrops: Array<{ x: number; y: number; z: number; speed: number }> = [];
  for (let r = 0; r < RAIN_COUNT; r++) {
    rainDrops.push({
      x: ((r * 5.7) % 24) - 12,
      y: (r * 1.9) % 12,
      z: ((r * 7.3) % 22) - 11,
      speed: 14 + (r % 5) * 1.8,
    });
  }

  // 8b. Golden Sunbeam Shafts
  const sunbeamGroup = new THREE.Group();
  sunbeamGroup.visible = false;
  envGroup.add(sunbeamGroup);
  const sunbeamMat = new THREE.MeshBasicMaterial({
    color: 0xffe896,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sunbeamSpots = [
    { x: -1.0, z: -6.5, rTop: 0.9, rBot: 2.3 },
    { x: 4.5, z: -4.2, rTop: 1.0, rBot: 2.6 },
    { x: -5.2, z: 3.4, rTop: 0.85, rBot: 2.2 },
  ];
  for (const sb of sunbeamSpots) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(sb.rTop, sb.rBot, 13, 12, 1, true),
      sunbeamMat
    );
    beam.position.set(sb.x, 5.6, sb.z);
    beam.rotation.z = -0.32;
    beam.rotation.x = 0.22;
    sunbeamGroup.add(beam);
  }

  // 8c. Twilight Ambient Fireflies (InstancedMesh)
  const TWILIGHT_FIREFLIES = 26;
  const twilightFlyGeo = new THREE.SphereGeometry(0.09, 6, 6);
  const twilightFlyMat = new THREE.MeshBasicMaterial({
    color: 0xffe680,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const twilightFlyInst = new THREE.InstancedMesh(
    twilightFlyGeo,
    twilightFlyMat,
    TWILIGHT_FIREFLIES
  );
  twilightFlyInst.visible = false;
  twilightFlyInst.frustumCulled = false;
  envGroup.add(twilightFlyInst);

  const twilightFlies: Array<{
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }> = [];
  for (let f = 0; f < TWILIGHT_FIREFLIES; f++) {
    twilightFlies.push({
      baseX: -12 + ((f * 3.1) % 21),
      baseY: 0.65 + (f % 4) * 0.45,
      baseZ: -7 + ((f * 4.7) % 16),
      phase: f * 0.85,
      speed: 1.1 + (f % 5) * 0.25,
    });
  }

  const eventDummy = new THREE.Object3D();

  // 8d. Cozy Cabin Window Fireflies (always drifting softly near glowing cabin windows)
  const CABIN_FIREFLIES = 16;
  const cabinFlyGeo = new THREE.SphereGeometry(0.068, 6, 6);
  const cabinFlyMat = new THREE.MeshBasicMaterial({
    color: 0xffe885,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const cabinFlyInst = new THREE.InstancedMesh(
    cabinFlyGeo,
    cabinFlyMat,
    CABIN_FIREFLIES
  );
  cabinFlyInst.frustumCulled = false;
  envGroup.add(cabinFlyInst);

  const cabinFlies: Array<{
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }> = [];
  for (let f = 0; f < CABIN_FIREFLIES; f++) {
    const nearFrontWindow = f % 2 === 0;
    cabinFlies.push({
      baseX: nearFrontWindow ? 6.6 + (f % 5) * 0.52 : 5.15 + (f % 3) * 0.48,
      baseY: 0.95 + (f % 4) * 0.46,
      baseZ: nearFrontWindow ? 1.55 + (f % 3) * 0.42 : -1.2 + (f % 4) * 0.58,
      phase: f * 1.15,
      speed: 0.95 + (f % 4) * 0.22,
    });
  }

  // 8e. Dynamic Canoe Water Foam Trails (InstancedMesh pool)
  const CANOE_FOAM_COUNT = 28;
  const canoeFoamGeo = new THREE.SphereGeometry(0.17, 7, 5);
  const canoeFoamMat = new THREE.MeshBasicMaterial({
    color: PALETTE.waterFoam,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const canoeFoamInst = new THREE.InstancedMesh(
    canoeFoamGeo,
    canoeFoamMat,
    CANOE_FOAM_COUNT
  );
  canoeFoamInst.frustumCulled = false;
  envGroup.add(canoeFoamInst);

  const canoeFoamPuffs: Array<{
    x: number;
    z: number;
    vx: number;
    vz: number;
    life: number;
    maxLife: number;
    size: number;
  }> = [];
  for (let c = 0; c < CANOE_FOAM_COUNT; c++) {
    canoeFoamPuffs.push({
      x: 0,
      z: -35,
      vx: 0,
      vz: 0,
      life: 1,
      maxLife: 1,
      size: 1,
    });
  }
  let canoeFoamAccum = 0;

  const spawnCanoeFoam = (cx: number, cz: number, sideSign: number) => {
    for (let i = 0; i < CANOE_FOAM_COUNT; i++) {
      const p = canoeFoamPuffs[i];
      if (p.life < p.maxLife) continue;
      p.x = cx + sideSign * (0.28 + Math.random() * 0.22);
      p.z = cz - 1.35 + (Math.random() - 0.5) * 0.35;
      p.vx = sideSign * (0.35 + Math.random() * 0.35);
      p.vz = -0.35 + (Math.random() - 0.5) * 0.3;
      p.life = 0;
      p.maxLife = 0.72 + Math.random() * 0.36;
      p.size = 0.75 + Math.random() * 0.55;
      return;
    }
  };

  let monsoonWeight = 0;
  let sunbeamWeight = 0;
  let twilightWeight = 0;

  const triggerLotusBounce = (padIndex: number, strength = 1) => {
    const pad = lotusPads[padIndex];
    if (!pad) return;
    pad.bouncePhase = 0.001;
    pad.bounceAmplitude = Math.min(0.62, 0.42 * strength);
  };

  const update = (
    dt: number,
    elapsed: number,
    wheelSpeedAbs: number,
    activeEvent: ClearingEventId | null = null
  ) => {
    monsoonWeight = THREE.MathUtils.damp(
      monsoonWeight,
      activeEvent === 'monsoon' ? 1 : 0,
      2.4,
      dt
    );
    sunbeamWeight = THREE.MathUtils.damp(
      sunbeamWeight,
      activeEvent === 'sunbeam' ? 1 : 0,
      2.4,
      dt
    );
    twilightWeight = THREE.MathUtils.damp(
      twilightWeight,
      activeEvent === 'twilight' ? 1 : 0,
      2.4,
      dt
    );

    const waterSurgeMult = 1 + monsoonWeight * 1.65;

    // Scroll stream water texture smoothly along +Z (cascade + main stream + side brook)
    waterTexture.offset.y -= dt * (0.38 + wheelSpeedAbs * 0.08) * waterSurgeMult;
    cascadeWaterTex.offset.y -= dt * 1.15 * waterSurgeMult;
    sideBrookTexture.offset.y -= dt * 0.42 * waterSurgeMult;

    // Cascade plunge-pool churning foam puffs
    for (let i = 0; i < cascadeFoamPuffs.length; i++) {
      const cp = cascadeFoamPuffs[i];
      const wave = Math.sin(elapsed * cp.speed * waterSurgeMult + cp.phase);
      cp.mesh.position.y = -0.04 + Math.abs(wave) * 0.14;
      cp.mesh.position.z = cp.baseZ + wave * 0.16;
      const sc = 0.85 + Math.abs(wave) * 0.55;
      cp.mesh.scale.set(sc * 1.25, sc * 0.48, sc * 1.1);
    }

    // Expand and fade white ink foam rings
    for (const ring of foamRings) {
      ring.phase =
        (ring.phase +
          dt * ring.speed * (1 + wheelSpeedAbs * 0.22) * waterSurgeMult) %
        1;
      const scale = ring.baseScale * (0.72 + ring.phase * 0.55);
      ring.mesh.scale.setScalar(scale);
      const mat = ring.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(ring.phase * Math.PI) * (0.8 + monsoonWeight * 0.15);
    }

    // Monsoon Rain Streaks
    if (monsoonWeight > 0.02) {
      rainInst.visible = true;
      rainMat.opacity = monsoonWeight * 0.55;
      for (let r = 0; r < RAIN_COUNT; r++) {
        const drop = rainDrops[r];
        drop.y -= drop.speed * dt;
        drop.x -= drop.speed * 0.14 * dt;
        if (drop.y < -0.2) {
          drop.y = 11.5;
          drop.x = ((r * 5.7) % 24) - 10;
        }
        eventDummy.position.set(drop.x, drop.y, drop.z);
        eventDummy.rotation.set(0, 0, -0.14);
        eventDummy.scale.setScalar(1);
        eventDummy.updateMatrix();
        rainInst.setMatrixAt(r, eventDummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    } else {
      rainInst.visible = false;
    }

    // Golden Sunbeam Shafts & Warm Lotus Pad Highlight
    if (sunbeamWeight > 0.02) {
      sunbeamGroup.visible = true;
      sunbeamMat.opacity =
        sunbeamWeight * (0.11 + Math.sin(elapsed * 1.8) * 0.02);
      padRimMat.emissiveIntensity =
        sunbeamWeight * (0.24 + Math.sin(elapsed * 2.4) * 0.05);
    } else {
      sunbeamGroup.visible = false;
      padRimMat.emissiveIntensity = 0;
    }

    // Twilight Lantern Glow Boost, Warm Ground Light Pools & Ambient Fireflies
    glowWindowMat.emissiveIntensity = 0.85 + twilightWeight * 1.15;
    dockLanternMat.emissiveIntensity = 0.75 + twilightWeight * 1.15;
    for (let p = 0; p < warmPools.length; p++) {
      const wp = warmPools[p];
      const shimmer = 0.92 + Math.sin(elapsed * 4.2 + wp.phase) * 0.08;
      wp.mat.opacity = Math.min(
        0.95,
        wp.baseOpacity * (1 + twilightWeight * 1.15) * shimmer
      );
    }

    if (twilightWeight > 0.02) {
      twilightFlyInst.visible = true;
      twilightFlyMat.opacity = twilightWeight * 0.9;
      for (let f = 0; f < TWILIGHT_FIREFLIES; f++) {
        const fly = twilightFlies[f];
        const t = elapsed * fly.speed + fly.phase;
        eventDummy.position.set(
          fly.baseX + Math.sin(t * 0.9) * 0.85,
          fly.baseY + Math.sin(t * 1.7) * 0.35,
          fly.baseZ + Math.cos(t * 0.8) * 0.85
        );
        eventDummy.rotation.set(0, 0, 0);
        const pulse = 0.7 + 0.5 * Math.sin(t * 3.4);
        eventDummy.scale.setScalar(pulse * twilightWeight);
        eventDummy.updateMatrix();
        twilightFlyInst.setMatrixAt(f, eventDummy.matrix);
      }
      twilightFlyInst.instanceMatrix.needsUpdate = true;
    } else {
      twilightFlyInst.visible = false;
    }

    // Gentle rising chimney smoke puffs
    for (const puff of smokePuffs) {
      puff.progress = (puff.progress + dt * puff.speed) % 1;
      const p = puff.progress;
      puff.mesh.position.set(
        1.65 + p * puff.driftX + Math.sin(elapsed * 2 + p * 6) * 0.08,
        5.15 + p * 2.4,
        -1.15 + p * puff.driftZ
      );
      const s = 0.55 + p * 0.9;
      puff.mesh.scale.setScalar(s);
      const mat = puff.mesh.material as THREE.MeshToonMaterial;
      mat.opacity = Math.sin(p * Math.PI) * 0.72;
    }

    // Animate Sluice current chevrons & Bloom Sanctuary orbs
    if (sluiceFoamGroup.visible) {
      for (let c = 0; c < sluiceChevrons.length; c++) {
        const bar = sluiceChevrons[c];
        const phase = (elapsed * 1.4 * waterSurgeMult + c * 0.25) % 1;
        bar.position.x = 1.6 + phase * 2.1;
        bar.scale.setScalar(0.7 + Math.sin(phase * Math.PI) * 0.45);
      }
    }

    if (bloomCrownGroup.visible) {
      for (const orb of fireflyOrbs) {
        const a = elapsed * orb.speed + orb.offset;
        orb.mesh.position.set(
          Math.cos(a) * orb.radius + 1.5,
          orb.baseY + Math.sin(elapsed * 2.1 + orb.offset) * 0.35,
          Math.sin(a) * orb.radius
        );
      }
    }

    // Animate Twin Creek Side-Wheel & Golden Acorn Magnet beacon
    if (twinWheelGroup.visible) {
      const surge = activeEvent === 'monsoon' ? 1.75 : 1.0;
      twinWheelAngle += dt * 2.55 * surge;
      twinRotor.rotation.y = twinWheelAngle;
    }

    if (acornMagnetGroup.visible) {
      magnetRing.rotation.y = elapsed * 1.25;
      magnetCore.position.y = 1.82 + Math.sin(elapsed * 2.8) * 0.08;
      magnetCore.rotation.y = -elapsed * 1.9;
    }

    // Gentle breeze sway on surrounding Monstera / Fern fronds
    const windSpeed = 1.45 + monsoonWeight * 1.4;
    const windAmp = 0.055 + monsoonWeight * 0.055;
    for (let i = 0; i < fernFronds.length; i++) {
      const frond = fernFronds[i];
      const sway = Math.sin(elapsed * windSpeed + frond.phase);
      frond.mesh.rotation.x = frond.baseRotX + sway * windAmp;
      frond.mesh.rotation.y =
        frond.baseRotY + Math.cos(elapsed * (windSpeed * 0.75) + frond.phase) * (windAmp * 0.55);
    }

    // Drifting fireflies near cozy cabin windows
    cabinFlyMat.opacity = 0.65 + twilightWeight * 0.3;
    for (let f = 0; f < CABIN_FIREFLIES; f++) {
      const fly = cabinFlies[f];
      const t = elapsed * fly.speed + fly.phase;
      eventDummy.position.set(
        fly.baseX + Math.sin(t * 0.85) * 0.38,
        fly.baseY + Math.sin(t * 1.45) * 0.22,
        fly.baseZ + Math.cos(t * 0.78) * 0.38
      );
      eventDummy.rotation.set(0, 0, 0);
      const glowPulse = (0.55 + 0.45 * Math.sin(t * 3.1)) * (0.85 + twilightWeight * 0.35);
      eventDummy.scale.setScalar(glowPulse);
      eventDummy.updateMatrix();
      cabinFlyInst.setMatrixAt(f, eventDummy.matrix);
    }
    cabinFlyInst.instanceMatrix.needsUpdate = true;

    // Dynamic water foam wake trails behind moving canoes
    if (canoeGroup.visible || canoeGroup2.visible) {
      canoeFoamAccum += dt * (canoeGroup.visible && canoeGroup2.visible ? 24 : 14);
      let sideToggle = 1;
      while (canoeFoamAccum >= 1) {
        canoeFoamAccum -= 1;
        sideToggle *= -1;
        if (canoeGroup.visible) {
          spawnCanoeFoam(canoeGroup.position.x, canoeGroup.position.z, sideToggle);
        }
        if (canoeGroup2.visible) {
          spawnCanoeFoam(canoeGroup2.position.x, canoeGroup2.position.z, -sideToggle);
        }
      }
    }
    for (let i = 0; i < CANOE_FOAM_COUNT; i++) {
      const p = canoeFoamPuffs[i];
      if (p.life < p.maxLife) {
        p.life += dt;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        const prog = p.life / p.maxLife;
        const s = Math.max(0.01, Math.sin(prog * Math.PI) * p.size);
        eventDummy.position.set(p.x, -0.135, p.z);
        eventDummy.rotation.set(0, 0, 0);
        eventDummy.scale.set(s * 1.35, s * 0.24, s * 1.55);
      } else {
        eventDummy.position.set(0, -35, 0);
        eventDummy.scale.setScalar(0.001);
      }
      eventDummy.updateMatrix();
      canoeFoamInst.setMatrixAt(i, eventDummy.matrix);
    }
    canoeFoamInst.instanceMatrix.needsUpdate = true;

    // Springy oversized lotus pad squash-and-stretch bounce animation
    for (const pad of lotusPads) {
      if (!pad.enabled) continue;
      if (pad.bounceAmplitude > 0.002) {
        pad.bouncePhase += dt * 18;
        const squash = Math.sin(pad.bouncePhase) * pad.bounceAmplitude;
        pad.bounceAmplitude *= Math.exp(-4.6 * dt);
        pad.group.scale.set(
          1 + squash * 0.52,
          Math.max(0.45, 1 - squash * 0.92),
          1 + squash * 0.52
        );
        pad.group.position.y = pad.position.y - squash * 0.38;
      } else {
        const idle = Math.sin(elapsed * 1.8 + pad.id) * 0.025;
        pad.group.scale.set(1, 1, 1);
        pad.group.position.y = pad.position.y + idle;
      }
    }
  };

  return {
    lotusPads,
    waterTexture,
    sideBrookTexture,
    mossTexture: mossTex,
    foamRings,
    smokePuffs,
    canoeGroup,
    canoeGroup2,
    cabinDoorWorld: new THREE.Vector3(5.9, 0.45, 0.0),
    dockWorld: new THREE.Vector3(-4.0, 0.35, 0.0),
    twinWheelCenter,
    flumeWaypoints,
    getTwinWheelAngle: () => twinWheelAngle,
    triggerLotusBounce,
    syncVisualUpgrades,
    update,
  };
}
