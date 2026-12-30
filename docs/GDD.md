# Game Design Document (GDD) — Encuentra al Grinch

**Versión:** 1.1 (Actualizada con feedback de `#1029`)  
**Propietario:** `game-designer`

---

## 1. Concepto General
`Encuentra al Grinch` es un juego web multijugador de deducción social en tiempo real para grupos de **4 a 20 jugadores**. No requiere narrador humano: el servidor coordina fases, temporizadores y resoluciones de forma automática.

## 2. Roles Ocultos y Composición de Sala
La asignación es criptográficamente aleatoria (`crypto.randomInt`) e independiente del orden de ingreso:

| Rol | Cantidad | Equipo | Información secreta | Poder / Regla principal |
| :--- | :--- | :--- | :--- | :--- |
| **Grinch** (`GRINCH`) | 1 fijo | Grinch | Ve solo la categoría (`secretCategory`). | Ataca 1 jugador por noche. Puede adivinar la palabra secreta **solo en `NIGHT_ACTIONS`** (botón dedicado). Si falla, pierde al instante. |
| **Santa** (`SANTA`) | 1 fijo | Polo Norte | Ve la palabra secreta (`secretWord`). | Investiga 1 jugador por noche. Si investiga al Grinch, Polo Norte gana al instante. |
| **Duende** (`DUENDE`) | 1 fijo | Polo Norte | Ve la palabra secreta (`secretWord`). | Protege 1 jugador vivo por noche, **incluyéndose a sí mismo**. Prohibido autoprotegerse 2 rondas seguidas. |
| **Reno** (`RENO`) | Resto (`N - 3`) | Polo Norte | Ve la palabra secreta (`secretWord`). | Da pistas, debate y deduce al Grinch. Ver sección 6.1 para nueva acción activa propuesta sin votación eliminatoria. |

* **Regla de palabra personalizada:** Si el anfitrión configura `customCategory` y `customWord`, el servidor garantiza que el anfitrión nunca reciba el rol `GRINCH`.
* **Brecha detectada en código actual (hecho):** `GameEngine.ts` aún otorga victoria al Grinch si dice la palabra en el chat de `DAY_DEBATE` (`GRINCH_SAID_WORD`). Se creó la tarjeta **`#1046` (`F2.3`)** para restringir la adivinanza exclusivamente a `NIGHT_ACTIONS`.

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
3. **Prioridad nocturna actual (`resolveNight` en `GameEngine.ts`):**
   * Si el Duende protege al objetivo atacado por el Grinch, el objetivo sobrevive (`SAVED` o `SAVED_SELF`).
   * Si Santa sobrevive (o fue salvado por el Duende) e investigó al Grinch, gana `POLO_NORTE` (`SANTA_FOUND_GRINCH`).
   * Si el Grinch elimina a Santa sin protección, gana `GRINCH` (`GRINCH_KILLED_SANTA`).
   * Si quedan 2 jugadores vivos (1 vs 1 con Grinch vivo), gana `GRINCH` (`ONE_VS_ONE`).
4. **Inacción nocturna:** Si el Grinch no selecciona objetivo antes de `0:00`, ocurre `NO_ATTACK` y nadie es eliminado.
5. **Espectadores eliminados:** Sus mensajes de chat quedan aislados (`isSpectatorOnly: true`) y solo son visibles para otros jugadores eliminados.

## 5. Condiciones de Victoria (`WinCause`)
* **`POLO_NORTE` gana por:** `SANTA_FOUND_GRINCH` o `GRINCH_WRONG_GUESS`.
* **`GRINCH` gana por:** `GRINCH_KILLED_SANTA`, `ONE_VS_ONE` o `GRINCH_GUESSED_WORD` (en `NIGHT_ACTIONS`). *(Tras `#1046`, se retira `GRINCH_SAID_WORD` en `DAY_DEBATE`).*

## 6. Decisiones de Diseño Propuestas (Para Elección de Rodmaru)

### 6.1. Nueva acción activa para el Reno (`RENO`) sin votación eliminatoria
Como Santa y el Grinch cierran la partida, la acción del Reno debe aportar información sin eliminar jugadores:

| Opción | Mecánica propuesta | Impacto en partida |
| :--- | :--- | :--- |
| **Opción A (Recomendada): Marca de Sospecha** | En `DAY_DEBATE`, cada Reno vivo puede señalar a 1 sospechoso. Al cerrar el debate se muestra el termómetro de sospechas (sin eliminar a nadie). | Da participación directa a los Renos y entrega información clara a Santa y al Duende para decidir la noche. |
| **Opción B: Sugerencia de Escudo** | En `NIGHT_ACTIONS`, cada Reno vivo marca a quién cree que corre peligro; el Duende ve un indicador sutil del jugador más respaldado. | Mantiene activos a los Renos durante la noche sin retrasar el cierre automático. |
| **Opción C: Huella por Consenso** | Si más del 50 % de los Renos vivos señalan al mismo jugador en el debate, se revela una pista cosmética no concluyente (ej. si actuó o no en la noche previa). | Aumenta deducción grupal, pero exige mayor balance para no debilitar demasiado al Grinch. |

### 6.2. Colisión simultánea: Grinch ataca a Santa (sin escudo) y Santa encuentra al Grinch en la misma ronda
* **Por qué NO resolver por "quién actuó primero":** En partidas multijugador con teléfonos y distinta latencia de red, premiar el clic más rápido convierte la deducción social en una carrera de ping y se percibe injusto.

| Opción | Regla de resolución | Ventaja / Trade-off |
| :--- | :--- | :--- |
| **Opción 1A (Actual — Recomendada): Prioridad al Ataque del Grinch** | Si Santa no tiene escudo del Duende, cae antes de exponer al Grinch → gana `GRINCH`. Si el Duende lo salvó → gana `POLO_NORTE`. | Estándar clásico de deducción social: evita empates y vuelve decisivo al Duende. Ya implementado y testeado. |
| **Opción 1B: Prioridad a la Investigación de Santa** | Si Santa descubre al Grinch esa misma noche, el Grinch queda expuesto aunque Santa caiga → gana `POLO_NORTE`. | Premia la deducción exitosa de Santa por encima del ataque simultáneo. |
| **Opción 1C: Empate ("Doble Caída Navideña")** | Ambos cumplen su condición al mismo tiempo sin intervención del Duende → resultado `DRAW` (Empate). | Resuelve la paradoja de forma simétrica, pero requiere agregar estado `DRAW` y cinemática dedicada. |
