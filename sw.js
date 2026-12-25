/* PWA: شبكة أولًا دائمًا (لا محتوى قديم)، والنسخة المخزنة فقط عند انقطاع الاتصال. طلبات Supabase وغيرها من النطاقات لا تُلمس */
const C = 'almatarid-fix43', V = C.slice(C.indexOf('-') + 1);
/* fix26: ملفات الفتح تُحفظ مع تثبيت العامل — كان المخزن يبقى فارغاً بعد أول زيارة وبعد كل تحديث، فلا تفتح الصفحة دون اتصال إلا بعد زيارة ثانية.
   إن تعذر الأساسي يفشل التثبيت ويبقى العامل السابق بمخزنه. */
const CORE = ['./', ...['css/style.css', 'js/config.js', 'js/api.js', 'js/app.js', 'js/pwa.js'].map(f => f + '?v=' + V)];
const MORE = ['logo.jpg', 'verse-banner.png', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE).then(() => Promise.all(MORE.map(f => c.add(f).catch(() => {}))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const key = r.mode === 'navigate' && new URL(r.url).pathname === new URL('./', location).pathname ? './' : r; /* الصفحة واحدة مهما كان الرابط (?p= ودعوة باسم ضيف) */
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, cp)).catch(() => {})); } return res; })
    .catch(() => caches.match(key).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match('./') : undefined)).then(m => m || Response.error())));
});

/* Web Push (E-01): عرض الإشعارات الواردة من خادم الإرسال الخارجي.
   لا إرسال من هنا إطلاقاً — الاشتراكات تُجمع في التطبيق، والإرسال يتم من
   خادم خارجي بمفتاح VAPID الخاص (tools/push-sender-example.mjs). */
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) {}
  const title = data.title || '🌳 أسرة آل مطارد';
  const body = data.body || 'تحديث جديد من شجرة العائلة';
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    data: { url: data.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  /* الجولة 11 (ن-5): لا تفتح إلا روابط من المصدر نفسه — حمل الإشعار لا يُوثق به */
  let url = './';
  try { const u = new URL((e.notification.data && e.notification.data.url) || './', self.location.href); if (u.origin === self.location.origin) url = u.href; } catch (_) { /* رابط غير صالح — الصفحة الرئيسية */ }
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (clients.openWindow) return clients.openWindow(url);
  }));
});
