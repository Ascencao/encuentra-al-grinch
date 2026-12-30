# Guía Narrativa y Manual de Textos — Encuentra al Grinch

**Versión:** 1.1 (Aprobada con trazabilidad del Punto 5 en `#1047`)  
**Propietario:** `narrative-designer`

---

## 1. Premisa y Tono
* **Premisa:** En una aldea nevada del Polo Norte, el Grinch se infiltra entre los habitantes. Santa y el Duende deben proteger la aldea y descubrirlo antes de que sabotee la Navidad.
* **Tono:** Festivo, ágil y misterioso. Oraciones cortas de lectura rápida en pantallas móviles durante rondas con temporizador.
* **Voz del sistema:** `Polo Norte` (mensajes de sistema en el chat y reportes de amanecer).

## 2. Guion de Roles (`ROLE_STORYTELLING` — 3 pasos por rol)

| Rol | Título | Subtítulo | Resumen de 3 pasos |
| :--- | :--- | :--- | :--- |
| `GRINCH` | Eres el Grinch | Saboteador del Polo Norte | 1) Infiltrado en la plaza. 2) Ataca cada noche o usa el botón **Adivinar palabra** en `DAY_DEBATE` o `NIGHT_ACTIONS` (`B-04`). 3) Pierde si Santa lo descubre o falla la palabra. |
| `SANTA` | Eres Santa | Investigador del Polo Norte | 1) Lidera la aldea. 2) Investiga 1 sospechoso por noche. 3) Oculta su rol para sobrevivir. |
| `DUENDE` | Eres el Duende | Guardián del Polo Norte | 1) Protege en secreto. 2) Bloquea 1 ataque por noche (puede autoprotegerse, nunca 2 rondas seguidas). 3) Si cae, la aldea pierde su escudo. |
| `RENO` | Eres un Reno | Aliado del Polo Norte | 1) Conoce la palabra secreta. 2) Da pistas sin delatar la palabra y vota sospecha en debate (`B-02`). 3) Ayuda a guiar a Santa y detectar contradicciones. |
| `ELFO_OSCURO` *(9–20 jugadores, `B-01`)* | Eres el Elfo Oscuro | Secuaz del Grinch | 1) Conoces al Grinch y solo ves la categoría. 2) Atacas según el tamaño de sala (noches pares en 9–12, todas en 13–20). 3) Si Santa te investiga, quedas capturado. |

*(Nota: la sincronización del texto del Grinch en `shared/catalog.ts` y `RulesModal.tsx` queda cubierta por `#1046` `F2.3`).*

## 3. Mensajes por Fase
1. **Lobby (`LOBBY`):** *"Sala creada. Comparte el código para que el equipo se una."*
2. **Revelación (`ROLE_REVEAL`):** Modal animado de 3 pasos (`RoleStorytellingModal.tsx`) con resumen de identidad, poder y riesgo.
3. **Pistas (`DAY_CLUES`):** Validación activa de antispoiler (*"Tu pista contiene la palabra clave. Escribe una pista indirecta."*).
4. **Debate (`DAY_DEBATE`):** Chat abierto con colores únicos por jugador (hasta 20 colores distintos).
5. **Noche (`NIGHT_ACTIONS`):** Prompts privados según rol; botón dedicado del Grinch para adivinar la palabra secreta; Renos sin bloquear cierre temprano.
6. **Amanecer (`MORNING_NARRATION`):** Reporte narrativo con nicknames reales (`eliminatedPlayerName`, `protectedPlayerName`, `wasSavedByDuende`).
7. **Fin de partida (`GAME_OVER`):** Cinemática final (`ResultCinematicOverlay.tsx`) indicando equipo ganador y causa exacta (`winReason`).

## 4. Catálogo de Palabras Secretas (`SECRET_WORD_CATALOG`)
El juego incluye **8 categorías** predefinidas (`Comida navideña`, `Árbol de Navidad`, `Polo Norte`, `Regalos típicos`, `Navidad en la oficina`, `Invierno y nieve`, `Películas y música navideña`, `Tradiciones de fin de año`) con **48 palabras** en total, más soporte para categoría y palabra personalizada del anfitrión.

## 5. Estado de Pulido Narrativo — Trazabilidad en TepuyDesk
* **Card `#1047` (`F3.4`):** Mensajes de error de servidor auditados/unificados en `GameEngine.ts` e `index.ts` y `SECRET_WORD_CATALOG` ampliado de 5 categorías (24 palabras) a 8 categorías (48 palabras).
