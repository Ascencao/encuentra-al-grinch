import { AvatarTraits, HairColorKey, Role } from '../../../shared/types';

/**
 * Pure 2D Pixel Art Engine (V2 Approved 44x64 Character Mold)
 * - Exact 2px x 2px screen pixel scale (88x128 CSS px per character)
 * - Zero 3D, zero rotation
 * - 4 views: front, right, back, left
 * - Optional hair (Sin cabello w/ larger bald head, P1 Bob, P2 Corto Despeinado, P3 Rizado Afro)
 * - 4 hair colors (Rojizo, Castaño oscuro, Rubio, Blanco) + matching beard color
 * - 5 head accessories + ninguno, 4 face features, 4 garments (scarf + 3 sweaters), zero hand items
 * - 4 special role outfits (Grinch w/ P2 green hair, Santa w/ P3 white hair + beard, Duende w/ P2 ginger hair + elf ears, Reno w/ antlers + red nose + tail)
 */

export const PIXEL_SIZE = 2;
export const SPRITE_W = 44;
export const SPRITE_H = 64;

export type SpriteFacing = 'front' | 'right' | 'back' | 'left';

interface HairPalette {
  top: string;
  hi: string;
  mid: string;
  dk: string;
}

const HAIR_PALETTES: Record<HairColorKey, HairPalette> = {
  rojizo: { top: '#fa9256', hi: '#e0602e', mid: '#b0381c', dk: '#741e12' },
  castano_oscuro: { top: '#946044', hi: '#6c3e2c', mid: '#48261c', dk: '#2c1612' },
  rubio: { top: '#fff098', hi: '#f5ce58', mid: '#d4a030', dk: '#98681a' },
  blanco: { top: '#ffffff', hi: '#eaf4ff', mid: '#c2d4ea', dk: '#8a9eba' }
};

const HAIR_GRINCH: HairPalette = {
  top: '#a8fa7e',
  hi: '#7ce460',
  mid: '#48b044',
  dk: '#247030'
};

const C = {
  ink: '#0e071a',
  white: '#ffffff',
  snow: '#ecf6ff',
  snowSh: '#bad0ea',
  snowDk: '#8ea4c2',

  eyeDk: '#140920',
  eyeIris: '#3e2258',
  blush: '#f57292',
  blushSoft: '#fa98a8',
  blushBright: '#ff5c8a',
  mouthDk: '#621830',
  mouthPk: '#eb607e',

  toggleHi: '#ffe292',
  toggle: '#eeba5c',
  cord: '#6c3418',

  pantsHi: '#404c9c',
  pants: '#2a3272',
  pantsDk: '#181c46',

  bootRim: '#fff8aa',
  boot: '#ffda38',
  bootSh: '#e0a018',
  bootSole: '#945e0e',

  redHi: '#ff5466',
  red: '#d81e38',
  redSh: '#9a1228',
  redDk: '#620a1c',

  greenHi: '#56d476',
  green: '#2a9a52',
  greenDk: '#166236',
  greenVoid: '#0e3e24',

  blueHi: '#66c6ff',
  blue: '#307ee0',
  blueDk: '#1a4c9e',
  cyan: '#3df2e6',

  goldHi: '#fff6a6',
  gold: '#f7c948',
  goldDk: '#b88018',
  goldVoid: '#7a4e0e',

  glassLens: '#76e4f2',

  // Role palettes
  grinchHi: '#90f06c',
  grinch: '#58ce52',
  grinchSh: '#30983e',
  grinchDk: '#1a622c',
  grinchEye: '#ffea48',

  elfHi: '#58e09a',
  elf: '#26ac74',
  elfSh: '#167654',
  elfDk: '#0e4a3a',

  deerHi: '#e09c6a',
  deer: '#b87244',
  deerSh: '#864a2a',
  deerDk: '#562c18',
  creamHi: '#fff4da',
  cream: '#f0d8ae',
  creamSh: '#ccac82',
  antlerHi: '#ba8658',
  antler: '#8e5c36',
  antlerDk: '#5c361e',

  belt: '#241c34',
  beltHi: '#40345a',
  bootDk: '#181226',
  bootMid: '#302648',
  bootHi: '#544672'
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [208, 26, 54];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (factor >= 1) {
    // 16-bit hue-shift: highlights shift slightly warmer toward sunlit cream/gold
    const t = Math.min(1, factor - 1);
    return rgbToHex(
      r + (255 - r) * t * 1.08,
      g + (252 - g) * t * 1.02,
      b + (228 - b) * t * 0.82
    );
  }
  // 16-bit hue-shift: shadows shift slightly cooler toward winter blue-violet
  return rgbToHex(
    r * factor * 0.94,
    g * factor * 0.91,
    Math.min(255, b * factor * 1.12 + 6)
  );
}

interface SkinRamp {
  hi: string;
  base: string;
  sh: string;
  dk: string;
}

function getSkinRamp(hex: string, alive: boolean): SkinRamp {
  if (!alive) {
    return { hi: '#b6c2e2', base: '#8e9dc4', sh: '#68779e', dk: '#465378' };
  }
  return {
    hi: shadeHex(hex, 1.18),
    base: hex,
    sh: shadeHex(hex, 0.84),
    dk: shadeHex(hex, 0.68)
  };
}

class PixelGrid {
  w: number;
  h: number;
  data: Array<string | null>;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
  }

  set(x: number, y: number, col: string): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx < 0 || ry < 0 || rx >= this.w || ry >= this.h) return;
    this.data[ry * this.w + rx] = col;
  }

  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.data[y * this.w + x];
  }

  rect(x: number, y: number, w: number, h: number, col: string): void {
    for (let dy = 0; dy < h; dy += 1) {
      for (let dx = 0; dx < w; dx += 1) {
        this.set(x + dx, y + dy, col);
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, col: string): void {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y += 1) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x += 1) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) this.set(x, y, col);
      }
    }
  }

  outline(outlineCol: string): void {
    const copy = [...this.data];
    const has = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      return copy[y * this.w + x] !== null;
    };
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (has(x, y)) continue;
        if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) {
          this.set(x, y, outlineCol);
        }
      }
    }
  }

  /**
   * 16-bit Selective Outlining (sel-out): softens upper lit silhouette edges using
   * a darkened hue-shifted tone of the adjacent bright pixel while preserving crisp ink below.
   */
  outlineSelective(inkCol: string): void {
    const copy = [...this.data];
    const getCopy = (x: number, y: number): string | null => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      return copy[y * this.w + x];
    };
    const topLitLimit = Math.floor(this.h * 0.45);

    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (getCopy(x, y) !== null) continue;
        const left = getCopy(x - 1, y);
        const right = getCopy(x + 1, y);
        const up = getCopy(x, y - 1);
        const down = getCopy(x, y + 1);
        if (!left && !right && !up && !down) continue;

        if (y < topLitLimit && down && !up) {
          const [r, g, b] = hexToRgb(down);
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          if (luma > 155) {
            this.set(x, y, shadeHex(down, 0.42));
            continue;
          }
        }
        this.set(x, y, inkCol);
      }
    }
  }

  mirrorHorizontal(): PixelGrid {
    const dst = new PixelGrid(this.w, this.h);
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const col = this.get(x, y);
        if (col) dst.set(this.w - 1 - x, y, col);
      }
    }
    return dst;
  }

  toCanvas(bobY = 0, alive = true): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    if (!alive) ctx.globalAlpha = 0.72;
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const col = this.get(x, y);
        if (!col) continue;
        const dy = y + bobY;
        if (dy < 0 || dy >= this.h) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, dy, 1, 1);
      }
    }
    return canvas;
  }
}

// ============================================================
// VILLAGE AVATAR (V2 44x64 + ALL APPROVED MODIFIERS)
// ============================================================
function getSweaterPalette(neckWear: AvatarTraits['neckWear']) {
  if (neckWear === 'sueter_azul') {
    return { hi: C.blueHi, base: C.blue, sh: C.blueDk, dk: C.pantsDk, accent: C.cyan };
  }
  if (neckWear === 'sueter_verde') {
    return { hi: C.greenHi, base: C.green, sh: C.greenDk, dk: C.greenVoid, accent: C.redHi };
  }
  if (neckWear === 'sueter_amarillo') {
    return { hi: C.goldHi, base: C.gold, sh: C.goldDk, dk: C.goldVoid, accent: C.redHi };
  }
  return null;
}

// ------------------------------------------------------------
// New garments (parka, cardigan, puffer vest, winter overalls)
// ------------------------------------------------------------
const GP = {
  tealHi: '#5ad8d2', teal: '#28989e', tealSh: '#186670', tealDk: '#0e424c',
  denimHi: '#6886c4', denim: '#425c98', denimSh: '#2a3c6c', denimDk: '#1a264a',
  creamHi: '#fffaf0', cream: '#f4e6cc', creamSh: '#d2be9e', creamDk: '#a69072',
  bootDarkHi: '#5a4e78', bootDark: '#342c4c', bootDarkSh: '#1e1832', bootDarkSole: '#100c1c'
};

const NEW_GARMENTS: ReadonlyArray<AvatarTraits['neckWear']> = [
  'parka_piel',
  'cardigan_camisa',
  'chaleco_puffer',
  'overol_invernal'
];

function gpLegs(g: PixelGrid, view: 'front' | 'right' | 'back', dark: boolean): void {
  const bRim = dark ? GP.bootDarkHi : C.bootRim;
  const bMid = dark ? GP.bootDark : C.boot;
  const bSh = dark ? GP.bootDarkSh : C.bootSh;
  const bSole = dark ? GP.bootDarkSole : C.bootSole;
  if (view === 'front' || view === 'back') {
    [13, 24].forEach((x0, idx) => {
      const flip = idx === 1;
      g.rect(x0 + 1, 47, 5, 6, C.pants);
      g.rect(x0 + (flip ? 5 : 1), 47, 1, 6, C.pantsDk);
      if (view === 'front') g.rect(x0 + (flip ? 2 : 3), 47, 2, 6, C.pantsHi);
      g.rect(x0, 52, 7, 2, bRim);
      g.rect(x0, 54, 7, 5, bMid);
      g.rect(x0 + 1, 54, 2, 5, bRim);
      g.rect(x0 + 5, 54, 2, 5, bSh);
      if (view === 'front') {
        const toeX = flip ? x0 : x0 - 1;
        g.rect(toeX, 58, 8, 3, bMid);
        g.rect(toeX + 1, 58, 3, 2, bRim);
        g.rect(toeX, 60, 8, 2, bSole);
      } else {
        g.rect(x0, 60, 7, 2, bSole);
      }
    });
  } else {
    g.rect(16, 47, 4, 6, C.pantsDk);
    g.rect(17, 47, 2, 6, C.pants);
    g.rect(15, 52, 6, 2, bSh);
    g.rect(15, 54, 6, 6, bSh);
    g.rect(15, 58, 8, 3, bMid);
    g.rect(15, 60, 8, 2, bSole);
    g.rect(21, 47, 5, 6, C.pants);
    g.rect(22, 47, 2, 6, C.pantsHi);
    g.rect(20, 52, 7, 2, bRim);
    g.rect(20, 54, 7, 5, bMid);
    g.rect(21, 54, 2, 5, bRim);
    g.rect(20, 58, 10, 3, bMid);
    g.rect(21, 58, 4, 2, bRim);
    g.rect(20, 60, 10, 2, bSole);
  }
}

function gpArms(
  g: PixelGrid,
  view: 'front' | 'right' | 'back',
  skin: SkinRamp,
  wave: boolean,
  hi: string,
  base: string,
  sh: string,
  dk: string,
  cuff: string,
  striped: boolean
): void {
  if (view === 'front' || view === 'back') {
    [-1, 1].forEach((side) => {
      const lift = wave && side > 0 ? -3 : 0;
      const sx = side < 0 ? 10 : 29;
      for (let r = 0; r < 12; r += 1) {
        const shift = Math.floor(r / 4) * side;
        const st = striped && r % 4 < 2;
        g.rect(sx + shift, 30 + r + lift, 5, 1, st ? C.red : base);
        g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, st ? C.redSh : sh);
        g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, st ? C.redHi : hi);
      }
      const cxArm = side < 0 ? 8 : 31;
      g.rect(cxArm, 41 + lift, 5, 2, cuff);
      g.rect(cxArm, 42 + lift, 5, 1, dk);
      const hx = side < 0 ? 8 : 32;
      g.rect(hx, 43 + lift, 4, 3, skin.base);
      g.rect(hx, 45 + lift, 4, 1, skin.sh);
    });
  } else {
    const lift = wave ? -2 : 0;
    // 1E: subtle 1px occlusion behind/around profile arm to separate arm from torso
    g.rect(17, 30 + lift, 1, 13, dk);
    g.rect(24, 31 + lift, 1, 11, sh);
    for (let r = 0; r < 11; r += 1) {
      const st = striped && r % 4 < 2;
      g.rect(18, 30 + r + lift, 6, 1, st ? C.red : hi);
      g.rect(18, 30 + r + lift, 2, 1, st ? C.redSh : sh);
    }
    g.rect(18, 41 + lift, 6, 2, cuff);
    g.rect(19, 43 + lift, 5, 3, skin.base);
    g.rect(19, 45 + lift, 5, 1, skin.sh);
  }
}

function gpTorso(
  g: PixelGrid,
  view: 'front' | 'right' | 'back',
  hi: string,
  base: string,
  sh: string,
  dk: string,
  botY = 47
): void {
  if (view === 'front' || view === 'back') {
    for (let y = 27; y <= botY; y += 1) {
      const t = (y - 27) / Math.max(1, botY - 27);
      const halfW = Math.round(7.5 + t * 4.5);
      const x0 = Math.round(21.5 - halfW);
      const w = halfW * 2 + 1;
      g.rect(x0, y, w, 1, base);
      g.rect(x0, y, 2, 1, sh);
      g.rect(x0 + w - 2, y, 2, 1, sh);
      g.rect(x0 + 3, y, 2, 1, hi);
      g.rect(x0 + w - 5, y, 2, 1, hi);
    }
    g.rect(10, botY - 1, 24, 1, sh);
    g.rect(10, botY, 24, 1, dk);
  } else {
    for (let y = 27; y <= botY; y += 1) {
      const t = (y - 27) / Math.max(1, botY - 27);
      const xL = Math.round(14 - t * 2);
      const xR = Math.round(28 + t * 2);
      g.rect(xL, y, xR - xL + 1, 1, base);
      g.rect(xL, y, 2, 1, sh);
      g.rect(xR - 1, y, 2, 1, hi);
    }
    g.rect(12, botY - 1, 19, 1, sh);
    g.rect(12, botY, 19, 1, dk);
  }
}

function drawNewGarmentBody(
  g: PixelGrid,
  view: 'front' | 'right' | 'back',
  garment: AvatarTraits['neckWear'],
  skin: SkinRamp,
  wave: boolean
): void {
  const side = view === 'right';
  if (garment === 'parka_piel') {
    gpLegs(g, view, true);
    if (!side) gpArms(g, view, skin, wave, GP.tealHi, GP.teal, GP.tealSh, GP.tealDk, C.snow, false);
    gpTorso(g, view, GP.tealHi, GP.teal, GP.tealSh, GP.tealDk, 49);
    if (view === 'front') {
      g.rect(12, 24, 20, 5, C.snow);
      g.rect(13, 24, 18, 2, C.white);
      g.rect(12, 28, 20, 1, C.snowSh);
      g.rect(20, 29, 4, 20, GP.tealSh);
      g.rect(21, 29, 2, 20, C.snow);
      g.rect(11, 39, 22, 2, GP.tealDk);
      g.rect(19, 40, 2, 3, C.snow);
      g.rect(23, 40, 2, 3, C.snow);
      g.rect(12, 42, 6, 5, GP.tealSh);
      g.rect(13, 43, 4, 3, GP.teal);
      g.rect(26, 42, 6, 5, GP.tealSh);
      g.rect(27, 43, 4, 3, GP.teal);
      g.rect(10, 48, 24, 2, C.snow);
    } else if (view === 'back') {
      g.rect(12, 24, 20, 4, C.snow);
      g.rect(13, 24, 18, 2, C.white);
      g.rect(14, 27, 16, 8, GP.tealDk);
      g.rect(15, 28, 14, 5, GP.teal);
      g.rect(16, 29, 12, 2, GP.tealHi);
      g.rect(13, 34, 18, 2, C.white);
      g.rect(14, 36, 16, 1, C.snowSh);
      g.rect(11, 39, 22, 2, GP.tealDk);
      g.rect(10, 48, 24, 2, C.snow);
    } else {
      g.rect(12, 24, 18, 5, C.snow);
      g.rect(11, 28, 9, 6, GP.tealSh);
      g.rect(10, 32, 9, 2, C.snow);
      g.rect(13, 39, 17, 2, GP.tealDk);
      g.rect(12, 48, 19, 2, C.snow);
      gpArms(g, view, skin, wave, GP.tealHi, GP.teal, GP.tealSh, GP.tealDk, C.snow, false);
    }
  } else if (garment === 'cardigan_camisa') {
    gpLegs(g, view, true);
    if (!side) gpArms(g, view, skin, wave, C.greenHi, C.green, C.greenDk, C.greenVoid, C.greenDk, false);
    gpTorso(g, view, C.greenHi, C.green, C.greenDk, C.greenVoid);
    if (view === 'front') {
      g.rect(17, 26, 10, 21, GP.cream);
      g.rect(18, 26, 8, 2, GP.creamHi);
      g.rect(17, 26, 1, 21, GP.creamSh);
      g.rect(26, 26, 1, 21, GP.creamSh);
      g.rect(16, 26, 4, 3, C.white);
      g.rect(24, 26, 4, 3, C.white);
      g.rect(21, 28, 2, 12, C.red);
      g.rect(21, 28, 1, 10, C.redHi);
      g.rect(16, 29, 2, 18, C.greenDk);
      g.rect(26, 29, 2, 18, C.greenDk);
      [33, 38, 43].forEach((by) => {
        g.rect(16, by, 2, 2, C.toggle);
        g.set(16, by, C.toggleHi);
      });
      g.rect(10, 45, 7, 2, C.greenVoid);
      g.rect(27, 45, 7, 2, C.greenVoid);
    } else if (view === 'back') {
      g.rect(15, 26, 14, 2, GP.cream);
      g.rect(10, 45, 24, 2, C.greenVoid);
    } else {
      g.rect(25, 26, 5, 21, GP.cream);
      g.rect(24, 29, 2, 18, C.greenDk);
      g.rect(12, 45, 13, 2, C.greenVoid);
      gpArms(g, view, skin, wave, C.greenHi, C.green, C.greenDk, C.greenVoid, C.greenDk, false);
    }
  } else if (garment === 'chaleco_puffer') {
    gpLegs(g, view, false);
    if (!side) gpArms(g, view, skin, wave, GP.creamHi, GP.cream, GP.creamSh, GP.creamDk, GP.creamSh, false);
    gpTorso(g, view, C.redHi, C.red, C.redSh, C.redDk);
    if (!side) {
      g.rect(16, 24, 12, 4, GP.cream);
      g.rect(17, 24, 10, 1, GP.creamHi);
      g.rect(16, 27, 12, 1, GP.creamSh);
      [31, 36, 41].forEach((qy) => {
        g.rect(11, qy, 22, 1, C.redDk);
        g.rect(12, qy + 1, 20, 1, C.redHi);
      });
      if (view === 'front') {
        g.rect(21, 28, 2, 19, C.belt);
        g.rect(21, 28, 1, 19, C.beltHi);
      }
      g.rect(10, 46, 24, 2, C.redDk);
    } else {
      g.rect(16, 24, 11, 4, GP.cream);
      [31, 36, 41].forEach((qy) => {
        g.rect(13, qy, 17, 1, C.redDk);
        g.rect(14, qy + 1, 15, 1, C.redHi);
      });
      gpArms(g, view, skin, wave, GP.creamHi, GP.cream, GP.creamSh, GP.creamDk, GP.creamSh, false);
    }
  } else {
    // overol_invernal
    gpLegs(g, view, false);
    if (!side) gpArms(g, view, skin, wave, GP.creamHi, GP.cream, GP.creamSh, GP.creamDk, C.red, true);
    gpTorso(g, view, GP.creamHi, GP.cream, GP.creamSh, GP.creamDk);
    for (let y = 28; y <= 36; y += 4) {
      if (!side) g.rect(13, y, 18, 2, C.red);
      else g.rect(14, y, 15, 2, C.red);
    }
    if (view === 'front') {
      g.rect(15, 27, 3, 8, GP.denim);
      g.rect(16, 27, 1, 8, GP.denimHi);
      g.rect(26, 27, 3, 8, GP.denim);
      g.rect(27, 27, 1, 8, GP.denimHi);
      g.rect(14, 33, 16, 7, GP.denim);
      g.rect(15, 34, 14, 1, GP.denimHi);
      g.rect(15, 33, 2, 2, C.gold);
      g.rect(27, 33, 2, 2, C.gold);
      g.rect(18, 35, 8, 4, GP.denimSh);
      g.rect(19, 36, 6, 2, GP.denim);
      g.rect(11, 40, 22, 8, GP.denim);
      g.rect(11, 40, 2, 8, GP.denimSh);
      g.rect(31, 40, 2, 8, GP.denimSh);
      g.rect(12, 46, 20, 2, GP.denimDk);
    } else if (view === 'back') {
      // Crossed denim overall straps + golden center buckle on back
      for (let k = 0; k < 12; k += 1) {
        const y = 27 + k;
        g.rect(15 + Math.floor(k * 0.9), y, 3, 2, GP.denim);
        g.rect(26 - Math.floor(k * 0.9), y, 3, 2, GP.denim);
      }
      g.rect(20, 32, 4, 3, C.gold);
      g.set(21, 32, C.goldHi);
      g.rect(11, 40, 22, 8, GP.denim);
      g.rect(15, 42, 5, 3, GP.denimSh);
      g.rect(24, 42, 5, 3, GP.denimSh);
      g.rect(12, 46, 20, 2, GP.denimDk);
    } else {
      g.rect(18, 27, 4, 13, GP.denim);
      g.rect(12, 39, 19, 9, GP.denim);
      g.rect(12, 46, 19, 2, GP.denimDk);
      gpArms(g, view, skin, wave, GP.creamHi, GP.cream, GP.creamSh, GP.creamDk, C.red, true);
    }
  }
}

function drawVillagerBody(
  g: PixelGrid,
  view: 'front' | 'right' | 'back',
  traits: AvatarTraits,
  skin: SkinRamp,
  wave: boolean
): void {
  if (NEW_GARMENTS.includes(traits.neckWear)) {
    drawNewGarmentBody(g, view, traits.neckWear, skin, wave);
    return;
  }
  const sw = getSweaterPalette(traits.neckWear);
  const isSweater = Boolean(sw);
  const coatBase = traits.bodyColor || '#d01a36';
  const hi = sw ? sw.hi : shadeHex(coatBase, 1.24);
  const base = sw ? sw.base : coatBase;
  const sh = sw ? sw.sh : shadeHex(coatBase, 0.72);
  const dk = sw ? sw.dk : shadeHex(coatBase, 0.5);

  if (view === 'front' || view === 'back') {
    const cx = 21.5;
    // Legs + yellow boots
    [13, 24].forEach((x0, idx) => {
      const flip = idx === 1;
      g.rect(x0 + 1, 47, 5, 6, C.pants);
      g.rect(x0 + (flip ? 5 : 1), 47, 1, 6, C.pantsDk);
      if (view === 'front') g.rect(x0 + (flip ? 2 : 3), 47, 2, 6, C.pantsHi);
      g.rect(x0, 52, 7, 2, C.bootRim);
      g.rect(x0, 54, 7, 5, C.boot);
      g.rect(x0 + 1, 54, 2, 5, C.bootRim);
      g.rect(x0 + 5, 54, 2, 5, C.bootSh);
      if (view === 'front') {
        const toeX = flip ? x0 : x0 - 1;
        g.rect(toeX, 58, 8, 3, C.boot);
        g.rect(toeX + 1, 58, 3, 2, C.bootRim);
        g.rect(toeX, 60, 8, 2, C.bootSole);
      } else {
        g.rect(x0, 60, 7, 2, C.bootSole);
      }
    });

    // Arms (right arm lifts slightly on click/wave gesture)
    [-1, 1].forEach((side) => {
      const lift = wave && side > 0 ? -3 : 0;
      const sx = side < 0 ? 10 : 29;
      for (let r = 0; r < 12; r += 1) {
        const shift = Math.floor(r / 4) * side;
        g.rect(sx + shift, 30 + r + lift, 5, 1, base);
        g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, sh);
        g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, hi);
      }
      const cxArm = side < 0 ? 8 : 31;
      g.rect(cxArm, 41 + lift, 5, 2, isSweater ? C.snow : sh);
      g.rect(cxArm, 42 + lift, 5, 1, dk);
      const hx = side < 0 ? 8 : 32;
      g.rect(hx, 43 + lift, 4, 3, skin.base);
      g.rect(hx, 45 + lift, 4, 1, skin.sh);
    });

    // Torso
    for (let y = 27; y <= 47; y += 1) {
      const t = (y - 27) / 20;
      const halfW = Math.round(7.5 + t * 4.5);
      const x0 = Math.round(cx - halfW);
      const w = halfW * 2 + 1;
      g.rect(x0, y, w, 1, base);
      g.rect(x0, y, 2, 1, sh);
      g.rect(x0 + w - 2, y, 2, 1, sh);
      g.rect(x0 + 3, y, 2, 1, hi);
      g.rect(x0 + w - 5, y, 2, 1, hi);
    }
    g.rect(10, 46, 24, 1, sh);
    g.rect(10, 47, 24, 1, dk);

    if (sw) {
      g.rect(14, 26, 16, 3, C.snow);
      g.rect(15, 28, 14, 1, C.snowSh);
      g.rect(11, 33, 22, 5, sh);
      for (let x = 13; x <= 29; x += 4) {
        g.rect(x, 34, 2, 3, C.snow);
        g.rect(x - 1, 35, 4, 1, sw.accent);
      }
      g.rect(10, 45, 24, 2, C.snow);
    } else if (view === 'front') {
      g.rect(13, 26, 18, 4, sh);
      g.rect(14, 26, 16, 2, hi);
      g.rect(15, 28, 14, 2, base);
      g.rect(17, 26, 10, 2, dk);
      g.rect(21, 29, 2, 18, sh);
      [31, 35, 39].forEach((ty) => {
        g.rect(17, ty, 2, 2, C.cord);
        g.rect(25, ty, 2, 2, C.cord);
        g.rect(19, ty, 6, 1, C.toggleHi);
        g.rect(19, ty + 1, 6, 1, C.toggle);
        g.set(19, ty + 1, C.cord);
        g.set(24, ty + 1, C.cord);
      });
      [13, 26].forEach((px0) => {
        g.rect(px0, 41, 5, 5, sh);
        g.rect(px0 + 1, 42, 3, 3, base);
        g.rect(px0, 41, 5, 1, dk);
      });
      if (traits.neckWear === 'bufanda_rayas') {
        g.rect(13, 25, 18, 5, C.red);
        for (let x = 15; x <= 27; x += 4) g.rect(x, 25, 2, 5, C.snow);
        g.rect(13, 29, 18, 1, C.redDk);
        g.rect(23, 30, 5, 11, C.red);
        g.rect(23, 32, 5, 2, C.snow);
        g.rect(23, 36, 5, 2, C.snow);
        g.rect(23, 40, 1, 2, C.snow);
        g.rect(25, 40, 1, 2, C.snow);
        g.rect(27, 40, 1, 2, C.snow);
      }
    } else {
      g.rect(14, 26, 16, 8, base);
      g.rect(15, 27, 14, 2, hi);
      g.rect(14, 32, 16, 2, sh);
      g.rect(15, 34, 14, 1, dk);
      if (traits.neckWear === 'bufanda_rayas') {
        g.rect(13, 25, 18, 4, C.red);
        for (let x = 15; x <= 27; x += 4) g.rect(x, 25, 2, 4, C.snow);
      }
    }
  } else {
    // Side right view
    g.rect(16, 47, 4, 6, C.pantsDk);
    g.rect(17, 47, 2, 6, C.pants);
    g.rect(15, 52, 6, 2, C.bootSh);
    g.rect(15, 54, 6, 6, C.bootSh);
    g.rect(15, 58, 8, 3, C.boot);
    g.rect(15, 60, 8, 2, C.bootSole);

    g.rect(21, 47, 5, 6, C.pants);
    g.rect(22, 47, 2, 6, C.pantsHi);
    g.rect(20, 52, 7, 2, C.bootRim);
    g.rect(20, 54, 7, 5, C.boot);
    g.rect(21, 54, 2, 5, C.bootRim);
    g.rect(20, 58, 10, 3, C.boot);
    g.rect(21, 58, 4, 2, C.bootRim);
    g.rect(20, 60, 10, 2, C.bootSole);

    for (let y = 27; y <= 47; y += 1) {
      const t = (y - 27) / 20;
      const xL = Math.round(14 - t * 2);
      const xR = Math.round(28 + t * 2);
      g.rect(xL, y, xR - xL + 1, 1, base);
      g.rect(xL, y, 2, 1, sh);
      g.rect(xR - 1, y, 2, 1, hi);
    }
    g.rect(12, 46, 19, 1, sh);
    g.rect(12, 47, 19, 1, dk);

    if (sw) {
      g.rect(14, 26, 15, 3, C.snow);
      g.rect(13, 33, 17, 5, sh);
      for (let x = 15; x <= 27; x += 4) {
        g.rect(x, 34, 2, 3, C.snow);
        g.rect(x - 1, 35, 4, 1, sw.accent);
      }
      g.rect(12, 45, 19, 2, C.snow);
    } else {
      g.rect(14, 26, 15, 4, sh);
      g.rect(15, 26, 13, 2, hi);
      [31, 35, 39].forEach((ty) => {
        g.rect(27, ty, 3, 1, C.toggleHi);
        g.rect(27, ty + 1, 3, 1, C.toggle);
      });
      if (traits.neckWear === 'bufanda_rayas') {
        g.rect(13, 25, 17, 5, C.red);
        for (let x = 15; x <= 27; x += 4) g.rect(x, 25, 2, 5, C.snow);
        g.rect(24, 30, 5, 10, C.red);
        g.rect(24, 32, 5, 2, C.snow);
        g.rect(24, 36, 5, 2, C.snow);
      }
    }

    const lift = wave ? -2 : 0;
    // 1E: 1px occlusion shadow separating profile arm from sweater/coat torso
    g.rect(17, 30 + lift, 1, 13, dk);
    g.rect(24, 31 + lift, 1, 11, sh);
    g.rect(18, 30 + lift, 6, 11, hi);
    g.rect(18, 30 + lift, 2, 11, sh);
    g.rect(18, 41 + lift, 6, 2, isSweater ? C.snow : sh);
    g.rect(19, 43 + lift, 5, 3, skin.base);
    g.rect(19, 45 + lift, 5, 1, skin.sh);
  }
}

function drawVillagerHead(
  g: PixelGrid,
  view: 'front' | 'right' | 'back',
  skin: SkinRamp,
  isBald: boolean
): void {
  const rx = isBald ? 10.2 : 9.0;
  const ry = isBald ? 9.6 : 8.2;
  const headCy = isBald ? 16.2 : 17.2;

  if (view === 'front') {
    g.rect(19, 24, 6, 3, skin.sh);
    g.rect(20, 25, 4, 1, skin.dk);
    const earOffset = isBald ? 11 : 12;
    g.rect(earOffset, 17, 2, 4, skin.base);
    g.set(earOffset, 19, skin.sh);
    g.rect(42 - earOffset, 17, 2, 4, skin.base);
    g.set(43 - earOffset, 19, skin.sh);
    g.ellipse(21.5, headCy, rx, ry, skin.base);
    g.ellipse(21.5, isBald ? 9.6 : 11.5, isBald ? 6.2 : 5.2, isBald ? 2.6 : 2.2, skin.hi);
    g.rect(17, 24, 10, 1, skin.sh);
    [16, 25].forEach((ex, i) => {
      g.rect(ex, 14, 3, 1, skin.dk);
      g.rect(ex, 16, 3, 5, C.eyeDk);
      g.set(ex + (i === 0 ? 0 : 2), 16, C.ink);
      g.rect(ex, 19, 3, 2, C.eyeIris);
      g.set(ex + 1, 19, C.eyeDk);
      g.rect(ex, 16, 1, 2, C.white);
      g.set(ex + 2, 20, C.white);
    });
    const [sr, sg, sb] = hexToRgb(skin.base);
    const isDarkSkin = 0.299 * sr + 0.587 * sg + 0.114 * sb < 155;
    const blushMain = isDarkSkin ? C.blushBright : C.blush;
    const blushHi = isDarkSkin ? '#ff96b2' : C.blushSoft;
    g.set(21, 20, skin.sh);
    g.set(22, 20, skin.sh);
    g.rect(14, 21, 3, 2, blushMain);
    g.set(14, 21, blushHi);
    g.rect(27, 21, 3, 2, blushMain);
    g.set(29, 21, blushHi);
    g.rect(20, 22, 4, 1, isDarkSkin ? '#3a0c1e' : C.mouthDk);
    g.rect(20, 23, 4, 1, isDarkSkin ? '#ff829e' : C.mouthPk);
    g.set(20, 23, isDarkSkin ? '#3a0c1e' : C.mouthDk);
    g.set(23, 23, isDarkSkin ? '#3a0c1e' : C.mouthDk);
  } else if (view === 'right') {
    g.rect(19, 24, 6, 3, skin.sh);
    g.rect(19, 25, 5, 1, skin.dk);
    g.ellipse(isBald ? 21.4 : 22.2, headCy, isBald ? 9.6 : 8.4, ry, skin.base);
    g.ellipse(isBald ? 21.5 : 22.5, isBald ? 9.4 : 11.2, isBald ? 5.8 : 4.8, isBald ? 2.4 : 2.0, skin.hi);
    g.rect(isBald ? 13 : 15, 18, 3, 5, skin.sh);
    g.rect(22, 24, 7, 1, skin.sh);
    g.rect(31, 18, 1, 2, skin.hi);
    g.set(31, 20, skin.sh);
    g.rect(26, 14, 3, 1, skin.dk);
    g.rect(26, 16, 3, 5, C.eyeDk);
    g.rect(26, 19, 3, 2, C.eyeIris);
    g.set(27, 19, C.eyeDk);
    g.rect(26, 16, 1, 2, C.white);
    g.set(28, 20, C.white);
    g.rect(23, 21, 3, 2, C.blush);
    g.set(23, 21, C.blushSoft);
    g.rect(27, 22, 4, 1, C.mouthDk);
    g.rect(27, 23, 3, 1, C.mouthPk);
    g.set(27, 23, C.mouthDk);
    g.rect(19, 17, 3, 4, skin.base);
    g.set(20, 18, skin.dk);
    g.set(20, 19, skin.sh);
  } else {
    g.rect(19, 24, 6, 3, skin.sh);
    const earOffset = isBald ? 11 : 12;
    g.rect(earOffset, 17, 2, 4, skin.base);
    g.rect(42 - earOffset, 17, 2, 4, skin.base);
    g.ellipse(21.5, headCy, rx, ry, skin.base);
    g.ellipse(21.5, isBald ? 9.6 : 11.5, isBald ? 6.2 : 5.2, isBald ? 2.6 : 2.2, skin.hi);
    g.rect(16, 23, 12, 2, skin.sh);
  }
}

function applyVillagerHair(
  g: PixelGrid,
  style: AvatarTraits['hairStyle'],
  view: 'front' | 'right' | 'back',
  hp: HairPalette,
  skin: SkinRamp
): void {
  if (style === 'p1_bob') {
    if (view === 'front') {
      g.ellipse(21.5, 10.5, 11.2, 5.4, hp.mid);
      g.rect(8, 13, 6, 12, hp.mid);
      g.rect(30, 13, 6, 12, hp.mid);
      g.rect(7, 20, 6, 5, hp.dk);
      g.rect(31, 20, 6, 5, hp.dk);
      g.rect(14, 6, 16, 2, hp.hi);
      g.rect(16, 6, 12, 1, hp.top);
      g.rect(12, 8, 20, 2, hp.hi);
      g.rect(12, 10, 20, 3, hp.mid);
      g.rect(13, 12, 3, 3, hp.mid);
      g.rect(17, 12, 4, 2, hp.mid);
      g.rect(22, 12, 4, 3, hp.mid);
      g.rect(27, 12, 4, 3, hp.mid);
      g.rect(11, 14, 2, 5, hp.hi);
      g.rect(31, 14, 2, 5, hp.hi);
    } else if (view === 'right') {
      g.ellipse(19.5, 10.2, 10.6, 5.0, hp.mid);
      g.rect(7, 12, 12, 12, hp.mid);
      g.rect(6, 19, 11, 5, hp.dk);
      g.rect(9, 14, 7, 4, hp.hi);
      g.rect(13, 6, 15, 2, hp.hi);
      g.rect(15, 6, 10, 1, hp.top);
      g.rect(11, 8, 18, 2, hp.hi);
      g.rect(21, 10, 10, 3, hp.mid);
      g.rect(24, 12, 7, 2, hp.mid);
      g.rect(16, 12, 4, 11, hp.mid);
      g.rect(19, 17, 3, 4, skin.base);
      g.set(20, 18, skin.dk);
    } else {
      g.ellipse(21.5, 15.5, 12.4, 10.2, hp.mid);
      g.rect(7, 19, 30, 6, hp.mid);
      g.rect(8, 23, 28, 3, hp.dk);
      g.rect(14, 6, 16, 2, hp.hi);
      g.rect(16, 6, 12, 1, hp.top);
      g.rect(11, 8, 22, 2, hp.hi);
      g.rect(12, 14, 5, 4, hp.hi);
      g.rect(27, 14, 5, 4, hp.hi);
    }
  } else if (style === 'p2_despeinado') {
    if (view === 'front') {
      g.ellipse(21.5, 10.2, 9.6, 4.4, hp.mid);
      g.rect(13, 6, 4, 3, hp.mid);
      g.rect(12, 5, 3, 2, hp.hi);
      g.set(11, 5, hp.top);
      g.rect(17, 5, 5, 4, hp.mid);
      g.rect(18, 4, 4, 2, hp.hi);
      g.rect(19, 3, 2, 1, hp.top);
      g.rect(23, 5, 5, 4, hp.mid);
      g.rect(25, 4, 3, 2, hp.hi);
      g.set(27, 3, hp.top);
      g.rect(12, 11, 3, 6, hp.mid);
      g.rect(29, 11, 3, 6, hp.mid);
      g.rect(14, 10, 16, 3, hp.mid);
      g.rect(15, 12, 3, 2, hp.dk);
      g.rect(20, 12, 4, 3, hp.mid);
      g.rect(26, 12, 3, 2, hp.dk);
      g.rect(16, 8, 12, 2, hp.hi);
    } else if (view === 'right') {
      g.ellipse(20.8, 10.4, 9.3, 4.4, hp.mid);
      g.rect(12, 6, 5, 3, hp.mid);
      g.rect(11, 5, 3, 2, hp.hi);
      g.rect(17, 5, 6, 4, hp.mid);
      g.rect(19, 4, 4, 2, hp.hi);
      g.rect(21, 3, 2, 1, hp.top);
      g.rect(23, 5, 6, 4, hp.mid);
      g.rect(26, 4, 4, 2, hp.hi);
      g.rect(12, 11, 7, 10, hp.mid);
      g.rect(13, 18, 5, 4, hp.dk);
      g.rect(17, 12, 3, 6, hp.mid);
      g.rect(22, 10, 9, 3, hp.mid);
      g.rect(27, 12, 4, 2, hp.dk);
      g.rect(19, 17, 3, 4, skin.base);
      g.set(20, 18, skin.dk);
    } else {
      g.ellipse(21.5, 13.8, 9.6, 7.6, hp.mid);
      g.rect(13, 6, 4, 3, hp.mid);
      g.rect(18, 5, 6, 4, hp.mid);
      g.rect(19, 4, 4, 2, hp.hi);
      g.rect(25, 6, 4, 3, hp.mid);
      g.rect(14, 19, 16, 4, hp.dk);
      g.rect(15, 8, 14, 2, hp.hi);
    }
  } else if (style === 'p3_afro') {
    if (view === 'front') {
      [
        [13, 9, 4.6], [21.5, 7, 5.4], [30, 9, 4.6],
        [9.5, 14, 4.2], [33.5, 14, 4.2],
        [10, 19.5, 4.0], [33, 19.5, 4.0],
        [16, 10, 3.6], [27, 10, 3.6]
      ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
      g.ellipse(17, 6.5, 3, 2, hp.hi);
      g.ellipse(25, 6.5, 3.2, 2, hp.hi);
      g.rect(19, 5, 6, 1, hp.top);
      g.ellipse(10, 13, 2.2, 2, hp.hi);
      g.ellipse(33, 13, 2.2, 2, hp.hi);
      g.rect(9, 21, 5, 3, hp.dk);
      g.rect(30, 21, 5, 3, hp.dk);
      g.ellipse(16, 12, 2.5, 1.8, hp.mid);
      g.ellipse(21.5, 11.5, 2.8, 1.8, hp.mid);
      g.ellipse(27, 12, 2.5, 1.8, hp.mid);
    } else if (view === 'right') {
      [
        [13, 10, 5.0], [20, 7.2, 5.6], [27, 9.2, 4.2],
        [10, 15.5, 4.8], [11.5, 21, 4.5], [16, 22, 3.8],
        [17.5, 13.5, 4.4], [22.5, 12.6, 3.8],
        [15.5, 17.0, 4.2], [18.5, 18.2, 4.0], [21.2, 21.5, 3.2]
      ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
      g.ellipse(18, 6.5, 4, 2, hp.hi);
      g.rect(17, 5, 6, 1, hp.top);
      g.ellipse(11, 14, 2.8, 2.2, hp.hi);
      g.ellipse(17, 13, 2.5, 2.0, hp.hi);
      g.ellipse(18.5, 18, 2.0, 1.8, hp.hi);
      g.rect(9, 21, 12, 3, hp.dk);
      g.ellipse(26, 11.5, 3.2, 1.8, hp.mid);
    } else {
      [
        [13, 9, 4.8], [21.5, 7, 5.8], [30, 9, 4.8],
        [10, 15, 4.8], [33, 15, 4.8],
        [11, 21, 4.6], [32, 21, 4.6],
        [21.5, 17, 9.5]
      ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
      g.ellipse(17, 6.5, 3.5, 2, hp.hi);
      g.ellipse(26, 6.5, 3.5, 2, hp.hi);
      g.rect(19, 5, 6, 1, hp.top);
      g.ellipse(14, 14, 3, 2.2, hp.hi);
      g.ellipse(29, 14, 3, 2.2, hp.hi);
      g.rect(11, 22, 22, 3, hp.dk);
    }
  }
}

function applyVillagerHeadAccessory(
  g: PixelGrid,
  acc: AvatarTraits['headAccessory'],
  view: 'front' | 'right' | 'back',
  isBald: boolean
): void {
  if (!acc || acc === 'ninguno') return;
  const yOff = isBald ? -1 : 0;

  if (acc === 'gorro_rojo' || acc === 'gorro_verde') {
    const main = acc === 'gorro_rojo' ? C.red : C.green;
    const hi = acc === 'gorro_rojo' ? C.redHi : C.greenHi;
    const dk = acc === 'gorro_rojo' ? C.redDk : C.greenDk;
    if (view === 'front' || view === 'back') {
      g.rect(10, 7 + yOff, 24, 4, C.snow);
      g.rect(10, 10 + yOff, 24, 1, C.snowSh);
      g.rect(12, 4 + yOff, 20, 3, main);
      g.rect(15, 2 + yOff, 14, 2, main);
      g.rect(18, 1 + yOff, 9, 2, hi);
      g.rect(27, 3 + yOff, 6, 4, dk);
      g.rect(31, 6 + yOff, 4, 4, C.snow);
      g.rect(32, 6 + yOff, 2, 2, C.white);
    } else {
      g.rect(10, 7 + yOff, 22, 4, C.snow);
      g.rect(10, 10 + yOff, 22, 1, C.snowSh);
      g.rect(12, 4 + yOff, 18, 3, main);
      g.rect(14, 2 + yOff, 12, 2, hi);
      g.rect(7, 4 + yOff, 7, 4, dk);
      g.rect(5, 7 + yOff, 4, 4, C.snow);
      g.rect(6, 7 + yOff, 2, 2, C.white);
    }
  } else if (acc === 'orejeras_azules') {
    if (view === 'front' || view === 'back') {
      g.rect(12, 4 + yOff, 20, 2, C.blue);
      g.rect(15, 4 + yOff, 14, 1, C.blueHi);
      g.rect(9, 6 + yOff, 3, 10, C.blueDk);
      g.rect(32, 6 + yOff, 3, 10, C.blueDk);
      g.rect(7, 15, 5, 7, C.blue);
      g.rect(8, 16, 3, 5, C.cyan);
      g.rect(32, 15, 5, 7, C.blue);
      g.rect(33, 16, 3, 5, C.cyan);
    } else {
      g.rect(18, 4 + yOff, 4, 12, C.blue);
      g.rect(19, 4 + yOff, 2, 11, C.blueHi);
      g.ellipse(20, 18.5, 4.2, 4.2, C.blue);
      g.ellipse(20, 18.5, 2.6, 2.6, C.cyan);
      g.set(19, 17, C.white);
    }
  } else if (acc === 'gorro_amarillo') {
    if (view === 'front' || view === 'back') {
      g.rect(11, 7 + yOff, 22, 4, C.goldDk);
      for (let x = 12; x <= 30; x += 3) g.rect(x, 8 + yOff, 2, 3, C.goldHi);
      g.ellipse(21.5, 6.5 + yOff, 10.2, 3.8, C.gold);
      g.rect(15, 4 + yOff, 12, 2, C.goldHi);
      g.ellipse(21.5, 2 + yOff, 3.2, 2.2, C.snow);
      g.rect(20, 1 + yOff, 2, 1, C.white);
    } else {
      g.rect(10, 7 + yOff, 22, 4, C.goldDk);
      for (let x = 12; x <= 29; x += 3) g.rect(x, 8 + yOff, 2, 3, C.goldHi);
      g.ellipse(20.5, 6.5 + yOff, 9.8, 3.8, C.gold);
      g.rect(15, 4 + yOff, 10, 2, C.goldHi);
      g.ellipse(20, 2 + yOff, 3.2, 2.2, C.snow);
      g.rect(19, 1 + yOff, 2, 1, C.white);
    }
  } else if (acc === 'corona_muerdago') {
    if (view === 'front' || view === 'back') {
      g.rect(10, 7 + yOff, 24, 4, C.greenDk);
      g.rect(11, 6 + yOff, 22, 4, C.green);
      for (let x = 12; x <= 30; x += 5) g.rect(x, 6 + yOff, 3, 2, C.greenHi);
      g.rect(14, 8 + yOff, 2, 2, C.redHi);
      g.rect(21, 7 + yOff, 2, 2, C.redHi);
      g.rect(28, 8 + yOff, 2, 2, C.redHi);
      g.rect(18, 9 + yOff, 2, 1, C.gold);
      g.rect(25, 9 + yOff, 2, 1, C.gold);
    } else {
      g.rect(10, 7 + yOff, 22, 4, C.greenDk);
      g.rect(11, 6 + yOff, 20, 4, C.green);
      for (let x = 12; x <= 28; x += 5) g.rect(x, 6 + yOff, 3, 2, C.greenHi);
      g.rect(15, 8 + yOff, 2, 2, C.redHi);
      g.rect(22, 7 + yOff, 2, 2, C.redHi);
      g.rect(28, 8 + yOff, 2, 2, C.redHi);
    }
  } else if (acc === 'diadema_reno') {
    const band = (x: number, y: number, w: number) => {
      g.rect(x, y, w, 2, C.antlerDk);
      g.rect(x, y, w, 1, C.antler);
    };
    if (view === 'front' || view === 'back') {
      band(11, 7 + yOff, 22);
      ([
        [13, -1],
        [30, 1]
      ] as Array<[number, number]>).forEach(([x, d]) => {
        g.rect(x, 1 + yOff, 2, 7, C.antler);
        g.rect(x, 1 + yOff, 1, 7, C.antlerHi);
        g.rect(x - 2 * d, 3 + yOff, 3, 2, C.antler);
        g.rect(x - 3 * d, 0 + yOff, 2, 4, C.antler);
        g.rect(x + 2 * d - (d > 0 ? 1 : 0), 0 + yOff, 2, 3, C.antlerHi);
      });
      g.rect(21, 5 + yOff, 2, 2, C.red);
    } else {
      band(10, 7 + yOff, 21);
      g.rect(15, 1 + yOff, 2, 7, C.antler);
      g.rect(15, 1 + yOff, 1, 7, C.antlerHi);
      g.rect(12, 3 + yOff, 4, 2, C.antler);
      g.rect(11, 0 + yOff, 2, 4, C.antler);
      g.rect(17, 0 + yOff, 2, 3, C.antlerHi);
      g.rect(22, 2 + yOff, 2, 6, C.antlerDk);
      g.rect(24, 1 + yOff, 2, 3, C.antlerDk);
    }
  } else if (acc === 'sombrero_copa') {
    if (view === 'front' || view === 'back') {
      g.rect(14, 0 + yOff, 16, 7, C.belt);
      g.rect(15, 0 + yOff, 3, 7, C.beltHi);
      g.rect(14, 5 + yOff, 16, 2, C.red);
      g.rect(14, 5 + yOff, 16, 1, C.redHi);
      g.rect(9, 7 + yOff, 26, 2, C.belt);
      g.rect(10, 7 + yOff, 24, 1, C.beltHi);
      g.rect(26, 4 + yOff, 5, 3, C.green);
      g.rect(27, 3 + yOff, 3, 1, C.greenHi);
      g.rect(25, 5 + yOff, 2, 2, C.greenHi);
      g.rect(28, 5 + yOff, 2, 2, C.redHi);
      g.rect(30, 7 + yOff, 2, 2, C.white);
      g.set(26, 7 + yOff, C.white);
    } else {
      g.rect(11, 0 + yOff, 15, 7, C.belt);
      g.rect(12, 0 + yOff, 3, 7, C.beltHi);
      g.rect(11, 5 + yOff, 15, 2, C.red);
      g.rect(11, 5 + yOff, 15, 1, C.redHi);
      g.rect(7, 7 + yOff, 24, 2, C.belt);
      g.rect(8, 7 + yOff, 22, 1, C.beltHi);
      g.rect(20, 4 + yOff, 5, 3, C.green);
      g.rect(21, 3 + yOff, 3, 1, C.greenHi);
      g.rect(22, 5 + yOff, 2, 2, C.redHi);
      g.rect(24, 7 + yOff, 2, 2, C.white);
    }
  } else if (acc === 'aureola_luces') {
    const lamps = ['#ff5466', '#ffe248', '#3df2e6', '#4cd964', '#ff9ad5'];
    const ring = (cx: number, rx: number, ry: number, cy: number) => {
      const pts: Array<[number, number]> = [];
      for (let a = 0; a < 16; a += 1) {
        const t = (a / 16) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(t) * rx);
        const y = Math.round(cy + Math.sin(t) * ry);
        pts.push([x, y]);
        g.set(x, y, C.greenDk);
        g.set(x + 1, y, C.greenDk);
      }
      pts.forEach(([x, y], i) => {
        if (i % 2 === 0) {
          const col = lamps[(i / 2) % lamps.length];
          g.rect(x, y, 2, 2, col);
          g.set(x, y, C.white);
        }
      });
    };
    if (view === 'front' || view === 'back') ring(21, 10, 2.4, 2.4 + yOff);
    else ring(19.5, 9, 2.4, 2.4 + yOff);
    const c = view === 'right' ? 19 : 21;
    g.rect(c - 9, 4 + yOff, 1, 2, C.greenDk);
    g.rect(c + 9, 4 + yOff, 1, 2, C.greenDk);
  }
}

function applyVillagerFaceFeature(
  g: PixelGrid,
  feat: AvatarTraits['faceFeature'],
  view: 'front' | 'right' | 'back'
): void {
  if (!feat || view === 'back') return;
  if (feat === 'lentes_negros') {
    if (view === 'front') {
      [14, 24].forEach((gx) => {
        g.rect(gx, 15, 6, 1, C.ink);
        g.rect(gx, 21, 6, 1, C.ink);
        g.rect(gx, 15, 1, 7, C.ink);
        g.rect(gx + 5, 15, 1, 7, C.ink);
        g.set(gx + 1, 16, C.glassLens);
      });
      g.rect(20, 17, 4, 1, C.ink);
    } else {
      g.rect(25, 15, 6, 1, C.ink);
      g.rect(25, 21, 6, 1, C.ink);
      g.rect(25, 15, 1, 7, C.ink);
      g.rect(30, 15, 1, 7, C.ink);
      g.set(26, 16, C.glassLens);
      g.rect(20, 17, 5, 1, C.ink);
    }
  } else if (feat === 'nariz_roja') {
    if (view === 'front') {
      g.rect(20, 19, 4, 3, C.red);
      g.rect(21, 19, 2, 1, C.redHi);
      g.set(21, 19, C.white);
    } else {
      g.rect(30, 18, 3, 3, C.red);
      g.set(31, 18, C.white);
    }
  } else if (feat === 'mejillas_rosadas') {
    if (view === 'front') {
      g.rect(13, 20, 4, 3, C.blushBright);
      g.set(14, 20, C.white);
      g.rect(27, 20, 4, 3, C.blushBright);
      g.set(29, 20, C.white);
    } else {
      g.rect(22, 20, 4, 3, C.blushBright);
      g.set(23, 20, C.white);
    }
  } else if (feat === 'gafas_esqui') {
    if (view === 'front') {
      g.rect(9, 15, 26, 3, C.pants);
      g.rect(12, 13, 20, 9, C.snow);
      g.rect(13, 14, 18, 7, '#ff9a3c');
      g.rect(13, 14, 18, 3, '#ffd078');
      g.rect(14, 15, 3, 1, C.white);
      g.rect(18, 14, 1, 1, C.white);
      g.rect(21, 14, 2, 7, C.snow);
      g.rect(13, 20, 18, 1, '#c8641c');
    } else {
      g.rect(14, 15, 10, 3, C.pants);
      g.rect(23, 13, 10, 9, C.snow);
      g.rect(24, 14, 8, 7, '#ff9a3c');
      g.rect(24, 14, 8, 3, '#ffd078');
      g.rect(25, 15, 2, 1, C.white);
      g.rect(24, 20, 8, 1, '#c8641c');
    }
  } else if (feat === 'gafas_sol') {
    if (view === 'front') {
      // Dark tinted shades with sleek frame and bright diagonal glint
      g.rect(12, 15, 20, 2, C.ink);
      [13, 23].forEach((gx) => {
        g.rect(gx, 15, 8, 6, C.ink);
        g.rect(gx + 1, 16, 6, 4, '#1b1634');
        g.rect(gx + 1, 16, 2, 1, '#6c7ca8');
        g.set(gx + 2, 17, C.white);
        g.set(gx + 3, 18, '#76e4f2');
      });
      g.rect(21, 16, 2, 2, C.ink);
    } else {
      g.rect(19, 16, 6, 2, C.ink);
      g.rect(24, 15, 8, 6, C.ink);
      g.rect(25, 16, 6, 4, '#1b1634');
      g.rect(26, 16, 2, 1, '#6c7ca8');
      g.set(27, 17, C.white);
      g.set(28, 18, '#76e4f2');
    }
  }
}

// ============================================================
// 4 APPROVED SPECIAL ROLE OUTFITS (44x64 V2)
// ============================================================
function applyRoleP2Hair(g: PixelGrid, view: 'front' | 'right' | 'back', hp: HairPalette): void {
  if (view === 'front') {
    g.ellipse(21.5, 12.0, 9.8, 4.4, hp.mid);
    g.rect(11, 13, 4, 6, hp.mid);
    g.rect(29, 13, 4, 6, hp.mid);
    g.rect(14, 13, 16, 2, hp.mid);
    g.rect(14, 15, 3, 2, hp.dk);
    g.rect(19, 14, 5, 3, hp.mid);
    g.rect(20, 14, 2, 2, hp.hi);
    g.rect(26, 15, 3, 2, hp.dk);
    g.rect(9, 15, 3, 2, hp.mid);
    g.set(9, 15, hp.hi);
    g.rect(10, 18, 2, 2, hp.dk);
    g.rect(32, 15, 3, 2, hp.mid);
    g.set(34, 15, hp.hi);
    g.rect(32, 18, 2, 2, hp.dk);
  } else if (view === 'right') {
    g.ellipse(20.6, 12.0, 9.4, 4.4, hp.mid);
    g.rect(11, 13, 8, 10, hp.mid);
    g.rect(12, 20, 6, 4, hp.dk);
    g.rect(9, 16, 3, 2, hp.hi);
    g.rect(10, 19, 3, 2, hp.mid);
    g.rect(17, 13, 3, 6, hp.mid);
    g.rect(22, 13, 9, 2, hp.mid);
    g.rect(27, 15, 4, 2, hp.dk);
    g.set(29, 14, hp.hi);
  } else {
    g.ellipse(21.5, 15.5, 10.0, 7.6, hp.mid);
    g.rect(13, 20, 18, 5, hp.dk);
    g.rect(15, 12, 14, 3, hp.hi);
    g.rect(9, 16, 3, 2, hp.mid);
    g.rect(10, 19, 3, 3, hp.dk);
    g.rect(32, 16, 3, 2, hp.mid);
    g.rect(31, 19, 3, 3, hp.dk);
  }
}

function applyRoleP3Hair(g: PixelGrid, view: 'front' | 'right' | 'back', hp: HairPalette): void {
  if (view === 'front') {
    [
      [12.5, 10.5, 4.6], [21.5, 9, 5.4], [30.5, 10.5, 4.6],
      [9.5, 15, 4.2], [33.5, 15, 4.2],
      [10, 20.5, 4.0], [33, 20.5, 4.0],
      [16, 12, 3.4], [27, 12, 3.4]
    ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
    g.ellipse(10, 14, 2.2, 2.0, hp.hi);
    g.ellipse(33, 14, 2.2, 2.0, hp.hi);
    g.rect(9, 22, 5, 3, hp.dk);
    g.rect(30, 22, 5, 3, hp.dk);
    g.ellipse(16, 13.5, 2.4, 1.6, hp.mid);
    g.ellipse(21.5, 13, 2.6, 1.6, hp.mid);
    g.ellipse(27, 13.5, 2.4, 1.6, hp.mid);
  } else if (view === 'right') {
    [
      [13, 11.5, 5.0], [20, 9.5, 5.4], [27, 11, 4.0],
      [10, 16.5, 4.8], [11.5, 22, 4.5], [16, 23, 3.8]
    ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
    g.ellipse(11, 15, 2.8, 2.2, hp.hi);
    g.rect(9, 22, 8, 3, hp.dk);
    g.ellipse(26, 13, 3.0, 1.6, hp.mid);
  } else {
    [
      [13, 11, 4.8], [21.5, 9.5, 5.8], [30, 11, 4.8],
      [10, 16, 4.8], [33, 16, 4.8],
      [11, 22, 4.6], [32, 22, 4.6],
      [21.5, 18, 9.5]
    ].forEach(([px0, py0, r]) => g.ellipse(px0, py0, r, r * 0.9, hp.mid));
    g.ellipse(14, 15, 3, 2.2, hp.hi);
    g.ellipse(29, 15, 3, 2.2, hp.hi);
    g.rect(11, 23, 22, 3, hp.dk);
  }
}

function buildRoleGrid(role: Role, view: 'front' | 'right' | 'back', wave: boolean): PixelGrid {
  const g = new PixelGrid(SPRITE_W, SPRITE_H);
  const skinBase = { hi: '#ffdec2', base: '#ffcca8', sh: '#e8a080', dk: '#c67c62' };

  if (role === 'GRINCH') {
    if (view === 'front' || view === 'back') {
      const cx = 21.5;
      [13, 24].forEach((x0, idx) => {
        const flip = idx === 1;
        g.rect(x0 + 1, 47, 5, 5, C.grinch);
        g.rect(x0 + (flip ? 5 : 1), 47, 1, 5, C.grinchSh);
        if (view === 'front') g.rect(x0 + (flip ? 2 : 3), 47, 2, 5, C.grinchHi);
        g.rect(x0, 52, 7, 2, C.snow);
        g.rect(x0, 53, 7, 1, C.snowSh);
        g.rect(x0, 54, 7, 5, C.bootMid);
        g.rect(x0 + 1, 54, 2, 5, C.bootHi);
        g.rect(x0 + 5, 54, 2, 5, C.bootDk);
        if (view === 'front') {
          const toeX = flip ? x0 : x0 - 1;
          g.rect(toeX, 58, 8, 3, C.bootMid);
          g.rect(toeX + 1, 58, 3, 2, C.bootHi);
          g.rect(toeX, 60, 8, 2, C.bootDk);
        } else {
          g.rect(x0, 60, 7, 2, C.bootDk);
        }
      });
      [-1, 1].forEach((side) => {
        const lift = wave && side > 0 ? -3 : 0;
        const sx = side < 0 ? 10 : 29;
        for (let r = 0; r < 12; r += 1) {
          const shift = Math.floor(r / 4) * side;
          g.rect(sx + shift, 30 + r + lift, 5, 1, C.red);
          g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, C.redSh);
          g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, C.redHi);
        }
        const cxArm = side < 0 ? 8 : 31;
        g.rect(cxArm, 41 + lift, 5, 2, C.snow);
        g.rect(cxArm, 42 + lift, 5, 1, C.snowSh);
        const hx = side < 0 ? 8 : 32;
        g.rect(hx, 43 + lift, 4, 3, C.grinch);
        g.rect(hx, 45 + lift, 4, 1, C.grinchSh);
      });
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const halfW = Math.round(7.5 + t * 4.5);
        const x0 = Math.round(cx - halfW);
        const w = halfW * 2 + 1;
        g.rect(x0, y, w, 1, C.red);
        g.rect(x0, y, 2, 1, C.redSh);
        g.rect(x0 + w - 2, y, 2, 1, C.redSh);
        g.rect(x0 + 3, y, 2, 1, C.redHi);
        g.rect(x0 + w - 5, y, 2, 1, C.redHi);
      }
      g.rect(10, 45, 24, 3, C.snow);
      g.rect(10, 47, 24, 1, C.snowSh);
      g.rect(12, 39, 20, 3, C.belt);
      g.rect(12, 39, 20, 1, C.beltHi);
      if (view === 'front') {
        g.rect(19, 38, 6, 5, C.gold);
        g.rect(19, 38, 6, 1, C.goldHi);
        g.rect(20, 39, 4, 3, C.belt);
        g.rect(20, 29, 4, 9, C.snow);
        g.rect(23, 29, 1, 9, C.snowSh);
      }
      // 1A: Scruffy green fur neck ruff peeking over stolen Santa collar
      g.rect(13, 26, 18, 4, C.snow);
      g.rect(13, 29, 18, 1, C.snowSh);
      g.rect(15, 25, 14, 3, C.grinch);
      g.set(16, 27, C.grinchHi);
      g.set(21, 28, C.grinchSh);
      g.set(26, 27, C.grinchHi);

      g.ellipse(21.5, 19.5, 8.8, 8.2, C.grinch);
      g.ellipse(21.5, 18.2, 7.6, 6.4, C.grinchHi);
      g.ellipse(21.5, 19.6, 7.4, 6.2, C.grinch);
      g.rect(12, 20, 2, 3, C.grinchSh);
      g.rect(30, 20, 2, 3, C.grinchSh);
      g.rect(11, 21, 2, 1, C.grinch);
      g.rect(31, 21, 2, 1, C.grinch);
      g.rect(15, 26, 14, 1, C.grinchSh);
      if (view === 'front') {
        // 1A: Sharper arched mischievous brows + contrast smirk
        g.rect(15, 15, 3, 1, C.grinchDk);
        g.rect(17, 16, 3, 1, C.ink);
        g.rect(26, 15, 3, 1, C.grinchDk);
        g.rect(24, 16, 3, 1, C.ink);
        g.rect(16, 18, 3, 4, C.eyeDk);
        g.rect(16, 18, 2, 2, C.grinchEye);
        g.set(17, 19, C.eyeDk);
        g.rect(25, 18, 3, 4, C.eyeDk);
        g.rect(26, 18, 2, 2, C.grinchEye);
        g.set(26, 19, C.eyeDk);
        g.rect(18, 24, 8, 1, C.ink);
        g.set(17, 23, C.grinchDk);
        g.set(26, 23, C.ink);
        g.set(27, 22, C.grinchDk);
        g.set(25, 23, C.white);
      } else {
        g.rect(14, 16, 16, 9, C.grinchSh);
        g.rect(16, 16, 12, 7, C.grinch);
      }
      applyRoleP2Hair(g, view, HAIR_GRINCH);
      g.rect(11, 11, 22, 4, C.snow);
      g.rect(11, 14, 22, 1, C.snowSh);
      // 1A: Wild green fur tufts poking out below the hat rim (readable in both front & back)
      g.rect(9, 14, 3, 3, HAIR_GRINCH.mid);
      g.set(9, 14, HAIR_GRINCH.hi);
      g.rect(32, 14, 3, 3, HAIR_GRINCH.mid);
      g.set(34, 14, HAIR_GRINCH.hi);
      if (view === 'back') {
        g.rect(13, 15, 4, 3, HAIR_GRINCH.hi);
        g.rect(20, 15, 5, 4, HAIR_GRINCH.mid);
        g.rect(27, 15, 4, 3, HAIR_GRINCH.hi);
      }
      for (let y = 5; y <= 10; y += 1) {
        const t = (y - 5) / 5;
        const hw = Math.round(4 + t * 6.5);
        const cxH = Math.round(21.5 + (1 - t) * 4);
        g.rect(cxH - hw, y, hw * 2, 1, C.red);
        g.rect(cxH - hw + 1, y, 2, 1, C.redHi);
        g.rect(cxH + hw - 2, y, 2, 1, C.redSh);
      }
      g.rect(29, 7, 5, 4, C.red);
      g.rect(31, 9, 4, 4, C.redSh);
      g.ellipse(34, 13, 2.6, 2.6, C.snow);
      g.set(33, 12, C.white);
    } else {
      g.rect(17, 47, 5, 5, C.grinchSh);
      g.rect(16, 52, 6, 2, C.snowSh);
      g.rect(16, 54, 7, 6, C.bootDk);
      g.rect(16, 59, 9, 3, C.bootDk);
      g.rect(21, 47, 5, 5, C.grinch);
      g.rect(22, 47, 2, 5, C.grinchHi);
      g.rect(20, 52, 7, 2, C.snow);
      g.rect(20, 54, 7, 5, C.bootMid);
      g.rect(21, 54, 2, 5, C.bootHi);
      g.rect(20, 58, 10, 3, C.bootMid);
      g.rect(21, 58, 4, 2, C.bootHi);
      g.rect(20, 60, 10, 2, C.bootDk);
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const xL = Math.round(14 - t * 2);
        const xR = Math.round(28 + t * 2);
        g.rect(xL, y, xR - xL + 1, 1, C.red);
        g.rect(xL, y, 2, 1, C.redSh);
        g.rect(xR - 1, y, 2, 1, C.redHi);
      }
      g.rect(12, 45, 19, 3, C.snow);
      g.rect(12, 47, 19, 1, C.snowSh);
      g.rect(13, 39, 17, 3, C.belt);
      g.rect(26, 38, 4, 5, C.gold);
      g.rect(15, 26, 14, 4, C.snow);
      g.rect(17, 25, 10, 3, C.grinch);
      g.set(22, 27, C.grinchHi);
      g.rect(18, 30, 6, 11, C.redHi);
      g.rect(18, 30, 2, 11, C.redSh);
      g.rect(18, 41, 6, 2, C.snow);
      g.rect(19, 43, 5, 3, C.grinch);
      g.ellipse(22.5, 19.5, 7.6, 8.0, C.grinch);
      g.ellipse(23.2, 18.4, 6.2, 6.2, C.grinchHi);
      g.ellipse(22.6, 19.6, 6.0, 6.0, C.grinch);
      g.rect(14, 20, 2, 3, C.grinchSh);
      g.rect(29, 20, 2, 2, C.grinch);
      g.rect(24, 15, 3, 1, C.grinchDk);
      g.rect(26, 16, 3, 1, C.ink);
      g.rect(25, 18, 3, 4, C.eyeDk);
      g.rect(26, 18, 2, 2, C.grinchEye);
      g.set(27, 19, C.eyeDk);
      g.rect(25, 24, 4, 1, C.ink);
      g.set(24, 23, C.grinchDk);
      g.set(28, 23, C.white);
      applyRoleP2Hair(g, 'right', HAIR_GRINCH);
      g.rect(13, 11, 18, 4, C.snow);
      g.rect(13, 14, 18, 1, C.snowSh);
      // 1A: Green tufts poking out front & nape in profile
      g.rect(11, 14, 3, 3, HAIR_GRINCH.mid);
      g.set(11, 14, HAIR_GRINCH.hi);
      g.rect(29, 14, 3, 2, HAIR_GRINCH.hi);
      for (let y = 5; y <= 10; y += 1) {
        const t = (y - 5) / 5;
        const xL = Math.round(14 + (1 - t) * 2);
        const xR = Math.round(29 - (1 - t) * 5);
        g.rect(xL, y, xR - xL + 1, 1, C.red);
        g.rect(xR - 1, y, 2, 1, C.redHi);
      }
      g.rect(10, 7, 5, 5, C.redSh);
      g.ellipse(10, 13, 2.5, 2.5, C.snow);
      g.set(9, 12, C.white);
    }
  } else if (role === 'SANTA') {
    if (view === 'front' || view === 'back') {
      const cx = 21.5;
      [13, 24].forEach((x0, idx) => {
        const flip = idx === 1;
        g.rect(x0 + 1, 47, 5, 5, C.red);
        g.rect(x0 + (flip ? 5 : 1), 47, 1, 5, C.redSh);
        g.rect(x0, 52, 7, 2, C.snow);
        g.rect(x0, 53, 7, 1, C.snowSh);
        g.rect(x0, 54, 7, 5, C.bootMid);
        g.rect(x0 + 1, 54, 2, 5, C.bootHi);
        g.rect(x0 + 5, 54, 2, 5, C.bootDk);
        if (view === 'front') {
          const toeX = flip ? x0 : x0 - 1;
          g.rect(toeX, 58, 8, 3, C.bootMid);
          g.rect(toeX + 1, 58, 3, 2, C.bootHi);
          g.rect(toeX, 60, 8, 2, C.bootDk);
        } else {
          g.rect(x0, 60, 7, 2, C.bootDk);
        }
      });
      [-1, 1].forEach((side) => {
        const lift = wave && side > 0 ? -3 : 0;
        const sx = side < 0 ? 10 : 29;
        for (let r = 0; r < 12; r += 1) {
          const shift = Math.floor(r / 4) * side;
          g.rect(sx + shift, 30 + r + lift, 5, 1, C.red);
          g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, C.redSh);
          g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, C.redHi);
        }
        const cxArm = side < 0 ? 8 : 31;
        g.rect(cxArm, 41 + lift, 5, 2, C.snow);
        g.rect(cxArm, 42 + lift, 5, 1, C.snowSh);
        const hx = side < 0 ? 8 : 32;
        g.rect(hx, 43 + lift, 4, 3, skinBase.base);
        g.rect(hx, 45 + lift, 4, 1, skinBase.sh);
      });
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const halfW = Math.round(8.0 + t * 4.5);
        const x0 = Math.round(cx - halfW);
        const w = halfW * 2 + 1;
        g.rect(x0, y, w, 1, C.red);
        g.rect(x0, y, 2, 1, C.redSh);
        g.rect(x0 + w - 2, y, 2, 1, C.redSh);
        g.rect(x0 + 3, y, 2, 1, C.redHi);
        g.rect(x0 + w - 5, y, 2, 1, C.redHi);
      }
      g.rect(9, 45, 26, 3, C.snow);
      g.rect(9, 47, 26, 1, C.snowSh);
      g.rect(11, 39, 22, 3, C.belt);
      g.rect(11, 39, 22, 1, C.beltHi);
      if (view === 'front') {
        g.rect(18, 38, 8, 5, C.gold);
        g.rect(18, 38, 8, 1, C.goldHi);
        g.set(19, 38, C.white); // 1C: specular glint on Santa buckle
        g.rect(20, 39, 4, 3, C.belt);
        g.rect(20, 29, 4, 9, C.snow);
        g.rect(23, 29, 1, 9, C.snowSh);
      }
      g.rect(13, 26, 18, 4, C.snow);
      g.rect(13, 29, 18, 1, C.snowSh);

      g.ellipse(21.5, 19.5, 8.6, 8.0, skinBase.base);
      g.ellipse(21.5, 18.2, 7.6, 6.4, skinBase.hi);
      g.ellipse(21.5, 19.6, 7.4, 6.2, skinBase.base);
      if (view === 'front') {
        applyRoleP3Hair(g, 'front', HAIR_PALETTES.blanco);
        g.rect(15, 15, 4, 1, C.snow);
        g.rect(25, 15, 4, 1, C.snow);
        g.rect(16, 17, 3, 4, C.eyeDk);
        g.set(16, 17, C.white);
        g.set(18, 20, C.eyeIris);
        g.rect(25, 17, 3, 4, C.eyeDk);
        g.set(25, 17, C.white);
        g.set(27, 20, C.eyeIris);
        g.rect(13, 21, 3, 2, C.blush);
        g.rect(28, 21, 3, 2, C.blush);
        // 1C: Sculpted 2-lobe mustache + deeper lower beard separation
        g.ellipse(21.5, 28, 7.2, 5.5, C.snow);
        g.rect(14, 23, 16, 5, C.snow);
        g.rect(15, 30, 14, 3, C.snowSh);
        g.rect(17, 32, 10, 2, C.snowDk);
        g.rect(15, 23, 6, 2, C.white);
        g.rect(23, 23, 6, 2, C.white);
        g.rect(16, 25, 4, 1, C.snowSh);
        g.rect(24, 25, 4, 1, C.snowSh);
        g.rect(20, 25, 4, 1, C.mouthPk);
      } else {
        applyRoleP3Hair(g, 'back', HAIR_PALETTES.blanco);
      }
      g.rect(11, 10, 22, 4, C.snow);
      g.rect(11, 13, 22, 1, C.snowSh);
      for (let y = 4; y <= 9; y += 1) {
        const t = (y - 4) / 5;
        const hw = Math.round(4.5 + t * 6.0);
        const cxH = Math.round(21.5 + (1 - t) * 3.5);
        g.rect(cxH - hw, y, hw * 2, 1, C.red);
        g.rect(cxH - hw + 1, y, 2, 1, C.redHi);
        g.rect(cxH + hw - 2, y, 2, 1, C.redSh);
      }
      g.rect(29, 6, 5, 4, C.red);
      g.rect(31, 8, 4, 4, C.redSh);
      g.ellipse(34, 12, 2.8, 2.8, C.snow);
      g.set(33, 11, C.white);
    } else {
      g.rect(17, 47, 5, 5, C.redSh);
      g.rect(16, 52, 6, 2, C.snowSh);
      g.rect(16, 54, 7, 6, C.bootDk);
      g.rect(16, 59, 9, 3, C.bootDk);
      g.rect(21, 47, 5, 5, C.red);
      g.rect(20, 52, 7, 2, C.snow);
      g.rect(20, 54, 7, 5, C.bootMid);
      g.rect(21, 54, 2, 5, C.bootHi);
      g.rect(20, 58, 10, 3, C.bootMid);
      g.rect(21, 58, 4, 2, C.bootHi);
      g.rect(20, 60, 10, 2, C.bootDk);
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const xL = Math.round(14 - t * 2);
        const xR = Math.round(29 + t * 2);
        g.rect(xL, y, xR - xL + 1, 1, C.red);
        g.rect(xL, y, 2, 1, C.redSh);
        g.rect(xR - 1, y, 2, 1, C.redHi);
      }
      g.rect(12, 45, 20, 3, C.snow);
      g.rect(12, 47, 20, 1, C.snowSh);
      g.rect(13, 39, 18, 3, C.belt);
      g.rect(27, 38, 4, 5, C.gold);
      g.set(28, 38, C.white);
      g.rect(15, 26, 14, 4, C.snow);
      g.rect(18, 30, 6, 11, C.redHi);
      g.rect(18, 30, 2, 11, C.redSh);
      g.rect(18, 41, 6, 2, C.snow);
      g.rect(19, 43, 5, 3, skinBase.base);
      g.ellipse(22.5, 19.5, 7.6, 8.0, skinBase.base);
      g.ellipse(23.2, 18.4, 6.2, 6.2, skinBase.hi);
      g.ellipse(22.6, 19.6, 6.0, 6.0, skinBase.base);
      applyRoleP3Hair(g, 'right', HAIR_PALETTES.blanco);
      g.rect(29, 20, 2, 2, skinBase.base);
      g.rect(25, 15, 4, 1, C.snow);
      g.rect(26, 17, 3, 4, C.eyeDk);
      g.set(26, 17, C.white);
      g.rect(24, 21, 3, 2, C.blush);
      g.rect(23, 23, 8, 9, C.snow);
      g.rect(25, 31, 6, 3, C.snowDk);
      g.rect(26, 23, 6, 2, C.white);
      g.rect(27, 25, 5, 1, C.snowSh);
      g.rect(13, 10, 18, 4, C.snow);
      g.rect(13, 13, 18, 1, C.snowSh);
      for (let y = 4; y <= 9; y += 1) {
        const t = (y - 4) / 5;
        const xL = Math.round(14 + (1 - t) * 2);
        const xR = Math.round(29 - (1 - t) * 5);
        g.rect(xL, y, xR - xL + 1, 1, C.red);
        g.rect(xR - 1, y, 2, 1, C.redHi);
      }
      g.rect(10, 6, 5, 5, C.redSh);
      g.ellipse(10, 12, 2.6, 2.6, C.snow);
      g.set(9, 11, C.white);
    }
  } else if (role === 'DUENDE') {
    if (view === 'front' || view === 'back') {
      const cx = 21.5;
      [13, 24].forEach((x0, idx) => {
        const flip = idx === 1;
        for (let y = 47; y < 53; y += 1) {
          g.rect(x0 + 1, y, 5, 1, y % 2 === 0 ? C.snow : C.red);
        }
        g.rect(x0, 52, 7, 2, C.red);
        g.rect(x0 + 1, 52, 2, 2, C.redHi);
        g.rect(x0, 54, 7, 5, C.elf);
        g.rect(x0 + 1, 54, 2, 5, C.elfHi);
        g.rect(x0 + 5, 54, 2, 5, C.elfSh);
        if (view === 'front') {
          const toeX = flip ? x0 : x0 - 2;
          g.rect(toeX, 58, 9, 3, C.elf);
          g.rect(toeX + 1, 58, 3, 2, C.elfHi);
          g.rect(toeX, 60, 9, 2, C.elfDk);
          const bellX = flip ? toeX + 7 : toeX;
          g.rect(bellX, 56, 2, 2, C.gold);
          g.set(bellX, 56, C.goldHi);
          g.set(bellX + 1, 57, C.goldDk); // 1B: bell depth shadow
        } else {
          g.rect(x0, 60, 7, 2, C.elfDk);
        }
      });
      [-1, 1].forEach((side) => {
        const lift = wave && side > 0 ? -3 : 0;
        const sx = side < 0 ? 10 : 29;
        for (let r = 0; r < 12; r += 1) {
          const shift = Math.floor(r / 4) * side;
          g.rect(sx + shift, 30 + r + lift, 5, 1, C.elf);
          g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, C.elfSh);
          g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, C.elfHi);
        }
        const cxArm = side < 0 ? 8 : 31;
        g.rect(cxArm, 41 + lift, 5, 2, C.red);
        g.rect(cxArm, 42 + lift, 5, 1, C.redSh);
        const hx = side < 0 ? 8 : 32;
        g.rect(hx, 43 + lift, 4, 3, skinBase.base);
        g.rect(hx, 45 + lift, 4, 1, skinBase.sh);
      });
      for (let y = 27; y <= 46; y += 1) {
        const t = (y - 27) / 19;
        const halfW = Math.round(7.5 + t * 4.5);
        const x0 = Math.round(cx - halfW);
        const w = halfW * 2 + 1;
        g.rect(x0, y, w, 1, C.elf);
        g.rect(x0, y, 2, 1, C.elfSh);
        g.rect(x0 + w - 2, y, 2, 1, C.elfSh);
        g.rect(x0 + 3, y, 2, 1, C.elfHi);
        g.rect(x0 + w - 5, y, 2, 1, C.elfHi);
      }
      for (let x = 10; x <= 32; x += 4) {
        g.rect(x, 45, 3, 2, C.red);
        g.set(x + 1, 47, C.gold);
      }
      g.rect(12, 39, 20, 3, C.belt);
      if (view === 'front') {
        g.rect(19, 38, 6, 5, C.gold);
        g.rect(19, 38, 6, 1, C.goldHi);
        g.rect(20, 39, 4, 3, C.belt);
        g.rect(21, 33, 2, 2, C.gold);
        g.rect(21, 36, 2, 2, C.gold);
      }
      g.rect(12, 27, 20, 3, C.red);
      for (let x = 13; x <= 29; x += 4) {
        g.rect(x, 30, 3, 2, C.red);
        g.set(x, 32, C.redDk); // 1B: scalloped collar contrast edge
        g.set(x + 1, 31, C.goldHi);
      }

      g.ellipse(21.5, 19.5, 8.6, 8.0, skinBase.base);
      g.ellipse(21.5, 18.2, 7.6, 6.4, skinBase.hi);
      g.ellipse(21.5, 19.6, 7.4, 6.2, skinBase.base);
      g.rect(15, 26, 14, 1, skinBase.sh);
      if (view === 'front') {
        g.rect(16, 17, 3, 4, C.eyeDk);
        g.set(16, 17, C.white);
        g.set(18, 20, C.eyeIris);
        g.rect(25, 17, 3, 4, C.eyeDk);
        g.set(25, 17, C.white);
        g.set(27, 20, C.eyeIris);
        g.rect(13, 21, 3, 2, C.blush);
        g.rect(28, 21, 3, 2, C.blush);
        g.rect(19, 23, 6, 1, C.mouthDk);
        g.rect(20, 24, 4, 1, C.mouthPk);
        applyRoleP2Hair(g, 'front', HAIR_PALETTES.rojizo);
      } else {
        applyRoleP2Hair(g, 'back', HAIR_PALETTES.rojizo);
      }
      // Pointy elf ears drawn cleanly over side hair
      g.rect(9, 18, 4, 3, skinBase.base);
      g.rect(8, 17, 3, 2, skinBase.hi);
      g.rect(10, 20, 3, 1, skinBase.sh);
      g.rect(31, 18, 4, 3, skinBase.base);
      g.rect(33, 17, 3, 2, skinBase.hi);
      g.rect(31, 20, 3, 1, skinBase.sh);

      g.rect(11, 11, 22, 4, C.red);
      for (let x = 12; x <= 30; x += 4) g.rect(x, 14, 2, 2, C.red);
      for (let y = 3; y <= 10; y += 1) {
        const t = (y - 3) / 7;
        const hw = Math.round(2.5 + t * 8.0);
        const cxH = Math.round(21.5 + (1 - t) * 5.0);
        g.rect(cxH - hw, y, hw * 2, 1, C.elf);
        g.rect(cxH - hw + 1, y, 2, 1, C.elfHi);
        g.rect(cxH + hw - 2, y, 2, 1, C.elfSh);
      }
      g.ellipse(30, 5, 2.2, 2.2, C.gold);
      g.set(29, 4, C.goldHi);
      g.set(31, 6, C.goldDk); // 1B: hat bell shading
    } else {
      for (let y = 47; y < 53; y += 1) {
        g.rect(17, y, 5, 1, y % 2 === 0 ? C.snowSh : C.redSh);
        g.rect(21, y, 5, 1, y % 2 === 0 ? C.snow : C.red);
      }
      g.rect(16, 52, 6, 2, C.redSh);
      g.rect(16, 54, 7, 6, C.elfDk);
      g.rect(16, 59, 9, 3, C.elfDk);
      g.rect(20, 52, 7, 2, C.red);
      g.rect(20, 54, 7, 5, C.elf);
      g.rect(21, 54, 2, 5, C.elfHi);
      g.rect(20, 58, 11, 3, C.elf);
      g.rect(21, 58, 4, 2, C.elfHi);
      g.rect(20, 60, 11, 2, C.elfDk);
      g.rect(30, 56, 2, 2, C.gold);
      g.set(30, 56, C.goldHi);
      g.set(31, 57, C.goldDk);
      for (let y = 27; y <= 46; y += 1) {
        const t = (y - 27) / 19;
        const xL = Math.round(14 - t * 2);
        const xR = Math.round(28 + t * 2);
        g.rect(xL, y, xR - xL + 1, 1, C.elf);
        g.rect(xL, y, 2, 1, C.elfSh);
        g.rect(xR - 1, y, 2, 1, C.elfHi);
      }
      g.rect(12, 45, 19, 2, C.red);
      g.rect(13, 39, 17, 3, C.belt);
      g.rect(26, 38, 4, 5, C.gold);
      g.rect(14, 27, 16, 4, C.red);
      g.rect(18, 30, 6, 11, C.elfHi);
      g.rect(18, 30, 2, 11, C.elfSh);
      g.rect(18, 41, 6, 2, C.red);
      g.rect(19, 43, 5, 3, skinBase.base);
      g.ellipse(22.5, 19.5, 7.6, 8.0, skinBase.base);
      g.ellipse(23.2, 18.4, 6.2, 6.2, skinBase.hi);
      g.ellipse(22.6, 19.6, 6.0, 6.0, skinBase.base);
      applyRoleP2Hair(g, 'right', HAIR_PALETTES.rojizo);
      g.rect(16, 19, 5, 3, skinBase.base);
      g.rect(14, 18, 4, 2, skinBase.hi);
      g.rect(29, 20, 2, 2, skinBase.base);
      g.rect(26, 17, 3, 4, C.eyeDk);
      g.set(26, 17, C.white);
      g.rect(24, 21, 3, 2, C.blush);
      g.rect(26, 24, 4, 1, C.mouthDk);
      g.rect(13, 11, 18, 4, C.red);
      for (let y = 3; y <= 10; y += 1) {
        const t = (y - 3) / 7;
        const xL = Math.round(11 + t * 3);
        const xR = Math.round(18 + t * 12);
        g.rect(xL, y, xR - xL + 1, 1, C.elf);
        g.rect(xR - 1, y, 2, 1, C.elfHi);
      }
      g.ellipse(10, 5, 2.2, 2.2, C.gold);
      g.set(9, 4, C.goldHi);
      g.set(11, 6, C.goldDk);
    }
  } else if (role === 'ELFO_OSCURO') {
    // ELFO OSCURO: Grinch's dark violet secuaz (distinct from teal Duende & green Grinch)
    const dHi = '#9c66e8';
    const dMid = '#6b2fb3';
    const dSh = '#441a7a';
    const dDk = '#260d47';
    const trim = '#1e1330';
    const trimHi = '#3a2858';
    const skinD = { hi: '#ebdcf0', base: '#d6c4dc', sh: '#a692b0' };
    const darkHair: HairPalette = { top: '#6d5499', hi: '#4c386e', mid: '#2a1c42', dk: '#160d26' };

    if (view === 'front' || view === 'back') {
      const cx = 21.5;
      [13, 24].forEach((x0, idx) => {
        const flip = idx === 1;
        for (let y = 47; y < 53; y += 1) {
          g.rect(x0 + 1, y, 5, 1, y % 2 === 0 ? trimHi : dMid);
        }
        g.rect(x0, 52, 7, 2, trim);
        g.rect(x0, 54, 7, 5, dMid);
        g.rect(x0 + 1, 54, 2, 5, dHi);
        g.rect(x0 + 5, 54, 2, 5, dSh);
        if (view === 'front') {
          const toeX = flip ? x0 : x0 - 2;
          g.rect(toeX, 58, 9, 3, dMid);
          g.rect(toeX + 1, 58, 3, 2, dHi);
          g.rect(toeX, 60, 9, 2, dDk);
          const bellX = flip ? toeX + 7 : toeX;
          g.rect(bellX, 56, 2, 2, C.gold);
        } else {
          g.rect(x0, 60, 7, 2, dDk);
        }
      });
      [-1, 1].forEach((side) => {
        const lift = wave && side > 0 ? -3 : 0;
        const sx = side < 0 ? 10 : 29;
        for (let r = 0; r < 12; r += 1) {
          const shift = Math.floor(r / 4) * side;
          g.rect(sx + shift, 30 + r + lift, 5, 1, dMid);
          g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, dSh);
          g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, dHi);
        }
        const cxArm = side < 0 ? 8 : 31;
        g.rect(cxArm, 41 + lift, 5, 2, trim);
        const hx = side < 0 ? 8 : 32;
        g.rect(hx, 43 + lift, 4, 3, skinD.base);
        g.rect(hx, 45 + lift, 4, 1, skinD.sh);
      });
      for (let y = 27; y <= 46; y += 1) {
        const t = (y - 27) / 19;
        const halfW = Math.round(7.5 + t * 4.5);
        const x0 = Math.round(cx - halfW);
        const w = halfW * 2 + 1;
        g.rect(x0, y, w, 1, dMid);
        g.rect(x0, y, 2, 1, dSh);
        g.rect(x0 + w - 2, y, 2, 1, dSh);
        g.rect(x0 + 3, y, 2, 1, dHi);
        g.rect(x0 + w - 5, y, 2, 1, dHi);
      }
      for (let x = 10; x <= 32; x += 4) {
        g.rect(x, 45, 3, 2, trim);
        g.set(x + 1, 47, '#b87cff');
      }
      g.rect(12, 39, 20, 3, trim);
      if (view === 'front') {
        g.rect(19, 38, 6, 5, C.gold);
        g.rect(20, 39, 4, 3, dDk);
      }
      g.rect(12, 27, 20, 3, trim);
      for (let x = 13; x <= 29; x += 4) {
        g.rect(x, 30, 3, 2, trimHi);
        g.set(x + 1, 31, '#b87cff');
      }

      g.ellipse(21.5, 19.5, 8.6, 8.0, skinD.base);
      g.ellipse(21.5, 18.2, 7.6, 6.4, skinD.hi);
      g.ellipse(21.5, 19.6, 7.4, 6.2, skinD.base);
      g.rect(15, 26, 14, 1, skinD.sh);
      if (view === 'front') {
        // Dark domino mask + glowing golden eyes
        g.rect(14, 16, 16, 5, trim);
        g.rect(16, 17, 3, 3, C.grinchEye);
        g.set(17, 18, trim);
        g.rect(25, 17, 3, 3, C.grinchEye);
        g.set(26, 18, trim);
        // Mischievous smirk
        g.rect(18, 23, 8, 1, dDk);
        g.set(26, 22, dDk);
        applyRoleP2Hair(g, 'front', darkHair);
      } else {
        applyRoleP2Hair(g, 'back', darkHair);
      }
      // Pointy elf ears
      g.rect(9, 18, 4, 3, skinD.base);
      g.rect(8, 17, 3, 2, skinD.hi);
      g.rect(10, 20, 3, 1, skinD.sh);
      g.rect(31, 18, 4, 3, skinD.base);
      g.rect(33, 17, 3, 2, skinD.hi);
      g.rect(31, 20, 3, 1, skinD.sh);

      // Dark pointed elf hat
      g.rect(11, 11, 22, 4, trim);
      for (let x = 12; x <= 30; x += 4) g.rect(x, 14, 2, 2, trimHi);
      for (let y = 3; y <= 10; y += 1) {
        const t = (y - 3) / 7;
        const hw = Math.round(2.5 + t * 8.0);
        const cxH = Math.round(21.5 + (1 - t) * 5.0);
        g.rect(cxH - hw, y, hw * 2, 1, dMid);
        g.rect(cxH - hw + 1, y, 2, 1, dHi);
        g.rect(cxH + hw - 2, y, 2, 1, dSh);
      }
      g.ellipse(30, 5, 2.2, 2.2, '#b87cff');
    } else {
      for (let y = 47; y < 53; y += 1) {
        g.rect(17, y, 5, 1, y % 2 === 0 ? trim : dSh);
        g.rect(21, y, 5, 1, y % 2 === 0 ? trimHi : dMid);
      }
      g.rect(16, 52, 6, 2, trim);
      g.rect(16, 54, 7, 6, dDk);
      g.rect(16, 59, 9, 3, dDk);
      g.rect(20, 52, 7, 2, trimHi);
      g.rect(20, 54, 7, 5, dMid);
      g.rect(21, 54, 2, 5, dHi);
      g.rect(20, 58, 11, 3, dMid);
      g.rect(20, 60, 11, 2, dDk);
      for (let y = 27; y <= 46; y += 1) {
        const t = (y - 27) / 19;
        const xL = Math.round(14 - t * 2);
        const xR = Math.round(28 + t * 2);
        g.rect(xL, y, xR - xL + 1, 1, dMid);
        g.rect(xL, y, 2, 1, dSh);
        g.rect(xR - 1, y, 2, 1, dHi);
      }
      g.rect(12, 45, 19, 2, trim);
      g.rect(13, 39, 17, 3, trim);
      g.rect(26, 38, 4, 5, C.gold);
      g.rect(14, 27, 16, 4, trim);
      g.rect(18, 30, 6, 11, dHi);
      g.rect(18, 30, 2, 11, dSh);
      g.rect(18, 41, 6, 2, trim);
      g.rect(19, 43, 5, 3, skinD.base);
      g.ellipse(22.5, 19.5, 7.6, 8.0, skinD.base);
      g.ellipse(23.2, 18.4, 6.2, 6.2, skinD.hi);
      g.ellipse(22.6, 19.6, 6.0, 6.0, skinD.base);
      applyRoleP2Hair(g, 'right', darkHair);
      g.rect(16, 19, 5, 3, skinD.base);
      g.rect(14, 18, 4, 2, skinD.hi);
      g.rect(24, 16, 6, 5, trim);
      g.rect(26, 17, 3, 3, C.grinchEye);
      g.rect(26, 23, 4, 1, dDk);
      g.rect(13, 11, 18, 4, trim);
      for (let y = 3; y <= 10; y += 1) {
        const t = (y - 3) / 7;
        const xL = Math.round(11 + t * 3);
        const xR = Math.round(18 + t * 12);
        g.rect(xL, y, xR - xL + 1, 1, dMid);
        g.rect(xR - 1, y, 2, 1, dHi);
      }
      g.ellipse(10, 5, 2.2, 2.2, '#b87cff');
    }
  } else {
    // RENO
    if (view === 'front' || view === 'back') {
      const cx = 21.5;
      [13, 24].forEach((x0, idx) => {
        const flip = idx === 1;
        g.rect(x0 + 1, 47, 5, 5, C.deer);
        g.rect(x0 + (flip ? 5 : 1), 47, 1, 5, C.deerSh);
        g.rect(x0, 52, 7, 2, C.cream);
        g.rect(x0, 54, 7, 5, C.deerDk);
        g.rect(x0 + 1, 54, 2, 5, C.deerSh);
        if (view === 'front') {
          const toeX = flip ? x0 : x0 - 1;
          g.rect(toeX, 58, 8, 3, C.deerDk);
          g.rect(toeX + 1, 58, 3, 2, C.deerSh);
          g.rect(toeX, 60, 8, 2, C.bootDk);
        } else {
          g.rect(x0, 60, 7, 2, C.bootDk);
        }
      });
      [-1, 1].forEach((side) => {
        const lift = wave && side > 0 ? -3 : 0;
        const sx = side < 0 ? 10 : 29;
        for (let r = 0; r < 12; r += 1) {
          const shift = Math.floor(r / 4) * side;
          g.rect(sx + shift, 30 + r + lift, 5, 1, C.deer);
          g.set(sx + shift + (side < 0 ? 0 : 4), 30 + r + lift, C.deerSh);
          g.set(sx + shift + (side < 0 ? 1 : 2), 30 + r + lift, C.deerHi);
        }
        const cxArm = side < 0 ? 8 : 31;
        g.rect(cxArm, 41 + lift, 5, 2, C.cream);
        g.rect(cxArm, 42 + lift, 5, 1, C.creamSh);
        const hx = side < 0 ? 8 : 32;
        g.rect(hx, 43 + lift, 4, 3, C.deerDk);
      });
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const halfW = Math.round(7.5 + t * 4.5);
        const x0 = Math.round(cx - halfW);
        const w = halfW * 2 + 1;
        g.rect(x0, y, w, 1, C.deer);
        g.rect(x0, y, 2, 1, C.deerSh);
        g.rect(x0 + w - 2, y, 2, 1, C.deerSh);
        g.rect(x0 + 3, y, 2, 1, C.deerHi);
        g.rect(x0 + w - 5, y, 2, 1, C.deerHi);
      }
      if (view === 'front') {
        g.ellipse(21.5, 38.5, 5.2, 7.2, C.cream);
        g.ellipse(21.5, 37.5, 4.0, 5.5, C.creamHi);
      } else {
        g.ellipse(21.5, 45, 3.2, 2.6, C.cream);
        g.set(21, 44, C.creamHi);
      }
      g.rect(12, 27, 20, 4, C.red);
      g.rect(12, 27, 20, 1, C.redHi);
      if (view === 'front') {
        [15, 21, 27].forEach((bx) => {
          g.rect(bx, 30, 3, 3, C.gold);
          g.set(bx, 30, C.goldHi);
        });
      } else {
        g.rect(20, 30, 3, 2, C.gold);
      }
      g.rect(8, 15, 5, 3, C.deer);
      g.rect(9, 16, 3, 1, C.cream);
      g.rect(31, 15, 5, 3, C.deer);
      g.rect(32, 16, 3, 1, C.cream);
      g.ellipse(21.5, 19.5, 8.6, 8.0, C.deer);
      g.ellipse(21.5, 18.2, 7.4, 6.4, C.deerHi);
      g.ellipse(21.5, 19.6, 7.2, 6.0, C.deer);
      g.rect(15, 26, 14, 1, C.deerSh);
      // Reno P2 Corto Despeinado short hair (same spiky style as Duende, dark chestnut, with top crown tufts between antlers)
      applyRoleP2Hair(g, view, HAIR_PALETTES.castano_oscuro);
      g.rect(17, 7, 10, 5, HAIR_PALETTES.castano_oscuro.mid);
      g.rect(18, 6, 4, 2, HAIR_PALETTES.castano_oscuro.hi);
      g.rect(20, 5, 2, 1, HAIR_PALETTES.castano_oscuro.top);
      g.rect(23, 6, 3, 2, HAIR_PALETTES.castano_oscuro.hi);
      g.set(25, 5, HAIR_PALETTES.castano_oscuro.top);
      if (view === 'front') {
        g.ellipse(21.5, 23.2, 5.2, 3.4, C.cream);
        g.rect(16, 17, 3, 4, C.eyeDk);
        g.set(16, 17, C.white);
        g.rect(25, 17, 3, 4, C.eyeDk);
        g.set(25, 17, C.white);
        g.rect(13, 21, 3, 2, C.blush);
        g.rect(28, 21, 3, 2, C.blush);
        // 1D: Soft rosy glow around Rudolph nose
        g.set(19, 21, C.blushSoft);
        g.set(24, 21, C.blushSoft);
        g.rect(20, 20, 4, 3, C.red);
        g.rect(20, 20, 2, 1, C.redHi);
        g.set(21, 20, C.white);
        g.rect(19, 24, 6, 1, C.deerDk);
      }
      // Re-draw antlers cleanly above P2 hair with 1D fork depth shading
      g.rect(15, 8, 2, 5, C.antler);
      g.rect(13, 5, 2, 4, C.antler);
      g.rect(11, 3, 2, 3, C.antlerHi);
      g.rect(15, 4, 2, 3, C.antlerHi);
      g.rect(17, 7, 2, 2, C.antlerDk);
      g.set(14, 6, C.antlerDk);
      g.set(16, 9, C.antlerDk);
      g.rect(27, 8, 2, 5, C.antler);
      g.rect(29, 5, 2, 4, C.antler);
      g.rect(31, 3, 2, 3, C.antlerHi);
      g.rect(27, 4, 2, 3, C.antlerHi);
      g.rect(25, 7, 2, 2, C.antlerDk);
      g.set(29, 6, C.antlerDk);
      g.set(27, 9, C.antlerDk);
    } else {
      g.rect(17, 47, 5, 5, C.deerSh);
      g.rect(16, 52, 6, 2, C.creamSh);
      g.rect(16, 54, 7, 6, C.bootDk);
      g.rect(16, 59, 9, 3, C.bootDk);
      g.rect(21, 47, 5, 5, C.deer);
      g.rect(20, 52, 7, 2, C.cream);
      g.rect(20, 54, 7, 5, C.deerDk);
      g.rect(21, 54, 2, 5, C.deerSh);
      g.rect(20, 58, 10, 3, C.deerDk);
      g.rect(21, 58, 4, 2, C.deerSh);
      g.rect(20, 60, 10, 2, C.bootDk);
      g.ellipse(12, 44, 2.8, 2.4, C.cream);
      g.set(11, 43, C.creamHi);
      for (let y = 27; y <= 47; y += 1) {
        const t = (y - 27) / 20;
        const xL = Math.round(14 - t * 2);
        const xR = Math.round(28 + t * 2);
        g.rect(xL, y, xR - xL + 1, 1, C.deer);
        g.rect(xL, y, 2, 1, C.deerSh);
        g.rect(xR - 1, y, 2, 1, C.deerHi);
      }
      g.rect(26, 32, 4, 13, C.cream);
      g.rect(14, 27, 16, 4, C.red);
      g.rect(26, 30, 3, 3, C.gold);
      g.set(26, 30, C.goldHi);
      g.set(28, 32, C.goldDk);
      g.rect(18, 30, 6, 11, C.deerHi);
      g.rect(18, 30, 2, 11, C.deerSh);
      g.rect(18, 41, 6, 2, C.cream);
      g.rect(19, 43, 5, 3, C.deerDk);
      g.ellipse(22.5, 19.5, 7.6, 8.0, C.deer);
      g.ellipse(23.2, 18.4, 6.2, 6.2, C.deerHi);
      g.ellipse(22.6, 19.6, 6.0, 6.0, C.deer);
      applyRoleP2Hair(g, 'right', HAIR_PALETTES.castano_oscuro);
      g.rect(14, 15, 5, 3, C.deerSh);
      g.rect(15, 16, 3, 1, C.cream);
      g.rect(26, 21, 5, 5, C.cream);
      g.set(29, 23, C.blushSoft);
      g.rect(29, 20, 4, 3, C.red);
      g.set(30, 20, C.white);
      g.rect(25, 17, 3, 4, C.eyeDk);
      g.set(25, 17, C.white);
      g.rect(23, 21, 3, 2, C.blush);
      g.rect(21, 7, 2, 6, C.antler);
      g.set(22, 9, C.antlerDk);
      g.rect(19, 4, 2, 4, C.antler);
      g.set(20, 6, C.antlerDk);
      g.rect(17, 2, 2, 3, C.antlerHi);
      g.rect(23, 4, 2, 4, C.antlerHi);
      g.rect(25, 3, 2, 2, C.antlerHi);
    }
  }

  g.outlineSelective(C.ink);
  return g;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

export function getCharacterSprite2D(
  traits: AvatarTraits,
  options: {
    alive: boolean;
    roleOverlay: Role | null;
    frame: 0 | 1 | 2;
    facing?: SpriteFacing;
  }
): HTMLCanvasElement {
  const facing: SpriteFacing = options.facing || 'front';
  const key = options.roleOverlay
    ? `ROLE|${options.roleOverlay}|${options.alive}|${options.frame}|${facing}`
    : `V2|${JSON.stringify(traits)}|${options.alive}|${options.frame}|${facing}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const baseView: 'front' | 'right' | 'back' = facing === 'left' ? 'right' : facing;
  const wave = options.frame === 2 && options.alive;
  const bobY = options.frame === 1 && options.alive ? -1 : 0;

  let grid: PixelGrid;
  if (options.roleOverlay) {
    grid = buildRoleGrid(options.roleOverlay, baseView, wave);
  } else {
    grid = new PixelGrid(SPRITE_W, SPRITE_H);
    const skin = getSkinRamp(traits.skinTone || '#f1c7a5', options.alive);
    const hp = HAIR_PALETTES[traits.hairColor || 'castano_oscuro'] || HAIR_PALETTES.castano_oscuro;
    drawVillagerBody(grid, baseView, traits, skin, wave);
    drawVillagerHead(grid, baseView, skin, false);
    applyVillagerHair(grid, traits.hairStyle, baseView, hp, skin);
    applyVillagerFaceFeature(grid, traits.faceFeature, baseView);
    applyVillagerHeadAccessory(grid, traits.headAccessory, baseView, false);
    grid.outlineSelective(C.ink);
  }

  if (facing === 'left') {
    grid = grid.mirrorHorizontal();
  }

  const canvas = grid.toCanvas(bobY, options.alive);
  spriteCache.set(key, canvas);
  return canvas;
}

// ============================================================
// EXISTING 2D NIGHT VILLAGE BACKDROP (preserved intact)
// ============================================================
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

export function drawNightVillageBackdrop2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  isNight: boolean,
  spotlightX: number,
  horizonY: number
): void {
  const skyTop = isNight ? '#070317' : '#0c0524';
  const skyMid = isNight ? '#110733' : '#180b45';
  const skyLow = isNight ? '#1c0e4f' : '#261466';

  const band1 = Math.floor(horizonY * 0.42);
  const band2 = Math.floor(horizonY * 0.74);
  px(ctx, 0, 0, w, band1, skyTop);
  px(ctx, 0, band1, w, band2 - band1, skyMid);
  px(ctx, 0, band2, w, horizonY - band2 + 4, skyLow);

  for (let i = 0; i < 42; i += 1) {
    const sx = ((i * 73 + 19) % Math.max(10, w - 4)) + 2;
    const sy = ((i * 29 + 7) % Math.max(10, band2 - 6)) + 3;
    const twinkle = Math.floor(timeSec * 2 + i) % 5 === 0;
    px(ctx, sx, sy, 1, 1, twinkle ? '#3df2e6' : i % 4 === 0 ? '#f7c948' : '#e6f6ff');
  }

  const moonX = Math.floor(w * 0.12);
  const moonY = Math.max(14, Math.floor(horizonY * 0.2));
  px(ctx, moonX, moonY, 12, 12, '#f7c948');
  px(ctx, moonX + 3, moonY - 1, 11, 11, skyTop);

  const buildingStep = 34;
  for (let bx = -8; bx < w + buildingStep; bx += buildingStep) {
    const seed = Math.abs(Math.floor(bx / buildingStep));
    const bh = 28 + ((seed * 17) % 38);
    const bw = 24 + ((seed * 7) % 14);
    const by = horizonY - bh - 12;
    px(ctx, bx, by, bw, bh + 16, '#231059');
    px(ctx, bx, by, bw, 2, '#3a1d85');
    for (let wy = by + 5; wy < horizonY - 14; wy += 6) {
      for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
        if ((wx + wy + seed) % 3 !== 0) {
          const winCol = (wx + seed) % 4 === 0 ? '#3df2e6' : '#f7c948';
          px(ctx, wx, wy, 3, 2, winCol);
        }
      }
    }
  }

  const cabinPositions = [
    Math.floor(w * 0.08),
    Math.floor(w * 0.28),
    Math.floor(w * 0.68),
    Math.floor(w * 0.87)
  ];
  cabinPositions.forEach((cx, idx) => {
    const cw = 46;
    const ch = 36;
    const cy = horizonY - ch - 4;
    const wallCol = idx % 2 === 0 ? '#381e6e' : '#4a265c';
    const wallDark = '#211047';

    px(ctx, cx + cw - 11, cy - 12, 6, 12, '#2a185c');
    const smokeOff = Math.floor(timeSec * 6 + idx * 3) % 12;
    px(ctx, cx + cw - 9, cy - 15 - smokeOff, 3, 3, '#8db2e6');
    px(ctx, cx + cw - 7, cy - 20 - ((smokeOff + 5) % 12), 2, 2, '#6c3fd1');

    px(ctx, cx, cy, cw, ch, wallCol);
    px(ctx, cx, cy, cw, 2, wallDark);
    px(ctx, cx, cy, 2, ch, wallDark);

    for (let r = 0; r < 10; r += 1) {
      px(ctx, cx - 4 + r * 2, cy - r, cw + 8 - r * 4, 2, r < 3 ? '#e6f6ff' : '#a8d1f7');
    }

    const drawWin = (wx: number) => {
      px(ctx, wx - 1, cy + 9, 10, 12, '#070314');
      px(ctx, wx, cy + 10, 8, 10, '#f7c948');
      px(ctx, wx + 1, cy + 11, 6, 7, '#fff5b8');
      px(ctx, wx + 3, cy + 10, 2, 10, '#2a185c');
      px(ctx, wx, cy + 14, 8, 2, '#2a185c');
      px(ctx, wx - 1, cy + 20, 10, 2, '#e6f6ff');
    };
    drawWin(cx + 5);
    drawWin(cx + cw - 14);

    px(ctx, cx + 19, cy + 18, 9, 18, '#190e3d');
    px(ctx, cx + 20, cy + 19, 7, 16, '#7a4024');
    px(ctx, cx + 22, cy + 22, 3, 3, '#4cd964');
    px(ctx, cx + 23, cy + 24, 1, 1, '#e83b4a');
  });

  const pinePositions = [
    Math.floor(w * 0.02),
    Math.floor(w * 0.21),
    Math.floor(w * 0.41),
    Math.floor(w * 0.59),
    Math.floor(w * 0.8),
    Math.floor(w * 0.96)
  ];
  pinePositions.forEach((tx) => {
    const base = horizonY - 4;
    px(ctx, tx - 2, base - 6, 4, 6, '#5c3118');
    [
      { y: base - 14, w: 18 },
      { y: base - 21, w: 14 },
      { y: base - 27, w: 10 },
      { y: base - 32, w: 6 }
    ].forEach((tier) => {
      px(ctx, tx - tier.w / 2, tier.y, tier.w, 8, '#164d47');
      px(ctx, tx - tier.w / 2 + 2, tier.y + 1, tier.w - 4, 6, '#247566');
      px(ctx, tx - tier.w / 2 + 1, tier.y, tier.w - 2, 2, '#e6f6ff');
    });
  });

  const treeX = Math.floor(w * 0.5);
  const treeBase = horizonY - 2;
  px(ctx, treeX - 4, treeBase - 9, 8, 9, '#6e3a20');
  [
    { y: treeBase - 21, w: 34, h: 13 },
    { y: treeBase - 32, w: 26, h: 12 },
    { y: treeBase - 42, w: 18, h: 11 },
    { y: treeBase - 50, w: 10, h: 9 }
  ].forEach((t) => {
    px(ctx, treeX - t.w / 2, t.y, t.w, t.h, '#145440');
    px(ctx, treeX - t.w / 2 + 2, t.y + 2, t.w - 4, t.h - 3, '#227d5b');
    px(ctx, treeX - t.w / 2 + 2, t.y, t.w - 4, 2, '#e6f6ff');
  });
  px(ctx, treeX - 2, treeBase - 56, 4, 6, '#f7c948');
  px(ctx, treeX - 4, treeBase - 54, 8, 2, '#f7c948');
  px(ctx, treeX - 1, treeBase - 54, 2, 2, '#ffffff');
  const blink = Math.floor(timeSec * 2) % 2;
  const ornaments: Array<[number, number, string]> = [
    [-10, -15, '#e83b4a'],
    [0, -17, '#f7c948'],
    [9, -15, '#3df2e6'],
    [-7, -27, '#4cd964'],
    [6, -26, '#e83b4a'],
    [-3, -37, '#f7c948'],
    [4, -36, '#3df2e6']
  ];
  ornaments.forEach(([ox, oy, col], i) => {
    px(ctx, treeX + ox, treeBase + oy, 2, 2, (i + blink) % 3 === 0 ? '#ffffff' : col);
  });
  px(ctx, treeX - 15, treeBase - 7, 8, 7, '#e83b4a');
  px(ctx, treeX - 12, treeBase - 7, 2, 7, '#f7c948');
  px(ctx, treeX + 7, treeBase - 8, 9, 8, '#2ec4b6');
  px(ctx, treeX + 11, treeBase - 8, 2, 8, '#e83b4a');

  const railTop = horizonY - 14;
  px(ctx, 0, railTop, w, 3, '#6c3fd1');
  px(ctx, 0, railTop + 2, w, 1, '#311a66');
  px(ctx, 0, horizonY - 3, w, 3, '#4c2b96');
  for (let rx = 6; rx < w; rx += 10) {
    px(ctx, rx, railTop + 3, 2, 11, '#4c2b96');
    px(ctx, rx + 2, railTop + 3, 1, 11, '#211047');
  }
  for (let rx = 0; rx < w; rx += 22) {
    px(ctx, rx + 2, railTop - 1, 12, 2, '#e6f6ff');
  }

  const lampXs = [Math.floor(w * 0.14), Math.floor(w * 0.5), Math.floor(w * 0.86)];
  lampXs.forEach((lx, idx) => {
    const lampBase = horizonY + 1;
    const lampTop = horizonY - 62;
    const glowCol = idx === 1 ? '#f7c948' : '#3df2e6';
    const glowCore = idx === 1 ? '#fff7c2' : '#c9fffa';

    px(ctx, lx - 3, lampBase - 3, 6, 4, '#2a185c');
    px(ctx, lx - 1, lampTop + 8, 3, lampBase - lampTop - 10, '#3a2278');
    px(ctx, lx, lampTop + 8, 1, lampBase - lampTop - 10, '#6c3fd1');

    px(ctx, lx - 5, lampTop, 11, 2, '#190e3d');
    px(ctx, lx - 4, lampTop + 2, 9, 7, glowCol);
    px(ctx, lx - 2, lampTop + 3, 5, 5, glowCore);
    px(ctx, lx - 5, lampTop + 9, 11, 2, '#190e3d');
    px(ctx, lx - 3, lampTop - 2, 7, 2, '#e6f6ff');
  });

  const floorH = h - horizonY;
  px(ctx, 0, horizonY, w, floorH, isNight ? '#1e0f47' : '#2a1661');
  px(ctx, 0, horizonY, w, 3, '#6c3fd1');

  for (let row = 0; row < 12; row += 1) {
    const gy = horizonY + Math.floor(row * row * 1.45 + row * 4);
    if (gy >= h) break;
    px(ctx, 0, gy, w, 1, '#140933');
    px(ctx, 0, gy + 1, w, 1, '#3d2285');
  }
  const tileCols = 14;
  for (let c = -2; c <= tileCols + 2; c += 1) {
    const topX = Math.floor((c / tileCols) * w);
    const botX = Math.floor(w / 2 + (topX - w / 2) * 1.65);
    const steps = Math.max(1, floorH);
    for (let s = 0; s < steps; s += 2) {
      const lx = Math.floor(topX + ((botX - topX) * s) / steps);
      px(ctx, lx, horizonY + s, 1, 2, '#170b3b');
    }
  }

  for (let sx = 4; sx < w; sx += 38) {
    px(ctx, sx, horizonY + 3, 18, 3, '#c8e4fc');
    px(ctx, sx + 3, horizonY + 2, 12, 2, '#e6f6ff');
  }

  ctx.save();
  const beamWTop = 18;
  const beamWBot = 62;
  const beamTopY = 0;
  const beamBotY = horizonY + 46;
  const slices = 22;
  for (let s = 0; s < slices; s += 1) {
    const t0 = s / slices;
    const t1 = (s + 1) / slices;
    const y0 = Math.floor(beamTopY + (beamBotY - beamTopY) * t0);
    const y1 = Math.ceil(beamTopY + (beamBotY - beamTopY) * t1);
    const halfW = Math.floor((beamWTop + (beamWBot - beamWTop) * t0) / 2);
    ctx.fillStyle = isNight ? 'rgba(61, 242, 230, 0.075)' : 'rgba(247, 201, 72, 0.085)';
    ctx.fillRect(Math.floor(spotlightX - halfW), y0, halfW * 2, y1 - y0);
  }
  ctx.fillStyle = isNight ? 'rgba(61, 242, 230, 0.16)' : 'rgba(247, 201, 72, 0.16)';
  ctx.fillRect(Math.floor(spotlightX - 28), horizonY + 32, 56, 14);
  ctx.restore();
}
