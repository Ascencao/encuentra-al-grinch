# Contrato Técnico y Arquitectura — Encuentra al Grinch

**Versión:** 1.0 (Auditada contra `server/src/index.ts`, `shared/types.ts`, `RoomStore.ts`)  
**Propietarios:** `backend-multiplayer-engineer` + `frontend-canvas-developer`

---

## 1. Arquitectura General
* **Servidor:** Express 4 + Socket.IO 4 + TypeScript en puerto único (`process.env.PORT || 3000`). Sirve API HTTP, WebSockets y bundle estático de `client/dist`.
* **Cliente:** React 18 + Vite 6 + Tailwind CSS 3 + Zustand 5 + Socket.IO Client + Canvas 2D + PWA (`manifest.webmanifest`, `sw.js`).
* **Estado:** 100% en memoria RAM (`RoomStore`).
  * Watchdog de temporizadores cada `500 ms`.
  * Recolección de basura cada `30 s`: elimina salas inactivas por más de `30 min` (`INACTIVITY_TTL_MS`) o vacías por `1 min`.
* **Timeouts Socket.IO:** `pingInterval: 10_000 ms`, `pingTimeout: 8_000 ms`.

## 2. Endpoints HTTP
| Método | Ruta | Respuesta actual | Notas |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | `{ "ok": true, "activeRooms": number }` | En Fase 6 (`F6.1`) se enriquecerá con uso de RAM y uptime. |
| `GET` | `/` y `/index.html` | `200 OK` (`Cache-Control: no-store`) | SPA principal. |
| `GET` | `*` (rutas desconocidas) | `404 Not Found` (`index.html`) | Renderiza `NotFoundPage`. |

## 3. Contrato de Eventos Socket.IO

### 3.1. Eventos Cliente → Servidor (14 eventos verificados)
| Evento | Payload | Callback `ack` | Validaciones de servidor |
| :--- | :--- | :--- | :--- |
| `room:create` | `{ name, settings? }` | `{ ok, session?, error? }` | Nombre obligatorio (`<= 24` chars). |
| `room:join` | `{ code, name }` | `{ ok, session?, error? }` | Sala existente, fase `LOBBY`, `< 20` jugadores, reclamo de slot offline por nombre. |
| `room:reconnect` | `{ code, playerId, reconnectToken }` | `{ ok, error? }` | Coincidencia exacta de `playerId` y `reconnectToken`. |
| `room:updateSettings` | `Partial<RoomSettings>` | `{ ok, error? }` | Solo anfitrión en `LOBBY`; clamps numéricos en servidor. |
| `room:kickPlayer` | `targetPlayerId: string` | `{ ok, error? }` | Solo anfitrión en `LOBBY`; prohibido auto-expulsarse. |
| `room:leave` | ninguno | `{ ok, error? }` | Solo en `LOBBY`; transfiere anfitrión o borra sala si queda vacía. |
| `game:start` | ninguno | `{ ok, error? }` | Solo anfitrión; mínimo 4 jugadores; palabra personalizada completa si se usa. |
| `game:restart` | ninguno | `{ ok, error? }` | Solo anfitrión; limpia chat y temporizadores, preserva avatares. |
| `room:close` | ninguno | `{ ok, error? }` | Solo anfitrión; emite `room:closed` y borra sala de RAM. |
| `phase:ready` | ninguno | sin `ack` | Valida fase y jugador vivo; puede disparar avance temprano. |
| `day:submitClue` | `text: string` | `{ ok, error? }` | Solo `DAY_CLUES`, jugador vivo, `<= 110` chars, filtro antispoiler. |
| `grinch:guessWord` | `guess: string` | `{ ok, won?, error? }` | Solo `NIGHT_ACTIONS`, rol `GRINCH` vivo, palabra secreta activa. |
| `night:action` | `targetId: string \| null` | `{ ok, error? }` | Solo `NIGHT_ACTIONS`, jugador vivo, regla no auto-protegerse 2 rondas del Duende. |
| `spectator:emoji` | `emoji: string` | `{ ok, error? }` | Solo jugador eliminado, máximo 1 por ronda, emoji dentro de `SPECTATOR_EMOJIS`. |
| `chat:send` | `text: string` | `{ ok, error? }` | Aislamiento de eliminados (`isSpectatorOnly`), detección de palabra exacta del Grinch en `DAY_DEBATE`. |

*(Nota: total exacto de handlers registrados en `server/src/index.ts`: 15 eventos cliente→servidor + `disconnect`).*

### 3.2. Eventos Servidor → Cliente (2 eventos verificados)
| Evento | Payload | Regla de privacidad |
| :--- | :--- | :--- |
| `room:state` | `SanitizedRoomState` | Emitido individualmente por `socketId` usando `sanitizeStateForPlayer(room, player.id)`. Oculta roles ajenos, oculta `secretWord` al Grinch y oculta chat de eliminados a jugadores vivos. |
| `room:closed` | `{ reason: string }` | Emitido al expulsar jugador, cerrar sala o expirar por inactividad. |

## 4. Brechas Técnicas Detectadas para Fases 2, 4 y 6
1. **Validación de tipos en runtime en `server/src/index.ts`:** `targetPlayerId`, `text`, `guess`, `emoji` y `targetId` deben validarse defensivamente contra valores no-string o payloads malformados (Fase 4 — `F4.1`).
2. **Rate-limiting / doble clic:** Agregar protección contra envíos duplicados rápidos en `chat:send`, `game:start` y `night:action` (Fase 4 — `F4.1`).
3. **Pruebas de integración WebSocket:** Actualmente existen 19 tests unitarios de `GameEngine`/`RoomStore`, pero 0 tests contra el servidor Socket.IO real (Fase 5 — `F5.1`).
4. **Telemetría en `/api/health`:** Agregar `uptimeSec` y `memoryMb` (`rss`, `heapUsed`) para monitoreo en Render (Fase 6 — `F6.1`).
