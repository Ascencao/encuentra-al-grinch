# Wireframes e Inventario de Pantallas UI/UX — Encuentra al Grinch

**Versión:** 1.1 (Sin rutas de preview internas, con bocetos visuales interactivos y trazabilidad en `#1049`)  
**Propietario:** `ui-ux-designer`

---

## 1. Bocetos Visuales de Pantallas (Abrir en Navegador)
Los bocetos visuales en alta fidelidad pixel art (Escritorio y Móvil lado a lado para todas las pantallas) están disponibles en:
* **`docs/wireframes-visual.html`** (abrir directamente en Chrome/Edge; 100% autocontenido, sin servidor requerido).

Pantallas incluidas en los bocetos visuales:
1. **Home:** Crear sala / Unirse con código / Abrir Manual de Reglas.
2. **Lobby:** Lista de jugadores, código compartible, configuración de tiempos y palabra secreta del anfitrión, botón Iniciar.
3. **Revelación de Rol (`ROLE_REVEAL`):** Modal storytelling animado de 3 pasos + botón Listo.
4. **Día — Pistas y Debate (`DAY_CLUES` / `DAY_DEBATE`):** Plaza 2D con panel lateral/inferior opaco para pistas, chat con colores únicos y acción activa.
5. **Noche (`NIGHT_ACTIONS`):** Selección directa de objetivo sobre la plaza + botón dedicado del Grinch para adivinar la palabra secreta.
6. **Amanecer y Fin de Partida (`MORNING_NARRATION` / `GAME_OVER`):** Foco deslizante sobre protagonista, reporte matutino y overlay de victoria/derrota con roles revelados.
7. **Manual de Reglas (`RulesModal`) y 404 (`NotFoundPage`).**

## 2. Principios de Interfaz
* **Superficies opacas:** Paneles `pixel-panel` con borde sólido pixelado y alto contraste sobre el lienzo `VillageScene2D`.
* **Canvas persistente:** `VillageScene2D` permanece fijo en capa base (`z-0`, `fixed inset-0`) en todas las pantallas.
* **Sincronización de URL:** El query param `?sala=<CODE>` se mantiene actualizado al crear o unirse a una sala.

## 3. Mapa de Pantallas y Estados

```text
/ (raíz)
├── Sin sala activa
│   ├── ReconnectingSkeleton (si hay sesión recuperable en curso)
│   └── HomeScreen (crear sala / unirse con código / abrir Manual)
├── Con sala activa
│   ├── GameHud (barra superior: código, fase, temporizador, audio, manual, chat, acciones)
│   ├── phase === 'LOBBY'             -> LobbyOverlay (lista jugadores, ajustes anfitrión, expulsar, iniciar)
│   ├── phase === 'ROLE_REVEAL'       -> RoleStorytellingModal (3 pasos animados + botón Listo)
│   ├── phase === 'DAY_CLUES'         -> Panel de envío de pista + listado de pistas
│   ├── phase === 'DAY_DEBATE'        -> Chat en vivo + botón Listo
│   ├── phase === 'NIGHT_ACTIONS'     -> Selector de objetivo en plaza + botón adivinar palabra (Grinch)
│   ├── phase === 'MORNING_NARRATION' -> Reporte matutino + foco en plaza + botón Listo
│   └── phase === 'GAME_OVER'         -> ResultCinematicOverlay (ganador, roles revelados, reiniciar/cerrar)
├── Modal global: RulesModal (carpeta con pestañas Grinch, Santa, Duende, Reno, Rondas)
└── Cualquier otra ruta -> NotFoundPage (HTTP 404 con regreso al inicio)
```

## 4. Pendientes de Pulido UI/UX — Trazabilidad en TepuyDesk
* **Card `#1049` (`F3.6`):**
  1. Validar en viewport móvil (`390×844`) que el teclado virtual no oculte el campo de chat ni el botón de envío de pista.
  2. Garantizar acceso rápido a control de volumen/mute y prevención visual de doble clic en botones críticos.
