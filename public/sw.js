const CACHE = 'talabati-v4';

self.addEventListener('install', event => {
	event.waitUntil(
		caches.open(CACHE)
			.then(cache => cache.addAll(['/', '/manifest.webmanifest', '/icon.svg']))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', event => {
	event.waitUntil(
		caches.keys()
			.then(keys => Promise.all(
				keys
					.filter(key => key.startsWith('talabati-') && key !== CACHE)
					.map(key => caches.delete(key))
			))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', event => {
	const request = event.request;
	const url = new URL(request.url);

	if (request.method !== 'GET' || url.origin !== self.location.origin) return;

	const isAppSource = url.pathname === '/' || /\.(html|js|css)$/.test(url.pathname);

	if (isAppSource) {
		event.respondWith(
			fetch(request)
				.then(response => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(CACHE).then(cache => cache.put(request, copy));
					}
					return response;
				})
				.catch(() => caches.match(request))
		);
		return;
	}

	event.respondWith(
		caches.match(request)
			.then(cached => cached || fetch(request).then(response => {
				if (response.ok) {
					const copy = response.clone();
					caches.open(CACHE).then(cache => cache.put(request, copy));
				}
				return response;
			}))
	);
});
