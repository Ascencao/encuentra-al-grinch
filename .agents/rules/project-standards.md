# Reglas del Proyecto: Encuentra al Grinch

Estas reglas aplican a todos los agentes especializados que trabajen en `C:\Users\mrodrigues\.gemini\antigravity\scratch\encuentra-al-grinch`.

## 1. Estándares Técnicos y Visuales
* **Pixel Art 2D puro (`2px × 2px`):** Prohibido introducir motores 3D, rotaciones suaves fuera de rejilla o desenfoques que rompan la estética pixelada.
* **Interfaz opaca:** Mantener paneles opacos de alto contraste, sin efecto glassmorphism ni bordes redondeados repetidos.
* **Sin base de datos:** Las salas viven solo en memoria RAM (`RoomStore.ts`) y expiran tras 30 minutos de inactividad.
* **100% automática:** El juego no requiere moderador humano; el anfitrión configura la sala y participa como jugador.

## 2. Regla de Lotes y Demo Local (Obligatoria)
* Agrupar cambios implementables en lotes de máximo **10 features**, o esperar la aprobación del boceto/plan antes de pasar de fase.
* Al cerrar cada lote o plan aprobado:
  1. Ejecutar `npm.cmd test` (todas las pruebas en verde).
  2. Ejecutar `npm.cmd run build` (cliente y servidor sin errores).
  3. Ejecutar `powershell -ExecutionPolicy Bypass -File scripts/run-demo.ps1 -CheckOnly` (o modo interactivo para Demo en `http://localhost:3000`).
  4. Presentar un informe breve a Rodmaru con los pasos mínimos de verificación local.

## 3. Control de Git y Recursos Externos
* **PROHIBIDO ejecutar `git push` automático:** Todos los cambios permanecen en la rama local dedicada (`feature/BV-<id>` o `fix/BV-<id>`) para que Rodmaru valide la Demo y realice el push manualmente.
* **PROHIBIDO crear o duplicar archivos en Ubuntu WSL** para scripts o configuraciones de este repositorio.

## 4. Documentación Viva en el Repositorio (Obligatoria)
* Todos los documentos generados en `docs/` (`GDD.md`, `NARRATIVE.md`, `VISUAL_STYLE_GUIDE.md`, `UI_WIREFRAMES.md`, `wireframes-visual.html`, `TECH_CONTRACT.md`, `ROADMAP_BATCHES.md`) y perfiles en `.agents/` permanecen versionados en el repositorio (local y remoto tras el `git push` manual de Rodmaru).
* Cada vez que una tarjeta modifique reglas de juego, narrativa, paleta/UI, eventos Socket.IO o hitos del roadmap, el agente responsable debe actualizar el documento correspondiente en `docs/` dentro del mismo lote.

## 5. Comunicación Técnica (ASD-STE100)
* Redactar reportes, documentación y comentarios en oraciones cortas (máximo 25 palabras), voz activa y terminología consistente.
* Separar hechos verificados en código/tests de supuestos pendientes de validación humana.
