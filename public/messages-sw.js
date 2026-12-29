// Shows Lumi's phone messages, also when Lumi is closed.
self.addEventListener("push", (event) => {
  const { title, body, link } = event.data?.json()?.data ?? {};
  if (!title) return;
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: "/mail-icon.png", badge: "/mail-icon.png", tag: "lumi", data: link }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Only pages of Lumi itself.
  const link = String(event.notification.data ?? "/");
  const url = new URL(/^\/(?!\/)/.test(link) ? link : "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((open) => {
      const lumi = open[0];
      return lumi ? lumi.focus().then(() => lumi.navigate(url)).catch(() => self.clients.openWindow(url)) : self.clients.openWindow(url);
    }),
  );
});
