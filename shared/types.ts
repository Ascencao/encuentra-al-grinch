export type Role = 'GRINCH' | 'ELFO_OSCURO' | 'SANTA' | 'DUENDE' | 'RENO';

export type TimerPresetKey = 'fast' | 'standard' | 'relaxed' | 'custom';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'DAY_CLUES'
  | 'DAY_DEBATE'
  | 'NIGHT_ACTIONS'
  | 'MORNING_NARRATION'
  | 'GAME_OVER';

export type WinnerTeam = 'GRINCH' | 'POLO_NORTE' | null;

export type HairStyleKey = 'p1_bob' | 'p2_despeinado' | 'p3_afro';
export type HairColorKey = 'rojizo' | 'castano_oscuro' | 'rubio' | 'blanco';

export interface AvatarTraits {
  skinTone: string;
  bodyColor: string;
  hairStyle: HairStyleKey;
  hairLabel: string;
  hairColor: HairColorKey;
  hairColorLabel: string;
  headAccessory:
    | 'ninguno'
    | 'gorro_rojo'
    | 'gorro_verde'
    | 'orejeras_azules'
    | 'gorro_amarillo'
    | 'corona_muerdago'
    | 'diadema_reno'
    | 'aureola_luces'
    | 'sombrero_copa';
  headLabel: string;
  faceFeature:
    | 'lentes_negros'
    | 'nariz_roja'
    | 'mejillas_rosadas'
    | 'gafas_esqui'
    | 'gafas_sol';
  faceLabel: string;
  neckWear:
    | 'bufanda_rayas'
    | 'sueter_azul'
    | 'sueter_verde'
    | 'sueter_amarillo'
    | 'parka_piel'
    | 'cardigan_camisa'
    | 'chaleco_puffer'
    | 'overol_invernal';
  neckLabel: string;
}

export interface RoomSettings {
  secretWordEnabled: boolean;
  customCategory: string;
  customWord: string;
  roleRevealSeconds: number;
  cluesSeconds: number;
  debateSeconds: number;
  nightSeconds: number;
  narrationSeconds: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  isHost: boolean;
  alive: boolean;
  connected: boolean;
  chatColor: string;
  avatar: AvatarTraits;
  hasSubmittedClue: boolean;
  hasSubmittedNightAction: boolean;
  readyForNextPhase: boolean;
  eliminatedRound: number | null;
  /** Only revealed when game ends or when eliminated if configured */
  revealedRole?: Role;
}

export interface ClueEntry {
  playerId: string;
  playerName: string;
  text: string;
  round: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  playerColor?: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isSpectatorOnly?: boolean;
}

export type AttackOutcome = 'NO_ATTACK' | 'HIT' | 'SAVED' | 'SAVED_SELF';
export type DuendeOutcome = 'SAVED' | 'SAVED_SELF' | 'PROTECTED_OTHER' | 'IDLE' | 'ABSENT';
export type SantaOutcome = 'FOUND' | 'CAPTURED_ELFO' | 'MISS' | 'IDLE' | 'ABSENT';
export type WinCause =
  | 'SANTA_FOUND_GRINCH'
  | 'GRINCH_KILLED_SANTA'
  | 'ONE_VS_ONE'
  | 'GRINCH_GUESSED_WORD'
  | 'GRINCH_WRONG_GUESS'
  | 'GRINCH_INACTIVE';

export interface MorningReport {
  round: number;
  lines: string[];
  eliminatedPlayerId: string | null;
  eliminatedPlayerName: string | null;
  eliminatedPlayerIds: string[];
  eliminatedPlayerNames: string[];
  wasSavedByDuende: boolean;
  santaFoundGrinch: boolean;
  capturedElfoId: string | null;
  capturedElfoName: string | null;
  grinchKilledSanta: boolean;
  skippedRolesCount: number;
  attackOutcome: AttackOutcome;
  duendeOutcome: DuendeOutcome;
  santaOutcome: SantaOutcome;
  attackedPlayerId: string | null;
  attackedPlayerName: string | null;
  protectedPlayerName: string | null;
  foundGrinchName: string | null;
}

export interface SuspicionVoteSummary {
  votesByPlayerId: Record<string, string>;
  suspectedPlayerId: string | null;
  suspectedPlayerName: string | null;
  suspectedVoteCount: number;
  wasTie: boolean;
}

export interface PrivatePlayerInfo {
  playerId: string;
  role: Role | null;
  secretCategory: string | null;
  secretWord: string | null; // null for Grinch and Elfo Oscuro
  allyPlayerId: string | null;
  allyName: string | null;
  allyRole: Role | null;
  elfoCanAttackThisNight: boolean;
  canDuendeSaveSelf: boolean;
  submittedNightTargetId: string | null;
  grinchCanGuessWord: boolean;
  grinchLastGuessFailedRound: number | null;
  santaLastResult: {
    round: number;
    targetName: string;
    isGrinch: boolean;
  } | null;
}

export interface SanitizedRoomState {
  code: string;
  phase: GamePhase;
  round: number;
  phaseEndsAt: number | null;
  serverNow: number;
  settings: RoomSettings;
  players: PublicPlayer[];
  clues: ClueEntry[];
  suspicion: SuspicionVoteSummary;
  morningReport: MorningReport | null;
  history: MorningReport[];
  winner: WinnerTeam;
  winReason: string | null;
  winCause: WinCause | null;
  chat: ChatMessage[];
  me: PrivatePlayerInfo;
}

export interface JoinRoomPayload {
  code: string;
  name: string;
}

export interface CreateRoomPayload {
  name: string;
  settings?: Partial<RoomSettings>;
}

export interface ReconnectPayload {
  code: string;
  playerId: string;
  reconnectToken: string;
}

export interface RoomSessionReceipt {
  code: string;
  playerId: string;
  reconnectToken: string;
}
