// True TCG · v7 · shows push notifications and opens the right page when tapped
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const url = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/';
  // Always show the notification. iPhones switch off push for an app that receives one and
  // shows nothing, so any "don't alert me while I'm in the chat" filtering happens on the server.
  e.waitUntil(self.registration.showNotification(d.title || 'True TCG', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    // No tag: on iPhone a notification that replaces an older one with the same
    // tag arrives silently, so every alert is shown as a new one with sound.
    silent: false,
    data: { url },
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
