// كل التواصل مع Supabase يمر من هنا. لا قراءة ولا كتابة مباشرة على الجداول.
/* fix84: رمز «الجهاز المعروف» يمنحه الخادم بعد دخول صحيح، فلا تقفله أخطاء غيره على الشبكة نفسها. ليس رمز دخول، فيبقى بعد الخروج */
const DEV_KEY = 'almatarid_device';
const devGet = () => { try { const t = localStorage.getItem(DEV_KEY) || ''; return /^[0-9a-f]{64}$/.test(t) ? t : ''; } catch (e) { return ''; } };
const devSet = t => { if (/^[0-9a-f]{64}$/.test(t || '')) try { localStorage.setItem(DEV_KEY, t); } catch (e) { /* التخزين ممنوع */ } };
/* fix84: app_open يفحص الرمز مرة ويعيد ردود النداءات التي تلي الدخول؛ يُقرأ كل رد من هنا مرة واحدة، لثوانٍ، وبالوسائط نفسها. وأي كتابة تمسحها */
const _pre = new Map();
function rpcPrime(want, calls) { _pre.clear(); const until = Date.now() + 20000; for (const [n, a] of Object.entries(want)) if (calls && n in calls) _pre.set(n, { key: JSON.stringify(a), v: calls[n], until }); }
async function rpc(name, args, ms = 15000) { /* ms: مهلة أطول لما هو كبير (القصص الصوتية) */
  if (/^(secure_|submit_|open_)/.test(name)) _pre.clear();
  const pre = _pre.get(name);
  if (pre) { _pre.delete(name); if (Date.now() < pre.until && pre.key === JSON.stringify(args || {})) return pre.v; }
  const ctl = new AbortController(), dev = devGet();
  const timer = setTimeout(() => ctl.abort(), ms);
  let res;
  try {
    res = await fetch(`${CFG.URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: CFG.KEY, Authorization: `Bearer ${CFG.KEY}`, 'Content-Type': 'application/json', ...(dev ? { 'x-alm-device': dev } : {}) },
      body: JSON.stringify(args || {}),
      signal: ctl.signal
    });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بالخادم، حاول مرة أخرى');
    throw new Error('تعذر الاتصال بالخادم، تحقق من اتصال الإنترنت وحاول مجدداً'); /* ann61: ترجمة خطأ الشبكة بدل TypeError الإنجليزي */
  } finally { clearTimeout(timer); }
  if (!res.ok) { const e = await res.json().catch(() => ({})); const err = new Error(e.message || `${name}: ${res.status}`); err.code = e.code || ''; err.status = res.status; throw err; }
  return res.json();
}

/* fix76: صور الأسرة من حاوية Supabase خاصة بروابط مؤقتة. دالة family-photos تطبق قواعد get_photos و get_event_media نفسها،
   وتُجلب كل صورة من رابطها فور وصوله، فتبقى في الصفحة كما كانت (بطاقات وتصدير). إن تعذّرت الدالة تُقرأ الأصول من القاعدة. */
/* fix80: ما نُزّل يبقى في ذاكرة النافذة بمسار ملفه (والمسار من بصمة محتواه)، فلا يُنزَّل ثانية إلا الجديد والمتغير. كانت كل الصور تُنزَّل كل 90 ثانية.
   fallback: القراءة من القاعدة تجلب الصور كلها، فتُترك لأول تحميل وحده. صورة واحدة متعثرة لا تُسقط البقية وتُعاد مع التحديث التالي. */
const _photoMem = new Map();
async function storagePhotos(body, rpcName, args, { ms = 30000, fallback = true } = {}) {
  const field = body.event ? 'url' : 'photo', ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(`${CFG.URL}/functions/v1/family-photos`, {
      method: 'POST', headers: { apikey: CFG.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal
    });
    if (res.status === 403) return await res.json(); /* رمز مرفوض أو مقفول: القاعدة ترفضه كذلك */
    if (!res.ok) throw new Error(`family-photos: ${res.status}`);
    const out = await res.json(), mine = `${CFG.URL}/storage/v1/object/sign/`;
    const get = async u => {
      const img = await fetch(u, { cache: 'no-store', signal: ctl.signal });
      if (!img.ok) throw new Error(`photo: ${img.status}`);
      const blob = await img.blob();
      return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
    };
    const used = new Set(), src = out.items || [];
    const items = await Promise.all(src.map(async x => {
      const u = String(x[field] || ''); if (!u.startsWith(mine)) return x;
      const k = u.slice(mine.length).split('?')[0]; used.add(k);
      if (!_photoMem.has(k)) try { _photoMem.set(k, await get(u).catch(() => get(u))); } catch (e) { out.partial = true; return null; }
      return { ...x, [field]: _photoMem.get(k) };
    }));
    out.items = items.filter(Boolean);
    if (src.length && !out.items.length) throw new Error('photos: none');
    const own = k => (/\/e\//.test(k) ? 'e' : 'm') === (body.event ? 'e' : 'm');
    if (!body.event) { for (const k of [..._photoMem.keys()]) if (own(k) && !used.has(k)) _photoMem.delete(k); } /* صورة حُذفت أو استُبدلت */
    else { const old = [..._photoMem.keys()].filter(k => own(k) && !used.has(k)); while (old.length > 40) _photoMem.delete(old.shift()); } /* صور المناسبات: آخر ما فُتح فقط */
    return out;
  } catch (e) {
    if (!fallback) throw e;
    console.warn('[almatarid] صور الحاوية تعذّرت، تُقرأ من القاعدة', e);
    return rpc(rpcName, args);
  } finally { clearTimeout(timer); }
}
