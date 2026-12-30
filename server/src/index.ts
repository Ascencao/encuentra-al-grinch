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
  sendSpectatorEmoji,
  startGame,
  submitClue,
  submitGrinchWordGuess,
  submitNightAction,
  submitReady,
  transferHostIfNeeded,
  updateRoomSettings
} from './game/GameEngine';
import { sanitizeStateForPlayer } from './game/Sanitizer';
import { RoomStore } from './store/RoomStore';

const PORT = Number(process.env.PORT || 3000);
const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  pingInterval: 10_000,
  pingTimeout: 8_000,
  cors: {
    origin: true,
    methods: ['GET', 'POST']
  }
});

const store = new RoomStore();

interface SocketMeta {
  roomCode: string;
  playerId: string;
}

const socketMeta = new Map<string, SocketMeta>();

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
      const name = payload?.name?.trim();
      if (!name) {
        ack?.({ ok: false, error: 'Ingresa tu nombre para crear la sala.' });
        return;
      }

      const { room, host } = store.createRoom(name, socket.id, payload?.settings);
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
      const code = payload?.code?.trim().toUpperCase();
      if (!code) {
        ack?.({ ok: false, error: 'Ingresa un código de sala.' });
        return;
      }
      const room = store.getRoom(code);
      if (!room) {
        ack?.({ ok: false, error: 'Sala no encontrada o ya fue cerrada.' });
        return;
      }

      const result = addPlayerToRoom(room, payload?.name || '', socket.id);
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
      const code = payload?.code?.trim().toUpperCase();
      const room = code ? store.getRoom(code) : undefined;
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
        return;
      }
      const player = room.players.find(
        (p) => p.id === payload.playerId && p.reconnectToken === payload.reconnectToken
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
        ack?.({ ok: false, error: 'Reconectando con la sala. Intenta enviar de nuevo.' });
        return;
      }
      const room = store.getRoom(meta.roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'La sala ya no existe.' });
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

      const res = submitNightAction(room, meta.playerId, targetId);
      if (res.ok) {
        if (res.advanced) syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on(
    'spectator:emoji',
    (emoji: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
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

      const res = sendSpectatorEmoji(room, meta.playerId, emoji);
      if (res.ok) broadcastRoomState(room.code);
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on(
    'chat:send',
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

      const res = addChatMessage(room, meta.playerId, text);
      if (res.ok) {
        if (room.phase === 'GAME_OVER') syncRoomTimer(room.code);
        broadcastRoomState(room.code);
      }
      ack?.({ ok: res.ok, error: res.error });
    }
  );

  socket.on('disconnect', () => {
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
setInterval(() => {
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
setInterval(() => {
  const expiredCodes = store.purgeExpiredRooms(Date.now());
  for (const code of expiredCodes) {
    io.to(code).emit('room:closed', {
      reason: 'La sala se cerró tras 30 minutos de inactividad.'
    });
  }
}, 30_000);

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeRooms: store.getRoomCount() });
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

httpServer.listen(PORT, () => {
  console.log(`[Encuentra al Grinch] Servidor en http://localhost:${PORT}`);
});
