# Wireframes e Inventario de Pantallas UI/UX — Encuentra al Grinch

**Versión:** 1.0 (Auditada contra `App.tsx`, `HomeAndLobby.tsx`, `GameHud.tsx`, `RulesModal.tsx`, `NotFoundPage.tsx`)  
**Propietario:** `ui-ux-designer`

---

## 1. Principios de Interfaz
* **Superficies opacas:** Paneles `pixel-panel` con borde sólido pixelado y alto contraste sobre el lienzo `VillageScene2D`.
* **Canvas persistente:** `VillageScene2D` permanece fijo en capa base (`z-0`, `fixed inset-0`) en todas las pantallas.
* **Sincronización de URL:** El query param `?sala=<CODE>` se mantiene actualizado al crear o unirse a una sala.

## 2. Mapa de Pantallas y Estados

```text
/ (raíz)
├── Sin sala activa
│   ├── ReconnectingSkeleton (si hay sesión recuperable en curso)
│   └── HomeScreen (crear sala / unirse con código / abrir Manual)
├── Con sala activa
│   ├── GameHud (barra superior: código, fase, temporizador, sonido, manual, chat, acciones)
│   ├── phase === 'LOBBY'           -> LobbyOverlay (lista jugadores, ajustes anfitrión, expulsar, iniciar)
│   ├── phase === 'ROLE_REVEAL'     -> RoleStorytellingModal (3 pasos animados + botón Listo)
│   ├── phase === 'DAY_CLUES'       -> Panel de envío de pista + listado de pistas
│   ├── phase === 'DAY_DEBATE'      -> Chat en vivo + botón Listo
│   ├── phase === 'NIGHT_ACTIONS'   -> Selector de objetivo en plaza + adivinanza de palabra (Grinch)
│   ├── phase === 'MORNING_NARRATION' -> Reporte matutino + foco en plaza + botón Listo
│   └── phase === 'GAME_OVER'       -> ResultCinematicOverlay (ganador, roles revelados, reiniciar/cerrar)
├── Modal global: RulesModal (carpeta con pestañas Grinch, Santa, Duende, Reno, Rondas)
└── Cualquier otra ruta -> NotFoundPage (HTTP 404 con regreso al inicio)
```

## 3. Rutas de Previsualización Interna (Desarrollo / QA)
* `/?preview=animations` → `CinematicGalleryPreview` (cinemáticas de victoria/derrota).
* `/?preview=expert` → `ExpertPreviewGallery` (galería de personajes y rasgos).
* `/?preview=404` → `NotFoundProposalsPreview`.
* `/?preview=reconnecting` → `ReconnectingSkeleton` con código de ejemplo.

## 4. Wireframe Conceptual — Escritorio vs. Móvil

### Escritorio (`>= 1024px`)
```text
+-------------------------------------------------------------------+
| [CODIGO] [FASE + RONDA] [00:45]            [AUDIO] [REGLAS] [SALIR]|
+-------------------------------------------------+-----------------+
|                                                 | PANEL DE FASE / |
|         CANVAS 2D: PLAZA CIRCULAR NEVADA        | CHAT / PISTAS / |
|       (Aldea + Árbol Central + Foco 2px)        | ACCIÓN NOCTURNA |
|                                                 |                 |
+-------------------------------------------------+-----------------+
```

### Móvil (`360×640` / `390×844`)
```text
+-------------------------------+
| [COD] [FASE] [0:45] [🔊] [?]  |
+-------------------------------+
|    CANVAS 2D PLAZA NEVADA     |
|     (interacción táctil)      |
+-------------------------------+
| PANEL INFERIOR OPACO          |
| (Acción activa / Chat / Listo)|
+-------------------------------+
```

## 5. Pendientes de Pulido UI/UX (Fase 3 y Fase 5)
* Validar mediante prueba E2E en viewport `390×844` que el teclado virtual móvil no oculte el campo de chat ni el botón de envío de pista.
* Verificar acceso rápido a control de volumen/mute y confirmación visual de doble clic evitado en botones críticos.
