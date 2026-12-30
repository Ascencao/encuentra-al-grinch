# Roadmap de Ejecución por Lotes (Regla de 10 Features + Demo Local)

**Versión:** 1.3 (Actualizada con Lote 2 `FINISH` y avance de Lote 3 — `#1044` `TO REVIEW`)  
**Propietario:** `game-producer`  
**Épica y Tablero de Seguimiento Maestro:** **`#1025`** en Board 60 (`Equipo de Desarrollo`)

---

## 1. Seguimiento Vivo del Proyecto (Fuente Única de Progreso)
La Épica **`#1025`** contiene **4 checklists nativos de seguimiento** (uno por Lote) para ver en todo momento qué se completó y qué falta:
* **Checklist 1:** `Lote 0 — Fase 0 (Agentes/Demo) y Fase 1 (Preproducción)`
* **Checklist 2:** `Lote 1 — Fases 2, 3 y 4 + Demo Local Lote 1` (10 features exactas + Demo)
* **Checklist 3:** `Lote 2 — Fase 5 QA, Balance y Demo Pre-Release`
* **Checklist 4:** `Lote 3 — Fase 6 Release y Smoke Test Público`

Cada vez que una subtarea pasa a `FINISH` (o se entrega un lote), el orquestador (`grinch-orchestrator`) actualiza el checklist correspondiente en `#1025`.

## 2. Estado de Lotes y Cards Vinculadas (24 Subtareas Totales)

### Lote 0 — Infraestructura y Preproducción (7 cards — `FINISH`)
| Card | Código | Perfil | Estado actual |
| :--- | :--- | :--- | :--- |
| `#1026` | `F0.1` | Sistema | `FINISH` (aprobada) |
| `#1027` | `F0.2` | Sistema | `FINISH` (aprobada) |
| `#1028` | `F0.3` | `devops-cloud-engineer` | `FINISH` (aprobada) |
| `#1029` | `F1.1` | `game-designer` + `narrative-designer` | `FINISH` (aprobada) |
| `#1030` | `F1.2` | `pixel-artist-level-designer` + `ui-ux-designer` | `FINISH` (aprobada) |
| `#1031` | `F1.3` | `backend` + `frontend` + `game-producer` | `FINISH` (aprobada) |
| **`#1032`** | **`F1.4`** | **GATE HUMANO (Rodmaru)** | `FINISH` (aprobada) |

### Lote 1 — Fases 2, 3 y 4 (10 features exactas + 1 Demo Local — `FINISH`)
Aprobado completo (`11/11` en `FINISH`):
1. `#1033` (`F2.1`) — Alineación de servidor WebSocket con contrato técnico y retiro definitivo de `spectator:emoji`.
2. `#1034` (`F2.2`) — Validación de partida jugable completa y ajuste de flujo (`B-01`–`B-06`).
3. `#1046` (`F2.3`) — Ventana `grinch:guessWord` en `DAY_DEBATE` y `NIGHT_ACTIONS` con derrota instantánea al fallar.
4. `#1035` (`F3.1`) — Refinamiento de aldea 2D, spritesheets, rasgos y animaciones `2px × 2px`.
5. `#1036` (`F3.2`) — Pulido de UI opaca responsive, storytelling y manual.
6. `#1037` (`F3.3`) — Catálogo SFX retro en `SoundEngine.ts` + mute/volumen persistente en `localStorage`.
7. `#1048` (`F3.5`) — Auditoría de contraste de badges y nombres en plaza con 16–20 jugadores en móvil.
8. `#1049` (`F3.6`) — UX móvil (teclado virtual en chat/pistas), acceso rápido a audio y anti doble clic en UI.
9. `#1038` (`F4.1`) — Endurecimiento anti-trampa, validación runtime de payloads, anti doble clic en servidor y TTL 30 min.
10. `#1039` (`F4.2`) — Integración final de arte, foco deslizante, UI definitiva y audio en Canvas 2D.
* **Gate Demo:** **`#1040` (`F4.3`) — DEMO LOCAL Lote 1** — `FINISH` (aprobada).

### Lote 2 — Pulido Narrativo, Fase 5 QA y Demo Pre-Release (`FINISH` — 4/4)
Aprobado completo (`4/4` en `FINISH`):
1. `#1047` (`F3.4`) — Unificar mensajes de error de servidor y ampliar catálogo a 8 categorías / 48 palabras.
2. `#1041` (`F5.1`) — Suite automatizada de integración Socket.IO y casos borde (`27/27` tests en verde).
3. `#1042` (`F5.2`) — Pruebas E2E en navegador móvil/escritorio y `docs/QA_BALANCE_REPORT.md`.
* **Gate Demo:** **`#1043` (`F5.3`) — Corrección a11y + DEMO LOCAL Lote 2 (Pre-Release)** — `FINISH` (aprobada).

### Lote 3 — Fase 6 Release (1 card IA + 1 Smoke Test / Cierre)
Desbloqueado tras aprobar `#1043` (`F5.3`):
1. `#1044` (`F6.1`) — Preparación Render (`render.yaml`, `/api/health` con RAM/uptime/jugadores, `trust proxy`, cierre graceful y `docs/RELEASE_RUNBOOK.md`) — `TO REVIEW`.
2. **`#1045` (`F6.2`) — Smoke Test sobre URL pública y cierre de Épica `#1025`** — Pendiente de `git push` y deploy manual en Render.
