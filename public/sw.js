/* ══════════════════════════════════════════════════════════════════════════
   Le Patator — Service Worker
   Caches static shell for instant loads & offline fallback
   Generates PNG app icons on-the-fly via OffscreenCanvas
   ══════════════════════════════════════════════════════════════════════════ */

const CACHE_NAME = 'patator-v1';

const STATIC_SHELL = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/icon.svg',
  '/manifest.json',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

async function renderIconPng(size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx    = canvas.getContext('2d');
  const s      = size;
  const cx     = s / 2;

  // PS2-dark background
  ctx.fillStyle = '#030312';
  ctx.fillRect(0, 0, s, s);

  // Blue glow ring
  const glow = ctx.createRadialGradient(cx, cx, s * 0.2, cx, cx, s * 0.5);
  glow.addColorStop(0, 'rgba(0, 68, 204, 0.4)');
  glow.addColorStop(1, 'rgba(0, 68, 204, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, s, s);

  // Potato body
  ctx.save();
  ctx.translate(cx, cx + s * 0.04);
  ctx.rotate(-0.14);

  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.29, s * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c49038';
  ctx.fill();

  // Eye whites
  ctx.fillStyle = '#f0f0f5';
  ctx.beginPath();
  ctx.arc(-0.095 * s, -0.075 * s, 0.068 * s, 0, Math.PI * 2);
  ctx.arc( 0.102 * s, -0.085 * s, 0.068 * s, 0, Math.PI * 2);
  ctx.fill();

  // Pupils
  ctx.fillStyle = '#111122';
  ctx.beginPath();
  ctx.arc(-0.078 * s, -0.060 * s, 0.036 * s, 0, Math.PI * 2);
  ctx.arc( 0.118 * s, -0.070 * s, 0.036 * s, 0, Math.PI * 2);
  ctx.fill();

  // Shine
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-0.063 * s, -0.074 * s, 0.013 * s, 0, Math.PI * 2);
  ctx.arc( 0.133 * s, -0.084 * s, 0.013 * s, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.beginPath();
  ctx.moveTo(-0.11 * s, 0.058 * s);
  ctx.quadraticCurveTo(0, 0.155 * s, 0.11 * s, 0.058 * s);
  ctx.strokeStyle = '#3a2010';
  ctx.lineWidth   = 0.026 * s;
  ctx.lineCap     = 'round';
  ctx.stroke();

  ctx.restore();

  const blob = await canvas.convertToBlob({ type: 'image/png' });
  return new Response(blob, {
    status: 200,
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (url.pathname === '/icon-192.png') { event.respondWith(renderIconPng(192)); return; }
  if (url.pathname === '/icon-512.png') { event.respondWith(renderIconPng(512)); return; }
  if (url.pathname === '/apple-touch-icon.png') { event.respondWith(renderIconPng(180)); return; }

  if (url.pathname.startsWith('/convert') || url.pathname.startsWith('/file/')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
