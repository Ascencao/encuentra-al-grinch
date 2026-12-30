# Contrato Técnico y Arquitectura — Encuentra al Grinch

**Versión:** 1.2 (Actualizada con cierre de `#1044` — telemetría `/api/health`, HTTPS/WSS y Runbook Render)  
**Propietarios:** `backend-multiplayer-engineer` + `frontend-canvas-developer` + `devops-cloud-engineer`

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
| `GET` | `/api/health` | `{ "ok": true, "activeRooms": number, "connectedPlayers": number, "uptimeSec": number, "memoryMb": { "rss", "heapUsed", "heapTotal" }, "timestamp": string }` | Implementado en `#1044` (`F6.1`) con `Cache-Control: no-store`. |
| `GET` | `/` y `/index.html` | `200 OK` (`Cache-Control: no-store`) | SPA principal. |
| `GET` | `*` (rutas desconocidas) | `404 Not Found` (`index.html`) | Renderiza `NotFoundPage`. |

## 3. Contrato de Eventos Socket.IO

### 3.1. Eventos Cliente → Servidor (15 eventos definitivos + `disconnect`)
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
| `day:submitClue` | `text: string` | `{ ok, error? }` | Solo `DAY_CLUES`, jugador vivo, `<= 110` chars, filtro antispoiler, anti doble clic (`250 ms`). |
| `day:voteSuspicion` | `targetId: string \| null` | `{ ok, error? }` | Solo `DAY_DEBATE` (`B-02`), jugador vivo votando a otro vivo distinto de sí mismo, anti doble clic (`180 ms`). |
| `grinch:guessWord` | `guess: string` | `{ ok, won?, error? }` | `DAY_DEBATE` o `NIGHT_ACTIONS` (`B-04` / `#1046`), rol `GRINCH` vivo, palabra secreta activa. |
| `night:action` | `targetId: string \| null` | `{ ok, error? }` | Solo `NIGHT_ACTIONS`, jugador vivo, regla no auto-protegerse 2 rondas del Duende. |
| `chat:send` | `text: string` | `{ ok, error? }` | Aislamiento de eliminados (`isSpectatorOnly`). *(Retiro de `GRINCH_SAID_WORD` en `#1046`)*. |

* **Evento retirado del contrato (`spectator:emoji`):** Eliminado por confirmación de Rodmaru (los eliminados utilizan exclusivamente el chat privado `isSpectatorOnly`). La limpieza en código (`index.ts`, `GameEngine.ts`, `Sanitizer.ts`, `shared/types.ts`, `shared/catalog.ts`, `useGameStore.ts`, `GameHud.tsx`, `SoundEngine.ts` y tests) está asignada a **`#1033` (`F2.1`)**.

### 3.2. Eventos Servidor → Cliente (2 eventos verificados)
| Evento | Payload | Regla de privacidad |
| :--- | :--- | :--- |
| `room:state` | `SanitizedRoomState` | Emitido individualmente por `socketId` usando `sanitizeStateForPlayer(room, player.id)`. Oculta roles ajenos, oculta `secretWord` al Grinch y oculta chat de eliminados a jugadores vivos. |
| `room:closed` | `{ reason: string }` | Emitido al expulsar jugador, cerrar sala o expirar por inactividad. |

## 4. Brechas Técnicas — Trazabilidad en TepuyDesk
Todas las brechas técnicas detectadas fueron implementadas y verificadas:
1. **Validación de tipos en runtime en `server/src/index.ts`:** Completado en **`#1038` (`F4.1`)**.
2. **Rate-limiting / protección anti doble clic en servidor (`chat:send`, `game:start`, `night:action`):** Completado en **`#1038` (`F4.1`)**.
3. **Pruebas de integración WebSocket Socket.IO real:** Completado en **`#1041` (`F5.1`)**.
4. **Telemetría en `/api/health` (`uptimeSec`, `memoryMb`, `connectedPlayers`), `trust proxy` y `render.yaml`:** Completado en **`#1044` (`F6.1`)**.
5. **Documentación viva:** `docs/TECH_CONTRACT.md`, `docs/ROADMAP_BATCHES.md` y `docs/RELEASE_RUNBOOK.md` permanecen versionados en el repositorio.
