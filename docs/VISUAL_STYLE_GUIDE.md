# Guía Visual Pixel Art 2D y Audio — Encuentra al Grinch

**Versión:** 1.1 (Actualizada con aclaración de interpolación y trazabilidad en `#1037` y `#1048`)  
**Propietarios:** `pixel-artist-level-designer` + `sound-designer`

---

## 1. Estándar Pixel Art 2D Estricto
* **Escala base obligatoria:** `PIXEL_SIZE = 2` (`2px × 2px` de pantalla por píxel lógico).
* **Molde de personaje:** `44 × 64` píxeles lógicos (`88 × 128` CSS px).
* **Vistas soportadas:** 4 orientaciones ortogonales (`front`, `right`, `back`, `left`).
* **Prohibiciones técnicas:** Cero motores 3D, cero rotaciones fuera de rejilla y **cero interpolación suave** (`ctx.imageSmoothingEnabled = false` y `image-rendering: pixelated`).

### ¿Qué es la "interpolación suave" y por qué se prohíbe?
Cuando el navegador dibuja o agranda gráficos en Canvas 2D, activa por defecto un filtro de suavizado (interpolación bilinear) pensado para fotografías. En pixel art, ese filtro mezcla colores vecinos y vuelve borrosos los bordes de los píxeles. Al desactivarla (`imageSmoothingEnabled = false`), cada píxel `2px × 2px` conserva bordes perfectamente nítidos y definidos como un juego retro de 16-bit.

## 2. Paleta de Colores Oficial

| Grupo | Tokens principales (Hex) | Uso |
| :--- | :--- | :--- |
| **Noche y Tinta** | `#0e071a` (`ink`), `#140920` (`eyeDk`), `#2a3272` (`pants`) | Contornos pixelados, fondo nocturno y contraste alto. |
| **Nieve y Luz** | `#ffffff`, `#ecf6ff`, `#bad0ea`, `#8ea4c2` | Terreno nevado, cabañas y sombreado frío. |
| **Acentos UI** | `#f7c948` (dorado), `#3df2e6` (cian), `#ff5466` / `#d81e38` (rojo) | Foco deslizante, badges, encabezados y alertas. |
| **Roles** | Grinch `#58ce52` / `#90f06c`, Santa `#e83b4a`, Duende `#26ac74` / `#2ec4b6`, Reno `#b87244` / `#d9823b` | Trajes especiales, retratos (`RoleFace`) y cinemáticas. |

## 3. Composición de la Aldea (`circularPlaza2D.ts` y `VillageScene2D.tsx`)
* **Escenario:** Plaza circular nevada centrada en el árbol navideño, rodeada por cabañas nevadas, pasarela adoquinada con baranda, faroles cálidos y horizonte nocturno iluminado.
* **Capacidad:** Posicionamiento circular soportando hasta **20 personajes simultáneos** sin pérdida de identidad visual.
* **Foco deslizante:** Destaca al jugador seleccionado o al jugador protagonista del reporte matutino (`highlightedPlayerId`).

## 4. Catálogo de Rasgos Aleatorios (`AvatarTraits` — Base v1)
> **Nota de evolución:** Este catálogo refleja la versión base implementada en `shared/catalog.ts` y se refinará y estandarizará en una iteración posterior (Fase 3 — `#1035`).

* **Estilos de cabello (3):** `p1_bob`, `p2_despeinado`, `p3_afro` (sin opción calva).
* **Colores de cabello (4):** `rojizo`, `castano_oscuro`, `rubio`, `blanco`.
* **Accesorios de cabeza (9):** `ninguno`, `gorro_rojo`, `gorro_verde`, `orejeras_azules`, `gorro_amarillo`, `corona_muerdago`, `diadema_reno`, `aureola_luces`, `sombrero_copa`.
* **Rasgos faciales (5):** `lentes_negros`, `nariz_roja`, `mejillas_rosadas`, `gafas_esqui`, `gafas_sol`.
* **Prendas de cuello/torso (8):** `bufanda_rayas`, `sueter_azul`, `sueter_verde`, `sueter_amarillo`, `parka_piel`, `cardigan_camisa`, `chaleco_puffer`, `overol_invernal`.
* **Consistencia:** El servidor genera rasgos únicos por jugador al ingresar y los preserva intactos entre partidas de la misma sala.

## 5. Diseño Sonoro Retro (`SoundEngine.ts` — Web Audio API)
Síntesis 100% procedural (cero archivos MP3/WAV externos) con desbloqueo automático en `touchstart` / `pointerdown`:

| Método | Evento asociado | Onda / Carácter |
| :--- | :--- | :--- |
| `clayTap()` | Selección de botón o sprite | Square blip agudo (`60 ms`) |
| `stepSwipe()` | Avance en manual o storytelling | Triangle + square deslizado |
| `confirmBell()` | Confirmación de pista o acción | Campana 16-bit (`square` + `triangle`) |
| `nightFall()` | Inicio de fase nocturna | Swell descendente grave |
| `dawnChime()` | Amanecer / narración | Arpegio ascendente cálido |
| `duendeSave()` | Salvación del Duende | Arpegio chispeante `square` |
| `eliminatedThud()` | Eliminación de jugador | Caída retro grave |
| `timerTick()` | Últimos 10 segundos | Tick corto (`45 ms`) |
| `chatPing()` | Mensaje de chat no leído | Ping suave de 2 notas |
| `victoryFanfare(isGrinch)` | Pantalla de fin de partida | Fanfarria grave (Grinch) o triunfal (Polo Norte) |

*(Nota: `emojiPop()` se retirará junto con `spectator:emoji` en `#1033` `F2.1`).*

## 6. Pendientes de Fase 3 — Trazabilidad en TepuyDesk
* **Card `#1037` (`F3.3`):** Persistir estado `muted` y control de volumen maestro en `localStorage` dentro de `SoundEngine.ts`.
* **Card `#1048` (`F3.5`):** Auditar contraste de badges y nombres en plaza con 16–20 jugadores en viewport móvil (`390×844`).
