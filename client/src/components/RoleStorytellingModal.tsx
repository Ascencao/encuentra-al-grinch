import React, { useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { ROLE_STORYTELLING } from '../../../shared/catalog';
import { PublicPlayer, Role, SanitizedRoomState } from '../../../shared/types';
import { RoleSpotlight2D } from '../scene/VillageScene2D';
import { RoleFace } from './RoleFace';
import { CountdownBadge } from './CountdownBadge';
import { soundEngine } from '../audio/SoundEngine';

interface RoleStorytellingModalProps {
  room: SanitizedRoomState;
  mePlayer: PublicPlayer;
  onReady: () => void;
}

const ROLE_PAPER_THEME: Record<Role, { bg: string; dark: string }> = {
  GRINCH: { bg: '#7ae88e', dark: '#1e6e36' },
  ELFO_OSCURO: { bg: '#c9a0ff', dark: '#4a1b80' },
  SANTA: { bg: '#ff8a96', dark: '#9e1c2e' },
  DUENDE: { bg: '#76e8dc', dark: '#156b64' },
  RENO: { bg: '#f5b878', dark: '#8a4c16' }
};

export const RoleStorytellingModal: React.FC<RoleStorytellingModalProps> = ({
  room,
  mePlayer,
  onReady
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev'>('next');
  const [pulse, setPulse] = useState(1);
  const [sentReady, setSentReady] = useState(false);

  const role: Role = room.me.role || 'RENO';
  const story = ROLE_STORYTELLING[role];
  const theme = ROLE_PAPER_THEME[role];

  const pickStep = (next: number) => {
    soundEngine.stepSwipe();
    setFlipDir(next >= stepIdx ? 'next' : 'prev');
    setStepIdx(next);
    setPulse((p) => p + 1);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 bg-px-ink/90">
      <div className="flex flex-col w-full max-w-xl max-h-[94vh]">
        {/* TOP-LEFT MANILA FOLDER TAB + COUNTDOWN */}
        <div className="flex items-end justify-between gap-2 pl-2 pr-1">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#ffe278] text-[#0e071a] font-bold text-xs sm:text-sm uppercase tracking-wider border-2 border-b-0 border-[#0e071a]"
            style={{ boxShadow: 'inset 2px 2px 0 #fff7c2' }}
          >
            <span>Tu rol secreto</span>
            <span className="px-1.5 py-0.5 bg-[#0e071a] text-[#ffe278] text-[11px]">
              Paso {stepIdx + 1}/{story.steps.length}
            </span>
          </div>
          <div className="mb-1">
            <CountdownBadge phaseEndsAt={room.phaseEndsAt} />
          </div>
        </div>

        {/* WARM MANILA FOLDER + SPIRAL RULED NOTEBOOK PAGE (IDENTICAL TO MANUAL) */}
        <div className="pixel-manila-folder p-2.5 sm:p-4 flex-1 min-h-0 flex flex-col">
          <div className="relative flex-1 flex flex-col pixel-notebook-paper overflow-hidden">
            {/* Left spiral metal coils & punched binder holes */}
            <div className="absolute left-0 top-0 bottom-0 w-7 flex flex-col justify-evenly items-center pointer-events-none z-10">
              {[0, 1, 2, 3, 4, 5].map((coil) => (
                <div key={coil} className="flex items-center -ml-2">
                  <span className="w-3.5 h-2 bg-[#2a1828] border border-[#6e7ca2]" />
                  <span className="w-2.5 h-2.5 bg-[#ffffff] border-2 border-[#2a1828] -ml-1" />
                </div>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto pl-9 pr-3 sm:pl-11 sm:pr-5 py-3.5 space-y-3">
              {/* Role stamp + concise subtitle (no redundant role name text next to avatar) */}
              <div className="flex items-center gap-2.5 pb-2 border-b-2 border-[#2a1828]/25">
                <div
                  className="p-0.5 border-2 border-[#2a1828]"
                  style={{ backgroundColor: theme.bg, boxShadow: '2px 2px 0 #2a1828' }}
                >
                  <RoleFace role={role} scale={1} />
                </div>
                <div
                  className="text-sm sm:text-base font-bold uppercase tracking-wider"
                  style={{ color: theme.dark }}
                >
                  {story.subtitle}
                </div>
              </div>

              {/* Taped pixel spotlight stage */}
              <div
                className="p-1 bg-[#ffffff] border-2 border-[#0e071a]"
                style={{ boxShadow: '4px 4px 0 #b8a878' }}
              >
                <RoleSpotlight2D
                  traits={mePlayer.avatar}
                  roleOverlay={role}
                  gesturePulse={pulse}
                  accentHex={story.accentHex}
                />
              </div>

              {/* Secret word (Polo Norte) / category (Grinch & Elfo Oscuro) + ally badge */}
              {room.me.allyName && (
                <div className="p-2.5 bg-[#ead8ff] border-2 border-[#2a1828] text-sm text-[#1c1228]">
                  {role === 'ELFO_OSCURO' ? (
                    <span>
                      Tu líder (Grinch): <strong className="text-[#4a1b80]">{room.me.allyName}</strong>
                    </span>
                  ) : (
                    <span>
                      Tu secuaz (Elfo Oscuro): <strong className="text-[#4a1b80]">{room.me.allyName}</strong>
                    </span>
                  )}
                </div>
              )}

              {room.settings.secretWordEnabled && (room.me.secretWord || room.me.secretCategory) && (
                <div className="p-2.5 bg-[#fff2b2] border-2 border-[#2a1828] text-sm text-[#1c1228]">
                  {room.me.secretWord ? (
                    <div>
                      Palabra clave:{' '}
                      <strong className="text-[#1e6e36]">{room.me.secretWord}</strong>
                    </div>
                  ) : (
                    <>
                      <div>
                        Categoría: <strong>{room.me.secretCategory}</strong>
                      </div>
                      <div className="mt-0.5 font-medium text-[#1e6e36]">
                        {role === 'ELFO_OSCURO'
                          ? 'Solo ves la categoría. Apoya al Grinch sin ser descubierto.'
                          : 'Solo ves la categoría. Usa el botón Adivinar palabra en debate o noche.'}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Animated ruled notebook section */}
              <div
                key={stepIdx}
                className={`relative p-3 bg-[#fffcf0]/85 border-2 border-[#2a1828] ${
                  flipDir === 'next' ? 'animate-page-next' : 'animate-page-prev'
                }`}
              >
                <div
                  className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1"
                  style={{ color: theme.dark }}
                >
                  {story.steps[stepIdx].heading}
                </div>
                <p className="text-sm sm:text-base font-medium text-[#1c1228] leading-snug">
                  {story.steps[stepIdx].body}
                </p>
                <span
                  className="absolute right-0 bottom-0 w-3 h-3 border-t-2 border-l-2 border-[#2a1828]"
                  style={{ backgroundColor: theme.bg }}
                />
              </div>
            </div>

            {/* Pinned footer controls (always visible on mobile & desktop, matching wireframe 3) */}
            <div className="shrink-0 pl-9 pr-3 sm:pl-11 sm:pr-5 py-2.5 border-t-2 border-[#2a1828]/25 bg-[#fff4c4] space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {story.steps.map((s, i) => (
                  <button
                    key={s.heading}
                    type="button"
                    onClick={() => pickStep(i)}
                    className="pixel-btn px-2 py-1 text-xs font-bold uppercase"
                    style={{
                      backgroundColor: i === stepIdx ? theme.bg : '#f4e4b4',
                      color: '#1c1228'
                    }}
                  >
                    {i + 1}. {s.heading}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {stepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => pickStep(stepIdx - 1)}
                    className="pixel-btn py-2 bg-[#f4e4b4] text-[#1c1228] text-xs sm:text-sm font-bold uppercase"
                  >
                    ← Anterior
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => pickStep(Math.min(story.steps.length - 1, stepIdx + 1))}
                    className="pixel-btn py-2 bg-[#ffe278] text-[#1c1228] text-xs sm:text-sm font-bold uppercase"
                  >
                    Siguiente →
                  </button>
                )}

                <button
                  disabled={sentReady || mePlayer.readyForNextPhase}
                  onClick={() => {
                    soundEngine.clayTap();
                    setSentReady(true);
                    onReady();
                  }}
                  className="pixel-btn flex items-center justify-center gap-1.5 py-2 bg-[#7ae88e] text-[#1c1228] text-xs sm:text-sm font-bold uppercase disabled:opacity-60"
                >
                  <CheckSquare className="w-4 h-4" />
                  {sentReady || mePlayer.readyForNextPhase
                    ? `Esperando (${room.players.filter((p) => p.connected && p.readyForNextPhase).length}/${room.players.filter((p) => p.connected).length})`
                    : `Entendido (${room.players.filter((p) => p.connected && p.readyForNextPhase).length}/${room.players.filter((p) => p.connected).length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
