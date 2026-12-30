import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Play,
  Settings,
  Snowflake,
  Trash2,
  Users,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { soundEngine } from '../audio/SoundEngine';

export const HomeScreen: React.FC = () => {
  const { createRoom, joinRoom, error, notice, setRulesOpen, muted, toggleMuted, connected } =
    useGameStore();

  const [mode, setMode] = useState<'create' | 'join'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('sala') ? 'join' : 'create';
  });
  const [name, setName] = useState('');
  const [code, setCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('sala') || '').toUpperCase();
  });
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    const url = new URL(window.location.href);
    const trimmed = code.trim().toUpperCase();
    if (mode === 'join' && trimmed) {
      url.searchParams.set('sala', trimmed);
    } else {
      url.searchParams.delete('sala');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [code, mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    soundEngine.clayTap();
    if (mode === 'create') {
      await createRoom({ name });
    } else {
      await joinRoom({ name, code });
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative z-10">
      <div className="fixed top-4 right-4 flex items-center gap-2 z-20">
        <button
          onClick={() => setRulesOpen(true)}
          className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 bg-px-panel text-px-gold text-sm font-bold uppercase"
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
        <div className="pixel-header-strip px-5 py-4 flex items-center gap-3">
          <div className="w-11 h-11 bg-px-grinch border-2 border-px-ink flex items-center justify-center shrink-0">
            <Snowflake className="w-6 h-6 text-px-ink" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-px-gold uppercase leading-tight">
              Encuentra al Grinch
            </h1>
            <p className="text-sm text-px-ice mt-0.5">
              Aldea Nocturna del Polo Norte
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.stepSwipe();
                setMode('create');
              }}
              className={`pixel-btn py-2.5 text-sm font-bold uppercase ${
                mode === 'create' ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-snow'
              }`}
            >
              Crear sala
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.stepSwipe();
                setMode('join');
              }}
              className={`pixel-btn py-2.5 text-sm font-bold uppercase ${
                mode === 'join' ? 'bg-px-gold text-px-ink' : 'bg-px-surface text-px-snow'
              }`}
            >
              Unirme a sala
            </button>
          </div>

          {notice && (
            <div className="p-3 bg-px-duende/20 border-2 border-px-duende text-sm text-px-snow">
              {notice}
            </div>
          )}
          {error && (
            <div className="p-3 bg-px-santa/20 border-2 border-px-santa text-sm text-px-snow">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-sm font-bold uppercase text-px-ice mb-1">
                Tu nombre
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

            {mode === 'join' && (
              <div>
                <label className="block text-sm font-bold uppercase text-px-ice mb-1">
                  Código de sala
                </label>
                <input
                  type="text"
                  required
                  maxLength={8}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Ej. X7K9P"
                  className="pixel-input w-full px-3 py-2 text-base uppercase tracking-widest font-pixelTitle"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !connected}
              className="pixel-btn w-full py-3 bg-px-grinch text-px-ink font-pixelTitle text-sm sm:text-base font-bold uppercase disabled:opacity-50"
            >
              {!connected
                ? 'Conectando...'
                : mode === 'create'
                ? 'Crear sala'
                : 'Entrar a la sala'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export const LobbyOverlay: React.FC = () => {
  const { room, updateSettings, startGame, closeRoom, leaveLocal, error } = useGameStore();
  const [copied, setCopied] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  if (!room) return null;
  const me = room.players.find((p) => p.id === room.me.playerId);
  const isHost = Boolean(me?.isHost);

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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-3 sm:p-4 flex justify-center">
      <div className="pointer-events-auto pixel-panel animate-pixel-in w-full max-w-3xl max-h-[60vh] overflow-y-auto">
        <div className="pixel-header-strip px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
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
                setMobileSettingsOpen((v) => !v);
              }}
              className="sm:hidden pixel-btn flex items-center gap-1 px-2.5 py-1 bg-px-surface text-px-gold text-xs font-bold uppercase"
            >
              <Settings className="w-3.5 h-3.5" />
              {mobileSettingsOpen ? 'Ocultar' : 'Ajustes'}
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 space-y-3">
          {error && (
            <div className="p-2.5 bg-px-santa/20 border-2 border-px-santa text-xs text-px-snow">
              {error}
            </div>
          )}

          <div className={`${mobileSettingsOpen ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 gap-3`}>
            <div className="pixel-subpanel p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold uppercase text-px-gold flex items-center gap-1.5">
                  <Settings className="w-4 h-4" />
                  Palabra secreta navideña
                </span>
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
                  <span className="text-sm text-px-grinch font-bold uppercase">
                    {room.settings.secretWordEnabled ? 'Activa' : 'Inactiva'}
                  </span>
                )}
              </div>
              <p className="text-sm text-px-ice">
                Renos, Duende y Santa reciben la palabra; el Grinch solo ve la categoría.
              </p>
              {isHost && room.settings.secretWordEnabled && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Categoría propia"
                    value={room.settings.customCategory}
                    onChange={(e) => void updateSettings({ customCategory: e.target.value })}
                    className="pixel-input px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Palabra propia"
                    value={room.settings.customWord}
                    onChange={(e) => void updateSettings({ customWord: e.target.value })}
                    className="pixel-input px-2.5 py-1.5 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="pixel-subpanel p-3 space-y-2">
              <div className="text-sm font-bold uppercase text-px-gold">
                Temporizadores automáticos (seg)
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <label className="block">
                  <span className="text-sm text-px-ice">Pistas</span>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    disabled={!isHost}
                    value={room.settings.cluesSeconds}
                    onChange={(e) => void updateSettings({ cluesSeconds: Number(e.target.value) })}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-px-ice">Debate</span>
                  <input
                    type="number"
                    min={20}
                    max={240}
                    disabled={!isHost}
                    value={room.settings.debateSeconds}
                    onChange={(e) => void updateSettings({ debateSeconds: Number(e.target.value) })}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-px-ice">Noche</span>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    disabled={!isHost}
                    value={room.settings.nightSeconds}
                    onChange={(e) => void updateSettings({ nightSeconds: Number(e.target.value) })}
                    className="pixel-input mt-0.5 w-full px-2 py-1 text-base disabled:opacity-60"
                  />
                </label>
              </div>
              <p className="text-sm text-px-ice">
                Avanza automáticamente al vencer el reloj. Roles: Grinch, Santa, Duende y Renos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {isHost ? (
              <>
                <button
                  onClick={() => void closeRoom()}
                  className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 bg-px-santa text-px-ink text-sm font-bold uppercase"
                >
                  <Trash2 className="w-4 h-4" />
                  Cerrar y borrar sala
                </button>
                <button
                  disabled={room.players.length < 4}
                  onClick={() => void startGame()}
                  className="pixel-btn flex items-center gap-2 px-5 py-2.5 bg-px-grinch text-px-ink font-pixelTitle text-sm font-bold uppercase disabled:opacity-40"
                >
                  <Play className="w-4 h-4" />
                  Iniciar partida ({room.players.length})
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={leaveLocal}
                  className="pixel-btn px-3.5 py-2 bg-px-surface text-px-snow text-sm font-bold uppercase"
                >
                  Salir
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
