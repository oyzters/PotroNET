// PotroNET Service Worker — Online only, no cache
// All requests pass through to the network. If network fails, show offline page.

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sin conexión | PotroNET</title>
  <style>
    * { margin: 0; box-sizing: border-box; }
    body { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; padding: 2rem; background: #0b4fd6; color: #fff; font-family: system-ui, sans-serif; }
    h1 { font-size: 2.25rem; font-weight: 800; font-style: italic; }
    p { margin: 0.75rem 0 2rem; max-width: 34ch; font-size: 1.125rem; line-height: 1.5; }
    button { align-self: flex-start; min-height: 48px; padding: 0 1.5rem; border: 0; border-radius: 10px 4px; corner-shape: bevel round; background: #fff; color: #0c1a33; font: 600 1rem system-ui, sans-serif; cursor: pointer; }
  </style>
</head>
<body>
  <h1>Sin conexión</h1>
  <p>No hay internet en este momento. Revisa tu red y vuelve a intentar.</p>
  <button onclick="location.reload()">Reintentar</button>
</body>
</html>`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Only handle top-level navigation requests for offline fallback.
  // Everything else (XHR, fetch, cross-origin uploads, etc.) goes straight to
  // the network without the SW re-issuing it, which would strip headers and
  // break cross-origin PUTs like R2 presigned URLs.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(OFFLINE_HTML, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      })
    );
  }
});

// Web Push
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'PotroNET', body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'PotroNET';
  const options = {
    body: payload.body || '',
    badge: payload.badge || '/brand/badge-96.png',
    tag: payload.tag || 'potronet',
    data: { url: payload.url || '/', ...(payload.data || {}) },
  };
  // Only set icon if explicitly provided — otherwise Android uses the PWA
  // manifest icon alone, avoiding a duplicate "source" logo on the right.
  if (payload.icon) options.icon = payload.icon;

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    (async () => {
      const allClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        if ('focus' in client) {
          try {
            await client.focus();
            if ('navigate' in client) await client.navigate(targetUrl);
            return;
          } catch {
            // fallthrough to openWindow
          }
        }
      }
      if (clients.openWindow) await clients.openWindow(targetUrl);
    })()
  );
});
