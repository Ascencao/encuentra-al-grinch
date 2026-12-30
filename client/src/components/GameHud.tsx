import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  History,
  MessageSquare,
  Moon,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { CountdownBadge } from './CountdownBadge';
import { ResultCinematicOverlay } from './ResultCinematicOverlay';
import { RoleFace, RoleResultGrid } from './RoleFace';
import { soundEngine } from '../audio/SoundEngine';

const PHASE_LABELS: Record<string, string> = {
  LOBBY: 'Sala de espera',
  ROLE_REVEAL: 'Rol secreto',
  DAY_CLUES: 'Pistas',
  DAY_DEBATE: 'Debate',
  NIGHT_ACTIONS: 'Noche',
  MORNING_NARRATION: 'Amanecer',
  GAME_OVER: 'Final'
};

const ROUND_STEPS = [
  { id: 'DAY_CLUES', label: '1. Pistas' },
  { id: 'DAY_DEBATE', label: '2. Debate' },
  { id: 'NIGHT_ACTIONS', label: '3. Noche' },
  { id: 'MORNING_NARRATION', label: '4. Amanecer' }
] as const;

export const GameHud: React.FC = () => {
  const {
    connected,
    room,
    error,
    chatError,
    setChatError,
    grinchGuessFeedback,
    setGrinchGuessFeedback,
    muted,
    volume,
    toggleMuted,
    setVolume,
    setRulesOpen,
    chatOpen,
    setChatOpen,
    hasUnreadChat,
    selectedPlayerId,
    setSelectedPlayerId,
    submitClue,
    voteSuspicion,
    guessSecretWord,
    submitNightAction,
    markReady,
    sendChat,
    restartGame,
    closeRoom
  } = useGameStore();

  const [clueText, setClueText] = useState('');
  const [chatText, setChatText] = useState('');
  const [morningDismissedRound, setMorningDismissedRound] = useState<number | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [hideSecret, setHideSecret] = useState(false);
  const [showAllRoundsClues, setShowAllRoundsClues] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [submittingClue, setSubmittingClue] = useState(false);
  const [submittingChat, setSubmittingChat] = useState(false);
  const [submittingNight, setSubmittingNight] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirmClose) return;
    const t = window.setTimeout(() => setConfirmClose(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClose]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, room?.chat.length]);

  useEffect(() => {
    setClueText('');
    setPanelCollapsed(false);
  }, [room?.phase, room?.round]);

  if (!room) return null;

  const mePlayer = room.players.find((p) => p.id === room.me.playerId);
  const isHost = Boolean(mePlayer?.isHost);
  const isAlive = Boolean(mePlayer?.alive);
  const myRole = room.me.role;
  const isFullscreenDebate = room.phase === 'DAY_DEBATE' && chatOpen;
  const roundClues = room.clues.filter((c) => c.round === room.round);
  const displayedDebateClues = showAllRoundsClues ? room.clues : roundClues;
  const myRoundClue = roundClues.find((c) => c.playerId === room.me.playerId);
  const alivePlayers = room.players.filter((p) => p.alive);
  const aliveConnectedPlayers = alivePlayers.filter((p) => p.connected);
  const readyCount = aliveConnectedPlayers.filter((p) => p.readyForNextPhase).length;
  const myReady = Boolean(mePlayer?.readyForNextPhase);
  const showGrinchWordGuess =
    (room.phase === 'DAY_DEBATE' || room.phase === 'NIGHT_ACTIONS') &&
    myRole === 'GRINCH' &&
    isAlive &&
    room.settings.secretWordEnabled &&
    Boolean(room.me.secretCategory);
  const showCinematicOverlay =
    room.phase === 'GAME_OVER' ||
    (room.phase === 'MORNING_NARRATION' &&
      Boolean(room.morningReport) &&
      morningDismissedRound !== room.round);

  const handleClueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingClue) return;
    setSubmittingClue(true);
    try {
      const ok = await submitClue(clueText);
      if (ok) setClueText('');
    } finally {
      setSubmittingClue(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingChat) return;
    setSubmittingChat(true);
    try {
      const ok = await sendChat(chatText);
      if (ok) setChatText('');
    } finally {
      setSubmittingChat(false);
    }
  };

  const handleNightSubmit = async () => {
    if (submittingNight || !selectedPlayerId) return;
    setSubmittingNight(true);
    try {
      await submitNightAction(selectedPlayerId);
    } finally {
      setSubmittingNight(false);
    }
  };

  const isElfoRestingNight = myRole === 'ELFO_OSCURO' && !room.me.elfoCanAttackThisNight;
  const nightActionLabel =
    myRole === 'GRINCH'
      ? 'Atacar objetivo'
      : myRole === 'ELFO_OSCURO'
      ? isElfoRestingNight
        ? 'Confirmar guardia'
        : 'Atacar objetivo'
      : myRole === 'DUENDE'
      ? 'Proteger objetivo'
      : myRole === 'SANTA'
      ? 'Investigar sospechoso'
      : 'Confirmar descanso';

  return (
    <>
      {/* FULLSCREEN RESULT & GAME-OVER ANIMATIONS */}
      {showCinematicOverlay && (
        <ResultCinematicOverlay
          room={room}
          isAlive={isAlive}
          isHost={isHost}
          myReady={myReady}
          readyCount={readyCount}
          totalReady={aliveConnectedPlayers.length}
          onContinueMorning={markReady}
          onRestartGame={() => void restartGame()}
          onCloseRoom={() => void closeRoom()}
          onDismissMorning={() => setMorningDismissedRound(room.round)}
        />
      )}

      {/* ROUND HISTORY NOTEBOOK MODAL */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-px-ink/90">
          <div className="w-full max-w-lg max-h-[86vh] flex flex-col">
            <div className="flex items-end justify-between pl-2 pr-1">
              <div className="px-3 py-1 bg-[#ffe278] text-[#2a1828] font-bold text-xs sm:text-sm uppercase border-[3px] border-b-0 border-[#2a1828]">
                Historial de rondas
              </div>
              <button
                onClick={() => {
                  soundEngine.clayTap();
                  setHistoryOpen(false);
                }}
                className="pixel-btn mb-1 p-1.5 bg-[#ff8a96] text-[#2a1828]"
                aria-label="Cerrar historial"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="pixel-manila-folder p-2.5 sm:p-3.5 flex-1 min-h-0 flex flex-col">
              <div className="pixel-notebook-paper flex-1 overflow-y-auto pl-9 pr-4 py-3 space-y-2.5">
                {room.history.length === 0 ? (
                  <p className="text-sm font-medium text-[#2c223c]">
                    Aún no terminó ninguna noche en esta partida.
                  </p>
                ) : (
                  room.history.map((rep) => (
                    <div
                      key={rep.round}
                      className="p-2.5 bg-[#fffcf0]/90 border-2 border-[#2a1828] space-y-1"
                    >
                      <div className="text-xs font-bold uppercase text-[#8a4c16]">
                        Ronda {rep.round}
                      </div>
                      {rep.lines.map((line, i) => (
                        <p key={i} className="text-sm text-[#1c1228] leading-snug">
                          • {line}
                        </p>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP SOLID PIXEL BAR (single clean row on mobile, rich info on desktop) */}
      <header className="fixed top-0 inset-x-0 z-20 p-2 sm:p-3 safe-top flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 pixel-panel px-2.5 sm:px-3 py-1.5 min-w-0">
          <span className="hidden sm:inline font-pixelTitle text-base text-px-gold tracking-widest">
            {room.code}
          </span>
          <span className="hidden sm:inline text-px-border">|</span>
          <span className="text-xs sm:text-sm font-bold uppercase text-px-snow flex items-center gap-1 truncate">
            {room.phase === 'NIGHT_ACTIONS' ? (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-px-ice shrink-0" />
            ) : (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-px-gold shrink-0" />
            )}
            <span className="truncate">{PHASE_LABELS[room.phase] || room.phase}</span>
            {room.round > 0 && <span className="text-px-ice shrink-0">· R{room.round}</span>}
          </span>
          {room.phase !== 'LOBBY' && (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-bold text-px-duende border-l border-px-border pl-2">
              <Users className="w-3.5 h-3.5" />
              {alivePlayers.length}/{room.players.length} en pie
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <CountdownBadge phaseEndsAt={room.phaseEndsAt} />

          {myRole && room.phase !== 'LOBBY' && (
            <div
              className="hidden lg:flex items-center gap-2 pixel-panel px-2.5 py-1 text-sm font-bold"
              title={hideSecret ? 'Secreto oculto' : myRole}
            >
              {hideSecret ? (
                <span className="px-2 py-0.5 bg-px-bg border-2 border-px-border text-px-ice text-xs font-bold">
                  ••••
                </span>
              ) : (
                <>
                  <RoleFace role={myRole} scale={1} className="shrink-0" />
                  {room.settings.secretWordEnabled && (room.me.secretWord || room.me.secretCategory) && (
                    <span
                      className="px-2 py-0.5 bg-px-bg border-2 border-px-gold text-px-gold text-xs sm:text-sm font-bold"
                      title={room.me.secretWord ? 'Palabra clave' : 'Categoría'}
                    >
                      {room.me.secretWord || room.me.secretCategory}
                    </span>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.clayTap();
                  setHideSecret((v) => !v);
                }}
                className="p-1 text-px-ice hover:text-px-gold"
                aria-label={hideSecret ? 'Mostrar rol y palabra' : 'Ocultar rol y palabra'}
                title={hideSecret ? 'Mostrar rol y palabra' : 'Ocultar rol y palabra'}
              >
                {hideSecret ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          )}

          {room.history.length > 0 && (
            <button
              onClick={() => {
                soundEngine.clayTap();
                setHistoryOpen(true);
              }}
              className="pixel-btn flex items-center gap-1 p-2 sm:px-2.5 bg-px-panel text-px-ice text-xs sm:text-sm font-bold uppercase"
              aria-label="Historial de rondas"
              title="Historial de rondas"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">{room.history.length}</span>
            </button>
          )}

          <button
            onClick={() => setChatOpen(!chatOpen)}
            className="pixel-btn relative p-2 bg-px-panel text-px-snow"
            aria-label="Abrir chat"
          >
            <MessageSquare className="w-4 h-4" />
            {!chatOpen && hasUnreadChat && (
              <span
                className="animate-chat-blink absolute -top-1 -right-1 w-3 h-3 bg-px-santa border-2 border-px-ink"
                aria-label="Mensajes nuevos sin leer"
              />
            )}
          </button>

          <button
            onClick={() => setRulesOpen(true)}
            className="pixel-btn flex items-center gap-1.5 p-2 sm:px-3 bg-px-panel text-px-gold text-xs sm:text-sm font-bold uppercase"
            aria-label="Abrir manual de reglas"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Reglas</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleMuted}
              className="pixel-btn p-2 bg-px-panel text-px-gold"
              aria-label="Alternar sonido"
              title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-px-ice" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              aria-label="Volumen maestro"
              title="Volumen maestro"
              className="hidden sm:block w-16 accent-[#f7c948] cursor-pointer"
            />
          </div>
        </div>
      </header>

      {/* RECONNECTING NOTICE */}
      {!connected && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 pixel-panel px-4 py-2 border-px-santa bg-px-bg text-sm text-px-gold font-bold">
          Sin conexión con el servidor. Reconectando...
        </div>
      )}

      {/* SOLID PIXEL CHAT — ALWAYS opens fullscreen in all phases */}
      {chatOpen && (
        <aside className="fixed inset-2 sm:inset-4 top-16 sm:top-16 bottom-2 sm:bottom-4 safe-bottom z-30 pixel-panel animate-pixel-in flex flex-col">
          <div className="shrink-0 pixel-header-strip px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-px-gold" />
              <span className="text-base font-bold uppercase text-px-gold">
                {!isAlive && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER'
                  ? 'Chat privado (Eliminados)'
                  : isFullscreenDebate
                  ? 'Debate en el Polo Norte'
                  : 'Chat del Polo Norte'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isFullscreenDebate && isAlive && (
                <button
                  disabled={myReady}
                  onClick={markReady}
                  className={`pixel-btn flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-bold uppercase disabled:opacity-75 ${
                    myReady
                      ? 'bg-px-surface text-px-duende border-px-duende'
                      : 'bg-px-duende text-px-ink'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  {myReady
                    ? `Esperando (${readyCount}/${aliveConnectedPlayers.length})`
                    : `Pasar a la noche (${readyCount}/${aliveConnectedPlayers.length})`}
                </button>
              )}
              <button
                onClick={() => setChatOpen(false)}
                className="pixel-btn p-1.5 bg-px-surface text-px-snow"
                aria-label="Cerrar chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Delicate visual strip showing EVERY alive participant's readiness status */}
          {isFullscreenDebate && (
            <NightReadyStrip
              players={alivePlayers}
              readyCount={readyCount}
              totalConnected={aliveConnectedPlayers.length}
              className="shrink-0 px-4 py-2 bg-px-panel border-b-2 border-px-surface"
            />
          )}

          {/* Non-lethal suspicion vote bar in DAY_DEBATE (B-02 + B-06.3) */}
          {isFullscreenDebate && isAlive && (
            <SuspicionVoteBar
              players={alivePlayers}
              myPlayerId={room.me.playerId}
              votesByPlayerId={room.suspicion.votesByPlayerId}
              onVote={(targetId) => void voteSuspicion(targetId)}
              className="shrink-0 px-4 py-2 bg-px-bg border-b-2 border-px-surface"
            />
          )}

          {/* Unified Grinch word guess box in DAY_DEBATE (B-04) */}
          {isFullscreenDebate && showGrinchWordGuess && (
            <div className="shrink-0 px-4 py-2 bg-px-panel border-b-2 border-px-surface">
              <GrinchWordGuessBox
                canGuess={room.me.grinchCanGuessWord}
                failedThisRound={room.me.grinchLastGuessFailedRound === room.round}
                feedback={grinchGuessFeedback}
                onClearFeedback={() => setGrinchGuessFeedback(null)}
                onGuess={(word) => guessSecretWord(word)}
              />
            </div>
          )}

          {/* Integrated clues when fullscreen debate is open */}
          {isFullscreenDebate && room.clues.length > 0 && (
            <div className="shrink-0 p-3 bg-px-bg border-b-2 border-px-border space-y-2 max-h-48 overflow-y-auto">
              {room.round > 1 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-px-ice">
                    {showAllRoundsClues ? 'Pistas (todas las rondas)' : `Pistas · Ronda ${room.round}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.clayTap();
                      setShowAllRoundsClues((v) => !v);
                    }}
                    className="pixel-btn px-2 py-0.5 bg-px-surface text-px-gold text-xs font-bold uppercase"
                  >
                    {showAllRoundsClues ? 'Solo ronda actual' : 'Ver rondas anteriores'}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {displayedDebateClues.map((c) => (
                  <div key={`${c.playerId}-${c.round}`} className="pixel-subpanel px-3 py-2 text-sm">
                    {showAllRoundsClues && (
                      <span className="text-xs text-px-ice mr-1">[R{c.round}]</span>
                    )}
                    <span className="font-bold text-px-gold">{c.playerName}: </span>
                    <span className="text-px-snow">{c.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chat messages stream */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 text-base">
            {room.chat.map((m) => {
              const authorColor =
                m.playerColor ||
                room.players.find((p) => p.id === m.playerId)?.chatColor ||
                '#e6f6ff';
              return (
                <div
                  key={m.id}
                  className={`p-3 border-2 ${
                    m.isSystem
                      ? 'bg-px-bg border-px-gold text-px-gold'
                      : m.isSpectatorOnly
                      ? 'bg-px-bg border-px-cyan text-px-snow'
                      : 'bg-px-surface border-px-border text-px-snow'
                  }`}
                >
                  {m.isSpectatorOnly && (
                    <span className="inline-block mr-2 px-2 py-0.5 text-sm font-bold uppercase bg-px-cyan text-px-ink">
                      Eliminados
                    </span>
                  )}
                  <span
                    className="font-bold"
                    style={{ color: m.isSystem ? '#f7c948' : authorColor }}
                  >
                    {m.playerName}:{' '}
                  </span>
                  <span>{m.text}</span>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {chatError && (
            <div className="mx-3 mb-2 p-2.5 bg-px-santa/25 border-2 border-px-santa text-sm text-px-snow">
              {chatError}
            </div>
          )}

          <form
            onSubmit={handleChatSubmit}
            className="shrink-0 flex gap-2 p-3 border-t-2 border-px-border bg-px-panel"
          >
            <input
              type="text"
              value={chatText}
              onFocus={(e) =>
                e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
              }
              onChange={(e) => {
                setChatText(e.target.value);
                if (chatError) setChatError(null);
              }}
              placeholder={
                !isAlive && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER'
                  ? 'Mensaje privado solo para eliminados...'
                  : 'Escribe tu aporte al debate...'
              }
              className="pixel-input flex-1 px-3 py-2.5 text-base"
            />
            <button
              type="submit"
              disabled={submittingChat || !connected}
              className="pixel-btn px-4 py-2.5 bg-px-gold text-px-ink font-bold text-sm uppercase flex items-center gap-1.5 disabled:opacity-50"
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4" />
              {isFullscreenDebate && <span className="hidden sm:inline">Enviar</span>}
            </button>
          </form>
        </aside>
      )}

      {/* PHASE ACTION BOTTOM BAR (hidden when fullscreen debate chat or cinematic overlay covers screen) */}
      {room.phase !== 'LOBBY' &&
        room.phase !== 'ROLE_REVEAL' &&
        !isFullscreenDebate &&
        !showCinematicOverlay && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-2 sm:p-4 safe-bottom flex justify-center">
          <div className="pointer-events-auto pixel-panel animate-pixel-in w-full max-w-3xl p-3 sm:p-4 max-h-[56dvh] flex flex-col gap-2.5">
            {/* Compact Role + 4-Step Round Progress + Collapse Toggle */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-px-surface">
              <div className="flex items-center gap-2 min-w-0">
                {hideSecret ? (
                  <span className="px-2 py-0.5 bg-px-bg border-2 border-px-border text-xs text-px-ice font-bold">
                    Secreto oculto (••••)
                  </span>
                ) : (
                  <>
                    {myRole && (
                      <div
                        className="flex items-center p-0.5 bg-px-bg border-2 border-px-border"
                        title={myRole}
                      >
                        <RoleFace role={myRole} scale={1} className="shrink-0" />
                      </div>
                    )}
                    {room.settings.secretWordEnabled && (room.me.secretWord || room.me.secretCategory) && (
                      <span
                        className="px-2 py-0.5 bg-px-bg border-2 border-px-gold text-xs sm:text-sm text-px-gold font-bold truncate"
                        title={room.me.secretWord ? 'Palabra clave' : 'Categoría'}
                      >
                        {room.me.secretWord || room.me.secretCategory}
                      </span>
                    )}
                  </>
                )}
                {myRole && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.clayTap();
                      setHideSecret((v) => !v);
                    }}
                    className="pixel-btn p-1 bg-px-surface text-px-ice"
                    aria-label={hideSecret ? 'Mostrar rol y palabra' : 'Ocultar rol y palabra'}
                    title={hideSecret ? 'Mostrar rol y palabra' : 'Ocultar rol y palabra'}
                  >
                    {hideSecret ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="hidden md:flex items-center gap-1 text-[11px] font-bold uppercase">
                  {ROUND_STEPS.map((st) => {
                    const active = room.phase === st.id;
                    return (
                      <span
                        key={st.id}
                        className={`px-1.5 py-0.5 border ${
                          active
                            ? 'bg-px-gold text-px-ink border-px-ink'
                            : 'bg-px-bg text-px-ice/70 border-px-border/50'
                        }`}
                      >
                        {st.label}
                      </span>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.clayTap();
                    setPanelCollapsed((v) => !v);
                  }}
                  className="pixel-btn p-1 bg-px-surface text-px-snow"
                  aria-label={panelCollapsed ? 'Expandir panel' : 'Minimizar panel'}
                  title={panelCollapsed ? 'Expandir panel' : 'Ver plaza completa'}
                >
                  {panelCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!panelCollapsed && (
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5">
            {error && (
              <div className="p-2.5 bg-px-santa/20 border-2 border-px-santa text-sm text-px-snow">
                {error}
              </div>
            )}

            {/* DAY CLUES */}
            {room.phase === 'DAY_CLUES' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold uppercase text-px-gold">
                    Pista · Ronda {room.round}
                  </h3>
                  <span className="pixel-tag px-2 py-0.5 text-xs text-px-ice font-bold">
                    {room.players.filter((p) => p.alive && p.hasSubmittedClue).length}/
                    {room.players.filter((p) => p.alive).length}
                  </span>
                </div>
                {isAlive ? (
                  <div className="space-y-2.5">
                    <form onSubmit={handleClueSubmit} className="flex gap-2">
                      <input
                        type="text"
                        maxLength={110}
                        value={clueText}
                        onFocus={(e) =>
                          e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                        }
                        onChange={(e) => setClueText(e.target.value)}
                        placeholder={
                          myRole === 'GRINCH' || myRole === 'ELFO_OSCURO'
                            ? `Improvisa una pista sobre "${room.me.secretCategory}"...`
                            : `Da una pista sin decir "${room.me.secretWord}"...`
                        }
                        className="pixel-input flex-1 px-3 py-2.5 text-base"
                      />
                      <button
                        type="submit"
                        disabled={submittingClue || !connected}
                        className="pixel-btn px-4 py-2.5 bg-px-gold text-px-ink font-bold text-sm uppercase disabled:opacity-50"
                      >
                        {mePlayer?.hasSubmittedClue ? 'Actualizar' : 'Enviar'}
                      </button>
                    </form>
                    {mePlayer?.hasSubmittedClue && myRoundClue && (
                      <div className="text-sm text-px-duende">
                        Pista enviada en Ronda {room.round}:{' '}
                        <strong className="text-px-snow">"{myRoundClue.text}"</strong>
                      </div>
                    )}
                  </div>
                ) : (
                  <SpectatorBar />
                )}
              </div>
            )}

            {/* DAY DEBATE (compact fallback when user manually collapses fullscreen chat) */}
            {room.phase === 'DAY_DEBATE' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold uppercase text-px-gold">
                    Debate en el Polo Norte
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setChatOpen(true)}
                      className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 bg-px-gold text-px-ink text-sm font-bold uppercase"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Abrir chat
                    </button>
                    {isAlive && (
                      <button
                        disabled={myReady}
                        onClick={markReady}
                        className={`pixel-btn flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold uppercase disabled:opacity-75 ${
                          myReady
                            ? 'bg-px-surface text-px-duende border-px-duende'
                            : 'bg-px-duende text-px-ink'
                        }`}
                      >
                        <Moon className="w-4 h-4" />
                        {myReady
                          ? `Listo (${readyCount}/${aliveConnectedPlayers.length})`
                          : `Pasar a la noche (${readyCount}/${aliveConnectedPlayers.length})`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Delicate night-ready strip in compact fallback too */}
                <NightReadyStrip
                  players={alivePlayers}
                  readyCount={readyCount}
                  totalConnected={aliveConnectedPlayers.length}
                />

                {isAlive && (
                  <SuspicionVoteBar
                    players={alivePlayers}
                    myPlayerId={room.me.playerId}
                    votesByPlayerId={room.suspicion.votesByPlayerId}
                    onVote={(targetId) => void voteSuspicion(targetId)}
                    className="pixel-subpanel p-2.5"
                  />
                )}

                {showGrinchWordGuess && (
                  <GrinchWordGuessBox
                    canGuess={room.me.grinchCanGuessWord}
                    failedThisRound={room.me.grinchLastGuessFailedRound === room.round}
                    feedback={grinchGuessFeedback}
                    onClearFeedback={() => setGrinchGuessFeedback(null)}
                    onGuess={(word) => guessSecretWord(word)}
                  />
                )}

                {roundClues.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {roundClues.map((c) => (
                      <div key={`${c.playerId}-${c.round}`} className="pixel-subpanel p-2.5 text-sm">
                        <span className="font-bold text-px-gold">{c.playerName}: </span>
                        <span className="text-px-snow">{c.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {!isAlive && <SpectatorBar />}
              </div>
            )}

            {/* NIGHT ACTIONS */}
            {room.phase === 'NIGHT_ACTIONS' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold uppercase text-px-gold flex items-center gap-1.5">
                    <Moon className="w-4 h-4 text-px-ice shrink-0" />
                    {myRole === 'RENO'
                      ? 'La aldea duerme'
                      : isElfoRestingNight
                      ? 'En guardia (noche impar)'
                      : 'Elige objetivo secreto'}
                  </h3>
                  {room.suspicion.suspectedPlayerName ? (
                    <span className="pixel-tag px-2 py-0.5 text-xs font-bold text-px-gold flex items-center gap-1">
                      <Search className="w-3.5 h-3.5" />
                      Sospechoso: {room.suspicion.suspectedPlayerName} ({room.suspicion.suspectedVoteCount})
                    </span>
                  ) : room.suspicion.wasTie ? (
                    <span className="pixel-tag px-2 py-0.5 text-xs font-bold text-px-ice">
                      Empate en debate (sin marca)
                    </span>
                  ) : null}
                </div>

                {!isAlive ? (
                  <SpectatorBar />
                ) : myRole === 'RENO' || isElfoRestingNight ? (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm sm:text-base text-px-snow">
                      {isElfoRestingNight
                        ? `Tu ataque se activa en noches pares (Ronda ${room.round + 1}).${
                            room.me.allyName ? ` Tu líder (${room.me.allyName}) ataca esta noche.` : ''
                          }`
                        : 'La aldea duerme. Confirma descanso.'}
                    </p>
                    <button
                      disabled={mePlayer?.hasSubmittedNightAction}
                      onClick={() => void submitNightAction(null)}
                      className="pixel-btn shrink-0 px-4 py-2 bg-px-duende text-px-ink font-bold text-sm uppercase disabled:opacity-50"
                    >
                      {mePlayer?.hasSubmittedNightAction ? 'Confirmado ✓' : nightActionLabel}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="max-h-32 sm:max-h-40 overflow-y-auto flex flex-wrap gap-1.5 sm:gap-2 p-1">
                      {room.players
                        .filter((p) => p.alive)
                        .map((p) => {
                          const isSelf = p.id === room.me.playerId;
                          const isAlly = Boolean(room.me.allyPlayerId && p.id === room.me.allyPlayerId);
                          const isSuspected = room.suspicion.suspectedPlayerId === p.id;
                          const disabledTarget =
                            ((myRole === 'GRINCH' || myRole === 'ELFO_OSCURO') && (isSelf || isAlly)) ||
                            (myRole === 'SANTA' && isSelf) ||
                            (myRole === 'DUENDE' && isSelf && !room.me.canDuendeSaveSelf);
                          const isSaved = room.me.submittedNightTargetId === p.id;
                          const isPicked = selectedPlayerId === p.id;
                          return (
                            <button
                              key={p.id}
                              disabled={disabledTarget}
                              onClick={() => {
                                soundEngine.clayTap();
                                setSelectedPlayerId(p.id);
                              }}
                              className={`pixel-btn px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-bold disabled:opacity-35 ${
                                isSaved
                                  ? 'bg-px-grinch text-px-ink'
                                  : isPicked
                                  ? 'bg-px-gold text-px-ink'
                                  : isSuspected
                                  ? 'bg-px-surface text-px-gold border-px-gold'
                                  : 'bg-px-surface text-px-snow'
                              }`}
                            >
                              {isSuspected ? '🔍 ' : ''}
                              {p.name}
                              {isSelf ? ' [Tú]' : ''}
                              {isAlly ? (myRole === 'GRINCH' ? ' [Secuaz]' : ' [Líder]') : ''}
                              {isSaved ? ' ✓' : ''}
                            </button>
                          );
                        })}
                    </div>

                    {myRole === 'DUENDE' && !room.me.canDuendeSaveSelf && (
                      <p className="text-xs text-px-gold flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 shrink-0" />
                        No puedes protegerte dos noches seguidas.
                      </p>
                    )}

                    <div className="sticky bottom-0 pt-2 bg-px-panel border-t-2 border-px-surface flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm text-px-ice">
                        {room.me.submittedNightTargetId
                          ? 'Guardado ✓ · editable hasta 0:00'
                          : 'Elige objetivo y confirma.'}
                      </span>
                      <button
                        disabled={
                          submittingNight ||
                          !selectedPlayerId ||
                          selectedPlayerId === room.me.submittedNightTargetId
                        }
                        onClick={() => void handleNightSubmit()}
                        className="pixel-btn shrink-0 px-3.5 sm:px-4 py-2 bg-px-grinch text-px-ink font-bold text-xs sm:text-sm uppercase disabled:opacity-45"
                      >
                        {selectedPlayerId && selectedPlayerId === room.me.submittedNightTargetId
                          ? 'Guardado ✓'
                          : room.me.submittedNightTargetId
                          ? 'Cambiar'
                          : nightActionLabel}
                      </button>
                    </div>

                    {showGrinchWordGuess && (
                      <GrinchWordGuessBox
                        canGuess={room.me.grinchCanGuessWord}
                        failedThisRound={room.me.grinchLastGuessFailedRound === room.round}
                        feedback={grinchGuessFeedback}
                        onClearFeedback={() => setGrinchGuessFeedback(null)}
                        onGuess={(word) => guessSecretWord(word)}
                      />
                    )}
                  </>
                )}
              </div>
            )}

            {/* MORNING NARRATION */}
            {room.phase === 'MORNING_NARRATION' && room.morningReport && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold uppercase text-px-gold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Amanecer · Ronda {room.morningReport.round}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        soundEngine.clayTap();
                        setMorningDismissedRound(null);
                      }}
                      className="pixel-btn px-3 py-2 bg-px-surface text-px-gold text-sm font-bold uppercase"
                    >
                      Ver animación
                    </button>
                    {isAlive && (
                      <button
                        disabled={myReady}
                        onClick={markReady}
                        className={`pixel-btn flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold uppercase disabled:opacity-75 ${
                          myReady
                            ? 'bg-px-surface text-px-duende border-px-duende'
                            : 'bg-px-gold text-px-ink'
                        }`}
                      >
                        <CheckSquare className="w-4 h-4" />
                        {myReady
                          ? `Esperando (${readyCount}/${aliveConnectedPlayers.length})`
                          : `Continuar (${readyCount}/${aliveConnectedPlayers.length})`}
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  {room.morningReport.lines.map((line, i) => (
                    <p key={i} className="pixel-subpanel p-3 text-base text-px-snow">
                      {line}
                    </p>
                  ))}
                </div>
                {!isAlive && <SpectatorBar />}
              </div>
            )}

            {/* GAME OVER */}
            {room.phase === 'GAME_OVER' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm uppercase font-bold text-px-gold">Resultado final</div>
                    <h3 className="text-xl font-bold uppercase text-px-snow">
                      {room.winner === 'GRINCH' ? 'Gana el Grinch' : 'Gana el Polo Norte'}
                    </h3>
                    {room.winReason && <p className="text-sm text-px-ice mt-0.5">{room.winReason}</p>}
                  </div>
                  {isHost && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => void restartGame()}
                        className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 bg-px-grinch text-px-ink text-sm font-bold uppercase"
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
                          void closeRoom();
                        }}
                        className={`pixel-btn flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold uppercase ${
                          confirmClose ? 'bg-px-gold text-px-ink' : 'bg-px-santa text-px-ink'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                        {confirmClose ? '¿Seguro? Tocar de nuevo' : 'Cerrar y borrar'}
                      </button>
                    </div>
                  )}
                </div>

                <RoleResultGrid players={room.players} />
              </div>
            )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

const SuspicionVoteBar: React.FC<{
  players: { id: string; name: string }[];
  myPlayerId: string;
  votesByPlayerId: Record<string, string>;
  onVote: (targetId: string | null) => void;
  className?: string;
}> = ({ players, myPlayerId, votesByPlayerId, onVote, className = '' }) => {
  const myVote = votesByPlayerId[myPlayerId] || null;
  const counts = new Map<string, number>();
  Object.values(votesByPlayerId).forEach((tid) => {
    counts.set(tid, (counts.get(tid) || 0) + 1);
  });
  const totalVotes = Object.keys(votesByPlayerId).length;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
        <span className="font-bold uppercase text-px-gold flex items-center gap-1">
          <Search className="w-3.5 h-3.5" />
          Voto de sospecha (no letal · guía para Santa)
        </span>
        <span className="text-px-ice">
          {totalVotes}/{players.length} votos · empate = sin marca
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {players
          .filter((p) => p.id !== myPlayerId)
          .map((p) => {
            const count = counts.get(p.id) || 0;
            const votedByMe = myVote === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onVote(votedByMe ? null : p.id)}
                className={`pixel-btn px-2 py-1 text-xs font-bold ${
                  votedByMe
                    ? 'bg-px-gold text-px-ink'
                    : count > 0
                    ? 'bg-px-surface text-px-gold border-px-gold'
                    : 'bg-px-surface text-px-snow'
                }`}
              >
                {p.name}
                {count > 0 ? ` (${count})` : ''}
                {votedByMe ? ' ★' : ''}
              </button>
            );
          })}
      </div>
    </div>
  );
};

const NightReadyStrip: React.FC<{
  players: { id: string; name: string; connected: boolean; readyForNextPhase: boolean }[];
  readyCount: number;
  totalConnected: number;
  className?: string;
}> = ({ players, readyCount, totalConnected, className = '' }) => (
  <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 ${className}`}>
    <span className="text-xs uppercase tracking-wider text-px-ice font-semibold">
      Listos para la noche ({readyCount}/{totalConnected}):
    </span>
    {players.map((p) => (
      <span
        key={p.id}
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-sm border transition-colors ${
          !p.connected
            ? 'border-px-surface bg-px-bg/40 text-px-ice/50'
            : p.readyForNextPhase
            ? 'border-px-duende bg-px-duende/20 text-px-snow font-semibold'
            : 'border-px-border/60 bg-px-bg/70 text-px-ice/85'
        }`}
      >
        <span
          className={`inline-block w-2 h-2 ${
            !p.connected
              ? 'bg-px-border/50'
              : p.readyForNextPhase
              ? 'bg-px-duende'
              : 'border border-px-ice/70 bg-transparent'
          }`}
        />
        <span>{p.name}</span>
        {p.readyForNextPhase && p.connected && <span className="text-xs text-px-duende">✓</span>}
        {!p.connected && <span className="text-xs">(offline)</span>}
      </span>
    ))}
  </div>
);

const GrinchWordGuessBox: React.FC<{
  canGuess: boolean;
  failedThisRound: boolean;
  feedback: string | null;
  onClearFeedback: () => void;
  onGuess: (word: string) => Promise<{ ok: boolean; won?: boolean; error?: string }>;
}> = ({ canGuess, failedThisRound, feedback, onClearFeedback, onGuess }) => {
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const res = await onGuess(guess);
    if (res.ok) setGuess('');
    setBusy(false);
  };

  return (
    <div className="pixel-subpanel p-2.5 border-px-grinch/80 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs uppercase font-bold text-px-grinch">
          Adivinar palabra clave (si fallas, pierdes al instante)
        </span>
        {canGuess ? (
          <button
            type="button"
            onClick={() => {
              soundEngine.clayTap();
              setOpen((v) => !v);
            }}
            className="pixel-btn px-2.5 py-1 bg-px-grinch text-px-ink text-xs font-bold uppercase"
          >
            {open ? 'Ocultar' : 'Adivinar palabra'}
          </button>
        ) : (
          <span className="text-xs text-px-ice">
            {failedThisRound
              ? 'Intento usado en esta ronda'
              : 'Disponible en la siguiente ronda'}
          </span>
        )}
      </div>

      {open && canGuess && (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            maxLength={60}
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              if (feedback) onClearFeedback();
            }}
            placeholder="Escribe la palabra clave..."
            className="pixel-input flex-1 px-2.5 py-1.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="pixel-btn px-3 py-1.5 bg-px-gold text-px-ink text-xs font-bold uppercase disabled:opacity-50"
          >
            Probar
          </button>
        </form>
      )}

      {feedback && <div className="text-xs text-px-gold">{feedback}</div>}
    </div>
  );
};

const SpectatorBar: React.FC = () => (
  <div className="pixel-subpanel flex items-center gap-2 p-3">
    <Eye className="w-4 h-4 text-px-duende shrink-0" />
    <span className="text-sm text-px-snow">
      Modo espectador: sigue la partida y conversa en el chat privado de eliminados.
    </span>
  </div>
);
