# Guía Narrativa y Manual de Textos — Encuentra al Grinch

**Versión:** 1.0 (Auditada contra `shared/catalog.ts` y `RulesModal.tsx`)  
**Propietario:** `narrative-designer`

---

## 1. Premisa y Tono
* **Premisa:** En una aldea nevada del Polo Norte, el Grinch se infiltra entre los habitantes. Santa y el Duende deben proteger la aldea y descubrirlo antes de que sabotee la Navidad.
* **Tono:** Festivo, ágil y misterioso. Oraciones cortas de lectura rápida en pantallas móviles durante rondas con temporizador.
* **Voz del sistema:** `Polo Norte` (mensajes de sistema en el chat y reportes de amanecer).

## 2. Guion de Roles (`ROLE_STORYTELLING` — 3 pasos por rol)

| Rol | Título | Subtítulo | Resumen de 3 pasos |
| :--- | :--- | :--- | :--- |
| `GRINCH` | Eres el Grinch | Saboteador del Polo Norte | 1) Infiltrado en la plaza. 2) Ataca cada noche o adivina la palabra. 3) Pierde si Santa lo descubre o falla la palabra. |
| `SANTA` | Eres Santa | Investigador del Polo Norte | 1) Lidera la aldea. 2) Investiga 1 sospechoso por noche. 3) Oculta su rol para sobrevivir. |
| `DUENDE` | Eres el Duende | Guardián del Polo Norte | 1) Protege en secreto. 2) Bloquea 1 ataque por noche (sin repetirse 2 veces). 3) Si cae, la aldea pierde su escudo. |
| `RENO` | Eres un Reno | Aliado del Polo Norte | 1) Conoce la palabra secreta. 2) Da pistas sin delatar la palabra. 3) Ayuda a detectar contradicciones en el debate. |

## 3. Mensajes por Fase
1. **Lobby (`LOBBY`):** *"Sala creada. Comparte el código para que el equipo se una."*
2. **Revelación (`ROLE_REVEAL`):** Modal animado de 3 pasos (`RoleStorytellingModal.tsx`) con resumen de identidad, poder y riesgo.
3. **Pistas (`DAY_CLUES`):** Validación activa de antispoiler (*"Tu pista contiene la palabra clave. Escribe una pista indirecta."*).
4. **Debate (`DAY_DEBATE`):** Chat abierto con colores únicos por jugador (hasta 20 colores distintos).
5. **Noche (`NIGHT_ACTIONS`):** Prompts privados según rol; Renos en espera sin bloquear cierre temprano.
6. **Amanecer (`MORNING_NARRATION`):** Reporte narrativo con nicknames reales (`eliminatedPlayerName`, `protectedPlayerName`, `wasSavedByDuende`).
7. **Fin de partida (`GAME_OVER`):** Cinemática final (`ResultCinematicOverlay.tsx`) indicando equipo ganador y causa exacta (`winReason`).

## 4. Catálogo de Palabras Secretas (`SECRET_WORD_CATALOG`)
El juego incluye **5 categorías** predefinidas (`Comida navideña`, `Árbol de Navidad`, `Polo Norte`, `Regalos típicos`, `Navidad en la oficina`) con 24 palabras en total, más soporte para categoría y palabra personalizada del anfitrión.

## 5. Pendientes de Pulido Narrativo (Fase 3)
* Revisar consistencia de mensajes de error de servidor (tildes y puntuación uniforme en `GameEngine.ts` e `index.ts`).
* Evaluar ampliación del catálogo de palabras navideñas y oficinas para mejorar rejugabilidad.
