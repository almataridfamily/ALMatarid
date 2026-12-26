// كل التواصل مع Supabase يمر من هنا. لا قراءة ولا كتابة مباشرة على الجداول.
async function rpc(name, args, ms = 15000) { /* ms: مهلة أطول لما هو كبير (القصص الصوتية) */
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  let res;
  try {
    res = await fetch(`${CFG.URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: CFG.KEY, Authorization: `Bearer ${CFG.KEY}`, 'Content-Type': 'application/json' },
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
async function storagePhotos(body, rpcName, args, ms = 30000) {
  const field = body.event ? 'url' : 'photo', ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(`${CFG.URL}/functions/v1/family-photos`, {
      method: 'POST', headers: { apikey: CFG.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal
    });
    if (res.status === 403) return await res.json(); /* رمز مرفوض أو مقفول: القاعدة ترفضه كذلك */
    if (!res.ok) throw new Error(`family-photos: ${res.status}`);
    const out = await res.json(), mine = `${CFG.URL}/storage/v1/object/sign/`;
    out.items = await Promise.all((out.items || []).map(async x => {
      if (!String(x[field] || '').startsWith(mine)) return x;
      const img = await fetch(x[field], { cache: 'no-store', signal: ctl.signal });
      if (!img.ok) throw new Error(`photo: ${img.status}`);
      const blob = await img.blob();
      return { ...x, [field]: await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob); }) };
    }));
    return out;
  } catch (e) {
    console.warn('[almatarid] صور الحاوية تعذّرت، تُقرأ من القاعدة', e);
    return rpc(rpcName, args);
  } finally { clearTimeout(timer); }
}
