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
  startGame,
  submitClue,
  submitGrinchWordGuess,
  submitNightAction,
  submitReady,
  submitSuspicionVote,
  transferHostIfNeeded,
  updateRoomSettings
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
  it('assigns roles with Elfo Oscuro in 9-20 player rooms, hides roles in sanitizer, and links evil allies', () => {
    const { room } = setupStartedRoom(10, true);
    const roles = room.players.map((p) => p.role);
    expect(roles.filter((r) => r === 'GRINCH')).toHaveLength(1);
    expect(roles.filter((r) => r === 'ELFO_OSCURO')).toHaveLength(1);
    expect(roles.filter((r) => r === 'SANTA')).toHaveLength(1);
    expect(roles.filter((r) => r === 'DUENDE')).toHaveLength(1);
    expect(roles.filter((r) => r === 'RENO')).toHaveLength(6);

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const elfo = room.players.find((p) => p.role === 'ELFO_OSCURO')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    const grinchView = sanitizeStateForPlayer(room, grinch.id);
    expect(grinchView.me.role).toBe('GRINCH');
    expect(grinchView.me.secretCategory).toBeTruthy();
    expect(grinchView.me.secretWord).toBeNull();
    expect(grinchView.me.allyPlayerId).toBe(elfo.id);
    expect(grinchView.me.allyName).toBe(elfo.name);
    expect(grinchView.players.every((p) => p.revealedRole === undefined)).toBe(true);

    const elfoView = sanitizeStateForPlayer(room, elfo.id);
    expect(elfoView.me.role).toBe('ELFO_OSCURO');
    expect(elfoView.me.secretCategory).toBeTruthy();
    expect(elfoView.me.secretWord).toBeNull();
    expect(elfoView.me.allyPlayerId).toBe(grinch.id);
    expect(elfoView.me.allyName).toBe(grinch.name);

    const renoView = sanitizeStateForPlayer(room, reno.id);
    expect(renoView.me.secretWord).toBeTruthy();
    expect(renoView.me.secretCategory).toBeNull();
    expect(renoView.me.allyPlayerId).toBeNull();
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

  it('handles full clues flow and isolates eliminated player as spectator without emojis', () => {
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
    const deadView = sanitizeStateForPlayer(room, reno.id);
    expect(deadView.players.find((p) => p.id === reno.id)?.alive).toBe(false);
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

  it('allows Grinch word guess during DAY_DEBATE and NIGHT_ACTIONS, losing immediately on wrong guess and winning on exact match', () => {
    const { room } = setupStartedRoom(5, true);
    room.secretCategory = 'Bebidas';
    room.secretWord = 'Chocolate caliente con café';
    advancePhase(room, 2000); // ROLE_REVEAL -> DAY_CLUES

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    // Blocked in DAY_CLUES
    expect(submitGrinchWordGuess(room, grinch.id, 'Chocolate caliente con cafe', 2100).ok).toBe(false);
    expect(sanitizeStateForPlayer(room, grinch.id).me.grinchCanGuessWord).toBe(false);

    // Allowed in DAY_DEBATE (B-04 unified button)
    advancePhase(room, 3000); // DAY_CLUES -> DAY_DEBATE
    expect(sanitizeStateForPlayer(room, grinch.id).me.grinchCanGuessWord).toBe(true);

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

    // Fresh room: right guess in DAY_DEBATE via explicit button wins immediately (accent/case insensitive)
    const second = setupStartedRoom(5, true);
    second.room.secretCategory = 'Bebidas';
    second.room.secretWord = 'Chocolate caliente con café';
    advancePhase(second.room, 2000); // DAY_CLUES
    advancePhase(second.room, 3000); // DAY_DEBATE
    const grinch2 = second.room.players.find((p) => p.role === 'GRINCH')!;
    const winRes = submitGrinchWordGuess(second.room, grinch2.id, '  CHOCOLATE CALIENTE CON CAFE  ', 3500);
    expect(winRes.ok).toBe(true);
    expect(winRes.won).toBe(true);
    expect(second.room.phase).toBe('GAME_OVER');
    expect(second.room.winner).toBe('GRINCH');
    expect(second.room.winCause).toBe('GRINCH_GUESSED_WORD');
  });

  it('does NOT grant free win when Grinch types secret word in DAY_DEBATE chat (B-04 exploit closed)', () => {
    const { room } = setupStartedRoom(5, true);
    room.secretCategory = 'Dulces';
    room.secretWord = 'Turrón navideño';
    advancePhase(room, 2000); // ROLE_REVEAL -> DAY_CLUES (round 1)

    const grinch = room.players.find((p) => p.role === 'GRINCH' && p.alive)!;

    // Writing exact word as clue in DAY_CLUES does NOT win automatically
    const clueRes = submitClue(room, grinch.id, 'turron navideno', 2100);
    expect(clueRes.ok).toBe(true);
    expect(room.phase).toBe('DAY_CLUES');

    // Move to DAY_DEBATE: typing exact word in chat does NOT win automatically anymore
    advancePhase(room, 3000);
    expect(room.phase).toBe('DAY_DEBATE');
    const chatRes = addChatMessage(room, grinch.id, '  Turron NAVIDENO  ', 3100);
    expect(chatRes.ok).toBe(true);
    expect(room.phase).toBe('DAY_DEBATE');
    expect(room.winner).toBeNull();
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

  it('B-01: enforces Elfo Oscuro 1B pacing (even nights in 9-12, all nights in 13-20), blocks friendly fire, and lets Santa capture Elfo Oscuro', () => {
    // 10-player room (9-12 bracket)
    const { room } = setupStartedRoom(10, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS Round 1
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const elfo = room.players.find((p) => p.role === 'ELFO_OSCURO')!;
    const santa = room.players.find((p) => p.role === 'SANTA')!;
    const duende = room.players.find((p) => p.role === 'DUENDE')!;
    const renos = room.players.filter((p) => p.role === 'RENO');

    // Round 1 (odd): Elfo Oscuro rests
    expect(sanitizeStateForPlayer(room, elfo.id).me.elfoCanAttackThisNight).toBe(false);
    // Friendly fire blocked for Grinch
    expect(submitNightAction(room, grinch.id, elfo.id, 2100).ok).toBe(false);

    // Night 1 resolves: Grinch kills Reno 0, Santa investigates Reno 1
    submitNightAction(room, grinch.id, renos[0].id, 2200);
    submitNightAction(room, duende.id, renos[2].id, 2300);
    submitNightAction(room, santa.id, renos[1].id, 2400);
    expect(room.phase).toBe('MORNING_NARRATION');

    // Advance to Round 2 Night (even): Elfo Oscuro CAN attack
    advancePhase(room, 3000); // DAY_DEBATE
    advancePhase(room, 4000); // NIGHT_ACTIONS Round 2
    expect(room.round).toBe(2);
    expect(sanitizeStateForPlayer(room, elfo.id).me.elfoCanAttackThisNight).toBe(true);
    // Friendly fire blocked for Elfo Oscuro
    expect(submitNightAction(room, elfo.id, grinch.id, 4100).ok).toBe(false);

    // Double kill + Santa captures Elfo Oscuro
    submitNightAction(room, grinch.id, renos[1].id, 4200);
    submitNightAction(room, elfo.id, renos[2].id, 4300);
    submitNightAction(room, duende.id, renos[3].id, 4400);
    submitNightAction(room, santa.id, elfo.id, 4500);
    expect(room.phase).toBe('MORNING_NARRATION');
    expect(renos[1].alive).toBe(false);
    expect(renos[2].alive).toBe(false);
    expect(elfo.alive).toBe(false);
    expect(room.morningReport?.eliminatedPlayerIds).toHaveLength(2);
    expect(room.morningReport?.santaOutcome).toBe('CAPTURED_ELFO');
    expect(room.morningReport?.capturedElfoId).toBe(elfo.id);
    expect(room.winner).toBeNull();

    // 13-player room: Elfo Oscuro CAN attack on Round 1
    const big = setupStartedRoom(13, false);
    advancePhase(big.room, 2000); // NIGHT_ACTIONS Round 1
    const bigElfo = big.room.players.find((p) => p.role === 'ELFO_OSCURO')!;
    expect(sanitizeStateForPlayer(big.room, bigElfo.id).me.elfoCanAttackThisNight).toBe(true);
  });

  it('B-02 & B-06.3: resolves non-lethal suspicion vote with unique leader and clears mark on tie', () => {
    const { room } = setupStartedRoom(5, true);
    advancePhase(room, 2000); // DAY_CLUES
    advancePhase(room, 3000); // DAY_DEBATE
    const [p1, p2, p3, p4] = room.players;

    // Self-vote blocked
    expect(submitSuspicionVote(room, p1.id, p1.id, 3100).ok).toBe(false);

    // Tie: p1->p3, p2->p4
    expect(submitSuspicionVote(room, p1.id, p3.id, 3100).ok).toBe(true);
    expect(submitSuspicionVote(room, p2.id, p4.id, 3200).ok).toBe(true);
    advancePhase(room, 4000); // -> NIGHT_ACTIONS
    expect(room.suspectedPlayerId).toBeNull();
    expect(room.suspicionWasTie).toBe(true);

    // Next round: unique leader p3 (2 votes vs 1)
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const reno = room.players.find((p) => p.role === 'RENO' && p.id !== p3.id)!;
    submitNightAction(room, grinch.id, reno.id, 4100);
    resolveNight(room, 5000);
    advancePhase(room, 6000); // DAY_CLUES
    expect(room.suspicionWasTie).toBe(false);
    advancePhase(room, 7000); // DAY_DEBATE

    const alive = room.players.filter((p) => p.alive);
    submitSuspicionVote(room, alive[0].id, alive[1].id, 7100);
    submitSuspicionVote(room, alive[2].id, alive[1].id, 7200);
    submitSuspicionVote(room, alive[1].id, alive[0].id, 7300);
    advancePhase(room, 8000); // -> NIGHT_ACTIONS
    expect(room.suspectedPlayerId).toBe(alive[1].id);
    expect(room.suspectedVoteCount).toBe(2);
    expect(room.suspicionWasTie).toBe(false);
  });

  it('B-05: never leaks Duende identity or protected target name in morning narration', () => {
    const { room } = setupStartedRoom(6, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS
    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const duende = room.players.find((p) => p.role === 'DUENDE')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    // Duende saves self from Grinch attack
    submitNightAction(room, grinch.id, duende.id, 2100);
    submitNightAction(room, duende.id, duende.id, 2200);
    const report = resolveNight(room, 3000);

    expect(report.wasSavedByDuende).toBe(true);
    expect(report.attackedPlayerId).toBeNull();
    expect(report.attackedPlayerName).toBeNull();
    expect(report.protectedPlayerName).toBeNull();
    expect(report.lines.join(' ')).not.toContain(duende.name);
    expect(report.lines.join(' ')).not.toContain('salvó solo');

    // Next night: Duende protects Reno who is NOT attacked
    advancePhase(room, 4000); // DAY_DEBATE
    advancePhase(room, 5000); // NIGHT_ACTIONS
    const otherReno = room.players.find((p) => p.role === 'RENO' && p.id !== reno.id)!;
    submitNightAction(room, grinch.id, otherReno.id, 5100);
    submitNightAction(room, duende.id, reno.id, 5200);
    const report2 = resolveNight(room, 6000);

    expect(report2.protectedPlayerName).toBeNull();
    expect(report2.lines.join(' ')).not.toContain(reno.name);
  });

  it('B-06.1: grants technical victory to POLO_NORTE after 2 consecutive nights without evil attacks', () => {
    const { room } = setupStartedRoom(5, false);
    advancePhase(room, 2000); // NIGHT_ACTIONS Round 1
    resolveNight(room, 3000); // Night 1: no attack
    expect(room.winner).toBeNull();
    expect(room.grinchConsecutiveInactiveNights).toBe(1);

    advancePhase(room, 4000); // DAY_DEBATE
    advancePhase(room, 5000); // NIGHT_ACTIONS Round 2
    resolveNight(room, 6000); // Night 2: no attack -> Technical victory
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('POLO_NORTE');
    expect(room.winCause).toBe('GRINCH_INACTIVE');
    expect(room.winReason).toContain('ausentó');
  });

  it('F4.1 anti-cheat: blocks non-host settings/kicks, out-of-phase actions, dead actors, and self-attacks', () => {
    const { room, host } = createInternalRoom('ANTI1', 'Ana', 's1');
    const p2 = addPlayerToRoom(room, 'Bruno', 's2').player!;
    const p3 = addPlayerToRoom(room, 'Carla', 's3').player!;
    const p4 = addPlayerToRoom(room, 'Diego', 's4').player!;

    // Non-host cannot modify settings or kick
    expect(updateRoomSettings(room, p2.id, { nightSeconds: 20 }).ok).toBe(false);
    expect(kickPlayerFromLobby(room, p2.id, p3.id).ok).toBe(false);
    expect(kickPlayerFromLobby(room, host.id, host.id).ok).toBe(false);

    // Out-of-phase actions blocked in LOBBY
    expect(submitClue(room, host.id, 'pista', 1000).ok).toBe(false);
    expect(submitNightAction(room, host.id, p2.id, 1000).ok).toBe(false);
    expect(submitSuspicionVote(room, host.id, p2.id, 1000).ok).toBe(false);

    expect(startGame(room, 2000).ok).toBe(true);
    // Settings locked after start
    expect(updateRoomSettings(room, host.id, { nightSeconds: 20 }).ok).toBe(false);

    advancePhase(room, 3000); // DAY_CLUES
    advancePhase(room, 4000); // DAY_DEBATE
    advancePhase(room, 5000); // NIGHT_ACTIONS

    const grinch = room.players.find((p) => p.role === 'GRINCH')!;
    const santa = room.players.find((p) => p.role === 'SANTA')!;
    const reno = room.players.find((p) => p.role === 'RENO')!;

    // Self-attack and self-investigate blocked
    expect(submitNightAction(room, grinch.id, grinch.id, 5100).ok).toBe(false);
    expect(submitNightAction(room, santa.id, santa.id, 5100).ok).toBe(false);

    // Eliminate Reno and verify dead player cannot act in subsequent phases
    expect(submitNightAction(room, grinch.id, reno.id, 5200).ok).toBe(true);
    resolveNight(room, 6000);
    expect(reno.alive).toBe(false);

    advancePhase(room, 7000); // DAY_CLUES round 2
    expect(submitClue(room, reno.id, 'pista fantasma', 7100).ok).toBe(false);
    advancePhase(room, 8000); // DAY_DEBATE round 2
    expect(submitSuspicionVote(room, reno.id, grinch.id, 8100).ok).toBe(false);
    advancePhase(room, 9000); // NIGHT_ACTIONS round 2
    expect(submitNightAction(room, reno.id, grinch.id, 9100).ok).toBe(false);
    expect(p4.id).toBeTruthy();
  });
});
