import * as THREE from 'three';

export const PALETTE = {
  mossDark: 0x26492d,
  mossMid: 0x386641,
  mossLight: 0x6a994e,
  mossHighlight: 0x8ab160,
  cedarDark: 0x7c4d2b,
  cedar: 0xa97142,
  bamboo: 0xc99e67,
  cream: 0xf2e8cf,
  ink: 0x141a17,
  water: 0x4ea8de,
  waterDeep: 0x3581b8,
  waterFoam: 0xf7fbff,
  windowGlow: 0xffd166,
  lotusPad: 0x589a48,
  lotusPadRim: 0x7bc25d,
  lotusPink: 0xf48fb1,
  stone: 0x8c968b,
  stoneWarm: 0xa4ab9a,
  fog: 0xd9ebd2,
} as const;

let cachedToonGradient: THREE.DataTexture | null = null;

/**
 * Generates a sharp 3-step cel-shading gradient map for MeshToonMaterial.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;
  // 3 distinct stepped bands: shadow, midtone, sunlit highlight
  const steps = new Uint8Array([92, 185, 255]);
  const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

export function createToonMaterial(
  color: THREE.ColorRepresentation,
  options?: {
    emissive?: THREE.ColorRepresentation;
    emissiveIntensity?: number;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
    map?: THREE.Texture;
  }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    side: options?.side ?? THREE.FrontSide,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
    map: options?.map ?? null,
  });
}

let sharedInkOutlineMaterial: THREE.MeshBasicMaterial | null = null;

export function getInkOutlineMaterial(): THREE.MeshBasicMaterial {
  if (sharedInkOutlineMaterial) return sharedInkOutlineMaterial;
  sharedInkOutlineMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.ink,
    side: THREE.BackSide,
  });
  return sharedInkOutlineMaterial;
}

export function resetPaletteCaches(): void {
  cachedToonGradient?.dispose();
  sharedInkOutlineMaterial?.dispose();
  cachedToonGradient = null;
  sharedInkOutlineMaterial = null;
}

/**
 * Adds a crisp dark charcoal (#141A17) inverted-hull ink outline child mesh
 * to any mesh for authentic cel-shaded linework.
 */
export function addInkOutline(
  mesh: THREE.Mesh,
  thicknessScale = 1.05
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMaterial());
  outline.scale.setScalar(thicknessScale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

/**
 * Generates a procedural turquoise water texture with subtle crisp ink foam bands.
 */
export function createWaterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4EA8DE';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle deeper current ribbons
    ctx.fillStyle = '#3E96CC';
    ctx.fillRect(42, 0, 32, 512);
    ctx.fillRect(172, 0, 38, 512);

    // Crisp cel-shaded white ink foam streaks & ring droplets
    ctx.strokeStyle = '#F2E8CF';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = ((i * 53) % 210) + 24;
      const y = (i * 32) % 480;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 26 + (i % 3) * 14);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(247, 251, 255, 0.85)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const cx = ((i * 67) % 180) + 38;
      const cy = ((i * 89) % 460) + 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 8 + (i % 4) * 3, 14 + (i % 3) * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 7);
  return texture;
}

/**
 * Creates a radial soft dark contact shadow texture for sprites and props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(20, 26, 23, 0.55)');
    grad.addColorStop(0.7, 'rgba(20, 26, 23, 0.35)');
    grad.addColorStop(1, 'rgba(20, 26, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a subtle mossy grass floor texture with stylized botanical speckles.
 */
export function createMossClearingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#538644';
    ctx.fillRect(0, 0, 512, 512);

    // Organic cel-shaded moss patches
    const patches = [
      { x: 90, y: 110, r: 58, c: '#6A994E' },
      { x: 260, y: 80, r: 72, c: '#386641' },
      { x: 400, y: 220, r: 64, c: '#6A994E' },
      { x: 140, y: 340, r: 80, c: '#386641' },
      { x: 350, y: 420, r: 55, c: '#6A994E' },
      { x: 440, y: 70, r: 44, c: '#76A655' },
    ];
    for (const p of patches) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little cream clover dots & ink tufts
    for (let i = 0; i < 60; i++) {
      const x = (i * 97 + 31) % 496 + 8;
      const y = (i * 151 + 19) % 496 + 8;
      ctx.fillStyle = i % 5 === 0 ? '#F2E8CF' : '#8AB160';
      ctx.beginPath();
      ctx.arc(x, y, i % 5 === 0 ? 2.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Generates a soft warm radial glow texture for ground light pools beneath lanterns and windows.
 */
export function createWarmLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.78)');
    grad.addColorStop(0.42, 'rgba(255, 206, 102, 0.42)');
    grad.addColorStop(0.76, 'rgba(255, 190, 82, 0.14)');
    grad.addColorStop(1, 'rgba(255, 180, 72, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

