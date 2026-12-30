import React, { useEffect, useRef } from 'react';
import { AvatarTraits } from '../../../shared/types';
import { getCharacterSprite2D, SPRITE_H, SPRITE_W } from '../scene/pixelArt2D';
import { getRoundedWinterTreeCanvas } from '../scene/circularPlaza2D';

const BASE_AVATAR: AvatarTraits = {
  skinTone: '#f1c7a5',
  bodyColor: '#b93838',
  hairStyle: 'p2_despeinado',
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

type Grinch404Variant = 'sack_run' | 'rope_pull' | 'footprints_eyes' | 'chimney' | 'cut_lights';

function drawStars(ctx: CanvasRenderingContext2D, W: number, maxY: number) {
  for (let i = 0; i < 24; i += 1) {
    const sx = ((i * 53 + 11) % (W - 8)) + 4;
    const sy = ((i * 19 + 5) % Math.max(8, maxY - 6)) + 3;
    ctx.fillStyle = i % 4 === 0 ? '#f7c948' : '#ecf8ff';
    ctx.fillRect(sx, sy, 1, 1);
  }
}

// 1. Snowy rooftop under full moon & northern lights (aurora borealis)
function drawAuroraRooftopBg(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  ctx.fillStyle = '#0d1030';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141b48';
  ctx.fillRect(0, 44, W, 42);
  drawStars(ctx, W, 74);

  // Flowing pixel aurora ribbons
  for (let x = 0; x < W; x += 4) {
    const y1 = Math.round(24 + Math.sin(x * 0.04 + t * 1.3) * 8);
    const y2 = Math.round(36 + Math.cos(x * 0.03 - t * 1.1) * 7);
    ctx.fillStyle = 'rgba(76, 217, 100, 0.28)';
    ctx.fillRect(x, y1, 4, 14);
    ctx.fillStyle = 'rgba(61, 242, 230, 0.24)';
    ctx.fillRect(x, y2, 4, 10);
  }

  // Big bright full moon
  const mx = 44;
  const my = 28;
  ctx.fillStyle = 'rgba(255, 244, 180, 0.22)';
  ctx.fillRect(mx - 15, my - 15, 30, 30);
  ctx.fillStyle = '#fff5c0';
  ctx.fillRect(mx - 10, my - 10, 20, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx - 8, my - 8, 12, 12);
  ctx.fillStyle = '#e4d498';
  ctx.fillRect(mx + 2, my + 1, 5, 4);

  // Distant snowy hills & village silhouettes
  ctx.fillStyle = '#1e2c5a';
  ctx.fillRect(0, 78, W, 20);
  [26, 86, 152, 214].forEach((hx, i) => {
    ctx.fillStyle = '#151e42';
    ctx.fillRect(hx, 68 - (i % 2) * 6, 22, 20);
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(hx + 6, 74 - (i % 2) * 6, 4, 4);
    ctx.fillRect(hx + 13, 74 - (i % 2) * 6, 4, 4);
  });

  // Foreground snow-covered wooden shingle rooftop
  ctx.fillStyle = '#0e071a';
  ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = '#5c2c16';
  ctx.fillRect(0, H - 22, W, 22);
  for (let rx = 0; rx < W; rx += 16) {
    ctx.fillStyle = '#7c4426';
    ctx.fillRect(rx + 1, H - 20, 14, 8);
    ctx.fillRect(rx + 9, H - 10, 14, 8);
  }
  // Thick fluffy snow blanket along roof ridge
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, H - 29, W, 6);
  ctx.fillStyle = '#d4e8fc';
  ctx.fillRect(0, H - 23, W, 3);
  for (let sx = 6; sx < W; sx += 22) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, H - 22, 10, 4);
  }
}

// 2. Grinch's icy cave on Mount Crumpit
function drawGrinchCaveBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = '#12182c';
  ctx.fillRect(0, 0, W, H);
  // Deep cave rock walls + eerie emerald glow on right (Grinch's lair)
  ctx.fillStyle = '#1e2844';
  ctx.fillRect(0, 0, W, H - 26);
  ctx.fillStyle = '#2c395c';
  for (let rx = 0; rx < W; rx += 26) {
    ctx.fillRect(rx, 0, 22, 22 + ((rx * 7) % 16));
  }
  // Emerald cave glow emanating from right cavern
  ctx.fillStyle = 'rgba(76, 217, 100, 0.14)';
  ctx.fillRect(156, 24, 104, 84);
  ctx.fillStyle = 'rgba(76, 217, 100, 0.18)';
  ctx.fillRect(192, 36, 68, 66);

  // Hanging icicles along ceiling
  for (let ix = 10; ix < W; ix += 18) {
    const ih = 12 + ((ix * 13) % 18);
    ctx.fillStyle = '#0e071a';
    ctx.fillRect(ix - 1, 0, 8, ih + 1);
    ctx.fillStyle = '#8cc8f8';
    ctx.fillRect(ix, 0, 6, ih);
    ctx.fillStyle = '#ecf8ff';
    ctx.fillRect(ix + 1, 0, 2, ih - 3);
  }

  // Rocky snow-dusted cave floor
  ctx.fillStyle = '#0e071a';
  ctx.fillRect(0, H - 28, W, 28);
  ctx.fillStyle = '#36466b';
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = '#8eaad4';
  ctx.fillRect(0, H - 26, 150, 8);
  ctx.fillStyle = '#c8dff8';
  ctx.fillRect(0, H - 26, 118, 4);
}

// 3. Deep midnight snowy pine forest clearing
function drawDeepForestBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = '#0c122e';
  ctx.fillRect(0, 0, W, 62);
  drawStars(ctx, W, 52);

  // Distant layered dark forest silhouettes
  for (let x = -8; x < W + 16; x += 22) {
    const h = 28 + ((x * 17) % 18);
    ctx.fillStyle = '#142244';
    ctx.fillRect(x, 62 - h, 18, h);
    ctx.fillStyle = '#1c3056';
    ctx.fillRect(x + 3, 62 - h - 6, 12, 8);
  }
  // Midground trees
  [24, 96, 154, 240].forEach((tx, idx) => {
    const tree = getRoundedWinterTreeCanvas('sm', (idx % 4) as 0 | 1 | 2 | 3);
    ctx.drawImage(tree, tx - Math.floor(tree.width / 2), 82 - tree.height);
  });
  // Deep snowy forest floor with gentle drifts
  ctx.fillStyle = '#9bb8e2';
  ctx.fillRect(0, 62, W, H - 62);
  ctx.fillStyle = '#b8d4f4';
  ctx.fillRect(0, 74, W, H - 74);
  ctx.fillStyle = '#d8ecff';
  ctx.fillRect(24, 88, 172, 26);
}

// 4. Cozy pitched cabin rooftop at night (for chimney escape)
function drawCabinRoofBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = '#101438';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b2256';
  ctx.fillRect(0, 48, W, 40);
  drawStars(ctx, W, 68);
  // Crescent moon on left
  ctx.fillStyle = '#f7c948';
  ctx.fillRect(28, 18, 14, 14);
  ctx.fillStyle = '#101438';
  ctx.fillRect(32, 16, 12, 12);

  // Sloped snowy cabin roof rising toward center
  for (let x = 0; x < W; x += 2) {
    const dist = Math.abs(x - W / 2);
    const roofY = Math.round(76 + dist * 0.24);
    ctx.fillStyle = '#5c2c16';
    ctx.fillRect(x, roofY + 8, 2, H - roofY);
    ctx.fillStyle = '#d4e8fc';
    ctx.fillRect(x, roofY + 3, 2, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, roofY, 2, 4);
  }
}

// 5. Santa's warm wooden workshop wall exterior (for cut 404 Christmas lights)
function drawWorkshopWallBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  // Warm log cabin wood planks
  ctx.fillStyle = '#5c301c';
  ctx.fillRect(0, 0, W, H - 22);
  for (let y = 0; y < H - 22; y += 12) {
    ctx.fillStyle = '#784226';
    ctx.fillRect(0, y + 1, W, 9);
    ctx.fillStyle = '#925634';
    ctx.fillRect(0, y + 1, W, 2);
    ctx.fillStyle = '#3c1c12';
    ctx.fillRect(0, y + 10, W, 2);
  }
  // Snow-draped eaves at very top
  ctx.fillStyle = '#0e071a';
  ctx.fillRect(0, 0, W, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, 7);
  ctx.fillStyle = '#d4e8fc';
  ctx.fillRect(0, 7, W, 3);

  // Cozy glowing workshop window on the left
  const wx = 18;
  const wy = 42;
  ctx.fillStyle = '#0e071a'; ctx.fillRect(wx - 2, wy - 2, 44, 42);
  ctx.fillStyle = '#f7c948'; ctx.fillRect(wx, wy, 40, 38);
  ctx.fillStyle = '#fff6a6'; ctx.fillRect(wx + 2, wy + 2, 16, 16);
  ctx.fillStyle = '#3c1c12';
  ctx.fillRect(wx + 18, wy, 4, 38);
  ctx.fillRect(wx, wy + 17, 40, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(wx - 3, wy + 36, 46, 5); // snowy sill

  // Snowy ground strip at bottom
  ctx.fillStyle = '#0e071a'; ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = '#b8d4f4'; ctx.fillRect(0, H - 22, W, 22);
  ctx.fillStyle = '#ecf8ff'; ctx.fillRect(0, H - 22, W, 6);
}

const Grinch404Stage: React.FC<{ variant: Grinch404Variant }> = ({ variant }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = 260;
    const H = 128;
    c.width = W;
    c.height = H;

    const snow = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 37) % W,
      y: (i * 23) % H,
      speed: 12 + (i % 4) * 4,
      drift: i * 0.8
    }));

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const footY = H - 14;
      ctx.imageSmoothingEnabled = false;

      if (variant === 'sack_run') {
        drawAuroraRooftopBg(ctx, W, H, t);
        const roofFootY = H - 22;
        const cycle = (t * 48) % (W + 90);
        const gx = Math.round(cycle - 45);
        const bounce = Math.round(Math.abs(Math.sin(t * 10)) * 4);
        const frame: 0 | 1 | 2 = Math.floor(t * 6) % 2 === 0 ? 1 : 2;
        const sp = getCharacterSprite2D(BASE_AVATAR, { alive: true, roleOverlay: 'GRINCH', frame, facing: 'right' });

        // Floating stolen pages trailing behind
        for (let p = 0; p < 3; p += 1) {
          const px = gx - 24 - p * 18 + Math.round(Math.sin(t * 4 + p) * 3);
          const py = roofFootY - 34 - p * 6 + Math.round(Math.cos(t * 5 + p) * 4);
          if (px > 4 && px < W - 12) {
            ctx.fillStyle = '#0e071a'; ctx.fillRect(px - 1, py - 1, 10, 12);
            ctx.fillStyle = '#fbf4df'; ctx.fillRect(px, py, 8, 10);
            ctx.fillStyle = '#8aa8d6'; ctx.fillRect(px + 1, py + 3, 6, 1); ctx.fillRect(px + 1, py + 6, 5, 1);
          }
        }
        // Big lumpy sack slung over Grinch's back
        const sx = gx - 26;
        const sy = roofFootY - 48 - bounce;
        ctx.fillStyle = '#0e071a'; ctx.fillRect(sx - 1, sy - 1, 26, 26);
        ctx.fillStyle = '#8c4c2a'; ctx.fillRect(sx, sy, 24, 24);
        ctx.fillStyle = '#b87042'; ctx.fillRect(sx + 2, sy + 2, 12, 14);
        ctx.fillStyle = '#5c2c16'; ctx.fillRect(sx + 16, sy + 6, 8, 16);
        ctx.fillStyle = '#f7c948'; ctx.fillRect(sx + 18, sy + 4, 6, 3);
        ctx.fillStyle = 'rgba(18, 22, 52, 0.55)';
        ctx.fillRect(gx - 13, roofFootY - 2, 26, 4);
        ctx.drawImage(sp, Math.round(gx - SPRITE_W / 2), Math.round(roofFootY - SPRITE_H - bounce));
      } else if (variant === 'rope_pull') {
        drawGrinchCaveBg(ctx, W, H);
        const tug = Math.sin(t * 4.5);
        const pullShift = Math.round(tug * 10);
        const pageX = 36 + pullShift;
        const pageY = footY - 54;
        ctx.fillStyle = '#0e071a'; ctx.fillRect(pageX - 2, pageY - 2, 72, 46);
        ctx.fillStyle = '#fbf4df'; ctx.fillRect(pageX, pageY, 68, 42);
        ctx.fillStyle = '#e83b4a'; ctx.fillRect(pageX, pageY, 68, 10);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(pageX + 4, pageY + 3, 20, 4);
        ctx.fillStyle = '#1c1228';
        const px = pageX + 14;
        const py = pageY + 18;
        ctx.fillRect(px, py, 3, 9); ctx.fillRect(px, py + 7, 10, 3); ctx.fillRect(px + 7, py, 3, 14);
        ctx.fillRect(px + 15, py, 10, 3); ctx.fillRect(px + 15, py + 11, 10, 3); ctx.fillRect(px + 15, py, 3, 14); ctx.fillRect(px + 22, py, 3, 14);
        ctx.fillRect(px + 30, py, 3, 9); ctx.fillRect(px + 30, py + 7, 10, 3); ctx.fillRect(px + 37, py, 3, 14);

        const gx = 198 + Math.round(tug * 6);
        ctx.fillStyle = '#0e071a'; ctx.fillRect(pageX + 68, footY - 32, gx - (pageX + 68), 4);
        ctx.fillStyle = '#f7c948'; ctx.fillRect(pageX + 68, footY - 31, gx - (pageX + 68), 2);

        const sp = getCharacterSprite2D(BASE_AVATAR, { alive: true, roleOverlay: 'GRINCH', frame: tug > 0 ? 2 : 1, facing: 'left' });
        ctx.fillStyle = 'rgba(10, 14, 30, 0.65)';
        ctx.fillRect(gx - 13, footY - 2, 26, 4);
        ctx.drawImage(sp, Math.round(gx - SPRITE_W / 2), Math.round(footY - SPRITE_H));
      } else if (variant === 'footprints_eyes') {
        drawDeepForestBg(ctx, W, H);
        const bx = 46;
        const by = footY - 20;
        ctx.fillStyle = 'rgba(18, 22, 52, 0.5)'; ctx.fillRect(bx - 2, footY - 2, 34, 5);
        ctx.fillStyle = '#0e071a'; ctx.fillRect(bx - 1, by - 1, 28, 20);
        ctx.fillStyle = '#d81e38'; ctx.fillRect(bx, by, 26, 18);
        ctx.fillStyle = '#4a0c18'; ctx.fillRect(bx + 2, by + 1, 22, 6);
        ctx.fillStyle = '#f7c948'; ctx.fillRect(bx + 11, by + 7, 4, 11);
        ctx.fillStyle = '#0e071a'; ctx.fillRect(bx + 30, footY - 9, 24, 9);
        ctx.fillStyle = '#ff5466'; ctx.fillRect(bx + 31, footY - 8, 22, 7);
        ctx.fillStyle = '#f7c948'; ctx.fillRect(bx + 40, footY - 8, 4, 7);

        for (let i = 0; i < 6; i += 1) {
          const fx = 100 + i * 16;
          const fy = footY - 4 - (i % 2) * 4;
          const active = Math.floor(t * 3) % 7 >= i;
          ctx.fillStyle = active ? '#4cd964' : '#7e9ed0';
          ctx.fillRect(fx, fy, 6, 3);
          ctx.fillRect(fx + 5, fy - 1, 2, 2);
        }

        const tree = getRoundedWinterTreeCanvas('lg', 0);
        const tx = 180;
        const ty = footY - tree.height + 6;
        ctx.drawImage(tree, tx, ty);
        if ((t % 3.2) <= 3.0) {
          const ex = tx + 26;
          const ey = ty + 46;
          ctx.fillStyle = '#0e071a'; ctx.fillRect(ex - 2, ey - 2, 20, 8);
          ctx.fillStyle = '#ffea48'; ctx.fillRect(ex, ey, 6, 4); ctx.fillRect(ex + 10, ey, 6, 4);
          ctx.fillStyle = '#0e071a'; ctx.fillRect(ex + 2, ey + 1, 2, 2); ctx.fillRect(ex + 12, ey + 1, 2, 2);
        }
      } else if (variant === 'chimney') {
        drawCabinRoofBg(ctx, W, H);
        const cx = W / 2;
        const cy = footY - 56;
        const kick = Math.round(Math.sin(t * 8) * 5);
        ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 18, cy - 22 + kick, 12, 26);
        ctx.fillStyle = '#58ce52'; ctx.fillRect(cx - 16, cy - 12 + kick, 8, 16);
        ctx.fillStyle = '#d81e38'; ctx.fillRect(cx - 17, cy - 20 + kick, 10, 9);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 17, cy - 12 + kick, 10, 3);

        ctx.fillStyle = '#0e071a'; ctx.fillRect(cx + 6, cy - 22 - kick, 12, 26);
        ctx.fillStyle = '#58ce52'; ctx.fillRect(cx + 8, cy - 12 - kick, 8, 16);
        ctx.fillStyle = '#d81e38'; ctx.fillRect(cx + 7, cy - 20 - kick, 10, 9);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 7, cy - 12 - kick, 10, 3);

        ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 32, cy, 64, 58);
        ctx.fillStyle = '#9a362c'; ctx.fillRect(cx - 30, cy + 2, 60, 54);
        for (let r = 0; r < 6; r += 1) {
          const by = cy + 6 + r * 8;
          ctx.fillStyle = '#5c1e1c'; ctx.fillRect(cx - 30, by, 60, 1);
          for (let bx = cx - 26 + (r % 2) * 8; bx < cx + 26; bx += 16) ctx.fillRect(bx, by, 1, 8);
        }
        ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 36, cy - 4, 72, 10);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 34, cy - 2, 68, 5);
        ctx.fillStyle = '#bad0ea'; ctx.fillRect(cx - 34, cy + 3, 68, 2);

        ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 18, cy + 20, 36, 18);
        ctx.fillStyle = '#f7c948'; ctx.fillRect(cx - 16, cy + 22, 32, 14);
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(cx - 12, cy + 25, 2, 5); ctx.fillRect(cx - 12, cy + 29, 6, 2); ctx.fillRect(cx - 8, cy + 25, 2, 8);
        ctx.fillRect(cx - 3, cy + 25, 6, 2); ctx.fillRect(cx - 3, cy + 31, 6, 2); ctx.fillRect(cx - 3, cy + 25, 2, 8); ctx.fillRect(cx + 1, cy + 25, 2, 8);
        ctx.fillRect(cx + 6, cy + 25, 2, 5); ctx.fillRect(cx + 6, cy + 29, 6, 2); ctx.fillRect(cx + 10, cy + 25, 2, 8);
      } else {
        drawWorkshopWallBg(ctx, W, H);
        const flickerOff = Math.sin(t * 7) > 0.25;
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(68, 26, 130, 2);
        ctx.fillRect(196, 26, 2, 60);

        const drawLitDigit = (ox: number, pattern: string[], col: string) => {
          pattern.forEach((row, ry) => {
            for (let rx = 0; rx < row.length; rx += 1) {
              if (row[rx] !== '1') continue;
              const bx = ox + rx * 6;
              const by = 24 + ry * 6;
              ctx.fillStyle = '#0e071a';
              ctx.fillRect(bx - 1, by - 1, 5, 5);
              ctx.fillStyle = flickerOff ? '#3a4262' : col;
              ctx.fillRect(bx, by, 3, 3);
              if (!flickerOff) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(bx, by, 1, 1);
              }
            }
          });
        };
        const d4 = ['1001', '1001', '1111', '0001', '0001'];
        const d0 = ['1111', '1001', '1001', '1001', '1111'];
        drawLitDigit(74, d4, '#ff5466');
        drawLitDigit(114, d0, '#f7c948');
        drawLitDigit(154, d4, '#3df2e6');

        const gx = 212;
        const sp = getCharacterSprite2D(BASE_AVATAR, { alive: true, roleOverlay: 'GRINCH', frame: flickerOff ? 2 : 0, facing: 'left' });
        ctx.fillStyle = 'rgba(18, 22, 52, 0.55)';
        ctx.fillRect(gx - 13, footY - 2, 26, 4);
        ctx.drawImage(sp, Math.round(gx - SPRITE_W / 2), Math.round(footY - SPRITE_H));

        if (flickerOff) {
          for (let s = 0; s < 6; s += 1) {
            const ang = t * 8 + s * 1.1;
            ctx.fillStyle = s % 2 === 0 ? '#fff6a6' : '#3df2e6';
            ctx.fillRect(Math.round(196 + Math.cos(ang) * 10), Math.round(86 + Math.sin(ang) * 8), 2, 2);
          }
        }
      }

      if (variant !== 'rope_pull') {
        snow.forEach((f) => {
          f.y = (f.y + f.speed * 0.016) % H;
          f.x = (f.x + Math.sin(t * 1.5 + f.drift) * 0.3 + W) % W;
          ctx.fillStyle = '#ecf8ff';
          ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
        });
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [variant]);

  return (
    <canvas
      ref={ref}
      className="w-full block border-2 border-px-ink"
      style={{ aspectRatio: '260/128', imageRendering: 'pixelated' }}
    />
  );
};

const PROPOSALS: Array<{
  id: string;
  label: string;
  variant: Grinch404Variant;
  sub: string;
}> = [
  {
    id: 'A',
    label: 'A · Tejado + Aurora Boreal',
    variant: 'sack_run',
    sub: 'Fuga por el tejado nevado bajo la luna y la aurora con la bolsa de páginas.'
  },
  {
    id: 'B',
    label: 'B · Cueva helada del Grinch',
    variant: 'rope_pull',
    sub: 'El Grinch arrastra el cartel 404 hacia su cueva con estalactitas de hielo.'
  },
  {
    id: 'C',
    label: 'C · Bosque profundo nocturno',
    variant: 'footprints_eyes',
    sub: 'Caja vacía, huellas verdes y ojos amarillos brillando en el bosque.'
  },
  {
    id: 'D',
    label: 'D · Techo de cabaña + Chimenea',
    variant: 'chimney',
    sub: 'Escape por la chimenea 404 sobre el techo nevado de la cabaña.'
  },
  {
    id: 'E',
    label: 'E · Fachada del taller de Santa',
    variant: 'cut_lights',
    sub: 'El Grinch desenchufa las luces 404 frente a la cabaña de madera.'
  }
];

export const NotFoundProposalsPreview: React.FC = () => (
  <div className="min-h-screen w-full bg-[#0e1120] text-px-snow p-4 sm:p-6 overflow-y-auto">
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="pixel-panel px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-pixelTitle text-base sm:text-lg uppercase text-px-gold">
            5 Escenografías 404: "El Grinch se llevó esta página"
          </h1>
          <p className="text-sm text-px-ice">
            Cada propuesta tiene su propia escenografía pixel art distinta.
          </p>
        </div>
        <a href="/" className="pixel-btn px-3 py-1.5 bg-px-gold text-px-ink text-xs font-bold uppercase">
          Volver al juego
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {PROPOSALS.map((p) => (
          <div key={p.id} className="pixel-panel flex flex-col">
            <div className="pixel-header-strip px-3 py-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-px-gold">{p.label}</span>
              <span className="font-pixelTitle text-xs text-px-grinch">404</span>
            </div>
            <div className="p-3 space-y-3 flex-1 flex flex-col justify-between">
              <Grinch404Stage variant={p.variant} />
              <div className="pixel-subpanel p-2.5 text-center space-y-1">
                <div className="text-sm font-bold text-px-grinch">El Grinch se llevó esta página</div>
                <p className="text-xs text-px-ice">{p.sub}</p>
              </div>
              <button
                type="button"
                className="pixel-btn w-full py-2 bg-px-gold text-px-ink text-xs font-bold uppercase"
              >
                Volver al Polo Norte
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
