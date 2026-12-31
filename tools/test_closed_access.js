#!/usr/bin/env node
// اختبار انحدار: لا بيانات دون رمز صحيح. يشغّل الموقع محلياً بخادم وهمي «مفتوح» يعطي الزائر كل شيء،
// ويتأكد أن الموقع لا يطلب ولا يعرض شيئاً. كل طلب خارجي يُعترض، فلا يصل شيء إلى الإنتاج.
// التشغيل: node tools/test_closed_access.js   (يحتاج Playwright)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const GOOD = 'good-code-123';
const MARK = 'علامة-فرد-سري';
const members = [{ id: 'm1', full_name: MARK, gender: 'male', father_id: null, birth_order: 1, is_alive: true, city: 'علامة-مدينة' }];
const bundle = role => ({ ok: true, role, members, wives: [], events: [{ id: 'e1', title: 'علامة-مناسبة', event_date: '2030-01-01' }], branches: [] });
const PUBLIC = ['get_feature_flags', 'get_access_mode', 'app_caps']; // لا تحمل بيانات عائلية (app_caps: أي دوال الخادم موجودة)
let pass = 0; const bad = [];
const ok = (c, name, got) => { if (c) { pass++; console.log('  ✅ ' + name); } else { bad.push(name); console.log('  ❌ ' + name + (got === undefined ? '' : ' ← ' + JSON.stringify(got))); } };
const serve = () => new Promise(res => {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  s.listen(0, '127.0.0.1', () => res({ s, url: `http://127.0.0.1:${s.address().port}/` }));
});

(async () => {
  const { s, url } = await serve();
  const br = await chromium.launch();
  const open = async ({ mode = 'open', saved, width = 390 } = {}) => {
    const ctx = await br.newContext({ serviceWorkers: 'block', viewport: { width, height: 844 } });
    const calls = [], errs = [], state = { mode };
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (u.startsWith(url)) return route.continue();
      const m = u.match(/\/rest\/v1\/rpc\/(\w+)/);
      if (!m || state.mode === 'offline') return route.abort();
      const a = route.request().postDataJSON() || {}, code = a.p_code || a.p_passcode || null;
      calls.push({ fn: m[1], code });
      let r = { success: true, ok: true, items: [] };
      if (m[1] === 'get_bundle') r = code === GOOD ? bundle('family') : state.mode === 'open' ? bundle('visitor') : { ok: false, error: 'code_required' };
      else if (m[1] === 'app_user_login') r = { success: false, message: 'رمز غير صحيح' };
      else if (m[1] === 'get_family_state_v2' || m[1] === 'get_council_state') r = { success: true, state: {} };
      else if (m[1] === 'get_feature_flags') r = { success: true, visible: [], pinned: [] };
      route.fulfill({ json: r });
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(c => { localStorage.setItem('almatarid_identity_skip', '1'); if (c && !sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); sessionStorage.setItem('code', c); } }, saved || null);
    await p.goto(url); await p.waitForTimeout(1800);
    const see = () => p.evaluate(() => ({ text: document.body.innerText + [...document.querySelectorAll('[title],[aria-label]')].map(e => e.title + (e.getAttribute('aria-label') || '')).join(' '), gate: !!document.querySelector('#gate')?.open, wide: document.documentElement.scrollWidth > innerWidth + 1 }));
    const cached = () => p.evaluate(async () => JSON.stringify(await loadCachedBundle()));
    const submit = async code => { await p.evaluate(() => { if (!document.querySelector('#gate').open) showGate(); }); await p.fill('#code', code); await p.click('#gate-form button[type="submit"]'); await p.waitForTimeout(1800); };
    return { ctx, p, calls, errs, state, see, cached, submit };
  };
  const dataCalls = calls => calls.filter(c => !PUBLIC.includes(c.fn)).map(c => c.fn);

  for (const width of [390, 820, 1280]) {
    // (أ) و(ب): الخادم مفتوح للزائر، والموقع مع ذلك لا يطلب ولا يعرض
    let t = await open({ width });
    let v = await t.see();
    ok(v.gate && !v.text.includes('علامة-'), `${width}: زائر بلا رمز — بوابة الرمز ولا بيانات، مع خادم «مفتوح»`, v.text.slice(0, 80));
    ok(dataCalls(t.calls).length === 0, `${width}: ولا يُطلب من الخادم أي بيانات بلا رمز`, dataCalls(t.calls));
    await t.submit('wrong-code-999'); v = await t.see();
    ok(v.gate && !v.text.includes('علامة-'), `${width}: رمز خاطئ — رد «زائر» يُعامل رفضاً كاملاً`, v.text.slice(0, 80));
    ok(await t.p.evaluate(() => !sessionStorage.getItem('code') && !localStorage.getItem('almatarid_code') && !document.querySelector('.who')), `${width}: ولا يُحفظ الرمز الخاطئ`);
    ok(!(await t.cached()).includes('علامة-'), `${width}: ولا تُخزَّن نسخة على الجهاز`);
    // (ج) الرمز الصحيح
    await t.submit(GOOD); v = await t.see();
    ok(!v.gate && v.text.includes(MARK), `${width}: الرمز الصحيح يستلم الشجرة كالمعتاد`, v.text.slice(0, 80));
    ok(!v.wide && t.errs.length === 0, `${width}: بلا فيض أفقي ولا أخطاء JS`, t.errs);
    await t.ctx.close();
  }

  // رمز محفوظ لم يعد صالحاً والخادم مفتوح
  let t = await open({ saved: 'old-code-000' });
  let v = await t.see();
  ok(v.gate && !v.text.includes('علامة-'), 'رمز محفوظ قديم: بوابة ولا بيانات', v.text.slice(0, 80));
  await t.ctx.close();

  // نسخة زائر بقيت على الجهاز من أيام الرابط المفتوح
  for (const offline of [false, true]) {
    t = await open({});
    await t.p.evaluate(async b => { S.code = ''; await cacheBundle(b); }, bundle('visitor'));
    ok((await t.cached()).includes('علامة-'), 'تمهيد: نسخة زائر محفوظة على الجهاز');
    if (offline) t.state.mode = 'offline';
    await t.p.reload(); await t.p.waitForTimeout(1800); v = await t.see();
    ok(v.gate && !v.text.includes('علامة-') && !(await t.cached()).includes('علامة-'), `نسخة زائر قديمة (${offline ? 'دون اتصال' : 'باتصال'}): لا تُعرض وتُمسح`);
    await t.ctx.close();
  }

  // صاحب الرمز دون اتصال يبقى يرى نسخته
  t = await open({ mode: 'closed' }); await t.submit(GOOD);
  t.state.mode = 'offline'; await t.p.reload(); await t.p.waitForTimeout(2500); v = await t.see();
  ok(v.text.includes(MARK), 'صاحب الرمز دون اتصال يرى نسخته المحفوظة كما كان', v.text.slice(0, 80));
  await t.ctx.close();

  // الملف العام لا يحمل سجل أسماء ولا خيار فتح
  const app = ['js/app.js', 'js/sections.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  ok(!/holderName:\s*'[^']+'/.test(app), 'لا أسماء أصحاب مناصب مكتوبة في الملف العام');
  ok(!/\['open_link'/.test(app) && !/p_mode:\s*d\./.test(app), 'لا خيار «رابط مفتوح» في إعدادات المالك');

  await br.close(); s.close();
  console.log(`الانحدار على الموقع: نجح ${pass} من ${pass + bad.length}` + (bad.length ? ' | فشل: ' + bad.join('، ') : ''));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('توقّف الاختبار', e); process.exit(2); });
