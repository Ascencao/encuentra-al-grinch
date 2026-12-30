import { SpriteFacing } from './pixelArt2D';

/**
 * Pure 2D (2px x 2px, ZERO rotation) 3/4-Perspective Snowy North Pole Plaza Engine:
 * - True 3/4 perspective horizontal OVAL cobblestone plaza & central tree oval medallion (ry/rx ≈ 0.36)
 * - 4 endless cross cobblestone paths (2 left, 2 right) extending past screen edges
 * - Large dead-center snow-dusted Christmas tree (106x154 logical px) with twinkling baubles & golden star
 * - 3D isometric/3/4 cube & rectangular gift boxes with cast shadows, overhanging lids, ribbons & varied angles
 * - Dense perimeter forest of multi-size snow-laden evergreen trees (same style as central tree, WITHOUT lights) & bushes
 * - 4 Victorian wrought-iron double & single lampposts framing the plaza entrances
 * - Up to 20 players in 1 or 2 concentric ovals around the tree, standing upright inside the snow courtyard
 */

class SmallGrid {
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
      for (let dx = 0; dx < w; dx += 1) this.set(x + dx, y + dy, col);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, col: string): void {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y += 1) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x += 1) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, col);
      }
    }
  }
  outline(col: string): void {
    const copy = [...this.data];
    const has = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && copy[y * this.w + x] !== null;
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (has(x, y)) continue;
        if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) {
          this.set(x, y, col);
        }
      }
    }
  }
  toCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const col = this.get(x, y);
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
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

export function fillPixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string
): void {
  ctx.fillStyle = col;
  const yStart = Math.floor(cy - ry);
  const yEnd = Math.ceil(cy + ry);
  for (let y = yStart; y <= yEnd; y += 1) {
    const ny = (y - cy) / Math.max(0.5, ry);
    if (ny * ny > 1) continue;
    const span = Math.sqrt(Math.max(0, 1 - ny * ny)) * rx;
    const x0 = Math.round(cx - span);
    const x1 = Math.round(cx + span);
    if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
  }
}

function fillDitherEllipse(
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
      const d = nx * nx + ny * ny;
      if (d <= 0.5 || (d <= 1 && (x + y) % 2 === 0)) ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawCobbleStone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  isBorder: boolean,
  isNight: boolean
): void {
  const darkRim = '#0e071a';
  const shadow = isNight
    ? isBorder
      ? '#202848'
      : '#2b345c'
    : isBorder
    ? '#383e5c'
    : '#4a5272';
  const body = isNight
    ? isBorder
      ? '#343e66'
      : '#475280'
    : isBorder
    ? '#525a7c'
    : '#7e88a8';
  const hi = isNight
    ? isBorder
      ? '#4b5888'
      : '#6474a8'
    : isBorder
    ? '#6c7698'
    : '#aebad6';

  fillPixelEllipse(ctx, cx, cy, rx + 1, ry + 0.9, darkRim);
  fillPixelEllipse(ctx, cx, cy, rx, ry, shadow);
  fillPixelEllipse(ctx, cx, cy - 0.4, Math.max(1.2, rx - 0.6), Math.max(0.9, ry - 0.55), body);
  if (rx >= 2.5) {
    fillPixelEllipse(
      ctx,
      cx - rx * 0.16,
      cy - ry * 0.32,
      Math.max(1.0, rx * 0.52),
      Math.max(0.7, ry * 0.32),
      hi
    );
  }
}

// ============================================================
// HELPER: NATURAL LAYERED SNOW BLANKETS ON EVERGREEN BRANCHES
// ============================================================
function paintTierSnowCap(
  sp: SmallGrid,
  cx: number,
  topY: number,
  botY: number,
  topW: number,
  botW: number,
  seed: number,
  heaviness: 'light' | 'medium' | 'heavy'
): void {
  // Draw organic scalloped snowdrifts draping over the upper/outer surfaces of each branch tier
  const snowDepthBase = (heaviness === 'heavy' ? 4 : heaviness === 'medium' ? 3 : 2) + 1;
  const maxY = Math.min(botY - 2, topY + snowDepthBase + 4);

  for (let x = cx - botW + 1; x <= cx + botW - 1; x += 1) {
    const distFromCenter = Math.abs(x - cx);
    const fracX = distFromCenter / Math.max(1, botW);
    // Find the top-most foliage pixel at this column within this tier
    let firstY = -1;
    for (let y = topY; y <= maxY; y += 1) {
      if (sp.get(x, y) !== null) {
        firstY = y;
        break;
      }
    }
    if (firstY < 0) continue;

    // Organic wave so snow clings naturally to bough ridges and outer tips, with breaks showing dark pine needles
    const wave =
      Math.sin((x - cx) * 0.48 + seed * 1.9) * 1.4 +
      Math.cos((x - cx) * 0.92 - seed * 0.7) * 0.9;
    const outerBoost = fracX > 0.42 ? 1.15 : 0.2;
    const thickness = Math.round(snowDepthBase + outerBoost + wave - (heaviness === 'light' ? 0.6 : 0));

    if (thickness <= 0) continue;
    const clampedThick = Math.min(thickness, Math.max(1, botY - firstY - 2));

    for (let dy = 0; dy < clampedThick; dy += 1) {
      const py = firstY + dy;
      if (sp.get(x, py) === null) continue;
      if (dy === 0) {
        sp.set(x, py, x <= cx + 2 ? '#ffffff' : '#ecf8ff');
      } else if (dy < clampedThick - 1) {
        sp.set(x, py, x <= cx + 4 ? '#ecf8ff' : '#d2e8fc');
      } else {
        // Cool ice-blue shaded underside where snow meets evergreen needles
        sp.set(x, py, '#9ec0ea');
      }
    }
  }

  // Snow clumps resting on the outer edges of the tier
  [-1, 1].forEach((side) => {
    const ex = cx + side * (botW - 1 - (seed % 2));
    for (let ddx = 0; ddx < 4; ddx += 1) {
      for (let ddy = 0; ddy < 3; ddy += 1) {
        if (ddy === 2 && ddx > 1) continue;
        const x = ex - side * ddx;
        const y = botY - 4 + ddy;
        if (sp.get(x, y) === null) continue;
        sp.set(x, y, ddy === 0 ? '#ffffff' : ddy === 1 ? '#ecf8ff' : '#9ec0ea');
      }
    }
  });
  // Snow tufts along the lower lip of the tier
  for (let x = cx - botW + 3 + (seed % 3); x <= cx + botW - 3; x += 5) {
    if (sp.get(x, botY - 1) === null) continue;
    sp.set(x, botY - 1, '#ecf8ff');
    sp.set(x + 1, botY - 1, '#ffffff');
    sp.set(x, botY - 2, '#ffffff');
  }
}

// ============================================================
// 1. LARGE CENTRAL SNOW-DUSTED CHRISTMAS TREE (106x154, 2 blink frames)
// ============================================================
const centralTreeCache: Partial<Record<0 | 1, HTMLCanvasElement>> = {};
export function getLargeChristmasTreeCanvas(blink: 0 | 1): HTMLCanvasElement {
  if (centralTreeCache[blink]) return centralTreeCache[blink]!;
  const sp = new SmallGrid(106, 154);
  const cx = 53;

  // Textured warm wooden trunk (foot sits at y = 149)
  sp.rect(cx - 7, 129, 14, 20, '#7c4426');
  sp.rect(cx - 7, 129, 4, 20, '#a4663a');
  sp.rect(cx + 3, 129, 4, 20, '#522818');
  sp.rect(cx - 7, 129, 14, 3, '#341812');
  sp.rect(cx - 3, 136, 2, 4, '#a4663a');
  sp.rect(cx + 1, 140, 2, 4, '#341812');
  sp.rect(cx - 1, 133, 2, 3, '#522818');

  // 8 lush tapered evergreen foliage tiers
  const tiers = [
    { topY: 112, botY: 131, topW: 27, botW: 45, clusters: 7 },
    { topY: 97, botY: 116, topW: 23, botW: 40, clusters: 6 },
    { topY: 83, botY: 101, topW: 19, botW: 35, clusters: 6 },
    { topY: 70, botY: 87, topW: 15, botW: 30, clusters: 5 },
    { topY: 57, botY: 74, topW: 12, botW: 25, clusters: 5 },
    { topY: 45, botY: 61, topW: 8, botW: 20, clusters: 4 },
    { topY: 34, botY: 49, topW: 5, botW: 15, clusters: 3 },
    { topY: 24, botY: 38, topW: 1, botW: 10, clusters: 2 }
  ];

  tiers.forEach((t, ti) => {
    for (let y = t.topY; y <= t.botY; y += 1) {
      const f = (y - t.topY) / Math.max(1, t.botY - t.topY);
      const hw = Math.round(t.topW + f * (t.botW - t.topW));
      const flare = y >= t.botY - 2 ? 1 : 0;
      sp.rect(cx - hw - flare, y, (hw + flare) * 2 + 1, 1, '#124e34');
      sp.rect(cx - hw, y, Math.max(1, Math.round(hw * 1.48)), 1, '#207c44');
      if (y === t.botY) sp.rect(cx - hw, y, hw * 2 + 1, 1, '#0c2e26');
    }

    const span = t.botW * 1.54;
    for (let k = 0; k < t.clusters; k += 1) {
      const frac = t.clusters === 1 ? 0.5 : k / (t.clusters - 1);
      const kx = Math.round(cx - span / 2 + frac * span);
      const ky = Math.round((t.topY + t.botY) / 2 + (k % 2 === 0 ? 1 : -1));
      const rx = Math.max(3.4, Math.round(7.2 - ti * 0.5));
      const ry = Math.max(3.0, Math.round(5.4 - ti * 0.34));
      sp.ellipse(kx, ky + 1, rx, ry, '#124e34');
      sp.ellipse(kx, ky, rx - 0.5, ry - 0.4, frac < 0.7 ? '#3aae56' : '#207c44');
      if (frac < 0.65) {
        sp.ellipse(kx - 1, ky - 1, Math.max(1.8, rx * 0.55), Math.max(1.4, ry * 0.5), '#68d65c');
      }
    }

    for (let x = cx - t.botW + 2; x <= cx + t.botW - 2; x += 5) {
      sp.rect(x, t.botY, 3, 2, x < cx + 6 ? '#207c44' : '#124e34');
      sp.set(x + 1, t.botY + 2, '#0c2e26');
    }

    // Crisp winter snow resting on the upper surface & bough shoulders of each tier
    paintTierSnowCap(sp, cx, t.topY, t.botY, t.topW, t.botW, ti + 1, 'heavy');
  });

  // Glossy twinkling festive baubles placed on top of evergreen & snow
  const baubles: Array<[number, number, string, string]> = [
    [-31, 124, '#e0223a', '#ff606c'], [-17, 125, '#f7ba34', '#fffcce'], [-3, 123, '#3df2e6', '#ffffff'], [12, 125, '#e0223a', '#ff606c'], [27, 123, '#f7ba34', '#fffcce'],
    [-26, 109, '#f7ba34', '#fffcce'], [-11, 110, '#e0223a', '#ff606c'], [5, 108, '#f7ba34', '#fffcce'], [20, 110, '#3df2e6', '#ffffff'], [31, 108, '#e0223a', '#ff606c'],
    [-21, 95, '#e0223a', '#ff606c'], [-7, 96, '#3df2e6', '#ffffff'], [9, 94, '#e0223a', '#ff606c'], [22, 95, '#f7ba34', '#fffcce'],
    [-16, 81, '#f7ba34', '#fffcce'], [-2, 82, '#e0223a', '#ff606c'], [13, 80, '#f7ba34', '#fffcce'],
    [-12, 68, '#3df2e6', '#ffffff'], [2, 67, '#f7ba34', '#fffcce'], [12, 69, '#e0223a', '#ff606c'],
    [-8, 55, '#e0223a', '#ff606c'], [6, 56, '#f7ba34', '#fffcce'],
    [-4, 44, '#f7ba34', '#fffcce'], [5, 45, '#e0223a', '#ff606c'],
    [0, 33, '#f7ba34', '#fffcce']
  ];
  baubles.forEach(([ox, oy, cBase, cHi], i) => {
    const bx = cx + ox;
    const isFlash = (i + blink) % 4 === 0;
    sp.rect(bx - 1, oy - 1, 4, 4, '#0c2e26');
    sp.rect(bx - 1, oy - 1, 3, 3, isFlash ? '#fff5b0' : cBase);
    sp.set(bx - 1, oy - 1, cHi);
    sp.set(bx, oy - 1, '#ffffff');
  });

  // Grand 5-Point Golden Pixel Star at apex
  const sy = 15;
  sp.rect(cx - 2, sy - 9, 5, 18, '#f7ba34');
  sp.rect(cx - 8, sy - 2, 17, 4, '#f7ba34');
  sp.rect(cx - 5, sy - 5, 11, 10, '#f7ba34');
  sp.rect(cx - 7, sy + 2, 4, 5, '#c07416');
  sp.rect(cx + 4, sy + 2, 4, 5, '#c07416');
  sp.rect(cx - 4, sy - 4, 8, 8, '#ffe06a');
  sp.rect(cx - 1, sy - 7, 3, 10, '#fffcce');
  sp.rect(cx - 5, sy - 1, 11, 2, '#fffcce');
  sp.rect(cx - 1, sy - 1, 3, 3, blink === 0 ? '#ffffff' : '#fffcce');

  sp.outline('#0e071a');
  const canvas = sp.toCanvas();
  centralTreeCache[blink] = canvas;
  return canvas;
}

// ============================================================
// 2. MULTI-SIZE ROUNDED WINTER LEAFY TREES (4 SIZES x 4 MUTED GREEN TONES)
//    Only the central Christmas tree is a pine; perimeter trees are leafy & snow-capped!
// ============================================================
export type FillerTreeSize = 'xs' | 'sm' | 'md' | 'lg';
export type LeafTone = 0 | 1 | 2 | 3;
const roundTreeCache = new Map<string, HTMLCanvasElement>();

export function getRoundedWinterTreeCanvas(
  size: FillerTreeSize,
  tone: LeafTone
): HTMLCanvasElement {
  const key = `${size}|${tone}`;
  const cached = roundTreeCache.get(key);
  if (cached) return cached;

  const scaleMap: Record<FillerTreeSize, { w: number; h: number; s: number }> = {
    xs: { w: 36, h: 50, s: 0.58 },
    sm: { w: 48, h: 66, s: 0.78 },
    md: { w: 60, h: 82, s: 1.0 },
    lg: { w: 74, h: 100, s: 1.22 }
  };
  const { w, h, s } = scaleMap[size];
  const sp = new SmallGrid(w, h);
  const cx = Math.floor(w / 2);

  // Sturdy flared-root wooden trunk (scaled cleanly per tree size)
  const trW = Math.max(4, Math.round(10 * s));
  const trTop = Math.round(52 * s);
  const trH = Math.round(22 * s);
  const halfT = Math.floor(trW / 2);
  sp.rect(cx - halfT, trTop, trW, trH, '#7c4c34');
  sp.rect(cx - halfT, trTop, Math.max(1, Math.round(3 * s)), trH, '#a87252');
  sp.rect(cx + halfT - Math.max(1, Math.round(3 * s)), trTop, Math.max(1, Math.round(3 * s)), trH, '#522e1e');
  const rootY = Math.round(70 * s);
  const rootHalf = Math.round(9 * s);
  sp.rect(cx - rootHalf, rootY, rootHalf * 2, Math.max(3, Math.round(5 * s)), '#7c4c34');
  sp.rect(cx - Math.round(11 * s), rootY + Math.max(2, Math.round(3 * s)), Math.round(6 * s), Math.max(2, Math.round(4 * s)), '#a87252');
  sp.rect(cx + Math.round(5 * s), rootY + Math.max(2, Math.round(3 * s)), Math.round(6 * s), Math.max(2, Math.round(4 * s)), '#522e1e');

  // 4 distinct muted winter green tonalities (so the vibrant emerald central Christmas tree pops!)
  const palettes: Record<LeafTone, { dk: string; mid: string; br: string; hi: string }> = {
    0: { dk: '#1e3a3c', mid: '#325d5a', br: '#508578', hi: '#7cb09a' }, // cool winter teal-sage
    1: { dk: '#243c32', mid: '#3d634a', br: '#608c62', hi: '#8ab47c' }, // muted olive-sage
    2: { dk: '#183644', mid: '#285666', br: '#427b86', hi: '#6ba4aa' }, // frosted blue-spruce leaf
    3: { dk: '#2a3e2e', mid: '#486642', br: '#709058', hi: '#9ab678' }  // warm moss-meadow winter green
  };
  const pal = palettes[tone];

  // Vary canopy silhouette slightly by tone (rounded oak vs tall cypress-leaf vs wide maple)
  const rxMul = tone === 1 ? 1.08 : tone === 2 ? 0.90 : 1.0;
  const lobes: Array<[number, number, number, number]> = [
    [cx - 13 * s * rxMul, 47 * s, 11 * s * rxMul, 9 * s],
    [cx + 13 * s * rxMul, 47 * s, 11 * s * rxMul, 9 * s],
    [cx, 48 * s, 13 * s * rxMul, 10 * s],
    [cx - 15 * s * rxMul, 36 * s, 11 * s * rxMul, 9 * s],
    [cx + 14 * s * rxMul, 36 * s, 11 * s * rxMul, 9 * s],
    [cx, 35 * s, 14 * s * rxMul, 11 * s],
    [cx - 10 * s * rxMul, 24 * s, 10 * s * rxMul, 8 * s],
    [cx + 9 * s * rxMul, 25 * s, 10 * s * rxMul, 8 * s],
    [cx, 20 * s, 11 * s * rxMul, 9 * s],
    [cx, 12 * s, 8 * s * rxMul, 6 * s]
  ];
  lobes.forEach(([lx, ly, rx, ry]) => sp.ellipse(lx, ly + 2 * s, rx, ry, pal.dk));
  lobes.forEach(([lx, ly, rx, ry]) => sp.ellipse(lx, ly, Math.max(2, rx - 1), Math.max(2, ry - 1), pal.mid));
  lobes.slice(3).forEach(([lx, ly, rx, ry]) => sp.ellipse(lx - 2 * s, ly - 1 * s, Math.max(2, rx * 0.65), Math.max(2, ry * 0.62), pal.br));
  lobes.slice(5).forEach(([lx, ly, rx, ry]) => sp.ellipse(lx - 3 * s, ly - 2 * s, Math.max(1.5, rx * 0.42), Math.max(1.5, ry * 0.4), pal.hi));

  // Fluffy snow resting on top & upper shoulder lobes
  sp.ellipse(cx, 10 * s, 8.5 * s * rxMul, 4.0 * s, '#ffffff');
  sp.ellipse(cx - 10 * s * rxMul, 20 * s, 8.0 * s * rxMul, 3.6 * s, '#ecf8ff');
  sp.ellipse(cx + 9 * s * rxMul, 21 * s, 7.6 * s * rxMul, 3.4 * s, '#d4e8fc');
  sp.ellipse(cx - 15 * s * rxMul, 31 * s, 7.5 * s * rxMul, 3.0 * s, '#ecf8ff');
  sp.ellipse(cx + 14 * s * rxMul, 32 * s, 6.8 * s * rxMul, 2.8 * s, '#d4e8fc');
  sp.rect(cx - Math.round(8 * s * rxMul), Math.round(13 * s), Math.round(16 * s * rxMul), Math.max(1, Math.round(2 * s)), '#b0cef0');

  // Soft winter slate-blue selout so perimeter trees separate cleanly from playable characters
  sp.outline('#1b2d47');
  const canvas = sp.toCanvas();
  roundTreeCache.set(key, canvas);
  return canvas;
}

// ============================================================
// 2C. FLYING WINTER BIRDS (Animated 2-frame wing flap during daytime)
// ============================================================
const birdCache = new Map<string, HTMLCanvasElement>();
export function drawFlyingBird2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  species: 0 | 1 | 2,
  wingUp: boolean,
  facingRight: boolean
): void {
  const key = `${species}|${wingUp ? 1 : 0}`;
  let sprite = birdCache.get(key);
  if (!sprite) {
    const sp = new SmallGrid(11, 9);
    const body = species === 0 ? '#e02840' : species === 1 ? '#4ca8f0' : '#f7ba34';
    const hi = species === 0 ? '#ff6878' : species === 1 ? '#9ee0ff' : '#fff08c';
    const wing = species === 0 ? '#98142a' : species === 1 ? '#2666a8' : '#b87618';
    // Body & tail
    sp.rect(3, 4, 5, 3, body);
    sp.rect(4, 4, 3, 1, hi);
    sp.rect(1, 5, 2, 2, wing);
    // Head & beak
    sp.rect(7, 3, 2, 3, body);
    sp.set(8, 4, '#0e071a');
    sp.set(9, 4, '#ffb838');
    // Flapping wing
    if (wingUp) {
      sp.rect(4, 1, 3, 3, wing);
      sp.rect(5, 1, 2, 1, hi);
    } else {
      sp.rect(4, 6, 3, 2, wing);
    }
    sp.outline('#0e071a');
    sprite = sp.toCanvas();
    birdCache.set(key, sprite);
  }

  ctx.save();
  const dx = Math.round(x - sprite.width / 2);
  const dy = Math.round(y - sprite.height / 2);
  // Subtle bird shadow far below on snow
  fillPixelEllipse(ctx, x + 5, y + 26, 4, 1.5, 'rgba(68, 88, 146, 0.28)');
  if (facingRight) {
    ctx.drawImage(sprite, dx, dy);
  } else {
    ctx.translate(dx + sprite.width, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, 0, 0);
  }
  ctx.restore();
}

// ============================================================
// 3. WINTER VEGETATION SPRITES (Snow-Capped Bushes, Holly Shrubs)
// ============================================================
const bushCache = new Map<number, HTMLCanvasElement>();
type BushVariant = 0 | 1 | 2 | 3 | 4 | 5;
function getWinterBushCanvas(variant: BushVariant): HTMLCanvasElement {
  const cached = bushCache.get(variant);
  if (cached) return cached;

  if (variant === 0) {
    const sp = new SmallGrid(28, 20);
    sp.ellipse(9, 13, 6.5, 4.8, '#124e34');
    sp.ellipse(19, 13, 6.5, 4.8, '#124e34');
    sp.ellipse(14, 10, 7.5, 5.5, '#207c44');
    sp.ellipse(9, 11, 5.0, 3.8, '#207c44');
    sp.ellipse(18, 11, 5.0, 3.8, '#124e34');
    sp.ellipse(12, 8.5, 4.6, 3.2, '#3aae56');
    // Thick snow cap across upper surface
    sp.ellipse(14, 6.8, 6.2, 2.5, '#ffffff');
    sp.ellipse(14, 8.2, 6.6, 1.8, '#d4e8fc');
    sp.rect(5, 9, 5, 2, '#ecf8ff');
    sp.rect(19, 9, 4, 2, '#d4e8fc');
    sp.rect(8, 10, 11, 1, '#9ec0ea');
    sp.outline('#1b2d47');
    const c = sp.toCanvas();
    bushCache.set(variant, c);
    return c;
  }

  if (variant === 1) {
    const sp = new SmallGrid(34, 22);
    sp.ellipse(9, 14, 7.2, 5.0, '#124e34');
    sp.ellipse(25, 14, 7.2, 5.0, '#124e34');
    sp.ellipse(17, 11, 8.5, 6.2, '#207c44');
    sp.ellipse(10, 12, 5.5, 4.0, '#207c44');
    sp.ellipse(23, 12, 5.5, 4.0, '#207c44');
    sp.ellipse(15, 9, 5.2, 3.6, '#3aae56');
    // Snow cap across top surface
    sp.ellipse(17, 7.2, 7.4, 2.7, '#ffffff');
    sp.ellipse(17, 8.8, 7.8, 1.8, '#d4e8fc');
    sp.rect(5, 10, 6, 2, '#ecf8ff');
    sp.rect(23, 10, 6, 2, '#d4e8fc');
    sp.rect(10, 10, 14, 1, '#9ec0ea');
    const berries: Array<[number, number]> = [[10, 14], [16, 13], [23, 14], [19, 11]];
    berries.forEach(([bx, by]) => {
      sp.rect(bx, by, 2, 2, '#e0223a');
      sp.set(bx, by, '#ff606c');
    });
    sp.outline('#1b2d47');
    const c = sp.toCanvas();
    bushCache.set(variant, c);
    return c;
  }

  if (variant === 3 || variant === 4) {
    // Small snow-capped shrub (variant 4 carries red berries)
    const sp = new SmallGrid(16, 11);
    sp.ellipse(5, 7, 3.8, 2.8, '#124e34');
    sp.ellipse(11, 7, 3.8, 2.8, '#124e34');
    sp.ellipse(8, 6, 4.4, 3.0, '#207c44');
    sp.ellipse(8, 4.2, 3.8, 1.6, '#ffffff');
    sp.rect(5, 5, 6, 1, '#d4e8fc');
    sp.rect(6, 6, 4, 1, '#9ec0ea');
    if (variant === 4) {
      [[4, 7], [10, 7], [7, 8]].forEach(([bx, by]) => {
        sp.set(bx, by, '#e0223a');
        sp.set(bx + 1, by, '#ff606c');
      });
    }
    sp.outline('#1b2d47');
    const c = sp.toCanvas();
    bushCache.set(variant, c);
    return c;
  }

  if (variant === 5) {
    // Medium snow-capped shrub with red berries
    const sp = new SmallGrid(24, 16);
    sp.ellipse(7, 10, 5.2, 3.8, '#124e34');
    sp.ellipse(17, 10, 5.2, 3.8, '#124e34');
    sp.ellipse(12, 8, 6.4, 4.6, '#207c44');
    sp.ellipse(9, 7, 3.6, 2.6, '#3aae56');
    sp.ellipse(12, 5.2, 5.6, 2.1, '#ffffff');
    sp.ellipse(12, 6.8, 6.0, 1.3, '#d4e8fc');
    sp.rect(7, 8, 10, 1, '#9ec0ea');
    [[6, 10], [12, 10], [17, 10]].forEach(([bx, by]) => {
      sp.set(bx, by, '#e0223a');
      sp.set(bx + 1, by, '#ff606c');
      sp.set(bx, by + 1, '#941226');
    });
    sp.outline('#1b2d47');
    const c = sp.toCanvas();
    bushCache.set(variant, c);
    return c;
  }

  const sp = new SmallGrid(20, 15);
  sp.ellipse(7, 10, 4.6, 3.4, '#124e34');
  sp.ellipse(13, 10, 4.6, 3.4, '#124e34');
  sp.ellipse(10, 8, 5.2, 3.8, '#207c44');
  sp.ellipse(10, 6.2, 4.4, 1.8, '#ffffff');
  sp.rect(6, 7, 8, 1, '#d4e8fc');
  sp.rect(7, 8, 6, 1, '#9ec0ea');
  sp.outline('#1b2d47');
  const c = sp.toCanvas();
  bushCache.set(variant, c);
  return c;
}

// ============================================================
// 4. VICTORIAN WROUGHT-IRON LAMPPOSTS (Double & Single)
// ============================================================
const lampCache: Partial<Record<string, HTMLCanvasElement>> = {};
function getVictorianLampCanvas(kind: 'double' | 'single', lit: boolean): HTMLCanvasElement {
  const key = `${kind}|${lit ? 'on' : 'off'}`;
  if (lampCache[key]) return lampCache[key]!;
  const isDouble = kind === 'double';
  const sp = new SmallGrid(isDouble ? 36 : 20, 62);
  const cx = isDouble ? 18 : 10;
  const ironDk = '#202238';
  const iron = '#3a4262';
  const ironHi = '#6e7ca2';
  const ironTop = '#a4b4d6';
  const glassDark = lit ? '#ff9820' : '#7b90b4';
  const glassMid = lit ? '#ffd442' : '#9eb4d6';
  const glassCore = lit ? '#fff8b4' : '#c6d8f2';
  const glassSpark = lit ? '#ffffff' : '#e4f0ff';

  const drawLanternHead = (lx: number, ly: number) => {
    sp.rect(lx - 2, ly + 9, 5, 2, ironDk);
    sp.rect(lx - 3, ly + 7, 7, 2, iron);
    sp.rect(lx - 1, ly + 7, 3, 2, ironHi);
    sp.rect(lx - 4, ly, 9, 7, ironDk);
    sp.rect(lx - 3, ly + 1, 2, 5, glassDark);
    sp.rect(lx, ly + 1, 3, 5, glassMid);
    sp.rect(lx + 1, ly + 3, 2, 3, glassCore);
    sp.set(lx + 1, ly + 2, glassSpark);
    sp.rect(lx - 1, ly + 1, 1, 5, ironDk);
    sp.rect(lx + 3, ly + 1, 1, 5, iron);
    sp.rect(lx - 5, ly - 1, 11, 2, ironDk);
    sp.rect(lx - 5, ly - 2, 11, 1, '#e0223a');
    if (lit) sp.set(lx - 1, ly - 2, glassMid);
    sp.rect(lx - 3, ly - 3, 7, 1, iron);
    sp.rect(lx - 2, ly - 5, 5, 2, ironDk);
    sp.rect(lx, ly - 5, 2, 2, ironHi);
    sp.rect(lx - 1, ly - 7, 3, 2, '#e0223a');
    sp.set(lx, ly - 7, '#ff606c');
  };

  sp.rect(cx - 5, 57, 11, 2, ironDk);
  sp.rect(cx - 5, 56, 11, 1, iron);
  sp.rect(cx - 1, 56, 5, 1, ironTop);
  sp.rect(cx - 4, 53, 9, 3, ironDk);
  sp.rect(cx - 3, 53, 6, 2, iron);
  sp.rect(cx, 53, 3, 2, ironHi);
  sp.rect(cx - 3, 46, 7, 7, ironDk);
  sp.rect(cx - 2, 46, 5, 7, iron);
  sp.rect(cx, 46, 2, 7, ironHi);
  sp.rect(cx - 3, 45, 7, 1, ironTop);

  const colTop = isDouble ? 14 : 24;
  sp.rect(cx - 2, colTop, 5, 45 - colTop, ironDk);
  sp.rect(cx - 1, colTop, 3, 45 - colTop, iron);
  sp.rect(cx + 1, colTop + 2, 1, 41 - colTop, ironHi);
  sp.rect(cx + 1, colTop + 12, 1, 4, ironTop);

  sp.rect(cx - 3, 25, 7, 2, ironDk);
  sp.rect(cx - 2, 25, 5, 1, ironHi);

  if (isDouble) {
    sp.rect(cx - 3, 13, 7, 2, ironDk);
    sp.rect(cx - 2, 12, 5, 1, ironHi);
    sp.rect(cx - 6, 22, 4, 2, ironDk);
    sp.rect(cx - 8, 20, 3, 2, ironDk);
    sp.rect(cx - 11, 22, 4, 2, ironDk);
    sp.rect(cx - 11, 18, 2, 8, ironDk);
    sp.rect(cx - 10, 19, 1, 5, ironHi);
    sp.rect(cx + 3, 22, 4, 2, ironDk);
    sp.rect(cx + 6, 20, 3, 2, ironDk);
    sp.rect(cx + 8, 22, 4, 2, ironDk);
    sp.rect(cx + 10, 18, 2, 8, ironDk);
    sp.rect(cx + 10, 19, 1, 5, ironHi);
    drawLanternHead(cx - 10, 9);
    drawLanternHead(cx + 10, 9);
  } else {
    sp.rect(cx - 1, 19, 3, 6, ironDk);
    sp.set(cx, 20, ironHi);
    drawLanternHead(cx, 11);
  }

  sp.outline('#0e071a');
  const canvas = sp.toCanvas();
  lampCache[key] = canvas;
  return canvas;
}

// ============================================================
// 5. 3D PIXEL-ART ISOMETRIC / 3/4 CUBE & RECTANGULAR GIFT BOXES
//    Each box has top lid, lit left/front face, shaded right/side face,
//    wrapped 3D ribbon + bow, and angled cast shadow on the snow!
// ============================================================
interface GiftBox3DDef {
  ox: number;
  oy: number;
  // Width of left face, width of right face, height of box (controls cube vs wide/tall rectangle & rotation angle!)
  wL: number;
  wR: number;
  h: number;
  topCol: string;
  leftCol: string;
  rightCol: string;
  ribHi: string;
  ribMid: string;
  ribSh: string;
}

function renderGiftBox3DCanvas(g: GiftBox3DDef): HTMLCanvasElement {
  // Isometric 2:1 slope (dy = dx / 2) for clean crisp pixel edges!
  const dropL = Math.max(2, Math.round(g.wL * 0.45));
  const dropR = Math.max(2, Math.round(g.wR * 0.45));
  const pad = 4;
  const width = g.wL + g.wR + pad * 2 + 2;
  const height = dropL + dropR + g.h + pad * 2 + 5;
  const sp = new SmallGrid(width, height);

  // Corner x of the front-center vertical edge
  const fx = pad + g.wL;
  // Top-center front vertex (below the lid top)
  const fy = pad + 4 + Math.max(dropL, dropR);

  // 1) Left visible face (lit)
  for (let i = 0; i <= g.wL; i += 1) {
    const x = fx - i;
    const yTop = fy - Math.round((i / Math.max(1, g.wL)) * dropL);
    for (let dy = 0; dy <= g.h; dy += 1) {
      sp.set(x, yTop + dy, g.leftCol);
    }
    // Slight dark edge at bottom base
    sp.set(x, yTop + g.h, g.rightCol);
  }

  // 2) Right visible face (shaded)
  for (let i = 0; i <= g.wR; i += 1) {
    const x = fx + i;
    const yTop = fy - Math.round((i / Math.max(1, g.wR)) * dropR);
    for (let dy = 0; dy <= g.h; dy += 1) {
      sp.set(x, yTop + dy, g.rightCol);
    }
  }

  // 3) Top lid face (brightest diamond/parallelogram)
  for (let u = 0; u <= g.wL; u += 1) {
    for (let v = 0; v <= g.wR; v += 1) {
      const x = fx - u + v;
      const y = fy - Math.round((u / Math.max(1, g.wL)) * dropL) - Math.round((v / Math.max(1, g.wR)) * dropR);
      sp.set(x, y, g.topCol);
      // Fill 1px below to prevent diagonal gaps
      sp.set(x, y + 1, g.topCol);
    }
  }

  // Subtle lid lip shadow directly under the front-left & front-right top edges
  for (let i = 1; i < g.wL; i += 1) {
    const x = fx - i;
    const yTop = fy - Math.round((i / Math.max(1, g.wL)) * dropL);
    sp.set(x, yTop + 2, g.rightCol);
  }

  // 4) 3D Ribbons wrapping across BOTH side faces AND crossing on top lid
  const ribL = Math.floor(g.wL / 2);
  const ribR = Math.floor(g.wR / 2);

  // Ribbon band on left face (2px wide)
  for (let o = -1; o <= 0; o += 1) {
    const i = Math.max(1, Math.min(g.wL - 1, ribL + o));
    const x = fx - i;
    const yTop = fy - Math.round((i / Math.max(1, g.wL)) * dropL);
    for (let dy = 0; dy <= g.h; dy += 1) sp.set(x, yTop + dy, g.ribMid);
  }
  // Ribbon band on right face (shaded, 2px wide)
  for (let o = 0; o <= 1; o += 1) {
    const i = Math.max(1, Math.min(g.wR - 1, ribR + o));
    const x = fx + i;
    const yTop = fy - Math.round((i / Math.max(1, g.wR)) * dropR);
    for (let dy = 0; dy <= g.h; dy += 1) sp.set(x, yTop + dy, g.ribSh);
  }
  // Ribbon crossing across top lid (both directions)
  for (let v = 0; v <= g.wR; v += 1) {
    for (let o = -1; o <= 0; o += 1) {
      const u = Math.max(0, Math.min(g.wL, ribL + o));
      const x = fx - u + v;
      const y = fy - Math.round((u / Math.max(1, g.wL)) * dropL) - Math.round((v / Math.max(1, g.wR)) * dropR);
      sp.set(x, y, g.ribHi);
      sp.set(x, y + 1, g.ribMid);
    }
  }
  for (let u = 0; u <= g.wL; u += 1) {
    for (let o = 0; o <= 1; o += 1) {
      const v = Math.max(0, Math.min(g.wR, ribR + o));
      const x = fx - u + v;
      const y = fy - Math.round((u / Math.max(1, g.wL)) * dropL) - Math.round((v / Math.max(1, g.wR)) * dropR);
      sp.set(x, y, g.ribHi);
      sp.set(x, y + 1, g.ribMid);
    }
  }

  // Crisp inner vertical edge line for clean 3D cube separation
  for (let dy = 1; dy <= g.h; dy += 1) {
    sp.set(fx, fy + dy, '#1c122e');
  }

  // 3D Ribbon Bow perched on top center of the lid
  const bowX = fx - ribL + ribR;
  const bowY = fy - Math.round((ribL / Math.max(1, g.wL)) * dropL) - Math.round((ribR / Math.max(1, g.wR)) * dropR);
  sp.rect(bowX - 3, bowY - 2, 2, 2, g.ribHi);
  sp.rect(bowX + 2, bowY - 2, 2, 2, g.ribMid);
  sp.rect(bowX - 1, bowY - 1, 3, 2, g.ribHi);
  sp.set(bowX, bowY - 1, '#ffffff');

  sp.outline('#0e071a');
  return sp.toCanvas();
}

const GIFT_3D_DEFS: GiftBox3DDef[] = [
  // Back-left tall rectangular box (rotated left)
  {
    ox: -34, oy: 4, wL: 9, wR: 6, h: 12,
    topCol: '#ff5c6c', leftCol: '#e0223a', rightCol: '#98142a',
    ribHi: '#fff6a8', ribMid: '#f7c948', ribSh: '#c2881a'
  },
  // Back-right cube box (rotated right)
  {
    ox: 32, oy: 5, wL: 6, wR: 9, h: 9,
    topCol: '#ffe272', leftCol: '#f7ba34', rightCol: '#c07e18',
    ribHi: '#ff6676', ribMid: '#e0223a', ribSh: '#941226'
  },
  // Front-left classic cube box
  {
    ox: -19, oy: 11, wL: 8, wR: 8, h: 9,
    topCol: '#6ec4ff', leftCol: '#307ee0', rightCol: '#1b4e9c',
    ribHi: '#ffffff', ribMid: '#ecf8ff', ribSh: '#a4c4ea'
  },
  // Front-center wide low rectangular box
  {
    ox: -2, oy: 14, wL: 11, wR: 6, h: 7,
    topCol: '#c872ff', leftCol: '#9840e0', rightCol: '#5e2298',
    ribHi: '#fff6a8', ribMid: '#f7c948', ribSh: '#b87e18'
  },
  // Front-right tall narrow rectangle
  {
    ox: 19, oy: 10, wL: 7, wR: 10, h: 10,
    topCol: '#64de74', leftCol: '#32a852', rightCol: '#1a6834',
    ribHi: '#ff707c', ribMid: '#e0223a', ribSh: '#941226'
  },
  // Small front-left accent cube angled cleanly
  {
    ox: -44, oy: 10, wL: 6, wR: 6, h: 6,
    topCol: '#fff08c', leftCol: '#f7ba34', rightCol: '#ba7a16',
    ribHi: '#6cf8ec', ribMid: '#3df2e6', ribSh: '#1e9a98'
  },
  // Small front-right accent cube
  {
    ox: 42, oy: 11, wL: 7, wR: 5, h: 6,
    topCol: '#ff6474', leftCol: '#e0223a', rightCol: '#941226',
    ribHi: '#ffffff', ribMid: '#ecf8ff', ribSh: '#9ebce2'
  }
];

// Footprint of the box base (diamond) in sprite coordinates, matching renderGiftBox3DCanvas geometry
function drawGiftShadow2D(
  ctx: CanvasRenderingContext2D,
  g: GiftBox3DDef,
  spriteX: number,
  spriteY: number,
  color: string
): void {
  const dropL = Math.max(2, Math.round(g.wL * 0.45));
  const dropR = Math.max(2, Math.round(g.wR * 0.45));
  const pad = 4;
  const fx = pad + g.wL;
  const fy = pad + 4 + Math.max(dropL, dropR);
  const base = fy + g.h + 1;
  const pts: Array<[number, number]> = [
    [fx, base],
    [fx + g.wR, base - dropR],
    [fx - g.wL + g.wR, base - dropL - dropR],
    [fx - g.wL, base - dropL]
  ];
  const sweep = Math.round(3 + g.h * 0.6);
  const rows = new Map<number, [number, number]>();
  for (let k = 0; k <= sweep; k += 1) {
    const ox = k;
    const oy = Math.round(k * 0.45);
    const shifted = pts.map(([x, y]) => [x + ox, y + oy] as [number, number]);
    const ys = shifted.map((p) => p[1]);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    for (let y = y0; y <= y1; y += 1) {
      const yc = y + 0.5;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < 4; i += 1) {
        const [ax, ay] = shifted[i];
        const [bx, by] = shifted[(i + 1) % 4];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) {
          const x = ax + ((yc - ay) / (by - ay)) * (bx - ax);
          lo = Math.min(lo, x);
          hi = Math.max(hi, x);
        }
      }
      if (hi < lo) continue;
      const cur = rows.get(y);
      if (cur) {
        cur[0] = Math.min(cur[0], lo);
        cur[1] = Math.max(cur[1], hi);
      } else {
        rows.set(y, [lo, hi]);
      }
    }
  }
  ctx.fillStyle = color;
  rows.forEach(([lo, hi], y) => {
    const x0 = Math.round(lo);
    const x1 = Math.round(hi);
    if (x1 > x0) ctx.fillRect(spriteX + x0, spriteY + y, x1 - x0, 1);
  });
}

let gift3DCache: Array<{ def: GiftBox3DDef; canvas: HTMLCanvasElement }> | null = null;
function getGift3DSprites() {
  if (!gift3DCache) {
    gift3DCache = GIFT_3D_DEFS.map((def) => ({ def, canvas: renderGiftBox3DCanvas(def) }));
  }
  return gift3DCache;
}

// ============================================================
// 5B. NORTH POLE WINTER CABIN (64x52 logical px, Day & Night)
// ============================================================
const cabinCache = new Map<string, HTMLCanvasElement>();
function getNorthPoleCabinCanvas(variant: 0 | 1, isNight: boolean): HTMLCanvasElement {
  const key = `${variant}|${isNight ? 'N' : 'D'}`;
  const cached = cabinCache.get(key);
  if (cached) return cached;

  const sp = new SmallGrid(64, 52);
  const wallBase = isNight ? (variant === 0 ? '#4d2c26' : '#462b34') : variant === 0 ? '#844e38' : '#78484c';
  const wallHi = isNight ? (variant === 0 ? '#683d34' : '#5e3b46') : variant === 0 ? '#a46648' : '#965c60';
  const wallDk = isNight ? '#2e181a' : '#542e22';
  const snowTop = isNight ? '#7492c8' : '#ffffff';
  const snowMid = isNight ? '#4c669e' : '#d4e8fc';
  const snowSh = isNight ? '#344a7c' : '#9ec0ea';

  // Stone chimney on right roof slope
  sp.rect(44, 3, 9, 18, isNight ? '#46384c' : '#7a6672');
  sp.rect(44, 3, 3, 18, isNight ? '#5f4e68' : '#9c8692');
  sp.rect(50, 3, 3, 18, isNight ? '#2c2034' : '#54444e');
  sp.rect(43, 2, 11, 3, snowTop);
  sp.rect(43, 5, 11, 1, snowSh);

  // Wooden log walls
  sp.rect(9, 22, 46, 26, wallBase);
  sp.rect(9, 22, 6, 26, wallHi);
  sp.rect(49, 22, 6, 26, wallDk);
  for (let ly = 26; ly < 47; ly += 4) {
    sp.rect(9, ly, 46, 1, wallDk);
    sp.rect(10, ly - 1, 20, 1, wallHi);
  }
  // Stone foundation
  sp.rect(8, 45, 48, 4, isNight ? '#2b345c' : '#525a7c');
  sp.rect(9, 45, 46, 1, isNight ? '#475280' : '#7e88a8');

  // Steep pitched snow-laden roof
  for (let r = 0; r < 17; r += 1) {
    const rw = 16 + r * 3;
    const rx = Math.round(32 - rw / 2);
    const y = 7 + r;
    const col = r < 5 ? snowTop : r < 12 ? snowMid : snowSh;
    sp.rect(rx, y, rw, 1, col);
    if (r === 16) {
      sp.rect(rx - 1, y + 1, rw + 2, 2, snowMid);
      for (let ix = rx; ix < rx + rw; ix += 5) {
        sp.set(ix, y + 3, snowTop);
      }
    }
  }
  // Warm gable timber beam under eaves
  sp.rect(12, 23, 40, 2, wallDk);

  // Festive door with wreath
  sp.rect(27, 30, 10, 18, wallDk);
  sp.rect(28, 31, 8, 16, isNight ? '#5c3420' : '#8c5230');
  sp.rect(29, 32, 3, 14, isNight ? '#764428' : '#a8683e');
  sp.set(34, 39, '#f7c948');
  // Mini holly wreath on door
  sp.rect(30, 34, 4, 4, '#207c44');
  sp.set(31, 35, '#3aae56');
  sp.set(32, 36, '#e0223a');

  // Two cozy glowing windows
  [14, 41].forEach((wx) => {
    sp.rect(wx - 1, 29, 10, 10, wallDk);
    sp.rect(wx, 30, 8, 8, isNight ? '#f7c948' : '#8eb4dc');
    if (isNight) {
      sp.rect(wx + 1, 31, 6, 5, '#fff6a6');
      sp.rect(wx + 1, 31, 2, 2, '#ffffff');
    } else {
      sp.rect(wx + 1, 31, 3, 3, '#d4e8fc');
    }
    sp.rect(wx + 3, 30, 2, 8, wallDk);
    sp.rect(wx, 33, 8, 2, wallDk);
    // Snowy windowsill
    sp.rect(wx - 1, 38, 10, 2, snowTop);
  });

  sp.outline('#0e071a');
  const canvas = sp.toCanvas();
  cabinCache.set(key, canvas);
  return canvas;
}

// ============================================================
// 6. CACHED STATIC 2D 3/4-PERSPECTIVE OVAL PLAZA BACKDROP
//    - Horizontal OVAL cobblestone plaza & central tree OVAL medallion (ry/rx ≈ 0.365)
//    - 4 endless cross paths (2 left, 2 right)
//    - 2 cozy North Pole cabins on the northern ridge + snowy wooden fences
//    - Dense multi-size snow-covered winter forest & bushes
//    - 4 Victorian wrought-iron lampposts with dithered warm amber halos
// ============================================================
export interface PlazaGeometry {
  canvas: HTMLCanvasElement;
  centerX: number;
  centerY: number;
  plazaRx: number;
  plazaRy: number;
  treeFootY: number;
  chimneys: Array<{ x: number; y: number }>;
}

const backdropCache = new Map<string, PlazaGeometry>();

export function getCircularPlazaBackdropCanvas(
  w: number,
  h: number,
  isNight: boolean
): PlazaGeometry {
  const key = `${w}x${h}|${isNight ? 'N' : 'D'}`;
  const cached = backdropCache.get(key);
  if (cached) return cached;
  if (backdropCache.size > 6) backdropCache.clear();

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // True 3/4 perspective horizontal OVAL (ry / rx ≈ 0.365) so upright vertical characters match the ground plane!
  const centerX = Math.floor(w / 2);
  const centerY = Math.max(146, Math.min(Math.floor(h * 0.54), h - 92));
  const plazaRx = Math.max(162, Math.min(Math.floor(w * 0.43), 308));
  const plazaRy = Math.max(62, Math.min(Math.round(plazaRx * 0.365), Math.floor(h * 0.29), 112));
  const treeFootY = centerY + Math.round(plazaRy * 0.06);

  // Deepened twilight night snow for strong warm-vs-cool contrast with amber lamps and spotlights
  const snowBase = isNight ? '#344a7c' : '#b0cef0';
  const snowHi = isNight ? '#4c669e' : '#d4e8fc';
  const snowTop = isNight ? '#7492c8' : '#ecf8ff';
  const snowSh = isNight ? '#22325c' : '#809ed0';

  const hash = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  // 1. Continuous edge-to-edge snowy forest floor with flattened oval snowdrifts
  px(ctx, 0, 0, w, h, snowBase);
  for (let i = 0; i < 48; i += 1) {
    const sx = Math.floor(hash(i * 4 + 1) * w);
    const sy = Math.floor(hash(i * 4 + 2) * h);
    const rx = 26 + Math.floor(hash(i * 4 + 3) * 48);
    const ry = Math.max(5, Math.round(rx * 0.26));
    fillPixelEllipse(ctx, sx, sy, rx, ry, i % 3 === 0 ? snowSh : snowHi);
  }

  // 2. 4 Endless Cross Cobblestone Paths (2 Left, 2 Right) matched to the oval perspective
  const pathAngles = [-Math.PI * 0.80, -Math.PI * 0.20, Math.PI * 0.80, Math.PI * 0.20];
  const pathDirs = pathAngles.map((angle) => {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle) * (plazaRy / plazaRx) * 1.48;
    const len = Math.hypot(dx, dy) || 1;
    return { dx: dx / len, dy: dy / len };
  });

  const maxDist = Math.ceil(Math.hypot(w, h) * 0.95);
  const drawPath = (dirIdx: number, halfW: number, seedOff: number) => {
    const { dx, dy } = pathDirs[dirIdx];
    const ux = -dy;
    const uy = dx;
    const startD = Math.round(plazaRx * 0.56);

    for (let d = startD; d < maxDist; d += 1) {
      const bx = centerX + dx * d;
      const by = centerY + dy * d;
      if (bx < -36 || bx > w + 36 || by < -36 || by > h + 36) continue;
      for (let t = -halfW - 1; t <= halfW + 1; t += 1) {
        ctx.fillStyle = Math.abs(t) >= halfW ? '#0e071a' : '#16142a';
        ctx.fillRect(Math.round(bx + ux * t), Math.round(by + uy * t), 1, 1);
      }
    }

    let rowIdx = 0;
    for (let d = startD + 5; d < maxDist; d += 7) {
      rowIdx += 1;
      const bx = centerX + dx * d;
      const by = centerY + dy * d;
      if (bx < -36 || bx > w + 36 || by < -36 || by > h + 36) continue;
      const jitter = rowIdx % 2 === 0 ? 1.3 : -1.3;
      drawCobbleStone(ctx, bx + ux * (-halfW + 3.0), by + uy * (-halfW + 3.0), 3.4, 2.1, true, isNight);
      drawCobbleStone(ctx, bx + ux * (halfW - 3.0), by + uy * (halfW - 3.0), 3.4, 2.1, true, isNight);

      const innerOffsets = rowIdx % 2 === 0 ? [-5.2, 0.4, 5.6] : [-3.7, 3.7];
      innerOffsets.forEach((off, oi) => {
        const rShift = ((rowIdx * 7 + oi * 13 + seedOff) % 5) * 0.2;
        const rx = innerOffsets.length === 2 ? 4.2 + rShift : 3.2 + rShift;
        drawCobbleStone(
          ctx,
          bx + ux * (off + jitter * 0.35),
          by + uy * (off + jitter * 0.35),
          rx,
          2.2,
          false,
          isNight
        );
      });

      const hVal = (rowIdx * 17 + seedOff * 31) % 11;
      if (hVal < 5) {
        const side = hVal % 2 === 0 ? -1 : 1;
        const sx = bx + ux * (side * (halfW - 4.0));
        const sy = by + uy * (side * (halfW - 4.0));
        fillPixelEllipse(ctx, sx, sy, 3.6, 1.7, snowHi);
        fillPixelEllipse(ctx, sx - 0.5, sy - 0.4, 2.3, 1.1, snowTop);
      } else if (hVal === 6 || hVal === 8) {
        const side = hVal === 6 ? -1 : 1;
        const mx = bx + ux * (side * (halfW - 4.8));
        const my = by + uy * (side * (halfW - 4.8));
        fillPixelEllipse(ctx, mx, my, 2.3, 1.4, '#124e34');
        fillPixelEllipse(ctx, mx - 0.5, my - 0.4, 1.4, 0.9, '#3aae56');
        px(ctx, mx - 1, my - 1, 1, 1, '#68d65c');
      }
    }
  };
  drawPath(0, 14, 1);
  drawPath(1, 14, 2);
  drawPath(2, 15, 3);
  drawPath(3, 15, 4);

  // 3. True 3/4 Perspective OVAL Cobblestone Plaza Ring
  fillPixelEllipse(ctx, centerX, centerY, plazaRx + 3, plazaRy + 2, '#0e071a');
  fillPixelEllipse(ctx, centerX, centerY, plazaRx, plazaRy, '#16142a');

  const ringSteps = Math.max(96, Math.round(plazaRx * 0.52));
  for (let i = 0; i < ringSteps; i += 1) {
    const a = (i / ringSteps) * Math.PI * 2;
    const jitter = ((i * 13) % 5) * 0.3 - 0.6;
    const ox = centerX + Math.cos(a) * (plazaRx - 5 + jitter);
    const oy = centerY + Math.sin(a) * (plazaRy - 3 + jitter * 0.35);
    drawCobbleStone(ctx, ox, oy, 4.4, 2.2, true, isNight);

    const a2 = a + Math.PI / ringSteps;
    const mx = centerX + Math.cos(a2) * (plazaRx - 14 + jitter * 0.5);
    const my = centerY + Math.sin(a2) * (plazaRy - 6.5 + jitter * 0.3);
    drawCobbleStone(ctx, mx, my, 4.7, 2.3, false, isNight);

    const ix = centerX + Math.cos(a) * (plazaRx - 22 + jitter * 0.4);
    const iy = centerY + Math.sin(a) * (plazaRy - 10 + jitter * 0.25);
    drawCobbleStone(ctx, ix, iy, 4.1, 2.0, true, isNight);

    if (i % 7 === 0) {
      fillPixelEllipse(ctx, ox, oy - 0.8, 4.0, 1.6, snowTop);
    } else if (i % 11 === 4) {
      fillPixelEllipse(ctx, ix, iy, 3.6, 1.5, snowHi);
    } else if (i % 15 === 3) {
      fillPixelEllipse(ctx, mx, my, 2.4, 1.4, '#124e34');
      px(ctx, mx - 1, my - 1, 1, 1, '#3aae56');
      px(ctx, mx, my - 1, 1, 1, '#68d65c');
    }
  }

  // Smooth snowy OVAL courtyard interior with Bayer 2x2 dithered transitions (no harsh banding)
  fillPixelEllipse(ctx, centerX, centerY, plazaRx - 27, plazaRy - 13, '#0e071a');
  fillPixelEllipse(ctx, centerX, centerY, plazaRx - 29, plazaRy - 14, snowSh);
  fillDitherEllipse(ctx, centerX, centerY, plazaRx - 32, plazaRy - 15, snowBase);
  fillDitherEllipse(ctx, centerX, centerY - 1, plazaRx - 54, plazaRy - 23, snowHi);
  fillDitherEllipse(ctx, centerX, centerY - 2, plazaRx - 86, plazaRy - 36, snowTop);

  // Dead-center 3/4 Perspective OVAL Cobblestone Medallion where the central tree is planted!
  const medRx = Math.min(62, Math.max(48, Math.round(plazaRx * 0.22)));
  const medRy = Math.max(15, Math.round(medRx * 0.34));
  fillPixelEllipse(ctx, centerX, treeFootY, medRx + 2, medRy + 2, '#0e071a');
  fillPixelEllipse(ctx, centerX, treeFootY, medRx, medRy, '#16142a');
  for (let i = 0; i < 38; i += 1) {
    const a = (i / 38) * Math.PI * 2;
    drawCobbleStone(
      ctx,
      centerX + Math.cos(a) * (medRx - 5),
      treeFootY + Math.sin(a) * (medRy - 2.6),
      3.9,
      1.9,
      i % 3 === 0,
      isNight
    );
  }
  fillPixelEllipse(ctx, centerX, treeFootY, medRx - 11, medRy - 5, snowHi);
  fillPixelEllipse(ctx, centerX, treeFootY, medRx - 19, medRy - 8, snowTop);

  // 4. Dense Multi-Size Snow-Covered Evergreen Forest & Winter Vegetation + 4 Victorian Lampposts
  const isClearOfPlazaAndPaths = (x: number, y: number, padPlaza: number, padPath: number): boolean => {
    const ex = (x - centerX) / (plazaRx + padPlaza);
    const ey = (y - centerY) / (plazaRy + padPlaza * 0.42);
    if (ex * ex + ey * ey < 1.0) return false;

    const vx = x - centerX;
    const vy = y - centerY;
    for (let p = 0; p < pathDirs.length; p += 1) {
      const { dx, dy } = pathDirs[p];
      const along = vx * dx + vy * dy;
      if (along > 0) {
        const perp = Math.abs(vx * -dy + vy * dx);
        if (perp < padPath) return false;
      }
    }
    return true;
  };

  type PropItem =
    | { kind: 'tree'; x: number; y: number; size: FillerTreeSize; tone: LeafTone }
    | { kind: 'bush'; x: number; y: number; variant: BushVariant }
    | { kind: 'lamp'; x: number; y: number; isDouble: boolean }
    | { kind: 'cabin'; x: number; y: number; variant: 0 | 1 }
    | { kind: 'fence'; x: number; y: number; width: number };

  const props: PropItem[] = [];
  const chimneys: Array<{ x: number; y: number }> = [];

  // 2 Cozy North Pole cabins tucked along the northern ridge when vertical space permits
  const northRidgeY = Math.round(centerY - plazaRy - 22);
  if (northRidgeY >= 46 && w >= 360) {
    const cabinOffset = Math.min(Math.round(plazaRx * 0.46), Math.round(w * 0.28));
    const leftCabinX = Math.round(centerX - cabinOffset);
    const rightCabinX = Math.round(centerX + cabinOffset);
    props.push(
      { kind: 'cabin', x: leftCabinX, y: northRidgeY, variant: 0 },
      { kind: 'cabin', x: rightCabinX, y: northRidgeY, variant: 1 }
    );
    chimneys.push(
      { x: leftCabinX + 16, y: northRidgeY - 48 },
      { x: rightCabinX + 16, y: northRidgeY - 48 }
    );
    // Snowy wooden fence connecting the northern clearing between the two cabins
    const fenceW = Math.max(48, Math.min(116, rightCabinX - leftCabinX - 74));
    if (fenceW >= 48) {
      props.push({ kind: 'fence', x: centerX, y: Math.round(centerY - plazaRy - 10), width: fenceW });
    }
  }

  // 4 Victorian Lampposts flanking the 4 plaza entrances
  props.push(
    { kind: 'lamp', x: Math.round(centerX - plazaRx * 0.78), y: Math.round(centerY - plazaRy * 0.86), isDouble: true },
    { kind: 'lamp', x: Math.round(centerX + plazaRx * 0.78), y: Math.round(centerY - plazaRy * 0.86), isDouble: true },
    { kind: 'lamp', x: Math.round(centerX - plazaRx * 0.96), y: Math.round(centerY + plazaRy * 0.68), isDouble: false },
    { kind: 'lamp', x: Math.round(centerX + plazaRx * 0.96), y: Math.round(centerY + plazaRy * 0.68), isDouble: false }
  );

  // Leafy winter park trees (NO perimeter pines! Only the central Christmas tree is a pine!)
  const treeSizes: FillerTreeSize[] = ['md', 'sm', 'lg', 'sm', 'md', 'xs'];
  const gridStepX = 72;
  const gridStepY = 52;
  let cellIdx = 0;
  for (let gy = 26; gy <= h + 28; gy += gridStepY) {
    for (let gx = -12; gx <= w + 12; gx += gridStepX) {
      cellIdx += 1;
      const jx = (hash(cellIdx * 7 + 1) - 0.5) * 32;
      const jy = (hash(cellIdx * 7 + 2) - 0.5) * 20;
      const tx = Math.round(gx + jx);
      const ty = Math.round(gy + jy);

      if (!isClearOfPlazaAndPaths(tx, ty, 20, 28)) continue;
      if (hash(cellIdx * 19 + 5) < 0.22) continue;

      const nearFixture = props.some(
        (p) =>
          (p.kind === 'lamp' && Math.hypot(p.x - tx, p.y - ty) < 34) ||
          (p.kind === 'cabin' && Math.abs(p.x - tx) < 44 && Math.abs(p.y - ty) < 36) ||
          (p.kind === 'fence' && Math.abs(p.x - tx) < p.width / 2 + 16 && Math.abs(p.y - ty) < 22)
      );
      if (nearFixture) continue;

      const distNorm = Math.hypot((tx - centerX) / plazaRx, (ty - centerY) / plazaRy);
      let size: FillerTreeSize;
      if (distNorm < 1.28) {
        size = cellIdx % 2 === 0 ? 'sm' : 'xs';
      } else if (distNorm < 1.52) {
        size = cellIdx % 3 === 0 ? 'sm' : 'md';
      } else {
        size = treeSizes[cellIdx % treeSizes.length];
      }

      const tooClose = props.some(
        (p) => p.kind === 'tree' && Math.abs(p.x - tx) < 36 && Math.abs(p.y - ty) < 22
      );
      if (tooClose) continue;

      const tone = ((cellIdx + Math.floor(hash(cellIdx * 3) * 4)) % 4) as LeafTone;

      props.push({
        kind: 'tree',
        x: tx,
        y: ty,
        size,
        tone
      });
    }
  }

  // Snow-capped winter bushes & holly shrubs tucked along plaza edges, paths & tree bases
  let bushSeed = 0;
  for (let by = 18; by <= h + 10; by += 20) {
    for (let bx = 8; bx <= w - 8; bx += 26) {
      bushSeed += 1;
      const tx = Math.round(bx + (hash(bushSeed * 11 + 3) - 0.5) * 18);
      const ty = Math.round(by + (hash(bushSeed * 11 + 5) - 0.5) * 12);
      if (!isClearOfPlazaAndPaths(tx, ty, 6, 20)) continue;
      if (hash(bushSeed * 13 + 7) < 0.36) continue;
      if (props.some((p) => p.kind === 'tree' && Math.abs(p.x - tx) < 14 && Math.abs(p.y - ty) < 8)) continue;

      const nearFixture = props.some(
        (p) =>
          (p.kind === 'lamp' && Math.hypot(p.x - tx, p.y - ty) < 24) ||
          (p.kind === 'cabin' && Math.abs(p.x - tx) < 38 && Math.abs(p.y - ty) < 24)
      );
      if (nearFixture) continue;

      props.push({
        kind: 'bush',
        x: tx,
        y: ty,
        variant: (() => {
          const r = hash(bushSeed * 17 + 9);
          if (r < 0.34) return 3;
          if (r < 0.58) return 4;
          if (r < 0.78) return 5;
          if (r < 0.9) return 0;
          if (r < 0.96) return 2;
          return 1;
        })() as BushVariant
      });
    }
  }

  props.sort((a, b) => a.y - b.y);

  const doubleLamp = getVictorianLampCanvas('double', isNight);
  const singleLamp = getVictorianLampCanvas('single', isNight);

  props.forEach((p) => {
    if (p.kind === 'bush') {
      const sp = getWinterBushCanvas(p.variant);
      fillPixelEllipse(ctx, p.x + Math.round(sp.width * 0.2), p.y + 1, Math.round(sp.width * 0.42), 3, isNight ? 'rgba(24, 34, 72, 0.55)' : 'rgba(72, 94, 150, 0.46)');
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 3));
      return;
    }
    if (p.kind === 'tree') {
      const sp = getRoundedWinterTreeCanvas(p.size, p.tone);
      const shadowRx = Math.round(sp.width * 0.34);
      const shadowRy = Math.max(3, Math.round(sp.width * 0.10));
      fillPixelEllipse(ctx, p.x + Math.round(shadowRx * 0.45), p.y + 2, shadowRx, shadowRy, isNight ? 'rgba(22, 32, 68, 0.6)' : 'rgba(68, 88, 146, 0.52)');
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 4));
      return;
    }
    if (p.kind === 'cabin') {
      const sp = getNorthPoleCabinCanvas(p.variant, isNight);
      fillPixelEllipse(ctx, p.x + 6, p.y + 1, 34, 8, isNight ? 'rgba(14, 7, 26, 0.58)' : 'rgba(64, 82, 138, 0.46)');
      if (isNight) {
        // Warm window spill onto snow below cabin
        fillDitherEllipse(ctx, p.x - 14, p.y + 2, 16, 6, 'rgba(247, 201, 72, 0.24)');
        fillDitherEllipse(ctx, p.x + 14, p.y + 2, 16, 6, 'rgba(247, 201, 72, 0.24)');
      }
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 3));
      return;
    }
    if (p.kind === 'fence') {
      const x0 = Math.round(p.x - p.width / 2);
      const y0 = Math.round(p.y - 9);
      // Horizontal rails + snow cap
      px(ctx, x0, y0 + 2, p.width, 2, '#0e071a');
      px(ctx, x0, y0 + 3, p.width, 2, isNight ? '#523026' : '#7c4c34');
      px(ctx, x0, y0 + 6, p.width, 2, isNight ? '#3c201c' : '#5e3624');
      px(ctx, x0, y0 + 1, p.width, 2, snowTop);
      // Vertical posts
      for (let fx = x0; fx <= x0 + p.width - 3; fx += 12) {
        px(ctx, fx - 1, y0 - 1, 5, 11, '#0e071a');
        px(ctx, fx, y0, 3, 9, isNight ? '#683d34' : '#8c563a');
        px(ctx, fx + 2, y0, 1, 9, isNight ? '#3c201c' : '#542e22');
        px(ctx, fx, y0 - 1, 3, 2, snowTop);
      }
      return;
    }
    // Lamps are OFF during day (no light pool), and BRIGHTLY LIT at night (strong multi-layer warm illumination!)
    if (isNight) {
      fillDitherEllipse(ctx, p.x, p.y, p.isDouble ? 80 : 64, p.isDouble ? 30 : 24, 'rgba(217, 138, 54, 0.24)');
      fillDitherEllipse(ctx, p.x, p.y, p.isDouble ? 52 : 40, p.isDouble ? 19 : 15, 'rgba(247, 201, 72, 0.38)');
      fillDitherEllipse(ctx, p.x, p.y, p.isDouble ? 26 : 20, p.isDouble ? 10 : 8, 'rgba(255, 246, 166, 0.48)');
    }
    fillPixelEllipse(ctx, p.x + (p.isDouble ? 8 : 6), p.y + 2, p.isDouble ? 11 : 8, 3, isNight ? 'rgba(26, 36, 76, 0.68)' : 'rgba(68, 86, 144, 0.65)');
    const sp = p.isDouble ? doubleLamp : singleLamp;
    ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - 59));
    // Warm aerial halo right around lit lantern heads at night
    if (isNight) {
      if (p.isDouble) {
        fillDitherEllipse(ctx, p.x - 10, p.y - 47, 16, 14, 'rgba(255, 216, 86, 0.28)');
        fillDitherEllipse(ctx, p.x + 10, p.y - 47, 16, 14, 'rgba(255, 216, 86, 0.28)');
      } else {
        fillDitherEllipse(ctx, p.x, p.y - 45, 16, 14, 'rgba(255, 216, 86, 0.30)');
      }
    }
  });

  const result: PlazaGeometry = { canvas, centerX, centerY, plazaRx, plazaRy, treeFootY, chimneys };
  backdropCache.set(key, result);
  return result;
}

// ============================================================
// 7. DRAW LARGE CENTERED CHRISTMAS TREE + 3D CUBE/RECTANGLE GIFTS
// ============================================================
export function drawCentralTreeAndGifts2D(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  treeFootY: number,
  blink: 0 | 1,
  isNight: boolean
): void {
  // Single light direction: light from upper-left, so every shadow falls to the lower-right.
  const shadowCol = isNight ? 'rgba(22, 30, 68, 0.6)' : 'rgba(56, 74, 128, 0.5)';

  // Golden light glow on the medallion
  fillDitherEllipse(
    ctx,
    centerX,
    treeFootY - 1,
    56,
    18,
    isNight ? 'rgba(247, 201, 72, 0.36)' : 'rgba(247, 201, 72, 0.22)'
  );
  // Tree ground shadow (offset right/down)
  fillPixelEllipse(ctx, centerX + 15, treeFootY + 3, 46, 12, shadowCol);

  const gifts = getGift3DSprites().slice().sort((a, b) => a.def.oy - b.def.oy);

  // 1) Draw all gift shadows first (anchored at the box base footprint, falling lower-right)
  gifts.forEach(({ def, canvas }) => {
    const sx = Math.round(centerX + def.ox - canvas.width / 2);
    const sy = Math.round(treeFootY + def.oy - canvas.height + 4);
    drawGiftShadow2D(ctx, def, sx, sy, shadowCol);
  });

  // 2) Draw the large snow-dusted central Christmas tree
  const tree = getLargeChristmasTreeCanvas(blink);
  ctx.drawImage(tree, Math.round(centerX - tree.width / 2), Math.round(treeFootY - 148));

  // 3) Draw every gift box in front of the trunk base (none hidden behind foliage), sorted by Y
  gifts.forEach(({ def, canvas }) => {
    const sx = Math.round(centerX + def.ox - canvas.width / 2);
    const sy = Math.round(treeFootY + def.oy - canvas.height + 4);
    ctx.drawImage(canvas, sx, sy);
  });
}

export function drawSpotlight2D(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  isNight: boolean
): void {
  ctx.save();
  const slices = 14;
  for (let s = 0; s < slices; s += 1) {
    const t0 = s / slices;
    const t1 = (s + 1) / slices;
    const y0 = Math.floor(targetY * t0);
    const y1 = Math.ceil(targetY * t1);
    const hw = Math.floor(9 + t0 * 24);
    ctx.fillStyle = isNight ? 'rgba(61, 242, 230, 0.085)' : 'rgba(247, 201, 72, 0.075)';
    ctx.fillRect(Math.floor(targetX - hw), y0, hw * 2, y1 - y0);
  }
  fillDitherEllipse(
    ctx,
    targetX,
    targetY,
    22,
    7,
    isNight ? 'rgba(61, 242, 230, 0.34)' : 'rgba(247, 201, 72, 0.30)'
  );
  ctx.restore();
}

// ============================================================
// 8. 1-OR-2 CONCENTRIC OVAL PLAYER LAYOUT INSIDE THE SNOW COURTYARD
//    - Slot 0 is ALWAYS at the top (clear of tree & cobblestone rim) facing 'front' (active user)
//    - Upright vertical characters standing cleanly inside the oval snow interior
// ============================================================
export interface PlazaSlot {
  x: number;
  footY: number;
  facing: SpriteFacing;
}

function facingTowardTree(nx: number, ny: number): SpriteFacing {
  const dx = -nx;
  const dy = -ny;
  if (Math.abs(dy) >= Math.abs(dx) * 0.82) {
    return dy >= 0 ? 'front' : 'back';
  }
  return dx >= 0 ? 'right' : 'left';
}

export function computeCenteredPlazaSlots(
  geo: PlazaGeometry,
  count: number
): PlazaSlot[] {
  if (count <= 0) return [];
  const { centerX, centerY, plazaRx, plazaRy } = geo;

  // Inner snowy floor boundary (leaves clean margin inside the cobblestone border)
  const snowRx = Math.max(100, plazaRx - 38);
  const snowRy = Math.max(40, plazaRy - 18);

  const makeOvalRing = (
    n: number,
    rx: number,
    ry: number,
    topGapPx: number,
    startOnLeftTop: boolean
  ): PlazaSlot[] => {
    if (n <= 0) return [];
    const deadZone = Math.asin(Math.min(0.72, topGapPx / Math.max(45, rx)));
    const makeAt = (angle: number): PlazaSlot => {
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return {
        x: Math.round(centerX + nx * rx),
        footY: Math.round(centerY + ny * ry),
        facing: facingTowardTree(nx, ny)
      };
    };

    if (n === 1) {
      return [{ ...makeAt(-Math.PI / 2 - deadZone), facing: 'front' }];
    }

    const totalArc = Math.PI * 2 - deadZone * 2;
    const step = totalArc / (n - 1);
    const out: PlazaSlot[] = [];

    for (let i = 0; i < n; i += 1) {
      const angle = startOnLeftTop
        ? -Math.PI / 2 - deadZone - i * step
        : -Math.PI / 2 + deadZone + i * step;
      const slot = makeAt(angle);
      if (i === 0 || i === n - 1) {
        slot.facing = 'front';
      }
      out.push(slot);
    }
    return out;
  };

  // 1 to 10 players: 1 spacious oval inside the snow courtyard around the central tree
  if (count <= 10) {
    return makeOvalRing(count, snowRx * 0.88, snowRy * 0.82, 58, true);
  }

  // 11 to 20 players: 2 concentric ovals inside the snow courtyard!
  const innerCount = Math.min(8, Math.floor(count * 0.42));
  const outerCount = count - innerCount;

  const innerSlots = makeOvalRing(innerCount, snowRx * 0.62, snowRy * 0.58, 58, true);
  const outerSlots = makeOvalRing(outerCount, snowRx * 0.96, snowRy * 0.92, 54, false);
  return [...innerSlots, ...outerSlots];
}

// Clean snowy forest spotlight backdrop for RoleStorytellingModal & RulesModal
export function drawSnowySpotlightBackdrop2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  px(ctx, 0, 0, w, h, '#9bb8e2');
  const horizonY = Math.floor(h * 0.44);
  px(ctx, 0, 0, w, horizonY, '#140b36');
  px(ctx, 0, horizonY - 12, w, 12, '#221558');

  for (let i = 0; i < 24; i += 1) {
    const sx = ((i * 53 + 11) % Math.max(8, w - 4)) + 2;
    const sy = ((i * 19 + 5) % Math.max(6, horizonY - 10)) + 2;
    px(ctx, sx, sy, 1, 1, i % 4 === 0 ? '#f7c948' : '#ecf8ff');
  }

  px(ctx, 0, horizonY, w, h - horizonY, '#b0cef0');
  fillDitherEllipse(ctx, w / 2, horizonY + (h - horizonY) * 0.55, w * 0.42, (h - horizonY) * 0.45, '#d4e8fc');

  const treeSm0 = getRoundedWinterTreeCanvas('sm', 0);
  const treeSm1 = getRoundedWinterTreeCanvas('sm', 1);
  const lamp = getVictorianLampCanvas('single', true);
  ctx.drawImage(treeSm0, Math.round(w * 0.14 - treeSm0.width / 2), Math.round(horizonY + 14 - treeSm0.height + 4));
  ctx.drawImage(treeSm1, Math.round(w * 0.86 - treeSm1.width / 2), Math.round(horizonY + 14 - treeSm1.height + 4));
  ctx.drawImage(lamp, Math.round(w * 0.3 - 10), Math.round(horizonY + 16 - 59));
  ctx.drawImage(lamp, Math.round(w * 0.7 - 10), Math.round(horizonY + 16 - 59));
}
