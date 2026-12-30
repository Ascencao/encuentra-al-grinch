import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, ChevronLeft, ChevronRight, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import {
  AvatarTraits,
  Role,
  SanitizedRoomState,
  WinCause
} from '../../../shared/types';
import { getCharacterSprite2D, SPRITE_H, SPRITE_W } from '../scene/pixelArt2D';
import { drawSnowySpotlightBackdrop2D, getRoundedWinterTreeCanvas } from '../scene/circularPlaza2D';
import { RoleResultGrid } from './RoleFace';
import { CountdownBadge } from './CountdownBadge';
import { soundEngine } from '../audio/SoundEngine';

type SceneKind =
  | 'GRINCH_HIT'
  | 'DUENDE_SAVED'
  | 'DUENDE_SAVED_SELF'
  | 'QUIET_NIGHT'
  | 'DUENDE_PATROL'
  | 'DUENDE_IDLE'
  | 'SANTA_FOUND'
  | 'SANTA_MISS'
  | 'SANTA_IDLE'
  | 'WIN_SANTA_FOUND'
  | 'WIN_GRINCH_SANTA'
  | 'WIN_GRINCH_1V1'
  | 'WIN_GRINCH_WORD'
  | 'WIN_GRINCH_WRONG';

interface CinematicBeat {
  kind: SceneKind;
  caption: string;
  accent: string;
  targetAvatar?: AvatarTraits | null;
}

const FALLBACK_AVATAR: AvatarTraits = {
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

function buildMorningBeats(room: SanitizedRoomState): CinematicBeat[] {
  const report = room.morningReport;
  if (!report) return [];
  const targetPlayer = report.attackedPlayerId
    ? room.players.find((p) => p.id === report.attackedPlayerId) || null
    : null;
  const beats: CinematicBeat[] = [];

  if (report.attackOutcome === 'HIT') {
    beats.push({
      kind: 'GRINCH_HIT',
      caption: `El Grinch atacó a ${report.attackedPlayerName || 'un jugador'}. Queda fuera.`,
      accent: '#4cd964',
      targetAvatar: targetPlayer?.avatar || FALLBACK_AVATAR
    });
  } else if (report.attackOutcome === 'SAVED') {
    beats.push({
      kind: 'DUENDE_SAVED',
      caption: `El Grinch atacó a ${report.attackedPlayerName || 'un jugador'}, pero el Duende lo salvó.`,
      accent: '#2ec4b6',
      targetAvatar: targetPlayer?.avatar || FALLBACK_AVATAR
    });
  } else if (report.attackOutcome === 'SAVED_SELF') {
    beats.push({
      kind: 'DUENDE_SAVED_SELF',
      caption: 'El Grinch atacó al Duende, pero él mismo se protegió.',
      accent: '#2ec4b6'
    });
  } else {
    beats.push({
      kind: 'QUIET_NIGHT',
      caption: 'El Grinch no atacó a nadie.',
      accent: '#8db2e6'
    });
  }

  if (report.duendeOutcome === 'PROTECTED_OTHER') {
    beats.push({
      kind: 'DUENDE_PATROL',
      caption: `El Duende protegió a ${report.protectedPlayerName || 'un jugador'}. Nadie lo atacó.`,
      accent: '#2ec4b6'
    });
  } else if (report.duendeOutcome === 'IDLE') {
    beats.push({
      kind: 'DUENDE_IDLE',
      caption: 'El Duende no protegió a nadie esta noche.',
      accent: '#8db2e6'
    });
  }

  if (report.santaOutcome === 'FOUND') {
    beats.push({
      kind: 'SANTA_FOUND',
      caption: report.foundGrinchName
        ? `Santa descubrió al Grinch (${report.foundGrinchName}).`
        : 'Santa descubrió al Grinch.',
      accent: '#e83b4a'
    });
  } else if (report.santaOutcome === 'MISS') {
    beats.push({
      kind: 'SANTA_MISS',
      caption: 'Santa investigó y no encontró al Grinch.',
      accent: '#f7c948'
    });
  } else if (report.santaOutcome === 'IDLE') {
    beats.push({
      kind: 'SANTA_IDLE',
      caption: 'Santa no investigó antes del amanecer.',
      accent: '#8db2e6'
    });
  }

  return beats;
}

function buildGameOverBeat(room: SanitizedRoomState): CinematicBeat {
  const cause: WinCause | null = room.winCause;
  const reasonSuffix = room.winReason ? ` ${room.winReason}` : '';
  if (cause === 'SANTA_FOUND_GRINCH') {
    return {
      kind: 'WIN_SANTA_FOUND',
      caption: `Gana el Polo Norte.${reasonSuffix}`,
      accent: '#e83b4a'
    };
  }
  if (cause === 'GRINCH_KILLED_SANTA') {
    return {
      kind: 'WIN_GRINCH_SANTA',
      caption: `Gana el Grinch.${reasonSuffix}`,
      accent: '#4cd964'
    };
  }
  if (cause === 'GRINCH_SAID_WORD' || cause === 'GRINCH_GUESSED_WORD') {
    return {
      kind: 'WIN_GRINCH_WORD',
      caption: `Gana el Grinch.${reasonSuffix}`,
      accent: '#4cd964'
    };
  }
  if (cause === 'GRINCH_WRONG_GUESS') {
    return {
      kind: 'WIN_GRINCH_WRONG',
      caption: `Gana el Polo Norte.${reasonSuffix}`,
      accent: '#f7c948'
    };
  }
  return {
    kind: room.winner === 'GRINCH' ? 'WIN_GRINCH_1V1' : 'WIN_SANTA_FOUND',
    caption: `${room.winner === 'GRINCH' ? 'Gana el Grinch.' : 'Gana el Polo Norte.'}${reasonSuffix}`,
    accent: room.winner === 'GRINCH' ? '#4cd964' : '#f7c948'
  };
}

function drawPrisonWallBackdrop2D(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Gray cobblestone / stone-brick prison wall (no snowy scenery)
  ctx.fillStyle = '#202330';
  ctx.fillRect(0, 0, W, H);

  const rowH = 14;
  const colW = 24;
  for (let row = 0; row * rowH < H; row += 1) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : Math.floor(colW / 2);
    for (let x = -offset; x < W; x += colW) {
      const hash = ((row * 31 + x * 17) & 7);
      const base =
        hash < 2 ? '#444a5c' : hash < 5 ? '#52596e' : hash === 5 ? '#3d4354' : '#5e667c';
      const hi = '#737d96';
      const sh = '#313647';

      const bx = x + 1;
      const by = y + 1;
      const bw = colW - 2;
      const bh = rowH - 2;

      ctx.fillStyle = base;
      ctx.fillRect(bx, by, bw, bh);
      // Top & left stone bevel highlight
      ctx.fillStyle = hi;
      ctx.fillRect(bx + 1, by, bw - 3, 2);
      ctx.fillRect(bx, by + 1, 2, bh - 3);
      // Bottom & right stone shadow
      ctx.fillStyle = sh;
      ctx.fillRect(bx + 1, by + bh - 2, bw - 1, 2);
      ctx.fillRect(bx + bw - 2, by + 1, 2, bh - 1);
      // Subtle cobblestone speck
      if (hash % 2 === 0) {
        ctx.fillStyle = '#68718a';
        ctx.fillRect(bx + 5 + hash, by + 4, 3, 2);
      }
    }
  }
  // Subtle prison cell vignette
  ctx.fillStyle = 'rgba(10, 12, 22, 0.28)';
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);
}

const PixelCinematicStage: React.FC<{ beat: CinematicBeat }> = ({ beat }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 280;
    const H = 136;
    canvas.width = W;
    canvas.height = H;

    const snow = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 37) % W,
      y: (i * 23) % H,
      speed: 12 + (i % 5) * 4,
      drift: i * 0.8
    }));

    let raf = 0;
    const start = performance.now();

    const drawSprite = (
      role: Role | null,
      traits: AvatarTraits,
      x: number,
      footY: number,
      facing: 'front' | 'left' | 'right' | 'back',
      frame: 0 | 1 | 2,
      alive = true
    ) => {
      const sp = getCharacterSprite2D(traits, { alive, roleOverlay: role, frame, facing });
      ctx.fillStyle = 'rgba(18, 22, 52, 0.55)';
      ctx.fillRect(Math.round(x - 13), Math.round(footY - 2), 26, 4);
      ctx.drawImage(sp, Math.round(x - SPRITE_W / 2), Math.round(footY - SPRITE_H));
    };

    // Close-up camera portrait helper (crops upper 44x36 head+shoulders and draws at 3x scale = 132x108)
    const drawCloseUpPortrait = (
      role: Role | null,
      traits: AvatarTraits,
      cx: number,
      topY: number,
      scale = 3,
      facing: 'front' | 'right' | 'left' = 'front'
    ) => {
      const sp = getCharacterSprite2D(traits, { alive: true, roleOverlay: role, frame: 0, facing });
      const cropW = 44;
      const cropH = 38;
      const ox = Math.round(cx - (cropW * scale) / 2);
      const oy = Math.round(topY);
      ctx.drawImage(sp, 0, 0, cropW, cropH, ox, oy, cropW * scale, cropH * scale);
      return {
        ox,
        oy,
        scale,
        sRect: (sx: number, sy: number, sw: number, sh: number, col: string) => {
          ctx.fillStyle = col;
          ctx.fillRect(ox + sx * scale, oy + sy * scale, sw * scale, sh * scale);
        }
      };
    };

    const drawSleepingEyesAndZzz = (
      p: ReturnType<typeof drawCloseUpPortrait>,
      skinCol: string,
      eyeTopY: number,
      timeSec: number,
      zzzOriginX: number,
      zzzOriginY: number
    ) => {
      // Erase open eyes with matching skin color
      p.sRect(15, eyeTopY, 5, 5, skinCol);
      p.sRect(24, eyeTopY, 5, 5, skinCol);

      // Draw peaceful closed sleeping eyelids (gentle curved horizontal lines)
      const lidY = eyeTopY + 2;
      p.sRect(16, lidY, 3, 1, '#140920');
      p.sRect(15, lidY - 1, 1, 1, '#140920');
      p.sRect(19, lidY - 1, 1, 1, '#140920');

      p.sRect(25, lidY, 3, 1, '#140920');
      p.sRect(24, lidY - 1, 1, 1, '#140920');
      p.sRect(28, lidY - 1, 1, 1, '#140920');

      // Animated rising Zzz letters (3 staggered sizes)
      const drawZ = (zx: number, zy: number, sz: number, col: string) => {
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(zx - 1, zy - 1, sz + 2, sz + 2);
        ctx.fillStyle = col;
        // Top bar
        ctx.fillRect(zx, zy, sz, 2);
        // Bottom bar
        ctx.fillRect(zx, zy + sz - 2, sz, 2);
        // Diagonal
        for (let i = 0; i < sz - 2; i += 1) {
          ctx.fillRect(zx + sz - 2 - i, zy + 1 + i, 2, 2);
        }
      };

      for (let i = 0; i < 3; i += 1) {
        const prog = ((timeSec * 0.55 + i * 0.33) % 1);
        const zx = Math.round(zzzOriginX + prog * 34 + Math.sin(timeSec * 2 + i) * 3);
        const zy = Math.round(zzzOriginY - prog * 46);
        const sz = i === 0 ? 6 : i === 1 ? 8 : 10;
        const col = prog < 0.7 ? '#ffffff' : '#8db2e6';
        drawZ(zx, zy, sz, col);
      }
    };

    const drawWavingArmAndHand = (
      shoulderX: number,
      shoulderY: number,
      skinTone: string,
      sleeveCol: string,
      timeSec: number
    ) => {
      const wave = Math.sin(timeSec * 7.5);
      const tiltX = Math.round(wave * 9);
      const bobY = Math.round(Math.abs(wave) * 3);
      // Forearm pivots from the elbow right next to the body so arm & hand move as one unit
      const elbowX = Math.round(shoulderX + 6);
      const elbowY = Math.round(shoulderY + 14);
      const hx = Math.round(elbowX + 8 + tiltX);
      const hy = Math.round(elbowY - 26 - bobY);

      ctx.save();
      // Interpolated moving forearm connecting shoulder/elbow to the waving hand
      const armSteps = 12;
      for (let i = 0; i <= armSteps; i += 1) {
        const f = i / armSteps;
        const ax = Math.round(elbowX + (hx - elbowX) * f);
        const ay = Math.round(elbowY + (hy + 12 - elbowY) * f);
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(ax - 8, ay - 4, 16, 10);
      }
      for (let i = 0; i <= armSteps; i += 1) {
        const f = i / armSteps;
        const ax = Math.round(elbowX + (hx - elbowX) * f);
        const ay = Math.round(elbowY + (hy + 12 - elbowY) * f);
        ctx.fillStyle = f > 0.8 ? '#ffffff' : sleeveCol;
        ctx.fillRect(ax - 6, ay - 2, 12, 6);
      }
      // Shoulder connector tucked closely into the body
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(shoulderX - 2, shoulderY + 4, 14, 24);
      ctx.fillStyle = sleeveCol;
      ctx.fillRect(shoulderX, shoulderY + 6, 10, 20);

      // Hand outline
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(hx - 10, hy - 8, 22, 20);
      // 4 fingers outline
      ctx.fillRect(hx - 10, hy - 19, 5, 13);
      ctx.fillRect(hx - 5, hy - 22, 5, 16);
      ctx.fillRect(hx, hy - 21, 5, 15);
      ctx.fillRect(hx + 5, hy - 17, 6, 12);
      // Thumb outline (left side of hand)
      ctx.fillRect(hx - 15, hy - 3, 7, 10);

      // Palm fill
      ctx.fillStyle = skinTone;
      ctx.fillRect(hx - 8, hy - 6, 18, 16);
      // Fingers fill
      ctx.fillRect(hx - 8, hy - 17, 3, 12);
      ctx.fillRect(hx - 3, hy - 20, 3, 15);
      ctx.fillRect(hx + 2, hy - 19, 3, 14);
      ctx.fillRect(hx + 7, hy - 15, 3, 10);
      // Thumb fill
      ctx.fillRect(hx - 13, hy - 1, 6, 6);

      // Subtle palm crease & finger separators
      ctx.fillStyle = 'rgba(14, 7, 26, 0.35)';
      ctx.fillRect(hx - 5, hy - 16, 1, 9);
      ctx.fillRect(hx, hy - 18, 1, 11);
      ctx.fillRect(hx + 5, hy - 14, 1, 8);
      ctx.fillRect(hx - 4, hy + 2, 9, 2);

      // Motion wave lines beside hand
      ctx.fillStyle = '#fff6a6';
      if (wave < -0.2) {
        ctx.fillRect(hx - 20, hy - 14, 2, 7);
        ctx.fillRect(hx - 24, hy - 11, 2, 4);
      }
      if (wave > 0.2) {
        ctx.fillRect(hx + 14, hy - 14, 2, 7);
        ctx.fillRect(hx + 18, hy - 11, 2, 4);
      }
      ctx.restore();
    };

    const drawCryingExpression = (
      p: ReturnType<typeof drawCloseUpPortrait>,
      skinCol: string,
      timeSec: number
    ) => {
      // Sad upturned inner eyebrows
      p.sRect(15, 16, 2, 1, '#140920');
      p.sRect(17, 15, 2, 1, '#140920');
      p.sRect(27, 16, 2, 1, '#140920');
      p.sRect(25, 15, 2, 1, '#140920');

      // Glossy tear pools under both eyes
      p.sRect(16, 20, 3, 1, '#66c6ff');
      p.sRect(25, 20, 3, 1, '#66c6ff');

      // Animated streaming tears down both cheeks
      const drop1 = Math.floor((timeSec * 8) % 6);
      const drop2 = Math.floor((timeSec * 8 + 3) % 6);
      // Left cheek tear stream
      p.sRect(16, 21, 2, 5, '#3df2e6');
      p.sRect(16, 21 + drop1, 2, 2, '#ffffff');
      // Right cheek tear stream
      p.sRect(26, 21, 2, 5, '#3df2e6');
      p.sRect(26, 21 + drop2, 2, 2, '#ffffff');

      // Sad trembling crying mouth
      p.sRect(19, 22, 6, 4, skinCol);
      const quiver = Math.floor(timeSec * 8) % 2 === 0 ? 0 : 1;
      p.sRect(20, 23, 4, 2 + quiver, '#621830');
      p.sRect(21, 23, 2, 1, '#0e071a');
      p.sRect(19, 24, 1, 1, '#140920');
      p.sRect(24, 24, 1, 1, '#140920');
    };

    const drawLaughBubble = (bx: number, by: number, isDouble: boolean) => {
      const bw = isDouble ? 30 : 18;
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(bx, by, bw, 12);
      ctx.fillStyle = '#4cd964';
      ctx.fillRect(bx + 1, by + 1, bw - 2, 10);
      ctx.fillStyle = '#0e071a';
      const drawJA = (ox: number) => {
        // J
        ctx.fillRect(ox + 2, by + 3, 2, 5);
        ctx.fillRect(ox, by + 7, 3, 1);
        // A
        ctx.fillRect(ox + 6, by + 3, 3, 1);
        ctx.fillRect(ox + 6, by + 4, 1, 4);
        ctx.fillRect(ox + 8, by + 4, 1, 4);
        ctx.fillRect(ox + 6, by + 5, 3, 1);
      };
      drawJA(bx + 3);
      if (isDouble) drawJA(bx + 15);
    };

    const drawJumpingCelebrationSprite = (
      role: Role,
      x: number,
      footY: number,
      hop: number,
      timeSec: number,
      phaseOffset: number
    ) => {
      const airborne = hop > 2;
      const frame: 0 | 1 | 2 = airborne ? 2 : Math.floor(timeSec * 3 + phaseOffset) % 2 === 0 ? 0 : 1;
      const sp = getCharacterSprite2D(FALLBACK_AVATAR, {
        alive: true,
        roleOverlay: role,
        frame,
        facing: 'front'
      });

      // Ground shadow shrinks when jumping higher
      const shW = Math.max(14, Math.round(26 - hop * 1.1));
      ctx.fillStyle = 'rgba(18, 22, 52, 0.55)';
      ctx.fillRect(Math.round(x - shW / 2), Math.round(footY - 2), shW, 4);

      const dx = Math.round(x - SPRITE_W / 2);
      const dy = Math.round(footY - SPRITE_H - hop);

      // Draw upper body + head (y = 0..47)
      ctx.drawImage(sp, 0, 0, SPRITE_W, 48, dx, dy, SPRITE_W, 48);

      // Draw animated legs (spread outward & kicked slightly up when airborne!)
      const legKick = airborne ? Math.round(Math.min(4, hop * 0.55)) : 0;
      const legLift = airborne ? Math.round(Math.min(3, hop * 0.35)) : 0;
      // Left leg half
      ctx.drawImage(sp, 0, 48, 22, 16, dx - legKick, dy + 48 - legLift, 22, 16);
      // Right leg half
      ctx.drawImage(sp, 22, 48, 22, 16, dx + 22 + legKick, dy + 48 - legLift, 22, 16);

      // Animated cheering raised arms waving in the air during jump!
      const sleeveCol =
        role === 'SANTA' ? '#d81e38' : role === 'DUENDE' ? '#26ac74' : '#b87244';
      const cuffCol = role === 'SANTA' ? '#ffffff' : role === 'DUENDE' ? '#f7c948' : '#f0d8ae';
      const handCol = role === 'RENO' ? '#562c18' : '#f3c9aa';

      const armSwing = Math.round(Math.sin(timeSec * 8 + phaseOffset) * 2);
      const armUp = airborne ? 9 : 2;

      // Left cheering arm
      const lx = dx + 6;
      const ly = dy + 35 - armUp + armSwing;
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(lx - 4, ly - 5, 7, 11);
      ctx.fillStyle = sleeveCol;
      ctx.fillRect(lx - 3, ly - 2, 5, 7);
      ctx.fillStyle = cuffCol;
      ctx.fillRect(lx - 3, ly - 3, 5, 2);
      ctx.fillStyle = handCol;
      ctx.fillRect(lx - 3, ly - 5, 4, 3);

      // Right cheering arm
      const rx = dx + SPRITE_W - 9;
      const ry = dy + 35 - armUp - armSwing;
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(rx, ry - 5, 7, 11);
      ctx.fillStyle = sleeveCol;
      ctx.fillRect(rx + 1, ry - 2, 5, 7);
      ctx.fillStyle = cuffCol;
      ctx.fillRect(rx + 1, ry - 3, 5, 2);
      ctx.fillStyle = handCol;
      ctx.fillRect(rx + 2, ry - 5, 4, 3);
    };

    const drawMagicSphere = (
      cx: number,
      cy: number,
      radius: number,
      timeSec: number,
      withBlockPulse = false
    ) => {
      ctx.save();
      const pulseGold = withBlockPulse ? Math.max(0, Math.sin(timeSec * 2.4)) : 0;
      ctx.fillStyle = `rgba(61, 242, 230, ${0.24 + pulseGold * 0.14})`;
      for (let y = -radius; y <= radius; y += 2) {
        const half = Math.round(Math.sqrt(Math.max(0, radius * radius - y * y)));
        ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 2);
      }
      for (let a = 0; a < 48; a += 1) {
        const ang = (a / 48) * Math.PI * 2;
        const rx = Math.round(cx + Math.cos(ang) * radius);
        const ry = Math.round(cy + Math.sin(ang) * radius);
        ctx.fillStyle =
          pulseGold > 0.45 && a % 2 === 0
            ? '#fff6a6'
            : a % 3 === 0
            ? '#ffffff'
            : a % 2 === 0
            ? '#3df2e6'
            : '#f7c948';
        ctx.fillRect(rx, ry, 2, 2);
      }
      // 2.8 Expanding golden shield shockwave arc on the Grinch-facing left edge when blocking
      if (pulseGold > 0.2) {
        const wr = Math.round(radius + 2 + pulseGold * 7);
        for (let a = -10; a <= 10; a += 2) {
          const ang = Math.PI + a * 0.08;
          ctx.fillStyle = pulseGold > 0.6 ? '#fff6a6' : '#f7c948';
          ctx.fillRect(Math.round(cx + Math.cos(ang) * wr), Math.round(cy + Math.sin(ang) * wr), 2, 2);
        }
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(Math.round(cx - radius * 0.52), Math.round(cy - radius * 0.56), 6, 2);
      ctx.fillRect(Math.round(cx - radius * 0.62), Math.round(cy - radius * 0.42), 3, 5);
      for (let i = 0; i < 6; i += 1) {
        const ang = timeSec * 2.2 + (i / 6) * Math.PI * 2;
        const sx = Math.round(cx + Math.cos(ang) * (radius + 4));
        const sy = Math.round(cy + Math.sin(ang) * (radius + 2));
        ctx.fillStyle = i % 2 === 0 ? '#f7c948' : '#ffffff';
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    };

    // Proposal B: Pixel-art camera zoom corner brackets for close-up scenes
    const drawCameraZoomFrame = (timeSec: number) => {
      const col = Math.sin(timeSec * 3.5) > 0 ? '#f7c948' : '#ffe68a';
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(4, 4, 18, 5); ctx.fillRect(4, 4, 5, 18);
      ctx.fillRect(W - 22, 4, 18, 5); ctx.fillRect(W - 9, 4, 5, 18);
      ctx.fillRect(4, H - 9, 18, 5); ctx.fillRect(4, H - 22, 5, 18);
      ctx.fillRect(W - 22, H - 9, 18, 5); ctx.fillRect(W - 9, H - 22, 5, 18);
      ctx.fillStyle = col;
      ctx.fillRect(5, 5, 16, 3); ctx.fillRect(5, 5, 3, 16);
      ctx.fillRect(W - 21, 5, 16, 3); ctx.fillRect(W - 8, 5, 3, 16);
      ctx.fillRect(5, H - 8, 16, 3); ctx.fillRect(5, H - 21, 3, 16);
      ctx.fillRect(W - 21, H - 8, 16, 3); ctx.fillRect(W - 8, H - 21, 3, 16);
    };

    const drawPrisonBars = () => {
      const barPositions = [32, 86, 140, 194, 248];
      // Horizontal iron crossbars
      [14, H - 18].forEach((hy) => {
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(0, hy, W, 9);
        ctx.fillStyle = '#2d3347';
        ctx.fillRect(0, hy + 1, W, 7);
        ctx.fillStyle = '#5a6482';
        ctx.fillRect(0, hy + 2, W, 2);
        ctx.fillStyle = '#929ebe';
        ctx.fillRect(0, hy + 2, W, 1);
      });
      // Vertical iron bars + 2.7 cast shadows on the Grinch/cell behind them
      barPositions.forEach((bx) => {
        ctx.fillStyle = 'rgba(10, 12, 24, 0.42)';
        ctx.fillRect(bx + 5, 0, 5, H);
        ctx.fillStyle = '#0e071a';
        ctx.fillRect(bx - 5, 0, 10, H);
        ctx.fillStyle = '#2a3044';
        ctx.fillRect(bx - 4, 0, 8, H);
        ctx.fillStyle = '#525c7a';
        ctx.fillRect(bx - 3, 0, 4, H);
        ctx.fillStyle = '#9aa6c8';
        ctx.fillRect(bx - 2, 0, 2, H);
        [17, H - 15].forEach((ry) => {
          ctx.fillStyle = '#c8d4f0';
          ctx.fillRect(bx - 1, ry, 2, 2);
        });
      });
    };

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const footY = H - 14;
      const targetTraits = beat.targetAvatar || FALLBACK_AVATAR;

      ctx.imageSmoothingEnabled = false;

      // SANTA_FOUND uses gray cobblestone prison wall (no snowy background)
      if (beat.kind === 'SANTA_FOUND') {
        drawPrisonWallBackdrop2D(ctx, W, H);
      } else {
        drawSnowySpotlightBackdrop2D(ctx, W, H);
      }

      const frameIdle: 0 | 1 = Math.floor(t * 2.5) % 2 === 0 ? 0 : 1;

      switch (beat.kind) {
        case 'GRINCH_HIT': {
          // Close-up of the affected player crying and waving goodbye (arm moves with hand close to body)
          const sway = Math.round(Math.sin(t * 2.2) * 1.5);
          const cx = 128 + sway;
          const p = drawCloseUpPortrait(null, targetTraits, cx, 24, 3, 'front');
          drawCryingExpression(p, targetTraits.skinTone, t);
          drawWavingArmAndHand(cx + 30, 98, targetTraits.skinTone, targetTraits.bodyColor, t);
          break;
        }
        case 'DUENDE_SAVED': {
          // Grinch peeks behind tree, Duende + player in magic sphere with golden block pulse (2.8)
          const tree = getRoundedWinterTreeCanvas('md', 1);
          const peek = Math.round(Math.sin(t * 2.4) * 8);
          drawSprite('GRINCH', FALLBACK_AVATAR, 60 + peek, footY - 2, 'right', frameIdle);
          ctx.drawImage(tree, 18, footY - tree.height + 6);
          drawSprite('DUENDE', FALLBACK_AVATAR, 146, footY, 'right', 2);
          drawSprite(null, targetTraits, 206, footY, 'front', frameIdle);
          drawMagicSphere(206, footY - 32, 34, t, true);
          break;
        }
        case 'DUENDE_SAVED_SELF': {
          // Grinch peeks behind tree, Duende in his own magic sphere with golden block pulse (2.8)
          const tree = getRoundedWinterTreeCanvas('md', 1);
          const peek = Math.round(Math.sin(t * 2.4) * 8);
          drawSprite('GRINCH', FALLBACK_AVATAR, 62 + peek, footY - 2, 'right', frameIdle);
          ctx.drawImage(tree, 20, footY - tree.height + 6);
          drawSprite('DUENDE', FALLBACK_AVATAR, 192, footY, 'front', 2);
          drawMagicSphere(192, footY - 32, 35, t, true);
          break;
        }
        case 'DUENDE_PATROL': {
          // UNCHANGED: Duende protects unattacked player in magic sphere — no Grinch
          drawSprite('DUENDE', FALLBACK_AVATAR, 106, footY, 'right', 2);
          drawSprite(null, targetTraits, 178, footY, 'front', frameIdle);
          drawMagicSphere(178, footY - 32, 34, t);
          break;
        }
        case 'DUENDE_IDLE': {
          // Close-up of Duende's face sleeping with closed eyes + Zzz
          const breath = Math.round(Math.sin(t * 1.9) * 1.5);
          const p = drawCloseUpPortrait('DUENDE', FALLBACK_AVATAR, W / 2, 24 + breath, 3, 'front');
          drawSleepingEyesAndZzz(p, '#f3c9aa', 17, t, W / 2 + 28, 62);
          break;
        }
        case 'QUIET_NIGHT': {
          // Close-up of Grinch's face sleeping with closed eyes + Zzz
          const breath = Math.round(Math.sin(t * 1.9) * 1.5);
          const p = drawCloseUpPortrait('GRINCH', FALLBACK_AVATAR, W / 2, 24 + breath, 3, 'front');
          drawSleepingEyesAndZzz(p, '#58ce52', 18, t, W / 2 + 28, 62);
          // Calm snoring mouth (replaces grin)
          p.sRect(17, 23, 10, 4, '#58ce52');
          const snoreOpen = Math.sin(t * 1.9) > 0.2;
          p.sRect(21, 24, 2, snoreOpen ? 2 : 1, '#1a622c');
          break;
        }
        case 'SANTA_FOUND': {
          // 2.7 Overhead prison spotlight cone illuminating the cell
          for (let s = 0; s < 14; s += 1) {
            const hw = 34 + s * 6;
            ctx.fillStyle = 'rgba(255, 240, 168, 0.08)';
            ctx.fillRect(W / 2 - hw, s * 10, hw * 2, 10);
          }
          // Close-up of angry Grinch behind prison bars on cobblestone wall (no snowy background)
          const quiver = Math.round(Math.sin(t * 16) * 0.6);
          const p = drawCloseUpPortrait('GRINCH', FALLBACK_AVATAR, W / 2 + quiver, 24, 3, 'front');
          // Angry V-shaped furrowed eyebrows
          p.sRect(15, 16, 2, 1, '#0e071a');
          p.sRect(17, 17, 2, 1, '#0e071a');
          p.sRect(19, 18, 1, 1, '#0e071a');
          p.sRect(27, 16, 2, 1, '#0e071a');
          p.sRect(25, 17, 2, 1, '#0e071a');
          p.sRect(24, 18, 1, 1, '#0e071a');
          // Intense angry scowling frown
          p.sRect(17, 23, 10, 4, '#58ce52');
          p.sRect(19, 24, 6, 1, '#0e071a');
          p.sRect(18, 25, 2, 1, '#0e071a');
          p.sRect(24, 25, 2, 1, '#0e071a');
          // Prison bars in front of Grinch
          drawPrisonBars();
          break;
        }
        case 'SANTA_MISS': {
          // Close-up of Santa with a much brighter, unmistakable sweeping flashlight beam!
          drawCloseUpPortrait('SANTA', FALLBACK_AVATAR, 70, 24, 3, 'right');

          const lx = 114;
          const ly = 86;
          const sweepY = 66 + Math.sin(t * 2.1) * 32;

          // Multi-layered vivid golden flashlight beam
          const steps = 22;
          for (let i = 0; i < steps; i += 1) {
            const frac = i / steps;
            const bx = Math.round(lx + 10 + (W - lx - 6) * frac);
            const by = Math.round(ly + (sweepY - ly) * frac);
            const outerR = Math.round(7 + frac * 46);
            const midR = Math.round(4 + frac * 28);
            const coreR = Math.round(2 + frac * 13);

            ctx.fillStyle = 'rgba(255, 198, 56, 0.28)';
            ctx.fillRect(bx - 4, by - outerR, 10, outerR * 2);
            ctx.fillStyle = 'rgba(255, 232, 112, 0.40)';
            ctx.fillRect(bx - 4, by - midR, 10, midR * 2);
            ctx.fillStyle = 'rgba(255, 252, 206, 0.46)';
            ctx.fillRect(bx - 3, by - coreR, 8, coreR * 2);
          }

          // Illuminated snow motes sparkling inside the light cone
          for (let i = 0; i < 10; i += 1) {
            const f = ((i * 0.13 + t * 0.28) % 0.85) + 0.12;
            const mx = Math.round(lx + 12 + (W - lx - 16) * f);
            const my = Math.round(ly + (sweepY - ly) * f + Math.sin(t * 4 + i * 2) * (10 * f));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(mx, my, 2, 2);
          }

          // Chunky pixel-art lantern / flashlight held by Santa
          ctx.fillStyle = '#0e071a';
          ctx.fillRect(lx - 12, ly - 9, 24, 18);
          ctx.fillStyle = '#3a4262';
          ctx.fillRect(lx - 10, ly - 7, 15, 14);
          ctx.fillStyle = '#6e7ca2';
          ctx.fillRect(lx - 9, ly - 6, 12, 4);
          ctx.fillStyle = '#f7c948';
          ctx.fillRect(lx + 4, ly - 8, 6, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(lx + 7, ly - 6, 4, 12);
          break;
        }
        case 'SANTA_IDLE': {
          // Close-up of Santa's face sleeping with closed eyes + Zzz
          const breath = Math.round(Math.sin(t * 1.9) * 1.5);
          const p = drawCloseUpPortrait('SANTA', FALLBACK_AVATAR, W / 2, 24 + breath, 3, 'front');
          drawSleepingEyesAndZzz(p, '#f3c9aa', 17, t, W / 2 + 28, 60);
          break;
        }
        case 'WIN_SANTA_FOUND':
        case 'WIN_GRINCH_WRONG': {
          // Polo Norte Victory: Santa, Duende, and all Renos jumping with animated arms & legs!
          const renoSpots = [26, 62, 186, 222, 254];
          renoSpots.forEach((rx, idx) => {
            const hop = Math.round(Math.abs(Math.sin(t * 4.5 + idx * 1.1)) * 9);
            drawJumpingCelebrationSprite('RENO', rx, footY, hop, t, idx * 1.1);
          });
          const santaHop = Math.round(Math.abs(Math.sin(t * 4.2)) * 10);
          const duendeHop = Math.round(Math.abs(Math.sin(t * 4.2 + 0.9)) * 9);
          drawJumpingCelebrationSprite('SANTA', 110, footY, santaHop, t, 0);
          drawJumpingCelebrationSprite('DUENDE', 150, footY, duendeHop, t, 0.9);
          for (let i = 0; i < 22; i += 1) {
            ctx.fillStyle =
              i % 4 === 0 ? '#f7c948' : i % 4 === 1 ? '#3df2e6' : i % 4 === 2 ? '#ff5466' : '#4cd964';
            ctx.fillRect(
              Math.round(((i * 29 + t * 22) % (W - 16)) + 8),
              Math.round(((i * 17 + t * 38) % (H - 26)) + 4),
              3,
              3
            );
          }
          break;
        }
        case 'WIN_GRINCH_SANTA':
        case 'WIN_GRINCH_WORD':
        case 'WIN_GRINCH_1V1': {
          // Close-up of ONLY Grinch's face laughing (NO "JAJA" bubbles — animated mouth opening & closing!)
          const laughPhase = Math.sin(t * 14);
          const laughBob = Math.round(Math.abs(laughPhase) * 4);
          const laughShake = Math.round(Math.sin(t * 20) * 1.2);
          const p = drawCloseUpPortrait(
            'GRINCH',
            FALLBACK_AVATAR,
            W / 2 + laughShake,
            24 - laughBob,
            3,
            'front'
          );

          // Squinted joyful laughing eyes when mouth opens wide
          if (laughPhase > 0.15) {
            p.sRect(15, 18, 5, 4, '#58ce52');
            p.sRect(24, 18, 5, 4, '#58ce52');
            // Happy ^ ^ arches
            p.sRect(16, 19, 3, 1, '#140920');
            p.sRect(15, 20, 1, 1, '#140920');
            p.sRect(19, 20, 1, 1, '#140920');
            p.sRect(25, 19, 3, 1, '#140920');
            p.sRect(24, 20, 1, 1, '#140920');
            p.sRect(28, 20, 1, 1, '#140920');
          }

          // Clear default mouth region and draw 3-stage open/close hearty laugh mouth
          p.sRect(17, 23, 10, 5, '#58ce52');
          if (laughPhase < -0.3) {
            // Stage 1: Wide mischievous closed grin
            p.sRect(18, 24, 8, 1, '#0e071a');
            p.sRect(17, 23, 1, 1, '#0e071a');
            p.sRect(26, 23, 1, 1, '#0e071a');
          } else if (laughPhase < 0.35) {
            // Stage 2: Half-open laughing mouth with upper teeth
            p.sRect(18, 23, 8, 3, '#0e071a');
            p.sRect(19, 23, 6, 1, '#ffffff');
            p.sRect(19, 24, 6, 1, '#621830');
          } else {
            // Stage 3: Wide open belly-laugh mouth with teeth and pink tongue
            p.sRect(17, 23, 10, 5, '#0e071a');
            p.sRect(18, 23, 8, 1, '#ffffff');
            p.sRect(18, 24, 8, 3, '#4a1026');
            p.sRect(20, 26, 4, 2, '#eb607e');
          }

          // Floating "JA" / "JAJA" laugh expressions around his face
          const float1 = Math.round((t * 16) % 24);
          const float2 = Math.round(((t + 0.55) * 16) % 24);
          const float3 = Math.round(((t + 1.05) * 16) % 24);
          drawLaughBubble(W / 2 + 50, 58 - float1, true);
          drawLaughBubble(W / 2 - 80, 66 - float2, false);
          drawLaughBubble(W / 2 - 90, 106 - float3, true);
          drawLaughBubble(W / 2 + 56, 108 - float2, false);
          break;
        }
      }

      if (beat.kind !== 'SANTA_FOUND') {
        snow.forEach((f) => {
          f.y = (f.y + f.speed * 0.016) % H;
          f.x = (f.x + Math.sin(t * 1.6 + f.drift) * 0.25 + W) % W;
          ctx.fillStyle = '#e6f6ff';
          ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
        });
      }

      // Proposal B: Pixel camera zoom frame on close-up portrait scenes
      const isCloseUpScene =
        beat.kind === 'GRINCH_HIT' ||
        beat.kind === 'DUENDE_IDLE' ||
        beat.kind === 'QUIET_NIGHT' ||
        beat.kind === 'SANTA_FOUND' ||
        beat.kind === 'SANTA_MISS' ||
        beat.kind === 'SANTA_IDLE' ||
        beat.kind === 'WIN_GRINCH_SANTA' ||
        beat.kind === 'WIN_GRINCH_WORD' ||
        beat.kind === 'WIN_GRINCH_1V1';
      if (isCloseUpScene) {
        drawCameraZoomFrame(t);
      }

      // 2.9 Crisp 180ms pixel-curtain wipe transition when entering a scene
      if (t < 0.18) {
        const wipe = 1 - t / 0.18;
        const barW = Math.ceil(W * wipe);
        ctx.fillStyle = '#0e071a';
        for (let row = 0; row < H; row += 8) {
          const stagger = (row / 8) % 2 === 0 ? 0 : 12;
          ctx.fillRect(0, row, Math.max(0, barW - stagger), 8);
        }
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [beat]);

  return (
    <div
      className="w-full max-w-[560px] mx-auto aspect-[280/136] bg-px-bg relative overflow-hidden"
      style={{ border: `2px solid ${beat.accent}`, boxShadow: 'inset 2px 2px 0 #070314' }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />
    </div>
  );
};

interface ResultCinematicOverlayProps {
  room: SanitizedRoomState;
  isAlive: boolean;
  isHost: boolean;
  myReady: boolean;
  readyCount: number;
  totalReady: number;
  onContinueMorning: () => void;
  onRestartGame: () => void;
  onCloseRoom: () => void;
  onDismissMorning: () => void;
}

export const ResultCinematicOverlay: React.FC<ResultCinematicOverlayProps> = ({
  room,
  isAlive,
  isHost,
  myReady,
  readyCount,
  totalReady,
  onContinueMorning,
  onRestartGame,
  onCloseRoom,
  onDismissMorning
}) => {
  const isGameOver = room.phase === 'GAME_OVER';
  const morningBeats = useMemo(() => buildMorningBeats(room), [room.morningReport, room.players]);
  const gameOverBeat = useMemo(() => buildGameOverBeat(room), [room.winner, room.winCause, room.winReason]);
  const [beatIdx, setBeatIdx] = useState(0);
  const [confirmClose, setConfirmClose] = useState(false);

  useEffect(() => {
    if (!confirmClose) return;
    const t = window.setTimeout(() => setConfirmClose(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClose]);

  useEffect(() => {
    setBeatIdx(0);
  }, [room.phase, room.round]);

  useEffect(() => {
    if (isGameOver || morningBeats.length <= 1 || beatIdx >= morningBeats.length - 1) return;
    const timer = window.setTimeout(() => {
      setBeatIdx((prev) => (prev < morningBeats.length - 1 ? prev + 1 : prev));
    }, 7500);
    return () => window.clearTimeout(timer);
  }, [isGameOver, morningBeats.length, room.round, beatIdx]);

  if (!isGameOver && morningBeats.length === 0) return null;

  const currentBeat = isGameOver
    ? gameOverBeat
    : morningBeats[Math.min(beatIdx, morningBeats.length - 1)];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-px-ink/90">
      <div className="pixel-panel animate-pixel-in w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="pixel-header-strip px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" style={{ color: currentBeat.accent }} />
            <h2 className="text-base sm:text-lg font-bold uppercase text-px-gold">
              {isGameOver ? 'Resultado final' : `Amanecer · Ronda ${room.morningReport?.round ?? room.round}`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!isGameOver && <CountdownBadge phaseEndsAt={room.phaseEndsAt} />}
            {!isGameOver && (
              <button
                onClick={() => {
                  soundEngine.clayTap();
                  onDismissMorning();
                }}
                className="pixel-btn p-1.5 bg-px-surface text-px-snow"
                aria-label="Ver plaza"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <PixelCinematicStage beat={currentBeat} />

          <div
            key={`${currentBeat.kind}-${beatIdx}`}
            className="pixel-subpanel animate-pixel-in p-3.5 text-center"
            style={{ borderColor: currentBeat.accent }}
          >
            <p className="text-base sm:text-lg font-bold text-px-snow">{currentBeat.caption}</p>
          </div>

          {!isGameOver ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {morningBeats.length > 1 && (
                  <>
                    <button
                      disabled={beatIdx === 0}
                      onClick={() => {
                        soundEngine.stepSwipe();
                        setBeatIdx((v) => Math.max(0, v - 1));
                      }}
                      className="pixel-btn p-2 bg-px-surface text-px-snow disabled:opacity-35"
                      aria-label="Escena anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1.5">
                      {morningBeats.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            soundEngine.stepSwipe();
                            setBeatIdx(i);
                          }}
                          className={`h-2.5 border border-px-ink ${
                            i === beatIdx ? 'w-6 bg-px-gold' : 'w-2.5 bg-px-surface'
                          }`}
                          aria-label={`Escena ${i + 1}`}
                        />
                      ))}
                    </div>
                    <button
                      disabled={beatIdx >= morningBeats.length - 1}
                      onClick={() => {
                        soundEngine.stepSwipe();
                        setBeatIdx((v) => Math.min(morningBeats.length - 1, v + 1));
                      }}
                      className="pixel-btn p-2 bg-px-surface text-px-snow disabled:opacity-35"
                      aria-label="Escena siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {beatIdx < morningBeats.length - 1 ? (
                <button
                  onClick={() => {
                    soundEngine.stepSwipe();
                    setBeatIdx((v) => Math.min(morningBeats.length - 1, v + 1));
                  }}
                  className="pixel-btn flex items-center gap-1.5 px-4 py-2 bg-px-gold text-px-ink text-sm font-bold uppercase"
                >
                  Continuar
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                isAlive && (
                  <button
                    disabled={myReady}
                    onClick={() => {
                      soundEngine.clayTap();
                      onContinueMorning();
                    }}
                    className={`pixel-btn flex items-center gap-1.5 px-4 py-2 text-sm font-bold uppercase disabled:opacity-75 ${
                      myReady
                        ? 'bg-px-surface text-px-duende border-px-duende'
                        : 'bg-px-gold text-px-ink'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" />
                    {myReady
                      ? `Esperando al resto (${readyCount}/${totalReady})`
                      : `Confirmar para seguir (${readyCount}/${totalReady})`}
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <RoleResultGrid players={room.players} />

              {isHost && (
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    onClick={() => {
                      soundEngine.clayTap();
                      onRestartGame();
                    }}
                    className="pixel-btn flex items-center gap-1.5 px-4 py-2 bg-px-grinch text-px-ink text-sm font-bold uppercase"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Nueva partida
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.clayTap();
                      if (!confirmClose) {
                        setConfirmClose(true);
                        return;
                      }
                      setConfirmClose(false);
                      onCloseRoom();
                    }}
                    className={`pixel-btn flex items-center gap-1.5 px-4 py-2 text-sm font-bold uppercase ${
                      confirmClose ? 'bg-px-gold text-px-ink' : 'bg-px-santa text-px-ink'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    {confirmClose ? '¿Seguro? Tocar de nuevo' : 'Cerrar y borrar'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ALL_DEFINED_CINEMATICS: Array<CinematicBeat & { trigger: string }> = [
  {
    kind: 'GRINCH_HIT',
    trigger: 'Amanecer · Ataque efectivo',
    caption: 'El Grinch atacó a Jugador. Queda fuera.',
    accent: '#4cd964',
    targetAvatar: FALLBACK_AVATAR
  },
  {
    kind: 'DUENDE_SAVED',
    trigger: 'Amanecer · Duende salva a otro',
    caption: 'El Grinch atacó a Jugador, pero el Duende lo salvó.',
    accent: '#2ec4b6',
    targetAvatar: FALLBACK_AVATAR
  },
  {
    kind: 'DUENDE_SAVED_SELF',
    trigger: 'Amanecer · Duende se salva solo',
    caption: 'El Grinch atacó al Duende, pero él mismo se protegió.',
    accent: '#2ec4b6'
  },
  {
    kind: 'DUENDE_PATROL',
    trigger: 'Amanecer · Protección sin ataque',
    caption: 'El Duende protegió a Jugador. Nadie lo atacó.',
    accent: '#2ec4b6',
    targetAvatar: FALLBACK_AVATAR
  },
  {
    kind: 'DUENDE_IDLE',
    trigger: 'Amanecer · Duende no actuó',
    caption: 'El Duende no protegió a nadie esta noche.',
    accent: '#8db2e6'
  },
  {
    kind: 'QUIET_NIGHT',
    trigger: 'Amanecer · Grinch no atacó',
    caption: 'El Grinch no atacó a nadie.',
    accent: '#8db2e6'
  },
  {
    kind: 'SANTA_FOUND',
    trigger: 'Amanecer · Santa descubre al Grinch',
    caption: 'Santa descubrió al Grinch.',
    accent: '#e83b4a'
  },
  {
    kind: 'SANTA_MISS',
    trigger: 'Amanecer · Santa investiga y falla',
    caption: 'Santa investigó y no encontró al Grinch.',
    accent: '#f7c948'
  },
  {
    kind: 'SANTA_IDLE',
    trigger: 'Amanecer · Santa no investigó',
    caption: 'Santa no investigó antes del amanecer.',
    accent: '#8db2e6'
  },
  {
    kind: 'WIN_SANTA_FOUND',
    trigger: 'Final · Victoria Polo Norte',
    caption: 'Gana el Polo Norte.',
    accent: '#e83b4a'
  },
  {
    kind: 'WIN_GRINCH_SANTA',
    trigger: 'Final · Victoria Grinch',
    caption: 'Gana el Grinch.',
    accent: '#4cd964'
  }
];

export const CinematicGalleryPreview: React.FC = () => (
  <div className="min-h-screen w-full bg-px-bg text-px-snow p-4 sm:p-6 overflow-y-auto">
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="pixel-panel px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-pixelTitle text-lg sm:text-xl uppercase text-px-gold">
            Galería de animaciones ({ALL_DEFINED_CINEMATICS.length})
          </h1>
          <p className="text-sm text-px-ice">
            Todas las escenas de amanecer y resultado final en vivo.
          </p>
        </div>
        <a
          href="/"
          className="pixel-btn px-3 py-1.5 bg-px-gold text-px-ink text-xs font-bold uppercase"
        >
          Volver al juego
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ALL_DEFINED_CINEMATICS.map((beat) => (
          <div key={beat.kind} className="pixel-panel p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-px-ice">{beat.trigger}</span>
              <span className="text-[11px] font-mono text-px-gold">{beat.kind}</span>
            </div>
            <PixelCinematicStage beat={beat} />
            <div className="pixel-subpanel p-2.5 text-center" style={{ borderColor: beat.accent }}>
              <p className="text-sm font-bold text-px-snow">{beat.caption}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
