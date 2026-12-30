import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/SoundEngine';

const ChimneyAuroraCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = 280;
    const H = 140;
    c.width = W;
    c.height = H;

    const snow = Array.from({ length: 46 }, (_, i) => ({
      x: (i * 37) % W,
      y: (i * 23) % H,
      speed: 14 + (i % 4) * 5,
      drift: i * 0.8
    }));

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const footY = H - 14;
      ctx.imageSmoothingEnabled = false;

      // Deep starry night sky (NO moon/clock)
      ctx.fillStyle = '#0d1030';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#161e4e';
      ctx.fillRect(0, 48, W, 44);
      for (let i = 0; i < 28; i += 1) {
        const sx = ((i * 53 + 11) % (W - 8)) + 4;
        const sy = ((i * 19 + 5) % 66) + 3;
        ctx.fillStyle = i % 4 === 0 ? '#f7c948' : '#ecf8ff';
        ctx.fillRect(sx, sy, 1, 1);
      }

      // Flowing pixel aurora borealis ribbons across the night sky
      for (let x = 0; x < W; x += 4) {
        const y1 = Math.round(22 + Math.sin(x * 0.038 + t * 1.3) * 8);
        const y2 = Math.round(34 + Math.cos(x * 0.03 - t * 1.1) * 7);
        ctx.fillStyle = 'rgba(76, 217, 100, 0.30)';
        ctx.fillRect(x, y1, 4, 14);
        ctx.fillStyle = 'rgba(61, 242, 230, 0.24)';
        ctx.fillRect(x, y2, 4, 10);
      }

      // Sloped snowy cabin roof rising toward center
      for (let x = 0; x < W; x += 2) {
        const dist = Math.abs(x - W / 2);
        const roofY = Math.round(80 + dist * 0.24);
        ctx.fillStyle = '#5c2c16';
        ctx.fillRect(x, roofY + 8, 2, H - roofY);
        ctx.fillStyle = '#d4e8fc';
        ctx.fillRect(x, roofY + 3, 2, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, roofY, 2, 4);
      }

      // Brick chimney + kicking Grinch legs disappearing inside
      const cx = Math.floor(W / 2);
      const cy = footY - 58;
      const kick = Math.round(Math.sin(t * 8) * 5);

      // Left leg & boot
      ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 18, cy - 22 + kick, 12, 26);
      ctx.fillStyle = '#58ce52'; ctx.fillRect(cx - 16, cy - 12 + kick, 8, 16);
      ctx.fillStyle = '#d81e38'; ctx.fillRect(cx - 17, cy - 20 + kick, 10, 9);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 17, cy - 12 + kick, 10, 3);

      // Right leg & boot
      ctx.fillStyle = '#0e071a'; ctx.fillRect(cx + 6, cy - 22 - kick, 12, 26);
      ctx.fillStyle = '#58ce52'; ctx.fillRect(cx + 8, cy - 12 - kick, 8, 16);
      ctx.fillStyle = '#d81e38'; ctx.fillRect(cx + 7, cy - 20 - kick, 10, 9);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 7, cy - 12 - kick, 10, 3);

      // Brick chimney body
      ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 34, cy, 68, 60);
      ctx.fillStyle = '#9a362c'; ctx.fillRect(cx - 32, cy + 2, 64, 56);
      for (let r = 0; r < 6; r += 1) {
        const by = cy + 6 + r * 8;
        ctx.fillStyle = '#5c1e1c'; ctx.fillRect(cx - 32, by, 64, 1);
        for (let bx = cx - 28 + (r % 2) * 8; bx < cx + 28; bx += 16) {
          ctx.fillRect(bx, by, 1, 8);
        }
      }
      // Snowy chimney rim
      ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 38, cy - 4, 76, 10);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 36, cy - 2, 72, 5);
      ctx.fillStyle = '#bad0ea'; ctx.fillRect(cx - 36, cy + 3, 72, 2);

      // "404" pixel plaque on chimney
      ctx.fillStyle = '#0e071a'; ctx.fillRect(cx - 18, cy + 20, 36, 18);
      ctx.fillStyle = '#f7c948'; ctx.fillRect(cx - 16, cy + 22, 32, 14);
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(cx - 12, cy + 25, 2, 5); ctx.fillRect(cx - 12, cy + 29, 6, 2); ctx.fillRect(cx - 8, cy + 25, 2, 8);
      ctx.fillRect(cx - 3, cy + 25, 6, 2); ctx.fillRect(cx - 3, cy + 31, 6, 2); ctx.fillRect(cx - 3, cy + 25, 2, 8); ctx.fillRect(cx + 1, cy + 25, 2, 8);
      ctx.fillRect(cx + 6, cy + 25, 2, 5); ctx.fillRect(cx + 6, cy + 29, 6, 2); ctx.fillRect(cx + 10, cy + 25, 2, 8);

      // Falling winter snow
      snow.forEach((f) => {
        f.y = (f.y + f.speed * 0.016) % H;
        f.x = (f.x + Math.sin(t * 1.5 + f.drift) * 0.35 + W) % W;
        ctx.fillStyle = '#ecf8ff';
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-[560px] mx-auto aspect-[280/140] bg-px-bg border-2 border-px-ink overflow-hidden">
      <canvas ref={ref} className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />
    </div>
  );
};

export const NotFoundPage: React.FC = () => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-px-ink/75">
    <div className="pixel-panel animate-pixel-in w-full max-w-xl">
      <div className="pixel-header-strip px-4 py-3 flex items-center justify-between">
        <span className="font-pixelTitle text-sm sm:text-base uppercase text-px-gold">
          Error 404
        </span>
        <span className="px-2 py-0.5 bg-px-bg border-2 border-px-grinch text-px-grinch font-pixelTitle text-xs">
          404
        </span>
      </div>
      <div className="p-4 sm:p-5 space-y-4">
        <ChimneyAuroraCanvas />
        <div className="pixel-subpanel p-3.5 text-center">
          <p className="text-base sm:text-lg font-bold text-px-grinch">
            El Grinch se llevó esta página
          </p>
        </div>
        <a
          href="/"
          onClick={() => soundEngine.clayTap()}
          className="pixel-btn block w-full text-center py-2.5 bg-px-gold text-px-ink font-pixelTitle text-sm font-bold uppercase"
        >
          Volver al Polo Norte
        </a>
      </div>
    </div>
  </div>
);
