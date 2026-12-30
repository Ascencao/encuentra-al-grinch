# Informe de QA, Pruebas E2E y Balance — Encuentra al Grinch

**Versión:** 1.0 (Lote 2 — Fase 5 Pre-Release)  
**Responsables:** `qa-engineer` + `game-designer`  
**Rama local:** `feature/BV-1025`  
**Cards vinculadas:** `#1041` (`F5.1`), `#1042` (`F5.2`), `#1043` (`F5.3`), `#1047` (`F3.4`)

---

## 1. Resumen Ejecutivo

El sistema cumple todos los criterios técnicos y funcionales del Lote 2 con cero errores bloqueantes.

| Dimensión | Estado | Evidencia Verificada |
| :--- | :--- | :--- |
| Pruebas unitarias (`GameEngine.test.ts`) | **PASS** | 24/24 casos en verde |
| Pruebas integración Socket.IO (`SocketIntegration.test.ts`) | **PASS** | 3/3 suites reales en verde |
| Compilación cliente + servidor (`npm run build`) | **PASS** | Vite + TypeScript con 0 errores |
| E2E navegador Desktop (`1280×800`) | **PASS** | 5/5 escenarios, 0 errores de consola |
| E2E navegador Mobile (`390×844`) | **PASS** | 4/4 escenarios, 0 desbordes horizontales |
| Catálogo de palabras (`shared/catalog.ts`) | **PASS** | 8 categorías / 48 palabras activas |

---

## 2. Cobertura de Pruebas Automatizadas (`F5.1` — `#1041`)

### 2.1. Suite Unitaria (`server/tests/GameEngine.test.ts` — 24 tests)
* **Distribución de roles (`B-01`):** valida 4–8 jugadores (sin `ELFO_OSCURO`), 9–12 y 13–20 jugadores (con `ELFO_OSCURO`).
* **Frecuencia de ataque `ELFO_OSCURO` (Modalidad `1B`):** verifica ataque en noches pares (9–12 jug.) y todas las noches (13–20 jug.), captura por Santa y herencia si el Grinch muere.
* **Voto de sospecha no letal (`B-02` / `B-06.3`):** valida asignación por mayoría simple y resultado vacío en empate (`wasTie: true`, `suspectedPlayerId: null`).
* **Adivinanza de palabra (`B-04`):** confirma ejecución en `DAY_DEBATE` y `NIGHT_ACTIONS`, victoria inmediata en acierto y derrota inmediata del bando malvado en fallo.
* **Privacidad del Duende (`B-05`):** confirma que `MORNING_NARRATION` nunca revela identidad ni objetivo protegido.
* **Reglas de cierre (`B-06`):** confirma victoria técnica `GRINCH_INACTIVE` tras 2 noches sin ataque malvado y prioridad de victoria del Grinch si elimina a Santa sin protección.
* **Seguridad y saneamiento (`F4.1`):** verifica ausencia de `spectator:emoji`, saneamiento de payload privado, anti doble clic y expiración TTL de salas.

### 2.2. Suite de Integración Socket.IO (`server/tests/SocketIntegration.test.ts` — 3 suites)
1. **Desconexión de anfitrión y reconexión real:** desconecta el socket anfitrión, verifica transferencia automática de liderazgo y valida recuperación de sesión mediante `room:reconnect`.
2. **Empate de sospecha, rate-limiting y payloads malformados:** ejecuta empate 2v2 en `DAY_DEBATE`, envía doble clic rápido (bloqueado por servidor) e inyecta payloads inválidos sin caídas.
3. **Límite de 20 jugadores y endpoint de salud:** llena una sala con 20 clientes simultáneos, rechaza al jugador 21, valida asignación de `ELFO_OSCURO` y verifica respuesta HTTP 200 de `GET /api/health`.

---

## 3. Verificación E2E en Navegador (`F5.2` — `#1042`)

Pruebas ejecutadas sobre compilación de producción servida en `http://localhost:3001`.

### 3.1. Escritorio (`1280×800`)
| ID | Escenario | Resultado | Detalle Verificado |
| :--- | :--- | :--- | :--- |
| `A1` | Carga de Home y assets | **PASS** | HTTP 200, 0 errores de consola, 0 peticiones fallidas |
| `A2` | Manual del Polo Norte y `Elfo Oscuro` | **PASS** | 6 pestañas y 3 sub-pestañas visibles sin recorte de texto |
| `A3` | Creación de sala (`TesterQA`) | **PASS** | Código de sala, lista de jugadores y controles de anfitrión operativos |
| `A4` | Presets, audio HUD y ausencia de emoji espectador | **PASS** | Presets `Rápida`/`Estándar`/`Relajada`/`Personalizada` activos; volumen (`35`) y silencio (`0`) persistentes tras recarga completa (`grinch_audio_volume`, `grinch_audio_muted`); 0 botones de emoji espectador |
| `A5` | Página 404 personalizada (`/ruta-inexistente`) | **PASS** | HTTP 404 con `NotFoundPage` y retorno limpio a Home |

### 3.2. Móvil (`390×844`)
| ID | Escenario | Resultado | Detalle Verificado |
| :--- | :--- | :--- | :--- |
| `B1` | Carga móvil de Home | **PASS** | HTTP 200, 0 errores de consola |
| `B2` | Encuadre sin desborde horizontal | **PASS** | `body` y `#root` exactos en `390px`, controles dentro del viewport |
| `B3` | Manual móvil y pestañas horizontales | **PASS** | Navegación por pestañas horizontales, lectura de `Elfo Oscuro` y cierre limpios |
| `B4` | Creación de sala y Lobby móvil (`MobileQA`) | **PASS** | `Roles` y `Ajustes` operan con scroll vertical interno sin solapamiento ni desborde horizontal |

---

## 4. Hallazgos Priorizados y Correcciones (`F5.3` — `#1043`)

| Prioridad | Hallazgo | Estado | Acción Aplicada |
| :--- | :--- | :--- | :--- |
| **P0 / P1 (Bloqueante)** | Ninguno detectado | **CERRADO** | Cero errores de runtime, consola o layout |
| **P3 (Accesibilidad)** | El modal `RulesModal` no exponía `role="dialog"` ni `aria-modal="true"` en el árbol de accesibilidad | **CORREGIDO** | Se agregaron `role="dialog"`, `aria-modal="true"` y `aria-labelledby="rules-modal-title"` en `client/src/components/RulesModal.tsx` |
| **Info** | Con sala activa en sesión, `Volver al Polo Norte` desde 404 redirige a la sala abierta | **ESPERADO** | Comportamiento intencional para proteger sesiones activas ante navegación accidental |
| **Info** | En `390px`, la pestaña `Rondas` requiere desplazamiento horizontal dentro de la barra de pestañas del manual | **ACEPTABLE** | Contenedor diseñado con `overflow-x-auto` para preservar tamaño táctil en móviles |

---

## 5. Análisis de Balance por Rango de Jugadores (`B-01` a `B-06`)

| Rango | Composición de Roles | Ritmo de Ataque Malvado | Evaluación de Balance |
| :--- | :--- | :--- | :--- |
| **4–8 jugadores** | 1 Grinch, 1 Santa, 1 Duende, 1–5 Renos | 1 ataque/noche (Grinch) | **Balanceado.** La protección del Duende (sin repetir objetivo) y la pista de sospecha evitan partidas instantáneas. |
| **9–12 jugadores** | 1 Grinch, 1 Elfo Oscuro, 1 Santa, 1 Duende, 5–8 Renos | Grinch cada noche + Elfo Oscuro en noches pares (`1B`) | **Balanceado.** Evita doble baja desde la Noche 1 y compensa el mayor número de votos e información del Polo Norte. |
| **13–20 jugadores** | 1 Grinch, 1 Elfo Oscuro, 1 Santa, 1 Duende, 9–16 Renos | Grinch cada noche + Elfo Oscuro cada noche (`1B`) | **Balanceado.** Mantiene duración ágil de 10–15 minutos pese al tamaño de sala; Santa puede capturar al Elfo Oscuro. |

### Controles Anti-Estancamiento Verificados
* **Inactividad malvada (`B-06.1`):** 2 noches consecutivas sin ataque válido activan `GRINCH_INACTIVE` (victoria `POLO_NORTE`).
* **Riesgo de adivinanza (`B-04`):** `grinch:guessWord` otorga victoria instantánea al acertar, pero derrota inmediata al fallar (impide fuerza bruta).
* **Prioridad nocturna (`B-06.2`):** si el Grinch elimina a Santa la misma noche que Santa descubre al Grinch (sin protección del Duende), prevalece la victoria del Grinch.
* **Variedad léxica (`F3.4`):** 48 palabras en 8 categorías reducen repetición entre rondas consecutivas.

*(Nota factual: el balance anterior está verificado en lógica de motor y simulación automatizada; la calibración fina de tiempos por grupo humano requiere validación en playtest real.)*

---

## 6. Guía Breve de Playtesting Humano (Demo Pre-Release)

Ejecute los siguientes pasos sobre `http://localhost:3001`:

1. Abra el enlace en escritorio y móvil (o modo responsive `390×844`).
2. Abra el `Manual del Polo Norte` y valide la pestaña `Elfo Oscuro` y el cierre con el botón `X`.
3. Cree una sala, cambie entre presets (`Rápida`, `Estándar`, `Relajada`) y ajuste el volumen maestro en la esquina superior derecha.
4. Recargue la página y verifique que el volumen y el estado de silencio persisten.
5. Abra 3 pestañas adicionales (4 jugadores mínimo), inicie partida y verifique pistas con las nuevas categorías del catálogo, voto de sospecha (incluyendo empate) y ciclo Noche -> Amanecer.
6. Confirme que no existen controles de emojis para espectadores.
