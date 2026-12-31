#!/usr/bin/env node
// اختبار الأدوار: زائر وعائلة وفرد بصلاحيات وقارئ فرع ومسؤول فرع ومحرر ومالك. يدخل بكل منها ويفتح كل بند ظاهر في «الأقسام».
// بلا مكتبات: Node 22+ ومتصفح Chrome أو Edge المثبت. الخادم وهمي محلي ببيانات مخترعة — لا يصل شيء إلى الإنتاج.
// التشغيل: node tools/test_roles.mjs            (متغير CHROME_PATH لمسار متصفح آخر)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const APP = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const FEATURES = [...APP.matchAll(/\{ key: '([a-z0-9-]+)', btn: '#m-/g)].map(m => m[1]);

/* ---------- البيانات المخترعة ---------- */
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const person = (n, full_name, father, o = {}) => ({ id: id(n), full_name, gender: 'male', father_id: father ? id(father) : null, birth_order: 1, is_alive: true, city: 'أبها', nickname: null, bio: null, ...o });
const MEMBERS = [
  person(1, 'الجد التجريبي', null, { is_alive: false, birth_year_text: '1300' }),
  person(2, 'جابر', 1), person(3, 'ناصر', 1, { birth_order: 2 }), person(4, 'سعد', 2, { city: 'جدة' }),
  person(5, 'فهد', 2, { birth_order: 2, is_alive: false }), person(6, 'وليد', 3), person(7, 'تركي', 4),
  person(8, 'هند', 3, { gender: 'female', birth_order: 2 }),
];
const WIVES = [{ id: id(900), husband_id: id(2), member_id: null, full_name: 'أم سعد التجريبية', family_name: 'أسرة أخرى', marriage_status: 'current' }];
const EVENTS = [{ id: id(800), title: 'اجتماع تجريبي', event_date: new Date(Date.now() + 9 * 864e5).toISOString(), description: 'وصف تجريبي', story: null, location_name: 'قاعة تجريبية', location_url: null }];
const BRANCH = { label: 'فرع تجريبي', root_id: id(2), delegate_id: id(4) };

/* ---------- الأدوار ورموزها المخترعة ---------- */
const ROLES = [
  { key: 'family', ar: 'عائلة', code: 'test-family', bundle: 'family', role: 'family', edit: false, events: false },
  /* بلا SQL 84 لا ينفّذ الخادم تعديل الشجرة ولا المناسبات لحساب فردي، فلا تُعرض أزرارها رغم منحها؛ وتفاصيل الصندوق منفَّذة */
  { key: 'user', ar: 'فرد بصلاحيات', code: '31415926', bundle: 'family', role: 'user', edit: false, events: false, perms: ['members.edit', 'events.manage', 'fund.details'] },
  { key: 'reader', ar: 'قارئ فرع', code: 'test-reader', bundle: 'reader', role: 'reader', edit: false, events: false },
  { key: 'branch', ar: 'مسؤول فرع', code: 'test-branch', bundle: 'branch', role: 'branch' },
  { key: 'editor', ar: 'محرر', code: 'test-editor', bundle: 'editor', role: 'editor', edit: true, events: true },
  { key: 'owner', ar: 'مالك', code: 'test-owner', bundle: 'owner', role: 'owner', edit: true, events: true, sizes: ['phone', 'desk'] },
];
const calls = [];
function rpc(fn, a) {
  const code = a.p_code || a.p_passcode || '', r = ROLES.find(x => x.code === code); calls.push({ fn, code });
  if (fn === 'get_bundle_if_changed' || fn === 'get_bundle') {
    if (!r) return { ok: false, mode: 'family_code', error: 'code_required' };
    const br = r.bundle === 'reader' || r.bundle === 'branch';
    return { ok: true, etag: 'e-' + r.key, mode: 'family_code', role: r.bundle, members: MEMBERS, wives: WIVES, events: EVENTS, branch: br ? BRANCH : null,
      branches: r.key === 'owner' ? [{ ...BRANCH, reader_set: true }] : null, access_stats: r.key === 'owner' ? { family: 1, by_branch: {} } : null, women_unlocked: false, women_names_visible: false, featured_sections: [] };
  }
  if (fn === 'app_user_login') return r && r.perms ? { success: true, name: 'فرد تجريبي', title: 'عضو', perms: r.perms, member_id: id(4), token: 't', expires_in: 3600 } : { success: false, message: 'رمز غير صحيح' };
  if (fn === 'get_feature_flags') return { success: true, visible: FEATURES, pinned: [] };
  if (fn === 'list_suggestions') return { success: true, items: [] };
  return null; // دالة غير موجودة على الخادم — كما تعامل التطبيق مع خادم لم يُشغَّل عليه SQL
}

/* ---------- خادم الموقع ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const json = (res, st, body) => { res.writeHead(st, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); };
const server = http.createServer((q, res) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (q.method === 'POST') { let b = ''; q.on('data', c => b += c); q.on('end', () => {
    let a = {}; try { a = JSON.parse(b || '{}'); } catch { /* جسم غير JSON */ }
    if (p === '/functions/v1/family-photos') return json(res, 200, { ok: true, items: [] });
    const fn = p.startsWith('/rest/v1/rpc/') ? p.slice(13) : ''; const out = fn ? rpc(fn, a) : null;
    return out ? json(res, 200, out) : json(res, 404, { code: 'PGRST202', message: `Could not find the function public.${fn} in the schema cache` });
  }); return; }
  if (p === '/js/config.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return res.end(`window.CFG = { DEMO: false, URL: self.location.origin, KEY: 'test' };`); }
  const f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

/* ---------- المتصفح عبر CDP ---------- */
const EXE = [process.env.CHROME_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(x => fs.existsSync(x));
if (!EXE) { console.error('لا متصفح: ضع مساره في CHROME_PATH'); process.exit(2); }
async function browser() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alm-roles-'));
  const proc = spawn(EXE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    ...(process.platform === 'linux' && process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 200 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* لم يبدأ بعد */ } }
  if (!port) { proc.kill(); throw new Error('لم يبدأ المتصفح'); }
  const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let n = 0; const wait = new Map(), subs = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const { ok, no } = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else if (m.sessionId) subs.get(m.sessionId)?.(m); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++n; wait.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const page = async (url, { width, height, mobile }) => {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId), errs = [];
    subs.set(sessionId, m => {
      if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text || '').split('\n')[0]);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console: ' + m.params.args.map(x => x.value ?? x.description ?? '').join(' ').slice(0, 200));
    });
    await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable'); await s('Network.setBypassServiceWorker', { bypass: true });
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await s('Page.addScriptToEvaluateOnNewDocument', { source: `window.open=()=>null;window.print=()=>{};try{localStorage.setItem('almatarid_identity_skip','1');localStorage.setItem('almatarid_push_asked','1')}catch(e){}` });
    await s('Page.navigate', { url });
    const ev = async expression => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || 'evaluate'); return r.result.value; };
    const until = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { try { if (await ev(expr)) return true; } catch { /* الصفحة تُحمَّل */ } await sleep(100); } return false; };
    return { ev, until, errs, close: () => send('Target.disposeBrowserContext', { browserContextId }) };
  };
  return { page, close: async () => { try { await send('Browser.close'); } catch { /* أُغلق */ } await sleep(500); try { proc.kill(); } catch { /* انتهى */ } try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* مقفل */ } } };
}

/* ---------- الاختبار ---------- */
let pass = 0; const bad = [];
const ok = (cond, name, extra = '') => { if (cond) pass++; else { bad.push(name); console.log('  ❌ ' + name + (extra ? ' — ' + extra : '')); } };
const SIZES = { phone: { width: 390, height: 844, mobile: true }, desk: { width: 1280, height: 800, mobile: false } };
const SHUT = `document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.kiosk-overlay,.kids-overlay').forEach(x=>x.remove());localStorage.removeItem('almatarid_kids');document.querySelector('#toast')&&(document.querySelector('#toast').innerHTML='')`;
const SHOWN = `!!document.querySelector('dialog[open],.kiosk-overlay,.kids-overlay')`;
const SKIP = ['m-logout', 'm-lang-toggle'];

await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/`;
const br = await browser();
try {
  // الزائر: بوابة ولا بيانات
  const v = await br.page(URL_, SIZES.phone);
  ok(await v.until(`!!document.querySelector('#gate')?.open`), 'زائر: بوابة الرمز تظهر');
  await sleep(800);
  ok(await v.ev(`!(S.members||[]).length && !document.body.innerText.includes('الجد التجريبي')`), 'زائر: لا بيانات');
  ok(!calls.some(c => ['get_bundle', 'get_bundle_if_changed'].includes(c.fn)), 'زائر: لا يُطلب من الخادم شيء من البيانات');
  await v.ev(`(()=>{document.querySelector('#code').value='wrong-code-0';document.querySelector('#gate-form button[type=submit]').click()})()`); await sleep(1200);
  ok(await v.ev(`!!document.querySelector('#gate').open && !(S.members||[]).length`), 'رمز خاطئ: البوابة تبقى ولا بيانات');
  ok(!v.errs.length, 'زائر: بلا أخطاء', v.errs.slice(0, 2).join(' | ')); await v.close();

  for (const R of ROLES) for (const size of R.sizes || ['phone']) {
    const tag = `${R.ar} (${size === 'phone' ? 'جوال' : 'كمبيوتر'})`; console.log('— ' + tag);
    const p = await br.page(URL_, SIZES[size]);
    await p.until(`!!document.querySelector('#gate')?.open`);
    await p.ev(`(()=>{document.querySelector('#code').value=${JSON.stringify(R.code)};document.querySelector('#gate-form button[type=submit]').click()})()`);
    const inside = await p.until(`!document.querySelector('#gate').open && (S.members||[]).length === ${MEMBERS.length} && S.role === '${R.role}'`);
    ok(inside, `${tag}: يدخل بدوره`, await p.ev(`JSON.stringify({role:S.role,n:(S.members||[]).length,err:document.querySelector('#gate-err').textContent})`));
    if (!inside) { await p.close(); continue; }
    await sleep(1500); await p.ev(SHUT);
    if (R.edit !== undefined) ok(await p.ev(`!!canTree()`) === R.edit, `${tag}: ${R.edit ? 'يملك' : 'لا يملك'} تعديل الأفراد`);
    if (R.events !== undefined) ok(await p.ev(`!!canEvents()`) === R.events, `${tag}: ${R.events ? 'يملك' : 'لا يملك'} إدارة المناسبات`);
    if (R.perms) ok(await p.ev(`hasPerm('fund.details') && !hasPerm('events.manage')`), `${tag}: الصلاحية المنفَّذة تعمل وغير المنفَّذة لا تُعرض`);
    ok(await p.ev(`(()=>{const e=document.querySelector('#m-users');return !e||e.hidden===(S.role!=='owner')})()`), `${tag}: «المستخدمون» للمالك وحده`);
    ok(await p.ev(`document.documentElement.scrollWidth <= innerWidth`), `${tag}: بلا فيض أفقي`);
    const ids = await p.ev(`(()=>{const m=document.querySelector('.more');m.open=true;const out=[...m.querySelectorAll('[id^="m-"]')].filter(e=>!e.hidden&&!e.closest('[hidden]')&&getComputedStyle(e).display!=='none').map(e=>e.id);m.open=false;return out})()`);
    ok(ids.length > 3, `${tag}: في «الأقسام» ${ids.length} بنداً`);
    for (const m of ids.filter(x => !SKIP.includes(x))) {
      const before = p.errs.length;
      await p.ev(`document.querySelector('#${m}')?.click()`);
      await p.until(`${SHOWN} || !!document.querySelector('#toast')?.innerText`, 2500); await sleep(200);
      const r = await p.ev(`({wide:document.documentElement.scrollWidth-innerWidth,toast:(document.querySelector('#toast')?.innerText||'').slice(0,120)})`);
      ok(p.errs.length === before && r.wide <= 0 && !/تعذر تحميل القسم/.test(r.toast), `${tag}: ${m}`, [p.errs.slice(before).join(' | '), r.wide > 0 ? `فيض ${r.wide}` : '', /تعذر/.test(r.toast) ? r.toast : ''].filter(Boolean).join(' · '));
      await p.ev(SHUT); await sleep(50);
    }
    const before = p.errs.length;
    await p.ev(`profile('${id(4)}')`);
    ok(await p.until(`!!document.querySelector('#profile[open]')`), `${tag}: ملف فرد يُفتح`);
    ok(p.errs.length === before, `${tag}: ملف فرد بلا أخطاء`, p.errs.slice(before).join(' | '));
    await p.close();
  }
} catch (e) { ok(false, 'توقف الاختبار: ' + (e.stack || e).toString().slice(0, 300)); }
await br.close(); server.close();
console.log(`اختبار الأدوار: نجح ${pass} من ${pass + bad.length}` + (bad.length ? ' | فشل: ' + bad.join('، ') : ''));
process.exit(bad.length ? 1 : 0);
