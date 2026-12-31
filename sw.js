/* PWA: شبكة أولًا دائمًا (لا محتوى قديم)، والنسخة المخزنة فقط عند انقطاع الاتصال. طلبات Supabase وغيرها من النطاقات لا تُلمس */
const C = 'almatarid-fix96', V = C.slice(C.indexOf('-') + 1);
/* fix26: ملفات الفتح تُحفظ مع تثبيت العامل — كان المخزن يبقى فارغاً بعد أول زيارة وبعد كل تحديث، فلا تفتح الصفحة دون اتصال إلا بعد زيارة ثانية.
   إن تعذر الأساسي يفشل التثبيت ويبقى العامل السابق بمخزنه. */
const CORE = ['./', ...['css/style.css', 'js/config.js', 'js/api.js', 'js/app.js', 'js/pwa.js', 'js/photo-tools.js', 'js/sections.js'].map(f => f + '?v=' + V)];
const MORE = ['fonts/cairo-arabic.woff2', 'fonts/cairo-latin.woff2', 'logo-sq.webp', 'logo-sq-en.webp', 'verse-banner.webp', 'icons/favicon-64.png', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
/* fix75: قاموس الإنجليزية (js/en.js) يُحفظ مع التحديث لمن استعمل الإنجليزية فقط، فلا يُحمَّل على غيره */
const usedEnglish = () => caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys()).then(rs => rs.some(r => r.url.includes('/js/en.js')))))).then(a => a.some(Boolean)).catch(() => false);
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE).then(() => Promise.all(MORE.map(f => c.add(f).catch(() => {}))))
  .then(usedEnglish).then(u => u && c.add('js/en.js?v=' + V).catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== A).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') e.waitUntil(flushAcks().catch(() => {}));
  const key = r.mode === 'navigate' && new URL(r.url).pathname === new URL('./', location).pathname ? './' : r; /* الصفحة واحدة مهما كان الرابط (?p= ودعوة باسم ضيف) */
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, cp)).catch(() => {})); } return res; })
    .catch(() => caches.match(key).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match('./') : undefined)).then(m => m || Response.error())));
});

/* Web Push (E-01): عرض الإشعارات الواردة من خادم الإرسال الخارجي.
   لا إرسال من هنا إطلاقاً — الاشتراكات تُجمع في التطبيق، والإرسال يتم من
   خادم خارجي بمفتاح VAPID الخاص (tools/push-sender-example.mjs). */
/* fix45: إيصال من الجهاز نفسه. قبول خدمة الإشعارات لا يعني أن الإشعار وصل أو ظهر.
   الرمز عشوائي لكل إشعار ويصل داخله مشفّراً، والنداء كتابة فقط ولا يعيد أي بيانات */
try { self.window = self; importScripts('js/config.js?v=' + V); } catch (_) { /* بلا إعدادات: يظهر الإشعار بلا إيصال */ }
/* fix70: كان يُرسل مرة واحدة، فيضيع إن ظهر الإشعار قبل أن تصحو شبكة الجهاز من الخمول. الآن يُعاد مرتين، ثم يُحفظ ومعه وقت الظهور الفعلي حتى يعود الاتصال */
const A = 'almatarid-acks', ackPost = b => fetch(`${CFG.URL}/rest/v1/rpc/push_ack`, { method: 'POST', ...(self.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {}),
  headers: { apikey: CFG.KEY, Authorization: `Bearer ${CFG.KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => { if (r.status >= 500 || r.status === 429) throw new Error('ack ' + r.status); });
const pushAck = async (token, stage, info) => {
  if (!token || !self.CFG || !CFG.URL || CFG.DEMO) return;
  const b = { p_token: token, p_stage: stage, p_info: String(info || '').slice(0, 170) }, at = new Date().toISOString().slice(0, 19) + 'Z';
  for (const ms of [0, 5000, 20000]) {
    if (ms) { await new Promise(r => setTimeout(r, ms)); if (!b.p_info.includes(' @')) b.p_info += ' @' + at; }
    try { return await ackPost(b); } catch (_) { /* يُعاد */ }
  }
  try { await (await caches.open(A)).put(`./ack/${token}/${stage}`, new Response(JSON.stringify(b), { headers: { 'x-at': String(Date.now()) } })); await self.registration.sync.register('push-ack'); } catch (_) { /* بلا مزامنة خلفية: يُرسل عند فتح الموقع أو الإشعار التالي */ }
};
const flushAcks = async () => {
  if (!self.CFG || !CFG.URL || CFG.DEMO || !await caches.has(A)) return;
  const c = await caches.open(A);
  for (const q of await c.keys()) { const r = await c.match(q); if (r && Date.now() - r.headers.get('x-at') < 3 * 864e5) await ackPost(await r.json()); await c.delete(q); } /* الخادم يقبل الإيصال 3 أيام */
};
self.addEventListener('sync', e => { if (e.tag === 'push-ack') e.waitUntil(flushAcks()); });
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) {}
  const title = data.title || '🌳 أسرة آل مطارد';
  const body = data.body || 'تحديث جديد من شجرة العائلة';
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: 'icons/icon-192.png', /* بلا badge: الشعار غير شفاف فيظهر مربعاً أبيض في شريط أندرويد */
    data: { url: data.url || './', ack: data.ack }
  }).then(async () => {
    const list = await self.registration.getNotifications().catch(() => null);
    return pushAck(data.ack, 'shown', `${V} ${self.Notification ? Notification.permission : '?'} ${list ? list.length : '?'}`).then(flushAcks).catch(() => {});
  }, err => pushAck(data.ack, 'failed', `${V} ${err && err.message || err}`)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  /* الجولة 11 (ن-5): لا تفتح إلا روابط من المصدر نفسه — حمل الإشعار لا يُوثق به */
  let url = './';
  try { const u = new URL((e.notification.data && e.notification.data.url) || './', self.location.href); if (u.origin === self.location.origin) url = u.href; } catch (_) { /* رابط غير صالح — الصفحة الرئيسية */ }
  e.waitUntil(Promise.all([clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    /* fix81: كان يعيد إلى النافذة المفتوحة فقط؛ الآن يخبرها برابط الإشعار فتفتح موضوعه بلا إعادة تحميل */
    for (const c of list) { if ('focus' in c) return c.focus().then(w => (w || c).postMessage({ type: 'open-url', url })); }
    if (clients.openWindow) return clients.openWindow(url);
  }), pushAck(e.notification.data && e.notification.data.ack, 'clicked')]));
});
