import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { Server, Socket } from 'socket.io';
import {
  CreateRoomPayload,
  JoinRoomPayload,
  ReconnectPayload,
  RoomSessionReceipt,
  RoomSettings
} from '../../shared/types';
import {
  addChatMessage,
  addPlayerToRoom,
  advancePhase,
  evaluateEarlyAdvance,
  kickPlayerFromLobby,
  leaveRoomInLobby,
  resetToLobby,
  startGame,
  submitClue,
  submitGrinchWordGuess,
  submitNightAction,
  submitReady,
  submitSuspicionVote,
  transferHostIfNeeded,
  updateRoomSettings
} from './game/GameEngine';
import { sanitizeStateForPlayer } from './game/Sanitizer';
import { RoomStore } from './store/RoomStore';

const PORT = Number(process.env.PORT || 3000);

interface SocketMeta {
  roomCode: string;
  playerId: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createGameServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : null;
  const corsOrigin = configuredOrigins && configuredOrigins.length > 0 ? configuredOrigins : true;

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    pingInterval: 10_000,
    pingTimeout: 8_000,
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST']
    }
  });

  const store = new RoomStore();
  const socketMeta = new Map<string, SocketMeta>();
  const socketActionTimestamps = new Map<string, Map<string, number>>();

  function isRateLimited(socketId: string, action: string, minIntervalMs: number): boolean {
    const now = Date.now();
    let actions = socketActionTimestamps.get(socketId);
    if (!actions) {
      actions = new Map<string, number>();
      socketActionTimestamps.set(socketId, actions);
    }
    const last = actions.get(action) || 0;
    if (now - last < minIntervalMs) return true;
    actions.set(action, now);
    return false;
  }

function broadcastRoomState(roomCode: string): void {
  const room = store.getRoom(roomCode);
  if (!room) return;

  for (const player of room.players) {
    if (player.socketId && player.connected) {
      io.to(player.socketId).emit('room:state', sanitizeStateForPlayer(room, player.id));
    }
  }
}

function syncRoomTimer(roomCode: string): void {
  const room = store.getRoom(roomCode);
  if (!room) return;

  if (!room.phaseEndsAt || room.phase === 'LOBBY' || room.phase === 'GAME_OVER') {
    store.clearPhaseTimer(roomCode);
    return;
  }

  const delay = room.phaseEndsAt - Date.now();
  store.schedulePhaseTimer(roomCode, delay, () => {
    const active = store.getRoom(roomCode);
    if (!active) return;
    advancePhase(active, Date.now());
    syncRoomTimer(roomCode);
    broadcastRoomState(roomCode);
  });
}

function bindSocket(socket: Socket, roomCode: string, playerId: string): void {
  socketMeta.set(socket.id, { roomCode, playerId });
  socket.join(roomCode);
}

io.on('connection', (socket) => {
  socket.on(
    'room:create',
    (
      payload: CreateRoomPayload,
      ack?: (res: { ok: boolean; session?: RoomSessionReceipt; error?: string }) => void
    ) => {
      const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
      if (!name) {
        ack?.({ ok: false, error: 'Ingresa tu nombre para crear la sala.' });
        return;
      }
      const settings = isPlainObject(payload?.settings)
        ? (payload.settings as Partial<RoomSettings>)
        : undefined;

      const { room, host } = store.createRoom(name, socket.id, settings);
      bindSocket(socket, room.code, host.id);
      broadcastRoomState(room.code);
      ack?.({
        ok: true,
        session: {
          code: room.code,
          playerId: host.id,
          reconnectToken: host.reconnectToken
        }
      });
    }
  );

  socket.on(
    'room:join',
    (
      payload: JoinRoomPayload,
      ack?: (res: { ok: boolean; session?: RoomSessionReceipt; error?: string }) => void
    ) => {
      const code = typeof payload?.code === 'string' ? payload.code.trim().toUpperCase() : '';
      const joinName = typeof payload?.name === 'string' ? payload.name : '';
      if (!code) {
        ack?.({ ok: false, error: 'Ingresa un código de sala.' });
        return;
      }
      const room = store.getRoom(code);
      if (!room) {
        ack?.({ ok: false, error: 'Sala no encontrada o ya fue cerrada.' });
        return;
      }

      const result = addPlayerToRoom(room, joinName, socket.id);
      if (!result.player) {
        ack?.({ ok: false, error: result.error || 'No fue posible unirse.' });
        return;
      }

      bindSocket(socket, room.code, result.player.id);
      broadcastRoomState(room.code);
      ack?.({
        ok: true,
        session: {
          code: room.code,
          playerId: result.player.id,
          reconnectToken: result.player.reconnectToken
        }
      });
    }
  );

  socket.on(
    'room:reconnect',
    (
      payload: ReconnectPayload,
      ack?: (res: { ok: boolean; error?: string }) => void
    ) => {
      const code = typeof payload?.code === 'string' ? payload.code.trim().toUpperCase() : '';
      const playerId = typeof payload?.playerId === 'string' ? payload.playerId : '';
      const reconnectToken =
        typeof payload?.reconnectToken === 'string' ? payload.reconnectToken : '';
      const room = code ? store.getRoom(code) : undefined;
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }
      const player = room.players.find(
        (p) => p.id === playerId && p.reconnectToken === reconnectToken
      );
      if (!player) {
        ack?.({ ok: false, error: 'Sesión expirada.' });
        return;
      }

      store.markPlayerConnection(room.code, player.id, true, socket.id);
      bindSocket(socket, room.code, player.id);
      broadcastRoomState(room.code);
      ack?.({ ok: true });
    }
  );

  socket.on(
    'room:updateSettings',
    (patch: Partial<RoomSettings>, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (!isPlainObject(patch)) {
        ack?.({ ok: false, error: 'Configuración inválida.' });
        return;
      }

      const res = updateRoomSettings(room, meta.playerId, patch);
      if (res.ok) broadcastRoomState(room.code);
      ack?.(res);
    }
  );

  socket.on(
    'room:kickPlayer',
    (targetPlayerId: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (typeof targetPlayerId !== 'string' || !targetPlayerId.trim()) {
        ack?.({ ok: false, error: 'Participante inválido.' });
        return;
      }

      const res = kickPlayerFromLobby(room, meta.playerId, targetPlayerId);
      if (res.ok) {
        if (res.kickedSocketId) {
          io.to(res.kickedSocketId).emit('room:closed', {
            reason: 'El anfitrión te retiró de la sala de espera.'
          });
          socketMeta.delete(res.kickedSocketId);
        }
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on('room:leave', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const meta = socketMeta.get(socket.id);
    if (!meta) {
      ack?.({ ok: true });
      return;
    }
    const room = store.getRoom(meta.roomCode);
    if (!room) {
      socketMeta.delete(socket.id);
      ack?.({ ok: true });
      return;
    }

    const res = leaveRoomInLobby(room, meta.playerId);
    if (res.ok) {
      socket.leave(room.code);
      socketMeta.delete(socket.id);
      if (room.players.length === 0) {
        store.deleteRoom(room.code);
      } else {
        broadcastRoomState(room.code);
      }
    }
    ack?.(res);
  });

  socket.on('game:start', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const meta = socketMeta.get(socket.id);
    if (!meta) {
      ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
      return;
    }
    const room = store.getRoom(meta.roomCode);
    if (!room) {
      ack?.({ ok: false, error: 'La sala ya no existe.' });
      return;
    }

    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor?.isHost) {
      ack?.({ ok: false, error: 'Solo el anfitrión puede iniciar la partida.' });
      return;
    }

    if (isRateLimited(socket.id, 'game:start', 500)) {
      ack?.({ ok: false, error: 'Procesando inicio de partida...' });
      return;
    }

    const res = startGame(room);
    if (res.ok) {
      syncRoomTimer(room.code);
      broadcastRoomState(room.code);
    }
    ack?.(res);
  });

  socket.on('game:restart', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const meta = socketMeta.get(socket.id);
    if (!meta) {
      ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
      return;
    }
    const room = store.getRoom(meta.roomCode);
    if (!room) {
      ack?.({ ok: false, error: 'La sala ya no existe.' });
      return;
    }
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor?.isHost) {
      ack?.({ ok: false, error: 'Solo el anfitrión puede reiniciar la partida.' });
      return;
    }
    if (isRateLimited(socket.id, 'game:restart', 500)) {
      ack?.({ ok: false, error: 'Procesando reinicio...' });
      return;
    }
    store.clearPhaseTimer(room.code);
    resetToLobby(room);
    broadcastRoomState(room.code);
    ack?.({ ok: true });
  });

  socket.on('room:close', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const meta = socketMeta.get(socket.id);
    if (!meta) {
      ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
      return;
    }
    const room = store.getRoom(meta.roomCode);
    if (!room) {
      ack?.({ ok: false, error: 'La sala ya no existe.' });
      return;
    }
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor?.isHost) {
      ack?.({ ok: false, error: 'Solo el anfitrión puede cerrar la sala.' });
      return;
    }

    io.to(room.code).emit('room:closed', {
      reason: 'El anfitrión cerró la sala.'
    });
    for (const p of room.players) {
      if (p.socketId) socketMeta.delete(p.socketId);
    }
    store.deleteRoom(room.code);
    ack?.({ ok: true });
  });

  socket.on('phase:ready', () => {
    const meta = socketMeta.get(socket.id);
    if (!meta) return;
    const room = store.getRoom(meta.roomCode);
    if (!room) return;

    const advanced = submitReady(room, meta.playerId);
    if (advanced) syncRoomTimer(room.code);
    broadcastRoomState(room.code);
  });

  socket.on(
    'day:submitClue',
    (text: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (typeof text !== 'string') {
        ack?.({ ok: false, error: 'Pista inválida.' });
        return;
      }
      if (isRateLimited(socket.id, 'day:submitClue', 250)) {
        ack?.({ ok: false, error: 'Espera un instante antes de volver a enviar.' });
        return;
      }

      const res = submitClue(room, meta.playerId, text);
      if (res.ok) {
        if (res.advanced) syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on(
    'day:voteSuspicion',
    (targetId: string | null, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (targetId !== null && typeof targetId !== 'string') {
        ack?.({ ok: false, error: 'Objetivo de sospecha inválido.' });
        return;
      }
      if (isRateLimited(socket.id, 'day:voteSuspicion', 180)) {
        ack?.({ ok: false, error: 'Espera un instante antes de cambiar tu voto.' });
        return;
      }

      const res = submitSuspicionVote(room, meta.playerId, targetId);
      if (res.ok) {
        broadcastRoomState(room.code);
      }
      ack?.(res);
    }
  );

  socket.on(
    'grinch:guessWord',
    (guess: string, ack?: (res: { ok: boolean; won?: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (typeof guess !== 'string') {
        ack?.({ ok: false, error: 'Palabra inválida.' });
        return;
      }
      if (isRateLimited(socket.id, 'grinch:guessWord', 400)) {
        ack?.({ ok: false, error: 'Procesando intento...' });
        return;
      }

      const res = submitGrinchWordGuess(room, meta.playerId, guess);
      if (res.ok) {
        if (room.phase === 'GAME_OVER') syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.(res);
    }
  );

  socket.on(
    'night:action',
    (targetId: string | null, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      if (targetId !== null && typeof targetId !== 'string') {
        ack?.({ ok: false, error: 'Objetivo nocturno inválido.' });
        return;
      }
      if (isRateLimited(socket.id, 'night:action', 200)) {
        ack?.({ ok: false, error: 'Procesando acción nocturna...' });
        return;
      }

      const res = submitNightAction(room, meta.playerId, targetId);
      if (res.ok) {
        if (res.advanced) syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on(
    'chat:send',
    (text: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
      if (typeof text !== 'string') {
        ack?.({ ok: false, error: 'Mensaje inválido.' });
        return;
      }
      if (isRateLimited(socket.id, 'chat:send', 350)) {
        ack?.({ ok: false, error: 'Envías mensajes demasiado rápido.' });
        return;
      }
      const meta = socketMeta.get(socket.id);
      if (!meta) {
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }

      const res = addChatMessage(room, meta.playerId, text);
      if (res.ok) {
        if (room.phase === 'GAME_OVER') syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on('disconnect', () => {
    socketActionTimestamps.delete(socket.id);
    const meta = socketMeta.get(socket.id);
    if (!meta) return;
    socketMeta.delete(socket.id);

    const room = store.getRoom(meta.roomCode);
    if (!room) return;

    store.markPlayerConnection(meta.roomCode, meta.playerId, false, null);
    transferHostIfNeeded(room);
    const advanced = evaluateEarlyAdvance(room, Date.now());
    if (advanced) syncRoomTimer(meta.roomCode);
    broadcastRoomState(meta.roomCode);
  });
});

  // Watchdog: guarantees every active phase advances as soon as timer hits 0:00
  const watchdogTimer = setInterval(() => {
    const now = Date.now();
    for (const room of store.listRooms()) {
      if (
        room.phaseEndsAt &&
        room.phase !== 'LOBBY' &&
        room.phase !== 'GAME_OVER' &&
        now >= room.phaseEndsAt
      ) {
        advancePhase(room, now);
        syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
    }
  }, 500);

  // Periodic in-memory garbage collection for inactive (30 min) or empty (1 min) rooms
  const gcTimer = setInterval(() => {
    const expiredCodes = store.purgeExpiredRooms(Date.now());
    for (const code of expiredCodes) {
      io.to(code).emit('room:closed', {
        reason: 'La sala se cerró tras 30 minutos de inactividad.'
      });
    }
  }, 30_000);

  // Health endpoint with active rooms, connected players, uptime and RAM telemetry
  app.get('/api/health', (_req, res) => {
    const mem = process.memoryUsage();
    const toMb = (bytes: number) => Math.round((bytes / (1024 * 1024)) * 10) / 10;
    const rooms = store.listRooms();
    const connectedPlayers = rooms.reduce(
      (acc, room) => acc + room.players.filter((player) => player.connected).length,
      0
    );

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      activeRooms: rooms.length,
      connectedPlayers,
      uptimeSec: Math.round(process.uptime()),
      memoryMb: {
        rss: toMb(mem.rss),
        heapUsed: toMb(mem.heapUsed),
        heapTotal: toMb(mem.heapTotal)
      },
      timestamp: new Date().toISOString()
    });
  });

  // Serve compiled frontend from single port in production/start mode
  const clientDistCandidates = [
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(__dirname, '../../../client/dist')
  ];
  const clientDistDir = clientDistCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));

  if (clientDistDir) {
    app.use(
      express.static(clientDistDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store');
          }
        }
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      if (req.path !== '/' && req.path !== '/index.html') {
        res.status(404);
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  const close = async (): Promise<void> => {
    clearInterval(watchdogTimer);
    clearInterval(gcTimer);
    for (const room of store.listRooms()) {
      store.clearPhaseTimer(room.code);
    }
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
  };

  return { app, httpServer, io, store, close };
}

if (require.main === module) {
  const { httpServer, close } = createGameServer();
  httpServer.listen(PORT, () => {
    console.log(`[Encuentra al Grinch] Servidor en http://localhost:${PORT}`);
  });

  const handleShutdown = (signal: string) => {
    console.log(`[Encuentra al Grinch] Señal ${signal} recibida. Cerrando servidor...`);
    void close().finally(() => {
      process.exit(0);
    });
  };
  process.once('SIGTERM', () => handleShutdown('SIGTERM'));
  process.once('SIGINT', () => handleShutdown('SIGINT'));
}
