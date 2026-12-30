import { PrivatePlayerInfo, PublicPlayer, SanitizedRoomState } from '../../../shared/types';
import {
  canElfoOscuroAttackThisNight,
  InternalPlayer,
  InternalRoom,
  isEvilRole
} from './GameEngine';

export function sanitizeStateForPlayer(room: InternalRoom, viewerId: string): SanitizedRoomState {
  const viewer = room.players.find((p) => p.id === viewerId);
  const revealAllRoles = room.phase === 'GAME_OVER';
  const capturedElfoIds = new Set(
    room.history.map((h) => h.capturedElfoId).filter((id): id is string => Boolean(id))
  );

  const players: PublicPlayer[] = room.players.map((p: InternalPlayer) => {
    const base: PublicPlayer = {
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      alive: p.alive,
      connected: p.connected,
      chatColor: p.chatColor,
      avatar: p.avatar,
      hasSubmittedClue: p.hasSubmittedClue,
      hasSubmittedNightAction: p.hasSubmittedNightAction,
      readyForNextPhase: p.readyForNextPhase,
      eliminatedRound: p.eliminatedRound
    };
    if ((revealAllRoles || capturedElfoIds.has(p.id)) && p.role) {
      base.revealedRole = p.role;
    }
    return base;
  });

  const meRole = viewer?.role ?? null;
  let submittedNightTargetId: string | null = null;
  if (viewer && room.phase === 'NIGHT_ACTIONS') {
    if (meRole === 'GRINCH') submittedNightTargetId = room.nightSubmissions.grinchTargetId;
    if (meRole === 'ELFO_OSCURO') submittedNightTargetId = room.nightSubmissions.elfoTargetId;
    if (meRole === 'DUENDE') submittedNightTargetId = room.nightSubmissions.duendeTargetId;
    if (meRole === 'SANTA') submittedNightTargetId = room.nightSubmissions.santaTargetId;
  }

  let ally: InternalPlayer | null = null;
  if (meRole === 'GRINCH') {
    ally = room.players.find((p) => p.role === 'ELFO_OSCURO') || null;
  } else if (meRole === 'ELFO_OSCURO') {
    ally = room.players.find((p) => p.role === 'GRINCH') || null;
  }

  const me: PrivatePlayerInfo = {
    playerId: viewerId,
    role: meRole,
    secretCategory:
      room.settings.secretWordEnabled && isEvilRole(meRole) ? room.secretCategory : null,
    secretWord:
      room.settings.secretWordEnabled && meRole && !isEvilRole(meRole) ? room.secretWord : null,
    allyPlayerId: ally ? ally.id : null,
    allyName: ally ? ally.name : null,
    allyRole: ally ? ally.role : null,
    elfoCanAttackThisNight:
      meRole === 'ELFO_OSCURO' && Boolean(viewer?.alive) && canElfoOscuroAttackThisNight(room),
    canDuendeSaveSelf:
      meRole === 'DUENDE' ? room.duendeLastSavedSelfRound !== room.round - 1 : false,
    submittedNightTargetId,
    grinchCanGuessWord:
      meRole === 'GRINCH' &&
      Boolean(viewer?.alive) &&
      room.settings.secretWordEnabled &&
      Boolean(room.secretWord) &&
      (room.phase === 'DAY_DEBATE' || room.phase === 'NIGHT_ACTIONS'),
    grinchLastGuessFailedRound: null,
    santaLastResult: null
  };

  // Show clues of current round only after DAY_CLUES ends (so nobody copies during typing),
  // plus all clues from previous rounds and own clue during DAY_CLUES.
  const visibleClues = room.clues.filter((c) => {
    if (c.round < room.round) return true;
    if (room.phase === 'DAY_CLUES') return c.playerId === viewerId;
    return true;
  });

  // Spectators (eliminated players) can chat privately with other eliminated players.
  // Alive players NEVER receive spectator-only messages until GAME_OVER.
  const canSeeSpectatorChat = !viewer?.alive || room.phase === 'GAME_OVER';
  const visibleChat = room.chat.filter((m) => !m.isSpectatorOnly || canSeeSpectatorChat);

  return {
    code: room.code,
    phase: room.phase,
    round: room.round,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
    settings: room.settings,
    players,
    clues: visibleClues,
    suspicion: {
      votesByPlayerId: { ...room.suspicionVotes },
      suspectedPlayerId: room.suspectedPlayerId,
      suspectedPlayerName: room.suspectedPlayerName,
      suspectedVoteCount: room.suspectedVoteCount,
      wasTie: room.suspicionWasTie
    },
    morningReport: room.morningReport,
    history: room.history,
    winner: room.winner,
    winReason: room.winReason,
    winCause: room.winCause,
    chat: visibleChat,
    me
  };
}
