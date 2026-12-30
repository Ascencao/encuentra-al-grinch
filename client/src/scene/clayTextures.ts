import * as THREE from 'three';

let cachedClayBump: THREE.CanvasTexture | null = null;

/**
 * Generates a subtle procedural thumbprint/plasticine bump texture so every
 * mesh looks like handcrafted matte stop-motion clay.
 */
export function getClayBumpTexture(): THREE.CanvasTexture {
  if (cachedClayBump) return cachedClayBump;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Subtle matte clay grain
    for (let i = 0; i < 1800; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 3.5;
      const shade = 112 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle sculpted thumbprint ridges
    ctx.strokeStyle = 'rgba(150,150,150,0.16)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 22; k += 1) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      for (let ring = 4; ring <= 16; ring += 4) {
        ctx.beginPath();
        ctx.arc(cx, cy, ring, 0, Math.PI * 1.3);
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  cachedClayBump = texture;
  return texture;
}
