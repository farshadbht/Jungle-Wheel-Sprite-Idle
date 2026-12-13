import * as THREE from 'three';
import { PALETTE, addInkOutline, createToonMaterial } from './palette';
import { ClearingEventId } from './types';

export interface WildlifeContext {
  notifyFlingImpact: (x: number, z: number) => void;
  update: (
    dt: number,
    elapsed: number,
    wheelSpeedAbs: number,
    activeEvent: ClearingEventId | null
  ) => void;
}

type CritterKind = 'fox' | 'otter' | 'rabbit';

interface CritterCuriosity {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  earL?: THREE.Mesh;
  earR?: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseYaw: number;
  retreatDirX: number;
  retreatDirZ: number;
  scurryTimer: number;
  phase: number;
  kind: CritterKind;
  hopProgress: number;
  nextHopAt: number;
}

interface PerchedBird {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Mesh;
  baseY: number;
  baseYaw: number;
  phase: number;
  isOwl: boolean;
  nextHopAt: number;
  hopProgress: number;
}

interface PondDweller {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  throat?: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  isTurtle: boolean;
  hopProgress: number;
  nextHopAt: number;
}

export function buildForestWildlife(scene: THREE.Scene): WildlifeContext {
  const wildlifeGroup = new THREE.Group();
  scene.add(wildlifeGroup);

  const foxRustMat = createToonMaterial(0xd96b43);
  const otterBrownMat = createToonMaterial(PALETTE.cedarDark);
  const creamMat = createToonMaterial(PALETTE.cream);
  const tanMat = createToonMaterial(0xdfb97d);
  const inkMat = createToonMaterial(PALETTE.ink);
  const frogMat = createToonMaterial(PALETTE.lotusPadRim);
  const turtleShellMat = createToonMaterial(PALETTE.mossMid);
  const owlBrownMat = createToonMaterial(PALETTE.cedar);
  const birdBlueMat = createToonMaterial(PALETTE.water);
  const birdGoldMat = createToonMaterial(PALETTE.windowGlow);
  const birdCoralMat = createToonMaterial(PALETTE.lotusPink);

  // 1. Curious Foxes, River Otters & Forest Rabbits (bank explorers that watch & react to flung sprites)
  const critters: CritterCuriosity[] = [];

  const createCritter = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    retreatX: number,
    retreatZ: number,
    phase: number,
    kind: CritterKind
  ) => {
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    wildlifeGroup.add(root);

    const body = new THREE.Group();
    root.add(body);

    let head: THREE.Group;
    let tail: THREE.Group;
    let earL: THREE.Mesh | undefined;
    let earR: THREE.Mesh | undefined;

    if (kind === 'rabbit') {
      const coatMat = phase % 2 < 1 ? creamMat : tanMat;

      const torso = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 8),
        coatMat
      );
      torso.position.set(0, 0.16, 0);
      torso.scale.set(0.95, 1.0, 1.18);
      torso.castShadow = true;
      addInkOutline(torso, 1.07);
      body.add(torso);

      head = new THREE.Group();
      head.position.set(0, 0.31, 0.12);
      body.add(head);

      const skull = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 10, 8),
        coatMat
      );
      skull.scale.set(0.96, 0.94, 1.08);
      skull.castShadow = true;
      addInkOutline(skull, 1.08);
      head.add(skull);

      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 6, 6),
        birdCoralMat
      );
      nose.position.set(0, -0.01, 0.12);
      head.add(nose);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), inkMat);
        eye.position.set(side * 0.062, 0.025, 0.09);
        head.add(eye);
      }

      const earGeo = new THREE.CapsuleGeometry(0.032, 0.14, 3, 6);
      earL = new THREE.Mesh(earGeo, coatMat);
      earL.position.set(-0.055, 0.17, -0.02);
      earL.rotation.set(-0.15, 0, 0.18);
      addInkOutline(earL, 1.09);
      head.add(earL);

      earR = new THREE.Mesh(earGeo, coatMat);
      earR.position.set(0.055, 0.17, -0.02);
      earR.rotation.set(-0.15, 0, -0.18);
      addInkOutline(earR, 1.09);
      head.add(earR);

      tail = new THREE.Group();
      tail.position.set(0, 0.12, -0.17);
      body.add(tail);

      const cottonTail = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 8, 8),
        creamMat
      );
      addInkOutline(cottonTail, 1.09);
      tail.add(cottonTail);
    } else {
      const isOtter = kind === 'otter';
      const coatMat = isOtter ? otterBrownMat : foxRustMat;

      // Torso
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(isOtter ? 0.16 : 0.18, isOtter ? 0.28 : 0.22, 4, 10),
        coatMat
      );
      torso.position.set(0, 0.24, 0);
      torso.rotation.x = isOtter ? 0.55 : 0.32;
      torso.castShadow = true;
      addInkOutline(torso, 1.07);
      body.add(torso);

      // Cream chest bib
      const chest = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        isOtter ? tanMat : creamMat
      );
      chest.position.set(0, 0.24, 0.12);
      chest.scale.set(0.9, 1.05, 0.72);
      addInkOutline(chest, 1.07);
      body.add(chest);

      // Head group
      head = new THREE.Group();
      head.position.set(0, isOtter ? 0.44 : 0.48, isOtter ? 0.18 : 0.14);
      body.add(head);

      const skull = new THREE.Mesh(
        new THREE.SphereGeometry(isOtter ? 0.15 : 0.165, 10, 10),
        coatMat
      );
      skull.scale.set(1.05, 0.92, 1.05);
      skull.castShadow = true;
      addInkOutline(skull, 1.07);
      head.add(skull);

      const snout = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.16, 8),
        isOtter ? tanMat : creamMat
      );
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.02, 0.16);
      addInkOutline(snout, 1.08);
      head.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), inkMat);
      nose.position.set(0, -0.015, 0.24);
      head.add(nose);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), inkMat);
        eye.position.set(side * 0.08, 0.035, 0.125);
        head.add(eye);
      }

      if (!isOtter) {
        const earGeo = new THREE.ConeGeometry(0.065, 0.16, 6);
        earL = new THREE.Mesh(earGeo, coatMat);
        earL.position.set(-0.1, 0.16, -0.02);
        earL.rotation.z = 0.22;
        addInkOutline(earL, 1.09);
        head.add(earL);

        earR = new THREE.Mesh(earGeo, coatMat);
        earR.position.set(0.1, 0.16, -0.02);
        earR.rotation.z = -0.22;
        addInkOutline(earR, 1.09);
        head.add(earR);
      } else {
        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(
            new THREE.SphereGeometry(0.04, 6, 6),
            coatMat
          );
          ear.position.set(side * 0.12, 0.09, -0.02);
          addInkOutline(ear, 1.09);
          head.add(ear);
        }
      }

      // Fluffy / sleek tail
      tail = new THREE.Group();
      tail.position.set(0, 0.12, -0.18);
      body.add(tail);

      const tailMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(isOtter ? 0.065 : 0.09, isOtter ? 0.26 : 0.22, 4, 8),
        coatMat
      );
      tailMesh.rotation.x = isOtter ? -1.15 : -0.82;
      tailMesh.position.set(0, 0.08, -0.14);
      tailMesh.castShadow = true;
      addInkOutline(tailMesh, 1.07);
      tail.add(tailMesh);

      if (!isOtter) {
        const tip = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 8, 8),
          creamMat
        );
        tip.position.set(0, 0.18, -0.26);
        addInkOutline(tip, 1.08);
        tail.add(tip);
      }
    }

    critters.push({
      root,
      body,
      head,
      tail,
      earL,
      earR,
      baseX: x,
      baseY: y,
      baseZ: z,
      baseYaw: yaw,
      retreatDirX: retreatX,
      retreatDirZ: retreatZ,
      scurryTimer: 0,
      phase,
      kind,
      hopProgress: -1,
      nextHopAt: 1.8 + phase * 1.1,
    });
  };

  // Fox 1: Peeking near north-west boulder toward waterwheel
  createCritter(-4.7, 0.02, -7.1, 0.65, -0.85, -0.55, 0.2, 'fox');
  // Fox 2: Resting near south-east stone watching cabin & path
  createCritter(4.65, 0.02, 7.6, -2.35, 0.75, 0.65, 2.4, 'fox');
  // Fox 3: Curious perimeter fox near NE moss shrine edge
  createCritter(10.8, 0.02, -7.4, -2.15, 0.85, -0.45, 3.1, 'fox');
  // River Otter 1: Perched on west bank edge watching stream & wheel
  createCritter(-3.15, 0.1, -4.35, 1.25, -0.95, -0.25, 1.3, 'otter');
  // River Otter 2: Watching downstream bend near lower side brook
  createCritter(-5.85, 0.04, 15.0, 1.55, -0.8, 0.55, 2.7, 'otter');
  // Rabbit 1: Nibbling near SW trail meadow
  createCritter(-12.2, 0.02, 9.6, 0.75, -0.7, 0.7, 0.8, 'rabbit');
  // Rabbit 2: Nibbling near SE downstream wildflower meadow
  createCritter(6.4, 0.02, 13.8, -1.9, 0.75, 0.6, 1.9, 'rabbit');

  // 2. Perched Songbirds & Cabin Ridge Owl
  const birds: PerchedBird[] = [];

  const createBird = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    bodyMat: THREE.MeshToonMaterial,
    isOwl: boolean,
    phase: number
  ) => {
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    wildlifeGroup.add(root);

    const body = new THREE.Group();
    root.add(body);

    const scale = isOwl ? 1.32 : 0.92;
    body.scale.setScalar(scale);

    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      bodyMat
    );
    torso.position.y = 0.13;
    torso.scale.set(0.95, 1.15, 1.1);
    torso.castShadow = true;
    addInkOutline(torso, 1.08);
    body.add(torso);

    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      creamMat
    );
    belly.position.set(0, 0.11, 0.055);
    belly.scale.set(0.88, 1.0, 0.72);
    body.add(belly);

    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.22, 6),
      bodyMat
    );
    tail.position.set(0, 0.09, -0.16);
    tail.rotation.x = -1.15;
    addInkOutline(tail, 1.09);
    body.add(tail);

    const head = new THREE.Group();
    head.position.set(0, 0.27, 0.04);
    body.add(head);

    const headSphere = new THREE.Mesh(
      new THREE.SphereGeometry(isOwl ? 0.125 : 0.1, 10, 10),
      bodyMat
    );
    addInkOutline(headSphere, 1.08);
    head.add(headSphere);

    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.09, 5),
      birdGoldMat
    );
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.01, isOwl ? 0.12 : 0.11);
    addInkOutline(beak, 1.1);
    head.add(beak);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(isOwl ? 0.028 : 0.022, 6, 6),
        inkMat
      );
      eye.position.set(side * 0.055, 0.02, 0.085);
      head.add(eye);
      if (isOwl) {
        const tuft = new THREE.Mesh(
          new THREE.ConeGeometry(0.032, 0.085, 5),
          bodyMat
        );
        tuft.position.set(side * 0.075, 0.105, -0.01);
        tuft.rotation.z = -side * 0.35;
        addInkOutline(tuft, 1.1);
        head.add(tuft);
      }
    }

    birds.push({
      root,
      body,
      head,
      tail,
      baseY: y,
      baseYaw: yaw,
      phase,
      isOwl,
      nextHopAt: 2.2 + phase * 1.4,
      hopProgress: -1,
    });
  };

  // Barn Owl on cabin ridge beam
  createBird(7.65, 4.58, -0.3, -0.75, owlBrownMat, true, 0.4);
  // Blue songbird on front cabin eave corner
  createBird(5.68, 2.38, 1.85, -0.5, birdBlueMat, false, 1.1);
  // Gold finch on dock bollard
  createBird(-3.5, 0.8, -1.3, 1.35, birdGoldMat, false, 2.3);
  // Coral songbird on arched footbridge post
  createBird(-7.7, 1.05, 5.25, 0.45, birdCoralMat, false, 3.6);
  // Gold finch on NW springhead rock
  createBird(-12.7, 0.92, -8.6, 0.72, birdGoldMat, false, 1.8);
  // Blue songbird on NE boulder near moss shrine
  createBird(11.8, 0.85, -12.6, -2.4, birdBlueMat, false, 2.9);
  // Coral songbird on downstream bend rock
  createBird(4.4, 0.48, 20.8, -1.65, birdCoralMat, false, 4.1);
  // Gold finch on foreground-right boulder
  createBird(9.2, 0.88, 5.5, -2.1, birdGoldMat, false, 0.7);

  // 3. Pond Frogs & Stream Turtles on Bank Rocks / Springhead / Downstream Bend
  const pondDwellers: PondDweller[] = [];

  const createFrogOrTurtle = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    phase: number,
    isTurtle: boolean
  ) => {
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    wildlifeGroup.add(root);

    const body = new THREE.Group();
    root.add(body);

    const head = new THREE.Group();
    body.add(head);

    let throat: THREE.Mesh | undefined;

    if (isTurtle) {
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        turtleShellMat
      );
      shell.scale.set(1.0, 0.72, 1.2);
      shell.castShadow = true;
      addInkOutline(shell, 1.07);
      body.add(shell);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.23, 0.06, 10),
        tanMat
      );
      rim.scale.set(1.0, 1, 1.2);
      rim.position.y = 0.02;
      addInkOutline(rim, 1.07);
      body.add(rim);

      head.position.set(0, 0.08, 0.22);
      const tHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        frogMat
      );
      tHead.scale.set(0.95, 0.85, 1.15);
      addInkOutline(tHead, 1.09);
      head.add(tHead);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), inkMat);
        eye.position.set(side * 0.055, 0.035, 0.06);
        head.add(eye);
      }
    } else {
      const torso = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 10, 8),
        frogMat
      );
      torso.position.y = 0.1;
      torso.scale.set(1.15, 0.78, 1.2);
      torso.castShadow = true;
      addInkOutline(torso, 1.08);
      body.add(torso);

      throat = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 8, 8),
        creamMat
      );
      throat.position.set(0, 0.07, 0.085);
      head.add(throat);

      for (const side of [-1, 1]) {
        const bump = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 8, 8),
          frogMat
        );
        bump.position.set(side * 0.075, 0.19, 0.07);
        addInkOutline(bump, 1.1);
        head.add(bump);

        const pupil = new THREE.Mesh(
          new THREE.SphereGeometry(0.025, 6, 6),
          inkMat
        );
        pupil.position.set(side * 0.082, 0.2, 0.105);
        head.add(pupil);
      }
    }

    pondDwellers.push({
      root,
      body,
      head,
      throat,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase,
      isTurtle,
      hopProgress: -1,
      nextHopAt: 1.5 + phase * 1.2,
    });
  };

  // Frogs near river bank stones, side brook & downstream bend
  createFrogOrTurtle(-3.15, 0.1, 5.2, 1.4, 0.3, false);
  createFrogOrTurtle(-11.4, 0.36, -7.8, 0.9, 1.8, false);
  createFrogOrTurtle(-7.2, 0.06, 14.8, 1.2, 2.5, false);
  createFrogOrTurtle(3.15, 0.08, 13.2, -1.35, 1.1, false);
  createFrogOrTurtle(-3.2, 0.08, -13.5, 1.55, 2.9, false);
  // Turtles sunbathing on stream-edge & downstream spillway rocks
  createFrogOrTurtle(3.12, 0.1, -5.8, -1.2, 0.7, true);
  createFrogOrTurtle(-7.15, 0.1, 11.4, 1.1, 2.2, true);
  createFrogOrTurtle(3.15, 0.08, 16.5, -1.1, 1.6, true);
  createFrogOrTurtle(-3.5, 0.14, 21.6, 0.85, 3.1, true);

  const notifyFlingImpact = (x: number, z: number) => {
    for (let i = 0; i < critters.length; i++) {
      const c = critters[i];
      const d = Math.hypot(c.baseX - x, c.baseZ - z);
      if (d < 4.6 && c.scurryTimer <= 0.2) {
        c.scurryTimer = 1.65;
      }
    }
  };

  const update = (
    dt: number,
    elapsed: number,
    wheelSpeedAbs: number,
    activeEvent: ClearingEventId | null
  ) => {
    const surgeFactor = activeEvent === 'monsoon' ? 1.5 : 1.0;

    // Update Curious Foxes, River Otters & Forest Rabbits
    for (let i = 0; i < critters.length; i++) {
      const c = critters[i];
      if (c.scurryTimer > 0) {
        c.scurryTimer = Math.max(0, c.scurryTimer - dt);
        const retreatAmt = Math.sin((c.scurryTimer / 1.65) * Math.PI);
        c.root.position.set(
          c.baseX + c.retreatDirX * retreatAmt * 0.65,
          c.baseY + Math.abs(Math.sin(elapsed * 22)) * 0.06 * retreatAmt,
          c.baseZ + c.retreatDirZ * retreatAmt * 0.65
        );
        c.body.scale.set(1.06, 0.82, 1.08);
        c.head.rotation.x = 0.22;
      } else if (c.kind === 'rabbit') {
        const t = elapsed + c.phase * 1.9;
        if (elapsed >= c.nextHopAt && c.hopProgress < 0) {
          c.hopProgress = 0;
          c.nextHopAt = elapsed + 2.8 + (i % 3) * 1.2;
        }
        let hopY = 0;
        let hopZ = 0;
        if (c.hopProgress >= 0) {
          c.hopProgress += dt * 3.1;
          if (c.hopProgress >= 1) {
            c.hopProgress = -1;
            c.body.scale.set(1, 1, 1);
          } else {
            const p = c.hopProgress;
            hopY = Math.sin(p * Math.PI) * 0.22;
            hopZ = Math.sin(p * Math.PI) * 0.16;
            c.body.scale.set(0.92, 1.12, 0.94);
          }
        } else {
          c.body.scale.set(1, 1, 1);
        }
        c.root.position.set(
          c.baseX + Math.sin(c.baseYaw) * hopZ,
          c.baseY + hopY,
          c.baseZ + Math.cos(c.baseYaw) * hopZ
        );
        c.head.rotation.y = Math.sin(t * 0.85) * 0.34;
        c.head.rotation.x = Math.sin(t * 6.2) * 0.07;
        c.tail.rotation.x = Math.sin(t * 4.5) * 0.18;
        if (c.earL && c.earR) {
          c.earL.rotation.z = 0.18 + Math.max(0, Math.sin(t * 5.8)) * 0.14;
          c.earR.rotation.z = -0.18 - Math.max(0, Math.cos(t * 5.3)) * 0.14;
        }
      } else {
        c.root.position.set(c.baseX, c.baseY, c.baseZ);
        c.body.scale.set(1, 1, 1);

        // Curious head tilt & sniff toward wheel / sprites
        const t = elapsed + c.phase * 2.1;
        c.head.rotation.z = Math.sin(t * 1.1) * 0.16;
        c.head.rotation.x = Math.sin(t * 4.8) * 0.06;
        c.head.rotation.y = Math.sin(t * 0.65) * 0.28;
        c.tail.rotation.y = Math.sin(t * (2.6 + wheelSpeedAbs * 0.35)) * 0.32;
        if (c.earL && c.earR) {
          c.earL.rotation.z = 0.22 + Math.max(0, Math.sin(t * 5.2)) * 0.12;
          c.earR.rotation.z = -0.22 - Math.max(0, Math.cos(t * 4.7)) * 0.12;
        }
      }
    }

    // Update Perched Songbirds & Owl
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const t = elapsed + b.phase;
      if (b.isOwl) {
        // Owl looks curiously over the clearing & bobs lightly
        b.head.rotation.y = Math.sin(t * 0.72) * 0.52;
        b.head.rotation.z = Math.sin(t * 0.48) * 0.1;
        b.body.position.y = Math.sin(t * 2.1) * 0.015;
      } else {
        if (elapsed >= b.nextHopAt && b.hopProgress < 0) {
          b.hopProgress = 0;
          b.nextHopAt = elapsed + 2.6 + ((i * 1.37) % 2.4);
        }
        if (b.hopProgress >= 0) {
          b.hopProgress += dt * 3.8;
          if (b.hopProgress >= 1) {
            b.hopProgress = -1;
            b.root.position.y = b.baseY;
          } else {
            b.root.position.y =
              b.baseY + Math.sin(b.hopProgress * Math.PI) * 0.15;
          }
        }
        // Crisp songbird head snaps & tail bobs
        const snap = Math.sin(t * 2.4);
        b.head.rotation.y = Math.sign(snap) * Math.pow(Math.abs(snap), 0.35) * 0.45;
        b.tail.rotation.x = -1.15 + Math.sin(t * 5.4) * 0.18;
      }
    }

    // Update Pond Frogs & Turtles (timed with water ripples / wheel spin)
    const hopCadenceBoost = 1 + Math.min(0.8, wheelSpeedAbs * 0.14) * surgeFactor;
    for (let i = 0; i < pondDwellers.length; i++) {
      const pd = pondDwellers[i];
      const t = elapsed + pd.phase;
      if (pd.isTurtle) {
        pd.head.position.z = 0.2 + Math.sin(t * 0.9) * 0.045;
        pd.head.rotation.y = Math.sin(t * 0.6) * 0.25;
        pd.root.position.y = pd.baseY + Math.sin(t * 1.6 * surgeFactor) * 0.014;
      } else {
        if (pd.throat) {
          const croak = 1 + Math.max(0, Math.sin(t * 3.1)) * 0.28;
          pd.throat.scale.set(croak, croak, croak);
        }
        if (elapsed >= pd.nextHopAt && pd.hopProgress < 0) {
          pd.hopProgress = 0;
          pd.nextHopAt = elapsed + (2.4 + (i % 2) * 1.1) / hopCadenceBoost;
        }
        if (pd.hopProgress >= 0) {
          pd.hopProgress += dt * 3.2;
          if (pd.hopProgress >= 1) {
            pd.hopProgress = -1;
            pd.root.position.y = pd.baseY;
            pd.body.scale.set(1, 1, 1);
          } else {
            const p = pd.hopProgress;
            pd.root.position.y = pd.baseY + Math.sin(p * Math.PI) * 0.24;
            pd.body.scale.set(0.92, 1.14, 0.92);
          }
        }
      }
    }
  };

  return {
    notifyFlingImpact,
    update,
  };
}
