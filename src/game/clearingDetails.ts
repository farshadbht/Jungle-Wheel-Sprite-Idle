import * as THREE from 'three';
import { PALETTE, addInkOutline, createToonMaterial } from './palette';
import { ClearingEventId } from './types';

export interface ClearingDetailsContext {
  update: (
    dt: number,
    elapsed: number,
    activeEvent: ClearingEventId | null
  ) => void;
}

export function buildClearingDetails(
  scene: THREE.Scene
): ClearingDetailsContext {
  const detailsGroup = new THREE.Group();
  scene.add(detailsGroup);

  const cedarMat = createToonMaterial(PALETTE.cedar);
  const cedarDarkMat = createToonMaterial(PALETTE.cedarDark);
  const bambooMat = createToonMaterial(PALETTE.bamboo);
  const creamMat = createToonMaterial(PALETTE.cream);
  const mossLightMat = createToonMaterial(PALETTE.mossLight);
  const mossMidMat = createToonMaterial(PALETTE.mossMid);
  const stoneMat = createToonMaterial(PALETTE.stone);
  const stoneWarmMat = createToonMaterial(PALETTE.stoneWarm);
  const inkOutlineMat = new THREE.MeshBasicMaterial({
    color: PALETTE.ink,
    side: THREE.BackSide,
  });

  // 1. Stacked Firewood Log Pile next to Cabin Wall
  const firewoodGroup = new THREE.Group();
  firewoodGroup.position.set(9.45, 0.02, 0.35);
  firewoodGroup.rotation.y = 0.08;
  detailsGroup.add(firewoodGroup);

  const woodRackBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.08, 1.35),
    cedarDarkMat
  );
  woodRackBase.position.y = 0.04;
  woodRackBase.castShadow = true;
  addInkOutline(woodRackBase, 1.07);
  firewoodGroup.add(woodRackBase);

  const logGeo = new THREE.CylinderGeometry(0.085, 0.09, 0.48, 7);
  logGeo.rotateZ(Math.PI / 2);
  const logRows = [
    { y: 0.16, count: 4, zStart: -0.36 },
    { y: 0.30, count: 3, zStart: -0.24 },
    { y: 0.44, count: 2, zStart: -0.12 },
  ];
  logRows.forEach((row, rIdx) => {
    for (let k = 0; k < row.count; k++) {
      const log = new THREE.Mesh(
        logGeo,
        (rIdx + k) % 2 === 0 ? cedarMat : bambooMat
      );
      log.position.set(0, row.y, row.zStart + k * 0.24);
      log.castShadow = true;
      addInkOutline(log, 1.08);
      firewoodGroup.add(log);
    }
  });

  // 2. Cedar Barrel & Supply Crate by North Cabin Wall
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.29, 0.68, 10),
    cedarMat
  );
  barrel.position.set(6.0, 0.36, -3.15);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  addInkOutline(barrel, 1.06);
  detailsGroup.add(barrel);

  for (const bandY of [0.18, 0.54]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.325, 0.325, 0.06, 10),
      cedarDarkMat
    );
    band.position.set(6.0, bandY, -3.15);
    addInkOutline(band, 1.07);
    detailsGroup.add(band);
  }

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.46, 0.56),
    bambooMat
  );
  crate.position.set(6.85, 0.25, -3.18);
  crate.rotation.y = 0.26;
  crate.castShadow = true;
  crate.receiveShadow = true;
  addInkOutline(crate, 1.06);
  detailsGroup.add(crate);

  // 3. Toadstool Mushroom Clusters (InstancedMesh)
  const mushroomSpots = [
    { x: -13.1, z: 8.3, s: 1.0 },
    { x: -12.9, z: 8.55, s: 0.7 },
    { x: -10.0, z: 6.4, s: 0.9 },
    { x: -6.2, z: 3.3, s: 0.85 },
    { x: -5.4, z: -3.2, s: 1.05 },
    { x: -5.15, z: -3.45, s: 0.72 },
    { x: 5.2, z: 2.9, s: 0.95 },
    { x: 8.8, z: -2.9, s: 1.0 },
    { x: 9.05, z: -2.65, s: 0.68 },
    { x: 4.3, z: -9.0, s: 0.9 },
    { x: -11.9, z: -6.2, s: 0.95 },
    { x: 9.6, z: 4.9, s: 1.05 },
    // Extended clearing & landmark edge clusters
    { x: -14.6, z: -0.4, s: 1.0 },
    { x: -14.3, z: -0.65, s: 0.7 },
    { x: 9.6, z: -9.8, s: 0.95 },
    { x: 9.85, z: -10.05, s: 0.68 },
    { x: -11.6, z: 12.2, s: 1.05 },
    { x: -11.35, z: 12.45, s: 0.74 },
    { x: -4.2, z: 14.9, s: 0.9 },
    { x: 4.9, z: 13.8, s: 0.95 },
    { x: 5.15, z: 14.05, s: 0.68 },
    { x: 12.6, z: -2.2, s: 0.92 },
    { x: -7.8, z: -12.2, s: 1.0 },
    { x: 7.4, z: -14.2, s: 0.95 },
    { x: -5.2, z: 22.0, s: 1.0 },
    { x: 6.2, z: 20.8, s: 0.92 },
  ];

  const mushStemGeo = new THREE.CylinderGeometry(0.032, 0.045, 0.16, 6);
  const mushCapGeo = new THREE.ConeGeometry(0.11, 0.1, 8);
  const mushStemInst = new THREE.InstancedMesh(
    mushStemGeo,
    creamMat,
    mushroomSpots.length
  );
  const mushCapMat = createToonMaterial(0xffffff);
  const mushCapInst = new THREE.InstancedMesh(
    mushCapGeo,
    mushCapMat,
    mushroomSpots.length
  );
  const mushOutlineInst = new THREE.InstancedMesh(
    mushCapGeo,
    inkOutlineMat,
    mushroomSpots.length
  );

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  mushroomSpots.forEach((m, i) => {
    dummy.position.set(m.x, 0.08 * m.s, m.z);
    dummy.rotation.set(0, i * 0.8, 0);
    dummy.scale.setScalar(m.s);
    dummy.updateMatrix();
    mushStemInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(m.x, 0.17 * m.s, m.z);
    dummy.updateMatrix();
    mushCapInst.setMatrixAt(i, dummy.matrix);
    tempColor.setHex(i % 3 === 0 ? 0xf2e8cf : i % 2 === 0 ? 0xd96b43 : 0xe99f4c);
    mushCapInst.setColorAt(i, tempColor);

    dummy.scale.setScalar(m.s * 1.12);
    dummy.updateMatrix();
    mushOutlineInst.setMatrixAt(i, dummy.matrix);
  });
  if (mushCapInst.instanceColor) mushCapInst.instanceColor.needsUpdate = true;
  mushStemInst.computeBoundingSphere();
  mushCapInst.computeBoundingSphere();
  mushOutlineInst.computeBoundingSphere();
  detailsGroup.add(mushStemInst, mushCapInst, mushOutlineInst);

  // 4. Tiny Botanical Wildflowers around Path Stones, Meadows & Outer Banks (InstancedMesh)
  const flowerSpots = [
    { x: -13.6, z: 6.4 },
    { x: -11.4, z: 7.4 },
    { x: -9.8, z: 3.1 },
    { x: -7.5, z: 1.6 },
    { x: -5.9, z: 2.3 },
    { x: -4.2, z: -2.6 },
    { x: -6.8, z: -4.4 },
    { x: 4.4, z: 3.8 },
    { x: 5.5, z: -4.8 },
    { x: 8.6, z: 3.7 },
    { x: 10.6, z: 1.5 },
    { x: 10.8, z: -4.0 },
    { x: -10.5, z: -0.8 },
    { x: -8.9, z: 7.6 },
    { x: -4.5, z: 7.1 },
    { x: 3.5, z: 6.4 },
    { x: 6.8, z: 7.6 },
    { x: -7.2, z: -9.5 },
    { x: 6.5, z: -9.2 },
    { x: -13.5, z: 3.5 },
    // Extended meadow & outer bank wildflower pockets
    { x: -14.8, z: 9.2 },
    { x: -12.6, z: 10.1 },
    { x: -9.5, z: 12.2 },
    { x: -10.2, z: 14.8 },
    { x: -4.6, z: 12.4 },
    { x: -3.8, z: 15.2 },
    { x: 5.2, z: 11.4 },
    { x: 7.8, z: 11.8 },
    { x: 10.2, z: 8.8 },
    { x: 12.6, z: 6.2 },
    { x: 12.8, z: 2.4 },
    { x: 12.4, z: -7.8 },
    { x: 10.4, z: -9.6 },
    { x: 6.2, z: -11.8 },
    { x: 3.8, z: -12.6 },
    { x: -4.6, z: -11.6 },
    { x: -9.4, z: -10.8 },
    { x: -13.4, z: -9.8 },
    { x: -14.9, z: -5.4 },
    { x: -15.2, z: 1.4 },
    { x: -16.8, z: 4.2 },
    { x: -16.5, z: 10.8 },
    { x: -6.8, z: 20.6 },
    { x: -5.6, z: 23.8 },
    { x: 4.8, z: 19.8 },
    { x: 7.4, z: 22.8 },
    { x: 10.6, z: 18.2 },
    { x: 14.8, z: 13.6 },
    { x: 16.4, z: -4.8 },
    { x: 14.5, z: -12.4 },
    { x: -8.6, z: -15.4 },
    { x: 6.4, z: -16.8 },
  ];

  const flStemGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.22, 5);
  const flHeadGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const flStemInst = new THREE.InstancedMesh(
    flStemGeo,
    mossLightMat,
    flowerSpots.length
  );
  const flHeadMat = createToonMaterial(0xffffff);
  const flHeadInst = new THREE.InstancedMesh(
    flHeadGeo,
    flHeadMat,
    flowerSpots.length
  );

  const flowerPalette = [0xf2e8cf, 0xffd166, 0xf48fb1, 0x8ad4f5];
  flowerSpots.forEach((f, i) => {
    const s = 0.85 + (i % 3) * 0.2;
    dummy.position.set(f.x, 0.11 * s, f.z);
    dummy.rotation.set((i % 2 === 0 ? 1 : -1) * 0.08, i * 1.1, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flStemInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(f.x, 0.23 * s, f.z);
    dummy.scale.set(s * 1.1, s * 0.65, s * 1.1);
    dummy.updateMatrix();
    flHeadInst.setMatrixAt(i, dummy.matrix);

    tempColor.setHex(flowerPalette[i % flowerPalette.length]);
    flHeadInst.setColorAt(i, tempColor);
  });
  if (flHeadInst.instanceColor) flHeadInst.instanceColor.needsUpdate = true;
  flStemInst.computeBoundingSphere();
  flHeadInst.computeBoundingSphere();
  detailsGroup.add(flStemInst, flHeadInst);

  // 4b. Mossy Stepping Pebbles & Meadow Stones (InstancedMesh)
  const pebbleSpots = [
    { x: -13.1, z: 7.2, s: 1.0 },
    { x: -11.5, z: 6.0, s: 0.85 },
    { x: -7.4, z: 2.3, s: 0.9 },
    { x: -6.2, z: 1.0, s: 1.0 },
    { x: -12.0, z: -7.0, s: 1.1 },
    { x: -10.5, z: -4.2, s: 0.9 },
    { x: -7.4, z: 11.9, s: 1.05 },
    { x: -4.9, z: 16.5, s: 1.1 },
    { x: -3.6, z: 18.8, s: 1.0 },
    { x: 4.6, z: 4.4, s: 0.9 },
    { x: 6.4, z: 8.6, s: 1.0 },
    { x: 8.5, z: -7.5, s: 1.05 },
    { x: 6.4, z: -9.8, s: 0.95 },
    { x: -11.9, z: -1.4, s: 0.95 },
    { x: -14.2, z: -2.9, s: 1.05 },
    { x: 4.6, z: -14.0, s: 1.0 },
    { x: -4.4, z: -14.8, s: 1.1 },
    { x: 5.5, z: 18.2, s: 1.05 },
    { x: -6.2, z: 20.1, s: 1.1 },
    { x: 9.2, z: 22.0, s: 1.15 },
  ];
  const pebbleGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const pebbleInst = new THREE.InstancedMesh(
    pebbleGeo,
    stoneWarmMat,
    pebbleSpots.length
  );
  pebbleSpots.forEach((p, i) => {
    dummy.position.set(p.x, 0.04 * p.s, p.z);
    dummy.rotation.set(0.1 * (i % 3), i * 1.2, 0.08);
    dummy.scale.set(p.s * 1.35, p.s * 0.52, p.s * 1.1);
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    tempColor.setHex(i % 2 === 0 ? PALETTE.stoneWarm : PALETTE.stone);
    pebbleInst.setColorAt(i, tempColor);
  });
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.receiveShadow = true;
  pebbleInst.computeBoundingSphere();
  detailsGroup.add(pebbleInst);

  // 5. Swaying Riverbank Reed Tufts along Stream, Side Brook & Downstream Bend (InstancedMesh)
  const reedSpots = [
    { x: -3.2, z: -10.5 },
    { x: -3.3, z: 8.5 },
    { x: 3.1, z: 9.8 },
    { x: 3.2, z: -13.5 },
    { x: -10.6, z: -5.2 },
    { x: -9.8, z: -1.4 },
    { x: -8.6, z: 10.6 },
    { x: -6.4, z: 15.8 },
    { x: -2.9, z: 17.5 },
    { x: 3.3, z: 18.2 },
    { x: -3.4, z: -19.2 },
    { x: 3.3, z: -19.8 },
    // Extended reeds along side brook, cascade, and downstream bend
    { x: -12.6, z: -6.2 },
    { x: -12.2, z: -1.8 },
    { x: -10.8, z: 1.8 },
    { x: -7.1, z: 7.4 },
    { x: -5.2, z: 13.8 },
    { x: -4.2, z: 21.8 },
    { x: -2.6, z: 26.2 },
    { x: 3.4, z: 23.5 },
    { x: 5.4, z: 28.8 },
    { x: -0.4, z: 31.2 },
    { x: -3.6, z: -25.4 },
    { x: 3.6, z: -25.0 },
  ];
  const REED_BLADES_PER_SPOT = 3;
  const REED_TOTAL = reedSpots.length * REED_BLADES_PER_SPOT;
  const reedGeo = new THREE.ConeGeometry(0.045, 0.72, 4);
  reedGeo.translate(0, 0.36, 0);
  const reedInst = new THREE.InstancedMesh(reedGeo, mossMidMat, REED_TOTAL);
  reedInst.frustumCulled = false;
  detailsGroup.add(reedInst);

  // 5b. Drifting Cel-Shaded Jungle Butterflies (Two Flapping Wing Halves via InstancedMesh)
  const BUTTERFLY_COUNT = 18;
  const wingGeo = new THREE.PlaneGeometry(0.14, 0.19);
  wingGeo.translate(0.07, 0, 0);
  wingGeo.rotateX(-Math.PI / 2);

  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  const wingLeftInst = new THREE.InstancedMesh(wingGeo, wingMat, BUTTERFLY_COUNT);
  const wingRightInst = new THREE.InstancedMesh(wingGeo, wingMat, BUTTERFLY_COUNT);
  wingLeftInst.frustumCulled = false;
  wingRightInst.frustumCulled = false;
  detailsGroup.add(wingLeftInst, wingRightInst);

  const butterflyZones = [
    { x: -11.4, y: 1.15, z: 7.2 },
    { x: -6.8, y: 1.1, z: 2.8 },
    { x: -5.4, y: 1.2, z: -4.5 },
    { x: 5.2, y: 1.25, z: -5.8 },
    { x: 8.6, y: 1.3, z: 3.6 },
    { x: 5.5, y: 1.15, z: 6.2 },
    { x: -1.4, y: 1.2, z: 7.4 },
    { x: 10.6, y: 1.35, z: -8.6 },
    { x: -12.6, y: 1.3, z: -7.2 },
    { x: -10.8, y: 1.2, z: 12.6 },
    { x: 6.4, y: 1.2, z: 14.5 },
    { x: 3.6, y: 1.25, z: 20.5 },
  ];
  const butterflyPalette = [0xffd166, 0xf48fb1, 0x8ad4f5, 0xf2e8cf];
  const butterflies: Array<{
    baseX: number;
    baseY: number;
    baseZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    flapSpeed: number;
    phase: number;
  }> = [];

  for (let i = 0; i < BUTTERFLY_COUNT; i++) {
    const z = butterflyZones[i % butterflyZones.length];
    butterflies.push({
      baseX: z.x + Math.sin(i * 1.9) * 1.1,
      baseY: z.y + (i % 3) * 0.28,
      baseZ: z.z + Math.cos(i * 1.4) * 1.1,
      radiusX: 0.85 + (i % 3) * 0.45,
      radiusZ: 0.75 + ((i + 1) % 3) * 0.45,
      speed: 0.75 + (i % 4) * 0.22,
      flapSpeed: 11.5 + (i % 3) * 2.2,
      phase: i * 1.13,
    });
    tempColor.setHex(butterflyPalette[i % butterflyPalette.length]);
    wingLeftInst.setColorAt(i, tempColor);
    wingRightInst.setColorAt(i, tempColor);
  }
  if (wingLeftInst.instanceColor) wingLeftInst.instanceColor.needsUpdate = true;
  if (wingRightInst.instanceColor) wingRightInst.instanceColor.needsUpdate = true;

  // 6. Floating Golden-Green Spirit Wisps & Ambient Fireflies (InstancedMesh Pool)
  const WISP_COUNT = 58;
  const wispGeo = new THREE.SphereGeometry(0.082, 7, 7);
  const wispMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const wispInst = new THREE.InstancedMesh(wispGeo, wispMat, WISP_COUNT);
  wispInst.frustumCulled = false;
  detailsGroup.add(wispInst);

  const wisps: Array<{
    baseX: number;
    baseY: number;
    baseZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }> = [];

  const anchorZones = [
    { x: -0.2, y: 1.5, z: -26.5 }, // Upstream cascade plunge pool
    { x: -11.5, y: 0.9, z: -7.5 }, // Side brook springhead
    { x: -6.2, y: 1.1, z: -5.6 }, // North-west lotus
    { x: 5.0, y: 1.1, z: -7.0 }, // North-east lotus
    { x: 5.8, y: 1.1, z: 5.5 }, // South-east lotus
    { x: -1.2, y: 1.0, z: 7.6 }, // South lotus
    { x: 10.5, y: 1.8, z: -9.5 }, // Outer canopy edge / Moss Shrine
    { x: -13.0, y: 1.7, z: -8.0 }, // Left canopy trees
    { x: -11.5, y: 1.5, z: 9.8 }, // Foreground left trees
    { x: 2.2, y: 1.2, z: 22.0 }, // Downstream valley bend
    { x: -14.2, y: 1.6, z: -1.5 }, // Redwood Lookout perimeter
    { x: 15.5, y: 1.9, z: 1.5 }, // East forest edge
    { x: -16.5, y: 1.8, z: 13.5 }, // Southwest forest edge
    { x: 9.5, y: 1.5, z: 25.5 }, // Downstream bend outer bank
  ];

  for (let i = 0; i < WISP_COUNT; i++) {
    const anchor = anchorZones[i % anchorZones.length];
    wisps.push({
      baseX: anchor.x + Math.sin(i * 2.1) * 1.9,
      baseY: anchor.y + (i % 3) * 0.45,
      baseZ: anchor.z + Math.cos(i * 1.7) * 1.9,
      radiusX: 0.65 + (i % 4) * 0.28,
      radiusZ: 0.65 + ((i + 1) % 4) * 0.28,
      speed: 0.55 + (i % 5) * 0.16,
      phase: i * 0.92,
    });
    tempColor.setHex(i % 2 === 0 ? 0xffe885 : 0xb2f296);
    wispInst.setColorAt(i, tempColor);
  }
  if (wispInst.instanceColor) {
    wispInst.instanceColor.needsUpdate = true;
  }

  let twilightWeight = 0;
  let sunbeamWeight = 0;
  let monsoonWeight = 0;

  const wingObj = new THREE.Object3D();
  const wingChild = new THREE.Object3D();
  wingObj.add(wingChild);

  const update = (
    dt: number,
    elapsed: number,
    activeEvent: ClearingEventId | null
  ) => {
    twilightWeight = THREE.MathUtils.damp(
      twilightWeight,
      activeEvent === 'twilight' ? 1 : 0,
      2.4,
      dt
    );
    sunbeamWeight = THREE.MathUtils.damp(
      sunbeamWeight,
      activeEvent === 'sunbeam' ? 1 : 0,
      2.4,
      dt
    );
    monsoonWeight = THREE.MathUtils.damp(
      monsoonWeight,
      activeEvent === 'monsoon' ? 1 : 0,
      2.4,
      dt
    );

    // Gentle breeze sway on riverbank reed tufts
    const reedSpeed = 1.6 + monsoonWeight * 1.6;
    const reedAmp = 0.12 + monsoonWeight * 0.12;
    let rIdx = 0;
    for (let s = 0; s < reedSpots.length; s++) {
      const spot = reedSpots[s];
      for (let b = 0; b < REED_BLADES_PER_SPOT; b++) {
        const sway = Math.sin(elapsed * reedSpeed + s * 0.9 + b * 0.7) * reedAmp;
        dummy.position.set(
          spot.x + (b - 1) * 0.11,
          0,
          spot.z + ((b % 2) - 0.5) * 0.12
        );
        dummy.rotation.set(sway, b * 1.1 + s, sway * 0.65);
        dummy.scale.setScalar(0.85 + (b % 2) * 0.25);
        dummy.updateMatrix();
        reedInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
    reedInst.instanceMatrix.needsUpdate = true;

    // Fluttering Cel-Shaded Butterflies (tucked into bushes during Monsoon rain)
    const butterflyVisibleScale = Math.max(0.001, 1 - monsoonWeight * 0.95);
    for (let i = 0; i < BUTTERFLY_COUNT; i++) {
      const bf = butterflies[i];
      const t = elapsed * bf.speed + bf.phase;
      const x = bf.baseX + Math.sin(t) * bf.radiusX;
      const z = bf.baseZ + Math.sin(t * 2) * (bf.radiusZ * 0.6);
      const y = bf.baseY + Math.sin(t * 2.7) * 0.24;
      const vx = Math.cos(t) * bf.radiusX;
      const vz = Math.cos(t * 2) * bf.radiusZ * 1.2;
      const yaw = Math.atan2(vx, vz);
      const flap = Math.sin(elapsed * bf.flapSpeed + bf.phase) * 0.85 + 0.18;

      wingObj.position.set(x, y, z);
      wingObj.rotation.set(0, yaw, 0);
      wingObj.scale.setScalar(butterflyVisibleScale);

      wingChild.position.set(0, 0, 0);
      wingChild.rotation.set(0, 0, flap);
      wingChild.scale.set(1, 1, 1);
      wingObj.updateMatrixWorld(true);
      wingRightInst.setMatrixAt(i, wingChild.matrixWorld);

      wingChild.rotation.set(0, Math.PI, flap);
      wingObj.updateMatrixWorld(true);
      wingLeftInst.setMatrixAt(i, wingChild.matrixWorld);
    }
    wingLeftInst.instanceMatrix.needsUpdate = true;
    wingRightInst.instanceMatrix.needsUpdate = true;

    // Drifting golden-green spirit wisps
    wispMat.opacity = 0.68 + twilightWeight * 0.28 + sunbeamWeight * 0.16;
    const sizeBoost = 1 + twilightWeight * 0.35 + sunbeamWeight * 0.2;
    for (let i = 0; i < WISP_COUNT; i++) {
      const w = wisps[i];
      const t = elapsed * w.speed + w.phase;
      dummy.position.set(
        w.baseX + Math.sin(t * 0.9) * w.radiusX,
        w.baseY + Math.sin(t * 1.45) * 0.34,
        w.baseZ + Math.cos(t * 0.78) * w.radiusZ
      );
      dummy.rotation.set(0, 0, 0);
      const pulse = (0.55 + 0.48 * Math.sin(t * 2.8)) * sizeBoost;
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      wispInst.setMatrixAt(i, dummy.matrix);
    }
    wispInst.instanceMatrix.needsUpdate = true;
  };

  return {
    update,
  };
}
