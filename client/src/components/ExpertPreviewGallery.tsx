import React, { useEffect, useRef } from 'react';
import { AvatarTraits, Role } from '../../../shared/types';
import { getCharacterSprite2D, SPRITE_H, SPRITE_W } from '../scene/pixelArt2D';
import {
  drawSnowySpotlightBackdrop2D,
  drawSpotlight2D,
  getCircularPlazaBackdropCanvas,
  getRoundedWinterTreeCanvas
} from '../scene/circularPlaza2D';
import { getRoleFaceCanvas, ROLE_THEME } from './RoleFace';

const DARK_SKIN_AVATAR: AvatarTraits = {
  skinTone: '#9e684b',
  bodyColor: '#b93838',
  hairStyle: 'p3_afro',
  hairLabel: '',
  hairColor: 'castano_oscuro',
  hairColorLabel: '',
  headAccessory: 'gorro_rojo',
  headLabel: '',
  faceFeature: 'mejillas_rosadas',
  faceLabel: '',
  neckWear: 'bufanda_rayas',
  neckLabel: ''
};

const PARKA_AVATAR: AvatarTraits = {
  skinTone: '#f1c7a5',
  bodyColor: '#2f6f4e',
  hairStyle: 'p2_despeinado',
  hairLabel: '',
  hairColor: 'rojizo',
  hairColorLabel: '',
  headAccessory: 'ninguno',
  headLabel: '',
  faceFeature: 'mejillas_rosadas',
  faceLabel: '',
  neckWear: 'parka_piel',
  neckLabel: ''
};

const OVEROL_AVATAR: AvatarTraits = {
  skinTone: '#e4b08c',
  bodyColor: '#2d577a',
  hairStyle: 'p1_bob',
  hairLabel: '',
  hairColor: 'rubio',
  hairColorLabel: '',
  headAccessory: 'ninguno',
  headLabel: '',
  faceFeature: 'lentes_negros',
  faceLabel: '',
  neckWear: 'overol_invernal',
  neckLabel: ''
};

const LIGHT_AVATAR: AvatarTraits = {
  skinTone: '#f1c7a5',
  bodyColor: '#b93838',
  hairStyle: 'p2_despeinado',
  hairLabel: '',
  hairColor: 'castano_oscuro',
  hairColorLabel: '',
  headAccessory: 'gorro_amarillo',
  headLabel: '',
  faceFeature: 'mejillas_rosadas',
  faceLabel: '',
  neckWear: 'sueter_verde',
  neckLabel: ''
};

function applyHueShiftSimulation(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  boostDarkBlush = false
) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    // Skip pure black outlines
    if (r < 25 && g < 18 && b < 35) continue;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 115) {
      // Hue-shift shadows slightly cooler/violet for richer 16-bit depth
      d[i] = Math.max(0, Math.round(r * 0.92));
      d[i + 1] = Math.max(0, Math.round(g * 0.88));
      d[i + 2] = Math.min(255, Math.round(b * 1.16 + 10));
    } else if (lum > 175) {
      // Hue-shift highlights slightly warmer/golden
      d[i] = Math.min(255, Math.round(r * 1.04 + 6));
      d[i + 1] = Math.min(255, Math.round(g * 1.02 + 3));
      d[i + 2] = Math.max(0, Math.round(b * 0.94));
    }
    if (boostDarkBlush && r > 180 && g > 70 && g < 165 && b > 100 && b < 180) {
      d[i] = Math.min(255, r + 28);
      d[i + 1] = Math.max(0, g - 12);
      d[i + 2] = Math.min(255, b + 14);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function applySeloutOnBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    // Convert pure #0e071a outlines on background trees/bushes to winter slate-blue #1b2d47
    if (d[i] <= 18 && d[i + 1] <= 12 && d[i + 2] <= 30 && d[i + 3] === 255) {
      d[i] = 27;
      d[i + 1] = 45;
      d[i + 2] = 71;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawNightTintedSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  dx: number,
  dy: number,
  inSpotlight: boolean
) {
  if (inSpotlight) {
    ctx.drawImage(sprite, dx, dy);
    return;
  }
  const off = document.createElement('canvas');
  off.width = sprite.width;
  off.height = sprite.height;
  const octx = off.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(sprite, 0, 0);
  octx.globalCompositeOperation = 'source-atop';
  octx.fillStyle = 'rgba(22, 42, 92, 0.42)';
  octx.fillRect(0, 0, off.width, off.height);
  ctx.drawImage(off, dx, dy);
}

const RealCanvasCard: React.FC<{
  w: number;
  h: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
  className?: string;
}> = ({ w, h, draw, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = w;
    c.height = h;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, (now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [w, h, draw]);

  return (
    <canvas
      ref={ref}
      className={`w-full block border-2 border-px-ink ${className}`}
      style={{ aspectRatio: `${w}/${h}`, imageRendering: 'pixelated' }}
    />
  );
};

export const ExpertPreviewGallery: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-[#0e1120] text-px-snow p-4 sm:p-6 overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="pixel-panel px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-pixelTitle text-base sm:text-lg uppercase text-px-gold">
              Vista Previa Real: Antes vs. Después (Sprites y Plaza Reales)
            </h1>
            <p className="text-sm text-px-ice">
              Comparativa usando los personajes, rostros, plaza y animaciones reales del juego.
            </p>
          </div>
          <a href="/" className="pixel-btn px-3 py-1.5 bg-px-gold text-px-ink text-xs font-bold uppercase">
            Volver al juego
          </a>
        </div>

        {/* ROW 1: 1.1 Hue-Shifting + 2.5 Dark Skin Contrast + 1.5 Idle Blink */}
        <section className="pixel-panel p-4 space-y-3">
          <div className="text-sm font-bold uppercase text-px-gold">
            1.1 Hue-Shifting + 2.5 Contraste en piel oscura + 1.5 Parpadeo natural (en vivo)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#ff7888]">Antes (Actual)</div>
              <RealCanvasCard
                w={240}
                h={110}
                draw={(ctx, w, h, t) => {
                  drawSnowySpotlightBackdrop2D(ctx, w, h);
                  const f: 0 | 1 = Math.floor(t * 2.2) % 2 === 0 ? 0 : 1;
                  const s1 = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: null, frame: f, facing: 'front' });
                  const s2 = getCharacterSprite2D(LIGHT_AVATAR, { alive: true, roleOverlay: null, frame: f, facing: 'front' });
                  const s3 = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: 'SANTA', frame: f, facing: 'front' });
                  ctx.drawImage(s1, 32, 34);
                  ctx.drawImage(s2, 98, 34);
                  ctx.drawImage(s3, 164, 34);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#68e47c]">Después (Propuesta)</div>
              <RealCanvasCard
                w={240}
                h={110}
                draw={(ctx, w, h, t) => {
                  drawSnowySpotlightBackdrop2D(ctx, w, h);
                  const f: 0 | 1 = Math.floor(t * 2.2) % 2 === 0 ? 0 : 1;
                  [
                    { av: DARK_SKIN_AVATAR, role: null as Role | null, x: 32, blinkOff: 0.4 },
                    { av: LIGHT_AVATAR, role: null as Role | null, x: 98, blinkOff: 1.8 },
                    { av: DARK_SKIN_AVATAR, role: 'SANTA' as Role | null, x: 164, blinkOff: 3.1 }
                  ].forEach(({ av, role, x, blinkOff }) => {
                    const off = document.createElement('canvas');
                    off.width = SPRITE_W;
                    off.height = SPRITE_H;
                    const octx = off.getContext('2d')!;
                    octx.imageSmoothingEnabled = false;
                    const sp = getCharacterSprite2D(av, { alive: true, roleOverlay: role, frame: f, facing: 'front' });
                    octx.drawImage(sp, 0, 0);
                    applyHueShiftSimulation(octx, SPRITE_W, SPRITE_H, av === DARK_SKIN_AVATAR);
                    // Natural async blink (1.5)
                    const blinkCycle = (t + blinkOff) % 3.6;
                    if (blinkCycle > 3.42) {
                      const skin = role === 'SANTA' ? '#f3c9aa' : av.skinTone;
                      const eyeY = role ? 17 : 16;
                      octx.fillStyle = skin;
                      octx.fillRect(15, eyeY, 5, 5);
                      octx.fillRect(24, eyeY, 5, 5);
                      octx.fillStyle = '#140920';
                      octx.fillRect(16, eyeY + 3, 3, 1);
                      octx.fillRect(25, eyeY + 3, 3, 1);
                    }
                    ctx.drawImage(off, x, 34);
                  });
                }}
              />
            </div>
          </div>
        </section>

        {/* ROW 2: 1.2 Selout + 1.3 Snow Dithering + 1.4 Night Lighting */}
        <section className="pixel-panel p-4 space-y-3">
          <div className="text-sm font-bold uppercase text-px-gold">
            1.2 Selout en árboles/arbustos + 1.3 Textura nieve + 1.4 Iluminación nocturna en sprites
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#ff7888]">Antes (Actual · Noche con brillo diurno)</div>
              <RealCanvasCard
                w={300}
                h={150}
                draw={(ctx, w, h) => {
                  const geo = getCircularPlazaBackdropCanvas(w, h, true);
                  ctx.drawImage(geo.canvas, 0, 0);
                  drawSpotlight2D(ctx, 200, 120, true);
                  const s1 = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'front' });
                  const s2 = getCharacterSprite2D(LIGHT_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'front' });
                  ctx.drawImage(s1, 78, 56);
                  ctx.drawImage(s2, 178, 56);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#68e47c]">Después (Selout en fondo + Tinte nocturno + Foco pleno)</div>
              <RealCanvasCard
                w={300}
                h={150}
                draw={(ctx, w, h) => {
                  const geo = getCircularPlazaBackdropCanvas(w, h, true);
                  ctx.drawImage(geo.canvas, 0, 0);
                  applySeloutOnBackdrop(ctx, w, h);
                  drawSpotlight2D(ctx, 200, 120, true);
                  const s1 = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'front' });
                  const s2 = getCharacterSprite2D(LIGHT_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'front' });
                  drawNightTintedSprite(ctx, s1, 78, 56, false);
                  drawNightTintedSprite(ctx, s2, 178, 56, true);
                }}
              />
            </div>
          </div>
        </section>

        {/* ROW 3: 2.1 + 2.2 + 2.3 Real Modals UI (Purple neon vs Winter Blue + Gold + 2px/3px Bevel) */}
        <section className="pixel-panel p-4 space-y-3">
          <div className="text-sm font-bold uppercase text-px-gold">
            2.1 + 2.2 + 2.3 Modales UI reales (Morado neón actual vs. Azul invernal + Dorado farol + Bisel 2px)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-[#8aaad4] border-2 border-px-ink">
              <div className="text-xs font-bold uppercase text-[#620a1c] mb-2">Antes (Actual · Borde #6c3fd1)</div>
              <div className="pixel-panel">
                <div className="pixel-header-strip px-3 py-2 flex items-center justify-between">
                  <span className="text-sm font-bold uppercase text-px-gold">Noche · Ronda 1</span>
                  <span className="px-2 py-0.5 bg-px-bg border-2 border-px-gold text-px-gold text-xs font-bold">
                    Sambayón
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <div className="pixel-subpanel p-2.5 text-sm text-px-snow">
                    Elige un nickname y confirma tu acción secreta.
                  </div>
                  <div className="flex justify-end">
                    <button type="button" className="pixel-btn px-3 py-1.5 bg-px-grinch text-px-ink text-xs font-bold uppercase">
                      Investigar sospechoso
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#8aaad4] border-2 border-px-ink">
              <div className="text-xs font-bold uppercase text-[#144a26] mb-2">Después (Propuesta · Azul plaza #3d5285 + Bisel)</div>
              <div
                style={{
                  backgroundColor: '#16203c',
                  border: '3px solid #3d5285',
                  boxShadow: 'inset 0 2px 0 #6c88bd, 4px 4px 0 #070314'
                }}
              >
                <div
                  className="px-3 py-2 flex items-center justify-between"
                  style={{
                    backgroundColor: '#20315a',
                    borderBottom: '2px solid #f7c948',
                    boxShadow: 'inset 0 2px 0 #4d6ca4'
                  }}
                >
                  <span className="text-sm font-bold uppercase text-px-gold">Noche · Ronda 1</span>
                  <span className="px-2 py-0.5 bg-[#101830] border-2 border-px-gold text-px-gold text-xs font-bold">
                    Sambayón
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <div
                    className="p-2.5 text-sm text-px-snow"
                    style={{
                      backgroundColor: '#101830',
                      border: '2px solid #3d5285'
                    }}
                  >
                    Elige un nickname y confirma tu acción secreta.
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="pixel-btn px-3 py-1.5 bg-px-grinch text-px-ink text-xs font-bold uppercase"
                    >
                      Investigar sospechoso
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ROW 4: 2.4 RoleFace Framing + 2.6 Back Outfit Details */}
        <section className="pixel-panel p-4 space-y-3">
          <div className="text-sm font-bold uppercase text-px-gold">
            2.4 Encuadre centrado de RoleFace + 2.6 Detalle en vista espalda (parka_piel y overol_invernal)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#ff7888]">Antes (RoleFace actual + Espaldas actuales)</div>
              <RealCanvasCard
                w={260}
                h={92}
                draw={(ctx) => {
                  ctx.fillStyle = '#141a34';
                  ctx.fillRect(0, 0, 260, 92);
                  (['GRINCH', 'SANTA', 'DUENDE', 'RENO'] as Role[]).forEach((r, i) => {
                    const bx = 8 + i * 38;
                    ctx.fillStyle = ROLE_THEME[r].bg;
                    ctx.fillRect(bx, 18, 34, 34);
                    ctx.drawImage(getRoleFaceCanvas(r), 5, 0, 34, 34, bx, 18, 34, 34);
                    ctx.strokeStyle = '#0e071a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(bx, 18, 34, 34);
                  });
                  const back1 = getCharacterSprite2D(PARKA_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'back' });
                  const back2 = getCharacterSprite2D(OVEROL_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'back' });
                  ctx.drawImage(back1, 166, 16);
                  ctx.drawImage(back2, 212, 16);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#68e47c]">Después (RoleFace centrado por rol + Capucha piel y tirantes X atrás)</div>
              <RealCanvasCard
                w={260}
                h={92}
                draw={(ctx) => {
                  ctx.fillStyle = '#141a34';
                  ctx.fillRect(0, 0, 260, 92);
                  const cropY: Record<Role, number> = { GRINCH: 3, SANTA: 5, DUENDE: 2, RENO: 2 };
                  (['GRINCH', 'SANTA', 'DUENDE', 'RENO'] as Role[]).forEach((r, i) => {
                    const bx = 8 + i * 38;
                    ctx.fillStyle = ROLE_THEME[r].bg;
                    ctx.fillRect(bx, 18, 34, 34);
                    const full = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: r, frame: 0, facing: 'front' });
                    ctx.drawImage(full, 5, cropY[r], 34, 34, bx, 18, 34, 34);
                    ctx.strokeStyle = '#0e071a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(bx, 18, 34, 34);
                  });
                  const back1 = getCharacterSprite2D(PARKA_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'back' });
                  const back2 = getCharacterSprite2D(OVEROL_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'back' });
                  ctx.drawImage(back1, 166, 16);
                  // Preview enhanced fur-trimmed hood hanging on parka back
                  ctx.fillStyle = '#0e071a';
                  ctx.fillRect(166 + 13, 16 + 26, 18, 9);
                  ctx.fillStyle = '#186670';
                  ctx.fillRect(166 + 14, 16 + 28, 16, 6);
                  ctx.fillStyle = '#ffffff';
                  ctx.fillRect(166 + 14, 16 + 26, 16, 3);
                  ctx.fillStyle = '#bad0ea';
                  ctx.fillRect(166 + 15, 16 + 28, 14, 1);

                  ctx.drawImage(back2, 212, 16);
                  // Preview crossed overall straps on back
                  for (let k = 0; k < 10; k += 1) {
                    ctx.fillStyle = '#425c98';
                    ctx.fillRect(212 + 16 + k, 16 + 29 + Math.floor(k * 0.9), 2, 2);
                    ctx.fillRect(212 + 26 - k, 16 + 29 + Math.floor(k * 0.9), 2, 2);
                  }
                  ctx.fillStyle = '#f7c948';
                  ctx.fillRect(212 + 21, 16 + 33, 2, 2);
                }}
              />
            </div>
          </div>
        </section>

        {/* ROW 5: B + 2.7 SANTA_FOUND + 2.8 DUENDE_SAVED */}
        <section className="pixel-panel p-4 space-y-3">
          <div className="text-sm font-bold uppercase text-px-gold">
            B (Marco de cámara) + 2.7 SANTA_FOUND (Luz cenital y sombra de barrotes) + 2.8 DUENDE_SAVED (Pulso dorado)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#68e47c]">Después · SANTA_FOUND con marco de cámara, luz cenital y sombra de rejas</div>
              <RealCanvasCard
                w={280}
                h={136}
                draw={(ctx, W, H, t) => {
                  // Prison wall
                  ctx.fillStyle = '#202330';
                  ctx.fillRect(0, 0, W, H);
                  for (let row = 0; row * 14 < H; row += 1) {
                    const y = row * 14;
                    const off = row % 2 === 0 ? 0 : 12;
                    for (let x = -off; x < W; x += 24) {
                      const base = ((row * 31 + x * 17) & 7) < 3 ? '#444a5c' : '#52596e';
                      ctx.fillStyle = base;
                      ctx.fillRect(x + 1, y + 1, 22, 12);
                      ctx.fillStyle = '#737d96';
                      ctx.fillRect(x + 2, y + 1, 19, 2);
                    }
                  }
                  // Overhead prison spotlight cone (2.7)
                  for (let s = 0; s < 14; s += 1) {
                    const hw = 34 + s * 6;
                    ctx.fillStyle = 'rgba(255, 240, 168, 0.08)';
                    ctx.fillRect(W / 2 - hw, s * 10, hw * 2, 10);
                  }
                  // Real Grinch sprite scaled 3x
                  const sp = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: 'GRINCH', frame: 0, facing: 'front' });
                  const ox = Math.round(W / 2 - (44 * 3) / 2);
                  const oy = 24;
                  ctx.drawImage(sp, 0, 0, 44, 38, ox, oy, 44 * 3, 38 * 3);
                  // Angry brows & frown
                  const sr = (sx: number, sy: number, sw: number, sh: number, col: string) => {
                    ctx.fillStyle = col;
                    ctx.fillRect(ox + sx * 3, oy + sy * 3, sw * 3, sh * 3);
                  };
                  sr(15, 16, 2, 1, '#0e071a'); sr(17, 17, 2, 1, '#0e071a'); sr(19, 18, 1, 1, '#0e071a');
                  sr(27, 16, 2, 1, '#0e071a'); sr(25, 17, 2, 1, '#0e071a'); sr(24, 18, 1, 1, '#0e071a');
                  sr(17, 23, 10, 4, '#58ce52'); sr(19, 24, 6, 1, '#0e071a'); sr(18, 25, 2, 1, '#0e071a'); sr(24, 25, 2, 1, '#0e071a');
                  // Cast bar shadows on Grinch + iron bars (2.7)
                  [32, 86, 140, 194, 248].forEach((bx) => {
                    ctx.fillStyle = 'rgba(10, 12, 24, 0.42)';
                    ctx.fillRect(bx + 5, 0, 5, H);
                    ctx.fillStyle = '#0e071a'; ctx.fillRect(bx - 5, 0, 10, H);
                    ctx.fillStyle = '#2a3044'; ctx.fillRect(bx - 4, 0, 8, H);
                    ctx.fillStyle = '#525c7a'; ctx.fillRect(bx - 3, 0, 4, H);
                    ctx.fillStyle = '#9aa6c8'; ctx.fillRect(bx - 2, 0, 2, H);
                  });
                  // Pixel camera zoom frame corners (Proposal B)
                  const pulse = Math.sin(t * 4) > 0 ? '#f7c948' : '#ffe68a';
                  ctx.fillStyle = '#0e071a';
                  ctx.fillRect(4, 4, 18, 5); ctx.fillRect(4, 4, 5, 18);
                  ctx.fillRect(W - 22, 4, 18, 5); ctx.fillRect(W - 9, 4, 5, 18);
                  ctx.fillRect(4, H - 9, 18, 5); ctx.fillRect(4, H - 22, 5, 18);
                  ctx.fillRect(W - 22, H - 9, 18, 5); ctx.fillRect(W - 9, H - 22, 5, 18);
                  ctx.fillStyle = pulse;
                  ctx.fillRect(5, 5, 16, 3); ctx.fillRect(5, 5, 3, 16);
                  ctx.fillRect(W - 21, 5, 16, 3); ctx.fillRect(W - 8, 5, 3, 16);
                  ctx.fillRect(5, H - 8, 16, 3); ctx.fillRect(5, H - 21, 3, 16);
                  ctx.fillRect(W - 21, H - 8, 16, 3); ctx.fillRect(W - 8, H - 21, 3, 16);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#68e47c]">Después · DUENDE_SAVED con pulso dorado en bola mágica (2.8)</div>
              <RealCanvasCard
                w={280}
                h={136}
                draw={(ctx, W, H, t) => {
                  drawSnowySpotlightBackdrop2D(ctx, W, H);
                  const footY = H - 14;
                  const tree = getRoundedWinterTreeCanvas('md', 1);
                  const peek = Math.round(Math.sin(t * 2.4) * 8);
                  const gSp = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: 'GRINCH', frame: 0, facing: 'right' });
                  const dSp = getCharacterSprite2D(DARK_SKIN_AVATAR, { alive: true, roleOverlay: 'DUENDE', frame: 2, facing: 'right' });
                  const pSp = getCharacterSprite2D(LIGHT_AVATAR, { alive: true, roleOverlay: null, frame: 0, facing: 'front' });
                  ctx.drawImage(gSp, Math.round(60 + peek - SPRITE_W / 2), footY - 2 - SPRITE_H);
                  ctx.drawImage(tree, 18, footY - tree.height + 6);
                  ctx.drawImage(dSp, Math.round(146 - SPRITE_W / 2), footY - SPRITE_H);
                  ctx.drawImage(pSp, Math.round(206 - SPRITE_W / 2), footY - SPRITE_H);
                  // Magic sphere + golden shield pulse when Grinch peeks out!
                  const r = 34;
                  const cx = 206;
                  const cy = footY - 32;
                  const pulseGold = Math.max(0, Math.sin(t * 2.4));
                  ctx.fillStyle = `rgba(61, 242, 230, ${0.22 + pulseGold * 0.14})`;
                  for (let y = -r; y <= r; y += 2) {
                    const half = Math.round(Math.sqrt(Math.max(0, r * r - y * y)));
                    ctx.fillRect(cx - half, cy + y, half * 2, 2);
                  }
                  for (let a = 0; a < 48; a += 1) {
                    const ang = (a / 48) * Math.PI * 2;
                    ctx.fillStyle = pulseGold > 0.45 && a % 2 === 0 ? '#fff6a6' : a % 2 === 0 ? '#3df2e6' : '#f7c948';
                    ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 2, 2);
                  }
                  // Expanding golden block shockwave arc on left side of sphere
                  if (pulseGold > 0.2) {
                    const wr = Math.round(r + 2 + pulseGold * 7);
                    for (let a = -10; a <= 10; a += 2) {
                      const ang = Math.PI + a * 0.08;
                      ctx.fillStyle = '#f7c948';
                      ctx.fillRect(Math.round(cx + Math.cos(ang) * wr), Math.round(cy + Math.sin(ang) * wr), 2, 2);
                    }
                  }
                }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
