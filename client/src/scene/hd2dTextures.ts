import * as THREE from 'three';
import { AvatarTraits, Role } from '../../../shared/types';
import { getCharacterSprite2D, SpriteFacing } from './pixelArt2D';

function makePixelTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function outlineCanvas(canvas: HTMLCanvasElement, outlineCol = '#0e071a'): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  const [or, og, ob] = [
    parseInt(outlineCol.slice(1, 3), 16),
    parseInt(outlineCol.slice(3, 5), 16),
    parseInt(outlineCol.slice(5, 7), 16)
  ];
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 20;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        const i = (y * w + x) * 4;
        out[i] = or;
        out[i + 1] = og;
        out[i + 2] = ob;
        out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string
): void {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string
): void {
  ctx.fillStyle = col;
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y += 1) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x += 1) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) ctx.fillRect(x, y, 1, 1);
    }
  }
}

// 1. Tileable Twilight Snow Valley Ground Texture
let cachedSnowValley: THREE.CanvasTexture | null = null;
export function getSnowValleyTexture(): THREE.CanvasTexture {
  if (cachedSnowValley) return cachedSnowValley;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  px(ctx, 0, 0, 64, 64, '#a8c8ec');

  // Subtle pixel snowdrifts & twilight ripples
  const drifts: Array<[number, number, number, number, string]> = [
    [14, 12, 14, 5, '#cbe2fa'],
    [46, 22, 16, 6, '#cbe2fa'],
    [22, 46, 18, 6, '#cbe2fa'],
    [52, 54, 12, 5, '#84a6d8'],
    [8, 34, 12, 4, '#84a6d8'],
    [34, 8, 11, 4, '#84a6d8'],
    [38, 36, 13, 4, '#cbe2fa']
  ];
  drifts.forEach(([x, y, rx, ry, col]) => pixelEllipse(ctx, x, y, rx, ry, col));

  // Crisp 1px snow sparkles
  const sparkles = [
    [6, 10], [21, 18], [50, 9], [14, 52], [44, 42], [58, 28], [30, 26], [10, 60]
  ];
  sparkles.forEach(([x, y]) => px(ctx, x, y, 1, 1, '#edf7ff'));

  cachedSnowValley = makePixelTexture(c, 18, 18);
  return cachedSnowValley;
}

// 2. Circular Snowy Cobblestone Plaza Texture (256x256, crisp #0e071a outline & stone ring)
let cachedCircularPlaza: THREE.CanvasTexture | null = null;
export function getCircularPlazaTexture(): THREE.CanvasTexture {
  if (cachedCircularPlaza) return cachedCircularPlaza;
  const size = 256;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Outer snowy curb ring + dark pixel outline
  pixelEllipse(ctx, half, half, 124, 124, '#0e071a');
  pixelEllipse(ctx, half, half, 121, 121, '#363a6e');
  pixelEllipse(ctx, half, half, 118, 118, '#626ca8');
  pixelEllipse(ctx, half, half, 114, 114, '#8c98cc');

  // 32 radial cobblestone joints around outer stone ring
  for (let i = 0; i < 32; i += 1) {
    const a = (i / 32) * Math.PI * 2;
    const steps = 22;
    for (let s = 0; s < steps; s += 1) {
      const r = 98 + s;
      const x = Math.round(half + Math.cos(a) * r);
      const y = Math.round(half + Math.sin(a) * r);
      px(ctx, x, y, 2, 2, '#24244a');
    }
    // Snow dust patches hugging stones
    if (i % 2 === 0) {
      const sx = half + Math.cos(a + 0.08) * 108;
      const sy = half + Math.sin(a + 0.08) * 108;
      pixelEllipse(ctx, sx, sy, 6, 4, '#d4e8fc');
    }
  }

  // Inner edge of cobblestone ring
  pixelEllipse(ctx, half, half, 99, 99, '#24244a');
  pixelEllipse(ctx, half, half, 96, 96, '#84a6d8');
  pixelEllipse(ctx, half, half, 92, 92, '#b6d2f2');
  pixelEllipse(ctx, half, half, 82, 82, '#d4e8fc');

  // Subtle dithered snow shading across plaza interior
  for (let y = 40; y < size - 40; y += 2) {
    for (let x = 40; x < size - 40; x += 2) {
      const dist = Math.hypot(x - half, y - half);
      if (dist < 88 && dist > 68 && (x + y) % 4 === 0) {
        px(ctx, x, y, 2, 2, '#b6d2f2');
      }
    }
  }

  // Central stone tree medallion
  pixelEllipse(ctx, half, half, 32, 32, '#0e071a');
  pixelEllipse(ctx, half, half, 29, 29, '#4c528c');
  pixelEllipse(ctx, half, half, 25, 25, '#8c98cc');
  pixelEllipse(ctx, half, half, 20, 20, '#d4e8fc');

  cachedCircularPlaza = makePixelTexture(c);
  return cachedCircularPlaza;
}

// 3. Radiating Snowy Stone Path Texture (tileable along length)
let cachedStonePath: THREE.CanvasTexture | null = null;
export function getStonePathTexture(): THREE.CanvasTexture {
  if (cachedStonePath) return cachedStonePath;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  // Soft snowbank edges
  px(ctx, 0, 0, 32, 64, '#84a6d8');
  px(ctx, 2, 0, 28, 64, '#0e071a');
  px(ctx, 3, 0, 26, 64, '#4e548a');

  // Individual pixel-art cobblestone pavers with snow dust
  for (let row = 0; row < 8; row += 1) {
    const y = row * 8;
    const offset = row % 2 === 0 ? 0 : 6;
    px(ctx, 3, y, 26, 1, '#24244a');
    for (let col = -1; col < 3; col += 1) {
      const bx = 4 + col * 12 + offset;
      const clampedX = Math.max(4, bx);
      const endX = Math.min(28, bx + 10);
      if (endX > clampedX) {
        const shade = (row + col) % 2 === 0 ? '#747eb5' : '#60689e';
        px(ctx, clampedX, y + 1, endX - clampedX, 6, shade);
        px(ctx, clampedX, y + 1, endX - clampedX, 1, '#98a4d6');
      }
      if (bx > 4 && bx < 28) px(ctx, bx - 1, y, 1, 8, '#24244a');
    }
    // Random snow flecks on stone edges
    if (row % 2 === 0) px(ctx, 4, y + 2, 4, 2, '#d4e8fc');
    else px(ctx, 24, y + 3, 4, 2, '#d4e8fc');
  }

  cachedStonePath = makePixelTexture(c, 1, 5);
  return cachedStonePath;
}

// 4. Giant Central Snowy Christmas Tree (96x128, 2 blink frames, #0e071a outlined)
const cachedCenterTree: Partial<Record<0 | 1, THREE.CanvasTexture>> = {};
export function getCentralChristmasTreeTexture(blink: 0 | 1): THREE.CanvasTexture {
  if (cachedCenterTree[blink]) return cachedCenterTree[blink]!;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const cx = 48;

  // Trunk
  px(ctx, cx - 7, 102, 14, 18, '#6e3a20');
  px(ctx, cx - 7, 102, 4, 18, '#462214');
  px(ctx, cx + 2, 102, 3, 18, '#965634');

  // 6 lush snow-draped evergreen tiers
  const tiers = [
    { y: 92, rx: 38, ry: 13 },
    { y: 78, rx: 33, ry: 12 },
    { y: 64, rx: 28, ry: 11 },
    { y: 51, rx: 22, ry: 10 },
    { y: 39, rx: 16, ry: 8 },
    { y: 29, rx: 10, ry: 6 }
  ];
  tiers.forEach((t, ti) => {
    pixelEllipse(ctx, cx, t.y + 4, t.rx, t.ry, '#0e362c');
    pixelEllipse(ctx, cx, t.y + 1, t.rx - 1, t.ry - 1, '#1e6e4a');
    pixelEllipse(ctx, cx - 4, t.y, Math.round(t.rx * 0.56), Math.round(t.ry * 0.65), '#38a668');
    // Thick twilight-white snow boughs
    pixelEllipse(ctx, cx, t.y - 4, t.rx - 2, Math.max(3, Math.round(t.ry * 0.55)), '#b8d6f4');
    pixelEllipse(ctx, cx - 2, t.y - 6, t.rx - 5, Math.max(2, Math.round(t.ry * 0.42)), '#ebf6ff');

    // Colorful twinkling baubles
    const colors = ['#ff5868', '#f7c948', '#3df2e6', '#4cd964'];
    const count = Math.max(2, 7 - ti);
    for (let k = 0; k < count; k += 1) {
      const a = 0.22 + (k / Math.max(1, count - 1)) * (Math.PI - 0.44);
      const bx = Math.round(cx + Math.cos(a) * (t.rx - 5));
      const by = Math.round(t.y + Math.sin(a) * (t.ry - 2));
      const isFlash = (k + ti + blink) % 3 === 0;
      px(ctx, bx - 2, by - 2, 5, 5, '#0e071a');
      px(ctx, bx - 1, by - 1, 3, 3, isFlash ? '#fff9c4' : colors[(k + ti) % colors.length]);
      px(ctx, bx - 1, by - 1, 1, 1, '#ffffff');
    }
  });

  // Glowing golden pixel star on top
  const sy = 16;
  px(ctx, cx - 3, sy - 9, 6, 18, '#f7c948');
  px(ctx, cx - 9, sy - 3, 18, 6, '#f7c948');
  px(ctx, cx - 5, sy - 5, 10, 10, '#ffe478');
  px(ctx, cx - 2, sy - 2, 4, 4, blink === 0 ? '#ffffff' : '#fff8c4');

  // Wrapped gifts tucked at base
  const gifts: Array<[number, number, number, number, string, string]> = [
    [cx - 32, 106, 15, 13, '#d8203a', '#f7c948'],
    [cx - 16, 109, 13, 11, '#307ee0', '#edf7ff'],
    [cx + 5, 108, 15, 12, '#2ea464', '#ff5868'],
    [cx + 21, 106, 13, 12, '#f7c948', '#d8203a']
  ];
  gifts.forEach(([gx, gy, gw, gh, c1, c2]) => {
    px(ctx, gx, gy, gw, gh, '#0e071a');
    px(ctx, gx + 1, gy + 1, gw - 2, gh - 2, c1);
    px(ctx, gx + Math.floor(gw / 2) - 1, gy + 1, 3, gh - 2, c2);
    px(ctx, gx + 1, gy + Math.floor(gh / 2) - 1, gw - 2, 3, c2);
  });

  outlineCanvas(c, '#0e071a');
  const tex = makePixelTexture(c);
  cachedCenterTree[blink] = tex;
  return tex;
}

// 4B. TRUE 3D CENTRAL CHRISTMAS TREE FACE TEXTURES (Side boughs, Snowy Top, Trunk, 3D Gifts, 3D Star)
const treeSideCache = new Map<string, THREE.CanvasTexture>();
export function getTreeTierSideTexture(
  variant: 0 | 1 | 2 | 3,
  blink: 0 | 1
): THREE.CanvasTexture {
  const key = `${variant}|${blink}`;
  const cached = treeSideCache.get(key);
  if (cached) return cached;

  const w = 32;
  const h = 16;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Rich shaded evergreen pixel base
  px(ctx, 0, 0, w, h, '#1e6e4a');
  px(ctx, 0, h - 4, w, 4, '#0e362c');
  px(ctx, 0, 3, w, 4, '#2f8f5c');

  // Subtle vertical pine-needle texture strokes
  for (let x = 2; x < w - 2; x += 4) {
    px(ctx, x, 5, 2, 6, (x + variant) % 8 === 0 ? '#38a668' : '#15543a');
    px(ctx, x + 1, 9, 2, 4, '#0e362c');
  }

  // Thick scalloped snow overhanging from the top ledge onto the side face
  px(ctx, 0, 0, w, 3, '#ebf6ff');
  px(ctx, 0, 3, w, 1, '#b8d6f4');
  for (let x = 2; x < w - 2; x += 5) {
    const drop = (x + variant * 3) % 2 === 0 ? 2 : 1;
    px(ctx, x, 3, 3, drop, '#ebf6ff');
    px(ctx, x, 3 + drop, 3, 1, '#84a6d8');
  }

  // Twinkling colorful pixel ornaments (distinct layout per face: front/right/back/left!)
  const palette = ['#ff5868', '#f7c948', '#3df2e6', '#4cd964'];
  const spots = [
    [5 + (variant % 2), 8],
    [13 + ((variant + 1) % 2), 10],
    [21 - (variant % 2), 8],
    [27 - ((variant + 1) % 2), 10]
  ];
  spots.forEach(([ox, oy], idx) => {
    const col = palette[(idx + variant) % palette.length];
    const flash = (idx + variant + blink) % 3 === 0;
    px(ctx, ox - 1, oy - 1, 4, 4, '#0e071a');
    px(ctx, ox, oy, 2, 2, flash ? '#fff9c4' : col);
    px(ctx, ox, oy, 1, 1, '#ffffff');
  });

  // Crisp #0e071a pixel outline framing all 4 edges of the face
  px(ctx, 0, 0, w, 1, '#0e071a');
  px(ctx, 0, h - 1, w, 1, '#0e071a');
  px(ctx, 0, 0, 1, h, '#0e071a');
  px(ctx, w - 1, 0, 1, h, '#0e071a');

  const tex = makePixelTexture(c);
  treeSideCache.set(key, tex);
  return tex;
}

let cachedTreeTop: THREE.CanvasTexture | null = null;
export function getTreeTierTopTexture(): THREE.CanvasTexture {
  if (cachedTreeTop) return cachedTreeTop;
  const s = 32;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Evergreen rim border with snow blanket covering the top ledge
  px(ctx, 0, 0, s, s, '#0e071a');
  px(ctx, 1, 1, s - 2, s - 2, '#1e6e4a');
  px(ctx, 2, 2, s - 4, s - 4, '#b8d6f4');
  px(ctx, 3, 3, s - 6, s - 6, '#e4f3ff');
  // Subtle pixel snow highlight & shade
  px(ctx, 4, 4, 12, 12, '#f4faff');
  px(ctx, s - 12, s - 12, 9, 9, '#a6c6eb');
  // Tiny green pine tips peeking at the 4 corners
  [
    [2, 2], [s - 5, 2], [2, s - 5], [s - 5, s - 5]
  ].forEach(([cx, cy]) => px(ctx, cx, cy, 3, 3, '#2f8f5c'));

  cachedTreeTop = makePixelTexture(c);
  return cachedTreeTop;
}

let cachedTrunkTex: THREE.CanvasTexture | null = null;
export function getTreeTrunkTexture(): THREE.CanvasTexture {
  if (cachedTrunkTex) return cachedTrunkTex;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  px(ctx, 0, 0, 16, 16, '#6e3a20');
  px(ctx, 0, 0, 4, 16, '#462214');
  px(ctx, 9, 0, 3, 16, '#965634');
  px(ctx, 6, 3, 1, 5, '#462214');
  px(ctx, 12, 7, 1, 6, '#462214');
  px(ctx, 0, 0, 16, 1, '#0e071a');
  px(ctx, 0, 15, 16, 1, '#0e071a');
  px(ctx, 0, 0, 1, 16, '#0e071a');
  px(ctx, 15, 0, 1, 16, '#0e071a');
  cachedTrunkTex = makePixelTexture(c);
  return cachedTrunkTex;
}

const giftFaceCache = new Map<string, THREE.CanvasTexture>();
export function getGiftBoxTexture(boxColor: string, ribbonColor: string, isTop = false): THREE.CanvasTexture {
  const key = `${boxColor}|${ribbonColor}|${isTop}`;
  const cached = giftFaceCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  px(ctx, 0, 0, 16, 16, '#0e071a');
  px(ctx, 1, 1, 14, 14, boxColor);
  // Crisp ribbon cross
  px(ctx, 6, 1, 4, 14, ribbonColor);
  px(ctx, 1, 6, 14, 4, ribbonColor);
  if (isTop) {
    px(ctx, 5, 5, 6, 6, '#ffffff');
    px(ctx, 6, 6, 4, 4, ribbonColor);
  }
  const tex = makePixelTexture(c);
  giftFaceCache.set(key, tex);
  return tex;
}

const cachedStarTex: Partial<Record<0 | 1, THREE.CanvasTexture>> = {};
export function getTreeStarTexture(blink: 0 | 1): THREE.CanvasTexture {
  if (cachedStarTex[blink]) return cachedStarTex[blink]!;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d')!;
  const cx = 12;
  const cy = 12;
  px(ctx, cx - 3, cy - 9, 6, 18, '#f7c948');
  px(ctx, cx - 9, cy - 3, 18, 6, '#f7c948');
  px(ctx, cx - 5, cy - 5, 10, 10, '#ffe478');
  px(ctx, cx - 2, cy - 2, 4, 4, blink === 0 ? '#ffffff' : '#fff8c4');
  outlineCanvas(c, '#0e071a');
  const tex = makePixelTexture(c);
  cachedStarTex[blink] = tex;
  return tex;
}

// 5. Snowy Forest Pine Sprite Texture (48x68, 2 variants, #0e071a outlined)
const cachedPines: Partial<Record<0 | 1, THREE.CanvasTexture>> = {};
export function getSnowyPineTexture(variant: 0 | 1): THREE.CanvasTexture {
  if (cachedPines[variant]) return cachedPines[variant]!;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 68;
  const ctx = c.getContext('2d')!;
  const cx = 24;

  // Trunk
  px(ctx, cx - 4, 54, 8, 11, '#6a3a22');
  px(ctx, cx - 4, 54, 3, 11, '#442216');

  const tiers =
    variant === 0
      ? [
          { y: 47, rx: 19, ry: 8 },
          { y: 36, rx: 16, ry: 7 },
          { y: 25, rx: 12, ry: 6 },
          { y: 15, rx: 8, ry: 5 },
          { y: 8, rx: 4, ry: 3 }
        ]
      : [
          { y: 48, rx: 17, ry: 7 },
          { y: 38, rx: 15, ry: 7 },
          { y: 28, rx: 12, ry: 6 },
          { y: 19, rx: 9, ry: 5 },
          { y: 11, rx: 5, ry: 4 }
        ];

  tiers.forEach((t) => {
    pixelEllipse(ctx, cx, t.y + 3, t.rx, t.ry, '#0e362c');
    pixelEllipse(ctx, cx, t.y + 1, t.rx - 1, t.ry - 1, '#1d6649');
    pixelEllipse(ctx, cx - 2, t.y, Math.round(t.rx * 0.55), Math.round(t.ry * 0.6), '#359c64');
    pixelEllipse(ctx, cx, t.y - 3, t.rx - 1, Math.max(2, Math.round(t.ry * 0.55)), '#b8d6f4');
    pixelEllipse(ctx, cx - 1, t.y - 4, Math.max(2, t.rx - 3), Math.max(2, Math.round(t.ry * 0.4)), '#ebf6ff');
  });

  outlineCanvas(c, '#0e071a');
  const tex = makePixelTexture(c);
  cachedPines[variant] = tex;
  return tex;
}

// 6. Vintage North Pole Lamppost Sprite Texture (24x56, #0e071a outlined)
let cachedLamp: THREE.CanvasTexture | null = null;
export function getLampPostTexture(): THREE.CanvasTexture {
  if (cachedLamp) return cachedLamp;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 56;
  const ctx = c.getContext('2d')!;
  const cx = 12;

  // Base pedestal
  px(ctx, cx - 4, 49, 8, 5, '#3b3c6b');
  px(ctx, cx - 3, 47, 6, 3, '#585c94');
  // Post
  px(ctx, cx - 2, 16, 4, 32, '#3b3c6b');
  px(ctx, cx, 16, 2, 32, '#757db8');
  // Crossbar
  px(ctx, cx - 5, 19, 10, 2, '#585c94');
  // Lantern glass + warm core
  px(ctx, cx - 5, 7, 10, 10, '#f7c948');
  px(ctx, cx - 3, 9, 6, 6, '#fff8c4');
  px(ctx, cx - 6, 16, 12, 2, '#2a264d');
  px(ctx, cx - 6, 6, 12, 2, '#2a264d');
  // Snow cap on lantern roof
  px(ctx, cx - 5, 4, 10, 2, '#b8d6f4');
  px(ctx, cx - 4, 3, 8, 2, '#ebf6ff');

  outlineCanvas(c, '#0e071a');
  cachedLamp = makePixelTexture(c);
  return cachedLamp;
}

// 7. Distant Icy Mountain Peak Texture (96x64, #0e071a outlined)
const cachedMountains: Partial<Record<0 | 1, THREE.CanvasTexture>> = {};
export function getIcyMountainTexture(variant: 0 | 1): THREE.CanvasTexture {
  if (cachedMountains[variant]) return cachedMountains[variant]!;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  const peakX = variant === 0 ? 48 : 42;
  const peakY = variant === 0 ? 6 : 10;
  for (let y = peakY; y < 63; y += 1) {
    const t = (y - peakY) / (63 - peakY);
    const halfW = Math.round(t * 44);
    const ridgeX = Math.round(peakX + Math.sin(t * 4) * 2);
    // Moonlit left slope
    const leftX = Math.max(2, peakX - halfW);
    const leftW = Math.max(1, ridgeX - leftX);
    const isSnowCapL = t < 0.44 + Math.sin((leftX + y) * 0.15) * 0.05;
    px(ctx, leftX, y, leftW, 1, isSnowCapL ? '#d6ecff' : '#7395cc');
    // Shaded right slope
    const rightEnd = Math.min(94, peakX + halfW);
    const rightW = Math.max(1, rightEnd - ridgeX);
    const isSnowCapR = t < 0.38;
    px(ctx, ridgeX, y, rightW, 1, isSnowCapR ? '#8aaed9' : '#3f508c');
    // Crisp dark ridge shadow seam
    px(ctx, ridgeX, y, 1, 1, '#262e5e');
  }

  outlineCanvas(c, '#0e071a');
  const tex = makePixelTexture(c);
  cachedMountains[variant] = tex;
  return tex;
}

// 8. Panoramic Minimal Horizon Aurora Sky Texture (256x64)
let cachedAuroraSky: THREE.CanvasTexture | null = null;
export function getAuroraSkyTexture(): THREE.CanvasTexture {
  if (cachedAuroraSky) return cachedAuroraSky;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  px(ctx, 0, 0, 256, 20, '#09051a');
  px(ctx, 0, 20, 256, 22, '#130b33');
  px(ctx, 0, 42, 256, 22, '#1f1452');

  // Subtle stepped pixel aurora ribbons
  for (let x = 0; x < 256; x += 2) {
    const y0 = Math.round(22 + Math.sin((x / 256) * Math.PI * 4) * 7 + Math.cos((x / 256) * Math.PI * 8) * 3);
    px(ctx, x, y0, 2, 3, 'rgba(76, 217, 100, 0.38)');
    px(ctx, x, y0 + 3, 2, 4, 'rgba(61, 242, 230, 0.28)');
    px(ctx, x, y0 + 7, 2, 4, 'rgba(108, 63, 209, 0.22)');
  }

  // Pixel stars
  for (let i = 0; i < 64; i += 1) {
    const x = (i * 43 + 17) % 252 + 2;
    const y = (i * 19 + 5) % 44 + 2;
    px(ctx, x, y, 1, 1, i % 5 === 0 ? '#f7c948' : i % 7 === 0 ? '#3df2e6' : '#e8f6ff');
  }

  cachedAuroraSky = makePixelTexture(c);
  cachedAuroraSky.wrapS = THREE.RepeatWrapping;
  return cachedAuroraSky;
}

// 9. Warm Dithered Spotlight / Lantern Pool Disc Texture (64x64)
let cachedGlowDisc: THREE.CanvasTexture | null = null;
export function getGlowDiscTexture(): THREE.CanvasTexture {
  if (cachedGlowDisc) return cachedGlowDisc;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const half = 32;
  for (let y = 0; y < 64; y += 1) {
    for (let x = 0; x < 64; x += 1) {
      const d = Math.hypot(x - half, y - half) / 30;
      if (d <= 0.45) {
        px(ctx, x, y, 1, 1, 'rgba(255, 224, 118, 0.45)');
      } else if (d <= 0.78 && (x + y) % 2 === 0) {
        px(ctx, x, y, 1, 1, 'rgba(247, 192, 66, 0.34)');
      } else if (d <= 1.0 && x % 2 === 0 && y % 2 === 0) {
        px(ctx, x, y, 1, 1, 'rgba(247, 192, 66, 0.22)');
      }
    }
  }
  cachedGlowDisc = makePixelTexture(c);
  return cachedGlowDisc;
}

// 10. Crisp 4-Directional V2 44x64 Character Texture Cache for Three.js
const charTexCache = new Map<string, THREE.CanvasTexture>();
export function getCharacterTexture3D(
  traits: AvatarTraits,
  options: {
    alive: boolean;
    roleOverlay: Role | null;
    frame: 0 | 1 | 2;
    facing: SpriteFacing;
  }
): THREE.CanvasTexture {
  const key = options.roleOverlay
    ? `R3D|${options.roleOverlay}|${options.alive}|${options.frame}|${options.facing}`
    : `V3D|${JSON.stringify(traits)}|${options.alive}|${options.frame}|${options.facing}`;
  const existing = charTexCache.get(key);
  if (existing) return existing;

  const spriteCanvas = getCharacterSprite2D(traits, options);
  const tex = makePixelTexture(spriteCanvas);
  charTexCache.set(key, tex);
  return tex;
}
