# Documento de Diseño de Juego (GDD) — Encuentra al Grinch (v1.2 Definitivo)

* **Proyecto:** Encuentra al Grinch (Aldea Pixel 2D · `2px × 2px`)
* **Propietario:** `game-designer`
* **Estado:** v1.2 Definitivo — Todas las decisiones (`B-01` a `B-06`) cerradas y aprobadas en diseño.
* **Gobernanza:** Este documento permanece versionado en el repositorio y se actualiza cada vez que cambie una regla de juego.

---

## 1. Visión General y Restricciones Base

| Parámetro | Especificación | Estado |
| :--- | :--- | :--- |
| **Jugadores por sala** | Mínimo 4, máximo 20 | Verificado en `server/src/game/GameEngine.ts` |
| **Narrador externo** | Ninguno; el motor automatiza todas las fases | Verificado en `README.md` |
| **Persistencia** | Solo en memoria RAM (sin base de datos) | Verificado en `server/src/store/RoomStore.ts` |
| **Modo Palabra Secreta** | Activo por defecto; configurable por el anfitrión | Verificado en `GameEngine.ts` |
| **Límite de rondas / Empate** | Sin límite de rondas; no existe empate de partida (`GRINCH` o `POLO_NORTE`) | **Aprobado (`B-06.2`)** |

---

## 2. Roles Ocultos y Matriz de Información

### 2.1. Distribución base (4 a 8 jugadores — Verificado)
La asignación es criptográficamente aleatoria (`crypto.randomInt`) e independiente del orden de ingreso:
* **1 `Grinch`** (Facción: `GRINCH`)
* **1 `Santa`** (Facción: `POLO_NORTE`)
* **1 `Duende`** (Facción: `POLO_NORTE`)
* **Resto (`N - 3`):** `Reno` (Facción: `POLO_NORTE`)
* **Regla anti-sesgo:** Si el anfitrión define `customCategory` y `customWord`, el motor garantiza que nunca reciba un rol de la facción `GRINCH`.

### 2.2. Especificación de roles base

| Rol | Facción | Información privada | Acción diurna | Acción nocturna | Restricciones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`GRINCH`** | `GRINCH` | Solo conoce la **categoría** (`secretCategory`). | Envía pista, debate, vota sospecha (`B-02`), puede activar botón **Adivinar palabra** (`B-04`). | Ataca a 1 jugador vivo **o** usa botón **Adivinar palabra** (`B-04`). | No puede atacarse a sí mismo. Fallar la adivinanza causa derrota instantánea. |
| **`SANTA`** | `POLO_NORTE` | Conoce la **`palabra secreta`**. | Envía pista indirecta, debate, vota sospecha (`B-02`). | Investiga a 1 jugador vivo. | No puede investigarse a sí mismo. Si muere sin escudo, gana `GRINCH`. |
| **`DUENDE`** | `POLO_NORTE` | Conoce la **`palabra secreta`**. | Envía pista indirecta, debate, vota sospecha (`B-02`). | Protege a 1 jugador vivo (**incluyéndose a sí mismo**). | Prohibido autoprotegerse 2 noches seguidas. |
| **`RENO`** | `POLO_NORTE` | Conoce la **`palabra secreta`**. | Envía pista indirecta, debate, vota sospecha (`B-02`). | Sin objetivo nocturno. | Prohibido escribir la `palabra secreta` en su pista. |

### 2.3. `B-01`: Nuevo rol `Elfo Oscuro` para salas de 9 a 20 jugadores *(Aprobado en diseño)*
* **Rol:** `ELFO_OSCURO` (Facción: `GRINCH`, secuaz del `Grinch`).
* **Activación automática:** En salas de **9 a 20 jugadores** (`1 Grinch + 1 Elfo Oscuro + 1 Santa + 1 Duende + (N - 4) Renos`).
* **Información privada:** Conoce la identidad del `Grinch` y el `Grinch` conoce al `Elfo Oscuro`. Solo ve la **categoría** de la `palabra secreta`.
* **Adivinanza de palabra:** Exclusiva del `Grinch`; el `Elfo Oscuro` no posee esta acción.
* **Ritmo de ataque (Modalidad `1B`):**
  * **9 a 12 jugadores:** Ataca solo en **noches pares** (Rondas 2, 4, 6...). Si el `Grinch` no ataca en una noche impar, el `Elfo Oscuro` mantiene su turno normal en la siguiente noche par.
  * **13 a 20 jugadores:** `Grinch` y `Elfo Oscuro` atacan **todas las noches** (hasta 2 eliminaciones por noche).
* **Interacción con `Santa`:** Si `Santa` investiga al `Elfo Oscuro`, el `Elfo Oscuro` queda **capturado y eliminado** al amanecer (con rol revelado como capturado) y la partida continúa hasta atrapar al `Grinch`.
* **Interacción con `Duende`:** Si el `Duende` protege a un jugador atacado por `Grinch` o `Elfo Oscuro`, bloquea todos los ataques sobre ese objetivo esa noche.
* **Condición de mayoría final (`ONE_VS_ONE`):** Gana `GRINCH` si los atacantes vivos igualan o superan a los vivos de `POLO_NORTE` (`evilAlive >= goodAlive`).
* **Identidad visual:** Paleta morada exclusiva (`#6b2fb3` / `#2c114d` / borde `#b87cff`) para distinguirlo del `Duende` (turquesa) y del `Grinch` (verde).

---

## 3. Ciclo de Turnos y Flujo de Fases

### 3.1. Diagrama de flujo definitivo (con `B-02` y `B-04`)

```mermaid
flowchart TD
    LOBBY["LOBBY (4-20 jugadores + Presets B-03)"] --> REVEAL["ROLE_REVEAL"]
    REVEAL -->|secretWordEnabled = true| CLUES["DAY_CLUES"]
    REVEAL -->|secretWordEnabled = false| NIGHT["NIGHT_ACTIONS"]
    CLUES --> DEBATE["DAY_DEBATE (Chat + Voto de Sospecha B-02 + Botón Adivinar B-04)"]
    DEBATE -->|Grinch usa botón Adivinar| OVER["GAME_OVER"]
    DEBATE -->|Cierra debate: asigna Marca de Sospecha si no hay empate| NIGHT
    NIGHT -->|Grinch usa botón Adivinar| OVER
    NIGHT --> RESOLVE["resolveNight()"]
    RESOLVE -->|Condición de victoria o Inactividad Grinch B-06.1| OVER
    RESOLVE -->|Sin ganador| MORNING["MORNING_NARRATION (Sin fuga de Duende B-05)"]
    MORNING -->|round + 1 / secretWordEnabled = true| CLUES
    MORNING -->|round + 1 / secretWordEnabled = false| DEBATE
```

### 3.2. `B-02`: Voto de Sospecha No Letal en `DAY_DEBATE` *(Aprobado en diseño)*
* **Fase:** Disponible durante `DAY_DEBATE` para todos los jugadores vivos.
* **Acción:** Cada jugador vivo selecciona a 1 jugador vivo distinto de sí mismo como sospechoso. Puede cambiar su voto hasta que cierre `DAY_DEBATE`.
* **Resolución al cerrar `DAY_DEBATE`:**
  * Si existe un **único jugador** con la mayor cantidad de votos (mínimo 1 voto), recibe la **Marca de Sospecha** (indicador visual sobre su avatar en la plaza y en el selector nocturno de `Santa`).
  * **Regla de empate (`B-06.3`):** Si dos o más jugadores empatan en el primer lugar, o si nadie vota, **nadie recibe la Marca de Sospecha**.
* **Efecto:** Puramente informativo (guía visual para `Santa` y el debate). No elimina al jugador ni bloquea habilidades.
* **Duración:** Permanece visible durante `NIGHT_ACTIONS` y desaparece al iniciar la siguiente ronda.

### 3.3. Espectadores eliminados *(Confirmado — sin emojis)*
* Acceden exclusivamente al **chat privado de eliminados** (`isSpectatorOnly = true`), invisible para jugadores vivos hasta `GAME_OVER`.
* **`spectator:emoji` eliminado por decisión de Rodmaru:** limpieza en código asignada a **`#1033` (`F2.1`)**.

---

## 4. Temporizadores y Presets (`B-03`)

### 4.1. Perfiles de velocidad en `LOBBY` *(Aprobado en diseño)*
El anfitrión elige un perfil en `LOBBY`. Si modifica cualquier duración manualmente, el selector cambia a `Personalizada`.

| Fase | Rápida | Estándar (Defecto) | Relajada | Rango manual permitido | Avance anticipado |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`ROLE_REVEAL`** | 20 s | 40 s | 55 s | 10 s – 60 s | Todos los conectados pulsan Listo |
| **`DAY_CLUES`** | 35 s | 60 s | 90 s | 15 s – 120 s | Todos los vivos conectados envían pista |
| **`DAY_DEBATE`** | 50 s | 90 s | 150 s | 20 s – 240 s | Todos los vivos conectados pulsan Listo |
| **`NIGHT_ACTIONS`** | 25 s | 45 s | 60 s | 15 s – 120 s | Todos los roles activos vivos conectados actúan |
| **`MORNING_NARRATION`** | 15 s | 30 s | 45 s | 10 s – 90 s | Todos los vivos conectados pulsan Listo |

### 4.2. Temporizadores de infraestructura *(Verificado)*
* **Watchdog de fases:** `500 ms` (`server/src/index.ts`).
* **TTL de sala inactiva:** `30 minutos` en RAM (`RoomStore.ts`).
* **Gracia de sala vacía:** `60 segundos` (`RoomStore.ts`).

---

## 5. Condiciones de Victoria, Narración y Orden de Resolución

### 5.1. Reglas de palabra secreta y antispoiler *(Verificado + `B-04` / `#1046`)*
* **Antispoiler en pistas:** En `DAY_CLUES`, el servidor rechaza pistas de jugadores no-Grinch que contengan la palabra secreta normalizada.
* **Normalización (`matchesSecretWord`):** Ignora mayúsculas, tildes, puntuación y espacios internos sin falsos positivos por subcadenas (`mostaza` ≠ `taza`).
* **Unificación `B-04` (`#1046`):** Se elimina el código `GRINCH_SAID_WORD`. Escribir palabras en el chat de `DAY_DEBATE` ya no otorga victoria gratuita. El `Grinch` debe usar el **botón explícito de adivinanza** (disponible en `DAY_DEBATE` y `NIGHT_ACTIONS`) bajo la regla de riesgo total.

### 5.2. Catálogo de condiciones de victoria (`WinCause`)

| Código (`WinCause`) | Equipo ganador | Fase | Condición exacta | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **`SANTA_FOUND_GRINCH`** | `POLO_NORTE` | `NIGHT_ACTIONS` | `Santa` sobrevive la noche e investiga al `Grinch`. | Verificado |
| **`GRINCH_WRONG_GUESS`** | `POLO_NORTE` | `DAY_DEBATE` / `NIGHT_ACTIONS` | El `Grinch` falla la `palabra secreta` mediante el botón explícito. | **Aprobado (`B-04`)** |
| **`GRINCH_INACTIVE`** | `POLO_NORTE` | `NIGHT_ACTIONS` | La facción `GRINCH` no ejecuta ningún ataque durante **2 noches consecutivas**. | **Aprobado (`B-06.1`)** |
| **`GRINCH_KILLED_SANTA`** | `GRINCH` | `NIGHT_ACTIONS` | `Santa` muere por ataque nocturno sin protección del `Duende`. | Verificado |
| **`ONE_VS_ONE`** | `GRINCH` | `NIGHT_ACTIONS` | Quedan `<= 2` jugadores vivos (4–8 jugadores) o `evilAlive >= goodAlive` (9–20 jugadores). | Verificado / `B-01` |
| **`GRINCH_GUESSED_WORD`** | `GRINCH` | `DAY_DEBATE` / `NIGHT_ACTIONS` | El `Grinch` acierta la `palabra secreta` mediante el botón explícito. | **Aprobado (`B-04`)** |

### 5.3. Narración matutina sin fuga de información (`B-05` — Aprobado en diseño)
En `MORNING_NARRATION`, el servidor evita revelar la identidad o el objetivo del `Duende`:
* **Ataque bloqueado (a otro jugador o autosalvación):** `"El Grinch atacó esta noche, pero el Duende bloqueó el ataque. Nadie quedó fuera."`
* **Sin ataque bloqueado (Duende protegió a alguien no atacado):** `"El Duende vigiló la plaza en silencio."` (no menciona al jugador protegido).
* **Victoria técnica por inactividad (`B-06.1`):** `"El Grinch se ausentó demasiado tiempo y la aldea quedó fuera de peligro."`

### 5.4. Orden estricto de resolución nocturna (`resolveNight`)
1. **Inactividad de la facción `GRINCH` (`B-06.1`):** Incrementar contador si ningún atacante envió objetivo; reiniciar a `0` si hubo al menos 1 ataque. Con `2` noches seguidas sin ataque, gana `POLO_NORTE` (`GRINCH_INACTIVE`).
2. **Ataque vs. Protección (`B-05`):** Comparar objetivo(s) de ataque contra `duendeTarget`. El protegido sobrevive sin revelar su nombre. Los objetivos no protegidos quedan eliminados (`alive = false`).
3. **Eliminación de `Santa`:** Si `Santa` fue eliminado sin escudo, gana `GRINCH` (`GRINCH_KILLED_SANTA`). La investigación de `Santa` queda anulada.
4. **Investigación de `Santa`:** Si `Santa` sobrevive e investiga al `Grinch`, gana `POLO_NORTE` (`SANTA_FOUND_GRINCH`). Si `B-01` está activo e investiga al `Elfo Oscuro`, el `Elfo Oscuro` queda capturado y eliminado.
5. **Mayoría final:** Si no hay ganador previo y `evilAlive >= goodAlive` (o `aliveCount <= 2` en 4–8 jugadores), gana `GRINCH` (`ONE_VS_ONE`).

---

## 6. Reglas de Empate y Casos Borde (Consolidado)

| Escenario | Regla aprobada |
| :--- | :--- |
| **Empate de partida / Límite de rondas** | No existe empate de partida ni límite de rondas (`B-06.2`). |
| **Empate en voto de sospecha (`DAY_DEBATE`)** | Nadie recibe la Marca de Sospecha esa ronda (`B-06.3`). |
| **`Grinch` mata a `Santa` y `Santa` atrapa al `Grinch` la misma noche (sin escudo)** | Gana `GRINCH` (`GRINCH_KILLED_SANTA`) por prioridad del paso 3. No se resuelve por velocidad de clic. |
| **`Grinch` ataca a `Santa`, `Duende` lo salva y `Santa` atrapa al `Grinch`** | Gana `POLO_NORTE` (`SANTA_FOUND_GRINCH`). |
| **Facción `GRINCH` sin atacar 2 noches seguidas** | Victoria técnica de `POLO_NORTE` (`GRINCH_INACTIVE`, `B-06.1`). |
| **Desconexión de jugador en partida** | Pasa a `connected = false`, no bloquea avance anticipado y puede reconectar con `reconnectToken`. |

---

## 7. Resumen de Bloques de Diseño Aprobados (`B-01` a `B-06`)

| ID | Descripción | Estado |
| :--- | :--- | :--- |
| **B-01** | Nuevo rol `Elfo Oscuro` (Modalidad `1B`: noches pares en 9–12, todas en 13–20) | **Aprobado en diseño** |
| **B-02** | Voto de sospecha no letal en `DAY_DEBATE` (sin marca en empate) | **Aprobado en diseño** |
| **B-03** | Presets de temporizadores (`Rápida`, `Estándar`, `Relajada`) | **Aprobado en diseño** |
| **B-04** | Eliminar victoria por chat (`GRINCH_SAID_WORD`) y habilitar botón explícito de adivinanza en `DAY_DEBATE` y `NIGHT_ACTIONS` | **Aprobado en diseño (`#1046`)** |
| **B-05** | Ocultar identidad y objetivo del `Duende` en `MORNING_NARRATION` | **Aprobado en diseño** |
| **B-06** | Victoria técnica por inactividad (`2 noches`), sin límite/empate de partida, sin marca en empate de sospecha | **Aprobado en diseño** |
