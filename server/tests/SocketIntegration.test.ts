import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as createClient, Socket } from 'socket.io-client';
import type { AddressInfo } from 'net';
import { createGameServer } from '../src/index';
import { RoomSessionReceipt, SanitizedRoomState } from '../../shared/types';

function emitAck<T>(socket: Socket, event: string, ...args: unknown[]): Promise<T> {
  return new Promise((resolve) => {
    socket.emit(event, ...args, (res: T) => resolve(res));
  });
}

function waitForState(
  socket: Socket,
  predicate: (state: SanitizedRoomState) => boolean,
  timeoutMs = 3000
): Promise<SanitizedRoomState> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('room:state', onState);
      reject(new Error('Timed out waiting for room:state'));
    }, timeoutMs);

    const onState = (state: SanitizedRoomState) => {
      if (predicate(state)) {
        clearTimeout(timer);
        socket.off('room:state', onState);
        resolve(state);
      }
    };
    socket.on('room:state', onState);
  });
}

describe('Socket.IO Integration & Edge Cases (F5.1)', () => {
  let server: ReturnType<typeof createGameServer>;
  let baseUrl: string;
  const openClients: Socket[] = [];

  const connectClient = async (): Promise<Socket> => {
    const client = createClient(baseUrl, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false
    });
    openClients.push(client);
    await new Promise<void>((resolve, reject) => {
      client.once('connect', () => resolve());
      client.once('connect_error', (err) => reject(err));
    });
    return client;
  };

  beforeEach(async () => {
    server = createGameServer();
    await new Promise<void>((resolve) => {
      server.httpServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    for (const c of openClients.splice(0, openClients.length)) {
      c.disconnect();
    }
    await server.close();
  });

  it('transfers host automatically on host disconnect and restores session via room:reconnect', async () => {
    const hostSock = await connectClient();
    const p2Sock = await connectClient();

    const created = await emitAck<{ ok: boolean; session?: RoomSessionReceipt }>(
      hostSock,
      'room:create',
      { name: 'Ana' }
    );
    expect(created.ok).toBe(true);
    const code = created.session!.code;

    const joined = await emitAck<{ ok: boolean; session?: RoomSessionReceipt }>(
      p2Sock,
      'room:join',
      { code, name: 'Bruno' }
    );
    expect(joined.ok).toBe(true);

    // Host disconnects -> Bruno becomes host automatically
    const hostTransferred = waitForState(
      p2Sock,
      (s) => Boolean(s.players.find((p) => p.name === 'Bruno')?.isHost)
    );
    hostSock.disconnect();
    const stateAfterDrop = await hostTransferred;
    expect(stateAfterDrop.players.find((p) => p.name === 'Ana')?.connected).toBe(false);
    expect(stateAfterDrop.players.find((p) => p.name === 'Bruno')?.isHost).toBe(true);

    // Ana reconnects on a new socket using her reconnectToken
    const anaReconnected = await connectClient();
    const reconnectedStatePromise = waitForState(
      anaReconnected,
      (s) => Boolean(s.players.find((p) => p.name === 'Ana')?.connected)
    );
    const reconRes = await emitAck<{ ok: boolean }>(anaReconnected, 'room:reconnect', {
      code,
      playerId: created.session!.playerId,
      reconnectToken: created.session!.reconnectToken
    });
    expect(reconRes.ok).toBe(true);
    const reconnectedState = await reconnectedStatePromise;
    expect(reconnectedState.me.playerId).toBe(created.session!.playerId);
  });

  it('handles suspicion vote ties cleanly (no suspicion mark assigned) and guards rapid double-clicks & malformed payloads', async () => {
    const clients = await Promise.all([connectClient(), connectClient(), connectClient(), connectClient()]);
    const created = await emitAck<{ ok: boolean; session?: RoomSessionReceipt }>(
      clients[0],
      'room:create',
      { name: 'Ana', settings: { secretWordEnabled: true } }
    );
    const code = created.session!.code;

    const sessions = [created.session!];
    for (let i = 1; i < 4; i += 1) {
      const res = await emitAck<{ ok: boolean; session?: RoomSessionReceipt }>(
        clients[i],
        'room:join',
        { code, name: `Jug${i + 1}` }
      );
      expect(res.ok).toBe(true);
      sessions.push(res.session!);
    }

    // Malformed payloads must fail safely without crashing server
    const badSettings = await emitAck<{ ok: boolean; error?: string }>(
      clients[0],
      'room:updateSettings',
      ['invalid']
    );
    expect(badSettings.ok).toBe(false);
    const badChat = await emitAck<{ ok: boolean; error?: string }>(clients[0], 'chat:send', 12345);
    expect(badChat.ok).toBe(false);

    // Rapid double-click chat rate-limit
    const firstChat = await emitAck<{ ok: boolean }>(clients[0], 'chat:send', 'Hola sala');
    const secondChat = await emitAck<{ ok: boolean; error?: string }>(
      clients[0],
      'chat:send',
      'Doble clic inmediato'
    );
    expect(firstChat.ok).toBe(true);
    expect(secondChat.ok).toBe(false);

    // Start game -> advance ROLE_REVEAL -> DAY_CLUES -> DAY_DEBATE
    const revealPromise = waitForState(clients[0], (s) => s.phase === 'ROLE_REVEAL');
    const started = await emitAck<{ ok: boolean }>(clients[0], 'game:start');
    expect(started.ok).toBe(true);
    await revealPromise;

    const cluesPromise = waitForState(clients[0], (s) => s.phase === 'DAY_CLUES');
    clients.forEach((c) => c.emit('phase:ready'));
    await cluesPromise;

    const debatePromise = waitForState(clients[0], (s) => s.phase === 'DAY_DEBATE');
    for (let i = 0; i < 4; i += 1) {
      const clueRes = await emitAck<{ ok: boolean }>(clients[i], 'day:submitClue', `Pista segura ${i}`);
      expect(clueRes.ok).toBe(true);
    }
    await debatePromise;

    // 2 vs 2 suspicion vote tie -> NIGHT_ACTIONS must have suspectedPlayerId = null and wasTie = true
    expect(
      (await emitAck<{ ok: boolean }>(clients[0], 'day:voteSuspicion', sessions[1].playerId)).ok
    ).toBe(true);
    expect(
      (await emitAck<{ ok: boolean }>(clients[2], 'day:voteSuspicion', sessions[1].playerId)).ok
    ).toBe(true);
    expect(
      (await emitAck<{ ok: boolean }>(clients[1], 'day:voteSuspicion', sessions[0].playerId)).ok
    ).toBe(true);
    expect(
      (await emitAck<{ ok: boolean }>(clients[3], 'day:voteSuspicion', sessions[0].playerId)).ok
    ).toBe(true);

    const nightPromise = waitForState(clients[0], (s) => s.phase === 'NIGHT_ACTIONS');
    clients.forEach((c) => c.emit('phase:ready'));
    const nightState = await nightPromise;
    expect(nightState.suspicion.suspectedPlayerId).toBeNull();
    expect(nightState.suspicion.wasTie).toBe(true);
  });

  it('enforces 20-player room cap, activates ELFO_OSCURO on >= 9 players, and reports accurate /api/health', async () => {
    const clients = await Promise.all(Array.from({ length: 21 }, () => connectClient()));
    const created = await emitAck<{ ok: boolean; session?: RoomSessionReceipt }>(
      clients[0],
      'room:create',
      { name: 'Host01' }
    );
    const code = created.session!.code;

    for (let i = 1; i < 20; i += 1) {
      const res = await emitAck<{ ok: boolean }>(clients[i], 'room:join', {
        code,
        name: `Player${i + 1}`
      });
      expect(res.ok).toBe(true);
    }

    // 21st player rejected
    const overflow = await emitAck<{ ok: boolean; error?: string }>(clients[20], 'room:join', {
      code,
      name: 'Player21'
    });
    expect(overflow.ok).toBe(false);
    expect(overflow.error).toContain('20');

    // Health endpoint reports active room, 20 connected players, uptime and RAM telemetry
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('cache-control')).toBe('no-store');
    const healthJson = (await healthRes.json()) as {
      ok: boolean;
      activeRooms: number;
      connectedPlayers: number;
      uptimeSec: number;
      memoryMb: { rss: number; heapUsed: number; heapTotal: number };
      timestamp: string;
    };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.activeRooms).toBe(1);
    expect(healthJson.connectedPlayers).toBe(20);
    expect(healthJson.uptimeSec).toBeGreaterThanOrEqual(0);
    expect(healthJson.memoryMb.rss).toBeGreaterThan(0);
    expect(healthJson.memoryMb.heapUsed).toBeGreaterThan(0);
    expect(healthJson.memoryMb.heapTotal).toBeGreaterThan(0);
    expect(Number.isNaN(Date.parse(healthJson.timestamp))).toBe(false);

    // Start game with 20 players -> verify ELFO_OSCURO is assigned to exactly 1 player
    const rolePromises = clients
      .slice(0, 20)
      .map((c) => waitForState(c, (s) => s.phase === 'ROLE_REVEAL'));
    expect((await emitAck<{ ok: boolean }>(clients[0], 'game:start')).ok).toBe(true);
    const states = await Promise.all(rolePromises);
    const roles = states.map((s) => s.me.role);
    expect(roles.filter((r) => r === 'GRINCH')).toHaveLength(1);
    expect(roles.filter((r) => r === 'ELFO_OSCURO')).toHaveLength(1);
    expect(roles.filter((r) => r === 'SANTA')).toHaveLength(1);
    expect(roles.filter((r) => r === 'DUENDE')).toHaveLength(1);
    expect(roles.filter((r) => r === 'RENO')).toHaveLength(16);
  });
});
