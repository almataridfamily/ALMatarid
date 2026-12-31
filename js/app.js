/* الجولة 11 (ن-6): منع التأطير — التطبيق لا يعمل داخل iframe أبداً
   (CSP بلا frame-ancestors؛ وهذا الحاجز يعوّضه من سكربت خارجي لأن
   السكربتات المضمّنة ممنوعة). يوضع أول السكربت قبل أي شيء. */
if (window.self !== window.top) { /* fix81: الإطار المقيّد يمنع الانتقال، فكانت البوابة تظهر داخل صفحة أخرى — يُخفى كل شيء ويتوقف البرنامج */
  document.documentElement.style.display = 'none';
  try { window.top.location = window.self.location; } catch (e) { /* مصدر آخر يمنع الوصول */ }
  throw new Error('framed');
}

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* fix54: «3 أفراد» لا «3 فرد»، ومن 11 إلى 99 «فرداً» */
function fardW(n) { const r = Math.abs(Number(n)) % 100; return r >= 3 && r <= 10 ? 'أفراد' : r >= 11 ? 'فرداً' : 'فرد'; }
let _toastT = null;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.hidden = false;
  /* fix26: النافذة المفتوحة طبقة أعلى من الصفحة كلها فكان الإشعار يُرسم تحتها ولا يُرى (رسائل الحفظ والفشل داخل كل قسم) — يُرفع فوقها */
  const pop = on => { try { if (!t.showPopover) return; if (t.matches(':popover-open')) t.hidePopover(); if (on) t.showPopover(); } catch (e) { /* متصفح أقدم: كما كان */ } };
  pop(true); requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(_toastT); _toastT = setTimeout(() => { t.classList.remove('on'); _toastT = setTimeout(() => { t.hidden = true; pop(false); }, 300); }, Math.min(6000, Math.max(2600, String(msg).length * 55)));
}
/* fix26: نقرةٌ دون اتصال في شاشة لا تلتقط الخطأ كانت لا تفعل شيئاً ولا تقول شيئاً */
window.addEventListener('unhandledrejection', e => { const m = String((e.reason && e.reason.message) || ''); if (/تعذر الاتصال|انتهت مهلة/.test(m)) toast('📶 ' + m); else if (isQuota(e.reason)) toast('⚠️ ' + QUOTA_MSG); });
window.addEventListener('error', e => { if (isQuota(e.error)) toast('⚠️ ' + QUOTA_MSG); });
const QUOTA_MSG = 'مساحة التخزين على الجهاز ممتلئة — لم يُحفظ', isQuota = x => !!x && /quota/i.test(x.name + ' ' + x.message);

/* fix26: نسخ إلى الحافظة — كان الفشل صامتاً أو يقول «تم النسخ». بديل للمتصفحات التي تمنع الواجهة الحديثة، وإلا رسالة صريحة */
async function copyText(text, ok) {
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch (e) {
    const box = [...document.querySelectorAll('dialog[open]')].pop() || document.body, was = document.activeElement, ta = document.createElement('textarea');
    ta.value = enT(text); ta.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'; box.append(ta); ta.select();
    try { done = document.execCommand('copy'); } catch (x) { console.warn('[almatarid]', x); } ta.remove(); if (was && was.focus) was.focus();
  }
  toast(done ? ok : '⚠️ تعذر النسخ — ظلّل النص وانسخه يدوياً');
  return done;
}

/* ---------- M03: حوار التطبيق الموحد بدل alert/confirm/prompt الأصلية ---------- */
/* confirmDlg(msg) → true/false ؛ promptDlg(msg, defVal) → نص أو null عند الإلغاء
   (نفس دلالات الأصلية: null عند الإلغاء، '' عند موافق بلا إدخال). يعمل في DEMO أيضاً.
   إن غاب عنصر الحوار (نسخة HTML قديمة) يرجع إلغاءً آمناً بدل التعطل. */
/* fix26: سؤالان متزامنان كان ثانيهما يطمس الأول فلا يُحل وعده أبداً (وقد يعلّق الخروج) — يُعرضان بالدور */
let _dlgTail = null;
function _dlg(msg, input, defVal) {
  const show = () => _dlgShow(msg, input, defVal), p = _dlgTail ? _dlgTail.then(show, show) : show(), clear = () => { if (_dlgTail === p) _dlgTail = null; };
  _dlgTail = p; p.then(clear, clear);
  return p;
}
function _dlgShow(msg, input, defVal) {
  return new Promise(res => {
    const d = $('#app-dlg'), inp = $('#app-dlg-input');
    if (!d || S._ending) { res(input ? null : false); return; }
    $('#app-dlg-msg').textContent = msg;
    inp.hidden = !input; if (input) inp.rows = /CSV/.test(msg) ? 8 : 3;
    if (input) inp.value = defVal == null ? '' : String(defVal);
    let done = false;
    const finish = v => { if (done) return; done = true; if (d.open) d.close(); res(v); };
    $('#app-dlg-ok').onclick = () => finish(input ? inp.value : true);
    $('#app-dlg-cancel').onclick = () => finish(input ? null : false);
    d.oncancel = () => finish(input ? null : false);
    d.onclose = () => { if (!d.open) finish(input ? null : false); }; /* أُغلق من غير زريه: كان وعده يبقى معلقاً فلا يظهر سؤال بعده. وحدث إغلاق السؤال السابق يصل متأخراً بعد فتح هذا فيُتجاهل */
    if (!d.open) d.showModal();
    if (input) inp.focus();
  });
}
async function confirmDlg(msg) { return _dlg(msg, false); }
async function promptDlg(msg, defVal = '') { return _dlg(msg, true, defVal); }

/* fix37 (طلب المالك): عين إظهار/إخفاء لكل حقل رمز، لا حقل الدخول وحده. تُستدعى بعد بناء أي نافذة فيها رمز */
const EYE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="pwslash" d="M4 4l16 16"/></svg>';
function pwShow(inp, on) {
  const b = inp.nextElementSibling, l = on ? 'إخفاء الرمز' : 'إظهار الرمز';
  inp.type = on ? 'text' : 'password'; b.classList.toggle('on', on); b.setAttribute('aria-label', l); b.title = l;
}
function pwEyes(root) {
  root.querySelectorAll('input[type=password]').forEach(inp => {
    if (inp.parentElement.classList.contains('pwbox')) return;
    const box = document.createElement('span'), b = document.createElement('button');
    box.className = 'pwbox'; b.type = 'button'; b.className = 'pweye'; b.innerHTML = EYE_SVG;
    /* الرمز الظاهر نصٌّ عادي: بلا تكبير أول حرف ولا تصحيح تلقائي، واتجاهه من محتواه حتى لا تنتقل العلامة من آخره إلى أوله */
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('autocorrect', 'off'); inp.spellcheck = false; inp.dir = 'auto';
    inp.before(box); box.append(inp, b); pwShow(inp, false);
    b.onpointerdown = e => e.preventDefault(); /* تبقى لوحة المفاتيح والمؤشر في الحقل */
    b.onclick = () => pwShow(inp, inp.type === 'password');
  });
}
pwEyes(document);
/* إغلاق النافذة يعيد الإخفاء، فلا يظهر الرمز لمن يفتحها بعده */
document.addEventListener('close', e => { if (e.target.querySelectorAll) e.target.querySelectorAll('.pwbox > input[type=text]').forEach(i => pwShow(i, false)); }, true);

/* ---------- وضع دون اتصال (E-03): آخر حزمة في IndexedDB ---------- */
/* بعد كل تحميل ناجح تُحفظ الحزمة كاملة محلياً؛ وإن تعذّر الاتصال عند الإقلاع
   تُعرض النسخة المحفوظة (عرض وبحث) مع شارة «دون اتصال»، ويُعاد الاتصال تلقائياً
   عند عودة الشبكة عبر التحديث الصامت. في DEMO لا تُحفظ بيانات وهمية. */
const IDB_NAME = 'almatarid', IDB_STORE = 'bundle';
function idbOpen() {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => { try { req.result.createObjectStore(IDB_STORE); } catch (e) { console.warn('[almatarid]', e); } };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) { reject(e); }
  });
}
/* fix26: النسخة المحفوظة تُربط برمزها ببصمة بطيئة مملّحة — البصمة السريعة تعيد رمزاً من 8 أرقام بالتجربة في نحو نصف دقيقة */
let _seal = null;
async function codeSeal(code, old) {
  if (!code || typeof crypto === 'undefined' || !crypto.subtle) return _codeHash(code);
  if (!old && _seal && _seal.code === code) return _seal.v;
  const salt = old ? _unb64(old.s) : crypto.getRandomValues(new Uint8Array(16)), m = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code)), 'PBKDF2', false, ['deriveBits']);
  const v = { s: _b64(salt), h: _b64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, m, 256))) };
  if (!old) _seal = { code, v };
  return v;
}
const codeSealOk = async (seal, code) => { try { return typeof seal === 'string' ? seal === _codeHash(code) : !!seal && !!seal.s && (await codeSeal(code, seal)).h === seal.h; } catch (e) { return false; } };
async function cacheBundle(b) {
  if (!b || !Array.isArray(b.members) || S._ending) return; /* fix20: تحديث صامت كان جارياً لحظة الخروج/الإنهاء لا يعيد كتابة النسخة بعد مسحها */
  if (b.women_unlocked) { await clearCachedBundle().catch(() => {}); return; } /* حزمة النساء المفتوحة لا تُخزّن أبداً */
  /* fix74: النسخة المحفوظة على الجهاز لا تحمل مدينة أنثى إلا لحساب المالك أو المحرر */
  if (!['owner', 'editor'].includes(b.role)) b = { ...b, members: b.members.map(m => m.gender !== 'male' && m.city ? { ...m, city: null } : m) };
  try {
    const code = S.code, codeHash = await codeSeal(code), db = await idbOpen();
    if (S._ending || S.code !== code) { db.close(); return; } /* خرج أو بدّل الرمز أثناء الحساب */
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      /* الجولة 11 (ع-2): الكاش مربوط برمز الدخول الذي حُفظ به — نسخة رمز
         آخر أو دور آخر لا تُعرض أبداً عند انقطاع الشبكة. */
      tx.objectStore(IDB_STORE).put({ bundle: b, savedAt: Date.now(), codeHash }, 'last');
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) { console.warn('[almatarid]', e); /* التخزين المحلي اختياري — فشله لا يعطل التطبيق */ }
}
async function loadCachedBundle() {
  try {
    const db = await idbOpen();
    const val = await new Promise((resolve, reject) => {
      const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get('last');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return val;
  } catch (e) { console.warn('[almatarid]', e); return null; }
}

/* الجولة 11 (ع-2): بصمة بسيطة لرمز الدخول (ليست سراً — للمقارنة فقط)
   تربط النسخة المحفوظة بالرمز الذي حُفظت به؛ ومسح النسخة عند الخروج. */
const _codeHash = c => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = String(c || ''); for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16); };
/* fix04: «الدالة غير موجودة» برمز PostgREST وحده (PGRST202) — لا بأي خطأ فيه «404» أو خطأ خادم/شبكة */
const _fnMissing = e => !!e && (e.code === 'PGRST202' || (e.status === 404 && /Could not find the function/.test(e.message || '')));
async function clearCachedBundle() {
  try {
    const db = await idbOpen();
    await new Promise((resolve, reject) => { const tx = db.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).delete('last'); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    db.close();
  } catch (e) { console.warn('[almatarid]', e); }
}

const ROLES = { visitor: 'زائر', family: 'فرد عائلة', reader: 'قارئ فرع', editor: 'محرر', branch: 'مسؤول فرع', owner: 'مالك', user: 'مستخدم' };
/* الجولة 10 — بقايا البند 1: تسمية الدور عبر T() حتى تترجم مع اللغة (كانت ROLES العربية تُعيدها عربية عند كل applyRole) */
const roleLabel = r => r === 'owner' ? T('roleOwner') : r === 'editor' ? T('roleEditor') : r === 'branch' ? T('roleBranch') : r === 'family' ? T('roleFamily') : r === 'reader' ? T('roleReader') : r === 'visitor' ? T('roleVisitor') : (ROLES[r] || r);
const W = 170, H = 120, GX = 18, GY = 62;
const COL = ['#f59e0b', '#38bdf8', '#34d399', '#c084fc', '#f472b6', '#fb923c'];
const S = { members: [], outside: [], wives: [], byId: new Map(), kids: new Map(), momKids: new Map(), roots: [], open: new Set(), hit: null, saved: null, curId: null, order: [], code: '', onForm: null, branch: null, branches: [], role: 'visitor', view: 'graph' /* الافتراضي شجرة على كل الأجهزة بأمر المالك 18 ديسمبر 2026 */, photos: new Map(), womenVisible: false, accessStats: null, ann: [], tagCounts: null, tagEvents: null, _tagCountsP: null, visibleFeatures: ['living-privacy'], pinnedFeatures: [], caps: null /* fix80: قدرات الخادم المعلنة */ };
/* قواميس الترجمة تُملأ في آخر الملف — تُصرَّح هنا مبكراً (null) حتى لا يرمي أي استدعاء أثناء التقييم TDZ. */
let I18N = null, MENU_EN = null, FEATURES_EN = null, FEAT_CATS_EN = null, FEAT_EN = null, GENORD_EN = null, GENORD_AR = null;
/* الجولة 10 — إصلاح حرج: T/isEn يُستدعيان أثناء تقييم السكربت (syncBbView وغيره) قبل وصول التقييم إلى قاموس I18N في آخر الملف؛ التعريف المبكر هنا يقرأ القاموس وقت الاستدعاء لا وقت التعريف، فيعمل قبل اكتمال التقييم وبعده. لا تُعاد كتابتهما أدناه. */
const T = k => (I18N && I18N[S.lang] && I18N[S.lang][k]) || (I18N && I18N.ar && I18N.ar[k]) || k;
const isEn = () => S.lang === 'en';
const logoSq = () => isEn() ? 'logo-sq-en.webp' : 'logo-sq.webp'; /* fix77 (قرار المالك): شعار إنجليزي في الوضع الإنجليزي */
const shownImg = u => isEn() && u === 'logo.jpg' ? 'logo-en.jpg' : u; /* fix77: صورة الأرشيف الافتراضية هي الشعار */
/* التاريخ بالإنجليزية بنفس تقويم العرض العربي (هجري أو ميلادي) */
const dloc = l => isEn() ? 'en-GB-u-ca-' + new Intl.DateTimeFormat(l).resolvedOptions().calendar : l;
/* نصوص الخرج (النسخ والرسم والملفات) بالإنجليزية حين يعمل محرّكها */
const enT = s => (window.EN?.active ? window.EN.text(s) : s);
const enSvg = s => (window.EN?.active ? window.EN.svg(s) : s);
const V = { x: 0, y: 0, k: 1 };
/* بقية الأقسام خادمياً (SQL 13، محلي لا يُدفع) بنفس نمط المجلس قصاً ولصقاً:
   كل مفتاح localStorage يحمل بيانات أسرة يُزامَن إلى family_state، قراءة برمز
   صالح وكتابة مالك/محرر/صاحب صلاحية القسم، ترحيل محلي المالك مرة واحدة إن
   كان الخادم فارغاً، واحتياط محلي كامل عند غياب الجدول حتى يُشغَّل SQL.
   مفاتيح الجهاز الشخصية (هذا أنا/اللغة/المقروء/أصواتي/النسخ) تبقى محلية. */
const FAMILY_LS = {
  'almatarid_family_posts': 'family_posts', 'almatarid_family_polls': 'family_polls',
  'almatarid_archive_items': 'archive_items', 'almatarid_cemeteries': 'cemeteries',
  'almatarid_careers': 'careers', 'almatarid_time_capsules': 'time_capsules',
  'almatarid_written_stories': 'written_stories', 'almatarid_luminary_bios': 'luminary_bios',
  'almatarid_fund_campaigns': 'fund_campaigns', 'almatarid_fund_account': 'fund_account',
  'almatarid_fund_viewers': 'fund_viewers', 'almatarid_help_requests': 'help_requests',
  'almatarid_transcripts': 'transcripts', 'almatarid_personal_invites': 'personal_invites',
  'almatarid_family_secretary': 'family_secretary', 'almatarid_fund_qatiya': 'fund_qatiya'
};
const FAMILY_LS_PREFIX = [['almatarid_milestones_', 'milestones:'], ['almatarid_album_', 'album:'], ['almatarid_rsvp_', 'rsvp:']];
const familyKindOf = k => FAMILY_LS[k] || (FAMILY_LS_PREFIX.find(([pre]) => k.startsWith(pre)) ? FAMILY_LS_PREFIX.find(([pre]) => k.startsWith(pre))[1] + k.slice(FAMILY_LS_PREFIX.find(([pre]) => k.startsWith(pre))[0].length) : null);
const familyKeyOf = kind => Object.keys(FAMILY_LS).find(k => FAMILY_LS[k] === kind) || (FAMILY_LS_PREFIX.find(([, pre]) => kind.startsWith(pre)) ? FAMILY_LS_PREFIX.find(([, pre]) => kind.startsWith(pre))[0] + kind.slice(FAMILY_LS_PREFIX.find(([, pre]) => kind.startsWith(pre))[1].length) : null);
const familyEmpty = v => v == null || v === '' || (Array.isArray(v) ? !v.length : typeof v === 'object' ? !Object.keys(v).length : false);
let familyServer = false, familySuppress = false;
/* محرك المزامنة (إصلاح 19 ديسمبر الثاني + 20 ديسمبر fix04) — للأقسام (f:) والمجلس واللجان (c:):
   • الحفظ فرقٌ على مستوى العنصر (إضافة/تعديل/حذف) يُطبَّق ذرّياً على الخادم (SQL 15/18)؛ العائلة بالدمج فقط (SQL 18).
   • كل تعديل يُسجَّل «معلّقاً» في مفتاح مستقل almatarid_sp:<القسم> مع أساسه وبصمة الرمز وهوية صاحبه،
     فلا تتسابق النوافذ على كائن واحد، والإرسال مقفول بين النوافذ (Web Locks).
   • معلّق رمزٍ آخر لا يُرسل برمزك ولا يحجب نسخة الخادم: يُركن جانباً (almatarid_pk:) لصاحبه، ويُتبنّى
     إن كانت الهوية نفسها برمز جديد (تغيير رمز العائلة/المحرر)، ويُحذف بعد 30 يوماً.
   • الخروج يركن المعلّق مشفّراً برمزك (AES-GCM) ويزيله من العرض، فلا يراه من يدخل بعدك، ويُرسل عند دخولك التالي.
   • الألبومات لا تُنسخ إلى التخزين المحلي (ذاكرة الجلسة فقط) إلا ما عليه تعديل معلّق.
   • حساب الصندوق: القراءة للمالك وصاحب fund.details وأمين الصندوق والمطّلعين، والكتابة للمالك وصاحب fund.details
     وأمين الصندوق لحساب الصندوق فقط — مطابقة المعرّف بلا حساسية للنوع والحروف (SQL 18). */
const FAMILY_PRIVATE = new Set(['fund_account', 'fund_viewers', 'fund_qatiya']);
const nid = x => String(x == null ? '' : x).trim().toLowerCase();
const fundViewersLocal = () => { try { return JSON.parse(localStorage.getItem('almatarid_fund_viewers') || 'null') || {}; } catch (e) { return {}; } };
const fundRoleSelf = () => { /* 'treasurer' | 'viewer' | '' — بكود فردي خادمي (member_id) لا باختيار «هذا أنا» */
  const me = S.role === 'user' && S.user ? nid(S.user.member_id) : '';
  if (!me) return '';
  const v = fundViewersLocal();
  if (nid(v.treasurerId) === me) return 'treasurer';
  return (Array.isArray(v.extraIds) ? v.extraIds : []).some(x => nid(x) === me) ? 'viewer' : '';
};
const fundViewerSelf = () => !!fundRoleSelf();
/* fix05 (SQL 19): الصندوق والقطّية بيد أمين الصندوق — الخادم يحسب can_view/can_write من الحساب لا من الدور؛
   المالك يرى فقط إن سمح الأمين. S.fundCtl = null يعني خادماً قبل 19 فيبقى السلوك السابق. */
const familyPrivateOk = () => S.fundCtl ? !!S.fundCtl.can_view : (S.role === 'owner' || hasPerm('fund.details') || fundViewerSelf());
const familyPrivateWriteOk = kind => S.fundCtl ? !!S.fundCtl.can_write : (S.role === 'owner' || (kind === 'fund_account' && (hasPerm('fund.details') || fundRoleSelf() === 'treasurer'))); /* المطّلعون بيد المالك وحده */
/* fix83: سجل المساهمات — المبلغ وتاريخه بلا اسم (الخادم يرسل القسم لكل رمز). الخطأ يُلغى من السجل فيُطرح من المجموع ويبقى مكتوباً أنه ملغى */
const campDons = c => Object.entries(c || {}).filter(([k, v]) => k.startsWith('don_') && v && typeof v === 'object').map(([k, v]) => ({ k, ...v })).sort((a, b) => a.k < b.k ? 1 : -1);
function openDonLog(cid) {
  const CK = 'almatarid_fund_campaigns', camp = famList(CK).find(c => c.id === cid); if (!camp || !fundCampWrite()) return;
  const L = campDons(camp), live = L.filter(d => !d.x).reduce((s, d) => s + (+d.a || 0), 0), rest = (+camp.raisedAmount || 0) - live;
  showInfo(`<h2>📒 سجل المساهمات</h2><p class="sub">${esc(camp.title)} — المجموع ${(+camp.raisedAmount || 0).toLocaleString(dloc('ar-SA'))} ر.س</p>
    ${L.map(d => `<div class="evrow"><div><b style="${d.x ? 'text-decoration:line-through;opacity:.7' : ''}">${(+d.a || 0).toLocaleString(dloc('ar-SA'))} ر.س</b><small>${esc(logWhen(d.t))}${d.x ? ' · أُلغيت ' + esc(logWhen(d.x)) : ''}</small></div>${d.x ? '' : `<button type="button" class="ghost" data-don-x="${esc(d.k)}">إلغاء</button>`}</div>`).join('')}
    ${rest > 0 ? `<p class="sub">ومنه ${rest.toLocaleString(dloc('ar-SA'))} ر.س سُجّلت قبل هذا السجل بلا تفصيل. تُصحَّح من «✏️ تعديل» المبادرة.</p>` : L.length ? '' : '<p class="sub">لا مساهمات مسجلة بعد.</p>'}
    <div class="row"><button type="button" id="don-back" class="ghost">→ رجوع للصندوق</button></div>`);
  $('#don-back').onclick = () => $('#m-family-fund').click();
  document.querySelectorAll('[data-don-x]').forEach(b => b.onclick = async () => {
    const k = b.dataset.donX, d = camp[k]; if (!d || !await confirmDlg(`إلغاء مساهمة ${(+d.a || 0).toLocaleString(dloc('ar-SA'))} ر.س؟\nتُطرح من المجموع وتبقى في السجل مكتوباً أنها ملغاة.`)) return;
    b.disabled = true; await familyPull('fund_campaigns');
    const cur = famDo(() => famEdit(CK, cid, x => { if (!x[k] || x[k].x) throw new Error('هذه المساهمة أُلغيت من قبل'); x[k] = { ...x[k], x: new Date().toISOString() }; x.raisedAmount = Math.max(0, (Number(x.raisedAmount) || 0) - (+x[k].a || 0)); }));
    if (cur) toast('✅ أُلغيت وطُرحت من المجموع'); openDonLog(cid);
  });
}
const fundCampWrite = () => S.fundCtl && S.fundCtl.has_treasurer ? !!S.fundCtl.can_write : isStaff() || hasPerm('fund.details');
let _fundRpc = true; /* fix54: الخادم بلا SQL 19 — لا نعيد النداء الفاشل طوال الجلسة (يُعاد فحصه عند فتح الصفحة من جديد) */
async function fundCtlLoad() {
  if (CFG.DEMO || !S.code || !_fundRpc) return S.fundCtl = null;
  try { const r = await rpc('get_fund_control', { p_passcode: S.code }); S.fundCtl = r && r.success && typeof r.can_view === 'boolean' && typeof r.can_write === 'boolean' ? r : null; }
  catch (e) { if (_fnMissing(e)) { _fundRpc = false; S.fundCtl = null; } else console.warn('[almatarid]', e); } /* fix26: انقطاع عابر لا يسقط حكم الخادم الأخير */
  return S.fundCtl;
}
const familyFamilyKind = kind => ['family_posts', 'family_polls', 'help_requests', 'personal_invites'].includes(kind) || kind.startsWith('rsvp:');
const familyBase = {}, familyMem = new Map(); /* familyMem: نسخ الخادم التي لا تُخزَّن على الجهاز (الألبومات) */
let familyV2 = null, familyMergeRpc = null, familyChain = Promise.resolve(), familyLastErr = '', familyDenied = false;
const SYNC_PENDING = 'almatarid_sync_pending', SP = 'almatarid_sp:', PK = 'almatarid_pk:';
const famItemKey = x => x && typeof x === 'object' && !Array.isArray(x) ? (x.id != null ? 'i:' + x.id : x.key != null ? 'k:' + x.key : x.name != null ? 'n:' + String(x.name).trim() : 'j:' + JSON.stringify(x)) : 'v:' + JSON.stringify(x);
const famKeyObj = k => k[0] === 'i' ? { id: k.slice(2) } : k[0] === 'k' ? { key: k.slice(2) } : k[0] === 'n' ? { name: k.slice(2) } : JSON.parse(k.slice(2));
/* بصمة مختصرة للأساس (مفتاح + بصمة محتوى) — لا تحمل الصور فلا تثقل التخزين */
/* fix25: الكائنات (حساب الصندوق/المطّلعون/القطّية) كانت تُكتب كاملة فيمحو جهازٌ بنسخة قديمة ما أضافه غيره — لها الآن بصمة لكل حقل ولكل مكلَّف،
   ويُدمج ما تغيّر هنا فقط فوق نسخة الخادم. المقارنة لا تتأثر بترتيب المفاتيح (jsonb يعيد ترتيبها)، والفارغ والغائب سواء. */
const famCanon = v => Array.isArray(v) ? '[' + v.map(famCanon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => famCanon(v[k])).map(k => JSON.stringify(k) + ':' + famCanon(v[k])).join() + '}' : v == null || v === '' ? '' : JSON.stringify(v);
const famHash = v => { const c = famCanon(v); return c === '' || c === '[]' || c === '{}' ? '' : _codeHash(c); };
const famFields = (o, skip = []) => Object.fromEntries(Object.keys(o || {}).filter(k => !skip.includes(k)).map(k => [k, famHash(o[k])]).filter(([, h]) => h));
const famPayerKey = x => x && x.member_id != null && x.member_id !== '' ? 'm:' + x.member_id : 'n:' + String((x && x.name) || '').trim();
const famObjSig = v => ({ o: 1, f: famFields(v, ['payers', 'updatedAt']), ...(v && Array.isArray(v.payers) ? { p: Object.fromEntries(v.payers.map(x => [famPayerKey(x), famFields(x)])) } : {}) });
function famMergeFields(base, local, server, skip = []) {
  const out = { ...server };
  new Set([...Object.keys(local || {}), ...Object.keys(base || {})]).forEach(k => { if (skip.includes(k) || famHash((local || {})[k]) === ((base || {})[k] || '')) return; if (k in (local || {})) out[k] = local[k]; else delete out[k]; });
  return out;
}
function famMergeQatiya(baseSig, local, server) {
  const bp = (baseSig && baseSig.p) || {}, sv = server && typeof server === 'object' && !Array.isArray(server) ? server : {};
  const lp = new Map(objs(local.payers).map(x => [famPayerKey(x), x])), sp = Array.isArray(sv.payers) ? sv.payers : [], seen = new Set();
  const payers = [];
  sp.forEach(x => { if (!isObj(x)) { payers.push(x); return; } const k = famPayerKey(x), l = lp.get(k); seen.add(k); if (l) payers.push(famMergeFields(bp[k], l, x)); else if (!bp[k]) payers.push(x); /* غاب هنا وكان في الأساس = حُذف هنا */ });
  lp.forEach((x, k) => { if (!seen.has(k) && (!bp[k] || JSON.stringify(Object.entries(famFields(x)).sort()) !== JSON.stringify(Object.entries(bp[k]).sort()))) payers.push(x); }); /* حذفه غيرك ولم تعدّله = يبقى محذوفاً */
  return { ...famMergeFields(baseSig && baseSig.f, { ...local, amount: local.amount || null }, sv, ['payers', 'updatedAt']), payers, updatedAt: local.updatedAt || Date.now() };
}
/* fix26: دمج على مستوى الحقل داخل العنصر — كان العنصر يُستبدل كاملاً، فتعديل عنوان مبادرة من جهاز فتحها قبل ساعة يمحو مساهمة سُجّلت بعدها،
   وتعليقان متزامنان يبقى أحدهما. fl في الأساس = بصمة حقول ما عُدّل هنا فقط (بصمات لا نصوص)؛ معلّقٌ من إصدار أقدم بلا fl يُرسل كما كان.
   العدّادات (المساهمات والتفاعلات) زياداتٌ لكل منها معرّف: '#' في الأساس = {معرّف: {حقل: زيادة}}، و_ops في العنصر = ما طُبِّق منها —
   فتُجمع زيادتان متساويتان من جهازين، ولا تُحتسب زيادةٌ مرتين إن ضاع رد الخادم وأُعيد الإرسال. */
const famSubKey = x => x && typeof x === 'object' && x.id != null ? 'i:' + x.id : 'h:' + famHash(x);
const famFieldSig = v => Array.isArray(v) ? { h: famHash(v), a: v.map(x => [famSubKey(x), famHash(x)]) } : v && typeof v === 'object' ? { h: famHash(v), o: famItemSig(v) } : famHash(v);
const famItemSig = x => Object.fromEntries(Object.entries(x || {}).map(([k, v]) => [k, famFieldSig(v)]));
const _fh = b => b == null ? '' : typeof b === 'string' ? b : b.h;
const famNums = x => Object.fromEntries([['raisedAmount', x.raisedAmount], ...Object.entries(x.reactions || {}).map(([k, v]) => ['reactions.' + k, v])].filter(([, v]) => typeof v === 'number'));
const famCms = x => Array.isArray(x.comments) ? x.comments.filter(c => c && c.id != null) : [];
function famDelta(o, x) {
  const a = famNums(o), b = famNums(x), d = {}, was = new Set(famCms(o).map(c => c.id)), add = famCms(x).filter(c => !was.has(c.id));
  Object.keys({ ...a, ...b }).forEach(k => { const n = (b[k] || 0) - (a[k] || 0); if (n) d[k] = n; });
  return { ...(Object.keys(d).length ? { '#': { [Math.random().toString(36).slice(2, 10)]: d } } : {}), ...(add.length ? { '+': add } : {}) };
}
/* قائمة داخل العنصر (تعليقات، خيارات، وسوم): ما أُضيف هنا يُضاف، وما حُذف هنا يُحذف، وما عُدّل بمعرّفه يُبدَّل */
function famMergeList(base, l, s) {
  const b = new Map(base), lk = new Map(l.map(x => [famSubKey(x), x])), sk = new Set(s.map(famSubKey));
  return [...s.filter(x => lk.has(famSubKey(x)) || !b.has(famSubKey(x))).map(x => { const k = famSubKey(x), y = lk.get(k); return y && b.has(k) && famHash(y) !== b.get(k) ? y : x; }),
    ...l.filter(x => !b.has(famSubKey(x)) && !sk.has(famSubKey(x)))];
}
const famSameCm = (y, c) => !!y && (y.id === c.id || (y.id == null && y.name === c.name && y.text === c.text));
function famMergeItem(base, local, server) {
  const out = { ...server }, B = base || {}, L = local || {}, ops = B['#'] || {};
  new Set([...Object.keys(L), ...Object.keys(B)]).forEach(k => {
    if (k === '#' || k === '+' || k === '_ops' || (B['#'] && (k === 'raisedAmount' || k === 'reactions'))) return; /* العدّادات أدناه */
    const b = B[k], l = L[k], s = (server || {})[k], lh = famHash(l), sh = famHash(s);
    if (lh === _fh(b) || lh === sh) return; /* لم يتغير هنا = يبقى ما على الخادم */
    if (sh !== _fh(b) && l && s && typeof l === 'object' && typeof s === 'object') { /* تغيّر في الجهتين */
      if (Array.isArray(l) && Array.isArray(s)) { out[k] = famMergeList((b && b.a) || [], l, s); return; }
      if (!Array.isArray(l) && !Array.isArray(s)) { out[k] = famMergeItem((b && b.o) || {}, l, s); return; }
    }
    if (k in L) out[k] = l; else delete out[k];
  });
  const had = Array.isArray(out._ops) ? out._ops : [], add = Object.keys(ops).filter(i => !had.includes(i));
  add.forEach(i => Object.entries(ops[i]).forEach(([p, n]) => { const [k, r] = p.split('.'); if (r) out[k] = { ...(out[k] || {}), [r]: Math.max(0, (Number((out[k] || {})[r]) || 0) + n) }; else out[k] = Math.max(0, (Number(out[k]) || 0) + n); }));
  if (add.length) out._ops = [...had, ...add].slice(-60);
  const cms = (B['+'] || []).filter(c => !(Array.isArray(out.comments) ? out.comments : []).some(y => famSameCm(y, c)));
  if (cms.length) out.comments = [...(Array.isArray(out.comments) ? out.comments : []), ...cms];
  return out;
}
/* ما تغيّر بين المخزَّن قبل الحفظ وبعده: بصمة حقول النسخة السابقة لكل عنصر مُعدَّل */
function famTouched(prev, items) {
  if (!Array.isArray(prev) || !Array.isArray(items)) return null;
  const old = new Map(prev.map(x => [famItemKey(x), x])), out = {};
  items.forEach(x => { const k = famItemKey(x), o = old.get(k); if (o && k[0] !== 'v' && k[0] !== 'j' && famHash(o) !== famHash(x)) out[k] = { ...famItemSig(o), ...famDelta(o, x) }; });
  return Object.keys(out).length ? out : null;
}
const famTouchedC = (prev, v) => { const m = famTouched((prev && prev.members) || [], (v && v.members) || []), c = famTouched((prev && prev.custom) || [], (v && v.custom) || []); return m || c ? { m: m || {}, c: c || {} } : null; };
/* عنصر عُدّل ثانية قبل الإرسال يبقى أساسه الأول وتُضاف زياداته؛ وعنصر أُضيف هنا ولم يُرسل (ليس في had) يُرسل كاملاً */
function famJoin(fl, touched, had) {
  const out = { ...fl };
  Object.entries(touched || {}).forEach(([k, t]) => { if (had && !had.has(k)) return; const f = out[k]; out[k] = !f ? t : { ...f, ...(f['#'] || t['#'] ? { '#': { ...f['#'], ...t['#'] } } : {}), ...(f['+'] || t['+'] ? { '+': [...(f['+'] || []), ...(t['+'] || [])] } : {}) }; });
  return out;
}
/* يُدمج ما عُدّل فوق نسخة الخادم الحالية؛ fetchItems يُستدعى فقط إن وُجد تعديل على عنصر قائم */
async function famRebase(d, fl, fetchItems) {
  if (!fl || ![...d.put, ...d.putFront].some(x => fl[famItemKey(x)])) return d;
  const srv = await fetchItems(); if (!Array.isArray(srv)) return d;
  const m = new Map(srv.map(x => [famItemKey(x), x]));
  const one = x => { const k = famItemKey(x); return fl[k] && m.has(k) ? famMergeItem(fl[k], x, m.get(k)) : x; };
  return { ...d, put: d.put.map(one), putFront: d.putFront.map(one) };
}
/* كتابتان على العنصر نفسه في اللحظة نفسها (بين الجلب والحفظ) قد تطمس إحداهما الأخرى، والخادم يدمج العناصر لا الحقول:
   يُتحقق بعد لحظات من بقاء الزيادة أو التعليق، وتُعاد إن طُمست — بمعرّفها فلا تتكرر. sent = العنصر كما عاد من الخادم بعد الحفظ */
const famLost = (f, sent, now) => {
  const ops = f['#'] || {}, ids = Object.keys(ops), a = famNums(sent || {}), b = famNums(now);
  if (ids.length && (sent._ops || []).some(i => ids.includes(i)) && (Array.isArray(now._ops) ? ids.some(i => !now._ops.includes(i)) : ids.every(i => Object.entries(ops[i]).every(([k, n]) => (b[k] || 0) === (a[k] || 0) - n)))) return true;
  return (f['+'] || []).some(c => (sent.comments || []).some(y => y && y.id === c.id) && !(Array.isArray(now.comments) ? now.comments : []).some(y => famSameCm(y, c)));
};
function famVerify(kind, fl, merged, n = 0) {
  const own = new Map((Array.isArray(merged) ? merged : []).map(x => [famItemKey(x), x]).filter(([k]) => fl && fl[k] && (fl[k]['#'] || fl[k]['+'])));
  if (!own.size || n > 2 || !familyMergeRpc) return;
  const code = S.code;
  setTimeout(() => { familyChain = familyChain.then(async () => {
    if (S.code !== code || S._ending) return;
    const r = await familyFetch(kind), srv = r && r.state ? r.state[kind] : null; if (!Array.isArray(srv)) return;
    const put = srv.filter(x => own.has(famItemKey(x)) && famLost(fl[famItemKey(x)], own.get(famItemKey(x)), x)).map(x => { const f = fl[famItemKey(x)]; return famMergeItem({ '#': f['#'], '+': f['+'] }, {}, x); });
    if (!put.length) return;
    const w = await rpc('secure_merge_family_state', { p_passcode: S.code, p_kind: kind, p_put: put, p_put_front: [], p_delete: [] });
    if (!w || w.success === false || !Array.isArray(w.items)) return;
    if (!spGet('f:' + kind)) { familyBase[kind] = famSig(w.items); familyWriteLocal(kind, w.items); }
    famVerify(kind, fl, w.items, n + 1);
  }).catch(e => console.warn('[almatarid]', e)); }, 900 + Math.random() * 900);
}
/* حفظ نموذج تعديل: ما غيّره النموذج فقط (مقارنةً بما فُتح عليه) فوق أحدث نسخة من العنصر */
const famPatch = (cur, seen, next) => { Object.keys(next).forEach(k => { if (famHash(next[k]) !== famHash((seen || {})[k])) cur[k] = next[k]; }); return cur; };
const famGone = () => new Error('حُذف هذا العنصر من جهاز آخر — أغلق النافذة وأعد فتح القسم');
/* fix26: قوائم الأقسام — قراءة آمنة، وإضافة وتعديل فوق المخزَّن الآن لا فوق ذاكرة نافذة فُتحت قبل ساعة. mem = ذاكرة النافذة المفتوحة */
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const objs = v => Array.isArray(v) ? v.filter(isObj) : []; /* عنصر معطوب واحد (والعائلة تكتب الحضور والمنشورات) كان يُسقط النافذة كلها — يُتجاهل في العرض ويبقى على الخادم كما هو (famDiff) */
const famList = key => { try { return objs(JSON.parse(localStorage.getItem(key) || '[]')); } catch (e) { console.warn('[almatarid]', e); return []; } };
function famListSave(key, list, mem) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) { console.warn('[almatarid]', e); throw new Error(QUOTA_MSG); }
  if (mem) mem.splice(0, mem.length, ...list);
}
function famEdit(key, id, change, mem) {
  const list = famList(key), cur = list.find(x => String(x.id) === String(id)); if (!cur) throw famGone();
  change(cur); famListSave(key, list, mem); return cur;
}
const famAdd = (key, item, mem, last) => { const list = famList(key); if (last) list.push(item); else list.unshift(item); famListSave(key, list, mem); return item; };
const famDel = (key, id, mem) => { const list = famList(key), at = list.findIndex(x => String(x.id) === String(id)); if (at < 0) throw famGone(); list.splice(at, 1); famListSave(key, list, mem); };
/* fix95: وصف حذف عنصر من قوائم الأقسام لزر النموذج */
const delOf = (what, key, id, mem, done) => ({ msg: `حذف ${what} نهائياً؟`, run: () => { famDel(key, id, mem); toast('🗑️ حُذف'); done(); } });
/* زر بلا نموذج: الخطأ يظهر للمستخدم ولا تُقال «تم» كاذبة */
const famDo = fn => { try { return fn(); } catch (e) { console.warn('[almatarid]', e); toast('⚠️ ' + e.message); return null; } };
/* حساب الصندوق والمطّلعون وحدة واحدة (بنك باسم وآيبان من جهازين خطأ مالي): إن غيّرهما غيرك يُسأل صاحب التعديل ولا يُستبدل صامتاً */
async function famResolvePrivate(kind, baseSig, local, server) {
  if (familyEmpty(server)) return local;
  if (familyEmpty(local)) return server; /* فارغ لا يمحو ممتلئاً */
  if (kind === 'fund_qatiya') return famMergeQatiya(baseSig, local, server);
  const h = famHash(server), eq = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());
  if (h === famHash(local)) return server;
  if (baseSig && baseSig.f && eq(baseSig.f, famFields(server, ['payers', 'updatedAt']))) return local;
  if (S._ending || $('#app-dlg').open) return null;
  const show = v => kind === 'fund_account' ? `${v.bank || '—'} · ${v.name || '—'} · …${String(v.iban || '').slice(-4)}` : [v.treasurerId, ...(v.extraIds || [])].filter(Boolean).map(id => S.byId.get(id)?.full_name || '؟').join('، ') || '—';
  const yes = await confirmDlg(`⚠️ تغيّر ${kind === 'fund_account' ? 'حساب الصندوق' : 'المطّلعون على الصندوق'} من جهاز آخر بعد أن فتحته هنا.\nالمحفوظ الآن: ${show(server)}\nتعديلك: ${show(local)}\nموافق = يُعتمد تعديلك، إلغاء = يبقى المحفوظ.`);
  return yes ? local : S._ending ? null : server;
}
const famSig = v => Array.isArray(v) ? { a: v.map(x => { const k = famItemKey(x); return [k, _codeHash(JSON.stringify(x)), k[0] === 'j' || k[0] === 'v' ? x : null]; }) } : famObjSig(v);
const famSigC = v => ({ c: 1, members: famSig((v && v.members) || []), custom: famSig((v && v.custom) || []), meta: Object.fromEntries(Object.entries((v && v.meta) || {}).map(([k, x]) => [k, _codeHash(JSON.stringify(x))])) });
function famDiff(baseSig, local) {
  const b = new Map(((baseSig && baseSig.a) || []).map(([k, h, j]) => [k, { h, j }]));
  const l = new Set(local.map(famItemKey));
  const put = [], putFront = [];
  const firstOld = local.findIndex(x => b.has(famItemKey(x)));
  local.forEach((x, i) => { const k = famItemKey(x), o = b.get(k); if (o && o.h === _codeHash(JSON.stringify(x))) return; (!o && (firstOld < 0 || i < firstOld) ? putFront : put).push(x); });
  const del = [...b.entries()].filter(([k]) => k[0] !== 'v' && !l.has(k)).map(([k, o]) => o.j != null ? o.j : famKeyObj(k)); /* 'v' = عنصر غير صالح تجاهله العرض: غيابه هنا ليس حذفاً */
  return { put, putFront, del };
}
function famApply(server, d) { /* مطابق لـ public._fam_merge_array في SQL 15 */
  const delK = new Set(d.del.map(famItemKey));
  let cur = (Array.isArray(server) ? server : []).filter(e => !delK.has(famItemKey(e)));
  const puts = new Map([...d.put, ...d.putFront].map(x => [famItemKey(x), x]));
  cur = cur.map(e => puts.get(famItemKey(e)) || e);
  const ck = new Set(cur.map(famItemKey));
  return [...d.putFront.filter(x => !ck.has(famItemKey(x))), ...cur, ...d.put.filter(x => !ck.has(famItemKey(x)))];
}
function famDiffC(baseSig, local) {
  const b = baseSig && baseSig.c ? baseSig : { members: { a: [] }, custom: { a: [] }, meta: {} };
  const meta = (local && local.meta) || {};
  return {
    members: famDiff(b.members, (local && local.members) || []), custom: famDiff(b.custom, (local && local.custom) || []),
    metaPut: Object.fromEntries(Object.entries(meta).filter(([k, x]) => b.meta[k] !== _codeHash(JSON.stringify(x)))),
    metaDel: Object.keys(b.meta).filter(k => !(k in meta))
  };
}
function famApplyC(server, d) {
  const s = server && typeof server === 'object' && !Array.isArray(server) ? server : {};
  const meta = { ...(s.meta || {}), ...d.metaPut }; d.metaDel.forEach(k => delete meta[k]);
  return { ...s, meta, members: famApply(s.members, d.members), custom: famApply(s.custom, d.custom) };
}
/* المعلّق: مفتاح لكل قسم (لا كائن مشترك تتسابق عليه النوافذ) */
const spMem = {}; /* fix26: إن امتلأ تخزين الجهاز كانت علامة «معلّق» تضيع صامتة فلا يُرسل التعديل أبداً — تبقى في الصفحة ويُرسل الآن */
const spGet = id => { try { return JSON.parse(localStorage.getItem(SP + id) || 'null') || spMem[id] || null; } catch (e) { return spMem[id] || null; } };
const spSet = (id, p) => { delete spMem[id]; try { if (p) localStorage.setItem(SP + id, JSON.stringify(p)); else localStorage.removeItem(SP + id); } catch (e) { console.warn('[almatarid]', e); if (p) spMem[id] = p; } };
(function syncLegacyMigrate() { /* صيغة fix02: كائن واحد almatarid_sync_pending */
  try { const o = JSON.parse(localStorage.getItem(SYNC_PENDING) || 'null'); if (o && typeof o === 'object') Object.entries(o).forEach(([id, p]) => { if (p && !spGet(id)) spSet(id, p); }); localStorage.removeItem(SYNC_PENDING); } catch (e) { console.warn('[almatarid]', e); }
})();
const lsScan = pre => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(pre)) out.push(k); } return out; };
/* fix26: ما يُكتب على الجهاز وسمٌ من خانتين لا البصمة الكاملة — كانت تبقى بعد الخروج في أكثر من موضع ويُستخرج منها رمز المستخدم.
   الوسم يطابقه مئات آلاف الرموز، فتُشفع المطابقة بهوية الصاحب (who)، والفصل في المشفّر لفكّه بالرمز نفسه. */
const tagOf = v => v ? String(v).slice(0, 2) : 'no', codeTag = c => tagOf(_codeHash(c)), sameTag = v => !!v && !!S.code && tagOf(v) === codeTag(S.code);
(function tagMigrate() { /* بصمات كاملة كتبها إصدار أقدم تُقصَّر في مكانها */
  try {
    localStorage.removeItem('almatarid_logout');
    for (const k of ['almatarid_me_ch', 'almatarid_me_skip']) { const v = localStorage.getItem(k); if (v && v.length > 2) localStorage.setItem(k, tagOf(v)); }
    for (const k of lsScan(SP)) { const id = k.slice(SP.length), p = spGet(id); if (p && p.ch && p.ch.length > 2) spSet(id, { ...p, ch: tagOf(p.ch) }); }
    for (const k of lsScan(PK)) {
      const at = k.indexOf(':', PK.length), h = k.slice(PK.length, at), rec = h.length > 2 && !h.includes('.') ? JSON.parse(localStorage.getItem(k) || 'null') : null; if (!rec) continue;
      const n = PK + tagOf(h) + '.' + (rec.at || 0).toString(36) + k.slice(at);
      ['ch', 'ch2'].forEach(x => { if (rec[x]) rec[x] = tagOf(rec[x]); }); localStorage.setItem(n, JSON.stringify(rec)); localStorage.removeItem(k);
    }
  } catch (e) { console.warn('[almatarid]', e); }
})();
const syncPendingRead = () => Object.fromEntries([...new Set([...lsScan(SP).map(k => k.slice(SP.length)), ...Object.keys(spMem)])].map(id => [id, spGet(id)]).filter(([, p]) => p));
const syncWho = () => S.role === 'user' ? 'u:' + nid((S.user && (S.user.member_id || S.user.name)) || '') : (S.role === 'branch' || S.role === 'reader') ? S.role + ':' + nid((S.branch && S.branch.root_id) || '') : S.role;
const famBaseFl = (sig, fl, t) => sig.c ? { fl: { m: famJoin(fl && fl.m, t && t.m), c: famJoin(fl && fl.c, t && t.c) } } : sig.a ? { fl: famJoin(fl, t, new Set(sig.a.map(x => x[0]))) } : {};
function syncMark(id, baseSig, touched) {
  const p = spGet(id), base = { ...(p ? p.base : baseSig) };
  if (!p || base.fl) Object.assign(base, famBaseFl(base, base.fl, touched)); /* fix26؛ معلّقٌ من إصدار أقدم (بلا fl) يبقى على طريقته */
  spSet(id, p ? { ...p, base, v: (p.v || 1) + 1 } : { base, v: 1, ch: codeTag(S.code), who: syncWho(), at: Date.now() });
}
const syncMine = p => !!p && sameTag(p.ch) && (!p.who || S.role === 'visitor' || p.who === syncWho()); /* رمز والدور لم يصل بعد: إنهاء جلسة خاملة عند فتح الصفحة قبل وصول الحزمة */
/* بعد حفظ ناجح: يُزال المعلّق إن لم يتغير أثناء الإرسال، وإلا يبقى بأساس جديد ليُرسل الفرق الأحدث */
function syncDone(id, pd, newSig) {
  const p = spGet(id);
  if (!p) return true;
  if (p.v === pd.v) { spSet(id, null); return true; }
  spSet(id, { ...p, base: newSig }); return false; /* fix25: newSig بصمة ما أُرسل لا ما عاد — وإلا عُدّ عنصرٌ أضافه غيرك أثناء الإرسال «محذوفاً» هنا فمُحي */
}
const syncLock = (id, fn) => (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) ? navigator.locks.request('almatarid-sync:' + id, fn) : fn();
const syncLsKey = id => id.startsWith('c:') ? COUNCIL_LS[id.slice(2)] : familyKeyOf(id.slice(2));
/* الركن المشفّر برمز صاحبه (AES-GCM + PBKDF2) */
const _b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
const _unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function parkKey(code, salt, uses = ['encrypt', 'decrypt']) {
  const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, uses);
}
async function parkEncrypt(code, text) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await parkKey(code, salt), new TextEncoder().encode(text));
  return { s: _b64(salt), iv: _b64(iv), d: _b64(new Uint8Array(d)) };
}
async function parkDecrypt(code, enc) {
  const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _unb64(enc.iv) }, await parkKey(code, _unb64(enc.s)), _unb64(enc.d));
  return new TextDecoder().decode(d);
}
/* fix26: الأساس (وفيه زيادات المبالغ ونصوص ما لا معرّف له) داخل التشفير أيضاً — كان يبقى مقروءاً بعد الخروج.
   حقول باسم جديد (ch2/enc2) فتتجاهلها نافذة قديمة مفتوحة بإصدار سابق بدل أن تسيء قراءتها */
const parkRec = (ch, who, at, enc2) => ({ ch2: ch, who2: who, at, enc2 });
function parkWrite(id, rec) {
  const k = PK + tagOf(rec.ch2 || rec.ch) + '.' + (rec.at || Date.now()).toString(36) + ':' + id; /* اسمٌ لكل ركن: مركونٌ أقدم لم يُرسل بعد لا يطمسه الأحدث */
  try { localStorage.setItem(k, JSON.stringify(rec)); return localStorage.getItem(k) != null; } catch (e) { console.warn('[almatarid]', e); return false; }
}
/* معلّق رمزٍ آخر عند التحميل: يُتبنّى للهوية نفسها برمزها الجديد، وإلا يُركن (بقيمته) ولا يحجب نسخة الخادم */
/* fix25: من أغلق الصفحة بلا خروج كانت مسودته تظهر لمن يدخل بعده وتبقى مقروءة بعد خروجه: تُزال من العرض وتُركن مشفّرة.
   رمز صاحبها غير معروف حينها، فيُحفظ عند دخوله مفتاح تشفير فقط (لا يُستخرج ولا يفك) في IndexedDB، ولا يفكها إلا رمزه. */
async function parkKeyDb(rec) { /* بلا معامل: قراءة، null: مسح */
  const db = await idbOpen();
  try { return await new Promise((res, rej) => { const st = db.transaction(IDB_STORE, rec !== undefined ? 'readwrite' : 'readonly').objectStore(IDB_STORE), q = rec ? st.put(rec, 'park') : rec === null ? st.delete('park') : st.get('park'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } finally { db.close(); }
}
function parkUnview(k, val, base) { /* يبقى ما كان قبل المسودة ولم يتغير؛ وأقسام الصندوق وما كله مسودة تُزال */
  const b = new Map(((base && base.a) || []).map(([x, h]) => [x, h])), rest = Array.isArray(val) ? val.filter(x => b.get(famItemKey(x)) === _codeHash(JSON.stringify(x))) : [];
  familySuppress = true;
  try { if (rest.length) localStorage.setItem(k, JSON.stringify(rest)); else localStorage.removeItem(k); } catch (e) { console.warn('[almatarid]', e); } finally { familySuppress = false; }
}
const syncAdoptOrPark = () => syncLock('adopt-park', async () => {
  const mine = codeTag(S.code), who = syncWho(), code = S.code;
  let kept = null; try { kept = await parkKeyDb(); } catch (e) { console.warn('[almatarid]', e); }
  for (const [id, p] of Object.entries(syncPendingRead())) {
    if (syncMine(p)) continue;
    if (p.ch && p.who && p.who === who && (who === 'owner' || who === 'editor' || who.startsWith('branch:'))) { spSet(id, { ...p, ch: mine }); continue; } /* تغيّر رمز الهوية نفسها */
    const k = syncLsKey(id); let val = null;
    try { val = k ? JSON.parse(localStorage.getItem(k) || 'null') : null; } catch (e) { val = null; }
    let rec = { ch: tagOf(p.ch), who: p.who || '', base: p.base, at: p.at || Date.now() };
    if (kept && kept.key && tagOf(kept.ch) === rec.ch && (!kept.who || !p.who || kept.who === p.who)) try {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      rec = parkRec(rec.ch, rec.who, rec.at, { s: _b64(kept.salt), iv: _b64(iv), d: _b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kept.key, new TextEncoder().encode(JSON.stringify({ v: val, b: p.base }))))) });
    } catch (e) { console.warn('[almatarid]', e); }
    if (!rec.enc2) rec.val = val;
    if (parkWrite(id, rec)) { spSet(id, null); if (k && !(id.startsWith('c:') && !Array.isArray(val))) parkUnview(k, val, p.base); }
  }
  if (code && !S._ending && typeof crypto !== 'undefined' && crypto.subtle && !(kept && kept.ch === mine && kept.who === who)) try {
    const salt = crypto.getRandomValues(new Uint8Array(16)); await parkKeyDb({ ch: mine, who, salt, key: await parkKey(code, salt, ['encrypt']) });
  } catch (e) { console.warn('[almatarid]', e); }
});
/* المركون لصاحبه: يُرسل فوق نسخة الخادم ثم يُزال؛ ويُحذف ما مضى عليه 30 يوماً */
async function syncRestoreParked() {
  const who = syncWho(), all = lsScan(PK).map(k => { let rec; try { rec = JSON.parse(localStorage.getItem(k)); } catch (e) { rec = null; } return [k, rec]; }).sort((a, b) => ((a[1] && a[1].at) || 0) - ((b[1] && b[1].at) || 0));
  for (const [k, rec] of all) {
    if (!rec || Date.now() - (rec.at || 0) > 30 * 864e5) { try { localStorage.removeItem(k); } catch (e) { /* تجاهل */ } continue; }
    const id = k.slice(PK.length).split(':').slice(1).join(':');
    const tag = sameTag(rec.ch2 || rec.ch); /* المشفّر: الوسم ثم الفك؛ والصريح: الوسم والهوية معاً، أو الهوية وحدها للمالك والمحرر والفرع */
    if (!(rec.enc || rec.enc2 ? tag : (tag && (!rec.who || rec.who === who)) || (rec.who && rec.who === who && (who === 'owner' || who === 'editor' || who.startsWith('branch:'))))) continue;
    let val = rec.val, base = rec.base;
    if (rec.enc2) { try { const o = JSON.parse(await parkDecrypt(S.code, rec.enc2)); val = o.v; base = o.b; } catch (e) { console.warn('[almatarid]', e); continue; } }
    else if (rec.enc) { try { val = JSON.parse(await parkDecrypt(S.code, rec.enc)); } catch (e) { console.warn('[almatarid]', e); continue; } }
    const kind = id.slice(2);
    if (val == null) { try { localStorage.removeItem(k); } catch (e) { /* تجاهل */ } continue; } /* fix26: مركون بلا قيمة لا يُرسل «حذفاً» لكل القسم */
    try {
      await syncLock(id, async () => {
        const merged = id.startsWith('c:') ? await councilSaveMerged(kind, base, val) : await familySaveMerged(kind, base, val);
        if (merged == null) return;
        localStorage.removeItem(k);
        if (spGet(id)) return; /* تعديل أحدث معلّق — يُرسل فوقه */
        if (id.startsWith('c:')) { councilBase(kind, merged); councilWriteLocal(kind, merged); if (councilExt) councilExt(kind, merged); }
        else { familyBase[kind] = famSig(merged); familyWriteLocal(kind, merged); }
      });
    } catch (e) { console.warn('[almatarid]', e); }
  }
}
async function familyFetch(kind) {
  if (familyV2 !== false) {
    try { const r = await rpc('get_family_state_v2', { p_passcode: S.code, p_kind: kind || null }); familyV2 = true; return r; }
    catch (e) { if (!_sql09Missing(e)) throw e; familyV2 = false; /* SQL 14 لم يُشغَّل بعد */ }
  }
  return rpc('get_family_state', { p_passcode: S.code });
}
const familyMemKind = kind => kind.startsWith('album:');
function familyWriteLocal(kind, items) {
  const k = familyKeyOf(kind); if (!k) return;
  if (familyMemKind(kind)) { /* الألبومات: ذاكرة الجلسة لا التخزين — لا تملأ الجهاز */
    if (items == null) familyMem.delete(kind); else familyMem.set(kind, items);
    if (!spGet('f:' + kind)) try { localStorage.removeItem(k); } catch (e) { console.warn('[almatarid]', e); }
    return;
  }
  familySuppress = true;
  try { if (items == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(items)); } catch (e) { console.warn('[almatarid]', e); toast('⚠️ مساحة التخزين على الجهاز ممتلئة — بعض الأقسام لم تُحفظ محلياً'); } finally { familySuppress = false; }
}
/* قراءة قسم: المحلي (عليه تعديل) ثم نسخة الخادم في الذاكرة */
const familyRead = (lsKey, dflt) => { try { const v = localStorage.getItem(lsKey); if (v != null) return JSON.parse(v); } catch (e) { console.warn('[almatarid]', e); } const kind = familyKindOf(lsKey); return kind && familyMem.has(kind) ? familyMem.get(kind) : dflt; };
async function familySaveMerged(kind, baseSig, items) {
  familyLastErr = ''; familyDenied = false;
  /* صلاحيات المستخدم الفردي تُطبَّق بعد التحميل — حتى ذلك الحين الخادم وحده يحكم */
  const userPending = S.role === 'family' && !!sessionStorage.getItem('almatarid_user_token');
  if (FAMILY_PRIVATE.has(kind) && !userPending && !familyPrivateWriteOk(kind)) { familyLastErr = 'حساب الصندوق للمالك وأمين الصندوق وصاحب الصلاحية'; return null; }
  if (Array.isArray(items) && familyMergeRpc !== false && !FAMILY_PRIVATE.has(kind)) {
    const d = await famRebase(famDiff(baseSig, items), baseSig && baseSig.fl, async () => { const r = await familyFetch(kind); return r && r.state ? r.state[kind] : null; }); /* fix26 */
    if (familyFamilyKind(kind) && !canEdit() && new TextEncoder().encode(JSON.stringify(d)).length > 190000) { familyLastErr = 'التعديل أكبر من المسموح للعائلة (200 كيلوبايت)'; return null; }
    try {
      const w = await rpc('secure_merge_family_state', { p_passcode: S.code, p_kind: kind, p_put: d.put, p_put_front: d.putFront, p_delete: d.del });
      familyMergeRpc = true;
      if (!w || w.success === false) { familyLastErr = (w && w.message) || ''; familyDenied = !!w && w.code === 'forbidden'; return null; }
      return Array.isArray(w.items) ? w.items : famApply([], d);
    } catch (e) { if (!_sql09Missing(e)) throw e; familyMergeRpc = false; }
  }
  let merged = items;
  if (FAMILY_PRIVATE.has(kind) && !Array.isArray(items)) { /* fix25 */
    const r = await familyFetch(kind);
    if (!r || r.success === false || !r.state) { familyLastErr = (r && r.message) || ''; return null; }
    merged = await famResolvePrivate(kind, baseSig, items, r.state[kind]);
    if (merged == null || famHash(merged) === famHash(r.state[kind])) return merged;
  }
  if (Array.isArray(items)) { const r = await familyFetch(kind), sv = r && r.state ? r.state[kind] : undefined; merged = famApply(sv, await famRebase(famDiff(baseSig, items), baseSig && baseSig.fl, async () => sv)); }
  const w = await rpc('secure_save_family_state', { p_passcode: S.code, p_kind: kind, p_items: merged });
  if (!w || w.success === false) { familyLastErr = (w && w.message) || ''; return null; }
  return merged;
}
const syncFailToast = () => toast(familyLastErr ? '⚠️ لم يُحفظ على الخادم: ' + familyLastErr + ' — بقي على هذا الجهاز' : 'حُفظ على هذا الجهاز فقط — يُرسل للخادم تلقائياً لاحقاً');
/* fix26: ما عُدّل أثناء الإرسال: أساسه ما أُرسل، بحقوله وزياداته */
const famSent = (sig, k, touched) => { let now = null; try { now = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { /* تجاهل */ } return { ...sig, ...famBaseFl(sig, null, now && touched(now)) }; };
function familyFlush(kind, quiet) {
  const id = 'f:' + kind;
  return syncLock(id, async () => {
    const pd = spGet(id); /* يُقرأ داخل القفل: نافذة أخرى قد أرسلته */
    if (!pd) return true;
    if (!syncMine(pd)) return false; /* تعديل برمز آخر — يبقى لصاحبه */
    const k = familyKeyOf(kind); if (!k) return false;
    let items; try { items = JSON.parse(localStorage.getItem(k)); } catch (e) { return false; }
    if (items == null) { spSet(id, null); return true; } /* fix26: مُسحت نسخة القسم من الجهاز (خروج نافذة أخرى) — لا شيء يُرسل، ولا يُمحى الخادم */
    let merged;
    try {
      merged = await familySaveMerged(kind, pd.base, items);
      if (merged == null && familyDenied) merged = await familySaveMerged(kind, pd.base, items); /* fix84: قد يكون سباقاً مع كتابة غيرك: تُعاد مرة فوق أحدث نسخة */
      if (merged == null && familyDenied) return await familyDrop(kind, pd, items, quiet);
    } catch (e) { console.warn('[almatarid]', e); merged = null; familyLastErr = ''; }
    if (merged == null) { if (!quiet) syncFailToast(); return false; }
    familyBase[kind] = famSig(merged); famVerify(kind, pd.base && pd.base.fl, merged);
    if (syncDone(id, pd, famSent(famSig(items), k, x => famTouched(items, x)))) familyWriteLocal(kind, merged); /* لا يُكتب فوق تعديل أحدث أثناء الإرسال */
    return true;
  });
}
/* fix84: تعديل يمنعه الخادم (على ما أضافه غيرك) لا يبقى معلقاً ليُعاد بلا نهاية: ما أضفته أنت جديداً يُرسل وحده، وتعود نسخة الخادم */
async function familyDrop(kind, pd, items, quiet) {
  const why = familyLastErr, r = await familyFetch(kind), srv = r && r.state ? r.state[kind] : null, now2 = spGet('f:' + kind);
  if (!Array.isArray(srv) || (now2 && now2.v !== pd.v)) return false; /* تعذر الجلب أو عُدّل ثانية: يُعاد لاحقاً */
  const known = new Set([...srv.map(famItemKey), ...((pd.base && pd.base.a) || []).map(([k]) => k)]);
  const fresh = (Array.isArray(items) ? items : []).filter(x => !known.has(famItemKey(x)));
  let now = srv;
  if (fresh.length) { const w = await rpc('secure_merge_family_state', { p_passcode: S.code, p_kind: kind, p_put: [], p_put_front: fresh, p_delete: [] }); if (w && Array.isArray(w.items)) now = w.items; }
  spSet('f:' + kind, null); familyBase[kind] = famSig(now); familyWriteLocal(kind, now);
  if (!quiet) toast('⚠️ ' + why);
  return false;
}
function pushFamily(kind, items, prev) {
  if (CFG.DEMO || !S.code || familySuppress) return;
  /* fix26: الأساس ما كان مخزَّناً لحظة التعديل لا ما حُمّل عند الدخول — نافذة أخرى خرجت فمسحته كان يُحسب «حذفاً» لكل ما في القسم */
  syncMark('f:' + kind, famSig(prev), famTouched(prev, items));
  if (!familyServer) return; /* يُرسل بعد التحميل — والمعلّق محفوظ على الجهاز */
  familyChain = familyChain.then(() => familyFlush(kind)).catch(e => console.warn('[almatarid]', e));
}
(function patchFamilyLs() {
  /* fix17: على النموذج لا على الكائن — Firefox (وفق معيار Web Storage) يخزّن الإسناد إلى localStorage.setItem نصاً ولا يستبدل الدالة،
     فكانت تعديلات الأقسام فيه لا تُعلَّم معلّقة ولا تُرسل للخادم ثم تمحوها نسخته عند الدخول التالي */
  const proto = Object.getPrototypeOf(localStorage), native = proto.setItem, orig = (k, v) => native.call(localStorage, k, v);
  proto.setItem = function (k, v) {
    if (this !== localStorage) return native.call(this, k, v); /* sessionStorage كما هو */
    k = String(k); const kind = !familySuppress && familyKindOf(k);
    let prev; if (kind) { try { prev = familyRead(k, undefined); } catch (e) { prev = undefined; } }
    orig(k, v);
    if (kind) { try { pushFamily(kind, JSON.parse(v), prev); } catch (e) { /* قيمة غير JSON تبقى محلية */ } }
  };
})();
/* المجلس واللجان: نفس المحرك بمفاتيحها (SQL 12 + دمج SQL 15) — التحميل عند الدخول وعند فتح المجلس */
const COUNCIL_LS = { decrees: 'almatarid_council_decrees', members: 'almatarid_council_members', offices: 'almatarid_council_offices', committees: 'almatarid_council_committees' };
const councilSync = { server: false, base: {}, raw: {}, chain: Promise.resolve(), mergeRpc: null };
const councilBase = (kind, v) => { councilSync.base[kind] = councilSigOf(kind, v); councilSync.raw[kind] = JSON.stringify(v == null ? null : v); }; /* fix26: raw لحساب ما تغيّر من حقول */
let councilExt = null; /* نافذة المجلس المفتوحة: تحديث ذاكرتها من الخادم أو من نافذة أخرى */
const councilSigOf = (kind, v) => kind === 'committees' ? famSigC(v) : famSig(Array.isArray(v) ? v : []);
const councilEmptyV = v => !v || (Array.isArray(v) ? !v.length : !(v.members || []).length && !Object.keys(v.meta || {}).length && !(v.custom || []).length);
/* fix81: القرار يُوسم معدّلاً أو ملغى من نموذج تعديله، ويبقى نصه محفوظاً */
const DEC_STATUS = [['active', '🟢 نافذ وسارٍ', '#22c55e'], ['amended', '🟡 معدّل بقرار لاحق', '#f59e0b'], ['cancelled', '🔴 ملغى', '#f87171']];
const decStatus = d => DEC_STATUS.find(x => x[0] === (d && d.status)) || DEC_STATUS[0];
const councilCanWrite = () => isStaff() || ['council.decisions', 'council.members', 'council.offices'].some(hasPerm);
const councilReadLocal = kind => { try { return JSON.parse(localStorage.getItem(COUNCIL_LS[kind]) || 'null'); } catch (e) { return null; } };
const councilWriteLocal = (kind, v) => { try { localStorage.setItem(COUNCIL_LS[kind], JSON.stringify(v)); } catch (e) { console.warn('[almatarid]', e); } };
async function famRebaseC(d, fl, now) {
  if (!fl) return d;
  let srv; const get = part => async () => { if (srv === undefined) srv = await now(); return srv && srv[part]; };
  return { ...d, members: await famRebase(d.members, fl.m, get('members')), custom: await famRebase(d.custom, fl.c, get('custom')) };
}
async function councilSaveMerged(kind, baseSig, value) {
  familyLastErr = '';
  if (councilSync.mergeRpc !== false) {
    try {
      const a = { p_passcode: S.code, p_kind: kind };
      const srvNow = async () => { const r = await rpc('get_council_state', { p_passcode: S.code }); return r && r.state ? r.state[kind] : null; }; /* fix26 */
      if (kind === 'committees') { const d = await famRebaseC(famDiffC(baseSig, value), baseSig && baseSig.fl, srvNow); Object.assign(a, { p_put: d.members.put, p_put_front: d.members.putFront, p_delete: d.members.del, p_custom_put: d.custom.put, p_custom_put_front: d.custom.putFront, p_custom_delete: d.custom.del, p_meta_put: d.metaPut, p_meta_delete: d.metaDel }); }
      else { const d = await famRebase(famDiff(baseSig, value), baseSig && baseSig.fl, srvNow); Object.assign(a, { p_put: d.put, p_put_front: d.putFront, p_delete: d.del }); }
      const w = await rpc('secure_merge_council_state', a);
      councilSync.mergeRpc = true;
      if (!w || w.success === false) { familyLastErr = (w && w.message) || ''; return null; }
      return w.items !== undefined ? w.items : value;
    } catch (e) { if (!_sql09Missing(e)) throw e; councilSync.mergeRpc = false; }
  }
  const r = await rpc('get_council_state', { p_passcode: S.code });
  const srv = r && r.state ? r.state[kind] : undefined;
  const fl = baseSig && baseSig.fl, now = async () => srv;
  const merged = kind === 'committees' ? famApplyC(srv, await famRebaseC(famDiffC(baseSig, value), fl, now)) : famApply(srv, await famRebase(famDiff(baseSig, value), fl, now));
  const w = await rpc('secure_save_council_state', { p_passcode: S.code, p_kind: kind, p_items: merged });
  if (!w || w.success === false) { familyLastErr = (w && w.message) || ''; return null; }
  return merged;
}
function councilFlush(kind, onApplied, quiet) {
  const id = 'c:' + kind;
  return syncLock(id, async () => {
    const pd = spGet(id);
    if (!pd) return true;
    if (!syncMine(pd)) return false;
    const sent = councilReadLocal(kind); let merged;
    if (sent == null) { spSet(id, null); return true; } /* fix26: كان يُرسل «قائمة فارغة» فيحذف القرارات كلها */
    try { merged = await councilSaveMerged(kind, pd.base, sent); } catch (e) { console.warn('[almatarid]', e); merged = null; familyLastErr = ''; }
    if (merged == null) { if (!quiet) syncFailToast(); return false; }
    councilBase(kind, merged);
    if (syncDone(id, pd, famSent(councilSigOf(kind, sent), COUNCIL_LS[kind], x => kind === 'committees' ? famTouchedC(sent, x) : famTouched(sent, x)))) { councilWriteLocal(kind, merged); const cb = councilExt || onApplied; if (cb) cb(kind, merged); } /* fix26: آخر نافذة مجلس فُتحت لا التي حفظت */
    return true;
  });
}
function pushCouncilKind(kind, value, openSig, onApplied) {
  if (CFG.DEMO || !S.code) return;
  let was = null; try { was = JSON.parse(councilSync.raw[kind] || 'null'); } catch (e) { /* تجاهل */ }
  syncMark('c:' + kind, kind in councilSync.base ? councilSync.base[kind] : openSig, kind === 'committees' ? famTouchedC(was, value) : famTouched(was, value)); /* fix26 */
  if (!councilSync.server) return;
  councilSync.chain = councilSync.chain.then(() => councilFlush(kind, onApplied)).catch(e => console.warn('[almatarid]', e));
}
async function councilLoad(onApplied) {
  if (CFG.DEMO || !S.code) return false;
  if (onApplied) councilExt = onApplied;
  try {
    const r = await rpc('get_council_state', { p_passcode: S.code });
    if (!r || r.success === false || !r.state) return false;
    await syncAdoptOrPark();
    const pend = syncPendingRead(), kinds = Object.keys(COUNCIL_LS);
    const serverEmpty = kinds.every(k => councilEmptyV(r.state[k]));
    const localHas = kinds.some(k => !councilEmptyV(councilReadLocal(k)));
    councilSync.server = true;
    if (serverEmpty && localHas && councilCanWrite() && !localStorage.getItem('almatarid_council_migrated')) {
      let ok = true;
      for (const k of kinds) { const v = councilReadLocal(k); if (councilEmptyV(v)) continue; const w = await rpc('secure_save_council_state', { p_passcode: S.code, p_kind: k, p_items: v }).catch(() => null); if (!w || w.success === false) ok = false; else { councilBase(k, v); spSet('c:' + k, null); } }
      if (ok) { localStorage.setItem('almatarid_council_migrated', '1'); toast('✅ رُحّل المجلس واللجان إلى الخادم'); }
      return true;
    }
    const officesBefore = JSON.stringify(officeRecords());
    kinds.forEach(k => {
      const v = r.state[k];
      const has = k === 'committees' ? (v && typeof v === 'object' && !Array.isArray(v)) : (Array.isArray(v) && (k !== 'offices' || v.length));
      if (!has) return;
      councilBase(k, v);
      if (!pend['c:' + k]) { councilWriteLocal(k, v); const cb = councilExt || onApplied; if (cb) cb(k, v); }
    });
    if (JSON.stringify(officeRecords()) !== officesBefore && S.members.length) render();
    kinds.forEach(k => { if (syncMine(pend['c:' + k])) councilSync.chain = councilSync.chain.then(() => councilFlush(k, onApplied)).catch(e => console.warn('[almatarid]', e)); });
    return true;
  } catch (e) { return false; /* SQL 12 لم يُشغَّل بعد — احتياط محلي كما كان */ }
}
/* نافذة أخرى غيّرت المجلس: حدّث نافذة المجلس المفتوحة هنا، فلا تكتب ذاكرتها القديمة فوقه */
window.addEventListener('storage', e => {
  if (!e.key || e.newValue == null || !councilExt) return;
  const kind = Object.keys(COUNCIL_LS).find(k => COUNCIL_LS[k] === e.key);
  if (kind) try { councilExt(kind, JSON.parse(e.newValue)); } catch (x) { console.warn('[almatarid]', x); }
});
/* الخروج: المعلّق يُركن مشفّراً برمزك ويُزال من العرض (لا يراه من يدخل بعدك) ويُرسل عند دخولك التالي؛
   ويُمسح ما تأكد وجوده على الخادم. لا يُمحى ما ليس له نسخة على الخادم ولا ركن. يرجع false عند الإلغاء. */
/* fix25: سؤال خروج واحد يشمل التعديلات التي لم تصل (كانا سؤالين متتاليين) — مهلة قصيرة لما هو قيد الإرسال */
const canParkNow = () => typeof crypto !== 'undefined' && !!crypto.subtle && !!S.code;
async function logoutAsk() {
  await Promise.race([Promise.allSettled([familyChain, councilSync.chain]), new Promise(res => setTimeout(res, 700))]);
  const pend = syncPendingRead(), n = Object.keys(pend).filter(id => syncMine(pend[id])).length;
  if (!n) return confirmDlg(T('confirmLogout'));
  return confirmDlg(isEn() ? `Log out?\n\n⚠️ ${n} section(s) have edits that have not reached the server yet.\n${canParkNow() ? 'They are kept on this device encrypted with your code, hidden from the next person, and sent at your next login with the same code.' : 'They stay on this device and are sent at your next login with the same code.'}`
    : `تسجيل الخروج؟\n\n⚠️ يوجد ${n} قسم بتعديلات لم تصل الخادم بعد.\n${canParkNow() ? 'تُخبّأ مشفّرة برمزك على هذا الجهاز فلا يراها من يدخل بعدك، وتُرسل تلقائياً عند دخولك التالي بنفس الرمز.' : 'تبقى على هذا الجهاز وتُرسل تلقائياً عند الدخول التالي بنفس الرمز.'}`);
}
async function familyClearLocal(opts = {}) {
  if (opts.silent && S._ending && $('#app-dlg')?.open) $('#app-dlg-cancel').click(); /* fix25: سؤال معلّق لا يؤخر إنهاء الجلسة */
  if (!opts.silent && !(await logoutAsk())) return false;
  S._ending = true; /* fix26: لا سؤال ولا تحديث بعد تأكيد الخروج — كان سؤال تعارض الصندوق يعلّقه */
  try { await familyChain; await councilSync.chain; } catch (e) { console.warn('[almatarid]', e); }
  const pend = syncPendingRead(), mineIds = Object.keys(pend).filter(id => syncMine(pend[id]));
  const canPark = canParkNow();
  const parked = new Set();
  if (canPark) for (const id of mineIds) {
    const k = syncLsKey(id); if (!k) continue;
    try {
      const raw = localStorage.getItem(k), p = pend[id];
      if (parkWrite(id, parkRec(p.ch, p.who || syncWho(), Date.now(), await parkEncrypt(S.code, `{"v":${raw == null ? 'null' : raw},"b":${JSON.stringify(p.base || null)}}`)))) { spSet(id, null); localStorage.removeItem(k); parked.add(id); }
    } catch (e) { console.warn('[almatarid]', e); }
  }
  const left = syncPendingRead();
  if (familyServer) Object.keys(familyBase).concat([...FAMILY_PRIVATE]).forEach(kind => {
    if (left['f:' + kind]) return;
    const k = familyKeyOf(kind); if (k) try { localStorage.removeItem(k); } catch (e) { console.warn('[almatarid]', e); }
  });
  if (councilSync.server) Object.keys(COUNCIL_LS).forEach(kind => { if (!left['c:' + kind] && kind in councilSync.base) try { localStorage.removeItem(COUNCIL_LS[kind]); } catch (e) { console.warn('[almatarid]', e); } });
  familyMem.clear();
  /* مفتاح الركن لا حاجة له بعد الخروج ما لم يبقَ معلّق تعذّر ركنه */
  try { const kept = await parkKeyDb(); if (kept && tagOf(kept.ch) === codeTag(S.code) && !Object.values(syncPendingRead()).some(syncMine)) await parkKeyDb(null); } catch (e) { console.warn('[almatarid]', e); }
  if (!opts.relay) try { localStorage.setItem(OUT_KEY, JSON.stringify({ ch: _codeHash(S.code), at: Date.now(), msg: opts.msg || '' })); setTimeout(() => localStorage.removeItem(OUT_KEY), 60); } catch (e) { console.warn('[almatarid]', e); } /* عابر: يصل النوافذ ولا يبقى */
  return true;
}
/* fix26: الخروج يشمل نوافذ الجهاز المفتوحة بالرمز نفسه — كانت تبقى داخلةً وأقسامها ممسوحة من تحتها؛
   ونافذةٌ برمز آخر تعيد جلب أقسامها التي مسحها ذلك الخروج. */
const OUT_KEY = 'almatarid_logout';
window.addEventListener('storage', e => {
  if (e.key !== OUT_KEY || !e.newValue || CFG.DEMO || !S.code || S._ending) return;
  let o; try { o = JSON.parse(e.newValue); } catch (x) { return; }
  if (o && o.ch === _codeHash(S.code)) endSession(o.msg || 'سُجّل الخروج من نافذة أخرى على هذا الجهاز', true);
  else loadFamilyState();
});
let _secAt = 0; /* آخر جلب للأقسام */
async function loadFamilyState() {
  if (CFG.DEMO || !S.code) return;
  _secAt = Date.now();
  councilLoad(); /* المجلس واللجان أيضاً عند الدخول — لا يتأخر إلى فتح المجلس */
  S._famNet = false;
  try {
    const r = await familyFetch(null);
    if (!r || r.success === false || !r.state) return;
    await fundCtlLoad(); /* قبل حجب أقسام الصندوق المحلية — حكم الخادم */
    await syncAdoptOrPark(); /* معلّق رمزٍ آخر لا يحجب نسخة الخادم عنك ولا يُرسل برمزك */
    const state = r.state, pend = syncPendingRead();
    const local = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), kind = k && familyKindOf(k);
      if (!kind) continue;
      try { const v = JSON.parse(localStorage.getItem(k)); if (!familyEmpty(v)) local[kind] = v; } catch (e) { /* تجاهل */ }
    }
    const isPend = kind => !!pend['f:' + kind];
    /* حماية: قبل أول ترحيل على جهاز المالك/المحرر لا يُمحى محليٌّ ممتلئ بقسم خادمي فارغ — يُرحَّل بدلاً من ذلك */
    const unmigrated = !localStorage.getItem('almatarid_family_migrated') && canEdit();
    const keepLocal = kind => unmigrated && familyEmpty(state[kind]) && local[kind] !== undefined;
    Object.entries(state).forEach(([kind, items]) => { if (keepLocal(kind)) return; familyBase[kind] = famSig(items); if (!isPend(kind)) familyWriteLocal(kind, items); });
    if (familyV2 && !familyPrivateOk()) FAMILY_PRIVATE.forEach(kind => { if (!(kind in state) && !isPend(kind)) { const k = familyKeyOf(kind); if (k) try { localStorage.removeItem(k); } catch (e) { console.warn('[almatarid]', e); } } });
    familyServer = true; window.__familyServer = true;
    const toMigrate = Object.keys(local).filter(kind => (!(kind in state) || keepLocal(kind)) && !isPend(kind) && (!FAMILY_PRIVATE.has(kind) || familyPrivateWriteOk(kind)));
    if (toMigrate.length && !localStorage.getItem('almatarid_family_migrated') && (canEdit() || S.role === 'family' || S.role === 'branch')) {
      let ok = true;
      for (const kind of toMigrate) {
        /* المالك/المحرر: استبدال كما كان؛ العائلة ومسؤول الفرع: بالدمج فقط (SQL 18) وأقسامهم فقط */
        if (!canEdit() && !familyFamilyKind(kind)) continue;
        const merged = canEdit() ? await rpc('secure_save_family_state', { p_passcode: S.code, p_kind: kind, p_items: local[kind] }).then(w => w && w.success !== false ? local[kind] : null).catch(() => null)
          : await familySaveMerged(kind, { a: [] }, local[kind]).catch(() => null);
        if (merged == null) ok = false; else { familyBase[kind] = famSig(merged); familyWriteLocal(kind, merged); }
      }
      if (ok) { localStorage.setItem('almatarid_family_migrated', '1'); toast('✅ رُحّلت أقسام الأسرة إلى الخادم'); }
    }
    /* المعلّق (من هذه الجلسة أو قبل إعادة التحميل أو دون اتصال) يُرسل الآن فوق نسخة الخادم */
    Object.keys(pend).filter(id => id.startsWith('f:') && syncMine(pend[id])).forEach(id => { const kind = id.slice(2); familyChain = familyChain.then(() => familyFlush(kind)).catch(e => console.warn('[almatarid]', e)); });
    familyChain = familyChain.then(() => syncRestoreParked()).catch(e => console.warn('[almatarid]', e));
  } catch (e) { if (/تعذر الاتصال|انتهت مهلة/.test((e && e.message) || '')) S._famNet = true; /* fix14: انقطاع — يُعاد عند عودة الاتصال */ /* SQL 13 لم يُشغَّل بعد — احتياط محلي كما كان */ }
}

/* fix14: المعلّق يُعاد إرساله أثناء الجلسة (عودة الاتصال + كل تحديث صامت ناجح) — كان لا يُرسل إلا بإعادة تحميل الصفحة
   رغم رسالة «يُرسل للخادم تلقائياً لاحقاً»، وإقلاعٌ دون اتصال لم يكن يزامن الأقسام أبداً حتى إعادة التحميل. صامت: لا يكرر رسالة الفشل. */
let _syncRetrying = false;
async function syncRetryPending() {
  if (CFG.DEMO || !S.code || _syncRetrying || S._ending || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  _syncRetrying = true;
  try {
    const pend = syncPendingRead(), mine = Object.keys(pend).filter(id => syncMine(pend[id]));
    if (!familyServer) { if (S._famNet || mine.length) await loadFamilyState(); return; } /* يشمل المجلس والمعلّق والمركون؛ لا نداء دوري إن لم يُشغَّل SQL 13 */
    mine.filter(id => id.startsWith('f:')).forEach(id => { familyChain = familyChain.then(() => familyFlush(id.slice(2), true)).catch(e => console.warn('[almatarid]', e)); });
    if (!councilSync.server) { if (mine.some(id => id.startsWith('c:'))) await councilLoad(); }
    else mine.filter(id => id.startsWith('c:')).forEach(id => { councilSync.chain = councilSync.chain.then(() => councilFlush(id.slice(2), null, true)).catch(e => console.warn('[almatarid]', e)); });
    await familyChain; await councilSync.chain;
  } catch (e) { console.warn('[almatarid]', e); } finally { _syncRetrying = false; }
}
window.addEventListener('online', () => setTimeout(() => { if (S.offline) silentRefresh(); syncRetryPending(); }, 1500));
/* fix14: سحب قسم من الخادم قبل تعديل عدّاد مشترك (التصويت) — نسخة الجهاز من وقت الدخول، فكان صوتك يكتب الاستطلاع
   بعدّاداته القديمة ويمحو أصوات من صوّتوا بعد دخولك. لا يسحب فوق تعديل معلّق لم يصل الخادم. */
async function familyPull(kind) {
  if (CFG.DEMO || !S.code || !familyServer || spGet('f:' + kind)) return false;
  try {
    const r = await familyFetch(kind), items = r && r.state ? r.state[kind] : undefined;
    if (items === undefined || spGet('f:' + kind)) return false;
    familyBase[kind] = famSig(items); familyWriteLocal(kind, items); return true;
  } catch (e) { console.warn('[almatarid]', e); return false; }
}

/* ---------- بيانات وهمية للتصميم ---------- */
function demo() {
  const N = ['سالم', 'ناصر', 'فهد', 'خالد', 'عمر', 'سعد', 'ياسر', 'بدر', 'تركي', 'ماجد', 'راشد', 'حمد', 'زياد', 'مازن', 'وليد', 'نايف'];
  const out = []; let n = 0;
  const add = (father, d) => {
    const first = N[n % N.length], id = 'd' + n, i = n++;
    out.push({ id, full_name: father ? `${first} بن ${father.first}` : 'الجد الأكبر', first, father_id: father?.id || null, gender: d === 4 && i % 2 ? 'female' : 'male', birth_order: 1,
      is_alive: d >= 3 || (d === 2 && i % 3 !== 0), nickname: i % 5 === 0 ? 'أبو ' + N[(i + 3) % N.length] : null,
      achievement_badge: i % 11 === 0 && i ? 'دكتور' : null, city: ['النماص', 'أبها', 'الرياض'][i % 3], created_at: i });
    if (d < 4) { const c = d < 2 ? 3 : 1 + (i % 3); for (let j = 0; j < c; j++) add({ id, first }, d + 1); }
  };
  add(null, 0);
  return out;
}

/* ---------- التحميل والدخول ---------- */
async function load(code) {
  let b, offline = false, cachedAt = null;
  const keepUser = S.role === 'user' && (code || '') === S.code; /* fix17: إعادة التحميل بالكود نفسه (بوابة النساء) لا تُسقط هوية المستخدم الفردي — كالتحديث الصامت */
  if (CFG.DEMO) { b = { ok: true, role: 'visitor', members: demo(), wives: [] }; }
  else {
    try { await openPrime(code); b = await getBundle(code); }
    catch (e) {
      /* ع-2 (الجولة 11): الكاش احتياط لانقطاع الشبكة فقط — رفض الخادم
         (رمز خاطئ/قفل/انتهاء جلسة) لا يعرض الكاش أبداً، وإلا رأى الداخل
         برمز جديد بيانات دورٍ لا يملكه؛ والنسخة المعروضة مربوطة برمز
         الدخول الحالي وصلاحيتها 24 ساعة. */
      if (!/تعذر الاتصال|انتهت مهلة/.test(e.message || '')) throw e;
      const cached = await loadCachedBundle();
      if (cached && cached.bundle && Array.isArray(cached.bundle.members) && cached.bundle.members.length
          && (!cached.savedAt || Date.now() - cached.savedAt <= 864e5)
          && !cached.bundle.women_unlocked && roleOk(cached.bundle) && await codeSealOk(cached.codeHash, code)) { /* الجولة 14 (مقترح 6): مطابقة بصمة الرمز إلزامية — نسخة بلا بصمة تُرفض */
        b = cached.bundle; offline = true; cachedAt = cached.savedAt;
      } else throw e; /* بلا نسخة محفوظة صالحة — يتصرف الإقلاع كما قبل */
    }
  }
  S.locked = b.error === 'locked'; S.caps = S.caps || capsRead(); S.triesLeft = b.left;
  if (!b.ok) { queueMicrotask(() => { applyRole(); renderFeat(); }); return false; }
  S.offline = offline;
  S.members = b.members; S.outside = []; S.wives = b.wives; S.role = keepUser && b.role === 'family' ? 'user' : b.role; S.branch = b.branch || null; S.branches = b.branches || [];
  /* fix26: رمز أعاده الخادم «زائراً» (الرابط المفتوح) ليس رمزاً — كان يُعاد إرساله مع كل قسم وكل 90 ثانية فيقفل الجهاز بالمحاولات الخاطئة */
  S.code = !CFG.DEMO && b.role === 'visitor' ? '' : code || '';
  if (S.role !== 'user') { S.user = null; S.perms = []; S.fundCtl = null; }
  S.womenPublic = b.women_names_visible === true; S.womenVisible = S.womenPublic || !!b.women_unlocked; S.accessStats = b.access_stats || null;
  S.featured = Array.isArray(b.featured_sections) ? b.featured_sections : ['events', 'honor'];
  const offEl = $('#offline'); if (offEl) offEl.hidden = !offline;
  if (!CFG.DEMO && !offline) cacheBundle(b);
  if (!CFG.DEMO) S._sig = bundleSig(b); /* fix06: أول تحديث صامت لا يعيد الرسم إن لم يتغير شيء */
  S._etag = null; /* fix46: أول تحديث بعد التحميل يجلب كاملاً ثم تُقارن البصمة */
  if (offline) setTimeout(() => toast('📶 دون اتصال — تُعرض آخر نسخة محفوظة' + (cachedAt ? ' (' + dayHj(cachedAt) + ')' : '')), 500);
  loadFamilyState(); /* بقية الأقسام خادمياً SQL 13 */
  loadFeatureFlags(); /* نظام الإخفاء — تحميل أعلام الميزات (خادم ثم localStorage) وتطبيقها */
  const day = n => new Date(Date.now() + n * 864e5 + 2 * 36e5).toISOString();
  S.events = CFG.DEMO ? [
    { id: 'e1', title: 'حفل زواج (تجريبي)', event_date: day(33), location_name: 'قاعة المناسبات الكبرى', location_url: 'https://maps.google.com', description: 'عقد قران وزواج 💍 — المستضيف: أسرة تجريبية\nالدعوة عامة للعائلة.' },
    { id: 'e2', title: 'اجتماع العائلة السنوي (تجريبي)', event_date: day(60), location_name: 'استراحة العائلة', description: 'اجتماع عائلي 🤝 — المستضيف: كبير العائلة' },
    { id: 'e3', title: 'ملتقى الأبناء (تجريبي)', event_date: day(100), location_name: 'مركز الأحياء', description: 'ملتقى 🎓 — المستضيف: لجنة الشباب' }
  ] : (b.events || []);
  index(); collapseInitial(); linOpenPath();
  if (!CFG.DEMO) updateBranchVisibilityBar(); /* fix26: كان يُرسم مرة بعد 300 مللي ثانية من فتح الصفحة، فمن تأخرت بياناته عن ذلك لا يرى شريط الفروع */
  /* fix08: في DEMO يعمل load() أثناء تقييم السكربت قبل تعريف I18N — كان الرسم الأول يُظهر مفاتيح خام (genWord/aliveM/collapseWord) على البطاقات */
  if (CFG.DEMO) queueMicrotask(() => { linOpenPath(); render(true); showEvent(); openLinkedMember(); }); else { render(true); showEvent(); openLinkedMember(); }
  /* في DEMO يعمل load() متزامناً أثناء تقييم السكربت وقبل تعريف FEAT — تأجيل microtask يتيح
     اكتمال التقييم قبل applyRole/renderFeat (في الإنتاج load() ينتظر RPC أصلاً فلا أثر)؛
     وإلا رمى TDZ على FEAT وابتلعه catch الإقلاع فبقي الشريط فارغاً عند الإقلاع */
  queueMicrotask(() => { applyRole(); renderFeat(); exportNudge(); });
  setTimeout(capsCheck, 1500); /* fix80 */
  checkAnnouncements();
  inboxBadge();
  setTimeout(fetchPhotos, 400);
  setTimeout(checkPersonalInvitation, 600);
  if (!window._almAuto) window._almAuto = setInterval(silentRefresh, 90000);
  if (S.role === 'owner') setTimeout(checkDailyAutoBackup, 2500); /* fix14: دخول المالك من البوابة بعد الإقلاع — كان الفحص الوحيد عند الإقلاع يرى «زائر» فلا نسخة يومية في تلك الجلسة */
  return true;
}
/* fix81: عدد المحاولات الباقية. الخادم يوقف الدخول بعد 8 أخطاء في ربع ساعة؛ يُؤخذ العدد منه إن أرسله، وإلا مما أخطأ به هذا الجهاز */
const TRY_KEY = 'almatarid_tries';
function triesLeft(srv) {
  if (Number.isInteger(srv)) return srv;
  let a = []; try { a = JSON.parse(localStorage.getItem(TRY_KEY) || '[]').filter(t => Date.now() - t < 9e5); } catch (e) { a = []; }
  a.push(Date.now()); try { localStorage.setItem(TRY_KEY, JSON.stringify(a.slice(-10))); } catch (e) { /* تجاهل */ }
  return Math.max(0, 8 - a.length);
}
const badCodeMsg = srv => { const n = triesLeft(srv); return 'الرمز غير صحيح. تأكد منه وحاول مرة أخرى.' + (n < 1 ? '' : ' ' + (n === 1 ? 'بقيت لك محاولة واحدة' : n === 2 ? 'بقيت لك محاولتان' : `بقيت لك ${n} محاولات`) + '، ثم يتوقف الدخول ربع ساعة.'); };
/* fix82: تكبير الخط — عادي، كبير، أكبر — محفوظ على الجهاز، ويعمل قبل الدخول */
const FZ_KEY = 'almatarid_fz', FZ_NAMES = ['عادي', 'كبير', 'أكبر'];
const fzGet = () => { try { return Math.min(2, Math.max(0, +localStorage.getItem(FZ_KEY) || 0)); } catch (e) { return 0; } };
function fzApply(n) {
  const h = document.documentElement; h.classList.toggle('fz1', n === 1); h.classList.toggle('fz2', n === 2);
  document.querySelectorAll('[data-fz]').forEach(x => { x.textContent = FZ_NAMES[n]; });
}
for (const id of ['#m-font', '#gate-font']) $(id).onclick = () => { const n = (fzGet() + 1) % 3; try { localStorage.setItem(FZ_KEY, String(n)); } catch (e) { console.warn('[almatarid]', e); } fzApply(n); if (S.view === 'graph' && S._pos && !$('#vp').hidden) fit(); };
fzApply(fzGet());
function showGate(msg) {
$('#gate-err').hidden = !msg; $('#gate-err').textContent = msg || '';
  $('#code').value = ''; if (!$('#gate').open) $('#gate').showModal(); $('#code').focus(); /* fix26: فتح المفتوح كان يرمي خطأً فتظهر «تعذر الاتصال» بدل السبب */
  capsPeek();
}
$('#gate-form').addEventListener('submit', async e => {
  e.preventDefault();
  const code = $('#code').value.trim(); if (!code) return;
  /* الجولة 13 (هـ): تعطيل زر الدخول أثناء المعالجة لمنع الإرسال المزدوج */
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    if (CFG.DEMO) {
      const du = await tryUserLogin(code);
      if (du && du.disabled) { showGate('حسابك معطّل من المالك — راجعه.'); return; }
      if (du) { applyUserSession(du, code); $('#gate').close(); toast('مرحباً ' + du.name + (du.title ? ' — ' + du.title : '')); return; }
    }
    if (code !== S.code) { _owner2faToken = null; _owner2faTokenAt = null; sessionStorage.removeItem('almatarid_user_token'); } /* fix26: لا يرث الداخل الجديد تحقق من سبقه */
    if (await load(code)) {
      /* fix17: في «الرابط المفتوح» يعيد الخادم حزمة الزائر للرمز الخاطئ — كانت البوابة تُغلق بلا رسالة ويُحفظ الرمز الخاطئ على الجهاز */
      const early = S.role === 'visitor' ? await tryUserLogin(code).catch(() => null) : null;
      if (S.role === 'visitor' && (!early || early.disabled)) { showGate(early ? 'حسابك معطّل من المالك — راجعه.' : badCodeMsg()); return; }
      sessionStorage.setItem('code', code); localStorage.removeItem('almatarid_kids');
      if ($('#gate-remember')?.checked) await rememberCode(code); else rememberForget(); /* fix15 */
      $('#gate').close();
      scheduleIdentityAsk(); /* fix15: أول دخول بالرمز على هذا الجهاز — اختر اسمك */
      /* كود مستخدم فردي: الحزمة وصلت بمستوى العائلة، والهوية والصلاحيات من app_user_login */
      const u = early || await tryUserLogin(code).catch(() => null);
      if (u && u.disabled) { await endDisabled(); return; } /* fix26: كانت الشجرة التي حُمّلت برمزه تبقى معروضة خلف البوابة */
      if (u) { applyUserSession(u, code); if (early) { loadFamilyState(); checkAnnouncements(); setTimeout(fetchPhotos, 400); } toast('مرحباً ' + u.name + (u.title ? ' — ' + u.title : '')); }
    }
    else {
      /* fix25: كود فردي معطّل في وضع «رمز العائلة» كان يُجاب «الرمز غير صحيح» — يُسأل الخادم لما هو بصيغة الأكواد الفردية فقط (8 أرقام) فلا تتضاعف محاولات غيرها */
      const du = !S.locked && /^\d{8}$/.test(code) ? await tryUserLogin(code).catch(() => null) : null;
      showGate(S.locked ? 'محاولات خاطئة كثيرة. انتظر 15 دقيقة ثم حاول من جديد.' : du && du.disabled ? 'حسابك معطّل من المالك — راجعه.' : badCodeMsg(S.triesLeft));
    }
  } catch (err) { /* fix81: خطأ في الموقع نفسه كان يُعرض انقطاعاً */
    console.warn('[almatarid]', err); const net = !navigator.onLine || /تعذر الاتصال|انتهت مهلة/.test((err && err.message) || '') || (err && err.status >= 500);
    showGate(net ? 'تعذر الاتصال بالخادم. تأكد من الإنترنت وحاول بعد قليل.' : 'حدث خطأ في الموقع، وليس في رمزك. أعد تحميل الصفحة، وإن تكرر فأبلغ المالك.');
  }
  finally { if (btn) btn.disabled = false; }
});
$('#gate-x').onclick = () => $('#gate').close();
/* fix81: إغلاق البوابة بلا رمز كان يكشف شجرة فارغة وأزراراً لا تعمل ونموذجاً يُكتب ثم يُرفض. الآن أي زر يعيد البوابة ولا يفتح شيء */
let _booting = true;
const noCode = () => !CFG.DEMO && !_booting && !S._ending && !S.code && !S.members.length;
function syncClosed() { const c = $('#closed-note'); if (c) c.hidden = !noCode(); document.body.classList.toggle('closed', noCode()); }
$('#closed-go').onclick = () => showGate();
document.addEventListener('click', e => {
  if (!noCode() || !e.target.closest || e.target.closest('dialog')) return;
  const t = e.target.closest('button,summary,a[href],input,select,[role=button]');
  if (!t || t.matches('#btn-login,#btn-lang,#closed-go')) return;
  e.preventDefault(); e.stopImmediatePropagation(); showGate();
}, true);
const isStaff = () => ['owner', 'editor'].includes(S.role);
const canEdit = () => isStaff() || hasPerm('members.edit'); /* أقسام العائلة: الخادم يقبلها من صاحب الصلاحية */
/* fix80: الشجرة والمناسبات وما يحفظه الخادم بدواله الخاصة: لصاحب الصلاحية حين يعلن الخادم قبولها */
const canTree = () => isStaff() || (hasPerm('members.edit') && srvCan('members.edit'));
const canEvents = () => isStaff() || hasPerm('events.manage');
/* ميزة 3: الزائر (أو من لم يدخل بعد) لا يرى بيانات الأحياء الشخصية (ميلاد تفصيلي/مدينة/هاتف/كنية/نبذة/صورة/صوت) — تظهر للأقارب المسجلين فقط — والمالك يستطيع إيقاف الحماية من جدول الميزات */
const livingHidden = m => featOn('living-privacy') && (S.role === 'visitor' || !S.role) && m.is_alive !== false; /* fix17: بالدور وحده — رمز خاطئ مكتوب لا يكشفها */
/* fix25: الحجب من المصدر — كانت الخريطة والبحث المتقدم وقصة الحياة والمساعد تقرأ مدينة الحي مباشرة فتظهر للزائر باسمه رغم الحماية.
   القيم تُحفظ جانباً في الذاكرة وتعود عند الدخول أو إن أوقف المالك الحماية. */
const _lpKept = new WeakMap();
/* fix74: مدينة الأنثى — ومن لم يُسجَّل جنسه — لا تُعرض ولا تُشارك؛ تبقى لمن يعدّل سجلها في نموذج التعديل
   والنسخة الاحتياطية وحدهما، وتُحجب من الذاكرة عمّن لا يعدّل */
function cityOf(m) { return m && m.gender === 'male' ? m.city || '' : ''; }
function guardLiving() {
  let changed = false;
  for (const m of allMembers()) {
    const keys = livingHidden(m) ? ['city', 'nickname', 'biography_story', 'bio', 'audio_url'] : (m.gender !== 'male' && !canMember(m) ? ['city'] : []);
    const o = _lpKept.get(m) || {};
    for (const k of Object.keys(o)) if (!keys.includes(k)) { m[k] = o[k]; delete o[k]; changed = true; }
    for (const k of keys) if (m[k]) { o[k] = m[k]; m[k] = null; changed = true; }
    if (Object.keys(o).length) _lpKept.set(m, o); else _lpKept.delete(m);
  }
  return changed;
}
/* هل الميزة ظاهرة؟ (نظام الإخفاء — الجولة الخامسة) — الافتراضي: الكل مخفي إلا حماية الأحياء.
   الجولة 14 (مقترح 3): الأقسام الأساسية الستة (def:true في السجل) ظاهرة افتراضياً كما كانت قبل
   دمجها في السجل، ويخفيها المالك صراحة فتُحفظ بصيغة '-key' في قائمة الظهور نفسها (بلا SQL جديد). */
/* fix08: always = أساسية دائماً ظاهرة (البحث المتقدم والصوتي) — لا يخفيها إعداد قديم ولا زر */
const featOn = k => { try { const fa = featByKey(k); if (fa && fa.always) return true; } catch (e) { /* قبل تعريف السجل */ } const v = S.visibleFeatures || []; if (v.includes('-' + k)) return false; if (v.includes(k)) return true; try { const f = featByKey(k); return f && f.follow ? featOn(f.follow) : !!(f && f.def); } catch (e) { return false; } };
const delegateName = b => S.byId.get(b?.delegate_id)?.full_name || b?.label || '';
const inBranch = m => { for (let p = m, i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) if (p.id === S.branch?.root_id) return true; return false; };
const canMember = m => canTree() || (S.role === 'branch' && inBranch(m));
/* fix22: نص زر الحساب من مصدر واحد — الاسم و«خروج» جزآن، فيُختصر الاسم الطويل وحده وتبقى «خروج» ظاهرة (كانت تختفي خلف «…») */
function renderLoginBtn() {
  const b = $('#btn-login'), inside = !!S.role && S.role !== 'visitor';
  b.classList.toggle('in', inside);
  if (!inside) { b.textContent = T('login'); b.removeAttribute('title'); return; }
  const who = S.role === 'user' ? (S.user?.name || 'مستخدم') + (S.user?.title ? ' · ' + S.user.title : '')
    : roleLabel(S.role) + (S.role === 'branch' ? ' · ' + (S.byId.get(S.branch?.root_id)?.full_name || '') : ''); /* ann50 */
  b.innerHTML = `<span class="who">${esc(who)}</span><span class="sep"> · </span><span class="out">${esc(T('logout'))}</span>${CFG.DEMO && S.role !== 'user' ? '<span class="sep"> (تجريبي)</span>' : ''}`;
  b.title = who + ' · ' + T('logout');
}
function applyRole() {
  renderLoginBtn(); syncClosed();
  const _admPerms = ['members.edit','members.familyEditor','events.announce','settings.inbox','settings.branches','settings.log','backup.export','backup.snapshot'];
  $('#adm-menu').hidden = !(canEdit() || _admPerms.some(hasPerm));
  /* توحيد 18 ديسمبر 2026: ظهور كل بنود الأقسام وأسطحها يقرره مصدر واحد —
     applyFeatureVisibility (سجل FEATURES + MENU_ONLY) — لا حراس أدوار مكررة هنا */
  const _mu = $('#m-users'); if (_mu) _mu.hidden = S.role !== 'owner';
  applyFeatureVisibility(); /* نظام الإخفاء — يعيد تطبيق إظهار/إخفاء أزرار الميزات عند تبديل الدور */
  initFeatToggles();
  syncToggles();
}
$('#btn-login').onclick = async () => {
  if (S.role === 'user') { if (!(await familyClearLocal())) return; S._ending = true; forgetCode(); sessionStorage.removeItem('almatarid_user_token'); await clearCachedBundle().catch(() => {}); /* fix18: نسخة الشجرة على الجهاز تُمسح عند خروج المستخدم الفردي أيضاً — كخروج بقية الأدوار */ location.reload(); return; }
  if (CFG.DEMO) {  // تجربة الأدوار: زائر ثم مالك ثم مسؤول فرع
    S.role = S.role === 'visitor' ? 'owner' : S.role === 'owner' ? 'branch' : 'visitor'; S.code = 'demo';
    S.branch = S.role === 'branch' ? { root_id: S.branches[0]?.root_id || (S.kids.get(S.roots[0]?.id) || [])[0]?.id } : null;
    applyRole(); return render();
  }
  if (S.role && S.role !== 'visitor') { if (!(await familyClearLocal())) return; S._ending = true; forgetCode(); sessionStorage.removeItem('almatarid_user_token'); sessionStorage.removeItem('almatarid_women_auth'); _womenToken = null; _womenTokenExp = 0; await clearCachedBundle().catch(() => {}); location.reload(); } else showGate();
};

/* ---------- الفهارس ---------- */
/* قاعدة المالك 31 ديسمبر 2026 (fix96): أبناء البنات في الشجرة إن كان أبوهم من الأسرة (سجلهم تحت أبيهم)، ومن أبوه من خارجها
   لا يظهر في الشجرة ولا قوائمها ولا أعدادها، ويبقى مع أمه في بطاقتها فقط — هو وذريته.
   S.members = أهل الشجرة، وS.outside = من في بطاقات أمهاتهم، وS.byId يجمعهم (الملف والتعديل والصورة والحذف كما هي)، وS.momKids: الأم ← أبناؤها هؤلاء.
   أبٌ من خارج الأسرة لا سجل له، فيُكتب الابن على أمه: father_id = الأم */
const allMembers = () => S.outside.length ? [...S.members, ...S.outside] : S.members;
const isOutside = m => !!m && S.outside.includes(m);
const kidsAll = id => S.momKids.has(id) ? [...(S.kids.get(id) || []), ...S.momKids.get(id)] : S.kids.get(id) || [];
/* موضعه في الشجرة: بطاقة أمه (أو أقرب من فوقه فيها) */
const treeSpot = m => { for (let i = 0; m && isOutside(m) && i < 60; i++) m = S.byId.get(m.father_id); return m; };
const dropMember = id => { S.members = S.members.filter(x => x.id !== id); S.outside = S.outside.filter(x => x.id !== id); };
function splitOutside() {
  const all = allMembers(), out = new Set();
  const byMom = m => { const p = S.byId.get(m.father_id); return !!p && isFemale(p) && !S.wives.some(w => w.member_id === p.id && (w.id === m.wife_mother_id || !outHusband(p))); };
  for (const m of all) if (byMom(m)) out.add(m.id);
  if (out.size) for (const m of all) { const up = []; for (let p = m; p && !out.has(p.id) && up.length < 60; p = S.byId.get(p.father_id)) up.push(p.id); const top = up.length && S.byId.get(up[up.length - 1]); if (top && out.has(top.father_id)) up.forEach(id => out.add(id)); }
  S.momKids = new Map();
  if (!out.size) { if (S.outside.length) { S.members = all; S.outside = []; } return; }
  S.members = all.filter(m => !out.has(m.id)); S.outside = all.filter(m => out.has(m.id));
}
function index() {
  /* الجولة 13 (هـ): إبطال الجيل المحسوب المخزّن m._g عند إعادة الفهرسة — كان قد يبقى قديماً بعد تغيّر الأب */
  for (const m of allMembers()) delete m._g;
  S.byId = new Map(allMembers().map(m => [m.id, m])); S.kids = new Map(); splitOutside();
  guardLiving(); /* fix74: بعد S.byId لأن صلاحية مسؤول الفرع تُحسب من سلسلة الآباء */
  for (const m of allMembers()) if (m.father_id && S.byId.has(m.father_id)) {
    const at = isOutside(m) && !isOutside(S.byId.get(m.father_id)) ? S.momKids : S.kids;
    if (!at.has(m.father_id)) at.set(m.father_id, []);
    at.get(m.father_id).push(m);
  }
  for (const a of [...S.kids.values(), ...S.momKids.values()]) a.sort((x, y) => (x.birth_order || 99) - (y.birth_order || 99));
  S.roots = S.members.filter(m => !m.father_id || !S.byId.has(m.father_id));
}
const gen = m => { if (m._g) return m._g; let n = 1, p = S.byId.get(m.father_id); while (p && n < 30) { n++; p = S.byId.get(p.father_id); } return m._g = n; };
/* getSubtree: كل أفراد فرع تحت جذر (الجذر أولاً ثم النسل بترتيب BFS) — تستخدمها التقارير (43) والتصدير (44) */
const getSubtree = id => { const root = S.byId.get(id); if (!root) return []; const out = [root]; const q = [root.id]; const seen = new Set([root.id]); while (q.length) { const cur = q.shift(); for (const k of (S.kids.get(cur) || [])) { if (!seen.has(k.id)) { seen.add(k.id); out.push(k); q.push(k.id); } } } return out; };
/* printHtml: طباعة محتوى نافذة منبثقة عبر نافذة طباعة مخصصة — لأن CSS الطباعة العام يخفي الـ dialog فيخفي محتواها */
function printHtml(title, bodyHtml, css = '') { const w = window.open('', '_blank'); if (!w) { toast('اسمح بالنوافذ المنبثقة للطباعة'); return; } const en = isEn(); w.document.write(`<!DOCTYPE html><html lang="${en ? 'en' : 'ar'}" dir="${en ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:sans-serif;padding:16px;color:#000;background:#fff}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px 8px;text-align:${en ? 'left' : 'right'};font-size:13px}h1,h2,h3{color:#92400e}svg{max-width:100%;height:auto}${css}</style></head><body>${bodyHtml}</body></html>`); w.document.close(); if (window.EN?.active) window.EN.doc(w.document); w.focus(); let done; const go = () => { if (!done) { done = 1; w.print(); } }; w.addEventListener('load', () => setTimeout(go, 300)); setTimeout(go, 4000); }
/* اسم البطاقة: الجيلان الأول والثاني بالاسم الكامل، ومن الثالث فأحدث الاسم الأول فقط (بلا سلسلة الأب) */
const shortName = m => {
  const f = S.byId.get(m.father_id); if (!f) return m.full_name;
  for (const sep of [' بن ', ' بنت ']) {
    if (m.full_name.endsWith(sep + f.full_name)) return m.full_name.slice(0, -(sep + f.full_name).length);
    const i = m.full_name.indexOf(sep);
    if (i > 0 && m.full_name.slice(i + sep.length).split(' ')[0] === f.full_name.split(' ')[0]) return m.full_name.slice(0, i);
  }
  return m.full_name;
};
/* fix88: في الإنجليزية الاسم المسجل بالحروف اللاتينية إن وُجد */
const enShort = m => String(m.name_en).split(/ (?:bin|bint|ibn) /i)[0].trim();
const cardName = m => m.name_en && !m.name_masked && isEn() ? (gen(m) <= 2 ? m.name_en : enShort(m)) : gen(m) <= 2 ? m.full_name : shortName(m);
/* fix46: خانة «الأب» في التصدير والتقارير — إن كان المسجّل أماً من بنات الأسرة يُصرَّح بذلك */
const parentCell = f => !f ? '' : (isFemale(f) ? 'الأم: ' : '') + f.full_name;
/* الجولة 15: فحص الجنس الموحد — كل فحوص gender === 'female' على كائن عضو تمر من هنا، والسلوك مطابق حرفياً */
const isFemale = m => m.gender === 'female';
/* الترحم والحالة حسب الجنس: رحمها الله / حية ترزق للأنثى، رحمه الله / حي يرزق للذكر (ann102) */
const keepText = m => isFemale(m) ? T('keepF') : T('keepM');
const ripText = m => isFemale(m) ? T('ripF') : T('ripM'); /* الجولة 10: أعيد تعريفه — حذفه 5b92e5d خطأً فصار render() يرمي عند كل رسم */
const aliveText = m => isFemale(m) ? T('aliveF') : T('aliveM');
/* fix71: الزوج من خارج الأسرة لا خانة له في القاعدة (الزوج في جدول الزوجات عضوٌ في الشجرة)،
   فيُكتب سطراً ثابت البداية في نبذة ابنة الأسرة، ويُقرأ منها في صف «الزوج» */
const OUT_HUSB = 'الزوج (من خارج الأسرة):';
const storyOf = m => String(m.biography_story || m.bio || '');
const outHusband = m => storyOf(m).split('\n').map(x => x.trim()).find(x => x.startsWith(OUT_HUSB))?.slice(OUT_HUSB.length).trim() || '';
const storyText = m => storyOf(m).split('\n').filter(x => !x.trim().startsWith(OUT_HUSB)).join('\n').trim();
const hasHusband = m => S.wives.some(w => w.member_id === m.id && w.marriage_status !== 'divorced') || !!outHusband(m);
/* محارم النسب كما تظهر في الشجرة: الأصول والفروع والإخوة والأعمام وأبناء الإخوة (أبناء العم ليسوا منهم) */
const tooClose = (a, b) => {
  const up = x => { const s = new Set(); for (let p = x, i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) s.add(p.id); return s; };
  const ua = up(a), ub = up(b);
  return ua.has(b.id) || ub.has(a.id) || (!!b.father_id && ua.has(b.father_id)) || (!!a.father_id && ub.has(a.father_id));
};
const TOO_CLOSE_MSG = 'لا يصح هذا الزواج: بينهما محرمية في النسب — راجع الاختيار';
const yearTxt = t => { t = String(t || '').trim(); return !/^\d{3,4}$/.test(t) ? t : t + (+t > 1600 ? ' م' : ' هـ'); }; /* fix26: السنة نص حر — لا يُضاف «هـ» لما كُتب فيه «هـ» أو «م» */
/* اسم بطاقات التهاني والتعازي وإعلاناتها: ثلاثي أو رباعي — الاسم الأول + الأب + الجد + أبو الجد عبر سلسلة الآباء (طلب المالك 2026-10-22) */
const cardLongName = m => {
  if (!m) return '';
  let out = shortName(m), cur = m, p = S.byId.get(m.father_id), n = 1;
  while (p && n < 4) { out += (isFemale(cur) ? ' بنت ' : ' بن ') + shortName(p); cur = p; p = S.byId.get(p.father_id); n++; }
  return out;
};

/* fix14: اسم ثلاثي موحّد (الاسم + الأب + الجد) لقوائم الاختيار — full_name مخزّن بصيغ مختلفة (مفرد/ثنائي/كامل)
   حسب من أدخله، فكانت القائمة تعرضه كما هو. هنا يُبنى من سلسلة الآباء نفسها: الاسم الأول لكل حلقة فقط. */
const firstPart = m => { const s = shortName(m); for (const sep of [' بن ', ' بنت ']) { const i = s.indexOf(sep); if (i > 0) return s.slice(0, i); } return s; };
const triName = m => {
  if (!m) return '';
  let out = firstPart(m), cur = m, p = S.byId.get(m.father_id), n = 1;
  while (p && n < 3) { out += (isFemale(cur) ? ' بنت ' : ' بن ') + firstPart(p); cur = p; p = S.byId.get(p.father_id); n++; }
  return out;
};
const triGenLabel = m => `${triName(m)} (${T('genWord')} ${gen(m)})`;
/* fix72: سلسلة النسب كاملة من شجرة الآباء (الاسم الأول لكل حلقة — «عبد الله» لا يُقصّ).
   رأس الشجرة اسمه المخزّن هو نسبه الأعلى، فيؤخذ من أوله */
const chainName = (m, max = 40) => {
  if (!S.byId.get(m.father_id)) return m.full_name.split(' بن ').slice(0, max).join(' بن ');
  let out = firstPart(m), cur = m, p = S.byId.get(m.father_id), n = 1;
  /* fix73: من لم يُسجَّل جنسه لا يُنسب إليه «بن» ولا «بنت» */
  const link = c => c.gender === 'female' ? ' بنت ' : c.gender === 'male' ? ' بن ' : ' من ذرية ';
  while (p && n < max) { out += link(cur) + firstPart(p); cur = p; p = S.byId.get(p.father_id); n++; }
  return out;
};

/* شارة المنصب بجانب الاسم (طلب المالك 18 ديسمبر 2026): الحاملون السابقون والحاليون لعميد الأسرة وأمينها.
   المصدر الوحيد سجلات «مناصب المجلس» القادمة من الخادم — لا قائمة ثانية.
   المطابقة بتطبيع عربي وتجريد كلمات النسب، وتشترط تطابق أول ثلاثة أجزاء من الاسم على الأقل
   (أو الاسم الكامل) حذراً من التطابق الخاطئ؛ من لا يوجد في البيانات لا شارة له ولا خطأ.
   لا تظهر لاسم مقنّع، وتظهر فقط حيث يظهر الاسم أصلاً، ولا تحل محل شارة الشرف/الوظيفة. */
const OFFICE_BADGE_LABEL = { 'عميد الأسرة': ['عميد الأسرة', 'عميد أسرة سابق'], 'أمين الأسرة': ['أمين الأسرة', 'أمين سابق'] };
const _officeNameParts = name => stripKin(normAr(String(name || '').replace(/[.,،]/g, ' '))).split(' ').filter(w => w && w !== 'د');
let _officeRaw = '', _officeList = [], _officeBadgeCache = new WeakMap();
function officeRecords() {
  let raw = '[]'; try { raw = localStorage.getItem('almatarid_council_offices') || '[]'; } catch (e) { console.warn('[almatarid]', e); }
  if (raw !== _officeRaw) {
    _officeRaw = raw; _officeBadgeCache = new WeakMap();
    try { const v = JSON.parse(raw); _officeList = Array.isArray(v) ? v.filter(o => o && typeof o === 'object') : []; } catch (e) { _officeList = []; }
  }
  return _officeList;
}
function officeBadgeHtml(m) {
  if (!m || !m.full_name || m.name_masked) return '';
  const records = officeRecords();
  if (_officeBadgeCache.has(m)) return _officeBadgeCache.get(m);
  const mp = _officeNameParts(cardLongName(m)); /* الاسم الكامل في البيانات قد يكون الأول فقط، والسلسلة من الآباء هي المطابِقة */
  const labels = [];
  if (mp.length >= 3) for (const seed of records) {
    const lab = OFFICE_BADGE_LABEL[seed.office]; if (!lab) continue;
    const hp = _officeNameParts(seed.holderName);
    if (hp.length >= 3 && hp.slice(0, 3).every((w, i) => mp[i] === w)) labels.push(seed.status === 'current' ? lab[0] : lab[1]);
  }
  const html = labels.map(l => `<span class="bd office">${esc(l)}</span>`).join('');
  _officeBadgeCache.set(m, html);
  return html;
}
/* fix27 (طلب المالك): كل اسم في المجلس والأمناء واللجان يفتح سجل صاحبه في الشجرة. المربوط بمعرّفه يُفتح به، والمكتوب نصاً (بذرة المناصب
   والموقعون ونص القرار) يُطابَق بسلسلة الآباء: ثلاثة أسماء فأكثر، ولفرد واحد في الشجرة كلها — المتشابه أو الناقص يبقى نصاً، فلا يُفتح سجل غيره تخميناً. */
const KIN_W = new Set(['بن', 'ابن', 'بنت', 'ابنه']), NAME_TITLES = new Set('د م ا الدكتور دكتور الدكتوره المهندس مهندس الاستاذ استاذ الشيخ شيخ الفريق اللواء العميد العقيد المقدم الرائد النقيب الملازم القاضي المستشار العم الوالد'.split(' '));
const nameWords = s => norm(String(s ?? '').replace(/\([^)]*\)/g, ' ').replace(/[^\u0621-\u065F\u0670-\u06D3\s]+/g, ' ')).replace(/(^| )عبد (?=ال)/g, '$1عبد').split(' ').filter(Boolean);
let _lineFor = null, _lineMap = null;
function lineageMap() { /* «الاسم الأب الجد…» ← معرّف صاحبه، أو '' إن تشابه اثنان */
  if (_lineFor === S.byId) return _lineMap;
  _lineFor = S.byId; _lineMap = new Map();
  for (const m of S.members) {
    if (m.name_masked) continue;
    const w = [];
    for (let c = m, i = 0; c && i < 30; i++) { const f = S.byId.get(c.father_id); w.push(...nameWords(f ? firstPart(c) : c.full_name).filter(x => !KIN_W.has(x))); c = f; }
    for (let n = 2, k = w[0]; n <= w.length; n++) { k += ' ' + w[n - 1]; _lineMap.set(k, _lineMap.has(k) ? '' : m.id); }
  }
  return _lineMap;
}
const lineageId = (w, female) => { const m = w.length > 2 ? S.byId.get(lineageMap().get(w.join(' '))) : null; return m && (female == null || isFemale(m) === female) ? m.id : ''; };
function nameMemberId(id, name) { /* خانة اسم كاملة: المعرّف المحفوظ أولاً ثم النص */
  const m = S.byId.get(id); if (m) return m.name_masked ? '' : m.id;
  const all = nameWords(name), kin = all.find(x => KIN_W.has(x)), w = all.filter(x => !KIN_W.has(x));
  while (w.length > 3 && NAME_TITLES.has(w[0])) w.shift();
  const bare = w.join(' ').replace(/ (رحمه|رحمها|حفظه|حفظها) الله$/, '').replace(/ (ال مطارد|المطارد|العمري)$/, '').split(' ');
  const female = kin ? kin === 'بنت' || kin === 'ابنه' : null;
  return lineageId(w, female) || lineageId(bare, female);
}
const nameLink = (id, label) => `<button type="button" class="nmlink" data-m04="goto-member" data-m04-id="${esc(id)}" title="افتح سجله في الشجرة">${esc(label)}</button>`;
function linkNames(text) { /* أسماء داخل نص حر: يُشترط «بن/بنت» مرتين فأكثر، وألا يكون الاسم جزءاً من نسب أطول لا يطابق الشجرة */
  const src = String(text ?? ''), t = [...src.matchAll(/[\u0621-\u065F\u0670-\u06D3]+/g)].map(x => ({ s: x.index, e: x.index + x[0].length, w: norm(x[0]) }));
  const next = i => i > 0 && i < t.length && /^[ \u00A0]+$/.test(src.slice(t[i - 1].e, t[i].s)), kinAt = i => KIN_W.has(t[i].w);
  let out = '', at = 0;
  for (let i = 0; i < t.length; i++) {
    if (kinAt(i) || (next(i) && kinAt(i - 1))) continue;
    const w = []; let kin = 0, female = null, hit = null;
    for (let j = i; j < t.length && w.length < 14 && (j === i || next(j)); j++) {
      if (kinAt(j)) { if (!kin++) female = t[j].w === 'بنت' || t[j].w === 'ابنه'; continue; }
      if (w[w.length - 1] === 'عبد' && t[j].w.startsWith('ال')) w[w.length - 1] += t[j].w; else w.push(t[j].w);
      const id = kin > 1 && !(next(j + 1) && kinAt(j + 1)) ? lineageId(w, female) : ''; if (id) hit = { j, id };
    }
    if (hit) { out += esc(src.slice(at, t[i].s)) + nameLink(hit.id, src.slice(t[i].s, t[hit.j].e)); at = t[hit.j].e; i = hit.j; }
  }
  return out + esc(src.slice(at));
}
/* fix53: العدادات تفتح «الإحصائيات» فقط إن كان قسمها ظاهراً لمن يضغط */
function chipsAccess() { const c = $('#chips'), on = secOk('fullstats'); c.style.cursor = on ? 'pointer' : ''; if (on) { c.tabIndex = 0; c.setAttribute('role', 'button'); c.title = T('chipsTitle'); } else ['tabindex', 'role', 'title'].forEach(a => c.removeAttribute(a)); }
function stats() {
  if (!S.members.length) { $('#chips').innerHTML = ''; $('#chips').hidden = true; return; } $('#chips').hidden = false;
  const n = f => S.members.filter(f).length, gens = S.members.reduce((x, m) => Math.max(x, gen(m)), 0);
  const c = [['👥', T('statTotal'), S.members.length, 'total'], ['👨', T('statMale'), n(m => m.gender === 'male'), 'male'], ['👩', T('statFemale'), n(m => isFemale(m)), 'female'],
    ['🟢', T('statAlive'), n(m => m.is_alive), 'alive'], ['⚪', T('statDead'), n(m => m.is_alive === false), 'dead'], ['📜', T('statGens'), gens, 'gens']];
  $('#chips').innerHTML = c.map(([i, l, v, k]) => `<span class="chip" data-k="${k}">${i} <span class="chl">${l}</span> <b>${v}</b></span>`).join(''); /* ann48: بالجوال رموز وأرقام فقط · ann54: الأحياء/المتوفون مخفيان بالجوال */
  chipsAccess();
  $('#chips').onclick = () => secOk('fullstats') && openFamilyStats();
}
const evList = () => (S.events || []).map(e => ({ ...e, t: new Date(e.event_date).getTime() })).filter(e => e.t > Date.now()).sort((a, b) => a.t - b.t);
let evRot = null, evTick = null, evHold = false;
const evType = e => (e.description || '').split(' — ')[0] || T('evTypeDefault');
/* fix34 (طلب المالك): الجوال والآيباد «39 يوماً و23:26» بلا «متبقي» ولا ثوانٍ، وفي اليوم الأخير بالكلمات حتى لا يُظن ساعةً من النهار. والكمبيوتر بالعدّاد الكامل كما كان */
const evCount = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
function evCdHtml(s) {
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  const clock = `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
  const full = isEn() ? (d ? T('evLeft').replace('{d}', d) : '⏳ Time left: {t}').replace('{t}', clock) : `⏳ متبقي ${d ? evCount(d, 'يوم واحد', 'يومان', 'أيام', 'يوماً') + ' و ' : ''}${clock}`; /* fix46: تصريف «يوم» كالجوال */
  const parts = isEn() ? [d && `${d} day${d > 1 ? 's' : ''}`, d ? `${pad(h)}:${pad(m)}` : h && `${h} hr`, !d && m && `${m} min`]
    : [d && evCount(d, 'يوم واحد', 'يومان', 'أيام', 'يوماً'), d ? `${pad(h)}:${pad(m)}` : h && evCount(h, 'ساعة', 'ساعتان', 'ساعات', 'ساعة'), !d && m && evCount(m, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة')];
  const short = parts.filter(Boolean).join(isEn() ? ', ' : ' و') || (isEn() ? 'under a minute' : 'أقل من دقيقة');
  return `<span class="ev-long">${full}</span><span class="ev-short">⏳ ${short}</span>`;
}
function showEvent() {
  if (S.members.length) updateAlertsBadge(); /* fix26: كانت تُحسب مرة بعد نصف ثانية من فتح الصفحة، قبل وصول البيانات */
  const box = $('#event');
  /* توحيد 18 ديسمبر 2026: شريط المناسبات سطح لميزة events-reminders — إخفاؤها يخفيه معها */
  try { if (typeof FEATURES !== 'undefined' && !featOn('events-reminders')) { clearInterval(evRot); clearInterval(evTick); evRot = evTick = null; box.hidden = true; box.innerHTML = ''; return; } } catch (e) { /* قبل تعريف السجل عند الإقلاع */ }
  clearInterval(evRot); clearInterval(evTick); evRot = evTick = null;
  const L = evList();
  box.hidden = !L.length; if (!L.length) { box.innerHTML = ''; return; }
  S.ev = Math.min(S.ev || 0, L.length - 1);
  /* fix14 (طلب المالك): انتقال أنيق — الشريحة القديمة تتلاشى صاعدة ثم تدخل الجديدة، وخط تقدّم ذهبي يُكمل دورة الشريحة
     ويتوقف عند المرور بالفأرة أو التركيز (فيتوقف الدوران معه لأن الدوران يتبع نهاية الخط). إعادة الرسم الدورية كل دقيقة
     لا تومض: الشريحة نفسها لا يُعاد بناؤها. الحركة المخفضة: بلا حركة ومؤقت 7 ثوانٍ كما كان. */
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dir0 = S._evDir || 0; S._evDir = 0;
  const draw = dir => {
    const cur = evList(); if (!cur.length) return showEvent();
    S.ev = Math.min(S.ev || 0, cur.length - 1);
    const e = cur[S.ev];
    const key = [S.ev, S.lang, ...cur.map(x => [x.id, x.title, evType(x)])].join('|'), old = box.querySelector('.evslide');
    if (!dir && old && old.dataset.k === key) return;
    /* fix24: مجموعتان تلتفّان بحسب المساحة — ev-info (النوع والعدّاد ثم العنوان) و ev-act (التفاصيل والتنقّل).
       نسخ .evghost المخفية لبقية المناسبات تشغل الخانة نفسها، فيثبت الارتفاع على أطولها ولا تقفز الشجرة عند التبدّل */
    const slide = (x, n, cls) => `<div class="evslide${cls}"${cls === ' evghost' ? ' aria-hidden="true"' : ` data-k="${esc(key)}"`} data-evid="${esc(x.id)}"><div class="ev-info"><div class="ev-meta"><span class="ev-type">${esc(evType(x))}</span><span class="ev-cd">${evCdHtml(Math.max(0, Math.floor((x.t - Date.now()) / 1000)))}</span></div><b class="ev-title">${esc(x.title)}</b></div>
    <div class="ev-act"><button class="ev-more"><span class="ev-long">${T('evDetails')}</span><span class="ev-short">${T('evDetailsShort')}</span></button>${cur.length > 1 ? `<span class="ev-pg"><button data-evn="-1" aria-label="${T('evPrev')}">›</button>${n + 1} / ${cur.length}<button data-evn="1" aria-label="${T('evNext')}">‹</button></span>` : ''}</div></div>`;
    const html = slide(e, S.ev, dir ? (dir < 0 ? ' in-prev' : ' in-next') : '') + cur.map((x, n) => n === S.ev ? '' : slide(x, n, ' evghost')).join('') + (cur.length > 1 && !reduce ? '<i class="ev-prog" aria-hidden="true"></i>' : ''); /* ann46: غلاف واحد للتلاشي الناعم */
    if (dir && old && !reduce) { old.classList.add(dir < 0 ? 'out-prev' : 'out-next'); const tok = box._evTok = (box._evTok || 0) + 1; setTimeout(() => { if (box._evTok === tok) box.innerHTML = html; }, 340); }
    else { box._evTok = (box._evTok || 0) + 1; box.innerHTML = html; }
  };
  draw(dir0);
  const hold = on => { evHold = on; box.classList.toggle('hold', on); };
  box.onpointerenter = () => hold(true);
  box.onpointerleave = () => hold(false);
  box.onpointerdown = () => hold(true);
  box.onfocusin = () => hold(true);
  box.onfocusout = ev => { if (!box.contains(ev.relatedTarget)) hold(false); };
  box.onanimationend = ev => { if (!reduce && ev.target.classList.contains('ev-prog')) { const cur = evList(); if (cur.length > 1) { S.ev = ((S.ev || 0) + 1) % cur.length; draw(1); } } };
  evTick = setInterval(() => { const cur = evList(); if (!cur.length) return showEvent(); if ((S.ev || 0) >= cur.length) S.ev = 0; const e = cur[S.ev || 0]; if (!e || e.t - Date.now() <= 0) return draw(); const cd = box.querySelector('.ev-cd'); if (cd) { const s = Math.floor((e.t - Date.now()) / 1000); cd.innerHTML = evCdHtml(s); } }, 1000);
  if (L.length > 1 && reduce) evRot = setInterval(() => { if (!evHold) { const cur = evList(); if (cur.length > 1) { S.ev = ((S.ev || 0) + 1) % cur.length; draw(); } } }, 7000);
}
function evDetails(e) {
  e = e || S.evDetail || evList()[S.ev || 0]; if (!e) return;
  S.evDetail = e;
  const d = new Date(e.t || e.event_date), f = (loc, o) => d.toLocaleString(loc, o);
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  const url = /^https?:\/\//.test(e.location_url || '') ? e.location_url : '';
  const locGreg = isEn() ? 'en-GB' : 'ar-SA-u-ca-gregory', locHijri = isEn() ? 'en-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura';
  $('#profile-body').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><h2>${esc(e.title)}</h2>${canEvents() ? `<button type="button" data-ee="${esc(e.id)}" style="flex:none">✏️ تعديل</button>` : ''}</div><p class="sub">${esc((e.description || '').split('\n')[0].split(' — ')[0])}</p>
    <dl>${row(T('evGregDate'), esc(f(locGreg, { dateStyle: 'full', timeStyle: 'short' })))}${row(T('evHijriDate'), esc(f(locHijri, { dateStyle: 'full' })))}
    ${row(T('evPlace'), esc(e.location_name || '') + (url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener">${T('evMapLink')}</a>` : ''))}</dl>
    ${e.description ? `<div class="story">${esc(e.description)}</div>` : ''}
    <div id="ev-rsvp-box"></div>
    <div id="evdoc"></div>`;
  if (!$('#profile').open) $('#profile').showModal();
  renderEventRSVP(e, $('#ev-rsvp-box'));
  loadEvDoc(e);
}
/* توثيق المناسبة: صور داخل الموقع + روابط فيديو + حكاية — للمالك/المحرر أو صاحب المناسبة برمز توثيقها */
const evDocCodes = new Map();
async function loadEvDoc(e, force) {
  const box = $('#evdoc'); if (!box) return;
  if (CFG.DEMO) { renderEvDoc(e, e._media || []); return; }
  if (!force && e._items) { renderEvDoc(e, e._items); return; }
  /* ann30: حالة تحميل فورية + زر استدعاء مباشر (طلب المالك) */
  box.innerHTML = `<h3 class="evdoch">📸 توثيق المناسبة</h3>
    ${e.story ? `<div class="story">${esc(e.story)}</div>` : '<p class="sub">لا حكاية موثقة بعد.</p>'}
    <div class="evdoc-tools"><button data-evload="1">📸 تحميل صور وفيديو المناسبة${e.media_count ? ` (${e.media_count})` : ''}</button></div>
    <p class="sub" id="evloadmsg">جارٍ التحميل…</p>`;
  const lb = box.querySelector('[data-evload]'); if (lb) lb.onclick = () => loadEvDoc(e, true);
  try {
    const r = await storagePhotos({ code: S.code, event: e.id }, 'get_event_media', { p_code: S.code, p_event_id: e.id }); /* fix76: الصور من الحاوية الخاصة */
    if (!r.ok) throw new Error();
    e._items = r.items || [];
    /* ann76: وسوم الوجوه لهذه المناسبة (للعارض المكبّر) */
    try { const tr = await rpc('get_photo_tags', { p_code: S.code, p_event_id: e.id }); e._tags = new Map(); (tr.items || []).forEach(t => { if (!e._tags.has(t.media_id)) e._tags.set(t.media_id, []); e._tags.get(t.media_id).push(t); }); } catch (e) { console.warn('[almatarid]', e); e._tags = new Map(); }
    /* ann78: الحضور اليدوي لهذه المناسبة */
    try { const ar = await rpc('get_event_attendees', { p_code: S.code, p_event_id: e.id }); e._attendees = (ar.items || []).map(x => x.member_id); } catch (e) { console.warn('[almatarid]', e); e._attendees = []; }
    if (S.evDetail === e && $('#evdoc')) renderEvDoc(e, e._items);
  } catch (e) { console.warn('[almatarid]', e);
    const m = $('#evloadmsg'); if (m && S.evDetail === e) m.textContent = 'تعذر تحميل الصور — اضغط الزر أعلاه للمحاولة مرة أخرى';
  }
}
/* ann78: قائمة حضور المناسبة — من وسوم الصور تلقائيًا + إضافة يدوية لمن حضر دون صورة */
function attHtml(e, canDoc) {
  const tagged = new Set();
  (e._tags || new Map()).forEach(list => list.forEach(t => tagged.add(t.member_id)));
  const ids = new Set([...tagged, ...(e._attendees || [])]);
  const list = [...ids].map(id => S.byId.get(id)).filter(Boolean);
  const chips = list.map(m => `<div class="att" data-mid="${esc(m.id)}" tabindex="0" role="button">${S.photos.get(m.id) ? `<img src="${esc(S.photos.get(m.id))}" alt="">` : ''}<span>${esc(cardLongName(m))}</span>${tagged.has(m.id) ? '<i title="يظهر في الصور">📸</i>' : '<i title="حاضر دون صورة">✓</i>'}${canDoc() && !tagged.has(m.id) ? `<button class="x" data-attdel="${esc(m.id)}" aria-label="إزالة من الحضور">✕</button>` : ''}</div>`).join('');
  return `<h3 class="evdoch">👥 الحضور${list.length ? ` (${list.length})` : ''}</h3>` +
    (list.length ? `<div class="attlist">${chips}</div>` : '<p class="sub">لا حضور مسجل بعد — يُضاف تلقائياً من وسوم الصور.</p>') +
    (canDoc() ? `<div class="evdoc-tools"><button data-attadd="1">➕ إضافة حاضرين</button></div>` : '');
}
function renderEvDoc(e, items) {
  const box = $('#evdoc'); if (!box) return;
  const canDoc = () => canEvents() || evDocCodes.has(String(e.id));
  const pass = () => canEvents() ? S.code : evDocCodes.get(String(e.id));
  /* fix46: رمز توثيق المناسبة يضيف ولا يحذف — زر الحذف للمالك والمحرر وحدهما (والخادم يرفض غيرهما) */
  const photos = items.filter(x => x.kind === 'photo'), vids = items.filter(x => x.kind === 'video');
  box.innerHTML = `<h3 class="evdoch">📸 توثيق المناسبة</h3>
    ${e.story ? `<div class="story">${esc(e.story)}</div>` : '<p class="sub">لا حكاية موثقة بعد.</p>'}
    ${photos.length ? `<div class="evgrid">${photos.map(x => `<figure><img src="${esc(x.url)}" alt="${esc(x.caption || 'صورة من المناسبة')}" data-evzoom="${esc(x.id)}" tabindex="0" role="button">${canEvents() ? `<button class="x" data-evdel="${esc(x.id)}" aria-label="حذف صورة">✕</button>` : ''}${x.caption ? `<figcaption>${esc(x.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
    ${vids.map(x => `<div class="evvid">▶️ <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.caption || 'مشاهدة الفيديو')}</a>${canEvents() ? `<button class="x" data-evdel="${esc(x.id)}" aria-label="حذف فيديو">✕</button>` : ''}</div>`).join('')}
    ${attHtml(e, canDoc)}
    <div class="evdoc-tools">${canDoc() ? `<button data-evadd="photo">➕ صورة</button><button data-evadd="video">➕ فيديو (رابط)</button><button data-evadd="story">✏️ ${e.story ? 'تعديل الحكاية' : 'كتابة حكاية المناسبة'}</button>` : `<button data-evadd="code">🎟️ لديّ رمز توثيق هذه المناسبة</button>`}</div>`;
  box.querySelectorAll('[data-evzoom]').forEach(im => im.onclick = () => { const i = photos.findIndex(z => z.id === im.dataset.evzoom); if (i >= 0) evZoom(e, photos, i); });
  box.querySelectorAll('[data-evdel]').forEach(b => b.onclick = async () => {
    if (!await confirmDlg('حذف هذا العنصر من التوثيق؟')) return;
    try {
      if (CFG.DEMO) e._media = (e._media || []).filter(z => z.id !== b.dataset.evdel);
      else { const r = await rpc('secure_delete_event_media', { p_passcode: pass(), p_media_id: b.dataset.evdel }); if (!r.ok) throw new Error(); e.media_count = Math.max(0, (e.media_count || 1) - 1); }
      loadEvDoc(e, true); toast('تم الحذف');
    } catch (e) { console.warn('[almatarid]', e); toast('تعذر الحذف — تأكد من الرمز'); }
  });
  /* ann78: الحضور — فتح الملف بالضغط، وإزالة/إضافة لليدوي فقط */
  box.querySelectorAll('.att').forEach(ch => {
    ch.onclick = ev2 => { if (ev2.target.closest('[data-attdel]')) return; profile(ch.dataset.mid); };
    ch.onkeydown = ev2 => { if ((ev2.key === 'Enter' || ev2.key === ' ') && !ev2.target.closest('[data-attdel]')) { ev2.preventDefault(); profile(ch.dataset.mid); } };
  });
  box.querySelectorAll('[data-attdel]').forEach(b => b.onclick = async ev2 => {
    ev2.stopPropagation();
    const mid = b.dataset.attdel;
    if (CFG.DEMO) { e._attendees = (e._attendees || []).filter(x => x !== mid); renderEvDoc(e, e._items || []); return; }
    try { const r = await rpc('secure_delete_attendee', { p_passcode: pass(), p_event_id: e.id, p_member_id: mid }); if (!r.ok) throw new Error(); e._attendees = (e._attendees || []).filter(x => x !== mid); renderEvDoc(e, e._items || []); toast('تمت الإزالة'); } catch (e) { console.warn('[almatarid]', e); toast('تعذرت الإزالة — تأكد من الرمز'); }
  });
  const attAdd = box.querySelector('[data-attadd]');
  if (attAdd) attAdd.onclick = () => {
    const existing = new Set([...(e._tags ? [...e._tags.values()].flat().map(t => t.member_id) : []), ...(e._attendees || [])]);
    /* ann81: الحضور من الجيل الرابع فما فوق فقط (الأجيال السابقة توفوا جميعًا) ومن الأحياء فقط — والاسم ثلاثي/رباعي دائمًا */
    const GENORD = { 4: 'الرابع', 5: 'الخامس', 6: 'السادس', 7: 'السابع' };
    const items = S.members.filter(m => !existing.has(m.id) && m.is_alive !== false && gen(m) >= 4 && (!m.name_masked || canEdit() || (S.role === 'branch' && inBranch(m)))).map(m => ({ id: m.id, label: cardLongName(m), sub: cityOf(m), group: gen(m) })).sort((a, b) => a.label.localeCompare(b.label, 'ar'));
    const groups = [...new Set(items.map(i => i.group))].sort((a, b) => a - b).map(g => ({ key: g, label: genLabel(g) }));
    if (!items.length) { toast('لا أعضاء متاحون للإضافة'); return; }
    /* ann80: إضافة جماعية — علّم على كل الحاضرين ثم زر واحد */
    openBulkPicker('إضافة حاضرين', items, async ids => {
      if (CFG.DEMO) { e._attendees = [...(e._attendees || []), ...ids]; renderEvDoc(e, e._items || []); toast(`تمت إضافة ${ids.length}`); return; }
      const done = [];
      for (const mid of ids) { try { const r = await rpc('secure_add_attendee', { p_passcode: pass(), p_event_id: e.id, p_member_id: mid }); if (r.ok) done.push(mid); } catch (e) { console.warn('[almatarid]', e);} }
      e._attendees = [...(e._attendees || []), ...done];
      renderEvDoc(e, e._items || []);
      toast(done.length === ids.length ? `تمت إضافة ${done.length}` : `أُضيف ${done.length} من ${ids.length} — راجع الرمز`);
    }, groups);
  };
  box.querySelectorAll('[data-evadd]').forEach(b => b.onclick = async () => {
    const k = b.dataset.evadd;
    if (k === 'code') {
      const c = await promptDlg('أدخل رمز توثيق هذه المناسبة (تحصل عليه من مالك الموقع):'); if (!c) return;
      const code = c.trim();
      if (CFG.DEMO) { evDocCodes.set(String(e.id), code); loadEvDoc(e); return; }
      try {
        const r = await rpc('verify_event_doc', { p_passcode: code, p_event_id: e.id });
        if (r && r.ok) { evDocCodes.set(String(e.id), code); loadEvDoc(e); toast('تم التحقق من الرمز — تقدر توثق الآن'); }
        else toast(r && r.error === 'locked' ? 'محاولات خاطئة كثيرة — انتظر 15 دقيقة ثم حاول' : 'الرمز غير مطابق لهذه المناسبة');
      } catch (e) { console.warn('[almatarid]', e); toast('تعذر التحقق من الرمز'); }
      return;
    }
    if (k === 'photo') { const f = $('#ev-file'); f.dataset.eid = e.id; f.click(); return; }
    if (k === 'video') {
      const u = await promptDlg('رابط الفيديو (يوتيوب/درايف…):'); if (!u) return;
      const cap = await promptDlg('عنوان الفيديو (اختياري):') || '';
      try {
        if (CFG.DEMO) (e._media = e._media || []).push({ id: 'v' + Date.now(), kind: 'video', url: u.trim(), caption: cap.trim() || null });
        else { const r = await rpc('secure_add_event_media', { p_passcode: pass(), p_event_id: e.id, p_kind: 'video', p_url: u.trim(), p_caption: cap.trim() }); if (!r.ok) throw new Error(); e.media_count = (e.media_count || 0) + 1; }
        loadEvDoc(e, true); toast('تمت إضافة الفيديو');
      } catch (e) { console.warn('[almatarid]', e); toast('تعذر الإضافة — تأكد من الرابط أو الرمز'); }
      return;
    }
    if (k === 'story') {
      const s = await promptDlg('حكاية المناسبة (وين كانت؟ أبرز ما صار؟):', e.story || ''); if (s === null) return;
      try {
        if (!CFG.DEMO) { const r = await rpc('secure_set_event_story', { p_passcode: pass(), p_event_id: e.id, p_story: s }); if (!r.ok) throw new Error(); }
        e.story = s.trim() || null; evDetails(); toast('تم حفظ الحكاية');
      } catch (e) { console.warn('[almatarid]', e); toast('تعذر الحفظ — تأكد من الرمز'); }
    }
  });
}
/* عارض الصور: تنقّل سابق/تالي بين صور المناسبة (ann30) */
function evZoom(e, photos, idx) {
  const x = photos[idx]; if (!x) return;
  /* ann76: وسوم الوجوه — الضغط على وجه يفتح ملف صاحبه */
  const tags = (e._tags && e._tags.get(x.id)) || [];
  const tagHtml = tags.map(t => { const m = S.byId.get(t.member_id); if (!m) return ''; return `<button class="evtag" style="left:${t.x / 10}%;top:${t.y / 10}%;width:${t.w / 10}%;height:${t.h / 10}%" data-mid="${esc(t.member_id)}" aria-label="${esc(cardName(m))}"><span>${esc(cardName(m))}</span></button>`; }).join('');
  /* ann77: زر إظهار/إخفاء الوسوم — الافتراضي الوسوم ظاهرة، والاختيار يُحفظ في الجهاز */
  const hideTags = localStorage.getItem('almatarid-hide-tags') === '1';
  $('#profile-body').innerHTML = `<div class="evzoombar"><button class="x" id="evback">→ رجوع</button><span class="sub">${idx + 1} / ${photos.length}</span>
    ${tags.length ? `<button class="x" id="evtags" aria-label="${hideTags ? 'إظهار الوسوم' : 'إخفاء الوسوم'}">${hideTags ? '🏷️ إظهار' : '🏷️ إخفاء'}</button>` : ''}
    <span><button class="x" id="evprev" ${idx === 0 ? 'disabled' : ''} aria-label="الصورة السابقة">‹ سابقة</button>
    <button class="x" id="evnext" ${idx === photos.length - 1 ? 'disabled' : ''} aria-label="الصورة التالية">تالية ›</button></span></div>
    <div class="evzoom-wrap${hideTags ? ' notags' : ''}"><img class="evbig" src="${esc(x.url)}" alt="">${tagHtml}</div>${x.caption ? `<p class="sub">${esc(x.caption)}</p>` : ''}`;
  /* ann85: زر الإغلاق في عرض الصورة يغلق النافذة (لا رجوع هنا) */
  $('#profile-x').textContent = 'إغلاق';
  $('#evback').onclick = () => evDetails();
  const tg = $('#evtags');
  if (tg) tg.onclick = () => { const wrap = document.querySelector('#profile-body .evzoom-wrap'); const hidden = wrap.classList.toggle('notags'); localStorage.setItem('almatarid-hide-tags', hidden ? '1' : '0'); tg.textContent = hidden ? '🏷️ إظهار' : '🏷️ إخفاء'; tg.setAttribute('aria-label', hidden ? 'إظهار الوسوم' : 'إخفاء الوسوم'); };
  /* ann85: تذكّر الصورة — الخروج من الملف يرجع لها */
  document.querySelectorAll('#profile-body .evtag').forEach(b => b.onclick = () => { S.zoomBack = { e, photos, idx }; profile(b.dataset.mid); });
  const pv = $('#evprev'), nx = $('#evnext');
  if (pv) pv.onclick = () => evZoom(e, photos, idx - 1);
  if (nx) nx.onclick = () => evZoom(e, photos, idx + 1);
}
function compressEventPhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(img.src); let w = img.width, h = img.height; const k = Math.min(1, 1280 / Math.max(w, h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k)); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); let q = 0.82, out = cv.toDataURL('image/jpeg', q); while (out.length > 560000 && q > 0.45) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); } res(out); };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}
$('#event').addEventListener('click', ev => {
  const n = ev.target.closest('[data-evn]');
  if (n) { const L = evList(); S.ev = ((S.ev || 0) + +n.dataset.evn + L.length) % L.length; S._evDir = +n.dataset.evn; showEvent(); }
  else { const s = ev.target.closest('.evslide'); if (s) evDetails(evList().find(x => String(x.id) === s.dataset.evid) || evList()[S.ev || 0]); } /* ann53: الضغط على الشريط كله يفتح التفاصيل. fix81: مناسبة الشريط نفسها — كان يفتح آخر مناسبة فُتحت */
});
document.addEventListener('click', e => { const d = $('.more'); if (!d.contains(e.target)) d.open = false; });
setInterval(() => { if (!document.hidden) showEvent(); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInterval(evTick); clearInterval(evRot); evTick = evRot = null; } else showEvent(); }); /* fix81 */
function collapseAll() { S.open = new Set(); for (const r of S.roots) { S.open.add(r.id); for (const k of S.kids.get(r.id) || []) S.open.add(k.id); } }
/* fix64 (طلب المالك): «فتح الكل» و«طي الكل» زر واحد يعرض الإجراء المتاح */
function treeAllOpen() { return S.members.length > 0 && S.members.every(m => S.open.has(m.id) || !(S.kids.get(m.id) || []).length); }
function syncFoldBtn() {
  const b = $('#btn-open'); if (!b) return;
  const all = treeAllOpen(), label = T(all ? 'btnClose' : 'btnOpen');
  b.classList.toggle('all', all); b.setAttribute('aria-label', label);
  b.innerHTML = `<span class="ic">${all ? '➖' : '➕'}</span>${label}`;
}
/* ann24: على الجوال يبدأ العرض بالمؤسس فقط مطويًا (طلب المالك) */
function collapseInitial() { if (window.matchMedia('(max-width: 640px)').matches) S.open = new Set(S.roots.map(r => r.id)); else collapseAll(); } /* ann48: المؤسس مفتوح بالجوال فتظهر الشجرة */
/* أبناء العرض: نتجاوز العضوات المخفيات (لا بطاقة لهن عند الزوار بطلب المالك) ونُظهر أبناءهن إن وُجدوا في مكانهن */
const dispKids = m => { const out = []; for (const c of (S.kids.get(m.id) || [])) { if (S.filterMemberIds && !S.filterMemberIds.has(c.id)) continue; if (S.hiddenBranches && S.hiddenBranches.has(c.id)) continue; if (c.name_masked) out.push(...dispKids(c)); else out.push(c); } return out; };
const dispRoots = () => { if (S.filterMode === 'descendants' && S.filterFocalId) { const focal = S.byId.get(S.filterFocalId); return focal ? [focal] : []; } if (S.filterMode === 'ancestors' && S.filterMemberIds) { const top = S.roots.find(r => S.filterMemberIds.has(r.id)); if (top) return [top]; } const out = []; const push = m => { if (S.hiddenBranches && S.hiddenBranches.has(m.id)) return; if (m.name_masked) (S.kids.get(m.id) || []).forEach(push); else out.push(m); }; S.roots.forEach(push); return out; };
/* نص عدد الأبناء والبنات محسوبًا من كامل الأبناء (يشمل المخفيات) ليظهر في بطاقة الأب */
const kidsTxt = m => { const ks = kidsAll(m.id); if (!ks.length) return ''; const s = ks.filter(c => c.gender === 'male').length, d = ks.length - s; return [s ? `👦 ${s}` : '', d ? `👧 ${d}` : ''].filter(Boolean).join(' · '); };
const kidsOf = m => S.open.has(m.id) ? dispKids(m) : [];

/* ---------- المخطط ---------- */
function layout() {
  const pos = new Map(); let leaf = 0;
  const walk = (m, d) => {
    const ks = kidsOf(m); let x;
    if (!ks.length) { x = leaf; leaf += W + GX; }
    else { ks.forEach(c => walk(c, d + 1)); x = (pos.get(ks[0].id).x + pos.get(ks[ks.length - 1].id).x) / 2; }
    pos.set(m.id, { x, y: d * (H + GY), m });
  };
  dispRoots().forEach(r => walk(r, 0));
  return pos;
}
function renderGraph(fitView) {
  const pos = layout(); let mw = 0, mh = 0;
  for (const p of pos.values()) { mw = Math.max(mw, p.x + W); mh = Math.max(mh, p.y + H); }
  const X = x => mw - x - W; S._pos = pos; S._X = X; let nodes = '', lines = '', k = 0;
  for (const { x, y, m } of pos.values()) {
    const all = dispKids(m), ks = kidsOf(m), o = ks.length > 0, hit = S.hit?.has(m.id);
    for (const c of ks) { const q = pos.get(c.id); lines += `<path data-c="${esc(c.id)}" style="stroke:${COL[(gen(c) - 1) % COL.length]}" d="M${X(x) + W / 2} ${y + H} V${y + H + GY / 2} H${X(q.x) + W / 2} V${q.y}"/>`; }
    nodes += `<div class="gn${gen(m) === 1 ? ' founder' : ''}${hit ? ' hit' : ''}${m.id === S.curId ? ' cur' : ''}${m.is_alive === false ? ' dead' : ''}" style="left:${X(x)}px;top:${y}px;--ac:${COL[(gen(m) - 1) % COL.length]};--i:${k++}" data-p="${esc(m.id)}">
      <i>${T('genWord')} ${gen(m)}</i>${!livingHidden(m) && S.photos.get(m.id) ? `<img class="gimg" src="${esc(S.photos.get(m.id))}" alt="">` : ''}${m.is_alive === false ? '' : '<em class="al"></em>'}
      <b data-p="${esc(m.id)}" tabindex="0" role="button" aria-label="${esc(cardName(m))}، ${T('genWord')} ${gen(m)}">${esc(cardName(m))}</b><small class="stt ${m.is_alive === false ? 'dead' : 'alive'}">${m.is_alive === false ? ripText(m) : aliveText(m)}${!livingHidden(m) && m.nickname ? ' · ' + esc(m.nickname) : ''}</small>${m.achievement_badge && !m.badge_is_job ? `<span class="bd">${esc(m.achievement_badge)}</span>` : ''}${officeBadgeHtml(m)}
      <small class="meta">${esc([(cityOf(m) && !livingHidden(m) ? '📍 ' + cityOf(m) : ''), kidsTxt(m)].filter(Boolean).join(' · '))}</small>
      ${all.length ? `<button class="tg" data-t="${esc(m.id)}" aria-expanded="${o}" aria-label="${o ? T('collapseWord') : T('showWord')} ${T('branchWord')} ${esc(m.full_name)}">${o ? T('collapseWord') : T('showWord')} ${all.length}</button>` : ''}</div>`;
  }
  const st = $('#stage'); st.style.width = mw + 'px'; st.style.height = mh + 'px';
  $('#lines').setAttribute('width', mw); $('#lines').setAttribute('height', mh);
  $('#lines').innerHTML = lines; $('#nodes').innerHTML = nodes; $('#nodes').classList.toggle('enter', !!fitView);
  if (fitView === 'hit' && S.hit?.size) focusHits(pos, X); else if (fitView) fit(); else setT();
}
const setT = () => { $('#stage').style.transform = `translate(${V.x}px,${V.y}px) scale(${V.k})`; };
/* fix08: الملاءمة تُوسّط المؤسس أفقياً لا صندوق الشجرة. السبب القديم: كان يوسّط عرض المسرح كله، والمؤسس يقع
   في منتصف أول وآخر أبنائه — فإذا ثقل فرع واحد (وبالمرآة العربية يصير يساراً) انزاح المؤسس يميناً، وعند حد التصغير
   الأدنى (0.45) خرج من الشاشة كلياً على الجوال. الآن: المؤسس (أو منتصف الجذور إن تعددت) في منتصف العرض،
   وإذا اتسعت الشاشة للشجرة كلها يُقيَّد الإزاحة حتى لا يُقص طرف منها. fitAnchorX مصدر واحد يستعمله الفحص أيضاً. */
function fitAnchorX() {
  const roots = dispRoots().map(r => S._pos && S._pos.get(r.id)).filter(Boolean);
  if (!roots.length || !S._X) return null;
  const xs = roots.map(p => S._X(p.x) + W / 2);
  return (Math.min(...xs) + Math.max(...xs)) / 2;
}
function fit(e) { fitNow(e); _fitView = { ...V }; _vpWas = vpSize(); }
function fitNow(e) {
  const vp = $('#vp'), st = $('#stage'), w = vp.clientWidth, h = vp.clientHeight;
  /* fix54: لا تنزل الأسماء عن حد القراءة في أي جهاز (اللمس ≈12 بكسل، الكمبيوتر ≈10.5) ومنه زر «توسيط»؛ والباقي بالسحب */
  const touch = matchMedia('(max-width: 640px), (pointer: coarse) and (max-width: 1366px)').matches, floor = touch ? .92 : .8;
  V.k = Math.max(floor, Math.min(1, (w - 130) / (st.offsetWidth + 40), h / (st.offsetHeight + 60))); /* تقرير 18 ديسمبر — البند 10: حد أدنى مقروء للملاءمة */
  const sw = st.offsetWidth * V.k, ax = fitAnchorX();
  if (ax == null) V.x = (w - sw) / 2;
  else {
    V.x = w / 2 - ax * V.k;
    if (sw <= w) V.x = Math.min(w - sw, Math.max(0, V.x)); /* الشجرة كلها تتسع: أقرب ما يكون للتوسيط دون قص */
  }
  V.y = Math.max(12 + 40 * V.k, (h - st.offsetHeight * V.k) / 2); setT(); /* 40 = بروز بطاقة المؤسس (هامش ‎-28.5px) وشارة الجيل (‎-11px) فوق نقطة التخطيط — كانت تُقص من الأعلى */
  const me = e?.type !== 'click' && touch && (sw > w || st.offsetHeight * V.k > h) && S._pos?.get(treeSpot(S.byId.get(localStorage.getItem('almatarid_me_id')))?.id); /* «هذا أنا»: نبدأ من بطاقتك */
  if (me) { V.x = w / 2 - (S._X(me.x) + W / 2) * V.k; V.y = h / 2 - (me.y + H / 2) * V.k; setT(); return; }
  if (CFG.DEMO && ax != null && sw > w && Math.abs(ax * V.k + V.x - w / 2) > 2) console.warn('[almatarid] fit: المؤسس خارج المنتصف'); /* حارس انحدار في التجربة */ // ann23: توسيط عمودي أيضًا (طلب المالك: الفتح والملاءمة بالتوسيط)
}
function focusHits(pos, X) {  // تعرض كل نتائج البحث معًا (بحدّ أدنى للتصغير)
  const hs = [...S.hit].map(id => pos.get(id)).filter(Boolean);
  if (!hs.length) return fit();
  const vp = $('#vp'), w = vp.clientWidth, h = vp.clientHeight;
  const x1 = Math.min(...hs.map(p => X(p.x))), x2 = Math.max(...hs.map(p => X(p.x) + W));
  const y1 = Math.min(...hs.map(p => p.y)), y2 = Math.max(...hs.map(p => p.y + H));
  const k = Math.max(.3, Math.min(1, (w - 130) / (x2 - x1 + 80), h / (y2 - y1 + 120))), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  V.k = k; V.x = w / 2 - cx * k; V.y = h / 2 - cy * k; setT();
}
function zoomAt(cx, cy, f) {
  const r = $('#vp').getBoundingClientRect(), k = Math.min(2, Math.max(.25, V.k * f)), px = cx - r.left, py = cy - r.top;
  V.x = px - (px - V.x) * (k / V.k); V.y = py - (py - V.y) * (k / V.k); V.k = k; setT();
}
/* سحب بإصبع واحد، وقرص بإصبعين، وعجلة الفأرة */
const vp = $('#vp'), ptr = new Map(); let moved = 0;
const dist = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
vp.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; });
vp.addEventListener('dragstart', e => e.preventDefault()); /* ann75: إيقاف السحب الأصلي للمتصفح (شبح النص/الصورة) داخل المخطط — دون المساس بالنقر */
addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const d0 = dist(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); const d1 = dist(), [a, b] = [...ptr.values()]; zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d1 / d0); }
  else { V.x += dx; V.y += dy; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); setT(); }
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => ptr.delete(e.pointerId)));
vp.addEventListener('click', e => { if (moved > 8 && !e.target.closest('button')) e.stopPropagation(); }, true);
vp.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
$('#z-fit').onclick = fit;
/* fix09: على الجوال شريطا «الأجيال» و«الفروع» مطويان خلف زر واحد — كانت الواجهة تأكل نصف الشاشة قبل الشجرة */
(() => {
  const b = $('#btn-mtools'); if (!b) return;
  const set = on => { document.body.classList.toggle('mtools', on); b.setAttribute('aria-expanded', on); try { localStorage.setItem('almatarid_mtools', on ? '1' : '0'); } catch (e) { /* تجاهل */ } };
  let on = false; try { on = localStorage.getItem('almatarid_mtools') === '1'; } catch (e) { /* تجاهل */ }
  set(on); b.onclick = () => set(!document.body.classList.contains('mtools'));
})();
const zoomCenter = f => { const r = $('#vp').getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); };
$('#z-in').onclick = () => zoomCenter(1.25);
$('#z-out').onclick = () => zoomCenter(0.8);
/* fix62 (فكرة المالك): صف أزرار التكبير يُطوى ويُفرد على التابلت والآيباد، ويُحفظ الاختيار */
function zoomFold(f = $('.zoom').classList.contains('folded')) {
  const t = $('#z-tog'); if (!t) return;
  $('.zoom').classList.toggle('folded', f);
  t.title = f ? (isEn() ? 'Show zoom buttons' : 'فرد أزرار التكبير') : (isEn() ? 'Hide zoom buttons' : 'طي أزرار التكبير');
  t.setAttribute('aria-label', t.title); t.setAttribute('aria-expanded', String(!f));
}
if ($('#z-tog')) $('#z-tog').onclick = () => { const f = !$('.zoom').classList.contains('folded'); zoomFold(f); try { localStorage.setItem('almatarid_zoom_fold', f ? '1' : '0'); } catch (e) { /* تجاهل */ } };
{ let f = false; try { f = localStorage.getItem('almatarid_zoom_fold') === '1'; } catch (e) { /* تجاهل */ } zoomFold(f); }

/* ---------- القائمة (للجوال) ---------- */
function node(m) {
  const k = dispKids(m), o = S.open.has(m.id), hit = S.hit?.has(m.id);
  return `<li><div class="card${hit ? ' hit' : ''}${m.id === S.curId ? ' cur' : ''}">
    ${k.length ? `<button class="tg tgl" data-t="${esc(m.id)}" aria-expanded="${o}" aria-label="${o ? T('collapseWord') : T('showWord')} ${T('branchWord')} ${esc(m.full_name)}">${o ? T('collapseWord') : T('showWord')}</button>` : '<span class="tg dot"></span>'}
    <div class="nm" data-p="${esc(m.id)}" tabindex="0" role="button">${!livingHidden(m) && S.photos.get(m.id) ? `<img class="gimg2" src="${esc(S.photos.get(m.id))}" alt="">` : ''}<b>${esc(cardName(m))}</b>${!livingHidden(m) && m.nickname ? `<small>${esc(m.nickname)}</small>` : ''}<small>${T('genWord')} ${gen(m)}${cityOf(m) && !livingHidden(m) ? ' · 📍 ' + esc(cityOf(m)) : ''}</small></div>
    ${m.achievement_badge && !m.badge_is_job ? `<span class="bd">${esc(m.achievement_badge)}</span>` : ''}${officeBadgeHtml(m)}${kidsTxt(m) ? `<span class="ct">${kidsTxt(m)}</span>` : ''}${m.is_alive === false ? `<span class="rip">${ripText(m)}</span>` : ''}
  </div>${k.length && o ? `<ul>${k.map(node).join('')}</ul>` : ''}</li>`;
}

/* ---------- العرض والتحكم ---------- */
function render(fitView) {
  stats();
  const g = S.view === 'graph', none = !!S.hit && S.hit.size === 0;
  $('#vp').hidden = !g || none; $('#tree').hidden = g || none;
  const dirCtrls = $('#dir-ctrls');
  if (dirCtrls) dirCtrls.hidden = g || none;
  syncViewBtn();
  S.order = [];
  if (!none) {
    if (g) {
      renderGraph(fitView);
      if (S.hit) S.order = [...S.hit].filter(id => S._pos.has(id)).sort((a, b) => (S.byId.get(a)?._hitRank ?? 2) - (S.byId.get(b)?._hitRank ?? 2) || S._pos.get(a).y - S._pos.get(b).y || S._X(S._pos.get(b).x) - S._X(S._pos.get(a).x));
    } else {
      renderDirectoryList();
      if (S.hit) S.order = [...$('#tree').querySelectorAll('[data-p]')].map(el => el.dataset.p);
    }
  }
  const hasQueryOrFilter = !!($('#q')?.value.trim()) || (typeof hasActiveFilter === 'function' && hasActiveFilter());
  /* الجولة 13 (د): عند بحث/تصفية نشطة بلا نتائج أظهر «لا نتائج» بدل إخفاء التنقل كاملاً — كان #qn يُخفى كله فلا يظهر العدّاد أصلاً */
  $('#qn').hidden = !hasQueryOrFilter;
  $('#qc').textContent = $('#qn').hidden ? '' : (S.order.length === 0 ? T('noResults') : (S.curId && S.order.includes(S.curId) ? `${S.order.indexOf(S.curId) + 1} / ${S.order.length}` : (S.order.length === 1 ? T('resultsOne') : T('resultsMany').replace('{n}', S.order.length))));
  $('#empty').innerHTML = (S.members.length ? T('emptyMsg') : T('noMembers')) + (!S.members.length && canTree() ? '<br><button id="add-root">' + T('addRoot') + '</button>' : '');
  $('#empty').hidden = !(none || !S.members.length);
  syncToggles(); syncFoldBtn();
  try { applyLineage(); } catch (e) { /* قبل تعريف السجل عند الإقلاع */ }
}
/* fix14: «نسبي الذهبي» (طلب المالك 20 ديسمبر 2026) — مسار ذهبي متحرك من المؤسس إلى «هذا أنا»: بطاقات النسب تتوهج
   بتتابع جيلي، وبقية الشجرة تخفت؛ زر تبديل في أزرار التكبير وفي نافذة «هذا أنا»، ويُحفظ الاختيار على الجهاز.
   يتبع ميزة «هذا أنا» (إخفاؤها يخفيه)، ولا يظهر الزر قبل تحديد «هذا أنا». حركة مخفضة = توهج ثابت بلا حركة. */
const LIN_KEY = 'almatarid_lineage_on';
const linMe = () => { try { const id = localStorage.getItem('almatarid_me_id'); return id && S.byId.has(id) && featOn('this-is-me') ? id : null; } catch (e) { return null; } };
const linOn = () => { try { return localStorage.getItem(LIN_KEY) === '1' && !!linMe(); } catch (e) { return false; } };
function applyLineage() {
  const me = linMe(), on = linOn(), set = new Set();
  if (on) for (let p = S.byId.get(me), i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) set.add(p.id);
  const zb = $('#z-lin'); if (zb) { zb.hidden = !me; zb.setAttribute('aria-pressed', String(on)); zb.classList.toggle('on', on); }
  const st = $('#stage'), tr = $('#tree');
  if (st) st.classList.toggle('lineage', on);
  if (tr) tr.classList.toggle('lineage', on);
  if (!on && !document.querySelector('.lin')) return;
  const depth = id => { const m = S.byId.get(id); return m ? gen(m) - 1 : 0; };
  document.querySelectorAll('#nodes .gn[data-p], #tree [data-p]').forEach(el => {
    const k = set.has(el.dataset.p); el.classList.toggle('lin', k); el.classList.toggle('lin-me', on && el.dataset.p === me);
    if (k) el.style.setProperty('--lg', depth(el.dataset.p)); else el.style.removeProperty('--lg');
  });
  const svg = $('#lines');
  if (svg) svg.querySelectorAll('path[data-c]').forEach(el => {
    const k = set.has(el.dataset.c); el.classList.toggle('lin', k);
    if (k) { el.style.setProperty('--lg', depth(el.dataset.c)); svg.appendChild(el); } /* فوق بقية الخطوط */
  });
}
function linOpenPath() { /* مُعلَنة لا const: تُستدعى من load() قبل تعريف بقية السكربت في DEMO */
  try { if (localStorage.getItem('almatarid_lineage_on') !== '1' || !featOn('this-is-me')) return; let p = S.byId.get(localStorage.getItem('almatarid_me_id')); for (p = p && S.byId.get(p.father_id); p; p = S.byId.get(p.father_id)) S.open.add(p.id); } catch (e) { /* تجاهل */ }
}
function linFit() { /* الإطار يتسع للمسار كاملاً من المؤسس إليك، لا لبطاقتك وحدها */
  if (S.view !== 'graph' || !S._pos || !S._X) return;
  const pts = []; for (let p = S.byId.get(linMe()), i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) { const q = S._pos.get(p.id); if (q) pts.push(q); }
  if (!pts.length) return;
  const vp = $('#vp'), xs = pts.map(q => S._X(q.x)), ys = pts.map(q => q.y);
  const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + W + 40, y0 = Math.min(...ys) - 50, y1 = Math.max(...ys) + H + 96; /* هامش سفلي للإشعار فلا يغطي بطاقتك */
  V.k = Math.max(0.3, Math.min(1.05, vp.clientWidth / (x1 - x0), vp.clientHeight / (y1 - y0)));
  V.x = vp.clientWidth / 2 - (x0 + x1) / 2 * V.k; V.y = vp.clientHeight / 2 - (y0 + y1) / 2 * V.k;
  const st = $('#stage'); st.classList.add('anim'); setT(); setTimeout(() => st.classList.remove('anim'), 350);
}
function toggleLineage(force) {
  const me = linMe(); if (!me) { toast('حدّد «هذا أنا» أولاً لإبراز نسبك'); openSetMeModal(); return; }
  const on = typeof force === 'boolean' ? force : !linOn();
  try { localStorage.setItem(LIN_KEY, on ? '1' : '0'); } catch (e) { console.warn('[almatarid]', e); }
  if (on) { centerOnMember(me); linFit(); toast('✨ نسبك الذهبي: من المؤسس إليك'); } else { applyLineage(); toast('أُطفئ إبراز النسب'); }
}
$('#z-lin').onclick = () => toggleLineage();
$('#v-toggle').onclick = () => { if (S.view === 'graph') { S.view = 'list'; render(); } else { S.view = 'graph'; render(true); } };
/* fix77 (قرار المالك): «مخطط/قائمة» زر تبديل واحد يكتب العرض الحالي مع ⇄ */
function syncViewBtn() {
  const b = $('#v-toggle'); if (!b || !I18N) return;
  const g = S.view === 'graph', name = T(g ? 'vGraph' : 'vList');
  b.innerHTML = `<span class="ic">${g ? '🌳' : '☰'}</span>${name} <span class="swap" aria-hidden="true">⇄</span>`;
  b.title = T(g ? 'toList' : 'toGraph'); b.setAttribute('aria-label', `${name} — ${b.title}`);
}
const norm = s => String(s ?? '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
S.advFilter = {
  branchId: '',
  city: '',
  gen: '',
  aliveStatus: 'all',
  gender: 'all'
};

function hasActiveFilter() {
  const f = S.advFilter;
  return !!(f && (f.branchId || f.city || f.gen || (f.aliveStatus && f.aliveStatus !== 'all') || (f.gender && f.gender !== 'all')));
}

function getArabicSpellingVariants(str) {
  if (!str) return [];
  const s = norm(str);
  const variants = new Set([s]);

  if (s.includes('عبد الله')) variants.add(s.replace(/عبد الله/g, 'عبدالله'));
  if (s.includes('عبدالله')) variants.add(s.replace(/عبدالله/g, 'عبد الله'));
  if (s.includes('بن ')) variants.add(s.replace(/بن /g, 'ابن '));
  if (s.includes('ابن ')) variants.add(s.replace(/ابن /g, 'بن '));
  if (s.includes('علي')) variants.add(s.replace(/علي/g, 'على'));
  if (s.includes('على')) variants.add(s.replace(/على/g, 'علي'));
  if (s.includes('يحيى')) variants.add(s.replace(/يحيى/g, 'يحيي'));
  if (s.includes('ابراهيم')) variants.add(s.replace(/ابراهيم/g, 'إبراهيم'));
  if (s.includes('اسماعيل')) variants.add(s.replace(/اسماعيل/g, 'إسماعيل'));

  return Array.from(variants);
}

/* fix55: «عبد الله» = «عبدالله» (وكذا أبو، ولفظا الله والدين) في البحث والقوائم */
const joinNames = s => s.replace(/(^|\s)(عبد|ابو) (?=\S)/g, '$1$2').replace(/ (الله|الدين)(?=\s|$)/g, '$1');
const sq = s => joinNames(norm(s));
/* fix55: «فلان بن فلان [بن فلان]» يطابق الشخص نفسه ثم أباه ثم جده بالترتيب، لا كل من اجتمع في نسبه الاسمان */
const noParen = s => s.replace(/\s*\([^)]*\)/g, '').trim(); /* «محمد(أول)» هو «محمد» */
function lineageParts(query) {
  const p = noParen(norm(query)).split(/(?:^|\s)(?:بنت|ابنه|ابن|بن)(?=\s|$)/).map(x => joinNames(x.trim()));
  if (p.length < 2 || !p[0] || !p[1]) return null;
  const parts = p.filter(Boolean), z = parts.length - 1; parts[z] = parts[z].replace(/\s+(ال مطارد|المطارد)$/, '');
  return parts;
}
function lineageMatch(m, parts) {
  const chain = []; for (let c = m; c && chain.length < 6; c = S.byId.get(c.father_id)) chain.push(noParen(stripKin(sq(shortName(c)))));
  const z = parts.length - 1;
  if (z < chain.length && parts.every((p, i) => i === z ? chain[i].startsWith(p) : chain[i] === p || chain[i].startsWith(p + ' '))) return true;
  const have = chain.join(' ').split(' '), want = parts.join(' ').split(' '); /* نسب مكتوب داخل الاسم نفسه */
  return want.length <= have.length && want.every((w, j) => j === want.length - 1 ? have[j].startsWith(w) : have[j] === w);
}
/* تقرير 18 ديسمبر — البند 4: «بنت» وحدها = الإناث الظاهرات، «ابن/بن» وحده = الذكور */
const kinGenderOnly = q => { const t = norm(q).split(' ').filter(Boolean); if (t.length !== 1) return null; if (t[0] === 'بنت' || t[0] === 'ابنه') return 'female'; if (t[0] === 'ابن' || t[0] === 'بن') return 'male'; return null; };
function matchesSearchAndFilter(m, query, filter) {
  if (m.name_masked) return false;

  if (filter?.aliveStatus === 'alive' && m.is_alive === false) return false;
  if (filter?.aliveStatus === 'deceased' && m.is_alive !== false) return false;
  if (filter?.gen && String(gen(m)) !== String(filter.gen)) return false;
  if (filter?.city && normAr(cityOf(m).trim()) !== normAr(filter.city.trim())) return false;
  if (filter?.branchId && !underRoot(m, filter.branchId) && m.id !== filter.branchId) return false;
  if (filter?.gender === 'male' && m.gender !== 'male') return false;
  if (filter?.gender === 'female' && !isFemale(m)) return false;

  if (query && query.trim()) {
    const gOnly = kinGenderOnly(query);
    if (gOnly) return m.gender === gOnly;
    const q = stripKin(sq(query));
    const variants = getArabicSpellingVariants(q);
    const mNormName = stripKin(sq(m.full_name || ''));
    const mNormNick = stripKin(sq(m.nickname || ''));
    const parts = lineageParts(query);
    if (parts) { m._hitRank = 0; return lineageMatch(m, parts) || mNormNick.includes(q); }

    /* أمر المالك 18 ديسمبر 2026: بحث اسم مفرد للشخص نفسه لا أولاده — الكلمة
       الواحدة تطابق الاسم الأول والكنية فقط، ولا يدخل الابن بنسب أبيه إلا
       بسلسلة صريحة مثل «فلان بن فلان» */
    const qTokens = q.split(' ').filter(Boolean);
    const firstTok = mNormName.split(' ')[0] || '';
    let matched = qTokens.length <= 1
      ? variants.some(v => firstTok.includes(v) || mNormNick.includes(v))
      : variants.some(v => mNormName.includes(v) || mNormNick.includes(v));
    m._hitRank = matched ? 0 : 2;
    if (!matched && qTokens.length > 1) {
      const tokens = qTokens;
      const nameTokens = mNormName.split(' ');
      matched = tokens.every(t => nameTokens.some(nt => nt.includes(t) || t.includes(nt)));
      if (matched) m._hitRank = 1;
    }
    if (!matched) { /* سلسلة الأجداد: «صالح عبدالعزيز» يطابق صالح بن عبدالعزيز وإن لم يحمل الاسم المخزّن السلسلة */
      const tokens = q.split(' ').filter(Boolean);
      const chain = stripKin(sq(cardLongName(m))).split(' ').filter(Boolean);
      let ci = 0;
      for (const t of tokens) { const f = chain.findIndex((w, i) => i >= ci && (w === t || w.startsWith(t))); if (f < 0) { ci = -1; break; } ci = f + 1; }
      matched = ci >= 0 && tokens.length > 1;
      if (matched) m._hitRank = 2;
    }
    if (!matched) return false;
  }

  return true;
}

function voicePick(said, hits) {
  const list = [...hits].sort((a, b) => gen(a) - gen(b) || byName(a, b)).slice(0, 60);
  showInfo(`<h2>🎙️ «${esc(said)}» — أيهم تقصد؟</h2><p class="sub">${hits.length > 60 ? `أول 60 من ${hits.length}` : `النتائج: ${hits.length}`}. اضغط الاسم ليظهر في الشجرة.</p>
    <div class="vpick">${list.map(m => `<button type="button" class="ghost" data-vp="${esc(m.id)}">${esc(chainName(m, 60))}<small>${T('genWord')} ${gen(m)}</small></button>`).join('')}</div>`);
  document.querySelectorAll('[data-vp]').forEach(b => b.onclick = () => { $('#profile').close(); centerOnMember(b.dataset.vp); });
}
function executeSearchAndFilter() {
  const qVal = $('#q')?.value || '';
  const q = stripKin(sq(qVal));
  const hasFilter = hasActiveFilter();
  S.curId = null;

  const qFilterBtn = $('#q-filter');
  if (qFilterBtn) qFilterBtn.classList.toggle('active', hasFilter);

  const activeBar = $('#adv-search-active-bar');
  if (activeBar) {
    if (hasFilter) {
      const parts = [];
      if (S.advFilter.branchId) parts.push(`${T('advBranch')} ${esc(S.byId.get(S.advFilter.branchId)?.full_name || '')}`);
      if (S.advFilter.city) parts.push(`${T('advCity')} ${esc(S.advFilter.city)}`);
      if (S.advFilter.gen) parts.push(`${T('advGen')} ${S.advFilter.gen}`);
      if (S.advFilter.aliveStatus === 'alive') parts.push(T('advAlive'));
      if (S.advFilter.aliveStatus === 'deceased') parts.push(T('advDead'));
      if (S.advFilter.gender === 'male') parts.push('ذكور فقط');
      if (S.advFilter.gender === 'female') parts.push('إناث فقط');

      activeBar.innerHTML = `
        <span>${T('advActive')} <b>${parts.join(' · ')}</b></span>
        <button type="button" id="adv-clear-filters" style="background:#dc2626;color:#fff;border:none;border-radius:12px;padding:2px 8px;font-size:.875rem;cursor:pointer;margin-right:auto">${T('advClear')}</button>
      `;
      activeBar.style.display = 'flex';
      const clrBtn = $('#adv-clear-filters');
      if (clrBtn) {
        clrBtn.onclick = () => {
          S.advFilter = { branchId: '', city: '', gen: '', aliveStatus: 'all', gender: 'all' };
          executeSearchAndFilter();
        };
      }
    } else {
      activeBar.style.display = 'none';
    }
  }

  if (!q && !kinGenderOnly(qVal) && !hasFilter) {
    if (S.saved) S.open = S.saved;
    S.saved = S.hit = null;
    return render(true);
  }

  if (!S.saved) S.saved = new Set(S.open);

  const matched = S.members.filter(m => matchesSearchAndFilter(m, qVal, S.advFilter));
  S.hit = new Set(matched.map(m => m.id));

  S.open = new Set();
  for (const id of S.hit) {
    for (let a = S.byId.get(S.byId.get(id)?.father_id), i = 0; a && i < 30; a = S.byId.get(a.father_id), i++) {
      S.open.add(a.id);
    }
  }
  render('hit');
}

/* fix55: لا يُعاد رسم الشجرة مع كل حرف على الهاتف — ننتظر توقفاً قصيراً؛ والتغيير البرمجي (مسح/صوت) فوري */
let _qT = 0;
const qNow = () => { clearTimeout(_qT); _qT = 0; executeSearchAndFilter(); };
$('#q').addEventListener('input', e => { if (!e.isTrusted) return qNow(); clearTimeout(_qT); _qT = setTimeout(qNow, 170); });
function goHit(i) {  // الانتقال إلى نتيجة محددة (Enter للتالية، Shift+Enter للسابقة)
  const n = S.order.length; if (!n) return;
  S.curId = S.order[(i % n + n) % n];
  render();
  if (S.view === 'graph') {
    const p = S._pos.get(S.curId); if (!p) return;
    const vp = $('#vp'), st = $('#stage');
    st.classList.add('anim'); V.k = 1;
    V.x = vp.clientWidth / 2 - (S._X(p.x) + W / 2); V.y = vp.clientHeight / 2 - (p.y + H / 2); setT();
    setTimeout(() => st.classList.remove('anim'), 350);
  } else document.querySelector('.card.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const stepHit = d => { const i = S.order.indexOf(S.curId); goHit(d > 0 ? i + 1 : (i < 0 ? -1 : i - 1)); };
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (_qT) qNow(); stepHit(e.shiftKey ? -1 : 1); } });
$('#qx').onclick = () => { if (_qT) qNow(); stepHit(1); }; $('#qp').onclick = () => { if (_qT) qNow(); stepHit(-1); };
/* fix16: فتح/طي فرع لا يقفز بالعرض — التخطيط مرآة عربية (x = عرض الشجرة − x) فتغيّر عرض الشجرة كان يزيح كل البطاقات
   والعرض ثابت: طي فروع المؤسس يرميه يساراً، وفتح ابن يزيحه. الآن تبقى البطاقة المضغوطة في موضعها على الشاشة،
   والمؤسس (جذر) يُوسَّط أفقياً بعد طيّه أو فتحه مع بقاء ارتفاعه. */
function renderKeep(id) {
  if (S.view !== 'graph' || !S._pos || !S._X || !S._pos.has(id)) { render(); return; }
  const p0 = S._pos.get(id), sx = S._X(p0.x) * V.k + V.x, sy = p0.y * V.k + V.y;
  render();
  const p1 = S._pos && S._pos.get(id); if (!p1) return;
  const m = S.byId.get(id), isRoot = !!m && (!m.father_id || !S.byId.has(m.father_id));
  if (isRoot) V.x = $('#vp').clientWidth / 2 - (S._X(p1.x) + W / 2) * V.k; /* مركز البطاقة في منتصف العرض */
  else V.x += sx - (S._X(p1.x) * V.k + V.x);
  V.y += sy - (p1.y * V.k + V.y); setT();
}
function onTree(e) {
  const t = e.target.closest('[data-t]'), p = e.target.closest('[data-p]');
  if (t) { const id = t.dataset.t; S.open.has(id) ? S.open.delete(id) : S.open.add(id); renderKeep(id); }
  else if (p) profile(p.dataset.p);
}
$('#nodes').addEventListener('click', onTree); $('#tree').addEventListener('click', onTree);
for (const el of [$('#nodes'), $('#tree')]) el.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.p) { e.preventDefault(); profile(e.target.dataset.p); }
});
$('#btn-open').onclick = () => { S.saved = null; if (treeAllOpen()) collapseAll(); else S.open = new Set(S.members.map(m => m.id)); render(true); };

/* ---------- عداد الأجيال + إظهار/إخفاء العداد والإحصائيات (ann63، طلب المالك 2026-10-24) ---------- */
/* العداد مستقل عن الفتح/الطي: كل ضغطة + تُظهر جيلًا إضافيًا وكل ضغطة − تُخفي جيلًا، عبر ضبط عمق الفتح العام */
function visibleMaxGen(shown) { /* shown: العداد وزرّاه يحسبان الظاهر فقط دون الفروع المخفية (fix49) */
  let mx = 1;
  const walk = m => { if (shown && S.hiddenBranches?.has(m.id)) return; const g = gen(m); if (g > mx) mx = g; if (S.open.has(m.id)) for (const k of (S.kids.get(m.id) || [])) walk(k); };
  for (const r of (S.roots || [])) walk(r);
  return mx;
}
function setGenCap(n) {
  const max = S.members.reduce((x, m) => Math.max(x, gen(m)), 1);
  n = Math.max(1, Math.min(max, n));
  S.saved = null;
  S.open = new Set(S.members.filter(m => gen(m) < n).map(m => m.id));
  render(true);
}
const prefHidden = k => { try { return localStorage.getItem(k) === '0'; } catch (e) { console.warn('[almatarid]', e); return false; } };
const setPrefHidden = (k, h) => { try { localStorage.setItem(k, h ? '0' : '1'); } catch (e) { console.warn('[almatarid]', e);} };
function syncToggles() {
  const sec = $('#genstep');
  if (sec) {
    sec.hidden = prefHidden('alm_genstep'); /* تقرير 18 ديسمبر — البند 9: أدوات الأجيال تبقى أثناء البحث */
    {
      const mx = visibleMaxGen(true);
      const max = S.members.reduce((x, m) => Math.max(x, gen(m)), 1);
      $('#genstep-val').textContent = T('genstep').replace('{n}', mx);
      $('#btn-gen-plus').disabled = mx >= max;
      $('#btn-gen-minus').disabled = mx <= 1;
    }
  }
  const chips = $('#chips');
  if (chips) chips.hidden = prefHidden('alm_stats'); /* الإحصائيات فقط؛ حبتا الفتح/الطي تبقيان */
  const ctl = document.querySelector('.stats .ctl'); /* ann64: إخفاء حبتي الفتح/الطي */
  if (ctl) ctl.hidden = prefHidden('alm_ctl');
  const statsSec = document.querySelector('.stats'); /* إذا أُخفي الاثنان معًا يختفي الصف كله بدل فراغ */
  if (statsSec) statsSec.hidden = prefHidden('alm_stats') && prefHidden('alm_ctl');
  const mg = $('#m-genstep'); if (mg) mg.textContent = prefHidden('alm_genstep') ? '👁️ إظهار عداد الأجيال' : 'إخفاء عداد الأجيال';
  const ms = $('#m-stats'); if (ms) ms.textContent = prefHidden('alm_stats') ? '👁️ إظهار الإحصائيات' : 'إخفاء الإحصائيات';
  const mc = $('#m-ctl'); if (mc) mc.textContent = prefHidden('alm_ctl') ? '👁️ إظهار أزرار الفتح والطي' : 'إخفاء أزرار الفتح والطي';
  const mb = $('#m-branchbar'); if (mb) mb.textContent = prefHidden('alm_branchbar') ? '👁️ إظهار شريط الفروع' : 'إخفاء شريط الفروع';
}
$('#btn-gen-plus').onclick = () => setGenCap(visibleMaxGen(true) + 1);
$('#btn-gen-minus').onclick = () => setGenCap(visibleMaxGen(true) - 1);
let _vpWas = [0, 0], _fitView = null; /* fix81: من كبّر أو سحب يبقى تكبيره وموضع نظره بعد التدوير */
const vpSize = () => [$('#vp').clientWidth, $('#vp').clientHeight];
addEventListener('resize', () => {
  if (S.view !== 'graph' || $('#vp').hidden) return;
  const [w, h] = vpSize(), moved = _fitView && (Math.abs(V.k - _fitView.k) > .01 || Math.abs(V.x - _fitView.x) > 4 || Math.abs(V.y - _fitView.y) > 4);
  if (moved && _vpWas[0]) { V.x += (w - _vpWas[0]) / 2; V.y += (h - _vpWas[1]) / 2; setT(); _vpWas = [w, h]; } else fit();
});

/* ---------- الملف الشخصي ---------- */
function waNum(p) {  // 05xxxxxxxx أو 5xxxxxxxx أو 00966... إلى صيغة دولية بلا + أو أصفار
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0966')) d = d.slice(1);
  if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d;
  return d;
}
/* ann76: عدّاد ظهور الأعضاء في صور المناسبات (يُحمّل مرة واحدة من الوسوم) */
async function ensureTagCounts() {
  if (S.tagCounts) return S.tagCounts;
  /* إصلاح حرج (تحقق عملي 1–36): فرع DEMO وفرع الفشل كانا يعيدان Map جديدة دون تعيين S.tagCounts،
     فيعيد profile() استدعاء نفسه بلا نهاية عبر .then (حلقة microtask تجمّد الصفحة عند فتح أي ملف عضو).
     الآن يُعيَّن الحارس دائماً قبل الإرجاع. */
  if (CFG.DEMO) { S.tagCounts = new Map(); S.tagEvents = new Map(); return S.tagCounts; }
  if (S._tagCountsP) return S._tagCountsP;
  S._tagCountsP = (async () => {
    try {
      const r = await rpc('get_photo_tags', { p_code: S.code, p_event_id: null });
      const counts = new Map(), evs = new Map();
      (r.items || []).forEach(t => { counts.set(t.member_id, (counts.get(t.member_id) || 0) + 1); if (!evs.has(t.member_id)) evs.set(t.member_id, new Set()); evs.get(t.member_id).add(t.event_id); });
      /* ann78: الحضور اليدوي يشارك أيضًا في المشاركات */
      try { const ar = await rpc('get_event_attendees', { p_code: S.code, p_event_id: null }); (ar.items || []).forEach(x => { if (!evs.has(x.member_id)) evs.set(x.member_id, new Set()); evs.get(x.member_id).add(x.event_id); }); } catch (e) { console.warn('[almatarid]', e);}
      S.tagCounts = counts; S.tagEvents = evs; return counts;
    } catch (e) { console.warn('[almatarid]', e); S._tagCountsP = null; S.tagCounts = new Map(); S.tagEvents = new Map(); return S.tagCounts; }
  })();
  return S._tagCountsP;
}
const tagCountText = id => { const n = S.tagCounts ? (S.tagCounts.get(id) || 0) : 0; if (!n) return ''; return `ظهر في ${n} ${n === 1 ? 'صورة' : n === 2 ? 'صورتان' : n <= 10 ? 'صور' : 'صورة'}`; };
const partText = id => { const s = S.tagEvents ? S.tagEvents.get(id) : null; if (!s || !s.size) return ''; return [...s].map(eid => { const ev = (S.events || []).find(z => String(z.id) === String(eid)); return ev ? ev.title : null; }).filter(Boolean).join('، '); };
function profile(id) {
  const m = S.byId.get(id); if (!m) return;
  const father = S.byId.get(m.father_id), wives = S.wives.filter(w => w.husband_id === m.id), mother = S.wives.find(w => w.id === m.wife_mother_id);
  const hubs = S.wives.filter(w => w.member_id === m.id), hub = hubs.find(w => w.marriage_status !== 'divorced') || hubs[0], husband = hub ? S.byId.get(hub.husband_id) : null;
  /* fix71: الأزرار حسب الجنس — أبناء ابنة الأسرة يُسجَّلون على زوجها إن كان منها، ويبقى «➕ ابن» لمن لها أبناء مسجلون باسمها أو زوجها من خارجها */
  const fem = isFemale(m), kids = kidsAll(m.id), ownKids = kids.length, outside = isOutside(m), outH = fem ? outHusband(m) : '', story = storyText(m);
  const canChild = !fem || ownKids > 0 || !!outH;
  /* ann82: التاريخ الكامل هجري + ميلادي إن وُجد، وإلا سنة الميلاد النصية (datePair عامة — الجولة 14) */
  const isVisitor = S.role === 'visitor' || !S.role;
  const isLiving = m.is_alive !== false;
  const lh = livingHidden(m); /* ميزة 3: إخفاء بيانات الأحياء عن الزوار — يحترم مفتاح الإظهار (إيقاف الحماية من جدول الميزات يُظهرها) */
  const born = isVisitor && isLiving ? (m.birth_year_text ? `${esc(m.birth_year_text)} (التاريخ التفصيلي محمي 🔒)` : 'محمي للأقارب المسجلين 🔒') : (m.birth_date ? datePair(m.birth_date) : (m.birth_year_text || ''));
  const died = m.is_alive === false ? (m.death_date ? datePair(m.death_date) : (m.death_year_text || 'غير معروفة')) : '';
  $('#profile-body').dataset.id = id;
  /* الجولة السادسة: أبناء بلا رابط أم (wife_mother_id فارغ) يُحسبون في «الأبناء» ولا يظهرون تحت أي زوجة —
     تُعرض أسماؤهم في صف الزوجات حتى تتطابق الأعداد، وربطهم بأمهم يكون من نموذج تعديل العضو. */
  const linkedKidIds = new Set(); wives.forEach(w => allMembers().filter(x => x.wife_mother_id === w.id).forEach(k => linkedKidIds.add(k.id)));
  /* fix96: بطاقة الأم — أبناؤها من زوجها في الأسرة (وهم في الشجرة تحت أبيهم)، ثم أبناؤها ممن هو خارجها */
  const momOut = S.momKids.get(m.id) || [], hubIds = new Set(hubs.map(w => w.id)), inKids = [...(S.kids.get(m.id) || []), ...(hubIds.size ? allMembers().filter(x => hubIds.has(x.wife_mother_id) && x.father_id !== m.id) : [])];
  const kidBtn = k => k.name_masked ? esc(k.full_name) : '<button class="x" data-so="' + esc(k.id) + '">' + esc(k.full_name) + '</button>';
  const kidsRow = inKids.length + momOut.length ? inKids.length + momOut.length + ': ' + [...inKids.map(kidBtn), ...momOut.map(k => kidBtn(k) + ' <small>' + (isFemale(k) ? 'بنت' : 'ابن') + '</small>')].join('، ') + (momOut.length ? '<br><small class="sub">' + (outH ? 'من أب خارج الأسرة' : 'لا أب لهم مسجلاً من الأسرة') + (inKids.length ? ' (' + momOut.length + ')' : '') + ': في هذه البطاقة فقط، لا في الشجرة</small>' : '') : '';
  const noMotherKids = kids.filter(k => !linkedKidIds.has(k.id));
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', digits = waNum(m.phone);
  const phoneText = isVisitor && isLiving && digits ? '<span style="color:var(--mut)">محمي — للأقارب المسجلين فقط 🔒</span>' : (digits ? `<a href="tel:+${digits}" dir="ltr">${esc(m.phone)}</a> · <a href="https://wa.me/${digits}" target="_blank" rel="noopener">واتساب</a>` : '');
  const livingNotice = isVisitor && isLiving ? `<div style="background:rgba(245,158,11,.1);border:1px solid var(--gold);border-radius:8px;padding:6px 10px;margin-bottom:8px;font-size:.875rem;color:var(--gold);display:flex;justify-content:space-between;align-items:center"><span>🔒 بيانات الأحياء الشخصية محمية وتظهر للأقارب المسجلين فقط.</span><button type="button" class="x" data-m04="close-profile-login" style="color:var(--gold);font-weight:700">دخول الأقارب ←</button></div>` : '';
  const isMe = localStorage.getItem('almatarid_me_id') === id;
  const meBtn = isMe ? '<button type="button" class="ghost" data-act="unset-me" style="color:#10b981;font-weight:700">⭐ مسجل كـ «أنا» (إلغاء)</button>' : isLiving ? '<button type="button" class="ghost" data-act="set-me">👤 هذا أنا</button>' : '';
  const womenBtn = fem && isLiving ? '<button type="button" class="ghost" data-act="women-code">🔑 كود بوابة النساء</button>' : '';
  const lineBtns = secOk('anc-desc-filter') && !outside ? (!fem || S.kids.has(m.id) ? '<button type="button" class="ghost" data-act="descendants" title="عرض هذا الشخص وذريته فقط على الشجرة">🌿 النسل فقط</button>' : '') + '<button type="button" class="ghost" data-act="ancestors" title="عرض خط آباء وأجداد هذا الشخص">📜 الأسلاف فقط</button>' : '';
  const reorderBtn = canMember(m) && ownKids > 1 ? '<button type="button" class="ghost" data-act="reorder" title="ترتيب أبناء هذا الفرد">↕️ ترتيب الأبناء</button>' : '';
  $('#profile-body').innerHTML = `${livingNotice}${!lh && S.photos.get(m.id) ? `<img class="pimg" src="${esc(S.photos.get(m.id))}" alt="">` : ''}<h2>${esc(m.full_name)}</h2>
    <p class="sub">${!lh && m.nickname ? esc(m.nickname) + ' · ' : ''}${T('genWord')} ${gen(m)}${m.is_alive === false ? ' · ' + ripText(m) : ''}</p>
    ${m.achievement_badge ? (m.badge_is_job ? `<p class="sub">الوظيفة: ${esc(m.achievement_badge)}</p>` : `<p><span class="bd">${esc(m.achievement_badge)}</span></p>`) : ''}${officeBadgeHtml(m) ? `<p>${officeBadgeHtml(m)}</p>` : ''}
    <dl>${row(father && isFemale(father) ? 'الأم' : 'الأب', father ? (outside && isFemale(father) ? kidBtn(father) + (outHusband(father) ? ' <small class="sub">الأب من خارج الأسرة</small>' : '') : esc(father.full_name)) : '')}${row('الأم', mother ? (isVisitor ? 'محمية 🔒' : esc(mother.full_name)) : '')}
      ${row(hub && hub.marriage_status === 'divorced' ? 'زوج سابق' : 'الزوج', husband ? esc(husband.full_name) + (canMember(husband) ? ` <button class="x" data-we="${esc(hub.id)}" aria-label="تعديل بيانات الزواج">✏️</button>` : '') : '')}${lh ? '' : row('الزوج', outH ? esc(outH) + ' · من خارج الأسرة' + (canMember(m) ? ' <button class="x" data-act="edit" aria-label="تعديل الزوج في النبذة">✏️</button>' : '') : '')}
      ${row('الزوجات', wives.map(w => { const wkids = allMembers().filter(x => x.wife_mother_id === w.id); const div = w.marriage_status === 'divorced'; return esc(w.full_name) + (w.family_name ? ' (' + esc(w.family_name) + ')' : '') + (div ? ' · <b>زوجة سابقة</b>' : '') + (wkids.length ? ' · أبناؤها: ' + wkids.map(k => esc(k.full_name)).join('، ') : '') + (w.member_id ? ' · من الأسرة' + (S.byId.get(w.member_id)?.name_masked ? '' : ' <button class="x" data-so="' + esc(w.member_id) + '">ملفها</button>') : '') + (canMember(m) ? `<button class="x" data-we="${esc(w.id)}" aria-label="تعديل بيانات الزوجة">✏️</button><button class="x" data-ws="${esc(w.id)}" data-wst="${div ? 'current' : 'divorced'}">${div ? '↩ إعادة كزوجة حالية' : '💔 إنهاء الزواج (طلاق)'}</button>${isStaff() || S.role === 'branch' ? `<button class="x" data-wd="${esc(w.id)}" aria-label="حذف زوجة">✕</button>` : ''}` : ''); }).join('، ') + (noMotherKids.length && wives.length ? ' · أبناء بلا أم مسجلة: ' + noMotherKids.map(k => esc(k.full_name)).join('، ') : ''))}
      ${row('مسؤول الفرع', esc(delegateName(S.branches.find(x => x.root_id === m.id))))}${row('الأبناء', kidsRow)}${row('الميلاد', esc(born))}${row('الوفاة', esc(died))}${lh ? '' : row('المدينة', esc(cityOf(m)))}${featOn('photo-album') ? row('ألبوم الصور', `<span style="display:inline-flex;align-items:center;gap:6px"><span>${tagCountText(id) || 'صور ومناسبات'}</span><button type="button" class="x" data-act="open-album" style="color:var(--gold);font-weight:700">🖼️ فتح الألبوم ←</button></span>`) : ''}${row('المشاركات', partText(id))}
      ${row('الهاتف', phoneText)}</dl>
    ${!lh && m.audio_url ? `<audio controls preload="none" src="${esc(m.audio_url)}" style="width:100%"></audio>` : ''}
    ${story && !lh ? `<div class="story">${esc(story)}</div>` : ''}
    ${canMember(m) ? `<div class="row adm"><button data-act="edit">✏️ تعديل</button>${canChild ? '<button data-act="child">➕ ابن</button>' : ''}${!fem ? '<button data-act="wife">➕ زوجة</button>' : !hasHusband(m) ? '<button data-act="husband">➕ زوج</button>' : ''}<button data-act="photo">📷 صورة</button>${featOn('photo-album') ? '<button type="button" class="ghost" data-act="open-album">🖼️ ألبوم الصور</button>' : ''}${secOk('life-story') ? '<button type="button" class="ghost" data-act="life-story">📖 قصة الحياة</button>' : ''}${secOk('digital-card') ? '<button type="button" class="ghost" data-act="lcard">📇 بطاقة النسب</button>' : ''}${secOk('qr-share') ? '<button type="button" class="ghost" data-act="qr-card">📱 رمز QR</button>' : ''}${womenBtn}${lineBtns}${reorderBtn}${meBtn}${S.role === 'owner' && !outside && (!fem || S.branches.some(x => x.root_id === m.id)) ? '<button data-act=\"branch\">👤 مسؤول الفرع</button>' : ''}${(S.role === 'owner' || hasPerm('members.delete')) ? '<button class="danger" data-act="del">🗑 حذف</button>' : ''}</div>` : `<div class="row adm">${featOn('photo-album') ? '<button type="button" class="ghost" data-act="open-album">🖼️ ألبوم الصور</button>' : ''}${secOk('life-story') ? '<button type="button" class="ghost" data-act="life-story">📖 قصة الحياة</button>' : ''}${secOk('digital-card') ? '<button type="button" class="ghost" data-act="lcard">📇 بطاقة النسب</button>' : ''}${secOk('qr-share') ? '<button type="button" class="ghost" data-act="qr-card">📱 رمز QR</button>' : ''}${lineBtns}${hasPerm('women.issue') ? womenBtn : ''}${hasPerm('members.delete') ? '<button class="danger" data-act="del">🗑 حذف</button>' : ''}${meBtn}<button class="ghost" data-sg="1">📝 اقتراح تصحيح</button></div>`}`;
  /* ann76: إن لم تكن العدّادات محمّلة بعد، حمّلها وأعد رسم الملف إن بقي مفتوحًا */
  if (!S.tagCounts) ensureTagCounts().then(() => { if ($('#profile').open && $('#profile-body').dataset.id === id) profile(id); });
  /* ann85: تسمية زر الإغلاق حسب السياق — رجوع للصورة إن فُتح الملف من وسم */
  $('#profile-x').textContent = S.zoomBack ? '→ رجوع للصورة' : 'إغلاق'; nameDlg($('#profile'));
  if (!$('#profile').open) $('#profile').showModal();
}
/* ann85: إن كان الملف فُتح من وسم صورة، الإغلاق يرجع للصورة نفسها بدل إغلاق النافذة */
$('#profile-x').onclick = async () => {
  if (typedLeft()) { if (!await confirmDlg(LOSE_MSG)) return; _typed.clear(); }
  if (S.zoomBack) { const z = S.zoomBack; S.zoomBack = null; evZoom(z.e, z.photos, z.idx); }
  else $('#profile').close();
};
$('#profile').addEventListener('close', () => { /* fix13: إغلاق النافذة (زر أو Escape) يوقف مؤقتات محتواها — كانت جولة الخط الزمني تدور بعد الإغلاق */ if (typeof tlTourTimer !== 'undefined' && tlTourTimer) { clearInterval(tlTourTimer); tlTourTimer = null; } if (typeof _evMapTimer !== 'undefined' && _evMapTimer) { clearInterval(_evMapTimer); _evMapTimer = null; } S.zoomBack = null; $('#profile-x').textContent = 'إغلاق'; if (!$('#profile').open) $('#profile').classList.remove('wide', 'sections-center'); /* أُعيد فتحها فوراً: حدث الإغلاق المتأخر لا يزيل فئة الفتحة الجديدة */ });

/* ---------- الإدارة: تعمل عبر دوال الخادم المؤمّنة، وفي التجربة على الذاكرة ---------- */
/* حالة 2FA الخادمية (A-01): _owner2faToken حامل لرمز صادر من الخادم (15 دقيقة) —
   تزويره من الكونسول لا يفيد لأن الخادم يتحقق منه في جدوله؛ _owner2faServerReady
   تعني أن دوال الهجرة موجودة في الخادم (بعد تشغيل 03_security_hardening.sql). */
let _owner2faToken = null;
let _owner2faTokenAt = null; /* الجولة 12 (م-1): زمن إصدار الرمز — الرمز الخادمي صالح 15 دقيقة فقط */
/* الرمز سارٍ ما دام صادراً قبل أقل من 15 دقيقة؛ بعدها يُطلب التحقق من جديد بدل الفشل بصمت. */
const _owner2faTokenFresh = () => !!_owner2faToken && !!_owner2faTokenAt && (Date.now() - _owner2faTokenAt < 15 * 60 * 1000);
let _owner2faServerReady = false;
/* fix04: بعد أول تحقق خادمي ناجح على هذا الجهاز لا رجوع للاحتياط القديم أبداً (خطأ الخادم لا يفتح شيئاً) */
const _2faSrvKnown = () => { try { return localStorage.getItem('almatarid_2fa_srv') === '1'; } catch (e) { return false; } };
const _2faSrvMark = () => { try { localStorage.setItem('almatarid_2fa_srv', '1'); } catch (e) { console.warn('[almatarid]', e); } };
const _TWOFA_STRICT = new Set(['secure_set_access_mode', 'secure_set_women_names_visible', 'secure_set_family_code', 'secure_set_editor_code', 'secure_restore_snapshot']); /* بالرمز منذ 03 — لا إعادة بلا رمز أبداً */
let _owner2faPinSet = false;
/* الجولة 11 (ع-1): رمز بوابة النساء الخادمي — يصدره الخادم عند تحقق ناجح
   (15 دقيقة)، ويُرسل مع get_bundle لرفع تقنيع الأسماء؛ تزويره من الكونسول
   لا يفيد لأن الخادم يتحقق منه في جدول women_access_tokens. */
let _womenToken = null, _womenTokenExp = 0;
const _womenTokenValid = () => !!_womenToken && Date.now() < _womenTokenExp;
const bundleArgs = c => { const a = { p_code: (c === undefined ? S.code : c) || null }; if (_womenTokenValid()) a.p_women_token = _womenToken; return a; };
/* أمر المالك 24 ديسمبر 2026: لا بيانات دون رمز صحيح مهما كان وضع الدخول في الخادم — بلا رمز لا يُطلب شيء، ورد «زائر» رفض كامل لا عرض جزئي */
const REFUSED = () => ({ ok: false, error: 'code_required' });
async function fetchSecretary() {
  if (!S.code) throw new Error('رمز العائلة مطلوب');
  let r;
  try { r = await rpc('get_family_secretary', { p_passcode: S.code }); }
  catch (e) { if (!_fnMissing(e)) throw e; r = await rpc('get_family_secretary', {}); } /* قبل SQL 28: الدالة بلا معامل */
  if (r && r.ok === false) throw new Error(r.message || 'تعذر الجلب'); /* رفض لا يُعرض «لا أمين» فيُمسح بالحفظ */
  return r || {};
}
const roleOk = b => !!b && !!b.role && b.role !== 'visitor';
const gateBundle = b => b && b.ok && !roleOk(b) ? REFUSED() : b;
let _etagRpc = true; /* fix46: false إن لم تكن get_bundle_if_changed على الخادم */
async function getBundle(code, etag) { /* fix26: S.code لا يتغير إلا بعد قبول الخادم (load) — كان الرمز المكتوب يبقى بعد انقطاع أو رفض فيرفع التحديثُ الصامت الدورَ لاحقاً */
  const args = bundleArgs(code);
  if (!args.p_code) return REFUSED();
  /* fix46: التحديث الدوري يرسل بصمة آخر حزمة؛ إن لم يتغير شيء يعود «unchanged» وحده بدل الشجرة كاملة */
  if (etag !== undefined && _etagRpc) {
    try { const r = await rpc('get_bundle_if_changed', { ...args, p_etag: etag }); return r && r.unchanged ? r : gateBundle(r); }
    catch (e) { if (!_fnMissing(e)) throw e; _etagRpc = false; }
  }
  try { return gateBundle(await rpc('get_bundle', args)); }
  catch (e) {
    /* ملف 07 لم يُشغَّل بعد: get_bundle لا يعرف p_women_token — أعد المحاولة بلا رمز */
    if (_womenTokenValid() && _fnMissing(e)) return gateBundle(await rpc('get_bundle', { p_code: args.p_code }));
    throw e;
  }
}
/* م-1 (الجولة 11): بوابة 2FA تشمل أيضاً حذف عضو، وتعيين/إلغاء مسؤول فرع،
   ورمز قراءة فرع، وأعلام الميزات، وأمين الأسرة. */
const _TWOFA_GATED = new Set(['secure_set_access_mode', 'secure_set_women_names_visible', 'secure_set_family_code', 'secure_set_editor_code', 'secure_restore_snapshot', 'secure_set_owner_2fa_pin', 'secure_delete_member', 'secure_set_branch_editor', 'secure_clear_branch_editor', 'secure_set_branch_read_code', 'secure_set_feature_flags', 'secure_send_push', 'secure_set_event_reminder', 'secure_set_family_secretary', 'secure_merge_members', 'secure_list_app_users', 'secure_save_app_user', 'secure_delete_app_user', 'secure_list_women_codes', 'secure_issue_women_code', 'secure_revoke_women_code', 'secure_set_fund_treasurer']);
/* رمز الرد من الخادم يحكم، ونص الرسالة احتياط لخادم لم يُشغَّل عليه SQL 84 بعد */
const replyIs = (r, code, text) => { const c = r && (r instanceof Error ? r.reply : r.code); return c ? c === code : text.test((r && r.message) || ''); };
async function op(name, args, demo) {
  if (CFG.DEMO) { demo(); index(); render(); return { success: true }; }
  const withToken = _TWOFA_GATED.has(name) && _owner2faServerReady;
  /* الجولة 12 (م-1): لا تحفظ برمز منتهٍ — الرمز الخادمي صالح 15 دقيقة فقط؛
     أبطله وارفض بوضوح ليعيد المستخدم التحقق، بدل فشل الحفظ برسالة عامة. */
  if (withToken && _owner2faToken && !_owner2faTokenFresh()) {
    _owner2faToken = null; _owner2faTokenAt = null;
    throw new Error('انتهت صلاحية رمز التحقق 2FA — أعد التحقق ثم حاول مجدداً');
  }
  const call = async useToken => {
    const a = useToken ? { ...args, p_2fa_token: _owner2faToken } : args;
    const r = await rpc(name, a);
    /* ann95: بعض الدوال ترجع {'ok': true} لا {'success': true} (مثل secure_set_member_dates §20) — اقبلها نجاحًا */
    if (!r.success && !r.ok) throw Object.assign(new Error(r.message || 'تعذر الحفظ'), { reply: r.code }); /* fix92: رمز الرد الثابت (البند 48) */
    return r;
  };
  try { return await call(withToken); }
  catch (e) {
    /* الجولة 11: إن لم يُشغَّل ملف 07 بعد، الدوال الجديدة لا تعرف p_2fa_token
       فيرفض PostgREST النداء (PGRST202) — أعد المحاولة بلا رمز كما كان قبل 07. */
    if (withToken && _fnMissing(e) && !_TWOFA_STRICT.has(name)) return await call(false);
    throw e;
  }
}
async function refresh() {
  const b = await getBundle();
  /* fix26: كالتحديث الصامت — رمز لم يعد صالحاً كان يُقبل كزائر بعد الحفظ ويبقى الدور القديم بأزراره */
  if (S.code && S.role !== 'visitor' && (b.ok ? b.role === 'visitor' : b.error && b.error !== 'locked')) endSession(endReason());
  if (!b.ok || S._ending) throw new Error('انتهت الجلسة، سجّل الدخول من جديد');
  S.members = b.members; S.outside = []; S.wives = b.wives; S.events = b.events || []; S.branch = b.branch || null; S.branches = b.branches || []; index(); render(); showEvent();
}
/* بحث داخل قوائم الأسماء (ann97): تطبيع عربي (أ/إ/آ، ة/ه، ى/ي، التشكيل) + عدم فقدان الاختيار الحالي عند التصفية + منع إرسال النموذج بالإنتر */
const normAr = s => String(s ?? '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0670ـ]/g, '');
/* تجميع المدن من نصوص خام (بيانات الأعضاء): قصّ الفراغات وتوحيد الهمزات والتاء المربوطة والألف المقصورة
   قبل إزالة التكرار — وإلا ظهرت «خميس مشيط» مرتين برسمين مختلفين، وتشتت أعدادها بينهما. */
const uniqCities = list => { const seen = new Map(); for (const c of list) { const t = String(c ?? '').trim(); if (!t) continue; const k = normAr(t); if (!seen.has(k)) seen.set(k, t); } return [...seen.values()].sort((a, b) => a.localeCompare(b, 'ar')); };
// تجريد كلمات النسب (بنت/ابن/بن/ابنة) من النص المطبَّع قبل مقارنة الأسماء — البحث لا يشترطها (قاعدة عمر 2026-11-24)؛ بحدود كلمات عربية صحيحة، لأن \b الإنجليزي لا يعمل مع العربية إطلاقاً.
const stripKin = s => String(s ?? '').replace(/(^|\s)(بنت|ابنه|ابن|بن)(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
/* fix55: أشخاص تتطابق تسمياتهم في القوائم المنسدلة: يُمدّ النسب حتى يتميّز كلٌّ (ثم سنة الميلاد أو رقم) */
const longName = (m, k) => { let out = shortName(m), cur = m, p = S.byId.get(m.father_id), n = 1; while (p && n < k) { out += (isFemale(cur) ? ' بنت ' : ' بن ') + shortName(p); cur = p; p = S.byId.get(p.father_id); n++; } return out; };
/* fix57: قائمة بلا اسم يقرؤها قارئ الشاشة «قائمة» فقط — تأخذ عنوانها المجاور */
function nameSelect(sel) {
  if (sel.closest('label') || sel.hasAttribute('aria-label') || sel.hasAttribute('aria-labelledby') || sel.title || (sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`))) return;
  let t = '';
  for (let e = sel, i = 0; e && i < 3 && !t; e = e.parentElement, i++) for (let p = e.previousElementSibling; p && !t; p = p.previousElementSibling) if (!p.querySelector('select,input')) t = p.textContent.trim();
  t = (t || sel.options[0]?.textContent || '').replace(/\s+/g, ' ').trim().replace(/[:：]$/, '');
  if (t) sel.setAttribute('aria-label', t.slice(0, 60));
}
function distinctOptions(sel) {
  const byText = () => { const g = new Map(); for (const o of sel.options) { if (!S.byId.has(o.value)) continue; const t = o.textContent.replace(/\s+/g, ' ').trim(); if (!g.has(t)) g.set(t, []); g.get(t).push(o); } return [...g].filter(([, os]) => new Set(os.map(o => o.value)).size > 1); };
  for (const [t, os] of byText()) {
    const ms = os.map(o => S.byId.get(o.value)), cnt = j => new Set(ms.map(m => longName(m, j))).size;
    let k = 3, best = cnt(3); for (let j = 4; j <= 12 && best < ms.length; j++) { const c = cnt(j); if (c > best) { best = c; k = j; } } /* أقصر نسب يميّز أكثرهم */
    os.forEach((o, i) => {
      const m = ms[i], base = [cardLongName(m), m.full_name].find(x => x && t.includes(x)), name = longName(m, k);
      let label = base ? t.replace(base, () => name) : `${t} — ${name}`;
      if (ms.some((x, j) => j !== i && longName(x, k) === name)) { const y = m.birth_year_text || String(m.birth_date || '').slice(0, 4); if (y) label += ` · مواليد ${y}`; }
      o.textContent = label;
    });
  }
  for (const [t, os] of byText()) { const g = os.map(o => gen(S.byId.get(o.value))); os.forEach((o, i) => { o.textContent = `${t} · ${g.filter(x => x === g[i]).length === 1 ? 'الجيل ' + g[i] : '(' + (i + 1) + ')'}`; }); }
}
new MutationObserver(muts => {
  const found = new Set();
  for (const mu of muts) { if (mu.target.nodeName === 'SELECT') found.add(mu.target); for (const n of mu.addedNodes) if (n.nodeType === 1) { if (n.nodeName === 'SELECT') found.add(n); else n.querySelectorAll?.('select').forEach(x => found.add(x)); } }
  found.forEach(x => { distinctOptions(x); nameSelect(x); });
}).observe(document.body, { childList: true, subtree: true });
function bindSelectSearch(sel, inp) {
  /* fix14: نقل القائمة داخل غلاف البحث يُسقط تركيز النافذة إلى body (قصة الحياة: Tab يضيع) — يعود إلى زر الإغلاق */
  const dlg = sel.closest('dialog[open]'); if (dlg && !dlg.contains(document.activeElement)) { const x = dlg.querySelector('#profile-x') || sel; x.focus({ preventScroll: true }); }
  const all = [...sel.options].map(o => [o.value, o.textContent]);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  inp.addEventListener('input', () => {
    const q = stripKin(sq(inp.value));
    const cur = sel.value;
    const vis = all.filter(([v, t], i) => (i === 0 && v === '') || stripKin(sq(t)).includes(q));
    if (cur && !vis.some(([v]) => v === cur)) { const co = all.find(([v]) => v === cur); if (co) vis.splice(1, 0, co); }
    sel.innerHTML = vis.map(([v, t]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
    sel.value = cur;
  });
}
/* fix87: صندوق بحث قبل قائمة طويلة (النمط القائم) */
function withSearch(sel) {
  if (!sel || sel.options.length <= 12) return;
  const inp = document.createElement('input'), wrap = document.createElement('div'); inp.className = 'selfilter'; inp.type = 'search'; inp.placeholder = '🔍 ابحث بالاسم…'; wrap.className = 'selrow';
  sel.before(wrap); wrap.append(inp, sel); bindSelectSearch(sel, inp);
}
/* fix95 (طلب المالك 31 ديسمبر 2026): «🗑️ حذف» داخل كل نموذج تعديل، للمالك وحده وبتأكيد. del إما { msg, run } يُؤكَّد هنا ثم يُنفَّذ،
   أو { own } لما له حذف قائم بتأكيده وشروطه (فرد، زوجة، مسؤول فرع). ومن غير المالك لا يظهر له */
async function formDelete(del) {
  const run = S.onForm, b = $('#form-del'), mine = () => S.onForm === run && $('#form').open;
  if (S.role !== 'owner') return;
  if (del.own) { $('#form').close(); return del.own(); }
  if (!await confirmDlg(del.msg) || !mine()) return;
  b.disabled = true;
  try { await del.run(); if (mine()) $('#form').close(); }
  catch (err) { const t = err.message || 'تعذر الحذف'; if (mine()) { $('#form-err').textContent = t; $('#form-err').hidden = false; } else toast('⚠️ ' + t); }
  if (S.onForm === run) b.disabled = false;
}
function openForm(title, fields, onSubmit, okText = 'حفظ', del = null) {
  $('#form-title').textContent = title; $('#form-err').hidden = true; S.onForm = onSubmit;
  /* fix26: قيمة محفوظة ليست في القائمة (تصنيف قديم) كان الحفظ بلا تغيير يبدّلها صامتاً بأول خيار */
  fields = fields.map(f => f.type === 'select' && f.val != null && f.val !== '' && !f.opts.some(([v]) => String(v) === String(f.val)) ? { ...f, opts: [...f.opts, [f.val, S.byId.has(f.val) ? S.byId.get(f.val).full_name : /^[0-9a-f-]{20,}$/i.test(f.val) ? 'غير موجود في القائمة' : f.val]] } : f);
  $('#form-fields').innerHTML = fields.map(f => f.type === 'raw' ? f.html : f.type === 'cal' ? calField(f) : `<label class="fl">${esc(f.label)}${
    f.type === 'select' ? `<div class="selrow">${f.opts.length > 12 ? `<input class="selfilter" type="search" placeholder="🔍 ابحث في القائمة…" data-tg="${f.k}">` : ''}<select name="${f.k}">${f.opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(f.val ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`
    : f.type === 'area' ? `<textarea name="${f.k}" rows="4"${f.req ? ' required' : ''}>${esc(f.val)}</textarea>`
    : `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(f.val)}"${f.req ? ' required' : ''} autocomplete="off">`}</label>`).join('');
  /* ann41: بحث داخل القوائم الطويلة (رأس فرع/مسؤول/عضو…) — ann97: دالة مشتركة */
  document.querySelectorAll('.selfilter').forEach(inp => {
    const sel = document.querySelector(`select[name="${inp.dataset.tg}"]`); if (sel) bindSelectSearch(sel, inp);
  });
  document.querySelectorAll('#form-fields .dpk').forEach(wireCal);
  pwEyes($('#form-fields'));
  const sb = $('#form-el [type=submit]'); if (sb) { sb.disabled = false; sb.textContent = okText; }
  const db = $('#form-del'); if (db) { db.hidden = !del || S.role !== 'owner'; db.disabled = false; db.onclick = db.hidden ? null : () => formDelete(del); }
  nameDlg($('#form')); if (!$('#form').open) $('#form').showModal();
  _formWas = null; setTimeout(() => { _formWas = formState(); }, 0); /* بعد ما يعبّئه المستدعي */
}
/* fix81: زر Escape أو «إلغاء» كان يمحو ما كُتب بلا سؤال */
let _formWas = null;
const formState = () => JSON.stringify([...new FormData($('#form-el'))].filter(x => typeof x[1] === 'string'));
const formDirty = () => _formWas !== null && $('#form').open && formState() !== _formWas;
const LOSE_MSG = 'في النافذة كلام لم يُحفظ.\nهل تترك ما كتبته؟';
async function formLeave() { const run = S.onForm; if ((!formDirty() || await confirmDlg(LOSE_MSG)) && S.onForm === run && $('#form').open) $('#form').close(); }
$('#form').addEventListener('cancel', e => { if (e.target === e.currentTarget && formDirty()) { e.preventDefault(); formLeave(); } });
/* والنوافذ التي فيها صناديق كتابة (تعليق، منشور، محرر العائلة): ما كتبه المستخدم بيده ولم يُرسل */
const _typed = new Set();
document.addEventListener('input', e => { const t = e.target; if (e.isTrusted && t.closest && t.closest('#profile') && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')) && !/ابحث|بحث|🔍|Search/i.test(t.placeholder || '')) _typed.add(t); }, true);
const typedLeft = () => { for (const t of [..._typed]) if (!t.isConnected || !t.value.trim() || t.value === t.defaultValue) _typed.delete(t); return _typed.size > 0; };
$('#profile').addEventListener('cancel', async e => { if (e.target !== e.currentTarget || !typedLeft()) return; e.preventDefault(); if (await confirmDlg(LOSE_MSG)) { _typed.clear(); $('#profile').close(); } });
$('#form-el').addEventListener('submit', async e => {
  e.preventDefault(); if (!$('#form').open) return; /* fix26: نموذج أُغلق لا يُرسل مرة ثانية */
  const btn = e.submitter || $('#form-el [type=submit]'), run = S.onForm, mine = () => S.onForm === run && $('#form').open; btn.disabled = true;
  try { await run(Object.fromEntries(new FormData(e.target))); if (mine()) $('#form').close(); }
  catch (err) { const t = isQuota(err) ? QUOTA_MSG : err.message || 'تعذر الحفظ'; if (mine()) { $('#form-err').textContent = t; $('#form-err').hidden = false; } else toast('⚠️ ' + t); /* fix26: أُغلق النموذج أثناء الحفظ — كان الرفض يضيع بلا رسالة */ }
  if (S.onForm === run) btn.disabled = false;
});
/* ann80: منتقي جماعي — بحث + تحديد بعدة أسماء دفعة واحدة (الاختيار يبقى عند البحث) */
/* ann81: فلاتر بالأجيال (اختياري عبر groups) */
function openBulkPicker(title, items, onDone, groups) {
  $('#pick-title').textContent = title;
  const q = $('#pick-q'), list = $('#pick-list'), ok = $('#pick-ok'), count = $('#pick-count'), filters = $('#pick-filters');
  const sel = new Set();
  let group = null;
  q.value = '';
  const renderFilters = () => {
    if (!groups || !groups.length) { filters.innerHTML = ''; return; }
    const counts = {};
    items.forEach(it => counts[it.group] = (counts[it.group] || 0) + 1);
    const gs = groups.filter(g => counts[g.key]);
    filters.innerHTML = `<button type="button" class="pickf${group === null ? ' on' : ''}" data-g="">الكل (${items.length})</button>` + gs.map(g => `<button type="button" class="pickf${group === g.key ? ' on' : ''}" data-g="${esc(g.key)}">${g.label} (${counts[g.key]})</button>`).join('');
    filters.querySelectorAll('.pickf').forEach(b => b.onclick = () => { group = b.dataset.g === '' ? null : +b.dataset.g; renderFilters(); render(); });
  };
  const render = () => {
    const needle = q.value.trim();
    list.innerHTML = items.filter(it => (group === null || it.group === group) && (!needle || it.label.includes(needle))).map(it => `<label class="pickrow"><input type="checkbox" value="${esc(it.id)}"${sel.has(it.id) ? ' checked' : ''}><span>${esc(it.label)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</label>`).join('') || '<p class="sub">لا نتائج مطابقة.</p>';
    update();
  };
  const update = () => {
    const n = sel.size;
    count.textContent = n ? `تم اختيار ${n}` : '';
    ok.disabled = !n;
    ok.textContent = n ? `➕ إضافة المحددين (${n})` : '➕ إضافة المحددين';
  };
  q.oninput = render;
  list.onchange = ev => { const c = ev.target; if (c.matches('input[type=checkbox]')) { c.checked ? sel.add(c.value) : sel.delete(c.value); update(); } };
  ok.onclick = () => { const ids = [...sel]; $('#pick').close(); onDone(ids); };
  renderFilters();
  render();
  if (!$('#pick').open) $('#pick').showModal();
}
$('#form-x').onclick = formLeave;
$('#pick-x').onclick = () => $('#pick').close();

/* fix26: مصدر واحد لحقول العضو. الحفظ يجلب أحدث نسخة أولاً ويرسل ما غيّره النموذج فوقها — كان يعيد كتابة السجل كله بنسخة وقت الفتح فيمحو تعديل جهاز آخر (المدينة، التسجيل الصوتي…) */
const memberFields = x => ({ name_en: x.name_en || null, full_name: x.full_name, nickname: x.nickname || null, gender: x.gender, is_alive: x.is_alive !== false, birth_year_text: x.birth_year_text || null, death_year_text: x.death_year_text || null,
  city: x.city || null, achievement_badge: x.achievement_badge || null, badge_is_job: !!x.badge_is_job, phone: x.phone || null, birth_order: x.birth_order ?? 1, wife_mother_id: x.wife_mother_id || null,
  biography_story: x.biography_story || x.bio || null, name_public: !!x.name_public, name_hidden: !!x.name_hidden, audio_url: x.audio_url || null, birth_date: x.birth_date || null, death_date: x.death_date || null });
const MEMBER_BASE = ['full_name', 'nickname', 'gender', 'is_alive', 'birth_year_text', 'death_year_text', 'phone', 'birth_order', 'wife_mother_id', 'biography_story'], MEMBER_EXTRA = ['city', 'achievement_badge', 'badge_is_job', 'audio_url', 'name_public', 'name_hidden'];
async function freshMembers() {
  if (CFG.DEMO) return S.byId;
  const b = await getBundle();
  if (!b.ok || (S.role !== 'visitor' && b.role === 'visitor')) throw new Error('انتهت الجلسة، سجّل الدخول من جديد');
  return new Map((b.members || []).map(x => [x.id, x]));
}
/* الخادم يكتب السجل كاملاً، فما حُجب عن هذا الحساب (اسم «ابنة الأسرة» والجوال) لا يُكتب فوقه صامتاً */
async function memberGuard(list) {
  if (CFG.DEMO) return;
  if (list.some(x => x.cur.name_masked && !('full_name' in x.over))) throw new Error('اسمها محجوب عن حسابك وهذا الحفظ يستبدله — اكتب اسمها الصحيح في «الاسم الكامل» أو اطلب الحفظ من المالك');
  const n = list.filter(x => !('phone' in x.cur) && !('phone' in x.over)).length;
  if (n && !await confirmDlg(`⚠️ رقم الجوال محجوب عن حسابك${n > 1 ? ` (${n} أفراد)` : ''}، وهذا الحفظ يمسح الرقم المسجل إن وُجد.\nالأسلم أن يحفظه المالك أو المحرر.\n\nمتابعة رغم ذلك؟`)) throw new Error('لم يُحفظ شيء');
}
/* over = ما تغيّر فقط؛ لا يُستدعى من الخادم إلا ما يخص الحقول المتغيرة */
async function saveMemberData(m, over, fresh) {
  const cur = (fresh || await freshMembers()).get(m.id);
  if (!cur) throw new Error('هذا الفرد لم يعد موجوداً — حُذف من جهاز آخر');
  const v = { ...memberFields(cur), ...over }, has = ks => ks.some(k => k in over), demo = () => Object.assign(S.byId.get(m.id) || m, over);
  if (has(MEMBER_BASE) && !fresh) await memberGuard([{ cur, over }]);
  const base = has(MEMBER_BASE) ? { full_name: v.full_name, nickname: v.nickname, gender: v.gender, father_id: cur.father_id, wife_mother_id: v.wife_mother_id, birth_order: v.birth_order, phone: v.phone, is_alive: v.is_alive, birth_year_text: v.birth_year_text, death_year_text: v.death_year_text, biography_story: v.biography_story } : null;
  const extras = has(MEMBER_EXTRA) ? { city: v.city, achievement_badge: v.achievement_badge, badge_is_job: v.badge_is_job, audio_url: v.audio_url, name_public: v.name_public, name_hidden: v.name_hidden } : null;
  const dates = has(['birth_date', 'death_date']) ? { birth_date: v.birth_date, death_date: v.death_date } : null;
  await writeMember(m.id, base, extras, dates, demo, demo, undefined, has(['name_en']) ? v.name_en || '' : undefined);
}
/* fix84: الحقول كلها في نداء واحد ومعاملة واحدة حين يعلنه الخادم: كانت ثلاثة نداءات ينجح بعضها ويفشل بعضها */
async function writeMember(id, base, extras, dates, demoBase, demoRest, st, nameEn) {
  if (!CFG.DEMO && S.caps && S.caps.save_all) {
    try { const r = await op('secure_save_member_all', { p_passcode: S.code, p_id: id, p_base: base, p_extras: extras, p_dates: dates, ...(nameEn === undefined ? {} : { p_name_en: nameEn }) }, demoBase); if (st) st.id = r.id ?? id; return r.id ?? id; }
    catch (e) { if (!_fnMissing(e)) throw e; capsDrop(); }
  }
  if (base) {
    const r = await op('secure_save_member', { p_id: id, p_full_name: base.full_name, p_nickname: base.nickname, p_gender: base.gender, p_father_id: base.father_id, p_wife_mother_id: base.wife_mother_id, p_birth_order: base.birth_order, p_phone: base.phone, p_is_alive: base.is_alive, p_birth_year_text: base.birth_year_text, p_death_year_text: base.death_year_text, p_biography_story: base.biography_story, p_passcode: S.code }, demoBase);
    id = r.id ?? (st && st.id) ?? id; if (st) st.id = id; /* انقطاع بعدها: «حفظ» ثانية تكمل السجل ولا تنشئ عضواً مكرراً */
  }
  if (extras) await op('secure_update_member_extras', { p_id: id, p_city: extras.city, p_achievement_badge: extras.achievement_badge, p_badge_is_job: extras.badge_is_job, p_audio_url: extras.audio_url, p_name_public: extras.name_public, p_name_hidden: extras.name_hidden, p_passcode: S.code }, demoRest);
  if (dates) await op('secure_set_member_dates', { p_passcode: S.code, p_id: id, p_birth_date: dates.birth_date, p_death_date: dates.death_date }, demoRest);
  return id;
}
/* السنة النصية: ما كتبه في «التقريبي» أولاً، ثم سنة المنتقي إن غيّرها — كان النص القديم المعبّأ يغلب التاريخ الجديد، ومسحه لا يُحفظ */
function yearText(approx, y, oldTxt, oldIso) {
  const old = String(oldTxt || '').trim(), a = approx === undefined ? old : String(approx).trim(), hy = oldIso ? String(gregToHijri(new Date(oldIso + 'T00:00:00Z')).y) : '';
  if (a !== old) return a || (y ? String(y) : null);
  if (String(y || '') !== hy) return y ? String(y) : (old && old !== hy ? old : null);
  return old || (y ? String(y) : null);
}
async function saveMember(m, fid, d, st = {}) {
  const was = m ? memberFields(m) : {};
  const v = { name_en: 'name_en' in d ? d.name_en.trim().slice(0, 120) || null : was.name_en || null, full_name: d.full_name.trim(), nickname: d.nickname.trim() || null, gender: d.gender, is_alive: d.alive === '1',
    /* ann91: السنة النصية تُشتق من منتقي التاريخ الهجري أو الصيغة التقريبية (نحو، قبل، بين عامين) */
    birth_year_text: yearText(d.approx_text, d.bd_y, was.birth_year_text, was.birth_date),
    death_year_text: d.alive === '1' ? null : yearText(d.approx_death, d.dd_y, was.death_year_text, was.death_date), city: (d.city === '__other' ? (d.city2 || '') : d.city).trim() || null, achievement_badge: d.badge.trim() || null, badge_is_job: d.badge.trim() ? d.bkind === 'job' : false, phone: d.phone.trim() || null,
    birth_order: +d.order || 1, wife_mother_id: 'mother' in d ? d.mother || null : was.wife_mother_id || null, biography_story: d.story.trim() || null, name_public: d.gender === 'female' && d.namepub === '1', name_hidden: d.gender === 'female' && d.namehid === '1' };
  /* ann82: التواريخ الكاملة — هجري من المنتقي → ميلادي ISO؛ التحقق قبل أي حفظ */
  const hdate = p => {
    const y = +d[p + '_y'];
    if (!y) return null;
    const day = +d[p + '_d'] || 1, mm = +d[p + '_m'] || 1;
    if (y < 1300 || y > 1600) throw new Error('أدخل سنة هجرية صحيحة (1300–1600)');
    const g = hijriToGreg(y, mm, day), chk = gregToHijri(g);
    if (chk.y !== y || chk.m !== mm || chk.d !== day) throw new Error('هذا اليوم غير موجود في هذا الشهر الهجري — جرّب يوماً آخر');
    return `${g.getUTCFullYear()}-${pad(g.getUTCMonth() + 1)}-${pad(g.getUTCDate())}`;
  };
  const birthD = hdate('bd'), deathD = d.alive === '1' ? null : hdate('dd');
  if (birthD && deathD && new Date(deathD) < new Date(birthD)) {
    throw new Error('تناقض في التواريخ: تاريخ الوفاة لا يمكن أن يسبق تاريخ الميلاد!');
  }
  /* fix54: والسنة المكتوبة وحدها كذلك (من التقويم نفسه)، وطول الاسم — عند تغييرها فقط فلا يتعطل تعديل سجل قديم */
  const py = t => { const x = String(t || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/^(\d{4})\s*(?:هـ|م)?$/); return x ? +x[1] : 0; };
  const by = py(v.birth_year_text), dy = py(v.death_year_text);
  if (by && dy && dy < by && (by < 1700) === (dy < 1700) && (v.birth_year_text !== was.birth_year_text || v.death_year_text !== was.death_year_text)) throw new Error('تناقض في التواريخ: سنة الوفاة لا يمكن أن تسبق سنة الميلاد!');
  if (v.full_name.length > 100 && v.full_name !== was.full_name) throw new Error('الاسم طويل جداً — أقصاه 100 حرف');
  Object.assign(v, { birth_date: birthD, death_date: deathD });
  let id = m?.id;
  if (m) {
    const over = {}; for (const k in v) if (famHash(v[k]) !== famHash(was[k])) over[k] = v[k];
    if (Object.keys(over).length) await saveMemberData(m, over);
  } else {
    /* fix26: st.id = سجل أُنشئ ثم انقطع الاتصال قبل بقية حقوله — «حفظ» ثانية تكمله ولا تنشئ عضواً مكرراً */
    const base = { full_name: v.full_name, nickname: v.nickname, gender: v.gender, father_id: fid, wife_mother_id: v.wife_mother_id, birth_order: v.birth_order, phone: v.phone, is_alive: v.is_alive,
      birth_year_text: v.birth_year_text, death_year_text: v.death_year_text, biography_story: v.biography_story };
    const extras = MEMBER_EXTRA.some(k => v[k]) ? { city: v.city, achievement_badge: v.achievement_badge, badge_is_job: v.badge_is_job, audio_url: null, name_public: v.name_public, name_hidden: v.name_hidden } : null;
    id = await writeMember(st.id ?? null, base, extras, birthD || deathD ? { birth_date: birthD, death_date: deathD } : null,
      () => S.members.push({ id: st.id = 'n' + Date.now(), father_id: fid, audio_url: null, created_at: Date.now(), ...v }), () => {}, st, v.name_en || undefined);
  }
  if (fid) S.open.add(fid);
  if (!CFG.DEMO) await refresh(); else render();
  if (isOutside(S.byId.get(id))) { /* fix96: في بطاقة أمه فقط. fix97: ولا تهنئة ولا تعزية تلقائية — كانت تُنشر للعائلة كلها باسمه واسم أمه */
    if (!m) { profile(fid); toast('✅ أُضيف إلى بطاقة أمه فقط — الشجرة لمن أبوه من الأسرة'); }
    return;
  }
  // بطاقات تلقائية: إضافة مولود ← تهنئة فقط إذا كانت سنة الميلاد المذكورة هي السنة الحالية (هجري/ميلادي، بأرقام عربية أو إنجليزية) — بدون سنة أو بسنة قديمة لا تهنئة (طلب المالك 2026-10-26)؛ وتحويل حي إلى متوفى ← تعزية
  const ym = (String(v.birth_year_text || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/\d{4}/) || [''])[0];
  const yr = new Date().getFullYear(), hj = +new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { year: 'numeric' }).format(new Date()).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  const newborn = !!ym && (+ym === yr || +ym === hj); /* ann79: التهنئة فقط لسنة الميلاد الحالية */
  if (!m && v.is_alive && newborn) { const ln = cardLongName({ full_name: v.full_name, gender: v.gender, father_id: fid }); setTimeout(() => openCard({ full_name: ln, gender: v.gender, father_id: fid }, 'birth'), 80); postAnnouncement('birth', { id, full_name: ln, gender: v.gender }); }
  else if (m && m.is_alive !== false && !v.is_alive) { const ln = cardLongName({ full_name: v.full_name, gender: v.gender, father_id: m.father_id }); setTimeout(() => openCard({ full_name: ln, gender: v.gender, father_id: m.father_id }, 'condolence'), 80); postAnnouncement('condolence', { id: m.id, full_name: ln, gender: v.gender }); }
}
const CITIES = ['المدينة المنورة', 'ينبع', 'العلا', 'خيبر', 'الحناكية', 'المهد', 'بدر', 'وادي الفرع', 'العيص', 'مكة المكرمة', 'جدة', 'الطائف', 'رابغ', 'الليث', 'القنفذة', 'الجموم', 'الرياض', 'الخرج', 'الدوادمي', 'المجمعة', 'الزلفي', 'شقراء', 'وادي الدواسر', 'الأفلاج', 'حوطة بني تميم', 'الدمام', 'الخبر', 'الظهران', 'الجبيل', 'الأحساء', 'القطيف', 'حفر الباطن', 'تبوك', 'ضباء', 'الوجه', 'أملج', 'تيماء', 'حائل', 'بريدة', 'عنيزة', 'الرس', 'عرعر', 'سكاكا', 'القريات', 'أبها', 'خميس مشيط', 'بيشة', 'النماص', 'جازان', 'صبيا', 'نجران', 'الباحة', 'بلجرشي', 'خارج المملكة'];
/* ann82: منتقي التاريخ الهجري (أم القرى) — اليوم/الشهر اختياريان (يُحفظ 01 عند تركهما)، السنة إلزامية للتسجيل؛ fix27: السنة قائمة لا كتابة، والتقويم يملأ الثلاثة (وبالميلادي أيضاً) */
function hdateRow(p, title, iso) {
  const hj = iso ? isoH(iso) : { y: '', m: '', d: '' }, ys = yearOpts(true, 1300, 'السنة'); if (hj.y && !ys.some(([v]) => +v === hj.y)) ys.push([hj.y, hj.y + ' هـ']);
  return `<div class="conv" id="${p}-wrap"><b>${title} (هجري — أم القرى)</b><div class="convrow">`
    + `<select name="${p}_d" aria-label="اليوم"><option value="">اليوم</option>${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}"${hj.d === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>`
    + `<select name="${p}_m" aria-label="الشهر"><option value="">الشهر</option>${HJ_MONTHS.map((t, i) => `<option value="${i + 1}"${hj.m === i + 1 ? ' selected' : ''}>${t}</option>`).join('')}</select>`
    + `<select name="${p}_y" aria-label="السنة الهجرية">${ys.map(([v, t]) => `<option value="${v}"${v !== '' && +v === hj.y ? ' selected' : ''}>${t}</option>`).join('')}</select>`
    + `</div><button type="button" class="dpk-btn" aria-expanded="false"><span>أو اختر اليوم من التقويم (هجري أو ميلادي)</span>${CAL_ICON}</button><div class="dpk-pop" role="group" aria-label="${title}" hidden></div><p class="sub" id="${p}-g"></p><p class="sub">إذا لم تعرف اليوم أو الشهر اتركه فارغاً — يُحفظ 01.</p></div>`;
}
function memberForm(m, parentId) {
  const fid = m ? m.father_id : parentId, moms = S.wives.filter(w => w.husband_id === fid), st = {}, noPhone = !!m && !CFG.DEMO && !('phone' in m);
  if (m?.wife_mother_id && moms.length && !moms.some(w => w.id === m.wife_mother_id)) moms.push({ id: m.wife_mother_id, full_name: 'الأم المسجلة حالياً' });
  const f = (k, label, val, type, x = {}) => ({ k, label, val, type, ...x });
  /* fix71: عند الإضافة داخل أسرة أول الخيارات: الجنس، من العائلة؟ وزوجة/زوج من؟ */
  const rel = !m && !!fid;
  /* fix83: «إضافة ابن» كانت عشرين خانة والمطلوب منها الاسم. تظهر الأساسية وحدها، والباقي في «تفاصيل أكثر»؛ والأم ظاهرة لأنها أكثر ما ينقص الشجرة */
  const momF = moms.length ? [f('mother', 'الأم', m?.wife_mother_id || '', 'select', { opts: [['', rel ? 'اختر الأم إن عُرفت' : '—'], ...moms.map(w => [w.id, w.full_name + (w.marriage_status === 'divorced' ? ' (زوجة سابقة)' : '')])] })] : [];
  const storyF = [{ type: 'raw', html: '<div id="mf-story">' }, f('story', 'نبذة', m?.biography_story || m?.bio, 'area'), { type: 'raw', html: '</div>' }];
  openForm(m ? 'تعديل بيانات الفرد' : fid ? 'إضافة ابن لـ ' + (S.byId.get(fid)?.full_name || '') : 'إضافة أول فرد', [
    ...(rel ? [
      f('gender', 'الجنس', 'male', 'select', { opts: [['male', 'ذكر'], ['female', 'أنثى']] }),
      f('fam', 'هل هو من العائلة؟', '1', 'select', { opts: [['1', 'نعم'], ['0', 'لا']] }),
      f('married', 'هل هو زوج؟', '0', 'select', { opts: [['0', 'لا'], ['1', 'نعم']] }),
      f('hus', 'زوجة من؟', '', 'select', { opts: husbandOpts() }),
      f('wif', 'زوج من؟', '', 'select', { opts: wifeOpts() }),
      f('mstatus', 'حالة الزواج', 'current', 'select', { opts: MSTATUS_OPTS })] : []),
    f('full_name', 'الاسم الكامل', m?.full_name, 'text', { req: true }),
    ...(CFG.DEMO || S.caps?.name_en ? [f('name_en', 'الاسم بالإنجليزية (اختياري)', m?.name_en || '')] : []),
    { type: 'raw', html: '<div id="mf-member">' },
    ...(rel ? [f('alive', 'الحالة', '1', 'select', { opts: [['1', 'على قيد الحياة'], ['0', 'في ذمة الله']] }), ...momF, { type: 'raw', html: '<details id="mf-more" class="mf-more"><summary>تفاصيل أكثر: الكنية، الميلاد، المدينة، الهاتف، النبذة</summary>' }] : []),
    { type: 'raw', html: `<div class="pairrow w21"><label class="fl">الكنية<input name="nickname" type="text" value="${esc(m?.nickname ?? '')}" autocomplete="off"></label><label class="fl">الترتيب<input name="order" type="number" value="${m?.birth_order ?? kidsAll(fid).length + 1}" autocomplete="off"></label></div>` },
    ...(rel ? [] : [{ type: 'raw', html: `<div class="pairrow"><label class="fl">الجنس<select name="gender"><option value="male"${(m?.gender || 'male') === 'male' ? ' selected' : ''}>ذكر</option><option value="female"${m?.gender === 'female' ? ' selected' : ''}>أنثى</option></select></label><label class="fl">الحالة<select name="alive"><option value="1"${m?.is_alive === false ? '' : ' selected'}>حي</option><option value="0"${m?.is_alive === false ? ' selected' : ''}>متوفى</option></select></label></div>` }]),
    { type: 'raw', html: hdateRow('bd', 'تاريخ الميلاد', m?.birth_date) },
    { type: 'raw', html: hdateRow('dd', 'تاريخ الوفاة', m?.death_date) },
    { type: 'raw', html: featOn('approx-dates') ? `<div style="background:rgba(245,158,11,.06);border:1px dashed var(--line);border-radius:8px;padding:8px 10px;margin-bottom:8px">
      <label class="fl" style="margin-bottom:0">
        صيغة التاريخ التقريبي للأجداد القدامى (نحو / قبل / بين عامين)
        <div class="pairrow" style="margin-top:4px">
          <input name="approx_text" type="text" placeholder="الميلاد: مثلاً: نحو 1320 هـ أو بين 1310-1325" value="${esc(m?.birth_year_text || '')}" autocomplete="off">
          <input name="approx_death" type="text" placeholder="الوفاة: مثلاً: نحو 1380 هـ أو قبل 1400" value="${esc(m?.death_year_text || '')}" autocomplete="off">
        </div>
      </label>
    </div>` : '' }, /* ميزة 8: حقلا التاريخ التقريبي يظهران فقط إن أظهر المالك الميزة من جدول الميزات */
    f('city', 'المدينة', m?.city || '', 'select', { opts: [['', '—'], ['__other', 'أخرى — مدينة جديدة'], ...CITIES.map(c => [c, c]), ...(m?.city && !CITIES.includes(m.city) ? [[m.city, m.city]] : [])] }),
    f('city2', 'المدينة الجديدة (تُستخدم عند اختيار «أخرى»)', ''),
    { type: 'raw', html: `<div class="pairrow"><label class="fl">الهاتف<input name="phone" type="tel" value="${esc(m?.phone ?? '')}"${noPhone ? ' placeholder="محجوب عن حسابك"' : ''} autocomplete="off"></label><label class="fl">الشارة<input name="badge" type="text" value="${esc(m?.achievement_badge ?? '')}" autocomplete="off"></label></div>` },
    f('bkind', 'نوع الشارة', m?.badge_is_job ? 'job' : 'badge', 'select', { opts: [['badge', 'شارة (تميز/تكريم)'], ['job', 'وظيفة']] }),
    ...(rel ? [] : momF),
    ...(rel ? [...storyF, { type: 'raw', html: '</details>' }] : []),
    { type: 'raw', html: '</div>' },
    f('namepub', 'إظهار الاسم رغم إخفاء أسماء النساء (للإناث)', m?.name_public ? '1' : '0', 'select', { opts: [['0', 'لا'], ['1', 'نعم']] }),
    f('namehid', 'إخفاء الاسم برغبة صاحبة الاسم (للإناث)', m?.name_hidden ? '1' : '0', 'select', { opts: [['0', 'لا'], ['1', 'نعم']] }),
    ...(rel ? [] : storyF)], d => rel ? addToFamily(fid, d, st) : saveMember(m, fid, d, st), 'حفظ', m && { own: () => { profile(m.id); verifyOwner2FA(() => delMember(m)); } });
  { const i = $('#form-fields [name=name_en]'); if (i) i.dir = 'ltr'; } /* fix88 */
  /* ann82: تحديث المقابل الميلادي لحظيًا لمنتقيي التاريخ */
  const wireHDate = p => {
    const wrap = document.querySelector('#' + p + '-wrap'); if (!wrap) return;
    const el = k => wrap.querySelector(`[name=${p}_${k}]`), val = k => +el(k).value;
    const upd = () => {
      const d = val('d'), mm = val('m'), y = val('y'), out = document.querySelector('#' + p + '-g'), iso = y ? hijriIso(y, mm || 1, d || 1) : '';
      el('d').options[30].disabled = !!(y && mm) && !hijriIso(y, mm, 30); /* fix27: شهر 29 يوماً */
      out.textContent = !y ? (d || mm ? 'اختر السنة حتى يُحفظ التاريخ' : '') : iso ? `الميلادي: ${grWords(iso)}` : 'هذا اليوم غير موجود في هذا الشهر الهجري';
    };
    wrap.querySelectorAll('.convrow select').forEach(x => x.addEventListener('change', upd));
    wireCalBtn(wrap.querySelector('.dpk-btn'), wrap.querySelector('.dpk-pop'), () => ({ iso: val('y') ? hijriIso(val('y'), val('m') || 1, val('d') || 1) : '', sys: 'h', clear: !!val('y'),
      pick: iso => { const h = iso ? isoH(iso) : { y: '', m: '', d: '' }; if (h.y && ![...el('y').options].some(x => +x.value === h.y)) el('y').add(new Option(h.y + ' هـ', h.y)); for (const k of 'ymd') el(k).value = h[k]; upd(); } }));
    upd();
  };
  wireHDate('bd'); wireHDate('dd');
  const alSel = document.querySelector('#form-fields [name=alive]');
  if (alSel) { const syncAlive = () => { const dead = alSel.value !== '1'; const ddWrap = document.querySelector('#dd-wrap'); if (ddWrap) ddWrap.style.display = dead ? '' : 'none'; }; alSel.addEventListener('change', syncAlive); syncAlive(); }
  const gSel = document.querySelector('#form-fields [name=gender]');
  if (gSel) { const syncGender = () => { const fem = gSel.value === 'female'; for (const n of ['namepub', 'namehid']) { const inp = document.querySelector(`#form-fields [name=${n}]`); if (inp) inp.closest('.fl').style.display = fem ? '' : 'none'; } }; gSel.addEventListener('change', syncGender); syncGender(); }
  if (rel) {
    const father = S.byId.get(fid)?.full_name || '';
    const sync = () => {
      const fem = formEl('gender').value === 'female', fam = formEl('fam').value === '1', married = !fam || formEl('married').value === '1';
      formLabel('fam').firstChild.textContent = fem ? 'هل هي من العائلة؟' : 'هل هو من العائلة؟';
      formLabel('married').firstChild.textContent = fem ? 'هل هي زوجة؟' : 'هل هو زوج؟';
      formShow('married', fam); formShow('hus', married && fem); formShow('wif', married && !fem);
      formShow('mstatus', married && (fam || fem)); /* الزوج من خارج الأسرة سطر في النبذة، بلا حالة */
      $('#mf-member').style.display = $('#mf-story').style.display = fam ? '' : 'none';
      $('#form-title').textContent = fam ? `إضافة ${fem ? 'ابنة' : 'ابن'} لـ ${father}` : fem ? 'إضافة زوجة من خارج الأسرة' : 'إضافة زوج من خارج الأسرة';
    };
    ['gender', 'fam', 'married'].forEach(n => formEl(n).addEventListener('change', sync));
    sync();
  }
}
/* fix71: أدوات مشتركة لنماذج الأسرة */
const formEl = n => document.querySelector(`#form-fields [name=${n}]`);
const formLabel = n => formEl(n).closest('.fl');
const formShow = (n, on) => { formLabel(n).style.display = on ? '' : 'none'; };
const MSTATUS_OPTS = [['current', 'زواج قائم'], ['divorced', 'انتهى بالطلاق (يظهر للمالك فقط)']];
const husbandOpts = () => [['', 'اختر الزوج…'], ...S.members.filter(x => !isFemale(x) && canMember(x)).sort(byName).map(x => [x.id, x.full_name])];
const wifeOpts = keep => [['', 'اختر الزوجة…'], ...S.members.filter(x => isFemale(x) && (x.id === keep || !hasHusband(x))).sort(byName).map(x => [x.id, x.full_name])];
const addWifeRec = (husbandId, name, fam, memberId, pub, hid, status) => op('secure_save_wife', { p_husband_id: husbandId, p_full_name: name, p_family_name: fam, p_member_id: memberId, p_name_public: pub, p_name_hidden: hid, p_passcode: S.code, p_marriage_status: status },
  () => S.wives.push({ id: 'w' + Date.now(), husband_id: husbandId, full_name: name, family_name: fam, member_id: memberId, name_public: pub, name_hidden: hid, marriage_status: status }));
/* الزوج من خارج الأسرة: سطر في نبذتها يُبنى على أحدث نسخة من سجلها، ولا يمسّ ما فيها */
async function saveOutHusband(w, name) {
  const fresh = await freshMembers(), cur = fresh.get(w.id);
  if (!cur) throw new Error('هذا الفرد لم يعد موجوداً — حُذف من جهاز آخر');
  if (outHusband(cur)) throw new Error('لها زوج من خارج الأسرة مسجل — عدّله من «✏️ تعديل» ← النبذة');
  const story = memberFields(cur).biography_story || '';
  const over = { biography_story: (story ? story + '\n' : '') + OUT_HUSB + ' ' + name };
  await memberGuard([{ cur, over }]);
  await saveMemberData(w, over, fresh);
}
async function addToFamily(fid, d, st) {
  const fem = d.gender === 'female', fam = d.fam === '1', married = !fam || d.married === '1';
  if (!married) return saveMember(null, fid, d, st);
  const other = S.byId.get(fem ? d.hus : d.wif), name = d.full_name.trim();
  if (!other) throw new Error(fem ? 'اختر من القائمة: زوجة من؟' : 'اختر من القائمة: زوج من؟');
  if (!name) throw new Error('الاسم مطلوب');
  if (fam) {
    if (!fem && other.name_masked) throw new Error('اسمها محجوب عن حسابك — يسجّل هذا الزواج المالك');
    if (tooClose({ id: '_new', father_id: fid }, other)) throw new Error(TOO_CLOSE_MSG);
    await saveMember(null, fid, d, st); /* إعادة «حفظ» بعد انقطاع تحدّث السجل نفسه ولا تكرره */
    if (!st.linked) {
      try {
        if (fem) await addWifeRec(other.id, name, null, st.id, d.namepub === '1', d.namehid === '1', d.mstatus);
        else await addWifeRec(st.id, other.full_name, null, other.id, false, false, d.mstatus);
      } catch (e) { throw new Error(`أُضيف «${name}» ولم يُسجَّل الزواج (${e.message}) — اضغط «حفظ» مرة ثانية`); }
      st.linked = true;
    }
  } else if (fem) {
    if (name.length > 100) throw new Error('الاسم طويل جداً — أقصاه 100 حرف');
    await addWifeRec(other.id, name, null, null, d.namepub === '1', d.namehid === '1', d.mstatus);
  } else {
    if (!canMember(other)) throw new Error('هذه خارج صلاحية حسابك');
    if (hasHusband(other)) throw new Error('لها زوج مسجل — عدّله أو أنهِ الزواج أولاً');
    await saveOutHusband(other, name);
  }
  if (!CFG.DEMO) await refresh();
  toast('✅ تم الحفظ');
  if (!fam) profile(other.id); /* لا يظهر أثره في الشجرة، فيُعرض في بطاقة صاحبه */
}
function wifeForm(m, existing, back) { /* ann61: existing = تعديل زوجة موجودة (كان مستحيلًا مع وجود أبناء) */
  const women = S.members.filter(x => isFemale(x) && (x.id === existing?.member_id || !hasHusband(x))).sort(byName);
  const fields = [
    { k: 'mode', label: 'هل هي من العائلة؟', type: 'select', val: existing?.member_id ? 'link' : 'new', opts: [['new', 'لا — من خارج الأسرة (اسم نصي)'], ['link', 'نعم — من نساء الأسرة (ربط بسجلها)']] },
    existing ? { type: 'raw', html: `<p class="sub">زوجة: <b>${esc(m.full_name)}</b></p>` } /* الزوج لا يتغير بالتعديل */
      : { k: 'hus', label: 'زوجة من؟', type: 'select', val: m.id, opts: husbandOpts() },
    { k: 'member', label: 'اخترها من نساء الأسرة', type: 'select', val: existing?.member_id || '', opts: [['', '—'], ...women.map(w => [w.id, w.full_name])] },
    { k: 'name', label: 'اسم الزوجة', val: existing && !existing.member_id ? existing.full_name : '' },
    { k: 'namepub', label: 'إظهار اسمها رغم إخفاء أسماء النساء', type: 'select', val: existing?.name_public ? '1' : '0', opts: [['0', 'لا'], ['1', 'نعم']] },
    { k: 'namehid', label: 'إخفاء اسمها برغبتها', type: 'select', val: existing?.name_hidden ? '1' : '0', opts: [['0', 'لا'], ['1', 'نعم']] }];
  if (!existing) fields.push({ k: 'mstatus', label: 'حالة الزواج', type: 'select', val: 'current', opts: MSTATUS_OPTS });
  openForm(existing ? 'تعديل بيانات زوجة' : 'إضافة زوجة', fields, async d => {
    const husband = existing ? m : S.byId.get(d.hus);
    if (!husband) throw new Error('اختر من القائمة: زوجة من؟');
    const linked = d.mode === 'link' && d.member ? S.byId.get(d.member) : null;
    if (d.mode === 'link' && !linked) throw new Error('اختر الزوجة من قائمة نساء الأسرة');
    if (linked?.name_masked) throw new Error('اسمها محجوب عن حسابك — يسجّل هذا المالك');
    if (linked && linked.id !== existing?.member_id && tooClose(husband, linked)) throw new Error(TOO_CLOSE_MSG);
    const name = linked ? linked.full_name : d.name.trim();
    if (!name) throw new Error('الاسم مطلوب');
    if (existing?.name_masked && !linked && name === existing.full_name) throw new Error('اسمها محجوب عن حسابك وهذا الحفظ يستبدله — اكتب اسمها الصحيح أو اطلب التعديل من المالك'); /* fix26 */
    const fam = linked && linked.id !== existing?.member_id ? null : (existing?.family_name ?? null); /* ann96: حقل «اسم عائلتها» حُذف من النموذج — يُحفظ الاسم القديم إن وُجد؛ fix26: وللمرتبطة أيضاً، كان الحفظ بلا تغيير يمحوه */
    if (existing) {
      await op('secure_update_wife', { p_wife_id: existing.id, p_full_name: name, p_family_name: fam, p_member_id: linked?.id || null, p_name_public: d.namepub === '1', p_name_hidden: d.namehid === '1', p_passcode: S.code },
        () => Object.assign(existing, { full_name: name, family_name: fam, member_id: linked?.id || null, name_public: d.namepub === '1', name_hidden: d.namehid === '1' }));
    } else await addWifeRec(husband.id, name, fam, linked?.id || null, d.namepub === '1', d.namehid === '1', d.mstatus);
    if (!CFG.DEMO) await refresh(); profile(back || husband.id);
  }, 'حفظ', existing && { own: () => { profile(back || m.id); delWife(existing.id); } });
  /* ann96: حقل الربط يظهر فقط عند اختيار «من نساء الأسرة»؛ fix71: واسم النص فقط لمن هي من خارجها */
  const sync = () => { const link = formEl('mode').value === 'link'; formShow('member', link); formShow('name', !link); };
  formEl('mode').addEventListener('change', sync); sync();
}
/* fix71: «➕ زوج» من بطاقة ابنة الأسرة — من رجال الأسرة (من قائمة) أو من خارجها (اسمه في نبذتها) */
function husbandForm(w) {
  openForm('إضافة زوج', [
    { k: 'fam', label: 'هل هو من العائلة؟', type: 'select', val: '1', opts: [['1', 'نعم — من رجال الأسرة'], ['0', 'لا — من خارج الأسرة']] },
    { k: 'wif', label: 'زوج من؟', type: 'select', val: w.id, opts: wifeOpts(w.id) },
    { k: 'hus', label: 'الزوج (من رجال الأسرة)', type: 'select', val: '', opts: husbandOpts() },
    { k: 'name', label: 'اسم الزوج' },
    { k: 'mstatus', label: 'حالة الزواج', type: 'select', val: 'current', opts: MSTATUS_OPTS },
    { type: 'raw', html: '<p class="sub" id="hf-note">من خارج الأسرة لا يدخل الشجرة: يُحفظ اسمه في نبذتها ويظهر في صف «الزوج».</p>' }], async d => {
    const wife = S.byId.get(d.wif);
    if (!wife) throw new Error('اختر من القائمة: زوج من؟');
    if (d.fam === '1') {
      const h = S.byId.get(d.hus);
      if (!h) throw new Error('اختر الزوج من قائمة رجال الأسرة');
      if (wife.name_masked) throw new Error('اسمها محجوب عن حسابك — يسجّل هذا المالك');
      if (tooClose(h, wife)) throw new Error(TOO_CLOSE_MSG);
      if (d.mstatus !== 'divorced' && hasHusband(wife)) throw new Error('لها زوج مسجل — أنهِ الزواج أولاً');
      await addWifeRec(h.id, wife.full_name, null, wife.id, false, false, d.mstatus);
    } else {
      const name = (d.name || '').trim();
      if (!name) throw new Error('اكتب اسم الزوج');
      if (!canMember(wife)) throw new Error('هذه خارج صلاحية حسابك');
      if (hasHusband(wife)) throw new Error('لها زوج مسجل — عدّله أو أنهِ الزواج أولاً');
      await saveOutHusband(wife, name);
    }
    if (!CFG.DEMO) await refresh(); profile(wife.id);
  });
  const sync = () => { const fam = formEl('fam').value === '1'; formShow('hus', fam); formShow('mstatus', fam); formShow('name', !fam); $('#hf-note').style.display = fam ? 'none' : ''; };
  formEl('fam').addEventListener('change', sync); sync();
}
async function editWife(id, back) {
  const w = S.wives.find(x => x.id === id); if (!w) return;
  const m = S.byId.get(w.husband_id); if (!m) return;
  wifeForm(m, w, back);
}

/* لوحة ربط الزوجات ببنات الأسرة (أمر المالك 18 ديسمبر 2026): زوجة مسجلة
   باسمها دون member_id تُعرض مع مرشحات من عضوات الشجرة بمطابقة الاسم
   وسلسلة الأب، والربط باعتماد صريح فقط — لا ربط تلقائي أبداً. الحفظ عبر
   secure_update_wife نفسه مع حفظ الاسم والخصوصية وحالة الزواج كما هي. */
const _wlinkParts = name => stripKin(normAr(String(name || '').replace(/[.,،]/g, ' '))).split(' ').filter(Boolean);
const _wlinkExcluded = () => { try { return JSON.parse(localStorage.getItem('wlink-excluded') || '[]'); } catch (e) { return []; } };
function _wlinkCandidates(w) {
  const wp = _wlinkParts(w.full_name); if (!wp.length) return [];
  const ex = _wlinkExcluded();
  const linkedTo = new Map(S.wives.filter(x => x.member_id).map(x => [x.member_id, x]));
  const out = [];
  for (const m of S.members) {
    if (!isFemale(m) || m.name_masked) continue;
    if (ex.includes(w.id + '|' + m.id)) continue;
    const cp = _wlinkParts(cardLongName(m));
    if (!cp.length || cp[0] !== wp[0]) continue;
    let score = 1; const why = ['الاسم الأول مطابق'];
    if (wp[1] && cp[1] === wp[1]) { score += 2; why.push('الأب مطابق: ' + wp[1]); }
    if (wp[2] && cp[2] === wp[2]) { score += 2; why.push('الجد مطابق: ' + wp[2]); }
    if (wp.length > 1 && wp.every((x, i) => cp[i] === x)) { score += 2; why.push('سلسلة الاسم كاملة مطابقة'); }
    const other = linkedTo.get(m.id);
    out.push({ m, score, why: why.join(' · '), level: score >= 5 ? 'قوية' : score >= 3 ? 'متوسطة' : 'ضعيفة', other: other && other.id !== w.id ? other : null });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 5);
}
async function _wlinkSave(w, memberId) {
  if (w.name_masked) throw new Error('اسمها محجوب عن حسابك وهذا الحفظ يستبدله — اطلب الربط من المالك'); /* fix26 */
  await op('secure_update_wife', { p_wife_id: w.id, p_full_name: w.full_name, p_family_name: w.family_name ?? null, p_member_id: memberId, p_name_public: !!w.name_public, p_name_hidden: !!w.name_hidden, p_passcode: S.code },
    () => { w.member_id = memberId; });
  if (!CFG.DEMO) await refresh();
}
function openWifeLinkPanel() {
  if (!canTree()) { toast('ربط الزوجات للمالك والمحرر ومن له صلاحية تعديل الأعضاء فقط'); return; }
  const unlinked = S.wives.filter(w => !w.member_id);
  const linked = S.wives.filter(w => w.member_id);
  const cand = new Map(unlinked.map(w => [w.id, _wlinkCandidates(w)]));
  const strong = unlinked.filter(w => cand.get(w.id).some(c => c.level === 'قوية')).length;
  const kidsOf = w => allMembers().filter(x => x.wife_mother_id === w.id).map(k => esc(k.full_name)).join('، ');
  const candHtml = w => cand.get(w.id).map(c => `<div class="row" style="align-items:center;gap:6px;flex-wrap:wrap">
      <span>🔗 <b>${esc(cardLongName(c.m))}</b> — مطابقة ${c.level} (${esc(c.why)})${c.other ? ' · ⚠️ مرتبطة أصلاً بزوج آخر: ' + esc(S.byId.get(c.other.husband_id)?.full_name || '') : ''}</span>
      ${c.other ? '' : `<button type="button" class="x" data-wlink="${esc(w.id)}|${esc(c.m.id)}">اربط</button>`}
      <button type="button" class="ghost x" data-wlinkno="${esc(w.id)}|${esc(c.m.id)}">ليست هي</button></div>`).join('');
  showInfo(`<h2>🔗 ربط الزوجات ببنات الأسرة</h2>
    <p class="sub">زوجات غير مرتبطات: <b>${unlinked.length}</b> · منها بمطابقة قوية: <b>${strong}</b> · مرتبطات أصلاً: <b>${linked.length}</b>. لا ربط تلقائياً — كل ربط باعتمادك. الزوجة من خارج الأسرة بلا مطابقة تبقى كما هي.</p>
    ${unlinked.map(w => { const h = S.byId.get(w.husband_id); return `<div style="border:1px solid var(--line,#333);border-radius:10px;padding:10px;margin:8px 0">
      <b>${esc(w.full_name)}</b>${w.family_name ? ' (' + esc(w.family_name) + ')' : ''} — زوجة ${esc(h?.full_name || '؟')}${kidsOf(w) ? ' · أبناؤها: ' + kidsOf(w) : ''}
      ${candHtml(w) || '<p class="sub">لا مطابقة مرشحة من بنات الأسرة.</p>'}
      <div class="row" style="gap:6px;flex-wrap:wrap"><input type="search" data-wlinkq="${esc(w.id)}" placeholder="🔍 بحث يدوي عن عضوة للربط…" style="flex:1;min-width:180px"><span data-wlinkres="${esc(w.id)}"></span></div>
    </div>`; }).join('') || '<p class="sub">كل الزوجات مرتبطات.</p>'}
    ${linked.length ? `<h3>المرتبطات (${linked.length})</h3>` + linked.map(w => `<div class="row" style="align-items:center;gap:6px;flex-wrap:wrap"><span>${esc(w.full_name)} — زوجة ${esc(S.byId.get(w.husband_id)?.full_name || '؟')} · مرتبطة بـ<b>${esc(cardLongName(S.byId.get(w.member_id)) || w.full_name)}</b></span><button type="button" class="ghost x" data-wunlink="${esc(w.id)}">فك الربط</button></div>`).join('') : ''}`);
  const body = $('#profile-body');
  body.querySelectorAll('[data-wlink]').forEach(b => b.onclick = async () => {
    const [wid, mid] = b.dataset.wlink.split('|');
    const w = S.wives.find(x => x.id === wid), m = S.byId.get(mid); if (!w || !m) return;
    if (!await confirmDlg(`ربط الزوجة «${w.full_name}» بعضويتها «${cardLongName(m)}»؟ سيظهر في ملف زوجها أنها من الأسرة، وفي ملفها زوجها.`)) return;
    try { await _wlinkSave(w, mid); toast('تم الربط ✓'); openWifeLinkPanel(); } catch (e) { toast(e.message); }
  });
  body.querySelectorAll('[data-wlinkno]').forEach(b => b.onclick = () => {
    const ex = _wlinkExcluded(); ex.push(b.dataset.wlinkno);
    try { localStorage.setItem('wlink-excluded', JSON.stringify(ex)); } catch (e) {}
    openWifeLinkPanel();
  });
  body.querySelectorAll('[data-wunlink]').forEach(b => b.onclick = async () => {
    const w = S.wives.find(x => x.id === b.dataset.wunlink); if (!w) return;
    if (!await confirmDlg(`فك ربط «${w.full_name}» بعضويتها؟ تبقى زوجة مسجلة باسمها كما هي.`)) return;
    try { await _wlinkSave(w, null); toast('فُك الربط ✓'); openWifeLinkPanel(); } catch (e) { toast(e.message); }
  });
  body.querySelectorAll('[data-wlinkq]').forEach(inp => inp.oninput = () => {
    const wid = inp.dataset.wlinkq, res = body.querySelector(`[data-wlinkres="${wid}"]`);
    const q = stripKin(normAr(inp.value.trim())); if (!q) { res.innerHTML = ''; return; }
    const hits = S.members.filter(m => isFemale(m) && !m.name_masked && stripKin(normAr(cardLongName(m))).includes(q)).slice(0, 6);
    res.innerHTML = hits.map(m => `<button type="button" class="x" data-wlink="${esc(wid)}|${esc(m.id)}">اربط بـ${esc(cardLongName(m))}</button>`).join(' ') || '<span class="sub">لا نتائج</span>';
    res.querySelectorAll('[data-wlink]').forEach(b => b.onclick = async () => {
      const [w2, mid] = b.dataset.wlink.split('|');
      const w = S.wives.find(x => x.id === w2), m = S.byId.get(mid); if (!w || !m) return;
      if (!await confirmDlg(`ربط الزوجة «${w.full_name}» بعضويتها «${cardLongName(m)}»؟`)) return;
      try { await _wlinkSave(w, mid); toast('تم الربط ✓'); openWifeLinkPanel(); } catch (e) { toast(e.message); }
    });
  });
}
async function setWifeStatus(id, status) {
  const w = S.wives.find(x => x.id === id); if (!w) return;
  const msg = status === 'divorced' ? `إنهاء زواج «${w.full_name}» بالطلاق؟ ستصبح «زوجة سابقة»: تختفي عن جميع الزوار والمحررين ومسؤولي الفروع، وتبقى ظاهرة لك وحدك مع بقاء أبنائها مرتبطين بها.` : `إعادة «${w.full_name}» كزوجة حالية؟`;
  if (!await confirmDlg(msg)) return;
  try { await op('secure_set_wife_status', { p_wife_id: id, p_status: status, p_passcode: S.code }, () => { w.marriage_status = status; }); if (!CFG.DEMO) await refresh(); profile(w.husband_id); }
  catch (err) { toast(err.message); }
}
async function delWife(id) {
  const w = S.wives.find(x => x.id === id); if (!w) return;
  if (allMembers().some(m => m.wife_mother_id === id)) return toast('لا يمكن حذفها: لها أبناء مسجلون.');
  if (!await confirmDlg(`حذف الزوجة «${w.full_name}»؟`)) return;
  try { await op('secure_delete_wife', { wife_id: id, passcode: S.code }, () => { S.wives = S.wives.filter(x => x.id !== id); }); if (!CFG.DEMO) await refresh(); profile(w.husband_id); }
  catch (err) { toast(err.message); }
}
async function delMember(m) {
  if (kidsAll(m.id).length) return toast('لا يمكن حذف فرد له أبناء. احذف الأبناء أولاً.');
  if (!await confirmDlg(`حذف «${m.full_name}» نهائياً؟ لا يمكن التراجع، وخذ نسخة احتياطية قبل ذلك.`)) return;
  if (S.role !== 'owner') { /* fix25: طلب العضو وحده أولاً — لا تُحذف زوجاته ثم يرفض الخادم حذفه؛ ويعمل تلقائياً إن سمح به الخادم لاحقاً */
    try { await op('secure_delete_member', { member_id: m.id, passcode: S.code }, () => dropMember(m.id)); $('#profile').close(); if (!CFG.DEMO) await refresh(); toast('🗑 حُذف'); }
    catch (err) { toast(replyIs(err, 'forbidden', /صلاحية/) ? '🔒 لم يُحذف: الخادم يقبل حذف الأعضاء من المالك وحده — اطلبه من المالك' : err.message); }
    return;
  }
  const del = () => op('secure_delete_member', { member_id: m.id, passcode: S.code }, () => { dropMember(m.id); S.wives = S.wives.filter(w => w.husband_id !== m.id); });
  let gone = 0;
  try {
    /* fix26: يُطلب حذف الفرد أولاً، ولا تُحذف زوجاته إلا إن كان ارتباطهن هو المانع — كان انقطاعٌ أو رمز منتهٍ يحذف زوجاته ويبقيه */
    try { await del(); }
    catch (e) {
      if (!replyIs(e, 'linked', /مرتبط/)) throw e;
      for (const w of S.wives.filter(x => x.husband_id === m.id)) { await op('secure_delete_wife', { wife_id: w.id, passcode: S.code }, () => {}); gone++; }
      await del();
    }
    $('#profile').close(); if (!CFG.DEMO) await refresh();
  } catch (err) { toast(gone ? `⚠️ حُذف سجل الزواج (${gone}) وبقي الفرد: ${err.message} — أعد الحذف` : err.message); if (gone) refresh().catch(e => console.warn('[almatarid]', e)); }
}
$('#profile-body').addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-wd],[data-ws],[data-we]'); if (!b) return;
  const m = S.byId.get($('#profile-body').dataset.id);
  if (b.dataset.we) return editWife(b.dataset.we, m.id);
  if (b.dataset.ws) return setWifeStatus(b.dataset.ws, b.dataset.wst);
  if (b.dataset.wd) return delWife(b.dataset.wd);
  ({ edit: () => { $('#profile').close(); memberForm(m); }, child: () => { $('#profile').close(); memberForm(null, m.id); },
     wife: () => { $('#profile').close(); wifeForm(m); }, husband: () => { $('#profile').close(); husbandForm(m); }, branch: () => { $('#profile').close(); branchForm(m.id); }, del: () => S.role === 'owner' ? verifyOwner2FA(() => delMember(m)) : delMember(m), /* fix25: 2FA للمالك؛ صاحب الصلاحية كان يقف عنده بلا نتيجة */
     photo: () => { const f = $('#photo-file'); f.dataset.mid = m.id; f.click(); },
     lcard: () => { openLineageCard(m.id); },
     'qr-card': () => { openQrShareModal(m.id); },
     'women-code': () => issueWomenCode(m),
     'life-story': () => { openLifeStoryModal(m.id); },
     descendants: () => { $('#profile').close(); setDescendantsFilter(m.id); },
     ancestors: () => { $('#profile').close(); setAncestorsFilter(m.id); },
     reorder: () => { $('#profile').close(); openSiblingReorderModal(m.id); },
     'open-album': () => { openMemberPhotoAlbum(m.id); },
     'set-me': () => { localStorage.setItem('almatarid_me_id', m.id); profile(m.id); toast(`📍 تم تحديدك كـ «${m.full_name}»!`); },
     'unset-me': () => { localStorage.removeItem('almatarid_me_id'); profile(m.id); toast('تم إلغاء التعيين.'); } })[b.dataset.act]?.();
});
/* fix46: اللقطات كلها داخل القاعدة نفسها — يُذكَّر المالك (مرة في الجلسة) إن مضى أسبوع بلا ملف خارجها من هذا الجهاز (fix83: كان شهراً) */
function exportNudge() {
  try {
    if (!CFG.DEMO && isStaff() && localStorage.getItem('almatarid_backups_list') && !sessionStorage.getItem('almatarid_export_nudged')) {
      sessionStorage.setItem('almatarid_export_nudged', '1');
      setTimeout(() => toast('⚠️ على هذا الجهاز نسخ قديمة مكشوفة من الشجرة — الأقسام ← «نسخة خارج القاعدة» لتنزيلها أو حذفها'), 6000); return;
    }
    if (CFG.DEMO || S.role !== 'owner' || sessionStorage.getItem('almatarid_export_nudged') || Date.now() - (+localStorage.getItem('almatarid_export_at') || 0) < 7 * 864e5) return;
    sessionStorage.setItem('almatarid_export_nudged', '1');
    setTimeout(() => toast('💾 مضى أسبوع بلا نسخة خارج القاعدة من هذا الجهاز — الأقسام ← «نسخة خارج القاعدة»'), 6000);
  } catch (e) { /* تجاهل */ }
}
const saveBlob = (blob, name) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
/* fix44/fix69: المجلس وردود الحضور والأقسام والصور. fix83: والاقتراحات والمستخدمون والإعلانات والإعدادات والقصص الصوتية (لا تشملها لقطات القاعدة). الصندوق موقوف فلا يدخله */
async function collectBackup(say) {
  const out = { exported_at: new Date().toISOString(), members: allMembers().map(m => ({ ...m, ..._lpKept.get(m) })), wives: S.wives, events: S.events, branches: S.branches || [] }, missing = [];
  if (CFG.DEMO) return { out, missing };
  const get = async (name, key, fn) => { say(name); try { const v = await fn(); if (v == null) throw new Error('empty'); out[key] = v; } catch (e) { console.warn('[almatarid]', key, e); missing.push(name); } };
  const okItems = (r, k = 'items') => (r && r.success !== false && r.ok !== false ? r[k] ?? null : null);
  await get('المجلس', 'council', async () => okItems(await rpc('get_council_state', { p_passcode: S.code }), 'state'));
  await get('ردود الحضور والأقسام', 'sections', async () => { const r = await familyFetch(null), s = okItems(r, 'state'); return s && Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('fund'))); });
  await get('صور الأفراد', 'member_photos', async () => okItems(await rpc('get_photos', { p_code: S.code, p_ids: allMembers().map(m => m.id) }, 60000)));
  await get('صور المناسبات', 'event_media', async () => {
    const all = [];
    for (const ev of S.events) { const r = await rpc('get_event_media', { p_code: S.code, p_event_id: ev.id }, 60000); if (!r || !r.ok) throw new Error('event media refused'); /* أول رفض يوقف الحلقة */ all.push(...(r.items || []).map(x => ({ event_id: ev.id, ...x }))); }
    return all;
  });
  await get('القصص الصوتية', 'audio_stories', async () => {
    const L = okItems(await rpc('get_audio_stories', { p_code: S.code })); if (!L) return null;
    const all = []; for (const s of L) all.push({ ...s, audio: s.has_audio ? okItems(await rpc('get_audio_story', { p_code: S.code, p_id: s.id }, 60000), 'audio') : null }); return all;
  });
  await get('الإعلانات', 'announcements', async () => okItems(await rpc('get_announcements', { p_code: S.code })));
  await get('حضور المناسبات', 'event_attendees', async () => okItems(await rpc('get_event_attendees', { p_code: S.code, p_event_id: null })));
  await get('أسماء من في الصور', 'photo_tags', async () => okItems(await rpc('get_photo_tags', { p_code: S.code, p_event_id: null })));
  await get('إعدادات الأقسام', 'feature_flags', async () => { const r = await rpc('get_feature_flags', {}); return r && r.success ? { visible: r.visible, pinned: r.pinned } : null; });
  if (S.role === 'owner' && S.caps && S.caps.export) await get('نسخة القاعدة للاستعادة', 'database', async () => { const r = await rpc('secure_export_data', { p_passcode: S.code, p_2fa_token: _owner2faToken }, 90000); return r && r.success ? r.data : null; });
  if (out.database && (out.database.member_photos || []).length >= (out.member_photos || []).length) delete out.member_photos; /* الصور فيها أصلاً، فلا تُكتب مرتين */
  if (S.role === 'owner') {
    await get('الاقتراحات', 'suggestions', async () => okItems(await rpc('list_suggestions', { p_passcode: S.code })));
    await get('المستخدمون (بلا رموزهم)', 'app_users', async () => okItems(await rpc('secure_list_app_users', { p_passcode: S.code })));
    await get('سجل التغييرات', 'change_log', async () => okItems(await rpc('list_changes', { p_passcode: S.code, p_limit: 500 }, 60000)));
  }
  return { out, missing };
}
/* الملف المشفّر: سطر أول يصف التشفير، ثم البيانات (gzip ثم AES-GCM بمفتاح من كلمة السر). بلا كلمة السر لا يُفتح، ولا يحفظها الموقع */
const BK_ITER = 600000;
const bkKey = async (pw, salt, it, use) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
const bkZip = async (u8, kind) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(kind === 'c' ? new CompressionStream('gzip') : new DecompressionStream('gzip'))).arrayBuffer());
async function encryptBackup(obj, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); let raw = new TextEncoder().encode(JSON.stringify(obj)), z = 0;
  if (typeof CompressionStream !== 'undefined') { raw = await bkZip(raw, 'c'); z = 1; }
  const head = { almatarid: 'backup-1', kdf: 'PBKDF2-SHA256', it: BK_ITER, cipher: 'AES-256-GCM', z, salt: _b64(salt), iv: _b64(iv), at: new Date().toISOString() };
  return new Blob([JSON.stringify(head) + '\n', await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await bkKey(pw, salt, BK_ITER, 'encrypt'), raw)], { type: 'application/octet-stream' });
}
async function decryptBackup(buf, pw) {
  const u = new Uint8Array(buf), nl = u.subarray(0, 2000).indexOf(10); let h = null;
  try { h = JSON.parse(new TextDecoder().decode(u.subarray(0, nl < 0 ? 0 : nl))); } catch (e) { /* ليس ملفاً مشفّراً */ }
  if (!h || h.almatarid !== 'backup-1') { let o = null; try { o = JSON.parse(new TextDecoder().decode(u)); } catch (e) { /* يُبلَّغ أدناه */ } if (o && Array.isArray(o.members)) return o; throw new Error('هذا الملف ليس نسخة احتياطية من الموقع'); }
  let raw; try { raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _unb64(h.iv) }, await bkKey(pw, _unb64(h.salt), h.it, 'decrypt'), u.subarray(nl + 1))); } catch (e) { throw new Error('كلمة السر غير صحيحة، أو الملف تالف'); }
  return JSON.parse(new TextDecoder().decode(h.z ? await bkZip(raw, 'd') : raw));
}
function openExternalBackup(verified) {
  /* الجولة 13 (ب): للمالك ومن له صلاحية التصدير */
  const may = S.role === 'owner' || hasPerm('backup.export'), old = hasOldCopies() ? oldLocalBackups() : [];
  /* fix84: نسخة القاعدة الكاملة التي تصلح للاستعادة يلزمها رمز التحقق */
  if (!verified && !CFG.DEMO && S.role === 'owner' && S.caps && S.caps.export && !_owner2faTokenFresh()) return verifyOwner2FA(() => openExternalBackup(true));
  $('.more').open = false;
  if (!may && !old.length) { toast('تصدير النسخة الاحتياطية متاح للمالك ومن له صلاحية التصدير فقط'); return; }
  const last = +localStorage.getItem('almatarid_export_at') || 0;
  const oldBox = !old.length ? '' : `<div class="backup-item" style="border-color:var(--gold);flex-wrap:wrap"><div style="flex:1 1 100%"><b>⚠️ نسخ قديمة مكشوفة على هذا الجهاز (${old.length})</b><div class="backup-meta">كتبها الموقع سابقاً نصاً مقروءاً، وتبقى بعد الخروج. لم يعد يكتب مثلها. نزّل ما تريده ثم احذفها من الجهاز؛ حذفها لا يمس القاعدة.</div></div>
    ${old.map((bk, i) => `<button type="button" class="ghost" data-dl-bk="${i}">📥 ${esc(logWhen(bk.date))}</button>`).join('')}<button type="button" id="btn-old-del" class="ghost" style="color:#fca5a5">🗑️ حذفها من هذا الجهاز</button></div>`;
  showInfo(`<h2>🔐 نسخة خارج القاعدة</h2>${oldBox}${!may ? '' : `
    <p class="sub">ملف واحد فيه الأفراد والزوجات والمناسبات والصور والمجلس والأقسام والاقتراحات والإعدادات. احفظه على قرص أو سحابة غير حساب القاعدة. ${last ? 'آخر نسخة من هذا الجهاز: ' + esc(dayBoth(last)) + '.' : ''}</p>
    <label class="fl">كلمة سر الملف (10 أحرف فأكثر)<input id="bx-p1" type="password" autocomplete="new-password"></label>
    <label class="fl">أعد كتابتها<input id="bx-p2" type="password" autocomplete="new-password"></label>
    <p class="sub">⚠️ بلا كلمة السر لا يُفتح الملف أبداً، والموقع لا يحفظها. اكتبها في مكان آمن.</p>
    <div class="row"><button type="button" id="bx-go">🔐 نزّل نسخة مشفّرة</button><button type="button" id="bx-plain" class="ghost">ملف مفتوح بلا تشفير</button></div>
    <p id="bx-msg" role="status" class="sub"></p>
    <h3>🔍 فحص نسخة محفوظة</h3>
    <p class="sub">افتح ملفاً سابقاً بكلمة سره لتتأكد أنه سليم. الفحص داخل جهازك ولا يغيّر شيئاً في الشجرة. أما الاستعادة من هذا الملف فيعملها من يدير القاعدة، لا الموقع.</p>
    <label class="fl">الملف<input id="bx-file" type="file"></label>
    <label class="fl">كلمة سر الملف<input id="bx-pf" type="password" autocomplete="off"></label>
    <div class="row"><button type="button" id="bx-check" class="ghost">🔍 افحص</button></div>
    <div id="bx-out" role="status"></div>`}`);
  document.querySelectorAll('[data-dl-bk]').forEach(x => x.onclick = () => { const bk = old[+x.dataset.dlBk]; saveBlob(new Blob([JSON.stringify(bk.data, null, 2)], { type: 'application/json' }), `almatarid-backup-${String(bk.date).slice(0, 10)}.json`); });
  const del = $('#btn-old-del'); if (del) del.onclick = async () => { if (!await confirmDlg(`حذف ${old.length} من النسخ القديمة من هذا الجهاز فقط؟\nالقاعدة ولقطاتها لا تتغير.`)) return; localStorage.removeItem('almatarid_backups_list'); applyFeatureVisibility(); toast('✅ حُذفت من هذا الجهاز'); if (may) openExternalBackup(); else $('#profile').close(); };
  if (!may) return;
  pwEyes($('#profile-body'));
  const msg = s => { const m = $('#bx-msg'); if (m) m.textContent = s; }, day = isoToday();
  const run = async enc => {
    const p1 = $('#bx-p1').value;
    if (enc && p1.length < 10) { msg('كلمة السر أقصر من 10 أحرف.'); $('#bx-p1').focus(); return; }
    if (enc && p1 !== $('#bx-p2').value) { msg('الكلمتان غير متطابقتين.'); $('#bx-p2').focus(); return; }
    if (!enc && !await confirmDlg('الملف المفتوح يقرؤه كل من يصل إليه، وفيه أسماء العائلة وجوالاتها.\nهل تنزّله بلا تشفير؟')) return;
    const bs = [$('#bx-go'), $('#bx-plain')]; bs.forEach(b => { b.disabled = true; });
    try {
      const { out, missing } = await collectBackup(n => msg(`⏳ أجمع: ${n}…`)); msg('⏳ أجهّز الملف…');
      const blob = enc ? await encryptBackup(out, p1) : new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
      if (enc) { const back = await decryptBackup(await blob.arrayBuffer(), p1); if (back.members.length !== out.members.length) throw new Error('فشل فحص الملف بعد تشفيره'); } /* يُفتح ويُقارن قبل تنزيله */
      saveBlob(blob, `almatarid-backup-${day}.${enc ? 'enc' : 'json'}`);
      if (!missing.length) try { localStorage.setItem('almatarid_export_at', Date.now()); } catch (e) { /* تجاهل */ }
      msg(missing.length ? `⚠️ نُزّل الملف ناقصاً: تعذر جلب ${missing.join('، ')}. أعد المحاولة.` : `✅ نُزّلت النسخة${enc ? ' وفُحص أنها تُفتح بكلمة سرك' : ''}: ${out.members.length} ${fardW(out.members.length)}، والصور ${(out.member_photos || []).length + (out.event_media || []).filter(x => x.kind === 'photo').length}.`);
    } catch (e) { console.warn('[almatarid]', e); msg('⚠️ لم تكتمل النسخة: ' + e.message); }
    finally { bs.forEach(b => { b.disabled = false; }); }
  };
  $('#bx-go').onclick = () => run(true); $('#bx-plain').onclick = () => run(false);
  $('#bx-check').onclick = async () => {
    const f = $('#bx-file').files[0], box = $('#bx-out'); if (!f) { box.textContent = 'اختر الملف أولاً.'; return; }
    box.textContent = '⏳ أفتح الملف…';
    try {
      const o = await decryptBackup(await f.arrayBuffer(), $('#bx-pf').value), n = x => Array.isArray(x) ? x.length : 0;
      box.innerHTML = `<div class="backup-item"><div><b>✅ الملف سليم</b><div class="backup-meta">تاريخه: ${esc(o.exported_at ? dayBoth(o.exported_at) : 'غير مكتوب')}<br>الأفراد ${n(o.members)} · الزوجات ${n(o.wives)} · المناسبات ${n(o.events)} · صور الأفراد ${n(o.member_photos || (o.database && o.database.member_photos))} · ملفات المناسبات ${n(o.event_media)}${o.database ? '<br>✅ فيه نسخة القاعدة الكاملة للاستعادة' : ''}</div></div></div>`;
    } catch (e) { box.textContent = '⚠️ ' + e.message; }
  };
}
$('#m-export').onclick = () => openExternalBackup();
/* ---------- المصادقة الثنائية لحساب المالك (2FA) — خادمية ---------- */
/* الهجرة الخادمية (A-01): التحقق في الخادم حصراً عبر secure_verify_owner_2fa الذي
   يصدر رمزاً قصير الأجل (15 دقيقة)؛ الكتابة في أي متغير من الكونسول لا تفتح شيئاً —
   الرمز لا يصدره إلا الخادم، والدوال الحساسة تتحقق منه داخل الخادم نفسه.
   _owner2faToken مجرد حامل لرمز صادر من الخادم (تزويره لا يفيد: الخادم يرفضه).
   قبل تشغيل 03_security_hardening.sql يتحقق العميل من صفة المالك خادمياً عبر get_bundle. */
async function verifyOwner2FA(onSuccess) {
  if (CFG.DEMO) { onSuccess(); return; } /* التجربة: بيانات وهمية أصلاً */
  if (_owner2faTokenFresh()) { onSuccess(); return; } /* رمز سارٍ من تحقق سابق في الجلسة */
  if (_owner2faToken) { /* الجولة 12: الرمز منتهٍ (15 دقيقة) — أبطله وأعد طلب التحقق بدل الفشل بصمت */
    _owner2faToken = null; _owner2faTokenAt = null;
    toast('⏱️ انتهت صلاحية رمز التحقق (15 دقيقة) — أدخل الرمز من جديد');
  }

  let r;
  try {
    r = await rpc('secure_verify_owner_2fa', { p_passcode: S.code, p_pin: null });
  } catch (e) {
    /* الدالة غير موجودة: ملف 03_security_hardening.sql لم يُشغَّل بعد — تحقق من صفة المالك خادمياً */
    if (_fnMissing(e) && !_2faSrvKnown()) return verifyOwner2FAFallback(onSuccess);
    toast('تعذر التحقق من الخادم — لم يُفتح شيء، حاول مرة أخرى');
    return;
  }

  if (r && (r.success || r.ok)) {
    _owner2faServerReady = true; _2faSrvMark();
    _owner2faPinSet = !!r.pin_set;
    if (!r.pin_set) { onSuccess(); toast('⚠️ فعّل رمز التحقق 2FA من الإعدادات لحماية حساب المالك'); return; }
    if (r.token) { _owner2faToken = r.token; _owner2faTokenAt = Date.now(); onSuccess(); return; }
  }
  if (r && r.pin_set) { show2faPrompt(onSuccess); return; } /* رمز 2FA معيّن — اعرض نافذة إدخال الرمز */
  toast((r && r.message) || 'تعذر التحقق');
}

/* احتياطي ما قبل الهجرة: إثبات صفة المالك يكون باستدعاء خادمي (get_bundle) لا بعلامة محلية */
async function verifyOwner2FAFallback(onSuccess) {
  try {
    const b = await rpc('get_bundle', { p_code: S.code });
    if (b && b.ok && b.role === 'owner') {
      onSuccess();
      toast('⚠️ حماية 2FA الخادمية غير مفعّلة بعد — شغّل ملف 03_security_hardening.sql ثم عيّن رمز تحقق من الإعدادات');
      return;
    }
  } catch (e) { console.warn('[almatarid]', e);}
  toast('تعذر التحقق — تأكد من الاتصال وحاول مجدداً');
}

function show2faPrompt(onSuccess) {
  const html = `
    <div style="display:flex;flex-direction:column;gap:12px;padding:4px 0;text-align:center">
      <div style="font-size:2rem">🔐</div>
      <h2 style="color:var(--gold);margin:0;font-size:1.25rem">المصادقة الثنائية لحساب المالك (2FA)</h2>
      <p style="font-size:.875rem;color:#cbd5e1;margin:0;line-height:1.6">
        هذا القسم يحتوي على إعدادات حساسة لحماية الشجرة. يرجى إدخال رمز التحقق الإضافي للمالك.
      </p>

      <div style="max-width:260px;margin:8px auto;width:100%">
        <input type="password" id="owner-2fa-input" placeholder="أدخل رمز 2FA الإضافي" maxlength="8" style="width:100%;font-size:1.2rem;text-align:center;letter-spacing:4px;padding:10px;border-radius:8px;border:2px solid var(--gold);background:var(--bg);color:#fff">
        <p id="owner-2fa-err" style="color:#f87171;font-size:.875rem;margin:6px 0" hidden></p>
      </div>

      <div style="display:flex;gap:8px;margin-top:6px">
        <button type="button" id="btn-owner-2fa-verify" style="flex:1;background:var(--gold);color:#1c1204;font-weight:800;border:none;border-radius:8px;padding:10px;font-size:.9rem;cursor:pointer">
          ✓ تحقق ومتابعة
        </button>
        <button type="button" class="btn ghost" id="btn-owner-2fa-cancel" style="padding:10px 16px">
          إلغاء
        </button>
      </div>
    </div>
  `;

  showInfo(html); pwEyes($('#profile-body'));

  const inp = $('#owner-2fa-input');
  const verifyBtn = $('#btn-owner-2fa-verify');
  const cancelBtn = $('#btn-owner-2fa-cancel');
  const errEl = $('#owner-2fa-err');

  if (inp) inp.focus();

  let busy = false; /* fix26: Enter مرتين كان ينفّذ الإجراء المحمي مرتين */
  const doCheck = async () => {
    const val = (inp.value || '').trim();
    if (busy) return;
    if (!val) { errEl.textContent = 'أدخل رمز التحقق.'; errEl.hidden = false; return; }
    let r; busy = true;
    try { r = await rpc('secure_verify_owner_2fa', { p_passcode: S.code, p_pin: val }); }
    catch (e) { errEl.textContent = 'تعذر الاتصال بالخادم، حاول مجدداً.'; errEl.hidden = false; return; }
    finally { busy = false; }
    if (!inp.isConnected || !$('#profile').open) return; /* ألغى أثناء التحقق */
    if (r && (r.success || r.ok) && r.token) {
      _owner2faToken = r.token; _owner2faTokenAt = Date.now();
      _owner2faServerReady = true; _2faSrvMark();
      _owner2faPinSet = true;
      $('#profile').close();
      toast('✓ تم التحقق بنجاح من المصادقة الثنائية 2FA');
      onSuccess();
    } else {
      errEl.textContent = (r && r.message) || 'رمز التحقق غير صحيح، يرجى المحاولة مرة أخرى.';
      errEl.hidden = false;
      inp.select();
    }
  };

  if (verifyBtn) verifyBtn.onclick = doCheck;
  if (inp) inp.onkeydown = e => { if (e.key === 'Enter') doCheck(); };
  if (cancelBtn) cancelBtn.onclick = () => $('#profile').close();
}

const _mUsersBtn = $('#m-users'); if (_mUsersBtn) _mUsersBtn.onclick = () => { $('.more').open = false; verifyOwner2FA(() => openUsersPanel()); };
const _mWlinkBtn = $('#m-wlink'); if (_mWlinkBtn) _mWlinkBtn.onclick = () => { $('.more').open = false; openWifeLinkPanel(); };
$('#m-settings').onclick = () => {
  $('.more').open = false;
  /* الجولة 13 (ج): فحص الدور قبل بروب التحقق الثنائي — كان نقر دور الأسرة يطلق البروب ثم يرفض برسالة مضللة «تعذّر الاتصال بالخادم» */
  if (S.role !== 'owner') { toast('هذه الصفحة للمالك فقط'); return; }
  verifyOwner2FA(async () => {
    const hasPin = _owner2faPinSet;
    const sec = await (async () => {
      if (CFG.DEMO) { try { return JSON.parse(localStorage.getItem('almatarid_family_secretary') || 'null') || {}; } catch (e) { return {}; } }
      try { return await fetchSecretary(); }
      catch (e) { console.warn('[almatarid]', e); try { return JSON.parse(localStorage.getItem('almatarid_family_secretary') || 'null') || {}; } catch (e2) { return {}; } }
    })();
    /* 19 ديسمبر 2026 بأمر المالك: اسم أمين الأسرة لا يُكتب أبداً — يُختار من أعضاء الشجرة فقط */
    const secMembers = S.members.filter(m => m.is_alive !== false && !m.name_masked).sort(byName);
    const secParts = _officeNameParts(sec.name || '');
    const secCur = secParts.length ? secMembers.find(m => { const p = _officeNameParts(cardLongName(m)); return secParts.every((w, i) => p[i] === w); }) : null;
    openForm('إعدادات الوصول وحساب المالك (2FA)', [
      { k: 'women', label: 'أسماء النساء لبقية الزوار (المالك والمحرر ومسؤول الفرع داخل فرعه يرونها دائماً)', val: S.womenVisible ? '1' : '0', type: 'select', opts: [['1', 'ظاهرة'], ['0', 'مخفية — تظهر «ابنة/زوجة فلان»']] },
      { k: 'pin2fa', label: hasPin ? 'رمز المصادقة الثنائية 2FA الجديد (6-8 أرقام، فارغ = بلا تغيير)' : 'رمز المصادقة الثنائية 2FA الجديد (6-8 أرقام — لم يُعيَّن بعد، أدخله لتفعيله؛ مطلوب لحفظ الإعدادات الحساسة)', val: '', type: 'password' },
      { k: 'fam', label: 'رمز عائلة جديد (فارغ = بلا تغيير، 8 خانات فأكثر غير متسلسلة)', type: 'password' },
      { k: 'ed', label: 'رمز محرر جديد (فارغ = بلا تغيير، 8 خانات فأكثر غير متسلسلة)', type: 'password' },
      { k: 'secMember', label: 'أمين الأسرة — اختره من أعضاء الشجرة (يستقبل آراء «أخرى» في التصويت على واتساب)', val: secCur ? secCur.id : (sec.name ? '__keep' : ''), type: 'select', opts: [['', '— بلا تعيين —'], ...(sec.name && !secCur ? [['__keep', sec.name + ' (المعيّن حالياً)']] : []), ...secMembers.map(m => [m.id, cardLongName(m)])] },
      { k: 'secPhone', label: 'أمين الأسرة — الجوال (05xxxxxxxx أو 9665xxxxxxxx، فارغ = بلا تعيين)', val: sec.phone || '' }], async d => {
      /* fix26: الخطأ كان يغلق النموذج كأنه حُفظ، وجوال الأمين يُفحص بعد حفظ نصف الإعدادات، والمسافة حول الرمز تُحفظ معه فلا يُقبل عند الدخول */
      d.fam = d.fam.trim(); d.ed = d.ed.trim(); d.pin2fa = d.pin2fa.trim();
      const ph = (d.secPhone || '').replace(/\D/g, '');
      if (ph && !/^9665\d{8}$/.test(ph.startsWith('0') ? '966' + ph.slice(1) : ph)) throw new Error('جوال أمين الأسرة: 05xxxxxxxx أو 9665xxxxxxxx.');
      if (d.fam) {
        const nf = d.fam.trim();
        if (nf.length < 8) throw new Error('رمز العائلة يجب ألا يقل عن 8 خانات.');
        if (/^(.)\1+$/.test(nf) || '12345678 87654321 01234567'.includes(nf)) throw new Error('رمز العائلة ضعيف جداً، يرجى اختيار رمز غير متكرر وغير متسلسل.');
      }
      if (d.ed) {
        const ne = d.ed.trim();
        if (ne.length < 8) throw new Error('رمز المحرر يجب ألا يقل عن 8 خانات.');
        if (/^(.)\1+$/.test(ne) || '12345678 87654321 01234567'.includes(ne)) throw new Error('رمز المحرر ضعيف جداً، يرجى اختيار رمز غير متكرر وغير متسلسل.');
      }
      if (d.pin2fa) {
        const np = d.pin2fa.trim();
        if (!/^\d{6,8}$/.test(np)) throw new Error('رمز 2FA يجب أن يكون 6-8 أرقام.');
      }
      /* الجولة 11 (م-1): إن لم يكن رمز 2FA معيّناً بعد، يُحفظ الرمز الجديد أولاً
         ثم يُستخرج رمز تحقق — لأن الإعدادات الحساسة بعده ترفض بلا رمز معيّن (ملف 07). */
      if (!_owner2faPinSet && d.pin2fa) {
        const np = d.pin2fa.trim();
        try {
          await op('secure_set_owner_2fa_pin', { p_passcode: S.code, p_new_pin: np }, () => {});
          const vr = await rpc('secure_verify_owner_2fa', { p_passcode: S.code, p_pin: np });
          if (vr && vr.token) { _owner2faToken = vr.token; _owner2faTokenAt = Date.now(); _owner2faServerReady = true; _2faSrvMark(); }
          _owner2faPinSet = true;
          d.pin2fa = ''; /* حُفظ أعلاه — لا يُعاد حفظه في كتلة 2FA الأخيرة */
        } catch (e) {
          if (_fnMissing(e)) { toast('رمز 2FA لم يُحفظ: ملف الحماية الخادمية (03_security_hardening.sql) لم يُشغَّل بعد — شغّله في سوبابيس أولاً ثم أعد تعيين الرمز.'); d.pin2fa = ''; /* تابع حفظ باقي الإعدادات بالنسخ القديمة */ }
          else throw new Error(e.message || 'تعذر حفظ رمز 2FA');
        }
      }
      await op('secure_set_access_mode', { p_mode: 'family_code', p_passcode: S.code }, () => {}); /* لا وضع مفتوح — أمر المالك */
      await op('secure_set_women_names_visible', { p_visible: d.women === '1', p_passcode: S.code }, () => { S.womenPublic = S.womenVisible = d.women === '1'; });
      if (d.fam) await op('secure_set_family_code', { p_new_code: d.fam, p_passcode: S.code }, () => {});
      if (d.ed) await op('secure_set_editor_code', { p_new_code: d.ed, p_passcode: S.code }, () => {});
      /* الجولة 10 — البند 11: أمين الأسرة — يحفظ الاسم والجوال خادمياً (06)؛
         عند غياب الدالة (لم يُشغَّل 06 بعد) يُحفظ محلياً كاحتياط ويُعلَّم المالك. */
      {
        const secM = d.secMember && d.secMember !== '__keep' ? S.byId.get(d.secMember) : null;
        const secName = secM ? cardLongName(secM) : (d.secMember === '__keep' ? (sec.name || '') : '');
        try {
          await op('secure_set_family_secretary', { p_passcode: S.code, p_name: secName, p_phone: ph }, () => {
            localStorage.setItem('almatarid_family_secretary', JSON.stringify({ name: secName, phone: ph }));
          });
        } catch (e) {
          if (_fnMissing(e)) { toast('تم حفظ باقي الإعدادات، لكن أمين الأسرة لم يُحفظ خادمياً: ملف (06_family_secretary.sql) لم يُشغَّل بعد — شغّله في سوبابيس أولاً ثم أعد تعيينه.'); return; }
          throw new Error(e.message || 'تعذر حفظ أمين الأسرة');
        }
      }
      /* A-01: حفظ رمز 2FA خادمياً أخيراً — تغييره يبطل كل الرموز السابقة،
         فيلزم أن تسبقه بقية الحفظات وهي تحمل الرمز الحالي */
      if (d.pin2fa) {
        try {
          await op('secure_set_owner_2fa_pin', { p_passcode: S.code, p_new_pin: d.pin2fa.trim() }, () => {});
          _owner2faPinSet = true;
          _owner2faToken = null; _owner2faTokenAt = null; /* تغيير الرمز يبطل كل الرموز السابقة */
        } catch (e) {
          if (_fnMissing(e)) return toast('تم حفظ باقي الإعدادات، لكن رمز 2FA لم يُحفظ: ملف الحماية الخادمية (03_security_hardening.sql) لم يُشغَّل بعد — شغّله في سوبابيس أولاً ثم أعد تعيين الرمز.');
          throw new Error('حُفظت بقية الإعدادات، وتعذر حفظ رمز 2FA: ' + (e.message || ''));
        }
      }
      toast('تم الحفظ وتحديث إعدادات المصادقة الثنائية بنجاح');
    });
    /* اختيار الأمين من القائمة يعبئ جواله من بياناته إن وجد، ويبقى قابلاً للتعديل */
    const secSel = document.querySelector('#form-fields [name=secMember]'), secPh = document.querySelector('#form-fields [name=secPhone]');
    if (secSel && secPh) secSel.addEventListener('change', () => { const m = S.byId.get(secSel.value); if (m && m.phone) secPh.value = m.phone; });
  });
};

/* ---------- المناسبات والاقتراحات ---------- */
const pad = n => String(n).padStart(2, '0');
/* تقويم أم القرى: تحويلات هجري ⇄ ميلادي عبر Intl المدمج (بلا مكتبات) */
const HJ_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الثانية', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
/* fix26: تاريخ بلا وقت يُقرأ بتوقيت UTC — كان بتوقيت الجهاز، فمن يفتح من أمريكا يرى اليوم السابق ويُحفظ ما يختاره اليوم التالي */
const _hjF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
const utcDay = d => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); /* يوم اللحظة على هذا الجهاز */
function gregToHijri(d) { const o = {}; for (const p of _hjF.formatToParts(d)) if (p.type !== 'literal') o[p.type] = +p.value; return { y: o.year, m: o.month, d: o.day }; }
function hijriToGreg(y, m, d) {
  let t = Date.UTC(Math.round(y * 0.970224 + 621.577), m - 1, d);
  const key = h => h.y * 10000 + h.m * 100 + h.d, want = y * 10000 + m * 100 + d;
  for (let i = 0; i < 400; i++) { const k = key(gregToHijri(new Date(t))); if (k === want) return new Date(t); t += (k < want ? 86400000 : -86400000); }
  return new Date(t);
}
/* fix27: عرض التواريخ بأسماء الأشهر — «2026-12-23» بعد كلام عربي كان يُرسم «23-12-2026»، والأرقام وحدها لا تبيّن اليوم من الشهر */
const hijriShort = d => { try { return hjWords(isoOf(utcDay(d))); } catch (e) { console.warn('[almatarid]', e); return ''; } };
/* fix82: كل تاريخ بتقويم مكتوب معه. للعائلة: هجري «هـ»، وللسجلات والنسخ: ميلادي مع الساعة */
const dayBoth = d => { const x = new Date(d); return isNaN(x) ? '' : dateWords(isoOf(utcDay(x))); }, dayHj = d => { const x = new Date(d); return isNaN(x) ? '' : hijriShort(x); }, dayGr = d => { const x = new Date(d); return isNaN(x) ? '' : grWords(isoOf(utcDay(x))); };
const logWhen = d => new Date(d).toLocaleString(dloc('ar-SA-u-ca-gregory'), { dateStyle: 'medium', timeStyle: 'short' });
const datePair = iso => { if (!iso) return ''; try { return dateWords(iso); } catch (e) { return String(iso); } };
const dateShow = s => { const d = textIso(s); return d ? dateWords(d) : String(s ?? ''); }; /* تاريخ محفوظ نصاً: يُعرض بالكلمات إن قُرئ، وإلا كما كُتب */
const localDT = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/* ---------- fix27 (طلب المالك): منتقي تاريخ واحد لكل النماذج ---------- */
/* كانت التواريخ كتابةً أو بمنتقي المتصفح، فتنقلب الأرقام والحروف في الكتابة من اليمين ولا هجري فيه. الآن تقويم جاهز بالهجري والميلادي معاً بلا
   كتابة، والعرض بأسماء الأشهر فلا ينقلب ولا يلتبس اليوم بالشهر. صيغة القيمة المحفوظة كما كانت، والنص القديم الذي لا يُقرأ تاريخاً يبقى كما كُتب حتى يُختار غيره. */
const GR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WEEK_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const isoOf = g => `${g.getUTCFullYear()}-${pad(g.getUTCMonth() + 1)}-${pad(g.getUTCDate())}`, isoDay = iso => new Date(iso.slice(0, 10) + 'T00:00:00Z'), isoToday = () => isoOf(utcDay(new Date()));
const isoH = iso => gregToHijri(isoDay(iso)), isoG = iso => { const g = isoDay(iso); return { y: g.getUTCFullYear(), m: g.getUTCMonth() + 1, d: g.getUTCDate() }; };
const hjWords = iso => { const h = isoH(iso); return `${h.d} ${HJ_MONTHS[h.m - 1]} ${h.y} هـ`; }, grWords = iso => { const g = isoG(iso); return `${g.d} ${GR_MONTHS[g.m - 1]} ${g.y} م`; };
const dateWords = iso => `${hjWords(iso)} (${grWords(iso)})`, timeWords = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'صباحاً' : 'مساءً'}`; };
const hijriIso = (y, m, d) => { const g = hijriToGreg(y, m, d), c = gregToHijri(g); return c.y === y && c.m === m && c.d === d ? isoOf(g) : ''; };
const yearOpts = (hij, lo, none) => { const now = hij ? isoH(isoToday()).y : new Date().getFullYear(); return [['', none], ...Array.from({ length: now - lo + 1 }, (_, i) => [String(now - i), `${now - i} ${hij ? 'هـ' : 'م'}`])]; };
/* fix83: عام ميلاد الفرد أو وفاته بالهجري من التاريخ الكامل أو من النص المكتوب، وإلا null — مصدر واحد للترتيب والعمر */
const hyOf = (iso, txt) => {
  if (iso) try { return isoH(String(iso)).y; } catch (e) { /* يُقرأ النص */ }
  const s = String(txt ?? '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)), y = +((s.match(/(?<!\d)1[2-9]\d\d(?!\d)|(?<!\d)20\d\d(?!\d)/) || [])[0]);
  return !y ? null : y < 1600 ? y : isoH(`${y}-07-01`).y;
};
const birthHy = m => hyOf(m.birth_date, m.birth_year_text), deathHy = m => hyOf(m.death_date, m.death_year_text);
/* نص مكتوب سابقاً ← يوم، إن كان تاريخاً كاملاً وحده بلا كلام معه؛ وإلا '' */
function textIso(s) {
  const t = String(s ?? '').replace(/[\u200e\u200f\u061c]/g, '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\([^)]*\)\s*$/, '').replace(/\s+/g, ' ').trim();
  let x, y, m, d;
  if ((x = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2}) ?(?:هـ?|م)?$/.exec(t))) [, y, m, d] = x.map(Number);
  else if ((x = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}) ?(?:هـ?|م)?$/.exec(t))) [, d, m, y] = x.map(Number);
  else if ((x = /^(?:\D+ )?(\d{1,2}) (\D+) (\d{4}) ?(?:هـ?|م)?$/.exec(t))) {
    const n = norm(x[2]).replace(/^ذي/, 'ذو'), i = HJ_MONTHS.findIndex(a => norm(a) === n), alt = { 'ربيع الاخر': 3, 'جمادي الاخره': 5, 'جمادي الثاني': 5, 'جمادي الاول': 4 }[n];
    y = +x[3]; d = +x[1]; m = (y < 1700 ? (i < 0 ? alt ?? -1 : i) : GR_MONTHS.findIndex(a => norm(a) === n)) + 1;
  } else return '';
  if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  if (y < 1700) return y >= 1300 && y <= 1600 ? hijriIso(y, m, d) : '';
  const g = new Date(Date.UTC(y, m - 1, d)); return g.getUTCMonth() === m - 1 ? isoOf(g) : '';
}
const CAL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/></svg>', CAL_ARW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
/* حقل في openForm: { type: 'cal', text: نص يُعرض كما هو، time: يوم ووقت (YYYY-MM-DDTHH:MM)، وإلا YYYY-MM-DD، sys: 'g' يبدأ بالميلادي } */
const calField = f => `<div class="fl dpk" data-cal="${f.text ? 'text' : f.time ? 'time' : 'date'}" data-sys="${f.sys || 'h'}"><span id="cal-${f.k}-l">${esc(f.label)}</span><button type="button" class="dpk-btn" id="cal-${f.k}" aria-expanded="false" aria-labelledby="cal-${f.k}-l cal-${f.k}-v"><span id="cal-${f.k}-v"></span>${CAL_ICON}</button><input type="hidden" name="${f.k}" value="${esc(f.val)}"><div class="dpk-pop" role="group" aria-labelledby="cal-${f.k}-l" hidden></div></div>`;
function wireCal(box) {
  const btn = box.querySelector('.dpk-btn'), inp = box.querySelector('input[type=hidden]'), mode = box.dataset.cal, out = btn.firstElementChild;
  const iso = () => mode === 'text' ? textIso(inp.value) : inp.value.slice(0, 10), time = () => inp.value.slice(11, 16) || '20:00';
  const show = () => {
    const d = iso(), raw = inp.value.trim();
    out.innerHTML = d ? `<b>${WEEK_DAYS[isoDay(d).getUTCDay()]} ${hjWords(d)}</b><small>${grWords(d)}${mode === 'time' ? ' · الساعة ' + timeWords(time()) + (new Date(inp.value) < new Date() ? ' · ⚠️ موعد مضى' : '') : ''}</small>`
      : raw ? `<b><bdi>${esc(raw)}</bdi></b><small>كُتب سابقاً ويبقى كما هو — اضغط لاختيار غيره من التقويم</small>` : `<b class="none">${mode === 'time' ? 'اختر اليوم والوقت' : 'اختر التاريخ من التقويم'}</b>`;
  };
  wireCalBtn(btn, box.querySelector('.dpk-pop'), () => ({ iso: iso(), sys: box.dataset.sys, time: mode === 'time' ? time() : '', clear: !!inp.value && mode !== 'time',
    pick: (d, t) => { inp.value = !d ? '' : mode === 'text' ? dateWords(d) : mode === 'time' ? `${d}T${t}` : d; show(); } }));
  show();
}
function wireCalBtn(btn, pop, opts) {
  const close = back => { pop.hidden = true; pop.innerHTML = ''; btn.setAttribute('aria-expanded', 'false'); if (back) btn.focus({ preventScroll: true }); };
  btn.onclick = () => { if (!pop.hidden) return close(); pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); calPanel(pop, { ...opts(), close }); pop.scrollIntoView({ block: 'nearest' }); };
}
let _calSys = ''; /* آخر تقويم اختاره في هذه الجلسة */
function calPanel(pop, o) {
  let hij = (_calSys || o.sys) !== 'g', sel = o.iso, cur = sel || isoToday(), time = o.time;
  const part = iso => hij ? isoH(iso) : isoG(iso), alt = iso => hij ? isoG(iso) : isoH(iso), today = isoToday();
  const monthDays = (y, m) => { const a = []; for (let t = +(hij ? hijriToGreg(y, m, 1) : Date.UTC(y, m - 1, 1)); a.length < 31; t += 864e5) { const iso = isoOf(new Date(t)); if (part(iso).m !== m) break; a.push(iso); } return a; };
  const range = () => { const y = part(cur).y, now = part(today).y; return [Math.min(hij ? 1300 : 1883, y), Math.max(now + 10, y)]; };
  const go = (y, m, d, focus) => { if (m < 1) { y--; m = 12; } else if (m > 12) { y++; m = 1; } const [lo, hi] = range(); if (y < lo || y > hi) return; const a = monthDays(y, m); cur = a[Math.min(d, a.length) - 1]; draw(focus); };
  const pick = iso => { sel = cur = iso; o.pick(iso, time); if (time) draw(`[data-iso="${iso}"]`); else o.close(true); };
  function draw(focus) {
    const p = part(cur), days = monthDays(p.y, p.m), names = hij ? HJ_MONTHS : GR_MONTHS, other = hij ? GR_MONTHS : HJ_MONTHS, a = alt(days[0]), b = alt(days[days.length - 1]), [lo, hi] = range();
    const opt = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`, [H, M] = time ? time.split(':').map(Number) : [];
    pop.innerHTML = `<div class="dpk-sys"><button type="button" class="tgl2" data-sys="${hij ? 'g' : 'h'}" title="${hij ? 'التبديل إلى الميلادي' : 'التبديل إلى الهجري'}">${hij ? 'التقويم: هجري' : 'التقويم: ميلادي'} <span class="swap" aria-hidden="true">⇄</span></button></div>
      <div class="dpk-head"><button type="button" data-mv="-1" aria-label="الشهر السابق">${CAL_ARW}</button><select data-ch="m" aria-label="الشهر">${names.map((n, i) => opt(i + 1, n, i + 1 === p.m)).join('')}</select><select data-ch="y" aria-label="السنة">${Array.from({ length: hi - lo + 1 }, (_, i) => opt(lo + i, lo + i, lo + i === p.y)).join('')}</select><button type="button" data-mv="1" aria-label="الشهر التالي">${CAL_ARW}</button></div>
      <p class="dpk-cap" aria-live="polite"><span>يوافق</span> ${a.m === b.m ? '' : other[a.m - 1] + (a.y === b.y ? '' : ' ' + a.y) + ' – '}${other[b.m - 1]} ${b.y} ${hij ? 'م' : 'هـ'}</p>
      <div class="dpk-grid" role="group" aria-label="أيام ${names[p.m - 1]} ${p.y}">${['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(w => `<i aria-hidden="true">${w}</i>`).join('')}${days.map((iso, i) => `<button type="button" data-iso="${iso}"${i ? '' : ` style="grid-column-start:${isoDay(iso).getUTCDay() + 1}"`} tabindex="${iso === cur ? 0 : -1}" aria-pressed="${iso === sel}"${iso === today ? ' aria-current="date"' : ''} aria-label="${WEEK_DAYS[isoDay(iso).getUTCDay()]} ${hjWords(iso)}، ${grWords(iso)}"><b>${part(iso).d}</b><small>${alt(iso).d}</small></button>`).join('')}</div>
      ${time ? `<div class="dpk-time"><span>الساعة</span><select data-t="h" aria-label="الساعة">${Array.from({ length: 12 }, (_, i) => opt(i + 1, i + 1, (H % 12 || 12) === i + 1)).join('')}</select><select data-t="m" aria-label="الدقيقة">${[...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), M])].sort((x, y) => x - y).map(n => opt(n, pad(n), n === M)).join('')}</select><select data-t="p" aria-label="صباحاً أو مساءً">${opt(0, 'صباحاً', H < 12)}${opt(12, 'مساءً', H > 11)}</select></div>` : ''}
      <div class="dpk-foot"><button type="button" data-do="today">${isEn() ? 'Today' : 'اليوم'}</button>${o.clear ? '<button type="button" data-do="clear">مسح التاريخ</button>' : ''}<button type="button" data-do="done" class="ok">تم</button></div>`;
    if (focus) { const x = pop.querySelector(focus); if (x) x.focus({ preventScroll: true }); }
  }
  pop.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = part(cur);
    if (d.iso) pick(d.iso);
    else if (d.sys) { hij = d.sys === 'h'; _calSys = d.sys; draw('[data-sys]'); }
    else if (d.mv) go(p.y, p.m + +d.mv, p.d, `[data-mv="${d.mv}"]`);
    else if (d.do === 'today') pick(today);
    else if (d.do === 'clear') { o.pick(''); o.close(true); }
    else o.close(true);
  };
  pop.onchange = e => {
    e.stopPropagation(); const d = e.target.dataset, p = part(cur), v = k => +pop.querySelector(k).value;
    if (d.ch) go(v('[data-ch="y"]'), v('[data-ch="m"]'), p.d, `[data-ch="${d.ch}"]`);
    else if (d.t) { time = `${pad(v('[data-t="h"]') % 12 + v('[data-t="p"]'))}:${pad(v('[data-t="m"]'))}`; if (sel) o.pick(sel, time); }
  };
  pop.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return o.close(true); } /* يغلق التقويم لا النموذج */
    const b = e.target.closest('[data-iso]'); if (!b) return;
    const side = getComputedStyle(pop).direction === 'rtl' ? -1 : 1, n = { ArrowRight: side, ArrowLeft: -side, ArrowUp: -7, ArrowDown: 7 }[e.key], p = part(b.dataset.iso);
    if (n) { const iso = isoOf(new Date(+isoDay(b.dataset.iso) + n * 864e5)), y = part(iso).y, [lo, hi] = range(); e.preventDefault(); if (y < lo || y > hi) return; cur = iso; draw(`[data-iso="${iso}"]`); }
    else if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); go(p.y, p.m + (e.key === 'PageUp' ? -1 : 1), p.d, '[data-iso][tabindex="0"]'); }
  };
  draw();
}
let _focusAt = null, _focusOpener = null; /* fix26: موضع لوحة المفاتيح — focusKeep في آخر الملف */
/* fix81: قارئ الشاشة ينطق اسم النافذة من عنوانها، والبحث والاختيار باسم ما كُتب داخلهما */
function nameDlg(d) {
  const h = d.querySelector('h1,h2,h3'), t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  if (t) d.setAttribute('aria-label', t); else d.removeAttribute('aria-label');
  d.querySelectorAll('input:not([type=hidden]):not([aria-label]):not([aria-labelledby]),select:not([aria-label]):not([aria-labelledby]),textarea:not([aria-label]):not([aria-labelledby])').forEach(i => {
    if (i.labels && i.labels.length && [...i.labels].some(l => l.textContent.trim())) return;
    const box = i.closest('.fl,.selrow,label,div'), b = box && box.querySelector('b,label,span,small'), n = i.placeholder || i.title || (b && b.textContent.trim()) || t;
    if (n) i.setAttribute('aria-label', n.replace(/^[^\p{L}\p{N}]+/u, '').slice(0, 80));
  });
}
function showInfo(html) { $('#profile-body').dataset.id = ''; $('#profile-body').innerHTML = html; const p = $('#profile'); nameDlg(p); p.classList.remove('sections-center'); if (!p.open) p.showModal();
  if (!p.contains(document.activeElement) && !focusKeep()) $('#profile-x').focus({ preventScroll: true }); /* fix14: إعادة رسم نافذة مفتوحة كانت تُسقط التركيز إلى body (قصة الحياة) فيضيع Tab — يعود إلى زر الإغلاق لا إلى حقل يفتح لوحة المفاتيح */
}

/* =====================================================================
   المستخدمون والصلاحيات (طلب المالك 18 ديسمبر 2026): يوزر فردي للأمين
   والمحرر وأي شخص، والصلاحية بيد المالك وحده، منظمة مجموعات مجموعة
   مجموعة مع انتقاء متعدد وإضافة من مجموعات أخرى.
   خادمياً: database/09_users_permissions.sql (محلي، لا يُدفع) — جدول
   app_users بكود bcrypt وصلاحيات text[]، ودخول app_user_login بقفل
   محاولات، و_role_of يعيد 'family' لكود مستخدم مفعّل فيصل للحزمة
   بمستوى العائلة. قبل تشغيل SQL 09 تظهر رسالة صريحة ولا يُحفظ شيء
   محلياً في الإنتاج (لا ادعاء حماية غير موجودة).
   حراس الواجهة هنا تُخفي/تعطّل ما لا يملكه المستخدم؛ دوال secure_*
   القائمة ما زالت تتحقق بالأدوار (مالك/محرر/فرع) خادمياً، فكتابة
   مستخدم بصلاحية واجهة قد يرفضها الخادم حتى تُوسَّع الدوال بفحص
   _app_user_has_perm — مذكور صراحة في واجهة الإدارة.
   ===================================================================== */
const PERM_GROUPS = [
  { key: 'council', name: '🏛️ المجلس', perms: [
    ['council.decisions', 'إصدار القرارات والتعاميم وتعديلها'],
    ['council.members', 'إدارة أعضاء المجلس (إضافة/إنهاء/إعادة)'],
    ['council.offices', 'تعيين أصحاب المناصب (عميد/أمين) وتغييرهم'] ] },
  { key: 'members', name: '👥 الأعضاء والشجرة', perms: [
    ['members.edit', 'تعديل بيانات الأعضاء وإضافة أبناء وزوجات وصور', 'تعديل أقسام العائلة: الأخبار والأرشيف والتصويت وغيرها (الشجرة نفسها للمالك والمحرر)'],
    ['members.delete', 'حذف عضو من الشجرة'],
    ['members.familyEditor', 'محرر العائلة الجماعي'],
    ['members.reorder', 'إعادة ترتيب الأبناء'] ] },
  { key: 'events', name: '🔔 المناسبات والإعلانات', perms: [
    ['events.manage', 'إضافة المناسبات وتعديلها'],
    ['events.announce', 'نشر الإعلانات العامة'],
    ['events.cards', 'بطاقات التهاني والتعازي ونشرها'] ] },
  { key: 'women', name: '🌸 بوابة النساء', perms: [
    ['women.issue', 'إصدار أكواد بوابة النساء من ملف العضوة'],
    ['women.requests', 'عرض الأكواد الصادرة وإلغاؤها'] ] },
  { key: 'fund', name: '🤝 صندوق العائلة', perms: [
    ['fund.details', 'الاطلاع على مبالغ الصندوق وتفاصيله'] ] },
  { key: 'settings', name: '⚙️ الإعدادات والإشراف', perms: [
    ['settings.inbox', 'صندوق الاقتراحات والشكاوى'],
    ['settings.branches', 'مسؤولو الفروع'],
    ['settings.log', 'سجل التغييرات'],
    ['settings.features', 'إظهار/إخفاء الميزات وتثبيتها'] ] },
  { key: 'backup', name: '💾 النسخ الاحتياطي', perms: [
    ['backup.export', 'تصدير نسخة احتياطية وإكسل'],
    ['backup.snapshot', 'لقطات قاعدة البيانات واستعادتها'] ] },
];
const ALL_PERMS = PERM_GROUPS.flatMap(g => g.perms.map(p => p[0]));
const permLabel = k => { for (const g of PERM_GROUPS) for (const p of g.perms) if (p[0] === k) return p[2] && !srvCan(k) ? p[2] : p[1]; return k; };
/* fix80: كانت الصلاحية تُمنح ويظهر زرها ثم يرفضها الخادم. الآن لا تُعرض للمالك ولا تُظهر زراً إلا إن كان الخادم ينفّذها:
   PERMS_LIVE ما تنفّذه دواله اليوم، وما يضيفه ملف SQL لاحقاً يعلنه الخادم نفسه (app_caps) فيظهر بلا تحديث للموقع. */
const PERMS_LIVE = new Set(['council.decisions', 'council.members', 'council.offices', 'members.edit', 'fund.details', 'settings.log', 'backup.export']);
const srvCan = k => CFG.DEMO || !!(S.caps && Array.isArray(S.caps.perms) && S.caps.perms.includes(k));
const permLive = k => PERMS_LIVE.has(k) || srvCan(k);
function hasPerm(k) {
  if (S.role === 'owner') return true;
  if (S.role === 'user') return Array.isArray(S.perms) && S.perms.includes(k) && permLive(k);
  return false;
}
/* ما يعلنه الخادم من قدرات: يُقرأ من آخر جواب محفوظ، ويُراجع بعد الدخول مرة في الجلسة (والمالك كل دخول) */
const CAPS_KEY = 'almatarid_caps';
const capsRead = () => { try { const c = JSON.parse(localStorage.getItem(CAPS_KEY) || 'null'); return c && typeof c === 'object' ? c : null; } catch (e) { return null; } };
const capsSave = c => { S.caps = c; try { localStorage.setItem(CAPS_KEY, JSON.stringify(c)); } catch (e) { /* تجاهل */ } };
const capsDrop = () => capsSave({ v: 0, at: Date.now() });
/* fix84: القدرات تُقرأ عند عرض البوابة (بلا رمز) ليُستعمل النداء الواحد من أول دخول */
let _capsPeeked = false;
async function capsPeek() {
  if (CFG.DEMO || _capsPeeked || (capsRead() || {}).open) return; _capsPeeked = true;
  try { const c = await rpc('app_caps', {}); if (c && c.v) capsSave({ ...c, at: Date.now() }); } catch (e) { /* الخادم لم يُحدَّث بعد */ }
}
/* fix84: دخول بنداء واحد حين يعلنه الخادم، والرمز يُفحص فيه مرة واحدة */
async function openPrime(code) {
  if (!code || !(S.caps || capsRead() || {}).open) return;
  const a = bundleArgs(code); let r;
  try { r = await rpc('app_open', a); }
  catch (e) { if (/تعذر الاتصال|انتهت مهلة/.test(e.message || '')) throw e; if (_fnMissing(e)) capsDrop(); return; }
  if (!r || !r.calls) return;
  devSet(r.device);
  rpcPrime({ get_bundle: a, get_family_state_v2: { p_passcode: code, p_kind: null }, get_council_state: { p_passcode: code }, get_announcements: { p_code: code },
    get_feature_flags: {}, app_caps: {}, list_suggestions: { p_passcode: code }, app_user_login: { p_code: code } }, r.calls);
}
async function capsCheck() {
  if (CFG.DEMO || !S.code) return;
  const old = capsRead();
  if (old && old.device && !devGet()) rpc('app_device', { p_code: S.code }).then(r => devSet(r && r.token)).catch(() => {}); if (old && S.role !== 'owner' && Date.now() - (old.at || 0) < 864e5) return;
  let c = { v: 0 };
  try { c = (await rpc('app_caps', {})) || c; } catch (e) { if (!_fnMissing(e)) return; }
  const same = JSON.stringify([c.v, c.perms, c.open]) === JSON.stringify([(S.caps || { v: 0 }).v, (S.caps || {}).perms, (S.caps || {}).open]);
  S.caps = { ...c, at: Date.now() }; try { localStorage.setItem(CAPS_KEY, JSON.stringify(S.caps)); } catch (e) { /* تجاهل */ }
  if (!same && !S._ending) { applyRole(); render(); showEvent(); }
}
const _sql09Missing = _fnMissing;
/* fix81: ما لم يُجهَّز في الخادم: عبارة مفهومة للجميع، واسم الملف للمالك وحده */
const srvNotReady = (what, file) => `«${what}» غير مفعّلة في الخادم بعد` + (S.role === 'owner' ? ` — يلزمها تشغيل ملف ${file} مرة واحدة في Supabase.` : ' — أبلغ المالك.');
const _genUserCode = () => { let c; do { c = String(Math.floor(10000000 + Math.random() * 90000000)); } while (/^(\d)\1+$/.test(c) || '12345678 87654321 01234567'.includes(c)); return c; };
/* DEMO فقط: مستخدمون محليون للتحقق العملي (الإنتاج خادمي حصراً) */
const _demoUsers = () => { try { return JSON.parse(localStorage.getItem('almatarid_users_demo') || '[]'); } catch (e) { return []; } };
const _demoUsersSave = u => localStorage.setItem('almatarid_users_demo', JSON.stringify(u));

async function usersList() {
  if (CFG.DEMO) return _demoUsers().map(u => ({ ...u, code_hash: undefined }));
  const r = await op('secure_list_app_users', { p_passcode: S.code }, () => ({ success: true, items: [] }));
  if (!r.success) throw new Error(r.message || 'تعذر جلب المستخدمين');
  return r.items || [];
}
async function userSave(u) {
  if (CFG.DEMO) {
    const all = _demoUsers(); let code = null;
    if (u.id) { const i = all.findIndex(x => x.id === u.id); if (i < 0) throw new Error('المستخدم غير موجود'); const keepHash = all[i].code_hash; Object.assign(all[i], u); all[i].code_hash = keepHash; if (u.regen) { code = _genUserCode(); all[i].code_hash = _codeHash(code); } }
    else { code = _genUserCode(); u.id = 'u' + Date.now(); u.code_hash = _codeHash(code); all.push(u); }
    _demoUsersSave(all); return { success: true, id: u.id, code };
  }
  const r = await op('secure_save_app_user', { p_passcode: S.code, p_id: u.id || null, p_member_id: u.member_id || null, p_name: u.name, p_title: u.title || '', p_perms: u.perms, p_active: u.active !== false, p_regen: !!u.regen }, () => ({ success: true }));
  if (!r.success) throw new Error(r.message || 'تعذر الحفظ');
  return r;
}
async function userDelete(id) {
  if (CFG.DEMO) { _demoUsersSave(_demoUsers().filter(x => x.id !== id)); return; }
  const r = await op('secure_delete_app_user', { p_passcode: S.code, p_id: id }, () => ({ success: true }));
  if (!r.success) throw new Error(r.message || 'تعذر الحذف');
}
const notUserCode = code => { try { return sessionStorage.getItem('almatarid_not_user') === _codeHash(code); } catch (e) { return false; } };
/* دخول بكود فردي: يعيد {name,title,perms,member_id,token} أو null */
async function tryUserLogin(code) {
  if (!CFG.DEMO && !/^\d{8}$/.test(code || '')) return null; /* fix80: الأكواد الفردية ثمانية أرقام؛ كان كل دخول برمز العائلة يُحسب خطأً في عدّادها، فيفقد صاحب الكود الفردي صلاحياته على الشبكة نفسها */
  if (CFG.DEMO) {
    const u = _demoUsers().find(x => x.code_hash === _codeHash(code));
    if (!u) return null;
    if (u.active === false) return { disabled: true };
    return { name: u.name, title: u.title || '', perms: u.perms || [], member_id: u.member_id || null, token: 'demo' };
  }
  try {
    const r = await rpc('app_user_login', { p_code: code });
    if (r && r.success) return r;
    if (r && r.disabled) return { disabled: true };
    /* fix26: رمز العائلة ليس كوداً فردياً — كان كل تحديث للصفحة يُحسب محاولة خاطئة (ثمانٍ تقفل الجهاز)؛ يُتذكر في هذه النافذة فقط */
    if (r && !replyIs(r, 'locked', /محاولات خاطئة/)) try { sessionStorage.setItem('almatarid_not_user', _codeHash(code)); } catch (e) { /* تجاهل */ }
    return null;
  } catch (e) { if (_sql09Missing(e)) return null; throw e; }
}
function applyUserSession(u, code) {
  S.role = 'user'; S.user = { name: u.name, title: u.title || '', member_id: u.member_id || null };
  S.perms = Array.isArray(u.perms) ? u.perms.filter(k => ALL_PERMS.includes(k)) : [];
  S.code = code;
  if (u.token) sessionStorage.setItem('almatarid_user_token', u.token);
  applyRole(); render(); renderNewsbar(); /* fix26: شريط الإعلانات رُسم قبل معرفة الصلاحية فلا يظهر ✏️ لصاحبها */
  inboxBadge();
}

async function openUsersPanel() {
  if (S.role !== 'owner') { toast('المستخدمون والصلاحيات للمالك فقط'); return; }
  let users;
  try { users = await usersList(); }
  catch (e) {
    if (_sql09Missing(e)) { showInfo('<h2>👤 المستخدمون والصلاحيات</h2><p class="sub">هذه الميزة تحتاج تشغيل ملف <b>09_users_permissions.sql</b> في محرر SQL بسوبابيس أولاً — قبله لا يُحفظ أي مستخدم ولا كود، ولا حماية خادمية مدّعاة.</p>'); return; }
    toast(e.message || 'تعذر جلب المستخدمين'); return;
  }
  const memberOpts = allMembers().filter(m => !m.name_masked).map(m => [m.id, cardLongName(m)]).sort((a, b) => a[1].localeCompare(b[1], 'ar'));
  const later = u => (u.perms || []).filter(k => !permLive(k)); /* fix80 */
  const groupHtml = PERM_GROUPS.map(g => ({ ...g, perms: g.perms.filter(p => permLive(p[0])) })).filter(g => g.perms.length).map(g => `
    <fieldset class="perm-group" data-group="${esc(g.key)}" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:8px 0">
      <legend style="padding:0 6px;font-weight:700">${g.name}
        <button type="button" class="ghost perm-all" data-group="${esc(g.key)}" style="font-size:.875rem;padding:2px 10px">اختيار الكل</button></legend>
      ${g.perms.map(([k]) => `<label style="display:flex;gap:8px;align-items:center;padding:5px 0;cursor:pointer"><input type="checkbox" class="perm-cb" value="${k}" style="width:20px;height:20px;flex:none"><span>${esc(permLabel(k))}</span></label>`).join('')}
    </fieldset>`).join('');
  const listHtml = users.length ? users.map(u => `
    <div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:8px 0">
      <b>${esc(u.name)}</b>${u.title ? ' — ' + esc(u.title) : ''} · ${u.active === false ? '<span style="color:#f87171">معطّل</span>' : '<span style="color:#34d399">مفعّل</span>'}
      <div class="sub">${(u.perms || []).some(permLive) ? u.perms.filter(permLive).map(permLabel).join('، ') : 'بلا صلاحيات إضافية'}${later(u).length ? `<br>⏳ محفوظة ولا تعمل بعد، لأن الخادم لم يُجهَّز لها: ${later(u).map(permLabel).join('، ')}` : ''}</div>
      <div class="row adm" style="margin-top:6px">
        <button type="button" class="ghost" data-user-edit="${esc(u.id)}">✏️ تعديل الصلاحيات</button>
        <button type="button" class="ghost" data-user-toggle="${esc(u.id)}">${u.active === false ? 'تفعيل' : 'تعطيل'}</button>
        <button type="button" class="ghost" data-user-regen="${esc(u.id)}">🔑 كود جديد</button>
        <button type="button" class="danger" data-user-del="${esc(u.id)}">حذف المستخدم</button>
      </div>
    </div>`).join('') : '<p class="sub">لا مستخدمين بعد — أضف الأمين أو المحرر أو أي شخص من النموذج أسفله.</p>';
  showInfo(`<h2>👤 المستخدمون والصلاحيات — للمالك فقط</h2>
    <p class="sub">كل مستخدم كوده الفردي الخاص، وصلاحياته تختارها أنت مجموعة مجموعة أو صلاحية صلاحية. حذف المستخدم لا يحذف عضو الشجرة. القائمة تعرض ما ينفّذه الخادم فعلاً، وما عداه يبقى للمالك والمحرر.</p>
    <div id="users-list">${listHtml}</div>
    <h3 id="user-form-title">➕ إضافة مستخدم</h3>
    <div id="user-code-once" class="sub" style="font-weight:700;color:var(--gold)"></div>
    <label class="fl">من أعضاء الشجرة (اختياري)<div class="selrow"><input class="selfilter" type="search" placeholder="🔍 ابحث في القائمة…" data-tg="user-member"><select id="user-member"><option value="">— اسم حر —</option>${memberOpts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></div></label>
    <label class="fl">الاسم<input id="user-name" type="text" autocomplete="off" placeholder="مثال: د. فلان بن فلان"></label>
    <label class="fl">الدور الوصفي<input id="user-title" type="text" autocomplete="off" placeholder="مثال: أمين الأسرة / محرر"></label>
    ${groupHtml}
    <p class="sub" id="perm-summary">المختار: لا شيء بعد</p>
    <div class="row adm"><button type="button" id="user-save">حفظ المستخدم</button><button type="button" class="ghost" id="user-cancel-edit" hidden>إلغاء التعديل</button></div>`);
  let editingId = null;
  const summary = () => {
    const sel = [...document.querySelectorAll('.perm-cb:checked')].map(c => c.value);
    $('#perm-summary').textContent = sel.length ? `المختار (${sel.length}): ` + sel.map(permLabel).join('، ') : 'المختار: لا شيء بعد';
    return sel;
  };
  document.querySelectorAll('.perm-cb').forEach(c => c.onchange = summary);
  document.querySelectorAll('.perm-all').forEach(b => b.onclick = () => {
    const boxes = [...document.querySelectorAll(`.perm-group[data-group="${b.dataset.group}"] .perm-cb`)];
    const allOn = boxes.every(c => c.checked);
    boxes.forEach(c => c.checked = !allOn); summary();
  });
  const sel = $('#user-member'); bindSelectSearch(sel, document.querySelector('.selfilter[data-tg="user-member"]'));
  sel.onchange = () => { const m = S.byId.get(sel.value); if (m && !$('#user-name').value.trim()) $('#user-name').value = cardLongName(m); };
  const resetForm = () => { editingId = null; $('#user-form-title').textContent = '➕ إضافة مستخدم'; $('#user-name').value = ''; $('#user-title').value = ''; sel.value = ''; document.querySelectorAll('.perm-cb').forEach(c => c.checked = false); $('#user-cancel-edit').hidden = true; summary(); };
  $('#user-cancel-edit').onclick = resetForm;
  document.querySelectorAll('[data-user-edit]').forEach(b => b.onclick = () => {
    const u = users.find(x => String(x.id) === b.dataset.userEdit); if (!u) return;
    editingId = u.id; $('#user-form-title').textContent = '✏️ تعديل: ' + u.name;
    $('#user-name').value = u.name || ''; $('#user-title').value = u.title || ''; sel.value = u.member_id || '';
    document.querySelectorAll('.perm-cb').forEach(c => c.checked = (u.perms || []).includes(c.value));
    $('#user-cancel-edit').hidden = false; summary();
    $('#user-form-title').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelectorAll('[data-user-toggle]').forEach(b => b.onclick = async () => {
    const u = users.find(x => String(x.id) === b.dataset.userToggle); if (!u) return;
    try { await userSave({ ...u, active: u.active === false }); toast(u.active === false ? 'فُعّل المستخدم' : 'عُطّل المستخدم — لن يستطيع الدخول بكوده'); openUsersPanel(); }
    catch (e) { toast(e.message || 'تعذر التعديل'); }
  });
  document.querySelectorAll('[data-user-regen]').forEach(b => b.onclick = async () => {
    const u = users.find(x => String(x.id) === b.dataset.userRegen); if (!u) return;
    if (!await confirmDlg('توليد كود جديد يلغي الكود الحالي فوراً. متابعة؟')) return;
    try { const r = await userSave({ ...u, regen: true }); await openUsersPanel(); const el = $('#user-code-once'); if (el && r.code) el.textContent = `🔑 كود ${u.name} الجديد (يظهر مرة واحدة): ${r.code}`; }
    catch (e) { toast(e.message || 'تعذر توليد الكود'); }
  });
  document.querySelectorAll('[data-user-del]').forEach(b => b.onclick = async () => {
    const u = users.find(x => String(x.id) === b.dataset.userDel); if (!u) return;
    if (!await confirmDlg(`حذف مستخدم «${u.name}» وكوده؟ لا يُحذف عضو الشجرة.`)) return;
    try { await userDelete(u.id); toast('حُذف المستخدم'); openUsersPanel(); }
    catch (e) { toast(e.message || 'تعذر الحذف'); }
  });
  $('#user-save').onclick = async () => {
    const name = $('#user-name').value.trim();
    if (!name) { toast('اكتب اسم المستخدم'); return; }
    const cur = editingId ? users.find(x => String(x.id) === String(editingId)) : null;
    const perms = [...summary(), ...(cur ? later(cur) : [])]; /* fix80: ما منحته سابقاً ولم يُعرض لا يسقط بالحفظ */
    try {
      const r = await userSave({ id: editingId, member_id: sel.value || null, name, title: $('#user-title').value.trim(), perms, active: cur ? cur.active !== false : true });
      await openUsersPanel();
      const el = $('#user-code-once');
      if (el) el.textContent = r.code ? `🔑 كود دخول ${name} (يظهر مرة واحدة — سلّمه له): ${r.code}` : `حُفظ ${name} وصلاحياته (${perms.length}).`;
    } catch (e) { toast(_sql09Missing(e) ? srvNotReady('المستخدمون والصلاحيات', '09_users_permissions.sql') : (e.message || 'تعذر الحفظ')); }
  };
}

const httpUrl = u => /^https?:\/\//i.test(u || '') ? u : ''; /* fix26: رابط الخريطة يُعرض إن كان رابط ويب فقط */
const evWhen = e => { const d = new Date(e.event_date); return isNaN(d) ? '' : `${WEEK_DAYS[d.getDay()]} ${grWords(isoOf(utcDay(d)))}، ${timeWords(localDT(d).slice(11))}`; };
function makeGoogleCalUrl(e) {
  const d = new Date(e.event_date);
  const end = new Date(d.getTime() + 3 * 3600 * 1000);
  const fmt = dt => dt.toISOString().replace(/-|:|\.\d\d\d/g, '');
  const title = encodeURIComponent(e.title || 'مناسبة عائلية - آل مطارد');
  const details = encodeURIComponent((e.description || '') + '\n\nتطبيق أسرة آل مطارد');
  const loc = encodeURIComponent(e.location_name || '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(d)}/${fmt(end)}&details=${details}&location=${loc}`;
}

/* fix81: ملف ics لتقويم آيفون وأندرويد وأوتلوك — كان التقويم لحسابات Google وحدها */
function eventIcs(e) {
  const d = new Date(e.event_date), z = t => t.toISOString().replace(/[-:]|\.\d{3}/g, ''), x = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//almatarid//events//AR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${e.id}@almatarid`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(d)}`, `DTEND:${z(new Date(+d + 3 * 36e5))}`, `SUMMARY:${x(e.title)}`, `LOCATION:${x(e.location_name)}`, `DESCRIPTION:${x(e.description)}`, ...(httpUrl(e.location_url) ? [`URL:${e.location_url}`] : []), 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${x(e.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  /* المواصفة: السطر لا يتجاوز 75 بايتاً، ويُكمَل بمسافة في أول التالي */
  const enc = new TextEncoder(), fold = s => { let out = '', n = 0; for (const c of s) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  return L.map(fold).join('\r\n') + '\r\n';
}
function downloadIcs(e) {
  const url = URL.createObjectURL(new Blob([eventIcs(e)], { type: 'text/calendar;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: 'almatarid-event.ics' }).click(); setTimeout(() => URL.revokeObjectURL(url), 20000);
  toast('📅 نُزّل ملف المناسبة — افتحه ليُضاف إلى تقويم جهازك، ومعه تذكير قبلها بيوم');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ics]'); if (!b) return; const ev = (S.events || []).find(x => String(x.id) === b.dataset.ics); if (ev) downloadIcs(ev); });

function shareEventWhatsapp(e) {
  const d = new Date(e.event_date);
  const txt = `🎉 دعوة لمناسبة عائلية - أسرة آل مطارد\n\n📌 *${e.title}*\n📅 الموعد: ${evWhen(e)} (${hijriShort(d)})\n📍 المكان: ${e.location_name || 'يُحدد لاحقاً'}${e.location_url ? '\n🗺️ الرابط: ' + e.location_url : ''}\n\n${e.description ? e.description + '\n\n' : ''}نسعد بلقائكم وتواجدكم صلةً للرحم واجتماعاً للأسرة.`;
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, '_blank');
}

function eventsList() {
  const now = Date.now();
  const past = e => new Date(e.event_date).getTime() < now;
  const allEvents = [...(S.events || [])].sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
  const upcoming = allEvents.filter(e => !past(e));
  const pastEvents = allEvents.filter(e => past(e)).reverse();

  let countdownHtml = '';
  if (upcoming.length) {
    const nextEv = upcoming[0];
    const diff = new Date(nextEv.event_date).getTime() - now;
    const days = Math.max(0, Math.floor(diff / (86400 * 1000)));
    const hours = Math.max(0, Math.floor((diff % (86400 * 1000)) / (3600 * 1000)));
    const mins = Math.max(0, Math.floor((diff % (3600 * 1000)) / (60 * 1000)));
    
    countdownHtml = `
      <div class="countdown-banner">
        <span class="cd-tag">المناسبة القادمة الأقرب</span>
        <div class="cd-title">${esc(nextEv.title)}</div>
        <div class="cd-grid">
          <div class="cd-box"><span class="cd-num">${days}</span><span class="cd-lbl">يوم</span></div>
          <div class="cd-box"><span class="cd-num">${hours}</span><span class="cd-lbl">ساعة</span></div>
          <div class="cd-box"><span class="cd-num">${mins}</span><span class="cd-lbl">دقيقة</span></div>
        </div>
        <div class="cd-sub">📅 ${esc(evWhen(nextEv))} · ${esc(hijriShort(new Date(nextEv.event_date)))}${nextEv.location_name ? ' · 📍 ' + esc(nextEv.location_name) : ''}</div>
        <div class="ev-actions" style="justify-content:center">
          <button type="button" class="ev-btn cal" data-ics="${esc(nextEv.id)}">📅 إضافة للتقويم</button>
          <button type="button" class="ev-btn wa" data-ev-wa="${esc(nextEv.id)}">💬 مشاركة واتساب</button>
          <button type="button" class="ev-btn" data-evopen="${esc(nextEv.id)}" style="background:var(--gold);color:#1c1204">👥 تفاصيل الحضور</button>
        </div>
      </div>`;
  }

  const renderEvCard = (e, isPast) => {
    const d = new Date(e.event_date);
    const diffDays = Math.ceil((d.getTime() - now) / (86400 * 1000));
    let badgeText = isPast ? 'منتهي' : (diffDays <= 0 ? 'اليوم!' : `بعد ${evCount(diffDays, 'يوم', 'يومين', 'أيام', 'يوماً')}`);
    let badgeClass = isPast ? 'ended' : (diffDays <= 1 ? 'today' : 'soon');

    return `
      <div class="ev-card ${isPast ? 'past' : ''}">
        <div class="ev-card-top ${isPast ? 'past' : ''}">
          <div>
            <h3>${esc(e.title)}</h3>
            <div class="ev-meta-row">
              <span>📅 ${esc(evWhen(e))} · ${esc(hijriShort(d))}</span>
              ${e.location_name ? `<span>📍 ${esc(e.location_name)}${httpUrl(e.location_url) ? ` · <a href="${esc(e.location_url)}" target="_blank" rel="noopener" style="color:var(--blue)">الخريطة</a>` : ''}</span>` : ''}
            </div>
          </div>
          <span class="ev-time-badge ${badgeClass}">${badgeText}</span>
        </div>
        ${e.description ? `<div class="ev-desc">${esc(e.description).replace(/\n/g, '<br>')}</div>` : ''}
        <div class="ev-actions">
          <button type="button" class="ev-btn" data-evopen="${esc(e.id)}" style="background:rgba(255,255,255,.08);color:var(--txt)">
            👥 الحضور والتوثيق ${e.media_count ? `(📸 ${e.media_count})` : ''}
          </button>
          ${!isPast ? `
            <a href="${makeGoogleCalUrl(e)}" target="_blank" rel="noopener" class="ev-btn cal">📅 تقويم Google</a>
            <button type="button" class="ev-btn" data-ics="${esc(e.id)}" style="background:transparent;border:1px solid var(--line);color:var(--txt)">📅 تقويم الجهاز</button>
            <button type="button" class="ev-btn wa" data-ev-wa="${esc(e.id)}">💬 واتساب</button>
          ` : ''}
          ${canEvents() ? `
            <button type="button" class="ev-btn" data-ee="${esc(e.id)}" style="background:transparent;border:1px solid var(--line);color:var(--txt)">✏️ تعديل</button>
          ` : ''}
          ${isStaff() ? `
            <button type="button" class="ev-btn" data-ed="${esc(e.id)}" style="background:transparent;border:1px solid var(--line);color:#fca5a5">✕ حذف</button>
          ` : ''}
        </div>
      </div>`;
  };

  const html = `
    <div class="evrem-wrap">
      <div class="evrem-head">
        <h2>🔔 تذكير ومناسبات الأسرة القادمة</h2>
        <p class="sub">متابعة مواعيد اجتماعات ومناسبات العائلة مع العد التنازلي وإمكانية الحفظ بالتقويم</p>
      </div>

      ${countdownHtml}

      <div class="notif-promo">
        <p>🔔 هل ترغب في استقبال إشعارات الأسرة على جهازك؟</p>
        <button type="button" id="btn-enable-notif" class="ghost">تفعيل التنبيهات</button>
      </div>
      ${S.role === 'owner' ? '<button type="button" id="btn-push-send" class="ghost" style="align-self:flex-start;font-size:.875rem">📣 إرسال إشعار للمشتركين</button>' : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
        <h3 style="font-size:1rem;color:var(--gold)">🎉 المناسبات القادمة (${upcoming.length})</h3>
        ${canEvents() ? '<button type="button" data-ea="1" style="font-size:.875rem;padding:4px 10px">➕ مناسبة جديدة</button>' : ''}
      </div>

      ${upcoming.length ? upcoming.map(e => renderEvCard(e, false)).join('') : '<p class="sub" style="padding:10px 0;text-align:center">لا توجد مناسبات قادمة مجدولة حالياً.</p>'}

      ${pastEvents.length ? `
        <details style="margin-top:10px">
          <summary style="font-size:.9rem;color:var(--mut);cursor:pointer">📜 أرشيف المناسبات السابقة (${pastEvents.length})</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
            ${pastEvents.map(e => renderEvCard(e, true)).join('')}
          </div>
        </details>
      ` : ''}
    </div>`;

  showInfo(html);

  const pb = $('#profile-body');
  if (!pb) return;

  pb.querySelectorAll('[data-evopen]').forEach(b => {
    b.onclick = () => {
      const x = S.events.find(z => String(z.id) === String(b.dataset.evopen));
      if (x) evDetails(x);
    };
  });

  pb.querySelectorAll('[data-ev-wa]').forEach(b => {
    b.onclick = () => {
      const x = S.events.find(z => String(z.id) === String(b.dataset.evWa));
      if (x) shareEventWhatsapp(x);
    };
  });

  const notifBtn = $('#btn-enable-notif'); /* fix30: كان يأخذ الإذن ويقول «تم» بلا تسجيل الجهاز — يفتح نافذة التسجيل نفسها */
  if (notifBtn) notifBtn.onclick = () => openWebPushModal();
  const sendBtn = $('#btn-push-send'); if (sendBtn) sendBtn.onclick = () => verifyOwner2FA(openPushSend);
}
function eventForm(e) {
  openForm(e ? 'تعديل مناسبة' : 'إضافة مناسبة', [
    { k: 'title', label: 'عنوان المناسبة', val: e?.title, req: true },
    { k: 'date', label: 'موعد المناسبة', type: 'cal', time: true, sys: 'g', val: e ? localDT(e.event_date) : '' },
    { k: 'place', label: 'المكان', val: e?.location_name }, { k: 'url', label: 'رابط الخريطة (اختياري)', val: e?.location_url, type: 'url' },
    { k: 'desc', label: 'النوع والتفاصيل (السطر الأول: النوع — المستضيف)', val: e?.description, type: 'area' },
    { k: 'doccode', label: 'رمز توثيق المناسبة (اختياري، 6 خانات فأكثر — يُعطى لصاحبها ليضيف الصور والفيديو والحكاية بنفسه)', val: e?.doc_code || '' }], async d => {
    const url = d.url.trim(); if (url && !/^https?:\/\//.test(url)) throw new Error('رابط الخريطة يجب أن يبدأ بـ http');
    if (!d.date) throw new Error('اختر موعد المناسبة من التقويم');
    if (d.doccode.trim() && d.doccode.trim().length < 6 && d.doccode.trim() !== (e?.doc_code || '')) throw new Error('رمز التوثيق 6 خانات على الأقل');
    const when = new Date(d.date);
    const v = { title: d.title.trim(), event_date: when.toISOString(), location_name: d.place.trim() || null, location_url: url || null, description: d.desc.trim() || null };
    await op('secure_save_event', { p_id: e?.id ?? null, p_title: v.title, p_event_date: v.event_date, p_location_name: v.location_name, p_location_url: v.location_url, p_description: v.description, p_doc_code: d.doccode.trim(), p_passcode: S.code },
      () => { if (e) Object.assign(e, v); else S.events.push({ id: 'e' + Date.now(), ...v }); });
    if (!CFG.DEMO) await refresh(); showEvent(); eventsList();
  }, 'حفظ', e && { msg: `حذف المناسبة «${e.title}»؟`, run: () => delEventNow(String(e.id)) });
}
async function delEventNow(id) { await op('secure_delete_event', { event_id: id, passcode: S.code }, () => { S.events = S.events.filter(x => String(x.id) !== id); }); if (!CFG.DEMO) await refresh(); showEvent(); eventsList(); }
async function delEvent(id) {
  const e = S.events.find(x => String(x.id) === id); if (!e || !await confirmDlg(`حذف المناسبة «${e.title}»؟`)) return;
  try { await delEventNow(id); } catch (err) { toast(err.message); }
}
const CORR_FIELDS = [['full_name', 'الاسم الكامل'], ['nickname', 'الكنية'], ['gender', 'الجنس'], ['is_alive', 'الحالة'], ['birth_year_text', 'سنة الميلاد'], ['death_year_text', 'سنة الوفاة'], ['city', 'المدينة'], ['phone', 'الهاتف'], ['achievement_badge', 'الشارة'], ['badge_is_job', 'نوع الشارة'], ['birth_order', 'الترتيب بين الأبناء'], ['wife_mother_id', 'الأم'], ['biography_story', 'النبذة']];
const corrFieldLabel = k => (CORR_FIELDS.find(([v]) => v === k) || [, k])[1];
function memberFieldText(m, k) {
  if (!m) return '—';
  if (k === 'gender') return isFemale(m) ? 'أنثى' : 'ذكر';
  if (k === 'is_alive') return m.is_alive === false ? (isFemale(m) ? 'متوفاة' : 'متوفى') : (isFemale(m) ? 'حية' : 'حي');
  if (k === 'badge_is_job') return m.achievement_badge ? (m.badge_is_job ? 'وظيفة' : 'شارة') : '—';
  if (k === 'wife_mother_id') return S.byId.get(m.wife_mother_id)?.full_name || '—';
  const v = m[k];
  return v == null || v === '' ? '—' : String(v);
}
function corrValueText(field, val) {
  if (field === 'gender') return val === 'female' ? 'أنثى' : 'ذكر';
  if (field === 'is_alive') return val ? 'حي' : 'متوفى';
  if (field === 'badge_is_job') return val ? 'وظيفة' : 'شارة';
  return val == null || val === '' ? '—' : String(val);
}
function suggestForm(targetId) {
  const fixed = S.byId.get(targetId) || null;
  /* ann101: أسماء القائمة ثلاثية/رباعية عبر سلسلة الآباء (cardLongName) بدل الاسم المخزون وحده — حتى لا يلتبس المتشابهون */
  const memOpts = [...S.members].filter(m => !m.name_masked).sort(byName).map(m => [m.id, cardLongName(m)]);
  openForm(fixed ? 'رسالة بخصوص ' + fixed.full_name : 'مقترح / استفسار / طلب تعديل', [
    { k: 'rtype', label: 'نوع الرسالة', type: 'select', opts: [['suggestion', '💡 مقترح'], ['inquiry', '❓ استفسار'], ['correction', '✏️ طلب تعديل معلومة'], ['complaint', '🗣️ شكوى']] },
    ...(fixed ? [] : [{ k: 'member', label: 'العضو المقصود (لطلب التعديل)', type: 'select', opts: [['', '— اختر العضو —'], ...memOpts] }]),
    { k: 'cfield', label: 'الحقل المراد تعديله', type: 'select', opts: CORR_FIELDS },
    { type: 'raw', html: '<p class="sub" id="sg-cur"></p>' },
    { k: 'newval', label: 'القيمة الجديدة' },
    { k: 'newgender', label: 'القيمة الجديدة', type: 'select', opts: [['male', 'ذكر'], ['female', 'أنثى']] },
    { k: 'newalive', label: 'القيمة الجديدة', type: 'select', opts: [['1', 'حي'], ['0', 'متوفى']] },
    { k: 'newbkind', label: 'القيمة الجديدة', type: 'select', opts: [['badge', 'شارة (تميز/تكريم)'], ['job', 'وظيفة']] },
    { k: 'note', label: 'التفاصيل (نص الرسالة، أو سبب التعديل)', type: 'area' },
    { k: 'frommember', label: 'هل اسمك موجود بالشجرة؟ اختره لتوثيق هويتك (اختياري)', type: 'select', opts: [['', '—'], ...memOpts] },
    { k: 'from', label: 'اسمك الكامل (إلزامي — لا تُقبل الرسائل مجهولة الاسم)', req: true }], async d => {
    const from = (d.from || '').trim();
    if (from.length < 2) throw new Error('اكتب اسمك الكامل — لا تُقبل الرسائل بدون اسم المُرسل');
    const fm = d.frommember ? S.byId.get(d.frommember) : null;
    const base = { from, from_member_id: fm?.id || null, from_member_name: fm?.full_name || null };
    const note = (d.note || '').trim() || null;
    let type = d.rtype, target = fixed?.id || null, data;
    if (type === 'correction') {
      target = fixed?.id || d.member || null;
      if (!target) throw new Error('اختر العضو المقصود بطلب التعديل');
      const field = d.cfield;
      const new_value = field === 'gender' ? d.newgender : field === 'is_alive' ? (d.newalive === '1') : field === 'badge_is_job' ? (d.newbkind === 'job') : (d.newval || '').trim();
      if (field !== 'gender' && field !== 'is_alive' && field !== 'badge_is_job' && !new_value && !['nickname', 'city', 'biography_story', 'death_year_text', 'phone', 'achievement_badge', 'wife_mother_id'].includes(field))
        throw new Error('اكتب القيمة الجديدة');
      data = { ...base, field, field_label: corrFieldLabel(field), new_value, note };
    } else {
      if (!note) throw new Error('اكتب نص الرسالة');
      data = { ...base, note };
    }
    await op('submit_suggestion', { p_code: S.code || null, p_target_member_id: target, p_request_type: type, p_proposed_data: data },
      () => { (S.demoSug ||= []).push({ id: 's' + Date.now(), target_member_id: target, request_type: type, proposed_data: data, created_at: new Date().toISOString() }); });
    toast('شكراً لك، وصلت رسالتك وسيراجعها المسؤول.');
  });
  const F = n => document.querySelector(`#form-fields [name=${n}]`);
  const row = n => F(n)?.closest('.fl');
  const typeSel = F('rtype'), fldSel = F('cfield'), memSel = F('member'), cur = document.querySelector('#sg-cur');
  const sync = () => {
    const corr = typeSel.value === 'correction';
    [['member', !!memSel], ['cfield', 1], ['newval', 1], ['newgender', 1], ['newalive', 1], ['newbkind', 1]].forEach(([n, has]) => { if (!has) return; const el = F(n); el.disabled = !corr; if (row(n)) row(n).style.display = corr ? '' : 'none'; });
    if (cur) cur.style.display = corr ? '' : 'none';
    if (!corr) return;
    const fld = fldSel.value;
    const show = fld === 'gender' ? 'newgender' : fld === 'is_alive' ? 'newalive' : fld === 'badge_is_job' ? 'newbkind' : 'newval';
    ['newval', 'newgender', 'newalive', 'newbkind'].forEach(n => { if (row(n)) row(n).style.display = n === show ? '' : 'none'; F(n).disabled = n !== show; });
    const m = S.byId.get(fixed?.id || memSel?.value || '');
    if (cur) cur.textContent = m ? `القيمة الحالية لـ«${corrFieldLabel(fld)}»: ${memberFieldText(m, fld)}` : '';
  };
  typeSel.addEventListener('change', sync); fldSel.addEventListener('change', sync); if (memSel) memSel.addEventListener('change', sync);
  /* ann100: اختيار الاسم من الشجرة (أعلى) يملأ خانة «اسمك الكامل» أدناه مباشرة فلا حاجة لكتابته */
  F('frommember')?.addEventListener('change', () => { const m = S.byId.get(F('frommember').value || ''); if (m && F('from')) F('from').value = cardLongName(m); });
  sync();
}
async function inboxBadge() {
  const b = $('#inbox-badge'), d = $('#menu-dot');
  if (!b) return;
  if (CFG.DEMO || !hasPerm('settings.inbox') || !S.code) { b.hidden = true; if (d) d.hidden = true; return; }
  try {
    const r = await rpc('list_suggestions', { p_passcode: S.code });
    const n = r.success ? (r.items || []).filter(x => (x.status || 'pending') === 'pending').length : 0;
    b.textContent = n; b.hidden = !n; if (d) d.hidden = !n;
  } catch (e) { console.warn('[almatarid]', e); b.hidden = true; if (d) d.hidden = true; }
}
const REQ_TYPES = { suggestion: '💡 مقترح', inquiry: '❓ استفسار', correction: '✏️ طلب تعديل معلومة', complaint: '🗣️ شكوى' };
async function inbox() {
  if (S.role !== 'owner' && !hasPerm('settings.inbox')) { toast('صندوق الاقتراحات للمالك ومن له صلاحيته فقط.'); return; }
  $('.more').open = false;
  let items;
  if (CFG.DEMO) items = S.demoSug ||= [{ id: 's0', target_member_id: S.members[3]?.id, request_type: 'correction', proposed_data: { field: 'birth_year_text', field_label: 'سنة الميلاد', new_value: '1370هـ (الموافق 1950–1951م)', note: 'مثال: تصحيح سنة الميلاد.', from: 'زائر تجريبي' } }];
  else { const r = await rpc('list_suggestions', { p_passcode: S.code }); if (!r.success) return toast(r.message); items = r.items; }
  const rowHtml = s => {
    const m = S.byId.get(s.target_member_id), pd = s.proposed_data || {};
    const structured = s.request_type === 'correction' && !!pd.field;
    let detail = '';
    if (structured) detail += `<small>الحقل: ${esc(pd.field_label || corrFieldLabel(pd.field))} — الحالي: «${esc(memberFieldText(m, pd.field))}» ← المقترح: «${esc(corrValueText(pd.field, pd.new_value))}»</small>`;
    if (pd.note) detail += `<small>${esc(pd.note)}</small>`;
    detail += pd.from ? `<small>المُرسل: ${esc(pd.from)}${pd.from_member_name ? ' (بالشجرة: ' + esc(pd.from_member_name) + ')' : ''}</small>` : '<small>المُرسل: غير معروف (رسالة قديمة)</small>';
    const st = s.status || 'pending';
    const stTxt = st === 'applied' ? `<small style="color:var(--green)">✅ اعتُمد وطُبّق${s.decided_at ? ' · ' + dayHj(s.decided_at) : ''} — محفوظ بالأرشيف</small>`
      : st === 'rejected' ? `<small style="color:#fb7185">مؤرشف كمرفوض${s.decided_at ? ' · ' + dayHj(s.decided_at) : ''}</small>` : '';
    const btns = st !== 'pending' ? stTxt
      : structured
      ? `${m ? `<button class="x" data-so="${esc(m.id)}">فتح</button>` : ''}${S.role === 'owner' ? `<button class="x" data-sa="${esc(s.id)}">اعتماد وتطبيق ✅</button>` : '<small>التطبيق للمالك</small>'}<button class="x" data-sd="${esc(s.id)}">رفض وأرشفة</button>`
      : `${m ? `<button class="x" data-so="${esc(m.id)}">فتح</button>` : ''}<button class="x" data-sd="${esc(s.id)}">أرشفة ✓</button>`;
    return `<div class="evrow"><div><b>${REQ_TYPES[s.request_type] || '💡 مقترح'}${m ? ' — ' + esc(m.full_name) : ''}</b>${detail}</div><span>${btns}</span></div>`;
  };
  const pend = items.filter(x => (x.status || 'pending') === 'pending').length;
  showInfo(`<h2>${S.role === 'owner' ? '📥 صندوق الاقتراحات والشكاوى — للمالك فقط' : '📥 صندوق الاقتراحات والشكاوى'}</h2><p class="sub">الكل: ${items.length} · جديدة: ${pend} · مؤرشفة: ${items.length - pend} — لا يُحذف أي طلب أبداً</p>${items.map(rowHtml).join('') || '<p class="sub">لا توجد رسائل بعد.</p>'}`);
}
async function applySuggestion(id) {
  if (!await confirmDlg('اعتماد هذا التعديل وتطبيقه مباشرة على بيانات العضو؟')) return;
  try {
    await op('secure_apply_suggestion', { p_suggestion_id: id, p_passcode: S.code }, () => {
      const s = (S.demoSug || []).find(x => String(x.id) === String(id));
      if (s?.proposed_data?.field) { const m = S.byId.get(s.target_member_id); if (m) m[s.proposed_data.field] = s.proposed_data.new_value; }
      const dx = (S.demoSug || []).find(x => String(x.id) === String(id)); if (dx) dx.status = 'applied';
    });
    if (!CFG.DEMO) await refresh();
    await inbox(); inboxBadge(); toast('تم اعتماد التعديل وتطبيقه ✅');
  } catch (err) { toast(err.message); }
}
async function delSuggestion(id) {
  if (!await confirmDlg('أرشفة هذا الطلب؟ سيبقى محفوظاً في الصندوق نهائياً ولن يُحذف.')) return;
  try { await op('secure_reject_suggestion', { p_suggestion_id: id, p_passcode: S.code }, () => { const x = (S.demoSug || []).find(z => String(z.id) === String(id)); if (x) x.status = 'rejected'; }); await inbox(); inboxBadge(); }
  catch (err) { toast(err.message); }
}
$('#profile-body').addEventListener('click', e => {
  const b = e.target.closest('[data-ee],[data-ed],[data-ea],[data-sg],[data-sd],[data-so],[data-sa]'); if (!b) return;
  const D = b.dataset, cur = $('#profile-body').dataset.id;
  if ('ea' in D) { $('#profile').close(); eventForm(); }
  else if ('ee' in D) { $('#profile').close(); eventForm(S.events.find(x => String(x.id) === D.ee)); }
  else if ('ed' in D) delEvent(D.ed);
  else if ('sg' in D) { $('#profile').close(); suggestForm(cur || null); }
  else if ('sd' in D) delSuggestion(D.sd);
  else if ('sa' in D) applySuggestion(D.sa);
  else if ('so' in D) profile(D.so);
});
$('#m-events').onclick = () => { $('.more').open = false; eventsList(); };
$('#m-suggest').onclick = () => { $('.more').open = false; suggestForm(null); };
$('#m-inbox').onclick = inbox;
$('#empty').addEventListener('click', e => { if (e.target.id === 'add-root') memberForm(null, null); });

/* ---------- أقسام الاستعراض: الأسماء، المدن، الشرف، القرابة، التصدير ---------- */
const nameBtn = m => m.name_masked ? '' : `<button class="nl" data-so="${esc(m.id)}">${esc(m.full_name)} <small>${T('genWord')} ${gen(m)}${cityOf(m) && !livingHidden(m) ? ' · ' + esc(cityOf(m)) : ''}</small></button>`;
const byName = (a, b) => a.full_name.localeCompare(b.full_name, 'ar');
const menuClose = fn => () => { $('.more').open = false; fn(); };

function namesList(q = '') {
  const gOnly = kinGenderOnly(q);
  const n = stripKin(norm(q)), L = S.members.filter(m => !m.name_masked && (gOnly ? m.gender === gOnly : (!n || stripKin(norm(m.full_name)).includes(n) || stripKin(norm(m.nickname)).includes(n) || stripKin(norm(cardLongName(m))).includes(n)))).sort(byName);
  if (!$('#nsrch')) showInfo(`<h2>جميع الأسماء</h2><input id="nsrch" type="search" placeholder="ابحث في الأسماء" autocomplete="off"><p class="sub" id="ncount"></p><div id="nlist"></div>`);
  const _masked = S.members.filter(m => m.name_masked).length; $('#ncount').textContent = `${L.length} من ${S.members.length}` + (_masked ? ` (منها ${_masked} اسماً مقنّعاً لا يظهر)` : '');
  $('#nlist').innerHTML = L.map(nameBtn).join('') || '<p class="sub">' + T('noResults') + '</p>'; /* تقرير 18 ديسمبر — البند 15: بلا قصّ للقائمة */
}
$('#profile-body').addEventListener('input', e => { if (e.target.id === 'nsrch') namesList(e.target.value); });
$('#m-names').onclick = menuClose(() => { $('#profile-body').innerHTML = ''; namesList(); $('#nsrch').focus(); });
$('#m-genstep').onclick = menuClose(() => { setPrefHidden('alm_genstep', !prefHidden('alm_genstep')); syncToggles(); });
$('#m-stats').onclick = menuClose(() => { setPrefHidden('alm_stats', !prefHidden('alm_stats')); syncToggles(); });
$('#m-ctl').onclick = menuClose(() => { setPrefHidden('alm_ctl', !prefHidden('alm_ctl')); syncToggles(); });
$('#m-branchbar').onclick = menuClose(() => toggleBranchBar());

/* ---------- خريطة انتشار العائلة والمدن (فرع تجربة) ---------- */
const CITY_COORDS = {
  'النماص': { x: 222, y: 394, reg: 'منطقة عسير (الموطن الأصلي للأسرة)', origin: true },
  'تنومة': { x: 223, y: 398, reg: 'منطقة عسير' },
  'أبها': { x: 232, y: 420, reg: 'منطقة عسير' },
  'خميس مشيط': { x: 238, y: 418, reg: 'منطقة عسير' },
  'بيشة': { x: 235, y: 368, reg: 'منطقة عسير' },
  'الباحة': { x: 205, y: 368, reg: 'منطقة الباحة' },
  'بلجرشي': { x: 206, y: 372, reg: 'منطقة الباحة' },
  'الطائف': { x: 175, y: 330, reg: 'منطقة مكة المكرمة' },
  'مكة المكرمة': { x: 160, y: 327, reg: 'منطقة مكة المكرمة' },
  'جدة': { x: 141, y: 322, reg: 'منطقة مكة المكرمة' },
  'رابغ': { x: 136, y: 285, reg: 'منطقة مكة المكرمة' },
  'الليث': { x: 168, y: 363, reg: 'منطقة مكة المكرمة' },
  'القنفذة': { x: 193, y: 394, reg: 'منطقة مكة المكرمة' },
  'الجموم': { x: 156, y: 321, reg: 'منطقة مكة المكرمة' },
  'المدينة المنورة': { x: 153, y: 236, reg: 'منطقة المدينة المنورة' },
  'ينبع': { x: 111, y: 247, reg: 'منطقة المدينة المنورة' },
  'العلا': { x: 107, y: 173, reg: 'منطقة المدينة المنورة' },
  'خيبر': { x: 144, y: 200, reg: 'منطقة المدينة المنورة' },
  'الحناكية': { x: 177, y: 224, reg: 'منطقة المدينة المنورة' },
  'المهد': { x: 187, y: 265, reg: 'منطقة المدينة المنورة' },
  'بدر': { x: 130, y: 256, reg: 'منطقة المدينة المنورة' },
  'وادي الفرع': { x: 156, y: 270, reg: 'منطقة المدينة المنورة' },
  'العيص': { x: 108, y: 223, reg: 'منطقة المدينة المنورة' },
  'الرياض': { x: 346, y: 229, reg: 'منطقة الرياض' },
  'الخرج': { x: 363, y: 246, reg: 'منطقة الرياض' },
  'الدوادمي': { x: 284, y: 235, reg: 'منطقة الرياض' },
  'المجمعة': { x: 309, y: 194, reg: 'منطقة الرياض' },
  'الزلفي': { x: 295, y: 182, reg: 'منطقة الرياض' },
  'شقراء': { x: 307, y: 213, reg: 'منطقة الرياض' },
  'وادي الدواسر': { x: 296, y: 354, reg: 'منطقة الرياض' },
  'الأفلاج': { x: 347, y: 301, reg: 'منطقة الرياض' },
  'حوطة بني تميم': { x: 350, y: 264, reg: 'منطقة الرياض' },
  'الدمام': { x: 440, y: 181, reg: 'المنطقة الشرقية' },
  'الخبر': { x: 442, y: 185, reg: 'المنطقة الشرقية' },
  'الظهران': { x: 440, y: 186, reg: 'المنطقة الشرقية' },
  'الجبيل': { x: 427, y: 162, reg: 'المنطقة الشرقية' },
  'الأحساء': { x: 425, y: 209, reg: 'المنطقة الشرقية' },
  'القطيف': { x: 437, y: 175, reg: 'المنطقة الشرقية' },
  'حفر الباطن': { x: 326, y: 120, reg: 'المنطقة الشرقية' },
  'تبوك': { x: 70, y: 121, reg: 'منطقة تبوك' },
  'ضباء': { x: 46, y: 152, reg: 'منطقة تبوك' },
  'الوجه': { x: 67, y: 184, reg: 'منطقة تبوك' },
  'أملج': { x: 89, y: 220, reg: 'منطقة تبوك' },
  'تيماء': { x: 124, y: 143, reg: 'منطقة تبوك' },
  'حائل': { x: 210, y: 146, reg: 'منطقة حائل' },
  'بريدة': { x: 272, y: 181, reg: 'منطقة القصيم' },
  'عنيزة': { x: 272, y: 189, reg: 'منطقة القصيم' },
  'الرس': { x: 259, y: 195, reg: 'منطقة القصيم' },
  'عرعر': { x: 192, y: 45, reg: 'منطقة الحدود الشمالية' },
  'سكاكا': { x: 169, y: 74, reg: 'منطقة الجوف' },
  'القريات': { x: 91, y: 34, reg: 'منطقة الجوف' },
  'جازان': { x: 234, y: 459, reg: 'منطقة جازان' },
  'صبيا': { x: 235, y: 451, reg: 'منطقة جازان' },
  'نجران': { x: 276, y: 442, reg: 'منطقة نجران' }
};

function openCityMap(selectedCity = null, viewMode = 'map') {
  const g = new Map(), cityCanon = new Map(), mapped = S.members.filter(m => m.gender === 'male'); /* fix74: مدن الإناث لا تدخل الخريطة */
  for (const m of mapped) {
    const raw = (m.city || '').trim() || 'غير محددة';
    const c = cityCanon.get(normAr(raw)) || raw; cityCanon.set(normAr(raw), c);
    (g.get(c) || g.set(c, []).get(c)).push(m);
  }
  const total = mapped.length || 1;
  const specified = [...g.entries()].filter(([c]) => c !== 'غير محددة');
  const sorted = [...g.entries()].sort((a, b) => b[1].length - a[1].length);
  const topCityEntry = sorted.find(([c]) => c !== 'غير محددة') || sorted[0] || ['لا توجد', []];
  const originMembers = g.get('النماص') || [];
  const foreignMembers = g.get('خارج المملكة') || [];
  const unkMembers = g.get('غير محددة') || [];
  
  let sel = selectedCity;
  if (!sel || !g.has(sel)) {
    sel = g.has('النماص') ? 'النماص' : topCityEntry[0];
  }
  const activeList = g.get(sel) || [];
  const activeCoord = CITY_COORDS[sel] || null;

  let mapPins = '';
  for (const [c, L] of g.entries()) {
    const coord = CITY_COORDS[c];
    if (!coord) continue;
    const isSel = c === sel;
    const isOrigin = !!coord.origin;
    const r = Math.min(18, Math.max(8, 7 + Math.sqrt(L.length) * 2.6));
    mapPins += `
      <g class="city-pin-group ${isSel ? 'active' : ''} ${isOrigin ? 'is-origin' : ''}" data-city-pin="${esc(c)}" tabindex="0" role="button" aria-label="${esc(c)}" style="cursor:pointer">
        <circle class="pin-pulse" cx="${coord.x}" cy="${coord.y}" r="${r + 7}"></circle>
        <circle class="pin-dot" cx="${coord.x}" cy="${coord.y}" r="${r}"></circle>
        <text class="pin-count" x="${coord.x}" y="${coord.y + 4}">${L.length}</text>
        <text class="pin-label" x="${coord.x}" y="${coord.y - r - 4}">${isOrigin ? '👑 ' : ''}${esc(c)}</text>
      </g>`;
  }

  const mapSvg = `
    <div class="city-map-container">
      <svg class="city-map-svg" viewBox="0 0 540 500" aria-label="خريطة انتشار أسرة آل مطارد في المملكة">
        <rect width="100%" height="100%" class="map-sea" rx="14"></rect>
        <text x="75" y="380" class="sea-lbl">البحر الأحمر</text>
        <text x="445" y="125" class="sea-lbl">الخليج العربي</text>
        <path class="map-land" d="
          M 45,75 L 75,50 L 85,30 L 140,32 L 195,42 L 260,65 L 325,80 L 375,95 L 395,110
          Q 425,145 425,160 Q 448,175 445,185 Q 430,225 435,240 Q 470,295 475,305
          L 460,420 L 360,435 L 276,448 L 232,470
          Q 215,440 195,400 Q 180,380 170,365 Q 155,340 140,322 Q 130,305 136,285
          Q 120,265 111,247 Q 100,230 90,220 Q 80,200 70,185 Q 55,165 50,150 Z
        "></path>
        <path class="map-region-line" d="M 170,365 Q 230,380 340,340"></path>
        <path class="map-region-line" d="M 136,285 Q 260,260 435,240"></path>
        <path class="map-region-line" d="M 111,247 Q 240,170 375,95"></path>
        <text x="346" y="248" class="reg-hint">الوسطى</text>
        <text x="145" y="295" class="reg-hint">الغربية</text>
        <text x="215" y="415" class="reg-hint">عسير</text>
        <text x="430" y="200" class="reg-hint">الشرقية</text>
        <text x="140" y="110" class="reg-hint">الشمالية</text>
        ${mapPins}
      </svg>
      <div class="map-legend">
        <span><i class="lg-dot origin"></i> النماص (موطن الأسرة)</span>
        <span><i class="lg-dot"></i> مدن انتشار العائلة</span>
      </div>
    </div>`;

  const chipsHtml = sorted.map(([c, L]) => {
    const isSel = c === sel;
    const isOrigin = c === 'النماص';
    return `<button type="button" class="city-chip ${isSel ? 'active' : ''} ${isOrigin ? 'origin' : ''}" data-pick-city="${esc(c)}">${isOrigin ? '👑 ' : '📍 '}${esc(c)} <span class="cnum">${L.length}</span></button>`;
  }).join('');

  const males = activeList.filter(m => !isFemale(m)).length;
  const alive = activeList.filter(m => m.is_alive !== false).length;
  const dead = activeList.filter(m => m.is_alive === false).length;
  const pct = Math.round((activeList.length / total) * 100);

  const detailHtml = `
    <div class="city-detail-box">
      <div class="city-detail-header">
        <div>
          <h3>${sel === 'النماص' ? '👑 ' : '📍 '}<b>${esc(sel)}</b> <span class="city-badge">${activeList.length} ${fardW(activeList.length)} (${pct}%)</span></h3>
          <p class="sub">${activeCoord ? activeCoord.reg : (sel === 'خارج المملكة' ? 'مبتعثون ومقيمون خارج المملكة' : (sel === 'غير محددة' ? 'أفراد لم تُسجل مدنهم بعد' : 'مدينة موثقة'))}</p>
        </div>
      </div>
      <div class="city-mini-stats">
        <span title="ذكور">👨 <b>${males}</b></span>
        <span title="أحياء">🌱 <b>${alive}</b></span>
        ${dead ? `<span title="متوفون">🕊️ <b>${dead}</b></span>` : ''}
      </div>
      <input type="search" id="city-filter-q" class="city-search-input" placeholder="ابحث بين أفراد ${esc(sel)}…" autocomplete="off">
      <div id="city-members-container" class="city-members-box">
        ${activeList.sort(byName).map(nameBtn).join('')}
      </div>
    </div>`;

  const listViewHtml = `
    <div class="city-list-view">
      ${sorted.map(([c, L]) => {
        const p = Math.round((L.length / total) * 100);
        const isO = c === 'النماص';
        return `
          <details class="city-list-item" ${c === sel ? 'open' : ''}>
            <summary>
              <div class="cli-title">
                <b>${isO ? '👑 ' : '📍 '}${esc(c)}</b>
                <div class="cli-bar"><div class="cli-bar-fill ${isO ? 'origin' : ''}" style="width:${Math.max(p, 4)}%"></div></div>
              </div>
              <span class="cli-count">${L.length} <small>(${p}%)</small></span>
            </summary>
            <div class="cli-body">
              ${L.sort(byName).map(nameBtn).join('')}
            </div>
          </details>`;
      }).join('')}
    </div>`;

  const fullHtml = `
    <div class="city-feature-wrap">
      <div class="cf-header">
        <h2>🗺️ خريطة انتشار العائلة والمدن</h2>
        <p class="sub">${specified.length} مدينة موثقة · المدينة معروفة لـ${total - unkMembers.length} من ${total} من الرجال · مدن الإناث محمية</p>
      </div>

      <div class="cf-stats-bar">
        <div class="cfs-card origin">
          <small>موطن الأسرة (بنو عمرو)</small>
          <b>النماص</b>
          <span>${originMembers.length} ${fardW(originMembers.length)}</span>
        </div>
        <div class="cfs-card">
          <small>الأكثر عدداً</small>
          <b>${esc(topCityEntry[0])}</b>
          <span>${topCityEntry[1].length} ${fardW(topCityEntry[1].length)}</span>
        </div>
        <div class="cfs-card">
          <small>المدن الموثقة</small>
          <b>${specified.length}</b>
          <span>مدينة</span>
        </div>
        ${foreignMembers.length ? `
        <div class="cfs-card">
          <small>خارج المملكة</small>
          <b>${foreignMembers.length}</b>
          <span>فرد</span>
        </div>` : ''}
      </div>

      <div class="cf-view-toggle">
        <button type="button" class="cf-tab ${viewMode === 'map' ? 'active' : ''}" data-cf-view="map">🗺️ الخريطة التفاعلية</button>
        <button type="button" class="cf-tab ${viewMode === 'list' ? 'active' : ''}" data-cf-view="list">📋 قائمة المدن والتوزيع</button>
      </div>

      ${viewMode === 'map' ? `
        <div class="city-chips-scroller">
          ${chipsHtml}
        </div>
        ${mapSvg}
        ${detailHtml}
      ` : listViewHtml}
    </div>`;

  showInfo(fullHtml);

  const pb = $('#profile-body');
  if (!pb) return;

  pb.querySelectorAll('[data-cf-view]').forEach(btn => {
    btn.onclick = () => openCityMap(sel, btn.dataset.cfView);
  });

  pb.querySelectorAll('[data-city-pin]').forEach(el => {
    el.onclick = () => openCityMap(el.dataset.cityPin, 'map');
  });

  pb.querySelectorAll('[data-pick-city]').forEach(el => {
    el.onclick = () => openCityMap(el.dataset.pickCity, 'map');
  });

  const searchInput = $('#city-filter-q');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = stripKin(norm(searchInput.value.trim()));
      const filtered = activeList.filter(m => !q || stripKin(norm(m.full_name)).includes(q) || stripKin(norm(m.nickname || '')).includes(q));
      const box = $('#city-members-container');
      if (box) {
        box.innerHTML = filtered.length ? filtered.sort(byName).map(nameBtn).join('') : '<p class="sub" style="padding:10px 0;text-align:center">لا توجد أسماء مطابقة للبحث في هذه المدينة.</p>';
      }
    });
  }
}

$('#m-cities').onclick = menuClose(() => openCityMap());

/* ---------- صفحة إحصائيات العائلة الشاملة (فرع تجربة) ---------- */
function openFamilyStats() {
  const total = S.members.length || 1;
  const alive = S.members.filter(m => m.is_alive !== false).length;
  const dead = S.members.filter(m => m.is_alive === false).length;
  const males = S.members.filter(m => !isFemale(m)).length;
  const females = S.members.filter(m => isFemale(m)).length;
  const maxGen = Math.max(1, ...S.members.map(gen));
  
  const alivePct = Math.round((alive / total) * 100);
  const deadPct = 100 - alivePct;
  const malePct = Math.round((males / total) * 100);
  const femalePct = 100 - malePct;

  // توزيع الأجيال
  const genCounts = new Map();
  for (let g = 1; g <= maxGen; g++) genCounts.set(g, { total: 0, alive: 0, dead: 0 });
  for (const m of S.members) {
    const g = gen(m);
    if (!genCounts.has(g)) genCounts.set(g, { total: 0, alive: 0, dead: 0 });
    const itm = genCounts.get(g);
    itm.total++;
    if (m.is_alive === false) itm.dead++; else itm.alive++;
  }
  const maxGenTotal = Math.max(1, ...[...genCounts.values()].map(v => v.total));

  const genRowsHtml = [...genCounts.entries()].map(([g, d]) => {
    const p = Math.round((d.total / maxGenTotal) * 100);
    return `
      <div class="gen-bar-row">
        <div class="gen-bar-label">الجيل ${g}</div>
        <div class="gen-bar-track">
          <div class="gen-bar-fill" style="width:${Math.max(p, 4)}%"></div>
        </div>
        <div class="gen-bar-counts">
          <b>${d.total}</b> <small>(${d.alive} حي)</small>
        </div>
      </div>`;
  }).join('');

  // أكثر الأسماء الأولى تكراراً
  const nameCounts = new Map();
  for (const m of S.members) {
    if (m.name_masked) continue;
    const first = (m.first || m.full_name.split(' ')[0] || '').trim();
    if (first && first.length >= 2 && !['بن', 'بنت', 'آل'].includes(first)) {
      nameCounts.set(first, (nameCounts.get(first) || 0) + 1);
    }
  }
  const topNames = [...nameCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const topNamesHtml = topNames.map(([name, count]) => `
    <button type="button" class="top-name-pill" data-name-search="${esc(name)}" title="اضغط للبحث عن كل من يحمل اسم ${esc(name)} في المشجر">
      <b>${esc(name)}</b>
      <span>${count}</span>
    </button>
  `).join('');

  // الزوجات والعائلات المصاهرة
  const wivesTotal = S.wives.length;
  const wivesFromFamily = S.wives.filter(w => w.member_id).length;
  const wivesOutside = wivesTotal - wivesFromFamily;

  // حساب متوسط عدد الأبناء
  const fathers = S.members.filter(m => (S.kids.get(m.id) || []).length > 0);
  const totalKidsCount = fathers.reduce((sum, f) => sum + (S.kids.get(f.id) || []).length, 0);
  const avgKids = fathers.length ? (totalKidsCount / fathers.length).toFixed(1) : '—';

  // الشارات والإنجازات
  const badgeCounts = new Map();
  for (const m of S.members) {
    if (m.achievement_badge && !m.badge_is_job) {
      badgeCounts.set(m.achievement_badge, (badgeCounts.get(m.achievement_badge) || 0) + 1);
    }
  }
  const badgeList = [...badgeCounts.entries()].sort((a, b) => b[1] - a[1]);
  const totalBadges = badgeList.reduce((acc, [, c]) => acc + c, 0);
  const badgesHtml = badgeList.length ? badgeList.map(([badge, count]) => `
    <div class="bstat-item">
      <span>🏅 ${esc(badge)}</span>
      <b>${count}</b>
    </div>
  `).join('') : '<p class="sub">لا توجد شارات مسجلة بعد.</p>';

  // الفروع الرئيسية
  const rootsStats = (S.roots || []).map(r => {
    let count = 0;
    const q = [r.id];
    while (q.length) {
      const curId = q.shift();
      count++;
      const kids = S.kids.get(curId) || [];
      for (const k of kids) q.push(k.id);
    }
    return { root: r, count };
  }).sort((a, b) => b.count - a.count);

  const rootsHtml = rootsStats.map(({ root, count }) => {
    const p = Math.round((count / total) * 100);
    return `
      <div class="gen-bar-row">
        <div class="gen-bar-label" style="width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(root.full_name)}</div>
        <div class="gen-bar-track">
          <div class="gen-bar-fill" style="width:${Math.max(p, 4)}%;background:var(--gold)"></div>
        </div>
        <div class="gen-bar-counts">
          <b>${count}</b> <small>(${p}%)</small>
        </div>
      </div>`;
  }).join('');

  const html = `
    <div class="fstats-wrap">
      <div class="fstats-head">
        <h2>${T('stTitle')}</h2>
        <p class="sub">${T('stSub')}</p>
      </div>

      <!-- بطاقات رقمية كبرى -->
      <div class="fstats-cards">
        <div class="fsc gold">
          <div class="fsc-top"><span>${T('stTotal')}</span><span>👥</span></div>
          <div class="fsc-val">${total}</div>
          <div class="fsc-sub">${T('stGens').replace('{n}', maxGen)}</div>
        </div>
        <div class="fsc green">
          <div class="fsc-top"><span>${T('stAlive')}</span><span>🌱</span></div>
          <div class="fsc-val">${alive}</div>
          <div class="fsc-sub">${T('stAlivePct').replace('{n}', alivePct)}</div>
        </div>
        <div class="fsc blue">
          <div class="fsc-top"><span>${T('stMale')}</span><span>👨</span></div>
          <div class="fsc-val">${males}</div>
          <div class="fsc-sub">${T('stMalePct').replace('{n}', malePct)}</div>
        </div>
        <div class="fsc purple">
          <div class="fsc-top"><span>${T('stFemale')}</span><span>👩</span></div>
          <div class="fsc-val">${females}</div>
          <div class="fsc-sub">${T('stFemalePct').replace('{n}', femalePct)}</div>
        </div>
      </div>

      <!-- توزيع الحالة والحياة -->
      <div class="fstats-section">
        <div class="fstats-sec-title">
          <span>${T('stStatus')}</span>
          <small>${T('stAliveDead').replace('{a}', alive).replace('{d}', dead)}</small>
        </div>
        <div class="dist-bar-wrap">
          <div class="dist-bar">
            <div class="dist-segment" style="width:${alivePct}%;background:var(--green)" title="${T('stAliveLine')}${alive} (${alivePct}%)"></div>
            <div class="dist-segment" style="width:${deadPct}%;background:#64748b" title="${T('stDeadLine')}${dead} (${deadPct}%)"></div>
          </div>
          <div class="dist-labels">
            <span>${T('stAliveLine')}<b>${alive}</b> (${alivePct}%)</span>
            <span>${T('stDeadLine')}<b>${dead}</b> (${deadPct}%)</span>
          </div>
        </div>
      </div>

      <!-- توزيع الأجيال وتتابع الذرية -->
      <div class="fstats-section">
        <div class="fstats-sec-title">
          <span>${T('stGenSeq')}</span>
          <small>${T('stGensShort').replace('{n}', maxGen)}</small>
        </div>
        <div class="gen-bars-list">
          ${genRowsHtml}
        </div>
      </div>

      <!-- أكثر الأسماء شيوعاً بالأسرة -->
      <div class="fstats-section">
        <div class="fstats-sec-title">
          <span>${T('stNames')}</span>
          <small>${T('stNamesHint')}</small>
        </div>
        <div class="top-names-grid">
          ${topNamesHtml}
        </div>
      </div>

      <!-- الفروع الرئيسية للأسرة -->
      ${rootsStats.length > 1 ? `
      <div class="fstats-section">
        <div class="fstats-sec-title">
          <span>${T('stBranches')}</span>
          <small>${T('stBranchesN').replace('{n}', rootsStats.length)}</small>
        </div>
        <div class="gen-bars-list">
          ${rootsHtml}
        </div>
      </div>` : ''}

      <!-- المؤشرات الأسرية والمصاهرة -->
      <div class="fstats-cards">
        <div class="fsc">
          <div class="fsc-top"><span>${T('stAvgKids')}</span><span>👨‍👩‍👧‍👦</span></div>
          <div class="fsc-val">${avgKids}</div>
          <div class="fsc-sub">${T('stFathers').replace('{n}', fathers.length)}</div>
        </div>
        <div class="fsc">
          <div class="fsc-top"><span>${T('stWives')}</span><span>💍</span></div>
          <div class="fsc-val">${wivesTotal}</div>
          <div class="fsc-sub">${T('stWivesLine').replace('{a}', wivesFromFamily).replace('{b}', wivesOutside)}</div>
        </div>
      </div>

      <!-- الشارات ولوحة الإنجازات -->
      ${totalBadges ? `
      <div class="fstats-section">
        <div class="fstats-sec-title">
          <span>${T('stBadges')}</span>
          <small>${T('stBadgesN').replace('{n}', totalBadges)}</small>
        </div>
        <div class="badge-cloud">
          ${badgesHtml}
        </div>
      </div>` : ''}

    </div>`;

  showInfo(html);

  // ربط البحث السريع بالأسماء
  const pb = $('#profile-body');
  if (pb) {
    pb.querySelectorAll('[data-name-search]').forEach(btn => {
      btn.onclick = () => {
        $('#profile').close();
        const q = $('#q');
        if (q) {
          q.value = btn.dataset.nameSearch;
          q.dispatchEvent(new Event('input', { bubbles: true }));
          q.focus();
        }
      };
    });
  }
}

$('#m-fullstats').onclick = menuClose(() => openFamilyStats());

$('#m-honor').onclick = menuClose(() => {
  const g = new Map(); for (const m of S.members) if (m.achievement_badge && !m.badge_is_job) (g.get(m.achievement_badge) || g.set(m.achievement_badge, []).get(m.achievement_badge)).push(m);
  showInfo(`<h2>${T('honorTitle')}</h2>${[...g].map(([b, L]) => `<h3>${esc(b)} (${L.length})</h3>${L.sort(byName).map(nameBtn).join('')}`).join('') || '<p class="sub">' + T('honorEmpty') + '</p>'}`);
});
$('#m-rules').onclick = menuClose(() => openFamilyRules());
$('#m-biographies').onclick = menuClose(() => openNotablesBiographies());
$('#m-council-decrees').onclick = menuClose(() => openCouncilDecreesModal());
$('#m-council-summary').onclick = menuClose(() => openCouncilDecreesModal('summary'));
$('#m-family-fund').onclick = menuClose(() => openFamilyFundModal());

/* مستكشف القرابة: من النسب المسجّل؛ وما مرّ ببنت من بنات الأسرة يُسمّى من جهتها (أم، خال، ابن أخت)
   fix56: ألفاظ الأجيال البعيدة صحيحة بدل «جد الأب الأب…» و«ابن حفيد حفيد…» */
const gensAr = n => n === 1 ? 'جيل واحد' : n === 2 ? 'جيلان' : n <= 10 ? n + ' أجيال' : n + ' جيلاً';
function kinTerm(ca, da, cb, db) { // ca: a ثم آباؤه، وcb: b ثم آباؤه؛ الجد المشترك ca[da] = cb[db]
  const a = ca[0], F = isFemale, g = (m, f) => F(a) ? f : m;
  if (da === 0) {
    if (db === 1) return g('أب', 'أم');
    if (db === 2) return g('جد', 'جدة') + (F(cb[1]) ? ' لأم' : '');
    if (db === 3) return g('جد', 'جدة') + (F(cb[1]) ? ' الأم' : ' الأب');
    if (db === 4) return g('جد', 'جدة') + (F(cb[2]) ? ' الجدة' : ' الجد');
    return g('جد أعلى', 'جدة عليا') + ` (بينهما ${gensAr(db)})`;
  }
  if (db === 0) {
    if (da === 1) return g('ابن', 'بنت');
    if (da === 2) return F(ca[1]) ? g('ابن بنت', 'بنت بنت') : g('حفيد', 'حفيدة');
    if (da === 3) return g('ابن ', 'بنت ') + (F(ca[1]) ? 'حفيدة' : 'حفيد');
    return g('حفيد', 'حفيدة') + ` (بينهما ${gensAr(da)})`;
  }
  if (da === 1 && db === 1) return g('أخ', 'أخت');
  const uncle = (x, sib) => F(sib) ? (F(x) ? 'خالة' : 'خال') : (F(x) ? 'عمة' : 'عم'); // صلة x بذرية أخيه sib
  if (da === 1) {
    const w = uncle(a, cb[db - 1]);
    return db === 2 ? w : db === 3 ? w + (F(cb[1]) ? ' الأم' : ' الأب') : db === 4 ? w + (F(cb[2]) ? ' الجدة' : ' الجد') : `${w} أحد الأجداد (بينهما ${gensAr(db - 1)})`;
  }
  const child = g('ابن ', 'بنت '), link = F(ca[1]) ? 'بنت ' : 'ابن ';
  if (db === 1) {
    const sib = F(ca[da - 1]) ? 'أخت' : 'أخ';
    return da === 2 ? child + sib : da === 3 ? child + link + sib : `من ذرية ${sib}`;
  }
  const w = uncle(ca[da - 1], cb[db - 1]), side = F(cb[1]) ? ' الأم' : ' الأب';
  const males = !ca.slice(1, da).some(F) && !cb.slice(1, db).some(F);
  if (da === 2 && db === 2) return child + w;
  if (da === 2 && db === 3) return child + w + side;
  if (da === 3 && db === 2) return child + link + w;
  if (da === 3 && db === 3) return males ? child + 'عم من الدرجة الثانية' : child + link + w + side;
  const gap = Math.abs(da - db), deg = ` (الدرجة ${Math.min(da, db) - 1}${gap ? '، بفارق ' + gensAr(gap) : ''})`;
  return (males ? g('من أبناء العمومة', 'من بنات العمومة') : g('قريب من جهة البنات', 'قريبة من جهة البنات')) + deg;
}
/* fix75: نظير kinTerm بالإنجليزية بالفروع نفسها — التركيب العربي لا يُترجم قطعةً قطعة.
   n اسم الصلة (لخيارات اللعبة)، وs تتمّة «a is ___» و% موضع اسم b */
function kinTermEn(ca, da, cb, db) {
  const a = ca[0], F = isFemale, g = (m, f) => F(a) ? f : m, par = i => F(cb[i]) ? 'mother' : 'father';
  const the = n => ({ n, s: `the ${n} of %` }), of = (n, s) => ({ n, s });
  const ord = k => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][k] || k + 'th';
  const rel = (w, side) => of(`${w} of the ${side}`, `the ${w} of %’s ${side}`);
  if (da === 0) {
    const gp = g('grandfather', 'grandmother');
    if (db === 1) return the(g('father', 'mother'));
    if (db === 2) return the(F(cb[1]) ? 'maternal ' + gp : gp);
    if (db === 3) return rel(gp, par(1));
    if (db === 4) return rel(gp, 'grand' + par(2));
    const fm = g('forefather', 'foremother');
    return of(`${fm} (${db} generations apart)`, `a ${fm} of % (${db} generations apart)`);
  }
  if (db === 0) {
    const child = g('son', 'daughter'), gc = g('grandson', 'granddaughter');
    if (da === 1) return the(child);
    if (da === 2) return the(F(ca[1]) ? `daughter’s ${child}` : gc);
    if (da === 3) return F(ca[1]) ? of(`great-${gc} (through a granddaughter)`, `a great-${gc} of % (through a granddaughter)`) : of(`great-${gc}`, `a great-${gc} of %`);
    return of(`descendant (${da} generations apart)`, `a descendant of % (${da} generations apart)`);
  }
  if (da === 1 && db === 1) return the(g('brother', 'sister'));
  const uncle = (x, sib) => `${F(sib) ? 'maternal' : 'paternal'} ${F(x) ? 'aunt' : 'uncle'}`;
  if (da === 1) {
    const w = uncle(a, cb[db - 1]);
    if (db === 2) return the(w);
    if (db === 3) return rel(w, par(1));
    if (db === 4) return rel(w, 'grand' + par(2));
    return of(`${w} of a forefather (${db - 1} generations apart)`, `the ${w} of one of %’s forefathers (${db - 1} generations apart)`);
  }
  const child = g('son', 'daughter');
  if (db === 1) {
    const sis = F(ca[da - 1]), nn = g('nephew', 'niece');
    if (da === 2) return sis ? of(`${nn} (sister’s ${child})`, `the ${nn} of % (a sister’s ${child})`) : the(nn);
    if (da === 3) return sis ? of(`great-${nn} (through a sister)`, `a great-${nn} of % (through a sister)`) : of(`great-${nn}`, `a great-${nn} of %`);
    return of(`descendant of a ${sis ? 'sister' : 'brother'}`, `a descendant of %’s ${sis ? 'sister' : 'brother'}`);
  }
  const w = uncle(ca[da - 1], cb[db - 1]), side = par(1), via = F(ca[1]) ? ' (through a daughter)' : '', gc = g('grandson', 'granddaughter');
  const males = !ca.slice(1, da).some(F) && !cb.slice(1, db).some(F);
  if (da === 2 && db === 2) return of(`cousin (${w}’s ${child})`, `a cousin of % (${w}’s ${child})`);
  if (da === 2 && db === 3) return of(`${child} of the ${side}’s ${w}`, `the ${child} of the ${w} of %’s ${side}`);
  if (da === 3 && db === 2) return of(`${gc} of a ${w}${via}`, `the ${gc} of %’s ${w}${via}`);
  if (da === 3 && db === 3) return males ? of('second cousin', 'a second cousin of %') : of(`${gc} of the ${side}’s ${w}${via}`, `the ${gc} of the ${w} of %’s ${side}${via}`);
  const gap = Math.abs(da - db), k = ord(Math.min(da, db) - 1), c = `${k} cousin` + (gap ? ` ${gap === 1 ? 'once' : gap === 2 ? 'twice' : gap + ' times'} removed` : ''), art = /^e/.test(k) ? 'an' : 'a';
  return males ? of(c, `${art} ${c} of % (paternal line)`) : of(`relative through the daughters (${c})`, `a relative of % through the daughters (${c})`);
}
/* «x هو ___ لـ y» — الإنجليزية تُركَّب جملةً كاملة لاختلاف ترتيب الكلمات */
function kinLine(x, y, r) {
  if (!isEn()) return `<b>${x}</b> هو <b>${esc(r.term)}</b> لـ <b>${y}</b>`;
  const [pre, post] = r.en.s.split('%'), [, head, tail = ''] = pre.match(/^(.*?)( (?:of|as) .*)?$/);
  return `<b>${x}</b> is <b>${esc(head)}</b>${esc(tail)}<b>${y}</b>${esc(post)}`;
}
function relation(a, b) {  // «a هو ___ لـ b»
  if (a.id === b.id) return { term: 'نفس الشخص', en: { n: 'same person', s: 'the same person as %' } };
  const chain = m => { const c = [m]; for (let p = S.byId.get(m.father_id), i = 0; p && i < 40; p = S.byId.get(p.father_id), i++) c.push(p); return c; };
  const ca = chain(a), cb = chain(b), ids = new Set(cb.map(x => x.id)), da = ca.findIndex(x => ids.has(x.id));
  if (da < 0) return null;
  const L = ca[da], db = cb.findIndex(x => x.id === L.id);
  return { L, da, db, term: kinTerm(ca, da, cb, db), en: kinTermEn(ca, da, cb, db) };
}
/* fix88: الخؤولة والمصاهرة — تُحسب حيث الأم أو الزوجة من بنات الأسرة ومربوطة بسجلها في الشجرة. لا تظهر للزائر لأن الأم محمية عنه */
const motherRec = m => m.wife_mother_id ? S.wives.find(w => w.id === m.wife_mother_id) : null;
const motherIn = m => { const w = motherRec(m); return (w && w.member_id && S.byId.get(w.member_id)) || null; };
const spousesIn = m => S.wives.filter(w => w.marriage_status !== 'divorced').map(w => w.husband_id === m.id ? S.byId.get(w.member_id) : w.member_id === m.id ? S.byId.get(w.husband_id) : null).filter(Boolean);
const kinSeesMothers = () => !!S.role && S.role !== 'visitor';
function motherKin(a, b) {  // ما يكونه a لـ b من جهة أم b
  const mb = motherIn(b); if (!mb) return null;
  const A = `<b>${esc(kinLabel(a))}</b>`, B = `<b>${esc(kinLabel(b))}</b>`, M = `<b>${esc(kinLabel(mb))}</b>`, f = isFemale(a), L = (ar, english) => isEn() ? english : ar;
  if (a.id === mb.id) return L(`${A} أم ${B}`, `${A} is the mother of ${B}`);
  const r = relation(a, mb); if (!r) return null;
  if (r.da === 1 && r.db === 1) return L(`${A} ${f ? 'خالة' : 'خال'} ${B} (${f ? 'أخت' : 'أخو'} أمه ${M})`, `${A} is the maternal ${f ? 'aunt' : 'uncle'} of ${B} (${f ? 'sister' : 'brother'} of the mother, ${M})`);
  if (r.da === 0 && r.db === 1) return L(`${A} ${f ? 'جدة' : 'جد'} ${B} لأمه`, `${A} is the maternal grand${f ? 'mother' : 'father'} of ${B}`);
  if (r.da === 1 && r.db === 0) return a.father_id === b.father_id ? null : L(`${A} ${f ? 'أخت' : 'أخو'} ${B} لأمه`, `${A} is the maternal half-${f ? 'sister' : 'brother'} of ${B}`);
  if (r.da === 2 && r.db === 1) return L(`${A} ${f ? 'بنت' : 'ابن'} خال ${B}`, `${A} is a maternal cousin (child of an uncle) of ${B}`);
  return L(`${A} ${esc(r.term)} لـ ${M}، أم ${B}`, `${A} is ${esc(r.en.s.replace('%', ''))} ${M}, the mother of ${B}`);
}
function inLawKin(a, b) {
  const A = `<b>${esc(kinLabel(a))}</b>`, B = `<b>${esc(kinLabel(b))}</b>`, N = x => `<b>${esc(kinLabel(x))}</b>`, out = [], L = (ar, english) => isEn() ? english : ar;
  const sa = spousesIn(a), sb = spousesIn(b);
  if (sa.some(x => x.id === b.id)) return [L(`${A} ${isFemale(a) ? 'زوجة' : 'زوج'} ${B}`, `${A} is the ${isFemale(a) ? 'wife' : 'husband'} of ${B}`)];
  sa.forEach(s => { const r = relation(s, b); if (r && s.id !== b.id) out.push(L(`${A} ${isFemale(a) ? 'زوجة' : 'زوج'} ${N(s)}، و${N(s)} ${esc(r.term)} لـ ${B}`, `${A} is married to ${N(s)}, who is ${esc(r.en.s.replace('%', ''))} ${B}`)); });
  sb.forEach(t => { const r = relation(a, t); if (r && t.id !== a.id) out.push(L(`${A} ${esc(r.term)} لـ ${N(t)}، ${isFemale(t) ? 'زوجة' : 'زوج'} ${B}`, `${A} is ${esc(r.en.s.replace('%', ''))} ${N(t)}, the ${isFemale(t) ? 'wife' : 'husband'} of ${B}`)); });
  return out.slice(0, 3);
}
const extraKin = (a, b) => !kinSeesMothers() || a.id === b.id ? [] : [motherKin(a, b), motherKin(b, a), ...inLawKin(a, b)].filter(Boolean);
function kinMatAnswer(list, has) {
  if (!kinSeesMothers()) return 'الأمهات والخؤولة والمصاهرة تظهر لأفراد العائلة برمز الدخول.';
  const [a, b] = list, N = x => esc(kinLabel(x));
  if (a && b) {
    const r = relation(a, b), lines = [...(r ? [kinLine(N(a), N(b), r)] : []), ...extraKin(a, b)];
    return lines.length ? lines.map(x => '• ' + x).join('<br>') : 'لم أجد صلة مسجلة بينهما من جهة الآباء أو الأمهات أو المصاهرة.';
  }
  if (!a) return 'اكتب اسم الشخص مع اسم أبيه لأجيب.';
  if (has('خال', 'خاله', 'خالته', 'خاله؟', 'اخوال', 'خوال')) {
    const mm = motherIn(a);
    if (!mm) return `أم <b>${N(a)}</b> ${motherRec(a) ? 'من خارج الشجرة المربوطة، فلا يُعرف أخوالها منها' : 'غير مسجلة'}.`;
    const sib = (S.kids.get(mm.father_id) || []).filter(x => x.id !== mm.id), names = l => l.map(N).join('، ') || 'لا أحد مسجل';
    return `أخوال <b>${N(a)}</b>: ${names(sib.filter(x => !isFemale(x)))}<br>خالاته: ${names(sib.filter(isFemale))}`;
  }
  if (has('زوج', 'زوجه', 'زوجته', 'زوجها', 'نسيب', 'صهر', 'رحيم')) {
    const sp = isFemale(a) ? spousesIn(a).map(N) : S.wives.filter(w => w.husband_id === a.id && w.marriage_status !== 'divorced').map(w => w.member_id && S.byId.get(w.member_id) ? N(S.byId.get(w.member_id)) : esc(w.full_name));
    if (isFemale(a) && !sp.length && outHusband(a)) sp.push(esc(outHusband(a)));
    return `${isFemale(a) ? 'زوج' : 'زوجات'} <b>${N(a)}</b>: ${sp.join('، ') || 'غير مسجل'}`;
  }
  const mr = motherRec(a);
  return `أم <b>${N(a)}</b>: ${mr ? esc(mr.full_name) : 'غير مسجلة'}.`;
}
function kinView() {
  const A = $('#kin-a')?.value, B = $('#kin-b')?.value, a = S.byId.get(A), b = S.byId.get(B), out = $('#kin-out'); if (!out) return;
  if (!a || !b) return out.innerHTML = '<p class="sub">اختر شخصين لمعرفة صلة القرابة بينهما.</p>';
  const r1 = relation(a, b), r2 = relation(b, a);
  const more = extraKin(a, b), missing = kinSeesMothers() && a.id !== b.id ? [a, b].filter(x => !motherRec(x) && x.father_id) : [];
  const moreHtml = more.map(x => `<div>${x}</div>`).join('') + (missing.length ? `<small class="sub">أم ${missing.map(x => esc(kinLabel(x))).join(' و')} غير مسجلة، فلا تُحسب القرابة من جهتها.</small>` : '');
  out.innerHTML = r1 ? `<div class="kin"><div>${kinLine(esc(kinLabel(a)), esc(kinLabel(b)), r1)}</div>
    <div>${kinLine(esc(kinLabel(b)), esc(kinLabel(a)), r2)}</div>${r1.L ? `<small>الجد المشترك: ${esc(r1.L.full_name)}</small>` : ''}${moreHtml}</div>` : `<div class="kin"><p class="sub">لا يوجد جد مشترك من جهة الآباء.</p>${moreHtml}</div>`;
}
const kinLabel = m => m.name_masked ? 'ابنة الأسرة' + (S.byId.get(m.father_id) ? ' — بنت ' + cardName(S.byId.get(m.father_id)) : '') : m.full_name; /* تقرير 18 ديسمبر — البند 14: تمييز المقنّعات باسم الأب دون كشف الاسم */
$('#m-kin').onclick = menuClose(() => {
  const opt = S.members.slice().sort(byName).map(m => `<option value="${esc(m.id)}">${esc(kinLabel(m))} (${T('genWord')} ${gen(m)}${S.byId.get(S.byId.get(m.father_id)?.father_id) ? ' · ' + esc(S.byId.get(S.byId.get(m.father_id).father_id).full_name) : ''})</option>`).join('');
  showInfo(`<h2>🧭 مستكشف القرابة</h2><p class="sub">تُحسب من النسب المسجل في الشجرة، وهي تقريبية. تشمل الخؤولة والمصاهرة حيث سُجّلت الأم أو الزوجة من بنات الأسرة.</p>
    <label>الشخص الأول<div class="selrow"><input class="selfilter" type="search" placeholder="🔍 ابحث بالاسم…" data-tg="kin-a"><select id="kin-a"><option value="">اختر…</option>${opt}</select></div></label>
    <label>الشخص الثاني<div class="selrow"><input class="selfilter" type="search" placeholder="🔍 ابحث بالاسم…" data-tg="kin-b"><select id="kin-b"><option value="">اختر…</option>${opt}</select></div></label><div id="kin-out"></div>`); kinView();
  bindSelectSearch($('#kin-a'), document.querySelector('[data-tg="kin-a"]')); bindSelectSearch($('#kin-b'), document.querySelector('[data-tg="kin-b"]'));
});
$('#profile-body').addEventListener('change', e => { if (e.target.id === 'kin-a' || e.target.id === 'kin-b') kinView(); });

/* ---------- مساعد الأنساب والقرابة الذكي (فرع تجربة) ---------- */

$('#m-ai-kin').onclick = menuClose(() => openAiKinAssistant());

/* ---------- لعبة اعرف قريبك للأطفال (فرع تجربة) ---------- */

$('#m-game').onclick = menuClose(() => openFamilyGame());

/* ---------- الخط الزمني المتحرك لتاريخ العائلة (فرع تجربة) ---------- */
let tlTourTimer = null;

$('#m-timeline').onclick = menuClose(() => openFamilyTimeline());

/* ---------- القصص الصوتية لكبار العائلة (فرع تجربة) ---------- */

$('#m-audio-stories').onclick = menuClose(() => openAudioStories());

/* ---------- العرض السينمائي ثلاثي الأبعاد (فرع تجربة) ---------- */

$('#m-3d-view').onclick = menuClose(() => open3dView());

/* ---------- تصدير الشجرة PDF والطباعة ومحرر المشجر الجداري (فرع تجربة) ---------- */
$('#m-pdf').onclick = menuClose(() => openPdfExport());
$('#m-wall').onclick = menuClose(() => openPdfExport('A0')); /* fix98: النافذة نفسها، والمقاس الجداري مختار سلفاً */
$('#m-blank-tree').onclick = menuClose(() => openBlankTreeModal());
$('#m-ready-reports').onclick = menuClose(() => openReadyReportsModal());
$('#m-export-tree-media').onclick = menuClose(() => openExportTreeMediaModal());

/* تصدير Excel (CSV بترميز يفتحه Excel بالعربية صحيحًا) */
$('#m-csv').onclick = menuClose(() => {
  /* الجولة 13 (ب): تصدير إكسل للمالك فقط — كان بلا فحص دور */
  if (S.role !== 'owner' && !hasPerm('backup.export')) { toast('تصدير إكسل متاح للمالك ومن له صلاحية التصدير فقط'); return; }
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const en = isEn(), w = (ar, x) => (en ? x : ar); /* العناوين والكلمات الثابتة بلغة الواجهة، والأسماء والمدن كما هي */
  const head = [...(en ? ['Name', 'Nickname', 'Father', 'Generation', 'Gender', 'Status', 'Born', 'Died', 'City', 'Badge', 'Badge type'] : ['الاسم', 'الكنية', 'الأب', 'الجيل', 'الجنس', 'الحالة', 'الميلاد', 'الوفاة', 'المدينة', 'الشارة', 'نوع الشارة']), ...(canEdit() ? [w('الهاتف', 'Phone')] : [])];
  const rows = S.members.slice().sort(byName).map(m => [m.full_name, m.nickname, enT(parentCell(S.byId.get(m.father_id))), gen(m), isFemale(m) ? w('أنثى', 'Female') : w('ذكر', 'Male'),
    m.is_alive === false ? w(isFemale(m) ? 'متوفاة' : 'متوفى', 'Deceased') : w(isFemale(m) ? 'حية' : 'حي', 'Alive'), m.birth_year_text || (m.birth_date || '').slice(0, 4), m.death_year_text || (m.death_date || '').slice(0, 4), cityOf(m), m.achievement_badge, m.achievement_badge ? (m.badge_is_job ? w('وظيفة', 'Job') : w('شارة', 'Badge')) : '', ...(canEdit() ? [m.phone] : [])]);
  const blob = new Blob(['\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `al-matarid-names-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click(); URL.revokeObjectURL(a.href);
});

/* ---------- مسؤولو الفروع (للمالك) ---------- */
function branchesList() {
  /* ann32: إجمالي دخولات العائلة ظاهر للمالك هنا (يُجلب أصلًا مع الحزمة) */
  showInfo(`<h2>👥 مسؤولو الفروع</h2>${S.accessStats ? `<p class="sub">👥 <b>دخولات العائلة آخر 30 يوم: ${S.accessStats.family ?? 0}</b> (كل شبكة تُحسب مرة كل 30 دقيقة — رقم تقريبي للزيارات لا عدد أشخاص بالضبط)</p>` : ''}
    <p class="sub">لكل فرع مسؤول واحد يضيف ويعدّل داخل فرعه فقط، ولا يحذف ولا يصل لفروع الآخرين. ورمز قراءة خاص بكل فرع يوزّعه المسؤول على أهله — إن تسرّب غيّرته وحده.</p>
    ${S.branches.map(b => { const visits = S.accessStats?.by_branch?.[b.root_id] || 0; return `<div class="evrow"><div><b>${esc(S.byId.get(b.root_id)?.full_name || '؟')}</b><small>المسؤول: ${esc(delegateName(b))} · رمز القراءة: ${b.reader_set ? 'مضبوط ✓' : 'غير مضبوط'} · دخولات الفرع آخر 30 يوم: ${visits}</small></div><span><button class="x" data-brc="${esc(b.root_id)}" aria-label="رمز القراءة" title="رمز قراءة الفرع">🔑</button>${b.reader_set ? `<button class="x" data-brx="${esc(b.root_id)}" aria-label="إلغاء رمز القراءة" title="إلغاء رمز القراءة">🚫</button>` : ''}<button class="x" data-bf="${esc(b.root_id)}" aria-label="تعديل">✏️</button><button class="x" data-bx="${esc(b.root_id)}" aria-label="إلغاء">✕</button></span></div>`; }).join('') || '<p class="sub">لم يُعيَّن أحد بعد.</p>'}
    <div class="row adm"><button data-bf="">➕ تعيين مسؤول لفرع</button> <button type="button" id="btn-branch-perms" class="ghost">📋 صلاحيات مسؤول الفرع</button></div>`);
  const pb = $('#btn-branch-perms'); if (pb) pb.onclick = () => openBranchPerms();
}

/* ---------- الجولة 10 — البند 5: لوحة صلاحيات مسؤول الفرع ---------- */
/* القائمتان مبنيتان حرفياً من الفحوصات الفعلية في الكود وقاعدة البيانات (تدقيق الجولة 10) — لا تُخترع صلاحيات.
   تصحيح مهم: «إدارة رموز فرعه» ليست صلاحية لمسؤول الفرع إطلاقاً (secure_set_branch_read_code و secure_set_branch_editor للمالك فقط).
   الصلاحيات ثابتة لكل مسؤولي الفروع حسب الدور؛ التحديد (checkbox) للنسخ والمراجعة والطباعة فقط — لا يمنح ولا يسحب شيئاً. */
const BRANCH_PERMS_YES = [
  'عرض الشجرة كاملة (النساء خارج فرعه مقنّعات «ابنة الأسرة»، والهواتف مخفية خارج فرعه؛ ونساء فرعه بأسمائهن الحقيقية)',
  'تعديل أفراد فرعه دون تغيير الأب',
  'إضافة أفراد تحت أب في فرعه',
  'إضافة الزوجات وتعديلها وحذفها وضبط حالة الزواج لأزواج فرعه',
  'ضبط صور أفراد فرعه',
  'إعادة ترتيب الإخوة تحت أب في فرعه',
  'نشر إعلانات مرتبطة بأفراد فرعه فقط',
  'عرض بطاقات التهاني والتعازي ونشرها داخل فرعه',
  'إضافة وإزالة حضور المناسبات من أفراد فرعه وعرضهم',
  'إرسال اقتراحات وتصحيحات',
  'تأكيد وتعديل الحضور بعد يوم المناسبة لأفراد فرعه',
  'الاشتراك وإلغاء الاشتراك في Web Push برمزه',
  'عرض الميزات التي أظهرها له المالك (بلا تبديل أو تثبيت)',
  'تصدير الشجرة كما تظهر له',
  'استخدام الميزات الظاهرة ضمن نطاق فرعه',
  'عرض التقارير الجاهزة ببياناته الظاهرة',
  'عرض لوحة الصلاحيات هذه نفسها'
];
const BRANCH_PERMS_NO = [
  'حذف أي عضو (للمالك فقط)',
  'نقل عضو إلى أب آخر (تغيير الأب ممنوع على دور الفرع)',
  'تعديل أي فرد خارج فرعه',
  'إنشاء المناسبات أو تعديلها أو حذفها أو وسائطها وقصتها',
  'نشر إعلانات عامة',
  'حذف الإعلانات',
  'عرض صندوق الاقتراحات أو البت فيه',
  'إدارة مسؤولي الفروع',
  'إدارة أي رموز — رمز العائلة، رمز المحرر، رموز قراءة الفروع، رموز دخول مسؤولي الفروع (كلها للمالك فقط؛ ولا تغيير ذاتي لرمز الدخول أصلاً)',
  'إعدادات المالك (وضع الدخول، إظهار أسماء النساء، رمز المصادقة الثنائية، الرموز)',
  'النسخ الاحتياطي والاستعادة واللقطات',
  'سجل التغييرات',
  'إظهار الميزات أو إخفاؤها أو تثبيتها',
  'إدارة فروع أخرى',
  'عرض بيانات الزوجات المطلقات (للمالك فقط)',
  'عرض هواتف وأسماء النساء خارج فرعه'
];
function openBranchPerms(rootId) {
  if (!['owner', 'editor', 'branch'].includes(S.role)) { toast(T('toastVisOwnerOnly')); return; }
  const branches = S.branches || [];
  let selRoot = rootId || (S.role === 'branch' ? S.branch?.root_id : (branches[0]?.root_id || ''));
  const branchName = r => S.byId.get(r)?.full_name || '؟';
  const renderList = (items, cls, col) => items.map((t, i) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border-bottom:1px solid var(--line);font-size:.875rem;cursor:pointer"><input type="checkbox" class="perm-chk" data-col="${col}" data-i="${i}" style="margin-top:3px"><span>${esc(t)}</span></label>`).join('');
  const scopeLine = () => {
    if (!selRoot) return `<p class="sub">${T('permEmpty')}</p>`;
    const b = branches.find(x => x.root_id === selRoot);
    return `<p class="sub">${T('permScope')} — <b>${esc(branchName(selRoot))}</b>${b ? ` · المسؤول: ${esc(delegateName(b))}` : ''}</p>`;
  };
  showInfo(`<h2>${T('permTitle')}</h2>
    <p class="sub">${T('permSub')}</p>
    ${S.role === 'branch' ? `<p class="sub">${T('permYourBranch')}: <b>${esc(branchName(selRoot))}</b> — ${T('permScope')}</p>` : `
    <div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap">
      <label style="font-size:.875rem;color:var(--gold);font-weight:700">${T('permChoose')}</label>
      <select id="perm-branch-sel" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
        ${branches.map(b => `<option value="${esc(b.root_id)}" ${b.root_id === selRoot ? 'selected' : ''}>${esc(branchName(b.root_id))}</option>`).join('') || `<option value="">${T('permEmpty')}</option>`}
      </select>
    </div>
    <div id="perm-scope-line">${scopeLine()}</div>`}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">
      <button type="button" id="perm-sel-all" class="fstats-btn" style="padding:5px 10px;font-size:.875rem">${T('permSelectAll')}</button>
      <button type="button" id="perm-copy" class="fstats-btn" style="padding:5px 10px;font-size:.875rem">${T('permCopySel')}</button>
      <button type="button" id="perm-print" class="fstats-btn" style="padding:5px 10px;font-size:.875rem">${T('permPrint')}</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div><h3 style="color:#10b981;margin:6px 0">${T('permColYes')} <span style="font-size:.875rem;color:var(--mut)">(${T('permFixed')})</span></h3><div style="border:1px solid var(--line);border-radius:8px">${renderList(BRANCH_PERMS_YES, 'yes', 'yes')}</div></div>
      <div><h3 style="color:#f87171;margin:6px 0">${T('permColNo')} <span style="font-size:.875rem;color:var(--mut)">(${T('permFixed')})</span></h3><div style="border:1px solid var(--line);border-radius:8px">${renderList(BRANCH_PERMS_NO, 'no', 'no')}</div></div>
    </div>`);
  const sel = $('#perm-branch-sel');
  if (sel) sel.onchange = () => { selRoot = sel.value; const l = $('#perm-scope-line'); if (l) l.innerHTML = scopeLine(); };
  const checks = () => [...document.querySelectorAll('#profile .perm-chk')];
  const setAll = v => checks().forEach(c => { c.checked = v; });
  /* fix64 (طلب المالك): «تحديد الكل» و«إلغاء التحديد» زر واحد */
  const bAll = $('#perm-sel-all'), allOn = () => checks().length > 0 && checks().every(c => c.checked);
  const syncSel = () => { if (bAll) bAll.textContent = T(allOn() ? 'permClearSel' : 'permSelectAll'); };
  if (bAll) bAll.onclick = () => { setAll(!allOn()); syncSel(); };
  checks().forEach(c => c.addEventListener('change', syncSel)); syncSel();
  const bCopy = $('#perm-copy');
  if (bCopy) bCopy.onclick = async () => {
    const picked = checks().filter(c => c.checked);
    const txt = `${T('permTitle')} — ${branchName(selRoot)}\n\n${T('permColYes')}:\n` + picked.filter(c => c.dataset.col === 'yes').map(c => '• ' + BRANCH_PERMS_YES[+c.dataset.i]).join('\n') + `\n\n${T('permColNo')}:\n` + picked.filter(c => c.dataset.col === 'no').map(c => '• ' + BRANCH_PERMS_NO[+c.dataset.i]).join('\n');
    try { await navigator.clipboard.writeText(txt); toast(T('permCopied')); } catch (e) { toast(txt.slice(0, 120)); }
  };
  const bPrint = $('#perm-print');
  if (bPrint) bPrint.onclick = () => {
    const rows = (items, mark) => items.map(t => `<div style="padding:4px 0;border-bottom:1px solid #ddd">${mark} ${esc(t)}</div>`).join('');
    printHtml(T('permTitle'), `<h2>${esc(T('permTitle'))} — ${esc(branchName(selRoot))}</h2><p>${esc(T('permSub'))}</p><h3>${esc(T('permColYes'))}</h3>${rows(BRANCH_PERMS_YES, '✅')}<h3>${esc(T('permColNo'))}</h3>${rows(BRANCH_PERMS_NO, '⛔')}`);
  };
}
$('#m-branch-perms').onclick = () => { $('.more').open = false; openBranchPerms(); };
function readCodeForm(root) {
  openForm(`رمز قراءة فرع «${S.byId.get(root)?.full_name || ''}»`, [
    { k: 'code', label: 'رمز قراءة جديد (8 خانات فأكثر) — للقراءة فقط، يوزّعه المسؤول على أهل الفرع، وتغييره يبطل القديم فوراً', type: 'password', req: true }], async d => {
    if (d.code.trim().length < 8) throw new Error('الرمز قصير (8 خانات على الأقل)');
    await op('secure_set_branch_read_code', { p_root: root, p_code: d.code, p_passcode: S.code }, () => { const b = S.branches.find(x => x.root_id === root); if (b) b.reader_set = true; });
    if (!CFG.DEMO) await refresh(); branchesList();
  });
}
async function clearReadCode(root) {
  if (!await confirmDlg('إلغاء رمز قراءة هذا الفرع؟ من يدخل به سيفقد الوصول فوراً.')) return;
  try { await op('secure_set_branch_read_code', { p_root: root, p_code: null, p_passcode: S.code }, () => { const b = S.branches.find(x => x.root_id === root); if (b) b.reader_set = false; }); if (!CFG.DEMO) await refresh(); branchesList(); }
  catch (err) { toast(err.message); }
}
const underRoot = (m, root) => { for (let p = m, i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) if (p.id === root) return true; return false; };
function branchForm(rootId) {
  if (!rootId) {  // الخطوة 1: اختيار رأس الفرع من أسماء الشجرة
    const opts = [['', 'اختر…'], ...S.members.filter(m => (S.kids.get(m.id) || []).length && !S.branches.some(b => b.root_id === m.id)).sort(byName).map(m => [m.id, `${m.full_name} · ${S.kids.get(m.id).length} أبناء`])];
    return openForm('تعيين مسؤول: اختر رأس الفرع', [{ k: 'root', label: 'رأس الفرع (جد الأسرة)', type: 'select', opts, val: '' }],
      async d => { if (!d.root) throw new Error('اختر رأس الفرع'); setTimeout(() => branchForm(d.root), 0); });
  }
  // الخطوة 2: اختيار المسؤول من أفراد الفرع نفسه (قائمة، وليس كتابة)
  const cur = S.branches.find(b => b.root_id === rootId);
  const opts = [['', 'اختر…'], ...S.members.filter(m => underRoot(m, rootId)).sort(byName).map(m => [m.id, `${m.full_name} (${T('genWord')} ${gen(m)})`])];
  openForm(`مسؤول فرع «${S.byId.get(rootId)?.full_name || ''}»`, [
    { k: 'delegate', label: 'المسؤول (اختره من أفراد الفرع)', type: 'select', opts, val: cur?.delegate_id || '' },
    { k: 'code', label: cur ? 'رمز جديد (فارغ = بلا تغيير، 8 خانات فأكثر)' : 'رمز دخول المسؤول (8 خانات فأكثر)', type: 'password', req: !cur }], async d => {
    if (!d.delegate) throw new Error('اختر المسؤول من القائمة');
    await op('secure_set_branch_editor', { p_branch_root: rootId, p_delegate: d.delegate, p_code: d.code || null, p_passcode: S.code }, () => {
      const name = S.byId.get(d.delegate)?.full_name, b = S.branches.find(x => x.root_id === rootId);
      if (b) Object.assign(b, { delegate_id: d.delegate, label: name }); else S.branches.push({ root_id: rootId, delegate_id: d.delegate, label: name }); });
    if (!CFG.DEMO) await refresh(); branchesList();
  }, 'حفظ', cur && { own: () => { branchesList(); delBranch(rootId); } });
}
async function delBranch(root) {
  if (!await confirmDlg(`إلغاء تفويض مسؤول فرع «${S.byId.get(root)?.full_name || ''}»؟ سيفقد دخوله فوراً.`)) return;
  try { await op('secure_clear_branch_editor', { p_branch_root: root, p_passcode: S.code }, () => { S.branches = S.branches.filter(b => b.root_id !== root); }); if (!CFG.DEMO) await refresh(); branchesList(); }
  catch (err) { toast(err.message); }
}
$('#profile-body').addEventListener('click', e => {
  const b = e.target.closest('[data-bf],[data-bx],[data-brc],[data-brx]'); if (!b) return;
  if ('bx' in b.dataset) delBranch(b.dataset.bx);
  else if ('brc' in b.dataset) { $('#profile').close(); readCodeForm(b.dataset.brc); }
  else if ('brx' in b.dataset) clearReadCode(b.dataset.brx);
  else { $('#profile').close(); branchForm(b.dataset.bf || null); }
});
$('#m-branches').onclick = () => { $('.more').open = false; verifyOwner2FA(() => branchesList()); };

/* ---------- سجل التغييرات واللقطات (للمالك) ---------- */
const FLD = { full_name: 'الاسم', nickname: 'الكنية', city: 'المدينة', is_alive: 'الحالة', birth_year_text: 'الميلاد', death_year_text: 'الوفاة', achievement_badge: 'الشارة',
  phone: 'الهاتف', biography_story: 'النبذة', father_id: 'الأب', gender: 'الجنس', birth_order: 'الترتيب', family_name: 'اسم العائلة', title: 'العنوان',
  event_date: 'الموعد', location_name: 'المكان', description: 'التفاصيل', husband_id: 'الزوج' };
const ACT = { insert: 'إضافة', update: 'تعديل', delete: 'حذف', set: 'تعيين مسؤول', clear: 'إلغاء مسؤول' };
const TBL = { members: 'فرد', wives: 'زوجة', family_events: 'مناسبة', branch_editors: 'فرع' };
const fmtV = (k, v) => v == null ? '—' : (k === 'father_id' || k === 'husband_id') ? (S.byId.get(v)?.full_name || '؟') : typeof v === 'boolean' ? (v ? 'حي' : 'متوفى') : String(v);
$('#m-log').onclick = async () => {
  $('.more').open = false;
  if (CFG.DEMO) return toast('سجل التغييرات يعمل مع القاعدة الحقيقية فقط.');
  try {
    const r = await rpc('list_changes', { p_passcode: S.code, p_limit: 150 }); if (!r.success) return toast(r.message);
    showInfo(`<h2>📜 سجل التغييرات</h2>${r.items.map(c => {
      const ch = c.action === 'update' ? Object.entries(c.changes || {}).map(([k, v]) => Array.isArray(v) ? `${FLD[k] || k}: ${fmtV(k, v[0])} ← ${fmtV(k, v[1])}` : `${FLD[k] || k}: ${v}`).join('، ') : '';
      return `<div class="evrow"><div><b>${esc(ACT[c.action] || c.action)} ${esc(TBL[c.table] || c.table)}: ${esc(c.label || '')}</b><small>${esc(c.actor)} · ${esc(new Date(c.at).toLocaleString(dloc('ar-SA-u-ca-gregory'), { dateStyle: 'short', timeStyle: 'short' }))}${ch ? '<br>' + esc(ch) : ''}</small></div></div>`;
    }).join('') || '<p class="sub">لا توجد تغييرات مسجلة بعد.</p>'}`);
  } catch (err) { toast(err.message); }
};

/* ---------- تقارير نشاط المستخدمين (أمر المالك 19 ديسمبر 2026) ----------
   مبنية فوق سجل التغييرات القائم (list_changes) لا سجل جديد.
   حدود البيانات بصراحة داخل اللوحة: السجل لا يحمل فرع الفاعل ولا row_id،
   فيُشتق الفرع من العضو المعدَّل وسلسلة آبائه حتى رأس فرع معيّن؛
   وأفعال مستخدمي الصلاحيات تُسجل خادمياً «غير معروف» حتى يوسَّع السجل،
   وأكواد بوابة النساء لا تدخل سجل التغييرات أصلاً فتظهر «غير مسجل». */
$('#m-brep').onclick = () => openActivityReports();

$('#m-snap').onclick = () => openSnapshots(); /* ميزة 2: مدير اللقطات بدل اللقطة الفورية */

/* ---------- 62-ب) استعادة نسخة سابقة من البيانات — لقطات القاعدة (فرع تجربة) ---------- */

/* ---------- بطاقات التهنئة والتعزية: تُنشأ تلقائيًا عند الإضافة/الوفاة، أو يدويًا من القائمة ---------- */
/* ann40: بطاقات المناسبات — نصوص جاهزة لكل مناسبة (مذكر/مؤنث تلقائيًا) */
const CARDS = {
  birth: { celeb: 1, h: '💌 بطاقة تهنئة', nb: '💌 تهنئة', title: 'بُشرى سارّة', sub: f => f ? 'مولودة جديدة' : 'مولود جديد', lines: f => ['بارك الله لكم في الموهوب وشكرتم الواهب', (f ? 'جعلها' : 'جعله') + ' الله من مواليد السعادة وقرة عين لوالديه'] },
  condolence: { celeb: 0, h: '🕊️ بطاقة تعزية', nb: '🕊️ تعزية', title: 'إنا لله وإنا إليه راجعون', sub: f => f ? 'فقيدتنا الغالية' : 'فقيدنا الغالي', lines: f => [f ? 'رحمها الله وغفر لها وأسكنها فسيح جناته' : 'رحمه الله وغفر له وأسكنه فسيح جناته', 'وألهم أهله وذويه الصبر والسلوان'] },
  wedding: { celeb: 1, h: '💍 بطاقة تهنئة بالزواج', nb: '💍 زفاف', title: 'بُشرى سارّة', sub: f => f ? 'عروستنا الغالية' : 'عريسنا الغالي', lines: () => ['بارك الله لهما وبارك عليهما وجمع بينهما في خير', 'جعلها الله زواجاً مباركاً وحياة ملؤها السعادة والذرية الصالحة'] },
  engagement: { celeb: 1, h: '💍 بطاقة تهنئة بالخطبة', nb: '💍 خطبة', title: 'بُشرى سارّة', sub: () => 'خطوبة مباركة', lines: f => ['بقلوب يملؤها الفرح نبارك ' + (f ? 'لها خطوبتها' : 'له خطوبته') + ' المباركة', 'سائلين الله أن يتمم لهما بخير، وأن يجعلها بداية حياة عامرة بالمودة والرحمة'] },
  aqd: { celeb: 1, h: '📜 بطاقة تهنئة بعقد القران', nb: '📜 عقد قران', title: 'بُشرى سارّة', sub: () => 'عقد قران مبارك', lines: f => ['ببالغ السعادة والسرور، نرفع أسمى آيات التهاني والتبريكات بمناسبة عقد ' + (f ? 'قرانها' : 'قرانه') + ' المبارك', f ? 'بارك الله لها وعليها، وجمع بينها وبين أهلها في خير، وجعل أيامها عامرة بالأفراح والمسرات' : 'بارك الله له وعليه، وجمع بينه وبين أهله في خير، وجعل أيامه عامرة بالأفراح والمسرات'] },
  graduation: { celeb: 1, h: '🎓 بطاقة تهنئة بالتخرج', nb: '🎓 تخرج', title: 'بُشرى سارّة', sub: f => f ? 'خريجتنا الغالية' : 'خريجنا الغالي', lines: f => ['بكل فخر واعتزاز نبارك ' + (f ? 'لها تخرجها ونيلها' : 'له تخرجه ونيله') + ' ثمرة ' + (f ? 'جهدها واجتهادها' : 'جهده واجتهاده'), 'سائلين الله أن يجعل ' + (f ? 'علمها' : 'علمه') + ' نافعاً وأن يفتح ' + (f ? 'لها' : 'له') + ' أبواب التوفيق في قابل ' + (f ? 'أيامها' : 'أيامه')] },
  job: { celeb: 1, h: '💼 بطاقة تهنئة بالوظيفة', nb: '💼 وظيفة', title: 'بُشرى سارّة', sub: () => 'وظيفة جديدة', lines: f => ['أسمى التهاني وأصدق التبريكات بمناسبة ' + (f ? 'تعيينها في وظيفتها' : 'تعيينه في وظيفته') + ' الجديدة', 'سائلين الله أن يجعلها بداية خير وبركة، وأن ' + (f ? 'يوفقها' : 'يوفقه') + ' لما فيه رفعة ونجاح'] },
  promotion: { celeb: 1, h: '⭐ بطاقة تهنئة بالترقية', nb: '⭐ ترقية', title: 'بُشرى سارّة', sub: () => 'ترقية مستحقة', lines: f => ['نبارك ' + (f ? 'لها ترقيتها' : 'له ترقيته') + ' المستحقة، ثمرة ' + (f ? 'إخلاصها وتميزها' : 'إخلاصه وتميزه'), 'وإلى مزيد من التقدم والرفعة بإذن الله'] },
  success: { celeb: 1, h: '🏆 بطاقة تهنئة بالنجاح', nb: '🏆 نجاح', title: 'بُشرى سارّة', sub: () => 'نجاح وتفوق', lines: f => ['بكل سرور نبارك ' + (f ? 'لها نجاحها وتفوقها' : 'له نجاحه وتفوقه') + ' الباهر', 'جعلها الله بداية لمسيرة حافلة بالإنجاز والتميز'] },
  recovery: { celeb: 1, h: '🌿 بطاقة سلامة', nb: '🌿 سلامة', title: 'حمداً لله على السلامة', sub: () => 'سلامة وعافية', lines: f => ['نحمد الله على ' + (f ? 'سلامتها وتمام عافيتها' : 'سلامته وتمام عافيته'), (f ? 'حفظها الله ورعاها' : 'حفظه الله ورعاه') + '، وأدام ' + (f ? 'عليها' : 'عليه') + ' نعمة الصحة والعافية'] },
  newhome: { celeb: 1, h: '🏡 بطاقة تهنئة بالمنزل الجديد', nb: '🏡 منزل جديد', title: 'بُشرى سارّة', sub: () => 'منزل جديد', lines: f => ['نبارك ' + (f ? 'لها منزلها' : 'له منزله') + ' الجديد، جعله الله منزل خير وبركة', 'عامراً بالأفراح والمسرات، وملتقى للأحبة على طاعة الله'] },
  thanks: { celeb: 1, h: '🙏 بطاقة شكر', nb: '🙏 شكر', title: 'شكر وعرفان', sub: () => 'كلمة شكر وتقدير', phoneLabel: 'للتواصل مع صاحب المناسبة', lines: () => ['من القلب: شكراً لكل من شاركنا فرحتنا وحضر وهنّأ وبارك ودعا لنا بخير', 'حضوركم أبهج قلوبنا وزاد مناسبتنا نوراً — أدام الله عليكم الأفراح وجمعنا بكم على الخير دائماً'] }
};
/* fix27 (طلب المالك): التهاني والتعازي قسمان منفصلان. القسم يحدد أنواعه ونصوصه، والنوع يحدد كل ما في البطاقة — فلا تخرج تعزية بنص شكر أو زر تهنئة */
const CARD_SECS = {
  cards: { title: '💌 بطاقة تهنئة جديدة', kinds: [['birth', 'تهنئة بمولود'], ['engagement', 'تهنئة بخطبة'], ['aqd', 'تهنئة بعقد قران (ملكة)'], ['wedding', 'تهنئة بزواج'], ['graduation', 'تهنئة بتخرج'], ['job', 'تهنئة بوظيفة'], ['promotion', 'تهنئة بترقية'], ['success', 'تهنئة بنجاح وتفوق'], ['recovery', 'بطاقة سلامة وشفاء'], ['newhome', 'تهنئة بمنزل جديد'], ['thanks', 'بطاقة شكر 🙏']] },
  condolences: { title: '🕊️ بطاقة تعزية جديدة', kinds: [['condolence', 'تعزية بوفاة']] }
};
const annCard = a => a.kind !== 'general' && !!CARDS[a.kind]; /* نوع لا تعرفه هذه النسخة إعلان عام — كان يُسمّى «تعزية» ويُرسم تهنئة بمولود */
async function drawCard(data, kind) {
  const C = CARDS[kind]; if (!C) throw new Error('نوع بطاقة غير معروف');
  const celeb = !!C.celeb, gram = data.gender === 'female';
  const cv = document.createElement('canvas'); cv.width = cv.height = 1080;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, celeb ? '#162033' : '#111827'); g.addColorStop(1, celeb ? '#0b1120' : '#030712');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
  const accent = celeb ? '#f59e0b' : '#9ca3af';
  x.strokeStyle = accent; x.lineWidth = 6; x.strokeRect(36, 36, 1008, 1008);
  x.lineWidth = 2; x.strokeRect(56, 56, 968, 968);
  x.textAlign = 'center';
  try { await document.fonts.ready; } catch (e) { console.warn('[almatarid]', e);}
  const F = (s, w = 800) => `${w} ${s}px Cairo, Tahoma, sans-serif`;
  const fit = (t, s) => { x.font = F(s); while (x.measureText(t).width > 920 && s > 28) { s -= 4; x.font = F(s); } };
  await new Promise(res => { const im = new Image(); im.onload = () => { try { x.save(); x.beginPath(); x.arc(540, 205, 92, 0, Math.PI * 2); x.clip(); x.drawImage(im, 448, 113, 184, 184); x.restore(); x.strokeStyle = accent; x.lineWidth = 3; x.beginPath(); x.arc(540, 205, 92, 0, Math.PI * 2); x.stroke(); } catch (e) { console.warn('[almatarid]', e);} res(); }; im.onerror = () => res(); im.src = logoSq(); });
  x.fillStyle = accent; x.font = F(46); x.fillText('أسرة آل مطارد - بنو عمرو', 540, 395);
  x.fillStyle = '#f1f5f9';
  const title = C.title;
  fit(title, celeb ? 88 : 64); x.fillText(title, 540, 505);
  x.fillStyle = accent; x.font = F(38, 600);
  x.fillText(C.sub(gram), 540, 580);
  x.fillStyle = '#f1f5f9'; fit(data.full_name, 68); x.fillText(data.full_name, 540, 665);
  x.strokeStyle = accent; x.lineWidth = 3; x.beginPath(); x.moveTo(390, 715); x.lineTo(690, 715); x.stroke();
  x.fillStyle = '#cbd5e1'; x.font = F(40, 600);
  const fitL = t => { let sz = 40; x.font = F(sz, 600); while (x.measureText(t).width > 940 && sz > 22) { sz -= 2; x.font = F(sz, 600); } };
  if (kind === 'thanks' && data.body) { /* ann47: نص الشكر الحر — يُلفّ حتى 3 أسطر */
    const words = enT(String(data.body)).split(/\s+/); const wrapped = []; let cur = '';
    x.font = F(38, 600);
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 920 && cur) { wrapped.push(cur); cur = w; } else cur = t; }
    if (cur) wrapped.push(cur);
    const tight = isEn() && wrapped.length > 3; /* الإنجليزية أطول: حتى 4 أسطر أصغر */
    wrapped.slice(0, tight ? 4 : 3).forEach((ln, i) => { if (tight) x.font = F(30, 600); else fitL(ln); x.fillText(ln, 540, tight ? 772 + i * 48 : 785 + i * 62); });
  } else {
    const lines = C.lines(gram);
    fitL(lines[0]); x.fillText(lines[0], 540, 790); fitL(lines[1]); x.fillText(lines[1], 540, 855);
  }
  x.fillStyle = '#94a3b8'; x.font = F(32, 400);
  x.fillText(new Intl.DateTimeFormat(dloc('ar-SA-u-ca-islamic-umalqura'), { dateStyle: 'full' }).format(new Date()), 540, 965);
  return cv;
}
/* fix26: ينتظر أن يغلق القارئ ما أمامه فعلاً — مؤقت 20 ثانية كان يستبدل الإعلان المفتوح أو القسم الذي فتحه بالإعلان التالي */
const infoClosed = async () => { for (let d; (d = document.querySelector('dialog[open]')) || _secBusy;) await new Promise(r => d ? d.addEventListener('close', () => setTimeout(r, 60), { once: true }) : setTimeout(r, 200)); };
const cardCanPost = () => !CFG.DEMO && (isStaff() || S.role === 'branch' || hasPerm('events.cards'));
async function openCard(data, kind, waitClose = false, publish = null) {
  try {
    const cv = await drawCard(data, kind), url = cv.toDataURL('image/png');
    const C = CARDS[kind];
    let phoneHtml = '';
    if (data.phone && C.celeb) { /* fix27: التعزية بلا «تهنئة واتساب» ولا جوال الفقيد */
      const dg = String(data.phone).replace(/\D/g, '');
      const wa = dg.startsWith('966') ? dg : dg.startsWith('0') ? '966' + dg.slice(1) : dg.length === 9 ? '966' + dg : dg;
      phoneHtml = `<p class="sub" style="text-align:center">📱 ${C.phoneLabel || 'للتهنئة'}: <bdo dir="ltr">${esc(data.phone)}</bdo></p><div class="row adm"><button id="card-wa">💬 تهنئة واتساب</button><button id="card-call">📞 اتصال</button></div>`;
      setTimeout(() => { const w = $('#card-wa'), c2 = $('#card-call'); if (w) w.onclick = () => window.open('https://wa.me/' + wa, '_blank'); if (c2) c2.onclick = () => location.href = 'tel:+' + wa; }, 0);
    }
    showInfo(`<h2>${C.h}</h2><img class="cardimg" src="${url}" alt="البطاقة">${phoneHtml}${publish ? '<p class="sub" id="card-note" style="text-align:center">لم تُنشر بعد. راجعها ثم انشرها، أو أغلق النافذة بلا نشر.</p>' : ''}<div class="row adm">${publish ? '<button id="card-pub">📣 انشر للعائلة</button>' : ''}<button id="card-dl"${publish ? ' class="ghost"' : ''}>⬇️ تنزيل البطاقة</button></div>`);
    const pub = $('#card-pub'); if (pub) pub.onclick = async () => { pub.disabled = true; if (await publish()) { pub.remove(); const n = $('#card-note'); if (n) n.textContent = '✅ نُشرت للعائلة، وتبقى في شريط الإعلانات سبعة أيام.'; } else pub.disabled = false; };
    $('#card-dl').onclick = () => { const a = Object.assign(document.createElement('a'), { href: url, download: 'al-matarid-card.png' }); a.click(); };
    if (waitClose) await infoClosed();
  } catch (e) { console.warn('[almatarid]', e); toast(`تعذر إنشاء البطاقة تلقائياً — تقدر تنشئها من قسم «${kind === 'condolence' ? 'بطاقات التعازي' : 'بطاقات التهاني'}»`); }
}
/* ann31: نشر إعلان عام بنص حر (مالك/محرر) */
$('#m-annpost').onclick = menuClose(() => {
  if (!isStaff() && !hasPerm('events.announce')) { toast('نشر الإعلان للمالك والمحرر ومن له صلاحية الإعلانات فقط.'); return; }
  openForm('نشر إعلان عام للزوار', [
    { k: 'title', label: 'عنوان الإعلان', req: 1 },
    { k: 'text', label: 'نص الإعلان', type: 'area', req: 1 }], async d => {
    if (CFG.DEMO) { toast('الوضع التجريبي: لن يُنشر فعلياً'); return; }
    try {
      const r = await rpc('secure_post_announcement', { p_passcode: S.code, p_kind: 'general', p_member_id: null, p_member_name: d.title.trim(), p_gender: 'male', p_body: d.text.trim() });
      if (!r || !r.ok) throw new Error();
      toast('تم نشر الإعلان'); checkAnnouncements(false);
    } catch (e) { console.warn('[almatarid]', e); throw new Error('تعذر النشر — ما كتبته باقٍ هنا، حاول مرة أخرى'); }
  });
});
/* fix27: نموذج واحد للقسمين — التهاني للأحياء ونص الشكر لبطاقة الشكر وحدها، والتعازي للمتوفين أولاً مع سؤال قبل تعزية من هو مسجل حياً */
function openCardForm(sec) {
  if (!['owner', 'editor', 'branch', 'family'].includes(S.role) && !hasPerm('events.cards')) { toast('صفحة البطاقات للعائلة المسجلة فقط — ادخل برمز العائلة'); return; } /* ann44 */
  const G = CARD_SECS[sec], cond = sec === 'condolences', dead = m => m.is_alive === false;
  const who = S.members.filter(m => !m.name_masked && (cond || !dead(m))).sort((a, b) => (cond ? dead(b) - dead(a) : 0) || byName(a, b));
  openForm(G.title, [
    { k: 'who', label: cond ? 'اسم الفقيد أو الفقيدة' : 'اسم صاحب المناسبة', type: 'select', opts: [['', 'اختر الاسم…']].concat(who.map(m => [m.id, cardLongName(m) + (cond ? (dead(m) ? ' — ' + ripText(m) : (isFemale(m) ? ' — مسجلة حية' : ' — مسجل حياً')) : '')])) },
    ...(cond ? [] : [{ k: 'kind', label: 'نوع التهنئة', type: 'select', opts: G.kinds },
      { k: 'txt', label: 'نص الشكر (اختياري — اتركه فارغاً ويظهر النص الثابت)', type: 'area' }])], async d => {
    const mm = S.byId.get(d.who), kind = cond ? 'condolence' : d.kind; if (!mm) throw new Error(cond ? 'اختر اسم الفقيد أو الفقيدة أولاً' : 'اختر الاسم أولاً'); if (!G.kinds.some(([k]) => k === kind)) return;
    if (cond && !dead(mm) && !await confirmDlg(`«${cardLongName(mm)}» مسجل${isFemale(mm) ? 'ة حية' : ' حياً'} في الشجرة.\nإصدار بطاقة تعزية ${isFemale(mm) ? 'فيها' : 'فيه'}؟`)) throw new Error('لم تصدر البطاقة — اختر اسم الفقيد');
    const ln = cardLongName(mm), body = kind === 'thanks' ? (d.txt || '').trim() : '';
    /* fix81: البطاقة تُعرض أولاً، والنشر بزره وحده — كان «حفظ» ينشرها قبل أن يراها صاحبها */
    openCard({ full_name: ln, gender: mm.gender, father_id: mm.father_id, phone: mm.phone, body: body || undefined }, kind, false, cardCanPost() ? () => postAnnouncement(kind, { ...mm, full_name: ln, body: body || null }) : null);
  }, 'عرض البطاقة');
  const kindSel = $('#form-fields [name=kind]'), txt = $('#form-fields [name=txt]');
  if (kindSel) { const sync = () => { txt.closest('.fl').hidden = kindSel.value !== 'thanks'; }; kindSel.addEventListener('change', sync); sync(); }
}
$('#m-cards').onclick = menuClose(() => openCardForm('cards'));
const condBtn = $('#m-condolences'); if (condBtn) condBtn.onclick = menuClose(() => openCardForm('condolences')); /* قد تصل الصفحة القديمة من الكاش مع هذا الملف */
$('#m-family-news').onclick = menuClose(() => openFamilyNewsModal());
$('#m-family-vote').onclick = menuClose(() => openFamilyVoteModal());
$('#m-careers-dir').onclick = menuClose(() => openCareersDirectoryModal());
$('#m-time-capsule').onclick = menuClose(() => openTimeCapsuleModal());
$('#m-life-story').onclick = menuClose(() => openLifeStoryModal());
$('#m-member-stories').onclick = menuClose(() => openMemberStoriesModal());

/* ---------- إعلانات البطاقات: منبثقة أول مرة لكل زائر، ثم شريط علوي دوّار حتى تنتهي مدتها (7 أيام) ---------- */
const ANN_KEY = 'alm_seen_ann';
const seenAnn = () => { try { return JSON.parse(localStorage.getItem(ANN_KEY) || '[]'); } catch (e) { console.warn('[almatarid]', e); return []; } };
function markSeenAnn(id) { if (!id) return; const s = seenAnn(); if (!s.includes(id)) { s.push(id); try { localStorage.setItem(ANN_KEY, JSON.stringify(s.slice(-60))); } catch (e) { console.warn('[almatarid]', e);} } }
const annEdit = a => isStaff() || hasPerm(!annCard(a) ? 'events.announce' : 'events.cards'); /* fix26: صاحب الصلاحية يعدّل ما ينشره */
async function postAnnouncement(kind, member) {
  if (CFG.DEMO || !member) return; /* ann31: أنواع جديدة wedding/general عبر member.body */
  if (!isStaff() && S.role !== 'branch' && !hasPerm('events.cards')) { toast('البطاقة ظهرت لك فقط — نشرها للزوار يحتاج دخول المالك أو المحرر أو مسؤول الفرع'); return; } /* ann61: الخادم يسمح للفرع داخل فرعه أصلًا */
  try { const r = await rpc('secure_post_announcement', { p_passcode: S.code, p_kind: kind, p_member_id: member.id ?? null, p_member_name: member.full_name || '', p_gender: member.gender || 'male', p_body: member.body || null }); if (r && r.ok) { markSeenAnn(r.id); checkAnnouncements(false); return true; } toast('تعذر نشر البطاقة'); } catch (e) { console.warn('[almatarid]', e); toast('تعذر نشر البطاقة'); }
  return false;
}
function editAnnouncement(a) {
  const isGen = !annCard(a);
  const fields = isGen
    ? [{ k: 'title', label: 'عنوان الإعلان', val: a.member_name, req: 1 }, { k: 'text', label: 'نص الإعلان', type: 'area', val: a.body || '', req: 1 }]
    : [{ k: 'name', label: a.kind === 'condolence' ? 'اسم الفقيد أو الفقيدة كما يظهر' : 'الاسم الظاهر في الإعلان', val: a.member_name, req: 1 }].concat(a.kind === 'thanks' ? [{ k: 'text', label: 'نص الشكر', type: 'area', val: a.body || '' }] : []); /* fix27: نص الشكر لبطاقة الشكر وحدها */
  openForm(isGen ? 'تعديل الإعلان' : a.kind === 'condolence' ? '🕊️ تعديل التعزية' : '💌 تعديل التهنئة', fields, async d => {
    const name = (isGen ? d.title : d.name).trim();
    const body = isGen ? d.text.trim() : (d.text !== undefined ? d.text.trim() : undefined);
    try {
      if (!CFG.DEMO) {
        const r = await rpc('secure_update_announcement', { p_passcode: S.code, p_id: a.id, p_member_name: name, p_body: body === undefined ? a.body ?? null : body }); /* fix27: نص محفوظ لا يعرضه النموذج يُعاد كما هو */
        if (!r || !r.ok) throw new Error('update failed');
      }
      a.member_name = name; if (body !== undefined) a.body = body || null;
      if (S.thumbCache) S.thumbCache.delete(a.id);
      renderNewsbar(); toast('تم تعديل الإعلان');
    } catch (e) { console.warn('[almatarid]', e); throw new Error('تعذر تعديل الإعلان — ما كتبته باقٍ هنا، حاول مرة أخرى'); } /* fix26: كان النموذج يُغلق فيضيع النص */
  }, 'حفظ', { msg: 'حذف هذا الإعلان نهائياً؟', run: async () => { try { await delAnnouncement(a.id); } catch (e) { console.warn('[almatarid]', e); throw new Error('تعذر حذف الإعلان'); } if ($('#btn-edit-ann-detail')) $('#profile').close(); } });
}
async function delAnnouncement(id) {
  if (!CFG.DEMO) { const r = await rpc('secure_delete_announcement', { p_passcode: S.code, p_id: id }); if (!r || !r.ok) throw new Error('delete failed'); }
  S.ann = (S.ann || []).filter(z => z.id !== id); renderNewsbar(); toast('تم حذف الإعلان');
}
function showAnnouncementDetail(a) {
  showInfo(`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><h2>📢 ${esc(a.member_name)}</h2>${annEdit(a) ? '<button type="button" id="btn-edit-ann-detail" style="flex:none">✏️ تعديل</button>' : ''}</div><div class="story">${esc(a.body || '').replace(/\n/g, '<br>')}</div>`);
  const b = $('#btn-edit-ann-detail'); if (b) b.onclick = () => editAnnouncement(a);
}
async function checkAnnouncements(popups = true) {
  if (CFG.DEMO || !S.code) return;
  let items = [];
  try { const r = await rpc('get_announcements', { p_code: S.code }); if (!r.ok) return; items = r.items || []; } catch (e) { console.warn('[almatarid]', e); return; }
  S.ann = items; renderNewsbar();
  if (!popups) return;
  const seen = seenAnn();
  for (const a of items.filter(z => !seen.includes(z.id))) { await infoClosed(); if (S._ending || seenAnn().includes(a.id)) continue; markSeenAnn(a.id); if (!annCard(a)) { showAnnouncementDetail(a); await infoClosed(); } else await openCard({ full_name: a.member_name, gender: a.gender, phone: a.phone, body: a.body || undefined }, a.kind, true); }
}
let nbTimer = null;
function stopNbCycle() { if (nbTimer) { clearInterval(nbTimer); nbTimer = null; } }
function startNbCycle(n) { stopNbCycle(); if (n < 2) return; let i = 0; nbTimer = setInterval(() => { const cs = document.querySelectorAll('#newsbar .nbcard'); if (cs.length < 2) return stopNbCycle(); cs[i % cs.length].classList.remove('on'); i++; cs[i % cs.length].classList.add('on'); }, 5000); }
async function renderNewsbar() {
  const bar = $('#newsbar'); if (!bar) return;
  const items = S.ann || [];
  if (!items.length) { bar.hidden = true; bar.innerHTML = ''; stopNbCycle(); return; }
  bar.hidden = false;
  bar.onpointerenter = bar.onfocusin = () => stopNbCycle(); bar.onpointerleave = bar.onfocusout = () => startNbCycle(items.length); /* ann43: إيقاف الحركة عند التمرير/اللمس */
  bar.innerHTML = items.map((a, i) => `<div class="nbcard${i === 0 ? ' on' : ''}${a.kind === 'condolence' ? ' cond' : ''}" data-ann="${esc(a.id)}"><img alt=""><span tabindex="0" role="button">${annCard(a) ? CARDS[a.kind].nb : '📢 إعلان'}: ${esc(a.member_name)}</span>${annEdit(a) ? `<button type="button" class="nbdel nbedit" data-anedit="${esc(a.id)}" aria-label="تعديل الإعلان" title="تعديل الإعلان">✏️</button>` : ''}${isStaff() ? `<button type="button" class="nbdel" data-andel="${esc(a.id)}" aria-label="حذف الإعلان" title="حذف الإعلان">✕</button>` : ''}</div>`).join('');
  for (const a of items) {
    const img = [...bar.querySelectorAll('[data-ann]')].find(x => x.dataset.ann === a.id)?.querySelector('img'); if (!img) continue; /* قد يُحذف الإعلان أثناء رسم ما قبله */
    if (!annCard(a)) { img.style.display = 'none'; continue; }
    try { /* ann61: توليد صورة البطاقة مرة واحدة لكل إعلان بدل كل 90 ثانية */
      if (!S.thumbCache) S.thumbCache = new Map();
      for (const k of [...S.thumbCache.keys()]) if (!items.some(z => z.id === k)) S.thumbCache.delete(k);
      if (!S.thumbCache.has(a.id)) S.thumbCache.set(a.id, (await drawCard({ full_name: a.member_name, gender: a.gender, body: a.body || undefined }, a.kind)).toDataURL('image/png'));
      img.src = S.thumbCache.get(a.id);
    } catch (e) { console.warn('[almatarid]', e);}
  }
  bar.querySelectorAll('[data-ann]').forEach(b => b.onclick = () => { const a = items.find(z => z.id === b.dataset.ann); if (!a) return; markSeenAnn(a.id); if (!annCard(a)) showAnnouncementDetail(a); else openCard({ full_name: a.member_name, gender: a.gender, phone: a.phone, body: a.body || undefined }, a.kind); });
  bar.querySelectorAll('[data-andel]').forEach(x => x.onclick = async e => {
    e.stopPropagation();
    if (!await confirmDlg('حذف هذا الإعلان نهائياً؟')) return;
    const id = x.dataset.andel;
    try { await delAnnouncement(id); } catch (e) { console.warn('[almatarid]', e); toast('تعذر حذف الإعلان'); }
  });
  /* ann84: تعديل الإعلان — العام: العنوان + النص؛ البطاقات: الاسم الظاهر (+ نص الشكر إن وُجد) */
  bar.querySelectorAll('[data-anedit]').forEach(x => x.onclick = e => {
    e.stopPropagation();
    const a = items.find(z => z.id === x.dataset.anedit); if (a) editAnnouncement(a);
  });
  startNbCycle(items.length);
}

/* ---------- صور الأعضاء: ضغط بالمتصفح (~20KB)، تُجلب كسولًا بعد التحميل، وتحديث تلقائي ---------- */
async function fetchPhotos() {
  if (CFG.DEMO || !S.code || !S.members.length) return;
  try {
    const code = S.code, ids = allMembers().map(m => m.id);
    const r = await storagePhotos({ code, ids }, 'get_photos', { p_code: code, p_ids: ids }, { fallback: !S.photosOk }); /* fix76: من الحاوية الخاصة */
    if (!r.ok || S.code !== code || S._ending) return; /* خرج أو بدّل الرمز أثناء الجلب: لا تعود صوره */
    const sig = () => [...S.photos].map(([k, v]) => k + String(v || '').length + String(v || '').slice(-32)).join(), before = sig(); /* fix26: صورة استُبدلت (العدد نفسه) كانت لا تظهر */
    S.photos = new Map([...(r.partial ? S.photos : []), ...(r.items || []).map(x => [x.member_id, x.photo])]); S.photosOk = true;
    if (sig() !== before) render();
  } catch (e) { console.warn('[almatarid]', e);}
}
function compressPhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      let w = img.width, h = img.height; const k = Math.min(1, 360 / Math.max(w, h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      let q = 0.82, out = cv.toDataURL('image/jpeg', q);
      while (out.length > 28000 && q > 0.4) { q -= 0.12; out = cv.toDataURL('image/jpeg', q); }
      res(out);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
$('#ev-file').addEventListener('change', async e => {
  const file = e.target.files[0], eid = e.target.dataset.eid; e.target.value = '';
  if (!file || !eid) return;
  const ev = S.events.find(x => String(x.id) === String(eid)); if (!ev) return;
  try {
    const data = await compressEventPhoto(file);
    const cap = await promptDlg('تعليق على الصورة (اختياري):'); if (cap === null) return;
    if (CFG.DEMO) (ev._media = ev._media || []).push({ id: 'p' + Date.now(), kind: 'photo', url: data, caption: cap.trim() || null });
    else { const pc = canEvents() ? S.code : evDocCodes.get(String(eid)); const r = await rpc('secure_add_event_media', { p_passcode: pc, p_event_id: eid, p_kind: 'photo', p_url: data, p_caption: cap.trim() }); if (!r.ok) throw new Error(); ev.media_count = (ev.media_count || 0) + 1; }
    toast('تمت إضافة الصورة'); if ($('#evdoc')) loadEvDoc(ev, true);
  } catch (e) { console.warn('[almatarid]', e); toast('تعذر رفع الصورة'); }
});
$('#photo-file').addEventListener('change', async e => {
  const file = e.target.files[0], mid = e.target.dataset.mid; e.target.value = '';
  if (!file || !mid) return;
  try {
    const data = await compressPhoto(file);
    if (CFG.DEMO) { S.photos.set(mid, data); }
    else {
      const r = await rpc('secure_set_photo', { p_passcode: S.code, p_member_id: mid, p_photo: data });
      if (!r.ok) throw new Error(r.error || 'failed');
      S.photos.set(mid, data);
    }
    toast('تم حفظ الصورة'); profile(mid); render();
  } catch (e) { console.warn('[almatarid]', e); toast('تعذر حفظ الصورة'); }
});
/* توقيع الحزمة (ann61 + الجولة 12): يُحسب في load() أيضاً — وإلا أعاد أول تحديث صامت رسم الشجرة كاملة دائماً (fix06) */
const bundleSig = b => JSON.stringify([b.role, b.women_names_visible, b.featured_sections,
      (b.members || []).map(m => [m.id, m.full_name, m.nickname, m.gender, m.is_alive, m.father_id, m.wife_mother_id, m.birth_order, m.birth_date, m.death_date, m.birth_year_text, m.death_year_text, m.phone, m.city, m.bio, m.biography_story, m.achievement_badge, m.badge_is_job, m.audio_url, m.name_public, m.name_hidden, m.name_masked]),
      (b.wives || []).map(w => [w.id, w.husband_id, w.full_name, w.family_name, w.marriage_status, w.member_id, w.name_public, w.name_hidden]),
      (b.events || []).map(e => [e.id, e.title, e.event_date, e.location_name, e.location_url, e.description, e.story]), b.branches || [], b.branch || null]);
document.addEventListener('close', e => { if (e.target.tagName === 'DIALOG' && S.code && Date.now() - _refAt > 9e4) setTimeout(silentRefresh, 600); }, true);
const endReason = () => S.role === 'user' ? 'حسابك معطّل أو تغيّر كودك — راجع المالك' : 'تغيّر رمز الدخول — ادخل بالرمز الجديد';
let _refAt = Date.now();
async function silentRefresh() {
  const guest = !S.code && S.role === 'visitor' && S.members.length > 0; /* fix25: زائر «الرابط المفتوح» كان لا يتحدّث حتى إعادة التحميل */
  if (CFG.DEMO || S._ending || (!S.code && !guest) || document.hidden) return;
  if (document.querySelector('dialog[open]')) { /* fix81: كانت النافذة المفتوحة توقف الفحص، فيبقى من أُوقف حسابه يرى البيانات. فحص خفيف بلا رسم: يخرج المرفوض فقط، والتحديث يأتي مع إغلاقها */
    const c = S.code; if (!c) return;
    try { const b = await getBundle(undefined, S._etag && S._etag.code === c ? S._etag.v : ''); if (S.code !== c || S._ending) return; if (b && !b.ok && b.error && b.error !== 'locked') endSession(endReason()); else if (S.role === 'user') await userRecheck(); }
    catch (e) { console.warn('[almatarid]', e); }
    return;
  }
  try {
    const code = S.code, kept = S._etag && S._etag.code === code && S._etag.role === S.role ? S._etag : null;
    let b = await getBundle(undefined, kept ? kept.v : null);
    if (S._ending || (guest && S.code)) return; /* fix20 — وfix25: دخل برمزه أثناء الجلب */
    const same = !!b.unchanged && !!kept;
    if (same) b = kept.b; /* لم يتغير شيء: الحزمة المحفوظة في الذاكرة هي نفسها */
    if (guest && !b.ok) { /* أغلق المالك الرابط المفتوح: تُمسح نسخة الجهاز وتُعرض البوابة، ولا يُمس رمز محفوظ */
      if (b.error !== 'code_required') return;
      S._ending = true; try { sessionStorage.setItem('almatarid_end_msg', 'أصبحت الشجرة محمية برمز العائلة — ادخل برمزك'); } catch (e) { /* تجاهل */ }
      await clearCachedBundle().catch(() => {}); location.reload(); return;
    }
    /* fix07: الكود لم يعد صالحاً (مستخدم معطّل/محذوف أو تغيّر الرمز) — في وضع «رمز العائلة» يرفض الخادم الحزمة،
       وفي «الرابط المفتوح» يعيدها لزائر: كلاهما يُنهي الجلسة. القفل المؤقت (locked) ليس خروجاً. */
    const wasIn = !!S.code && S.role && S.role !== 'visitor';
    if (!b.ok) { if (wasIn && b.error && b.error !== 'locked') /* fix25: أي رفض صريح مسمّى يُنهي الجلسة لا code_required وحده؛ القفل المؤقت وأعطال الشبكة/الخادم لا */ endSession(endReason()); return; }
    if (wasIn && b.role === 'visitor') { endSession(endReason()); return; }
    /* الجولة 14 (مقترح 4): حزمة أعضاؤها فارغون لا تستبدل بيانات سليمة قائمة — خطأ خادمي مؤقت لا يفرّغ الشجرة */
    if (!(b.members || []).length && S.members.length) { console.warn('[almatarid] silentRefresh: تجاهل حزمة فارغة'); return; }
    if (S.offline) { S.offline = false; const offEl = $('#offline'); if (offEl) offEl.hidden = true; toast('📶 عاد الاتصال — تم تحديث الشجرة'); }
    syncRetryPending(); /* fix14 */
    _refAt = Date.now();
    /* fix26: ما يخفيه المالك وما يُضاف للأقسام كان لا يصل صفحةً مفتوحة إلا بإعادة تحميلها */
    loadFeatureFlags(); if (S.code && _refAt - _secAt > 6e5) loadFamilyState();
    cacheBundle(b); /* E-03: تحديث النسخة المحفوظة دون اتصال عند كل تحديث ناجح */
    /* الجولة 12: احسب التوقيع من الحزمة الجديدة قبل الاستبدال، ووسّعه ليشمل
       الجنس وترتيب الميلاد والأم والتواريخ والهاتف والنبذة — التوقيع القديم
       كان يغفلها فتبقى الشجرة قديمة رغم تغيرها خادمياً. */
    /* ann61: لا تعيد رسم الشجرة إذا لم تتغير البيانات (كان التحديث كل 90 ثانية يضيّع البحث وموضع التصفح) */
    const sig = bundleSig(b);
    if (same) { checkAnnouncements(true); fetchPhotos(); if (S.role === 'user') await userRecheck(); return; }
    /* fix06: الكود الفردي يعود من الخادم بدور «family» — لا يُسقط هوية المستخدم وصلاحياته كما يفعل إقلاع الصفحة (applyUserSession)؛
       وإن لم يعد دوره «family» (عُطّل أو تغيّر الرمز) تسقط هويته وصلاحياته معه */
    if (S.role === 'user' && b.role !== 'family') { S.user = null; S.perms = []; sessionStorage.removeItem('almatarid_user_token'); }
    S.members = b.members; S.outside = []; S.wives = b.wives; S.events = b.events || []; S.role = S.role === 'user' && b.role === 'family' ? 'user' : b.role; S.branches = b.branches || []; S.branch = b.branch || null;
    index(); /* fix26: كانت S.byId تبقى على نسخ قديمة فيُحفظ العضو بها — ويشمل guardLiving */
    S.womenPublic = b.women_names_visible === true; S.womenVisible = S.womenPublic || !!b.women_unlocked; S.accessStats = b.access_stats || null;
    if (Array.isArray(b.featured_sections)) S.featured = b.featured_sections;
    if (sig !== S._sig) { S._sig = sig; updateBranchVisibilityBar(); render(); showEvent(); applyRole(); renderFeat(); inboxBadge(); }
    S._etag = b.etag ? { v: b.etag, code, role: S.role, b } : null;
    checkAnnouncements(true);
    fetchPhotos();
    if (S.role === 'user') await userRecheck();
  } catch (e) { console.warn('[almatarid]', e);}
}
/* fix07: صلاحيات المستخدم الفردي تُراجع مع كل تحديث صامت (SQL 20: app_user_whoami بلا جلسة جديدة)؛
   قبل SQL 20: app_user_login كل 10 دقائق. سحب صلاحية يُسقط أزرارها فوراً، والتعطيل/الحذف يُنهي الجلسة. */
let _whoRpc = null, _whoAt = 0;
async function userRecheck() {
  if (CFG.DEMO || S.role !== 'user' || !S.code) return;
  let u;
  if (_whoRpc !== false) {
    try { u = await rpc('app_user_whoami', { p_code: S.code }); _whoRpc = true; }
    catch (e) { if (!_fnMissing(e)) throw e; _whoRpc = false; }
  }
  if (_whoRpc === false) {
    if (Date.now() - _whoAt < 6e5) return;
    _whoAt = Date.now();
    const r = await rpc('app_user_login', { p_code: S.code });
    u = r && r.success ? { success: true, active: true, ...r } : r && r.disabled ? { success: true, active: false } : { success: false, locked: replyIs(r, 'locked', /محاولات خاطئة/) };
    if (r && r.token) sessionStorage.setItem('almatarid_user_token', r.token);
  }
  if (!u || u.locked || (u.success && typeof u.active !== 'boolean')) return; /* القفل المؤقت أو رد غير مفهوم لا يُخرج أحداً */
  if (!u.success || !u.active) { endSession(u.success ? 'حسابك معطّل من المالك — راجعه' : 'كودك لم يعد صالحاً — راجع المالك'); return; }
  const np = (Array.isArray(u.perms) ? u.perms : []).filter(k => ALL_PERMS.includes(k)).sort();
  const old = [...(S.perms || [])].sort();
  S.user = { name: u.name, title: u.title || '', member_id: u.member_id || null };
  if (JSON.stringify(np) !== JSON.stringify(old)) {
    S.perms = np; applyRole(); render();
    toast(np.length < old.length || old.some(k => !np.includes(k)) ? '🔒 حدّث المالك صلاحياتك — أُزيل ما سُحب منها' : '🔓 حدّث المالك صلاحياتك');
  }
}
/* fix07: إنهاء الجلسة دون سؤال — المعلّق يُركن مشفّراً (familyClearLocal) ثم تُعاد الصفحة على البوابة/الزائر مع السبب */
async function endSession(msg, relay) {
  if (S._ending) return; S._ending = true;
  try { await familyClearLocal({ silent: true, relay, msg }); } catch (e) { console.warn('[almatarid]', e); }
  forgetCode(); sessionStorage.removeItem('almatarid_user_token');
  try { sessionStorage.setItem('almatarid_end_msg', msg); } catch (e) { /* تجاهل */ }
  await clearCachedBundle().catch(() => {}); /* fix19: نسخة الشجرة على الجهاز تُمسح عند إنهاء الجلسة التلقائي (تعطيل/تغيّر الكود) كالخروج — محلي فقط */
  location.reload();
}
/* حساب معطّل اكتُشف بعد وصول الحزمة: يُمسح كل شيء وتُعاد الصفحة بالسبب */
async function endDisabled() {
  S._ending = true; forgetCode(); try { sessionStorage.setItem('almatarid_end_msg', 'حسابك معطّل من المالك — راجعه'); } catch (e) { /* تجاهل */ }
  await clearCachedBundle().catch(() => {}); location.reload();
}
/* fix94 (أمر المالك 31 ديسمبر 2026): أُلغي الخروج بعد ساعة بلا استخدام (كان من fix20)؛ كان يمسح «تذكّرني» ويوقف شاشة العرض.
   الجلسة تنتهي بزر الخروج، أو بتغيّر الرمز أو تعطيل الحساب. ونافذة بقيت مفتوحة بنسخة أقدم ما زالت تعدّ الساعة وتُخرج أخواتها معها، فيُجدَّد لها آخر استخدام. */
const actKeep = () => { try { localStorage.setItem('almatarid_last_act', String(Date.now())); } catch (e) { /* بلا تخزين لا نوافذ أخرى تُخرجنا */ } };
actKeep(); setInterval(actKeep, 6e5);
document.addEventListener('visibilitychange', () => { if (!document.hidden && window._almAuto && Date.now() - _refAt > 9e4) silentRefresh(); }); /* fix26: العائد بعد غياب يرى الجديد فوراً لا بعد 90 ثانية */

/* ---------- محرر العائلة: زوجات وأبناء الأب في شاشة واحدة، لصق جماعي، حفظ واحد ---------- */
function familyEditor(fid) {
  /* الجولة 13 (ج): رفض الفتح من العميل لغير المصرح لهم — كما تفعل شاشة البطاقات وإعادة الترتيب (الحفظ نفسه يرفضه الخادم أصلاً) */
  if (!canTree() && S.role !== 'branch' && !hasPerm('members.familyEditor')) { toast('هذه الميزة متاحة للمالك والمحرر ومسؤول الفرع فقط.'); return; }
  if (!fid) {
    const opts = [['', 'اختر…'], ...S.members.filter(m => !isFemale(m)).sort(byName).map(m => [m.id, m.full_name])];
    return openForm('محرر العائلة: اختر الأب', [{ k: 'f', label: 'الأب', type: 'select', opts }], d => { if (!d.f) throw new Error('اختر الأب'); setTimeout(() => familyEditor(d.f), 0); });
  }
  const f = S.byId.get(fid); if (!f) return;
  const wives = S.wives.filter(w => w.husband_id === fid), kids = kidsAll(fid);
  showInfo(`<h2>👨‍👩‍👧 عائلة ${esc(f.full_name)}</h2>
   <h3>الزوجات</h3>
   ${wives.map(w => `<div class="evrow"><div><b>${esc(w.full_name)}</b>${w.member_id ? '<small>مرتبطة بسجلها في الشجرة</small>' : ''}</div></div>`).join('') || '<p class="sub">لا زوجات مسجلات — أضف من ملف الأب.</p>'}
   <h3>الأبناء (${kids.length}) — عدّل الاسم أو الجنس في مكانه</h3>
   ${kids.map(k => `<div class="frow"><input data-kn="${esc(k.id)}" value="${esc(k.full_name)}"><select data-kg="${esc(k.id)}"><option value="male"${!isFemale(k) ? ' selected' : ''}>ذكر</option><option value="female"${isFemale(k) ? ' selected' : ''}>أنثى</option></select></div>`).join('') || '<p class="sub">لا أبناء بعد.</p>'}
   <h3>إضافة أبناء دفعة واحدة</h3>
   <p class="sub">اسم في كل سطر، وتُضاف كلها عند الحفظ. للبنات اختم السطر بكلمة «بنت».</p>
   <textarea id="fe-new" rows="4" placeholder="اسم الابن الأول&#10;اسم الابنة الثانية بنت"></textarea>
   <div class="frow"><label>أم المضافين</label><select id="fe-mom"><option value="">—</option>${wives.map(w => `<option value="${esc(w.id)}">${esc(w.full_name)}</option>`).join('')}</select></div>
   <div class="row adm"><button id="fe-save">💾 حفظ الكل</button></div>
   <p class="sub" id="fe-msg"></p>`);
  if (wives.length > 12) { const momSel = $('#fe-mom'), inp = document.createElement('input'), wrap = document.createElement('div'); inp.className = 'selfilter'; inp.type = 'search'; inp.placeholder = '🔍 ابحث بالاسم…'; wrap.className = 'selrow'; momSel.before(wrap); wrap.append(inp, momSel); bindSelectSearch(momSel, inp); }
  $('#fe-save').onclick = async () => {
    const msg = $('#fe-msg'), btn = $('#fe-save'), left = [], edits = [];
    btn.disabled = true; msg.textContent = 'جارٍ الحفظ…'; /* fix26: ضغطة ثانية كانت تضيف الأبناء مرتين */
    let done = 0, fail = 0;
    for (const inp of document.querySelectorAll('[data-kn]')) {
      const k = S.byId.get(inp.dataset.kn); if (!k) continue;
      const name = inp.value.trim(), g = document.querySelector(`[data-kg="${esc(k.id)}"]`).value, over = {};
      if (name && name !== k.full_name) over.full_name = name;
      if (g !== (isFemale(k) ? 'female' : 'male')) over.gender = g;
      if (Object.keys(over).length) edits.push([k, over]);
    }
    if (edits.length) try {
      const fresh = await freshMembers();
      await memberGuard(edits.map(([k, over]) => ({ cur: fresh.get(k.id) || k, over })));
      for (const [k, over] of edits) try { await saveMemberData(k, over, fresh); done++; } catch (e) { console.warn('[almatarid]', e); fail++; }
    } catch (e) { msg.textContent = e.message; btn.disabled = false; return; }
    const mom = $('#fe-mom').value || null;
    let order = kids.length;
    for (const raw of $('#fe-new').value.split('\n')) {
      let name = raw.trim(); if (!name) continue;
      const line = name; let gender = 'male';
      if (/\s(بنت|أنثى)$/.test(name)) { gender = 'female'; name = name.replace(/\s(بنت|أنثى)$/, '').trim(); }
      try { await op('secure_save_member', { p_id: null, p_full_name: name, p_nickname: null, p_gender: gender, p_father_id: fid, p_wife_mother_id: mom, p_birth_order: ++order, p_phone: null, p_is_alive: true, p_birth_year_text: null, p_death_year_text: null, p_biography_story: null, p_passcode: S.code }, () => S.members.push({ id: 'n' + Date.now() + order, full_name: name, gender, father_id: fid, wife_mother_id: mom, birth_order: order, is_alive: true, created_at: Date.now() })); done++; } catch (e) { console.warn('[almatarid]', e); fail++; left.push(line); }
    }
    const note = `تم حفظ ${done} تغيير${fail ? ` — وتعذر ${fail}${left.length ? ' (بقيت أسماؤهم في الحقل لإعادة المحاولة)' : ' (راجعها من ملف كل فرد)'}` : ''}.`;
    $('#fe-new') && ($('#fe-new').value = left.join('\n')); msg.textContent = note; btn.disabled = false;
    try { if (!CFG.DEMO) await refresh(); else render(); } catch (e) { console.warn('[almatarid]', e); return; }
    if (msg.isConnected && $('#profile').open) { familyEditor(fid); $('#fe-new').value = left.join('\n'); $('#fe-msg').textContent = note; }
  };
}
$('#m-family').onclick = menuClose(() => familyEditor(null));

/* fix89: الأقسام في js/sections.js تُجلب عند أول فتح (كأدوات الصور). لكل دالة منها هنا بديل يجلب الملف ثم يستدعيها */
let _sections = null, _secBusy = 0; /* _secBusy: قسم طلبه المستخدم ويجري جلبه — لا تقاطعه النوافذ التلقائية */
function loadSections() {
  return _sections ||= new Promise((res, rej) => {
    const s = document.createElement('script'), app = document.querySelector('script[src*="js/app.js"]');
    s.src = 'js/sections.js' + (app && app.src.includes('?') ? app.src.slice(app.src.indexOf('?')) : '');
    s.onload = () => res(); s.onerror = () => { _sections = null; s.remove(); rej(new Error('sections')); };
    document.head.appendChild(s);
  });
}
for (const n of ['openAiKinAssistant', 'openFamilyGame', 'openFamilyTimeline', 'openAudioStories', 'open3dView', 'openPdfExport', 'openActivityReports', 'openSnapshots', 'openLineageCard', 'renderEventRSVP', 'openInvites', 'openFamilyArchive', 'openKioskMode', 'openFamilyBook', 'openDuaMemorial', 'openAnnualCalendar', 'openWaAnnouncements', 'openDataQualityDashboard', 'openTreeCompletionHints', 'openCsvImportModal', 'openAlternativeCharts', 'openNetworkGraph', 'setDescendantsFilter', 'setAncestorsFilter', 'clearTreeFilter', 'openAncestorsDescendantsModal', 'openSiblingReorderModal', 'openEventsTimelineMap', 'openAntiqueMapLayerModal', 'openSurnameOriginPage', 'openRelativesHelpBoard', 'openMemberPhotoAlbum', 'openPhotoExifMapModal', 'openTranscribeModal', 'openCemeteriesModal', 'openQrShareModal', 'openPersonalInvitesModal', 'openFamilyNewsModal', 'openFamilyVoteModal', 'openCareersDirectoryModal', 'openTimeCapsuleModal', 'openLifeStoryModal', 'openMemberStoriesModal', 'openFamilyRules', 'openNotablesBiographies', 'openCouncilDecreesModal', 'openFamilyFundModal', 'openBlankTreeModal', 'openReadyReportsModal', 'openExportTreeMediaModal']) {
  const stub = (...a) => (_secBusy++, loadSections().then(() => { if (window[n] === stub) throw new Error(n); return window[n](...a); })
    .catch(e => { if (e.message !== 'sections') throw e; toast('⚠️ تعذر تحميل القسم — تأكد من الإنترنت وحاول من جديد'); })
    .finally(() => _secBusy--));
  window[n] = stub;
}

/* ---------- البداية ---------- */
(async () => {
  try {
    if (CFG.DEMO) { $('#demo').hidden = false; await load(); return; }
    S.caps = capsRead();
    const endMsg = sessionStorage.getItem('almatarid_end_msg'); sessionStorage.removeItem('almatarid_end_msg'); /* fix07: سبب إنهاء الجلسة */
    await rememberedCodeRestore(); /* fix15: الجهاز يتذكر الدخول */
    if (!(await load(sessionStorage.getItem('code')))) {
      const old = sessionStorage.getItem('code'); let why = '';
      if (S.locked) sessionStorage.removeItem('code');
      else {
        if (old) { /* fix19: كود محفوظ رفضه الخادم عند الفتح = إنهاء جلسة؛ القفل المؤقت والانقطاع لا يمسحان. fix26: ويُذكر السبب — كانت البوابة تظهر فارغة */
          const du = /^\d{8}$/.test(old) ? await tryUserLogin(old).catch(() => null) : null;
          why = du && du.disabled ? 'حسابك معطّل من المالك — راجعه.' : 'تغيّر رمز الدخول — ادخل بالرمز الجديد.';
          await clearCachedBundle().catch(() => {});
        }
        const kept = await loadCachedBundle();
        if (kept && !roleOk(kept.bundle)) await clearCachedBundle().catch(() => {}); /* نسخة زائر من أيام الرابط المفتوح */
        forgetCode();
      }
      $('#chips').textContent = 'الشجرة محمية برمز العائلة'; _booting = false; syncClosed(); showGate(S.locked ? 'محاولات خاطئة كثيرة. انتظر 15 دقيقة ثم حاول من جديد.' : (endMsg || why)); queueMicrotask(() => { applyRole(); renderFeat(); }); }
    else if (endMsg) showInfo(`<h2>ℹ️ انتهت جلستك</h2><p class="sub">${esc(endMsg)}</p>`); /* نافذة لا تُطمس كالإشعار العابر */
    else if (S.role === 'family' && sessionStorage.getItem('code')) { /* إصلاح: الكود الفردي يستعيد هويته وصلاحياته بعد تحديث الصفحة كما عند الدخول (كان يرجع «فرد عائلة» بلا أزرار تعديل) */
      const code = sessionStorage.getItem('code'), u = notUserCode(code) ? null : await tryUserLogin(code).catch(() => null);
      if (u && u.disabled) await endDisabled();
      else if (u) applyUserSession(u, code);
    }
    else if (S.role === 'visitor' && !S.offline && sessionStorage.getItem('code')) { /* fix26: رمز محفوظ لم يعد صالحاً والرابط مفتوح — كان يُعاد إرساله مع كل فتح بلا إشعار */
      const code = sessionStorage.getItem('code'), u = await tryUserLogin(code).catch(() => undefined);
      if (u && u.disabled) await endDisabled();
      else if (u) { applyUserSession(u, code); loadFamilyState(); }
      else if (u === null) { forgetCode(); toast('تغيّر رمز الدخول — ادخل بالرمز الجديد'); }
    }
    if (localStorage.getItem('almatarid_kids')) { if (S.code && S.members.length) openKidsMode(); else localStorage.removeItem('almatarid_kids'); } /* fix85 */
    if (S.role && S.role !== 'visitor' && !endMsg) scheduleIdentityAsk(); /* fix15: جهاز بلا هوية بعد — اختر اسمك (يتخطى إن اختير أو تُخطّي) */
  } catch (e) { /* fix26: عودة الاتصال تعيد الفتح — كانت الصفحة تبقى فارغة حتى يعيد تحميلها بنفسه */
    console.warn('[almatarid]', e); const net = /تعذر الاتصال|انتهت مهلة/.test((e && e.message) || '');
    $('#chips').textContent = net ? 'تعذر الاتصال بالخادم' : 'تعذر فتح الشجرة — أعد تحميل الصفحة';
    if (net) window.addEventListener('online', () => setTimeout(() => location.reload(), 1200), { once: true });
  } finally { _booting = false; syncClosed(); }
})();

/* ---------- الأقسام المُبرزة بالشريط العلوي (ann25) ---------- */
/* المالك والمحرر يفعّلان ⭐ من قائمة الأقسام نفسها، فتظهر كأزرار بارزة أعلى الصفحة لكل الزوار */
/* توحيد 18 ديسمبر 2026: العنصر الرابع مفتاح الميزة في السجل (المفاتيح المخزنة قديمة
   cities/events لا تطابق مفاتيح الميزات map-spread/events-reminders، فكان الشريط
   المميز يتجاهل إخفاءهما) — الشريط يتبع featOn وfeatRoleOk كغيره */
const FEAT = [
  ['cities', '🗺️ خريطة المدن', '#m-cities', 'map-spread'], ['fullstats', '📊 الإحصائيات', '#m-fullstats', 'fullstats'], ['names', '📋 جميع الأسماء', '#m-names', 'names'],
  ['events', '🎉 مناسبات الأسرة', '#m-events', 'events-reminders'], ['honor', '🏅 لوحة الشرف', '#m-honor', 'honor'],
  ['cards', '💌 بطاقات التهاني', '#m-cards', 'cards'], ['kin', '🧭 مستكشف القرابة', '#m-kin', 'kin'],
  ['suggest', '📝 اقتراح وتصحيح', '#m-suggest', 'suggest'], ['csv', '📊 تصدير إكسل', '#m-csv', 'csv']
];
/* الجولة 10: هاتان الميزتان لهما زر مخصص في الترويسة أصلاً (btn-lang / btn-alerts) — لا تُثبَّتا في الشريط حتى لا يظهر زرّان */
const NO_STRIP_PIN = ['lang-toggle', 'branch-alerts'];
const featLabel = (k, arLabel) => isEn() ? ((FEAT_EN && FEAT_EN[k]) || arLabel) : arLabel;
function renderFeat() {
  const nav = $('#feat');
  if (nav) {
    /* الجولة 14: قسم أساسي أخفاه المالك من جدول الميزات لا يظهر بطاقته في الشريط المميز أيضاً */
    const list = FEAT.filter(([k, , , fk]) => (S.featured || []).includes(k) && featOn(fk) && featRoleOk(featByKey(fk))).map(([k, label]) => [k, featLabel(k, label)]); /* توحيد: الشريط المميز كالأقسام تماماً */
    /* نظام الإخفاء: بطاقات الميزات المثبّتة تُلحق ببطاقات الأقسام الأساسية — المجموع سقفه 6، وبلا تكرار لقسم مميز أصلاً */
    const pins = (S.pinnedFeatures || []).filter(k => { const f = FEATURES.find(x => x.key === k); return f && f.btn && featOn(k) && featRoleOk(f) && !NO_STRIP_PIN.includes(k) && !(S.featured || []).includes(k) && !FEAT.some(([fk0, , , fk]) => fk === k && (S.featured || []).includes(fk0)); /* fix09: «مناسبات» مثبّتة (events-reminders) مع قسم «مناسبات» المُبرز (events) كانت تظهر مرتين */ }).map(k => [k, fname(FEATURES.find(x => x.key === k))]);
    const all = list.concat(pins);
    nav.hidden = !all.length;
    nav.innerHTML = all.map(([k, label]) => `<button type="button" class="feat-btn" data-feat-go="${k}">${esc(label)}</button>`).join('');
    nav.querySelectorAll('[data-feat-go]').forEach(b => b.onclick = () => { const t = FEAT.find(([k]) => k === b.dataset.featGo); if (t) { const el = $(t[2]); if (el) el.click(); } else openFeature(b.dataset.featGo); });
  }
  document.querySelectorAll('.feat-tg').forEach(s => {
    const on = (S.featured || []).includes(s.dataset.featTg);
    s.textContent = on ? '⭐' : '☆'; s.classList.toggle('on', on);
    s.title = on ? T('featTgOn') : T('featTgOff');
  });
}
async function toggleFeat(key) {
  const cur = new Set(S.featured || []);
  if (!cur.has(key) && pinTotal() >= 6) { toast(T('toastStripFull')); return; } /* سقف 6 بطاقات (أساسية + ميزات) */
  cur.has(key) ? cur.delete(key) : cur.add(key);
  S.featured = FEAT.map(([k]) => k).filter(k => cur.has(k));
  renderFeat();
  try {
    await op('secure_set_featured_sections', { p_passcode: S.code, p_sections: S.featured }, () => {});
    toast('تم حفظ الأقسام المُبرزة');
  } catch (e) { console.warn('[almatarid]', e); toast('تعذر الحفظ — أعد المحاولة بعد قليل'); }
}
function initFeatToggles() {
  if (!isStaff() && !hasPerm('settings.features')) return;
  FEAT.forEach(([key, , sel]) => {
    const btn = $(sel); if (!btn || btn.querySelector('.feat-tg')) return;
    const s = document.createElement('span');
    s.className = 'feat-tg'; s.dataset.featTg = key; s.textContent = '☆'; s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'إبراز بالصفحة');
    s.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); toggleFeat(key); });
    btn.appendChild(s);
  });
  renderFeat();
}

/* ---------- نظام إخفاء الميزات + جدول المنبثقة + الشريط المثبّت (الجولة الخامسة) ---------- */
/* أمر المالك 2026-11-24: كل الميزات الـ66 (الـ44 + الـ19 + بوابة النساء + تقسيم الميثاق/التراجم) مخفية افتراضياً،
   والجولة 14 أضافت الأقسام الأساسية الستة ظاهرة افتراضياً (المجموع 72)، والمالك وحده
   يظهرها من جدول منبثق (مجمّع حسب الفئة + بحث) بمفتاح مستقل لكل ميزة؛ والرئيسية تحمل فقط المثبّت
   (شريط واحد حتى 6 بطاقات). التخزين خادمي (system_settings.visible_features / pinned_features)
   عبر get_feature_flags / secure_set_feature_flags في 02_trial_additions.sql، مع احتياط localStorage. */
const FEAT_CATS = [['backup', '💾 النسخ والأمان'], ['privacy', '🔒 الخصوصية والأعضاء'], ['data', '📋 البيانات والجودة'], ['charts', '📊 المخططات والعرض'], ['search', '🔍 البحث واللغات'], ['events', '🎉 المناسبات والخرائط'], ['heritage', '📜 التراث والقصص'], ['media', '🖼️ الصور والوثائق'], ['share', '🤝 التواصل والمشاركة'], ['council', '🏛️ المجلس والتقارير']];
/* key: مفتاح ثابت | btn: زر القائمة (null = بلا زر: إعداد أو في الملف) | cat: الفئة | role: 'owner' = مالك فقط */
const FEATURES = [
  /* النسخ والأمان */
  { key: 'daily-backup', btn: '#m-backups', cat: 'backup', role: 'owner', perm: 'backup.snapshot', name: '💾 النسخ الاحتياطي التلقائي اليومي', desc: 'نسخة يومية من قاعدة البيانات مع إشعار للمالك' },
  { key: 'snapshot-restore', btn: '#m-snap', cat: 'backup', ownerOpen: true, role: 'owner', perm: 'backup.snapshot', name: '📸 استعادة من لقطة', desc: 'استعادة الشجرة من لقطة سابقة مع تأكيد مزدوج' },
  { key: 'owner-2fa', btn: '#m-settings', cat: 'backup', role: 'owner', name: '🔐 المصادقة الثنائية للمالك', desc: 'رمز PIN يحمي الإعدادات الحساسة' },
  /* الخصوصية والأعضاء */
  { key: 'living-privacy', btn: null, cat: 'privacy', kind: 'setting', def: true, /* fix25: مفعّلة ما لم يوقفها المالك صراحة ('-key') — كانت تتوقف إن غاب المفتاح عن قائمة الخادم */ name: 'إخفاء الأحياء عن الزوار', desc: 'بيانات الأحياء (المدينة والكنية والنبذة والصورة) مخفية عن الزوار — مفعّلة افتراضياً' },
  { key: 'approx-dates', btn: null, cat: 'privacy', kind: 'setting', name: '📅 التواريخ التقريبية', desc: '«نحو 1320 هـ» و«بين عامين» للأجداد القدامى في نموذج العضو' },
  { key: 'this-is-me', btn: '#m-this-is-me', cat: 'privacy', def: true, /* fix11: كان زره في أزرار التكبير ظاهراً للجميع — انتقل إلى «ملفي» فيبقى ظاهراً افتراضياً */ name: '👤 زر «هذا أنا»', desc: 'حدّد موقعك في الشجرة لعرض أقاربك وتوسيطها عليك' },
  { key: 'photo-album', btn: null, cat: 'privacy', kind: 'profile', name: '🖼️ ألبوم صور لكل عضو', desc: 'صور كل عضو مجمعة في ألبومه (يُفتح من ملف العضو)' },
  /* الجولة 14 (مقترح 3): الأقسام الأساسية الستة دخلت السجل ليتحكم المالك بإظهارها/إخفائها من جدول
     الميزات، وهي ظاهرة افتراضياً (def) كما كانت قبل الدمج — لا تختفي عن العائلة بعد التحديث،
     وبوابات أدوارها كما هي (إكسل والاقتراحات للمالك، البطاقات للمالك/المحرر/مسؤول الفرع). */
  { key: 'names', btn: '#m-names', cat: 'charts', def: true, always: true, name: '📋 جميع الأسماء', desc: 'قسم أساسي: بحث وقائمة بجميع أسماء أعضاء الأسرة' },
  { key: 'honor', btn: '#m-honor', cat: 'heritage', def: true, name: '🏅 لوحة الشرف', desc: 'قسم أساسي: شارات التميز — المؤسس وحفظة كتاب الله والشاعر' },
  { key: 'kin', btn: '#m-kin', cat: 'charts', def: true, always: true, name: '🧭 مستكشف القرابة', desc: 'قسم أساسي: صلة القرابة بين عضوين من النسب المسجل' },
  { key: 'inbox', btn: '#m-inbox', cat: 'share', def: true, role: 'owner', perm: 'settings.inbox', name: '📥 صندوق الاقتراحات', desc: 'قسم أساسي للمالك فقط: الاقتراحات والتصحيحات الواردة — لا يُحذف أي طلب' },
  { key: 'csv', btn: '#m-csv', cat: 'data', def: true, role: 'owner', perm: 'backup.export', name: '📊 تصدير إكسل', desc: 'قسم أساسي للمالك فقط: تصدير بيانات الأعضاء إلى ملف إكسل' },
  { key: 'cards', btn: '#m-cards', cat: 'share', def: true, roles: ['owner', 'editor', 'branch', 'family'], perm: 'events.cards', name: '💌 بطاقات التهاني', desc: 'مولود وخطبة وعقد قران وزواج وتخرج ووظيفة وترقية ونجاح وسلامة ومنزل، وبطاقة الشكر' },
  /* fix27: follow = قسم انفصل عن قسم سابق — ما أخفاه المالك قبل الفصل يبقى مخفياً، ثم لكلٍّ مفتاحه المستقل */
  { key: 'condolences', btn: '#m-condolences', cat: 'share', def: true, follow: 'cards', roles: ['owner', 'editor', 'branch', 'family'], perm: 'events.cards', name: '🕊️ بطاقات التعازي', desc: 'بطاقة تعزية بالفقيد وحدها — بلا تهانٍ ولا نص شكر' },
  /* البيانات والجودة */
  { key: 'data-quality', btn: '#m-data-quality', cat: 'data', name: '✅ لوحة جودة البيانات', desc: 'تنبيهات عن البيانات الناقصة أو المتناقضة في الشجرة' },
  { key: 'date-conflicts', btn: '#m-data-quality', cat: 'data', name: '⚠️ كشف تناقض التواريخ', desc: 'تنبيه عند وفاة قبل الميلاد أو تواريخ مستحيلة' },
  { key: 'completion-hints', btn: '#m-completion-hints', cat: 'data', name: '💡 تلميحات إكمال الشجرة', desc: 'اقتراحات لسد الفجوات في الشجرة' },
  { key: 'branch-gaps', btn: null, cat: 'data', name: '📋 تقرير النواقص لكل فرع', desc: 'أعضاء بلا سنة ميلاد أو بلا تاريخ وفاة أو بلا أم مسجلة — لكل فرع، لتمكين حملة إكمال البيانات (التعبئة عمل مسؤولو الفروع، لا تُملأ أي بيانة تلقائياً)' },
  { key: 'csv-import', btn: '#m-csv-import', cat: 'data', name: '📥 استيراد جماعي من Excel/CSV', desc: 'إضافة أعضاء دفعة واحدة مع معاينة، بلا حذف' },
  /* المخططات والعرض */
  { key: 'wall-tree', btn: '#m-wall', cat: 'charts', def: true, always: true, role: 'owner', /* fix98: كان المشجر الجداري داخل «تصدير PDF» المخفي فلا يفتحه المالك */ name: '🖼️ مشجر جداري', desc: 'للمالك فقط: لوحة الشجرة الجدارية للطباعة بمقاس A0، أو A3 وA4، أو ملف PDF' },
  { key: 'alt-charts', btn: '#m-alt-charts', cat: 'charts', name: '📊 مخططات بديلة', desc: 'مروحة الأجداد والساعة الرملية والنسل' },
  { key: 'network-graph', btn: '#m-network-graph', cat: 'charts', name: '🕸️ مخطط شبكة علاقات', desc: 'شبكة القرابة الكاملة في مخطط واحد' },
  { key: 'anc-desc-filter', btn: '#m-anc-desc', cat: 'charts', name: '🎯 عرض أسلاف فقط / نسل فقط', desc: 'تصفية الشجرة على أسلاف شخص أو نسله' },
  { key: 'member-directory', btn: '#m-member-directory', cat: 'charts', name: '📖 دليل أعضاء كامل', desc: 'قائمة كل الأعضاء مرتبة بالجيل والأبجدية' },
  { key: 'branch-bar', btn: null, cat: 'charts', kind: 'setting', def: true, /* fix50: إخفاؤه من الجدول يخفيه عن الجميع؛ وزر «إخفاء شريط الفروع» في الإدارة لجهاز صاحبه وحده */ name: '🌿 شريط فروع الشجرة', desc: 'الشريط فوق الشجرة لإظهار الفروع وإخفائها — إخفاؤه هنا يخفيه عن العائلة كلها' },
  { key: 'branch-trees', btn: '#m-branch-trees', cat: 'charts', name: '🌿 أشجار منفصلة لكل فرع', desc: 'عرض فرع واحد مع إخفاء/إظهار الفروع' },
  { key: 'reorder-tree', btn: '#m-reorder-tree', cat: 'charts', name: '↕️ إعادة ترتيب الأبناء', desc: 'ترتيب الأبناء بالأسهم (مالك/محرر/فرع)' },
  { key: 'antique-map', btn: '#m-antique-map', cat: 'charts', name: '🎨 رسم تزييني لبلاد العائلة', desc: 'رسم زخرفي، ليس خريطة' },
  { key: '3d-view', btn: '#m-3d-view', cat: 'charts', name: '🌌 العرض السينمائي ثلاثي الأبعاد', desc: 'المشجر السينمائي ثلاثي الأبعاد' },
  { key: 'family-display', btn: '#m-kiosk', cat: 'charts', ownerOpen: true, name: '📺 وضع العرض العائلي', desc: 'عرض تلقائي للشاشات والاجتماعات' },
  { key: 'kin-quiz', btn: '#m-game', cat: 'charts', name: '🎮 لعبة «اعرف قريبك»', desc: 'لعبة أسئلة عن أقاربك' },
  { key: 'kids-mode', btn: '#m-kids-mode', cat: 'charts', name: '🧒 وضع الأطفال', desc: 'عرض مبسط للأطفال' },
  /* البحث واللغات */
  { key: 'lang-toggle', btn: '#m-lang-toggle', cat: 'search', name: '🌐 واجهة عربي / إنجليزي', desc: 'تبديل لغة الواجهة' },
  { key: 'adv-search', btn: '#m-adv-search', cat: 'search', def: true, always: true, name: '🔎 بحث متقدم بفلاتر', desc: 'بحث بالجيل والمدينة والحالة مع بدائل إملائية' },
  { key: 'voice-search', btn: '#m-voice-search', cat: 'search', def: true, always: true, name: '🎙️ بحث صوتي', desc: 'ابحث بالصوت عن أي اسم' },
  { key: 'ai-kin', btn: '#m-ai-kin', cat: 'search', name: '🧭 بحث القرابة', desc: 'يجيب عن أسئلة النسب من بيانات الشجرة' },
  /* المناسبات والخرائط */
  { key: 'events-map', btn: '#m-events-map', cat: 'events', name: '📍 خريطة مناسبات العائلة', desc: 'أماكن المناسبات على الخريطة مع فلتر زمني' },
  { key: 'branch-alerts', btn: '#m-branch-alerts', cat: 'events', name: '🔔 تنبيهات فرعك', desc: 'تنبيه عند تعديل فرعك أو إضافة قريب جديد' },
  { key: 'web-push', btn: '#m-web-push', cat: 'events', name: '📲 إشعارات المتصفح (Web Push)', desc: 'اشترك لتصلك الإشعارات التي ترسلها إدارة الموقع على جهازك حتى والموقع مغلق' },
  { key: 'events-reminders', btn: '#m-events', cat: 'events', def: true, name: '🎉 تذكير المناسبات والعد التنازلي', desc: 'مناسبات قادمة مع عد تنازلي' },
  { key: 'annual-calendar', btn: '#m-calendar', cat: 'events', name: '🗓️ التقويم السنوي', desc: 'تقويم العائلة هجري وميلادي' },
  { key: 'dua-deceased', btn: '#m-dua-deceased', cat: 'events', name: '🤲 تذكير الدعاء للمتوفين', desc: 'تذكير بالدعاء لمن رحلوا' },
  { key: 'map-spread', btn: '#m-cities', cat: 'events', name: '🗺️ خريطة انتشار العائلة', desc: 'انتشار الأعضاء على خريطة المدن' },
  /* التراث والقصص */
  { key: 'surname-origin', btn: '#m-surname-origin', cat: 'heritage', name: '🏺 أصل لقب «آل مطارد»', desc: 'صفحة تاريخ اللقب والجذور' },
  { key: 'life-story', btn: '#m-life-story', cat: 'heritage', name: '📖 صفحة «قصة حياة»', desc: 'محطات حياة كل عضو من بياناته المسجلة' },
  { key: 'member-stories', btn: '#m-member-stories', cat: 'heritage', name: '📜 قصص مكتوبة', desc: 'قصص أفراد العائلة مربوطة بأصحابها' },
  { key: 'family-rules', btn: '#m-rules', cat: 'heritage', name: '⚖️ ميثاق وقواعد العائلة', desc: 'ميثاق العائلة وقواعدها الداخلية' },
  { key: 'notables-biographies', btn: '#m-biographies', cat: 'heritage', name: '🏅 تراجم أعلام ورجالات آل مطارد', desc: 'تراجم يكتبها أفراد العائلة لأعلامهم' },
  { key: 'timeline', btn: '#m-timeline', cat: 'heritage', name: '⏳ الخط الزمني التفاعلي', desc: 'أحداث العائلة على خط زمني' },
  { key: 'audio-stories', btn: '#m-audio-stories', cat: 'heritage', name: '🎙️ مكتبة القصص الصوتية', desc: 'قصص العائلة مسموعة' },
  { key: 'doc-archive', btn: '#m-archive', cat: 'heritage', name: '🗄️ أرشيف الوثائق', desc: 'وثائق العائلة القديمة محفوظة' },
  { key: 'family-book', btn: '#m-family-book', cat: 'heritage', name: '📒 دفتر العائلة', desc: 'دفتر العائلة: المواليد والمناسبات' },
  { key: 'cemeteries', btn: '#m-cemeteries', cat: 'heritage', name: '🪦 قسم القبور', desc: 'مواقع قبور أفراد العائلة فقط' },
  /* الصور والوثائق */
  { key: 'ai-photo-restore', btn: '#m-ai-photo-restore', cat: 'media', name: '✨ تحسين الصور', desc: 'تحسين الصور القديمة بمرشحات الألوان والتباين' },
  { key: 'photo-analysis', btn: '#m-photo-analysis', cat: 'media', name: '🔬 قياس الصورة', desc: 'قياس ألوان الصورة وإضاءتها' },
  { key: 'exif-map', btn: '#m-exif-map', cat: 'media', name: '📷 بيانات EXIF والموقع', desc: 'مواقع الصور من بياناتها على الخريطة' },
  { key: 'transcribe', btn: '#m-transcribe', cat: 'media', name: '✍️ نسخ الوثائق والتسجيلات', desc: 'تحويل المخطوطات والتسجيلات إلى نص قابل للبحث' },
  /* التواصل والمشاركة */
  { key: 'help-requests', btn: '#m-help-requests', cat: 'share', name: '🆘 طلبات مساعدة للأقارب', desc: 'اطلب مساعدة من أقاربك أو قدّمها' },
  { key: 'qr-share', btn: '#m-qr-share', cat: 'share', name: '📱 مشاركة QR مع كود', desc: 'رمز QR للدخول مع كود العائلة' },
  { key: 'personal-invites', btn: '#m-personal-invites', cat: 'share', name: '💌 روابط دعوة شخصية', desc: 'رابط دعوة يحمل اسم المدعو' },
  { key: 'family-news', btn: '#m-family-news', cat: 'share', name: '📰 لوحة أخبار العائلة', desc: 'أخبار وإعلانات العائلة في لوحة واحدة' },
  { key: 'family-vote', btn: '#m-family-vote', cat: 'share', name: '🗳️ تصويت العائلة', desc: 'استطلاعات وتصويت لأفراد العائلة' },
  { key: 'careers-dir', btn: '#m-careers-dir', cat: 'share', name: '💼 دليل مهن وأعمال', desc: 'مهن وأعمال أفراد العائلة' },
  { key: 'time-capsule', btn: '#m-time-capsule', cat: 'share', name: '⏳ رسائل موقوتة', desc: 'رسائل من كبار العائلة تُفتح في وقتها' },
  { key: 'meeting-invites', btn: '#m-invites', cat: 'share', name: '📩 دعوات الاجتماعات مع RSVP', desc: 'دعوات الاجتماعات وتأكيد الحضور' },
  { key: 'wa-announcements', btn: '#m-wa-announcements', cat: 'share', name: '💬 إشعارات واتساب', desc: 'إعلانات العائلة عبر واتساب' },
  { key: 'suggest', btn: '#m-suggest', cat: 'share', def: true, always: true, name: '📝 اقتراح وتصحيح', desc: 'قسم أساسي: إرسال اقتراح أو تصحيح بيانات للمالك — كان بلا ميزة في السجل فلا يخفيه الجدول (توحيد 18 ديسمبر 2026)' },
  { key: 'women-portal', btn: '#m-women-portal', cat: 'share', def: true, name: '🌸 بوابة النساء', desc: 'بوابة النساء بأكواد فردية — ظاهرة للعائلة بقرار المالك 18 ديسمبر 2026' },
  /* زر الدخول المباشر بشاشة الدخول ميزة مستقلة بأمر المالك 19 ديسمبر 2026:
     ظاهرة افتراضياً كما هي، وإخفاؤها يخفي الزر فقط ولا يمس البوابة ولا أكوادها */
  { key: 'women-gate-btn', btn: null, cat: 'share', kind: 'setting', def: true, name: '🌸 زر بوابة النساء في شاشة الدخول', desc: 'زر «بوابة النساء — بكودك الفردي» في شاشة الدخول — إخفاؤه يخفي الزر فقط ولا يمس البوابة ولا أكوادها' },
  { key: 'digital-card', btn: '#m-lcard', cat: 'share', name: '📇 بطاقة النسب الرقمية', desc: 'بطاقتك الرقمية في العائلة' },
  /* المجلس والتقارير */
  { key: 'council-decrees', btn: '#m-council-decrees', cat: 'council', name: '🏛️ صفحة مجلس العائلة', desc: 'الأعضاء والأمناء والقرارات والتعاميم' },
  { key: 'council-summary', btn: '#m-council-summary', cat: 'council', def: true, follow: 'council-decrees', name: '📜 ملخص قرارات المجلس', desc: 'قرارات المجلس ولجانه وصندوقه حسب دورات الاجتماع السنوي' },
  { key: 'family-fund', btn: '#m-family-fund', cat: 'council', name: '💰 صندوق العائلة', desc: 'مساهمات الصندوق وحملاته' },
  { key: 'blank-tree', btn: '#m-blank-tree', cat: 'council', name: '🖨️ شجرة فارغة للطباعة', desc: 'شجرة فارغة 3–5 أجيال للطباعة والتعبئة' },
  { key: 'ready-reports', btn: '#m-ready-reports', cat: 'council', name: '📑 تقارير جاهزة', desc: 'تقارير جاهزة عن الشجرة والأعضاء' },
  { key: 'export-tree-media', btn: '#m-export-tree-media', cat: 'council', name: '🖼️ تصدير الشجرة PNG/SVG', desc: 'تصدير مخطط الشجرة كصورة أو ملف SVG' },
  { key: 'pdf-export', btn: '#m-pdf', cat: 'council', name: '📄 تصدير PDF', desc: 'تصدير الشجرة أو التقارير كملف PDF' },
  { key: 'fullstats', btn: '#m-fullstats', cat: 'council', name: '📊 الإحصائيات', desc: 'إحصائيات الشجرة: الأجيال والأعداد والمدن' }
];
const featByKey = k => FEATURES.find(f => f.key === k);
/* توحيد 18 ديسمبر 2026: لمن تظهر الميزة يقرره السجل وحده — دور (role/roles)
   أو صلاحية مستخدم (perm)؛ بلا قيد = كل الأدوار. المالك يملك كل الصلاحيات. */
const featRoleOk = f => !!f && ((!f.role && !f.roles) || f.role === S.role || (f.roles || []).includes(S.role) || (!!f.perm && hasPerm(f.perm)));
/* fix39: ownerOpen — يفتحها المالك ولو كانت مخفية عن الأفراد (وضع العرض على التلفزيون كان لا يفتحه أحد) */
const featOpenOk = f => !!f && ((f.ownerOpen && S.role === 'owner') || (featOn(f.key) && featRoleOk(f)));
/* fix53: ما يخفيه المالك لا يُفتح من مدخل آخر (ملف الشخص، العدادات، بوابة النساء، وضع الأطفال)؛ المالك كما كان */
function secOk(k) { try { return S.role === 'owner' || featOpenOk(featByKey(k)); } catch (e) { return false; } }
const pinTotal = () => (S.featured || []).length + (S.pinnedFeatures || []).length;
const LS_VIS = 'almatarid_visible_features', LS_PIN = 'almatarid_pinned_features', LS_PIN_DIRTY = 'almatarid_pinned_dirty', LS_FLAGS_MIGRATED = 'almatarid_flags_migrated';
async function loadFeatureFlags() {
  /* في DEMO يعمل load() متزامناً أثناء تقييم السكربت وقبل الوصول لتعريف FEATURES — انتظار microtask
     واحد يؤجل تطبيق الأعلام إلى ما بعد اكتمال التقييم (في الإنتاج load() ينتظر RPC أصلاً فلا أثر) */
  await Promise.resolve();
  let v = null, p = null, pLocal = null, vLocal = null;
  try { pLocal = JSON.parse(localStorage.getItem(LS_PIN) || 'null'); vLocal = JSON.parse(localStorage.getItem(LS_VIS) || 'null'); } catch (e) { console.warn('[almatarid]', e); }
  if (!CFG.DEMO) { try { const r = await rpc('get_feature_flags', {}); if (r && r.success !== false) { v = r.visible; p = r.pinned; } } catch (e) { console.warn('[almatarid]', e); } }
  /* fix26: عند تعذر الجلب يُعتمد آخر ما أعلنه الخادم — كان القسم الذي أخفاه المالك يعود للظهور دون اتصال */
  if (Array.isArray(v)) try { localStorage.setItem('almatarid_flags_last', JSON.stringify({ v, p })); } catch (e) { console.warn('[almatarid]', e); }
  else if (!CFG.DEMO && !localStorage.getItem(LS_PIN_DIRTY)) try { const l = JSON.parse(localStorage.getItem('almatarid_flags_last') || 'null'); if (l && Array.isArray(l.v)) { vLocal = l.v; pLocal = l.p; } } catch (e) { console.warn('[almatarid]', e); }
  if (v == null) { v = vLocal; p = pLocal; }
  /* الخادم مرجع بعد نجاح حفظه؛ المحلي غير المُرحَّل (dirty) وحده يتقدم حتى ينجح الحفظ.
     حالة المالك قبل الإصلاح (محلي مختلف بلا علامة) تُستعاد مرة واحدة فقط بعلامة ترحيل،
     وبعدها لا ترقيعة محلية قديمة تكسر الخادم. */
  else {
    const dirty = !!localStorage.getItem(LS_PIN_DIRTY);
    const differs = (Array.isArray(pLocal) && JSON.stringify(pLocal) !== JSON.stringify(p || [])) || (Array.isArray(vLocal) && JSON.stringify(vLocal) !== JSON.stringify(v || []));
    if (dirty || (differs && !localStorage.getItem(LS_FLAGS_MIGRATED))) {
      if (Array.isArray(vLocal)) v = vLocal;
      if (Array.isArray(pLocal)) p = pLocal;
      try { localStorage.setItem(LS_PIN_DIRTY, '1'); localStorage.setItem(LS_FLAGS_MIGRATED, '1'); } catch (e) { console.warn('[almatarid]', e); }
    }
  }
  const was = JSON.stringify([S.visibleFeatures, S.pinnedFeatures]);
  if (Array.isArray(v)) S.visibleFeatures = v.filter(k => (featByKey(k) || (typeof k === 'string' && k[0] === '-' && featByKey(k.slice(1))?.def)) && !(typeof k === 'string' && k[0] === '-' && featByKey(k.slice(1))?.always)); /* fix08: إخفاء قديم للبحث المتقدم/الصوتي يُهمل */ /* الجولة 14: إبقاء إخفاء الأقسام الأساسية الصريح '-key' */
  if (Array.isArray(p)) S.pinnedFeatures = p.filter(k => { const f = featByKey(k); return f && f.btn && !NO_STRIP_PIN.includes(k); });
  if (S._flagsOn && was === JSON.stringify([S.visibleFeatures, S.pinnedFeatures])) return; /* fix26: التحديث الصامت بلا تغيير لا يعيد الرسم */
  S._flagsOn = true; applyFeatureVisibility(); renderFeat();
}
async function saveFeatureFlags(_verified) {
  try { localStorage.setItem(LS_VIS, JSON.stringify(S.visibleFeatures)); localStorage.setItem(LS_PIN, JSON.stringify(S.pinnedFeatures)); } catch (e) { console.warn('[almatarid]', e); }
  if (CFG.DEMO) return true;
  /* الحفظ يمر بتحقق المالك الثنائي أولاً — بلا رمز سارٍ لا محاولة حفظ خادمي أصلاً */
  if (S.role === 'owner' && !_verified && !_owner2faTokenFresh()) {
    return await new Promise(resolve => verifyOwner2FA(async () => resolve(await saveFeatureFlags(true))));
  }
  try {
    await op('secure_set_feature_flags', { p_passcode: S.code, p_visible: S.visibleFeatures, p_pinned: S.pinnedFeatures }, () => { });
    try { localStorage.removeItem(LS_PIN_DIRTY); localStorage.setItem(LS_FLAGS_MIGRATED, '1'); } catch (e) { console.warn('[almatarid]', e); }
    return true;
  }
  catch (e) {
    console.warn('[almatarid]', e);
    try { localStorage.setItem(LS_PIN_DIRTY, '1'); } catch (e2) { console.warn('[almatarid]', e2); }
    toast(/تحقق بخطوتين|2FA/.test(e.message || '') ? e.message : 'حُفظ محلياً فقط — لم يصل الخادم');
    return false;
  }
}
/* تطبيق الإخفاء على أزرار القائمة + زرّي الترويسة المرتبطين بميزتين (التنبيهات 21، اللغة 17).
   لا يُظهر زراً أخفاه applyRole حسب الدور أبداً — الإخفاء هنا إضافي فقط. */
/* توحيد 18 ديسمبر 2026 (أمر المالك: التنسيق بين ما يظهر في الميزات ولمن
   وبين الأقسام ولمن): بنود الأقسام التي ليست ميزات في السجل — أدوات إدارة
   وعرض أساسية — حراس أدوارها هنا في مصدر واحد بجانب السجل، لا مبعثرة في
   applyRole. كل بند قسم إما ميزة في FEATURES أو بند هنا؛ لا ثالث. */
const MENU_ONLY = {
  '#m-export': () => hasPerm('backup.export') || hasOldCopies(), /* fix80: كان يظهر للمحرر ثم يُمنع منه */
  '#m-annpost': () => isStaff() || hasPerm('events.announce'),
  '#m-branches': () => S.role === 'owner' || hasPerm('settings.branches'),
  '#m-log': () => S.role === 'owner' || hasPerm('settings.log'),
  '#m-brep': () => S.role === 'owner' || hasPerm('settings.log'), /* تقارير نشاط المستخدمين: مالك أو settings.log (الأمين) */
  '#m-users': () => S.role === 'owner',
  '#m-push-send': () => S.role === 'owner', '#m-push-rem': () => S.role === 'owner', /* fix42: كانا بلا بند، فلا يجدهما بحث الأقسام */
  '#m-wlink': () => canTree(), /* ربط الزوجات: مالك/محرر/members.edit */
  '#m-family': () => canTree() || hasPerm('members.familyEditor'),
  '#m-branch-perms': () => ['owner', 'editor', 'branch'].includes(S.role),
  '#m-genstep': () => canEdit(), '#m-stats': () => canEdit(), '#m-ctl': () => canEdit(), '#m-branchbar': () => canEdit() && featOn('branch-bar') /* مفاتيح عرض داخل قائمة الإدارة */
};
/* أسطح خارج قائمة الأقسام تتبع ميزتها نفسها: إخفاء الميزة يخفي سطحها معها */
const FEAT_SURFACES = {
  '#btn-alerts': 'branch-alerts', /* جرس الترويسة */
  '#btn-lang': 'lang-toggle', /* زر لغة الترويسة */
  '#bb-events': 'events-reminders', /* زر المناسبات بالشريط السفلي */
  '#bb-news': 'family-news', /* زر الأخبار بالشريط السفلي يتبع ميزتها (nine01) */
  '#q-voice': 'voice-search', /* ميكروفون البحث */
  '#m-center-me': 'this-is-me', /* fix11: «هذا أنا — وسّط الشجرة عليّ» في «ملفي» يتبع ميزته */
  '#btn-me': 'this-is-me', /* fix14: أيقونة «هذا أنا» في الترويسة بجانب اللغة */
  '#q-filter': 'adv-search', /* زر تصفية البحث المتقدم */
  '#gate-women': 'women-gate-btn' /* زر بوابة النساء بشاشة الدخول — ميزته المستقلة */
};
function applyFeatureVisibility() {
  if (guardLiving() && S.byId && S.byId.size) render(); /* fix25 */
  /* زر واحد قد يخدم ميزتين (m-data-quality للميزتين 5 و6) — يظهر إن أُظهرت أيٌّ منهما لمن دوره */
  const byBtn = new Map();
  FEATURES.forEach(f => { if (!f.btn) return; if (!byBtn.has(f.btn)) byBtn.set(f.btn, []); byBtn.get(f.btn).push(f); });
  byBtn.forEach((fs, sel) => {
    const b = $(sel); if (!b) return;
    b.hidden = !fs.some(featOpenOk);
  });
  Object.entries(MENU_ONLY).forEach(([sel, ok]) => { const b = $(sel); if (b) b.hidden = !ok(); });
  Object.entries(FEAT_SURFACES).forEach(([sel, key]) => { const b = $(sel); if (b) b.hidden = !(featOn(key) && featRoleOk(featByKey(key))); });
  syncBranchBar(); /* fix50 */
  chipsAccess(); /* fix53 */
  const ml = $('#m-lang-toggle'); if (ml) ml.hidden = true; /* تقرير 18 ديسمبر — البند 2: زر اللغة في الشريط العلوي فقط */
  /* قائمة الإدارة تظهر إن ظهر أي بند فيها؛ ومجموعة أقسام كل أزرارها مخفية لا تظهر */
  const adm = $('#adm-menu');
  if (adm) adm.hidden = ![...adm.querySelectorAll('button')].some(b => !b.hidden);
  document.querySelectorAll('.menu-sec').forEach(sec => { const btns = [...sec.querySelectorAll('button')]; sec.hidden = btns.length > 0 && btns.every(b => b.hidden); });
  if (typeof showEvent === 'function') showEvent(); /* شريط المناسبات يتبع ميزته فوراً */
}
function openFeature(key) {
  const f = featByKey(key); if (!f) return;
  if (!featOpenOk(f)) { toast(T('toastFeatHidden')); return; } /* توحيد: فتح الميزة من الجدول كظهور بندها تماماً */
  const p = $('#profile'); if (p && p.open) p.close(); /* إغلاق الجدول ليرى المستخدم الميزة */
  if (f.btn) { const b = $(f.btn); if (b) { b.click(); return; } }
  if (f.kind === 'profile') { const r = S.roots && S.roots[0]; if (r) profile(r.id); return; }
  toast(f.desc);
}
async function toggleFeatureVisibility(key, _verified) {
  if (S.role !== 'owner' && !hasPerm('settings.features')) { toast(T('toastVisOwnerOnly')); return; }
  /* إصلاح 10: التحقق الثنائي قبل أي تغيير — الإلغاء لا يترك تغييراً معروضاً غير محفوظ */
  if (S.role === 'owner' && !_verified && !CFG.DEMO && !_owner2faTokenFresh()) return verifyOwner2FA(() => toggleFeatureVisibility(key, true));
  const f = featByKey(key); if (!f) return;
  if (f.always) { toast('🔒 ' + fname(f) + ' — أساسية ظاهرة دائماً'); return; }
  /* الجولة 14: الأقسام الأساسية (def) ظاهرة افتراضياً — إخفاؤها يُحفظ '-key' وإظهارها يحذف العلامة،
     وبقية الميزات كما كانت: وجود المفتاح = ظاهرة. */
  const wasOn = featOn(key);
  const vis = (S.visibleFeatures || []).filter(k => k !== key && k !== '-' + key);
  for (const x of FEATURES) if (x.follow === key && !vis.includes(x.key) && !vis.includes('-' + x.key)) vis.push(featOn(x.key) ? x.key : '-' + x.key); /* fix27: مفتاح القسم الأصل لا يحرّك القسم المنفصل عنه */
  if (wasOn) { if (f.def) vis.push('-' + key); } else if (!f.def || f.follow) vis.push(key);
  if (wasOn) S.pinnedFeatures = (S.pinnedFeatures || []).filter(k => k !== key); /* إخفاء ميزة مثبّتة يلغي تثبيتها */
  S.visibleFeatures = vis;
  applyFeatureVisibility(); renderFeat(); openFeaturesTable(true);
  if (await saveFeatureFlags(_verified)) toast(!wasOn ? T('toastShown') + fname(f) : T('toastHidden') + fname(f));
}
async function toggleFeaturePin(key, _verified) {
  if (S.role !== 'owner' && !hasPerm('settings.features')) { toast(T('toastPinOwnerOnly')); return; }
  if (S.role === 'owner' && !_verified && !CFG.DEMO && !_owner2faTokenFresh()) return verifyOwner2FA(() => toggleFeaturePin(key, true));
  const f = featByKey(key); if (!f || !f.btn) return;
  if (NO_STRIP_PIN.includes(key)) { toast(T('toastPinHeader')); return; }
  if (!featOn(key)) { toast(T('toastPinFirst')); return; }
  const pins = new Set(S.pinnedFeatures || []);
  if (!pins.has(key) && pinTotal() >= 6) { toast(T('toastStripFull')); return; }
  pins.has(key) ? pins.delete(key) : pins.add(key);
  S.pinnedFeatures = FEATURES.map(x => x.key).filter(k => pins.has(k));
  renderFeat(); openFeaturesTable(true);
  if (await saveFeatureFlags(_verified)) toast(pins.has(key) ? T('pinAdded') + fname(f) : T('pinRemoved'));
}
/* جدول الميزات المنبثق: مجمّع حسب الفئة + بحث أعلى الصفحة؛ الصف قابل للنقر لفتح الميزة؛
   للمالك مفتاح إظهار/إخفاء + زر تثبيت في كل صف — الجدول نفسه لوحة تحكم الإظهار. */
function featCountText(n) {
  if (S.lang === 'en') return n + (n === 1 ? ' feature' : ' features');
  return n === 1 ? 'ميزة واحدة' : n === 2 ? 'ميزتان' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' ميزات' : ' ميزة');
}
/* fix21 (قرار المالك 22 ديسمبر 2026، النموذج الثاني): اللوحة نفسها تُفتح على بلاطات الأقسام 3×3، وتحتها الإدارة والإعدادات؛
   البلاطة تعرض ميزات قسمها وحده (الأساسية ثم «ميزات إضافية») وزر «العودة إلى كل الأقسام» يرجع، ثابت أعلى القسم أثناء التمرير (fix27). keepSec: إعادة رسم داخل القسم المفتوح. */
function openFeaturesTable(keepSec) {
  if (!keepSec) S.featSec = null;
  const scrollBack = keepSec ? $('#profile-body').scrollTop : 0;
  const isOwner = S.role === 'owner' || hasPerm('settings.features'); /* توحيد: من له صلاحية الميزات يرى مفاتيحها كما يعمل حارس التبديل */
  const prevQ = document.getElementById('feat-search')?.value || ''; /* حفظ نص البحث عند إعادة رسم الجدول بعد مفتاح */
  const LOCAL_KEYS = new Set(['family-fund','member-stories','notables-biographies','doc-archive','cemeteries','family-news','family-vote','careers-dir','time-capsule','help-requests','life-story','transcribe','daily-backup','personal-invites']);
  const rows = f => {
    const vis = featOn(f.key), pinned = (S.pinnedFeatures || []).includes(f.key);
    const ownerOnly = S.role === 'owner';
    const kindBadge = ownerOnly ? ((f.kind === 'setting' ? `<span class="ftag">${T('ftKindSetting')}</span>` : f.kind === 'profile' ? `<span class="ftag">${T('ftKindProfile')}</span>` : '') + ((LOCAL_KEYS.has(f.key) && !(window.__familyServer && f.key !== 'daily-backup')) ? '<span class="ftag">محلي</span>' : '')) : '';
    const devNote = /قسم أساسي|للمالك فقط|توحيد|ديسمبر|السجل|SQL|خادماً خارجياً|مفتاح إرسال/.test(fdesc(f));
    const descHtml = ownerOnly || !devNote ? `<small>${esc(fdesc(f))}</small>` : '';
    const visBtn = !isOwner ? '' : f.always ? `<span class="ftg on" title="أساسية — لا تُخفى" style="cursor:default;opacity:.85">🔒 دائماً</span>` : `<button type="button" class="ftg ${vis ? 'on' : ''}" data-vis="${esc(f.key)}" title="${vis ? T('ftVisOn') : T('ftVisOff')}">${vis ? T('ftVisible') : T('ftHidden')}</button>`;
    const pinBtn = isOwner && f.btn ? (NO_STRIP_PIN.includes(f.key) ? (ownerOnly ? `<span class="ftag" title="${T('ftInHeaderTitle')}">${T('ftInHeader')}</span>` : '') : `<button type="button" class="ftg ${pinned ? 'on' : ''}" data-pin="${esc(f.key)}" title="${pinned ? T('ftPinOn') : T('ftPinOff')}">${pinned ? T('ftPinned') : T('ftPin')}</button>`) : '';
    return `<tr data-fkey="${esc(f.key)}" data-ftext="${esc(stripKin(normAr(fname(f) + ' ' + fdesc(f))))}"><td class="fname" data-open="${esc(f.key)}" tabindex="0" role="button"><b>${esc(fname(f))}</b>${descHtml}${kindBadge}</td><td class="fctl">${visBtn}${pinBtn}</td></tr>`;
  };
  /* دمج كامل 19 ديسمبر 2026 (أمر المالك): لوحة واحدة — كل قسم من أقسام القائمة
     تحته ميزاته بمفاتيح الإظهار/الإخفاء، وبنود الإدارة قسم أول، والميزات بلا زر
     قسم أخير. ما يسمح به المالك يظهر للأفراد وما يخفيه لا يظهر — الحارس نفسه. */
  const menuRow = id => {
    const b = document.getElementById(id); if (!b) return '';
    const ok = MENU_ONLY['#' + id]; if (ok && !ok()) return '';
    const label = b.textContent.replace(/\s+/g, ' ').trim();
    return `<tr data-fkey="menu:${id}" data-ftext="${esc(stripKin(normAr(label)))}"><td class="fname" data-menu-open="${id}" tabindex="0" role="button"><b>${esc(label)}</b></td><td class="fctl">${S.role === 'owner' ? `<span class="ftag">${T('ftMenuOnly')}</span>` : ''}</td></tr>`;
  };
  /* fix21: الأساسية (def/always) أول قسمها، وغير الأساسية بعدها تحت «ميزات إضافية» في القسم نفسه بدل مجموعة «متقدم» (كانت 58 ميزة بعيدة عن أقسامها) */
  const isCore = f => !!(f.def || f.always);
  const shown = f => isOwner || (featOn(f.key) && featRoleOk(f));
  const btnRows = (id, core = true) => {
    const fs = FEATURES.filter(f => f.btn === '#' + id);
    if (fs.length) return fs.filter(f => shown(f) && (core === null || isCore(f) === core)).map(rows).join('');
    return core === false ? '' : menuRow(id);
  };
  const admIds = ['m-export', 'm-annpost', 'm-push-send', 'm-push-rem', 'm-inbox', 'm-branches', 'm-log', 'm-brep', 'm-snap', 'm-backups', 'm-settings', 'm-users', 'm-wlink', 'm-branch-perms', 'm-genstep', 'm-stats', 'm-ctl', 'm-branchbar'];
  /* إصلاح 14: قسم الإدارة للمالك والمحرر وأصحاب صلاحيات الإدارة فقط — لا لمسؤول الفرع ولا العائلة */
  const admOk = S.role === 'owner' || canEdit() || (S.role === 'user' && (S.perms || []).length > 0); /* صفوفه نفسها مفلترة بحراس أدوارها */
  const secs = [];
  const addSec = (ck, title, core, extra, ext) => {
    if (!core && !extra) return;
    const i = title.indexOf(' ');
    secs.push({ ck, ext, em: title.slice(0, i), lb: title.slice(i + 1), n: ((core + extra).match(/<tr data-fkey/g) || []).length,
      body: (core ? `<tbody>${core}</tbody>` : '') + (extra ? `<tbody class="fsubg">${core ? `<tr class="fsub"><td colspan="2">${T('ftExtra')}</td></tr>` : ''}${extra}</tbody>` : '') });
  };
  document.querySelectorAll('.menu-sec').forEach(sec => {
    const sum = sec.querySelector('summary');
    const ids = [...sec.querySelectorAll('button[id]:not([data-noftab])')].map(b => b.id); /* fix11: زر تابع لميزة أخرى لا يُكرَّر صفاً */
    addSec(sum.id, sum.textContent.replace(/\s+/g, ' ').trim(), ids.map(id => btnRows(id, true)).join(''), ids.map(id => btnRows(id, false)).join(''));
  });
  if (admOk) addSec('adm', T('ftSecAdmin'), admIds.map(id => btnRows(id, null)).join(''), '', true);
  const setRows = core => FEATURES.filter(f => !f.btn && shown(f) && isCore(f) === core).map(rows).join('');
  addSec('settings-profile', T('ftSecSettings'), setRows(true), setRows(false), true);
  const extN = secs.filter(x => x.ext).length;
  const tiles = secs.map(x => `<button type="button" data-tile="${x.ck}"${x.ext ? ` class="x${extN === 1 ? ' solo' : ''}"` : ''}><span class="em" aria-hidden="true">${x.em}</span><span>${esc(x.lb)}</span><small>${featCountText(x.n)}</small></button>`).join('');
  const cats = secs.map(x => `<div class="fcat" data-cat="${x.ck}"><h3 class="fcat-h">${x.em} ${esc(x.lb)} <span class="fcnt">${x.n}</span></h3><table class="ftbl">${x.body}</table></div>`).join('');
  /* جمالية الأقسام سابقاً (حكم المالك 19 ديسمبر 2026): بطاقة قسم كقائمة الأقسام
     القديمة — خلفية لوحية وحافة مستديرة وعنوان ذهبي بعدّاد، وصفوف كأزرار القائمة
     بلا حدود جدول ولا ازدحام. تنسيق فقط: لا قرار إظهار ولا منطق إخفاء تغيّر. */
  showInfo(`<style>
    .fcat{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:6px;margin:0 0 10px}
    .fcat-h{display:flex;align-items:center;gap:8px;margin:0;padding:10px 12px 6px;color:var(--gold);font-size:.98rem;font-weight:700}
    .tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin:0 0 6px}
    .tiles[hidden],.sec-bar[hidden]{display:none}
    .tiles button{grid-column:span 2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:126px;padding:8px 6px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--txt);font-size:1rem;font-weight:700;line-height:1.35;text-align:center;overflow-wrap:anywhere}
    .tiles button:hover,.tiles button:focus-visible{border-color:var(--gold);background:rgba(245,158,11,.10)}
    .tiles .em{font-size:2rem;line-height:1.25}
    .tiles small{color:var(--mut);font-weight:400;font-size:.875rem}
    .tiles button.x{grid-column:span 3;height:58px;flex-direction:row;gap:8px;font-size:.9rem;line-height:1.25;border-style:dashed;color:var(--gold)}
    .tiles button.x.solo{grid-column:1/-1}
    .tiles button.x .em{font-size:1.25rem}
    .sec-bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:14px;margin:0 0 10px;padding:8px 0;background:var(--panel)}
    .sec-bar button{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:8px 22px;border-radius:12px;background:var(--gold);color:#1c1204;font-size:1.02rem;font-weight:800;box-shadow:0 3px 12px rgba(245,158,11,.35)}
    .sec-bar svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
    [dir=ltr] .sec-bar svg{transform:scaleX(-1)}
    .sec-bar b{font-size:1.1rem;font-weight:800;min-width:0}
    #feat-list.one .fcat:not(.on){display:none}
    #feat-list.one .fcat-h{display:none}
    .fcnt{font-size:.875rem;padding:2px 8px;border-radius:99px;background:rgba(245,158,11,.15);color:var(--gold);white-space:nowrap;font-weight:600}
    .ftbl{width:100%;border-collapse:separate;border-spacing:0;margin:0}
    .ftbl .fsub td{padding:10px 10px 4px;color:var(--mut);font-size:.875rem;font-weight:700;border-top:1px dashed var(--line)}
    .ftbl tbody.fsubg:first-child .fsub td{border-top:0}
    .ftbl td{padding:8px 10px;vertical-align:middle;border-radius:8px}
    .ftbl tr:hover td{background:rgba(245,158,11,.06)}
    .ftbl .fname{cursor:pointer}
    .ftbl .fname b{display:block;font-size:.95rem;font-weight:600}
    .ftbl .fname small{display:block;color:var(--mut);font-size:.875rem;margin-top:1px}
    .ftbl .fctl{white-space:nowrap;text-align:left;width:1%}
    .ftg{border:1px solid var(--line);background:transparent;color:var(--mut);border-radius:99px;padding:3px 10px;margin-inline-start:4px;cursor:pointer;font-size:.875rem;font-weight:600}
    .ftg.on{border-color:rgba(245,158,11,.55);background:rgba(245,158,11,.10);color:var(--gold)}
    .ftag{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:0 8px;font-size:.875rem;color:var(--mut);margin-top:4px}
    .ftag.on{color:var(--gold);border-color:rgba(245,158,11,.55)}
    #feat-search{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);font-size:1rem;margin:6px 0 12px}
    @media (max-width:640px){.ftbl,.ftbl tbody{display:block;width:100%}.ftbl tr{display:flex;flex-wrap:wrap;align-items:center}.ftbl td{display:block}.ftbl .fname{flex:1 1 200px;min-width:0}.ftbl .fctl{width:auto;padding-top:2px}.fcat-h{padding:12px;font-size:1rem}.ftbl td{padding:10px 12px}.tiles{gap:8px}.tiles button{height:104px;font-size:.88rem;padding:6px 4px}.tiles .em{font-size:1.7rem}.tiles small{font-size:.875rem}.tiles button.x{height:54px;font-size:.875rem;gap:5px}.tiles button.x small{display:none}.sec-bar{flex-direction:column;align-items:stretch;gap:6px;background:#1e2c47}.sec-bar b{text-align:center}}
  </style>
  <h2>${T('ftTitle')}</h2>
  <input id="feat-search" type="search" placeholder="${T('ftSearchPh')}" autocomplete="off">
  <p class="sub" id="feat-noresults" hidden>${T('noResults')}</p>
  <div class="tiles" hidden>${tiles}</div>
  <div class="sec-bar" hidden><button type="button" id="feat-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg><span>${T('ftAllSecs')}</span></button><b></b></div>
  <div id="feat-list" class="one">${cats || `<p class="sub">${T('ftNoVisible')}</p>`}</div>`);
  $('#profile').classList.add('sections-center'); /* في المنتصف على الكبير، سفلية بالجوال كما هي */
  const body = $('#profile-body'), inp = $('#feat-search');
  const tilesEl = body.querySelector('.tiles'), barEl = body.querySelector('.sec-bar'), listEl = $('#feat-list');
  /* ck = قسم مفتوح، أو null للبلاطات. التركيز ينتقل مع العرض كي لا يضيع Tab */
  const showSec = (ck, focus) => {
    const x = secs.find(o => o.ck === ck), from = S.featSec;
    S.featSec = x ? ck : null;
    tilesEl.hidden = !!x; barEl.hidden = !x; listEl.classList.add('one');
    body.querySelectorAll('.fcat').forEach(c => c.classList.toggle('on', !!x && c.dataset.cat === ck));
    barEl.querySelector('b').textContent = x ? x.em + ' ' + x.lb : '';
    if (focus) { body.scrollTop = 0; const t = x ? $('#feat-back') : body.querySelector(`[data-tile="${from}"]`); if (t) t.focus({ preventScroll: true }); }
  };
  body.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => showSec(b.dataset.tile, true));
  $('#feat-back').onclick = () => showSec(null, true);
  showSec(S.featSec);
  if (inp) inp.oninput = () => {
    const q = stripKin(normAr(inp.value || ''));
    if (q) { tilesEl.hidden = barEl.hidden = true; listEl.classList.remove('one'); } else showSec(S.featSec); /* البحث يشمل كل الأقسام، ومسحه يعيد العرض السابق */
    /* fix42: كل كلمة وحدها مهما كان ترتيبها. وإن لم يوجد شيء تُجرَّب بلا «الـ»، فـ«التذكير» يجد «تذكير» */
    const trs = [...body.querySelectorAll('tr[data-fkey]')], ws = q.split(' ').filter(Boolean), hit = (tr, w) => w.every(x => (tr.dataset.ftext || '').includes(x));
    const bare = ws.map(x => /^ال../.test(x) ? x.slice(2) : x), use = trs.some(tr => hit(tr, ws)) ? ws : bare;
    trs.forEach(tr => { tr.style.display = hit(tr, use) ? '' : 'none'; });
    const anyMatch = [...body.querySelectorAll('tr[data-fkey]')].some(tr => tr.style.display !== 'none');
    const nr = document.getElementById('feat-noresults'); if (nr) nr.hidden = anyMatch; /* تقرير 18 ديسمبر — البند 5 */
    body.querySelectorAll('.fcat').forEach(c => {
      const hasMatch = [...c.querySelectorAll('tr[data-fkey]')].some(tr => tr.style.display !== 'none');
      c.style.display = hasMatch ? '' : 'none';
    });
    body.querySelectorAll('tbody.fsubg').forEach(g => { g.style.display = [...g.querySelectorAll('tr[data-fkey]')].some(tr => tr.style.display !== 'none') ? '' : 'none'; }); /* fix11: عنوان فرعي بلا نتائج يُخفى */
  };
  if (inp && prevQ) { inp.value = prevQ; inp.oninput(); }
  body.scrollTop = scrollBack; /* مفتاح في منتصف قسم طويل لا يقفز بالقائمة إلى أولها */
  body.querySelectorAll('[data-open]').forEach(td => td.onclick = () => openFeature(td.dataset.open));
  body.querySelectorAll('[data-menu-open]').forEach(td => td.onclick = () => { const p = $('#profile'); if (p && p.open) p.close(); const b = document.getElementById(td.dataset.menuOpen); if (b) b.click(); });
  body.querySelectorAll('[data-vis]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleFeatureVisibility(b.dataset.vis); });
  body.querySelectorAll('[data-pin]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleFeaturePin(b.dataset.pin); });
}
/* ربط زرّي جدول الميزات بتفويض نقر على مستوى المستند (بدل onclick مباشر على الزر):
   يبقى يعمل حتى لو أُعيد بناء الترويسة أو القائمة لاحقاً، ويستدعي openFeaturesTable مرة واحدة لكل نقرة.
   (الجولة السادسة: الزران كانا ميتين عند المالك رغم سلامة الربط المباشر في الجهاز — تفويض + رفع ?v= ينهيان أي نسخة قديمة محفوظة أو ربط ضائع.) */
/* دمج كامل: مدخل واحد «الأقسام» — ملخص القائمة يفتح اللوحة الموحدة،
   وقائمة الأزرار القديمة تبقى مخفية أهداف نقر فقط لا لوحة ثانية */
document.addEventListener('click', e => {
  const sum = e.target.closest('.more summary');
  if (sum) { e.preventDefault(); openFeaturesTable(); }
});
/* توحيد 18 ديسمبر 2026: أي سطح (شريط مميز/سفلي/مثبّت) ينقر زر ميزة مخفية أو
   ليست لدور الناقر لا يفتحها — الحارس نفسه الذي يخفي البند يمنع فتحه */
document.addEventListener('click', e => {
  const b = e.target.closest('.menu button[id]'); if (!b) return;
  const fs = FEATURES.filter(f => f.btn === '#' + b.id);
  if (fs.length && !fs.some(featOpenOk)) { e.stopPropagation(); e.preventDefault(); toast(T('toastFeatHidden')); }
}, true);

/* M04: تفويض نقر موحد بدل onclick المضمّن (CSP يمنع المعالجات المضمّنة):
   أي عنصر يحمل data-m04 يُنفَّذ فعله هنا. القيم: close-profile / close-profile-login /
   close-profile-focus (data-m04-id) / goto-member (data-m04-id) / alt-charts (data-m04-id + data-m04-kind) /
   profile (data-m04-id) / photo-album (data-m04-id + data-m04-group) /
   ai-restore (data-m04-url + data-m04-id) / help-board / hide-v3d-info / lineage-card (data-m04-id). */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-m04]'); if (!el) return;
  const d = el.dataset, k = d.m04;
  if (k === 'close-profile') $('#profile').close();
  else if (k === 'close-profile-login') { $('#profile').close(); $('#btn-login').click(); }
  else if (k === 'close-profile-focus') { $('#profile').close(); revealMember(d.m04Id); centerOnMember(d.m04Id); }
  else if (k === 'goto-member') gotoMember(d.m04Id);
  else if (k === 'alt-charts') openAlternativeCharts(d.m04Id, d.m04Kind);
  else if (k === 'profile') profile(d.m04Id);
  else if (k === 'photo-album') openMemberPhotoAlbum(d.m04Id, d.m04Group);
  else if (k === 'ai-restore') openAiPhotoRestoreModal(d.m04Url, d.m04Id);
  else if (k === 'help-board') openRelativesHelpBoard();
  else if (k === 'hide-v3d-info') { const c = document.getElementById('v3d-info-card'); if (c) c.style.display = 'none'; }
  else if (k === 'lineage-card') openLineageCard(d.m04Id);
});

/* ---------- ann66: الشريط السفلي بالجوال + لوحة الملف ---------- */
/* نقل قائمة الأقسام نفسها (details.more) بين الترويسة والشريط السفلي حسب العرض —
   لا نسخة مكررة، والمستمعات المرتبطة بالعنصر تنتقل معه */
const bbar = $('#bbar'), bbarSlot = $('#bb-more-slot');
/* tablet-bbar: الشريط السفلي أيضًا بالأجهزة اللمسية حتى 1366px (تابلت) */
const BBAR_MQ = window.matchMedia('(max-width: 640px), (pointer: coarse) and (max-width: 1366px)');
function placeMore() {
  const moreEl = document.querySelector('.more'), loginEl = $('#btn-login'), hbtns = document.querySelector('.hbtns'), head = document.querySelector('header');
  if (!moreEl || !loginEl || !hbtns || !bbarSlot || !bbar) return;
  /* nine01: الدخول في الترويسة كل المقاسات؛ الأقسام وحدها تنتقل للشريط السفلي.
     fix22: على الكمبيوتر موضعها الأصلي قبل زر الدخول، وباللمس وسط الشريط السفلي */
  head.classList.toggle('has-more', !BBAR_MQ.matches);
  if (loginEl.parentElement !== hbtns) hbtns.appendChild(loginEl);
  if (BBAR_MQ.matches) {
    if (moreEl.parentElement !== bbarSlot) bbarSlot.appendChild(moreEl);
  } else {
    if (moreEl.parentElement !== hbtns) hbtns.insertBefore(moreEl, loginEl);
    document.querySelector('.bar').classList.remove('show');
  }
}
placeMore();
BBAR_MQ.addEventListener('change', placeMore);
/* ann67: زر تبديل مخطط/قائمة بالشريط (يعرض العرض الآخر)، وزر بحث يُظهر/يخفي صف البحث */
const BB_TREE = '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>', BB_LIST = '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>'; /* nav-redesign: أيقونات Lucide */
function syncBbView() { const b = $('#bb-view'); if (!b) return; b.innerHTML = `<svg class="bb-ic" viewBox="0 0 24 24" aria-hidden="true">${BB_TREE}</svg><span>${T('bbTree')}</span>`; } /* nine01: اسم ثابت «الشجرة» ويبدّل مخطط/قائمة */
$('#bb-view').onclick = () => { $('#v-toggle').click(); syncBbView(); document.querySelector('main').scrollTo({ top: 0 }); };
$('#v-toggle').addEventListener('click', syncBbView);
syncBbView();
$('#bb-search').onclick = () => { if (!window.matchMedia('(max-width: 640px), (orientation: landscape) and (max-height: 500px) and (pointer: coarse)').matches) { $('#q').scrollIntoView({ block: 'center' }); $('#q').focus(); return; } /* تابلت: صف البحث ظاهر أصلًا */ const bar = document.querySelector('.bar'); bar.classList.toggle('show'); $('#bb-search').classList.toggle('on', bar.classList.contains('show')); if (bar.classList.contains('show')) $('#q').focus(); };
$('#bb-events').onclick = () => { $('#m-events').click(); };
$('#bb-news').onclick = () => { $('#m-family-news').click(); };

/* زر «مسح» داخل خانة البحث: يظهر فقط عند وجود نص، يمسح ويعيد النتائج ويعيد التركيز */
(() => {
  const q = $('#q'), b = $('#q-clear'), w = q.parentElement;
  const sync = () => { const has = q.value.length > 0; b.hidden = !has; w.classList.toggle('has', has); };
  q.addEventListener('input', sync);
  b.addEventListener('click', () => { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); q.focus(); });
  sync();
})();

/* ---------- 51) بطاقة النسب الرقمية للواتساب (فرع تجربة) ---------- */
function getAncestryChain(m) {
  const chain = [];
  let cur = m;
  const visited = new Set();
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    chain.push(cur);
    if (!cur.father_id || !S.byId.has(cur.father_id)) break;
    cur = S.byId.get(cur.father_id);
  }
  return chain;
}

$('#m-lcard').onclick = menuClose(() => openLineageCard());
$('#m-qr-share').onclick = menuClose(() => openQrShareModal());

/* ---------- 52) دعوات الاجتماعات وتأكيد الحضور (فرع تجربة) ---------- */

/* الجولة 10 — البند 4: قواعد إغلاق تأكيد الحضور */
const rsvpEventDay = e => { const d = new Date(e.t || e.event_date); if (isNaN(d)) return null; return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const rsvpClosed = e => { const day = rsvpEventDay(e); if (!day) return false; const today = new Date(); today.setHours(0, 0, 0, 0); return today >= day; };

$('#m-invites').onclick = menuClose(() => openInvites());
$('#m-personal-invites').onclick = menuClose(() => openPersonalInvitesModal());

/* ---------- 53) أرشيف وثائق وصور العائلة القديمة (فرع تجربة) ---------- */
/* بلا وثائق أرشيف افتراضية مختلقة — الوثائق الحقيقية يضيفها المالك/المحرر فقط */

$('#m-archive').onclick = menuClose(() => openFamilyArchive());
$('#m-ai-photo-restore').onclick = menuClose(() => openAiPhotoRestoreModal());
$('#m-photo-analysis').onclick = menuClose(() => openPhotoAnalysisModal());
$('#m-exif-map').onclick = menuClose(() => openPhotoExifMapModal());
$('#m-transcribe').onclick = menuClose(() => openTranscribeModal());
$('#m-cemeteries').onclick = menuClose(() => openCemeteriesModal());

/* ---------- 54) البحث بالصوت في الشجرة (فرع تجربة) ---------- */
let voiceRecognizer = null;
let isVoiceListening = false;

function initVoiceSearch() {
  const btnVoice = $('#q-voice');
  const btnMenuVoice = $('#m-voice-search');
  const qInp = $('#q');
  if (!btnVoice || !qInp) return;

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  function stopListening() {
    isVoiceListening = false;
    btnVoice.classList.remove('listening');
    btnVoice.setAttribute('title', 'تحدث للبحث بالاسم');
    qInp.placeholder = T('searchPlaceholder');
    if (voiceRecognizer) {
      try { voiceRecognizer.stop(); } catch (e) { console.warn('[almatarid]', e);}
    }
  }

  function startListening() {
    if (!SpeechRec) {
      toast('المتصفح الحالي لا يدعم ميزة التعرف على الصوت — استخدم Chrome أو Edge أو Safari');
      return;
    }

    if (isVoiceListening) {
      stopListening();
      return;
    }

    try {
      voiceRecognizer = new SpeechRec();
      voiceRecognizer.lang = 'ar-SA';
      voiceRecognizer.continuous = false;
      voiceRecognizer.interimResults = false;

      voiceRecognizer.onstart = () => {
        isVoiceListening = true;
        btnVoice.classList.add('listening');
        btnVoice.setAttribute('title', 'جارٍ الاستماع... انقر للإيقاف');
        qInp.placeholder = '🎙️ جارٍ الاستماع... تحدث باسم القريب';
        toast('🎙️ تحدث الآن بالاسم...');
      };

      voiceRecognizer.onresult = event => {
        const transcript = event.results[0][0].transcript;
        if (!transcript) return;

        let cleaned = transcript
          .replace(/^(ابحث عن|أبحث عن|وين|أين|طلع لي|دور على|شف لي|من هو|من هي)\s*/i, '')
          .replace(/[.,!?،؟]/g, '')
          .trim();

        if (cleaned) {
          qInp.value = cleaned;
          qInp.dispatchEvent(new Event('input', { bubbles: true }));
          toast(`تم التعرف الصوتي: "${cleaned}" 🔍`);
          const norm = stripKin(normAr(cleaned));
          const hits = S.members.filter(m => !m.name_masked && (stripKin(normAr(m.full_name)).includes(norm) || stripKin(normAr(m.first)).includes(norm)));
          if (hits.length === 1) centerOnMember(hits[0].id); else if (hits.length) voicePick(cleaned, hits); /* fix81: كان يقفز إلى أول مطابق، والأسماء تتشابه */
        }
      };

      voiceRecognizer.onerror = event => {
        console.warn('Voice recognition error:', event.error);
        if (event.error === 'not-allowed') {
          toast('يرجى السماح بالوصول للميكروفون في إعدادات المتصفح');
        } else if (event.error !== 'no-speech') {
          toast('تعذر التقاط الصوت، جرّب التحدث مجدداً');
        }
        stopListening();
      };

      voiceRecognizer.onend = () => {
        stopListening();
      };

      voiceRecognizer.start();
    } catch (err) {
      console.warn(err);
      toast('تعذر تشغيل الميكروفون');
      stopListening();
    }
  }

  btnVoice.onclick = (e) => {
    e.stopPropagation();
    startListening();
  };

  if (btnMenuVoice) {
    btnMenuVoice.onclick = menuClose(() => {
      const bar = document.querySelector('.bar');
      if (bar) bar.classList.add('show');
      startListening();
    });
  }
}

initVoiceSearch();

/* ---------- 55) وضع العرض التلقائي للشاشات والاجتماعات (فرع تجربة) ---------- */

$('#m-kiosk').onclick = menuClose(() => openKioskMode());

/* ---------- 56) دفتر العائلة - سجل المواليد والوفيات والزواجات (فرع تجربة) ---------- */

$('#m-family-book').onclick = menuClose(() => openFamilyBook());

/* ---------- 57) تذكير بالدعاء للمتوفين في ذكرى وفاتهم (فرع تجربة) ---------- */

$('#m-dua-deceased').onclick = menuClose(() => openDuaMemorial());

/* ---------- 58) تقويم العائلة السنوي (فرع تجربة) ---------- */

$('#m-calendar').onclick = menuClose(() => openAnnualCalendar());

/* ---------- 59) وضع الأطفال المبسط (فرع تجربة) ---------- */
function openKidsMode(selectedMid = null) {
  const existing = document.querySelector('.kids-overlay');
  if (existing) existing.remove();

  const membersWithKids = S.members.filter(m => (S.kids.get(m.id) || []).length > 0 && !m.name_masked);
  const curMember = selectedMid ? (S.byId.get(selectedMid) || membersWithKids[0]) : (membersWithKids[0] || S.members[0]);

  const father = curMember.father_id ? S.byId.get(curMember.father_id) : null;
  const grandfather = father && father.father_id ? S.byId.get(father.father_id) : null;
  const children = S.kids.get(curMember.id) || [];
  const brothers = father ? (S.kids.get(father.id) || []).filter(k => k.id !== curMember.id) : [];
  const uncles = grandfather ? (S.kids.get(grandfather.id) || []).filter(k => k.id !== father.id) : [];

  const overlay = document.createElement('div');
  overlay.className = 'kids-overlay';
  overlay.innerHTML = `
    <div class="kids-top">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-size:2rem">🧒</span>
        <div>
          <b style="color:#facc15;font-size:1.2rem">وضع أبطال العائلة المبسط للأطفال</b>
          <div style="font-size:.875rem;color:#cbd5e1">استكشف أسرتك وأجدادك وتعلّم شجرتك بأمتع طريقة!</div>
        </div>
      </div>
      <button type="button" id="btn-kids-exit" style="background:rgba(239,68,68,.25);border:2px solid #ef4444;color:#fca5a5;border-radius:12px;padding:8px 18px;font-size:.9rem;font-weight:800;cursor:pointer">
        ✕ خروج للوضع الكامل
      </button>
    </div>

    <div class="kids-hero">
      <h1>🌟 مرحباً بك يا بطل! 🌟</h1>
      <p>اختر اسمك أو اسم والدك لتكتشف عائلتك وإخوانك وأعمامك بكل سهولة</p>

      <div style="max-width:400px;margin:16px auto;display:flex;gap:8px;align-items:center">
        <label for="kids-sel" style="font-weight:700;color:#facc15;font-size:1rem">اختر:</label>
        <select id="kids-sel" style="flex:1;min-width:0;padding:10px 14px;border-radius:12px;background:rgba(0,0,0,.6);border:2px solid #38bdf8;color:#fff;font-size:1rem;font-weight:700">
          ${membersWithKids.map(m => `<option value="${esc(m.id)}" ${m.id === curMember.id ? 'selected' : ''}>${esc(m.full_name)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div style="text-align:center;margin-bottom:8px">
      <span style="font-size:1.1rem;color:#facc15;font-weight:800">🏡 دائرة الأسرة القريبة لـ (${esc(curMember.full_name)}):</span>
    </div>

    <div class="kids-circle">
      <!-- الأب -->
      <div class="kids-card" data-kid-target="${esc(father ? father.id : '')}"${father ? ' tabindex="0" role="button"' : ''}>
        <div class="kids-card-avatar">🧔</div>
        <span class="kids-card-rel">أبي</span>
        <div class="kids-card-name">${father ? esc(father.full_name) : 'الجد المؤسس'}</div>
        <div style="font-size:.875rem;color:#94a3b8;margin-top:4px">اضغط للتعرف على عائلته</div>
      </div>

      <!-- الجد -->
      <div class="kids-card" data-kid-target="${esc(grandfather ? grandfather.id : '')}"${grandfather ? ' tabindex="0" role="button"' : ''}>
        <div class="kids-card-avatar">👴</div>
        <span class="kids-card-rel">جدي</span>
        <div class="kids-card-name">${grandfather ? esc(grandfather.full_name) : 'من كبار الأجداد'}</div>
        <div style="font-size:.875rem;color:#94a3b8;margin-top:4px">فخرنا وتاريخنا</div>
      </div>

      <!-- الأبناء -->
      <div class="kids-card">
        <div class="kids-card-avatar">👦👧</div>
        <span class="kids-card-rel">الأبناء والبنات (${children.length})</span>
        <div class="kids-card-name" style="font-size:.95rem">
          ${children.length ? children.map(c => esc(c.first || c.full_name.split(' ')[0])).join(' · ') : 'لا يوجد مسجلين'}
        </div>
      </div>

      <!-- الإخوة -->
      <div class="kids-card">
        <div class="kids-card-avatar">🤝</div>
        <span class="kids-card-rel">الإخوة والأخوات (${brothers.length})</span>
        <div class="kids-card-name" style="font-size:.95rem">
          ${brothers.length ? brothers.map(b => esc(b.first || b.full_name.split(' ')[0])).slice(0, 5).join(' · ') : 'لا يوجد مسجلين'}
        </div>
      </div>

      <!-- الأعمام -->
      <div class="kids-card">
        <div class="kids-card-avatar">👥</div>
        <span class="kids-card-rel">الأعمام والعمات (${uncles.length})</span>
        <div class="kids-card-name" style="font-size:.95rem">
          ${uncles.length ? uncles.map(u => esc(u.first || u.full_name.split(' ')[0])).slice(0, 5).join(' · ') : 'لا يوجد مسجلين'}
        </div>
      </div>
    </div>

    <div class="kids-actions-bar">
      ${secOk('kin-quiz') ? `<button type="button" class="kids-big-btn" id="kids-btn-game">
        <span>🎮 العب لعبة اعرف قريبك واربح النجوم!</span>
      </button>` : ''}
      ${secOk('audio-stories') ? `<button type="button" class="kids-big-btn" id="kids-btn-audio" style="background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff">
        <span>🎙️ استمع لقصة صوتية من الأجداد</span>
      </button>` : ''}
      ${secOk('digital-card') ? `<button type="button" class="kids-big-btn" id="kids-btn-card" style="background:linear-gradient(135deg,#059669,#047857);color:#fff">
        <span>📇 احصل على بطاقة نسبك للواتساب</span>
      </button>` : ''}
    </div>
  `;

  document.body.appendChild(overlay);
  localStorage.setItem('almatarid_kids', '1'); /* fix85: يعود الوضع بعد إعادة التحميل إلى أن يُدخل الرمز */
  const sel = overlay.querySelector('#kids-sel');
  if (sel) {
    sel.onchange = () => openKidsMode(sel.value);
  }

  const exitBtn = overlay.querySelector('#btn-kids-exit');
  if (exitBtn) {
    exitBtn.onclick = kidsExit;
  }

  overlay.querySelectorAll('[data-kid-target]').forEach(c => {
    c.onclick = () => {
      const tid = c.dataset.kidTarget;
      if (tid) openKidsMode(tid);
    };
  });

  const gameBtn = overlay.querySelector('#kids-btn-game');
  if (gameBtn) {
    gameBtn.onclick = () => {
      openFamilyGame();
    };
  }

  const audioBtn = overlay.querySelector('#kids-btn-audio');
  if (audioBtn) {
    audioBtn.onclick = () => {
      openAudioStories();
    };
  }

  const cardBtn = overlay.querySelector('#kids-btn-card');
  if (cardBtn) {
    cardBtn.onclick = () => {
      openLineageCard(curMember.id);
    };
  }
}

/* fix85: الخروج يعيد جلسة صاحب الجهاز كاملة، فيُطلب رمزها */
function kidsClose() { localStorage.removeItem('almatarid_kids'); document.querySelector('.kids-overlay')?.remove(); }
function kidsExit() {
  if (!S.code || CFG.DEMO) return kidsClose();
  const latin = v => String(v || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  openForm('🔒 الخروج من وضع الأطفال', [{ k: 'code', label: 'رمز الدخول', type: 'password', req: true, val: '' }], async d => {
    if (latin(d.code) !== latin(S.code)) throw new Error('الرمز غير صحيح');
    kidsClose();
  }, 'خروج');
  const i = $('#form-fields [name=code]'); if (i) { i.autocomplete = 'new-password'; i.focus(); }
  setTimeout(() => { _formWas = null; }, 1); /* لا يُسأل «هل تترك ما كتبته؟» عن رمز */
}
$('#m-kids-mode').onclick = menuClose(() => openKidsMode());

/* ---------- 60) إشعارات ورسائل واتساب للإعلانات والمناسبات (فرع تجربة) ---------- */

$('#m-wa-announcements').onclick = menuClose(() => openWaAnnouncements());

/* ---------- 61) قسم وبوابة نساء العائلة (فرع تجربة) ---------- */
function showWomenDirectory() {
  /* الجولة 14 (مقترح 2): كان الفلتر يُدخل كل من لا يبدأ اسمه بـ«ابن» — أي أغلب الرجال. الإناث فقط. */
  const women = S.members.filter(m => isFemale(m));
  const roots = S.roots || [];

  const html = `
    <div class="women-portal-view">
      <div class="women-banner">
        <div>
          <span style="font-size:1.6rem">🌸</span>
          <h2 style="font-size:1.35rem;margin:4px 0;font-weight:900;color:#fdf4ff">
            بوابة كريمات وبنات أسرة آل مطارد
          </h2>
          <div style="font-size:.84rem;color:#f5d0fe">
            «أكرموا النساء، فوالله ما أكرمهن إلا كريم» · توثيق أسماء وفروع وبنات الأسرة المصونات
          </div>
        </div>
        <button type="button" class="btn ghost" id="btn-women-logout" style="border-color:#f472b6;color:#fbcfe8;font-size:.78rem;padding:6px 12px">
          ${T('womenLogout')}
        </button>
      </div>

      <div style="display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap">
        <input type="search" id="women-q" placeholder="🔍 ابحثي بالاسم أو اسم الوالد…" style="flex:1;min-width:180px;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid rgba(236,72,153,.3);color:var(--txt);font-size:.82rem">
        <select id="women-branch-filter" style="padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid rgba(236,72,153,.3);color:var(--txt);font-size:.82rem">
          <option value="all">جميع الفروع</option>
          ${roots.map(r => `<option value="${esc(r.id)}">فرع: ${esc(r.full_name)}</option>`).join('')}
        </select>
      </div>

      ${(isStaff() || S.role === 'branch' || hasPerm('women.requests')) && !CFG.DEMO ? `<details id="women-codes-box" style="margin:6px 0;border:1px solid rgba(236,72,153,.3);border-radius:8px;padding:8px 12px">
        <summary style="cursor:pointer;font-size:.85rem;font-weight:700;color:#fbcfe8">🔑 الأكواد الصادرة (للمالك والمحرر ومسؤول الفرع — القائمة لا تعرض قيمة الكود أبداً)</summary>
        <div id="women-codes-list" style="margin-top:8px;font-size:.8rem;color:#e2e8f0">جارٍ التحميل…</div>
      </details>` : ''}

      <div class="women-grid" id="women-grid-target"></div>
    </div>
  `;

  showInfo(html);

  /* الجولة 11 (ع-1): قائمة الأكواد الصادرة وإلغاؤها — للمصدرين فقط */
  const codesBox = $('#women-codes-list');
  if (codesBox) {
    (async () => {
      let r;
      try { r = await op('secure_list_women_codes', { p_passcode: S.code }, () => ({ success: true, items: [] })); }
      catch (e) { codesBox.textContent = _fnMissing(e) ? srvNotReady('أكواد بوابة النساء', '07_security_review_fixes.sql') : 'تعذر تحميل الأكواد.'; return; }
      const items = (r && r.items) || [];
      if (!items.length) { codesBox.innerHTML = '<p class="sub">لا توجد أكواد صادرة بعد — أصدر كوداً من ملف العضوة (زر «🔑 كود بوابة النساء»).</p>'; return; }
      codesBox.innerHTML = items.map(c => `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)">
        <span>${esc(c.member_name)} <small style="color:var(--mut)">· ${esc(dayBoth(c.issued_at))}${c.used_at ? ' · استُخدم' : ''}${c.revoked_at ? ' · ملغى' : ''}</small></span>
        ${c.revoked_at ? '' : `<button type="button" class="x" data-revoke-code="${esc(c.id)}" style="color:#f87171">إلغاء</button>`}
      </div>`).join('');
      codesBox.querySelectorAll('[data-revoke-code]').forEach(btn => btn.onclick = async () => {
        if (!await confirmDlg('إلغاء هذا الكود؟ لن تتمكن صاحبته من الدخول به بعد الإلغاء.')) return;
        /* SQL 17: إلغاء المالك يتطلب 2FA خادمياً — التحقق أولاً كإصدار الكود (issueWomenCode) */
        const doRevoke = async () => {
          try { const rr = await op('secure_revoke_women_code', { p_code_id: btn.dataset.revokeCode, p_passcode: S.code }, () => ({ success: true })); if (!rr || !rr.success) return toast((rr && rr.message) || 'تعذر الإلغاء'); toast('تم إلغاء الكود'); showWomenDirectory(); }
          catch (e) { toast(e.message || 'تعذر الإلغاء'); }
        };
        if (S.role === 'owner' && !CFG.DEMO) verifyOwner2FA(doRevoke); else doRevoke();
      });
    })();
  }

  const grid = $('#women-grid-target');
  const qInp = $('#women-q');
  const branchSel = $('#women-branch-filter');
  const logoutBtn = $('#btn-women-logout');

  if (logoutBtn) {
    logoutBtn.onclick = async () => {
      /* الجولة 11 (ع-1): الخروج من البوابة يلغي الرمز الخادمي من الجلسة
         ويعيد جلب الحزمة مقنّعة — لا تبقى أسماء ظاهرة بعد الخروج. */
      _womenToken = null; _womenTokenExp = 0;
      sessionStorage.removeItem('almatarid_women_auth');
      toast(T('womenLogoutDone'));
      $('#profile').close();
      await load(S.code);
    };
  }

  const renderCards = () => {
    const q = stripKin(norm(qInp.value || ''));
    const branch = branchSel.value;

    const filtered = women.filter(w => {
      if (q && !stripKin(norm(w.full_name || '')).includes(q)) return false;
      if (branch !== 'all') {
        const chain = getAncestryChain(w);
        const root = chain[chain.length - 1];
        if (!root || root.id !== branch) return false;
      }
      return true;
    });

    if (!filtered.length) {
      grid.innerHTML = '<p class="sub" style="text-align:center;padding:20px;grid-column:1/-1">لا توجد نتائج مطابقة لخيارات البحث.</p>';
      return;
    }

    grid.innerHTML = filtered.map(w => {
      const father = w.father_id ? S.byId.get(w.father_id) : null;
      const mother = w.wife_mother_id ? S.wives.find(x => x.id === w.wife_mother_id) : null;
      const chain = getAncestryChain(w);
      const root = chain[chain.length - 1];
      const bYear = w.birth_year_text || (w.birth_date ? datePair(w.birth_date) : '');

      return `
        <div class="women-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div class="women-card-name">${nameBtn(w)}</div>
            <span class="women-pill">الجيل ${gen(w)}</span>
          </div>
          <div style="font-size:.78rem;color:#cbd5e1;line-height:1.6">
            <div>🏛️ <b>الفرع:</b> ${root ? esc(root.full_name) : 'آل مطارد'}</div>
            <div>🧔 <b>الوالد:</b> ${father ? nameBtn(father) : '—'}</div>
            ${mother ? `<div>🧕 <b>الأم:</b> ${esc(mother.full_name)}</div>` : ''}
            ${bYear ? `<div>📅 <b>الميلاد:</b> ${esc(bYear)}</div>` : ''}
          </div>
          <div style="margin-top:auto;padding-top:6px;border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center">
            ${secOk('digital-card') ? `<button type="button" class="btn ghost" style="padding:4px 8px;font-size:.74rem;color:#f472b6" data-m04="lineage-card" data-m04-id="${esc(w.id)}">
              📇 بطاقة النسب
            </button>` : '<span></span>'}
            <span style="font-size:.72rem;color:var(--mut)">${w.is_alive === false ? 'رحمها الله' : 'حفظها الله'}</span>
          </div>
        </div>
      `;
    }).join('');
  };

  qInp.oninput = renderCards;
  branchSel.onchange = renderCards;
  renderCards();
}

/* الجولة 11 (ع-1): إصدار كود بوابة نساء لعضوة — الكود يظهر مرة واحدة فقط
   عند إصداره، ويصدره المالك/المحرر/مسؤول الفرع (داخل فرعه)؛ إصدار كود
   جديد للعضوة نفسها يلغي السابق. */
async function issueWomenCode(m, _verified) {
  if (!m || !isFemale(m)) return;
  if (S.role === 'owner' && !_verified && !CFG.DEMO) return verifyOwner2FA(() => issueWomenCode(m, true));
  if (CFG.DEMO) return toast('إصدار أكواد البوابة متاح في النسخة الحية فقط');
  let r;
  try { r = await op('secure_issue_women_code', { p_member_id: m.id, p_passcode: S.code }, () => ({ success: false })); }
  catch (e) {
    if (_fnMissing(e)) return toast(srvNotReady('أكواد بوابة النساء', '07_security_review_fixes.sql'));
    return toast(e.message || 'تعذر إصدار الكود');
  }
  if (!r || !r.success) return toast((r && r.message) || 'تعذر إصدار الكود');
  showInfo(`<h2>🔑 كود بوابة النساء — ${esc(r.member_name || m.full_name)}</h2>
    <p class="sub">الكود يظهر مرة واحدة فقط — انسخه الآن وشاركه مع صاحبة الكود وحدها (رسالة خاصة)، ولا تنشره في أي مجموعة؛ إصدار كود جديد لها لاحقاً يلغي هذا الكود.</p>
    <div style="text-align:center;font-size:2rem;letter-spacing:8px;font-weight:900;color:var(--gold);background:var(--bg);border:2px dashed var(--gold);border-radius:12px;padding:14px;margin:12px 0" dir="ltr">${esc(r.code)}</div>
    <div class="row adm"><button type="button" id="btn-copy-wcode">📋 نسخ الكود</button></div>`);
  const cb = $('#btn-copy-wcode');
  if (cb) cb.onclick = () => { copyText(r.code, '✅ تم نسخ الكود'); };
}

function openWomenPortal() {
  if (sessionStorage.getItem('almatarid_women_auth') === '1' && _womenTokenValid()) {
    showWomenDirectory();
    return;
  }
  /* الرمز الخادمي في الذاكرة فقط (15 دقيقة) — بعد إعادة تحميل الصفحة أو
     انتهائه تُعاد المصادقة؛ العلامة وحدها لا تكفي بعد اليوم. */
  if (sessionStorage.getItem('almatarid_women_auth') === '1') sessionStorage.removeItem('almatarid_women_auth');

  const html = `
    <div class="women-wrap">
      <div class="women-gate-card">
        <span style="font-size:2.4rem">🌸</span>
        <h2 class="women-gate-title">بوابة كريمات وبنات أسرة آل مطارد</h2>
        <p style="font-size:.85rem;color:#e2e8f0;margin:0;line-height:1.6">
          دخول مخصص وموثق لبنات وكريمات الأسرة للاطلاع على أسماء وفروع وبنات العائلة الكريمة
        </p>
        <div style="background:rgba(236,72,153,.1);border:1px dashed #ec4899;border-radius:8px;padding:8px;margin-top:8px;font-size:.75rem;color:#fbcfe8">
          🔒 ملاحظة أمان: لا يُطلب ولا يُخزّن أي رقم هوية وطنية نهائياً في هذا الموقع.
        </div>

        <form id="women-gate-form" class="women-form">
          <div>
            <label>تأكيد الجنس:</label>
            <select id="wg-gender" required>
              <option value="female">أنثى (من بنات أو كريمات الأسرة)</option>
            </select>
          </div>

          <div>
            <label>الاسم الكريم (يقبل مع كلمة «بنت» أو بدونها):</label>
            <input type="text" id="wg-name" placeholder="اكتبي اسمك الكريم (مثال: نورة بنت محمد أو نورة محمد)" required autocomplete="off">
          </div>

          <div>
            <label>كود التحقق الخاص (إلزامي - مرسل من المالك أو مسؤول الفرع):</label>
            <input type="password" id="wg-code" placeholder="أدخلي كود الدخول الخاص (إلزامي)" required autocomplete="off">
          </div>

          <p style="font-size:.75rem;color:#fbcfe8;margin:4px 0;line-height:1.6">
            🔒 الكود شخصي لكِ وحدك — يصدره المالك أو المحرر أو مسؤول الفرع لكل داخلة على حدة، ويُتحقق منه في الخادم مع اسمك المسجل في الشجرة؛ لا تشاركيه مع أحد.
          </p>

          <p style="font-size:.75rem;color:#e2e8f0;margin:4px 0;line-height:1.6">
            🔑 ليس لديكِ كود بعد؟ اطلبي كودك عبر التطبيق بعد إثبات القرابة، أو تواصلي مع المالك أو المحرر أو مسؤول فرعك أو مشرفة النساء ليُصدر لكِ كودك الشخصي.
          </p>

          <p id="wg-err" style="color:#f87171;font-size:.8rem;margin:4px 0" hidden></p>

          <button type="submit" class="women-btn-submit">
            🌸 تحقق ودخول البوابة
          </button>
        </form>
      </div>
    </div>
  `;

  showInfo(html); pwEyes($('#profile-body'));

  const form = $('#women-gate-form');
  const errEl = $('#wg-err');

  form.onsubmit = async (e) => {
    e.preventDefault();
    errEl.hidden = true;

    const gender = $('#wg-gender').value;
    const name = ($('#wg-name').value || '').trim();
    const code = ($('#wg-code').value || '').trim();

    if (gender !== 'female') {
      errEl.textContent = 'هذه البوابة مخصصة للإناث من بنات وكريمات الأسرة.';
      errEl.hidden = false;
      return;
    }

    if (!name) {
      errEl.textContent = 'يرجى كتابة الاسم الكريم.';
      errEl.hidden = false;
      return;
    }

    if (!code) {
      errEl.textContent = 'كود التحقق الخاص إلزامي للدخول — يرجى إدخال الكود.';
      errEl.hidden = false;
      return;
    }

    if (CFG.DEMO) {
      errEl.textContent = 'بوابة النساء متاحة في النسخة الحية فقط (النسخة التجريبية بلا خادم).';
      errEl.hidden = false;
      return;
    }

    /* الجولة 11 (ع-1): التحقق خادمي بالكود + الاسم — لا أكواد محلية ولا
       أسئلة عامة؛ الخادم يطابق الكود المُجزّأ ويصدر رمز دخول 15 دقيقة. */
    let r;
    try { r = await rpc('secure_verify_women_access', { p_name: name, p_code: code }); }
    catch (err) {
      if (_fnMissing(err)) errEl.textContent = srvNotReady('بوابة النساء', '07_security_review_fixes.sql');
      else errEl.textContent = err.message || 'تعذر الاتصال بالخادم، حاولي مرة أخرى';
      errEl.hidden = false;
      return;
    }
    if (!r || !r.success) {
      errEl.textContent = (r && r.message) || 'كود التحقق غير صحيح.';
      errEl.hidden = false;
      return;
    }

    _womenToken = r.token;
    _womenTokenExp = Date.now() + ((r.expires_in || 900) * 1000);
    sessionStorage.setItem('almatarid_women_auth', '1');
    toast(`أهلاً بكِ يا أختنا الكريمة (${name}) في بوابة نساء الأسرة 🌸`);
    const ok = await load(S.code); /* إعادة جلب الحزمة بالرمز لرفع تقنيع الأسماء خادمياً */
    if (!ok || !S.members.length) {
      /* بلا رمز عائلة لم تُجلب الشجرة أصلاً — الرمز الخادمي محفوظ 15 دقيقة،
         فلتدخل رمز العائلة (زر «دخول») ثم تعيد فتح البوابة. */
      toast('تم التحقق من كودك — يلزم أيضاً رمز العائلة لعرض الشجرة: أدخليه من زر «دخول» ثم أعيدي فتح البوابة.');
      $('#profile').close();
      return;
    }
    showWomenDirectory();
  };
}

$('#m-women-portal').onclick = menuClose(() => openWomenPortal());
const gateWomenBtn = $('#gate-women'); if (gateWomenBtn) gateWomenBtn.onclick = () => { $('#gate').close(); openWomenPortal(); }; /* دخول النساء من البداية بأمر المالك 18 ديسمبر 2026 */

/* ---------- 62) نسخ احتياطي تلقائي يومي مع إشعار (فرع تجربة) ---------- */
/* fix83: كانت «نسخة فورية» تكتب الشجرة كلها نصاً مقروءاً في المتصفح وتبقى بعد الخروج. لا يُكتب الآن شيء: اللقطات في القاعدة، والنسخة الخارجية مشفّرة.
   ما كُتب سابقاً لا يُحذف من نفسه؛ يظهر للمالك وحده لينزّله أو يحذفه من جهازه. */
function oldLocalBackups() {
  try { return objs(JSON.parse(localStorage.getItem('almatarid_backups_list') || '[]')); } catch (e) { console.warn('[almatarid]', e); return []; }
}
const hasOldCopies = () => canEdit() && !!localStorage.getItem('almatarid_backups_list');

async function checkDailyAutoBackup() {
  if (CFG.DEMO || checkDailyAutoBackup._busy) return; /* fix14: DEMO كان يرسل secure_auto_snapshot برمز «demo» إلى خادم الإنتاج */
  if (!S.role) { // الدور لم يُحدَّد بعد — أعد المحاولة بعد 10 ثوانٍ (حتى 3 مرات)
    if ((checkDailyAutoBackup._r = (checkDailyAutoBackup._r || 0) + 1) <= 3) setTimeout(checkDailyAutoBackup, 10000);
    return;
  }
  if (S.role !== 'owner') return; // النسخ التلقائي للمالك فقط — لا نسخة كاملة في متصفح أي زائر
  const last = parseInt(localStorage.getItem('almatarid_last_auto_backup') || '0', 10);
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;

  if (now - last >= oneDay) {
    checkDailyAutoBackup._busy = true; setTimeout(() => { checkDailyAutoBackup._busy = false; }, 20000);
    try {
      const r = await rpc('secure_auto_snapshot', { p_passcode: S.code });
      localStorage.setItem('almatarid_last_auto_backup', String(now));
      if (r && r.success) {
        if (r.skipped) return; /* fix44: الخادم يأخذها كل ليلة، فلا رسالة إن لم تُؤخذ لقطة جديدة */
        toast(`💾 تم إنشاء نسخة احتياطية يومية في القاعدة (لقطة #${r.id})`);
        return;
      }
      throw new Error((r && r.message) || 'تعذر إنشاء اللقطة في القاعدة');
    } catch (err) {
      console.warn('[almatarid]', err);
    }
    toast('⚠️ لم تُؤخذ لقطة اليوم من هنا. الخادم يأخذ لقطته كل ليلة وحده؛ وللتأكد: الأقسام ← «لقطات القاعدة».');
  }
}

function openBackupsManager() {
  const owner = S.role === 'owner', last = +localStorage.getItem('almatarid_export_at') || 0;
  if (!owner && !hasPerm('backup.snapshot')) { toast('سجل النسخ الاحتياطية للمالك ومن له صلاحية اللقطات فقط'); return; }
  showInfo(`
    <div class="backup-wrap">
      <div class="fstats-head"><h2>💾 النسخ الاحتياطي</h2><p class="sub">نسختان تكمّل إحداهما الأخرى: لقطة كل ليلة داخل القاعدة، وملف مشفّر تحفظه أنت خارجها.</p></div>
      <div class="backup-item"><div><b>📸 لقطات القاعدة</b><div class="backup-meta">تلقائية كل ليلة إن تغيّر شيء، ويستعيدها المالك من هنا.</div></div><button type="button" id="btn-db-snaps">فتح اللقطات</button></div>
      ${owner || hasPerm('backup.export') ? `<div class="backup-item"><div><b>🔐 نسخة خارج القاعدة</b><div class="backup-meta">${last ? 'آخر نسخة من هذا الجهاز: ' + esc(dayBoth(last)) + '.' : 'لم تُنزَّل نسخة من هذا الجهاز بعد.'} إن ضاع حساب القاعدة ضاعت لقطاته معه، وهذا الملف يبقى عندك.</div></div><button type="button" id="btn-ext-bk">نزّل نسخة</button></div>` : ''}
    </div>`);
  $('#btn-db-snaps').onclick = () => openSnapshots();
  const ext = $('#btn-ext-bk'); if (ext) ext.onclick = () => openExternalBackup();
}

$('#m-backups').onclick = menuClose(() => openBackupsManager());
setTimeout(checkDailyAutoBackup, 2500);

/* ---------- 63) لوحة جودة البيانات للمشرف وتصحيحها (فرع تجربة) ---------- */

$('#m-data-quality').onclick = menuClose(() => openDataQualityDashboard());

/* ---------- 64) تلميحات واقتراحات إكمال الشجرة (فرع تجربة) ---------- */

$('#m-completion-hints').onclick = menuClose(() => openTreeCompletionHints());

/* ---------- 65) استيراد الأعضاء من إكسل و CSV (فرع تجربة) ---------- */

$('#m-csv-import').onclick = menuClose(() => openCsvImportModal());

/* ---------- 66) المخططات البديلة: مروحة الأجداد والساعة الرملية والنسل (فرع تجربة) ---------- */

$('#m-alt-charts').onclick = menuClose(() => openAlternativeCharts());

/* ============================================================
   67) شبكة العلاقات الشاملة (آباء، أزواج، إخوة في مخطط واحد)
   ============================================================ */

$('#m-network-graph').onclick = menuClose(() => openNetworkGraph());

/* ============================================================
   68) عرض الأسلاف فقط أو النسل فقط لشخص معين
   ============================================================ */

$('#m-anc-desc').onclick = menuClose(() => openAncestorsDescendantsModal());

/* ============================================================
   69) زر «هذا أنا» وتوسيط الشجرة عليك
   ============================================================ */
/* fix27: ما يخفي البطاقة يُكشف قبل التوسيط — بحث أو تصفية لا تشملها، وفرع مخفي، ومجموعة مطوية في القائمة؛ وما عداه يبقى كما ضبطه صاحبه */
function revealMember(id) {
  const m = treeSpot(S.byId.get(id)); if (!m) return; id = m.id;
  if (S.hit && !S.hit.has(id)) { $('#q').value = ''; S.advFilter = { branchId: '', city: '', gen: '', aliveStatus: 'all', gender: 'all' }; executeSearchAndFilter(); }
  if (S.filterMemberIds && !S.filterMemberIds.has(id)) clearTreeFilter();
  let shown = false; for (let c = m, i = 0; c && i < 60; c = S.byId.get(c.father_id), i++) if (S.hiddenBranches.delete(c.id)) shown = true;
  if (shown) syncBranches();
  S.dirCollapsedGens.delete(gen(m)); S.dirCollapsedLetters.delete(normAr(m.full_name.trim()).charAt(0) || 'أ');
}
/* fix27: من اسم في لوحة إلى سجل صاحبه — ملفه مفتوح، وبطاقته وسط الشجرة ومميّزة تحته حين يُغلق */
function gotoMember(id) {
  if (!S.byId.has(id)) return;
  $('#profile').close(); revealMember(id); centerOnMember(id);
  profile(id); $('#profile-body').scrollTop = 0;
}
function centerOnMember(memberId) {
  const m = treeSpot(S.byId.get(memberId)); /* fix96: من هو خارج الشجرة يُفتح موضع أمه */
  if (!m) return false;

  // Open all ancestral nodes so this member is visible in the hierarchy
  let cur = m;
  for (let i = 0; cur && i < 60; i++) {
    if (cur.father_id) S.open.add(cur.father_id);
    cur = S.byId.get(cur.father_id);
  }
  S.curId = m.id;
  render();

  if (S.view === 'graph') {
    const p = S._pos?.get(m.id);
    if (p) {
      const vp = $('#vp'), st = $('#stage');
      st.classList.add('anim');
      V.k = 1.05;
      V.x = vp.clientWidth / 2 - (S._X(p.x) + W / 2) * V.k;
      V.y = vp.clientHeight / 2 - (p.y + H / 2) * V.k;
      setT();
      setTimeout(() => st.classList.remove('anim'), 350);

      // Pulse glow highlight on this card
      const nodeEl = document.querySelector(`#nodes [data-p="${CSS.escape(m.id)}"]`);
      if (nodeEl) {
        nodeEl.classList.add('me-highlight');
        setTimeout(() => nodeEl.classList.remove('me-highlight'), 3500);
      }
      return true;
    }
  } else {
    const cardEl = document.querySelector(`#tree [data-p="${CSS.escape(m.id)}"]`); /* fix27: كان يصيب بطاقة المخطط المخفية فلا تتحرك القائمة */
    if (cardEl) {
      cardEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      cardEl.classList.add('me-highlight');
      setTimeout(() => cardEl.classList.remove('me-highlight'), 3500);
      return true;
    }
  }
  return false;
}

function triggerThisIsMe(forceModal = false) {
  const meId = localStorage.getItem('almatarid_me_id');
  if (meId && S.byId.has(meId) && !forceModal) {
    const m = S.byId.get(meId);
    centerOnMember(meId);
    toast(`📍 مرحباً بك! تم التوسيط عليك: «${triName(m)}»`);
  } else {
    openSetMeModal();
  }
}

function openSetMeModal() {
  const currentMeId = localStorage.getItem('almatarid_me_id');
  const currentMe = currentMeId ? S.byId.get(currentMeId) : null;

  const html = `
    <div style="max-width:500px">
      <div class="fstats-head">
        <h2>👤 تحديد موقعك: «هذا أنا»</h2>
        <p class="sub">اختر اسمك من الشجرة لتمكين التمركز الفوري عليك بضغطة زر واحدة</p>
      </div>

      ${currentMe ? `
        <div style="background:rgba(245,158,11,.1);border:1.5px solid var(--gold);border-radius:10px;padding:12px;margin:12px 0;display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <div style="font-size:.875rem;color:var(--gold);font-weight:700">موقعك المسجل حالياً:</div>
            <b style="font-size:1rem;color:#f8fafc">${esc(triName(currentMe))}</b>
            <div style="font-size:.875rem;color:var(--mut)">الجيل ${gen(currentMe)} · ${esc(cityOf(currentMe) || 'العائلة')}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button type="button" id="me-btn-center-now" class="fstats-btn" style="padding:6px 12px;font-size:.875rem;font-weight:700">🎯 تمركز الآن</button>
            <button type="button" id="me-btn-lin" class="fstats-btn" aria-pressed="${linOn()}" style="padding:6px 12px;font-size:.875rem;font-weight:700">${linOn() ? '✨ إطفاء نسبي الذهبي' : '✨ أبرز نسبي الذهبي'}</button>
          </div>
        </div>
      ` : ''}

      <div style="margin:14px 0">
        <label style="font-weight:700;color:var(--gold);display:block;margin-bottom:6px">
          ${currentMe ? 'أو اختر شخصاً آخر للتغيير:' : 'من أنت في شجرة العائلة؟'}
        </label>
        <button type="button" id="me-btn-cascade" class="fstats-btn" style="width:100%;margin-bottom:8px;padding:8px;font-weight:700">🌳 اختر بالتسلسل من الشجرة (بلا كتابة)</button>
        <input type="text" id="me-search-input" placeholder="اكتب اسمك للبحث السريع..." style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.88rem;box-sizing:border-box;margin-bottom:8px">
        <select id="me-member-sel" size="6" style="width:100%;padding:6px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem;box-sizing:border-box">
          ${S.members.filter(m => !m.name_masked).map(m => `
            <option value="${esc(m.id)}" ${currentMe && m.id === currentMe.id ? 'selected' : ''}>${esc(triGenLabel(m))}</option>
          `).join('')}
        </select>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button type="button" id="me-btn-save" class="fstats-btn" style="background:var(--gold);color:#0f172a;font-weight:700;padding:8px 18px;font-size:.875rem">
          💾 حفظ وتوسيط الشجرة عليّ
        </button>
        ${currentMe ? `
          <button type="button" id="me-btn-clear" style="background:transparent;border:1px solid #ef4444;color:#f87171;border-radius:8px;padding:6px 12px;font-size:.875rem;cursor:pointer">
            إلغاء هويتي المسجلة
          </button>
        ` : ''}
      </div>
    </div>
  `;

  showInfo(html);

  const searchInp = $('#me-search-input');
  const sel = $('#me-member-sel');

  if (searchInp && sel) {
    searchInp.oninput = () => {
      const q = normAr(searchInp.value.trim().toLowerCase());
      const qs = stripKin(q);
      const filtered = S.members.filter(m => !m.name_masked && (!q || normAr(m.full_name.toLowerCase()).includes(q) || stripKin(normAr(triName(m))).includes(qs))).slice(0, 80);
      sel.innerHTML = filtered.map(m => `
        <option value="${esc(m.id)}">${esc(triGenLabel(m))}</option>
      `).join('');
      if (filtered.length > 0) sel.selectedIndex = 0;
    };
  }

  const casBtn = $('#me-btn-cascade');
  if (casBtn) casBtn.onclick = () => openIdentityPicker(false);
  const linBtn = $('#me-btn-lin');
  if (linBtn) linBtn.onclick = () => { $('#profile').close(); toggleLineage(); };
  const centerNowBtn = $('#me-btn-center-now');
  if (centerNowBtn && currentMe) {
    centerNowBtn.onclick = () => {
      $('#profile').close();
      centerOnMember(currentMe.id);
    };
  }

  const saveBtn = $('#me-btn-save');
  if (saveBtn) {
    saveBtn.onclick = () => {
      const mid = sel?.value;
      if (!mid) return toast('يرجى اختيار اسمك من القائمة');
      localStorage.setItem('almatarid_me_id', mid); try { if (S.code) localStorage.setItem(ME_CH, codeTag(S.code)); localStorage.removeItem(ME_SKIP); } catch (e) { /* تجاهل */ }
      $('#profile').close();
      centerOnMember(mid);
      toast(`✅ تم حفظ هويتك: «${triName(S.byId.get(mid))}» وتم توسيط الشجرة عليك!`);
    };
  }

  const clearBtn = $('#me-btn-clear');
  if (clearBtn) {
    clearBtn.onclick = () => {
      localStorage.removeItem('almatarid_me_id');
      $('#profile').close();
      applyLineage(); /* fix14: يُطفأ إبراز النسب ويختفي زره مع إلغاء الهوية */
      toast('تم إلغاء التعيين.');
    };
  }
}

/* fix15 (طلب المالك 21 ديسمبر 2026): الجهاز يتذكر الدخول (اختياري من البوابة)، وبعد أول دخول بالرمز يُسأل الداخل عن اسمه
   باختيار متسلسل من الشجرة بلا كتابة (الأصل ← الفرع ← الأب ← أنا). يُحفظ على الجهاز، ويُتخطّى إن اختير من قبل أو ضُغط «تخطٍّ»،
   ويُغيَّر لاحقاً من 👤. الكود الفردي المربوط بعضو يُحدد هويته تلقائياً بلا سؤال. نصوص المفاتيح حرفية لا ثوابت: تُستدعى قبل اكتمال السكربت. */
function forgetCode() { localStorage.removeItem('almatarid_kids'); sessionStorage.removeItem('code'); sessionStorage.removeItem('almatarid_not_user'); sessionStorage.removeItem('almatarid_user_token'); sessionStorage.removeItem('almatarid_women_auth'); _womenToken = null; _womenTokenExp = 0; /* fix26 */ rememberForget(); }
/* fix46: الرمز المتذكَّر يُحفظ مشفّراً بمفتاح غير قابل للاستخراج في IndexedDB، لا نصاً. المحفوظ نصاً من إصدار سابق
   يُشفَّر عند أول فتح دون إخراج صاحبه؛ وإن تعذّر التشفير يبقى كما هو */
async function remKey(create) {
  const db = await idbOpen();
  const req = (mode, f) => new Promise((res, rej) => { const q = f(db.transaction(IDB_STORE, mode).objectStore(IDB_STORE)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  try {
    let k = await req('readonly', st => st.get('remkey'));
    if (!k && create) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await req('readwrite', st => st.put(k, 'remkey')); }
    return k;
  } finally { db.close(); }
}
async function rememberCode(code) {
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await remKey(true), new TextEncoder().encode(code));
    localStorage.setItem('almatarid_remember_enc', JSON.stringify({ iv: _b64(iv), d: _b64(new Uint8Array(d)) }));
    localStorage.removeItem('almatarid_remember_code');
  } catch (e) { console.warn('[almatarid]', e); }
}
function rememberForget() { try { localStorage.removeItem('almatarid_remember_code'); localStorage.removeItem('almatarid_remember_enc'); } catch (e) { /* تجاهل */ } }
async function rememberedCodeRestore() {
  try {
    if (sessionStorage.getItem('code')) return;
    const enc = JSON.parse(localStorage.getItem('almatarid_remember_enc') || 'null');
    const plain = localStorage.getItem('almatarid_remember_code');
    if (plain) { sessionStorage.setItem('code', plain); await rememberCode(plain); return; }
    if (!enc) return;
    const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _unb64(enc.iv) }, await remKey(false), _unb64(enc.d));
    sessionStorage.setItem('code', new TextDecoder().decode(d));
  } catch (e) { console.warn('[almatarid]', e); }
}
const ME_SKIP = 'almatarid_me_skip', ME_CH = 'almatarid_me_ch';
function identityNeeded() {
  if (!S.code || !S.role || S.role === 'visitor' || !featOn('this-is-me')) return false;
  const id = localStorage.getItem('almatarid_me_id'), ch = localStorage.getItem(ME_CH);
  if (id && S.byId.has(id) && (!ch || sameTag(ch))) return false; /* اختير لهذا الرمز */
  return !sameTag(localStorage.getItem(ME_SKIP)); /* التخطي لكل رمز: رمز آخر على الجهاز يُسأل */
}
function setIdentity(id, silent) {
  try { localStorage.setItem('almatarid_me_id', id); localStorage.setItem(ME_CH, codeTag(S.code)); localStorage.removeItem(ME_SKIP); } catch (e) { console.warn('[almatarid]', e); }
  if (silent) { applyLineage(); return; }
  centerOnMember(id);
  toast(`✅ تم حفظ هويتك على هذا الجهاز: «${triName(S.byId.get(id))}» — غيّرها لاحقاً من الأقسام ← 👤 ملفي`);
  schedulePushAsk();
}
let _idAskT = null;
function scheduleIdentityAsk(tries = 0) {
  clearTimeout(_idAskT);
  _idAskT = setTimeout(() => {
    if (S.role === 'user' && S.user && S.user.member_id && S.byId.has(S.user.member_id) && !localStorage.getItem('almatarid_me_id')) { setIdentity(S.user.member_id, true); schedulePushAsk(); return; }
    if (!identityNeeded()) { schedulePushAsk(); return; }
    if (_secBusy || document.querySelector('dialog[open], .kiosk-overlay, .kids-overlay')) { if (tries < 40) scheduleIdentityAsk(tries + 1); return; } /* بعد الإعلانات ونوافذها */
    openIdentityPicker(true);
  }, tries ? 1500 : 1200);
}
function openIdentityPicker(first) {
  const kidsVis = id => (S.kids.get(id) || []).filter(m => !m.name_masked);
  const roots0 = S.roots.filter(m => !m.name_masked);
  const path = roots0.length === 1 ? [roots0[0].id] : []; /* مؤسس واحد: البداية من فروعه مباشرة */
  /* fix92 (البند 13): المحجوبة أسماؤهن لا يظهرن في القائمة؛ تختار أباها ثم ترتيبها بين بناته بلا ظهور اسم */
  const daughters = id => (S.kids.get(id) || []).filter(m => isFemale(m) && m.is_alive !== false);
  const anyHidden = S.members.some(m => m.name_masked && isFemale(m));
  let women = false, dad = null;
  const meBtn = (m, attr, label) => `<button type="button" class="idp-me" data-${attr}="${esc(m.id)}">${label}</button>`;
  const wire = () => {
    const body = $('#profile-body');
    body.querySelectorAll('[data-down]').forEach(b => b.onclick = () => { path.push(b.dataset.down); draw(); });
    body.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { path.length = +b.dataset.up + 1; draw(); });
    body.querySelectorAll('[data-me]').forEach(b => b.onclick = () => { $('#profile').close(); setIdentity(b.dataset.me); });
    body.querySelectorAll('[data-dad]').forEach(b => b.onclick = () => { dad = b.dataset.dad; draw(); });
    const w = $('#idp-women'); if (w) w.onclick = () => { women = !women; draw(); };
    const back = $('#idp-back'); if (back) back.onclick = () => { if (dad) dad = null; else path.pop(); draw(); };
    const skip = $('#idp-skip'); if (skip) skip.onclick = () => { try { localStorage.setItem(ME_SKIP, codeTag(S.code)); } catch (e) { console.warn('[almatarid]', e); } $('#profile').close(); toast('لا بأس — حدّد اسمك متى شئت من 👤 في الأعلى'); };
    const f = $('#idp-h'); if (f) f.focus({ preventScroll: true }); /* fix81: كان على «أنا» لأول شخص، فضغطة Enter تحفظ هوية غيرك */
  };
  const draw = () => {
    if (dad) {
      showInfo(`<div class="idp">
      <h2 id="idp-h" tabindex="-1" style="outline:none">👩 اختاري ترتيبك بين بنات ${esc(triName(S.byId.get(dad)))}</h2>
      <p class="sub">أسماء النساء محجوبة، فاختاري ترتيبك بين أخواتك كما هو مسجّل.</p>
      <div class="idp-list" role="list">${daughters(dad).map((d, i) => `<div class="idp-row" role="listitem"><span class="idp-nm">${d.name_masked ? `البنت ${i + 1}` : esc(triName(d))}</span><span class="idp-act">${meBtn(d, 'me', '✅ أنا')}</span></div>`).join('')}</div>
      <div class="idp-foot"><button type="button" id="idp-back" class="ghost">‹ رجوع</button><span></span></div>
    </div>`);
      return wire();
    }
    const curId = path[path.length - 1];
    const list = curId ? kidsVis(curId) : S.roots.filter(m => !m.name_masked);
    const crumbs = path.map((id, i) => `<button type="button" class="idp-crumb" data-up="${i}">${esc(firstPart(S.byId.get(id)))}</button>`).join('<span aria-hidden="true">›</span>');
    showInfo(`<div class="idp">
      <h2 id="idp-h" tabindex="-1" style="outline:none">👤 ${first ? 'أهلاً بك — من أنت في الشجرة؟' : 'اختر اسمك من الشجرة'}</h2>
      ${women ? '<p class="sub">اختاري بالتسلسل حتى تجدي أباك، ثم اضغطي «👩 أنا ابنته». لا يظهر أي اسم محجوب.</p>' : '<p class="sub">اختر بالتسلسل بلا كتابة: ابدأ من الفرع وانزل إلى أبيك حتى تجد اسمك، ثم اضغط «✅ أنا». يُحفظ على هذا الجهاز، وتغيّره لاحقاً من الأقسام ← 👤 ملفي.</p>'}
      ${anyHidden ? `<button type="button" id="idp-women" class="ghost" style="margin-bottom:8px">${women ? '‹ العودة لاختيار الرجال' : '👩 أنا من نساء الأسرة'}</button>` : ''}
      <nav class="idp-crumbs" aria-label="مسار الاختيار"><button type="button" class="idp-crumb" data-up="-1">🌳 الأصل</button>${path.length ? '<span aria-hidden="true">›</span>' + crumbs : ''}</nav>
      <div class="idp-list" role="list">${list.map(m => { const n = kidsVis(m.id).length; return `<div class="idp-row" role="listitem">
        <span class="idp-nm">${esc(triName(m))}<small>${T('genWord')} ${gen(m)}${n ? ' · ' + (isFemale(m) ? 'أبناؤها' : 'أبناؤه') + ' ' + n : ''}</small></span>
        <span class="idp-act">${women && !isFemale(m) ? (daughters(m.id).some(d => d.name_masked) ? meBtn(m, 'dad', '👩 أنا ابنته') : '') : m.is_alive === false ? '' : meBtn(m, 'me', '✅ أنا')}${n ? `<button type="button" class="idp-down ghost" data-down="${esc(m.id)}" aria-label="أبناء ${esc(triName(m))}">أبناؤ${isFemale(m) ? 'ها' : 'ه'} ›</button>` : ''}</span></div>`; }).join('') || '<p class="sub">لا أبناء مسجلون هنا — ارجع خطوة.</p>'}</div>
      <div class="idp-foot">${path.length ? '<button type="button" id="idp-back" class="ghost">‹ رجوع</button>' : '<span></span>'}<button type="button" id="idp-skip" class="ghost">تخطٍّ — لا تسألني مجدداً</button></div>
    </div>`);
    wire();
  };
  draw();
}

/* fix11: «هذا أنا» انتقل من أزرار التكبير إلى «👤 ملفي» — زر التوسيط عليك، وزر التحديد/التغيير تحته */
$('#m-center-me').onclick = menuClose(() => triggerThisIsMe());
$('#m-this-is-me').onclick = menuClose(() => triggerThisIsMe(true));

/* ============================================================
   70) دليل الأعضاء الكامل (مرتب بالجيل أو الأبجدية مع عداد)
   ============================================================ */
S.dirMode = S.dirMode || 'gen';
S.dirCollapsedGens = S.dirCollapsedGens || new Set();
S.dirCollapsedLetters = S.dirCollapsedLetters || new Set();

/* fix46: سطر النسب في القائمة «بن الأب بن الجد» — يمتد جيلاً بعد جيل ما دام شخصان يظهران بالاسم والنسب نفسيهما */
function dirLineageMap() {
  const rows = S.members.filter(m => !m.name_masked).map(m => {
    const name = cardName(m), chain = [];
    for (let cur = m, p = S.byId.get(m.father_id); p && chain.length < 20; cur = p, p = S.byId.get(p.father_id)) chain.push((isFemale(cur) ? 'بنت ' : 'بن ') + firstPart(p));
    const have = (name.match(/ (بن|بنت) /g) || []).length; /* ما في الاسم المعروض لا يُكرر */
    return { id: m.id, name, chain: chain.slice(have), d: 2 };
  });
  const key = r => r.name + '|' + r.chain.slice(0, r.d).join(' ');
  for (let again = true; again;) {
    again = false;
    const seen = new Map(); rows.forEach(r => { const k = key(r); seen.set(k, (seen.get(k) || 0) + 1); });
    rows.forEach(r => { if (seen.get(key(r)) > 1 && r.d < r.chain.length) { r.d++; again = true; } });
  }
  return new Map(rows.map(r => [r.id, r.chain.slice(0, r.d).join(' ')]));
}
let _dirLineage = new Map();

function renderDirectoryList() {
  _dirLineage = dirLineageMap();
  const mode = S.dirMode || 'gen';
  const treeEl = $('#tree');
  if (!treeEl) return;

  document.querySelectorAll('[data-dir-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.dirMode === mode);
  });

  const list = S.members.filter(m => !m.name_masked && (!S.hit || S.hit.has(m.id)) && (S.hit || gen(m) <= visibleMaxGen()) && (!S.filterMemberIds || S.filterMemberIds.has(m.id))); /* تقرير 18 ديسمبر — البند 3: القائمة تحترم حد الأجيال وطي الكل مثل المخطط */

  const counterSpan = $('#dir-counter span');
  if (counterSpan) counterSpan.textContent = list.length;

  if (mode === 'tree') {
    treeEl.className = 'tree';
    treeEl.innerHTML = dispRoots().map(node).join('');
    return;
  }

  treeEl.className = 'tree dir-container';

  if (mode === 'gen') {
    const groups = new Map();
    list.forEach(m => {
      const g = gen(m);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(m);
    });

    const sortedGens = Array.from(groups.keys()).sort((a, b) => a - b);
    let html = '';
    sortedGens.forEach(g => {
      const mems = groups.get(g).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));
      const isCollapsed = S.dirCollapsedGens.has(g);
      html += `
        <div class="dir-group-section">
          <div class="dir-group-head" data-toggle-gen="${g}" tabindex="0" role="button">
            <span>${g === 1 ? T('dirGenFirst') : T('dirGenN').replace('{n}', g)}</span>
            <span class="dir-group-count">${(mems.length === 1 ? T('dirGroupCountOne') : T('dirGroupCountMany')).replace('{n}', mems.length).replace('{w}', fardW(mems.length))} ${isCollapsed ? '◀' : '▼'}</span>
          </div>
          ${!isCollapsed ? `
            <div class="dir-grid">
              ${mems.map(renderDirCard).join('')}
            </div>
          ` : ''}
        </div>
      `;
    });
    treeEl.innerHTML = html || '<p style="text-align:center;color:var(--mut);padding:20px">' + T('dirNoMatch') + '</p>';
  } else if (mode === 'alpha') {
    const groups = new Map();
    list.forEach(m => {
      const clean = normAr(m.full_name.trim());
      const char = clean.charAt(0) || 'أ';
      if (!groups.has(char)) groups.set(char, []);
      groups.get(char).push(m);
    });

    const sortedLetters = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b, 'ar'));
    let html = '';
    sortedLetters.forEach(char => {
      const mems = groups.get(char).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));
      const isCollapsed = S.dirCollapsedLetters.has(char);
      html += `
        <div class="dir-group-section">
          <div class="dir-group-head" data-toggle-letter="${char}" tabindex="0" role="button">
            <span>${T('dirLetter').replace('{c}', char)}</span>
            <span class="dir-group-count">${(mems.length === 1 ? T('dirGroupCountOne') : T('dirGroupCountMany')).replace('{n}', mems.length).replace('{w}', fardW(mems.length))} ${isCollapsed ? '◀' : '▼'}</span>
          </div>
          ${!isCollapsed ? `
            <div class="dir-grid">
              ${mems.map(renderDirCard).join('')}
            </div>
          ` : ''}
        </div>
      `;
    });
    treeEl.innerHTML = html || '<p style="text-align:center;color:var(--mut);padding:20px">' + T('dirNoMatch') + '</p>';
  }
}

function renderDirCard(m) {
  const photo = S.photos.get(m.id);
  const isDead = m.is_alive === false;
  const isMe = localStorage.getItem('almatarid_me_id') === m.id;
  const hit = S.hit?.has(m.id);
  return `
    <div class="dir-card${hit ? ' hit' : ''}${isMe ? ' me-highlight' : ''}" data-p="${esc(m.id)}" tabindex="0" role="button">
      ${photo && !livingHidden(m) ? `<img class="gimg2" src="${esc(photo)}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1.5px solid var(--gold)">` : `<div style="width:38px;height:38px;border-radius:50%;background:rgba(245,158,11,.15);color:var(--gold);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.875rem">${isFemale(m) ? '👧' : '👤'}</div>`}
      <div style="flex:1;min-width:0">
        <b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.88rem;color:var(--txt)">${esc(cardName(m))}</b>${_dirLineage.get(m.id) ? `<small class="dir-lin">${esc(_dirLineage.get(m.id))}</small>` : ''}${officeBadgeHtml(m)}
        <div style="font-size:.875rem;color:var(--mut);display:flex;gap:6px;align-items:center;margin-top:2px;flex-wrap:wrap">
          <span style="color:var(--gold)">${T('genWord')} ${gen(m)}</span>
          ${cityOf(m) && !livingHidden(m) ? `<span>· 📍 ${esc(cityOf(m))}</span>` : ''}
          ${isDead ? `<span style="color:#94a3b8">· ${ripText(m)}</span>` : `<span style="color:#10b981">· ${isFemale(m) ? 'حية' : 'حي'}</span>`}
          ${isMe ? '<span style="color:#fbbf24;font-weight:700">· أنت ⭐</span>' : ''}
        </div>
      </div>
    </div>
  `;
}

// Directory controls and clicks
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-dir-mode]');
  if (tab) {
    S.dirMode = tab.dataset.dirMode;
    render();
    return;
  }
  const genHead = e.target.closest('[data-toggle-gen]');
  if (genHead) {
    const g = parseInt(genHead.dataset.toggleGen, 10);
    if (S.dirCollapsedGens.has(g)) S.dirCollapsedGens.delete(g);
    else S.dirCollapsedGens.add(g);
    renderDirectoryList();
    return;
  }
  const letterHead = e.target.closest('[data-toggle-letter]');
  if (letterHead) {
    const char = letterHead.dataset.toggleLetter;
    if (S.dirCollapsedLetters.has(char)) S.dirCollapsedLetters.delete(char);
    else S.dirCollapsedLetters.add(char);
    renderDirectoryList();
    return;
  }
});

const mMemberDir = $('#m-member-directory');
if (mMemberDir) {
  mMemberDir.onclick = menuClose(() => {
    S.view = 'list';
    S.dirMode = 'gen';
    render();
    syncBbView?.();
    $('#tree').scrollIntoView({ behavior: 'smooth' });
    toast('📖 تم فتح دليل الأعضاء الكامل');
  });
}

/* ============================================================
   71) أشجار منفصلة وإظهار/إخفاء الفروع
   ============================================================ */
S.hiddenBranches = S.hiddenBranches || new Set();

/* fix36 (طلب المالك): الفروع أبناء المؤسس فقط. كان تعيين مسؤول فرع يظهر فرعاً باسم المسؤول، وهو داخل فرع آخر أصلاً */
function getMajorBranches() {
  const list = [];
  const seenRoots = new Set();
  if (S.roots && S.roots.length > 0) {
    S.roots.forEach(r => {
      const kids = S.kids.get(r.id) || [];
      kids.forEach(k => {
        if (!seenRoots.has(k.id)) {
          seenRoots.add(k.id);
          list.push({
            id: k.id,
            name: `فرع ${k.full_name}`,
            root: k
          });
        }
      });
    });
  }
  return list;
}

/* fix48 (فكرة المالك): تفرّع الفروع — إذا بقي في المستوى فرع واحد ظاهر وله أبناء، ثبت في الشريط وخرجت منه فروع أبنائه، وهكذا جيلاً بعد جيل.
   عرضٌ على هذا الجهاز فقط: لا يُحفظ ولا يُرسل شيء. path = الفروع الثابتة، وall = مستويات الشريط من أبناء المؤسس فنازلاً. */
const branchKids = m => (S.kids.get(m.id) || []).flatMap(c => c.name_masked ? branchKids(c) : [c]); /* كما تعرضهم الشجرة */
function branchLevels() {
  const path = [], all = [getMajorBranches().map(b => b.root)];
  while (path.length < 40) {
    const vis = all[all.length - 1].filter(k => !S.hiddenBranches.has(k.id)), kids = vis.length === 1 ? branchKids(vis[0]) : [];
    if (!kids.length) break;
    path.push(vis[0]); all.push(kids);
  }
  return { path, all };
}
/* إلى أي مستوى يرجع الضغط على فرع ثابت: أقرب مستوى عنده أو فوقه فيه إخوة مخفيون، و-1 إن لم يوجد */
const branchBackLevel = ({ all }, i) => { while (i >= 0 && !all[i].some(k => S.hiddenBranches.has(k.id))) i--; return i; };
const BRANCH_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>'; /* رسم لا رمز: ↩ يظهر على الآيفون مربعاً أزرق */
const branchLabel = m => gen(m) <= 2 ? `فرع ${m.full_name}` : cardName(m);

/* الشريط وفتح البطاقات معاً — fix49 (ملاحظة المالك): الأبناء تحت الفرع الثابت مباشرة. كان كل ابن مفتوح يأخذ عرض أبنائه فيتباعدون
   ويفرغ ما تحت الأب؛ فيُطوى ما تحتهم عند كل تفرّع، ويعود الفتح كما كان متى انتهى التفرّع (ما لم يغيّره صاحبه بـ«فتح الكل» أو الأجيال) */
function syncBranches() {
  const before = S._branchDepth || 0; updateBranchVisibilityBar();
  const { path } = branchLevels(), last = path[path.length - 1], keep = S._branchOpen;
  if (last && !before) S._branchOpen = { was: new Set(S.open), ref: S.open };
  if (last && last.id !== S._branchLast) getSubtree(last.id).forEach(m => S.open.delete(m.id));
  if (!last && before && keep && keep.ref === S.open) S.open = keep.was;
  S._branchLast = last ? last.id : '';
  path.forEach(p => S.open.add(p.id));
  return { path, last, before };
}
/* بعد كل ضغطة: إن ثبت فرع جديد صارت بطاقته وسط العرض وأبناؤه تحتها */
function applyBranches(msg) {
  const { path, last, before } = syncBranches();
  render(true);
  if (path.length !== before) $('#branch-visibility-bar').scrollLeft = $('#branch-chips-list').scrollLeft = 0;
  if (last) focusBranch(last.id);
  const text = last && path.length > before ? `🌿 بقي «${branchLabel(last)}» وحده، وظهرت فروع أبنائه` : msg;
  if (text) toast(text);
}
function focusBranch(id) {
  if (S.view !== 'graph') { document.querySelector(`#tree [data-p="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' }); return; }
  const p = S._pos?.get(id), vp = $('#vp'), st = $('#stage'); if (!p || !S._X) return;
  const w = vp.clientWidth, h = vp.clientHeight, sw = st.offsetWidth * V.k, top = 12 + 40 * V.k;
  V.x = w / 2 - (S._X(p.x) + W / 2) * V.k; if (sw <= w) V.x = Math.min(w - sw, Math.max(0, V.x));
  V.y = Math.min(Math.max(top, (h - st.offsetHeight * V.k) / 2), Math.max(top - p.y * V.k, h - 24 - (p.y + 2 * H + GY) * V.k)); setT();
}

/* fix50 (طلب المالك): إخفاء شريط الفروع — مفتاح الميزات للعائلة كلها، وزر الإدارة أو 🙈 على الشريط لهذا الجهاز وحده.
   وعند الإخفاء تعود الفروع المخفية ظاهرة، فلا يبقى فرع غائب بلا زر يعيده */
function branchBarOn() { return featOn('branch-bar') && !prefHidden('alm_branchbar'); }
function syncBranchBar() {
  const was = S._branchBarOn, on = S._branchBarOn = branchBarOn();
  if (was && !on && S.hiddenBranches.size) { S.hiddenBranches.clear(); applyBranches(); } else updateBranchVisibilityBar();
}
function toggleBranchBar() {
  const hide = !prefHidden('alm_branchbar');
  setPrefHidden('alm_branchbar', hide); syncToggles(); syncBranchBar();
  const back = $('#branch-vis-show'), onTree = S.view === 'graph' && back && back.getClientRects().length > 0;
  toast(!hide ? '👁️ ظهر شريط الفروع' : onTree ? 'أُخفي شريط الفروع على جهازك. لإرجاعه اضغط «👁️ الفروع» فوق الشجرة' : 'أُخفي شريط الفروع على جهازك. لإرجاعه: الأقسام ← الإدارة ← إظهار شريط الفروع');
}
function updateBranchVisibilityBar() {
  const bar = $('#branch-visibility-bar'), pathBox = $('#branch-path');
  const chipsList = $('#branch-chips-list');
  if (!bar || !chipsList || !pathBox) return;

  const branches = getMajorBranches();
  if (!branches.length) {
    bar.style.display = 'none'; const b0 = $('#branch-vis-show'); if (b0) b0.hidden = true;
    return;
  }

  bar.style.display = branchBarOn() ? 'flex' : 'none';
  bar.classList.toggle('own', canEdit());
  const back = $('#branch-vis-show'); if (back) back.hidden = !(canEdit() && featOn('branch-bar') && prefHidden('alm_branchbar')); /* fix51: يرجع الشريط بضغطة من مكانه */
  const lv = branchLevels(), { path, all } = lv, last = all[all.length - 1];
  const inBar = new Set(all.flat().map(k => k.id)); /* لا يبقى مخفياً من لا زر له في الشريط */
  S.hiddenBranches.forEach(id => { if (!inBar.has(id)) S.hiddenBranches.delete(id); });
  const allBtn = $('#branch-vis-all'); if (allBtn) allBtn.classList.toggle('can-hide', !S.hiddenBranches.size);
  S._branchDepth = path.length; bar.classList.toggle('deep', path.length > 0);
  const act = document.activeElement, d = bar.contains(act) ? act.dataset : null, refocus = d && (d.branchToggle || d.branchOnly || d.branchUp);
  pathBox.hidden = !path.length; /* fix49: الثابت في سطر، وفروع أبنائه تحته في سطر */
  pathBox.innerHTML = path.map((p, i) => `
      <button type="button" class="branch-stay" data-branch-up="${esc(p.id)}" ${branchBackLevel(lv, i) < 0 ? 'disabled' : `title="انقر للرجوع وإظهار إخوته"`}>${branchBackLevel(lv, i) < 0 ? '' : BRANCH_BACK}${esc(branchLabel(p))}</button>`).join('<span class="branch-sep" aria-hidden="true">‹</span>');
  pathBox.scrollLeft = isEn() ? 1e6 : -1e6; /* آخر ثابت ظاهر دائماً */
  chipsList.innerHTML = last.map(k => {
    const isHidden = S.hiddenBranches.has(k.id), chip = `
      <button type="button" class="branch-chip ${isHidden ? 'hidden-branch' : 'active'}" data-branch-toggle="${esc(k.id)}" title="${isHidden ? 'انقر لإظهار هذا الفرع' : 'انقر لإخفاء هذا الفرع'}">
        <span>${isHidden ? '👁️‍🗨️' : '👁️'}</span>
        <span>${esc(branchLabel(k))}</span>
      </button>`;
    return last.length > 3 && !isHidden ? `<span class="branch-duo">${chip}<button type="button" class="branch-only" data-branch-only="${esc(k.id)}" title="${esc(isEn() ? 'Show only this branch' : `إظهار ${branchLabel(k)} وحده وإخفاء إخوته`)}">${isEn() ? 'Only' : 'وحده'}</button></span>` : chip;
  }).join('');
  if (refocus) { const q = CSS.escape(refocus); (bar.querySelector(`[data-branch-toggle="${q}"],[data-branch-up="${q}"]:not(:disabled)`) || chipsList.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
}

function toggleBranch(branchId) {
  const show = S.hiddenBranches.delete(branchId);
  if (!show) S.hiddenBranches.add(branchId);
  applyBranches(show ? 'تم إظهار الفرع' : 'تم إخفاء الفرع من الشجرة');
}

function isolateBranch(branchId) {
  const { all } = branchLevels(), i = Math.max(0, all.findIndex(L => L.some(k => k.id === branchId))), target = S.byId.get(branchId);
  all.slice(i).flat().forEach(k => S.hiddenBranches.delete(k.id));
  all[i].forEach(k => { if (k.id !== branchId) S.hiddenBranches.add(k.id); });
  applyBranches(`🌿 تم عزل وعرض «${target ? branchLabel(target) : ''}» فقط`);
}

/* الضغط على فرع ثابت: يرجع إلى مستواه ويُظهر إخوته */
function branchUp(branchId) {
  const lv = branchLevels(), i = branchBackLevel(lv, lv.path.findIndex(p => p.id === branchId));
  if (i < 0) return;
  lv.all.slice(i).flat().forEach(k => S.hiddenBranches.delete(k.id));
  applyBranches('رجعت إلى الفروع السابقة');
}

function showAllBranches() {
  S.hiddenBranches.clear();
  applyBranches('تم إظهار جميع فروع الشجرة');
}
function hideAllBranches() {
  S.hiddenBranches = new Set(getMajorBranches().map(b => b.id));
  applyBranches('تم إخفاء جميع فروع الشجرة');
}

function openBranchTreesModal() {
  const branches = getMajorBranches();

  const countBranch = (rootId) => {
    let count = 0;
    const q = [rootId];
    while (q.length) {
      const cur = q.shift();
      count++;
      const ks = S.kids.get(cur) || [];
      ks.forEach(k => q.push(k.id));
    }
    return count;
  };

  const html = `
    <div style="max-width:560px">
      <div class="fstats-head">
        <h2>🌿 أشجار الفروع: إظهار وإخفاء</h2>
        <p class="sub">فصل فروع العائلة للتركيز على فرع مستقل أو إخفاء الفروع الأخرى من الشجرة</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 8px 0">
        <span style="font-size:.875rem;color:var(--gold);font-weight:700">فروع العائلة الكبرى (${branches.length} فروع):</span>
        <div style="display:flex;gap:6px">
          <button type="button" id="bmodal-toggle-all" class="fstats-btn" style="padding:4px 10px;font-size:.875rem">${S.hiddenBranches.size ? 'إظهار الكل' : 'إخفاء الكل'}</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;padding-left:4px">
        ${branches.map(b => {
          const isHidden = S.hiddenBranches.has(b.id);
          const totalInBranch = countBranch(b.id);
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,.85);border:1.5px solid ${isHidden ? 'var(--line)' : 'var(--gold)'};border-radius:10px;padding:10px 14px;gap:10px">
              <div>
                <b style="font-size:.95rem;color:${isHidden ? 'var(--mut)' : '#f8fafc'}">${esc(b.name)}</b>
                <div style="font-size:.875rem;color:var(--mut);margin-top:2px">
                  رأس الفرع: ${esc(b.root.full_name)} · 👥 ${totalInBranch} ${fardW(totalInBranch)}
                </div>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <button type="button" class="fstats-btn" data-isolate-branch="${esc(b.id)}" style="padding:4px 10px;font-size:.875rem;background:rgba(245,158,11,.15);border-color:var(--gold);color:var(--gold)">
                  عزل هذا الفرع فقط
                </button>
                <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:.875rem;color:${isHidden ? '#ef4444' : '#10b981'};font-weight:700">
                  <input type="checkbox" data-modal-branch-toggle="${esc(b.id)}" ${isHidden ? '' : 'checked'}>
                  <span>${isHidden ? 'مخفي' : 'ظاهر'}</span>
                </label>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  showInfo(html);

  const bToggleAll = $('#bmodal-toggle-all'); /* fix64 (طلب المالك): إظهار الكل وإخفاء الكل زر واحد */
  if (bToggleAll) bToggleAll.onclick = () => { if (S.hiddenBranches.size) showAllBranches(); else hideAllBranches(); openBranchTreesModal(); };
  document.querySelectorAll('[data-modal-branch-toggle]').forEach(ch => {
    ch.onchange = () => { toggleBranch(ch.dataset.modalBranchToggle); openBranchTreesModal(); };
  });
  document.querySelectorAll('[data-isolate-branch]').forEach(btn => {
    btn.onclick = () => { isolateBranch(btn.dataset.isolateBranch); $('#profile').close(); };
  });
}

document.addEventListener('click', e => {
  const chip = e.target.closest('[data-branch-toggle],[data-branch-only],[data-branch-up]');
  if (chip) {
    const d = chip.dataset;
    if (d.branchOnly) isolateBranch(d.branchOnly); else if (d.branchUp) branchUp(d.branchUp); else toggleBranch(d.branchToggle);
    return;
  }
});

const bvShow = $('#branch-vis-show'); if (bvShow) bvShow.onclick = () => toggleBranchBar();
/* fix79 (بلاغ المالك من الجوال): الزر تبديل فعلي على كل المقاسات والأدوار — لا فرع مخفياً فيصير «إخفاء الكل» ويخفي الفروع، وإلا «إظهار الكل» يُظهرها */
const branchVisAll = $('#branch-vis-all');
if (branchVisAll) branchVisAll.onclick = () => branchVisAll.classList.contains('can-hide') ? hideAllBranches() : showAllBranches();

const mBranchTrees = $('#m-branch-trees');
if (mBranchTrees) mBranchTrees.onclick = menuClose(() => openBranchTreesModal());

/* ============================================================
   72) إعادة ترتيب عرض الشجرة بالسحب والإفلات (للمصرح لهم فقط)
   ============================================================ */

const mReorderTree = $('#m-reorder-tree');
if (mReorderTree) {
  mReorderTree.onclick = menuClose(() => openSiblingReorderModal());
}

/* ============================================================
   73) واجهة ثنائية اللغة (AR / EN)
   ============================================================ */
/* ============================================================
   73) واجهة ثنائية اللغة (AR / EN) — الجولة 10: القاموس الكامل
   ============================================================ */
I18N = {
  ar: {
    title: 'أسرة آل مطارد',
    sub: 'بنو عمرو · النماص',
    tagline: 'AL MATARID · توثيق الأنساب والتراث وصلة الأرحام',
    docTitle: 'أسرة آل مطارد - بنو عمرو',
    searchPlaceholder: 'ابحث بالاسم أو الكنية',
    btnOpen: 'فتح الكل',
    btnClose: 'طي الكل',
    vGraph: 'مخطط',
    vList: 'قائمة',
    toList: 'التبديل إلى القائمة',
    toGraph: 'التبديل إلى المخطط',
    fitScreen: 'توسيط المؤسس', /* fix09: كان «ملاءمة الشاشة» — الشجرة الكبيرة لا تتسع فعلاً (حد التصغير 0.45) */
    thisIsMe: 'هذا أنا',
    login: 'دخول',
    logout: 'خروج',
    confirmLogout: 'تسجيل الخروج؟',
    langToggle: 'English 🌐',
    emptyMsg: 'لا توجد نتائج لهذا البحث.',
    dirGen: '🔢 حسب الجيل',
    dirAlpha: '🔤 حسب الأبجدية (أ-ي)',
    dirTree: '🌳 عرض الشجرة الهرمي',
    branchTrees: '🌿 فروع الشجرة:',
    showAll: 'إظهار الكل',
    statTotal: 'الإجمالي',
    statMale: 'الذكور',
    statFemale: 'الإناث',
    statAlive: 'الأحياء',
    statDead: 'المتوفون',
    statGens: 'الأجيال',
    chipsTitle: 'اضغط لفتح إحصائيات العائلة الشاملة',
    treeLocked: 'الشجرة محمية برمز العائلة',
    connFail: 'تعذر الاتصال بالخادم',
    genstep: 'الأجيال: 1 إلى {n}',
    evLeft: '⏳ متبقي {d} يوم و {t}',
    evDetails: '📍 تفاصيل الدعوة والموقع',
    evDetailsShort: 'تفاصيل',
    evTypeDefault: 'مناسبة',
    evPrev: 'السابقة',
    evNext: 'التالية',
    menuSummary: 'الأقسام',
    btnFeatures: 'الأقسام',
    tglSec: 'إظهار / إخفاء العناصر',
    dirMember: 'عضو',
    dirMembers: 'عضو',
    dirGenFirst: '👑 الجيل الأول (الآباء المؤسسون)',
    dirGenN: '🌿 الجيل {n}',
    dirLetter: 'حرف ({c})',
    dirGroupCountOne: '{n} فرد',
    dirGroupCountMany: '{n} {w}',
    dirNoMatch: 'لا توجد نتائج مطابقة',
    bbTree: 'الشجرة',
    bbSearch: 'بحث',
    bbEvents: 'المناسبات',
    bbNews: 'الأخبار',
    resultsOne: 'نتيجة واحدة',
    resultsMany: '{n} نتيجة',
    noResults: 'لا نتائج',
    noMembers: 'لا يوجد أفراد بعد.',
    addRoot: '➕ إضافة أول فرد',
    genWord: 'الجيل',
    branchWord: 'فرع',
    keepM: 'حفظه الله',
    keepF: 'حفظها الله',
    showWord: 'عرض',
    collapseWord: 'طي',
    ripM: 'رحمه الله',
    ripF: 'رحمها الله',
    aliveM: 'حي يرزق',
    aliveF: 'حية ترزق',
    advBranch: 'الفرع:',
    advCity: 'المدينة:',
    advGen: 'الجيل:',
    advAlive: 'الأحياء فقط',
    advDead: 'المتوفون رحمهم الله',
    advActive: '⚙️ تصفية نشطة:',
    advClear: '✕ مسح التصفية',
    ftTitle: 'الأقسام',
    ftSecAdmin: '🛠️ الإدارة',
    ftSecSettings: '⚙️ إعدادات وملف العضو',
    ftMenuOnly: 'إدارة',
    ftAllSecs: 'العودة إلى كل الأقسام',
    ftExtra: 'ميزات إضافية',
    ftSearchPh: '🔍 ابحث عن ميزة…',
    ftNoVisible: 'لا ميزات ظاهرة بعد.',
    ftVisible: '👁️ ظاهرة',
    ftHidden: '🚫 مخفية',
    ftPin: '☆ تثبيت',
    ftPinned: '📌 مثبّتة',
    ftKindSetting: 'إعداد',
    ftKindProfile: 'في الملف',
    ftVisOn: 'ظاهرة — اضغط للإخفاء',
    ftVisOff: 'مخفية — اضغط للإظهار',
    ftPinOn: 'مثبّتة في الشريط — اضغط للإلغاء',
    ftPinOff: 'تثبيت في الشريط',
    ftInHeader: '📌 في الترويسة',
    ftInHeaderTitle: 'زرها موجود أصلاً في الترويسة',
    featTgOn: 'مُبرز بالصفحة — اضغط للإخفاء',
    featTgOff: 'إبراز بالصفحة',
    pinAdded: 'ثُبّتت في الشريط: ',
    pinRemoved: 'أُلغي تثبيتها من الشريط',
    honorTitle: '🏅 لوحة الشرف',
    honorEmpty: 'لا توجد شارات بعد. تُضاف الشارة من نموذج تعديل الفرد.',
    gateTitle: 'أدخل الرمز',
    gateHint: 'رمز العائلة يفتح الشجرة. رمز المحرر أو المالك يفتح التعديل.',
    gateCodePh: 'الرمز',
    gateSubmit: 'دخول',
    cancelBtn: 'إلغاء',
    saveBtn: 'حفظ',
    closeBtn: 'إغلاق',
    addSelected: '➕ إضافة المحددين',
    pickSearchPh: '🔍 ابحث بالاسم…',
    okBtn: 'موافق',
    demoBanner: 'نسخة تجريبية ببيانات وهمية لتجربة التصميم فقط',
    offlineBanner: '📶 دون اتصال — تُعرض آخر نسخة محفوظة (قد لا تكون الأحدث)',
    evGregDate: 'الميلادي',
    evHijriDate: 'الهجري',
    evPlace: 'المكان',
    evMapLink: 'الخريطة',
    toastFeatHidden: 'هذه الميزة مخفية — أظهرها أولاً من جدول الميزات',
    toastPinFirst: 'أظهر الميزة أولاً لتثبيتها',
    toastStripFull: 'الشريط يتسع لست بطاقات فقط — ألغِ تثبيت بطاقة أولاً',
    toastPinHeader: 'هذه الميزة زرها في الترويسة أصلاً — لا تُثبَّت في الشريط',
    toastLangEn: '🌐 Language switched to English',
    toastLangAr: '🌐 تم تغيير اللغة إلى العربية',
    roleOwner: 'مالك',
    roleEditor: 'محرر',
    roleBranch: 'مسؤول فرع',
    roleFamily: 'فرد عائلة',
    roleReader: 'قارئ فرع',
    roleVisitor: 'زائر',
    womenLogout: '🔒 إغلاق الجلسة',
    womenLogoutDone: 'تم إغلاق جلسة بوابة النساء',
    stTitle: '📊 إحصائيات أسرة آل مطارد الشاملة',
    stSub: 'تحليل إحصائي مرئي لبيانات الأسرة وشجرة النسب',
    stTotal: 'إجمالي الأسرة',
    stGens: '{n} أجيال موثقة',
    stAlive: 'الأحياء (حفظهم الله)',
    stAlivePct: '{n}% من إجمالي الأسرة',
    stMale: 'الذكور',
    stMalePct: '{n}% من الأسرة',
    stFemale: 'الإناث',
    stFemalePct: '{n}% من الأسرة',
    stStatus: 'الحالة والتوزيع',
    stAliveDead: '{a} حي · {d} متوفى',
    stAliveLine: '🟢 الأحياء: ',
    stDeadLine: '⚪ المتوفون (رحمهم الله): ',
    stGenSeq: 'تتابع الذرية عبر الأجيال',
    stGensShort: '{n} أجيال',
    stNames: 'الأسماء الأكثر شيوعاً بالأسرة',
    stNamesHint: 'اضغط على أي اسم للبحث في المشجر',
    stBranches: 'أحجام الفروع الرئيسية',
    stBranchesN: '{n} فروع',
    stAvgKids: 'متوسط الأبناء لكل أسرة',
    stFathers: '{n} رب أسرة موثق',
    stWives: 'الزوجات الموثقات',
    stWivesLine: '{a} من الأسرة · {b} مصاهرة',
    stBadges: 'أصحاب الإنجازات والشارات',
    stBadgesN: '{n} شارة موثقة',
    rsvpTitle: '📋 تأكيد الحضور (RSVP)',
    rsvpShare: '💬 إرسال بطاقة الدعوة للواتساب',
    rsvpYes: '✅ مؤكد',
    rsvpMaybe: '⏳ ربما',
    rsvpNo: '❌ معتذر',
    rsvpExpected: '👥 إجمالي الحضور المتوقع:',
    rsvpFormHint: 'سجّل تأكيد حضورك للاجتماع:',
    rsvpNameL: 'الاسم:',
    rsvpNamePh: 'ابحث أو اكتب اسمك',
    rsvpStatusL: 'حالة الحضور:',
    rsvpStYes: 'سأحضر بإذن الله ✅',
    rsvpStMaybe: 'حضور محتمل ⏳',
    rsvpStNo: 'أعتذر لظرف ❌',
    rsvpGuestsL: 'عدد المرافقين (من الأسرة/الأبناء):',
    rsvpNoteL: 'ملاحظة أو تبريكات:',
    rsvpNotePh: 'مثلاً: سنحضر بعد صلاة المغرب',
    rsvpSave: '✓ حفظ تأكيد الحضور',
    rsvpList: 'قائمة المسجلين',
    rsvpPresent: 'حاضر ✅',
    rsvpMaybeP: 'محتمل ⏳',
    rsvpAbsent: 'معتذر ❌',
    rsvpGuests: '(+{n} مرافقين)',
    rsvpEmpty: 'كن أول من يؤكد حضوره!',
    rsvpClosed: '🔒 انتهى تأكيد الحضور لهذه المناسبة — لا يمكن تأكيد حضور جديد أو تعديل تأكيد سابق.',
    rsvpNoteOwner: '👑 أنت المالك — يمكنك التأكيد والتعديل رغم انتهاء المهلة.',
    rsvpNoteEditor: '✏️ أنت المحرر — يمكنك التأكيد والتعديل رغم انتهاء المهلة.',
    rsvpNoteBranch: '🌿 أنت مسؤول فرع — يمكنك التأكيد والتعديل لأعضاء فرعك فقط.',
    rsvpRefused: '🔒 انتهى تأكيد الحضور لهذه المناسبة.',
    rsvpSaved: 'تم حفظ تأكيد الحضور بنجاح!',
    invTitle: '💌 دعوات الاجتماعات وتأكيد الحضور',
    invEmpty: 'لا توجد اجتماعات أو مناسبات معلنة حالياً في شجرة العائلة.',
    invTitle2: '💌 بطاقات الدعوة وتأكيد حضور الاجتماعات',
    invSub: 'دعوات اجتماعات ولقاءات الأسرة مع متابعة الحضور والاعتذار ومشاركة الدعوة عبر واتساب',
    invChoose: 'اختر الاجتماع:',
    invHead: 'دعوة عامة لأبناء وأسر آل مطارد - بنو عمرو',
    invDate: '📅 الموعد:',
    invGreg: '🗓️ الموافق:',
    invPlace: '📍 المقر:',
    invMap: '🗺️ الخريطة:',
    invOpenMap: 'فتح موقع اللقاء على Google Maps',
    permTitle: '📋 صلاحيات مسؤول الفرع',
    permSub: 'ما يجوز لمسؤول الفرع فعله وما لا يجوز — حسب الفحوصات الفعلية في الكود وقاعدة البيانات. الصلاحيات ثابتة لكل مسؤولي الفروع حسب الدور في النظام، ولا تُمنح أو تُسحب لكل فرد على حدة؛ التحديد هنا للنسخ والمراجعة والطباعة.',
    permChoose: 'اختر الفرع:',
    permColYes: '✅ يجوز',
    permColNo: '⛔ لا يجوز',
    permFixed: 'ثابتة في النظام',
    permSelectAll: 'تحديد الكل',
    permClearSel: 'إلغاء التحديد',
    permCopySel: '📋 نسخ المحدد',
    permCopied: 'تم النسخ',
    permPrint: '🖨️ طباعة القائمة',
    permYourBranch: 'فرعك',
    permScope: 'النطاق: فرعه فقط',
    permAllBranches: 'كل الفروع',
    permEmpty: 'لا توجد فروع مسجلة بعد.',
    councilTabDecrees: '📜 سجل القرارات والتعاميم',
    councilTabMembers: '👥 أعضاء وهيئة المجلس واللجان',
    councilTabSec: '🗝️ الأمناء',
    councilTabCommittees: '🧩 لجان الأسرة',
    councilCur: 'الحاليون',
    councilFormer: 'السابقون',
    councilEndMem: 'إنهاء العضوية',
    councilEndMemConfirm: 'إنهاء عضوية «{n}»؟ سيبقى في قائمة السابقين مع دورته وتواريخه.',
    councilRejoin: 'إعادة للعضوية',
    councilTerm: 'الدورة/الفترة',
    councilStartDate: 'تاريخ بداية العضوية',
    councilEndDate: 'تاريخ نهاية العضوية',
    councilAppointSec: 'تعيين أمين',
    councilChangeSec: 'تغيير الأمين',
    councilAppointOffice: 'تعيين الحامل',
    councilChangeOffice: 'تغيير الحامل',
    councilHolder: 'الحامل (من أفراد الشجرة)',
    councilVacant: 'شاغر — لم يُعيَّن بعد',
    councilSecNote: 'فترات المناصب بحسب تواريخ اجتماعات الأسرة السنوية.',
    councilPeriodBasis: 'الفترات بحسب تواريخ اجتماعات الأسرة السنوية',
    councilFormerEmpty: 'لا يوجد أعضاء سابقون بعد.',
    councilCurrentEmpty: 'لم يُشكَّل المجلس بعد — يضيف المالك أو المحرر أعضاءه من أفراد الشجرة.',
    rulesTitle: '⚖️ ميثاق وقواعد العائلة',
    rulesIntro: 'قواعد مقترحة لتنظيم مجالس وشؤون أسرة آل مطارد.',
    rulesBanner: '«ميثاق الشرف والتكاتف الأسري لآل مطارد»',
    rulesBannerSub: 'مسودة مقترحة للمناقشة والاعتماد من مجلس العائلة — ليست وثيقة معتمدة بعد.',
    biosTitle: '🏅 تراجم أعلام ورجالات آل مطارد',
    biosIntro: 'سير كبار الأجداد وأعيان الأسرة عبر الأجيال',
    biosAdd: '➕ إضافة ترجمة عَلَم',
    biosEmpty: 'لا توجد تراجم بعد — أضف أول ترجمة عبر الزر أعلاه.',
    biosHome: '📍 موطن الاستقرار:',
    biosAch: '• المآثر والخصال:',
    biosDesc: '• الامتداد والذرية:',
    biosLegacy: '• الأثر الباقي:',
    biosProfile: '👤 ملف العَلَم',
    shareWa: '📲 مشاركة بالواتساب',
    copyText: '📋 نسخ النص',
    toastCopied: '✅ تم نسخ المحتوى بنجاح!',
    toastBioAdded: '✅ تمت إضافة ترجمة العَلَم بنجاح!',
    toastVisOwnerOnly: 'الإظهار والإخفاء للمالك فقط',
    toastPinOwnerOnly: 'التثبيت للمالك فقط',
    toastShown: 'أُظهرت الميزة: ',
    toastHidden: 'أُخفيت الميزة: ',
    bioFMember: 'العَلَم (من أفراد الشجرة)',
    bioFMemberPick: '— اختر من الشجرة —',
    bioFName: 'الاسم (إن لم يكن في الشجرة)',
    bioFTitle: 'اللقب أو الصفة (مثال: وجيه الفرع / قاضي الناحية)',
    bioFTitleDef: 'عَلَم من أعلام الأسرة',
    bioFEra: 'الحقبة التاريخية',
    bioFEraDef: 'العصر الحديث',
    bioFLocation: 'موطن الاستقرار',
    bioFAch: 'أبرز المآثر والخصال',
    bioFDesc: 'الامتداد والذرية',
    bioFLegacy: 'الأثر الباقي',
    bioErrNoName: 'اختر العَلَم من الشجرة أو اكتب اسمه',
  },
  en: {
    title: 'Al Matarid Family',
    sub: 'Banu Amr · Al Namas',
    tagline: 'AL MATARID · Lineage, heritage & kinship',
    docTitle: 'Al Matarid Family - Banu Amr',
    searchPlaceholder: 'Search by name or nickname...',
    btnOpen: 'Expand All',
    btnClose: 'Collapse All',
    vGraph: 'Tree View',
    vList: 'List View',
    toList: 'Switch to list view',
    toGraph: 'Switch to tree view',
    fitScreen: 'Center Founder',
    thisIsMe: 'This Is Me',
    login: 'Log in',
    logout: 'Log out',
    confirmLogout: 'Log out?',
    langToggle: 'عربي 🌐',
    emptyMsg: 'No results found for this search.',
    dirGen: '🔢 By Generation',
    dirAlpha: '🔤 Alphabetical (A-Z)',
    dirTree: '🌳 Hierarchical Tree',
    branchTrees: '🌿 Family Branches:',
    showAll: 'Show All',
    statTotal: 'Total',
    statMale: 'Males',
    statFemale: 'Females',
    statAlive: 'Living',
    statDead: 'Deceased',
    statGens: 'Generations',
    chipsTitle: 'Tap to open the full family statistics',
    treeLocked: 'The tree is protected by the family code',
    connFail: 'Could not reach the server',
    genstep: 'Generations: 1 to {n}',
    evLeft: '⏳ Days left: {d} · {t}',
    evDetails: '📍 Invitation details & location',
    evDetailsShort: 'Details',
    evTypeDefault: 'Event',
    evPrev: 'Previous',
    evNext: 'Next',
    menuSummary: 'Sections',
    btnFeatures: 'Sections',
    tglSec: 'Show / Hide Items',
    dirMember: 'member',
    dirMembers: 'members',
    dirGenFirst: '👑 First Generation (Founding Fathers)',
    dirGenN: '🌿 Generation {n}',
    dirLetter: 'Letter ({c})',
    dirGroupCountOne: '{n} member',
    dirGroupCountMany: '{n} members',
    dirNoMatch: 'No matching results',
    bbTree: 'Tree',
    bbSearch: 'Search',
    bbEvents: 'Events',
    bbNews: 'News',
    resultsOne: '1 result',
    resultsMany: '{n} results',
    noResults: 'No results',
    noMembers: 'No members yet.',
    addRoot: '➕ Add the first member',
    genWord: 'Gen',
    branchWord: 'branch',
    keepM: 'May Allah protect him',
    keepF: 'May Allah protect her',
    showWord: 'Show',
    collapseWord: 'Collapse',
    ripM: 'May Allah have mercy on him',
    ripF: 'May Allah have mercy on her',
    aliveM: 'Alive',
    aliveF: 'Alive',
    advBranch: 'Branch:',
    advCity: 'City:',
    advGen: 'Generation:',
    advAlive: 'Living only',
    advDead: 'Deceased only',
    advActive: '⚙️ Active filter:',
    advClear: '✕ Clear filters',
    ftTitle: 'Sections',
    ftSecAdmin: '🛠️ Admin',
    ftSecSettings: '⚙️ Settings & Member Profile',
    ftMenuOnly: 'Admin',
    ftAllSecs: 'Back to all sections',
    ftExtra: 'Extra features',
    ftSearchPh: '🔍 Search for a feature…',
    ftNoVisible: 'No features shown yet.',
    ftVisible: '👁️ Visible',
    ftHidden: '🚫 Hidden',
    ftPin: '☆ Pin',
    ftPinned: '📌 Pinned',
    ftKindSetting: 'Setting',
    ftKindProfile: 'In profile',
    ftVisOn: 'Visible — click to hide',
    ftVisOff: 'Hidden — click to show',
    ftPinOn: 'Pinned in the strip — click to unpin',
    ftPinOff: 'Pin to the strip',
    ftInHeader: '📌 In header',
    ftInHeaderTitle: 'Its button is already in the header',
    featTgOn: 'Featured on the page — click to hide',
    featTgOff: 'Feature on the page',
    pinAdded: 'Pinned to the strip: ',
    pinRemoved: 'Unpinned from the strip',
    honorTitle: '🏅 Honor Board',
    honorEmpty: 'No badges yet. Badges are added from the member edit form.',
    gateTitle: 'Enter the code',
    gateHint: 'The family code opens the tree. The editor or owner code opens editing.',
    gateCodePh: 'Code',
    gateSubmit: 'Log in',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
    closeBtn: 'Close',
    addSelected: '➕ Add selected',
    pickSearchPh: '🔍 Search by name…',
    okBtn: 'OK',
    demoBanner: 'Demo version with fake data for design testing only',
    offlineBanner: '📶 Offline — showing the last saved copy (may not be the latest)',
    evGregDate: 'Gregorian',
    evHijriDate: 'Hijri',
    evPlace: 'Place',
    evMapLink: 'Map',
    toastFeatHidden: 'This feature is hidden — show it first from the features table',
    toastPinFirst: 'Show the feature first to pin it',
    toastStripFull: 'The strip fits only six cards — unpin a card first',
    toastPinHeader: 'This feature already has its button in the header — it is not pinned to the strip',
    toastLangEn: '🌐 Language switched to English',
    toastLangAr: '🌐 تم تغيير اللغة إلى العربية',
    roleOwner: 'Owner',
    roleEditor: 'Editor',
    roleBranch: 'Branch Manager',
    roleFamily: 'Family Member',
    roleReader: 'Branch Reader',
    roleVisitor: 'Visitor',
    womenLogout: '🔒 Close Session',
    womenLogoutDone: 'Women’s portal session closed',
    stTitle: '📊 Al Matarid Family Full Statistics',
    stSub: 'Visual statistical analysis of family data and lineage',
    stTotal: 'Total Family',
    stGens: '{n} documented generations',
    stAlive: 'Living (may Allah protect them)',
    stAlivePct: '{n}% of the whole family',
    stMale: 'Males',
    stMalePct: '{n}% of the family',
    stFemale: 'Females',
    stFemalePct: '{n}% of the family',
    stStatus: 'Status & Distribution',
    stAliveDead: '{a} alive · {d} deceased',
    stAliveLine: '🟢 Living: ',
    stDeadLine: '⚪ Deceased (may Allah have mercy on them): ',
    stGenSeq: 'Descendants Across Generations',
    stGensShort: '{n} generations',
    stNames: 'Most Common Names in the Family',
    stNamesHint: 'Tap any name to search the tree',
    stBranches: 'Main Branch Sizes',
    stBranchesN: '{n} branches',
    stAvgKids: 'Average Children per Family',
    stFathers: '{n} documented heads of family',
    stWives: 'Documented Wives',
    stWivesLine: '{a} from the family · {b} by marriage',
    stBadges: 'Holders of Achievements & Badges',
    stBadgesN: '{n} documented badges',
    rsvpTitle: '📋 Attendance Confirmation (RSVP)',
    rsvpShare: '💬 Send the invite card via WhatsApp',
    rsvpYes: '✅ Confirmed',
    rsvpMaybe: '⏳ Maybe',
    rsvpNo: '❌ Declined',
    rsvpExpected: '👥 Total expected attendance:',
    rsvpFormHint: 'Register your attendance for the meeting:',
    rsvpNameL: 'Name:',
    rsvpNamePh: 'Search or type your name',
    rsvpStatusL: 'Attendance status:',
    rsvpStYes: 'I will attend, in sha Allah ✅',
    rsvpStMaybe: 'Maybe attending ⏳',
    rsvpStNo: 'Sorry, I cannot attend ❌',
    rsvpGuestsL: 'Number of companions (family/children):',
    rsvpNoteL: 'Note or congratulations:',
    rsvpNotePh: 'E.g.: we will come after Maghrib prayer',
    rsvpSave: '✓ Save attendance confirmation',
    rsvpList: 'Registered list',
    rsvpPresent: 'Attending ✅',
    rsvpMaybeP: 'Maybe ⏳',
    rsvpAbsent: 'Declined ❌',
    rsvpGuests: '(companions: {n})',
    rsvpEmpty: 'Be the first to confirm attendance!',
    rsvpClosed: '🔒 Attendance confirmation for this event has closed — no new confirmations or changes.',
    rsvpNoteOwner: '👑 You are the owner — you can confirm and edit even after the deadline.',
    rsvpNoteEditor: '✏️ You are the editor — you can confirm and edit even after the deadline.',
    rsvpNoteBranch: '🌿 You are a branch manager — you can confirm and edit for your branch members only.',
    rsvpRefused: '🔒 Attendance confirmation for this event has closed.',
    rsvpSaved: 'Attendance confirmation saved!',
    invTitle: '💌 Meeting Invites & Attendance Confirmation',
    invEmpty: 'There are no meetings or events announced in the family tree right now.',
    invTitle2: '💌 Invite Cards & Meeting Attendance Confirmation',
    invSub: 'Family meeting and gathering invites with attendance, apologies, and WhatsApp sharing',
    invChoose: 'Choose the meeting:',
    invHead: 'A general invitation to the sons and families of Al Matarid – Banu Amr',
    invDate: '📅 Date:',
    invGreg: '🗓️ Gregorian:',
    invPlace: '📍 Venue:',
    invMap: '🗺️ Map:',
    invOpenMap: 'Open the meeting location on Google Maps',
    permTitle: '📋 Branch Manager Permissions',
    permSub: 'What a branch manager may and may not do — per the actual checks in the code and database. Permissions are fixed for all branch managers by the system role; they cannot be granted or revoked per person. Selection here is for copying, review, and printing.',
    permChoose: 'Choose the branch:',
    permColYes: '✅ Allowed',
    permColNo: '⛔ Not allowed',
    permFixed: 'Fixed by the system',
    permSelectAll: 'Select all',
    permClearSel: 'Clear selection',
    permCopySel: '📋 Copy selected',
    permCopied: 'Copied',
    permPrint: '🖨️ Print list',
    permYourBranch: 'Your branch',
    permScope: 'Scope: their branch only',
    permAllBranches: 'All branches',
    permEmpty: 'No branches registered yet.',
    councilTabDecrees: '📜 Decisions & Circulars',
    councilTabMembers: '👥 Council Members & Committees',
    councilTabSec: '🗝️ Secretaries',
    councilTabCommittees: '🧩 Family Committees',
    councilCur: 'Current',
    councilFormer: 'Former',
    councilEndMem: 'End membership',
    councilEndMemConfirm: 'End the membership of "{n}"? They will stay in the former list with their term and dates.',
    councilRejoin: 'Return to membership',
    councilTerm: 'Term',
    councilStartDate: 'Membership start date',
    councilEndDate: 'Membership end date',
    councilAppointSec: 'Appoint secretary',
    councilChangeSec: 'Change secretary',
    councilAppointOffice: 'Appoint holder',
    councilChangeOffice: 'Change holder',
    councilHolder: 'Holder (from the tree)',
    councilVacant: 'Vacant — not appointed yet',
    councilSecNote: 'Office terms follow the annual family meeting dates.',
    councilPeriodBasis: 'Periods are based on the annual family meeting dates',
    councilFormerEmpty: 'No former members yet.',
    councilCurrentEmpty: 'The council has not been formed yet — the owner or editor adds its members from the tree.',
    rulesTitle: '⚖️ Family Charter & Rules',
    rulesIntro: 'Proposed rules for organizing the Al Matarid family councils and affairs.',
    rulesBanner: '“The Al Matarid Family Honor & Solidarity Charter”',
    rulesBannerSub: 'A proposed draft for discussion and approval by the family council — not yet an approved document.',
    biosTitle: '🏅 Biographies of Al Matarid Notables',
    biosIntro: 'Biographies of the family’s great ancestors and notables across generations',
    biosAdd: '➕ Add a notable’s biography',
    biosEmpty: 'No biographies yet — add the first one with the button above.',
    biosHome: '📍 Hometown:',
    biosAch: '• Deeds & qualities:',
    biosDesc: '• Descendants:',
    biosLegacy: '• Lasting legacy:',
    biosProfile: '👤 Notable’s profile',
    shareWa: '📲 Share via WhatsApp',
    copyText: '📋 Copy text',
    toastCopied: '✅ Content copied!',
    toastBioAdded: '✅ Notable’s biography added!',
    toastVisOwnerOnly: 'Showing/hiding is for the owner only',
    toastPinOwnerOnly: 'Pinning is for the owner only',
    toastShown: 'Feature shown: ',
    toastHidden: 'Feature hidden: ',
    bioFMember: 'The notable (from the tree members)',
    bioFMemberPick: '— Choose from the tree —',
    bioFName: 'Name (if not in the tree)',
    bioFTitle: 'Title or epithet (e.g., branch elder or district judge)',
    bioFTitleDef: 'A notable of the family',
    bioFEra: 'Historical era',
    bioFEraDef: 'Modern era',
    bioFLocation: 'Hometown',
    bioFAch: 'Notable deeds & qualities',
    bioFDesc: 'Descendants',
    bioFLegacy: 'Lasting legacy',
    bioErrNoName: 'Choose the notable from the tree or type their name',
  }
};
/* T و isEn معرَّفان مبكراً أعلى الملف (الجولة 10) — لا تُعاد كتابتهما هنا. */
/* استبدال النص مع الحفاظ على العناصر الفرعية (كالشارات داخل الزر) — الجولة 10 */
function setTextKeepSpans(el, text) {
  if (!el) return;
  let done = false;
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) { if (!done) { n.textContent = text; done = true; } else n.textContent = ''; }
  });
  if (!done) el.insertBefore(document.createTextNode(text), el.firstChild);
}

/* نصوص عناصر قائمة الأقسام بالإنجليزية (حسب id) — الجولة 10 */
MENU_EN = {
  'm-export': '📦 Export Backup Copy',
  'm-annpost': '📢 Post Public Announcement',
  'm-inbox': '📥 Suggestions Inbox',
  'm-branches': '👥 Branch Managers',
  'm-branch-perms': '📋 Branch Manager Permissions',
  'm-log': '📜 Change Log',
  'm-brep': '🧾 User Activity Reports',
  'm-snap': '📸 Database Snapshot',
  'm-backups': '💾 Automatic Backup & Backup History',
  'm-settings': '⚙️ Access Settings',
  'm-push-send': '📣 Send a Notification to Subscribers',
  'm-push-rem': '⏰ Automatic Event Reminder (Day Before)',
  'm-genstep': '👁️ Generations Counter',
  'm-stats': '👁️ Statistics',
  'm-ctl': '👁️ Expand/Collapse Buttons',
  'm-branchbar': '👁️ Branches Strip',
  'm-cities': '🗺️ Family Spread & Cities Map',
  'm-fullstats': '📊 Full Family Statistics',
  'm-names': '📋 All Names',
  'm-events': '🔔 Family Reminders & Events',
  'm-honor': '🏅 Honor Board',
  'm-rules': '⚖️ Family Charter & Rules',
  'm-biographies': '🏅 Biographies of Al Matarid Notables',
  'm-council-decrees': '🏛️ Family Council (Members, Secretaries & Decisions)',
  'm-council-summary': '📜 Council Decisions Summary',
  'm-family-fund': '🤝 Family Solidarity & Charity Fund',
  'm-cards': '💌 Congratulation Cards',
  'm-condolences': '🕊️ Condolence Cards',
  'm-family-news': '📰 Family News Board & Relatives’ Posts',
  'm-family-vote': '🗳️ Family Voting on Decisions',
  'm-careers-dir': '💼 Family Members’ Professions & Businesses Directory',
  'm-time-capsule': '⏳ Timed Messages from Family Elders',
  'm-life-story': '📖 Family Members’ Life Stories & Milestones',
  'm-member-stories': '📜 Written Stories & Narratives of Family Members',
  'm-family': '👨‍👩‍👧 Family Editor',
  'm-kin': '🧭 Kinship Explorer',
  'm-ai-kin': '🧭 Kinship Search',
  'm-game': '🎮 “Know Your Relative” Game for Kids',
  'm-timeline': '⏳ Family History Timeline',
  'm-audio-stories': '🎙️ Audio Stories of Family Elders',
  'm-3d-view': '🌌 3D Cinematic View',
  'm-alt-charts': '📊 Alternative Charts (Ancestors Fan, Hourglass & Descendants)',
  'm-network-graph': '🕸️ Full Relationship Network Chart (Parents, Spouses, Siblings)',
  'm-anc-desc': '🎯 Tree Filter (Ancestors Only or Descendants Only)',
  'm-this-is-me': '👤 “This Is Me” Button (Mark your place and center the tree on you)',
  'm-center-me': '📍 This is me — center the tree on me',
  'm-member-directory': '📖 Full Members Directory (by Generation & Alphabet)',
  'm-branch-trees': '🌿 Branch Trees (Show & Hide Family Branches)',
  'm-reorder-tree': '↕️ Reorder Children',
  'm-lang-toggle': '🌐 Switch Interface Language (Arabic / English)',
  'm-adv-search': '🔍 Advanced Search & Filter (Branch, City, Generation, Status, Spelling Variants)',
  'm-events-map': '🗺️ Family Events Map with Timeline',
  'm-antique-map': '🎨 Decorative Drawing of the Family Homeland',
  'm-branch-alerts': '🔔 Your Branch Alerts & New Relatives Added',
  'm-web-push': '📲 Browser Notifications (Enable Alerts)',
  'm-surname-origin': '📜 Origin of the “Al Matarid” Surname (Meaning, History & First Bearer)',
  'm-help-requests': '🤝 Ask Relatives for Help (Document Photo or Information)',
  'm-lcard': '📇 Digital Lineage Card for WhatsApp',
  'm-qr-share': '📱 Share the Tree or a Member Card via QR with Code',
  'm-invites': '💌 Meeting Invites with RSVP',
  'm-personal-invites': '💌 Personal Invite Links with the Invitee’s Name',
  'm-archive': '📜 Old Family Documents & Photos Archive',
  'm-ai-photo-restore': '🎨 Enhance Old Photos',
  'm-photo-analysis': '🔍 Measure an Old Photo',
  'm-exif-map': '📍 Read Photo Data & Show Its Place on the Map',
  'm-transcribe': '📜 Transcribe Handwritten Documents & Recordings into Searchable Text',
  'm-cemeteries': '🌿 Family Graves & Burial Places (Locations Only)',
  'm-voice-search': '🎙️ Voice Search in the Tree',
  'm-kiosk': '📺 Automatic Display Mode for Screens & Gatherings',
  'm-family-book': '📖 Family Book (Births · Deaths · Weddings)',
  'm-dua-deceased': '🤲 Dua Reminder for a Deceased Family Member',
  'm-calendar': '📅 Annual Family Calendar',
  'm-kids-mode': '🧒 Simplified Kids Mode',
  'm-wa-announcements': '📢 WhatsApp Family Announcements & Messages',
  'm-women-portal': '🌸 Women’s Portal & Section',
  'm-data-quality': '🛡️ Data Quality & Correction Dashboard',
  'm-completion-hints': '💡 Tree Completion Hints & Suggestions',
  'm-suggest': '📝 Suggest & Correct',
  'm-pdf': '📄 Export Tree for Printing (PDF)',
  'm-wall': '🖼️ Wall Chart',
  'm-blank-tree': '🖨️ Blank Printable Tree (3–5 Generations)',
  'm-ready-reports': '📑 Ready Reports (Full Branch Report, Generation List, Places Register)',
  'm-export-tree-media': '🖼️ Export Tree as Image (PNG) or File (SVG)',
  'm-csv': '📊 Excel Export',
  'm-csv-import': '📥 Import Members from Excel/CSV',
  'm-branch-perms': '📋 Branch Manager Permissions',
  /* الجولة 10 — البند 15: عناوين مجموعات القائمة */
  'ms-tree': '🌳 Tree',
  'ms-search': '🔍 Search',
  'ms-events': '🎉 Events',
  'ms-news': '📢 News',
  'ms-heritage': '🏅 Family & Heritage',
  'ms-council': '🤝 Council & Solidarity',
  'ms-women': '🌸 Women’s Portal',
  'ms-profile': '👤 My Profile',
  'ms-contact': '📝 Contact & Tools'
};
/* أسماء الميزات الـ72 بالإنجليزية (لجدول الميزات والشريط المثبّت) — الجولة 10 */
FEATURES_EN = {
  'daily-backup': ['💾 Daily Automatic Backup', 'Daily database backup with a notification to the owner'],
  'snapshot-restore': ['📸 Restore from Snapshot', 'Restore the tree from a previous snapshot with double confirmation'],
  'owner-2fa': ['🔐 Owner Two-Factor Authentication', 'A PIN code protecting sensitive settings'],
  'living-privacy': ['Hide Living Members from Visitors', 'Living members’ data (city, nickname, bio, photo) hidden from visitors — on by default'],
  'approx-dates': ['📅 Approximate Dates', '“Around 1320 AH” and “between two years” for old ancestors in the member form'],
  'this-is-me': ['👤 “This Is Me” Button', 'Mark your place in the tree to view your relatives and center it on you'],
  'photo-album': ['🖼️ Photo Album for Each Member', 'Each member’s photos grouped in their album (opens from the member profile)'],
  'names': ['📋 All Names', 'Core section: search and list of all family members’ names'],
  'honor': ['🏅 Honor Board', 'Core section: distinction badges — founder, Qur’an memorizers, poet'],
  'kin': ['🧭 Kinship Explorer', 'Core section: relationship between two members via the paternal line'],
  'inbox': ['📥 Suggestions Inbox', 'Core owner-only section: incoming suggestions and corrections — nothing is ever deleted'],
  'csv': ['📊 Excel Export', 'Core owner-only section: export member data to an Excel file'],
  'cards': ['💌 Congratulation Cards', 'Birth, engagement, wedding, graduation, job, promotion, recovery, new home and thank-you cards'],
  'condolences': ['🕊️ Condolence Cards', 'Condolence cards only — no congratulations or thank-you text'],
  'data-quality': ['✅ Data Quality Dashboard', 'Alerts about missing or conflicting data in the tree'],
  'date-conflicts': ['⚠️ Date Conflict Detection', 'Alert on death before birth or impossible dates'],
  'completion-hints': ['💡 Tree Completion Hints', 'Suggestions to fill the gaps in the tree'],
  'branch-gaps': ['📋 Per-Branch Gaps Report', 'Members with no birth year, no death date, or no registered mother — per branch, to run a data-completion campaign (filling is the branch managers’ job; no data is ever filled automatically)'],
  'csv-import': ['📥 Bulk Import from Excel/CSV', 'Add many members at once with a preview, no deletions'],
  'alt-charts': ['📊 Alternative Charts', 'Ancestors fan, hourglass, and descendants charts'],
  'network-graph': ['🕸️ Relationship Network Chart', 'The full kinship network in one chart'],
  'anc-desc-filter': ['🎯 Ancestors-Only / Descendants-Only View', 'Filter the tree to one person’s ancestors or descendants'],
  'member-directory': ['📖 Full Members Directory', 'List of all members sorted by generation and alphabet'],
  'branch-bar': ['🌿 Tree Branches Strip', 'The strip above the tree to show or hide branches — hiding it here hides it for the whole family'],
  'branch-trees': ['🌿 Separate Trees per Branch', 'Show one branch with show/hide for family branches'],
  'reorder-tree': ['↕️ Reorder Children', 'Reorder children with arrows (owner/editor/branch)'],
  'antique-map': ['🎨 Decorative Drawing', 'A decorative drawing, not a map'],
  '3d-view': ['🌌 3D Cinematic View', 'The 3D cinematic family tree'],
  'family-display': ['📺 Family Display Mode', 'Automatic display for screens and gatherings'],
  'kin-quiz': ['🎮 “Know Your Relative” Game', 'A quiz game about your relatives'],
  'kids-mode': ['🧒 Kids Mode', 'Simplified view for children'],
  'lang-toggle': ['🌐 Arabic / English Interface', 'Switch the interface language'],
  'adv-search': ['🔎 Advanced Search with Filters', 'Search by generation, city, and status with spelling variants'],
  'voice-search': ['🎙️ Voice Search', 'Search by voice in the tree'],
  'ai-kin': ['🧭 Kinship Search', 'Answers lineage questions from the tree data'],
  'events-map': ['📍 Family Events Map', 'Event places on the map with a timeline filter'],
  'branch-alerts': ['🔔 Your Branch Alerts', 'Alert when your branch is edited or a new relative is added'],
  'web-push': ['📲 Browser Notifications (Web Push)', 'Subscribe to get notifications sent by the site admins on your device, even when the site is closed'],
  'events-reminders': ['🎉 Event Reminders & Countdown', 'Upcoming events with a countdown'],
  'annual-calendar': ['🗓️ Annual Calendar', 'Family calendar, Hijri and Gregorian'],
  'dua-deceased': ['🤲 Dua Reminder for the Deceased', 'Reminder to pray for those who passed away'],
  'map-spread': ['🗺️ Family Spread Map', 'Members’ spread across cities on a map'],
  'surname-origin': ['🏺 Origin of the “Al Matarid” Surname', 'Page on the surname’s history and roots'],
  'life-story': ['📖 “Life Story” Page', 'Each member’s life milestones from their recorded data'],
  'member-stories': ['📜 Written Stories', 'Family members’ written stories linked to their owners'],
  'family-rules': ['⚖️ Family Charter & Rules', 'The family charter and its internal rules'],
  'notables-biographies': ['🏅 Biographies of Al Matarid Notables', 'Biographies written by family members about their notables'],
  'timeline': ['⏳ Interactive Timeline', 'Family events on a timeline'],
  'audio-stories': ['🎙️ Audio Stories Library', 'Family stories in audio'],
  'doc-archive': ['🗄️ Documents Archive', 'The family’s old documents, preserved'],
  'family-book': ['📒 Family Book', 'The family book: births and events'],
  'cemeteries': ['🪦 Graves Section', 'Family members’ grave locations only'],
  'ai-photo-restore': ['✨ Photo Enhance', 'Enhance old photos with color and contrast filters'],
  'photo-analysis': ['🔬 Photo Measure', 'Measure a photo’s colors and lighting'],
  'exif-map': ['📷 EXIF Data & Location', 'Photo locations from their data on the map'],
  'transcribe': ['✍️ Transcribe Documents & Recordings', 'Turn manuscripts and recordings into searchable text'],
  'help-requests': ['🆘 Help Requests to Relatives', 'Ask relatives for help or offer it'],
  'qr-share': ['📱 QR Sharing with Code', 'A QR code for entry with the family code'],
  'personal-invites': ['💌 Personal Invite Links', 'An invite link carrying the invitee’s name'],
  'family-news': ['📰 Family News Board', 'Family news and announcements in one board'],
  'family-vote': ['🗳️ Family Voting', 'Polls and voting for family members'],
  'careers-dir': ['💼 Professions & Businesses Directory', 'Family members’ professions and businesses'],
  'time-capsule': ['⏳ Timed Messages', 'Messages from family elders opened at their time'],
  'meeting-invites': ['📩 Meeting Invites with RSVP', 'Meeting invitations and attendance confirmation'],
  'wa-announcements': ['💬 WhatsApp Notifications', 'Family announcements via WhatsApp'],
  'women-portal': ['🌸 Women’s Portal', 'Women’s portal with individual codes'],
  'women-gate-btn': ['🌸 Women’s Portal Button on Login Screen', 'The direct-entry button on the login screen — hiding it hides only the button, not the portal or its codes'],
  'suggest': ['📝 Suggest & Correct', 'Send a suggestion or data correction to the owner'],
  'digital-card': ['📇 Digital Lineage Card', 'Your digital card in the family'],
  'council-decrees': ['🏛️ Family Council Page', 'Council members, secretaries, decisions and circulars'],
  'council-summary': ['📜 Council Decisions Summary', 'Council, committee and fund decisions by annual meeting cycle'],
  'family-fund': ['💰 Family Fund', 'Fund contributions and campaigns'],
  'blank-tree': ['🖨️ Blank Printable Tree', 'A blank 3–5 generation tree for printing and hand-filling'],
  'ready-reports': ['📑 Ready Reports', 'Ready reports about the tree and members'],
  'export-tree-media': ['🖼️ Export Tree as PNG/SVG', 'Export the tree chart as an image or SVG file'],
  'wall-tree': ['🖼️ Wall Chart', 'Owner only: the family tree wall chart for printing at A0, A3 or A4, or as a PDF file'],
  'pdf-export': ['📄 PDF Export', 'Export the tree or reports as a PDF file'],
  'fullstats': ['📊 Statistics', 'Tree statistics: generations, counts, and cities']
};
FEAT_CATS_EN = { backup: '💾 Backups & Security', privacy: '🔒 Privacy & Members', data: '📋 Data & Quality', charts: '📊 Charts & Display', search: '🔍 Search & Languages', events: '🎉 Events & Maps', heritage: '📜 Heritage & Stories', media: '🖼️ Photos & Documents', share: '🤝 Communication & Sharing', council: '🏛️ Council & Reports' };
FEAT_EN = { cities: '🗺️ Cities Map', fullstats: '📊 Statistics', names: '📋 All Names', events: '🎉 Family Events', honor: '🏅 Honor Board', cards: '💌 Greeting & Condolence Cards', kin: '🧭 Kinship Explorer', suggest: '📝 Suggest & Correct', csv: '📊 Excel Export' };
GENORD_EN = { 4: 'Fourth', 5: 'Fifth', 6: 'Sixth', 7: 'Seventh' };
GENORD_AR = { 4: 'الرابع', 5: 'الخامس', 6: 'السادس', 7: 'السابع' };
const fname = f => isEn() ? ((FEATURES_EN && FEATURES_EN[f.key]?.[0]) || f.name) : f.name;
const fdesc = f => isEn() ? ((FEATURES_EN && FEATURES_EN[f.key]?.[1]) || f.desc) : f.desc;
const genLabel = g => isEn() ? ('Gen ' + ((GENORD_EN && GENORD_EN[g]) || g)) : ('الجيل ' + ((GENORD_AR && GENORD_AR[g]) || g));

/* الإنجليزية: القاموس ومحرّك العرض في js/en.js يُحمَّلان عند اختيارها فقط (fix75) */
let _en = null;
function startEnglish() {
  _en = _en || new Promise((res, rej) => {
    const app = document.querySelector('script[src*="js/app.js"]'), s = document.createElement('script');
    s.src = 'js/en.js' + (app && app.src.includes('?') ? app.src.slice(app.src.indexOf('?')) : '');
    s.onload = () => res(); s.onerror = () => { _en = null; s.remove(); rej(new Error('en')); };
    document.head.appendChild(s);
  });
  _en.then(() => { if (S.lang === 'en' && !window.EN.active) { window.EN.start(); if (S.members.length) render(); } })
    .catch(e => { console.warn('[almatarid]', e); toast('English could not be loaded — check your connection and try again'); });
}

function applyLanguage(lang) {
  S.lang = lang || (localStorage.getItem('almatarid_lang') === 'en' ? 'en' : 'ar');
  localStorage.setItem('almatarid_lang', S.lang);
  if (S.lang !== 'en') window.EN?.stop(); /* يعيد الأصل العربي قبل كتابة نصوص العربية */

  const isE = S.lang === 'en';
  const t = I18N[S.lang] || I18N.ar;

  document.documentElement.lang = S.lang;
  document.documentElement.dir = isE ? 'ltr' : 'rtl';
  document.title = t.docTitle;
  const hLogo = document.querySelector('header .logo'); if (hLogo) hLogo.src = logoSq(); /* fix77 */

  const h1 = document.querySelector('header h1');
  if (h1) {
    const tn = [...h1.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (tn) tn.textContent = t.title + ' ';
    const hs = h1.querySelector('.h1sub'); if (hs) hs.textContent = t.sub;
  }
  const tagline = document.querySelector('header .ttl p');
  if (tagline) tagline.textContent = t.tagline;
  const demoEl = $('#demo'); if (demoEl) demoEl.textContent = t.demoBanner;
  const offEl = $('#offline'); if (offEl) offEl.textContent = t.offlineBanner;

  const qInput = $('#q');
  if (qInput) qInput.placeholder = t.searchPlaceholder;
  const qFilter = $('#q-filter');
  if (qFilter) { qFilter.textContent = isE ? '⚙️ Filter' : '⚙️ تصفية'; qFilter.title = isE ? 'Filter & advanced search' : 'تصفية وبحث متقدم'; }

  syncFoldBtn();

  syncViewBtn(); /* fix77 */

  const zFit = $('#z-fit');
  if (zFit) zFit.innerHTML = t.fitScreen.replace(' ', '<br>');
  zoomFold();
  [['#btn-gen-minus', '−'], ['#btn-gen-plus', '+']].forEach(([s, sym]) => { const b = $(s); if (b) b.innerHTML = sym + ' <small>' + (S.lang === 'en' ? 'Gen' : 'جيل') + '</small>'; }); /* fix09: زرّا الأجيال بكلمة لا رمز وحده */

  const btnLang = $('#btn-lang');
  if (btnLang) { btnLang.textContent = '🌐'; btnLang.title = t.langToggle; btnLang.setAttribute('aria-label', t.langToggle); } /* fix14: أيقونة فقط بطلب المالك — النص في التلميح */
  const btnMe = $('#btn-me');
  if (btnMe) { const l = S.lang === 'en' ? 'Go to my card in the tree (or choose my name the first time)' : 'اذهب إلى بطاقتي في الشجرة (أو اختر اسمي أول مرة)'; /* fix25 */ btnMe.title = l; btnMe.setAttribute('aria-label', l); }

  renderLoginBtn();
  const menuSummary = document.querySelector('.more summary');
  if (menuSummary) setTextKeepSpans(menuSummary, t.menuSummary);
  const tglH = document.querySelector('.tgl-h');
  if (tglH) tglH.textContent = t.tglSec;
  Object.entries(MENU_EN).forEach(([id, en]) => {
    const b = document.getElementById(id);
    if (!b) return;
    if (!b.dataset.ar) b.dataset.ar = b.textContent.trim(); /* حفظ الأصل العربي قبل أي استبدال */
    setTextKeepSpans(b, isE ? en : b.dataset.ar);
  });

  const emptyEl = $('#empty');
  if (emptyEl && S.members && S.members.length) emptyEl.textContent = t.emptyMsg;

  const dirCounter = $('#dir-counter');
  if (dirCounter) {
    const span = dirCounter.querySelector('span');
    if (span) {
      const n = parseInt(span.textContent, 10) || 0;
      const tn = [...dirCounter.childNodes].reverse().find(x => x.nodeType === 3 && /عضو|member/.test(x.textContent));
      if (tn) tn.textContent = ' ' + (n === 1 ? t.dirMember : t.dirMembers);
    }
  }
  const bbSearch = $('#bb-search span');
  if (bbSearch) bbSearch.textContent = t.bbSearch;
  const bbEvents = $('#bb-events span');
  if (bbEvents) bbEvents.textContent = t.bbEvents;
  const bbNews = $('#bb-news span');
  if (bbNews) bbNews.textContent = t.bbNews;
  if (typeof syncBbView === 'function') syncBbView();

  const gateTitle = $('#gate-title');
  if (gateTitle) gateTitle.textContent = t.gateTitle;
  const gateHint = $('#gate-hint');
  if (gateHint) gateHint.textContent = t.gateHint;
  const codeInput = $('#code');
  if (codeInput) codeInput.placeholder = t.gateCodePh;
  const gateSubmit = document.querySelector('#gate-form button[type="submit"]');
  if (gateSubmit) gateSubmit.textContent = t.gateSubmit;
  const gateX = $('#gate-x');
  if (gateX) gateX.textContent = t.cancelBtn;
  const formSubmit = document.querySelector('#form-el button[type="submit"]');
  if (formSubmit) formSubmit.textContent = t.saveBtn;
  const formX = $('#form-x');
  if (formX) formX.textContent = t.cancelBtn;
  const profileX = $('#profile-x');
  if (profileX) profileX.textContent = t.closeBtn;
  const pickQ = $('#pick-q');
  if (pickQ) pickQ.placeholder = t.pickSearchPh;
  const pickOk = $('#pick-ok');
  if (pickOk) pickOk.textContent = t.addSelected;
  const pickX = $('#pick-x');
  if (pickX) pickX.textContent = t.cancelBtn;
  const dlgOk = $('#app-dlg-ok');
  if (dlgOk) dlgOk.textContent = t.okBtn;
  const dlgCancel = $('#app-dlg-cancel');
  if (dlgCancel) dlgCancel.textContent = t.cancelBtn;

  const dirGen = document.querySelector('[data-dir-mode="gen"]');
  if (dirGen) dirGen.textContent = t.dirGen;
  const dirAlpha = document.querySelector('[data-dir-mode="alpha"]');
  if (dirAlpha) dirAlpha.textContent = t.dirAlpha;
  const dirTree = document.querySelector('[data-dir-mode="tree"]');
  if (dirTree) dirTree.textContent = t.dirTree;

  const branchTitle = document.querySelector('.branch-vis-title');
  if (branchTitle) branchTitle.textContent = t.branchTrees;
  const branchVisAll = $('#branch-vis-all');
  if (branchVisAll) { branchVisAll.querySelector('.bv-show').textContent = t.showAll; const h = branchVisAll.querySelector('.bv-hide'); h.textContent = isE ? 'Hide all' : 'إخفاء الكل'; h.title = isE ? 'Hide all tree branches' : 'إخفاء جميع فروع الشجرة'; }
  updateBranchVisibilityBar();

  if (typeof stats === 'function' && S.members) stats();
  if (typeof syncToggles === 'function') syncToggles();
  if (typeof showEvent === 'function') showEvent();
  if (typeof renderFeat === 'function') renderFeat();
  if (typeof executeSearchAndFilter === 'function' && typeof hasActiveFilter === 'function' && hasActiveFilter()) executeSearchAndFilter();
  /* إن كان جدول الميزات مفتوحاً أعد رسمه باللغة الجديدة */
  if (document.querySelector('#profile')?.open && document.querySelector('#feat-search')) openFeaturesTable(true);
  if (isE) startEnglish();
}

function toggleLanguage() {
  const nextLang = S.lang === 'en' ? 'ar' : 'en';
  applyLanguage(nextLang);
  render();
  toast(nextLang === 'en' ? T('toastLangEn') : T('toastLangAr'));
}

const btnLang = $('#btn-lang');
if (btnLang) btnLang.onclick = toggleLanguage;
const btnMeHdr = $('#btn-me');
if (btnMeHdr) btnMeHdr.onclick = () => triggerThisIsMe(); /* fix14: محدَّد = توسيط عليك، وإلا نافذة الاختيار */

const mLangToggle = $('#m-lang-toggle');
if (mLangToggle) mLangToggle.onclick = menuClose(() => toggleLanguage());

applyLanguage();

setTimeout(updateBranchVisibilityBar, 300);

/* ============================================================
   74) نافذة البحث المتقدم والتصفية مع بدائل إملائية
   ============================================================ */
function openAdvancedSearchModal() {
  const cities = uniqCities(S.members.map(cityOf));
  const branches = getMajorBranches ? getMajorBranches() : [];
  const maxGen = S.members.reduce((max, m) => Math.max(max, gen(m)), 1);
  const gens = Array.from({ length: maxGen }, (_, i) => i + 1);

  const f = S.advFilter || { branchId: '', city: '', gen: '', aliveStatus: 'all' };

  const html = `
    <div style="max-width:540px">
      <div class="fstats-head">
        <h2>🔍 البحث المتقدم وتصفية شجرة العائلة</h2>
        <p class="sub">تصفية دقيقة حسب الفرع والمدينة والجيل والحالة مع دعم البدائل الإملائية</p>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;margin:14px 0">
        <div>
          <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">الاسم أو اللقب (مع دعم البدائل الإملائية):</label>
          <input type="text" id="adv-q-input" value="${esc($('#q')?.value || '')}" placeholder="اكتب اسماً للبحث (مثل: عبدالله، إبراهيم، علي...)" style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.88rem;box-sizing:border-box">
          <div id="adv-spell-hints" style="margin-top:6px;font-size:.875rem;color:var(--mut)"></div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">فرع العائلة:</label>
            <select id="adv-branch-sel" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
              <option value="">جميع الفروع</option>
              ${branches.map(b => `
                <option value="${esc(b.id)}" ${f.branchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>
              `).join('')}
            </select>
          </div>

          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">المدينة / الإقامة:</label>
            <select id="adv-city-sel" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
              <option value="">جميع المدن</option>
              ${cities.map(c => `
                <option value="${esc(c)}" ${f.city === c ? 'selected' : ''}>📍 ${esc(c)}</option>
              `).join('')}
            </select>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">الجيل:</label>
            <select id="adv-gen-sel" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
              <option value="">جميع الأجيال</option>
              ${gens.map(g => `
                <option value="${g}" ${String(f.gen) === String(g) ? 'selected' : ''}>الجيل ${g}</option>
              `).join('')}
            </select>
          </div>

          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">الحالة:</label>
            <select id="adv-status-sel" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
              <option value="all" ${f.aliveStatus === 'all' ? 'selected' : ''}>الجميع (أحياء ومتوفون)</option>
              <option value="alive" ${f.aliveStatus === 'alive' ? 'selected' : ''}>الأحياء فقط</option>
              <option value="deceased" ${f.aliveStatus === 'deceased' ? 'selected' : ''}>المتوفون رحمهم الله</option>
            </select>
          </div>
        </div>

        <div>
          <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">الجنس:</label>
          <select id="adv-gender-sel" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
            <option value="all" ${!f.gender || f.gender === 'all' ? 'selected' : ''}>الكل</option>
            <option value="male" ${f.gender === 'male' ? 'selected' : ''}>ذكور فقط</option>
            <option value="female" ${f.gender === 'female' ? 'selected' : ''}>إناث فقط</option>
          </select>
        </div>

        <div id="adv-match-count" style="background:rgba(245,158,11,.1);border:1px solid var(--gold);border-radius:8px;padding:8px 12px;font-size:.875rem;color:var(--gold);text-align:center">
          ...
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px">
          <button type="button" id="adv-apply-btn" class="fstats-btn" style="background:var(--gold);color:#0f172a;font-weight:700;padding:8px 20px;font-size:.88rem">
            تطبيق البحث والتصفية ←
          </button>
          <button type="button" id="adv-reset-btn" class="fstats-btn" style="background:transparent;border-color:#ef4444;color:#f87171">
            إعادة ضبط الكل
          </button>
        </div>
      </div>
    </div>
  `;

  showInfo(html);

  function updateModalCount() {
    const q = $('#adv-q-input')?.value || '';
    const tempFilter = {
      branchId: $('#adv-branch-sel')?.value || '',
      city: $('#adv-city-sel')?.value || '',
      gen: $('#adv-gen-sel')?.value || '',
      aliveStatus: $('#adv-status-sel')?.value || 'all',
      gender: $('#adv-gender-sel')?.value || 'all'
    };
    const count = S.members.filter(m => matchesSearchAndFilter(m, q, tempFilter)).length;
    const countEl = $('#adv-match-count');
    if (countEl) {
      countEl.innerHTML = `عدد المطابقين لهذه التصفية: <b>${count} ${fardW(count)}</b> من أصل ${S.members.length}`;
    }

    const hintsEl = $('#adv-spell-hints');
    if (hintsEl && q.trim()) {
      const variants = getArabicSpellingVariants(q.trim());
      if (variants.length > 1) {
        hintsEl.innerHTML = `💡 بدائل إملائية متطابقة تلقائياً: ${variants.map(v => `<span class="adv-spell-chip">${esc(v)}</span>`).join(' ')}`;
      } else {
        hintsEl.innerHTML = '';
      }
    }
  }

  ['adv-q-input', 'adv-branch-sel', 'adv-city-sel', 'adv-gen-sel', 'adv-status-sel', 'adv-gender-sel'].forEach(id => {
    const el = $(`#${id}`);
    if (el) {
      el.oninput = updateModalCount;
      el.onchange = updateModalCount;
    }
  });

  updateModalCount();

  const applyBtn = $('#adv-apply-btn');
  if (applyBtn) {
    applyBtn.onclick = () => {
      const qVal = $('#adv-q-input')?.value || '';
      if ($('#q')) $('#q').value = qVal;
      S.advFilter = {
        branchId: $('#adv-branch-sel')?.value || '',
        city: $('#adv-city-sel')?.value || '',
        gen: $('#adv-gen-sel')?.value || '',
        aliveStatus: $('#adv-status-sel')?.value || 'all',
        gender: $('#adv-gender-sel')?.value || 'all'
      };
      $('#profile').close();
      executeSearchAndFilter();
      toast('✅ تم تطبيق التصفية والبحث المتقدم بنجاح!');
    };
  }

  const resetBtn = $('#adv-reset-btn');
  if (resetBtn) {
    resetBtn.onclick = () => {
      if ($('#q')) $('#q').value = '';
      S.advFilter = { branchId: '', city: '', gen: '', aliveStatus: 'all', gender: 'all' };
      $('#profile').close();
      executeSearchAndFilter();
      toast('تمت إعادة ضبط البحث والتصفية.');
    };
  }
}

const qFilter = $('#q-filter');
if (qFilter) qFilter.onclick = openAdvancedSearchModal;

const mAdvSearch = $('#m-adv-search');
if (mAdvSearch) mAdvSearch.onclick = menuClose(() => openAdvancedSearchModal());

/* ============================================================
   75) خريطة أحداث العائلة مع فلترة بالخط الزمني
   ============================================================ */
let _evMapTimer = null;

const mEventsMap = $('#m-events-map');
if (mEventsMap) {
  mEventsMap.onclick = menuClose(() => openEventsTimelineMap());
}

/* ============================================================
   76) طبقة الخريطة التاريخية القديمة فوق الخريطة الحديثة
   ============================================================ */

const mAntiqueMap = $('#m-antique-map');
if (mAntiqueMap) {
  mAntiqueMap.onclick = menuClose(() => openAntiqueMapLayerModal());
}

/* ============================================================
   77) تنبيهات تعديل فرعك وإضافة قريب جديد
   ============================================================ */
function getBranchAlerts() {
  const meId = localStorage.getItem('almatarid_me_id');
  const me = meId ? S.byId.get(meId) : null;
  const myChain = me ? getAncestryChain(me) : [];
  const userBranchRootId = S.branch?.root_id || (myChain.length > 1 ? myChain[myChain.length - 2].id : null); /* fix81: رأس الفرع أحد أبناء المؤسس — كان الأب المباشر */

  let readAlertIds = new Set();
  try { readAlertIds = new Set(JSON.parse(localStorage.getItem('almatarid_read_alerts') || '[]')); } catch (e) { console.warn('[almatarid]', e); readAlertIds = new Set(); }
  const alerts = [];

  const addedAt = m => +new Date(m.created_at || NaN) || 0; /* fix81: آخر من أُضيف فعلاً من أي جيل، والأقدم أسفل */
  const recentKids = S.members.filter(m => !m.name_masked).sort((a, b) => addedAt(b) - addedAt(a)).slice(0, 8);
  recentKids.forEach(k => {
    const isMyBranch = userBranchRootId ? (underRoot(k, userBranchRootId) || k.id === userBranchRootId) : false;
    const parent = S.byId.get(k.father_id), added = +new Date(k.created_at || NaN);
    const alertId = 'alt_new_' + k.id;
    alerts.push({
      id: alertId,
      type: 'new_member',
      icon: isFemale(k) ? '👧' : '👶',
      title: `${isFemale(k) ? 'إضافة قريبة جديدة' : 'إضافة قريب جديد'}: «${k.full_name}»`,
      desc: parent ? `${isFemale(k) ? 'ابنة' : 'ابن'} لـ «${parent.full_name}» في الجيل ${gen(k)}` : 'مؤسس الشجرة',
      isMyBranch,
      date: added > 1e11 ? hijriShort(new Date(added)) : 'حديثاً',
      memberId: k.id,
      unread: !readAlertIds.has(alertId) && !(added > 1e11 && Date.now() - added > 30 * 864e5) /* fix26: من أُضيف قبل شهر ليس جديداً */
    });
  });

  evList().slice(0, 3).forEach(ev => { /* fix26: القادمة فقط — كانت الفائتة تُعرض «مناسبة قادمة» والمكان «بلا موقع محدد» */
    const alertId = 'alt_ev_' + ev.id;
    alerts.push({
      id: alertId,
      type: 'event',
      icon: '🎉',
      title: `مناسبة قادمة: «${ev.title}»`,
      desc: `📍 ${ev.location_name || 'بلا موقع محدد'} · ${localDT(ev.event_date).slice(0, 10)}`,
      isMyBranch: false, /* fix81: المناسبة للعائلة كلها، لا لفرعك */
      date: 'نشط',
      unread: !readAlertIds.has(alertId)
    });
  });

  return { alerts, me, userBranchRootId };
}

function updateAlertsBadge() {
  const { alerts } = getBranchAlerts();
  const unreadCount = alerts.filter(a => a.unread).length;
  const badge = $('#alerts-badge');
  if (badge) { badge.hidden = !unreadCount; badge.textContent = unreadCount > 9 ? '9+' : unreadCount; } /* fix26: كان hidden يغلب display فلا تظهر الشارة أبداً */
}

function openBranchAlertsModal() {
  const { alerts, me, userBranchRootId } = getBranchAlerts();
  const branchName = userBranchRootId ? (S.byId.get(userBranchRootId)?.full_name || 'فرعك') : 'كامل العائلة';

  const html = `
    <div style="max-width:540px">
      <div class="fstats-head">
        <h2>🔔 تنبيهات الفرع وإضافات الأقارب</h2>
        <p class="sub">آخر من أُضيف إلى الشجرة والمناسبات القادمة</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(245,158,11,.1);border:1px solid var(--gold);border-radius:10px;padding:10px 14px;margin:12px 0">
        <div>
          <span style="font-size:.875rem;color:var(--gold);font-weight:700">الفرع المتابع للتنبيهات:</span>
          <b style="display:block;font-size:.95rem;color:#f8fafc">🌿 ${esc(branchName)}</b>
          <div style="font-size:.875rem;color:var(--mut)">
            ${me ? `أنت: ${esc(me.full_name)}` : userBranchRootId ? 'فرع حسابك' : 'حدّد اسمك من 👤 في الأعلى ليظهر فرعك'}
          </div>
        </div>
        <button type="button" id="alerts-mark-all" class="fstats-btn" style="padding:6px 10px;font-size:.875rem">
          ✓ تعليم الكل كمقروء
        </button>
      </div>

      <div style="max-height:420px;overflow-y:auto">
        ${alerts.map(a => `
          <div class="alert-item ${a.unread ? 'unread' : ''}" data-alert-mid="${esc(a.memberId || '')}">
            <span class="alert-icon">${a.icon}</span>
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <b style="color:#f8fafc;font-size:.88rem">${esc(a.title)}</b>
                ${a.isMyBranch ? `<span style="background:#064e3b;color:#a7f3d0;border-radius:10px;padding:1px 8px;font-size:.875rem">فرعك</span>` : ''}
              </div>
              <p style="font-size:.875rem;color:var(--mut);margin:3px 0 0 0">${esc(a.desc)}</p>
              <div style="font-size:.875rem;color:var(--gold);margin-top:4px">
                ${a.unread ? '🔵 غير مقروء · ' : ''}🕒 ${esc(a.date)}
              </div>
            </div>
            ${a.memberId ? `<button type="button" class="fstats-btn" data-open-member="${esc(a.memberId)}" style="padding:4px 8px;font-size:.875rem">ملفه ←</button>` : ''}
          </div>
        `).join('')}
      </div>

      ${featOn('web-push') ? `<div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line)">
        <button type="button" class="fstats-btn" id="alerts-browser-push" style="padding:6px 12px;font-size:.875rem">📲 إشعارات المتصفح</button>
      </div>` : ''}
    </div>
  `;

  showInfo(html);

  const markBtn = $('#alerts-mark-all');
  if (markBtn) {
    markBtn.onclick = () => {
      const allIds = alerts.map(a => a.id);
      localStorage.setItem('almatarid_read_alerts', JSON.stringify(allIds));
      updateAlertsBadge();
      openBranchAlertsModal();
      toast('تم تعليم جميع الإشعارات كمقروءة');
    };
  }

  document.querySelectorAll('[data-open-member]').forEach(btn => {
    btn.onclick = () => {
      $('#profile').close();
      profile(btn.dataset.openMember);
    };
  });

  /* fix26: نافذة الاشتراك القائمة نفسها — كان المربع يقول «تم التفعيل» بلا اشتراك، وإشعار التجربة يرمي خطأ على أندرويد */
  const pushBtn = $('#alerts-browser-push'); if (pushBtn) pushBtn.onclick = () => openWebPushModal();
}

const btnAlerts = $('#btn-alerts');
if (btnAlerts) btnAlerts.onclick = openBranchAlertsModal;

const mBranchAlerts = $('#m-branch-alerts');
if (mBranchAlerts) mBranchAlerts.onclick = menuClose(() => openBranchAlertsModal());

updateAlertsBadge();

/* ============================================================
   إشعارات المتصفح Web Push (E-01)
   ============================================================ */
/* ما يبنيه التطبيق: التقاط اشتراكات Push وحفظها في الخادم (جدول
   push_subscriptions عبر secure_save_push_subscription) + استقبال
   الإشعارات وعرضها في عامل الخدمة (sw.js). الإرسال نفسه من دالة
   send-push على الخادم، ولا يرسله التطبيق. */
const VAPID_PUBLIC_KEY = 'BAhLtBIksyZ1RE8YRAWusMcs2xWXPoBYhhve5LPT1uNHxVkXevsGGYE8uV0qM3s_Z01xpJncuncqhrilECidJ2Q';
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}
async function getPushSubscription() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
    /* E-01: مهلة 3 ثوانٍ — serviceWorker.ready لا يرفض أبداً إن لم يُسجَّل العامل
       (مثلاً على 127.0.0.1 حيث pwa.js لا يسجّله)، فبلا مهلة تبقى النافذة معلقة للأبد */
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 800))]);
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch (e) { console.warn('[almatarid]', e); return null; }
}
function pushKeyIsCurrent(sub) {
  const k = sub.options && sub.options.applicationServerKey; if (!k) return true;
  const now = urlBase64ToUint8Array(VAPID_PUBLIC_KEY), had = new Uint8Array(k);
  return had.length === now.length && had.every((x, i) => x === now[i]);
}
/* fix45: نوع الجهاز يُحفظ مع اشتراكه، فيُعرف أي جهاز سُجّل. تابلت أندرويد في وضع سطح المكتب يعرّف نفسه «لينكس» */
function pushDevice() {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const os = /iPhone/.test(ua) ? 'آيفون' : /iPad/.test(ua) || (navigator.platform === 'MacIntel' && touch) ? 'آيباد' : /Android/.test(ua) ? 'أندرويد'
    : /Linux/.test(ua) ? (touch ? 'أندرويد (وضع سطح المكتب)' : 'لينكس') : /Windows/.test(ua) ? 'ويندوز' : /Mac/.test(ua) ? 'ماك' : 'جهاز آخر';
  return os + (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true ? '، من أيقونة التطبيق' : '');
}
const PUSH_ON = 'almatarid_push_on', PUSH_SYNC = 'almatarid_push_synced';
const pushMark = sub => [new Date().toDateString(), codeTag(S.code), localStorage.getItem('almatarid_me_id') || '', sub.endpoint.slice(-24)].join('|');
async function savePush(sub) {
  const meId = (() => { try { return localStorage.getItem('almatarid_me_id'); } catch (e) { console.warn('[almatarid]', e); return null; } })();
  const meName = meId && S.byId.get(meId) ? S.byId.get(meId).full_name : null;
  const r = await rpc('secure_save_push_subscription', { p_passcode: S.code, p_subscription: { ...sub.toJSON(), device: pushDevice() }, p_name: meName });
  if (r && r.success !== false) try { localStorage.setItem(PUSH_ON, '1'); localStorage.setItem(PUSH_SYNC, pushMark(sub)); } catch (e) { console.warn('[almatarid]', e); }
  return r;
}
/* fix45: مرة في اليوم لكل جهاز مشترك: يُحدَّث اسمه ونوعه في الخادم، ويُعاد الاشتراك إن أسقطه المتصفح والإذن قائم.
   كان يبقى «مفعّلة» على الشاشة والخادم لا يعرف الجهاز. من ألغى الإشعارات بنفسه لا يُعاد */
async function syncPush() {
  try {
    if (CFG.DEMO || !S.code || !S.role || S.role === 'visitor' || S.offline || !pushEnv().supported || Notification.permission !== 'granted') return;
    const code = S.code, on = localStorage.getItem(PUSH_ON) === '1';
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 5000))]); if (!reg) return;
    let sub = await reg.pushManager.getSubscription();
    if (sub && !pushKeyIsCurrent(sub)) { if (!on) return; await sub.unsubscribe(); sub = null; }
    if (!sub) { if (!on) return; sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }); }
    if (S.code !== code || localStorage.getItem(PUSH_SYNC) === pushMark(sub)) return;
    await savePush(sub);
  } catch (e) { console.warn('[almatarid]', e); }
}
async function enablePush() {
  if (CFG.DEMO) { toast('إشعارات Push تعمل مع القاعدة الحقيقية فقط.'); return false; }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('لم يُمنح إذن الإشعارات من المتصفح'); return false; }
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 5000))]); if (!reg) throw new Error('تعذر تجهيز الإشعارات — أعد تحميل الصفحة ثم أعد المحاولة');
    const old = await reg.pushManager.getSubscription(); if (old && !pushKeyIsCurrent(old)) await old.unsubscribe(); /* fix30: اشتراك بمفتاح سابق لا يصله شيء */
    const subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) });
    let r = null;
    try { r = await savePush(subscription); }
    finally { if (!r || r.success === false) await subscription.unsubscribe().catch(() => {}); } /* fix30: لا تظهر «مفعّلة» والخادم لم يحفظ */
    if (!r || r.success === false) throw new Error((r && r.message) || 'تعذر حفظ الاشتراك');
    toast('🔔 تم تفعيل الإشعارات على هذا الجهاز');
    $('#profile').close();
    return true;
  } catch (e) { toast((e && e.message) || 'تعذر تفعيل الإشعارات'); return false; }
}
function pushEnv() {
  const supported = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  const iosTab = !supported && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  return { supported, iosTab };
}
/* fix43 (طلب المالك): بعد أن يعرّف الفرد بنفسه يُسأل مرة واحدة على كل جهاز «هل ترغب في تفعيل الإشعارات؟».
   لا يُسأل المشترك، ولا من منع الإشعارات من متصفحه، ولا متصفح لا يدعمها. ومن تخطّى التعريف يُسأل في دخوله التالي */
let _pushAskT = null;
function schedulePushAsk(tries = 0) {
  clearTimeout(_pushAskT);
  const code = S.code;
  if (!tries) syncPush();
  _pushAskT = setTimeout(async () => {
    try { if (localStorage.getItem('almatarid_push_asked')) return; } catch (e) { return; }
    const { supported, iosTab } = pushEnv(), stop = () => !S.code || S.code !== code || !S.role || S.role === 'visitor' || S.offline;
    if (stop() || !(supported || iosTab) || (supported && Notification.permission === 'denied')) return;
    const found = supported ? await getPushSubscription() : null;
    if (stop() || (found && pushKeyIsCurrent(found))) return;
    /* لا تقاطع نافذة مفتوحة ولا كتابة */
    if (_secBusy || document.querySelector('dialog[open], .kiosk-overlay, .kids-overlay') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) { if (tries < 40) schedulePushAsk(tries + 1); return; }
    try { localStorage.setItem('almatarid_push_asked', '1'); } catch (e) { return; }
    showInfo(`<div class="push-ask">
      <h2>🔔 هل ترغب في تفعيل الإشعارات؟</h2>
      <p>يصلك تذكير مناسبات الأسرة ورسائل إدارة الموقع على هذا الجهاز، حتى والموقع مغلق.</p>
      ${iosTab ? '<p>على الآيفون والآيباد يلزم أولاً إضافة الموقع إلى الشاشة الرئيسية، ثم فتحه من أيقونته.</p>' : ''}
      <div class="row adm"><button type="button" id="pa-yes">${iosTab ? '📲 أرني الطريقة' : '🔔 نعم، فعّلها'}</button><button type="button" class="ghost" id="pa-no">ليس الآن</button></div>
      <p class="sub">يمكنك تفعيلها أو إلغاؤها لاحقاً من «المناسبات».</p>
    </div>`);
    const yes = $('#pa-yes'); yes.focus({ preventScroll: true });
    $('#pa-no').onclick = () => $('#profile').close();
    yes.onclick = async () => { if (iosTab) { openWebPushModal(); return; } yes.disabled = true; if (!await enablePush() && yes.isConnected) $('#profile').close(); };
  }, tries ? 1500 : 2500);
}
/* fix45: أين يُسمح بظهور الإشعار على هذا الجهاز، فالموقع لا يستطيع تجاوز منع الجهاز */
function pushHelp() {
  const d = pushDevice();
  return /آيفون|آيباد/.test(d) ? 'افتح: الإعدادات، ثم الإشعارات، ثم «آل مطارد»، واسمح بالإشعارات واللافتات. وأوقف وضع التركيز.'
    : /أندرويد/.test(d) ? `افتح: الإعدادات، ثم التطبيقات، ثم ${/أيقونة/.test(d) ? '«آل مطارد» (وإن لم تجده فالمتصفح)' : 'المتصفح (Chrome)'}، ثم الإشعارات، وفعّلها كلها. وأوقف «عدم الإزعاج»، واجعل بطارية المتصفح «غير مقيّدة».`
    : 'اسمح بإشعارات المتصفح من إعدادات النظام، وأوقف «عدم الإزعاج».';
}
/* fix45: تجربة على الجهاز الذي بيد المالك وحده. تفرّق بين قبول الخدمة، ووصول الإشعار إلى الجهاز، ومنع الجهاز لظهوره */
async function testPush(btn, msg) {
  const say = t => { if (msg.isConnected) msg.textContent = t; };
  btn.disabled = true; say('جارٍ إرسال التجربة إلى هذا الجهاز…');
  try {
    const sub = await getPushSubscription(); if (!sub) throw new Error('هذا الجهاز غير مشترك، فعّل الإشعارات أولاً');
    const saved = await savePush(sub); if (!saved || saved.success === false) throw new Error((saved && saved.message) || 'تعذر حفظ الاشتراك');
    const a = { p_passcode: S.code, p_endpoint: sub.endpoint }, r = await rpc('secure_test_push', a);
    if (!r || !r.success) throw new Error((r && r.message) || 'رفض الخادم');
    let x = null;
    for (let i = 0; i < 20 && msg.isConnected; i++) {
      await new Promise(ok => setTimeout(ok, 1500));
      x = await rpc('secure_test_push', { ...a, p_ref: r.ref }).catch(() => x);
      if (x && x.state === 'accepted') say('قبلته خدمة الإشعارات، وبانتظار تأكيد هذا الجهاز…');
      if (x && ['shown', 'error', 'rejected'].includes(x.state)) break;
    }
    const st = x && x.state;
    say(st === 'shown' ? '✅ وصل الإشعار إلى هذا الجهاز وسلّمه لنظام الإشعارات. إن لم تره فالجهاز يمنع ظهوره. ' + pushHelp()
      : st === 'error' ? '⚠️ وصل الإشعار ومنع الجهاز عرضه. ' + pushHelp()
      : st === 'rejected' ? `⚠️ رفضته خدمة الإشعارات (${x.code || 'بلا رد'}). ألغِ الاشتراك من هنا ثم فعّله من جديد.`
      : st === 'accepted' ? '⏳ قبلته خدمة الإشعارات ولم يصل إلى هذا الجهاز بعد. ' + pushHelp()
      : '⚠️ لم يصل رد دالة الإرسال. أعد المحاولة بعد دقيقة.');
  } catch (e) { say('⚠️ ' + (_fnMissing(e) ? 'التجربة تحتاج تحديث الخادم أولاً' : (e && e.message) || 'تعذرت التجربة')); }
  btn.disabled = false;
}
async function openWebPushModal() {
  const { supported, iosTab } = pushEnv();
  const found = supported ? await getPushSubscription() : null;
  const sub = found && pushKeyIsCurrent(found) ? found : null;
  const denied = supported && Notification.permission === 'denied';
  const status = iosTab ? 'تحتاج فتح الموقع من الشاشة الرئيسية' : !supported ? 'متصفحك لا يدعم إشعارات الويب'
    : denied ? 'ممنوعة من إعدادات هذا الجهاز ⚠️' : sub ? 'مفعّلة على هذا الجهاز ✅' : 'غير مفعّلة على هذا الجهاز';
  showInfo(`<h2>📲 إشعارات المتصفح</h2>
    <p class="sub">الحالة: <b>${esc(status)}</b></p>
    ${iosTab ? '<p style="font-size:.875rem;color:var(--txt);line-height:1.8">على الآيفون والآيباد: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»، ثم افتح الموقع من أيقونته وفعّل الإشعارات من هنا. يلزم الإصدار 16.4 أو أحدث.</p>' : ''}
    <p style="font-size:.875rem;color:var(--txt);line-height:1.7">عند تفعيلها تصلك الإشعارات التي ترسلها إدارة الموقع على هذا الجهاز حتى والموقع مغلق. الإذن يُطلب من المتصفح، ويمكن إلغاؤه في أي وقت من إعدادات المتصفح أو من هنا.</p>
    ${denied ? `<p class="wp-help">${pushHelp()}</p>` : ''}
    ${sub && !denied && S.role === 'owner' ? '<div class="row adm"><button type="button" id="wp-test">🧪 جرّب على هذا الجهاز</button></div><p id="wp-msg" class="wp-help" role="status"></p>' : ''}
    ${!supported ? '' : `<div class="row adm">
      ${sub ? '<button type="button" class="danger" id="wp-off">🔕 إلغاء الاشتراك</button>' : '<button type="button" id="wp-on">🔔 تفعيل الإشعارات</button>'}
      <button type="button" class="ghost" id="wp-close">إغلاق</button>
    </div>`}
    ${S.role === 'owner' ? '<div class="row adm"><button type="button" class="ghost" id="wp-send">📣 إرسال إشعار للمشتركين</button></div>' : ''}`);
  const sendBtn = $('#wp-send'); if (sendBtn) sendBtn.onclick = () => verifyOwner2FA(openPushSend);
  const testBtn = $('#wp-test'); if (testBtn) testBtn.onclick = () => testPush(testBtn, $('#wp-msg'));
  const closeBtn = $('#wp-close'); if (closeBtn) closeBtn.onclick = () => $('#profile').close();
  const onBtn = $('#wp-on');
  if (onBtn) onBtn.onclick = enablePush;
  const offBtn = $('#wp-off');
  if (offBtn) offBtn.onclick = async () => {
    try {
      const s = await getPushSubscription();
      try { localStorage.removeItem(PUSH_ON); localStorage.removeItem(PUSH_SYNC); } catch (e) { console.warn('[almatarid]', e); }
      if (s) {
        await s.unsubscribe();
        try { await rpc('secure_delete_push_subscription', { p_passcode: S.code, p_endpoint: s.endpoint }); } catch (e) { console.warn('[almatarid]', e); /* يبقى السجل ويُحذف عند أول إرسال فاشل */ }
      }
      toast('تم إلغاء اشتراك الإشعارات');
      $('#profile').close();
    } catch (e) { console.warn('[almatarid]', e); toast('تعذر إلغاء الاشتراك'); }
  };
}
/* fix33: إرسال إشعار من المالك. المتصفح يرسل العنوان والنص فقط، والمفاتيح في خزنة الخادم (ملف 32) */
async function openPushSend(toRem) {
  if (S.role !== 'owner') return;
  let info;
  try { info = CFG.DEMO ? { success: true, total: 3 } : await rpc('secure_push_info', { p_passcode: S.code }); }
  catch (e) { toast(_fnMissing(e) ? 'زر الإرسال يحتاج تشغيل ملفه في الخادم أولاً' : (e.message || 'تعذر الاتصال بالخادم')); return; }
  if (!info || !info.success) { toast((info && info.message) || 'تعذر جلب عدد المشتركين'); return; }
  const dev = n => n === 1 ? 'جهاز واحد' : n === 2 ? 'جهازين' : n >= 3 && n <= 10 ? `${n} أجهزة` : `${n} جهازاً`;
  const none = !info.total;
  showInfo(`<h2>📣 إرسال إشعار</h2>
    <p class="sub">${none ? 'لا يوجد جهاز مشترك بعد.' : `يصل إلى كل المشتركين الآن: <b>${dev(info.total)}</b>. لا يمكن سحبه بعد الإرسال.`}</p>
    <label class="fl">العنوان (حتى 60 حرفاً)<input id="ps-title" type="text" maxlength="60" autocomplete="off" value="🌳 شجرة آل مطارد"></label>
    <label class="fl">النص (حتى 200 حرف)<textarea id="ps-body" rows="4" maxlength="200"></textarea></label>
    <p id="ps-msg" role="status" style="font-size:.875rem;line-height:1.7;min-height:1.7em"></p>
    <div class="row adm"><button type="button" id="ps-go"${none ? ' disabled' : ''}>📣 إرسال</button></div>
    <div id="ps-rem" class="ps-rem" hidden></div>`);
  pushReminderBox().then(() => { const b = $('#ps-rem'); if (toRem === true && b) { if (b.hidden) toast('تعذر فتح بطاقة التذكير. حدّث الصفحة ثم أعد المحاولة'); else b.scrollIntoView({ block: 'end' }); } });
  const go = $('#ps-go'), msg = $('#ps-msg'), say = t => { if (msg.isConnected) msg.textContent = t; else toast(t); };
  go.onclick = async () => {
    const title = $('#ps-title').value.trim(), body = $('#ps-body').value.trim();
    if (!title || !body) { say('اكتب العنوان والنص أولاً.'); return; }
    go.disabled = true;
    if (!await confirmDlg(`إرسال هذا الإشعار إلى ${dev(info.total)}؟\n\n${title}\n${body}`)) { go.disabled = false; return; }
    if (CFG.DEMO) { say('تجربة: لم يُرسل شيء. يعمل مع القاعدة الحقيقية فقط.'); go.disabled = false; return; }
    say('جارٍ الإرسال…');
    let id;
    try { id = (await op('secure_send_push', { p_passcode: S.code, p_title: title, p_body: body }, () => {})).id; }
    catch (e) { /* انقطاع الشبكة: قد يكون وصل، فلا يُدعى إلى إعادة عمياء */
      say(e.status || !/اتصال|الاتصال/.test(e.message || '') ? '⚠️ لم يُرسل: ' + (e.message || 'رفض الخادم') : '⚠️ انقطع الاتصال، وقد يكون أُرسل. انظر جهازك قبل الإعادة.'); go.disabled = false; return; }
    /* الإرسال يتم في الخادم بعد الرد، فتُسأل النتيجة حتى نصف دقيقة */
    for (let i = 0; i < 15; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const r = await rpc('secure_push_info', { p_passcode: S.code, p_send_id: id }).catch(() => null);
      if (!r || !r.success || r.state === 'pending') continue;
      if (r.state === 'done') {
        const miss = (r.failed || 0) + (r.skipped || 0), gone = r.expired || 0;
        const base = `${r.sent ? `✅ أُرسل إلى ${dev(r.sent)}.` : '⚠️ لم يصل إلى أي جهاز.'}${gone ? ` ألغى ${dev(gone)} الاشتراك.` : ''}${miss ? ` تعذر الإرسال إلى ${dev(miss)}.` : ''}`;
        say(base);
        /* fix45: «أُرسل» تعني قبول خدمة الإشعارات. وما بعدها إيصال الأجهزة نفسها */
        let x = r;
        for (let k = 0; r.sent && r.tracked && k < 8 && msg.isConnected; k++) {
          say(base + (x.shown ? ` تأكد وصوله إلى ${dev(x.shown)}.` : ' بانتظار تأكيد الأجهزة…'));
          if (x.shown >= r.sent) break;
          await new Promise(ok => setTimeout(ok, 2000));
          const y = await rpc('secure_push_info', { p_passcode: S.code, p_send_id: id }).catch(() => null); if (y && y.state === 'done') x = y;
          if (k === 7) say(base + (x.shown ? ` تأكد وصوله إلى ${dev(x.shown)} حتى الآن.` : ' لم يؤكد أي جهاز وصوله بعد. قد يكون الجهاز مغلقاً، أو لم يفتح الموقع بعد آخر تحديث.'));
        }
      } else say(r.state === 'failed' ? '⚠️ لم يُرسل: رفضت دالة الإرسال الطلب.' : '⚠️ لم تصل نتيجة الإرسال. انظر جهازك قبل الإعادة.');
      return; /* يبقى الزر معطلاً حتى تُفتح النافذة من جديد، منعاً للتكرار */
    }
    say('⏳ أُرسل الطلب ولم تصل النتيجة بعد. انظر جهازك قبل الإعادة.');
  };
}
/* fix41: التذكير التلقائي قبل المناسبة بيوم. الخادم يرسله (ملف 37)، وهنا التشغيل والإيقاف وحالته فقط */
async function pushReminderBox() {
  const box = $('#ps-rem'); if (!box) return;
  let r;
  try { r = CFG.DEMO ? { success: true, enabled: false, next: { title: '🔔 غداً: اجتماع الأسرة', body: 'الخميس 29 يوليو، الساعة 9:00 صباحاً', send_at: '2027-07-28T15:00:00Z' } } : await rpc('secure_get_event_reminder', { p_passcode: S.code }); }
  catch (e) { if (!_fnMissing(e) && box.isConnected) { box.hidden = false; box.textContent = '⚠️ تعذر جلب حالة التذكير التلقائي.'; } return; } /* قبل تشغيل ملفه: لا يظهر شيء */
  if (!r || !r.success || !box.isConnected) return;
  const when = x => new Date(x).toLocaleString(dloc('ar-u-ca-gregory-nu-latn'), { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const draw = () => {
    box.hidden = false;
    box.innerHTML = `<h3>⏰ التذكير التلقائي <span class="ps-st${r.enabled ? ' on' : ''}">${r.enabled ? 'يعمل' : 'متوقف'}</span></h3>
      <p class="sub">إشعار لكل المشتركين قبل كل مناسبة بيوم، الساعة 6 مساءً.</p>
      ${r.hidden ? '<p class="sub">⚠️ قسم المناسبات مخفي عن الأفراد، فلن يُرسل تذكير حتى تُظهره.</p>' : ''}
      ${r.next ? `<div class="ps-next"><b>${esc(r.next.title)}</b><span>${esc(r.next.body)}</span><small>${r.enabled && !r.hidden ? 'يُرسل' : 'موعده لو كان يعمل'}: ${esc(when(r.next.send_at))}</small></div>` : '<p class="sub">لا توجد مناسبة قادمة.</p>'}
      ${r.last ? `<p class="sub">آخر تذكير: ${esc(r.last.title)}، ${esc(when(r.last.at))}</p>` : ''}
      <div class="row adm"><button type="button" class="ghost" id="ps-rem-go">${r.enabled ? '⏸️ إيقاف التذكير' : '▶️ تشغيل التذكير'}</button></div>`;
    $('#ps-rem-go').onclick = async e => {
      const b = e.currentTarget, on = !r.enabled; b.disabled = true;
      if (on && !await confirmDlg('تشغيل التذكير التلقائي؟\nيصل إشعار لكل المشتركين قبل كل مناسبة بيوم دون أن تضغط شيئاً، وتوقفه من هنا متى شئت.')) { b.disabled = false; return; }
      try { r = CFG.DEMO ? { ...r, enabled: on } : await op('secure_set_event_reminder', { p_passcode: S.code, p_enabled: on }, () => {}); toast(on ? '⏰ التذكير التلقائي يعمل الآن' : 'أُوقف التذكير التلقائي'); }
      catch (x) { toast('⚠️ لم يُحفظ: ' + (x.message || 'رفض الخادم')); }
      if (box.isConnected) draw();
    };
  };
  draw();
}
$('#m-push-send').onclick = menuClose(() => verifyOwner2FA(openPushSend));
$('#m-push-rem').onclick = menuClose(() => verifyOwner2FA(() => openPushSend(true)));
const mWebPush = $('#m-web-push');
if (mWebPush) mWebPush.onclick = menuClose(() => openWebPushModal());

/* ============================================================
   78) صفحة أصل لقب «آل مطارد» — معناه وتاريخه وأول من حمله
   ============================================================ */

const mSurnameOrigin = $('#m-surname-origin');
if (mSurnameOrigin) {
  mSurnameOrigin.onclick = menuClose(() => openSurnameOriginPage());
}

/* ============================================================
   79) طلب مساعدة من الأقارب (تصوير وثيقة أو معلومة)
   ============================================================ */

const mHelpRequests = $('#m-help-requests');
if (mHelpRequests) {
  mHelpRequests.onclick = menuClose(() => openRelativesHelpBoard());
}

/* ============================================================
   80) ألبوم صور العضو مرتب حسب الحدث أو السنة
   ============================================================ */

/* fix04: الألبوم — الصورة تُصغَّر (1280 بكسل، JPEG) قبل الحفظ، وحد 40 صورة و3.5 ميجابايت للألبوم (حد الخادم 4)،
   وامتلاء التخزين يُبلَّغ ولا يُدّعى النجاح. نسخة الخادم في الذاكرة لا على الجهاز (familyMem). */
function shrinkDataUrl(url, max = 1280, q = 0.8) {
  return new Promise(res => {
    if (!/^data:image\//.test(url || '')) return res(url);
    const img = new Image();
    img.onload = () => {
      try {
        let m = max, out = url;
        for (let step = 0; step < 4; step++) { /* حتى ~350 كيلوبايت: جودة أقل ثم أبعاد أصغر */
          const k = Math.min(1, m / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const o = c.toDataURL('image/jpeg', step ? Math.max(0.5, q - 0.15 * step) : q);
          if (o.length < out.length) out = o;
          if (out.length <= 480000) break; /* base64 ≈ 350 كيلوبايت */
          m = Math.round(m * 0.8);
        }
        res(out);
      } catch (e) { console.warn('[almatarid]', e); res(url); }
    };
    img.onerror = () => res(url);
    img.src = url;
  });
}
/* fix26: ملف ليس صورة (أو صيغة لا يفتحها المتصفح) كان يُحفظ كما هو أو يُهمل بلا رسالة */
const readImage = file => new Promise(res => {
  const bad = () => { toast('⚠️ الملف ليس صورة يستطيع المتصفح فتحها — اختر JPG أو PNG'); res(null); }, rd = new FileReader();
  rd.onerror = bad; rd.onload = () => { const img = new Image(); img.onload = () => res(rd.result); img.onerror = bad; img.src = rd.result; }; rd.readAsDataURL(file);
});
const albumRead = id => { const l = familyRead('almatarid_album_' + id, []); return objs(l).map(x => ({ ...x })); }; /* نسخ العناصر لا مراجعها — وإلا عُدّل الأساس نفسه فلا يُرسل شيء */
async function albumAdd(memberId, entry) {
  const key = 'almatarid_album_' + memberId;
  entry.url = await shrinkDataUrl(entry.url);
  const album = albumRead(memberId); /* fix26: تُقرأ بعد التصغير لا قبله — وإلا حذف الحفظ ما أضافه غيرك أثناءه */
  if (album.length >= 40) { toast('⚠️ الألبوم بلغ حده (40 صورة) — لا يتسع لصورة جديدة'); return false; }
  album.push(entry);
  const json = JSON.stringify(album);
  if (new TextEncoder().encode(json).length > 3500000) { toast('⚠️ حجم الألبوم تجاوز المسموح (3.5 ميجابايت) — لم تُحفظ الصورة'); return false; }
  try { localStorage.setItem(key, json); } catch (e) { console.warn('[almatarid]', e); toast('⚠️ مساحة التخزين على الجهاز ممتلئة — لم تُحفظ الصورة'); return false; }
  return true;
}

/* ---------- 81-82) تحسين الصور وقياس الصورة: في js/photo-tools.js، يُحمَّل عند أول فتح (fix46) ---------- */
let _photoTools = null;
function photoTools() {
  return _photoTools || (_photoTools = new Promise((res, rej) => {
    const app = document.querySelector('script[src*="js/app.js"]'), s = document.createElement('script');
    s.src = 'js/photo-tools.js' + (app && app.src.includes('?') ? app.src.slice(app.src.indexOf('?')) : '');
    s.onload = () => res(); s.onerror = () => { _photoTools = null; s.remove(); rej(new Error('photo-tools')); };
    document.head.appendChild(s);
  }));
}
const photoToolsFailed = e => { console.warn('[almatarid]', e); toast('تعذر تحميل أداة الصور — تأكد من الاتصال وأعد المحاولة'); };
function openAiPhotoRestoreModal(url, memberId) { photoTools().then(() => photoRestoreModal(url, memberId), photoToolsFailed); }
function openPhotoAnalysisModal(url, memberId) { photoTools().then(() => photoMeasureModal(url, memberId), photoToolsFailed); }

/* ---------- 83) قراءة بيانات الصور وعرض مكانها على الخريطة (فرع تجربة) ---------- */

// Convert GPS (lat, lng) to SVG coordinates on Saudi map viewBox="0 0 600 520"

/* ---------- 84) نسخ الوثائق الخطية والتسجيلات إلى نص قابل للبحث (فرع تجربة) ---------- */

/* ---------- 85) قبور ومدافن العائلة - المواقع فقط (فرع تجربة) ---------- */

/* ---------- 86) مشاركة الشجرة وبطاقة العضو برمز QR مع كود (فرع تجربة) ---------- */

/* fix26: رابط بطاقة العضو ورمزه (?p=) كانا يفتحان الصفحة الرئيسية لا بطاقته — تُفتح مرة واحدة بعد الدخول وإغلاق ما فوقها */
let _linkedId = new URLSearchParams(location.search).get('p'), _linkedEv = new URLSearchParams(location.search).get('ev');
/* fix81: رابط الإشعار (?ev= لمناسبة، ?p= لفرد) يفتح موضوعه، والنافذة مفتوحة أو مغلقة */
const whenFree = go => { const d = document.querySelector('dialog[open]'); if (d) d.addEventListener('close', () => setTimeout(() => whenFree(go), 200), { once: true }); else if (_secBusy) setTimeout(() => whenFree(go), 200); else go(); };
function openLinkedEvent() {
  if (!_linkedEv || !S.members.length) return;
  const id = _linkedEv; _linkedEv = null;
  try { const u = new URL(location.href); u.searchParams.delete('ev'); history.replaceState(null, '', u); } catch (e) { console.warn('[almatarid]', e); }
  setTimeout(() => whenFree(() => { const ev = (S.events || []).find(x => String(x.id) === id); if (ev) evDetails(ev); else toast('المناسبة لم تعد موجودة'); }), 600);
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'open-url') return;
  try { const u = new URL(e.data.url, location.href); if (u.origin !== location.origin) return; _linkedId = u.searchParams.get('p'); _linkedEv = u.searchParams.get('ev'); openLinkedMember(); openLinkedEvent(); } catch (x) { console.warn('[almatarid]', x); }
});
function openLinkedMember() {
  openLinkedEvent();
  if (!_linkedId || !S.members.length) return;
  const id = _linkedId; _linkedId = null;
  try { const u = new URL(location.href); u.searchParams.delete('p'); history.replaceState(null, '', u); } catch (e) { console.warn('[almatarid]', e); }
  if (!S.byId.has(id)) { toast('العضو المطلوب في الرابط غير موجود في الشجرة'); return; }
  const go = () => { const d = document.querySelector('dialog[open]'); if (d) d.addEventListener('close', () => setTimeout(go, 200), { once: true }); else if (S.byId.has(id)) profile(id); };
  setTimeout(go, 600);
}

/* ---------- 87) روابط دعوة شخصية تحمل اسم المدعو (فرع تجربة) ---------- */
function checkPersonalInvitation() {
  try {
    const params = new URLSearchParams(window.location.search);
    const guest = params.get('inv_to') || params.get('inv_guest');
    if (!guest) return;
    const title = params.get('inv_title') || 'ابن العم الكريم';
    const ev = params.get('inv_ev') || 'شجرة وتاريخ العائلة';
    const host = params.get('inv_from') || 'أسرة آل مطارد';
    const note = (params.get('inv_msg') || '').slice(0, 300); /* fix87: نص من الرابط — يُعرض مهرَّباً ومعنوناً أنه من صاحب الدعوة */

    // Show welcoming banner or dialog
    const welcomeHtml = `
      <div class="pinv-welcome-banner" style="max-width:550px;text-align:center">
        <div style="font-size:2rem;margin-bottom:6px">🌿 💌 🌿</div>
        <h3 style="margin:0 0 6px 0;color:var(--gold);font-size:1.25rem">
          أهلاً وسهلاً بك يا ${esc(title)} / ${esc(guest)}
        </h3>
        <p style="margin:0 0 10px 0;font-size:.875rem;color:var(--txt);line-height:1.6">
          يتشرف ${esc(host)} بدعوتكم الكريمة للاطلاع على <b>${esc(ev)}</b> في موقع شجرة عائلة آل مطارد المباركة.
        </p>
        ${note ? `<p style="margin:0 0 10px;font-size:.875rem;color:var(--txt);line-height:1.6;white-space:pre-wrap"><span style="color:var(--mut)">رسالة صاحب الدعوة:</span>\n${esc(note)}</p>` : ''}
        <div style="display:flex;justify-content:center;gap:8px;margin-top:10px">
          <button type="button" class="fstats-btn" data-m04="close-profile" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 16px;font-size:.875rem">
            تصفح الشجرة الآن 🌳
          </button>
        </div>
      </div>
    `;
    showInfo(welcomeHtml);
  } catch (e) {
    console.warn('Invitation check error:', e);
  }
}

/* ---------- 88) لوحة أخبار العائلة ومنشورات الأقارب (فرع تجربة) ---------- */

/* ---------- 89) تصويت العائلة على القرارات (فرع تجربة) ---------- */

/* ---------- 90) دليل مهن وأعمال أفراد العائلة (فرع تجربة) ---------- */

/* ---------- 91) رسائل موقوتة من كبار العائلة (فرع تجربة) ---------- */

// Builds life-story milestones from RECORDED data only — no invented facts:
// no guessed birthplace, no education/Quran claims, no fabricated testimonials.
// d = {father, mother, wives, kids, husband, lh, isVisitor}

/* ---------- 93) صفحة «قصة حياة» ومحطات العمر لكل فرد (فرع تجربة) ---------- */

/* ---------- 94) قصص ومأثورات أفراد العائلة المكتوبة (فرع تجربة) ---------- */

/* ---------- 95) قواعد العائلة وتراجم أعلامها (فرع تجربة) ---------- */
/* ---------- 39أ) ميثاق وقواعد العائلة — قسم مستقل (الجولة 10: فُصل عن التراجم بقرار المالك 2026-11-25) ---------- */

/* ---------- 39ب) تراجم أعلام ورجالات آل مطارد — قسم مستقل (الجولة 10: فُصل عن الميثاق بقرار المالك 2026-11-25) ---------- */

/* ---------- 96) مجلس العائلة - الأعضاء والأمناء والقرارات (فرع تجربة) ---------- */

/* ---------- 97) صندوق العائلة التكافلي والخيري (فرع تجربة) ---------- */

/* ---------- 97ب) أمانة الصندوق والقطّية السنوية (fix05 — SQL 19) ----------
   الصندوق والقطّية بيد أمين الصندوق وحده: هو من يعدّل ويذكّر، ومن يعيّنه يطّلع قراءةً، والمالك لا يرى إلا إن سمح الأمين.
   الحكم في الخادم (get_fund_control / _fund_access)؛ الواجهة تعكسه فقط. */

/* ---------- 98) شجرة فارغة قابلة للطباعة والتعبئة يدوياً (فرع تجربة) ---------- */

/* ---------- 99) تقارير جاهزة: فرع كامل، قائمة جيل، سجل الأماكن (فرع تجربة) ---------- */

/* ---------- تصدير GEDCOM 5.5.1 (E-02) ---------- */

/* ---------- 100) تصدير الشجرة كصورة PNG أو ملف SVG (فرع تجربة) ---------- */

/* fix12: Escape يغلق وضع العرض العائلي ووضع الأطفال عبر زرّي خروجهما نفسيهما — كان يبحث عن #kiosk-overlay/#kids-overlay
   والطبقتان بصنف لا بمعرّف، فلا يُغلق شيء؛ والنقر على زر الخروج يوقف مؤقتي الشرائح والساعة ويخرج من ملء الشاشة كالمعتاد.
   (في ملء الشاشة يستهلك المتصفح أول Escape للخروج منه، والثاني يغلق.) */
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; /* fix85: Escape في نافذة فوق الطبقة يغلقها وحدها */
  const x = document.querySelector('.kiosk-overlay #btn-kiosk-exit') || document.querySelector('.kids-overlay #btn-kids-exit');
  if (x) { e.preventDefault(); x.click(); return; }
  /* fix13: قائمة الأقسام (details) لا يغلقها Escape أصلاً — تُغلق إن لم تكن فوقها نافذة */
  if (document.querySelector('dialog[open]')) return;
  const menu = document.querySelector('details.more[open]');
  if (menu) { e.preventDefault(); menu.open = false; const s = menu.querySelector('summary'); if (s) s.focus(); }
});

/* fix26: ما يُنقر بالفأرة يُفعَّل بـEnter والمسافة — صفوف «الأقسام» وبطاقات الأرشيف وغيرها كانت طريقاً مسدوداً بلوحة المفاتيح */
document.addEventListener('keydown', e => {
  if ((e.key !== 'Enter' && e.key !== ' ') || e.defaultPrevented || !e.target.matches || !e.target.matches('[role="button"][tabindex]:not(button):not(a)')) return;
  e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
});
/* fix26: لوحة المفاتيح لا تفقد موضعها بعد إعادة الرسم — كل تصفية أو تفاعل أو فتح فرع يستبدل العنصر، فكان التركيز يقفز إلى أول الصفحة
   أو زر الإغلاق وحقل البحث يفقد المؤشر بعد أول حرف. يُعرَف العنصر بعد الرسم بمعرّفه أو سمات data- أو نصه. */
const focusMark = el => {
  const root = ['#profile-body', '#nodes', '#tree', '#event', '#newsbar'].find(s => el.closest(s)); if (!root || el.matches(root)) return null;
  const data = [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  return { el, root, tag: el.tagName, sel: el.id ? '#' + CSS.escape(el.id) : data ? el.tagName + data : '', text: el.textContent.trim().slice(0, 40), caret: null };
};
function focusKeep(m = _focusAt) {
  const root = m && document.querySelector(m.root); if (!root) return false;
  const el = (m.sel && root.querySelector(m.sel)) || (m.text && [...root.querySelectorAll(m.tag)].find(x => x.textContent.trim().slice(0, 40) === m.text)); if (!el) return false;
  const caret = m.caret; el.focus({ preventScroll: true });
  if (caret != null && el.setSelectionRange) try { el.setSelectionRange(caret, caret); } catch (e) { /* حقل بلا مؤشر */ }
  return document.activeElement === el;
}
document.addEventListener('focusin', e => { const inDlg = x => !!x.closest('dialog'); if (_focusAt && inDlg(e.target) && !inDlg(_focusAt.el)) _focusOpener = _focusAt; _focusAt = focusMark(e.target); });
document.addEventListener('input', e => { if (_focusAt && _focusAt.el === e.target) try { _focusAt.caret = e.target.selectionStart; } catch (x) { /* حقل بلا مؤشر */ } }, true);
document.addEventListener('focusout', e => queueMicrotask(() => { if (_focusAt && _focusAt.el === e.target && e.target.isConnected && document.activeElement !== e.target) _focusAt = null; }));
{ const lost = () => { const a = document.activeElement; return !a || a === document.body || a.tagName === 'DIALOG'; };
  const ob = new MutationObserver(() => { if (_focusAt && !_focusAt.el.isConnected && lost() && !focusKeep() && _focusAt && _focusAt.root === '#profile-body' && $('#profile').open) $('#profile-x').focus({ preventScroll: true }); });
  ['#profile-body', '#nodes', '#tree', '#event', '#newsbar'].forEach(s => { const x = $(s); if (x) ob.observe(x, { childList: true, subtree: true }); });
  /* نافذة أُغلقت وفاتحها استُبدل أو اختفى: إلى نظيره بعد الرسم، وإلا إلى زر «الأقسام» */
  document.addEventListener('close', e => { if (e.target.tagName === 'DIALOG') setTimeout(() => {
    if (!lost() || document.querySelector('dialog[open], .kiosk-overlay, .kids-overlay')) return;
    const m = _focusOpener, s = document.querySelector('details.more > summary'); _focusOpener = null;
    if (!(m && focusKeep(m)) && s && s.offsetParent) s.focus({ preventScroll: true });
  }); }, true); }

/* fix14: طبقتا العرض العائلي ووضع الأطفال مشروطتان كالنوافذ — كان Tab يتسلل إلى أزرار الشجرة المحجوبة خلفهما
   (Enter عليها يفتح نوافذ لا تُرى خلف الطبقة). الخلفية inert ما دامت طبقة مفتوحة، والتركيز يبدأ داخلها ويعود إلى موضعه بعدها. */
let _ovFocusBack = null;
new MutationObserver(() => {
  const ov = document.querySelector('body > .kiosk-overlay, body > .kids-overlay');
  for (const el of document.body.children) if (el !== ov && !el.matches('dialog, #toast, script, style')) el.inert = !!ov;
  if (ov && !ov.contains(document.activeElement)) { if (!_ovFocusBack) _ovFocusBack = document.activeElement; const f = ov.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  if (!ov && _ovFocusBack) { const b = _ovFocusBack; _ovFocusBack = null; if (b && b.isConnected && b.focus) b.focus({ preventScroll: true }); }
}).observe(document.body, { childList: true });

/* fix14: حارس الدور عند النقر لبنود MENU_ONLY أيضاً — الإخفاء وحده كان يترك اللوحة تُفتح بنقرة برمجية
   (تدقيق الأدوار: «مسؤولو الفروع» بزر «➕ تعيين مسؤول لفرع» لزائر). الخادم يرفض الكتابة أصلاً؛ هذا يمنع الواجهة. */
for (const [sel, ok] of Object.entries(MENU_ONLY)) {
  const b = $(sel); if (!b || typeof b.onclick !== 'function') continue;
  const f = b.onclick;
  b.onclick = function (e) { if (!ok()) { const m = this.closest('.more'); if (m) m.open = false; toast('هذا القسم ليس ضمن صلاحيتك'); return; } return f.call(this, e); };
}
