import React, { useEffect, useRef, useState } from 'react';
import { AvatarTraits, GamePhase, PublicPlayer, Role } from '../../../shared/types';
import {
  getCharacterSprite2D,
  PIXEL_SIZE,
  SPRITE_H,
  SPRITE_W,
  SpriteFacing
} from './pixelArt2D';
import {
  computeCenteredPlazaSlots,
  drawCentralTreeAndGifts2D,
  drawFlyingBird2D,
  drawSnowySpotlightBackdrop2D,
  drawSpotlight2D,
  fillPixelEllipse,
  getCircularPlazaBackdropCanvas
} from './circularPlaza2D';
import { soundEngine } from '../audio/SoundEngine';

interface VillageScene2DProps {
  players: PublicPlayer[];
  myPlayerId: string;
  phase: GamePhase;
  selectedPlayerId: string | null;
  highlightedPlayerId?: string | null;
  suspectedPlayerId?: string | null;
  onSelectPlayer: (playerId: string) => void;
}

interface PositionedSprite {
  player: PublicPlayer;
  x: number; // logical center X
  footY: number; // logical feet Y
  facing: SpriteFacing;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

interface NameplateOverlay {
  id: string;
  label: string;
  leftPx: number;
  topPx: number;
  zIndex: number;
  alive: boolean;
  isMe: boolean;
  isSelected: boolean;
}

export const VillageScene2D: React.FC<VillageScene2DProps> = ({
  players,
  myPlayerId,
  phase,
  selectedPlayerId,
  highlightedPlayerId = null,
  suspectedPlayerId = null,
  onSelectPlayer
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nameplates, setNameplates] = useState<NameplateOverlay[]>([]);
  const lastPlateKeyRef = useRef('');
  const stateRef = useRef({
    players,
    myPlayerId,
    phase,
    selectedPlayerId,
    highlightedPlayerId,
    suspectedPlayerId,
    hoveredId: null as string | null,
    peekedId: null as string | null,
    hopByPlayer: new Map<string, number>(),
    hitboxes: [] as Array<{ id: string; x: number; y: number; w: number; h: number }>
  });

  stateRef.current.players = players;
  stateRef.current.myPlayerId = myPlayerId;
  stateRef.current.phase = phase;
  stateRef.current.selectedPlayerId = selectedPlayerId;
  stateRef.current.highlightedPlayerId = highlightedPlayerId;
  stateRef.current.suspectedPlayerId = suspectedPlayerId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Snowflakes in logical 2px coordinates
    const snow = Array.from({ length: 95 }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 500,
      speed: 10 + Math.random() * 14,
      drift: Math.random() * Math.PI * 2
    }));

    // 4 gentle winter birds gliding across the snowy plaza during daytime
    const birds = [
      { x: 40, y: 68, vx: 22, baseY: 68, amp: 8, phase: 0.4, species: 0 as 0 | 1 | 2 },
      { x: 320, y: 112, vx: -18, baseY: 112, amp: 10, phase: 2.1, species: 1 as 0 | 1 | 2 },
      { x: 180, y: 46, vx: 15, baseY: 46, amp: 6, phase: 3.9, species: 2 as 0 | 1 | 2 },
      { x: 460, y: 156, vx: -20, baseY: 156, amp: 7, phase: 5.2, species: 0 as 0 | 1 | 2 }
    ];

    let rafId = 0;
    let lastTime = performance.now();
    // Reusable offscreen buffer for zero-allocation night tinting on non-spotlighted sprites (1.4)
    const tintCanvas = document.createElement('canvas');
    tintCanvas.width = SPRITE_W;
    tintCanvas.height = SPRITE_H;
    const tintCtx = tintCanvas.getContext('2d')!;
    tintCtx.imageSmoothingEnabled = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width || window.innerWidth);
      const cssH = Math.max(1, rect.height || window.innerHeight);
      // Strict integer pixel scale (2x on desktop, 1x on narrow/short mobile viewports) to eliminate mixels
      const uniformPixelSize = cssW >= 640 && cssH >= 440 ? PIXEL_SIZE : 1;
      const logicalW = Math.max(1, Math.round(cssW / uniformPixelSize));
      const logicalH = Math.max(1, Math.round(cssH / uniformPixelSize));
      if (canvas.width !== logicalW || canvas.height !== logicalH) {
        canvas.width = logicalW;
        canvas.height = logicalH;
      }
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      const w = canvas.width;
      const h = canvas.height;
      const st = stateRef.current;
      // Warm festive night aesthetic in Home/Lobby, Role Reveal, Night Actions & Game Over
      const isNightAction = st.phase === 'NIGHT_ACTIONS';
      const isNightScene =
        st.phase === 'LOBBY' ||
        st.phase === 'NIGHT_ACTIONS' ||
        st.phase === 'ROLE_REVEAL' ||
        st.phase === 'GAME_OVER';

      // Static crisp 2px x 2px paved 3/4 snowy plaza with 4 diagonal paths, 3/4 cabins, snow pines & warm lamps
      const geo = getCircularPlazaBackdropCanvas(w, h, isNightScene);

      // Place the active user's avatar ALWAYS in slot 0 (top of the circle, facing 'front')
      const myIdx = st.players.findIndex((p) => p.id === st.myPlayerId);
      const orderedPlayers =
        myIdx > 0
          ? [st.players[myIdx], ...st.players.slice(0, myIdx), ...st.players.slice(myIdx + 1)]
          : st.players;

      const slots = computeCenteredPlazaSlots(geo, orderedPlayers.length);
      const positioned: PositionedSprite[] = orderedPlayers.map((player, idx) => ({
        player,
        x: slots[idx]?.x ?? geo.centerX,
        footY: slots[idx]?.footY ?? geo.centerY,
        facing: slots[idx]?.facing ?? 'front'
      }));

      // Spotlight ONLY in NIGHT_ACTIONS: it follows the selected player (then hovered, then me)
      const focusId = isNightAction ? st.selectedPlayerId || st.hoveredId || st.myPlayerId : null;
      const focusedSprite = focusId ? positioned.find((p) => p.player.id === focusId) : undefined;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(geo.canvas, 0, 0);

      // Gentle animated chimney smoke puffs rising from the northern cabins (1x1 / 2x2 logical px)
      geo.chimneys.forEach((ch, ci) => {
        for (let p = 0; p < 3; p += 1) {
          const cycle = (timeSec * 0.55 + ci * 0.45 + p * 0.33) % 1;
          const sy = Math.round(ch.y - cycle * 16);
          const sx = Math.round(ch.x + Math.sin(cycle * Math.PI * 2 + ci) * 2.2);
          ctx.fillStyle =
            cycle > 0.72
              ? isNightScene
                ? 'rgba(150, 180, 226, 0.36)'
                : 'rgba(212, 232, 252, 0.45)'
              : isNightScene
              ? '#96b4e2'
              : '#ecf8ff';
          ctx.fillRect(sx, sy, cycle < 0.5 ? 2 : 1, cycle < 0.5 ? 2 : 1);
        }
      });

      // 4A: Subtle warm lantern breath pulse & twinkling 1x1 frost sparkles across night snow
      if (isNightScene) {
        const pulse = 0.08 + 0.06 * Math.sin(timeSec * 2.4);
        const lamps: Array<[number, number]> = [
          [Math.round(geo.centerX - geo.plazaRx * 0.72), Math.round(geo.centerY - geo.plazaRy * 0.74)],
          [Math.round(geo.centerX + geo.plazaRx * 0.72), Math.round(geo.centerY - geo.plazaRy * 0.74)],
          [Math.round(geo.centerX - geo.plazaRx * 0.72), Math.round(geo.centerY + geo.plazaRy * 0.76)],
          [Math.round(geo.centerX + geo.plazaRx * 0.72), Math.round(geo.centerY + geo.plazaRy * 0.76)]
        ];
        lamps.forEach(([lx, ly]) => {
          fillPixelEllipse(ctx, lx, ly - 45, 9, 8, `rgba(255, 236, 148, ${pulse.toFixed(3)})`);
        });
        for (let s = 0; s < 14; s += 1) {
          const phase = (timeSec * 1.3 + s * 0.73) % 3.2;
          if (phase < 0.55) {
            const sx = ((s * 97 + 29) % Math.max(16, w - 16)) + 8;
            const sy = ((s * 61 + 17) % Math.max(16, h - 16)) + 8;
            ctx.fillStyle = phase < 0.25 ? '#ffffff' : '#b8d8ff';
            ctx.fillRect(sx, sy, 1, 1);
          }
        }
      }

      if (isNightAction && focusedSprite) {
        drawSpotlight2D(ctx, focusedSprite.x, focusedSprite.footY, true);
      }

      // Depth-sort characters AND the large central Christmas tree strictly back-to-front by footY
      const hitboxes: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];
      const nextPlates: NameplateOverlay[] = [];
      const scaleX = canvas.clientWidth / Math.max(1, w);
      const scaleY = canvas.clientHeight / Math.max(1, h);
      const treeBlink: 0 | 1 = Math.floor(timeSec * 1.6) % 2 === 0 ? 0 : 1;

      type DrawItem =
        | { kind: 'tree'; footY: number }
        | { kind: 'player'; pos: PositionedSprite; idx: number; footY: number };

      const drawOrder: DrawItem[] = [
        { kind: 'tree' as const, footY: geo.treeFootY },
        ...positioned.map((pos, idx) => ({ kind: 'player' as const, pos, idx, footY: pos.footY }))
      ];
      drawOrder.sort((a, b) => a.footY - b.footY);

      drawOrder.forEach((item) => {
        if (item.kind === 'tree') {
          drawCentralTreeAndGifts2D(ctx, geo.centerX, geo.treeFootY, treeBlink, isNightScene);
          return;
        }

        const { player, x, footY, facing } = item.pos;
        const idx = item.idx;
        const isSelected = player.id === st.selectedPlayerId;
        const isHighlighted = player.id === st.highlightedPlayerId;
        const isSuspected = isNightAction && player.alive && player.id === st.suspectedPlayerId;
        const isHovered = player.id === st.hoveredId;
        const isPeeked = player.id === st.peekedId;
        const isMe = player.id === st.myPlayerId;

        // Active user always faces 'front'; any lateral or back-facing player turns around to 'front' on hover or click!
        const effectiveFacing: SpriteFacing =
          isMe || isHovered || isSelected || isPeeked ? 'front' : facing;

        const hopProgress = st.hopByPlayer.get(player.id) || 0;
        let hopOffset = 0;
        if (hopProgress > 0) {
          const next = Math.max(0, hopProgress - dt * 2.2);
          st.hopByPlayer.set(player.id, next);
          hopOffset = Math.round(Math.sin(easeOutCubic(next) * Math.PI) * 7);
        }

        // Crisp elliptical 3/4 twilight shadow on plaza/snow (matches plaza ry/rx perspective)
        fillPixelEllipse(
          ctx,
          x,
          footY,
          13,
          4,
          isNightScene ? 'rgba(14, 7, 26, 0.56)' : 'rgba(56, 74, 128, 0.46)'
        );

        // Selection / active player / suspicion highlight ellipse on plaza/snow
        if (isSelected || isHighlighted || isSuspected || isHovered || isMe) {
          const ringColor = isSelected
            ? '#f7c948'
            : isSuspected
            ? '#ffb703'
            : isHighlighted
            ? '#4cd964'
            : isMe
            ? '#3df2e6'
            : '#6c3fd1';
          fillPixelEllipse(ctx, x, footY, 16, 5.5, ringColor);
          fillPixelEllipse(ctx, x, footY, 13, 4, isNightScene ? '#4a587e' : '#d4e8fc');
        }

        const frame: 0 | 1 | 2 = !player.alive
          ? 0
          : hopProgress > 0.1 || isSelected
          ? 2
          : Math.floor(timeSec * 2 + idx * 0.7) % 2 === 0
          ? 0
          : 1;

        const roleOverlay: Role | null =
          st.phase === 'GAME_OVER' || player.revealedRole ? player.revealedRole || null : null;

        const sprite = getCharacterSprite2D(player.avatar, {
          alive: player.alive,
          roleOverlay,
          frame,
          facing: effectiveFacing
        });

        const drawX = Math.round(x - SPRITE_W / 2);
        const drawY = Math.round(footY - SPRITE_H - hopOffset - (isHovered ? 2 : 0));

        // 1.4 Night lighting on sprites: cool blue-night tint during NIGHT_ACTIONS unless under spotlight
        const isSpotlightTarget = isNightAction && focusId === player.id;
        if (isNightAction && !isSpotlightTarget) {
          tintCtx.globalCompositeOperation = 'source-over';
          tintCtx.clearRect(0, 0, SPRITE_W, SPRITE_H);
          tintCtx.drawImage(sprite, 0, 0);
          tintCtx.globalCompositeOperation = 'source-atop';
          tintCtx.fillStyle = 'rgba(18, 32, 74, 0.34)';
          tintCtx.fillRect(0, 0, SPRITE_W, SPRITE_H);
          ctx.drawImage(tintCanvas, drawX, drawY);
        } else {
          ctx.drawImage(sprite, drawX, drawY);
        }

        // 1.5 Natural asynchronous idle eye-blink on front-facing alive villagers
        if (
          player.alive &&
          effectiveFacing === 'front' &&
          !roleOverlay &&
          hopProgress <= 0.1 &&
          ((timeSec + idx * 1.37) % 4.2) > 4.04
        ) {
          const bobOffset = frame === 1 ? -1 : 0;
          const eyeTopY = drawY + 16 + bobOffset;
          ctx.fillStyle = isNightAction && !isSpotlightTarget ? '#6e7ca2' : player.avatar.skinTone;
          ctx.fillRect(drawX + 16, eyeTopY, 3, 5);
          ctx.fillRect(drawX + 25, eyeTopY, 3, 5);
          ctx.fillStyle = '#140920';
          ctx.fillRect(drawX + 16, eyeTopY + 3, 3, 1);
          ctx.fillRect(drawX + 25, eyeTopY + 3, 3, 1);
        }

        // 4A: Subtle asynchronous winter breath puff on alive villagers (1x1 / 2x2 pixel mist)
        if (player.alive && effectiveFacing !== 'back') {
          const breathCycle = (timeSec + idx * 1.91) % 5.4;
          if (breathCycle < 0.85) {
            const p = breathCycle / 0.85;
            const dir = effectiveFacing === 'left' ? -1 : 1;
            const bx = Math.round(drawX + (effectiveFacing === 'front' ? 23 : effectiveFacing === 'right' ? 31 : 13) + dir * p * 5);
            const by = Math.round(drawY + 23 - p * 4);
            ctx.fillStyle = p < 0.5 ? 'rgba(230, 246, 255, 0.55)' : 'rgba(184, 216, 255, 0.28)';
            ctx.fillRect(bx, by, p < 0.45 ? 2 : 1, 1);
          }
        }
        hitboxes.push({ id: player.id, x: drawX, y: drawY, w: SPRITE_W, h: SPRITE_H });

        if (player.name) {
          const label = `${isSuspected ? '🔍 ' : ''}${player.name}${isMe ? ' [Tú]' : ''}${!player.alive ? ' ✕' : ''}`;
          nextPlates.push({
            id: player.id,
            label,
            leftPx: Math.round(x * scaleX),
            topPx: Math.max(54, Math.round((drawY - 3) * scaleY)),
            zIndex: isHovered || isSelected ? 999 : Math.max(1, Math.round(footY)),
            alive: player.alive,
            isMe,
            isSelected
          });
        }
      });

      const plateKey = nextPlates
        .map((p) => `${p.id}:${p.label}:${p.leftPx}:${p.topPx}:${p.zIndex}:${p.alive}:${p.isSelected}`)
        .join('|');
      if (plateKey !== lastPlateKeyRef.current) {
        lastPlateKeyRef.current = plateKey;
        setNameplates(nextPlates);
      }

      st.hitboxes = hitboxes;

      // Gentle flying winter birds gliding across the plaza (active in Lobby & Day; resting during NIGHT_ACTIONS)
      if (!isNightAction) {
        birds.forEach((b, bi) => {
          b.x += b.vx * dt;
          if (b.vx > 0 && b.x > w + 24) b.x = -24;
          if (b.vx < 0 && b.x < -24) b.x = w + 24;
          const by = Math.min(h - 46, Math.max(22, b.baseY + Math.sin(timeSec * 1.9 + b.phase) * b.amp));
          const wingUp = Math.floor(timeSec * 6.5 + bi * 1.3) % 2 === 0;
          drawFlyingBird2D(ctx, b.x, by, b.species, wingUp, b.vx >= 0);
        });
      }

      // Crisp 1x1 logical (2px x 2px screen) falling snow
      snow.forEach((f) => {
        f.y += f.speed * dt;
        f.x += Math.sin(timeSec * 1.4 + f.drift) * 6 * dt;
        if (f.y > h) {
          f.y = -2;
          f.x = Math.random() * w;
        }
        if (f.x < 0) f.x = w;
        if (f.x > w) f.x = 0;
        ctx.fillStyle = f.speed > 18 ? '#e6f6ff' : '#8db2e6';
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, []);

  const findHit = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * canvas.width;
    const ly = ((clientY - rect.top) / rect.height) * canvas.height;
    const list = stateRef.current.hitboxes;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const b = list[i];
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return b.id;
      }
    }
    return null;
  };

  return (
    <div className="w-full h-full relative">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
        onMouseMove={(e) => {
          const hit = findHit(e.clientX, e.clientY);
          stateRef.current.hoveredId = hit;
          if (canvasRef.current) {
            canvasRef.current.style.cursor = hit ? 'pointer' : 'default';
          }
        }}
        onMouseLeave={() => {
          stateRef.current.hoveredId = null;
        }}
        onClick={(e) => {
          const hit = findHit(e.clientX, e.clientY);
          if (!hit) {
            stateRef.current.peekedId = null;
            return;
          }
          soundEngine.clayTap();
          stateRef.current.hopByPlayer.set(hit, 1);
          stateRef.current.peekedId = hit;
          onSelectPlayer(hit);
        }}
      />
      {/* Crisp high-legibility DOM nameplates rendered at native 1x resolution */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {nameplates.map((plate) => (
          <div
            key={plate.id}
            style={{
              left: `${plate.leftPx}px`,
              top: `${plate.topPx}px`,
              zIndex: plate.zIndex,
              transform: 'translate(-50%, -100%)',
              backgroundColor: !plate.alive
                ? '#0e071a'
                : plate.isSelected
                ? '#f7c948'
                : plate.isMe
                ? '#3df2e6'
                : '#0e071a',
              color: !plate.alive
                ? '#9eb8e2'
                : plate.isSelected || plate.isMe
                ? '#070314'
                : '#ffffff',
              border: `2px solid ${
                plate.isSelected || plate.isMe
                  ? '#070314'
                  : !plate.alive
                  ? '#574c7d'
                  : '#9d7bf0'
              }`,
              boxShadow: '2px 2px 0 #070314'
            }}
            className={`absolute font-pixelBody font-bold normal-case tracking-normal whitespace-nowrap leading-tight ${
              nameplates.length >= 15
                ? 'max-w-[78px] sm:max-w-[116px] truncate px-1 py-0 text-[10px] sm:text-xs'
                : nameplates.length > 10
                ? 'max-w-[96px] sm:max-w-[132px] truncate px-1.5 py-0 text-[11px] sm:text-xs'
                : 'px-2 py-0.5 text-xs sm:text-sm'
            }`}
          >
            {plate.label}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Pure 2D 2px x 2px Pixel Art spotlight stage (ZERO 3D, ZERO rotation)
 * used inside Role Storytelling and Animated Rules ("Manual de la Aldea").
 */
export const RoleSpotlight2D: React.FC<{
  traits: AvatarTraits;
  roleOverlay: Role | null;
  gesturePulse: number;
  accentHex?: string;
}> = ({ traits, roleOverlay, gesturePulse, accentHex = '#f7c948' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseRef = useRef(0);
  const lastPulseRef = useRef(gesturePulse);

  useEffect(() => {
    if (gesturePulse !== lastPulseRef.current) {
      lastPulseRef.current = gesturePulse;
      pulseRef.current = 1.0;
    }
  }, [gesturePulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snow = Array.from({ length: 34 }, () => ({
      x: Math.random() * 280,
      y: Math.random() * 110,
      speed: 10 + Math.random() * 10,
      drift: Math.random() * Math.PI * 2
    }));

    let rafId = 0;
    let lastTime = performance.now();
    // Reusable offscreen buffer for zero-allocation night tinting on non-spotlighted sprites (1.4)
    const tintCanvas = document.createElement('canvas');
    tintCanvas.width = SPRITE_W;
    tintCanvas.height = SPRITE_H;
    const tintCtx = tintCanvas.getContext('2d')!;
    tintCtx.imageSmoothingEnabled = false;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width || 320);
      const cssH = Math.max(1, rect.height || 192);
      // 4B: Strict integer scale inside RoleSpotlight2D
      const uniformPs = cssW >= 320 && cssH >= 170 ? PIXEL_SIZE : 1;
      const lw = Math.max(1, Math.round(cssW / uniformPs));
      const lh = Math.max(1, Math.round(cssH / uniformPs));
      if (canvas.width !== lw || canvas.height !== lh) {
        canvas.width = lw;
        canvas.height = lh;
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      if (pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 1.9);
      }

      const w = canvas.width;
      const h = canvas.height;
      const horizonY = Math.floor(h * 0.62);
      const centerX = Math.floor(w / 2);

      ctx.imageSmoothingEnabled = false;
      drawSnowySpotlightBackdrop2D(ctx, w, h);

      // 4B: Elliptical pixel pedestal + role-themed floating sparkles
      const footY = Math.min(h - 8, horizonY + 28);
      fillPixelEllipse(ctx, centerX, footY, 24, 7, accentHex);
      fillPixelEllipse(ctx, centerX, footY, 20, 5, '#16203c');
      fillPixelEllipse(ctx, centerX, footY, 13, 3.5, 'rgba(14, 7, 26, 0.55)');

      // Eased jump/gesture bounce
      const hop = Math.round(Math.sin(easeOutCubic(pulseRef.current) * Math.PI) * 8);
      const frame: 0 | 1 | 2 =
        pulseRef.current > 0.15 ? 2 : Math.floor(timeSec * 2.2) % 2 === 0 ? 0 : 1;

      const sprite = getCharacterSprite2D(traits, {
        alive: true,
        roleOverlay,
        frame,
        facing: 'front'
      });

      ctx.drawImage(sprite, Math.round(centerX - SPRITE_W / 2), Math.round(footY - SPRITE_H - hop));

      // Floating role-accent pixel sparkles around the revealed character
      for (let i = 0; i < 8; i += 1) {
        const spT = (timeSec * 0.7 + i * 0.37) % 1;
        const ang = i * 0.9 + timeSec * 1.1;
        const pxX = Math.round(centerX + Math.cos(ang) * (20 + (i % 3) * 6));
        const pxY = Math.round(footY - 10 - spT * 48);
        ctx.fillStyle = i % 2 === 0 ? accentHex : '#ffffff';
        ctx.fillRect(pxX, pxY, spT < 0.6 ? 2 : 1, spT < 0.6 ? 2 : 1);
      }

      // Crisp 2x2px snow
      snow.forEach((f) => {
        f.y += f.speed * dt;
        f.x += Math.sin(timeSec * 1.5 + f.drift) * 5 * dt;
        if (f.y > h) {
          f.y = -2;
          f.x = Math.random() * w;
        }
        ctx.fillStyle = '#e6f6ff';
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      ro?.disconnect();
    };
  }, [traits, roleOverlay, accentHex]);

  return (
    <div
      className="w-full h-48 sm:h-52 bg-px-bg relative overflow-hidden"
      style={{ border: '2px solid #6c3fd1', boxShadow: 'inset 2px 2px 0 #070314' }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />
    </div>
  );
};
