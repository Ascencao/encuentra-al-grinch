# Encuentra al Grinch (Aldea Pixel 2D · 2px × 2px)

Aplicación web multijugador en tiempo real (Node.js + TypeScript + Socket.IO + Canvas 2D Pixel Art).

* **Sin base de datos:** Las salas viven únicamente en memoria RAM y se eliminan automáticamente al cerrar la sala o tras 30 minutos de inactividad.
* **100% automática:** No requiere facilitador narrador; el anfitrión configura la sala y también juega.
* **Pixel Art 2D puro (`2px × 2px`, sin 3D ni rotación):** Estética nocturna violeta/cian/dorado con horizonte iluminado, cabañas nevadas, pasarela adoquinada con baranda, faroles, árbol navideño central, foco único deslizante, personajes 2D con rasgos aleatorios, interfaz opaca sin efecto cristal ni redondeados repetidos, storytelling animado, manual de reglas y sonido retro en cada gesto.

## Ejecución local (puerto único `3000`)

1. Compile cliente y servidor:
   ```powershell
   npm.cmd run build
   ```
2. Inicie el servidor local:
   ```powershell
   npm.cmd start
   ```
3. Abra `http://localhost:3000` en su navegador.

## Exponer a internet (Cloudflare Quick Tunnel)

```powershell
cloudflared tunnel --url http://localhost:3000
```

## Pruebas automatizadas

```powershell
npm.cmd test
```
