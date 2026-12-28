/* TinyASR فارسی — service worker
 * 1) Adds COOP/COEP/CORP to responses so SharedArrayBuffer + WASM threads work on static hosts
 *    (GitHub Pages, Cloudflare Pages, localhost) even when the host cannot set headers itself.
 * 2) Cache-first offline shell + WASM.
 * 3) Same-origin model proxy + model cache (Hugging Face is fetched with CORS on cache misses).
 *
 * Engine code/API: dkaraush/tinyasr (GPL-3.0). Models: TelegramMessenger/TinyASR on Hugging Face.
 */
const SHELL_VERSION = 'v1';
const SHELL_CACHE = `tinyasr-fa-shell-${SHELL_VERSION}`;
const MODEL_CACHE = 'tinyasr-fa-models-v1';
const HF_BASE = 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/';
const ALLOWED_ASSETS = new Set([
  'en-fa.tzf.gz',
  'silero_vad.onnx.gz',
  'tinypar.tpar.gz',
]);

function scopeUrl() {
  return new URL('./', self.registration.scope);
}

function precacheUrls() {
  const base = scopeUrl();
  return [
    './',
    './index.html',
    './manifest.json',
    './icon.svg',
    './icon-192.png',
    './icon-512.png',
    './wasm/tinyasr.wasm',
    './wasm/tinyasr-relaxed.wasm',
    './wasm/tinyasr-mt.wasm',
    './wasm/tinyasr-mt-relaxed.wasm',
  ].map((p) => new URL(p, base).href);
}

function withIsolationHeaders(res) {
  if (!res || res.status === 0) return res; // opaque or error: unchanged
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function plainResponse(text, status = 503) {
  return new Response(text, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function assetNameFromUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const prefix = new URL('__models__/', scopeUrl()).href;
    if (url.origin !== self.location.origin || !url.href.startsWith(prefix)) return null;
    const path = url.pathname;
    const basePath = new URL('__models__/', scopeUrl()).pathname;
    if (!path.startsWith(basePath)) return null;
    return decodeURIComponent(path.slice(basePath.length));
  } catch {
    return null;
  }
}

async function handleModel(request) {
  const name = assetNameFromUrl(request.url);
  if (!name || !ALLOWED_ASSETS.has(name)) {
    return withIsolationHeaders(plainResponse('فایل درخواستی مجاز نیست.', 404));
  }

  const cache = await caches.open(MODEL_CACHE);
  const cached = await cache.match(request);
  if (cached) return withIsolationHeaders(cached);

  try {
    // The final Hugging Face CDN response sends `access-control-allow-origin: *`.
    // A CORS-mode fetch satisfies COEP: require-corp without needing a CORP header
    // on the cross-origin CDN response.
    const remote = await fetch(HF_BASE + name, {
      mode: 'cors',
      credentials: 'omit',
    });
    if (!remote.ok) {
      const status = remote.status === 404 ? 404 : 502;
      return withIsolationHeaders(plainResponse(`دانلود فایل ناموفق بود (${remote.status}).`, status));
    }
    return withIsolationHeaders(remote);
  } catch {
    return withIsolationHeaders(
      plainResponse('این فایل آفلاین ذخیره نشده است. برای دانلود یک‌بار به اینترنت وصل شوید.', 503),
    );
  }
}

async function handleNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  const indexUrl = new URL('index.html', scopeUrl()).href;
  const cached =
    (await cache.match(indexUrl)) ||
    (await cache.match(request, { ignoreSearch: true }));
  if (cached) return withIsolationHeaders(cached);

  try {
    return withIsolationHeaders(await fetch(request));
  } catch {
    return withIsolationHeaders(
      plainResponse('برنامه هنوز برای حالت آفلاین ذخیره نشده است. یک‌بار آنلاین بازش کنید.', 503),
    );
  }
}

async function handleStatic(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return withIsolationHeaders(cached);

  try {
    const response = await fetch(request);
    return withIsolationHeaders(response);
  } catch {
    return withIsolationHeaders(plainResponse('این بخش در حالت آفلاین در دسترس نیست.', 503));
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      const requests = precacheUrls().map((url) => new Request(url, { cache: 'reload' }));
      await cache.addAll(requests);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('tinyasr-fa-shell-') && key !== SHELL_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const syntheticPrefix = new URL('__models__/', scopeUrl()).href;
  if (url.origin === self.location.origin && url.href.startsWith(syntheticPrefix)) {
    event.respondWith(handleModel(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(handleStatic(request));
  }
});
