import React, { useEffect, useRef } from 'react';
import { AvatarTraits, Role } from '../../../shared/types';
import { getCharacterSprite2D } from '../scene/pixelArt2D';

export const ROLE_THEME: Record<Role, { bg: string; bgDark: string; border: string; label: string }> = {
  GRINCH: { bg: '#2a9a52', bgDark: '#14452a', border: '#56d476', label: 'Grinch' },
  ELFO_OSCURO: { bg: '#6b2fb3', bgDark: '#2c114d', border: '#b87cff', label: 'Elfo Oscuro' },
  SANTA: { bg: '#c92a3e', bgDark: '#5a1424', border: '#ff5466', label: 'Santa' },
  DUENDE: { bg: '#1f9a90', bgDark: '#0e4440', border: '#3df2e6', label: 'Duende' },
  RENO: { bg: '#b8742e', bgDark: '#4e2e12', border: '#f0a860', label: 'Reno' }
};

const DUMMY_TRAITS: AvatarTraits = {
  skinTone: '#f1c7a5',
  bodyColor: '#b93838',
  hairStyle: 'p2_despeinado',
  hairLabel: '',
  hairColor: 'castano_oscuro',
  hairColorLabel: '',
  headAccessory: 'ninguno',
  headLabel: '',
  faceFeature: 'nariz_roja',
  faceLabel: '',
  neckWear: 'bufanda_rayas',
  neckLabel: ''
};

const FACE_W = 44;
const FACE_H = 36;
const faceCache = new Map<Role, HTMLCanvasElement>();

const ROLE_CROP_Y: Record<Role, number> = {
  GRINCH: 3,
  ELFO_OSCURO: 2,
  SANTA: 5,
  DUENDE: 2,
  RENO: 2
};

export function getRoleFaceCanvas(role: Role): HTMLCanvasElement {
  const cached = faceCache.get(role);
  if (cached) return cached;
  const sprite = getCharacterSprite2D(DUMMY_TRAITS, {
    alive: true,
    roleOverlay: role,
    frame: 0,
    facing: 'front'
  });
  const c = document.createElement('canvas');
  c.width = FACE_W;
  c.height = FACE_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, 0, ROLE_CROP_Y[role], FACE_W, FACE_H, 0, 0, FACE_W, FACE_H);
  faceCache.set(role, c);
  return c;
}

export const RoleFace: React.FC<{ role: Role; scale?: number; className?: string }> = ({
  role,
  scale = 2,
  className = ''
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, FACE_W, FACE_H);
    ctx.drawImage(getRoleFaceCanvas(role), 0, 0);
  }, [role]);
  return (
    <canvas
      ref={ref}
      width={FACE_W}
      height={FACE_H}
      aria-label={ROLE_THEME[role].label}
      className={className}
      style={{ width: FACE_W * scale, height: FACE_H * scale, imageRendering: 'pixelated' }}
    />
  );
};

export const RoleResultGrid: React.FC<{
  players: Array<{ id: string; name: string; alive: boolean; revealedRole?: Role }>;
  className?: string;
}> = ({ players, className = '' }) => {
  const byRole = (role: Role) => players.filter((p) => (p.revealedRole || 'RENO') === role);
  const hasElfoOscuro = byRole('ELFO_OSCURO').length > 0;
  const specials: Role[] = hasElfoOscuro
    ? ['GRINCH', 'ELFO_OSCURO', 'SANTA', 'DUENDE']
    : ['GRINCH', 'SANTA', 'DUENDE'];
  const renos = byRole('RENO');
  const renoTheme = ROLE_THEME.RENO;

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Fixed order: Grinch, (Elfo Oscuro if 9-20 players), Santa, Duende */}
      <div className={`grid grid-cols-1 ${hasElfoOscuro ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'} gap-2`}>
        {specials.map((role) => {
          const list = byRole(role);
          const theme = ROLE_THEME[role];
          return (
            <div
              key={role}
              title={theme.label}
              className="flex items-center gap-2.5 p-2 pr-3 border-2"
              style={{
                backgroundColor: theme.bgDark,
                borderColor: theme.border,
                boxShadow: `inset 0 -4px 0 ${theme.bg}, 4px 4px 0 #0e071a`
              }}
            >
              <div className="shrink-0" style={{ backgroundColor: theme.bg, border: '2px solid #0e071a' }}>
                <RoleFace role={role} scale={2} />
              </div>
              <div className="min-w-0 flex flex-col gap-0.5">
                {list.length > 0 ? (
                  list.map((p) => (
                    <span
                      key={p.id}
                      className="font-bold text-px-snow text-sm sm:text-base truncate"
                      style={{ opacity: p.alive ? 1 : 0.75 }}
                    >
                      {p.name}
                      {!p.alive ? ' ✕' : ''}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-px-ice/70">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4) Renos container with all Reno nicknames listed inside */}
      {renos.length > 0 && (
        <div
          title={renoTheme.label}
          className="flex items-start gap-2.5 p-2 pr-3 border-2"
          style={{
            backgroundColor: renoTheme.bgDark,
            borderColor: renoTheme.border,
            boxShadow: `inset 0 -4px 0 ${renoTheme.bg}, 4px 4px 0 #0e071a`
          }}
        >
          <div className="shrink-0" style={{ backgroundColor: renoTheme.bg, border: '2px solid #0e071a' }}>
            <RoleFace role="RENO" scale={2} />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {renos.map((p) => (
              <span
                key={p.id}
                className="px-2 py-0.5 text-xs sm:text-sm font-bold text-px-snow border border-px-ink"
                style={{
                  backgroundColor: renoTheme.bg,
                  opacity: p.alive ? 1 : 0.72
                }}
              >
                {p.name}
                {!p.alive ? ' ✕' : ''}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
