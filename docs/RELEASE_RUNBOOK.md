# Runbook de Despliegue y Operación en Render — Encuentra al Grinch

**Versión:** 1.0 (Fase 6 — Release `#1044`)  
**Responsable:** `devops-cloud-engineer`  
**Rama fuente:** `feature/BV-1025` (fusionar a `main` antes del deploy productivo si corresponde)  
**Archivo Blueprint:** `render.yaml`

---

## 1. Arquitectura de Producción (HTTPS / WSS)

* **Servicio único:** Node.js 20 ejecuta Express 4 y Socket.IO 4 en el puerto asignado por `process.env.PORT`.
* **Terminación TLS:** Render gestiona HTTPS público y reenvía tráfico interno HTTP/WebSocket al contenedor.
* **Proxy y seguridad:** Express habilita `trust proxy = 1`, desactiva `x-powered-by` y envía cabeceras `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`.
* **Conexión cliente WSS:** `useGameStore.ts` invoca `io({ transports: ['websocket', 'polling'] })` sobre el mismo origen; los navegadores negocian `wss://` de forma automática en HTTPS y degradan a `polling` si una red corporativa bloquea WebSockets.
* **Cierre controlado:** el servidor captura `SIGTERM` y `SIGINT`, detiene timers activos (`watchdogTimer`, `gcTimer`, timers de fase) y cierra Socket.IO de forma ordenada.

---

## 2. Variables de Entorno

| Variable | Valor en Render | Obligatoria | Función |
| :--- | :--- | :--- | :--- |
| `NODE_VERSION` | `20` | Sí | Fija Node.js 20 LTS en build y runtime |
| `NODE_ENV` | `production` | Sí | Activa modo producción en Express/Node |
| `PORT` | *(Inyectado por Render)* | Automática | Puerto HTTP interno escuchado por el servidor |
| `CORS_ORIGIN` | *(Opcional, ej. `https://encuentra-al-grinch.onrender.com`)* | No | Restringe orígenes Socket.IO (separados por coma); si se omite, acepta el origen actual |

---

## 3. Procedimiento de Despliegue en Render

Ejecute los pasos en orden:

1. Verifique las pruebas y compilación local:
   ```powershell
   npm test
   npm run build
   ```
2. Revise el árbol Git local (`git status`) y realice su `git push` manual hacia el repositorio remoto.
3. Abra el panel de Render (`https://dashboard.render.com`).
4. Seleccione **New + -> Blueprint** y conecte el repositorio con `render.yaml` *(o dispare **Manual Deploy -> Deploy latest commit** si el servicio ya existe)*.
5. Espere la finalización de `npm install --include=dev && npm run build` y el arranque con `npm start`.
6. Verifique en los logs de Render el mensaje `[Encuentra al Grinch] Servidor en http://localhost:<PORT>`.
7. Consulte `GET https://<tu-servicio>.onrender.com/api/health` y confirme código HTTP `200` con `"ok": true`.

---

## 4. Monitoreo de `/api/health` y Alertas Operativas

### 4.1. Formato de Respuesta (`GET /api/health`)
```json
{
  "ok": true,
  "activeRooms": 1,
  "connectedPlayers": 8,
  "uptimeSec": 1420,
  "memoryMb": {
    "rss": 72.4,
    "heapUsed": 28.6,
    "heapTotal": 41.2
  },
  "timestamp": "2026-12-30T23:45:00.000Z"
}
```
* Cabecera fija: `Cache-Control: no-store`.

### 4.2. Umbrales de Alerta (Plan `free` — Límite 512 MB RAM)

| Indicador | Nivel Normal | Alerta Warning | Alerta Crítica | Acción Operativa |
| :--- | :--- | :--- | :--- | :--- |
| HTTP `/api/health` | `200 OK` (`ok: true`) | Latencia `> 3 s` (fuera de cold start) | Error `5xx` o timeout | Revisar logs de Render y reiniciar servicio |
| `memoryMb.rss` | `< 260 MB` | `>= 360 MB` sostenido `> 5 min` | `>= 440 MB` | Verificar `activeRooms` y `gcTimer` (TTL 30 min); considerar upgrade a plan `starter` |
| `memoryMb.heapUsed` | `< 180 MB` | `>= 260 MB` | `>= 320 MB` | Inspeccionar acumulación de salas o fugas de sockets |
| `activeRooms` | `0–50` | `> 80` salas simultáneas | `> 120` salas | Monitorear latencia de `broadcastRoomState` y CPU |

### 4.3. Configuración Recomendada de Monitor Externo
1. Configure un monitor HTTP (por ejemplo UptimeRobot, Better Stack o Postman Monitor) apuntando a `GET https://<tu-servicio>.onrender.com/api/health`.
2. Defina intervalo de verificación de `5 minutos` y aserción de estado `200` + texto `"ok":true`.
3. Active notificación por correo o canal de alertas ante 2 fallos consecutivos.

*(Nota operativa: en el plan `free` de Render, la instancia entra en suspensión tras 15 minutos sin tráfico HTTP entrante; la primera petición tras suspensión tarda entre 20 y 50 segundos de cold start.)*

---

## 5. Contingencia, Troubleshooting y Rollback

* **Salas cerradas tras reinicio o deploy:** el estado reside 100% en memoria RAM (`RoomStore`). Todo redeploy reinicia las salas activas; el cliente notifica el reinicio y ofrece crear o unirse a una nueva sala.
* **Desconexión al cambiar de aplicación en móvil:** el cliente ejecuta reconexión automática al recuperar visibilidad (`visibilitychange`, `focus`, `online`) mediante `room:reconnect`.
* **Bloqueo de WebSockets en red corporativa:** Socket.IO cae automáticamente a transporte `polling` sin perder funcionalidad.
* **Rollback inmediato en Render:**
  1. Abra el servicio `encuentra-al-grinch` en Render Dashboard.
  2. Ingrese a la pestaña **Events**.
  3. Ubique el último deploy estable y seleccione **Rollback to this deploy**.
  4. Verifique `GET /api/health` tras completar el rollback.

---

## 6. Checklist de Smoke Test Público (Cierre `#1045` — `F6.2`)

Una vez obtenida la URL pública HTTPS:

1. Consulte `GET <URL>/api/health` y valide `200 OK`, `ok: true`, `memoryMb.rss > 0` y `uptimeSec >= 0`.
2. Abra `<URL>` en escritorio (Chrome/Edge) y en teléfono real (o navegador móvil) verificando candado HTTPS y conexión `wss://` en DevTools -> Network -> WS.
3. Abra el `Manual del Polo Norte`, revise la pestaña `Elfo Oscuro` y verifique el volumen maestro persistente tras recargar.
4. Cree una sala desde escritorio, únase con 3 pestañas/teléfonos adicionales y complete una ronda (`Pistas` -> `Debate/Sospecha` -> `Noche` -> `Amanecer`).
5. Verifique `<URL>/ruta-inexistente` (HTTP `404` con página personalizada) y el retorno a Home.
6. Registre la URL pública en `#1045` y mueva `#1045` y la Épica `#1025` a `FINISH`.
