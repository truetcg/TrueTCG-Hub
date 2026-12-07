// True TCG · v6 · shows push notifications and opens the right page when tapped
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const url = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/';
  const isChat = /[?&]go=Chat\b/.test(url);
  // Ask each open window which page it is on (answers within a moment; no answer counts as "not on chat")
  const pageOf = (c) => new Promise((res) => {
    try {
      const ch = new MessageChannel();
      const t = setTimeout(() => res(''), 400);
      ch.port1.onmessage = (m) => { clearTimeout(t); res((m.data && m.data.page) || ''); };
      c.postMessage({ q: 'page' }, [ch.port2]);
    } catch (_) { res(''); }
  });
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
    // Chat alerts are skipped only while the member is looking at the Chat page itself.
    if (isChat) {
      const vis = list.filter((c) => c.visibilityState === 'visible');
      const pages = await Promise.all(vis.map(pageOf));
      if (pages.includes('Chat')) return;
    }
    return self.registration.showNotification(d.title || 'True TCG', {
      body: d.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      // No tag: on iPhone a notification that replaces an older one with the same
      // tag arrives silently, so every alert is shown as a new one with sound.
      silent: false,
      data: { url },
    });
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.startsWith(self.location.origin) && 'focus' in c) { c.postMessage({ go: url }); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
