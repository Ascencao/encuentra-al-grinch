import * as THREE from 'three';
import { AvatarTraits, Role } from '../../../shared/types';

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function toNearestTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

/** Adds a crisp 1px dark ink outline (#070510) around all non-transparent pixels */
function applyPixelOutline(canvas: HTMLCanvasElement, outlineColor = '#070510'): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  out.data.set(src.data);

  const r = parseInt(outlineColor.slice(1, 3), 16);
  const g = parseInt(outlineColor.slice(3, 5), 16);
  const b = parseInt(outlineColor.slice(5, 7), 16);

  const alphaAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return src.data[(y * w + x) * 4 + 3];
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (alphaAt(x, y) > 0) continue;
      if (
        alphaAt(x - 1, y) > 0 ||
        alphaAt(x + 1, y) > 0 ||
        alphaAt(x, y - 1) > 0 ||
        alphaAt(x, y + 1) > 0
      ) {
        const idx = (y * w + x) * 4;
        out.data[idx] = r;
        out.data[idx + 1] = g;
        out.data[idx + 2] = b;
        out.data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
}

const avatarTexCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a detailed 32x48 16-bit Pixel Art character sprite with crisp outline,
 * multi-tone shading, expressive eyes, animated frame shift, and all 4 visual traits.
 */
export function getPixelAvatarTexture(
  traits: AvatarTraits,
  options: { alive: boolean; roleOverlay: Role | null; frame: 0 | 1 }
): THREE.CanvasTexture {
  const key = `${JSON.stringify(traits)}|${options.alive}|${options.roleOverlay || 'NONE'}|${options.frame}`;
  const cached = avatarTexCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makePixelCanvas(32, 48);
  const bob = options.frame === 1 ? -1 : 0;

  const skin = !options.alive
    ? '#8eb2d1'
    : options.roleOverlay === 'GRINCH'
    ? '#4cd964'
    : traits.skinTone;
  const skinDark = shadeHex(skin.startsWith('#') ? skin : '#e4b08c', 0.8);

  const coat = !options.alive
    ? '#4b6587'
    : options.roleOverlay === 'GRINCH'
    ? '#2b7a3d'
    : options.roleOverlay === 'SANTA'
    ? '#e83b4a'
    : options.roleOverlay === 'DUENDE'
    ? '#2ec4b6'
    : traits.bodyColor;
  const coatDark = shadeHex(coat, 0.72);
  const coatLight = shadeHex(coat, 1.18);

  const hairColor =
    options.roleOverlay === 'SANTA'
      ? '#eef6ff'
      : options.roleOverlay === 'GRINCH'
      ? '#256b34'
      : '#5c3322';
  const hairLight = shadeHex(hairColor, 1.25);

  // --- Boots & Legs ---
  const bootColor = !options.alive ? '#354b66' : '#f7c948';
  const bootDark = shadeHex(bootColor, 0.75);
  px(ctx, 11, 37, 4, 5, '#242f54'); // left pant
  px(ctx, 17, 37, 4, 5, '#242f54'); // right pant
  px(ctx, 10, 41, 5, 5, bootColor); // left boot
  px(ctx, 10, 44, 5, 2, bootDark);
  px(ctx, 17, 41, 5, 5, bootColor); // right boot
  px(ctx, 17, 44, 5, 2, bootDark);

  // --- Optional Green Cape behind torso ---
  if (traits.neckWear === 'capa_verde') {
    px(ctx, 8, 25 + bob, 16, 13, '#1f6e3f');
    px(ctx, 9, 25 + bob, 14, 12, '#2d9454');
  }

  // --- Coat / Torso (layered pixel jacket inspired by Image 2 Pixel Art) ---
  px(ctx, 10, 25 + bob, 12, 13, coat);
  px(ctx, 10, 25 + bob, 2, 13, coatDark);
  px(ctx, 20, 25 + bob, 2, 13, coatDark);
  px(ctx, 12, 26 + bob, 3, 11, coatLight);

  // Coat toggle buttons / belt
  if (options.roleOverlay === 'SANTA') {
    px(ctx, 10, 32 + bob, 12, 2, '#1b1533');
    px(ctx, 14, 31 + bob, 4, 4, '#f7c948');
    px(ctx, 15, 32 + bob, 2, 2, '#1b1533');
    px(ctx, 10, 36 + bob, 12, 2, '#eef6ff');
  } else {
    px(ctx, 14, 28 + bob, 4, 1, '#f7c948');
    px(ctx, 14, 31 + bob, 4, 1, '#f7c948');
    px(ctx, 14, 34 + bob, 4, 1, '#f7c948');
  }

  // Neck wear variations
  if (traits.neckWear === 'sueter_azul') {
    px(ctx, 11, 27 + bob, 10, 8, '#3674c4');
    px(ctx, 13, 29 + bob, 2, 2, '#d9f0ff');
    px(ctx, 17, 29 + bob, 2, 2, '#d9f0ff');
    px(ctx, 15, 31 + bob, 2, 2, '#d9f0ff');
  } else if (traits.neckWear === 'chaleco_dorado') {
    px(ctx, 11, 26 + bob, 10, 10, '#d99a2b');
    px(ctx, 12, 27 + bob, 3, 8, '#f7c948');
  } else if (traits.neckWear === 'bufanda_rayas') {
    px(ctx, 10, 24 + bob, 12, 3, '#e83b4a');
    px(ctx, 12, 24 + bob, 2, 3, '#d9f0ff');
    px(ctx, 16, 24 + bob, 2, 3, '#d9f0ff');
    px(ctx, 18, 26 + bob, 3, 7, '#e83b4a');
    px(ctx, 18, 28 + bob, 3, 2, '#d9f0ff');
  } else if (traits.neckWear === 'mono_rojo') {
    px(ctx, 12, 25 + bob, 3, 3, '#e83b4a');
    px(ctx, 17, 25 + bob, 3, 3, '#e83b4a');
    px(ctx, 15, 26 + bob, 2, 2, '#b31f2d');
  }

  // --- Arms ---
  px(ctx, 7, 26 + bob, 3, 9, coatDark);
  px(ctx, 7, 34 + bob, 3, 2, skin); // left hand
  const rightArmY = options.frame === 1 ? 24 : 26;
  px(ctx, 22, rightArmY + bob, 3, 9, coat);
  px(ctx, 22, rightArmY + 8 + bob, 3, 2, skin); // right hand

  // --- Hand item (right side, clearly readable) ---
  const hx = 24;
  const hy = rightArmY + 3 + bob;
  if (traits.handItem === 'taza_chocolate') {
    px(ctx, hx, hy + 2, 5, 5, '#e83b4a');
    px(ctx, hx + 1, hy + 2, 3, 1, '#59321b');
    px(ctx, hx + 2, hy, 1, 2, '#d9f0ff'); // steam
  } else if (traits.handItem === 'baston_caramelo') {
    px(ctx, hx + 1, hy - 2, 2, 10, '#d9f0ff');
    px(ctx, hx + 1, hy, 2, 2, '#e83b4a');
    px(ctx, hx + 1, hy + 4, 2, 2, '#e83b4a');
    px(ctx, hx + 3, hy - 2, 2, 2, '#e83b4a');
  } else if (traits.handItem === 'linterna') {
    px(ctx, hx + 1, hy, 4, 1, '#2a214a');
    px(ctx, hx, hy + 1, 5, 6, '#f7c948');
    px(ctx, hx + 1, hy + 2, 3, 4, '#fff7cc');
    px(ctx, hx, hy + 7, 5, 1, '#2a214a');
  } else if (traits.handItem === 'campana') {
    px(ctx, hx + 1, hy + 1, 3, 2, '#f7c948');
    px(ctx, hx, hy + 3, 5, 4, '#f7c948');
    px(ctx, hx + 2, hy + 7, 1, 1, '#b8762e');
  } else if (traits.handItem === 'regalo') {
    px(ctx, hx, hy + 1, 6, 6, '#4cd964');
    px(ctx, hx + 2, hy + 1, 2, 6, '#e83b4a');
    px(ctx, hx, hy + 3, 6, 2, '#e83b4a');
  }

  // --- Head & Hair ---
  px(ctx, 10, 12 + bob, 12, 12, skin);
  px(ctx, 10, 22 + bob, 12, 2, skinDark);
  // Hair framing
  px(ctx, 9, 11 + bob, 14, 4, hairColor);
  px(ctx, 9, 14 + bob, 2, 7, hairColor);
  px(ctx, 21, 14 + bob, 2, 7, hairColor);
  px(ctx, 11, 12 + bob, 6, 2, hairLight);

  // Role silhouette overlays on head
  if (options.roleOverlay === 'DUENDE') {
    px(ctx, 7, 16 + bob, 3, 2, skin);
    px(ctx, 22, 16 + bob, 3, 2, skin);
  }
  if (options.roleOverlay === 'RENO') {
    px(ctx, 9, 6 + bob, 2, 6, '#8d5328');
    px(ctx, 7, 7 + bob, 2, 2, '#8d5328');
    px(ctx, 21, 6 + bob, 2, 6, '#8d5328');
    px(ctx, 23, 7 + bob, 2, 2, '#8d5328');
  }

  // Eyes (expressive 2x3 with white sparkle)
  const eyeColor = options.roleOverlay === 'GRINCH' ? '#f7c948' : '#120d21';
  px(ctx, 12, 16 + bob, 2, 3, eyeColor);
  px(ctx, 18, 16 + bob, 2, 3, eyeColor);
  px(ctx, 12, 16 + bob, 1, 1, '#ffffff');
  px(ctx, 18, 16 + bob, 1, 1, '#ffffff');

  // Grinch brows + sly grin
  if (options.roleOverlay === 'GRINCH') {
    px(ctx, 11, 14 + bob, 4, 1, '#14451f');
    px(ctx, 17, 14 + bob, 4, 1, '#14451f');
    px(ctx, 13, 21 + bob, 6, 1, '#14451f');
    px(ctx, 19, 20 + bob, 1, 1, '#14451f');
  } else {
    px(ctx, 14, 21 + bob, 4, 1, '#994747');
  }

  // Face traits
  if (traits.faceFeature === 'lentes_negros' || traits.faceFeature === 'lentes_dorados') {
    const frame = traits.faceFeature === 'lentes_negros' ? '#120d21' : '#f7c948';
    px(ctx, 11, 15 + bob, 4, 1, frame);
    px(ctx, 11, 19 + bob, 4, 1, frame);
    px(ctx, 11, 15 + bob, 1, 5, frame);
    px(ctx, 14, 15 + bob, 1, 5, frame);
    px(ctx, 15, 17 + bob, 2, 1, frame);
    px(ctx, 17, 15 + bob, 4, 1, frame);
    px(ctx, 17, 19 + bob, 4, 1, frame);
    px(ctx, 17, 15 + bob, 1, 5, frame);
    px(ctx, 20, 15 + bob, 1, 5, frame);
  } else if (traits.faceFeature === 'nariz_roja') {
    px(ctx, 15, 18 + bob, 2, 2, '#e83b4a');
    px(ctx, 15, 18 + bob, 1, 1, '#ff9aa2');
  } else if (traits.faceFeature === 'mejillas_rosadas') {
    px(ctx, 10, 19 + bob, 2, 2, '#f2798f');
    px(ctx, 20, 19 + bob, 2, 2, '#f2798f');
  }

  if (traits.faceFeature === 'barba_blanca' || options.roleOverlay === 'SANTA') {
    px(ctx, 11, 20 + bob, 10, 4, '#eef6ff');
    px(ctx, 12, 24 + bob, 8, 2, '#d9f0ff');
  }

  // --- Head accessories ---
  if (traits.headAccessory === 'gorro_rojo' || options.roleOverlay === 'SANTA') {
    px(ctx, 9, 10 + bob, 14, 3, '#eef6ff');
    px(ctx, 10, 7 + bob, 12, 3, '#e83b4a');
    px(ctx, 12, 5 + bob, 8, 2, '#e83b4a');
    px(ctx, 15, 3 + bob, 5, 2, '#e83b4a');
    px(ctx, 19, 4 + bob, 3, 3, '#eef6ff');
  } else if (traits.headAccessory === 'sombrero_verde') {
    px(ctx, 7, 10 + bob, 18, 2, '#226e42');
    px(ctx, 10, 5 + bob, 12, 5, '#2d9454');
    px(ctx, 10, 8 + bob, 12, 2, '#f7c948');
  } else if (traits.headAccessory === 'orejeras_azules') {
    px(ctx, 9, 9 + bob, 14, 2, '#3c8be8');
    px(ctx, 7, 14 + bob, 3, 5, '#59a9ff');
    px(ctx, 22, 14 + bob, 3, 5, '#59a9ff');
  } else if (traits.headAccessory === 'gorro_pompon') {
    px(ctx, 9, 9 + bob, 14, 3, '#834fb8');
    px(ctx, 10, 6 + bob, 12, 3, '#633794');
    px(ctx, 14, 3 + bob, 4, 3, '#eef6ff');
  } else if (traits.headAccessory === 'corona_muerdago') {
    px(ctx, 9, 9 + bob, 14, 3, '#2d9454');
    px(ctx, 12, 9 + bob, 2, 2, '#e83b4a');
    px(ctx, 18, 9 + bob, 2, 2, '#e83b4a');
    px(ctx, 15, 10 + bob, 2, 2, '#f7c948');
  }

  // Crisp 1px pixel art ink outline
  applyPixelOutline(canvas, '#070510');

  const tex = toNearestTexture(canvas);
  avatarTexCache.set(key, tex);
  return tex;
}

// ---------- ENVIRONMENT PIXEL ART TEXTURES ----------

let cachedCobble: THREE.CanvasTexture | null = null;
export function getCobblestoneTexture(): THREE.CanvasTexture {
  if (cachedCobble) return cachedCobble;
  const [canvas, ctx] = makePixelCanvas(64, 64);

  // Snowy mortar base
  px(ctx, 0, 0, 64, 64, '#3b3063');
  const stones = [
    [2, 2, 14, 12],
    [18, 2, 12, 12],
    [32, 2, 16, 12],
    [50, 2, 12, 12],
    [0, 16, 10, 14],
    [12, 16, 16, 14],
    [30, 16, 14, 14],
    [46, 16, 16, 14],
    [2, 32, 16, 12],
    [20, 32, 12, 12],
    [34, 32, 14, 12],
    [50, 32, 12, 12],
    [0, 46, 12, 16],
    [14, 46, 14, 16],
    [30, 46, 18, 16],
    [50, 46, 12, 16]
  ];
  stones.forEach(([x, y, w, h], idx) => {
    const shade = idx % 3 === 0 ? '#261e45' : idx % 3 === 1 ? '#2f2554' : '#1f183a';
    px(ctx, x, y, w, h, shade);
    px(ctx, x, y, w, 2, '#4c3e7d');
    if (idx % 4 === 0) {
      px(ctx, x + 2, y, 5, 2, '#b9daf7'); // snow dusting on stone edge
    }
  });
  cachedCobble = toNearestTexture(canvas, 8, 8);
  return cachedCobble;
}

let cachedSnowGround: THREE.CanvasTexture | null = null;
export function getSnowGroundTexture(): THREE.CanvasTexture {
  if (cachedSnowGround) return cachedSnowGround;
  const [canvas, ctx] = makePixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#a6c6e6');

  // Layered pixel snow drifts
  px(ctx, 4, 6, 22, 6, '#c8e4fc');
  px(ctx, 34, 18, 24, 8, '#c8e4fc');
  px(ctx, 10, 38, 28, 7, '#c8e4fc');
  px(ctx, 42, 48, 18, 6, '#d9f0ff');
  px(ctx, 8, 16, 16, 4, '#88abd0');
  px(ctx, 36, 32, 20, 4, '#88abd0');
  px(ctx, 18, 54, 18, 4, '#88abd0');

  // Crisp 2x2 pixel snow sparkles
  const sparkles = [
    [6, 8],
    [20, 26],
    [48, 12],
    [54, 40],
    [14, 48],
    [32, 58]
  ];
  sparkles.forEach(([x, y]) => px(ctx, x, y, 2, 2, '#ffffff'));

  cachedSnowGround = toNearestTexture(canvas, 14, 14);
  return cachedSnowGround;
}

const cabinTexCache = new Map<number, THREE.CanvasTexture>();
export function getCabinWallTexture(variant: 0 | 1 | 2): THREE.CanvasTexture {
  const cached = cabinTexCache.get(variant);
  if (cached) return cached;

  const [canvas, ctx] = makePixelCanvas(64, 64);
  const palettes = [
    { wall: '#6e3d28', plank: '#542d1c', trim: '#d9f0ff' },
    { wall: '#2a244f', plank: '#1d183b', trim: '#7fa6cc' },
    { wall: '#234a3f', plank: '#18362e', trim: '#d9f0ff' }
  ];
  const pal = palettes[variant];

  // Wall planks / bricks
  px(ctx, 0, 0, 64, 64, pal.wall);
  for (let y = 0; y < 64; y += 8) {
    px(ctx, 0, y, 64, 1, pal.plank);
  }
  // Stone foundation
  px(ctx, 0, 52, 64, 12, '#3a345c');
  for (let x = 0; x < 64; x += 8) {
    px(ctx, x, 52, 1, 12, '#1b1533');
  }
  // Snow drift along base
  px(ctx, 0, 60, 64, 4, '#d9f0ff');

  // Wooden door
  px(ctx, 25, 34, 14, 24, '#452416');
  px(ctx, 27, 36, 10, 20, '#6e3b23');
  px(ctx, 35, 46, 2, 2, '#f7c948'); // knob
  // Mini pixel wreath on door
  px(ctx, 30, 40, 4, 4, '#4cd964');
  px(ctx, 31, 41, 2, 2, '#6e3b23');
  px(ctx, 31, 43, 2, 1, '#e83b4a');

  // Two glowing warm pixel windows
  const drawWindow = (wx: number, wy: number) => {
    px(ctx, wx - 2, wy - 2, 16, 18, '#070510');
    px(ctx, wx - 1, wy - 1, 14, 16, pal.trim);
    px(ctx, wx + 1, wy + 1, 10, 12, '#f7c948');
    px(ctx, wx + 2, wy + 2, 8, 9, '#fff1a8');
    // Crossbars
    px(ctx, wx + 5, wy + 1, 2, 12, '#2a214a');
    px(ctx, wx + 1, wy + 6, 10, 2, '#2a214a');
    // Snow on sill
    px(ctx, wx - 2, wy + 14, 16, 3, '#d9f0ff');
  };
  drawWindow(6, 16);
  drawWindow(46, 16);

  // Festive pixel garland across top
  for (let x = 2; x < 62; x += 6) {
    px(ctx, x, 6, 5, 3, '#2d9454');
    const bulb = x % 12 === 2 ? '#e83b4a' : '#f7c948';
    px(ctx, x + 2, 9, 2, 2, bulb);
  }

  const tex = toNearestTexture(canvas);
  cabinTexCache.set(variant, tex);
  return tex;
}

let cachedRoofTex: THREE.CanvasTexture | null = null;
export function getSnowRoofTexture(): THREE.CanvasTexture {
  if (cachedRoofTex) return cachedRoofTex;
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#d9f0ff');
  for (let y = 0; y < 32; y += 6) {
    px(ctx, 0, y, 32, 2, '#a8cbf0');
  }
  px(ctx, 0, 28, 32, 4, '#ffffff');
  cachedRoofTex = toNearestTexture(canvas, 2, 2);
  return cachedRoofTex;
}

let cachedPineTex: THREE.CanvasTexture | null = null;
export function getPixelPineTexture(): THREE.CanvasTexture {
  if (cachedPineTex) return cachedPineTex;
  const [canvas, ctx] = makePixelCanvas(32, 48);

  // Trunk
  px(ctx, 13, 38, 6, 9, '#5c3322');
  px(ctx, 14, 38, 2, 9, '#7a462f');

  // Layered branches with snow caps
  const tiers = [
    { y: 28, w: 24, h: 11 },
    { y: 19, w: 20, h: 10 },
    { y: 11, w: 14, h: 9 },
    { y: 5, w: 8, h: 7 }
  ];
  tiers.forEach((t) => {
    const x = Math.floor((32 - t.w) / 2);
    px(ctx, x, t.y, t.w, t.h, '#1d5948');
    px(ctx, x + 2, t.y + 1, t.w - 4, t.h - 3, '#2b7a5f');
    px(ctx, x + 1, t.y, t.w - 2, 3, '#d9f0ff'); // snow on top of tier
  });

  applyPixelOutline(canvas, '#070510');
  cachedPineTex = toNearestTexture(canvas);
  return cachedPineTex;
}

let cachedCenterTreeTex: THREE.CanvasTexture | null = null;
export function getPixelChristmasTreeTexture(): THREE.CanvasTexture {
  if (cachedCenterTreeTex) return cachedCenterTreeTex;
  const [canvas, ctx] = makePixelCanvas(48, 64);

  // Trunk
  px(ctx, 20, 52, 8, 10, '#6e3d28');
  px(ctx, 22, 52, 3, 10, '#8f5236');

  // Festive layered boughs
  const tiers = [
    { y: 40, w: 36, h: 13 },
    { y: 29, w: 30, h: 12 },
    { y: 19, w: 22, h: 11 },
    { y: 11, w: 14, h: 9 }
  ];
  tiers.forEach((t) => {
    const x = Math.floor((48 - t.w) / 2);
    px(ctx, x, t.y, t.w, t.h, '#195742');
    px(ctx, x + 3, t.y + 2, t.w - 6, t.h - 4, '#277a5b');
    px(ctx, x + 2, t.y, t.w - 4, 2, '#d9f0ff');
  });

  // Pixel star
  px(ctx, 22, 3, 4, 8, '#f7c948');
  px(ctx, 20, 5, 8, 4, '#f7c948');
  px(ctx, 23, 5, 2, 4, '#fff7cc');

  // Ornaments in palette colors
  const lights: Array<[number, number, string]> = [
    [16, 46, '#e83b4a'],
    [24, 48, '#f7c948'],
    [32, 45, '#2ec4b6'],
    [14, 36, '#f7c948'],
    [22, 35, '#e83b4a'],
    [30, 37, '#4cd964'],
    [19, 25, '#2ec4b6'],
    [27, 26, '#e83b4a'],
    [23, 16, '#f7c948']
  ];
  lights.forEach(([lx, ly, col]) => px(ctx, lx, ly, 3, 3, col));

  // Pixel gifts at base
  px(ctx, 10, 55, 8, 7, '#e83b4a');
  px(ctx, 13, 55, 2, 7, '#f7c948');
  px(ctx, 30, 54, 9, 8, '#2ec4b6');
  px(ctx, 34, 54, 2, 8, '#e83b4a');

  applyPixelOutline(canvas, '#070510');
  cachedCenterTreeTex = toNearestTexture(canvas);
  return cachedCenterTreeTex;
}

let cachedLampTex: THREE.CanvasTexture | null = null;
export function getPixelLampTexture(): THREE.CanvasTexture {
  if (cachedLampTex) return cachedLampTex;
  const [canvas, ctx] = makePixelCanvas(24, 48);

  // Cast-iron pole
  px(ctx, 9, 42, 6, 5, '#1b1533');
  px(ctx, 11, 16, 2, 27, '#2a214a');
  // Lantern head
  px(ctx, 7, 14, 10, 2, '#1b1533');
  px(ctx, 8, 6, 8, 8, '#f7c948');
  px(ctx, 10, 8, 4, 4, '#fff8cc');
  px(ctx, 6, 4, 12, 2, '#1b1533');
  px(ctx, 9, 2, 6, 2, '#d9f0ff'); // snow cap

  applyPixelOutline(canvas, '#070510');
  cachedLampTex = toNearestTexture(canvas);
  return cachedLampTex;
}

let cachedSnowmanTex: THREE.CanvasTexture | null = null;
export function getPixelSnowmanTexture(): THREE.CanvasTexture {
  if (cachedSnowmanTex) return cachedSnowmanTex;
  const [canvas, ctx] = makePixelCanvas(28, 36);

  px(ctx, 7, 21, 14, 13, '#d9f0ff');
  px(ctx, 9, 12, 10, 10, '#eef7ff');
  // Scarf
  px(ctx, 9, 20, 10, 2, '#e83b4a');
  px(ctx, 16, 22, 2, 4, '#e83b4a');
  // Top hat
  px(ctx, 7, 10, 14, 2, '#1b1533');
  px(ctx, 10, 5, 8, 5, '#2a214a');
  // Face
  px(ctx, 11, 15, 2, 2, '#070510');
  px(ctx, 15, 15, 2, 2, '#070510');
  px(ctx, 13, 17, 4, 2, '#d9823b'); // carrot nose

  applyPixelOutline(canvas, '#070510');
  cachedSnowmanTex = toNearestTexture(canvas);
  return cachedSnowmanTex;
}

let cachedSkyMountainsTex: THREE.CanvasTexture | null = null;
export function getSkyMountainsTexture(): THREE.CanvasTexture {
  if (cachedSkyMountainsTex) return cachedSkyMountainsTex;
  const [canvas, ctx] = makePixelCanvas(256, 64);

  // Night indigo sky gradient in crisp pixel bands
  px(ctx, 0, 0, 256, 20, '#090616');
  px(ctx, 0, 20, 256, 16, '#110c26');
  px(ctx, 0, 36, 256, 28, '#1b1538');

  // Crisp pixel stars
  for (let i = 0; i < 65; i += 1) {
    const sx = (i * 37) % 254;
    const sy = (i * 19) % 34;
    const col = i % 5 === 0 ? '#f7c948' : '#d9f0ff';
    px(ctx, sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1, col);
  }

  // Pixel crescent moon
  px(ctx, 42, 8, 10, 10, '#f7c948');
  px(ctx, 45, 7, 9, 9, '#090616');

  // Distant jagged pixel mountain range
  const peaks = [
    [16, 28],
    [48, 22],
    [88, 30],
    [126, 20],
    [168, 26],
    [206, 21],
    [240, 29]
  ];
  peaks.forEach(([cx, topY], idx) => {
    const col = idx % 2 === 0 ? '#231b45' : '#2d2357';
    for (let y = topY; y < 64; y += 2) {
      const half = Math.floor((y - topY) * 0.9) + 2;
      px(ctx, cx - half, y, half * 2, 2, col);
      if (y - topY < 9) {
        px(ctx, cx - Math.max(1, half - 2), y, Math.max(2, (half - 2) * 2), 2, '#7fa6cc');
      }
    }
  });

  cachedSkyMountainsTex = toNearestTexture(canvas);
  return cachedSkyMountainsTex;
}
