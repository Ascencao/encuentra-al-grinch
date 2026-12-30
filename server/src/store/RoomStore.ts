import {
  InternalPlayer,
  InternalRoom,
  createInternalRoom,
  createRoomCode
} from '../game/GameEngine';
import { RoomSettings } from '../../../shared/types';

export const INACTIVITY_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const EMPTY_ROOM_GRACE_MS = 60 * 1000; // 1 minute grace for refreshes

export class RoomStore {
  private rooms = new Map<string, InternalRoom>();
  private timers = new Map<string, NodeJS.Timeout>();
  private emptySince = new Map<string, number>();

  createRoom(
    hostName: string,
    socketId: string | null,
    settings?: Partial<RoomSettings>
  ): { room: InternalRoom; host: InternalPlayer } {
    let code = createRoomCode();
    while (this.rooms.has(code)) {
      code = createRoomCode();
    }
    const created = createInternalRoom(code, hostName, socketId, settings);
    this.rooms.set(code, created.room);
    return created;
  }

  getRoom(code: string): InternalRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  listRooms(): InternalRoom[] {
    return Array.from(this.rooms.values());
  }

  getRoomCount(): number {
    return this.rooms.size;
  }

  schedulePhaseTimer(code: string, delayMs: number, callback: () => void): void {
    this.clearPhaseTimer(code);
    const safeDelay = Math.max(50, delayMs);
    const handle = setTimeout(() => {
      this.timers.delete(code);
      callback();
    }, safeDelay);
    this.timers.set(code, handle);
  }

  clearPhaseTimer(code: string): void {
    const existing = this.timers.get(code);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(code);
    }
  }

  markPlayerConnection(code: string, playerId: string, connected: boolean, socketId: string | null): void {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    player.connected = connected;
    player.socketId = socketId;
    room.lastActivityAt = Date.now();

    const anyConnected = room.players.some((p) => p.connected);
    if (anyConnected) {
      this.emptySince.delete(code);
    } else if (!this.emptySince.has(code)) {
      this.emptySince.set(code, Date.now());
    }
  }

  deleteRoom(code: string): boolean {
    const upper = code.toUpperCase();
    this.clearPhaseTimer(upper);
    this.emptySince.delete(upper);
    return this.rooms.delete(upper);
  }

  purgeExpiredRooms(now = Date.now()): string[] {
    const deleted: string[] = [];
    for (const [code, room] of this.rooms.entries()) {
      if (room.players.some((p) => p.connected)) {
        this.emptySince.delete(code);
      }
      const inactiveTooLong = now - room.lastActivityAt > INACTIVITY_TTL_MS;
      const emptyStart = this.emptySince.get(code);
      const emptyTooLong = emptyStart !== undefined && now - emptyStart > EMPTY_ROOM_GRACE_MS;

      if (inactiveTooLong || emptyTooLong) {
        this.deleteRoom(code);
        deleted.push(code);
      }
    }
    return deleted;
  }
}
