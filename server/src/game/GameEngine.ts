import crypto from 'crypto';
import {
  CLAY_BODY_COLORS,
  CLAY_SKIN_TONES,
  FACE_FEATURES,
  HAIR_COLORS,
  HAIR_STYLES,
  HEAD_ACCESSORIES,
  NECK_WEARS,
  SECRET_WORD_CATALOG
} from '../../../shared/catalog';
import {
  AvatarTraits,
  ChatMessage,
  ClueEntry,
  GamePhase,
  MorningReport,
  Role,
  RoomSettings,
  WinCause,
  WinnerTeam
} from '../../../shared/types';

export interface InternalPlayer {
  id: string;
  name: string;
  socketId: string | null;
  reconnectToken: string;
  isHost: boolean;
  alive: boolean;
  connected: boolean;
  chatColor: string;
  role: Role | null;
  avatar: AvatarTraits;
  readyForNextPhase: boolean;
  hasSubmittedClue: boolean;
  hasSubmittedNightAction: boolean;
  eliminatedRound: number | null;
  santaLastResult: { round: number; targetName: string; isGrinch: boolean } | null;
}

export interface NightSubmissions {
  grinchTargetId: string | null;
  elfoTargetId: string | null;
  duendeTargetId: string | null;
  santaTargetId: string | null;
}

export interface InternalRoom {
  code: string;
  createdAt: number;
  lastActivityAt: number;
  phase: GamePhase;
  round: number;
  phaseEndsAt: number | null;
  settings: RoomSettings;
  players: InternalPlayer[];
  secretCategory: string | null;
  secretWord: string | null;
  clues: ClueEntry[];
  suspicionVotes: Record<string, string>;
  suspectedPlayerId: string | null;
  suspectedPlayerName: string | null;
  suspectedVoteCount: number;
  suspicionWasTie: boolean;
  nightSubmissions: NightSubmissions;
  duendeLastSavedSelfRound: number | null;
  grinchGuessedWordRound: number | null;
  grinchConsecutiveInactiveNights: number;
  morningReport: MorningReport | null;
  capturedElfoIds: string[];
  winner: WinnerTeam;
  winReason: string | null;
  winCause: WinCause | null;
  chat: ChatMessage[];
}

export function isEvilRole(role: Role | null): boolean {
  return role === 'GRINCH' || role === 'ELFO_OSCURO';
}

export function canElfoOscuroAttackThisNight(room: InternalRoom): boolean {
  if (room.players.length >= 13) return true;
  if (room.players.length >= 9) return room.round > 0 && room.round % 2 === 0;
  return false;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  secretWordEnabled: true,
  customCategory: '',
  customWord: '',
  roleRevealSeconds: 40,
  cluesSeconds: 60,
  debateSeconds: 90,
  nightSeconds: 45,
  narrationSeconds: 30
};

export const CHAT_USER_COLORS = [
  '#f7c948', // gold
  '#3df2e6', // cyan
  '#4cd964', // grinch green
  '#ff6b7a', // coral
  '#69b8ff', // sky
  '#ffb074', // peach
  '#d29cff', // lavender
  '#b8f24d', // lime
  '#ff7eb6', // pink
  '#6fffe9', // mint
  '#fff07c', // lemon
  '#ff924c', // tangerine
  '#52d1ff', // aqua
  '#ff99c8', // rose
  '#fff1d0', // cream
  '#9ef01a', // chartreuse
  '#ff8fa3', // salmon
  '#80ed99', // spring green
  '#c77dff', // orchid
  '#ffd166'  // marigold
];

function pickDistinctChatColor(existingColors: string[]): string {
  const available = CHAT_USER_COLORS.filter((c) => !existingColors.includes(c));
  const pool = available.length > 0 ? available : CHAT_USER_COLORS;
  return pool[crypto.randomInt(0, pool.length)];
}

export function createRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

export function createToken(): string {
  return crypto.randomBytes(12).toString('hex');
}

function randomItem<T>(items: T[]): T {
  return items[crypto.randomInt(0, items.length)];
}

export function generateUniqueAvatar(existing: AvatarTraits[]): AvatarTraits {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const hair = randomItem(HAIR_STYLES);
    const hairColor = randomItem(HAIR_COLORS);
    const head = randomItem(HEAD_ACCESSORIES);
    const face = randomItem(FACE_FEATURES);
    const neck = randomItem(NECK_WEARS);
    const faceLabel = face.label;

    const duplicate = existing.some(
      (av) =>
        av.hairStyle === hair.key &&
        av.headAccessory === head.key &&
        av.faceFeature === face.key &&
        av.neckWear === neck.key
    );
    if (!duplicate || attempt === 39) {
      return {
        skinTone: randomItem(CLAY_SKIN_TONES),
        bodyColor: randomItem(CLAY_BODY_COLORS),
        hairStyle: hair.key,
        hairLabel: hair.label,
        hairColor: hairColor.key,
        hairColorLabel: hairColor.label,
        headAccessory: head.key,
        headLabel: head.label,
        faceFeature: face.key,
        faceLabel,
        neckWear: neck.key,
        neckLabel: neck.label
      };
    }
  }

  // Fallback unreachable
  const hc = HAIR_COLORS[0];
  return {
    skinTone: CLAY_SKIN_TONES[0],
    bodyColor: CLAY_BODY_COLORS[0],
    hairStyle: HAIR_STYLES[0].key,
    hairLabel: HAIR_STYLES[0].label,
    hairColor: hc.key,
    hairColorLabel: hc.label,
    headAccessory: HEAD_ACCESSORIES[1].key,
    headLabel: HEAD_ACCESSORIES[1].label,
    faceFeature: FACE_FEATURES[0].key,
    faceLabel: FACE_FEATURES[0].label,
    neckWear: NECK_WEARS[0].key,
    neckLabel: NECK_WEARS[0].label
  };
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInternalRoom(
  code: string,
  hostName: string,
  socketId: string | null,
  customSettings?: Partial<RoomSettings>
): { room: InternalRoom; host: InternalPlayer } {
  const now = Date.now();
  const host: InternalPlayer = {
    id: createToken(),
    name: hostName.trim().slice(0, 24) || 'Anfitrión',
    socketId,
    reconnectToken: createToken(),
    isHost: true,
    alive: true,
    connected: true,
    chatColor: pickDistinctChatColor([]),
    role: null,
    avatar: generateUniqueAvatar([]),
    readyForNextPhase: false,
    hasSubmittedClue: false,
    hasSubmittedNightAction: false,
    eliminatedRound: null,
    santaLastResult: null
  };

  const room: InternalRoom = {
    code,
    createdAt: now,
    lastActivityAt: now,
    phase: 'LOBBY',
    round: 0,
    phaseEndsAt: null,
    settings: { ...DEFAULT_ROOM_SETTINGS, ...(customSettings || {}) },
    players: [host],
    secretCategory: null,
    secretWord: null,
    clues: [],
    suspicionVotes: {},
    suspectedPlayerId: null,
    suspectedPlayerName: null,
    suspectedVoteCount: 0,
    suspicionWasTie: false,
    nightSubmissions: { grinchTargetId: null, elfoTargetId: null, duendeTargetId: null, santaTargetId: null },
    duendeLastSavedSelfRound: null,
    grinchGuessedWordRound: null,
    grinchConsecutiveInactiveNights: 0,
    morningReport: null,
    capturedElfoIds: [],
    winner: null,
    winReason: null,
    winCause: null,
    chat: [
      {
        id: createToken(),
        playerId: 'system',
        playerName: 'Polo Norte',
        text: 'Sala creada. Comparte el código para que el equipo se una.',
        timestamp: now,
        isSystem: true
      }
    ]
  };

  return { room, host };
}

export function addPlayerToRoom(
  room: InternalRoom,
  name: string,
  socketId: string | null
): { player?: InternalPlayer; error?: string } {
  if (room.phase !== 'LOBBY') {
    return { error: 'La partida ya comenzó. Espera a que termine o crea otra sala.' };
  }
  if (room.players.length >= 20) {
    return { error: 'La sala alcanzó el límite máximo de 20 participantes.' };
  }
  const cleanName = name.trim().slice(0, 24);
  if (!cleanName) {
    return { error: 'Ingresa un nombre válido.' };
  }
  const existingByName = room.players.find(
    (p) => p.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existingByName) {
    if (!existingByName.connected) {
      // Allow reclaiming an offline player slot in LOBBY (e.g., switched browser/device)
      existingByName.connected = true;
      existingByName.socketId = socketId;
      existingByName.reconnectToken = createToken();
      room.lastActivityAt = Date.now();
      return { player: existingByName };
    }
    return { error: 'Ese nombre ya está en uso en esta sala.' };
  }

  const player: InternalPlayer = {
    id: createToken(),
    name: cleanName,
    socketId,
    reconnectToken: createToken(),
    isHost: false,
    alive: true,
    connected: true,
    chatColor: pickDistinctChatColor(room.players.map((p) => p.chatColor)),
    role: null,
    avatar: generateUniqueAvatar(room.players.map((p) => p.avatar)),
    readyForNextPhase: false,
    hasSubmittedClue: false,
    hasSubmittedNightAction: false,
    eliminatedRound: null,
    santaLastResult: null
  };

  room.players.push(player);
  room.lastActivityAt = Date.now();
  return { player };
}

export function updateRoomSettings(
  room: InternalRoom,
  playerId: string,
  patch: Partial<RoomSettings>
): { ok: boolean; error?: string } {
  const actor = room.players.find((p) => p.id === playerId);
  if (!actor || !actor.isHost) {
    return { ok: false, error: 'Solo el anfitrión puede cambiar la configuración.' };
  }
  if (room.phase !== 'LOBBY') {
    return { ok: false, error: 'Solo puedes configurar la sala antes de iniciar.' };
  }

  const clamp = (val: unknown, fallback: number, min: number, max: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };

  room.settings = {
    secretWordEnabled:
      typeof patch.secretWordEnabled === 'boolean'
        ? patch.secretWordEnabled
        : room.settings.secretWordEnabled,
    customCategory:
      typeof patch.customCategory === 'string'
        ? patch.customCategory.trim().slice(0, 40)
        : room.settings.customCategory,
    customWord:
      typeof patch.customWord === 'string'
        ? patch.customWord.trim().slice(0, 40)
        : room.settings.customWord,
    roleRevealSeconds: clamp(patch.roleRevealSeconds, room.settings.roleRevealSeconds, 10, 60),
    cluesSeconds: clamp(patch.cluesSeconds, room.settings.cluesSeconds, 15, 120),
    debateSeconds: clamp(patch.debateSeconds, room.settings.debateSeconds, 20, 240),
    nightSeconds: clamp(patch.nightSeconds, room.settings.nightSeconds, 15, 120),
    narrationSeconds: clamp(patch.narrationSeconds, room.settings.narrationSeconds, 10, 90)
  };
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function kickPlayerFromLobby(
  room: InternalRoom,
  actorId: string,
  targetId: string
): { ok: boolean; kickedSocketId?: string | null; error?: string } {
  if (room.phase !== 'LOBBY') {
    return { ok: false, error: 'Solo puedes expulsar participantes en la sala de espera.' };
  }
  const actor = room.players.find((p) => p.id === actorId);
  if (!actor || !actor.isHost) {
    return { ok: false, error: 'Solo el anfitrión puede expulsar participantes.' };
  }
  if (actorId === targetId) {
    return { ok: false, error: 'No puedes expulsarte a ti mismo.' };
  }
  const idx = room.players.findIndex((p) => p.id === targetId);
  if (idx < 0) {
    return { ok: false, error: 'Participante no encontrado.' };
  }
  const [removed] = room.players.splice(idx, 1);
  room.lastActivityAt = Date.now();
  return { ok: true, kickedSocketId: removed.socketId };
}

export function leaveRoomInLobby(
  room: InternalRoom,
  playerId: string
): { ok: boolean; error?: string } {
  if (room.phase !== 'LOBBY') {
    return { ok: false, error: 'No puedes abandonar la sala una vez iniciada la partida.' };
  }
  const idx = room.players.findIndex((p) => p.id === playerId);
  if (idx < 0) {
    return { ok: false, error: 'Participante no encontrado.' };
  }
  const [removed] = room.players.splice(idx, 1);
  if (removed.isHost) {
    const nextHost = room.players.find((p) => p.connected) || room.players[0];
    if (nextHost) nextHost.isHost = true;
  }
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function transferHostIfNeeded(room: InternalRoom): boolean {
  const currentHost = room.players.find((p) => p.isHost);
  if (currentHost && currentHost.connected) return false;
  const nextHost = room.players.find((p) => p.connected && !p.isHost);
  if (!nextHost) return false;
  if (currentHost) currentHost.isHost = false;
  nextHost.isHost = true;
  room.lastActivityAt = Date.now();
  return true;
}

export function startGame(room: InternalRoom, now = Date.now()): { ok: boolean; error?: string } {
  if (room.players.length < 4) {
    return { ok: false, error: 'Se necesitan al menos 4 participantes (Grinch, Santa, Duende y 1 Reno).' };
  }
  if (room.settings.secretWordEnabled) {
    const hasCat = Boolean(room.settings.customCategory.trim());
    const hasWord = Boolean(room.settings.customWord.trim());
    if (hasCat !== hasWord) {
      return {
        ok: false,
        error: 'Completa categoría y palabra clave o deja ambos campos vacíos.'
      };
    }
  }

  const roles: Role[] = ['GRINCH', 'SANTA', 'DUENDE'];
  if (room.players.length >= 9) {
    roles.push('ELFO_OSCURO');
  }
  while (roles.length < room.players.length) {
    roles.push('RENO');
  }
  // Cryptographically shuffle both player order and roles so join order has zero influence
  const shuffledRoles = shuffle(roles);
  const shuffledPlayerIndices = shuffle(room.players.map((_, idx) => idx));

  const hostSetCustomWord = Boolean(
    room.settings.secretWordEnabled &&
      room.settings.customCategory.trim() &&
      room.settings.customWord.trim()
  );

  shuffledPlayerIndices.forEach((playerIdx, roleIdx) => {
    const p = room.players[playerIdx];
    p.role = shuffledRoles[roleIdx];
    p.alive = true;
    p.readyForNextPhase = false;
    p.hasSubmittedClue = false;
    p.hasSubmittedNightAction = false;
    p.eliminatedRound = null;
    p.santaLastResult = null;
  });

  // If the host provided a custom secret word, prevent the host from being assigned an evil role
  if (hostSetCustomWord) {
    const hostPlayer = room.players.find((p) => p.isHost);
    if (hostPlayer && isEvilRole(hostPlayer.role)) {
      const goodNonHosts = room.players.filter((p) => !p.isHost && !isEvilRole(p.role));
      const swapTarget = randomItem(goodNonHosts);
      const hostEvilRole = hostPlayer.role;
      hostPlayer.role = swapTarget.role;
      swapTarget.role = hostEvilRole;
    }
  }

  if (room.settings.secretWordEnabled) {
    if (room.settings.customCategory && room.settings.customWord) {
      room.secretCategory = room.settings.customCategory;
      room.secretWord = room.settings.customWord;
    } else {
      const pack = randomItem(SECRET_WORD_CATALOG);
      room.secretCategory = pack.category;
      room.secretWord = randomItem(pack.words);
    }
  } else {
    room.secretCategory = null;
    room.secretWord = null;
  }

  room.round = 1;
  room.clues = [];
  room.suspicionVotes = {};
  room.suspectedPlayerId = null;
  room.suspectedPlayerName = null;
  room.suspectedVoteCount = 0;
  room.suspicionWasTie = false;
  room.capturedElfoIds = [];
  room.morningReport = null;
  room.winner = null;
  room.winReason = null;
  room.winCause = null;
  room.duendeLastSavedSelfRound = null;
  room.grinchGuessedWordRound = null;
  room.grinchConsecutiveInactiveNights = 0;
  room.nightSubmissions = { grinchTargetId: null, elfoTargetId: null, duendeTargetId: null, santaTargetId: null };
  room.chat = [];

  enterPhase(room, 'ROLE_REVEAL', now);
  return { ok: true };
}

export function resetToLobby(room: InternalRoom): void {
  room.phase = 'LOBBY';
  room.round = 0;
  room.phaseEndsAt = null;
  room.secretCategory = null;
  room.secretWord = null;
  room.clues = [];
  room.suspicionVotes = {};
  room.suspectedPlayerId = null;
  room.suspectedPlayerName = null;
  room.suspectedVoteCount = 0;
  room.suspicionWasTie = false;
  room.morningReport = null;
  room.capturedElfoIds = [];
  room.winner = null;
  room.winReason = null;
  room.winCause = null;
  room.duendeLastSavedSelfRound = null;
  room.grinchGuessedWordRound = null;
  room.grinchConsecutiveInactiveNights = 0;
  room.nightSubmissions = { grinchTargetId: null, elfoTargetId: null, duendeTargetId: null, santaTargetId: null };
  room.chat = [];
  room.players.forEach((p) => {
    p.role = null;
    p.alive = true;
    p.readyForNextPhase = false;
    p.hasSubmittedClue = false;
    p.hasSubmittedNightAction = false;
    p.eliminatedRound = null;
    p.santaLastResult = null;
  });
  room.lastActivityAt = Date.now();
}

export function enterPhase(room: InternalRoom, nextPhase: GamePhase, now = Date.now()): void {
  room.phase = nextPhase;
  room.lastActivityAt = now;
  room.players.forEach((p) => {
    p.readyForNextPhase = false;
  });

  if (nextPhase === 'ROLE_REVEAL') {
    room.phaseEndsAt = now + room.settings.roleRevealSeconds * 1000;
  } else if (nextPhase === 'DAY_CLUES') {
    room.suspicionVotes = {};
    room.suspectedPlayerId = null;
    room.suspectedPlayerName = null;
    room.suspectedVoteCount = 0;
    room.suspicionWasTie = false;
    room.players.forEach((p) => {
      p.hasSubmittedClue = false;
    });
    room.phaseEndsAt = now + room.settings.cluesSeconds * 1000;
  } else if (nextPhase === 'DAY_DEBATE') {
    room.suspicionVotes = {};
    room.suspectedPlayerId = null;
    room.suspectedPlayerName = null;
    room.suspectedVoteCount = 0;
    room.suspicionWasTie = false;
    room.phaseEndsAt = now + room.settings.debateSeconds * 1000;
  } else if (nextPhase === 'NIGHT_ACTIONS') {
    room.nightSubmissions = { grinchTargetId: null, elfoTargetId: null, duendeTargetId: null, santaTargetId: null };
    room.players.forEach((p) => {
      p.hasSubmittedNightAction = false;
    });
    room.phaseEndsAt = now + room.settings.nightSeconds * 1000;
  } else if (nextPhase === 'MORNING_NARRATION') {
    room.phaseEndsAt = now + room.settings.narrationSeconds * 1000;
  } else {
    room.phaseEndsAt = null;
  }
}

export function evaluateEarlyAdvance(room: InternalRoom, now = Date.now()): boolean {
  if (room.phase === 'ROLE_REVEAL') {
    const active = room.players.filter((p) => p.connected);
    if (active.length > 0 && active.every((p) => p.readyForNextPhase)) {
      advancePhase(room, now);
      return true;
    }
    return false;
  }

  if (room.phase === 'DAY_CLUES') {
    const active = room.players.filter((p) => p.alive && p.connected);
    if (active.length > 0 && active.every((p) => p.hasSubmittedClue)) {
      advancePhase(room, now);
      return true;
    }
    return false;
  }

  if (room.phase === 'DAY_DEBATE' || room.phase === 'MORNING_NARRATION') {
    const active = room.players.filter((p) => p.alive && p.connected);
    if (active.length > 0 && active.every((p) => p.readyForNextPhase)) {
      advancePhase(room, now);
      return true;
    }
    return false;
  }

  if (room.phase === 'NIGHT_ACTIONS') {
    // Advance as soon as every alive & connected player with an active night action has acted
    const elfoActive = canElfoOscuroAttackThisNight(room);
    const actors = room.players.filter(
      (p) =>
        p.alive &&
        p.connected &&
        (p.role === 'GRINCH' ||
          p.role === 'SANTA' ||
          p.role === 'DUENDE' ||
          (p.role === 'ELFO_OSCURO' && elfoActive))
    );
    if (actors.length > 0 && actors.every((p) => p.hasSubmittedNightAction)) {
      advancePhase(room, now);
      return true;
    }
    return false;
  }

  return false;
}

export function submitReady(room: InternalRoom, playerId: string, now = Date.now()): boolean {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return false;
  if (room.phase !== 'ROLE_REVEAL' && room.phase !== 'DAY_DEBATE' && room.phase !== 'MORNING_NARRATION') {
    return false;
  }
  if (!player.alive && room.phase !== 'ROLE_REVEAL') return false;

  player.readyForNextPhase = true;
  room.lastActivityAt = now;

  return evaluateEarlyAdvance(room, now);
}

export function submitClue(
  room: InternalRoom,
  playerId: string,
  text: string,
  now = Date.now()
): { ok: boolean; advanced?: boolean; error?: string } {
  if (room.phase !== 'DAY_CLUES') {
    return { ok: false, error: 'No estamos en la fase de pistas.' };
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player || !player.alive) {
    return { ok: false, error: 'Solo los participantes activos pueden enviar pistas.' };
  }
  const clean = text.trim().slice(0, 110);
  if (!clean) {
    return { ok: false, error: 'Escribe una pista breve antes de enviar.' };
  }
  if (
    room.settings.secretWordEnabled &&
    room.secretWord &&
    !isEvilRole(player.role) &&
    matchesSecretWord(clean, room.secretWord, true)
  ) {
    return {
      ok: false,
      error: 'Tu pista contiene la palabra clave. Escribe una pista indirecta.'
    };
  }

  const existingIdx = room.clues.findIndex((c) => c.playerId === player.id && c.round === room.round);
  const entry: ClueEntry = {
    playerId: player.id,
    playerName: player.name,
    text: clean,
    round: room.round
  };
  if (existingIdx >= 0) {
    room.clues[existingIdx] = entry;
  } else {
    room.clues.push(entry);
  }
  player.hasSubmittedClue = true;
  room.lastActivityAt = now;

  const advanced = evaluateEarlyAdvance(room, now);
  return { ok: true, advanced };
}

export function normalizeSecretWord(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSecretWord(
  input: string,
  secretWord: string,
  allowInSentence = false
): boolean {
  const normInput = normalizeSecretWord(input);
  const normSecret = normalizeSecretWord(secretWord);
  if (!normInput || !normSecret) return false;
  if (normInput === normSecret) return true;

  const compactInput = normInput.replace(/\s+/g, '');
  const compactSecret = normSecret.replace(/\s+/g, '');
  if (compactInput === compactSecret) return true;

  if (allowInSentence) {
    const escaped = normSecret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordBoundaryRegex = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`);
    if (wordBoundaryRegex.test(normInput)) return true;

    const escapedCompact = compactSecret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const compactBoundaryRegex = new RegExp(`(?:^|\\s)${escapedCompact}(?:$|\\s)`);
    if (compactBoundaryRegex.test(normInput)) return true;
  }

  return false;
}

export function submitSuspicionVote(
  room: InternalRoom,
  playerId: string,
  targetId: string | null,
  now = Date.now()
): { ok: boolean; error?: string } {
  if (room.phase !== 'DAY_DEBATE') {
    return { ok: false, error: 'Solo puedes votar sospechas durante el debate.' };
  }
  const actor = room.players.find((p) => p.id === playerId);
  if (!actor || !actor.alive) {
    return { ok: false, error: 'Solo los participantes activos pueden votar sospechas.' };
  }
  if (targetId === null) {
    delete room.suspicionVotes[actor.id];
    room.lastActivityAt = now;
    return { ok: true };
  }
  const target = room.players.find((p) => p.id === targetId && p.alive);
  if (!target) {
    return { ok: false, error: 'Selecciona un participante activo válido.' };
  }
  if (target.id === actor.id) {
    return { ok: false, error: 'No puedes marcarte a ti mismo como sospechoso.' };
  }
  room.suspicionVotes[actor.id] = target.id;
  room.lastActivityAt = now;
  return { ok: true };
}

export function resolveSuspicionVotes(room: InternalRoom): void {
  const counts = new Map<string, number>();
  for (const [voterId, targetId] of Object.entries(room.suspicionVotes)) {
    const voter = room.players.find((p) => p.id === voterId && p.alive);
    const target = room.players.find((p) => p.id === targetId && p.alive);
    if (!voter || !target) continue;
    counts.set(target.id, (counts.get(target.id) || 0) + 1);
  }

  let maxVotes = 0;
  let leaders: string[] = [];
  for (const [targetId, count] of counts.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [targetId];
    } else if (count === maxVotes) {
      leaders.push(targetId);
    }
  }

  if (maxVotes === 0) {
    room.suspectedPlayerId = null;
    room.suspectedPlayerName = null;
    room.suspectedVoteCount = 0;
    room.suspicionWasTie = false;
  } else if (leaders.length > 1) {
    room.suspectedPlayerId = null;
    room.suspectedPlayerName = null;
    room.suspectedVoteCount = 0;
    room.suspicionWasTie = true;
  } else {
    const suspected = room.players.find((p) => p.id === leaders[0]) || null;
    room.suspectedPlayerId = suspected ? suspected.id : null;
    room.suspectedPlayerName = suspected ? suspected.name : null;
    room.suspectedVoteCount = suspected ? maxVotes : 0;
    room.suspicionWasTie = false;
  }
}

export function submitGrinchWordGuess(
  room: InternalRoom,
  playerId: string,
  guess: string,
  now = Date.now()
): { ok: boolean; won?: boolean; error?: string } {
  if (!room.settings.secretWordEnabled || !room.secretWord) {
    return { ok: false, error: 'La palabra secreta no está activa.' };
  }
  if (room.phase !== 'DAY_DEBATE' && room.phase !== 'NIGHT_ACTIONS') {
    return { ok: false, error: 'Solo puedes adivinar durante el debate o la noche.' };
  }
  const actor = room.players.find((p) => p.id === playerId);
  if (!actor || !actor.alive || actor.role !== 'GRINCH') {
    return { ok: false, error: 'Solo el Grinch activo puede adivinar.' };
  }

  const clean = guess.trim().slice(0, 60);
  if (!clean) {
    return { ok: false, error: 'Escribe la palabra.' };
  }

  room.grinchGuessedWordRound = room.round;
  room.lastActivityAt = now;

  if (matchesSecretWord(clean, room.secretWord, false)) {
    room.winner = 'GRINCH';
    room.winCause = 'GRINCH_GUESSED_WORD';
    room.winReason = `El Grinch adivinó la palabra secreta: "${room.secretWord}".`;
    enterPhase(room, 'GAME_OVER', now);
    return { ok: true, won: true };
  }

  // Wrong guess: the Grinch loses immediately
  room.winner = 'POLO_NORTE';
  room.winCause = 'GRINCH_WRONG_GUESS';
  room.winReason = `El Grinch falló la palabra secreta (era "${room.secretWord}").`;
  enterPhase(room, 'GAME_OVER', now);
  return { ok: true, won: false };
}

export function submitNightAction(
  room: InternalRoom,
  playerId: string,
  targetId: string | null,
  now = Date.now()
): { ok: boolean; advanced?: boolean; error?: string } {
  if (room.phase !== 'NIGHT_ACTIONS') {
    return { ok: false, error: 'No estamos en la fase nocturna.' };
  }
  const actor = room.players.find((p) => p.id === playerId);
  if (!actor || !actor.alive) {
    return { ok: false, error: 'Solo los participantes activos actúan en la noche.' };
  }

  if (actor.role === 'RENO' || (actor.role === 'ELFO_OSCURO' && !canElfoOscuroAttackThisNight(room))) {
    actor.hasSubmittedNightAction = true;
    room.lastActivityAt = now;
    return checkNightCompletion(room, now);
  }

  const target = room.players.find((p) => p.id === targetId && p.alive);
  if (!target) {
    return { ok: false, error: 'Selecciona un participante activo válido.' };
  }

  if (actor.role === 'GRINCH') {
    if (target.id === actor.id) {
      return { ok: false, error: 'El Grinch no puede atacarse a sí mismo.' };
    }
    if (target.role === 'ELFO_OSCURO') {
      return { ok: false, error: 'No puedes atacar a tu secuaz el Elfo Oscuro.' };
    }
    room.nightSubmissions.grinchTargetId = target.id;
    actor.hasSubmittedNightAction = true;
  } else if (actor.role === 'ELFO_OSCURO') {
    if (target.id === actor.id) {
      return { ok: false, error: 'El Elfo Oscuro no puede atacarse a sí mismo.' };
    }
    if (target.role === 'GRINCH') {
      return { ok: false, error: 'No puedes atacar a tu líder el Grinch.' };
    }
    room.nightSubmissions.elfoTargetId = target.id;
    actor.hasSubmittedNightAction = true;
  } else if (actor.role === 'SANTA') {
    if (target.id === actor.id) {
      return { ok: false, error: 'Santa no necesita investigarse a sí mismo.' };
    }
    room.nightSubmissions.santaTargetId = target.id;
    actor.hasSubmittedNightAction = true;
  } else if (actor.role === 'DUENDE') {
    if (target.id === actor.id && room.duendeLastSavedSelfRound === room.round - 1) {
      return { ok: false, error: 'No puedes salvarte a ti mismo dos rondas seguidas.' };
    }
    room.nightSubmissions.duendeTargetId = target.id;
    actor.hasSubmittedNightAction = true;
  }

  room.lastActivityAt = now;
  return checkNightCompletion(room, now);
}

function checkNightCompletion(room: InternalRoom, now: number): { ok: boolean; advanced: boolean } {
  const advanced = evaluateEarlyAdvance(room, now);
  return { ok: true, advanced };
}

export function resolveNight(room: InternalRoom, now = Date.now()): MorningReport {
  const grinch = room.players.find((p) => p.role === 'GRINCH' && p.alive);
  const elfo = room.players.find((p) => p.role === 'ELFO_OSCURO' && p.alive);
  const elfoActive = Boolean(elfo && canElfoOscuroAttackThisNight(room));
  const duende = room.players.find((p) => p.role === 'DUENDE' && p.alive);
  const santa = room.players.find((p) => p.role === 'SANTA' && p.alive);

  const grinchTarget =
    grinch && room.nightSubmissions.grinchTargetId
      ? room.players.find((p) => p.id === room.nightSubmissions.grinchTargetId && p.alive) || null
      : null;
  const elfoTarget =
    elfoActive && room.nightSubmissions.elfoTargetId
      ? room.players.find((p) => p.id === room.nightSubmissions.elfoTargetId && p.alive) || null
      : null;
  const duendeTarget =
    duende && room.nightSubmissions.duendeTargetId
      ? room.players.find((p) => p.id === room.nightSubmissions.duendeTargetId && p.alive) || null
      : null;
  const santaTarget =
    santa && room.nightSubmissions.santaTargetId
      ? room.players.find((p) => p.id === room.nightSubmissions.santaTargetId && p.alive) || null
      : null;

  let skippedRolesCount = 0;
  if (grinch && !grinchTarget) skippedRolesCount += 1;
  if (elfoActive && !elfoTarget) skippedRolesCount += 1;
  if (duende && !duendeTarget) skippedRolesCount += 1;
  if (santa && !santaTarget) skippedRolesCount += 1;

  if (duende && duendeTarget && duendeTarget.id === duende.id) {
    room.duendeLastSavedSelfRound = room.round;
  }

  // Unique attack targets from Grinch and (if active) Elfo Oscuro
  const attackTargets: InternalPlayer[] = [];
  if (grinchTarget) attackTargets.push(grinchTarget);
  if (elfoTarget && !attackTargets.some((t) => t.id === elfoTarget.id)) {
    attackTargets.push(elfoTarget);
  }

  const lines: string[] = [];
  const eliminatedPlayerIds: string[] = [];
  const eliminatedPlayerNames: string[] = [];
  let grinchKilledSanta = false;
  let santaFoundGrinch = false;
  let capturedElfoId: string | null = null;
  let capturedElfoName: string | null = null;
  let foundGrinchName: string | null = null;

  let attackOutcome: MorningReport['attackOutcome'] = 'NO_ATTACK';
  let duendeOutcome: MorningReport['duendeOutcome'] = duende
    ? duendeTarget
      ? 'PROTECTED_OTHER'
      : 'IDLE'
    : 'ABSENT';
  let santaOutcome: MorningReport['santaOutcome'] = santa
    ? santaTarget
      ? 'MISS'
      : 'IDLE'
    : 'ABSENT';

  // 1. Consecutive evil inactivity check (B-06.1)
  let inactiveWin = false;
  if (attackTargets.length === 0) {
    room.grinchConsecutiveInactiveNights += 1;
    if (room.grinchConsecutiveInactiveNights >= 2) {
      inactiveWin = true;
      room.winner = 'POLO_NORTE';
      room.winCause = 'GRINCH_INACTIVE';
      room.winReason = 'El Grinch se ausentó demasiado tiempo y la aldea quedó fuera de peligro.';
      lines.push(room.winReason);
    }
  } else {
    room.grinchConsecutiveInactiveNights = 0;
  }

  const wasSavedByDuende = Boolean(
    !inactiveWin && duendeTarget && attackTargets.some((t) => t.id === duendeTarget.id)
  );

  // 2. Attack resolution vs Duende protection (B-05: zero-leak narration)
  if (!inactiveWin) {
    if (attackTargets.length === 0) {
      lines.push('Noche tranquila. El Grinch no atacó.');
    } else {
      for (const target of attackTargets) {
        if (duendeTarget && target.id === duendeTarget.id) {
          continue;
        }
        target.alive = false;
        target.eliminatedRound = room.round;
        eliminatedPlayerIds.push(target.id);
        eliminatedPlayerNames.push(target.name);
        if (target.role === 'SANTA') {
          grinchKilledSanta = true;
        }
      }

      if (eliminatedPlayerIds.length === 0 && wasSavedByDuende) {
        attackOutcome = 'SAVED';
        duendeOutcome = 'SAVED';
        lines.push('Hubo un ataque esta noche, pero el Duende lo bloqueó. Nadie quedó fuera.');
      } else if (eliminatedPlayerIds.length === 1) {
        attackOutcome = 'HIT';
        lines.push(`El Grinch atacó a ${eliminatedPlayerNames[0]}. Queda fuera.`);
        if (wasSavedByDuende) {
          duendeOutcome = 'SAVED';
          lines.push('El Duende bloqueó un segundo ataque esta noche.');
        }
      } else if (eliminatedPlayerIds.length >= 2) {
        attackOutcome = 'HIT';
        lines.push(`Ataque doble en la plaza. ${eliminatedPlayerNames.join(' y ')} quedan fuera.`);
      }
    }

    // Duende narration when no attack was blocked (never leak protected target name)
    if (!wasSavedByDuende) {
      if (duendeOutcome === 'PROTECTED_OTHER') {
        lines.push('El Duende vigiló la plaza en silencio.');
      } else if (duendeOutcome === 'IDLE') {
        lines.push('El Duende no protegió a nadie.');
      }
    }

    // 3. Santa death check & investigation
    if (grinchKilledSanta) {
      santaOutcome = 'ABSENT';
      lines.push('¡El Grinch eliminó a Santa!');
      room.winner = 'GRINCH';
      room.winCause = 'GRINCH_KILLED_SANTA';
      room.winReason = 'El Grinch eliminó a Santa.';
    } else if (santa && santaTarget) {
      if (santaTarget.role === 'GRINCH') {
        santaFoundGrinch = true;
        santaOutcome = 'FOUND';
        foundGrinchName = santaTarget.name;
        if (wasSavedByDuende && attackTargets.some((t) => t.id === santa.id)) {
          lines.push(
            `El Grinch atacó a Santa. El Duende lo salvó y Santa atrapó al Grinch: ${santaTarget.name}.`
          );
          room.winReason = `El Duende salvó a Santa y Santa atrapó al Grinch (${santaTarget.name}).`;
        } else {
          lines.push(`Santa atrapó al Grinch: ${santaTarget.name}.`);
          room.winReason = `Santa atrapó al Grinch (${santaTarget.name}).`;
        }
        room.winner = 'POLO_NORTE';
        room.winCause = 'SANTA_FOUND_GRINCH';
      } else if (santaTarget.role === 'ELFO_OSCURO') {
        santaOutcome = 'CAPTURED_ELFO';
        santaTarget.alive = false;
        santaTarget.eliminatedRound = room.round;
        capturedElfoId = santaTarget.id;
        capturedElfoName = santaTarget.name;
        lines.push(
          `Santa descubrió y capturó al Elfo Oscuro: ${santaTarget.name}. El Grinch sigue libre.`
        );
      } else {
        santaOutcome = 'MISS';
        lines.push('Santa investigó y no encontró al Grinch.');
      }
    } else if (santa) {
      lines.push('Santa no investigó a nadie.');
    }

    // 4. Final majority / 1 vs 1 Grinch victory if not already decided
    const evilAlive = room.players.filter((p) => p.alive && isEvilRole(p.role)).length;
    const goodAlive = room.players.filter((p) => p.alive && !isEvilRole(p.role)).length;
    if (!room.winner && evilAlive > 0 && evilAlive >= goodAlive) {
      room.winner = 'GRINCH';
      room.winCause = 'ONE_VS_ONE';
      room.winReason =
        evilAlive === 1
          ? 'Quedan solo dos jugadores.'
          : 'El Grinch y su secuaz igualaron a la aldea.';
      lines.push(room.winReason);
    }
  }

  const primaryEliminatedId = eliminatedPlayerIds[0] || null;
  const primaryEliminatedName = eliminatedPlayerNames[0] || null;

  const report: MorningReport = {
    round: room.round,
    lines,
    eliminatedPlayerId: primaryEliminatedId,
    eliminatedPlayerName: primaryEliminatedName,
    eliminatedPlayerIds,
    eliminatedPlayerNames,
    wasSavedByDuende,
    santaFoundGrinch,
    capturedElfoId,
    capturedElfoName,
    grinchKilledSanta,
    skippedRolesCount,
    attackOutcome,
    duendeOutcome,
    santaOutcome,
    // B-05: Only expose attacked player identity when they were actually eliminated
    attackedPlayerId: primaryEliminatedId,
    attackedPlayerName: primaryEliminatedName,
    protectedPlayerName: null,
    foundGrinchName
  };

  room.morningReport = report;
  if (report.capturedElfoId) room.capturedElfoIds.push(report.capturedElfoId);

  if (room.winner) {
    enterPhase(room, 'GAME_OVER', now);
  } else {
    enterPhase(room, 'MORNING_NARRATION', now);
  }

  return report;
}

export function advancePhase(room: InternalRoom, now = Date.now()): void {
  switch (room.phase) {
    case 'ROLE_REVEAL':
      if (room.settings.secretWordEnabled) {
        enterPhase(room, 'DAY_CLUES', now);
      } else {
        enterPhase(room, 'NIGHT_ACTIONS', now);
      }
      break;
    case 'DAY_CLUES':
      enterPhase(room, 'DAY_DEBATE', now);
      break;
    case 'DAY_DEBATE':
      resolveSuspicionVotes(room);
      enterPhase(room, 'NIGHT_ACTIONS', now);
      break;
    case 'NIGHT_ACTIONS':
      resolveNight(room, now);
      break;
    case 'MORNING_NARRATION':
      room.round += 1;
      if (room.settings.secretWordEnabled) {
        enterPhase(room, 'DAY_CLUES', now);
      } else {
        enterPhase(room, 'DAY_DEBATE', now);
      }
      break;
    default:
      break;
  }
}

export function addChatMessage(
  room: InternalRoom,
  playerId: string,
  text: string,
  now = Date.now()
): { ok: boolean; message?: ChatMessage; error?: string } {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, error: 'Participante no encontrado.' };
  const clean = text.trim().slice(0, 180);
  if (!clean) return { ok: false, error: 'Escribe un mensaje antes de enviar.' };

  const isSpectatorOnly = !player.alive && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER';

  const message: ChatMessage = {
    id: createToken(),
    playerId: player.id,
    playerName: player.name,
    playerColor: player.chatColor,
    text: clean,
    timestamp: now,
    isSpectatorOnly
  };
  room.chat = [...room.chat.slice(-79), message];
  room.lastActivityAt = now;
  return { ok: true, message };
}
