import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import {
  CreateRoomPayload,
  GamePhase,
  JoinRoomPayload,
  RoomSessionReceipt,
  RoomSettings,
  SanitizedRoomState
} from '../../../shared/types';
import { soundEngine } from '../audio/SoundEngine';

const SESSION_KEY = 'encuentra_al_grinch_session';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

interface StoredSession extends RoomSessionReceipt {
  savedAt: number;
}

function saveSession(receipt: RoomSessionReceipt): void {
  const payload: StoredSession = { ...receipt, savedAt: Date.now() };
  const serialized = JSON.stringify(payload);
  try {
    sessionStorage.setItem(SESSION_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  try {
    localStorage.setItem(SESSION_KEY, serialized);
    localStorage.setItem(`${SESSION_KEY}_${receipt.code}`, serialized);
  } catch {
    // ignore storage errors
  }
}

function parseStoredSession(raw: string | null): RoomSessionReceipt | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.code || !parsed?.playerId || !parsed?.reconnectToken) return null;
    if (parsed.savedAt && Date.now() - parsed.savedAt > SESSION_TTL_MS) return null;
    return {
      code: parsed.code,
      playerId: parsed.playerId,
      reconnectToken: parsed.reconnectToken
    };
  } catch {
    return null;
  }
}

function loadSession(preferredRoomCode?: string): RoomSessionReceipt | null {
  try {
    if (preferredRoomCode) {
      const byCode = parseStoredSession(
        localStorage.getItem(`${SESSION_KEY}_${preferredRoomCode.toUpperCase()}`)
      );
      if (byCode) return byCode;
    }
  } catch {
    // ignore
  }
  try {
    const fromSession = parseStoredSession(sessionStorage.getItem(SESSION_KEY));
    if (fromSession) return fromSession;
  } catch {
    // ignore
  }
  try {
    return parseStoredSession(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function clearSession(roomCode?: string): void {
  try {
    const current = parseStoredSession(localStorage.getItem(SESSION_KEY));
    const codeToRemove = roomCode || current?.code;
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    if (codeToRemove) {
      localStorage.removeItem(`${SESSION_KEY}_${codeToRemove}`);
    }
  } catch {
    // ignore
  }
}

interface GameStore {
  socket: Socket | null;
  connected: boolean;
  reconnecting: boolean;
  reconnectingCode: string | null;
  clockOffsetMs: number;
  room: SanitizedRoomState | null;
  error: string | null;
  chatError: string | null;
  grinchGuessFeedback: string | null;
  notice: string | null;
  muted: boolean;
  volume: number;
  rulesOpen: boolean;
  chatOpen: boolean;
  hasUnreadChat: boolean;
  selectedPlayerId: string | null;

  initSocket: () => void;
  cancelReconnect: () => void;
  setError: (err: string | null) => void;
  setChatError: (err: string | null) => void;
  setGrinchGuessFeedback: (msg: string | null) => void;
  setNotice: (msg: string | null) => void;
  toggleMuted: () => void;
  setVolume: (v: number) => void;
  setRulesOpen: (open: boolean) => void;
  setChatOpen: (open: boolean) => void;
  setSelectedPlayerId: (id: string | null) => void;

  createRoom: (payload: CreateRoomPayload) => Promise<boolean>;
  joinRoom: (payload: JoinRoomPayload) => Promise<boolean>;
  updateSettings: (patch: Partial<RoomSettings>) => Promise<void>;
  kickPlayer: (playerId: string) => Promise<void>;
  startGame: () => Promise<void>;
  restartGame: () => Promise<void>;
  closeRoom: () => Promise<void>;
  leaveLocal: () => void;
  markReady: () => void;
  submitClue: (text: string) => Promise<boolean>;
  voteSuspicion: (targetId: string | null) => Promise<boolean>;
  guessSecretWord: (guess: string) => Promise<{ ok: boolean; won?: boolean; error?: string }>;
  submitNightAction: (targetId: string | null) => Promise<boolean>;
  sendChat: (text: string) => Promise<boolean>;
}

let lastPhaseSeen: GamePhase | null = null;
let lastSeenChatId: string | null = null;

const INITIAL_URL_SALA =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('sala')?.trim().toUpperCase() || undefined
    : undefined;
const INITIAL_SAVED = typeof window !== 'undefined' ? loadSession(INITIAL_URL_SALA) : null;
const INITIAL_SHOULD_RECONNECT = Boolean(
  INITIAL_SAVED && (!INITIAL_URL_SALA || INITIAL_SAVED.code === INITIAL_URL_SALA)
);

export const useGameStore = create<GameStore>((set, get) => ({
  socket: null,
  connected: false,
  reconnecting: INITIAL_SHOULD_RECONNECT,
  reconnectingCode: INITIAL_SHOULD_RECONNECT ? INITIAL_SAVED!.code : null,
  clockOffsetMs: 0,
  room: null,
  error: null,
  chatError: null,
  grinchGuessFeedback: null,
  notice: null,
  muted: soundEngine.isMuted(),
  volume: soundEngine.getVolume(),
  rulesOpen: false,
  chatOpen: false,
  hasUnreadChat: false,
  selectedPlayerId: null,

  initSocket: () => {
    if (get().socket) return;
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000
    });

    const syncSavedSession = () => {
      const urlSala = new URLSearchParams(window.location.search).get('sala')?.trim().toUpperCase();
      const saved = loadSession(urlSala || get().room?.code);
      if (saved && (get().room?.code === saved.code || !urlSala || saved.code === urlSala)) {
        if (!get().room) {
          set({ reconnecting: true, reconnectingCode: saved.code });
        }
        socket.emit('room:reconnect', saved, (res: { ok: boolean; error?: string }) => {
          if (!res?.ok) {
            clearSession(saved.code);
            set({
              reconnecting: false,
              reconnectingCode: null,
              room: null,
              selectedPlayerId: null,
              chatOpen: false,
              notice: get().room
                ? 'La sesión expiró o el servidor se reinició. Crea o únete a una sala.'
                : 'La sala anterior ya cerró. Puedes crear o unirte a una nueva.'
            });
          }
        });
      } else if (get().reconnecting) {
        set({ reconnecting: false, reconnectingCode: null });
      }
    };

    socket.on('connect', () => {
      set({ connected: true });
      syncSavedSession();
    });

    // Mobile browsers suspend WebSockets when switching apps (e.g., sharing invite link).
    // Immediately reconnect & resync room state when the tab becomes visible or regains focus.
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      if (!socket.connected) {
        socket.connect();
      } else {
        syncSavedSession();
      }
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleResume);

    socket.on('disconnect', () => {
      set({ connected: false });
    });

    socket.on('room:state', (nextState: SanitizedRoomState) => {
      // Trigger phase-change audio cues & auto-open chat during DAY_DEBATE
      let nextChatOpen = get().chatOpen;
      let nextUnread = get().hasUnreadChat;

      if (lastPhaseSeen !== nextState.phase) {
        // Always close chat when leaving DAY_DEBATE or entering NIGHT_ACTIONS
        if (lastPhaseSeen === 'DAY_DEBATE' || nextState.phase === 'NIGHT_ACTIONS') {
          nextChatOpen = false;
        }
        if (nextState.phase === 'NIGHT_ACTIONS') {
          soundEngine.nightFall();
          set({ selectedPlayerId: null });
        } else if (nextState.phase === 'DAY_DEBATE') {
          nextChatOpen = true;
          nextUnread = false;
        } else if (nextState.phase === 'MORNING_NARRATION') {
          if (nextState.morningReport?.wasSavedByDuende) {
            soundEngine.duendeSave();
          } else if (nextState.morningReport?.eliminatedPlayerId) {
            soundEngine.eliminatedThud();
          } else {
            soundEngine.dawnChime();
          }
        } else if (nextState.phase === 'GAME_OVER') {
          soundEngine.victoryFanfare(nextState.winner === 'GRINCH');
        } else if (nextState.phase === 'ROLE_REVEAL') {
          soundEngine.dawnChime();
          nextUnread = false;
          nextChatOpen = false;
        } else if (nextState.phase === 'LOBBY') {
          nextUnread = false;
        }
        lastPhaseSeen = nextState.phase;
      }

      // Detect unread chat messages when chat is collapsed
      const latestMsg = nextState.chat[nextState.chat.length - 1] || null;
      if (!latestMsg) {
        lastSeenChatId = '';
      } else if (latestMsg.id !== lastSeenChatId) {
        if (
          lastSeenChatId !== null &&
          !nextChatOpen &&
          !latestMsg.isSystem &&
          latestMsg.playerId !== nextState.me.playerId
        ) {
          nextUnread = true;
          soundEngine.chatPing();
        }
        lastSeenChatId = latestMsg.id;
      }

      const prevRound = get().room?.round ?? 0;
      const clockOffsetMs =
        typeof nextState.serverNow === 'number' ? nextState.serverNow - Date.now() : get().clockOffsetMs;

      set({
        room: nextState,
        reconnecting: false,
        reconnectingCode: null,
        clockOffsetMs,
        chatOpen: nextChatOpen,
        hasUnreadChat: nextUnread,
        grinchGuessFeedback: nextState.round !== prevRound ? null : get().grinchGuessFeedback
      });
    });

    socket.on('room:closed', (payload: { reason: string }) => {
      clearSession();
      lastPhaseSeen = null;
      lastSeenChatId = null;
      soundEngine.clayTap();
      set({
        room: null,
        reconnecting: false,
        reconnectingCode: null,
        selectedPlayerId: null,
        chatOpen: false,
        hasUnreadChat: false,
        chatError: null,
        notice: payload?.reason || 'La sala fue cerrada y sus datos fueron eliminados.'
      });
    });

    set({ socket });
  },

  cancelReconnect: () => {
    clearSession(get().reconnectingCode || undefined);
    set({ reconnecting: false, reconnectingCode: null });
  },

  setError: (error) => set({ error }),
  setChatError: (chatError) => set({ chatError }),
  setGrinchGuessFeedback: (grinchGuessFeedback) => set({ grinchGuessFeedback }),
  setNotice: (notice) => set({ notice }),

  toggleMuted: () => {
    const next = !get().muted;
    soundEngine.setMuted(next);
    if (!next) soundEngine.clayTap();
    set({ muted: next });
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    soundEngine.setVolume(clamped);
    if (clamped > 0 && get().muted) {
      soundEngine.setMuted(false);
      set({ volume: clamped, muted: false });
      return;
    }
    set({ volume: clamped });
  },

  setRulesOpen: (rulesOpen) => {
    soundEngine.stepSwipe();
    set({ rulesOpen });
  },

  setChatOpen: (chatOpen) => {
    soundEngine.clayTap();
    set((prev) => ({
      chatOpen,
      hasUnreadChat: chatOpen ? false : prev.hasUnreadChat,
      chatError: chatOpen ? prev.chatError : null
    }));
  },

  setSelectedPlayerId: (selectedPlayerId) => set({ selectedPlayerId }),

  createRoom: (payload) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve(false);
      set({ error: null, notice: null });
      socket.emit(
        'room:create',
        payload,
        (res: { ok: boolean; session?: RoomSessionReceipt; error?: string }) => {
          if (res?.ok && res.session) {
            saveSession(res.session);
            soundEngine.confirmBell();
            resolve(true);
          } else {
            set({ error: res?.error || 'No se pudo crear la sala.' });
            resolve(false);
          }
        }
      );
    }),

  joinRoom: (payload) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve(false);
      set({ error: null, notice: null });
      socket.emit(
        'room:join',
        payload,
        (res: { ok: boolean; session?: RoomSessionReceipt; error?: string }) => {
          if (res?.ok && res.session) {
            saveSession(res.session);
            soundEngine.confirmBell();
            resolve(true);
          } else {
            set({ error: res?.error || 'No se pudo unir a la sala.' });
            resolve(false);
          }
        }
      );
    }),

  updateSettings: (patch) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();
      socket.emit('room:updateSettings', patch, (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) set({ error: res.error });
        resolve();
      });
    }),

  startGame: () =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();
      set({ error: null });
      socket.emit('game:start', (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) set({ error: res.error });
        resolve();
      });
    }),

  restartGame: () =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();
      soundEngine.confirmBell();
      socket.emit('game:restart', (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) set({ error: res.error });
        resolve();
      });
    }),

  closeRoom: () =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();
      socket.emit('room:close', () => {
        clearSession();
        set({ room: null, selectedPlayerId: null });
        resolve();
      });
    }),

  leaveLocal: () => {
    const socket = get().socket;
    const roomCode = get().room?.code;
    const finishLeave = () => {
      clearSession(roomCode);
      lastPhaseSeen = null;
      lastSeenChatId = null;
      socket?.disconnect();
      set({
        socket: null,
        room: null,
        connected: false,
        selectedPlayerId: null,
        chatOpen: false,
        hasUnreadChat: false,
        chatError: null
      });
      get().initSocket();
    };
    if (socket?.connected && get().room?.phase === 'LOBBY') {
      socket.emit('room:leave', () => finishLeave());
    } else {
      finishLeave();
    }
  },

  markReady: () => {
    soundEngine.confirmBell();
    get().socket?.emit('phase:ready');
  },

  submitClue: (text) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket || !socket.connected) {
        set({ error: 'Sin conexión con el servidor. Espera un momento e intenta de nuevo.' });
        return resolve(false);
      }
      socket.emit('day:submitClue', text, (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          soundEngine.confirmBell();
          set({ error: null });
          resolve(true);
        } else {
          set({ error: res?.error || 'Error al enviar pista.' });
          resolve(false);
        }
      });
    }),

  voteSuspicion: (targetId) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket || !socket.connected) {
        set({ error: 'Sin conexión con el servidor. Espera un momento e intenta de nuevo.' });
        return resolve(false);
      }
      socket.emit('day:voteSuspicion', targetId, (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          soundEngine.clayTap();
          set({ error: null });
          resolve(true);
        } else {
          set({ error: res?.error || 'No se pudo registrar el voto de sospecha.' });
          resolve(false);
        }
      });
    }),

  guessSecretWord: (guess) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket || !socket.connected) {
        const error = 'Sin conexión con el servidor. Espera un momento e intenta de nuevo.';
        set({ grinchGuessFeedback: error });
        return resolve({ ok: false, error });
      }
      if (!guess.trim()) {
        const error = 'Escribe la palabra que deseas adivinar.';
        set({ grinchGuessFeedback: error });
        return resolve({ ok: false, error });
      }
      set({ grinchGuessFeedback: null });
      socket.emit(
        'grinch:guessWord',
        guess,
        (res: { ok: boolean; won?: boolean; error?: string }) => {
          if (res?.ok) {
            if (res.won) {
              set({ grinchGuessFeedback: null });
            } else {
              soundEngine.clayTap();
              set({
                grinchGuessFeedback: 'No era la palabra correcta. El Polo Norte gana.'
              });
            }
            resolve(res);
          } else {
            const error = res?.error || 'No se pudo comprobar la palabra.';
            set({ grinchGuessFeedback: error });
            resolve({ ok: false, error });
          }
        }
      );
    }),

  submitNightAction: (targetId) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket || !socket.connected) {
        set({ error: 'Sin conexión con el servidor. Espera un momento e intenta de nuevo.' });
        return resolve(false);
      }
      socket.emit('night:action', targetId, (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          soundEngine.confirmBell();
          set({ error: null });
          resolve(true);
        } else {
          set({ error: res?.error || 'Acción no válida.' });
          resolve(false);
        }
      });
    }),

  kickPlayer: (playerId) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();
      socket.emit('room:kickPlayer', playerId, (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) set({ error: res.error });
        resolve();
      });
    }),

  sendChat: (text) =>
    new Promise((resolve) => {
      const socket = get().socket;
      if (!socket || !socket.connected) {
        set({ chatError: 'Sin conexión con el servidor. Espera un momento e intenta de nuevo.' });
        return resolve(false);
      }
      if (!text.trim()) {
        set({ chatError: 'Escribe un mensaje antes de enviar.' });
        return resolve(false);
      }
      set({ chatError: null });
      socket.emit('chat:send', text, (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          soundEngine.clayTap();
          set({ chatError: null });
          resolve(true);
        } else {
          set({ chatError: res?.error || 'No se pudo enviar el mensaje.' });
          resolve(false);
        }
      });
    })
}));
