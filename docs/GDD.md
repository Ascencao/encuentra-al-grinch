# Game Design Document (GDD) — Encuentra al Grinch

**Versión:** 1.0 (Auditada contra `GameEngine.ts` y `shared/types.ts`)  
**Propietario:** `game-designer`

---

## 1. Concepto General
`Encuentra al Grinch` es un juego web multijugador de deducción social en tiempo real para grupos de **4 a 20 jugadores**. No requiere narrador humano: el servidor coordina fases, temporizadores y resoluciones de forma automática.

## 2. Roles Ocultos y Composición de Sala
La asignación es criptográficamente aleatoria (`crypto.randomInt`) e independiente del orden de ingreso:

| Rol | Cantidad | Equipo | Información secreta | Poder / Regla principal |
| :--- | :--- | :--- | :--- | :--- |
| **Grinch** (`GRINCH`) | 1 fijo | Grinch | Ve solo la categoría (`secretCategory`). | Ataca 1 jugador por noche. Puede adivinar la palabra secreta en `DAY_DEBATE` (chat) o `NIGHT_ACTIONS` (botón dedicado). |
| **Santa** (`SANTA`) | 1 fijo | Polo Norte | Ve la palabra secreta (`secretWord`). | Investiga 1 jugador por noche. Si investiga al Grinch, Polo Norte gana al instante. |
| **Duende** (`DUENDE`) | 1 fijo | Polo Norte | Ve la palabra secreta (`secretWord`). | Protege 1 jugador por noche contra el ataque del Grinch. Prohibido autoprotegerse 2 rondas consecutivas. |
| **Reno** (`RENO`) | Resto (`N - 3`) | Polo Norte | Ve la palabra secreta (`secretWord`). | Da pistas, debate y deduce al Grinch. No bloquea el cierre temprano de la noche. |

* **Regla de palabra personalizada:** Si el anfitrión configura `customCategory` y `customWord`, el servidor garantiza que el anfitrión nunca reciba el rol `GRINCH`.

## 3. Flujo de Fases y Temporizadores

| Fase (`GamePhase`) | Duración default | Rango permitido | Regla de avance temprano |
| :--- | :--- | :--- | :--- |
| `LOBBY` | Sin límite | N/A | El anfitrión inicia la partida (mínimo 4 jugadores). |
| `ROLE_REVEAL` | `40 s` | `10–60 s` | Todos los jugadores conectados marcan listo (`phase:ready`). |
| `DAY_CLUES` | `60 s` | `15–120 s` | Solo si `secretWordEnabled = true`. Todos los vivos conectados envían pista (`day:submitClue`). |
| `DAY_DEBATE` | `90 s` | `20–240 s` | Todos los vivos conectados marcan listo (`phase:ready`). |
| `NIGHT_ACTIONS` | `45 s` | `15–120 s` | Todos los roles especiales vivos conectados (`GRINCH`, `SANTA`, `DUENDE`) envían acción. |
| `MORNING_NARRATION` | `30 s` | `10–90 s` | Todos los vivos conectados marcan listo (`phase:ready`). |
| `GAME_OVER` | Sin límite | N/A | El anfitrión reinicia a `LOBBY` (`game:restart`) o cierra la sala (`room:close`). |

## 4. Reglas Clave y Resolución de Conflictos
1. **Antispoiler en pistas:** En `DAY_CLUES`, el servidor rechaza pistas de jugadores no-Grinch que contengan la palabra secreta (normalizada sin tildes, puntuación ni mayúsculas).
2. **Coincidencia de palabra secreta (`matchesSecretWord`):** Ignora mayúsculas, tildes, signos y espacios internos, evitando falsos positivos por subcadenas dentro de otra palabra (`mostaza` ≠ `taza`).
3. **Prioridad nocturna (`resolveNight`):**
   * Si el Duende protege al objetivo atacado por el Grinch, el objetivo sobrevive (`SAVED` o `SAVED_SELF`).
   * Si Santa sobrevive (o fue salvado por el Duende) e investigó al Grinch, gana `POLO_NORTE` (`SANTA_FOUND_GRINCH`).
   * Si el Grinch elimina a Santa sin protección, gana `GRINCH` (`GRINCH_KILLED_SANTA`).
   * Si quedan 2 jugadores vivos (1 vs 1 con Grinch vivo), gana `GRINCH` (`ONE_VS_ONE`).
4. **Reglas de empate / inacción:**
   * Si el Grinch no selecciona objetivo antes de `0:00`, ocurre `NO_ATTACK` y nadie es eliminado.
   * No existe votación por eliminación diurna en la versión actual; la eliminación ocurre exclusivamente por resolución nocturna o victoria por palabra secreta.
5. **Espectadores eliminados:**
   * Pueden enviar 1 emoji silencioso por ronda (`SPECTATOR_EMOJIS`).
   * Sus mensajes de chat quedan aislados (`isSpectatorOnly: true`) y solo son visibles para otros jugadores eliminados.

## 5. Condiciones de Victoria (`WinCause`)
* **`POLO_NORTE` gana por:** `SANTA_FOUND_GRINCH` o `GRINCH_WRONG_GUESS`.
* **`GRINCH` gana por:** `GRINCH_KILLED_SANTA`, `ONE_VS_ONE`, `GRINCH_SAID_WORD` (en chat de `DAY_DEBATE`) o `GRINCH_GUESSED_WORD` (en `NIGHT_ACTIONS`).

## 6. Hallazgos de Auditoría para Fases 2–5
* Verificar en playtesting si el límite de rondas sin acción nocturna requiere aviso visual de inactividad o límite máximo de rondas.
* Validar equilibrio de duración por defecto en partidas de 4–6 jugadores vs. 12–20 jugadores.
