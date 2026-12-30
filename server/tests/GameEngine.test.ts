import { describe, expect, it } from 'vitest';
import {
  addChatMessage,
  addPlayerToRoom,
  advancePhase,
  createInternalRoom,
  evaluateEarlyAdvance,
  kickPlayerFromLobby,
  leaveRoomInLobby,
  resetToLobby,
  resolveNight,
  sendSpectatorEmoji,
  startGame,
  submitClue,
  submitGrinchWordGuess,
  submitNightAction,
  submitReady,
  transferHostIfNeeded
} from '../src/game/GameEngine';
import { sanitizeStateForPlayer } from '../src/game/Sanitizer';
import { INACTIVITY_TTL_MS, RoomStore } from '../src/store/RoomStore';

function setupStartedRoom(playerCount = 5, secretWordEnabled = true) {
  const { room, host } = createInternalRoom('TEST1', 'Ana', 's1', { secretWordEnabled });
  for (let i = 2; i <= playerCount; i += 1) {
    addPlayerToRoom(room, `Jugador${i}`, `s${i}`);
  }
  const started = startGame(room, 1000);
  expect(started.ok).toBe(true);
  return { room, host };
}

describe('GameEngine & Sanitizer', () => {
  it('assigns fixed roles (1 Grinch, 1 Santa, 1 Duende, rest Renos) and hides roles in sanitizer', () => {
    const { room } = setupStartedRoom(10, true);
    const roles = room.players.map((p) => p.role);
    expect(roles.filter((r) => r === 'GRINCH')).toHaveLength(1);
    expect(roles.filter((r) => r === 'SANTA')).toHaveLength(1);
    expect(roles.filter((r) => r === 'DUENDE')).toHaveLength(1);
    expect(roles.filter((r) => r === 'RENO')).toHaveLength(7);

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    const grinchView = sanitizeStateForPlayer(room, grinch.id);
    expect(grinchView.me.role).toBe('GRINCH');
    expect(grinchView.me.secretCategory).toBeTruthy();
    expect(grinchView.me.secretWord).toBeNull();
    expect(grinchView.players.every((p) => p.revealedRole === undefined)).toBe(true);

    const renoView = sanitizeStateForPlayer(room, reno.id);
    expect(renoView.me.secretWord).toBeTruthy();
    expect(renoView.me.secretCategory).toBeNull();
  });

  it('prevents Duende from saving self two consecutive rounds', () => {
    const { room } = setupStartedRoom(6, false);
    advancePhase(room, 2000); // ROLE_REVEAL -> NIGHT_ACTIONS
    expect(room.phase).toBe('NIGHT_ACTIONS');

    const duende = room.players.find((p) => p.role === 'DUENDE')!;
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    expect(submitNightAction(room, duende.id, duende.id, 2100).ok).toBe(true);
    expect(submitNightAction(room, grinch.id, reno.id, 2200).ok).toBe(true);
    resolveNight(room, 3000);

    // Next round
    advancePhase(room, 4000); // MORNING_NARRATION -> DAY_DEBATE
    advancePhase(room, 5000); // DAY_DEBATE -> NIGHT_ACTIONS
    expect(room.round).toBe(2);

    const secondSelfSave = submitNightAction(room, duende.id, duende.id, 5100);
    expect(secondSelfSave.ok).toBe(false);
    expect(secondSelfSave.error).toContain('dos rondas seguidas');
  });

  it('ends immediately with GRINCH win when Grinch kills Santa (unsaved)', () => {
    const { room } = setupStartedRoom(6, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const santa = room.players.find((p) => p.role === 'SANTA')!;
    const duende = room.players.find((p) => p.role === 'DUENDE')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    submitNightAction(room, grinch.id, santa.id, 2100);
    submitNightAction(room, duende.id, reno.id, 2200);
    const report = resolveNight(room, 3000);

    expect(report.grinchKilledSanta).toBe(true);
    expect(room.winner).toBe('GRINCH');
    expect(room.phase).toBe('GAME_OVER');
  });

  it('saves target when Duende protects Grinch victim, and Polo Norte wins if Santa finds Grinch', () => {
    const { room } = setupStartedRoom(6, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const santa = room.players.find((p) => p.role === 'SANTA')!;
    const duende = room.players.find((p) => p.role === 'DUENDE')!;

    submitNightAction(room, grinch.id, santa.id, 2100);
    submitNightAction(room, duende.id, santa.id, 2200);
    submitNightAction(room, santa.id, grinch.id, 2300);
    const report = resolveNight(room, 3000);

    expect(report.wasSavedByDuende).toBe(true);
    expect(santa.alive).toBe(true);
    expect(report.santaFoundGrinch).toBe(true);
    expect(room.winner).toBe('POLO_NORTE');
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winReason).toContain('Duende salvó a Santa');
    expect(report.lines.some((l) => l.includes('Duende lo salvó'))).toBe(true);
    expect(sanitizeStateForPlayer(room, santa.id).me.santaLastResult).toBeNull();
    expect(room.players.every((p) => (p.avatar.hairStyle as string) !== 'sin_cabello')).toBe(true);
  });

  it('allows eliminated players to send 1 silent emoji per round and handles clues flow', () => {
    const { room } = setupStartedRoom(5, true);
    advancePhase(room, 2000); // ROLE_REVEAL -> DAY_CLUES
    expect(room.phase).toBe('DAY_CLUES');

    for (const p of room.players) {
      submitClue(room, p.id, 'Muy navideño', 2100);
    }
    expect(room.phase).toBe('DAY_DEBATE');
    advancePhase(room, 3000); // NIGHT_ACTIONS

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;
    submitNightAction(room, grinch.id, reno.id, 3100);
    resolveNight(room, 4000);

    expect(reno.alive).toBe(false);
    expect(sendSpectatorEmoji(room, reno.id, '👀', 4100).ok).toBe(true);
    expect(sendSpectatorEmoji(room, reno.id, '❄️', 4200).ok).toBe(false);
  });

  it('deletes room completely from memory on close or inactivity TTL', () => {
    const store = new RoomStore();
    const { room } = store.createRoom('Ana', 's1');
    expect(store.getRoomCount()).toBe(1);
    store.deleteRoom(room.code);
    expect(store.getRoomCount()).toBe(0);

    const { room: r2 } = store.createRoom('Luis', 's2');
    // Active room past 30 min from createdAt MUST NOT expire if lastActivityAt is recent
    r2.createdAt = 1000;
    r2.lastActivityAt = 1000 + INACTIVITY_TTL_MS + 5000;
    expect(store.purgeExpiredRooms(r2.lastActivityAt + 10_000)).toHaveLength(0);
    expect(store.getRoomCount()).toBe(1);

    // Inactive room > 30 min since lastActivityAt DOES expire
    const purged = store.purgeExpiredRooms(r2.lastActivityAt + INACTIVITY_TTL_MS + 1000);
    expect(purged).toContain(r2.code);
    expect(store.getRoomCount()).toBe(0);
  });

  it('isolates eliminated players chat from alive players and assigns distinct chat colors', () => {
    const { room } = setupStartedRoom(10, false);
    const colors = room.players.map((p) => p.chatColor);
    expect(new Set(colors).size).toBe(10);

    advancePhase(room, 2000); // NIGHT_ACTIONS
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const renos = room.players.filter((p) => p.role === 'RENO');
    const victim1 = renos[0];
    const victim2 = renos[1];
    const alivePlayer = renos[2];

    // Eliminate two Renos across two rounds
    submitNightAction(room, grinch.id, victim1.id, 2100);
    resolveNight(room, 3000);
    advancePhase(room, 4000); // DAY_DEBATE
    advancePhase(room, 5000); // NIGHT_ACTIONS
    submitNightAction(room, grinch.id, victim2.id, 5100);
    resolveNight(room, 6000);

    expect(victim1.alive).toBe(false);
    expect(victim2.alive).toBe(false);
    expect(alivePlayer.alive).toBe(true);

    // Eliminated player sends message -> only visible to eliminated players, hidden from alive players
    const sent = addChatMessage(room, victim1.id, 'Creo que el Grinch es el de lentes', 6100);
    expect(sent.ok).toBe(true);
    expect(sent.message?.isSpectatorOnly).toBe(true);
    expect(sent.message?.playerColor).toBe(victim1.chatColor);

    const aliveView = sanitizeStateForPlayer(room, alivePlayer.id);
    const deadView = sanitizeStateForPlayer(room, victim2.id);

    expect(aliveView.chat.some((m) => m.text.includes('lentes'))).toBe(false);
    expect(deadView.chat.some((m) => m.text.includes('lentes'))).toBe(true);
  });

  it('assigns roles randomly independent of player join order', () => {
    const { room } = setupStartedRoom(6, false);
    const hostRolesSeen = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      startGame(room, 1000 + i * 10);
      if (room.players[0].role) hostRolesSeen.add(room.players[0].role);
    }
    expect(hostRolesSeen.size).toBeGreaterThanOrEqual(3);
  });

  it('clears chat history when restarting or starting a new game', () => {
    const { room } = setupStartedRoom(5, false);
    const p1 = room.players[0];
    addChatMessage(room, p1.id, 'Mensaje de la partida anterior', 2000);
    expect(room.chat.some((m) => m.text.includes('partida anterior'))).toBe(true);

    resetToLobby(room);
    expect(room.chat.some((m) => m.text.includes('partida anterior'))).toBe(false);

    addChatMessage(room, p1.id, 'Mensaje del lobby previo', 3000);
    startGame(room, 4000);
    expect(room.chat).toHaveLength(0);
  });

  it('advances NIGHT_ACTIONS immediately once Grinch, Santa, and Duende act without blocking on Renos or disconnected players', () => {
    const { room } = setupStartedRoom(6, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS
    expect(room.phase).toBe('NIGHT_ACTIONS');

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const santa = room.players.find((p) => p.role === 'SANTA')!;
    const duende = room.players.find((p) => p.role === 'DUENDE')!;
    const renos = room.players.filter((p) => p.role === 'RENO');

    // Renos do NOT submit anything; special roles submit
    expect(submitNightAction(room, grinch.id, renos[0].id, 2100).advanced).toBe(false);
    expect(submitNightAction(room, duende.id, renos[1].id, 2200).advanced).toBe(false);
    const last = submitNightAction(room, santa.id, renos[1].id, 2300);
    expect(last.ok).toBe(true);
    expect(last.advanced).toBe(true);
    expect(room.phase).toBe('MORNING_NARRATION');

    // In MORNING_NARRATION, if one player disconnects and the rest click ready, phase advances
    const aliveConnected = room.players.filter((p) => p.alive);
    aliveConnected[0].connected = false;
    for (let i = 1; i < aliveConnected.length - 1; i += 1) {
      expect(submitReady(room, aliveConnected[i].id, 3000 + i)).toBe(false);
    }
    expect(submitReady(room, aliveConnected[aliveConnected.length - 1].id, 3500)).toBe(true);
    expect(room.phase).toBe('DAY_DEBATE');
    expect(evaluateEarlyAdvance(room, 3600)).toBe(false);
  });

  it('preserves every player avatar unchanged across resetToLobby and new game start', () => {
    const { room } = setupStartedRoom(6, true);
    const snapshot = room.players.map((p) => ({ id: p.id, avatar: { ...p.avatar } }));

    resetToLobby(room);
    startGame(room, 5000);

    snapshot.forEach(({ id, avatar }) => {
      const player = room.players.find((p) => p.id === id)!;
      expect(player.avatar).toEqual(avatar);
    });
  });

  it('allows Grinch word guess only during NIGHT_ACTIONS, losing immediately on wrong guess and winning on exact match', () => {
    const { room } = setupStartedRoom(5, true);
    room.secretCategory = 'Bebidas';
    room.secretWord = 'Chocolate caliente con café';
    advancePhase(room, 2000); // ROLE_REVEAL -> DAY_CLUES

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    // Blocked in DAY_CLUES and DAY_DEBATE
    expect(submitGrinchWordGuess(room, grinch.id, 'Chocolate caliente con cafe', 2100).ok).toBe(false);
    advancePhase(room, 3000); // DAY_CLUES -> DAY_DEBATE
    expect(submitGrinchWordGuess(room, grinch.id, 'Chocolate caliente con cafe', 3100).ok).toBe(false);
    expect(sanitizeStateForPlayer(room, grinch.id).me.grinchCanGuessWord).toBe(false);

    // Allowed in NIGHT_ACTIONS; Reno still blocked
    advancePhase(room, 4000); // DAY_DEBATE -> NIGHT_ACTIONS
    expect(sanitizeStateForPlayer(room, grinch.id).me.grinchCanGuessWord).toBe(true);
    expect(submitGrinchWordGuess(room, reno.id, 'Chocolate caliente con cafe', 4100).ok).toBe(false);

    // Wrong guess in NIGHT_ACTIONS ends the game immediately with Polo Norte victory
    const wrong = submitGrinchWordGuess(room, grinch.id, 'ponche', 4200);
    expect(wrong.ok).toBe(true);
    expect(wrong.won).toBe(false);
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('POLO_NORTE');
    expect(room.winCause).toBe('GRINCH_WRONG_GUESS');

    // Fresh room: right guess in NIGHT_ACTIONS wins immediately (accent/case insensitive)
    const second = setupStartedRoom(5, true);
    second.room.secretCategory = 'Bebidas';
    second.room.secretWord = 'Chocolate caliente con café';
    advancePhase(second.room, 2000); // DAY_CLUES
    advancePhase(second.room, 3000); // DAY_DEBATE
    advancePhase(second.room, 4000); // NIGHT_ACTIONS
    const grinch2 = second.room.players.find((p) => p.role === 'GRINCH')!;
    const winRes = submitGrinchWordGuess(second.room, grinch2.id, '  CHOCOLATE CALIENTE CON CAFE  ', 4500);
    expect(winRes.ok).toBe(true);
    expect(winRes.won).toBe(true);
    expect(second.room.phase).toBe('GAME_OVER');
    expect(second.room.winner).toBe('GRINCH');
    expect(second.room.winCause).toBe('GRINCH_GUESSED_WORD');
  });

  it('wins when Grinch says exact secret word in DAY_DEBATE chat, not when submitting a clue', () => {
    const { room } = setupStartedRoom(5, true);
    room.secretCategory = 'Dulces';
    room.secretWord = 'Turrón navideño';
    advancePhase(room, 2000); // ROLE_REVEAL -> DAY_CLUES (round 1)

    const grinch = room.players.find((p) => p.role === 'GRINCH' && p.alive)!;

    // Writing exact word as clue in DAY_CLUES does NOT win automatically
    const clueRes = submitClue(room, grinch.id, 'turron navideno', 2100);
    expect(clueRes.ok).toBe(true);
    expect(room.phase).toBe('DAY_CLUES');

    // Move to DAY_DEBATE: saying exact word in chat wins immediately for Grinch
    advancePhase(room, 3000);
    expect(room.phase).toBe('DAY_DEBATE');
    const chatRes = addChatMessage(room, grinch.id, '  Turron NAVIDENO  ', 3100);
    expect(chatRes.ok).toBe(true);
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('GRINCH');
    expect(room.winCause).toBe('GRINCH_SAID_WORD');
  });

  it('supports up to 20 players with distinct chat colors and blocks the 21st player', () => {
    const { room } = createInternalRoom('MAX20', 'Jugador1', 's1');
    for (let i = 2; i <= 20; i += 1) {
      const joined = addPlayerToRoom(room, `Jugador${i}`, `s${i}`);
      expect(joined.player).toBeTruthy();
    }
    expect(room.players).toHaveLength(20);
    expect(new Set(room.players.map((p) => p.chatColor)).size).toBe(20);

    const overflow = addPlayerToRoom(room, 'Jugador21', 's21');
    expect(overflow.player).toBeUndefined();
    expect(overflow.error).toContain('20');
  });

  it('guarantees every client receives identical avatars for all players in the room', () => {
    const { room } = setupStartedRoom(20, true);
    const viewerA = sanitizeStateForPlayer(room, room.players[0].id);
    const viewerB = sanitizeStateForPlayer(room, room.players[10].id);
    const viewerC = sanitizeStateForPlayer(room, room.players[19].id);

    expect(viewerA.players).toHaveLength(20);
    for (let i = 0; i < 20; i += 1) {
      expect(viewerB.players[i].id).toBe(viewerA.players[i].id);
      expect(viewerB.players[i].avatar).toEqual(viewerA.players[i].avatar);
      expect(viewerC.players[i].avatar).toEqual(viewerA.players[i].avatar);
    }
  });

  it('matches Grinch secret word flexibly with case, accents, extra/missing spaces, and debate sentences', () => {
    const runNightGuess = (secret: string, guess: string) => {
      const { room } = setupStartedRoom(5, true);
      room.secretCategory = 'Objetos';
      room.secretWord = secret;
      advancePhase(room, 2000); // DAY_CLUES
      advancePhase(room, 3000); // DAY_DEBATE
      advancePhase(room, 4000); // NIGHT_ACTIONS
      const grinch = room.players.find((p) => p.role === 'GRINCH')!;
      return submitGrinchWordGuess(room, grinch.id, guess, 4500);
    };

    expect(runNightGuess('Taza', 'taza   ').won).toBe(true);
    expect(runNightGuess('Taza', 't aza').won).toBe(true);
    expect(runNightGuess('Taza', '  TAZA! ').won).toBe(true);
    expect(runNightGuess('Vitel toné', 'vitel-tone!').won).toBe(true);
    expect(runNightGuess('Vitel toné', 'VITELTONE').won).toBe(true);
    expect(runNightGuess('Árbol de Navidad', 'arboldenavidad').won).toBe(true);
    expect(runNightGuess('Taza', 'mostaza').won).toBe(false);

    // Debate chat: substring inside another word does NOT match, whole word in sentence DOES match
    const { room } = setupStartedRoom(5, true);
    room.secretCategory = 'Comida navideña';
    room.secretWord = 'Vitel toné';
    advancePhase(room, 2000); // DAY_CLUES
    advancePhase(room, 3000); // DAY_DEBATE
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;

    addChatMessage(room, grinch.id, 'Me gusta la mostaza', 3100);
    expect(room.phase).toBe('DAY_DEBATE');

    addChatMessage(room, grinch.id, 'Creo que la palabra es vitel-tone!', 3200);
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('GRINCH');
    expect(room.winCause).toBe('GRINCH_SAID_WORD');
  });

  it('never assigns GRINCH to the host when the host defines a custom secret word', () => {
    for (let run = 0; run < 50; run += 1) {
      const { room, host } = createInternalRoom(`CST${run}`, 'Anfitrion', 's1', {
        secretWordEnabled: true,
        customCategory: 'Heladería',
        customWord: 'Sambayón'
      });
      addPlayerToRoom(room, 'Bruno', 's2');
      addPlayerToRoom(room, 'Carla', 's3');
      addPlayerToRoom(room, 'Diego', 's4');

      const res = startGame(room, 1000);
      expect(res.ok).toBe(true);
      expect(host.role).not.toBe('GRINCH');
      expect(room.players.filter((p) => p.role === 'GRINCH')).toHaveLength(1);
      expect(room.players.filter((p) => p.role === 'SANTA')).toHaveLength(1);
      expect(room.players.filter((p) => p.role === 'DUENDE')).toHaveLength(1);
    }
  });

  it('rejects incomplete custom word settings, blocks spoiler clues from non-Grinch, and handles host transfer + lobby kick', () => {
    const { room, host } = createInternalRoom('AUD01', 'Ana', 's1', {
      secretWordEnabled: true,
      customCategory: 'Heladería',
      customWord: ''
    });
    const b = addPlayerToRoom(room, 'Bruno', 's2').player!;
    const c = addPlayerToRoom(room, 'Carla', 's3').player!;
    const d = addPlayerToRoom(room, 'Diego', 's4').player!;
    const e = addPlayerToRoom(room, 'Elena', 's5').player!;

    // Incomplete custom word blocks startGame
    expect(startGame(room, 1000).ok).toBe(false);

    // Host can kick a lobby player
    const kickRes = kickPlayerFromLobby(room, host.id, e.id);
    expect(kickRes.ok).toBe(true);
    expect(room.players).toHaveLength(4);

    // Host disconnect transfers host automatically to next connected player
    host.connected = false;
    expect(transferHostIfNeeded(room)).toBe(true);
    expect(host.isHost).toBe(false);
    expect(b.isHost).toBe(true);
    host.connected = true;

    // Complete custom word and start game
    room.settings.customWord = 'Sambayón';
    expect(startGame(room, 1500).ok).toBe(true);
    advancePhase(room, 2000); // DAY_CLUES

    const nonGrinch = room.players.find((p) => p.role !== 'GRINCH')!;
    const spoilerRes = submitClue(room, nonGrinch.id, 'Me encanta el sambayon!', 2100);
    expect(spoilerRes.ok).toBe(false);
    expect(spoilerRes.error).toContain('palabra clave');

    const safeRes = submitClue(room, nonGrinch.id, 'Gusto clásico con yema y vino', 2200);
    expect(safeRes.ok).toBe(true);

    expect(c.id).toBeTruthy();
    expect(d.id).toBeTruthy();
  });

  it('reclaims offline lobby slot by name and frees nickname cleanly on leaveRoomInLobby', () => {
    const { room } = createInternalRoom('REC01', 'Ana', 's1');
    const b = addPlayerToRoom(room, 'Bruno', 's2').player!;

    // Connected duplicate is rejected
    expect(addPlayerToRoom(room, 'Bruno', 's3').error).toContain('en uso');

    // Offline duplicate reclaims the exact slot with a fresh token
    const oldToken = b.reconnectToken;
    b.connected = false;
    const reclaimed = addPlayerToRoom(room, 'bruno', 's4');
    expect(reclaimed.player?.id).toBe(b.id);
    expect(reclaimed.player?.connected).toBe(true);
    expect(reclaimed.player?.reconnectToken).not.toBe(oldToken);

    // Leaving in lobby removes player and frees nickname
    expect(leaveRoomInLobby(room, b.id).ok).toBe(true);
    expect(room.players).toHaveLength(1);
    const rejoined = addPlayerToRoom(room, 'Bruno', 's5');
    expect(rejoined.player).toBeTruthy();
    expect(rejoined.player?.id).not.toBe(b.id);
  });
});
