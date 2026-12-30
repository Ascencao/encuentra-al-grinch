# Roadmap de Ejecución por Lotes (Regla de 10 Features + Demo Local)

**Versión:** 1.0  
**Propietario:** `game-producer`  
**Épica TepuyDesk:** `#1025` (Board 60 — `Equipo de Desarrollo`)

---

## 1. Modelo Operativo
* **Ejecución automática con IA:** Las tarjetas con etiqueta `IA` se toman en secuencia respetando bloqueos (`Bloqueada por`) y perfiles definidos en `.agents/skills/`.
* **Intervención mínima de Rodmaru:** Solo en **4 checkpoints** (Aprobación de Preproducción, Demo Local Lote 1, Demo Local Lote 2 Pre-Release y Smoke Test / Release final).
* **Push manual:** Ningún agente ejecuta `git push`; cada Demo local deja la rama local compilada y validada para que Rodmaru revise y haga push.

## 2. Estado de Lotes y Cards Vinculadas

### Lote 0 — Infraestructura y Preproducción (Ejecutado automáticamente por IA)
| Card | Código | Perfil | Estado esperado tras este lote |
| :--- | :--- | :--- | :--- |
| `#1026` | `F0.1` | Sistema | Reglas `.agents/rules/` + 6 perfiles de Producto/Diseño/Arte/Audio. |
| `#1027` | `F0.2` | Sistema | 4 perfiles de Ingeniería/QA/DevOps + `grinch-orchestrator`. |
| `#1028` | `F0.3` | `devops-cloud-engineer` | Script `scripts/run-demo.ps1` + `npm run demo:check`. |
| `#1029` | `F1.1` | `game-designer` + `narrative-designer` | `docs/GDD.md` y `docs/NARRATIVE.md`. |
| `#1030` | `F1.2` | `pixel-artist-level-designer` + `ui-ux-designer` | `docs/VISUAL_STYLE_GUIDE.md` y `docs/UI_WIREFRAMES.md`. |
| `#1031` | `F1.3` | `backend` + `frontend` + `game-producer` | `docs/TECH_CONTRACT.md` y `docs/ROADMAP_BATCHES.md`. |
| **`#1032`** | **`F1.4`** | **GATE HUMANO (Rodmaru)** | **Aprobación del paquete de Preproducción.** |

### Lote 1 — Fases 2, 3 y 4 (7 cards de ejecución + 1 Demo Local — dentro del límite de 10 features)
Desbloqueado tras aprobar `#1032` (`F1.4`):
1. `#1033` (`F2.1`) — Alineación de servidor WebSocket con contrato técnico.
2. `#1034` (`F2.2`) — Validación de partida jugable completa y ajuste de flujo.
3. `#1035` (`F3.1`) — Refinamiento de aldea 2D, spritesheets y animaciones `2px × 2px` *(en paralelo con Fase 4)*.
4. `#1036` (`F3.2`) — Pulido de UI opaca responsive, storytelling y manual *(en paralelo con Fase 4)*.
5. `#1037` (`F3.3`) — Catálogo SFX retro en `SoundEngine.ts`, volumen y mute persistente *(en paralelo con Fase 4)*.
6. `#1038` (`F4.1`) — Endurecimiento anti-trampa, validación runtime de payloads, reconexión y TTL 30 min.
7. `#1039` (`F4.2`) — Integración final de arte, foco deslizante, UI definitiva y audio en Canvas 2D.
8. **`#1040` (`F4.3`) — DEMO LOCAL Lote 1** (`http://localhost:3000`) para validación de Rodmaru y `git push` manual.

### Lote 2 — Fase 5 QA, Balance y Pulido (2 cards IA + 1 Demo Pre-Release)
Desbloqueado tras validar `#1040` (`F4.3`):
1. `#1041` (`F5.1`) — Suite automatizada de integración Socket.IO y casos borde.
2. `#1042` (`F5.2`) — Pruebas E2E en navegador móvil/escritorio y reporte de balance.
3. **`#1043` (`F5.3`) — Correcciones finales + DEMO LOCAL Lote 2 (Pre-Release)** para validación y `git push` manual.

### Lote 3 — Fase 6 Release (1 card IA + 1 Smoke Test / Cierre)
Desbloqueado tras aprobar `#1043` (`F5.3`):
1. `#1044` (`F6.1`) — Preparación Render (`render.yaml`, `/api/health` con RAM y `docs/RELEASE_RUNBOOK.md`).
2. **`#1045` (`F6.2`) — Smoke Test sobre URL pública y cierre de Épica `#1025`.**
