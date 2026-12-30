---
name: grinch-orchestrator
description: >-
  Orquestador automático de la Épica #1025 (Encuentra al Grinch). Toma tarjetas
  etiquetadas con IA fase por fase según dependencias, delega cada tarea a su
  perfil especialista y ejecuta Demo local automática al completar cada lote de
  hasta 10 features o plan aprobado.
---

# Orquestador de Fases — Encuentra al Grinch (Épica `#1025`)

## Protocolo de Ejecución Automática
1. **Selección de tarjetas:** Lista las subtareas de la Épica `#1025` en TepuyDesk (`board_id: 60`) que tengan etiqueta `IA`, sin bloqueos activos (`Bloqueada por` en estado no finalizado) y que no sean un Gate humano exclusivo.
2. **Enrutamiento por perfil:** Carga el `SKILL.md` correspondiente al rol indicado en la tarjeta (o delega a subagentes con ese perfil cuando hay tareas paralelas en Fases 3 y 4).
3. **Ejecución en rama local:** Trabaja siempre sobre la rama local `feature/BV-1025` (o `feature/BV-<card_id>`), sin ejecutar nunca `git push`.
4. **Control de lote (regla de 10 features):**
   * Cuenta las features/tareas ejecutadas en el lote actual.
   * Al completar **10 features** o al cerrar una fase que requiera aprobación de plan/boceto (`F1.4`, `F4.3`, `F5.3`, `F6.2`), detiene el avance automático.
   * Ejecuta `powershell -ExecutionPolicy Bypass -File scripts/run-demo.ps1 -CheckOnly` (o modo servidor local en `http://localhost:3000`).
5. **Reporte mínimo y seguimiento en Épica `#1025`:**
   * Mueve las tarjetas completadas por IA a `TO REVIEW` con comentario nativo (`add_comment`, `as_agent: true`) indicando rama local, resumen funcional y pasos breves de prueba.
   * Actualiza los checklists maestros de progreso en la Épica `#1025` (`set_checklist_item`) cada vez que una subtarea se completa o aprueba en `FINISH`.
   * Informa a Rodmaru únicamente lo necesario para probar la Demo local y ejecutar `git push` manual.
