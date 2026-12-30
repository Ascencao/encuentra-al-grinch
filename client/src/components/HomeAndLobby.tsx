import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  HelpCircle,
  Play,
  Settings,
  Snowflake,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { Role, TimerPresetKey } from '../../../shared/types';
import { detectTimerPreset, TIMER_PRESETS } from '../../../shared/catalog';
import { useGameStore } from '../store/useGameStore';
import { soundEngine } from '../audio/SoundEngine';
import { RoleFace, ROLE_THEME } from './RoleFace';

const QUICK_ROLES: Array<{ role: Role; action: string }> = [
  { role: 'GRINCH', action: 'Ataca de noche o adivina la palabra.' },
  { role: 'ELFO_OSCURO', action: 'Secuaz (9–20 jug.). Ataca en noches pares o todas.' },
  { role: 'SANTA', action: 'Investiga de noche y atrapa al Grinch.' },
  { role: 'DUENDE', action: 'Protege a 1 jugador cada noche.' },
  { role: 'RENO', action: 'Da pistas, vota sospecha y guía a Santa.' }
];

const QUICK_STEPS = ['1. Pista', '2. Debate', '3. Noche', '4. Amanecer'];

const QuickSummaryContent: React.FC = () => (
  <div className="space-y-2">
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
      {QUICK_ROLES.map((item) => {
        const theme = ROLE_THEME[item.role];
        return (
          <div
            key={item.role}
            className="p-2 bg-px-bg border-2 flex flex-col items-center text-center gap-1"
            style={{ borderColor: theme.border }}
          >
            <RoleFace role={item.role} scale={1} className="shrink-0" />
            <span
              className="text-[11px] font-bold uppercase tracking-wide leading-none"
              style={{ color: theme.border }}
            >
              {theme.label}
            </span>
            <p className="text-[11px] text-px-snow leading-tight">{item.action}</p>
          </div>
        );
      })}
    </div>
    <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5 text-[11px] font-bold uppercase">
      {QUICK_STEPS.map((step, idx) => (
        <React.Fragment key={step}>
          <span className="pixel-tag px-1.5 py-0.5 text-px-gold">{step}</span>
          {idx < QUICK_STEPS.length - 1 && <span className="text-px-ice">→</span>}
        </React.Fragment>
      ))}
    </div>
  </div>
);

export const HomeScreen: React.FC = () => {
  const { createRoom, joinRoom, error, notice, setRulesOpen, muted, toggleMuted, connected } =
    useGameStore();

  const [name, setName] = useState('');
  const [code, setCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('sala') || '').toUpperCase();
  });
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [slowWake, setSlowWake] = useState(false);
  const [quickGuideOpen, setQuickGuideOpen] = useState(false);

  React.useEffect(() => {
    if (connected) {
      setSlowWake(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowWake(true), 4000);
    return () => window.clearTimeout(timer);
  }, [connected]);

  React.useEffect(() => {
    const url = new URL(window.location.href);
    const trimmed = code.trim().toUpperCase();
    if (trimmed) {
      url.searchParams.set('sala', trimmed);
    } else {
      url.searchParams.delete('sala');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [code]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim()) return;
    setBusy('create');
    soundEngine.clayTap();
    await createRoom({ name: name.trim() });
    setBusy(null);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim() || !code.trim()) return;
    setBusy('join');
    soundEngine.clayTap();
    await joinRoom({ name: name.trim(), code: code.trim().toUpperCase() });
    setBusy(null);
  };

  const hasPresetCode = code.trim().length >= 4;

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-end sm:justify-center p-3 sm:p-4 safe-bottom relative z-10">
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 z-20 safe-top">
        <button
          onClick={() => setRulesOpen(true)}
          className="pixel-btn flex items-center gap-1.5 px-3 py-2 bg-px-panel text-px-gold text-xs sm:text-sm font-bold uppercase"
        >
          <BookOpen className="w-4 h-4" />
          Reglas
        </button>
        <button
          onClick={toggleMuted}
          className="pixel-btn p-2 bg-px-panel text-px-gold"
          aria-label="Alternar sonido"
        >
          {muted ? <VolumeX className="w-4 h-4 text-px-ice" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      <div className="pixel-panel animate-pixel-in w-full max-w-md">
        <div className="pixel-header-strip px-4 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-px-grinch border-2 border-[#0e071a] flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5 text-px-ink" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-px-gold uppercase leading-tight truncate">
                Encuentra al Grinch
              </h1>
              <p className="text-xs text-px-ice">Aldea Nocturna del Polo Norte</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.clayTap();
              setQuickGuideOpen(true);
            }}
            className="pixel-btn shrink-0 px-2 py-1 bg-px-surface text-px-gold text-xs font-bold uppercase flex items-center gap-1"
            title="¿Cómo se juega? (10 seg)"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">10s</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {notice && (
            <div className="p-2.5 bg-px-duende/20 border-2 border-px-duende text-xs sm:text-sm text-px-snow">
              {notice}
            </div>
          )}
          {error && (
            <div className="p-2.5 bg-px-santa/20 border-2 border-px-santa text-xs sm:text-sm text-px-snow">
              {error}
            </div>
          )}

          {/* Direct unified Home flow matching wireframe: Name -> Create OR — o únete con código — -> Code + Enter */}
          <form onSubmit={hasPresetCode ? handleJoin : handleCreate} className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase text-px-ice mb-1">
                Tu nombre (máx. 24 caracteres)
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Matías"
                className="pixel-input w-full px-3 py-2 text-base"
              />
            </div>

            <button
              type="button"
              onClick={(e) => void handleCreate(e)}
              disabled={busy !== null || !connected || !name.trim()}
              className="pixel-btn w-full py-2.5 bg-px-grinch text-px-ink font-pixelTitle text-sm font-bold uppercase disabled:opacity-50"
            >
              {!connected
                ? slowWake
                  ? 'Despertando servidor... (hasta 40 s)'
                  : 'Conectando...'
                : busy === 'create'
                ? 'Creando sala...'
                : 'Crear nueva sala'}
            </button>

            <div className="flex items-center gap-2 text-xs text-px-ice/80 font-bold">
              <span className="h-[2px] flex-1 bg-px-surface" />
              <span>— o únete con código —</span>
              <span className="h-[2px] flex-1 bg-px-surface" />
            </div>

            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input
                type="text"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CÓDIGO (5 letras)"
                className="pixel-input w-full px-3 py-2 text-base uppercase tracking-widest font-pixelTitle"
              />
              <button
                type="button"
                onClick={(e) => void handleJoin(e)}
                disabled={busy !== null || !connected || !name.trim() || !code.trim()}
                className={`pixel-btn px-4 py-2 font-pixelTitle text-sm font-bold uppercase disabled:opacity-50 ${
                  hasPresetCode ? 'bg-px-gold text-px-ink' : 'bg-px-cyan text-px-ink'
                }`}
              >
                {busy === 'join' ? '...' : 'Entrar'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {quickGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-px-ink/80 flex items-center justify-center p-3 sm:p-4 safe-top safe-bottom"
          onClick={() => setQuickGuideOpen(false)}
        >
          <div
            className="pixel-panel animate-pixel-in w-full max-w-2xl max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pixel-header-strip px-4 py-2.5 flex items-center justify-between gap-2">
              <span className="text-sm font-bold uppercase text-px-gold flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4" />
                Resumen rápido · Roles y ronda
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.clayTap();
                  setQuickGuideOpen(false);
                }}
                className="pixel-btn p-1 bg-px-surface text-px-snow"
                aria-label="Cerrar resumen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 sm:p-4 space-y-3 flex-1 min-h-0 overflow-y-auto">
              <QuickSummaryContent />
              <div className="flex items-center justify-end gap-2 pt-1 border-t-2 border-px-surface">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.clayTap();
                    setQuickGuideOpen(false);
                    setRulesOpen(true);
                  }}
                  className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 bg-px-surface text-px-gold text-xs font-bold uppercase"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Manual completo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.clayTap();
                    setQuickGuideOpen(false);
                  }}
                  className="pixel-btn px-3.5 py-1.5 bg-px-gold text-px-ink text-xs font-bold uppercase"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const LobbyOverlay: React.FC = () => {
  const { room, updateSettings, kickPlayer, startGame, closeRoom, leaveLocal, error, setError } =
    useGameStore();
  const [copied, setCopied] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [startingGame, setStartingGame] = useState(false);

  React.useEffect(() => {
    if (!confirmClose) return;
    const t = window.setTimeout(() => setConfirmClose(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClose]);

  React.useEffect(() => {
    if (!confirmLeave) return;
    const t = window.setTimeout(() => setConfirmLeave(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmLeave]);

  // Local draft inputs so typing (including spaces & erasing numbers) is 100% fluid without server echo overwrites
  const [draftCategory, setDraftCategory] = useState(room?.settings.customCategory ?? '');
  const [draftWord, setDraftWord] = useState(room?.settings.customWord ?? '');
  const [draftClues, setDraftClues] = useState(String(room?.settings.cluesSeconds ?? 45));
  const [draftDebate, setDraftDebate] = useState(String(room?.settings.debateSeconds ?? 90));
  const [draftNight, setDraftNight] = useState(String(room?.settings.nightSeconds ?? 45));
  const focusedFieldRef = React.useRef<string | null>(null);
  const debounceRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!room) return;
    if (focusedFieldRef.current !== 'category') setDraftCategory(room.settings.customCategory);
    if (focusedFieldRef.current !== 'word') setDraftWord(room.settings.customWord);
    if (focusedFieldRef.current !== 'clues') setDraftClues(String(room.settings.cluesSeconds));
    if (focusedFieldRef.current !== 'debate') setDraftDebate(String(room.settings.debateSeconds));
    if (focusedFieldRef.current !== 'night') setDraftNight(String(room.settings.nightSeconds));
  }, [
    room?.settings.customCategory,
    room?.settings.customWord,
    room?.settings.cluesSeconds,
    room?.settings.debateSeconds,
    room?.settings.nightSeconds
  ]);

  React.useEffect(
    () => () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    },
    []
  );

  if (!room) return null;
  const me = room.players.find((p) => p.id === room.me.playerId);
  const isHost = Boolean(me?.isHost);

  const clampNum = (raw: string, fallback: number, min: number, max: number) => {
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(min, Math.min(max, parsed));
  };

  const scheduleTextSync = (nextCategory: string, nextWord: string) => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void updateSettings({
        customCategory: nextCategory.trim(),
        customWord: nextWord.trim()
      });
    }, 350);
  };

  const commitTimer = (
    field: 'cluesSeconds' | 'debateSeconds' | 'nightSeconds',
    raw: string,
    fallback: number,
    min: number,
    max: number,
    setter: (v: string) => void
  ) => {
    const finalVal = clampNum(raw, fallback, min, max);
    setter(String(finalVal));
    if (finalVal !== fallback) {
      void updateSettings({ [field]: finalVal });
    }
  };

  const hasIncompleteCustomWord =
    room.settings.secretWordEnabled &&
    Boolean(draftCategory.trim()) !== Boolean(draftWord.trim());

  const handleStartGame = async () => {
    if (startingGame) return;
    if (hasIncompleteCustomWord) {
      setError('Completa categoría y palabra clave, o deja ambos campos vacíos para usar una aleatoria.');
      return;
    }
    setStartingGame(true);
    try {
      setError(null);
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      const nextClues = clampNum(draftClues, room.settings.cluesSeconds, 15, 120);
      const nextDebate = clampNum(draftDebate, room.settings.debateSeconds, 20, 240);
      const nextNight = clampNum(draftNight, room.settings.nightSeconds, 15, 120);
      await updateSettings({
        customCategory: draftCategory.trim(),
        customWord: draftWord.trim(),
        cluesSeconds: nextClues,
        debateSeconds: nextDebate,
        nightSeconds: nextNight
      });
      await startGame();
    } finally {
      setStartingGame(false);
    }
  };

  const shareUrl = `${window.location.origin}/?sala=${room.code}`;

  React.useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('sala') !== room.code) {
      url.searchParams.set('sala', room.code);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, [room.code]);

  const copyInvite = async () => {
    soundEngine.confirmBell();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    /* Wireframe 2. Lobby: Desktop right side-panel keeping plaza clear on left; Mobile compact bottom panel */
    <div className="pointer-events-none fixed inset-x-0 bottom-0 lg:inset-x-auto lg:right-4 lg:top-16 lg:bottom-4 z-20 p-2 sm:p-3 lg:p-0 safe-bottom flex justify-center lg:block">
      <div className="pointer-events-auto pixel-panel animate-pixel-in w-full max-w-3xl lg:w-[390px] max-h-[54dvh] lg:max-h-full lg:h-full flex flex-col overflow-hidden">
        <div className="shrink-0 pixel-header-strip px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-sm uppercase font-bold text-px-ice">Sala:</span>
            <span className="font-pixelTitle text-xl text-px-gold tracking-widest">{room.code}</span>
            <button
              onClick={copyInvite}
              className="pixel-btn flex items-center gap-1 px-2.5 py-1 bg-px-surface text-px-snow text-sm font-bold uppercase"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-px-grinch" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar enlace'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="pixel-tag px-2.5 sm:px-3 py-1 flex items-center gap-1.5 text-xs sm:text-sm text-px-snow">
              <Users className="w-4 h-4 text-px-gold" />
              <span>
                <strong>{room.players.length}</strong>{' '}
                <span className="hidden sm:inline">
                  {room.players.length === 1 ? 'participante' : 'participantes'} (mín. 4)
                </span>
                <span className="sm:hidden">/20</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.clayTap();
                setMobileSummaryOpen((v) => !v);
                setMobileSettingsOpen(false);
              }}
              className={`sm:hidden pixel-btn flex items-center gap-1 px-2 py-1 text-xs font-bold uppercase ${
                mobileSummaryOpen ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-ice'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Roles
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.clayTap();
                setMobileSettingsOpen((v) => !v);
                setMobileSummaryOpen(false);
              }}
              className={`sm:hidden pixel-btn flex items-center gap-1 px-2 py-1 text-xs font-bold uppercase ${
                mobileSettingsOpen ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-gold'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Ajustes
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 space-y-3 flex-1 min-h-0 overflow-y-auto">
          {error && (
            <div className="p-2.5 bg-px-santa/20 border-2 border-px-santa text-xs text-px-snow">
              {error}
            </div>
          )}

          {/* Live list of joined players so host on mobile sees arrivals immediately */}
          <div className="flex flex-wrap items-center gap-1.5">
            {room.players.map((p) => (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold border ${
                  p.connected
                    ? 'bg-px-bg border-px-border text-px-snow'
                    : 'bg-px-bg/50 border-px-border/50 text-px-ice/60'
                }`}
              >
                <span style={{ color: p.chatColor }}>●</span> {p.name}
                {p.isHost ? ' ★' : ''}
                {!p.connected && <span className="text-[10px]">(offline)</span>}
                {isHost && !p.isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.clayTap();
                      void kickPlayer(p.id);
                    }}
                    title={`Retirar a ${p.name}`}
                    aria-label={`Retirar a ${p.name}`}
                    className="ml-0.5 px-1 text-px-santa hover:text-px-snow font-bold"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>

          {/* Quick visual summary of the 4 roles and 4-step round loop */}
          <div className={`${mobileSummaryOpen ? 'block' : 'hidden sm:block'} pixel-subpanel p-2.5`}>
            <QuickSummaryContent />
          </div>

          <div className={`${mobileSettingsOpen ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3`}>
            <div className="pixel-subpanel p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold uppercase text-px-gold flex items-center gap-1.5">
                  <Settings className="w-4 h-4 shrink-0" />
                  Palabra secreta
                </span>
                <div className="flex items-center gap-2">
                  {room.settings.secretWordEnabled && (
                    <span className="pixel-tag px-1.5 py-0.5 text-[11px] font-bold text-px-ice">
                      Grinch: solo categoría
                    </span>
                  )}
                  {isHost ? (
                    <input
                      type="checkbox"
                      checked={room.settings.secretWordEnabled}
                      onChange={(e) => {
                        soundEngine.clayTap();
                        void updateSettings({ secretWordEnabled: e.target.checked });
                      }}
                      className="w-4 h-4 accent-px-grinch cursor-pointer"
                    />
                  ) : (
                    <span className="text-xs text-px-grinch font-bold uppercase">
                      {room.settings.secretWordEnabled ? 'Activa' : 'Inactiva'}
                    </span>
                  )}
                </div>
              </div>
              {isHost && room.settings.secretWordEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 pt-1">
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Categoría propia"
                    value={draftCategory}
                    onFocus={() => {
                      focusedFieldRef.current = 'category';
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftCategory(val);
                      scheduleTextSync(val, draftWord);
                    }}
                    onBlur={() => {
                      focusedFieldRef.current = null;
                      if (debounceRef.current) window.clearTimeout(debounceRef.current);
                      void updateSettings({ customCategory: draftCategory.trim() });
                    }}
                    className="pixel-input px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Palabra propia"
                    value={draftWord}
                    onFocus={() => {
                      focusedFieldRef.current = 'word';
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftWord(val);
                      scheduleTextSync(draftCategory, val);
                    }}
                    onBlur={() => {
                      focusedFieldRef.current = null;
                      if (debounceRef.current) window.clearTimeout(debounceRef.current);
                      void updateSettings({ customWord: draftWord.trim() });
                    }}
                    className="pixel-input px-2.5 py-1.5 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="pixel-subpanel p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold uppercase text-px-gold">
                  Ritmo y tiempos (seg)
                </span>
                {detectTimerPreset(room.settings) === 'custom' && (
                  <span className="pixel-tag px-1.5 py-0.5 text-[10px] font-bold uppercase text-px-ice">
                    Personalizada
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['fast', 'standard', 'relaxed'] as Array<Exclude<TimerPresetKey, 'custom'>>).map(
                  (presetKey) => {
                    const active = detectTimerPreset(room.settings) === presetKey;
                    const preset = TIMER_PRESETS[presetKey];
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          soundEngine.stepSwipe();
                          void updateSettings(preset.values);
                        }}
                        className={`pixel-btn px-2 py-1 text-xs font-bold uppercase disabled:opacity-60 ${
                          active ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-snow'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  }
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <label className="block">
                  <span className="text-xs text-px-ice">Pistas</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="15–120"
                    title="Rango: 15 a 120 seg"
                    disabled={!isHost}
                    value={draftClues}
                    onFocus={() => {
                      focusedFieldRef.current = 'clues';
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setDraftClues(digits);
                    }}
                    onBlur={() => {
                      focusedFieldRef.current = null;
                      commitTimer(
                        'cluesSeconds',
                        draftClues,
                        room.settings.cluesSeconds,
                        15,
                        120,
                        setDraftClues
                      );
                    }}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-px-ice">Debate</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="20–240"
                    title="Rango: 20 a 240 seg"
                    disabled={!isHost}
                    value={draftDebate}
                    onFocus={() => {
                      focusedFieldRef.current = 'debate';
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setDraftDebate(digits);
                    }}
                    onBlur={() => {
                      focusedFieldRef.current = null;
                      commitTimer(
                        'debateSeconds',
                        draftDebate,
                        room.settings.debateSeconds,
                        20,
                        240,
                        setDraftDebate
                      );
                    }}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-px-ice">Noche</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="15–120"
                    title="Rango: 15 a 120 seg"
                    disabled={!isHost}
                    value={draftNight}
                    onFocus={() => {
                      focusedFieldRef.current = 'night';
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setDraftNight(digits);
                    }}
                    onBlur={() => {
                      focusedFieldRef.current = null;
                      commitTimer(
                        'nightSeconds',
                        draftNight,
                        room.settings.nightSeconds,
                        15,
                        120,
                        setDraftNight
                      );
                    }}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {isHost ? (
              <>
                <button
                  onClick={() => {
                    soundEngine.clayTap();
                    if (!confirmClose) {
                      setConfirmClose(true);
                      return;
                    }
                    setConfirmClose(false);
                    void closeRoom();
                  }}
                  className={`pixel-btn flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold uppercase ${
                    confirmClose ? 'bg-px-gold text-px-ink' : 'bg-px-santa text-px-ink'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {confirmClose ? '¿Seguro? Tocar de nuevo' : 'Cerrar y borrar sala'}
                </button>
                <button
                  disabled={startingGame || room.players.length < 4}
                  onClick={() => void handleStartGame()}
                  className="pixel-btn flex items-center gap-2 px-5 py-2.5 bg-px-grinch text-px-ink font-pixelTitle text-sm font-bold uppercase disabled:opacity-40"
                >
                  <Play className="w-4 h-4" />
                  {startingGame ? 'Iniciando...' : `Iniciar partida (${room.players.length})`}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    soundEngine.clayTap();
                    if (!confirmLeave) {
                      setConfirmLeave(true);
                      return;
                    }
                    setConfirmLeave(false);
                    leaveLocal();
                  }}
                  className={`pixel-btn px-3.5 py-2 text-sm font-bold uppercase ${
                    confirmLeave ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-snow'
                  }`}
                >
                  {confirmLeave ? '¿Salir? Tocar de nuevo' : 'Salir'}
                </button>
                <span className="text-sm text-px-gold font-bold uppercase">
                  Esperando inicio del anfitrión...
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
