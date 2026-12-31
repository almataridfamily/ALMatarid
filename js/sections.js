/* الأقسام التي لا تُفتح مع الصفحة — تُجلب من app.js عند أول فتح (fix89). كل ما هنا دوال وثوابت تخص قسمها وحده؛
   ما يُنفَّذ عند التحميل أو تُستعمل نتيجته خارج القسم باقٍ في app.js. */

/* ---------- مساعد الأنساب والقرابة الذكي (فرع تجربة) ---------- */
function openAiKinAssistant() {
  const html = `
    <div class="ai-kin-wrap">
      <div class="ai-kin-header">
        <span style="font-size:1.4rem">🤖</span>
        <div>
          <h2>بحث القرابة</h2>
          <p class="sub" style="margin:0">اكتب سؤالك بالاسم: القرابة بين شخصين، الأبناء، الإخوة، النسب</p>
        </div>
      </div>

      <div class="ai-quick-pills">
        <button type="button" class="ai-pill" data-ask="من هو الجد الأكبر للأسرة؟">👑 من هو الجد الأكبر؟</button>
        <button type="button" class="ai-pill" data-ask="من هم أصحاب الشارات والدكاترة بالأسرة؟">🏅 أصحاب الشارات</button>
        <button type="button" class="ai-pill" data-ask="من هم أفراد الأسرة في النماص؟">📍 أفراد النماص</button>
        <button type="button" class="ai-pill" data-ask="كم عدد أفراد الأسرة وعدد الأجيال؟">📊 عدد الأسرة والأجيال</button>
      </div>

      <div id="ai-chat-box" class="ai-kin-chat">
        <div class="ai-msg bot">
          <div>أهلاً بك يا ابن العم في <b>بحث القرابة لآل مطارد</b>! 🌿</div>
          <div style="font-size:.875rem;color:var(--mut);margin-top:4px">
            يمكنك سؤالي مثلاً:<br>
            • «ما هي صلة القرابة بين سالم وفهد؟»<br>
            • «من هم أبناء فلان بن فلان؟»<br>
            • «ما هو نسب عبدالله حتى الجد الأكبر؟»<br>
            • «من هم إخوان محمد بن خالد؟»
          </div>
        </div>
      </div>

      <form id="ai-input-form" class="ai-input-row" autocomplete="off">
        <input type="text" id="ai-query-input" placeholder="اكتب سؤالك هنا بالعربية واضغط Enter…" />
        <button type="submit">إرسال 🚀</button>
      </form>
    </div>`;

  showInfo(html);

  const form = $('#ai-input-form');
  const input = $('#ai-query-input');
  const chat = $('#ai-chat-box');
  if (!form || !input || !chat) return;

  function appendMsg(text, isUser = false, toolsHtml = '') {
    const d = document.createElement('div');
    d.className = `ai-msg ${isUser ? 'user' : 'bot'}`;
    d.innerHTML = `<div>${text}</div>${toolsHtml ? `<div class="ai-msg-tools">${toolsHtml}</div>` : ''}`;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
  }

  /* fix46: أطول اسم مطابق بحدود الكلمات؛ وما طابق أكثر من شخص يُسأل عنه بدل التخمين */
  function kinMentions(words) {
    const STOP = new Set(['من', 'هو', 'هي', 'هم', 'ما', 'ماهو', 'ماهي', 'كم', 'عدد', 'في', 'بين', 'و', 'حتي', 'الي', 'صله', 'قرابه', 'القرابه', 'يقرب', 'نسب', 'سلسله', 'ابناء', 'بنات', 'اولاد', 'عيال', 'ذريه', 'اخو', 'اخوان', 'اخوه', 'اخوات', 'اخ', 'اخت', 'جد', 'الجد', 'الاكبر', 'ابو', 'اب', 'والد', 'عم', 'خال', 'الاسره', 'العائله', 'افراد']);
    const keys = new Map(), add = (k, m) => { const n = stripKin(norm(k || '')); if (!n || STOP.has(n)) return; if (!keys.has(n)) keys.set(n, new Map()); keys.get(n).set(m.id, m); };
    let max = 1;
    for (const m of S.members) {
      if (m.name_masked) continue;
      const chain = [];
      for (let p = m; p && chain.length < 7; p = S.byId.get(p.father_id)) { chain.push(firstPart(p)); add(chain.join(' '), m); }
      add(m.full_name, m); add(m.nickname, m);
    }
    for (const k of keys.keys()) max = Math.max(max, k.split(' ').length);
    const found = [];
    for (let i = 0; i < words.length;) {
      let hit = null;
      for (let n = Math.min(max, words.length - i); n > 0 && !hit; n--) {
        const part = words.slice(i, i + n), text = part.join(' ');
        const list = keys.get(text) || (/^[ول]/.test(text) && !STOP.has(text) ? keys.get(text.slice(1)) : null);
        if (list) hit = { n, text: part.join(' '), list: [...list.values()] };
      }
      if (hit) { found.push(hit); i += hit.n; } else i++;
    }
    return found;
  }

  function answerQuestion(query) {
    const qRaw = query.trim();
    if (!qRaw) return;
    const qNorm = stripKin(norm(qRaw.replace(/[؟?!.,،؛:«»"()]/g, ' ')));
    const words = qNorm.split(' '), has = (...w) => w.some(x => words.includes(x));
    const mentions = kinMentions(words);
    const wantsMat = has('خال', 'خاله', 'خالته', 'خاله؟', 'اخوال', 'خوال', 'زوج', 'زوجه', 'زوجته', 'زوجها', 'ام', 'امه', 'والدته', 'نسيب', 'صهر', 'رحيم');
    const twice = mentions.find(x => x.list.length > 1);
    if (twice) return appendMsg(`أيّهم تقصد بـ«${esc(twice.text)}»؟ (${twice.list.length} أشخاص) — أعد السؤال بالاسم مع اسم الأب والجد.`, false, twice.list.slice(0, 20).map(m => `<button class="nl" data-so="${esc(m.id)}">${esc(cardLongName(m))} <small>${T('genWord')} ${gen(m)}</small></button>`).join(''));
    const uniqueMatched = [...new Map(mentions.map(x => [x.list[0].id, x.list[0]])).values()];
    if (wantsMat) return appendMsg(kinMatAnswer(uniqueMatched, has), false, uniqueMatched.slice(0, 2).map(nameBtn).join(''));

    // 1. السؤال عن صلة القرابة بين شخصين
    if (uniqueMatched.length >= 2 || (qNorm.includes('قراب') || qNorm.includes('يقرب') || qNorm.includes('صله') || qNorm.includes('بين'))) {
      if (uniqueMatched.length >= 2) {
        const a = uniqueMatched[0], b = uniqueMatched[1];
        const r1 = relation(a, b);
        const r2 = relation(b, a);
        if (r1) {
          const ancTxt = r1.L ? `<br>🔗 <b>الجد المشترك:</b> ${esc(r1.L.full_name)} (الجيل ${gen(r1.L)}).` : '';
          const reply = `✨ <b>صلة القرابة:</b><br>• ${kinLine(esc(a.full_name), esc(b.full_name), r1)}.<br>• ${kinLine(esc(b.full_name), esc(a.full_name), r2)}.${ancTxt}`;
          const tools = `${nameBtn(a)}${nameBtn(b)}`;
          return appendMsg(reply, false, tools);
        } else {
          return appendMsg(`لم أجد جداً مشتركاً مباشراً في خط الآباء بين <b>${esc(a.full_name)}</b> و <b>${esc(b.full_name)}</b>.`);
        }
      }
    }

    // 2. السؤال عن الجد الأكبر أو المؤسس
    if (!uniqueMatched.length && (qNorm.includes('جد الاكبر') || qNorm.includes('مؤسس') || qNorm.includes('اصل العائله'))) {
      const roots = S.roots || [];
      const reply = `👑 <b>الجد الأكبر والأساس لشجرة الأسرة:</b><br>${roots.map(r => `• <b>${esc(r.full_name)}</b> (الجيل الأول) — ذريته تشكل ركيزة الأسرة في بني عمرو.`).join('<br>')}<br>تمتد الشجرة اليوم عبر <b>${Math.max(1, ...S.members.map(gen))} أجيال</b> موثقة.`;
      return appendMsg(reply, false, roots.map(nameBtn).join(''));
    }

    // 3. السؤال عن أصحاب الشارات والدكاترة
    if (!uniqueMatched.length && (qNorm.includes('شاره') || qNorm.includes('شارات') || qNorm.includes('دكتور') || qNorm.includes('مهندس') || qNorm.includes('شرف') || qNorm.includes('انجاز'))) {
      const badged = S.members.filter(m => m.achievement_badge && !m.badge_is_job);
      if (badged.length) {
        const reply = `🏅 <b>أصحاب الشارات التقديرية والإنجازات بالأسرة (${badged.length}):</b><br>تفتخر الأسرة بنخبة من المتميزين علمياً ومهنياً:`;
        return appendMsg(reply, false, badged.map(nameBtn).join(''));
      } else {
        return appendMsg('لم تُسجل شارات بعد في لوحة الشرف.');
      }
    }

    // 4. السؤال عن مدينة معينة (مثل النماص، بيشة، الرياض...)
    for (const c of CITIES) {
      const cw = stripKin(norm(c)), pad = ' ' + qNorm + ' ';
      if (pad.includes(' في ' + cw + ' ') || (!uniqueMatched.length && pad.includes(' ' + cw + ' '))) {
        const inCity = S.members.filter(m => cityOf(m).trim() === c);
        const reply = `📍 <b>أفراد الأسرة المتواجدون في ${esc(c)} (${inCity.length} ${fardW(inCity.length)}):</b>`;
        return appendMsg(reply, false, inCity.slice(0, 30).map(nameBtn).join('') + (inCity.length > 30 ? '<br><small class="sub">...تم عرض أول 30 اسماً</small>' : ''));
      }
    }

    // 5. إذا كان هناك شخص واحد محدد في السؤال
    if (uniqueMatched.length === 1) {
      const m = uniqueMatched[0];

      if (qNorm.includes('ابناء') || qNorm.includes('بنات') || qNorm.includes('ذريه') || qNorm.includes('عيال') || qNorm.includes('اولاد')) {
        const kids = S.kids.get(m.id) || [];
        if (kids.length) {
          const reply = `👨‍👩‍👧‍👦 <b>أبناء وذرية ${esc(m.full_name)} (${kids.length}):</b>`;
          return appendMsg(reply, false, kids.map(nameBtn).join(''));
        } else {
          if (kidsAll(m.id).length) return appendMsg(`أبناء <b>${esc(m.full_name)}</b> في بطاقتها فقط، لا في الشجرة.`, false, nameBtn(m));
          return appendMsg(`لم يُسجل أبناء موثقون لـ <b>${esc(m.full_name)}</b> في الشجرة حالياً.`, false, nameBtn(m));
        }
      }

      if (has('اخ', 'اخو', 'اخوان', 'اخوانه', 'اخوه', 'اخوته', 'اخوات', 'اخت', 'اخته', 'خوان')) {
        if (m.father_id) {
          const sibs = (S.kids.get(m.father_id) || []).filter(k => k.id !== m.id);
          if (sibs.length) {
            const reply = `👥 <b>إخوة وأخوات ${esc(m.full_name)} (${sibs.length}):</b>`;
            return appendMsg(reply, false, sibs.map(nameBtn).join(''));
          }
        }
        return appendMsg(`لم يُسجل إخوة لـ <b>${esc(m.full_name)}</b> من نفس الأب.`, false, nameBtn(m));
      }

      if (has('نسب', 'سلسله', 'والد', 'والده', 'اب', 'ابو', 'ابوه', 'جد', 'جده', 'اجداد', 'اجداده')) {
        const chain = [m];
        let p = S.byId.get(m.father_id);
        while (p && !chain.includes(p)) { /* fix88: دائرة في النسب لا تُعلّق الصفحة */
          chain.push(p);
          p = S.byId.get(p.father_id);
        }
        const reply = `📜 <b>سلسلة نسب ${esc(m.full_name)}:</b><br>${chain.map((x, i) => `${i === 0 ? '👤' : '↳'} ${esc(x.full_name)} (الجيل ${gen(x)})`).join('<br>')}`;
        return appendMsg(reply, false, nameBtn(m));
      }

      const f = S.byId.get(m.father_id);
      const kids = kidsAll(m.id);
      const reply = `👤 <b>معلومات ${esc(m.full_name)}:</b><br>• <b>الجيل:</b> ${gen(m)}<br>• <b>الحالة:</b> ${m.is_alive !== false ? (isFemale(m) ? 'حية (حفظها الله)' : 'حي (حفظه الله)') : (isFemale(m) ? 'متوفاة (رحمها الله)' : 'متوفى (رحمه الله)')}<br>• <b>الأب:</b> ${f ? esc(f.full_name) : 'الجد الأكبر'}<br>${m.gender === 'male' ? `• <b>المدينة:</b> ${esc(m.city || 'غير محددة')}<br>` : ''}• <b>عدد الأبناء:</b> ${kids.length}`;
      return appendMsg(reply, false, nameBtn(m));
    }

    if (qNorm.includes('كم عدد') || qNorm.includes('احصائيات') || qNorm.includes('اجمالي')) {
      const reply = `📊 <b>ملخص أرقام الأسرة:</b><br>• إجمالي الأفراد: <b>${S.members.length} ${fardW(S.members.length)}</b>.<br>• الأجيال: <b>${Math.max(1, ...S.members.map(gen))} أجيال</b>.<br>• الأحياء: <b>${S.members.filter(m => m.is_alive !== false).length} ${fardW(S.members.filter(m => m.is_alive !== false).length)}</b>.<br>• المتوفون: <b>${S.members.filter(m => m.is_alive === false).length} ${fardW(S.members.filter(m => m.is_alive === false).length)}</b>.`;
      return appendMsg(reply);
    }

    appendMsg(`لم أستطع تحديد صلة القرابة بدقة من السؤال. حاول ذكر الاسم ثلاثياً أو رباعياً، مثل: «ما صلة القرابة بين أحمد بن سالم وفهد بن علي؟» أو «من هم أبناء فهد بن محمد؟».`);
  }

  form.onsubmit = e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) { toast('اكتب سؤالك أولاً'); input.focus(); return; }
    appendMsg(esc(q), true);
    input.value = '';
    setTimeout(() => answerQuestion(q), 250);
  };

  chat.parentElement.querySelectorAll('.ai-pill').forEach(btn => {
    btn.onclick = () => {
      input.value = btn.dataset.ask;
      form.dispatchEvent(new Event('submit'));
    };
  });
}

/* ---------- لعبة اعرف قريبك للأطفال (فرع تجربة) ---------- */
let gameState = { score: 0, streak: 0, qIndex: 1 };
function openFamilyGame() {
  gameState = { score: 0, streak: 0, qIndex: 1 };

  function getBadge(score) {
    if (score >= 200) return '🥇 حافظ الشجرة';
    if (score >= 120) return '🥈 خبير الأنساب الصغير';
    if (score >= 60) return '🥉 حفيد بار';
    return '🌱 باحث مبتدئ';
  }

  function generateQuestion() {
    const aliveMembers = S.members.filter(m => !m.name_masked && S.byId.get(m.father_id));
    if (aliveMembers.length < 5) return null;

    const qTypes = ['father', 'kin', 'city', 'child'];
    const type = qTypes[Math.floor(Math.random() * qTypes.length)];

    if (type === 'father') {
      const target = aliveMembers[Math.floor(Math.random() * aliveMembers.length)];
      const father = S.byId.get(target.father_id);
      if (!father) return generateQuestion();

      const wrong = S.members.filter(m => m.id !== father.id && !isFemale(m) && gen(m) === gen(father));
      const shuffledWrong = wrong.sort(() => 0.5 - Math.random()).slice(0, 3);
      const opts = [father, ...shuffledWrong].sort(() => 0.5 - Math.random());

      return {
        question: isEn() ? `Who is the father of <b>«${esc(target.full_name)}»</b>?` : `من هو والد <b>«${esc(target.full_name)}»</b>؟`,
        correctId: father.id,
        options: opts.map(o => ({ id: o.id, text: o.full_name })),
        detail: isEn() ? `The father of ${target.full_name} is ${father.full_name} (${T('genWord')} ${gen(father)})` : `والد ${target.full_name} هو: ${father.full_name} (الجيل ${gen(father)})`
      };
    } else if (type === 'city') {
      const withCity = S.members.filter(m => !m.name_masked && cityOf(m) && cityOf(m) !== 'غير محددة');
      if (!withCity.length) return generateQuestion();
      const target = withCity[Math.floor(Math.random() * withCity.length)];
      const correctCity = target.city;

      const otherCities = CITIES.filter(c => c !== correctCity && c !== 'خارج المملكة').sort(() => 0.5 - Math.random()).slice(0, 3);
      const opts = [correctCity, ...otherCities].sort(() => 0.5 - Math.random());

      return {
        question: isEn() ? `Which city does <b>«${esc(target.full_name)}»</b> live in?` : `في أي مدينة يقيم <b>«${esc(target.full_name)}»</b>؟`,
        correctId: correctCity,
        options: opts.map(c => ({ id: c, text: c })),
        detail: isEn() ? `${target.full_name} lives in ${enT(correctCity)}` : `يقيم ${target.full_name} في: ${correctCity}`
      };
    } else if (type === 'child') {
      const fathers = S.members.filter(m => (S.kids.get(m.id) || []).length > 0);
      if (!fathers.length) return generateQuestion();
      const father = fathers[Math.floor(Math.random() * fathers.length)];
      const kids = S.kids.get(father.id) || [];
      const correctKid = kids[Math.floor(Math.random() * kids.length)];

      const wrongKids = S.members.filter(m => m.father_id !== father.id && gen(m) === gen(correctKid)).sort(() => 0.5 - Math.random()).slice(0, 3);
      const opts = [correctKid, ...wrongKids].sort(() => 0.5 - Math.random());

      return {
        question: isEn() ? `Who is one of the children of <b>«${esc(father.full_name)}»</b>?` : `من هو أحد أبناء <b>«${esc(father.full_name)}»</b>؟`,
        correctId: correctKid.id,
        options: opts.map(o => ({ id: o.id, text: o.full_name })),
        detail: isEn() ? `One of the children of ${father.full_name} is ${correctKid.full_name}` : `أحد أبناء ${father.full_name} هو: ${correctKid.full_name}`
      };
    } else {
      const m1 = aliveMembers[Math.floor(Math.random() * aliveMembers.length)];
      const candidates = aliveMembers.filter(m => m.id !== m1.id);
      const m2 = candidates[Math.floor(Math.random() * candidates.length)];
      const r = relation(m1, m2);
      if (!r || !r.term) return generateQuestion();

      const en = isEn(), term = en ? r.en.n : r.term;
      const KIN_TERMS = en ? ['brother', 'paternal uncle', 'cousin (paternal uncle’s son)', 'grandfather', 'nephew', 'son of the father’s paternal uncle'] : ['أخ', 'عم', 'ابن عم', 'جد', 'ابن أخ', 'ابن عم الأب'];
      const wrongTerms = KIN_TERMS.filter(t => t !== term).sort(() => 0.5 - Math.random()).slice(0, 3);
      const opts = [term, ...wrongTerms].sort(() => 0.5 - Math.random());

      return {
        question: en ? `What is <b>«${esc(m1.full_name)}»</b> to <b>«${esc(m2.full_name)}»</b>?` : `ما هي صلة القرابة؟ <b>«${esc(m1.full_name)}»</b> هو بالنسبة لـ <b>«${esc(m2.full_name)}»</b>:`,
        correctId: term,
        options: opts.map(t => ({ id: t, text: t })),
        detail: en ? `${m1.full_name} is ${r.en.s.replace('%', () => m2.full_name)}` : `${m1.full_name} هو ${r.term} لـ ${m2.full_name}`
      };
    }
  }

  function renderGame() {
    const q = generateQuestion();
    if (!q) {
      showInfo('<p class="sub">لا توجد بيانات كافية لتشغيل اللعبة.</p>');
      return;
    }

    const html = `
      <div class="game-wrap">
        <div class="game-scoreboard">
          <div class="game-score-box">⭐ النقاط: <b id="g-score">${gameState.score}</b></div>
          <div class="game-score-box">🔥 التتابع: <b id="g-streak">${gameState.streak}</b></div>
          <div class="game-badge" id="g-badge">${getBadge(gameState.score)}</div>
        </div>

        <div class="game-card">
          <div class="game-q-num">السؤال رقم ${gameState.qIndex} 🎯</div>
          <div class="game-question">${q.question}</div>

          <div class="game-options-grid">
            ${q.options.map(opt => `
              <button type="button" class="game-opt-btn" data-opt-id="${esc(opt.id)}">${esc(opt.text)}</button>
            `).join('')}
          </div>

          <div id="game-feedback" class="game-feedback"></div>
          <button type="button" id="game-next-btn" class="game-next-btn" style="display:none">السؤال التالي ⬅️</button>
        </div>
      </div>`;

    showInfo(html);

    const pb = $('#profile-body');
    if (!pb) return;

    let answered = false;
    pb.querySelectorAll('.game-opt-btn').forEach(btn => {
      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const selectedId = btn.dataset.optId;
        const fb = $('#game-feedback');
        const nextBtn = $('#game-next-btn');

        if (String(selectedId) === String(q.correctId)) {
          btn.classList.add('correct');
          gameState.score += 20;
          gameState.streak += 1;
          fb.className = 'game-feedback show correct';
          fb.innerHTML = `🎉 إجابة صحيحة بارك الله فيك! (+20 نقطة)<br><small>${esc(q.detail)}</small>`;
        } else {
          btn.classList.add('wrong');
          gameState.streak = 0;
          pb.querySelectorAll('.game-opt-btn').forEach(b => {
            if (String(b.dataset.optId) === String(q.correctId)) b.classList.add('correct');
          });
          fb.className = 'game-feedback show wrong';
          fb.innerHTML = `❌ إجابة غير صحيحة، حاول في السؤال القادم!<br><small>${isEn() ? 'Correct answer:' : 'الصحيح:'} ${esc(q.detail)}</small>`;
        }

        $('#g-score').textContent = gameState.score;
        $('#g-streak').textContent = gameState.streak;
        $('#g-badge').textContent = getBadge(gameState.score);
        nextBtn.style.display = 'inline-block';
      };
    });

    $('#game-next-btn').onclick = () => {
      gameState.qIndex++;
      renderGame();
    };
  }

  renderGame();
}

/* ---------- الخط الزمني المتحرك لتاريخ العائلة (فرع تجربة) ---------- */
function openFamilyTimeline() {
  if (tlTourTimer) { clearInterval(tlTourTimer); tlTourTimer = null; }

  /* fix85: كانت المحطات نصوصاً عامة بلا مصدر. الآن: كل جيل من سجلات الشجرة، ثم وثائق الأرشيف المؤرخة التي ذُكر مصدرها */
  const gens = [...new Set(S.members.map(gen))].sort((x, y) => x - y);
  const docs = secOk('doc-archive') ? getArchiveItems().filter(it => it.year_hijri && String(it.source || '').trim()).sort((x, y) => x.year_hijri - y.year_hijri) : [];
  const milestones = [...gens.map(g => {
    const list = S.members.filter(m => gen(m) === g), years = list.map(birthHy).filter(Boolean), lo = Math.min(...years), hi = Math.max(...years);
    return {
      era: 'من سجلات الشجرة',
      time: !years.length ? 'بلا تواريخ ميلاد مسجلة' : lo === hi ? `مواليد ${lo} هـ` : `مواليد ${lo} – ${hi} هـ`,
      title: genLabel(g),
      desc: `${list.length} فرداً، منهم ${years.length} بتاريخ ميلاد مسجل.`,
      members: list.slice(0, 20)
    };
  }), ...docs.map(it => ({ era: 'من أرشيف العائلة', time: `${it.year_hijri} هـ`, title: `📜 ${esc(it.title)}`, desc: `المصدر: ${esc(it.source)}`, members: [] }))];
  const html = `
    <div class="tl-wrap">
      <div class="fstats-head">
        <h2>⏳ الخط الزمني لتاريخ وأجيال أسرة آل مطارد</h2>
        <p class="sub">أجيال الأسرة كما هي مسجلة في الشجرة، ثم وثائق الأرشيف المؤرخة بمصادرها</p>
      </div>

      <div class="tl-controls">
        <span style="font-size:.875rem;color:var(--mut)">المحطات: <b>${milestones.length}</b></span>
        <button type="button" id="btn-tl-tour" class="tl-btn-tour">▶️ تشغيل الجولة التلقائية</button>
      </div>

      <div class="timeline-stream" id="tl-stream">
        ${milestones.map((m, idx) => `
          <div class="tl-item ${idx === 0 ? 'active' : ''}" data-tl-idx="${idx}" id="tl-step-${idx}" tabindex="0" role="button">
            <div class="tl-dot"></div>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="tl-badge">${esc(m.era)}</span>
              <span style="font-size:.875rem;color:var(--mut)">${esc(m.time)}</span>
            </div>
            <div class="tl-title">${m.title}</div>
            <div class="tl-desc">${m.desc}</div>
            ${m.members && m.members.length ? `
              <div class="tl-members">
                ${m.members.map(nameBtn).join('')}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    </div>`;

  showInfo(html);

  const pb = $('#profile-body');
  if (!pb) return;

  const tourBtn = $('#btn-tl-tour');
  let currentStep = 0;
  let isPlaying = false;

  function setStep(idx) {
    pb.querySelectorAll('.tl-item').forEach((el, i) => {
      const on = i === idx;
      el.classList.toggle('active', on);
      if (on) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  if (tourBtn) {
    tourBtn.onclick = () => {
      if (isPlaying) {
        clearInterval(tlTourTimer);
        tlTourTimer = null;
        isPlaying = false;
        tourBtn.textContent = '▶️ استئناف الجولة';
      } else {
        isPlaying = true;
        tourBtn.textContent = '⏸️ إيقاف مؤقت';
        tlTourTimer = setInterval(() => {
          currentStep = (currentStep + 1) % milestones.length;
          setStep(currentStep);
        }, 4000);
      }
    };
  }

  pb.querySelectorAll('.tl-item').forEach((item, idx) => {
    item.onclick = () => {
      if (isPlaying) {
        clearInterval(tlTourTimer);
        tlTourTimer = null;
        isPlaying = false;
        if (tourBtn) tourBtn.textContent = '▶️ استئناف الجولة';
      }
      currentStep = idx;
      setStep(idx);
    };
  });
}

/* ---------- القصص الصوتية لكبار العائلة (فرع تجربة) ---------- */
let audioMediaRecorder = null;
let recordedAudioChunks = [];
let localAudioStories = [];
/* fix27: القصص تُحفظ على الخادم (SQL 26) وتسمعها العائلة: القائمة بلا الصوت، والصوت يُجلب عند تشغيله. null = لم يُسأل الخادم،
   false = الدالة غير مفعّلة فتبقى القصة لهذه الجلسة كما كانت */
let audioSrv = null;
const AUDIO_MAX = 2900000, audioLen = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${pad(s % 60)}`; }; /* حد الخادم: نحو 2 ميغابايت بعد الترميز */
const audioData = blob => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.onerror = () => rej(new Error('تعذرت قراءة التسجيل')); f.readAsDataURL(new Blob([blob], { type: (blob.type || 'audio/webm').split(';')[0] })); });
async function audioLoad() {
  const code = S.code;
  if (CFG.DEMO || !code || S.role === 'visitor' || audioSrv === false) return;
  try {
    const r = await rpc('get_audio_stories', { p_code: code }); if (!r || !r.success) return;
    const had = new Map(((audioSrv && audioSrv.code === code && audioSrv.items) || []).map(s => [s.id, s.audio_url]));
    audioSrv = { code, can_add: !!r.can_add, can_edit: !!r.can_edit, items: (r.items || []).map(s => ({ id: s.id, title: s.title, speaker: s.speaker || '', member_id: s.member_id || null, duration: s.has_audio ? 'تسجيل ' + audioLen(s.seconds || 0) : 'نص مكتوب', date: dateShow(String(s.created_at || '').slice(0, 10)), text: s.story || '', srv: true, has_audio: !!s.has_audio, hidden: !!s.hidden, added_by: s.added_by || '', audio_url: had.get(s.id) || '' })) };
  } catch (e) { if (_fnMissing(e)) audioSrv = false; else console.warn('[almatarid]', e); }
}
const audioOn = () => audioSrv && audioSrv.code === S.code ? audioSrv : null;
function audioStoryForm(s) {
  openForm('✏️ تعديل القصة', [
    { k: 'title', label: 'عنوان القصة', val: s.title, req: true },
    { k: 'speaker', label: 'الراوي', val: s.speaker },
    { k: 'member_id', label: 'سجل صاحب القصة في الشجرة', type: 'select', opts: [['', '— غير مربوط —'], ...[...S.members].filter(m => !m.name_masked).sort(byName).map(m => [m.id, cardLongName(m)])], val: s.member_id || '' },
    { k: 'story', label: 'نص القصة', type: 'area', val: s.text },
    ...(s.srv ? [{ k: 'hidden', label: 'الظهور', type: 'select', opts: [['0', 'ظاهرة للعائلة'], ['1', 'مخفية عن العائلة (تبقى محفوظة)']], val: s.hidden ? '1' : '0' }] : [])
  ], async d => {
    const v = { title: d.title.trim(), speaker: d.speaker.trim(), member_id: d.member_id || null, text: d.story.trim() };
    if (!v.title) throw new Error('عنوان القصة مطلوب');
    if (!s.srv) Object.assign(s, v);
    else {
      await op('secure_save_audio_story', { p_passcode: S.code, p_id: s.id, p_title: v.title, p_speaker: v.speaker || null, p_member_id: v.member_id, p_story: v.text || null, p_audio: null, p_seconds: null });
      if ((d.hidden === '1') !== s.hidden) await op('secure_hide_audio_story', { p_passcode: S.code, p_id: s.id, p_hidden: d.hidden === '1' });
      await audioLoad();
    }
    toast('✅ عُدّلت القصة'); openAudioStories(s.id, true);
  }, 'حفظ', s.srv ? null : { msg: `حذف القصة «${s.title}» نهائياً؟`, run: () => { localAudioStories = localAudioStories.filter(x => x !== s); toast('🗑️ حُذف'); openAudioStories(null, true); } }); /* المحفوظة على الخادم لا دالة حذف لها فيه: تُخفى من خانة «الظهور» */
}
async function openAudioStories(selectedStoryId = null, loaded = false) {
  if (!loaded && !CFG.DEMO && S.code && S.role !== 'visitor' && audioSrv !== false) {
    showInfo('<h2>🎙️ القصص الصوتية</h2><p class="sub" id="as-wait">جارٍ تحميل القصص…</p>');
    await audioLoad();
    if (!$('#as-wait') || !$('#profile').open) return; /* أُغلقت النافذة أو فُتح غيرها أثناء التحميل */
  }
  const srv = audioOn();
  const allStories = [...(srv ? srv.items : []), ...localAudioStories]; /* fix85: لا قصص مكتوبة في الكود تُنسب لأفراد */
  const curStory = allStories.find(s => s.id === selectedStoryId) || allStories[0] || null;
  const speakerMember = curStory ? S.byId.get(curStory.member_id) : null;

  const html = `
    <div class="audio-stories-wrap">
      <div class="fstats-head">
        <h2>🎙️ القصص الصوتية والتراث الشفهي لكبار العائلة</h2>
        <p class="sub">تسجيلات وذكريات وروايات أجداد وكبار أسرة آل مطارد مربوطة بملفات أصحابها</p>
      </div>

      ${curStory ? `<div class="as-player-card">
        <div class="as-speaker-header">
          <img class="as-avatar" src="${esc((speakerMember && S.photos.get(speakerMember.id)) || logoSq())}" alt="">
          <div class="as-speaker-info">
            <h3>${esc(curStory.title)}</h3>
            <p>الراوي: <b>${esc(curStory.speaker || speakerMember?.full_name || 'أحد الأعيان')}</b> · ${esc(curStory.date)}${curStory.hidden ? ' · <b style="color:#fbbf24">مخفية عن العائلة</b>' : ''}${curStory.hidden && curStory.added_by ? ` · أضافها: ${esc(curStory.added_by)}` : ''}</p>
          </div>
          ${(curStory.srv ? srv.can_edit : curStory.mine && canEdit()) ? '<button type="button" class="x" id="as-edit" style="font-size:.875rem;color:var(--gold);font-weight:700;margin-inline-start:auto;flex:none">✏️ تعديل</button>' : ''}
        </div>

        ${curStory.srv && !curStory.audio_url ? (curStory.has_audio ? `<button type="button" class="gold" id="as-play">▶️ تشغيل ${esc(curStory.duration)}</button>` : '') : `<audio class="as-audio-el" controls preload="none" src="${esc(curStory.audio_url || (speakerMember && speakerMember.audio_url) || '')}">
          المتصفح لا يدعم مشغل الصوت.
        </audio>`}

        <div class="as-story-text">
          <b>📖 نص الرواية المكتوب:</b><br>
          ${esc(curStory.text || (speakerMember && storyText(speakerMember)) || 'لا يوجد نص مكتوب لهذه القصة بعد.').replace(/\n/g, '<br>')}
        </div>

        ${speakerMember ? `
          <div style="display:flex;justify-content:flex-end">
            ${nameBtn(speakerMember)}
          </div>
        ` : ''}
      </div>
      ` : '<p class="sub" style="margin:0">لا توجد قصص صوتية بعد.</p>'}

      ${srv && !srv.can_add ? '<p class="sub" style="margin:0">🎙️ إضافة القصص للمالك والمحرر — أرسل لهم تسجيلك ليحفظوه هنا.</p>' : `<div class="as-record-box">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-weight:700;font-size:.9rem;color:var(--gold)">🎙️ توثيق قصة صوتية جديدة</span>
          <span style="font-size:.875rem;color:var(--mut)">${srv ? (srv.can_edit ? 'تُحفظ على الخادم' : 'تظهر بعد موافقة المالك') : 'من كبار الأسرة'}</span>
        </div>
        <input type="text" id="rec-story-title" placeholder="عنوان القصة أو الذكرى…" style="padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt);font-size:.875rem" />
        <input type="text" id="rec-story-speaker" placeholder="اسم الراوي (ثلاثي يربطه بسجله)…" style="padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt);font-size:.875rem" />
        <textarea id="rec-story-text" placeholder="نص القصة أو ملخص الرواية…" rows="2" style="padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt);font-size:.875rem;font-family:inherit"></textarea>
        <div style="display:flex;gap:6px">
          <button type="button" id="btn-record-audio" class="as-record-btn">
            ⏺️ ابدأ التسجيل المباشر
          </button>
          <button type="button" id="btn-save-story" class="ghost" style="font-size:.875rem">
            💾 حفظ القصة بالمكتبة
          </button>
        </div>
        <div id="rec-status" style="font-size:.875rem;color:var(--mut);display:none"></div>
      </div>`}

      <div style="font-size:.95rem;font-weight:700;color:var(--txt);margin-top:4px">
        📚 مكتبة التسجيلات التراثية (${allStories.length})
      </div>
      <div class="as-list">
        ${allStories.map(s => {
          const isSel = s.id === curStory.id;
          return `
            <div class="as-item ${isSel ? 'active' : ''}" data-story-id="${esc(s.id)}" tabindex="0" role="button">
              <div>
                <b style="color:${isSel ? 'var(--gold)' : 'var(--txt)'}">🎙️ ${esc(s.title)}</b>
                <div style="font-size:.875rem;color:var(--mut)">${esc(s.speaker)} · ${esc(s.duration)}</div>
              </div>
              <button type="button" style="padding:4px 10px;font-size:.875rem;border-radius:6px;background:${isSel ? 'var(--gold)' : 'rgba(255,255,255,.08)'};color:${isSel ? '#1c1204' : 'var(--txt)'}">
                ${isSel ? 'المعروضة ▲' : 'استماع 🎧'}
              </button>
            </div>`;
        }).join('')}
      </div>
    </div>`;

  showInfo(html);

  const pb = $('#profile-body');
  if (!pb) return;

  pb.querySelectorAll('[data-story-id]').forEach(el => {
    el.onclick = () => openAudioStories(el.dataset.storyId, true);
  });
  const editBtn = $('#as-edit'), playBtn = $('#as-play');
  if (editBtn) editBtn.onclick = () => audioStoryForm(curStory);
  if (playBtn) playBtn.onclick = async () => {
    playBtn.disabled = true; playBtn.textContent = 'جارٍ تحميل التسجيل…';
    try {
      const r = await rpc('get_audio_story', { p_code: S.code, p_id: curStory.id }, 60000);
      if (!r.success || !/^data:audio\//.test(r.audio || '')) throw new Error(r.message || 'التسجيل غير متاح');
      const [head, body] = r.audio.split(','), bin = atob(body);
      curStory.audio_url = URL.createObjectURL(new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], { type: head.slice(5).split(';')[0] }));
      if (!playBtn.isConnected) return;
      const a = Object.assign(document.createElement('audio'), { className: 'as-audio-el', controls: true, src: curStory.audio_url });
      playBtn.replaceWith(a); a.play().catch(() => { /* المتصفح يطلب ضغطة تشغيل أخرى */ });
    } catch (e) { console.warn('[almatarid]', e); toast('⚠️ ' + e.message); if (playBtn.isConnected) { playBtn.disabled = false; playBtn.textContent = '▶️ إعادة المحاولة'; } }
  };

  const recBtn = $('#btn-record-audio');
  const recStatus = $('#rec-status');
  let recordedBlobUrl = null, recBlob = null, recSecs = 0;

  if (recBtn) {
    let isRecording = false;
    recBtn.onclick = async () => {
      if (!isRecording) {
        /* fix26: الميكروفون كان يبقى مفتوحاً بعد «إيقاف» وبعد إغلاق النافذة — يُطفأ مع التوقف، ويتوقف التسجيل نفسه إن أُغلقت النافذة أو تبدّل محتواها */
        const gone = () => !recBtn.isConnected || !$('#profile').open; let stream = null;
        const micOff = () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
        recBtn.disabled = true;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (gone()) { micOff(); return; }
          const chunks = recordedAudioChunks = [], rec = audioMediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }), t0 = Date.now(); let size = 0, full = false; /* fix27: جودة كلام، فيسع الحد دقائق أكثر */
          const watch = setInterval(() => { if (gone() && rec.state !== 'inactive') rec.stop(); }, 500);
          rec.ondataavailable = e => {
            if (e.data.size > 0) { chunks.push(e.data); size += e.data.size; }
            if (rec.state !== 'recording' || gone()) return;
            if (recStatus) recStatus.textContent = `🔴 جارٍ التسجيل ${audioLen((Date.now() - t0) / 1000)}… تحدث بوضوح.`;
            if (srv && size * 4 / 3 > AUDIO_MAX - 60000) { full = true; rec.stop(); } /* اقترب من حد الخادم */
          };
          rec.onstop = () => {
            clearInterval(watch); micOff();
            if (gone()) return;
            const blob = recBlob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            recSecs = Math.max(1, Math.round((Date.now() - t0) / 1000));
            recordedBlobUrl = URL.createObjectURL(blob);
            if (recStatus) {
              recStatus.style.display = 'block';
              recStatus.innerHTML = `✅ تم التقاط التسجيل بنجاح (${audioLen(recSecs)})! جاهز للحفظ.${full ? ' توقف عند حد الحجم؛ أكمل في قصة ثانية.' : ''}`;
            }
            isRecording = false; recBtn.classList.remove('recording'); recBtn.textContent = '⏺️ إعادة التسجيل';
          };
          rec.start(1000);
          isRecording = true;
          recBtn.classList.add('recording');
          recBtn.textContent = '⏹️ إيقاف وإنهاء التسجيل';
          if (recStatus) {
            recStatus.style.display = 'block';
            recStatus.textContent = '🔴 جارٍ التسجيل الآن... تحدث بوضوح.';
          }
        } catch (err) {
          micOff();
          toast('تعذر الوصول إلى الميكروفون: ' + err.message);
        } finally { recBtn.disabled = false; }
      } else {
        if (audioMediaRecorder && audioMediaRecorder.state !== 'inactive') {
          audioMediaRecorder.stop();
        }
        isRecording = false;
        recBtn.classList.remove('recording');
        recBtn.textContent = '⏺️ إعادة التسجيل';
      }
    };
  }

  const saveBtn = $('#btn-save-story');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const title = $('#rec-story-title')?.value.trim();
      const text = $('#rec-story-text')?.value.trim(), speaker = ($('#rec-story-speaker')?.value || '').trim();
      if (!title) {
        toast('يرجى كتابة عنوان للقصة أولاً');
        return;
      }
      if (recBtn && recBtn.classList.contains('recording')) { toast('أوقف التسجيل أولاً ليُحفظ صوتك مع القصة'); return; } /* fix26: كانت تُحفظ بلا صوت */
      if (srv) {
        const label = saveBtn.textContent; saveBtn.disabled = true; saveBtn.textContent = 'جارٍ الحفظ…';
        try {
          const audio = recBlob ? await audioData(recBlob) : null;
          if (audio && audio.length > AUDIO_MAX) throw new Error('التسجيل أكبر من 2 ميغابايت، قسّمه إلى جزأين');
          const r = await rpc('secure_save_audio_story', { p_passcode: S.code, p_id: null, p_title: title, p_speaker: speaker || null, p_member_id: nameMemberId('', speaker) || null, p_story: text || null, p_audio: audio, p_seconds: audio ? recSecs : null }, 90000);
          if (!r.success) throw new Error(r.message || 'رفض الخادم الحفظ');
          await audioLoad();
          toast(r.pending ? '✅ وصلت القصة إلى المالك، وتظهر للعائلة بعد موافقته' : '✅ حُفظت القصة على الخادم وتسمعها العائلة');
          if (saveBtn.isConnected && $('#profile').open) openAudioStories(r.id, true);
        } catch (e) { console.warn('[almatarid]', e); toast('⚠️ لم تُحفظ القصة: ' + e.message); saveBtn.disabled = false; saveBtn.textContent = label; }
        return;
      }
      const newStory = {
        id: 'user-story-' + Date.now(), mine: true, member_id: nameMemberId('', speaker) || null,
        title,
        speaker: speaker || 'تسجيل مسجل جديد',
        duration: 'مقطع صوتي',
        date: 'الآن',
        audio_url: recordedBlobUrl || '',
        text: text || 'تم تسجيل هذه القصة حديثاً وحفظها في التراث الأسري.'
      };
      localAudioStories.push(newStory);
      toast('🎙️ أُضيفت القصة لهذه الجلسة فقط — لا تُحفظ بعد إغلاق الصفحة');
      openAudioStories(newStory.id, true);
    };
  }
}
/* fix26: الرسمان (ثلاثي الأبعاد وشبكة العلاقات) كانا بأحداث الفأرة وحدها فلا سحب ولا تكبير بالإصبع على الجوال والآيباد.
   مؤشر واحد للفأرة واللمس: سحب، وتكبير بإصبعين أو بالعجلة، ونقرة إن لم يتحرك المؤشر. */
function canvasGestures(cv, signal, { start, move, end, tap, hover, zoom }) {
  const pts = new Map(); let moved = 0, gap = 0;
  const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const span = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const on = (t, fn) => cv.addEventListener(t, fn, { signal, passive: false });
  cv.style.touchAction = 'none';
  on('pointerdown', e => { const p = at(e); pts.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* مؤشر انتهى */ } if (pts.size === 1) { moved = 0; start?.(p); } else { moved = 99; end?.(); if (pts.size === 2) gap = span().d; } });
  on('pointermove', e => {
    const p = at(e), q = pts.get(e.pointerId); if (!q) { hover?.(p); return; }
    if (pts.size === 1) { moved += Math.hypot(p.x - q.x, p.y - q.y); if (moved > 5) { move?.(p, p.x - q.x, p.y - q.y); pts.set(e.pointerId, p); } return; }
    pts.set(e.pointerId, p); if (pts.size === 2) { const s = span(); if (gap) zoom?.(s.d / gap, s); gap = s.d; }
  });
  const up = e => { if (!pts.delete(e.pointerId) || pts.size) return; end?.(); if (e.type === 'pointerup' && moved <= 5) tap?.(at(e)); };
  on('pointerup', up); on('pointercancel', up);
  on('wheel', e => { e.preventDefault(); zoom?.(e.deltaY < 0 ? 1.15 : 0.87, at(e)); });
}

/* ---------- العرض السينمائي ثلاثي الأبعاد (فرع تجربة) ---------- */
let anim3dId = null;
let _v3dAbort = null; /* الجولة 13 (هـ): إبطال مستمعات العرض ثلاثي الأبعاد عند الخروج — كانت تتراكم على window مع كل فتح */
function open3dView() {
  if (anim3dId) { cancelAnimationFrame(anim3dId); anim3dId = null; }

  const html = `
    <div class="view3d-wrap">
      <div class="view3d-controls">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:1.3rem">🌌</span>
          <div>
            <b style="color:var(--gold);font-size:.95rem">المشجر السينمائي ثلاثي الأبعاد</b>
            <div style="font-size:.875rem;color:var(--mut)">إبحار حر 360° بين أجيال وأعلام الأسرة</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <select id="v3d-gen-filter" style="font-size:.875rem;padding:4px 8px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt)">
            <option value="0">جميع الأجيال (1 - ${Math.max(1, ...S.members.map(gen))})</option>
            ${Array.from({ length: Math.max(1, ...S.members.map(gen)) }, (_, i) => `<option value="${i + 1}">الجيل ${i + 1}${i ? '' : ' (المؤسسون)'}</option>`).join('')}
          </select>
          <button type="button" id="btn-v3d-orbit" style="font-size:.875rem;padding:4px 10px;border-radius:6px;background:var(--gold);color:#1c1204">
            ⏸️ إيقاف مؤقت
          </button>
        </div>
      </div>

      <div class="view3d-stage-box" id="v3d-stage">
        <canvas class="view3d-canvas" id="v3d-canvas"></canvas>
        <div id="v3d-info-card" class="view3d-info-card"></div>
        <div class="view3d-hud">
          <div class="view3d-hud-pill">🖱️ اسحب للتدوير · عجلة الماوس أو إصبعان للتقريب · اضغط على أي نجم لرؤية الفرد</div>
          <div class="view3d-hud-pill" id="v3d-count-pill">${S.members.length} ${fardW(S.members.length)} في الفضاء</div>
        </div>
      </div>
    </div>`;

  showInfo(html);

  /* الجولة 13 (هـ): كل مستمعات هذا العرض مربوطة بإشارة إبطال — تُلغى عند إغلاق النافذة أو إعادة الفتح */
  if (_v3dAbort) _v3dAbort.abort();
  _v3dAbort = new AbortController();
  const v3dSig = _v3dAbort.signal;
  $('#profile').addEventListener('close', () => _v3dAbort?.abort(), { once: true });

  const canvas = $('#v3d-canvas');
  const stage = $('#v3d-stage');
  const infoCard = $('#v3d-info-card');
  const orbitBtn = $('#btn-v3d-orbit');
  const genFilter = $('#v3d-gen-filter');
  if (!canvas || !stage) return;

  const ctx = canvas.getContext('2d');
  let width = canvas.width = stage.clientWidth;
  let height = canvas.height = stage.clientHeight;

  window.addEventListener('resize', () => {
    if (!stage || !canvas) return;
    width = canvas.width = stage.clientWidth;
    height = canvas.height = stage.clientHeight;
  }, { signal: v3dSig });

  const maxGen = Math.max(1, ...S.members.map(gen));
  const genBuckets = new Map();
  for (let g = 1; g <= maxGen; g++) genBuckets.set(g, []);
  for (const m of S.members) {
    const g = gen(m);
    if (!genBuckets.has(g)) genBuckets.set(g, []);
    genBuckets.get(g).push(m);
  }

  const stars = Array.from({ length: 90 }, () => ({
    x: (Math.random() - 0.5) * 1400,
    y: (Math.random() - 0.5) * 1200,
    z: (Math.random() - 0.5) * 1400,
    size: Math.random() * 1.5 + 0.5,
    alpha: Math.random() * 0.7 + 0.3
  }));

  const nodes3d = [];
  const nodeMap = new Map();

  for (let g = 1; g <= maxGen; g++) {
    const list = genBuckets.get(g) || [];
    const radius = 60 + g * 75;
    const yLevel = (g - (maxGen / 2)) * 85;
    list.forEach((m, idx) => {
      const theta = (idx / (list.length || 1)) * Math.PI * 2;
      const x = radius * Math.cos(theta);
      const z = radius * Math.sin(theta);
      const node = {
        m,
        g,
        x,
        y: yLevel,
        z,
        isRoot: g === 1 || !m.father_id,
        projX: 0,
        projY: 0,
        scale: 1,
        z2: 0
      };
      nodes3d.push(node);
      nodeMap.set(m.id, node);
    });
  }

  let rotX = -0.3;
  let rotY = 0.4;
  let camDist = 450;
  let isOrbiting = true;
  let selectedGen = 0;
  let hoveredNode = null;

  const nearest = (p, minDist) => { let hit = null; for (const n of nodes3d) { if (selectedGen > 0 && n.g !== selectedGen) continue; const d = Math.hypot(n.projX - p.x, n.projY - p.y); if (d < minDist) { minDist = d; hit = n; } } return hit; };
  canvasGestures(canvas, v3dSig, {
    move: (p, dx, dy) => { rotY += dx * 0.008; rotX = Math.max(-1.4, Math.min(1.4, rotX + dy * 0.008)); if (isOrbiting) { isOrbiting = false; if (orbitBtn) orbitBtn.textContent = '🎬 جولة مدارية'; } },
    hover: p => { hoveredNode = nearest(p, 22); },
    zoom: k => { camDist = Math.max(100, Math.min(1200, camDist / k)); },
    tap: p => {
    const closest = nearest(p, 24);
    if (closest && infoCard) {
      const m = closest.m;
      infoCard.style.display = 'block';
      infoCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <b style="color:var(--gold)">${esc(m.full_name)}</b>
          <button type="button" class="x" data-m04="hide-v3d-info" style="font-size:.875rem;padding:0 4px">✕</button>
        </div>
        <div style="font-size:.875rem;color:#cbd5e1">الجيل ${closest.g}${m.gender === 'male' ? ' · ' + esc(m.city || 'المدينة غير محددة') : ''}</div>
        <div style="margin-top:6px;display:flex;justify-content:flex-end">
          ${nameBtn(m)}
        </div>`;
    }
    } });

  if (orbitBtn) {
    orbitBtn.onclick = () => {
      isOrbiting = !isOrbiting;
      orbitBtn.textContent = isOrbiting ? '⏸️ إيقاف مؤقت' : '🎬 جولة مدارية';
    };
  }

  if (genFilter) {
    genFilter.onchange = () => {
      selectedGen = parseInt(genFilter.value, 10);
      const filteredCount = selectedGen === 0 ? S.members.length : (genBuckets.get(selectedGen) || []).length;
      $('#v3d-count-pill').textContent = `المعروض: ${filteredCount} ${fardW(filteredCount)}`;
    };
  }

  function render3d() {
    if (!canvas.isConnected || !$('#profile').open) { anim3dId = null; _v3dAbort?.abort(); return; } /* fix26: كانت الحلقة تستمر على لوحة أُزيلت بفتح ملف عضو */

    if (isOrbiting) {
      rotY += 0.005;
    }

    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
    const fov = 500;

    ctx.fillStyle = '#fff';
    for (const s of stars) {
      const x1 = s.x * Math.cos(rotY) - s.z * Math.sin(rotY);
      const z1 = s.x * Math.sin(rotY) + s.z * Math.cos(rotY);
      const y2 = s.y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = s.y * Math.sin(rotX) + z1 * Math.cos(rotX);

      const depth = fov + z2 + camDist;
      if (depth <= 10) continue;
      const sc = fov / depth;
      const px = cx + x1 * sc;
      const py = cy + y2 * sc;

      if (px >= 0 && px <= width && py >= 0 && py <= height) {
        ctx.globalAlpha = s.alpha * Math.min(1, Math.max(0.1, sc));
        ctx.beginPath();
        ctx.arc(px, py, s.size * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (const n of nodes3d) {
      const x1 = n.x * Math.cos(rotY) - n.z * Math.sin(rotY);
      const z1 = n.x * Math.sin(rotY) + n.z * Math.cos(rotY);
      const y2 = n.y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = n.y * Math.sin(rotX) + z1 * Math.cos(rotX);

      const depth = fov + z2 + camDist;
      n.z2 = z2;
      if (depth <= 10) {
        n.scale = 0;
        continue;
      }
      n.scale = fov / depth;
      n.projX = cx + x1 * n.scale;
      n.projY = cy + y2 * n.scale;
    }

    ctx.lineWidth = 1.2;
    for (const n of nodes3d) {
      if (selectedGen > 0 && n.g !== selectedGen) continue;
      if (n.m.father_id && nodeMap.has(n.m.father_id)) {
        const fn = nodeMap.get(n.m.father_id);
        if (n.scale > 0 && fn.scale > 0) {
          ctx.beginPath();
          ctx.moveTo(fn.projX, fn.projY);
          ctx.lineTo(n.projX, n.projY);
          ctx.strokeStyle = n.isRoot ? 'rgba(245,158,11,0.5)' : 'rgba(56,189,248,0.25)';
          ctx.stroke();
        }
      }
    }

    const sortedNodes = [...nodes3d].sort((a, b) => b.z2 - a.z2);

    for (const n of sortedNodes) {
      if (selectedGen > 0 && n.g !== selectedGen) continue;
      if (n.scale <= 0) continue;

      const isHovered = hoveredNode === n;
      const r = (n.isRoot ? 9 : 5.5) * n.scale * (isHovered ? 1.5 : 1);

      ctx.beginPath();
      ctx.arc(n.projX, n.projY, r * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = n.isRoot ? 'rgba(245,158,11,0.25)' : (n.m.is_alive !== false ? 'rgba(52,211,153,0.18)' : 'rgba(148,163,184,0.12)');
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.projX, n.projY, r, 0, Math.PI * 2);
      ctx.fillStyle = n.isRoot ? '#f59e0b' : (n.m.is_alive !== false ? '#34d399' : '#94a3b8');
      ctx.fill();

      if (n.scale > 0.85 || isHovered || n.isRoot) {
        ctx.font = `${Math.round(Math.max(9, 12 * n.scale))}px Cairo, Tahoma, sans-serif`;
        ctx.fillStyle = isHovered ? '#fff' : (n.isRoot ? '#fbbf24' : '#cbd5e1');
        ctx.textAlign = 'center';
        ctx.fillText(n.m.first || n.m.full_name.split(' ')[0], n.projX, n.projY - r - 4);
      }
    }

    anim3dId = requestAnimationFrame(render3d);
  }

  anim3dId = requestAnimationFrame(render3d);
}

/* ---------- تصدير الشجرة PDF والطباعة ومحرر المشجر الجداري (فرع تجربة) ---------- */
function openPdfExport(size = 'A3') { /* fix98: زر «مشجر جداري» يفتحها على A0 */
  const maxGen = Math.max(1, ...S.members.map(gen));
  const branchOpts = [['all', 'الشجرة كاملة (كافة الفروع والأجيال)'], ...exportBranches()];
  const html = `
    <div class="pdf-export-box">
      <div class="fstats-head">
        <h2>${size === 'A0' ? '🖼️ مشجر جداري' : '📄 تصدير الشجرة للطباعة (PDF / مشجر جداري)'}</h2>
        <p class="sub">إعداد وتجهيز شجرة العائلة للطباعة الورقية بمقاسات مختلفة (A4، A3، أو مشجر جداري كبير)</p>
      </div>

      <div class="pdf-preview-box">
        <div class="pdf-preview-header">
          <img src="${logoSq()}" alt="" width="34" height="34" style="border-radius:50%">
          <div>
            <h4>أسرة آل مطارد - بنو عمرو</h4>
            <div class="pdf-preview-summary">توثيق الأنساب والتراث · ${S.members.length} ${fardW(S.members.length)} · ${maxGen} أجيال</div>
          </div>
        </div>
        <div style="font-size:.875rem;color:#475569;margin-top:4px">
          « ذُرِّيَّةً بَعْضُهَا مِن بَعْضٍ »
        </div>
        <div style="font-size:.875rem;color:#94a3b8;margin-top:6px">
          تاريخ التوثيق: ${dayBoth(new Date())}
        </div>
      </div>

      <div class="pdf-options-grid">
        <div class="pdf-opt-card">
          <label>نطاق المشجر</label>
          <select id="pdf-scope">
            ${branchOpts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}
          </select>
        </div>

        <div class="pdf-opt-card">
          <label>أقصى جيل للطباعة</label>
          <select id="pdf-gen">
            ${Array.from({ length: maxGen }, (_, i) => `<option value="${i + 1}" ${i + 1 === maxGen ? 'selected' : ''}>حتى الجيل ${i + 1}</option>`).join('')}
          </select>
        </div>

        <div class="pdf-opt-card">
          <label>مقاس الصفحة المقترح</label>
          <select id="pdf-size">
            <option value="A4">A4 (عرضي - مناسب للكتيبات)</option>
            <option value="A3">A3 (عرضي - مناسب للجدار المتوسط)</option>
            <option value="A0">مشجر جداري عملاق (Poster A0/A1)</option>
          </select>
        </div>

        <div class="pdf-opt-card">
          <label>نمط الطباعة</label>
          <select id="pdf-theme">
            <option value="clean" selected>ناصع البياض (واضح واقتصادي للحبر)</option>
            <option value="royal">ملكي مذهب (إطارات فاخرة)</option>
          </select>
        </div>
        ${S.members.some(m => isFemale(m) && !m.name_masked) ? `<div class="pdf-opt-card" style="grid-column:1/-1">
          <label>أسماء النساء</label>
          <select id="pdf-women">
            <option value="0" ${S.womenPublic ? '' : 'selected'}>إخفاء أسماء النساء</option>
            <option value="1" ${S.womenPublic ? 'selected' : ''}>إظهار أسماء النساء</option>
          </select>
          <small id="pdf-women-n" role="status" style="color:var(--mut)"></small>
        </div>` : ''}
      </div>

      <p class="sub" id="pdf-pages" role="status" style="text-align:center;font-weight:700"></p>
      <div class="pdf-action-row">
        <button type="button" id="btn-do-print" style="background:var(--gold);color:#1c1204;font-weight:700">
          🖨️ طباعة / حفظ كـ PDF
        </button>
        <button type="button" id="btn-export-svg" class="ghost">
          🖼️ تنزيل مشجر فيكتور (SVG)
        </button>
      </div>
      <p class="sub" style="font-size:.875rem;text-align:center">
        💡 عند الضغط على "طباعة / حفظ كـ PDF"، اختر الوجهة <b>Save as PDF</b> في نافذة الطباعة لاقتناء نسخة PDF عالية الدقة.
      </p>
    </div>`;

  showInfo(html);

  const pb = $('#profile-body');
  if (!pb) return;

  /* fix26: القوائم الأربع كانت بلا أثر — تُطبع بطاقات الشاشة كما هي، والملف المتجهي خطوط بلا أسماء. كلاهما الآن من مشجر التصدير نفسه */
  /* fix99 (أمر المالك): الورقة يراها كل من في المجلس — تبدأ بإخفاء النساء ما دامت أسماؤهن مخفية عن العائلة، وللمالك أن يُظهرها */
  const noWomen = () => $('#pdf-women')?.value === '0', opts = () => ({ maxGen: +$('#pdf-gen').value, frame: $('#pdf-theme').value === 'royal', noWomen: noWomen() });
  const treeSvg = () => buildTreeExportSvg($('#pdf-scope').value, 'light', true, opts()), scopeName = () => { const r = S.byId.get($('#pdf-scope').value); return r && noWomen() && isFemale(r) ? 'فرع ' + treeName(r, 3, true) : $('#pdf-scope').selectedOptions[0].textContent; };
  /* A4 وA3 تُقسَّم صفحاتٍ مقروءة، وA0 لوحة واحدة — المقاسات بالمليمتر بعد هامش 8 */
  const PAPER = { A4: ['A4 landscape', 281, 193], A3: ['A3 landscape', 404, 280], A0: ['1189mm 841mm', 1173, 824] };
  const sheets = () => { const v = $('#pdf-size').value, [, W, H] = PAPER[v]; return buildTreePages($('#pdf-scope').value, opts(), true, W, H, v !== 'A0'); };
  const countPages = () => { const n = sheets().length; $('#pdf-pages').textContent = n === 1 ? 'ستُطبع في صفحة واحدة' : `ستُطبع في ${n} صفحات: نظرة عامة ثم صفحة لكل فرع`;
    const v = $('#pdf-scope').value, w = $('#pdf-women-n') && (v === 'all' ? S.members : getSubtree(v)).filter(m => isFemale(m) && gen(m) <= +$('#pdf-gen').value).length;
    if ($('#pdf-women-n')) $('#pdf-women-n').textContent = noWomen() ? `لا تُطبع بطاقات النساء (${w})` : `تُطبع بطاقات النساء بأسمائهن (${w})`; };
  ['#pdf-scope', '#pdf-gen', '#pdf-size', '#pdf-women'].forEach(q => $(q)?.addEventListener('change', countPages));
  $('#pdf-size').value = size; countPages();
  $('#btn-do-print').onclick = () => {
    const [size, W, H] = PAPER[$('#pdf-size').value];
    printHtml('شجرة آل مطارد — ' + scopeName(), sheets().map(x => `<div class="pg">${x.replace(/^<\?xml[^>]*>\s*/, '')}</div>`).join(''), `@page{size:${size};margin:8mm}html,body{margin:0;padding:0}.pg{width:${W}mm;height:${H}mm;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}.pg svg{display:block;width:100%;height:100%}`);
  };
  $('#btn-export-svg').onclick = () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([treeSvg()], { type: 'image/svg+xml;charset=utf-8' })), download: `al-matarid-wall-tree-${new Date().toISOString().slice(0, 10)}.svg` });
    a.click(); URL.revokeObjectURL(a.href);
    toast('🖼️ تم تنزيل المشجر الفيكتور بنجاح');
  };
}

/* ---------- تقارير نشاط المستخدمين (أمر المالك 19 ديسمبر 2026) ---------- */
const _brepState = { items: null, users: [], user: 'all', branch: 'all', period: 'month' };
const _brepActorKey = a => a === 'المالك' ? 'owner' : a === 'المحرر' ? 'editor'
  : /^مسؤول فرع:/.test(a || '') ? 'branch:' + String(a).replace(/^مسؤول فرع:\s*/, '')
  : a === 'النظام' ? 'system' : 'unknown';
const _brepCat = c => {
  if (c.table === 'wives' && c.action === 'update' && c.changes && 'member_id' in c.changes) return 'ربط زوجة';
  if (c.table === 'branch_editors') return c.action === 'set' ? 'تعيين مسؤول فرع' : 'إلغاء مسؤول فرع';
  return (ACT[c.action] || c.action) + ' ' + (TBL[c.table] || c.table);
};
function _brepBranchOf(c) {
  const roots = new Set((S.branches || []).map(b => b.root_id));
  if (!roots.size) return null;
  if (c.table === 'branch_editors') return null;
  const ch = c.changes || {};
  let mid = null;
  if (c.table === 'members') mid = ch.id || (S.members.find(m => m.full_name === c.label) || {}).id;
  else if (c.table === 'wives') {
    const h = ch.husband_id;
    mid = Array.isArray(h) ? (h[1] || h[0]) : h || (S.wives.find(w => w.full_name === c.label) || {}).husband_id;
  }
  for (let p = S.byId.get(mid), i = 0; p && i < 60; p = S.byId.get(p.father_id), i++)
    if (roots.has(p.id)) return p.id;
  return null;
}
const _brepBranchSize = rootId => { let n = 0; const walk = id => { n++; (S.kids.get(id) || []).forEach(k => walk(k.id)); }; walk(rootId); return n; };
function _brepDemoItems() {
  if (Array.isArray(S.demoChanges)) return S.demoChanges;
  const d = n => new Date(Date.now() - n * 864e5).toISOString();
  const b0 = (S.branches || [])[0], del = b0 ? delegateName(b0) : 'مسؤول تجريبي';
  const m0 = S.members.find(m => m.father_id) || S.members[0] || {};
  return [
    { at: d(1), actor: 'مسؤول فرع: ' + del, table: 'members', action: 'insert', label: 'مولود تجريبي', changes: { id: m0.id, father_id: m0.father_id } },
    { at: d(2), actor: 'المالك', table: 'members', action: 'update', label: m0.full_name || '', changes: { city: ['النماص', 'أبها'] } },
    { at: d(3), actor: 'غير معروف', table: 'wives', action: 'update', label: 'زوجة تجريبية', changes: { member_id: [null, m0.id], husband_id: m0.id } },
  ];
}
async function openActivityReports() {
  $('.more').open = false;
  if (S.role !== 'owner' && !hasPerm('settings.log')) { toast('تقارير نشاط المستخدمين للمالك ومن له صلاحية سجل التغييرات فقط'); return; }
  let items, denied = '';
  if (CFG.DEMO) items = _brepDemoItems();
  else {
    try {
      const r = await rpc('list_changes', { p_passcode: S.code, p_limit: 500 });
      if (!r.success) { denied = r.message || 'تعذر جلب السجل'; items = []; }
      else items = r.items || [];
    } catch (err) { denied = err.message; items = []; }
  }
  let appUsers = [];
  try { appUsers = await usersList(); } catch (e) { appUsers = []; }
  _brepState.items = items.map(c => ({ ...c, _actor: _brepActorKey(c.actor), _branch: _brepBranchOf(c), _cat: _brepCat(c), _at: new Date(c.at) }));
  _brepState.users = [
    { key: 'owner', name: 'المالك', title: 'مالك الموقع' },
    { key: 'editor', name: 'المحرر', title: 'محرر العائلة' },
    ...(S.branches || []).map(b => ({ key: 'branch:' + delegateName(b), name: delegateName(b) || 'مسؤول فرع', title: 'مسؤول فرع ' + (S.byId.get(b.root_id)?.full_name || ''), branch: b.root_id })),
    ...appUsers.map(u => ({ key: 'app:' + u.name, name: u.name, title: u.title || 'مستخدم صلاحيات', appUser: true, active: u.active !== false })),
    { key: 'unknown', name: 'فاعل غير مسمى في السجل', title: 'أفعال مستخدمي الصلاحيات تُسجل «غير معروف» خادمياً حتى يوسَّع السجل' },
    { key: 'system', name: 'النظام', title: 'عمليات تلقائية' },
  ];
  _brepState.denied = denied;
  renderActivityReports();
}
function renderActivityReports() {
  const st = _brepState, items = st.items || [];
  const days = st.period === 'week' ? 7 : st.period === 'month' ? 30 : Infinity;
  const since = Date.now() - days * 864e5;
  const inPeriod = items.filter(c => c._at.getTime() >= since);
  const filtered = inPeriod.filter(c => (st.user === 'all' || c._actor === st.user) && (st.branch === 'all' || c._branch === st.branch));
  const perName = st.period === 'week' ? 'آخر أسبوع' : st.period === 'month' ? 'آخر شهر' : 'كل الفترة المسجلة';
  const fmtD = d => d.toLocaleString(dloc('ar-SA-u-ca-gregory'), { dateStyle: 'short', timeStyle: 'short' });
  const userRows = st.users.map(u => {
    const mine = inPeriod.filter(c => c._actor === u.key);
    const last = items.filter(c => c._actor === u.key).sort((a, b) => b._at - a._at)[0];
    const cnt = cat => mine.filter(c => c._cat.startsWith(cat)).length;
    return { u, total: mine.length, adds: cnt('إضافة'), edits: cnt('تعديل'), links: mine.filter(c => c._cat === 'ربط زوجة').length, last: last ? last._at : null };
  }).filter(r => r.total || r.last || !r.u.appUser || r.u.active);
  const branchRows = (S.branches || []).map(b => {
    const mine = inPeriod.filter(c => c._branch === b.root_id);
    const last = items.filter(c => c._branch === b.root_id).sort((a, b2) => b2._at - a._at)[0];
    return { b, total: mine.length, size: _brepBranchSize(b.root_id), last: last ? last._at : null };
  });
  const summaryText = [
    '🧾 تقارير نشاط المستخدمين — ' + perName,
    ...userRows.map(r => `- ${r.u.name} (${r.u.title}): ${r.total} عملية (إضافات ${r.adds}، تعديلات ${r.edits}، ربط زوجات ${r.links})، آخر نشاط: ${r.last ? fmtD(r.last) : 'غير مسجل'}${r.total ? '' : ' — خامل في الفترة'}`),
    ...branchRows.map(r => `- فرع ${S.byId.get(r.b.root_id)?.full_name || ''} (المسؤول ${delegateName(r.b)}، ${r.size} فرداً): ${r.total} عملية في الفترة${r.total ? '' : ' — خامل'}`),
    'أكواد بوابة النساء: غير مسجل في سجل التغييرات.',
  ].join('\n');
  showInfo(`<h2>🧾 تقارير نشاط المستخدمين</h2>
    <p class="sub">من سجل التغييرات القائم (آخر ${items.length} عملية مسجلة)${CFG.DEMO ? ' — بيانات تجريبية' : ''}. الفرع مشتق من العضو المعدَّل وسلسلته حتى رأس فرع معيّن، فعملية على عضو حُذف أو تغيّر اسمه قد تبقى بلا فرع. أفعال مستخدمي الصلاحيات تُسجل خادمياً «غير معروف» حتى يوسَّع السجل، وأكواد بوابة النساء غير مسجل في السجل.</p>
    ${st.denied ? `<p class="sub" style="color:#f87171">السجل خادمياً للمالك فقط حالياً، فلم تصل البيانات (${esc(st.denied)}). توسيعه لصلاحية سجل التغييرات يحتاج ملف SQL لاحقاً.</p>` : ''}
    <div class="row" style="flex-wrap:wrap;gap:8px">
      <label>المستخدم <select id="brep-user"><option value="all">الكل</option>${st.users.map(u => `<option value="${esc(u.key)}" ${st.user === u.key ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
      <label>الفرع <select id="brep-branch"><option value="all">الكل</option>${(S.branches || []).map(b => `<option value="${esc(b.root_id)}" ${st.branch === b.root_id ? 'selected' : ''}>${esc(S.byId.get(b.root_id)?.full_name || '')}</option>`).join('')}</select></label>
      <label>الفترة <select id="brep-period">
        <option value="week" ${st.period === 'week' ? 'selected' : ''}>أسبوع</option>
        <option value="month" ${st.period === 'month' ? 'selected' : ''}>شهر</option>
        <option value="all" ${st.period === 'all' ? 'selected' : ''}>الكل</option></select></label>
      <button type="button" class="ghost" id="brep-copy">📋 نسخ الملخص</button>
      <button type="button" class="ghost" id="brep-print">🖨️ طباعة</button>
    </div>
    <h3>من يعمل ومن خامل — ${perName}</h3>
    ${userRows.map(r => `<div class="evrow"><div><b>${esc(r.u.name)}</b> <small>${esc(r.u.title)}</small>
      <small>${r.total} عملية · إضافات ${r.adds} · تعديلات ${r.edits} · ربط زوجات ${r.links} · أكواد نساء: غير مسجل · آخر نشاط: ${r.last ? fmtD(r.last) : 'غير مسجل'}${r.total ? '' : ' · <span style="color:#f59e0b">خامل في الفترة</span>'}</small></div></div>`).join('') || '<p class="sub">لا مستخدمين.</p>'}
    <h3>الفروع ومسؤولوها</h3>
    ${branchRows.length ? branchRows.map(r => `<div class="evrow"><div><b>فرع ${esc(S.byId.get(r.b.root_id)?.full_name || '')}</b>
      <small>المسؤول: ${esc(delegateName(r.b))} · ${r.size} فرداً · ${r.total} عملية في الفترة · آخر نشاط: ${r.last ? fmtD(r.last) : 'غير مسجل'}${r.total ? '' : ' · <span style="color:#f59e0b">خامل في الفترة</span>'}</small></div></div>`).join('')
      : '<p class="sub">لا مسؤولي فروع معيّنين بعد — عيّنهم من «مسؤولو الفروع» لتظهر تقارير فروعهم هنا.</p>'}
    <h3>تفاصيل العمليات (${filtered.length})</h3>
    ${filtered.map(c => `<div class="evrow"><div><b>${esc(c._cat)}: ${esc(c.label || '')}</b>
      <small>${esc(c.actor)} · ${fmtD(c._at)}${c._branch ? ' · فرع ' + esc(S.byId.get(c._branch)?.full_name || '') : ''}</small></div></div>`).join('')
      || '<p class="sub">لا عمليات مطابقة للفلتر في الفترة.</p>'}`);
  $('#brep-user').onchange = e => { st.user = e.target.value; renderActivityReports(); };
  $('#brep-branch').onchange = e => { st.branch = e.target.value; renderActivityReports(); };
  $('#brep-period').onchange = e => { st.period = e.target.value; renderActivityReports(); };
  $('#brep-copy').onclick = async () => { try { await navigator.clipboard.writeText(summaryText); toast('تم نسخ الملخص'); } catch (e) { toast(summaryText.slice(0, 120)); } };
  $('#brep-print').onclick = () => window.print();
}

/* ---------- 62-ب) استعادة نسخة سابقة من البيانات — لقطات القاعدة (فرع تجربة) ---------- */
/* الاستعادة نفسها خادمية (secure_restore_snapshot ← admin_restore_snapshot) وتأخذ لقطة «قبل الاستعادة» تلقائيًا قبل أن تمسح شيئًا. */
async function openSnapshots() {
  $('.more').open = false;
  if (CFG.DEMO) return toast('اللقطات تعمل مع القاعدة الحقيقية فقط.');
  let items = null, rpcMissing = false;
  try {
    const r = await rpc('list_snapshots', { p_passcode: S.code });
    if (!r.success) return toast(r.message);
    items = r.items || [];
  } catch (e) { console.warn('[almatarid]', e); if (/تعذر الاتصال|انتهت مهلة/.test((e && e.message) || '')) return toast(e.message); rpcMissing = true; } /* fix26: انقطاع الشبكة ليس نقصاً في القاعدة */
  const row = s => `<div class="evrow"><div><b>لقطة رقم ${esc(s.id)} — ${esc(s.label || '')}</b><small>${esc(new Date(s.created_at).toLocaleString(dloc('ar-SA-u-ca-gregory'), { dateStyle: 'medium', timeStyle: 'short' }))} · ${s.members} فرداً · ${s.wives} زوجة · ${s.events} مناسبة</small></div>${S.role === 'owner' ? `<button class="ghost" data-restore="${esc(s.id)}" data-label="${esc(s.label || '')}">↩ استعادة</button>` : ''}</div>`;
  showInfo(`<h2>📸 اللقطات الاحتياطية</h2><p class="sub">يأخذ الخادم لقطة كل ليلة إن تغيّر شيء، حتى لو لم يفتح أحد الموقع. تبقى آخر 20 لقطة تلقائية، واليدوية تبقى دائماً.</p>
    ${rpcMissing ? '<p class="sub">قائمة اللقطات تحتاج تشغيل SQL التجريبي (02_trial_additions.sql) — يمكنك أخذ لقطة جديدة فقط الآن.</p>' : ''}
    <div class="row"><button id="snap-new">📸 لقطة جديدة الآن</button></div>
    ${items ? (items.map(row).join('') || '<p class="sub">لا توجد لقطات بعد.</p>') : ''}`);
  $('#snap-new').onclick = async () => { try { const r = await rpc('secure_snapshot', { p_passcode: S.code }); toast(r.success ? (r.duplicate ? `لا تغيير منذ اللقطة ${r.id} — لم تُنشأ نسخة مكررة` : `تم حفظ لقطة رقم ${r.id}`) : r.message); if (r.success) openSnapshots(); } catch (err) { toast(err.message); } };
  document.querySelectorAll('#profile-body [data-restore]').forEach(b => b.onclick = async () => {
    const id = +b.dataset.restore;
    if (!await confirmDlg(`استعادة اللقطة رقم ${id} (${b.dataset.label})؟\nستُلغى كل التغييرات بعدها، وتُحفظ لقطة «قبل الاستعادة» تلقائياً.\nاللقطات الجديدة تشمل المجلس وردود الحضور أيضاً، وبقية الأقسام ما عدا الصندوق.`)) return;
    if (!await confirmDlg('تأكيد أخير: متابعة الاستعادة؟')) return;
    /* A-01: الاستعادة إجراء حساس — لا تتم إلا بعد تحقق خادمي ناجح */
    verifyOwner2FA(async () => {
      try {
        const args = { p_passcode: S.code, p_id: id, p_confirm: 'RESTORE' };
        if (_owner2faServerReady) args.p_2fa_token = _owner2faToken;
        const r = await rpc('secure_restore_snapshot', args);
        if (!r.success) return toast(r.message || 'تعذرت الاستعادة');
        toast(r.message || 'تمت الاستعادة'); $('#profile').close(); await refresh(); await loadFamilyState(); /* fix40: المجلس وردود الحضور ضمن اللقطة — وإلا بقيت نسخة الجهاز القديمة معروضة */
      } catch (err) { toast(err.message); }
    });
  });
}

/* ---------- 51) بطاقة النسب الرقمية للواتساب (فرع تجربة) ---------- */
function openLineageCard(targetId = null) {
  /* fix72: القائمة بسلسلة النسب (لا الاسم المفرد)، ومرتبة بها فيتجاور المتشابهون */
  const listName = m => chainName(m, S.byId.get(m.father_id) ? 40 : 4);
  const members = [...S.members].sort((a, b) => listName(a).localeCompare(listName(b), 'ar'));
  const target = targetId && S.byId.has(targetId) ? S.byId.get(targetId) : (S.roots[0] || S.members[0]);
  if (!target) return;

  /* fix72: الفرع أحد أبناء المؤسس (فروع الشجرة نفسها) ثم المؤسس — لا المؤسس مباشرة */
  const branchHead = m => { const c = getAncestryChain(m); return c.length > 1 ? c[c.length - 2] : null; };
  const branchOf = m => { const h = branchHead(m); return h ? 'فرع ' + firstPart(h) : ''; };
  const chain = getAncestryChain(target);
  const founder = firstPart(chain[chain.length - 1]);
  const branchName = branchOf(target);
  const branchLine = branchName ? `${branchName}، ثم الجد المؤسس ${founder}` : `الجد المؤسس ${founder}`;
  const kidsCount = kidsAll(target.id).length;
  const gNum = gen(target);
  /* fix73: الحالة ودعاؤها من gender وis_alive كما سُجّلا — صيغة واحدة للبطاقة ولنص واتساب.
     من لم يُسجَّل جنسه فصيغة محايدة، ومن لا قيمة لحالته فلا يُذكر عنه حياة ولا وفاة */
  const [status, dua] = typeof target.is_alive !== 'boolean' ? [] : ({
    male: [['متوفى رحمه الله', 'غفر الله له وأسكنه فسيح جناته'], ['حي يرزق', 'حفظه الله ورعاه']],
    female: [['متوفاة رحمها الله', 'غفر الله لها وأسكنها فسيح جناته'], ['حية ترزق', 'حفظها الله ورعاها']]
  }[target.gender] || [['في ذمة الله', 'اللهم اغفر وارحم'], ['على قيد الحياة', 'أطال الله العمر على طاعته']])[+target.is_alive];
  const shownName = chainName(target, 4), fullLineageText = chainName(target);

  /* fix72: علامة RLM أول كل سطر عربي تثبّت اتجاهه، والرابط وحده في سطره مرة واحدة */
  const waShareText = [
    '🌿 *بطاقة النسب الرقمية* 🌿',
    '',
    `👤 *الاسم الكامل:* ${fullLineageText}`,
    '📜 *النسب:* أسرة آل مطارد — بنو عمرو',
    `🎖️ *الجيل:* ${gNum}`,
    `🌳 *الفرع:* ${branchLine}`,
    cityOf(target) ? `📍 *المدينة:* ${cityOf(target)}` : null,
    status ? `🤲 *الحالة:* ${status}` : null,
    status ? dua : null,
    '',
    '🔗 *شجرة العائلة التفاعلية:*'
  ].filter(x => x !== null).map(l => l && '\u200F' + l).concat('https://almataridfamily.github.io/ALMatarid/').join('\n');

  const html = `
    <div class="lcard-wrap">
      <div class="fstats-head">
        <h2>📇 بطاقة النسب الرقمية للمشاركة</h2>
        <p class="sub">توثيق سلسلة النسب والبيانات العائلية ببطاقة رقمية جاهزة للمشاركة عبر واتساب</p>
      </div>

      <div>
        <label class="fl">اختر العضو<div class="selrow"><input class="selfilter" type="search" placeholder="🔍 ابحث بالاسم…" data-tg="lcard-sel" autocomplete="off"><select id="lcard-sel">
          ${members.map(m => `<option value="${esc(m.id)}" ${m.id === target.id ? 'selected' : ''}>${esc(listName(m))} (${T('genWord')} ${gen(m)})</option>`).join('')}
        </select></div></label>
        <div id="lcard-hits" class="lc-hits" hidden></div>
      </div>

      <div class="lcard-box" id="lcard-display">
        <div class="lcard-top">
          <div style="font-size:.875rem;color:var(--gold);letter-spacing:1px;font-weight:700">« ذُرِّيَّةً بَعْضُهَا مِن بَعْضٍ »</div>
          <div style="font-size:.875rem;color:var(--mut)">شجرة أسرة آل مطارد - بنو عمرو</div>
          <div class="lcard-name">${esc(shownName)}</div>
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:4px 0">
            <span class="bd" style="background:rgba(245,158,11,.15);border:1px solid var(--gold);color:var(--gold);padding:2px 8px;border-radius:99px;font-size:.875rem">الجيل ${gNum}</span>
            <span class="bd" style="background:rgba(56,189,248,.15);border:1px solid #38bdf8;color:#38bdf8;padding:2px 8px;border-radius:99px;font-size:.875rem">${esc(branchName || 'الجد المؤسس')}</span>
            ${cityOf(target) ? `<span class="bd" style="background:rgba(148,163,184,.15);border:1px solid var(--line);color:var(--txt);padding:2px 8px;border-radius:99px;font-size:.875rem">📍 ${esc(cityOf(target))}</span>` : ''}
          </div>
          ${status ? `<div class="lcard-status"><div>الحالة: <b>${status}</b></div><div class="lcard-dua">${dua}</div></div>` : ''}
        </div>

        <div class="lcard-chain">
          <div style="font-size:.875rem;color:var(--gold);margin-bottom:4px;font-weight:700">📜 سلسلة النسب المتصل:</div>
          <div><b>${esc(fullLineageText)}</b></div>
          <div style="font-size:.875rem;color:var(--mut);margin-top:6px">الفرع: <b>${esc(branchLine)}</b></div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;text-align:center;font-size:.875rem;background:rgba(0,0,0,.2);border-radius:8px;padding:8px">
          <div><span style="color:var(--mut)">الأبناء:</span> <b>${kidsCount}</b></div>
          <div><span style="color:var(--mut)">الكنية:</span> <b>${esc(target.nickname || '—')}</b></div>
          <div><span style="color:var(--mut)">سنة الميلاد:</span> <b>${esc(target.birth_year_text || (target.birth_date ? target.birth_date.slice(0,4) : '—'))}</b></div>
        </div>
      </div>

      <div class="lcard-actions">
        <button type="button" class="lcard-btn-wa" id="btn-lcard-wa">
          <span>💬 مشاركة عبر واتساب</span>
        </button>
        <button type="button" class="btn ghost" id="btn-lcard-copy" style="padding:9px 14px">
          <span>📋 نسخ النص</span>
        </button>
        <button type="button" class="btn ghost" id="btn-lcard-view" style="padding:9px 14px">
          <span>🌳 عرض في الشجرة</span>
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const sel = $('#lcard-sel');
  if (sel) {
    sel.onchange = () => openLineageCard(sel.value);
    /* fix72: البحث يصفّي القائمة (النمط القائم)، وتظهر المطابقات تحته أثناء الكتابة */
    const inp = document.querySelector('.selfilter[data-tg="lcard-sel"]'), hits = $('#lcard-hits');
    bindSelectSearch(sel, inp);
    inp.addEventListener('input', () => {
      const q = stripKin(sq(inp.value));
      const found = q ? members.map(m => [m, stripKin(sq(listName(m))).indexOf(q)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]) : [];
      hits.hidden = !q;
      hits.innerHTML = !q ? '' : !found.length ? '<p class="sub">لا يوجد اسم مطابق</p>'
        : found.slice(0, 30).map(([m]) => `<button type="button" class="lc-hit" data-lc="${esc(m.id)}"><b>${esc(listName(m))}</b><small>الجيل ${gen(m)}${branchOf(m) ? ' · ' + esc(branchOf(m)) : ''}</small></button>`).join('')
          + (found.length > 30 ? `<p class="sub">و${found.length - 30} غيرهم — أكمل الاسم</p>` : '');
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') hits.querySelector('[data-lc]')?.click(); });
    hits.addEventListener('click', e => { const b = e.target.closest('[data-lc]'); if (b) openLineageCard(b.dataset.lc); });
  }

  const btnWa = $('#btn-lcard-wa');
  if (btnWa) {
    btnWa.onclick = () => {
      const url = `https://wa.me/?text=${encodeURIComponent(waShareText)}`;
      window.open(url, '_blank');
    };
  }

  const btnCopy = $('#btn-lcard-copy');
  if (btnCopy) {
    btnCopy.onclick = async () => {
      await copyText(waShareText, 'تم نسخ بطاقة النسب بنجاح!');
    };
  }

  const btnView = $('#btn-lcard-view');
  if (btnView) {
    btnView.onclick = () => {
      $('#profile').close();
      centerOnMember(target.id);
    };
  }
}

/* ---------- 52) دعوات الاجتماعات وتأكيد الحضور (فرع تجربة) ---------- */
function getEventRsvps(evId) {
  try {
    const raw = localStorage.getItem(`almatarid_rsvp_${evId}`);
    if (raw) return objs(JSON.parse(raw));
  } catch (e) { console.warn('[almatarid]', e);}
  return [];
}
const rsvpCanStill = (e, name) => {
  if (!rsvpClosed(e)) return true;
  if (S.role === 'owner' || S.role === 'editor') return true;
  if (S.role === 'branch' && name) { const m = S.members.find(x => x.full_name === String(name).trim()); return !!(m && inBranch(m)); }
  return false;
};
const rsvpPrivilegeNote = () => S.role === 'owner' ? T('rsvpNoteOwner') : S.role === 'editor' ? T('rsvpNoteEditor') : S.role === 'branch' ? T('rsvpNoteBranch') : '';
function saveEventRsvp(evId, entry, ev) {
  /* الجولة 10 — البند 4: إغلاق تأكيد الحضور من بداية يوم المناسبة (مقارنة تاريخ فقط)؛
     الاستثناء: المالك (الكل)، المحرر (حسب صلاحياته)، مسؤول الفرع (أفراد فرعه فقط — يُطابَق الاسم بعضو في فرعه، ويرفض عند عدم المطابقة). */
  if (ev && rsvpClosed(ev) && !rsvpCanStill(ev, entry.name)) return null;
  /* fix04: حدود الخادم (SQL 18) — معرّف قصير، 1000 رد، 100 كيلوبايت؛ والملاحظة 300 حرف */
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(evId))) { toast('⚠️ معرّف المناسبة غير صالح للحضور'); return false; }
  entry = { ...entry, name: String(entry.name || '').slice(0, 120), note: String(entry.note || '').slice(0, 300) };
  const list = getEventRsvps(evId);
  const idx = list.findIndex(x => String(x.name || '').trim() === entry.name.trim());
  if (idx >= 0) list[idx] = entry;
  else if (list.length >= 1000) { toast('⚠️ بلغ الحضور حده (1000 رد)'); return false; }
  else list.push(entry);
  const json = JSON.stringify(list);
  if (new TextEncoder().encode(json).length > 95000) { toast('⚠️ قائمة الحضور بلغت حدها من الحجم'); return false; }
  try {
    localStorage.setItem(`almatarid_rsvp_${evId}`, json);
  } catch (e) { console.warn('[almatarid]', e); toast('⚠️ مساحة التخزين على الجهاز ممتلئة — لم يُحفظ الرد'); return false; }
  return list;
}
function shareEventInviteWhatsapp(e) {
  const d = new Date(e.t || e.event_date);
  const f = (loc, o) => d.toLocaleString(loc, o);
  const rsvps = getEventRsvps(e.id);
  const confirmed = rsvps.filter(r => r.status === 'yes');
  const totalGuests = confirmed.reduce((acc, c) => acc + 1 + (Number(c.guests) || 0), 0);

  const txt = `💌 *دعوة لاجتماع أسرة آل مطارد (بنو عمرو)* 💌\n\n` +
    `يسرنا دعوتكم لحضور: *${e.title}*\n\n` +
    `📅 *الموعد:* ${f(dloc('ar-SA-u-ca-islamic-umalqura'), { dateStyle: 'full' })}\n` +
    `🗓️ *الموافق:* ${f(dloc('ar-SA-u-ca-gregory'), { dateStyle: 'full', timeStyle: 'short' })}\n` +
    (e.location_name ? `📍 *المكان:* ${e.location_name}\n` : '') +
    (e.location_url ? `🗺️ *رابط الموقع:* ${e.location_url}\n` : '') +
    (e.description ? `📝 *التفاصيل:* ${e.description.split('\n')[0]}\n\n` : '\n') +
    `👥 *عدد المؤكدين حضورهم حتى الآن:* ${totalGuests} ${fardW(totalGuests)}\n\n` +
    `يرجى تأكيد حضوركم عبر موقع الشجرة:\n` +
    `🔗 https://almataridfamily.github.io/ALMatarid/`;

  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, '_blank');
}
function renderEventRSVP(e, container) {
  if (!container || !e) return;
  const evId = String(e.id);
  const rsvps = getEventRsvps(evId);

  const yesList = rsvps.filter(r => r.status === 'yes');
  const maybeList = rsvps.filter(r => r.status === 'maybe');
  const noList = rsvps.filter(r => r.status === 'no');
  const totalExpected = yesList.reduce((acc, c) => acc + 1 + (Number(c.guests) || 0), 0);

  const memOptions = [...S.members].filter(m => !m.name_masked).sort((a,b) => a.full_name.localeCompare(b.full_name, 'ar'));

  container.innerHTML = `
    <div class="rsvp-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <b style="color:var(--gold);font-size:.92rem">📋 تأكيد الحضور (RSVP)</b>
        <button type="button" class="btn ghost" id="btn-rsvp-wa-share" style="padding:4px 8px;font-size:.875rem">
          💬 إرسال بطاقة الدعوة للواتساب
        </button>
      </div>

      <div class="rsvp-stats">
        <span class="rsvp-pill yes">✅ مؤكد (${yesList.length})</span>
        <span class="rsvp-pill maybe">⏳ ربما (${maybeList.length})</span>
        <span class="rsvp-pill no">❌ معتذر (${noList.length})</span>
        <span class="rsvp-pill" style="background:rgba(245,158,11,.15);border:1px solid var(--gold);color:var(--gold)">
          👥 إجمالي الحضور المتوقع: ${totalExpected}
        </span>
      </div>

      <form id="rsvp-form" style="background:rgba(0,0,0,.25);border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:10px">
        <div style="font-size:.875rem;color:var(--mut);margin-bottom:6px">سجّل تأكيد حضورك للاجتماع:</div>
        <div class="rsvp-form-row">
          <div>
            <label style="font-size:.875rem;color:var(--mut)">الاسم:</label>
            <input list="rsvp-mem-list" id="rsvp-name" placeholder="ابحث أو اكتب اسمك" required style="width:100%;font-size:.875rem;padding:6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt)">
            <datalist id="rsvp-mem-list">
              ${memOptions.map(m => `<option value="${esc(m.full_name)}">`).join('')}
            </datalist>
          </div>
          <div>
            <label style="font-size:.875rem;color:var(--mut)">حالة الحضور:</label>
            <select id="rsvp-status" style="width:100%;font-size:.875rem;padding:6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt)">
              <option value="yes">سأحضر بإذن الله ✅</option>
              <option value="maybe">حضور محتمل ⏳</option>
              <option value="no">أعتذر لظرف ❌</option>
            </select>
          </div>
        </div>
        <div class="rsvp-form-row" style="margin-top:6px">
          <div>
            <label for="rsvp-guests" style="font-size:.875rem;color:var(--mut)">عدد المرافقين (من الأسرة/الأبناء):</label>
            <input type="number" id="rsvp-guests" min="0" max="20" value="0" style="width:100%;font-size:.875rem;padding:6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt)">
          </div>
          <div>
            <label style="font-size:.875rem;color:var(--mut)">ملاحظة أو تبريكات:</label>
            <input type="text" id="rsvp-note" placeholder="مثلاً: سنحضر بعد صلاة المغرب" style="width:100%;font-size:.875rem;padding:6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--txt)">
          </div>
        </div>
        <div style="margin-top:8px;text-align:end">
          <button type="submit" style="background:var(--gold);color:#1c1204;font-size:.875rem;padding:6px 16px;border-radius:6px;font-weight:700">
            ✓ حفظ تأكيد الحضور
          </button>
        </div>
      </form>

      <div style="font-size:.875rem;color:var(--gold);font-weight:700;margin-bottom:6px">
        قائمة المسجلين (${rsvps.length}):
      </div>
      <div class="rsvp-list">
        ${rsvps.length ? rsvps.map(r => `
          <div class="rsvp-item">
            <div>
              <b>${esc(r.name)}</b>
              ${Number(r.guests) > 0 ? `<span style="font-size:.875rem;color:var(--mut)"> (+${r.guests} مرافقين)</span>` : ''}
              ${r.note ? `<div style="font-size:.875rem;color:var(--mut)">«${esc(r.note)}»</div>` : ''}
            </div>
            <span class="rsvp-pill ${esc(r.status)}">
              ${r.status === 'yes' ? 'حاضر ✅' : (r.status === 'maybe' ? 'محتمل ⏳' : 'معتذر ❌')}
            </span>
          </div>
        `).join('') : '<p class="sub" style="text-align:center;padding:6px 0">كن أول من يؤكد حضوره!</p>'}
      </div>
    </div>
  `;

  const form = container.querySelector('#rsvp-form');
  /* الجولة 10 — البند 4: بعد إغلاق المهلة يُخفى النموذج عن الأفراد العاديين وتظهر رسالة القفل؛
     ويبقى مفتوحاً للمالك/المحرر/مسؤول الفرع مع ملاحظة الاستثناء. */
  const closed = rsvpClosed(e);
  const privileged = closed && ['owner', 'editor', 'branch'].includes(S.role);
  if (form && closed && !privileged) {
    const div = document.createElement('div');
    div.style.cssText = 'background:rgba(0,0,0,.25);border:1px solid var(--line);border-radius:8px;padding:12px;margin-bottom:10px;font-size:.875rem;color:var(--mut);text-align:center';
    div.textContent = T('rsvpClosed');
    form.replaceWith(div);
  } else if (form && privileged) {
    const note = document.createElement('div');
    note.style.cssText = 'font-size:.875rem;color:var(--gold);margin-bottom:8px';
    note.textContent = rsvpPrivilegeNote();
    form.before(note);
  }
  if (form) {
    form.onsubmit = ev => {
      ev.preventDefault();
      const name = container.querySelector('#rsvp-name').value.trim();
      const status = container.querySelector('#rsvp-status').value;
      const guests = parseInt(container.querySelector('#rsvp-guests').value, 10) || 0;
      const note = container.querySelector('#rsvp-note').value.trim();
      if (!name) return;

      const saved = saveEventRsvp(evId, { name, status, guests, note, time: Date.now() }, e);
      if (saved === false) return; /* حدّ الحضور — رسالته ظهرت */
      if (!saved) { toast(T('rsvpRefused')); return; }
      toast('تم حفظ تأكيد الحضور بنجاح!');
      renderEventRSVP(e, container);
    };
  }

  const shareBtn = container.querySelector('#btn-rsvp-wa-share');
  if (shareBtn) {
    shareBtn.onclick = () => shareEventInviteWhatsapp(e);
  }
}
function openInvites(selectedEventId = null) {
  const events = [...(S.events || [])].sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
  const upcoming = events.filter(e => new Date(e.event_date).getTime() >= Date.now() - 86400000);
  const activeEvents = upcoming.length ? upcoming : events;
  if (!activeEvents.length) {
    showInfo(`
      <div class="fstats-head">
        <h2>${T('invTitle')}</h2>
        <p class="sub">${T('invEmpty')}</p>
      </div>`);
    return;
  }

  const curEv = selectedEventId ? (activeEvents.find(e => String(e.id) === String(selectedEventId)) || activeEvents[0]) : activeEvents[0];
  const d = new Date(curEv.t || curEv.event_date);
  const f = (loc, o) => d.toLocaleString(loc, o);

  const html = `
    <div class="lcard-wrap">
      <div class="fstats-head">
        <h2>${T('invTitle2')}</h2>
        <p class="sub">${T('invSub')}</p>
      </div>

      <div style="display:flex;gap:8px;align-items:center;margin:6px 0">
        <label for="invite-sel" style="font-size:.875rem;font-weight:700">${T('invChoose')}</label>
        <select id="invite-sel" style="flex:1;padding:6px 10px;border-radius:8px;background:var(--bg);border:1px solid var(--line);color:var(--txt)">
          ${activeEvents.map(e => `<option value="${esc(e.id)}" ${e.id === curEv.id ? 'selected' : ''}>${esc(e.title)} (${dayGr(e.event_date)})</option>`).join('')}
        </select>
      </div>

      <div class="invite-card">
        <div class="invite-head">
          <div>
            <div style="font-size:.875rem;color:var(--gold);font-weight:700">${T('invHead')}</div>
            <h3 style="font-size:1.15rem;color:#fff;margin:4px 0">${esc(curEv.title)}</h3>
          </div>
          <span style="font-size:1.8rem">💌</span>
          ${canEvents() ? `<button type="button" data-ee="${esc(curEv.id)}" style="flex:none">✏️ تعديل</button>` : ''}
        </div>

        <div style="background:rgba(0,0,0,.3);border-radius:8px;padding:10px;font-size:.875rem;line-height:1.7;color:#cbd5e1;margin-bottom:8px">
          <div>${T('invDate')} ${f(isEn() ? 'en-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura', { dateStyle: 'full' })}</div>
          <div>${T('invGreg')} ${f(isEn() ? 'en-GB' : 'ar-SA-u-ca-gregory', { dateStyle: 'full', timeStyle: 'short' })}</div>
          ${curEv.location_name ? `<div>${T('invPlace')} ${esc(curEv.location_name)}</div>` : ''}
          ${httpUrl(curEv.location_url) ? `<div>${T('invMap')} <a href="${esc(curEv.location_url)}" target="_blank" rel="noopener" style="color:var(--gold)">${T('invOpenMap')}</a></div>` : ''}
          ${curEv.description ? `<div style="margin-top:6px;border-top:1px dashed rgba(255,255,255,.1);padding-top:6px">${esc(curEv.description).replace(/\n/g, '<br>')}</div>` : ''}
        </div>

        <div id="invite-rsvp-target"></div>
      </div>
    </div>
  `;

  showInfo(html);

  const sel = $('#invite-sel');
  if (sel) {
    sel.onchange = () => openInvites(sel.value);
  }

  renderEventRSVP(curEv, $('#invite-rsvp-target'));
}

/* ---------- 53) أرشيف وثائق وصور العائلة القديمة (فرع تجربة) ---------- */
function getArchiveItems() {
  try {
    return famList('almatarid_archive_items');
  } catch (e) { console.warn('[almatarid]', e);}
  return [];
}
/* fix26: نموذج واحد للإضافة والتعديل — كانت الإضافة سلسلة أسئلة «إلغاء» أيٍّ منها لا يُلغي، والتعديل لا يحدّث وصف الحقبة */
const archFields = it => [
  { k: 'title', label: 'عنوان الوثيقة أو الصورة', req: true, val: it.title || '' },
  { k: 'type', label: 'النوع', type: 'select', opts: [['doc', '📜 صك ومخطوط'], ['photo', '📷 صورة تاريخية'], ['letter', '✉️ رسالة ومراسلة']], val: it.type || 'doc' },
  { k: 'year_hijri', label: 'السنة الهجرية', type: 'select', opts: yearOpts(true, 1000, '— غير معروفة —'), val: it.year_hijri || '' },
  { k: 'description', label: 'وصف موجز للوثيقة', type: 'area', val: it.description || '' },
  { k: 'transcription', label: 'نص الوثيقة المفرغ', type: 'area', val: it.transcription || '' },
  { k: 'source', label: 'المصدر أو الحافظ', val: it.source || '' },
  { k: 'img', label: 'صورة الوثيقة (اختياري — تُصغَّر قبل الحفظ)', type: 'file' }];
/* fix85: كانت كل وثيقة جديدة تظهر بصورة الشعار، ولا سبيل لرفع صورتها */
const archPhoto = async d => d.img && d.img.size ? compressDocPhoto(d.img) : null;
const archFits = list => { if (new TextEncoder().encode(JSON.stringify(list)).length > 950000) throw new Error('امتلأ قسم الأرشيف — احذف صورة أو وثيقة قديمة ثم أضف'); };
function archValues(d, it) {
  const y = parseInt(d.year_hijri, 10), [era, eraLabel] = isNaN(y) ? ['post1410', 'غير محددة'] : y < 1350 ? ['pre1350', 'ما قبل 1350 هـ'] : y < 1380 ? ['1350_1380', '1350 - 1380 هـ'] : y < 1410 ? ['1380_1410', '1380 - 1410 هـ'] : ['post1410', '1410 هـ فصاعداً'];
  return { title: d.title.trim(), type: d.type,
    typeName: d.type === 'photo' ? 'صورة تاريخية' : d.type === 'letter' ? 'رسالة ومراسلة' : 'صك ومخطوط شرعي',
    typeIcon: d.type === 'photo' ? '📷' : d.type === 'letter' ? '✉️' : '📜',
    year_hijri: isNaN(y) ? null : y, ...(isNaN(y) && it && !it.year_hijri ? {} : { era, eraLabel }),
    description: d.description.trim(), transcription: d.transcription.trim(), source: d.source.trim() };
}
function editArchiveItem(item, after) {
  const seen = { ...item };
  openForm('✏️ تعديل وثيقة الأرشيف', archFields(item), async d => {
    const photo = await archPhoto(d);
    if (photo) archFits(famList('almatarid_archive_items').map(x => x.id === item.id ? { ...x, image_url: photo } : x));
    const cur = famEdit('almatarid_archive_items', item.id, x => { famPatch(x, seen, archValues(d, x)); if (photo) x.image_url = photo; });
    toast('✅ تم تعديل الوثيقة'); if (after) after(cur);
  }, 'حفظ', delOf(`الوثيقة «${item.title}»`, 'almatarid_archive_items', item.id, null, () => openFamilyArchive()));
}
function openArchiveItemDetail(item) {
  const html = `
    <div class="arch-modal-view">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div>
          <span class="bd" style="background:rgba(245,158,11,.15);border:1px solid var(--gold);color:var(--gold);padding:2px 8px;border-radius:99px;font-size:.875rem">
            ${esc(item.typeIcon)} ${esc(item.typeName)}
          </span>
          <h2 style="font-size:1.15rem;color:#fff;margin:6px 0">${esc(item.title)}</h2>
          <div style="font-size:.875rem;color:var(--mut)">
            📅 ${item.year_hijri ? esc(item.year_hijri) + ' هـ' : 'بلا تاريخ'}${item.year_greg ? ' (' + esc(item.year_greg) + ' م)' : ''} · ${esc(item.eraLabel)}
          </div>
        </div>
        ${canEdit() ? '<button type="button" id="btn-edit-archive-detail" style="flex:none">✏️ تعديل</button>' : ''}
      </div>

      <img src="${esc(shownImg(item.image_url))}" alt="${esc(item.title)}" class="arch-modal-img">

      <div style="font-size:.875rem;color:#e2e8f0;line-height:1.7;background:rgba(255,255,255,.03);padding:10px;border-radius:8px">
        ${esc(item.description)}
      </div>

      <div class="arch-transcription">
        <b style="color:var(--gold);display:block;margin-bottom:6px">📖 نص الوثيقة المفرغ للقراءة:</b>
        «${esc(item.transcription)}»
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;font-size:.875rem;color:var(--mut);border-top:1px solid var(--line);padding-top:8px">
        <span><b>المصدر:</b> ${esc(item.source || 'أرشيف الأسرة')}</span>
        <span><b>الصلة:</b> ${esc(item.members_linked || 'عام للأسرة')}</span>
      </div>

      <div style="display:flex;gap:8px;margin-top:6px">
        <button type="button" class="btn lcard-btn-wa" id="btn-share-arch-wa">
          💬 مشاركة الوثيقة بالواتساب
        </button>
        <button type="button" class="btn ghost" id="btn-back-archive">
          ← العودة للأرشيف
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const editBtn = $('#btn-edit-archive-detail');
  if (editBtn) editBtn.onclick = () => editArchiveItem(item, openArchiveItemDetail);
  const shareBtn = $('#btn-share-arch-wa');
  if (shareBtn) {
    shareBtn.onclick = () => {
      const txt = `📜 *وثيقة تاريخية من أرشيف أسرة آل مطارد (بنو عمرو)* 📜\n\n` +
        `🔖 *العنوان:* ${item.title}\n` +
        `📅 *التاريخ:* ${item.year_hijri ? item.year_hijri + ' هـ' : 'بلا تاريخ'}${item.year_greg ? ' (' + item.year_greg + ' م)' : ''}\n` +
        `📑 *النوع:* ${item.typeName}\n` +
        `📝 *النبذة:* ${item.description}\n\n` +
        `📖 *النص المفرغ:* «${item.transcription}»\n\n` +
        `🔗 شاهد الأرشيف كاملاً: https://almataridfamily.github.io/ALMatarid/`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, '_blank');
    };
  }

  const backBtn = $('#btn-back-archive');
  if (backBtn) {
    backBtn.onclick = () => openFamilyArchive();
  }
}
function openFamilyArchive() {
  const allItems = getArchiveItems().sort((a, b) => a.year_hijri - b.year_hijri);

  const renderGrid = (items) => {
    if (!items.length) {
      return '<p class="sub" style="text-align:center;padding:20px;grid-column:1/-1">لا توجد وثائق مطابقة لخيارات التصفية.</p>';
    }
    return items.map(it => `
      <div class="arch-card" data-arch-id="${esc(it.id)}" tabindex="0" role="button">
        <div class="arch-thumb-box">
          <img src="${esc(shownImg(it.image_url))}" alt="${esc(it.title)}" class="arch-thumb" loading="lazy">
          <span class="arch-pill-type">${esc(it.typeIcon)} ${esc(it.typeName)}</span>
          <span class="arch-pill-date">${it.year_hijri ? esc(it.year_hijri) + ' هـ' : 'بلا تاريخ'}</span>
        </div>
        <div class="arch-content">
          <div class="arch-title">${esc(it.title)}</div>
          <div class="arch-desc">${esc(it.description)}</div>
          <div class="arch-meta">
            <span>📅 ${it.year_hijri ? esc(it.year_hijri) + ' هـ' : 'بلا تاريخ'}${it.year_greg ? ' (' + esc(it.year_greg) + ' م)' : ''}</span>
            ${canEdit() ? `<button type="button" class="x" data-edit-arch="${esc(it.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
            <span style="color:var(--gold)">عرض التفاصيل ←</span>
          </div>
        </div>
      </div>
    `).join('');
  };

  const html = `
    <div class="archive-wrap">
      <div class="fstats-head">
        <h2>📜 أرشيف وثائق وصور العائلة القديمة</h2>
        <p class="sub">موسوعة رقمية للصكوك التاريخية، المخطوطات القديمة، الصور النادرة، والمراسلات الأسرية مرتبة زمنياً</p>
      </div>

      <div class="archive-filters">
        <input type="search" id="arch-q" placeholder="🔍 ابحث في عنوان أو نص الوثيقة…" style="flex:1;min-width:160px;padding:6px 10px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
        <select id="arch-era-filter" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
          <option value="all">جميع الفترات الزمنية</option>
          <option value="pre1350">ما قبل 1350 هـ (أوائل القرن 14)</option>
          <option value="1350_1380">1350 - 1380 هـ</option>
          <option value="1380_1410">1380 - 1410 هـ</option>
          <option value="post1410">1410 هـ فصاعداً</option>
        </select>
        <select id="arch-type-filter" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
          <option value="all">جميع أنواع الوثائق</option>
          <option value="doc">📜 صكوك ومخطوطات</option>
          <option value="photo">📷 صور تاريخية</option>
          <option value="letter">✉️ رسائل ومكاتبات</option>
        </select>
        <select id="arch-sort" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
          <option value="asc">الأقدم تاريخاً أولاً</option>
          <option value="desc">الأحدث تاريخاً أولاً</option>
        </select>
      </div>

      <div class="archive-grid" id="arch-grid-box">
        ${renderGrid(allItems)}
      </div>
      ${canEdit() ? `
      <div style="display:flex;justify-content:flex-end;margin-top:12px">
        <button type="button" class="fstats-btn" id="btn-add-archive" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">➕ إضافة وثيقة أو صورة للأرشيف</button>
      </div>` : ''}
    </div>
  `;

  showInfo(html);

  const gridBox = $('#arch-grid-box');
  const qInp = $('#arch-q');
  const eraSel = $('#arch-era-filter');
  const typeSel = $('#arch-type-filter');
  const sortSel = $('#arch-sort');

  const updateList = () => {
    const q = stripKin(norm(qInp.value || ''));
    const era = eraSel.value;
    const type = typeSel.value;
    const sort = sortSel.value;

    let filtered = allItems.filter(it => {
      if (era !== 'all' && it.era !== era) return false;
      if (type !== 'all' && it.type !== type) return false;
      if (q) {
        const text = stripKin(norm(`${it.title} ${it.description} ${it.transcription} ${it.members_linked}`));
        if (!text.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'desc') filtered.sort((a, b) => b.year_hijri - a.year_hijri);
    else filtered.sort((a, b) => a.year_hijri - b.year_hijri);

    gridBox.innerHTML = renderGrid(filtered);
    bindCardClicks();
  };

  const bindCardClicks = () => {
    gridBox.querySelectorAll('[data-edit-arch]').forEach(btn => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const item = allItems.find(x => x.id === btn.dataset.editArch);
        if (!item) return;
        editArchiveItem(item, () => openFamilyArchive());
      };
    });
    gridBox.querySelectorAll('[data-arch-id]').forEach(card => {
      card.onclick = () => {
        const item = allItems.find(x => x.id === card.dataset.archId);
        if (item) openArchiveItemDetail(item);
      };
    });
  };

  qInp.oninput = updateList;
  eraSel.onchange = updateList;
  typeSel.onchange = updateList;
  sortSel.onchange = updateList;

  // إضافة وثيقة حقيقية (مالك/محرر فقط) — بلا عناصر افتراضية
  const addBtn = $('#btn-add-archive');
  if (addBtn) {
    addBtn.onclick = () => openForm('➕ إضافة وثيقة أو صورة للأرشيف', archFields({}), async d => {
      const item = { id: 'arch_user_' + Date.now(), ...archValues(d), year_greg: null, image_url: (await archPhoto(d)) || 'logo.jpg', members_linked: '' };
      archFits([item, ...famList('almatarid_archive_items')]);
      famAdd('almatarid_archive_items', item);
      toast('✅ أُضيفت الوثيقة إلى الأرشيف');
      openFamilyArchive();
    });
  }

  bindCardClicks();
}

/* ---------- 55) وضع العرض التلقائي للشاشات والاجتماعات (فرع تجربة) ---------- */
let kioskInterval = null, kioskClock = null;
let kioskSlideIdx = 0;
let isKioskPlaying = true, kioskWake = null;
/* fix38 (طلب المالك): الشجرة نفسها على التلفزيون — شريحة لكل من له أحفاد: أبناؤه بطاقات، وأحفاده تحت آبائهم، فلا يسقط اسم.
   التلفزيون يراه كل الحاضرين: تُحجب النساء كما يراها الأفراد، ولو كان الجهاز بحساب المالك أو مفتوحاً ببوابة النساء */
const tvMasked = m => !!(m.name_masked || m.name_hidden || (isFemale(m) && !m.name_public && !S.womenPublic));
function tvTreeSlides() {
  const kids = m => S.kids.get(m.id) || [], out = [], seen = new Set();
  const nm = m => `<span class="${m.is_alive === false ? 'tv-rip' : ''}">${tvMasked(m) ? 'اسم محجوب' : esc(shortName(m))}</span>`, girl = m => isFemale(m) && tvMasked(m);
  const girls = L => { const n = L.filter(girl).length; return !n ? '' : n === 1 ? 'ابنة' : n === 2 ? 'ابنتان' : n <= 10 ? n + ' بنات' : n + ' بنتاً'; };
  const line = m => { const a = []; for (let p = m; p && a.length < 5; p = S.byId.get(p.father_id)) a.push(firstPart(p)); return a.join(' بن '); }; /* حتى المؤسس باسمه الأول، لا بنسبه الطويل */
  const walk = m => {
    if (seen.has(m.id)) return; seen.add(m.id);
    const ks = kids(m), big = ks.some(k => kids(k).length); if (!ks.length || (!big && S.byId.has(m.father_id))) return;
    const shown = ks.filter(k => !girl(k)), g = girls(ks), all = getSubtree(m.id).length - 1;
    out.push({ tv: m.id, ms: Math.min(24000, 9000 + 220 * ks.reduce((n, k) => n + 1 + kids(k).length, 0)), render: () => `
      <div class="kiosk-slide tv-tree">
        <div class="tv-sub">${m.father_id ? `🌳 أبناء وأحفاد · الجيل ${gen(m)}` : '🌳 مؤسس الشجرة'} · الذرية ${all}${ks.some(k => k.is_alive === false || kids(k).some(x => x.is_alive === false)) ? ' · <span class="tv-rip">بالرمادي: رحمهم الله</span>' : ''}</div>
        <h2 class="tv-title">${tvMasked(m) ? 'اسم محجوب' : esc(m.father_id ? line(m) : m.full_name)}${m.is_alive === false ? ` <small>${esc(ripText(m))}</small>` : ''}</h2>
        <div class="tv-grid">${shown.map(k => { const kk = kids(k), names = kk.filter(x => !girl(x)).map(nm), kg = girls(kk), go = kk.some(x => kids(x).length); if (kg) names.push(`<span class="tv-girls">${names.length ? 'و' : ''}${kg}</span>`);
          return `<${go ? `button type="button" data-tv="${esc(k.id)}"` : 'div'} class="tv-card${kk.length ? '' : ' tv-leaf'}"><b>${nm(k)}</b>${names.length ? `<span class="tv-kids">${names.join('')}</span>` : ''}</${go ? 'button' : 'div'}>`; }).join('')}
          ${g ? `<div class="tv-card tv-leaf"><b class="tv-girls">${shown.length ? 'و' : ''}${g}</b></div>` : ''}</div>
      </div>` });
    ks.forEach(walk);
  };
  (S.roots || []).forEach(walk);
  return out;
}
/* الخط يكبر بقدر الشاشة ثم يصغر حتى تتسع الشريحة كاملة؛ والجوال الطولي يبقى قابلاً للتمرير */
function tvFit(stage) {
  const el = stage.querySelector('.tv-tree'); if (!el) return;
  const h = innerHeight, w = innerWidth; if (w < h && w < 700) { el.style.fontSize = '15px'; return; }
  for (let f = Math.min(h * .04, w * .024), min = h * .017; ; f *= .95) { el.style.fontSize = f + 'px'; if (f <= min || stage.scrollHeight <= stage.clientHeight + 1) return; }
}
function openKioskMode() {
  clearInterval(kioskInterval); clearInterval(kioskClock); isKioskPlaying = true; /* fix26: الخروج أثناء الإيقاف كان يفتح العرض التالي يدور وزره يقول غير ذلك */
  const existing = document.querySelector('.kiosk-overlay');
  if (existing) existing.remove();

  const roots = S.roots || [];
  const totalCount = S.members.length;
  const maxGen = Math.max(1, ...S.members.map(gen));
  const aliveCount = S.members.filter(m => m.is_alive !== false).length;
  const deceasedCount = totalCount - aliveCount;
  const upEvents = [...(S.events || [])].filter(e => new Date(e.event_date).getTime() >= Date.now() - 86400000).slice(0, 3);
  const elders = S.members.filter(m => gen(m) <= 2 && !tvMasked(m));

  const slides = [
    // Slide 1: Welcome
    {
      title: 'شجرة أسرة آل مطارد - بنو عمرو',
      render: () => `
        <div class="kiosk-slide">
          <img src="${logoSq()}" alt="" width="110" height="110" style="border-radius:50%;border:3px solid var(--gold);box-shadow:0 0 30px rgba(245,158,11,.4)">
          <div style="font-size:1.6rem;color:var(--gold);font-weight:800;letter-spacing:1px">« ذُرِّيَّةً بَعْضُهَا مِن بَعْضٍ »</div>
          <h1 style="font-size:2.6rem;margin:6px 0;font-weight:900;text-shadow:0 4px 16px rgba(0,0,0,.8)">
            مرحباً بكم في اجتماع أسرة آل مطارد
          </h1>
          <p style="font-size:1.3rem;color:#cbd5e1;max-width:750px;line-height:1.7">
            «وَأُو۟لُوا۟ ٱلْأَرْحَامِ بَعْضُهُمْ أَوْلَىٰ بِبَعْضٍ فِى كِتَـٰبِ ٱللَّهِ»<br>
            حياكم الله في ملتقى الأسرة وصلة الأرحام وتوثيق الأنساب والتاريخ المجيد
          </p>
          <div style="margin-top:10px;font-size:1rem;color:var(--gold);background:rgba(245,158,11,.1);border:1px solid var(--gold);padding:8px 24px;border-radius:99px">
            📍 بني عمرو · عسير · المملكة العربية السعودية
          </div>
        </div>
      `
    },
    // Slide 2: Statistics
    {
      title: 'إحصائيات وأرقام الشجرة العائلية',
      render: () => `
        <div class="kiosk-slide">
          <div style="font-size:1.1rem;color:var(--gold);font-weight:700">📊 شجرة العائلة بالأرقام</div>
          <h2 style="font-size:2.2rem;margin:0 0 10px 0;font-weight:800">سجل متصل عبر الأجيال والتاريخ</h2>
          <div class="kiosk-stat-grid">
            <div class="kiosk-stat-box">
              <div class="kiosk-stat-num">${totalCount}</div>
              <div class="kiosk-stat-lbl">إجمالي أفراد العائلة</div>
            </div>
            <div class="kiosk-stat-box">
              <div class="kiosk-stat-num">${maxGen}</div>
              <div class="kiosk-stat-lbl">أجيال موثقة</div>
            </div>
            <div class="kiosk-stat-box">
              <div class="kiosk-stat-num">${aliveCount}</div>
              <div class="kiosk-stat-lbl">أحياء حفظهم الله</div>
            </div>
            <div class="kiosk-stat-box">
              <div class="kiosk-stat-num">${deceasedCount}</div>
              <div class="kiosk-stat-lbl">المتوفون رحمهم الله</div>
            </div>
          </div>
          <div style="background:rgba(0,0,0,.4);border:1px solid var(--line);border-radius:12px;padding:14px 20px;width:100%;font-size:1rem;color:#cbd5e1">
            🏛️ <b>فروع الأسرة الرئيسية:</b> ${esc((getMajorBranches().length ? getMajorBranches().map(b => b.root) : roots).map(r => r.full_name).join(' · '))}
          </div>
        </div>
      `
    },
    // Slide 3: Founders & Elders
    {
      title: 'أعلام وأجداد الجيل الأول والثاني',
      render: () => `
        <div class="kiosk-slide">
          <div style="font-size:1.1rem;color:var(--gold);font-weight:700">🎖️ رواد التأسيس والأجداد</div>
          <h2 style="font-size:2.2rem;margin:0 0 10px 0;font-weight:800">أعلام وفروع آل مطارد - بنو عمرو</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;width:100%">
            ${elders.slice(0, 6).map(m => `
              <div style="background:rgba(15,23,42,.75);border:1px solid var(--gold);border-radius:12px;padding:14px;text-align:center">
                <div style="font-size:1.15rem;font-weight:800;color:var(--gold)">${esc(m.full_name)}</div>
                <div style="font-size:.875rem;color:#cbd5e1;margin-top:4px">${T('genWord')} ${gen(m)} · ${m.is_alive === false ? ripText(m) : keepText(m)}</div>
                <div style="font-size:.875rem;color:var(--mut);margin-top:4px">${esc(cityOf(m) || '—')}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `
    },
    // Slide 4: Upcoming Events
    {
      title: 'مناسبات ولقاءات الأسرة القادمة',
      render: () => `
        <div class="kiosk-slide">
          <div style="font-size:1.1rem;color:var(--gold);font-weight:700">🎉 مناسبات واجتماعات العائلة</div>
          <h2 style="font-size:2.2rem;margin:0 0 10px 0;font-weight:800">المواعيد واللقاءات الدورية</h2>
          <div style="display:flex;flex-direction:column;gap:12px;width:100%;max-width:750px">
            ${upEvents.length ? upEvents.map(e => `
              <div style="background:rgba(15,23,42,.8);border:1.5px solid var(--gold);border-radius:12px;padding:16px;text-align:start;display:flex;justify-content:space-between;align-items:center">
                <div>
                  <h3 style="font-size:1.25rem;color:#fff;margin:0 0 6px 0">${esc(e.title)}</h3>
                  <div style="font-size:.9rem;color:#cbd5e1">📅 ${dayBoth(e.event_date)} · ${esc(e.location_name || 'المكان لم يُحدد')}</div>
                </div>
                <span style="font-size:2rem">💌</span>
              </div>
            `).join('') : '<p style="font-size:1.2rem;color:var(--mut)">لا توجد مناسبات قادمة مجدولة حالياً.</p>'}
          </div>
        </div>
      `
    }
  ];

  const treeSlides = tvTreeSlides(); slides.splice(1, 0, ...treeSlides); /* الشجرة بعد الترحيب */
  let deck = slides; kioskSlideIdx = 0;

  const overlay = document.createElement('div');
  overlay.className = 'kiosk-overlay';
  overlay.innerHTML = `
    <div class="kiosk-top-bar">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-size:1.4rem">📺</span>
        <div>
          <b style="color:var(--gold);font-size:1.1rem">وضع العرض العائلي للشاشات والاجتماعات</b>
          <div style="font-size:.75rem;color:var(--mut)" id="kiosk-time"></div>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button type="button" id="btn-kiosk-tree" aria-pressed="false" style="background:transparent;border:1px solid var(--gold);color:var(--gold);border-radius:6px;padding:6px 12px;cursor:pointer;font-weight:700;font-size:.85rem">
          🌳 الشجرة فقط
        </button>
        <button type="button" id="btn-kiosk-play" style="background:transparent;border:1px solid var(--line);color:#fff;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:.85rem">
          ⏸️ إيقاف
        </button>
        <button type="button" id="btn-kiosk-fs" style="background:transparent;border:1px solid var(--line);color:#fff;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:.85rem">
          ⛶ ملء الشاشة
        </button>
        <button type="button" id="btn-kiosk-exit" style="background:rgba(239,68,68,.2);border:1px solid #ef4444;color:#fca5a5;border-radius:6px;padding:6px 14px;cursor:pointer;font-weight:700;font-size:.85rem">
          ✕ ${isEn() ? 'Exit' : 'خروج'}
        </button>
      </div>
    </div>

    <div class="kiosk-slide-stage" id="kiosk-stage"></div>

    <div class="kiosk-bottom-bar">
      <button type="button" id="btn-kiosk-prev" style="background:transparent;border:1px solid var(--line);color:#fff;border-radius:6px;padding:6px 14px;cursor:pointer">
        ‹ السابق
      </button>
      <div class="kiosk-dots" id="kiosk-dots"></div>
      <button type="button" id="btn-kiosk-next" style="background:transparent;border:1px solid var(--line);color:#fff;border-radius:6px;padding:6px 14px;cursor:pointer">
        التالي ›
      </button>
    </div>
  `;

  document.body.appendChild(overlay);

  const stage = overlay.querySelector('#kiosk-stage');
  const dotsBox = overlay.querySelector('#kiosk-dots');
  const timeBox = overlay.querySelector('#kiosk-time');
  const playBtn = overlay.querySelector('#btn-kiosk-play');
  const fsBtn = overlay.querySelector('#btn-kiosk-fs');
  const exitBtn = overlay.querySelector('#btn-kiosk-exit');
  const nextBtn = overlay.querySelector('#btn-kiosk-next');
  const prevBtn = overlay.querySelector('#btn-kiosk-prev');

  const updateTime = () => {
    if (timeBox) timeBox.textContent = new Date().toLocaleTimeString(dloc('ar-SA'), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  updateTime();
  kioskClock = setInterval(updateTime, 1000);

  const renderCurrentSlide = () => {
    const s = deck[kioskSlideIdx];
    if (stage) { stage.innerHTML = s.render(); stage.scrollTop = 0; tvFit(stage); }
    /* fix38: الشرائح صارت بالعشرات فلا تتسع لها نقاط */
    dotsBox.innerHTML = `<span class="kiosk-count">${kioskSlideIdx + 1} من ${deck.length}</span>`;
  };
  const goSlide = i => { kioskSlideIdx = i; renderCurrentSlide(); if (isKioskPlaying) startAutoPlay(); };

  const nextSlide = () => {
    kioskSlideIdx = (kioskSlideIdx + 1) % deck.length;
    renderCurrentSlide();
  };

  const prevSlide = () => {
    kioskSlideIdx = (kioskSlideIdx - 1 + deck.length) % deck.length;
    renderCurrentSlide();
  };

  renderCurrentSlide();

  const startAutoPlay = () => {
    if (kioskInterval) clearInterval(kioskInterval);
    kioskInterval = setTimeout(() => { nextSlide(); startAutoPlay(); }, deck[kioskSlideIdx].ms || 8500); /* الشريحة الأكثر أسماءً تبقى أطول */
  };
  startAutoPlay();

  playBtn.onclick = () => {
    isKioskPlaying = !isKioskPlaying;
    if (isKioskPlaying) {
      playBtn.textContent = '⏸️ إيقاف';
      startAutoPlay();
    } else {
      playBtn.textContent = '▶ تشغيل';
      clearInterval(kioskInterval);
    }
  };

  nextBtn.onclick = () => {
    nextSlide();
    if (isKioskPlaying) startAutoPlay();
  };

  prevBtn.onclick = () => {
    prevSlide();
    if (isKioskPlaying) startAutoPlay();
  };

  /* لمس بطاقة أبٍ يفتح شريحة ذريته */
  stage.onclick = e => { const c = e.target.closest('[data-tv]'), i = c ? deck.findIndex(s => s.tv === c.dataset.tv) : -1; if (i >= 0) goSlide(i); };
  const treeBtn = overlay.querySelector('#btn-kiosk-tree');
  if (!treeSlides.length) treeBtn.hidden = true;
  treeBtn.onclick = () => {
    const cur = deck[kioskSlideIdx], only = deck === slides; deck = only ? treeSlides : slides;
    treeBtn.setAttribute('aria-pressed', only); treeBtn.textContent = only ? '📺 كل الشرائح' : '🌳 الشجرة فقط'; goSlide(Math.max(0, deck.indexOf(cur)));
  };
  /* أسهم لوحة المفاتيح وجهاز التحكم، وإعادة الملاءمة عند تدوير الشاشة أو تكبيرها */
  const onKey = e => { if (e.key === 'ArrowLeft' || e.key === 'PageDown') nextBtn.click(); else if (e.key === 'ArrowRight' || e.key === 'PageUp') prevBtn.click(); else return; e.preventDefault(); };
  const onSize = () => tvFit(stage);
  /* الشاشة لا تنطفئ أثناء العرض (حيث يدعمها المتصفح) */
  const keepOn = () => { if (!document.hidden && overlay.isConnected) navigator.wakeLock?.request('screen').then(l => { if (overlay.isConnected) kioskWake = l; else l.release(); }).catch(() => {}); };
  addEventListener('keydown', onKey); addEventListener('resize', onSize); document.addEventListener('visibilitychange', keepOn); keepOn();
  if (!overlay.requestFullscreen) fsBtn.hidden = true; /* الآيفون لا يدعمه، والعرض يملأ صفحته أصلاً */

  fsBtn.onclick = () => {
    if (!document.fullscreenElement) {
      overlay.requestFullscreen?.().catch(() => {});
      fsBtn.textContent = '⛶ نافذة عادية';
    } else {
      document.exitFullscreen?.().catch(() => {});
      fsBtn.textContent = '⛶ ملء الشاشة';
    }
  };

  exitBtn.onclick = () => {
    if (kioskInterval) clearInterval(kioskInterval);
    clearInterval(kioskClock);
    removeEventListener('keydown', onKey); removeEventListener('resize', onSize); document.removeEventListener('visibilitychange', keepOn);
    kioskWake?.release().catch(() => {}); kioskWake = null;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    overlay.remove();
  };
}

/* ---------- 56) دفتر العائلة - سجل المواليد والوفيات والزواجات (فرع تجربة) ---------- */
function openFamilyBook(activeTab = 'births') {
  const members = [...S.members];
  const wives = [...(S.wives || [])];

  const html = `
    <div class="fbook-wrap">
      <div class="fstats-head">
        <h2>📖 دفتر العائلة وسجل الأنساب والوقائع</h2>
        <p class="sub">السجل التوثيقي الشامل لمواليد ووفيات وزواجات ومصاهرات أسرة آل مطارد - بنو عمرو</p>
      </div>

      <div class="fbook-tabs">
        <button type="button" class="fbook-tab-btn ${activeTab === 'births' ? 'active' : ''}" data-tab="births">
          👶 سجل المواليد (${members.filter(m => !m.name_masked).length})
        </button>
        <button type="button" class="fbook-tab-btn ${activeTab === 'deaths' ? 'active' : ''}" data-tab="deaths">
          🕊️ سجل الوفيات (${members.filter(m => m.is_alive === false).length})
        </button>
        <button type="button" class="fbook-tab-btn ${activeTab === 'marriages' ? 'active' : ''}" data-tab="marriages">
          💍 سجل الزواجات والمصاهرات (${wives.length})
        </button>
      </div>

      <div style="display:flex;gap:8px;align-items:center;margin:4px 0">
        <input type="search" id="fbook-q" placeholder="🔍 تصفية وبحث في السجل الحالي…" style="flex:1;padding:6px 10px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
      </div>

      <div id="fbook-content"></div>
    </div>
  `;

  showInfo(html);

  const container = $('#fbook-content');
  const qInp = $('#fbook-q');

  const renderBirths = (filterTxt = '') => {
    let list = members.filter(m => !m.name_masked);
    if (filterTxt) {
      const q = stripKin(norm(filterTxt));
      list = list.filter(m => stripKin(norm(m.full_name || '')).includes(q) || stripKin(norm(m.birth_year_text || '')).includes(q));
    }
    list.sort((a, b) => {
      const ya = birthHy(a) || 0, yb = birthHy(b) || 0; /* fix87: الهجري والميلادي بتقويم واحد */
      return ya - yb;
    });

    return `
      <div class="fbook-table-box">
        <table class="fbook-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الجيل</th>
              <th>سنة / تاريخ الميلاد</th>
              <th>الأب</th>
              <th>الترتيب</th>
              <th>المدينة</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((m, i) => {
              const father = m.father_id ? S.byId.get(m.father_id) : null;
              const bYear = livingHidden(m) ? (m.birth_year_text ? m.birth_year_text + ' (التاريخ محمي 🔒)' : 'محمي 🔒') : (m.birth_year_text || (m.birth_date ? datePair(m.birth_date) : 'غير مدون'));
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td><b>${nameBtn(m)}</b></td>
                  <td>${T('genWord')} ${gen(m)}</td>
                  <td>${esc(bYear)}</td>
                  <td>${father ? nameBtn(father) : '—'}</td>
                  <td>${m.birth_order || '—'}</td>
                  <td>${livingHidden(m) ? '—' : esc(cityOf(m) || '—')}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderDeaths = (filterTxt = '') => {
    let list = members.filter(m => m.is_alive === false);
    if (filterTxt) {
      const q = stripKin(norm(filterTxt));
      list = list.filter(m => stripKin(norm(m.full_name || '')).includes(q) || stripKin(norm(m.death_year_text || '')).includes(q));
    }
    list.sort((a, b) => {
      const ya = deathHy(a) || 0, yb = deathHy(b) || 0; /* fix87: الهجري والميلادي بتقويم واحد */
      return ya - yb;
    });

    return `
      <div class="fbook-table-box">
        <table class="fbook-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الجيل</th>
              <th>سنة / تاريخ الوفاة</th>
              <th>الفرع</th>
              <th>الدعاء المأثور</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((m, i) => {
              const dYear = m.death_year_text || (m.death_date ? datePair(m.death_date) : 'غير مدون');
              const chain = getAncestryChain(m);
              const root = chain[chain.length - 1];
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td><b>${nameBtn(m)}</b></td>
                  <td>${T('genWord')} ${gen(m)}</td>
                  <td>${esc(dYear)}</td>
                  <td>${root ? esc(root.full_name) : 'آل مطارد'}</td>
                  <td style="color:#6ee7b7">${isFemale(m) ? 'رحمها الله وأسكنها' : 'رحمه الله وأسكنه'} الفردوس الأعلى 🤲</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderMarriages = (filterTxt = '') => {
    let list = wives;
    if (filterTxt) {
      const q = stripKin(norm(filterTxt));
      list = list.filter(w => stripKin(norm(w.full_name || '')).includes(q) || stripKin(norm(w.family_name || '')).includes(q));
    }

    // Kinship stats
    const famCounts = {};
    wives.forEach(w => {
      const f = (w.family_name || '').trim();
      if (f) famCounts[f] = (famCounts[f] || 0) + 1;
    });
    const topFams = Object.entries(famCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return `
      ${topFams.length ? `
        <div style="background:rgba(245,158,11,.08);border:1px solid var(--gold);border-radius:8px;padding:8px 12px;margin-bottom:8px;font-size:.875rem">
          🏛️ <b>أبرز العائلات والقبائل المصاهرة لأسرة آل مطارد:</b> ${topFams.map(([f, c]) => `${esc(f)} (${c})`).join(' · ')}
        </div>
      ` : ''}

      <div class="fbook-table-box">
        <table class="fbook-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الزوج</th>
              <th>الزوجة</th>
              <th>العائلة / القبيلة المصاهرة</th>
              <th>حالة الزواج</th>
              <th>الأبناء</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((w, i) => {
              const husband = w.husband_id ? S.byId.get(w.husband_id) : null;
              const kids = S.members.filter(x => x.wife_mother_id === w.id);
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td><b>${husband ? nameBtn(husband) : '—'}</b></td>
                  <td>${esc(w.full_name)}</td>
                  <td><span class="bd" style="background:rgba(56,189,248,.12);border:1px solid #38bdf8;color:#38bdf8;padding:2px 8px;border-radius:99px;font-size:.875rem">${esc(w.family_name || 'غير محددة')}</span></td>
                  <td>${w.marriage_status === 'divorced' ? '<span style="color:#f87171">زوجة سابقة (طلاق)</span>' : '<span style="color:#34d399">زواج قائم</span>'}</td>
                  <td>${kids.length ? `${kids.length} أبناء (${kids.map(k => esc(k.first || k.full_name.split(' ')[0])).join('، ')})` : '—'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderActive = () => {
    const q = (qInp.value || '').trim();
    if (activeTab === 'births') container.innerHTML = renderBirths(q);
    else if (activeTab === 'deaths') container.innerHTML = renderDeaths(q);
    else if (activeTab === 'marriages') container.innerHTML = renderMarriages(q);
  };

  renderActive();

  qInp.oninput = renderActive;

  document.querySelectorAll('.fbook-tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.fbook-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      qInp.value = '';
      renderActive();
    };
  });
}

/* ---------- 57) تذكير بالدعاء للمتوفين في ذكرى وفاتهم (فرع تجربة) ---------- */
function renderDuaCards(list, sampleDua) {
  if (!list.length) {
    return '<p class="sub" style="text-align:center;padding:20px;grid-column:1/-1">لا توجد نتائج مطابقة.</p>';
  }

  return list.map(m => {
    const chain = getAncestryChain(m);
    const chainNames = chain.map(c => c.first || c.full_name.split(' ')[0]).join(' بن ');
    const dDate = m.death_date ? datePair(m.death_date) : (m.death_year_text ? `${yearTxt(m.death_year_text)} (تقريباً)` : ripText(m));
    const duaText = sampleDua(m);

    return `
      <div class="dua-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div class="dua-card-title">${nameBtn(m)}</div>
          <span class="bd" style="background:rgba(52,211,153,.15);border:1px solid #34d399;color:#34d399;padding:2px 8px;border-radius:99px;font-size:.875rem">${T('genWord')} ${gen(m)}</span>
        </div>
        <div class="dua-card-chain">
          <b>النسب:</b> ${esc(chainNames)}
        </div>
        <div style="font-size:.875rem;color:var(--mut)">
          📅 تاريخ/سنة الوفاة: <b>${esc(dDate)}</b> ${cityOf(m) ? `· 📍 ${esc(cityOf(m))}` : ''}
        </div>
        <div class="dua-text-box">
          ${esc(duaText)}
        </div>
        <button type="button" class="dua-btn-wa" data-mid="${esc(m.id)}">
          💬 إرسال تذكير بالدعاء للواتساب
        </button>
      </div>
    `;
  }).join('');
}
function bindDuaWaButtons(list, sampleDua) {
  document.querySelectorAll('.dua-btn-wa').forEach(btn => {
    btn.onclick = () => {
      const m = list.find(x => x.id === btn.dataset.mid);
      if (!m) return;
      const dDate = m.death_date ? datePair(m.death_date) : yearTxt(m.death_year_text), h = isFemale(m) ? 'ها' : 'ه';
      const txt = `🕊️ *تذكير بالدعاء ${isFemale(m) ? 'لفقيدة' : 'لفقيد'} أسرة آل مطارد (بنو عمرو)* 🕊️\n\n` +
        `👤 *${isFemale(m) ? 'المتوفاة' : 'المتوفى'}:* ${m.full_name} (رحم${h} الله)\n` +
        (dDate ? `📅 *سنة/تاريخ الوفاة:* ${dDate}\n` : '') +
        `🤲 *دعاء:* «اللهم اغفر ل${h} وارحم${h} وعاف${h} واعف عن${h}، وأكرم نزل${h} ووسّع مدخل${h}، واجعل قبر${h} روضة من رياض الجنة وأسكن${h} الفردوس الأعلى من الجنة»\n\n` +
        `نسألكم الدعاء ل${h} بالرحمة والمغفرة.\n` +
        `🔗 شجرة العائلة: https://almataridfamily.github.io/ALMatarid/`;

      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`, '_blank');
    };
  });
}
function openDuaMemorial() {
  const deceased = S.members.filter(m => m.is_alive === false);
  const now = new Date();
  const curHijri = gregToHijri(utcDay(now));

  deceased.sort((a, b) => {
    return (deathHy(a) || 0) - (deathHy(b) || 0);
  });

  const sampleDua = m => { const h = isFemale(m) ? 'ها' : 'ه'; return `«اللهم اغفر لـ (${m.full_name}) وارحم${h} وعاف${h} واعف عن${h}، وأكرم نزل${h} ووسّع مدخل${h}، واغسل${h} بالماء والثلج والبرد، ونقّ${h} من الخطايا كما ينقى الثوب الأبيض من الدنس، وأدخل${h} الجنة وأعذ${h} من عذاب القبر ومن عذاب النار... اللهم آمين»`; }; /* fix26: للمتوفاة بضميرها */

  const html = `
    <div class="dua-wrap">
      <div class="dua-banner">
        <div style="font-size:1.6rem;margin-bottom:4px">🤲</div>
        <h2 style="font-size:1.3rem;margin:0 0 6px 0;font-weight:800">«إِذَا مَاتَ ابْنُ آدَمَ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثٍ... أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ»</h2>
        <p style="font-size:.875rem;margin:0;line-height:1.6;opacity:.95">
          تذكير بالدعاء والصدقة والبر لأموات وأجداد أسرة آل مطارد - بنو عمرو الذين سبقونا بالإيمان<br>
          الشهر الهجري الحالي: <b>${HJ_MONTHS[curHijri.m - 1]} ${curHijri.y} هـ</b>
        </p>
      </div>

      <div style="display:flex;gap:8px;align-items:center;margin:4px 0">
        <input type="search" id="dua-q" placeholder="🔍 ابحث بالاسم عن قريب أو جد متوفى…" style="flex:1;padding:6px 10px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
      </div>

      <div class="dua-grid" id="dua-grid-box">
        ${renderDuaCards(deceased, sampleDua)}
      </div>
    </div>
  `;

  showInfo(html);

  const grid = $('#dua-grid-box');
  const qInp = $('#dua-q');

  const updateSearch = () => {
    const q = stripKin(norm(qInp.value || ''));
    const filtered = deceased.filter(m => {
      if (!q) return true;
      return stripKin(norm(m.full_name || '')).includes(q) || stripKin(norm(m.death_year_text || '')).includes(q);
    });
    grid.innerHTML = renderDuaCards(filtered, sampleDua);
    bindDuaWaButtons(filtered, sampleDua);
  };

  qInp.oninput = updateSearch;
  bindDuaWaButtons(deceased, sampleDua);
}

/* ---------- 58) تقويم العائلة السنوي (فرع تجربة) ---------- */
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const GREG_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function getFixedOccasions(year, month) {
  // month: 0-indexed (0 to 11)
  const occ = [];
  if (month === 1 && 22) occ.push({ day: 22, title: '🇸🇦 يوم التأسيس السعودي', type: 'national' });
  if (month === 8 && 23) occ.push({ day: 23, title: '🇸🇦 اليوم الوطني السعودي', type: 'national' });
  /* fix87: المناسبات الإسلامية بحسب تقويم أم القرى — كان الوصف يعد بها ولا تظهر */
  for (let d = 1, n = new Date(year, month + 1, 0).getDate(); d <= n; d++) {
    const h = gregToHijri(new Date(Date.UTC(year, month, d)));
    const title = h.m === 9 && h.d === 1 ? '🌙 أول رمضان' : h.m === 10 && h.d === 1 ? '🎉 عيد الفطر' : h.m === 12 && h.d === 9 ? '🕋 يوم عرفة' : h.m === 12 && h.d === 10 ? '🐑 عيد الأضحى' : '';
    if (title) occ.push({ day: d, title, type: 'islamic' });
  }
  return occ.sort((a, b) => a.day - b.day);
}
function openAnnualCalendar(viewYear = null, viewMonth = null) {
  const now = new Date();
  const curY = viewYear != null ? viewYear : now.getFullYear();
  const curM = viewMonth != null ? viewMonth : now.getMonth();

  const firstDay = new Date(curY, curM, 1);
  const startDayIdx = firstDay.getDay(); // 0: Sun, 1: Mon, ...
  const daysInMonth = new Date(curY, curM + 1, 0).getDate();

  const events = (S.events || []).filter(e => {
    const d = new Date(e.event_date);
    return d.getFullYear() === curY && d.getMonth() === curM;
  });

  const fixedOcc = getFixedOccasions(curY, curM);

  const daysHtml = [];
  // Empty cells before start of month
  for (let i = 0; i < startDayIdx; i++) {
    daysHtml.push('<div class="cal-day" style="opacity:.25"></div>');
  }

  // Days of current month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(curY, curM, d);
    const hj = gregToHijri(utcDay(dateObj));
    const isToday = now.getFullYear() === curY && now.getMonth() === curM && now.getDate() === d;
    const dayEvs = events.filter(e => new Date(e.event_date).getDate() === d);
    const dayFixed = fixedOcc.filter(o => o.day === d);
    const hasAny = dayEvs.length || dayFixed.length;

    daysHtml.push(`
      <div class="cal-day ${isToday ? 'today' : ''} ${hasAny ? 'has-event' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="cal-day-num">${d}</span>
          <span class="cal-day-hj">${hj.d} ${HJ_MONTHS[hj.m - 1].slice(0, 5)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px;overflow:hidden">
          ${dayFixed.map(f => `<span class="cal-ev-dot" style="background:#0284c7;color:#fff" title="${esc(f.title)}">${esc(f.title)}</span>`).join('')}
          ${dayEvs.map(e => `<span class="cal-ev-dot" data-ev-id="${esc(e.id)}" style="cursor:pointer" title="${esc(e.title)}">🎉 ${esc(e.title)}</span>`).join('')}
        </div>
      </div>
    `);
  }

  const html = `
    <div class="cal-wrap">
      <div class="fstats-head">
        <h2>📅 تقويم العائلة السنوي (هجري وميلادي)</h2>
        <p class="sub">متابعة مواعيد مناسبات واجتماعات الأسرة مع المناسبات الوطنية والإسلامية</p>
      </div>

      <div class="cal-header">
        <div style="display:flex;align-items:center;gap:8px">
          <button type="button" class="btn ghost" id="btn-cal-prev" style="padding:4px 10px">‹ الشهر السابق</button>
          <b style="font-size:1.1rem;color:var(--gold)">${GREG_MONTHS[curM]} ${curY} م</b>
          <button type="button" class="btn ghost" id="btn-cal-next" style="padding:4px 10px">الشهر التالي ›</button>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn ghost" id="btn-cal-today" style="padding:4px 10px;font-size:.875rem">اليوم</button>
        </div>
      </div>

      <div class="cal-grid">
        ${AR_DAYS.map(dayName => `<div class="cal-day-head">${dayName}</div>`).join('')}
        ${daysHtml.join('')}
      </div>

      <div style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px;margin-top:6px">
        ${fixedOcc.length ? `<div style="font-size:.875rem;line-height:1.8;margin-bottom:6px">${fixedOcc.map(o => `<div><b>${esc(o.title)}</b> · <span style="color:var(--mut)">${dayBoth(new Date(curY, curM, o.day))}</span></div>`).join('')}<div style="color:var(--mut)">المناسبات الإسلامية بحسب تقويم أم القرى، والرؤية هي المعتمدة.</div></div>` : ''}
        <b style="color:var(--gold);font-size:.875rem;display:block;margin-bottom:6px">🎉 مناسبات هذا الشهر (${events.length}):</b>
        ${events.length ? events.map(e => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:.875rem">
            <div>
              <b>${esc(e.title)}</b> · <span style="color:var(--mut)">📅 ${dayBoth(e.event_date)}</span>
            </div>
            <button type="button" class="x" data-evopen="${esc(e.id)}" style="color:var(--gold)">التفاصيل ←</button>
          </div>
        `).join('') : '<p class="sub" style="margin:0;font-size:.875rem">لا توجد اجتماعات عائلية مجدولة في هذا الشهر.</p>'}
      </div>
    </div>
  `;

  showInfo(html);

  const prevBtn = $('#btn-cal-prev');
  const nextBtn = $('#btn-cal-next');
  const todayBtn = $('#btn-cal-today');

  if (prevBtn) {
    prevBtn.onclick = () => {
      let m = curM - 1, y = curY;
      if (m < 0) { m = 11; y--; }
      openAnnualCalendar(y, m);
    };
  }

  if (nextBtn) {
    nextBtn.onclick = () => {
      let m = curM + 1, y = curY;
      if (m > 11) { m = 0; y++; }
      openAnnualCalendar(y, m);
    };
  }

  if (todayBtn) {
    todayBtn.onclick = () => openAnnualCalendar(now.getFullYear(), now.getMonth());
  }

  document.querySelectorAll('.cal-wrap [data-evopen], .cal-wrap [data-ev-id]').forEach(b => {
    b.onclick = () => {
      const eid = b.dataset.evopen || b.dataset.evId;
      const x = S.events.find(z => String(z.id) === String(eid));
      if (x) evDetails(x);
    };
  });
}

/* ---------- 60) إشعارات ورسائل واتساب للإعلانات والمناسبات (فرع تجربة) ---------- */
function openWaAnnouncements(activeTplKey = 'meeting') {
  const templates = {
    meeting: {
      name: 'اجتماع عائلي',
      icon: '💌',
      fields: [
        { id: 'f_title', label: 'عنوان اللقاء', val: 'الاجتماع السنوي لأسرة آل مطارد' },
        { id: 'f_date', label: 'الموعد', val: 'الجمعة القادم بعد صلاة العصر' },
        { id: 'f_place', label: 'المقر / القاعة', val: 'استراحة الأسرة - بني عمرو' },
        { id: 'f_agenda', label: 'البرنامج', val: 'صلة الرحم، تكريم المتفوقين، واستعراض تحديثات شجرة العائلة' }
      ],
      generate: (d) =>
        `💌 *دعوة لاجتماع أسرة آل مطارد (بنو عمرو)* 💌\n\n` +
        `السلام عليكم ورحمة الله وبركاته،،\n` +
        `يسر مجلس الأسرة دعوتكم لحضور: *${d.f_title}*\n\n` +
        `📅 *الموعد:* ${d.f_date}\n` +
        `📍 *المكان:* ${d.f_place}\n` +
        `📋 *البرنامج:* ${d.f_agenda}\n\n` +
        `حضوركم شرف لنا ويسعدنا جميعاً، نرجو تأكيد حضوركم عبر موقع الشجرة:\n` +
        `🔗 https://almataridfamily.github.io/ALMatarid/`
    },
    wedding: {
      name: 'عقد قران وزواج',
      icon: '💍',
      fields: [
        { id: 'f_groom', label: 'اسم العريس', val: 'فلان بن فلان' },
        { id: 'f_inlaws', label: 'العروس / الأسرة المصاهرة', val: 'كريمة فلان بن فلان' },
        { id: 'f_date', label: 'الموعد', val: 'يوم الخميس الموافق ...' },
        { id: 'f_hall', label: 'القاعة والمدينة', val: 'قاعة الروابي - أبها' }
      ],
      generate: (d) =>
        `💍 *تهنئة بزواج مبارك - أسرة آل مطارد* 💍\n\n` +
        `«بَارَكَ اللَّهُ لَكَ، وَبَارَكَ عَلَيْكَ، وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ»\n\n` +
        `تتقدم أسرة آل مطارد بخالص التهاني والتبريكات لابن العم:\n` +
        `*${d.f_groom}*\n` +
        `بمناسبة عقد قرانه على: *${d.f_inlaws}*\n\n` +
        `📅 *الموعد:* ${d.f_date}\n` +
        `📍 *المكان:* ${d.f_hall}\n\n` +
        `سائلين الله لهما حياة زوجية سعيدة ومباركة والذرية الصالحة.`
    },
    birth: {
      name: 'مولود جديد',
      icon: '👶',
      fields: [
        { id: 'f_parent', label: 'اسم الوالد', val: 'فلان بن فلان' },
        { id: 'f_baby', label: 'اسم المولود / المولودة', val: 'سلطان' },
        { id: 'f_status', label: 'المولود', val: 'مولود ذكر' }
      ],
      generate: (d) =>
        `👶 *بُشرى مولود جديد في أسرة آل مطارد* 👶\n\n` +
        `«بُورِكَ لَكَ فِي المَوْهُوبِ، وَشَكَرْتَ الوَاهِبَ، وَبَلَغَ أَشُدَّهُ، وَرُزِقْتَ بِرَّهُ»\n\n` +
        `رزق ابن العم: *${d.f_parent}*\n` +
        `بـ *${d.f_baby}*\n\n` +
        `جعله الله من مواليد السعادة والصلاح، وأنبته نباتاً حسناً، وأقرّ به أعين والديه.`
    },
    grad: {
      name: 'تخرج وإنجاز',
      icon: '🎓',
      fields: [
        { id: 'f_name', label: 'اسم الخريج / صاحب الإنجاز', val: 'فيصل بن عبدالله' },
        { id: 'f_degree', label: 'الدرجة والتخصص', val: 'بكالوريوس الهندسة الكهربائية' },
        { id: 'f_uni', label: 'الجامعة / الجهة', val: 'جامعة الملك عبدالعزيز' }
      ],
      generate: (d) =>
        `🎓 *تهنئة بالتخرج والإنجاز - فخر الأسرة* 🎓\n\n` +
        `تبارك أسرة آل مطارد (بنو عمرو) لابنها المتميز:\n` +
        `*${d.f_name}*\n` +
        `بمناسبة حصوله على: *${d.f_degree}*\n` +
        `من: *${d.f_uni}*\n\n` +
        `سائلين الله له دوام التوفيق والنجاح ومزيداً من الرتب والمناصب العليا في خدمة الدين والوطن.`
    },
    condolence: {
      name: 'تعزية ومواساة',
      icon: '🕊️',
      fields: [
        { id: 'f_deceased', label: 'اسم الفقيد', val: 'الوالد فلان بن فلان رحمه الله' },
        { id: 'f_relatives', label: 'أبناؤه / ذووه', val: 'أبنائه وإخوانه وكافة أسرة آل مطارد' },
        { id: 'f_prayer', label: 'الصلاة والدفن', val: 'الصلاة عليه عصر اليوم في جامع ... والدفن بمقبرة ...' },
        { id: 'f_cond_place', label: 'مقر العزاء', val: 'بمنزل الأسرة أو عبر الاتصال' }
      ],
      generate: (d) =>
        `🕊️ *إنا لله وإنا إليه راجعون - تعزية ومواساة* 🕊️\n\n` +
        `«يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً فَادْخُلِي فِي عِبَادِي وَادْخُلِي جَنَّتِي»\n\n` +
        `بقلوب مؤمنة بقضاء الله وقدره، تنعى أسرة آل مطارد الفقيد:\n` +
        `*${d.f_deceased}*\n\n` +
        `وتتقدم بخالص العزاء وصادق المواساة إلى: *${d.f_relatives}*\n\n` +
        `🕌 *الصلاة والدفن:* ${d.f_prayer}\n` +
        `📍 *مقر العزاء:* ${d.f_cond_place}\n\n` +
        `اللهم اغفر له وارحمه وعافه واعف عنه واجعل قبره روضة من رياض الجنة.`
    },
    general: {
      name: 'إعلان عام للأسرة',
      icon: '📢',
      fields: [
        { id: 'f_gen_title', label: 'عنوان الإعلان', val: 'تحديث وتوثيق شجرة العائلة' },
        { id: 'f_gen_body', label: 'نص الإعلان', val: 'نرجو من جميع أبناء وبنات الأسرة مراجعة بياناتهم وتحديث صكوكهم ومواليدهم عبر موقع الشجرة الجديد.' }
      ],
      generate: (d) =>
        `📢 *إعلان عام من مجلس أسرة آل مطارد (بنو عمرو)* 📢\n\n` +
        `*${d.f_gen_title}*\n\n` +
        `${d.f_gen_body}\n\n` +
        `للاطلاع والتحديث يرجى زيارة الرابط:\n` +
        `🔗 https://almataridfamily.github.io/ALMatarid/`
    }
  };

  const renderView = () => {
    const tpl = templates[activeTplKey];

    const html = `
      <div class="wa-ann-wrap">
        <div class="fstats-head">
          <h2>📢 مركز صياغة إعلانات ورسائل الواتساب</h2>
          <p class="sub">صياغة قوالب احترافية منسقة للقروبات العائلية بنقرة زر واحدة</p>
        </div>

        <div class="wa-tpl-grid">
          ${Object.entries(templates).map(([k, t]) => `
            <button type="button" class="wa-tpl-btn ${k === activeTplKey ? 'active' : ''}" data-tpl="${k}">
              <span style="font-size:1.4rem">${t.icon}</span>
              <span>${esc(t.name)}</span>
            </button>
          `).join('')}
        </div>

        <div style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px">
          <b style="color:var(--gold);font-size:.875rem;display:block;margin-bottom:8px">📝 بيانات الرسالة:</b>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px" id="wa-form-inputs">
            ${tpl.fields.map(f => `
              <div>
                <label for="${f.id}" style="font-size:.875rem;color:var(--mut)">${esc(f.label)}:</label>
                <input type="text" id="${f.id}" value="${esc(f.val)}" style="width:100%;font-size:.875rem;padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt)">
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <b style="color:var(--gold);font-size:.875rem;display:block;margin-bottom:6px">💬 معاينة مباشرة كما ستظهر في واتساب:</b>
          <div class="wa-preview-box">
            <div class="wa-bubble" id="wa-preview-text"></div>
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-top:4px">
          <button type="button" class="lcard-btn-wa" id="btn-wa-send" style="flex:1">
            <span>💬 إرسال مباشر إلى واتساب</span>
          </button>
          <button type="button" class="btn ghost" id="btn-wa-copy" style="padding:10px 16px">
            <span>📋 نسخ النص</span>
          </button>
        </div>
      </div>
    `;

    showInfo(html);

    const inputs = {};
    tpl.fields.forEach(f => {
      const el = $(`#${f.id}`);
      if (el) {
        inputs[f.id] = el.value;
        el.oninput = () => {
          inputs[f.id] = el.value;
          updatePreview();
        };
      }
    });

    const updatePreview = () => {
      const msg = tpl.generate(inputs);
      const prevEl = $('#wa-preview-text');
      if (prevEl) prevEl.textContent = msg;
    };
    updatePreview();

    document.querySelectorAll('.wa-tpl-btn').forEach(btn => {
      btn.onclick = () => {
        activeTplKey = btn.dataset.tpl;
        renderView();
      };
    });

    const sendBtn = $('#btn-wa-send');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const msg = tpl.generate(inputs);
        const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
        window.open(url, '_blank');
      };
    }

    const copyBtn = $('#btn-wa-copy');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        const msg = tpl.generate(inputs);
        await copyText(msg, 'تم نسخ الرسالة بنجاح!');
      };
    }
  };

  renderView();
}

/* ---------- 63) لوحة جودة البيانات للمشرف وتصحيحها (فرع تجربة) ---------- */
function auditFamilyDataQuality() {
  const issues = [];
  const nameMap = new Map();

  S.members.forEach(m => {
    const key = (m.full_name || '').trim().toLowerCase() + '_' + (m.father_id || 'root');
    if (!nameMap.has(key)) nameMap.set(key, []);
    nameMap.get(key).push(m);
  });

  for (const [key, group] of nameMap.entries()) {
    if (group.length > 1) {
      issues.push({
        type: 'duplicate',
        typeName: 'اسم مكرر',
        icon: '⚠️',
        desc: `تكرار الاسم «${group[0].full_name}» (${group.length} مرات بنفس الأب)`,
        fixLabel: 'عرض السجل',
        members: group,
        action: () => { $('#profile').close(); profile(group[0].id); }
      });
    }
  }

  S.members.forEach(m => {
    if (m.father_id && !S.byId.has(m.father_id)) {
      issues.push({
        type: 'broken_father',
        typeName: 'رابط أب مفقود',
        icon: '🔗',
        desc: `العضو «${m.full_name}» مربوط بمعرّف أب غير موجود (#${m.father_id})`,
        fixLabel: 'اختيار الأب الصحيح', form: m,
        action: () => { $('#profile').close(); memberForm(m); }
      });
    }
  });

  (S.wives || []).forEach(w => {
    if (w.husband_id && !S.byId.has(w.husband_id)) {
      issues.push({
        type: 'broken_husband',
        typeName: 'زواج متعارض',
        icon: '💍',
        desc: `الزوجة «${w.full_name}» مربوطة بمعرّف زوج غير موجود (#${w.husband_id})`,
        fixLabel: ''
      });
    }
  });

  // كشف التناقضات في التواريخ تلقائياً
  S.members.forEach(m => {
    const bYear = birthHy(m), dYear = deathHy(m);

    if (bYear && dYear && dYear < bYear) {
      issues.push({
        type: 'date_conflict',
        typeName: 'تناقض وفاة قبل الميلاد',
        icon: '⏰',
        desc: `العضو «${m.full_name}» مسجل بوفاة (${dYear} هـ) تسبق ولادته (${bYear} هـ)`,
        fixLabel: 'تعديل تاريخ العضو', form: m,
        action: () => {
          $('#profile').close();
          memberForm(m);
        }
      });
    }

    if (m.father_id && S.byId.has(m.father_id)) {
      const father = S.byId.get(m.father_id);
      const fbYear = birthHy(father);
      if (bYear && fbYear && bYear <= fbYear + 10) {
        issues.push({
          type: 'date_conflict',
          typeName: 'تناقض سن الأب والابن',
          icon: '⏰',
          desc: `ولادة «${m.full_name}» (${bYear} هـ) متقاربة جداً أو تسبق ولادة والده «${father.full_name}» (${fbYear} هـ)`,
          fixLabel: 'تعديل تاريخ العضو', form: m,
          action: () => {
            $('#profile').close();
            memberForm(m);
          }
        });
      }
    }
  });

  return issues;
}
/* fix27: الدمج على الخادم (SQL 25): المالك يختار السجل الباقي، وينتقل إليه ما في الآخر من أبناء وزوجات وصورة وخانات ناقصة، والمدموج يُحفظ في أرشيف
   يُتراجع عنه. إن لم تُفعَّل الدالة يبقى الدمج السابق: على الشاشة فقط وبتنبيهه */
let mergeSrv = true;
function openMergeDialog(iss, keepId, note) {
  const kids = m => kidsAll(m.id).length, wed = m => (S.wives || []).filter(w => w.husband_id === m.id).length, yes = m => S.photos.has(m.id) || !!m.photo_url;
  const filled = m => ['birth_year_text', 'birth_date', 'death_year_text', 'city', 'phone', 'nickname', 'achievement_badge', 'biography_story', 'audio_url'].filter(k => m[k]).length;
  const rank = m => kids(m) * 100 + wed(m) * 50 + yes(m) * 20 + filled(m), list = iss.members.filter(m => S.byId.has(m.id)).sort((a, b) => rank(b) - rank(a));
  if (list.length < 2) { openDataQualityDashboard(); return; }
  showInfo(`<h2>⚡ دمج سجلات «${esc(list[0].full_name)}»</h2>
    <p class="sub">${esc(cardLongName(list[0]))} — اختر السجل الذي يبقى. ينتقل إليه أبناء الآخر وزوجاته وصورته، وتُعبّأ خاناته الناقصة، ولا يُستبدل مكتوب فيه.</p>
    ${list.map((m, i) => `<label class="pickrow"><input type="radio" name="mg-keep" value="${esc(m.id)}"${(keepId ? m.id === keepId : !i) ? ' checked' : ''}><span>السجل ${i + 1}${i ? '' : ' (الأكمل)'}</span><small>${[`الأبناء ${kids(m)}`, `الزوجات ${wed(m)}`, yes(m) ? 'له صورة' : 'بلا صورة', m.birth_year_text ? 'الميلاد ' + m.birth_year_text : '', m.city || '', m.is_alive === false ? 'متوفى' : 'حي', m.created_at ? 'أُضيف ' + dateWords(new Date(m.created_at).toISOString()) : ''].filter(Boolean).map(esc).join(' · ')}</small></label>`).join('')}
    <p class="sub" id="mg-msg">${note ? `<b style="color:#fbbf24">⚠️ ${esc(note)}</b>` : CFG.DEMO ? '' : 'تُؤخذ لقطة من الشجرة قبل الدمج، ويبقى السجل المدموج محفوظاً في أرشيف يمكن التراجع منه.'}</p>
    <div class="row"><button type="button" class="gold" id="mg-go">⚡ دمج وإبقاء المحدد</button><button type="button" class="ghost" id="mg-back">رجوع</button></div>`);
  const go = $('#mg-go');
  $('#mg-back').onclick = () => openDataQualityDashboard();
  go.onclick = async () => {
    const keep = document.querySelector('input[name="mg-keep"]:checked').value, drops = list.filter(m => m.id !== keep);
    if (!CFG.DEMO && !await confirmDlg(`سيُدمج ${drops.length === 1 ? 'سجل واحد' : drops.length + ' سجلات'} في السجل المحدد على الخادم.\n\nمتابعة؟`)) return;
    go.disabled = true;
    await verifyOwner2FA(async () => { /* نافذة رمز التحقق تحل محل هذه النافذة، فتُعاد بسبب الرفض إن رُفض */
      if (!CFG.DEMO) showInfo('<h2>⚡ دمج السجلات</h2><p class="sub">جارٍ الدمج على الخادم…</p>');
      let done = 0, err = null;
      try {
        for (const d of drops) {
          await op('secure_merge_members', { p_passcode: S.code, p_keep: keep, p_drop: d.id }, () => { allMembers().forEach(x => { if (x.father_id === d.id) x.father_id = keep; }); S.wives.forEach(w => { if (w.husband_id === d.id) w.husband_id = keep; }); dropMember(d.id); S._sig = ''; });
          done++;
        }
      } catch (e) { console.warn('[almatarid]', e); err = e; }
      if (err && _fnMissing(err)) { mergeSrv = false; iss.action(); S._sig = ''; toast('⚠️ طُبّق الدمج على هذه الشاشة فقط — الحفظ على الخادم يحتاج تشغيل ملف SQL 25'); return; }
      if (!CFG.DEMO && done) await refresh().catch(e => console.warn('[almatarid]', e));
      if (err) { openMergeDialog(iss, keep, (done ? `دُمج ${done} من ${drops.length} ثم توقف: ` : 'لم يُدمج شيء: ') + err.message); return; }
      toast(CFG.DEMO ? '✓ تم الدمج' : '✅ دُمج على الخادم، والسجل المدموج محفوظ في الأرشيف');
      openDataQualityDashboard();
    });
    if (go.isConnected) go.disabled = false;
  };
}
/* fix85: ما ينقص من الخانات — كانت النسبة 100٪ مع نقص كثير */
function dataGaps() {
  const ppl = S.members.filter(m => !m.name_masked), dead = ppl.filter(m => !m.is_alive), alive = ppl.filter(m => m.is_alive), city = canEdit();
  const miss = { birth: ppl.filter(m => !m.birth_year_text && !m.birth_date).length, death: dead.filter(m => !m.death_year_text && !m.death_date).length, city: city ? alive.filter(m => !cityOf(m)).length : 0 };
  const total = ppl.length + dead.length + (city ? alive.length : 0), gap = miss.birth + miss.death + miss.city;
  return { ...miss, showCity: city, pct: total ? Math.floor((total - gap) * 100 / total) : 100 };
}
function openDataQualityDashboard() {
  const mergeOk = S.role === 'owner' && mergeSrv, issues = auditFamilyDataQuality(), ed = canTree(), gaps = dataGaps();
  const dupCount = issues.filter(i => i.type === 'duplicate').length;
  const brokenCount = issues.filter(i => i.type.includes('broken')).length;

  const html = `
    <div class="dq-wrap">
      <div class="fstats-head">
        <h2>🛡️ لوحة جودة البيانات</h2>
        <p class="sub">الأسماء المكررة والروابط المقطوعة وتناقض التواريخ، وما ينقص من الخانات. كل تصحيح يُفتح في نموذجه ويُحفظ على الخادم.</p>
      </div>

      <div class="dq-stat-grid">
        <div class="dq-stat-card">
          <div class="dq-stat-num" style="color:${issues.length ? '#f59e0b' : '#10b981'}">${issues.length}</div>
          <div class="dq-stat-lbl">إجمالي التنبيهات والملاحظات</div>
        </div>
        <div class="dq-stat-card">
          <div class="dq-stat-num">${dupCount}</div>
          <div class="dq-stat-lbl">أسماء مكررة</div>
        </div>
        <div class="dq-stat-card">
          <div class="dq-stat-num">${brokenCount}</div>
          <div class="dq-stat-lbl">روابط تحتاج تصحيح</div>
        </div>
        <div class="dq-stat-card">
          <div class="dq-stat-num" style="color:${gaps.pct >= 90 ? '#10b981' : '#f59e0b'}">${gaps.pct}%</div>
          <div class="dq-stat-lbl">اكتمال البيانات</div>
        </div>
      </div>
      <p class="sub" style="margin:4px 0">ينقص: سنة الميلاد ${gaps.birth} · سنة الوفاة ${gaps.death}${gaps.showCity ? ' · المدينة ' + gaps.city : ''}</p>

      <div style="margin:6px 0"><b style="font-size:.875rem;color:var(--gold)">قائمة الملاحظات:</b></div>

      <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto" id="dq-issues-box">
        ${issues.length ? issues.map((iss, i) => `
          <div class="dq-issue-item">
            <div>
              <span class="bd" style="background:rgba(245,158,11,.15);border:1px solid var(--gold);color:var(--gold);padding:2px 8px;border-radius:99px;font-size:.875rem">
                ${iss.icon} ${iss.typeName}
              </span>
              <div style="font-size:.875rem;color:#e2e8f0;margin-top:4px">${esc(iss.desc)}</div>
            </div>
            ${iss.action && (ed || (iss.form && canMember(iss.form))) ? `<button type="button" class="dq-fix-btn" data-fix-idx="${i}">
              ${iss.form ? '✏️' : '🔎'} ${esc(mergeOk && iss.type === 'duplicate' ? 'دمج السجلات المكررة' : iss.fixLabel)}
            </button>` : ''}
          </div>
        `).join('') : `
          <div style="background:rgba(16,185,129,.1);border:1.5px solid #10b981;border-radius:10px;padding:24px;text-align:center;color:#6ee7b7">
            <div style="font-size:2.2rem;margin-bottom:6px">✓</div>
            <b style="font-size:1.1rem">لا أسماء مكررة ولا روابط متعارضة</b>
          </div>
        `}
      </div>
    </div>
  `;

  showInfo(html);

  document.querySelectorAll('[data-fix-idx]').forEach(btn => {
    btn.onclick = () => {
      const iss = issues[parseInt(btn.dataset.fixIdx, 10)];
      if (!iss) return;
      if (iss.type === 'duplicate' && mergeOk) return openMergeDialog(iss);
      if (iss.action) iss.action();
    };
  });
}

/* ---------- 64) تلميحات واقتراحات إكمال الشجرة (فرع تجربة) ---------- */
/* fix27 (طلب المالك): بطاقة واحدة لكل شخص بعدد نواقصه وقائمتها — كان لكل ناقص بطاقة، فيتكرر الشخص نفسه مرتين وثلاثاً */
const HINT_KINDS = { photo: ['📷', 'الصورة الشخصية', 'بلا صورة'], birth: ['🎂', 'سنة الميلاد', 'بلا سنة ميلاد'], city: ['📍', 'المدينة', 'بلا مدينة'], kids: ['👶', 'الأبناء — له زوجة مسجلة بلا أبناء', 'بلا أبناء مسجلين'] };
function getTreeCompletionHints() {
  const wed = new Set((S.wives || []).map(w => w.husband_id)), out = [], photosIn = CFG.DEMO || S.photosOk; /* قبل وصول الصور لا يُقال عن أحد «بلا صورة» */
  for (const m of S.members) {
    if (m.name_masked && !canMember(m)) continue; /* لا يُعرف صاحبها، فلا تفيد بطاقتها */
    const priv = livingHidden(m), miss = []; /* المخفي لخصوصية الأحياء ليس ناقصاً */
    if (photosIn && !S.photos.has(m.id) && (gen(m) <= 3 || m.achievement_badge)) miss.push('photo');
    if (!priv && !m.birth_year_text && !m.birth_date) miss.push('birth');
    if (!priv && !m.city) miss.push('city');
    if (wed.has(m.id) && !(S.kids.get(m.id) || []).length) miss.push('kids');
    if (miss.length) out.push({ member: m, miss });
  }
  return out.sort((x, y) => y.miss.length - x.miss.length || gen(x.member) - gen(y.member) || byName(x.member, y.member));
}
function openTreeCompletionHints() {
  const people = getTreeCompletionHints(), STEP = 60;
  let activeFilter = 'all', shown = STEP;
  const card = ({ member: m, miss }) => `
    <div class="hint-card" data-hint-id="${esc(m.id)}">
      <div class="hint-top"><b>${esc(cardLongName(m))}</b><small>الجيل ${gen(m)}</small></div>
      <span class="hint-badge">${isFemale(m) ? 'ينقصها' : 'ينقصه'} ${miss.length}</span>
      <ul class="hint-list">${miss.map(k => `<li><span aria-hidden="true">${HINT_KINDS[k][0]}</span> ${HINT_KINDS[k][1]}</li>`).join('')}</ul>
      <div class="hint-acts">
        ${canMember(m) ? (miss.includes('birth') || miss.includes('city') ? '<button type="button" class="ok" data-hint-act="data">✏️ إكمال البيانات</button>' : '')
          + (miss.includes('photo') ? '<button type="button" data-hint-act="photo">📷 رفع صورة</button>' : '')
          + (miss.includes('kids') ? '<button type="button" data-hint-act="kids">➕ إضافة ابن/ابنة</button>' : '') : ''}
        <button type="button" data-m04="close-profile-focus" data-m04-id="${esc(m.id)}">عرض في الشجرة</button>
      </div>
    </div>`;

  const renderContent = () => {
    const list = activeFilter === 'all' ? people : people.filter(p => p.miss.includes(activeFilter));
    const tab = (k, t, n) => `<button type="button" class="fbook-tab-btn ${activeFilter === k ? 'active' : ''}" data-hf="${k}" aria-pressed="${activeFilter === k}">${t} (${n})</button>`;
    showInfo(`
      <div class="hints-wrap">
        <div class="fstats-head">
          <h2>💡 تلميحات واقتراحات إكمال الشجرة</h2>
          <p class="sub">بطاقة واحدة لكل شخص بكل ما ينقصه، والأكثر نقصاً أولاً — الأشخاص: ${people.length} · المعلومات الناقصة: ${people.reduce((n, p) => n + p.miss.length, 0)}</p>
        </div>
        <div class="hint-tabs">${tab('all', 'كل الأشخاص', people.length)}${Object.entries(HINT_KINDS).map(([k, v]) => tab(k, `${v[0]} ${v[2]}`, people.filter(p => p.miss.includes(k)).length)).join('')}</div>
        <div class="hints-grid" id="hints-grid-target">${list.slice(0, shown).map(card).join('') || '<p class="sub" style="text-align:center;padding:24px;grid-column:1/-1">رائع جداً! لا توجد نواقص في هذا التصنيف.</p>'}</div>
        ${list.length > shown ? `<button type="button" class="hint-more" id="hint-more">عرض المزيد (بقي ${list.length - shown})</button>` : ''}
      </div>`);
    document.querySelectorAll('[data-hf]').forEach(b => { b.onclick = () => { activeFilter = b.dataset.hf; shown = STEP; renderContent(); }; });
    const more = $('#hint-more');
    if (more) more.onclick = () => { const top = $('#profile-body').scrollTop, n = shown; shown += STEP; renderContent(); $('#profile-body').scrollTop = top; document.querySelectorAll('.hint-card')[n]?.querySelector('button')?.focus({ preventScroll: true }); };
    document.querySelectorAll('[data-hint-act]').forEach(b => { b.onclick = () => {
      const m = S.byId.get(b.closest('.hint-card').dataset.hintId); if (!m) return;
      if (b.dataset.hintAct === 'photo') { const f = $('#photo-file'); f.dataset.mid = m.id; f.click(); return; }
      $('#profile').close();
      if (b.dataset.hintAct === 'kids') memberForm(null, m.id); else memberForm(m);
    }; });
  };

  renderContent();
}

/* ---------- 65) استيراد الأعضاء من إكسل و CSV (فرع تجربة) ---------- */
function parseCsvRows(text) { /* fix26: الفاصلة والسطر الجديد داخل علامتي الاقتباس جزء من الخلية (كما يصدّر إكسل)، والفاصل واحد للملف كله */
  const src = String(text || '').replace(/^\uFEFF/, ''), head = (src.split(/\r?\n/).find(l => l.trim()) || '').replace(/"[^"]*"/g, '');
  const sep = [',', '\t', ';'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = []; let row = [], cell = '', quoted = false;
  const endCell = () => { row.push(cell.trim()); cell = ''; }, endRow = () => { endCell(); if (row.length >= 2 && row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) { if (c !== '"') cell += c; else if (src[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === sep) endCell();
    else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) endRow();
  return rows;
}
/* fix27: الاستيراد يُحفظ على الخادم — كان يضيف للشاشة فقط. إن فُعّلت دالة SQL 24 فكله أو لا شيء، وإلا فرداً فرداً بدالة إضافة الفرد القائمة كمحرر العائلة.
   كل محفوظ يأخذ saved_id وdone: الضغط مرة أخرى بعد انقطاع يكمل الباقي ولا يكرر أحداً */
let importSrv = true;
async function importMembers(order, step) {
  const fid = c => c.father_id || c.father_c.saved_id || c.father_c.dup_id, code = S.code;
  if (CFG.DEMO) {
    order.forEach((c, i) => { c.saved_id = 'n' + Date.now() + '_' + i; c.done = true; S.members.push({ id: c.saved_id, full_name: c.full_name, father_id: fid(c), gender: c.gender, city: c.city || null, birth_year_text: c.birth_year_text || null, is_alive: c.is_alive, birth_order: 99, created_at: Date.now() }); });
    index(); S._sig = ''; render(); return;
  }
  for (let at = 0; importSrv && at < order.length; at += 300) {
    const part = order.slice(at, at + 300);
    try {
      const r = await op('secure_import_members', { p_passcode: code, p_rows: part.map(c => { const n = part.indexOf(c.father_c); return { full_name: c.full_name, gender: c.gender, city: c.city || null, birth_year_text: c.birth_year_text || null, is_alive: c.is_alive, ...(n >= 0 ? { father_row: n + 1 } : { father_id: fid(c) }), ...(c.dup_id || c.twice ? { force: true } : {}) }; }) });
      part.forEach((c, i) => { c.saved_id = r.ids[i]; c.done = true; });
    } catch (e) { if (!_fnMissing(e)) throw e; importSrv = false; }
  }
  if (importSrv) return;
  if (S.role === 'owner') await rpc('secure_snapshot', { p_passcode: code }).catch(e => console.warn('[almatarid]', e)); /* لقطة قبل الإضافة: طريق التراجع */
  const fresh = new Map(await freshMembers());
  for (const [i, c] of order.entries()) {
    if (S.code !== code || S._ending) throw new Error('انتهت الجلسة');
    const f = fid(c), sibs = [...fresh.values()].filter(x => x.father_id === f); step(i + 1, order.length);
    const twin = !c.saved_id && !c.dup_id && !c.twice && sibs.find(x => norm(x.full_name) === norm(c.full_name)); /* أُضيف من جهاز آخر، أو حُفظ وانقطع رد الخادم */
    if (twin) c.saved_id = twin.id;
    if (!c.saved_id) {
      const birth_order = 1 + Math.max(0, ...sibs.map(x => x.birth_order || 0));
      const r = await op('secure_save_member', { p_id: null, p_full_name: c.full_name, p_nickname: null, p_gender: c.gender, p_father_id: f, p_wife_mother_id: null, p_birth_order: birth_order, p_phone: null, p_is_alive: c.is_alive, p_birth_year_text: c.birth_year_text || null, p_death_year_text: null, p_biography_story: null, p_passcode: code });
      if (!r.id) throw new Error('حُفظ «' + c.full_name + '» ولم يُرجع الخادم معرّفه، حدّث الصفحة ثم أكمل');
      c.saved_id = r.id; fresh.set(r.id, { id: r.id, full_name: c.full_name, father_id: f, gender: c.gender, birth_order });
    }
    const cur = fresh.get(c.saved_id);
    if (c.city && cur && !cur.city) await saveMemberData(cur, { city: c.city }, fresh); /* فوق حقوله القائمة، لا يمحو ما أضافه غيره */
    c.done = true;
  }
}
function openCsvImportModal() {
  if (!isStaff()) { toast('الاستيراد الجماعي للمالك والمحرر فقط.'); return; }
  let parsedCandidates = [];

  const html = `
    <div class="import-wrap">
      <div class="fstats-head">
        <h2>📥 استيراد الأعضاء دفعة واحدة (إكسل / CSV)</h2>
        <p class="sub">استيراد مجموعة من الأفراد دفعة واحدة مع المعاينة والتدقيق قبل الحفظ ودون حذف أي فرد مسجل</p>
      </div>

      <div class="import-dropzone" id="csv-drop-zone" tabindex="0" role="button">
        <span style="font-size:2rem">📁</span>
        <div style="font-weight:700;color:#fff;margin-top:6px">اسحب وأفلت ملف CSV هنا أو اضغط للاختيار</div>
        <div style="font-size:.875rem;color:var(--mut);margin-top:4px">يدعم صيغ .csv و .txt وملفات الإكسل المصدرة كـ CSV</div>
        <input type="file" id="csv-file-input" accept=".csv,.txt" style="display:none">
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0">
        <button type="button" class="btn ghost" id="btn-dl-template" style="font-size:.875rem;padding:4px 10px">
          📄 تحميل قالب CSV النموذجي
        </button>
        <button type="button" class="btn ghost" id="btn-paste-csv" style="font-size:.875rem;padding:4px 10px">
          📋 لصق نص CSV يدوياً
        </button>
      </div>

      <div id="import-preview-area" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
          <b style="font-size:.875rem;color:var(--gold)" id="import-count-lbl">معاينة الأفراد الجدد (0):</b>
          <button type="button" class="btn" id="btn-do-import" style="background:#047857;color:#fff;font-size:.875rem;padding:6px 16px;border-radius:6px;font-weight:700">
            ✓ تأكيد استيراد الأفراد المحددين
          </button>
        </div>
        <div class="import-table-box">
          <table class="fbook-table" id="import-table">
            <thead>
              <tr>
                <th><input type="checkbox" id="import-check-all" checked></th>
                <th>الاسم الكامل</th>
                <th>اسم الأب</th>
                <th>الجنس</th>
                <th>المدينة</th>
                <th>الميلاد</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody id="import-table-body"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  showInfo(html);

  const dropZone = $('#csv-drop-zone');
  const fileInput = $('#csv-file-input');
  const previewArea = $('#import-preview-area');
  const tbody = $('#import-table-body');
  const countLbl = $('#import-count-lbl');
  const doImportBtn = $('#btn-do-import');
  const checkAll = $('#import-check-all');

  const processText = (text) => {
    const rawRows = parseCsvRows(text);
    if (!rawRows.length) {
      toast('الملف فارغ أو لا يحتوي على بيانات صالحة');
      return;
    }

    let startIndex = 0;
    if (rawRows[0][0].includes('اسم') || rawRows[0][0].toLowerCase().includes('name')) {
      startIndex = 1;
    }

    parsedCandidates = [];
    const existingNames = new Set(allMembers().map(m => m.full_name.trim().toLowerCase()));
    const men = S.members.filter(m => !isFemale(m)).map(m => { const a = []; for (let p = m, i = 0; p && i < 60; p = S.byId.get(p.father_id), i++) a.push(shortName(p)); return { m, n: norm(m.full_name), c: norm(a.join(' بن ')) }; });

    for (let i = startIndex; i < rawRows.length; i++) {
      const r = rawRows[i];
      const fullName = r[0] || '';
      const fatherName = r[1] || '';
      const gender = (r[2] || '').includes('أنث') || (r[2] || '').toLowerCase() === 'female' ? 'female' : 'male';
      const city = r[3] || '';
      const birth = r[4] || '';
      const isAlive = !/متوف|dead|deceased/i.test(r[5] || '');

      if (fullName) {
        /* fix26: كان أول اسم يحوي بعض النص يصير أباً — الآن الاسم كما في سجله، أو بداية سلسلة نسبه، إن لم يشترك فيها غيره */
        const fn = norm(fatherName), same = fn ? men.filter(x => x.n === fn) : [], near = (same.length || !fn ? same : men.filter(x => (x.c + ' ').startsWith(fn + ' '))).map(x => x.m);
        const fid = near.length === 1 ? near[0].id : null;

        parsedCandidates.push({
          full_name: fullName,
          father_name: fatherName,
          father_id: fid,
          father_note: !fn ? 'اكتب اسم الأب في الملف' : fid ? '✓ ' + near[0].full_name : near.length ? 'أكثر من مطابق — اكتب اسمه أطول' : 'غير موجود في الشجرة ولا في الملف',
          near: near.length,
          gender: gender,
          city: city,
          birth_year_text: birth,
          is_alive: isAlive,
          is_duplicate: nameWords(fullName).length > 4 && existingNames.has(fullName.trim().toLowerCase()),
          selected: true
        });
      }
    }
    /* fix27: الأب قد يكون صفاً في الملف نفسه. ومن لا أب له لا يُستورد (كان يصير جذراً منفصلاً)، والمسجل للأب نفسه غير محدد ابتداءً */
    const known = c => { const n = c.father_id && (S.kids.get(c.father_id) || []).find(k => norm(k.full_name) === norm(c.full_name) || norm(shortName(k)) === norm(shortName(c))); if (n) { c.dup_id = n.id; c.selected = false; } };
    parsedCandidates.forEach(known);
    const forms = c => [norm(c.full_name), norm(c.full_name.split(/ (?:بن|بنت) /)[0] + ' بن ' + c.father_name)], dads = [...new Map(parsedCandidates.filter(c => !isFemale(c)).reverse().map(c => [norm(c.full_name + '|' + c.father_name), c])).values()]; /* الصف المكرر أب واحد */
    for (const c of parsedCandidates) {
      const fn = norm(c.father_name); if (!fn) continue;
      const exact = dads.filter(x => x !== c && forms(x).includes(fn)), rows = exact.length ? exact : dads.filter(x => x !== c && forms(x).some(t => t.startsWith(fn + ' ')));
      if (!rows.length || (rows.length === 1 && c.father_id && rows[0].dup_id === c.father_id)) continue;
      if (rows.length === 1 && !c.near) { c.father_c = rows[0]; c.father_note = '✓ من الملف: ' + rows[0].full_name; }
      else { c.father_id = null; c.dup_id = null; c.father_note = 'أكثر من مطابق في الشجرة والملف — اكتب اسمه أطول'; }
    }
    const seen = new Set(), all = parsedCandidates.length, depth = c => { let n = 0; for (let u = c; u.father_c && n <= all; u = u.father_c) n++; return n; };
    for (const [n, c] of parsedCandidates.map(c => [depth(c), c]).sort((a, b) => a[0] - b[0])) { /* الآباء أولاً */
      if (n > all || (c.father_c ? c.father_c.blocked : !c.father_id)) { c.blocked = true; c.selected = false; if (c.father_c) c.father_note = n > all ? 'نسب يدور على نفسه في الملف' : 'أبوه في الملف بلا أب معروف'; continue; }
      if (c.father_c && c.father_c.dup_id) { c.father_id = c.father_c.dup_id; c.father_c = null; known(c); } /* أبوه مسجل من قبل: يُربط بسجله */
      const k = (c.father_id || 'صف' + parsedCandidates.indexOf(c.father_c)) + '|' + norm(c.full_name);
      if (seen.has(k)) { c.twice = true; c.selected = false; } seen.add(k);
    }

    if (!parsedCandidates.length) {
      toast('لم يتم العثور على أفراد صالحين للاستيراد');
      return;
    }

    renderTable();
  };

  const renderTable = () => {
    previewArea.style.display = 'block';
    const setCount = () => { const n = parsedCandidates.filter(c => c.selected && !c.done).length, no = parsedCandidates.filter(c => c.blocked).length; countLbl.textContent = `معاينة الأفراد الجدد (${n} محدد من إجمالي ${parsedCandidates.length})${no ? ` — ${no} بلا أب معروف لا يُستورد` : ''}:`; };
    setCount();

    tbody.innerHTML = parsedCandidates.map((c, idx) => `
      <tr style="${c.dup_id || c.twice || c.blocked ? 'opacity:.75;background:rgba(239,68,68,.08)' : ''}">
        <td><input type="checkbox" data-c-idx="${idx}" aria-label="${esc(c.full_name)}" ${c.selected ? 'checked' : ''}${c.blocked || c.done ? ' disabled' : ''}></td>
        <td><b>${esc(c.full_name)}</b> ${c.done ? '<span style="color:#34d399;font-size:.875rem">✓ حُفظ</span>' : c.dup_id ? '<span style="color:#f87171;font-size:.875rem">(مسجل لهذا الأب من قبل)</span>' : c.twice ? '<span style="color:#f87171;font-size:.875rem">(مكرر في الملف)</span>' : c.is_duplicate ? '<span style="color:#fbbf24;font-size:.875rem">(الاسم نفسه مسجل لأب آخر)</span>' : ''}</td>
        <td>${esc(c.father_name || 'غير محدد')}${c.father_note ? `<br><small style="color:${c.blocked ? '#fbbf24' : '#34d399'}">${esc(c.father_note)}</small>` : ''}</td>
        <td>${isFemale(c) ? 'أنثى' : 'ذكر'}</td>
        <td>${esc(c.city)}</td>
        <td>${esc(c.birth_year_text || '—')}</td>
        <td>${c.is_alive ? 'حي' : 'متوفى'}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-c-idx]').forEach(chk => {
      chk.onchange = () => {
        parsedCandidates[chk.dataset.cIdx].selected = chk.checked; setCount();
      };
    });
  };

  dropZone.onclick = () => fileInput.click();
  const readFile = (file, enc = 'utf-8') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { fileInput.value = ''; if (enc === 'utf-8' && ev.target.result.includes('\uFFFD')) readFile(file, 'windows-1256'); else processText(ev.target.result); }; /* fix26: اختيار الملف نفسه بعد تصحيحه كان لا يُقرأ، وإكسل العربي يحفظ بترميز ويندوز */
    reader.onerror = () => toast('⚠️ تعذر قراءة الملف');
    reader.readAsText(file, enc);
  };
  fileInput.onchange = e => readFile(e.target.files[0]);
  dropZone.ondragover = e => e.preventDefault(); /* fix26: «اسحب وأفلت» كان يغادر الموقع إلى الملف */
  dropZone.ondrop = e => { e.preventDefault(); readFile(e.dataTransfer.files[0]); };

  if (checkAll) {
    checkAll.onchange = () => {
      parsedCandidates.forEach(c => { if (!c.done) c.selected = checkAll.checked && !c.blocked && !c.dup_id && !c.twice; }); /* fix27: المكرر يُحدَّد بيده */
      renderTable();
    };
  }

  $('#btn-paste-csv').onclick = async () => {
    const txt = await promptDlg('الصق نص ملف CSV هنا:');
    if (txt) processText(txt);
  };

  $('#btn-dl-template').onclick = () => {
    const sample = isEn() ? `Full name,Father name,Gender,City,Birth year,Status\nسالم بن نموذج بن مثال,نموذج بن مثال,Male,النماص,1395,Alive\nسارة بنت نموذج بن مثال,نموذج بن مثال,Female,أبها,1420,Alive`
      : `الاسم الكامل,اسم الأب,الجنس,المدينة,سنة الميلاد,الحالة\nسالم بن نموذج بن مثال,نموذج بن مثال,ذكر,النماص,1395,حي\nسارة بنت نموذج بن مثال,نموذج بن مثال,أنثى,أبها,1420,حي`;
    const blob = new Blob(['\ufeff' + sample], { type: 'text/csv;charset=utf-8;' }); /* fix26: كملف التصدير — بدونها يعرض إكسل العربية مشوّهة */
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: 'almatarid-import-template.csv'
    });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (doImportBtn) {
    doImportBtn.onclick = async () => {
      const picked = parsedCandidates.filter(c => c.selected && !c.done), order = [];
      if (!picked.length) {
        toast('يرجى تحديد فرد واحد على الأقل للاستيراد');
        return;
      }
      const orphan = picked.find(c => c.father_c && !c.father_c.selected && !c.father_c.saved_id);
      if (orphan) { toast(`حدّد أيضاً صف «${orphan.father_c.full_name}»، فهو أبو «${orphan.full_name}»`); return; }
      const put = c => { if (c.done || order.includes(c)) return; if (c.father_c) put(c.father_c); order.push(c); }; /* الأب قبل ابنه */
      picked.forEach(put);
      if (!CFG.DEMO && !await confirmDlg(`سيُضاف ${order.length} ${fardW(order.length)} إلى الشجرة على الخادم ويظهرون للعائلة كلها.\n\nمتابعة؟`)) return;

      const label = doImportBtn.textContent; let err = null;
      doImportBtn.disabled = true; doImportBtn.textContent = 'جارٍ الحفظ…';
      if (!CFG.DEMO && S.role === 'owner') await rpc('secure_snapshot', { p_passcode: S.code }).catch(e => console.warn('[almatarid]', e)); /* fix83: لقطة في القاعدة قبل الإضافة بدل نسخة مكشوفة في المتصفح */
      try { await importMembers(order, (i, n) => { doImportBtn.textContent = `جارٍ الحفظ ${i} من ${n}…`; }); } catch (e) { console.warn('[almatarid]', e); err = e; }
      const done = order.filter(c => c.done).length;
      if (!CFG.DEMO && order.some(c => c.saved_id)) await refresh().catch(e => console.warn('[almatarid]', e));
      doImportBtn.disabled = false; doImportBtn.textContent = label;
      if (err) { renderTable(); toast((done ? `⚠️ حُفظ ${done} من ${order.length} ثم توقف: ` : '⚠️ لم يكتمل حفظ أحد: ') + err.message + (done ? ' — الباقي محدد في الجدول، اضغط مرة أخرى لإكماله' : '')); return; }
      toast(CFG.DEMO ? `✓ تم استيراد ${done} ${fardW(done)} بنجاح إلى شجرة العائلة دون حذف أحد!` : `✅ حُفظ ${done} ${fardW(done)} في الشجرة على الخادم`);
      if (doImportBtn.isConnected) $('#profile').close();
    };
  }
}

/* ---------- 66) المخططات البديلة: مروحة الأجداد والساعة الرملية والنسل (فرع تجربة) ---------- */
function renderFanChartSvg(m) {
  const chain = getAncestryChain(m);
  const width = 640, height = 360, cx = 320, cy = 340;

  // Level 0: Subject
  // Level 1: Father (and Mother if known)
  // Level 2: Grandfather...
  let svg = `<svg class="fan-svg" viewBox="0 0 ${width} ${height}">`;
  svg += `<defs><radialGradient id="fanGrad" cx="50%" cy="100%" r="100%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0b1329"/></radialGradient></defs>`;
  svg += `<rect width="${width}" height="${height}" fill="url(#fanGrad)" rx="12"/>`;

  // Draw concentric arcs
  const rings = [
    { r: 70, label: 'الفرد' },
    { r: 140, label: 'الآباء' },
    { r: 210, label: 'الأجداد' },
    { r: 280, label: 'أجداد الآباء' },
    { r: 330, label: 'الجيل الأعلى' }
  ];

  rings.forEach((ring, idx) => {
    svg += `<path d="M ${cx - ring.r} ${cy} A ${ring.r} ${ring.r} 0 0 1 ${cx + ring.r} ${cy}" fill="none" stroke="rgba(245,158,11,${0.2 + idx * 0.1})" stroke-width="1.5" stroke-dasharray="${idx === 0 ? 'none' : '4,4'}"/>`;
  });

  // Center hub for subject
  svg += `<circle cx="${cx}" cy="${cy}" r="55" fill="#f59e0b" opacity="0.9"/>`;
  svg += `<text x="${cx}" y="${cy - 20}" fill="#1c1204" font-size="12" font-weight="800" text-anchor="middle">${esc(m.first || m.full_name.split(' ')[0])}</text>`;
  svg += `<text x="${cx}" y="${cy - 6}" fill="#1c1204" font-size="10" text-anchor="middle">${T('genWord')} ${gen(m)}</text>`;

  // Draw fan slices for ancestors in chain
  const levels = chain.slice(1, 5);
  levels.forEach((anc, idx) => {
    const ringRadius = 70 + (idx + 1) * 65;
    const angle = (Math.PI / (levels.length + 1)) * (idx + 1);
    const px = cx - Math.cos(angle) * (ringRadius - 30);
    const py = cy - Math.sin(angle) * (ringRadius - 30);

    svg += `<g style="cursor:pointer" tabindex="0" role="button" aria-label="${esc(anc.full_name)}" data-m04="alt-charts" data-m04-id="${esc(anc.id)}" data-m04-kind="fan">`;
    svg += `<circle cx="${px}" cy="${py}" r="26" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>`;
    svg += `<text x="${px}" y="${py + 3}" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">${esc(anc.first || anc.full_name.split(' ')[0])}</text>`;
    svg += `<text x="${px}" y="${py + 15}" fill="#38bdf8" font-size="8" text-anchor="middle">الجيل ${gen(anc)}</text>`;
    svg += `</g>`;

    // Connector line from center
    svg += `<line x1="${cx}" y1="${cy - 45}" x2="${px}" y2="${py + 20}" stroke="rgba(56,189,248,0.4)" stroke-width="1.5"/>`;
  });

  svg += `</svg>`;
  return svg;
}
function renderHourglassSvg(m) {
  const ancestors = getAncestryChain(m).slice(1, 4);
  const kids = S.kids.get(m.id) || [];
  const width = 640, height = 440, cx = 320, cy = 220;

  let svg = `<svg class="fan-svg" viewBox="0 0 ${width} ${height}">`;
  svg += `<rect width="${width}" height="${height}" fill="#080e1e" rx="12"/>`;

  // Draw upper triangle area (Ancestors)
  svg += `<polygon points="${cx},${cy} 100,20 540,20" fill="rgba(245,158,11,0.06)" stroke="rgba(245,158,11,0.2)" stroke-dasharray="3,3"/>`;
  // Draw lower triangle area (Descendants)
  svg += `<polygon points="${cx},${cy} 100,420 540,420" fill="rgba(56,189,248,0.06)" stroke="rgba(56,189,248,0.2)" stroke-dasharray="3,3"/>`;

  // Center node (Waist): Subject
  svg += `<circle cx="${cx}" cy="${cy}" r="38" fill="#f59e0b" stroke="#fff" stroke-width="2"/>`;
  svg += `<text x="${cx}" y="${cy - 4}" fill="#1c1204" font-size="11" font-weight="800" text-anchor="middle">${esc(m.first || m.full_name.split(' ')[0])}</text>`;
  svg += `<text x="${cx}" y="${cy + 12}" fill="#1c1204" font-size="9" text-anchor="middle">مركز الساعة</text>`;

  // Ancestors going up
  ancestors.forEach((anc, i) => {
    const y = 140 - i * 50;
    const x = cx + (i % 2 === 0 ? -60 : 60) * (i + 1) * 0.6;
    svg += `<g style="cursor:pointer" tabindex="0" role="button" aria-label="${esc(anc.full_name)}" data-m04="alt-charts" data-m04-id="${esc(anc.id)}" data-m04-kind="hourglass">`;
    svg += `<rect x="${x - 45}" y="${y - 14}" width="90" height="28" rx="6" fill="#1e293b" stroke="#f59e0b"/>`;
    svg += `<text x="${x}" y="${y + 4}" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">👴 ${esc(anc.first || anc.full_name.split(' ')[0])}</text>`;
    svg += `</g>`;
    svg += `<line x1="${cx}" y1="${cy - 38}" x2="${x}" y2="${y + 14}" stroke="#f59e0b" stroke-width="1.2" opacity="0.6"/>`;
  });

  // Kids going down
  kids.slice(0, 5).forEach((kid, i) => {
    const count = Math.min(kids.length, 5);
    const spacing = 460 / (count + 1);
    const x = 90 + spacing * (i + 1);
    const y = 340;
    svg += `<g style="cursor:pointer" tabindex="0" role="button" aria-label="${esc(kid.full_name)}" data-m04="alt-charts" data-m04-id="${esc(kid.id)}" data-m04-kind="hourglass">`;
    svg += `<rect x="${x - 40}" y="${y - 14}" width="80" height="28" rx="6" fill="#0f172a" stroke="#38bdf8"/>`;
    svg += `<text x="${x}" y="${y + 4}" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">${isFemale(kid) ? '👧' : '👦'} ${esc(kid.first || kid.full_name.split(' ')[0])}</text>`;
    svg += `</g>`;
    svg += `<line x1="${cx}" y1="${cy + 38}" x2="${x}" y2="${y - 14}" stroke="#38bdf8" stroke-width="1.2" opacity="0.6"/>`;
  });

  svg += `</svg>`;
  return svg;
}
function renderDescendantsTreeHtml(m) {
  const getSubTree = (person, depth = 0) => {
    if (depth > 4) return '';
    const children = S.kids.get(person.id) || [];
    return `
      <div style="margin-right:${depth ? '20px' : '0'};padding-right:${depth ? '12px' : '0'};border-right:${depth ? '2px solid rgba(245,158,11,.4)' : 'none'};margin-top:6px">
        <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:8px;padding:6px 12px;cursor:pointer" tabindex="0" role="button" data-m04="alt-charts" data-m04-id="${esc(person.id)}" data-m04-kind="descendants">
          <span style="font-size:1.1rem">${isFemale(person) ? '🌸' : '🌿'}</span>
          <b style="color:${depth === 0 ? 'var(--gold)' : '#fff'};font-size:.88rem">${esc(person.full_name)}</b>
          <span class="bd" style="font-size:.875rem">الجيل ${gen(person)}</span>
          ${children.length ? `<span style="font-size:.875rem;color:var(--mut)">(${children.length} أبناء)</span>` : ''}
        </div>
        ${children.length ? `
          <div style="margin-top:4px">
            ${children.map(child => getSubTree(child, depth + 1)).join('')}
          </div>
        ` : ''}
      </div>
    `;
  };

  return `
    <div style="text-align:start;width:100%;max-width:600px;margin:0 auto">
      ${getSubTree(m, 0)}
    </div>
  `;
}
function openAlternativeCharts(memberId = null, chartType = 'fan') {
  const member = memberId ? (S.byId.get(memberId) || S.members[0]) : (S.roots[0] || S.members[0]);
  if (!member) return;

  const html = `
    <div class="alt-charts-wrap">
      <div class="fstats-head">
        <h2>📊 المخططات البديلة لشجرة العائلة</h2>
        <p class="sub">مروحة الأجداد الدائرية، مخطط الساعة الرملية، وشجرة النسل المتصلة</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;gap:6px">
          <button type="button" class="fbook-tab-btn ${chartType === 'fan' ? 'active' : ''}" data-ct="fan">
            🪭 مروحة الأجداد (Fan)
          </button>
          <button type="button" class="fbook-tab-btn ${chartType === 'hourglass' ? 'active' : ''}" data-ct="hourglass">
            ⏳ الساعة الرملية (Hourglass)
          </button>
          <button type="button" class="fbook-tab-btn ${chartType === 'descendants' ? 'active' : ''}" data-ct="descendants">
            🌿 مخطط النسل (Descendant)
          </button>
        </div>

        <div style="display:flex;gap:6px;align-items:center">
          <button type="button" class="fstats-btn" id="btn-alt-wide" style="padding:5px 12px;font-size:.875rem">${$('#profile').classList.contains('wide') ? '↩ عرض عادي' : '⛶ ملء الشاشة'}</button>
          <label style="font-size:.875rem;color:var(--gold);font-weight:700">الفرد:</label>
          <select id="alt-chart-mem-sel" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
            ${S.members.filter(m => !m.name_masked).map(m => `
              <option value="${esc(m.id)}" ${m.id === member.id ? 'selected' : ''}>${esc(m.full_name)} (${T('genWord')} ${gen(m)})</option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="alt-charts-stage" id="alt-charts-stage-box">
        ${chartType === 'fan' ? renderFanChartSvg(member) : (chartType === 'hourglass' ? renderHourglassSvg(member) : renderDescendantsTreeHtml(member))}
      </div>
    </div>
  `;

  showInfo(html);

  /* الجولة 10 — البند 14: تبديل ملء الشاشة — الصنف على النافذة نفسها فيبقى عند تبديل التبويبات، ويُزال عند الإغلاق */
  const wideBtn = $('#btn-alt-wide');
  if (wideBtn) {
    wideBtn.onclick = () => {
      const p = $('#profile');
      p.classList.toggle('wide');
      wideBtn.textContent = p.classList.contains('wide') ? '↩ عرض عادي' : '⛶ ملء الشاشة';
    };
  }

  document.querySelectorAll('[data-ct]').forEach(b => {
    b.onclick = () => openAlternativeCharts(member.id, b.dataset.ct);
  });

  const sel = $('#alt-chart-mem-sel');
  if (sel) {
    withSearch(sel);
    sel.onchange = () => openAlternativeCharts(sel.value, chartType);
  }
}

/* ---------- 67) شبكة العلاقات الشاملة (آباء، أزواج، إخوة في مخطط واحد) ---------- */
let _netAnimId = null;
let _netRedraw = null;
let _netReset = null, _netAbort = null;
/* الجولة 10 — البند 18: حماية دفاعية لشبكة العلاقات — أي خطأ أثناء الرسم يظهر رسالة
   داخل الصندوق بدل مساحة سوداء صامتة؛ وإن كان الصندوق بلا مقاس بعد تُعاد المحاولة في الإطار التالي. */
function showNetError(msg) {
  if (_netAnimId) { cancelAnimationFrame(_netAnimId); _netAnimId = null; }
  const box = $('#net-box');
  if (box) box.innerHTML = `<div style="padding:28px 16px;text-align:center;color:var(--gold);font-size:.92rem;line-height:1.9">⚠️ تعذر رسم شبكة العلاقات<br><span style="font-size:.875rem;color:var(--mut)">${esc(String(msg || 'خطأ غير معروف'))}</span><br><span style="font-size:.875rem;color:var(--mut)">أغلق اللوحة وأعد فتحها، أو أبلغ المالك بالرسالة أعلاه.</span></div>`;
}
function initNetworkCanvas(focalId, _retried) {
  const box = $('#net-box');
  if (box && (box.clientWidth === 0 || box.clientHeight === 0) && !_retried) {
    requestAnimationFrame(() => initNetworkCanvas(focalId, true));
    return;
  }
  try { initNetworkCanvasInner(focalId); }
  catch (e) { console.warn('[almatarid] network graph failed', e); showNetError(e && e.message); }
}
function initNetworkCanvasInner(focalId) {
  if (_netAnimId) { cancelAnimationFrame(_netAnimId); _netAnimId = null; }
  const canvas = $('#net-canvas');
  const box = $('#net-box');
  if (!canvas || !box) return;

  const focal = S.byId.get(focalId) || S.roots[0] || S.members[0];
  if (!focal) { showNetError('لا توجد بيانات أعضاء لعرضها'); return; }

  const depthVal = $('#net-depth-sel')?.value || '3';
  const maxDepth = depthVal === 'all' ? 99 : parseInt(depthVal, 10);

  // Collect nodes and edges via BFS
  const visited = new Set([focal.id]);
  const queue = [{ id: focal.id, d: 0 }];
  const nodeMap = new Map();
  const edges = [];

  while (queue.length > 0) {
    const { id, d } = queue.shift();
    const m = S.byId.get(id);
    if (!m) continue;

    if (!nodeMap.has(m.id)) {
      nodeMap.set(m.id, {
        id: m.id,
        name: m.full_name,
        shortName: treeName(m, 2).replace(/ (?:بن|بنت) /, ' '), /* fix87: كانت «محمد بن» — الأول واسم الأب */
        isFemale: isFemale(m),
        isFocal: m.id === focal.id,
        deceased: m.is_alive === false, /* fix26: متوفى بلا تاريخ كامل كان يُرسم حياً */
        branch: m.branch_id || '',
        gen: gen(m),
        x: (Math.random() - 0.5) * 300,
        y: (Math.random() - 0.5) * 300,
        vx: 0,
        vy: 0,
        radius: m.id === focal.id ? 24 : 18
      });
    }

    if (d >= maxDepth && depthVal !== 'all') continue;

    // 1. Father (Parent)
    if (m.father_id) {
      if (!nodeMap.has(m.father_id)) {
        if (!visited.has(m.father_id)) {
          visited.add(m.father_id);
          queue.push({ id: m.father_id, d: d + 1 });
        }
      }
      edges.push({ source: m.father_id, target: m.id, type: 'parent' });
    }

    // 2. Children (Parent)
    const kids = S.kids.get(m.id) || [];
    kids.forEach(kid => {
      if (!visited.has(kid.id) && (d < maxDepth || depthVal === 'all')) {
        visited.add(kid.id);
        queue.push({ id: kid.id, d: d + 1 });
      }
      edges.push({ source: m.id, target: kid.id, type: 'parent' });
    });

    // 3. Spouses (Wives)
    const wives = (S.wives || []).filter(w => w.husband_id === m.id);
    wives.forEach(w => {
      const wifeNodeId = 'w_' + w.id;
      if (!nodeMap.has(wifeNodeId)) {
        nodeMap.set(wifeNodeId, {
          id: wifeNodeId,
          rawId: w.id,
          name: w.full_name,
          shortName: (w.full_name || '').replace(/ (?:بن|بنت) /g, ' ').split(' ').slice(0, 2).join(' '),
          isFemale: true,
          isWife: true,
          deceased: false,
          branch: m.branch_id || '',
          gen: gen(m),
          x: (Math.random() - 0.5) * 300,
          y: (Math.random() - 0.5) * 300,
          vx: 0,
          vy: 0,
          radius: 16
        });
      }
      edges.push({ source: m.id, target: wifeNodeId, type: 'spouse' });
    });

    // 4. Siblings
    if (m.father_id) {
      const sibs = S.kids.get(m.father_id) || [];
      sibs.forEach(sib => {
        if (sib.id !== m.id) {
          if (!visited.has(sib.id) && (d < maxDepth || depthVal === 'all')) {
            visited.add(sib.id);
            queue.push({ id: sib.id, d: d + 1 });
          }
          if (m.id < sib.id) {
            edges.push({ source: m.id, target: sib.id, type: 'sibling' });
          }
        }
      });
    }
  }

  // Deduplicate edges
  const uniqueEdges = [];
  const edgeKeySet = new Set();
  edges.forEach(e => {
    const k = `${e.source}_${e.target}_${e.type}`;
    if (!edgeKeySet.has(k)) {
      edgeKeySet.add(k);
      uniqueEdges.push(e);
    }
  });

  const nodes = Array.from(nodeMap.values());
  if (!nodes.length) { showNetError('لا توجد بيانات لعرضها في شبكة العلاقات'); return; }
  const focalNode = nodeMap.get(focal.id);
  if (focalNode) {
    focalNode.x = 0;
    focalNode.y = 0;
  }

  // Canvas setup
  let width = box.clientWidth || 700;
  let height = box.clientHeight || 500;
  canvas.width = width * window.devicePixelRatio;
  canvas.height = height * window.devicePixelRatio;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  const ctx = canvas.getContext('2d');
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  let panX = width / 2;
  let panY = height / 2;
  let zoom = 1;
  let hoveredNode = null;
  let draggedNode = null;

  _netReset = () => {
    panX = width / 2;
    panY = height / 2;
    zoom = 1;
    draw();
  };

  // Run simulation iterations
  function stepPhysics() {
    const kRepel = 2200;
    const restLenParent = 75;
    const restLenSpouse = 55;
    const restLenSibling = 65;

    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < 350) {
          const force = kRepel / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }
    }

    // Springs
    uniqueEdges.forEach(e => {
      const a = nodeMap.get(e.source);
      const b = nodeMap.get(e.target);
      if (!a || !b) return;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const rest = e.type === 'spouse' ? restLenSpouse : (e.type === 'sibling' ? restLenSibling : restLenParent);
      const delta = dist - rest;
      const force = delta * 0.045;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    });

    // Damp & move
    nodes.forEach(n => {
      if (n === focalNode) {
        n.vx *= 0.2;
        n.vy *= 0.2;
      }
      n.x += n.vx * 0.35;
      n.y += n.vy * 0.35;
      n.vx *= 0.72;
      n.vy *= 0.72;
    });
  }

  // Pre-warm physics
  for (let s = 0; s < 70; s++) {
    stepPhysics();
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // Subtle dark grid background
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    const gridSize = 40 * zoom;
    const offX = panX % gridSize;
    const offY = panY % gridSize;
    ctx.beginPath();
    for (let x = offX; x < width; x += gridSize) {
      ctx.moveTo(x, 0); ctx.lineTo(x, height);
    }
    for (let y = offY; y < height; y += gridSize) {
      ctx.moveTo(0, y); ctx.lineTo(width, y);
    }
    ctx.stroke();

    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    const showParent = $('#net-chk-parent')?.checked !== false;
    const showSpouse = $('#net-chk-spouse')?.checked !== false;
    const showSibling = $('#net-chk-sibling')?.checked !== false;

    // Draw Edges
    uniqueEdges.forEach(e => {
      if (e.type === 'parent' && !showParent) return;
      if (e.type === 'spouse' && !showSpouse) return;
      if (e.type === 'sibling' && !showSibling) return;

      const a = nodeMap.get(e.source);
      const b = nodeMap.get(e.target);
      if (!a || !b) return;

      const isConnected = hoveredNode && (hoveredNode.id === a.id || hoveredNode.id === b.id);

      ctx.beginPath();
      if (e.type === 'parent') {
        ctx.strokeStyle = isConnected ? '#f59e0b' : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = isConnected ? 3 : 1.8;
        ctx.setLineDash([]);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Directional arrow to child
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const arrowDist = b.radius + 3;
        const ax = b.x - Math.cos(angle) * arrowDist;
        const ay = b.y - Math.sin(angle) * arrowDist;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - 8 * Math.cos(angle - Math.PI / 6), ay - 8 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(ax - 8 * Math.cos(angle + Math.PI / 6), ay - 8 * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'spouse') {
        ctx.strokeStyle = isConnected ? '#ec4899' : 'rgba(236, 72, 153, 0.55)';
        ctx.lineWidth = isConnected ? 3 : 2;
        ctx.setLineDash([4, 4]);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Small heart/ring circle in midpoint
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'sibling') {
        ctx.strokeStyle = isConnected ? '#38bdf8' : 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = isConnected ? 2.5 : 1.2;
        ctx.setLineDash([2, 3]);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Draw Nodes
    nodes.forEach(n => {
      const isHovered = hoveredNode && hoveredNode.id === n.id;
      const isFocal = n.isFocal;

      // Glow / border
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + (isHovered ? 4 : 2), 0, Math.PI * 2);
      ctx.fillStyle = isFocal ? 'rgba(245, 158, 11, 0.4)' : (n.isWife ? 'rgba(236, 72, 153, 0.3)' : 'rgba(56, 189, 248, 0.2)');
      ctx.fill();

      // Node body
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      if (isFocal) {
        ctx.fillStyle = '#b45309';
      } else if (n.isWife) {
        ctx.fillStyle = '#9d174d';
      } else if (n.isFemale) {
        ctx.fillStyle = '#831843';
      } else if (n.deceased) {
        ctx.fillStyle = '#1e293b';
      } else {
        ctx.fillStyle = '#0f172a';
      }
      ctx.fill();
      ctx.strokeStyle = isFocal ? '#f59e0b' : (n.isWife ? '#f472b6' : (n.deceased ? '#64748b' : '#38bdf8'));
      ctx.lineWidth = isFocal ? 2.5 : 1.5;
      ctx.stroke();

      // Node text label
      ctx.font = `${isFocal ? 'bold 11px' : '10px'} Cairo, sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.shortName, n.x, n.y);

      // Label beneath
      if (isFocal || isHovered) {
        ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(n.name, n.x, n.y + n.radius + 14);
      }
    });

    ctx.restore();
  }

  _netRedraw = draw;

  // Animation loop for smooth gentle settle
  let simTicks = 0;
  function animate() {
    try {
      if (simTicks < 50) {
        stepPhysics();
        simTicks++;
        draw();
        _netAnimId = requestAnimationFrame(animate);
      } else {
        draw();
        _netAnimId = null;
      }
    } catch (e) { console.warn('[almatarid] network graph tick failed', e); _netAnimId = null; showNetError(e && e.message); }
  }
  animate();

  function findNode(worldX, worldY) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const dx = worldX - n.x;
      const dy = worldY - n.y;
      if (dx * dx + dy * dy <= (n.radius + 6) * (n.radius + 6)) {
        return n;
      }
    }
    return null;
  }

  const nodeAt = p => findNode((p.x - panX) / zoom, (p.y - panY) / zoom);
  _netAbort?.abort(); _netAbort = new AbortController();
  canvasGestures(canvas, _netAbort.signal, {
    start: p => { draggedNode = nodeAt(p); },
    move: (p, dx, dy) => { if (draggedNode) { draggedNode.x = (p.x - panX) / zoom; draggedNode.y = (p.y - panY) / zoom; } else { panX += dx; panY += dy; } draw(); },
    end: () => { draggedNode = null; },
    hover: p => { const hit = nodeAt(p); if (hit !== hoveredNode) { hoveredNode = hit; canvas.style.cursor = hit ? 'pointer' : 'grab'; draw(); } },
    tap: p => { const hit = nodeAt(p); if (!hit) return; if (hit.isWife) toast(`💍 ${hit.name} (زوجة في العائلة)`); else profile(hit.id); },
    zoom: (k, c) => { const z = Math.min(Math.max(zoom * k, 0.3), 3.5); panX = c.x - (c.x - panX) * (z / zoom); panY = c.y - (c.y - panY) * (z / zoom); zoom = z; draw(); }
  });
}
function openNetworkGraph(focalId) {
  if (_netAnimId) { cancelAnimationFrame(_netAnimId); _netAnimId = null; }
  const focal = focalId ? (S.byId.get(focalId) || S.roots[0] || S.members[0]) : (S.roots[0] || S.members[0]);
  if (!focal) return;

  const html = `
    <div class="net-wrap">
      <div class="fstats-head" style="margin-bottom:0">
        <h2>🕸️ شبكة العلاقات الشاملة</h2>
        <p class="sub">عرض جميع الروابط العائلية (النسب، المصاهرة، الأخوة) في فضاء تفاعلي موحد</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <label style="font-size:.875rem;color:var(--gold);font-weight:700">المركز:</label>
          <select id="net-focal-sel" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
            ${S.members.filter(m => !m.name_masked).map(m => `
              <option value="${esc(m.id)}" ${m.id === focal.id ? 'selected' : ''}>${esc(m.full_name)} (${T('genWord')} ${gen(m)})</option>
            `).join('')}
          </select>
          <select id="net-depth-sel" style="padding:6px;border-radius:6px;background:var(--bg);border:1px solid var(--line);color:var(--txt);font-size:.875rem">
            <option value="2">درجتا قرابة (مباشرة)</option>
            <option value="3" selected>3 درجات قرابة (فرع موسع)</option>
            <option value="all">الفرع بالكامل</option>
          </select>
        </div>

        <div style="display:flex;gap:8px;align-items:center;font-size:.875rem">
          <label style="display:flex;align-items:center;gap:3px;cursor:pointer">
            <input type="checkbox" id="net-chk-parent" checked> <span style="color:#f59e0b">🟡 بنوة ونسب</span>
          </label>
          <label style="display:flex;align-items:center;gap:3px;cursor:pointer">
            <input type="checkbox" id="net-chk-spouse" checked> <span style="color:#ec4899">🔴 زواج ومصاهرة</span>
          </label>
          <label style="display:flex;align-items:center;gap:3px;cursor:pointer">
            <input type="checkbox" id="net-chk-sibling" checked> <span style="color:#38bdf8">🔵 إخوة وأشقاء</span>
          </label>
          <button id="net-export-btn" class="fstats-btn" style="padding:4px 8px;font-size:.875rem">📸 حفظ صورة</button>
        </div>
      </div>

      <div class="net-stage-box" id="net-box">
        <canvas id="net-canvas" class="net-canvas"></canvas>
      </div>

      <div class="net-legend">
        <span>💡 <b>التحكم:</b> اسحب للتحريك · عجلة الماوس أو إصبعان للتكبير والتصغير · انقر على أي عقدة لفتح ملفه</span>
        <span style="margin-right:auto;color:var(--gold);cursor:pointer" id="net-reset-view" tabindex="0" role="button">↺ إعادة ضبط المشهد</span>
      </div>
    </div>
  `;

  showInfo(html);
  setTimeout(() => initNetworkCanvas(focal.id), 50);

  const focalSel = $('#net-focal-sel');
  if (focalSel) {
    withSearch(focalSel);
    focalSel.onchange = (e) => initNetworkCanvas(e.target.value);
  }
  const depthSel = $('#net-depth-sel');
  if (depthSel) {
    depthSel.onchange = () => initNetworkCanvas($('#net-focal-sel').value);
  }
  ['net-chk-parent', 'net-chk-spouse', 'net-chk-sibling'].forEach(id => {
    const el = $(`#${id}`);
    if (el) el.onchange = () => _netRedraw?.();
  });
  const resetBtn = $('#net-reset-view');
  if (resetBtn) resetBtn.onclick = () => _netReset?.();
  const exportBtn = $('#net-export-btn');
  if (exportBtn) {
    exportBtn.onclick = () => {
      const cv = $('#net-canvas');
      if (!cv) return;
      const a = document.createElement('a');
      a.download = `almatarid-network-${focal.id}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
    };
  }
}

/* ---------- 68) عرض الأسلاف فقط أو النسل فقط لشخص معين ---------- */
function setDescendantsFilter(id) {
  const m = treeSpot(S.byId.get(id));
  if (!m) return;
  const set = new Set([m.id]);
  const queue = [m.id];
  while (queue.length > 0) {
    const cur = queue.shift();
    const kids = S.kids.get(cur) || [];
    kids.forEach(k => {
      set.add(k.id);
      queue.push(k.id);
    });
  }
  S.filterMode = 'descendants';
  S.filterFocalId = m.id;
  S.filterMemberIds = set;
  for (const kidId of set) S.open.add(kidId);
  updateFilterBanner();
  render(true);
  toast(`🌿 تم تصفية الشجرة لعرض نسل «${m.full_name}» (${set.size} ${fardW(set.size)})`);
}
function setAncestorsFilter(id) {
  const m = treeSpot(S.byId.get(id));
  if (!m) return;
  const set = new Set();
  let cur = m;
  while (cur && !set.has(cur.id)) {
    set.add(cur.id);
    cur = S.byId.get(cur.father_id);
  }
  S.filterMode = 'ancestors';
  S.filterFocalId = m.id;
  S.filterMemberIds = set;
  for (const ancId of set) S.open.add(ancId);
  updateFilterBanner();
  render(true);
  toast(`📜 تم تصفية الشجرة لعرض خط أسلاف «${m.full_name}» (${Math.max(0, set.size - 1)} من الآباء والأجداد)`);
}
function clearTreeFilter() {
  S.filterMode = null;
  S.filterFocalId = null;
  S.filterMemberIds = null;
  collapseAll();
  updateFilterBanner();
  render(true);
  toast('تم إلغاء التصفية وعرض الشجرة كاملة');
}
function updateFilterBanner() {
  let banner = $('#tree-filter-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'tree-filter-banner';
    banner.className = 'tree-filter-banner';
    const vp = $('#vp');
    if (vp) vp.appendChild(banner);
  }
  if (!S.filterMode || !S.filterFocalId) {
    banner.style.display = 'none';
    return;
  }
  const m = S.byId.get(S.filterFocalId);
  const name = m ? m.full_name : '';
  const count = S.filterMemberIds ? S.filterMemberIds.size : 0;
  const isDesc = S.filterMode === 'descendants';
  const label = isDesc ? `🌿 تصفية النسل فقط لـ: <b>${esc(name)}</b> (${count} ${fardW(count)})` : `📜 تصفية خط الأسلاف لـ: <b>${esc(name)}</b> (${Math.max(0, count - 1)} من الآباء والأجداد)`;
  banner.innerHTML = `
    <span>${label}</span>
    <button type="button" id="tree-filter-clear-btn" style="background:#dc2626;color:#fff;border:none;border-radius:14px;padding:3px 12px;font-size:.875rem;cursor:pointer;font-weight:700">✕ إلغاء التصفية</button>
  `;
  banner.style.display = 'flex';
  const clearBtn = $('#tree-filter-clear-btn');
  if (clearBtn) clearBtn.onclick = clearTreeFilter;
}
function openAncestorsDescendantsModal(selectedId) {
  const current = selectedId ? S.byId.get(selectedId) : (S.curId ? S.byId.get(S.curId) : (S.roots[0] || S.members[0]));
  if (!current) return;

  const descCount = (() => {
    let cnt = 0;
    const q = [current.id];
    while (q.length) {
      const c = q.shift();
      const ks = S.kids.get(c) || [];
      cnt += ks.length;
      ks.forEach(k => q.push(k.id));
    }
    return cnt;
  })();

  const ancCount = (() => {
    let cnt = 0, p = current;
    while (p && cnt < 60) { cnt++; p = S.byId.get(p.father_id); }
    return cnt;
  })();

  const html = `
    <div style="max-width:550px">
      <div class="fstats-head">
        <h2>🎯 تصفية الشجرة: الأسلاف فقط أو النسل فقط</h2>
        <p class="sub">عزل فرع محدد من الشجرة لتسهيل التتبع والتركيز دون تشتيت</p>
      </div>

      <div style="margin:16px 0;display:flex;flex-direction:column;gap:12px">
        <div>
          <label style="font-weight:700;color:var(--gold);display:block;margin-bottom:6px">اختر الفرد المطلوب:</label>
          <select id="anc-desc-sel" style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.9rem">
            ${S.members.filter(m => !m.name_masked).map(m => `
              <option value="${esc(m.id)}" ${m.id === current.id ? 'selected' : ''}>${esc(m.full_name)} (${T('genWord')} ${gen(m)})</option>
            `).join('')}
          </select>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px">
          <div style="background:rgba(16,185,129,.1);border:1.5px solid #10b981;border-radius:10px;padding:12px;text-align:center;display:flex;flex-direction:column;justify-content:space-between;gap:8px">
            <div>
              <div style="font-size:1.6rem">🌿</div>
              <b style="color:#10b981;display:block">عرض النسل فقط</b>
              <p style="font-size:.875rem;color:var(--mut);margin:4px 0">يُظهر هذا الفرد وجميع ذريته (${descCount} ${fardW(descCount)} من الأبناء والأحفاد)</p>
            </div>
            <button type="button" id="anc-desc-btn-desc" class="fstats-btn" style="background:#047857;border-color:#047857;color:#fff;font-weight:700;padding:6px 10px;font-size:.875rem">تطبيق عرض النسل ←</button>
          </div>

          <div style="background:rgba(59,130,246,.1);border:1.5px solid #3b82f6;border-radius:10px;padding:12px;text-align:center;display:flex;flex-direction:column;justify-content:space-between;gap:8px">
            <div>
              <div style="font-size:1.6rem">📜</div>
              <b style="color:#3b82f6;display:block">عرض الأسلاف فقط</b>
              <p style="font-size:.875rem;color:var(--mut);margin:4px 0">يُظهر خط الآباء والأجداد المباشرين صعوداً حتى المؤسس (${ancCount} أجيال)</p>
            </div>
            <button type="button" id="anc-desc-btn-anc" class="fstats-btn" style="background:#3b82f6;border-color:#3b82f6;color:#fff;font-weight:700;padding:6px 10px;font-size:.875rem">تطبيق عرض الأسلاف ←</button>
          </div>
        </div>

        ${S.filterMode ? `
          <div style="margin-top:10px;text-align:center">
            <button type="button" id="anc-desc-btn-reset" style="background:#dc2626;border:none;border-radius:8px;color:#fff;padding:8px 16px;font-weight:700;font-size:.875rem;cursor:pointer">
              ✕ إلغاء التصفية الحالية وعرض الشجرة بالكامل
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  showInfo(html);

  const sel = $('#anc-desc-sel');
  if (sel) {
    sel.onchange = () => openAncestorsDescendantsModal(sel.value);
  }
  const btnDesc = $('#anc-desc-btn-desc');
  if (btnDesc) {
    btnDesc.onclick = () => {
      $('#profile').close();
      setDescendantsFilter(sel.value);
    };
  }
  const btnAnc = $('#anc-desc-btn-anc');
  if (btnAnc) {
    btnAnc.onclick = () => {
      $('#profile').close();
      setAncestorsFilter(sel.value);
    };
  }
  const btnReset = $('#anc-desc-btn-reset');
  if (btnReset) {
    btnReset.onclick = () => {
      $('#profile').close();
      clearTreeFilter();
    };
  }
}

/* ---------- 72) إعادة ترتيب عرض الشجرة بالسحب والإفلات (للمصرح لهم فقط) ---------- */
function openSiblingReorderModal(selectedParentId) {
  if (!canTree() && S.role !== 'branch' && !hasPerm('members.reorder')) {
    toast('هذه الميزة متاحة للمالك والمحرر ومسؤول الفرع فقط.'); return;
  }

  // Find eligible parents who have 2+ children
  const eligibleParents = allMembers().filter(m => {
    const ks = kidsAll(m.id);
    if (ks.length < 2) return false;
    if (S.role === 'branch') return inBranch(m);
    return true;
  }).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));

  if (!eligibleParents.length) {
    return toast('لا توجد عوائل تضم أكثر من ابن واحد لإعادة ترتيبها.');
  }

  const parentId = selectedParentId && eligibleParents.some(p => p.id === selectedParentId)
    ? selectedParentId
    : eligibleParents[0].id;

  const parent = S.byId.get(parentId);
  const siblings = [...kidsAll(parentId)].sort((a, b) => (a.birth_order || 99) - (b.birth_order || 99));

  const html = `
    <div style="max-width:540px">
      <div class="fstats-head">
        <h2>↕️ إعادة ترتيب الأبناء</h2>
        <p class="sub">رتّب أبناء الأسرة بالأسهم لحفظ ترتيب الظهور الأفقي على الشجرة</p>
      </div>

      <div style="margin:12px 0">
        <label style="font-size:.875rem;font-weight:700;color:var(--gold);display:block;margin-bottom:6px">اختر الأسرة (الوالد):</label>
        <select id="reorder-parent-sel" style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.88rem">
          ${eligibleParents.map(p => `
            <option value="${esc(p.id)}" ${p.id === parentId ? 'selected' : ''}>
              ${esc(p.full_name)} (${kidsAll(p.id).length} أبناء)
            </option>
          `).join('')}
        </select>
      </div>

      <div style="font-size:.875rem;color:var(--mut);margin-bottom:6px">
        💡 غيّر الموقع بأسهم الترتيب (⬆️ ⬇️):
      </div>

      <div id="dnd-list-box" class="dnd-list">
        ${siblings.map((child, idx) => `
          <div class="dnd-item" draggable="true" data-mid="${esc(child.id)}" data-idx="${idx}">
            <span class="dnd-handle" title="ترتيب">⠿</span>
            <span class="dnd-rank">#${idx + 1}</span>
            <div style="flex:1;min-width:0">
              <b style="display:block;font-size:.9rem;color:#f8fafc">${esc(cardName(child))}</b>
              <div style="font-size:.875rem;color:var(--mut)">
                ${isFemale(child) ? '👧 أنثى' : '👦 ذكر'}
                ${child.birth_year_text ? ` · مواليد ${esc(child.birth_year_text)}` : ''}
              </div>
            </div>
            <div class="dnd-ctrls">
              <button type="button" class="dnd-btn" data-mv-up="${idx}" title="تقديم" ${idx === 0 ? 'disabled style="opacity:.3"' : ''}>⬆️</button>
              <button type="button" class="dnd-btn" data-mv-dn="${idx}" title="تأخير" ${idx === siblings.length - 1 ? 'disabled style="opacity:.3"' : ''}>⬇️</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:8px">
        <button type="button" id="dnd-save-order" class="fstats-btn" style="background:var(--gold);color:#0f172a;font-weight:700;padding:8px 18px;font-size:.88rem">
          💾 حفظ الترتيب الجديد للشجرة
        </button>
        <button type="button" data-m04="close-profile" class="fstats-btn" style="background:transparent;border-color:var(--line);color:var(--mut)">
          إلغاء
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const sel = $('#reorder-parent-sel');
  if (sel) {
    sel.onchange = () => openSiblingReorderModal(sel.value);
  }

  let currentSiblings = [...siblings];

  function refreshDndView() {
    const box = $('#dnd-list-box');
    if (!box) return;
    box.innerHTML = currentSiblings.map((child, idx) => `
      <div class="dnd-item" draggable="true" data-mid="${esc(child.id)}" data-idx="${idx}">
        <span class="dnd-handle" title="ترتيب">⠿</span>
        <span class="dnd-rank">#${idx + 1}</span>
        <div style="flex:1;min-width:0">
          <b style="display:block;font-size:.9rem;color:#f8fafc">${esc(cardName(child))}</b>
          <div style="font-size:.875rem;color:var(--mut)">
            ${isFemale(child) ? '👧 أنثى' : '👦 ذكر'}
            ${child.birth_year_text ? ` · مواليد ${esc(child.birth_year_text)}` : ''}
          </div>
        </div>
        <div class="dnd-ctrls">
          <button type="button" class="dnd-btn" data-mv-up="${idx}" title="تقديم" ${idx === 0 ? 'disabled style="opacity:.3"' : ''}>⬆️</button>
          <button type="button" class="dnd-btn" data-mv-dn="${idx}" title="تأخير" ${idx === currentSiblings.length - 1 ? 'disabled style="opacity:.3"' : ''}>⬇️</button>
        </div>
      </div>
    `).join('');
    setupDragEvents();
  }

  function setupDragEvents() {
    const items = document.querySelectorAll('.dnd-item');
    let dragSrcIndex = null;

    items.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        dragSrcIndex = parseInt(item.dataset.idx, 10);
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });

      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      });

      item.addEventListener('drop', (e) => {
        e.preventDefault();
        const dropIndex = parseInt(item.dataset.idx, 10);
        if (dragSrcIndex !== null && dropIndex !== null && dragSrcIndex !== dropIndex) {
          const moved = currentSiblings.splice(dragSrcIndex, 1)[0];
          currentSiblings.splice(dropIndex, 0, moved);
          refreshDndView();
        }
      });

      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
      });
    });

    document.querySelectorAll('[data-mv-up]').forEach(btn => {
      btn.onclick = () => {
        const i = parseInt(btn.dataset.mvUp, 10);
        if (i > 0) {
          const temp = currentSiblings[i];
          currentSiblings[i] = currentSiblings[i - 1];
          currentSiblings[i - 1] = temp;
          refreshDndView();
        }
      };
    });

    document.querySelectorAll('[data-mv-dn]').forEach(btn => {
      btn.onclick = () => {
        const i = parseInt(btn.dataset.mvDn, 10);
        if (i < currentSiblings.length - 1) {
          const temp = currentSiblings[i];
          currentSiblings[i] = currentSiblings[i + 1];
          currentSiblings[i + 1] = temp;
          refreshDndView();
        }
      };
    });
  }

  setupDragEvents();

  const saveBtn = $('#dnd-save-order');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      /* fix26: يُحفظ على الخادم أولاً ثم يُرسم — ومسؤول الفرع كان يرى «تم حفظ» ولم يُرسل شيء؛ ولا يُرسل إلا من تغيّر ترتيبه، بأحدث نسخة من سجله */
      const todo = currentSiblings.map((c, i) => ({ m: S.byId.get(c.id) || c, order: i + 1 })).filter(x => (x.m.birth_order ?? null) !== x.order);
      if (!CFG.DEMO && todo.length) {
        saveBtn.disabled = true;
        try {
          if (S.caps && S.caps.birth_order) for (const x of todo) await op('secure_set_birth_order', { p_passcode: S.code, p_id: x.m.id, p_birth_order: x.order }, () => {});
          else {
            const fresh = await freshMembers();
            await memberGuard(todo.map(x => ({ cur: fresh.get(x.m.id) || x.m, over: {} })));
            for (const x of todo) await saveMemberData(x.m, { birth_order: x.order }, fresh);
          }
        } catch (e) {
          console.warn('Server sync error:', e); saveBtn.disabled = false;
          toast('⚠️ لم يُحفظ الترتيب كاملاً على الخادم: ' + (e.message || '') + ' — أعد المحاولة'); return;
        }
      }
      todo.forEach(x => { x.m.birth_order = x.order; });
      index();
      render(true);
      $('#profile').close();
      toast(`✅ تم حفظ ترتيب أبناء «${parent.full_name}» وتحديث الشجرة بنجاح!`);
    };
  }
}

/* ---------- 75) خريطة أحداث العائلة مع فلترة بالخط الزمني ---------- */
function openEventsTimelineMap(targetYear = null, cumulative = true, keepPlaying = false) {
  /* fix13: التشغيل الزمني يعيد رسم النافذة كل خطوة — كان الرسم يوقف مؤقته نفسه فتتقدم سنتين ثم تتوقف */
  if (_evMapTimer && !keepPlaying) { clearInterval(_evMapTimer); _evMapTimer = null; }

  const allEvs = (S.events || []).map(e => {
    /* fix26: المكان من حقله الفعلي location_name — كانت كل المناسبات تُثبَّت على «النماص»؛ وما لا تُعرف مدينته يبقى في القائمة بلا دبوس */
    const t = new Date(e.event_date), place = String(e.location_name || e.location || e.city || '').trim();
    return { ...e, year: isNaN(t) ? new Date().getFullYear() : t.getFullYear(), day: isNaN(t) ? '' : localDT(t).slice(0, 10), place,
      city: Object.keys(CITY_COORDS).filter(c => place.includes(c)).sort((a, b) => b.length - a.length)[0] || '' };
  });

  const years = allEvs.map(e => e.year);
  const minYear = years.length ? Math.min(...years, 1970) : 1970;
  const maxYear = Math.max(...years, new Date().getFullYear()); /* fix26: كان 2026 ثابتاً فلا تظهر مناسبات ما بعدها */
  const selectedYear = targetYear || maxYear;

  const activeEvents = allEvs.filter(e => cumulative ? (e.year <= selectedYear) : (e.year === selectedYear));

  const cityEventMap = new Map();
  activeEvents.filter(e => e.city).forEach(e => {
    if (!cityEventMap.has(e.city)) cityEventMap.set(e.city, []);
    cityEventMap.get(e.city).push(e);
  });

  let mapPins = '';
  for (const [c, list] of cityEventMap.entries()) {
    const coord = CITY_COORDS[c] || CITY_COORDS['النماص'];
    const r = Math.min(22, Math.max(9, 8 + Math.sqrt(list.length) * 3));
    mapPins += `
      <g class="city-pin-group active" data-ev-city="${esc(c)}" tabindex="0" role="button" aria-label="${esc(c)}" style="cursor:pointer">
        <circle class="pin-pulse" cx="${coord.x}" cy="${coord.y}" r="${r + 8}" fill="none" stroke="#f59e0b" stroke-width="1.5"></circle>
        <circle class="pin-dot" cx="${coord.x}" cy="${coord.y}" r="${r}" fill="#b45309" stroke="#f59e0b" stroke-width="2"></circle>
        <text class="pin-count" x="${coord.x}" y="${coord.y + 4}" fill="#fff" font-size="11" font-weight="bold" text-anchor="middle">${list.length}</text>
        <text class="pin-label" x="${coord.x}" y="${coord.y - r - 4}" fill="#fbbf24" font-size="11" font-weight="bold" text-anchor="middle">📍 ${esc(c)}</text>
      </g>
    `;
  }

  const html = `
    <div style="max-width:580px">
      <div class="fstats-head">
        <h2>🗺️ خريطة أحداث ومناسبات العائلة</h2>
        <p class="sub">تتبع مواقع وأماكن اجتماعات ومناسبات الأسرة عبر الخط الزمني التاريخي</p>
      </div>

      <div class="evmap-slider-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:.875rem">
          <span style="font-weight:700;color:var(--gold)">⏱️ تحريك الخط الزمني:</span>
          <label style="display:flex;align-items:center;gap:4px;cursor:pointer;color:var(--txt)">
            <input type="checkbox" id="evmap-cum-chk" ${cumulative ? 'checked' : ''}>
            <span>عرض تراكمي حتى هذا العام</span>
          </label>
        </div>

        <div class="evmap-slider-row">
          <button type="button" id="evmap-play-btn" class="evmap-play-btn">▶️ تشغيل زمني</button>
          <input type="range" id="evmap-year-slider" aria-label="السنة" class="evmap-slider" min="${minYear}" max="${maxYear}" value="${selectedYear}">
          <span class="evmap-year-display" id="evmap-year-label">${selectedYear} م</span>
        </div>
      </div>

      <div class="city-map-container" style="background:#050914;border:1.5px solid var(--gold);border-radius:12px;overflow:hidden">
        <svg class="city-map-svg" viewBox="0 0 540 500" style="width:100%;height:auto;display:block">
          <rect width="100%" height="100%" fill="#070c18"></rect>
          <path fill="#0f172a" stroke="#1e293b" stroke-width="1.5" d="
            M 45,75 L 75,50 L 85,30 L 140,32 L 195,42 L 260,65 L 325,80 L 375,95 L 395,110
            Q 425,145 425,160 Q 448,175 445,185 Q 430,225 435,240 Q 470,295 475,305
            L 460,420 L 360,435 L 276,448 L 232,470
            Q 215,440 195,400 Q 180,380 170,365 Q 155,340 140,322 Q 130,305 136,285
            Q 120,265 111,247 Q 100,230 90,220 Q 80,200 70,185 Q 55,165 50,150 Z
          "></path>
          <text x="346" y="248" fill="rgba(255,255,255,0.12)" font-size="12">الوسطى</text>
          <text x="145" y="295" fill="rgba(255,255,255,0.12)" font-size="12">الغربية</text>
          <text x="215" y="415" fill="rgba(255,255,255,0.12)" font-size="12">عسير</text>
          <text x="430" y="200" fill="rgba(255,255,255,0.12)" font-size="12">الشرقية</text>
          ${mapPins}
        </svg>
      </div>

      <div style="margin-top:10px">
        <div style="font-weight:700;color:var(--gold);font-size:.875rem">
          📋 ${cumulative ? 'المناسبات حتى هذا العام' : 'مناسبات العام'} (${activeEvents.length} مناسبة):
        </div>
        <div class="evmap-cards-list" id="evmap-list-box">
          ${activeEvents.length ? activeEvents.map(e => `
            <div class="evmap-card">
              <div>
                <b style="color:#f8fafc;font-size:.88rem">${esc(e.title)}</b>
                <div style="font-size:.875rem;color:var(--mut);margin-top:2px">
                  📍 ${esc(e.place || 'بلا موقع محدد')} · 📅 ${e.day || e.year}
                </div>
              </div>
              ${(e.attendees || e._attendees || []).length ? `<span style="background:rgba(245,158,11,.15);color:var(--gold);border-radius:12px;padding:3px 8px;font-size:.875rem">
                ${(e.attendees || e._attendees).length} حضور
              </span>` : ''}
            </div>
          `).join('') : '<p class="sub" style="text-align:center;padding:12px">لا توجد مناسبات مسجلة في هذا العام</p>'}
        </div>
      </div>
    </div>
  `;

  showInfo(html);

  const slider = $('#evmap-year-slider');
  const label = $('#evmap-year-label');
  const cumChk = $('#evmap-cum-chk');
  const playBtn = $('#evmap-play-btn');

  if (slider && label) {
    slider.oninput = () => {
      label.textContent = slider.value + ' م';
    };
    slider.onchange = () => {
      openEventsTimelineMap(parseInt(slider.value, 10), cumChk?.checked);
    };
  }

  if (cumChk) {
    cumChk.onchange = () => {
      openEventsTimelineMap(parseInt(slider?.value || selectedYear, 10), cumChk.checked);
    };
  }

  if (playBtn) {
    playBtn.textContent = _evMapTimer ? '⏸️ إيقاف مؤقت' : '▶️ تشغيل زمني';
    playBtn.onclick = () => {
      if (_evMapTimer) {
        clearInterval(_evMapTimer);
        _evMapTimer = null;
        playBtn.textContent = '▶️ تشغيل زمني';
      } else {
        playBtn.textContent = '⏸️ إيقاف مؤقت';
        let yr = parseInt(slider.value, 10);
        if (yr >= maxYear) yr = minYear;
        _evMapTimer = setInterval(() => {
          const cum = document.querySelector('#evmap-cum-chk')?.checked;
          if (yr >= maxYear || !$('#profile').open) {
            clearInterval(_evMapTimer);
            _evMapTimer = null;
            if ($('#profile').open && $('#evmap-play-btn')) $('#evmap-play-btn').textContent = '▶️ تشغيل زمني';
            return;
          }
          yr = Math.min(maxYear, yr + 2);
          openEventsTimelineMap(yr, cum, true);
        }, 1200);
      }
    };
  }
}

/* ---------- 76) طبقة الخريطة التاريخية القديمة فوق الخريطة الحديثة ---------- */
function openAntiqueMapLayerModal(initialOpacity = 75) {
  let opacity = initialOpacity;

  function renderAntiqueSvg(op) {
    const alpha = (op / 100).toFixed(2);
    return `
      <div class="city-map-container antique-map-box">
        <svg class="city-map-svg" viewBox="0 0 540 500" style="width:100%;height:auto;display:block">
          <defs>
            <radialGradient id="ant-parch" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#3d2813"/>
              <stop offset="100%" stop-color="#140d06"/>
            </radialGradient>
            <filter id="ant-glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          <!-- Modern Base Map -->
          <rect width="100%" height="100%" fill="url(#ant-parch)"></rect>
          <path fill="#23170c" stroke="#4a3219" stroke-width="1.8" d="
            M 45,75 L 75,50 L 85,30 L 140,32 L 195,42 L 260,65 L 325,80 L 375,95 L 395,110
            Q 425,145 425,160 Q 448,175 445,185 Q 430,225 435,240 Q 470,295 475,305
            L 460,420 L 360,435 L 276,448 L 232,470
            Q 215,440 195,400 Q 180,380 170,365 Q 155,340 140,322 Q 130,305 136,285
            Q 120,265 111,247 Q 100,230 90,220 Q 80,200 70,185 Q 55,165 50,150 Z
          "></path>

          <!-- Antique Map Overlay Layer with dynamic Opacity -->
          <g id="antique-layer-group" style="opacity:${alpha};transition:opacity .15s ease">
            <rect x="8" y="8" width="524" height="484" fill="none" stroke="#d97706" stroke-width="2.5" stroke-dasharray="10,5"></rect>
            <rect x="14" y="14" width="512" height="472" fill="none" stroke="#92400e" stroke-width="1"></rect>

            <path d="M 235,465 Q 205,420 185,385 T 142,320 T 115,248 T 88,145" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="6,4"></path>
            <path d="M 185,385 Q 260,340 345,250 T 430,200" fill="none" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4,4"></path>

            <text x="175" y="392" fill="#fbbf24" font-size="13" font-weight="bold" filter="url(#ant-glow)">👑 ديرة آل مطارد (سراة بني عمرو)</text>
            <text x="110" y="335" fill="#fde68a" font-size="10" transform="rotate(-40, 110, 335)">درب القوافل والتجارة القديم</text>
            <text x="280" y="270" fill="#f59e0b" font-size="12" font-weight="bold">عالية نجد واليمامة</text>
            <text x="125" y="275" fill="#f59e0b" font-size="12" font-weight="bold">الحجاز وتهامة</text>
            <text x="400" y="180" fill="#f59e0b" font-size="12" font-weight="bold">الأحساء والخليج العربي</text>
            <text x="135" y="90" fill="#f59e0b" font-size="12" font-weight="bold">بادية الشام والشمال</text>
            <text x="50" y="380" fill="#78350f" font-size="13" font-style="italic">بحر القلزم (البحر الأحمر)</text>

            <g transform="translate(470, 75) scale(0.65)">
              <circle cx="0" cy="0" r="38" fill="none" stroke="#d97706" stroke-width="1.5"></circle>
              <circle cx="0" cy="0" r="28" fill="none" stroke="#f59e0b" stroke-dasharray="2,2"></circle>
              <polygon points="0,-38 6,-10 0,0 -6,-10" fill="#f59e0b"></polygon>
              <polygon points="0,38 6,10 0,0 -6,10" fill="#92400e"></polygon>
              <polygon points="38,0 10,6 0,0 10,-6" fill="#d97706"></polygon>
              <polygon points="-38,0 -10,6 0,0 -10,-6" fill="#78350f"></polygon>
              <text x="0" y="-42" fill="#fbbf24" font-size="12" font-weight="bold" text-anchor="middle">شمال</text>
            </g>
          </g>

          <!-- Contemporary Family Dots for Contrast -->
          <circle cx="185" cy="385" r="9" fill="#10b981" stroke="#fff" stroke-width="2"></circle>
          <text x="185" y="389" fill="#fff" font-size="9" font-weight="bold" text-anchor="middle">النماص</text>
          <circle cx="346" cy="248" r="7" fill="#3b82f6" stroke="#fff" stroke-width="1.5"></circle>
          <text x="346" y="240" fill="#93c5fd" font-size="9" text-anchor="middle">الرياض</text>
          <circle cx="136" cy="285" r="7" fill="#3b82f6" stroke="#fff" stroke-width="1.5"></circle>
          <text x="136" y="280" fill="#93c5fd" font-size="9" text-anchor="middle">جدة</text>
          <circle cx="435" cy="200" r="6" fill="#3b82f6" stroke="#fff" stroke-width="1.5"></circle>
          <text x="435" y="195" fill="#93c5fd" font-size="9" text-anchor="middle">الدمام</text>
        </svg>
      </div>
    `;
  }

  const html = `
    <div style="max-width:580px">
      <div class="fstats-head">
        <h2>🎨 رسم تزييني لبلاد العائلة</h2>
        <p class="sub">رسم زخرفي على طراز الخرائط القديمة، وليس خريطة ولا وثيقة تاريخية: المواقع والمسارات فيه تقريبية.</p>
      </div>

      <div class="antique-ctrls">
        <div style="display:flex;align-items:center;gap:8px">
          <label style="font-weight:700;color:var(--gold)">شفافية الزخرفة:</label>
          <input type="range" id="antique-opacity-range" aria-label="شفافية الزخرفة" class="antique-slider" min="0" max="100" value="${opacity}" style="width:130px">
          <b id="antique-opacity-val" style="color:#fbbf24;min-width:38px">${opacity}%</b>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" id="ant-btn-max" class="fstats-btn" style="padding:4px 8px;font-size:.875rem">📜 الزخرفة كاملة</button>
          <button type="button" id="ant-btn-split" class="fstats-btn" style="padding:4px 8px;font-size:.875rem">⚖️ دمج 50%</button>
          <button type="button" id="ant-btn-min" class="fstats-btn" style="padding:4px 8px;font-size:.875rem">🗺️ بلا زخرفة</button>
        </div>
      </div>

      <div id="antique-svg-container">
        ${renderAntiqueSvg(opacity)}
      </div>

      <p class="sub" style="margin-top:12px">لا مقياس رسم فيه ولا مصدر؛ للزينة فقط.</p>
    </div>
  `;

  showInfo(html);

  const range = $('#antique-opacity-range');
  const valLabel = $('#antique-opacity-val');

  function setLayerOpacity(val) {
    opacity = val;
    if (range) range.value = val;
    if (valLabel) valLabel.textContent = `${val}%`;
    const grp = $('#antique-layer-group');
    if (grp) grp.style.opacity = (val / 100).toFixed(2);
  }

  if (range) {
    range.oninput = () => setLayerOpacity(parseInt(range.value, 10));
  }

  const btnMax = $('#ant-btn-max');
  if (btnMax) btnMax.onclick = () => setLayerOpacity(100);
  const btnSplit = $('#ant-btn-split');
  if (btnSplit) btnSplit.onclick = () => setLayerOpacity(50);
  const btnMin = $('#ant-btn-min');
  if (btnMin) btnMin.onclick = () => setLayerOpacity(0);
}

/* ---------- 78) صفحة أصل لقب «آل مطارد» — معناه وتاريخه وأول من حمله ---------- */
function openSurnameOriginPage() {
  const rootMember = S.roots[0] || S.members[0];
  const rootName = rootMember ? rootMember.full_name : 'الجد المؤسس';

  const html = `
    <div class="origin-page" style="max-width:580px">
      <div class="origin-hero">
        <div style="font-size:2rem;margin-bottom:6px">👑 📜 🗡️</div>
        <h2 class="origin-title">أصل لقب «آل مطارد»</h2>
        <p class="sub" style="color:var(--txt);margin:0">
          معنى اللقب وتاريخ نشأته، وأول من لُقّب به في سراة بني عمرو بالحِجاز وعسير
        </p>
      </div>

      <div class="origin-sec">
        <h3>📖 1. المعنى اللغوي والاشتقاق</h3>
        <p translate="no" style="font-size:.86rem;color:var(--txt);margin:4px 0">
          مشتق في لسان العرب من <b>«المُطارَدَة»</b> و<b>«المُطارِد»</b>، وهو اسم فاعل من طارَدَ يُطارِدُ. ويُطلق في لغة العرب وأعراف قبائل الجزيرة على:
        </p>
        <blockquote translate="no" style="margin:8px 0;padding:8px 14px;border-right:3px solid var(--gold);background:rgba(245,158,11,.06);font-size:.84rem;color:#fde68a">
          «الفارس الكرّار الشجاع الذي يُطارد الأقران والفرسان في ميادين الدفاع والحروب، ولا ينكص على عقبيه، بل يتبع خصومه فروسيةً وثباتاً.»
        </blockquote>
      </div>

      <div class="origin-sec">
        <h3>🏛️ 2. التاريخ وأول من حمله</h3>
        <p translate="no" style="font-size:.86rem;color:var(--txt);margin:4px 0">
          استقر لقب <b>«آل مطارد»</b> علماً على هذا البيت العريق المتفرع من قبيلة <b>بني عمرو</b> (من الحِجر بن الهِنو بن الأزد بن الغوث بن نبت بن مالك بن زيد بن كهلان بن سبأ بن يشجب بن يعرب بن قحطان).
        </p>
        <p translate="no" style="font-size:.84rem;color:var(--txt);margin:6px 0">
          أول من عُرف به وحمله هو الجد الجامع لفروع الأسرة: <b>«${esc(rootName)}»</b>، والذي اشتهر بين قبائل السراة وبني عمرو بالشجاعة وصدق النصرة وحماية الجار، فلقّبته العشائر بـ «المُطارِد» لفروسيته وعلو همته، وتوارث أبناؤه وأحفاده هذا اللقب فخراً وشرفاً.
        </p>
        <div translate="no" class="origin-chain">
          <span style="color:var(--gold);font-weight:700">سلسلة النسب:</span>
          <span>آل مطارد ← بنو عمرو ← رجال الحِجر ← الأزد ← قحطان</span>
        </div>
      </div>

      <div class="origin-sec">
        <h3>🏔️ 3. الموطن التاريخي والحصون</h3>
        <p translate="no" style="font-size:.85rem;color:var(--txt);margin:4px 0">
          المقر التاريخي الأصيل لآل مطارد هو <b>محافظة النماص</b> في قمم جبال السروات الشاهقة (منطقة عسير). وتضم ديارهم الحصون الأثرية، والمدرجات الزراعية المروية بمياه الأمطار العذبة، والمجالس العائلية التي شهدت عقد الصلح وكرم الضيافة للمسافرين والقوافل.
        </p>
      </div>

      <div class="origin-sec">
        <h3>🎙️ 4. الشواهد من الشعر والمرويات</h3>
        <blockquote translate="no" style="margin:4px 0;padding:8px 12px;background:rgba(15,23,42,.9);border-right:3px solid #10b981;font-size:.83rem;color:#d1fae5">
          «لابتي ربعي هل الطولات يا نعم العزوة<br>
          آل مطارد فـ اللوازم سيف قاطع ما يلين»
        </blockquote>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap">
        <button type="button" id="origin-share-btn" class="fstats-btn" style="background:#15803d;border-color:#15803d;color:#fff;font-weight:700;padding:8px 14px;font-size:.82rem">
          💬 مشاركة النبذة في واتساب
        </button>
        <button type="button" id="origin-copy-btn" class="fstats-btn" style="padding:8px 14px;font-size:.82rem">
          📋 نسخ النص
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const textToShare = `📜 أصل لقب «آل مطارد»:\n\nلغةً: مشتق من «المُطارَدَة»، وهو الفارس الكرّار الشجاع الذي يُطارد الأقران ثباتاً وفروسية في ميادين الدفاع.\n\nتاريخياً: ينتسب آل مطارد إلى قبيلة بني عمرو العريقة (من الأزد من قحطان)، وموطنهم التاريخي سراة بني عمرو والنماص، وتوارثوا اللقب عن جدهم الجامع فخراً وشرفاً.\n\nمنصة شجرة آل مطارد: ${location.href}`;

  const shareBtn = $('#origin-share-btn');
  if (shareBtn) {
    shareBtn.onclick = () => {
      window.EN?.keep(textToShare); /* نص تراثي يُشارك كما كُتب */
      window.open(`https://wa.me/?text=${encodeURIComponent(textToShare)}`, '_blank');
    };
  }

  const copyBtn = $('#origin-copy-btn');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      window.EN?.keep(textToShare);
      await copyText(textToShare, '✅ تم نسخ نبذة أصل اللقب بنجاح!');
    };
  }
}

/* ---------- 79) طلب مساعدة من الأقارب (تصوير وثيقة أو معلومة) ---------- */
function getHelpRequests() {
  const stored = localStorage.getItem('almatarid_help_requests');
  if (stored) {
    try { const v = JSON.parse(stored); if (Array.isArray(v)) return v.filter(x => x && typeof x === 'object'); } catch (e) { console.warn('[almatarid]', e);}
  }
  return []; /* fix85: لا طلبات جاهزة تظهر كأنها حقيقية */
}
const saveHelpRequests = list => famListSave('almatarid_help_requests', list);
/* fix26: تعديل الطلب وإغلاقه بعد إنجازه — كان لا يُعدَّل ولا يُغلق أبداً */
const HELP_TYPES = [['وثيقة', '📜 تصوير وثيقة / صك / حجة'], ['صورة', '🖼️ صورة شخصية أو قديمة'], ['تسجيل', '🎙️ تسجيل صوتي أو رواية'], ['معلومة', 'ℹ️ معلومة أو تاريخ محدد']];
function editHelpRequest(id) {
  const req = getHelpRequests().find(x => x.id === id); if (!req) return;
  openForm('✏️ تعديل طلب المساعدة', [
    { k: 'title', label: 'عنوان الطلب', req: true, val: req.title },
    { k: 'type', label: 'نوع المساعدة', type: 'select', opts: HELP_TYPES, val: req.type },
    { k: 'target', label: 'الفرع أو الشخص المعني', val: req.target },
    { k: 'desc', label: 'تفاصيل الطلب', type: 'area', req: true, val: req.desc },
    { k: 'requester', label: 'صاحب الطلب', req: true, val: req.requester },
    { k: 'status', label: 'الحالة', type: 'select', opts: [['open', '🟢 مفتوح للمساهمة'], ['done', '✅ تم الإنجاز']], val: req.status === 'open' ? 'open' : 'done' }], async d => {
    const list = getHelpRequests(), cur = list.find(x => x.id === id); if (!cur) throw famGone();
    famPatch(cur, req, { title: d.title.trim(), type: d.type, target: d.target.trim() || 'العائلة', desc: d.desc.trim(), requester: d.requester.trim(), status: d.status });
    saveHelpRequests(list); toast('✅ تم تعديل الطلب'); openRelativesHelpBoard();
  }, 'حفظ', delOf(`الطلب «${req.title}»`, 'almatarid_help_requests', id, null, openRelativesHelpBoard));
}
function openRelativesHelpBoard() {
  const requests = getHelpRequests();

  const html = `
    <div style="max-width:580px">
      <div class="fstats-head">
        <h2>🤝 طلبات المساعدة من الأقارب</h2>
        <p class="sub">مساحة تعاونية لطلب وثائق وصور قديمة ومعلومات لتكملة تاريخ شجرة العائلة</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 8px 0;flex-wrap:wrap;gap:8px">
        <span style="font-weight:700;color:var(--gold);font-size:.875rem">الطلبات النشطة (${requests.filter(r => r.status === 'open').length}):</span>${requests.length ? '' : '<span class="sub">لا توجد طلبات بعد.</span>'}
        <button type="button" id="help-btn-create" class="fstats-btn" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
          ➕ إضافة طلب مساعدة جديد
        </button>
      </div>

      <div style="max-height:440px;overflow-y:auto;padding-left:2px">
        ${requests.map(r => {
          const isOpen = r.status === 'open';
          const icon = r.type === 'وثيقة' ? '📜' : r.type === 'صورة' ? '🖼️' : r.type === 'معلومة' ? 'ℹ️' : '🎙️';
          return `
            <div class="help-req-card ${isOpen ? 'open' : ''}">
              <div class="help-req-head">
                <div style="display:flex;align-items:center;gap:6px">
                  <span>${icon}</span>
                  <b style="font-size:.9rem;color:#f8fafc">${esc(r.title)}</b>
                </div>
                <span class="help-req-badge">${isOpen ? '🟢 مفتوح للمساهمة' : '✅ تم الإنجاز'}</span>
              </div>
              <p style="font-size:.875rem;color:var(--mut);margin:2px 0">${esc(r.desc)}</p>
              <div style="font-size:.875rem;color:var(--txt);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;border-top:1px dashed var(--line);padding-top:6px;margin-top:2px">
                <span>👤 صاحب الطلب: <b>${esc(r.requester)}</b> · 🎯 النطاق: ${esc(r.target)}</span>
                <span style="color:var(--gold)">📅 ${esc(dateShow(r.date))}</span>
              </div>
              <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
                ${canEdit() ? `<button type="button" class="fstats-btn" data-help-edit="${esc(r.id)}" style="padding:4px 10px;font-size:.875rem">✏️ تعديل</button>` : ''}
                <button type="button" class="fstats-btn" data-help-share="${esc(r.id)}" style="padding:4px 10px;font-size:.875rem;background:#15803d;border-color:#15803d;color:#fff">
                  💬 نشر في قروب واتساب
                </button>
                <button type="button" class="fstats-btn" data-help-respond="${esc(r.id)}" style="padding:4px 10px;font-size:.875rem">
                  🤝 تقديم مساعدة / إرسال ملف
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  showInfo(html);

  const createBtn = $('#help-btn-create');
  if (createBtn) {
    createBtn.onclick = () => {
      openCreateHelpRequestForm();
    };
  }

  document.querySelectorAll('[data-help-share]').forEach(btn => {
    btn.onclick = () => {
      const req = requests.find(r => r.id === btn.dataset.helpShare);
      if (!req) return;
      const text = `🤝 طلب مساعدة وتوثيق من ربعنا آل مطارد:\n\n«${req.title}»\n\nالتفاصيل: ${req.desc}\nالنطاق المطلوب: ${req.target}\n\nمن يملك الوثيقة أو الصورة يرجى تزويدنا بها عبر منصة الشجرة: ${location.href}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };
  });

  document.querySelectorAll('[data-help-edit]').forEach(btn => { btn.onclick = () => editHelpRequest(btn.dataset.helpEdit); });
  /* fix26: الرد كان يُهمل مع رسالة «تم إشعار المشرفين» — يصل الآن إلى صندوق الرسائل نفسه الذي تصل إليه المقترحات */
  document.querySelectorAll('[data-help-respond]').forEach(btn => {
    btn.onclick = () => {
      const req = requests.find(r => r.id === btn.dataset.helpRespond);
      if (!req) return;
      openForm('🤝 تقديم مساعدة: ' + req.title, [
        { k: 'from', label: 'اسمك الكامل', req: true, val: '' },
        { k: 'note', label: 'ردك أو رابط الصورة/الوثيقة', type: 'area', req: true, val: '' }], async d => {
        const from = d.from.trim(), note = d.note.trim();
        if (from.length < 2) throw new Error('اكتب اسمك الكامل');
        if (!note) throw new Error('اكتب ردك');
        const data = { from, from_member_id: null, from_member_name: null, note: `🤝 رد على طلب المساعدة «${req.title}»:\n${note}` };
        await op('submit_suggestion', { p_code: S.code || null, p_target_member_id: null, p_request_type: 'suggestion', p_proposed_data: data },
          () => { (S.demoSug ||= []).push({ id: 's' + Date.now(), target_member_id: null, request_type: 'suggestion', proposed_data: data, created_at: new Date().toISOString() }); });
        toast('🙏 جزاك الله خيراً! وصل ردك إلى المشرفين.');
      });
    };
  });
}
function openCreateHelpRequestForm() {
  const html = `
    <div style="max-width:500px">
      <div class="fstats-head">
        <h2>➕ إضافة طلب مساعدة من الأقارب</h2>
        <p class="sub">اطلب مساعدة أفراد العائلة في تصوير وثيقة أو تزويدك بصورة قديمة أو معلومة</p>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;margin:14px 0">
        <div>
          <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">عنوان الطلب:</label>
          <input type="text" id="hform-title" placeholder="مثال: تصوير وصية الجد فلان أو وثيقة قديمة..." style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.88rem;box-sizing:border-box">
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">نوع المساعدة:</label>
            <select id="hform-type" style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem">
              <option value="وثيقة">📜 تصوير وثيقة / صك / حجة</option>
              <option value="صورة">🖼️ صورة شخصية أو قديمة</option>
              <option value="تسجيل">🎙️ تسجيل صوتي أو رواية</option>
              <option value="معلومة">ℹ️ معلومة أو تاريخ محدد</option>
            </select>
          </div>

          <div>
            <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">الفرع أو الشخص المعني:</label>
            <input type="text" id="hform-target" placeholder="مثال: فرع فلان، أو الجيل الثالث..." style="width:100%;padding:8px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem;box-sizing:border-box">
          </div>
        </div>

        <div>
          <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">تفاصيل الطلب وما تبحث عنه بدقة:</label>
          <textarea id="hform-desc" rows="3" placeholder="اشرح ما تبحث عنه لمساعدة الأقارب في التعرف عليه..." style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.875rem;box-sizing:border-box"></textarea>
        </div>

        <div>
          <label style="font-weight:700;color:var(--gold);font-size:.875rem;display:block;margin-bottom:4px">اسمك (صاحب الطلب):</label>
          <input type="text" id="hform-requester" placeholder="اكتب اسمك ليتمكن الأقارب من معرفتك..." style="width:100%;padding:8px 12px;border-radius:8px;background:var(--bg);border:1.5px solid var(--line);color:var(--txt);font-size:.88rem;box-sizing:border-box">
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px">
          <button type="button" id="hform-submit-btn" class="fstats-btn" style="background:var(--gold);color:#0f172a;font-weight:700;padding:8px 18px;font-size:.88rem">
            نشر الطلب على اللوحة ←
          </button>
          <button type="button" data-m04="help-board" class="fstats-btn" style="background:transparent;border-color:var(--line);color:var(--mut)">
            إلغاء والرجوع
          </button>
        </div>
      </div>
    </div>
  `;

  showInfo(html);

  const submitBtn = $('#hform-submit-btn');
  if (submitBtn) {
    submitBtn.onclick = () => {
      const title = $('#hform-title')?.value.trim();
      const type = $('#hform-type')?.value;
      const target = $('#hform-target')?.value.trim() || 'العائلة';
      const desc = $('#hform-desc')?.value.trim();
      const requester = $('#hform-requester')?.value.trim();

      if (!title || !desc || !requester) {
        toast('يرجى ملء جميع الحقول المطلوبة'); return;
      }

      const list = getHelpRequests();
      list.unshift({
        id: 'req_' + Date.now(),
        title,
        type,
        target,
        desc,
        requester,
        status: 'open',
        date: new Date().toISOString().slice(0, 10)
      });

      if (famDo(() => { saveHelpRequests(list); return true; })) { toast('✅ تم نشر طلب المساعدة بنجاح على لوحة الأقارب!'); openRelativesHelpBoard(); }
    };
  }
}

/* ---------- 80) ألبوم صور العضو مرتب حسب الحدث أو السنة ---------- */
function getMemberAlbumPhotos(memberId) {
  const m = S.byId.get(memberId);
  if (!m) return [];

  const photos = [];

  if (S.photos.get(m.id)) {
    photos.push({
      id: 'photo_prof_' + m.id,
      url: S.photos.get(m.id),
      eventTitle: 'الصورة الشخصية الرسمية',
      year: '',
      caption: `صورة شخصية لـ ${m.full_name}`
    });
  }

  (S.events || []).forEach(ev => {
    const evYear = ev.event_date ? localDT(ev.event_date).slice(0, 4) : '';

    if (ev._media && Array.isArray(ev._media)) {
      ev._media.filter(x => x.kind === 'photo').forEach((item, idx) => {
        photos.push({
          id: `photo_ev_${ev.id}_${idx}`,
          url: item.url,
          eventTitle: ev.title,
          year: evYear,
          caption: item.caption || `مناسبة: ${ev.title}`
        });
      });
    }
  });

  const localAlbum = objs(familyRead('almatarid_album_' + m.id, []));
  localAlbum.filter(p => p.url).forEach(p => photos.push({ ...p, eventTitle: p.eventTitle || 'صور بلا مناسبة', caption: p.caption || '' }));

  return photos;
}
function openMemberPhotoAlbum(memberId, groupBy = 'event') {
  const m = S.byId.get(memberId);
  if (!m) return;

  const photos = getMemberAlbumPhotos(memberId);

  const groups = new Map();
  photos.forEach(p => {
    const key = groupBy === 'year' ? (p.year ? `📅 عام ${p.year} م` : '📅 بلا تاريخ') : (`🎉 ${p.eventTitle}`);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });

  const html = `
    <div class="mem-album-wrap" style="max-width:580px">
      <div class="fstats-head">
        <h2>🖼️ ألبوم صور «${esc(m.full_name)}»</h2>
        <p class="sub">مجموعة صور ومناسبات وذكريات العضو مرتبة زمنياً وبالمناسبات (${photos.length} صورة)</p>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <div style="display:flex;gap:6px">
          <button type="button" class="fstats-btn ${groupBy === 'event' ? 'active' : ''}" id="album-grp-ev" style="padding:4px 10px;font-size:.875rem">
            🎉 حسب المناسبة
          </button>
          <button type="button" class="fstats-btn ${groupBy === 'year' ? 'active' : ''}" id="album-grp-yr" style="padding:4px 10px;font-size:.875rem">
            📅 حسب السنة
          </button>
        </div>

        ${canMember(m) ? `
          <div>
            <label class="fstats-btn" style="padding:4px 10px;font-size:.875rem;cursor:pointer;background:var(--gold);color:#0f172a;font-weight:700">
              ➕ إضافة صورة للألبوم
              <input type="file" id="album-upload-input" accept="image/*" style="display:none">
            </label>
          </div>
        ` : ''}
      </div>

      <div style="max-height:450px;overflow-y:auto;padding-left:4px">
        ${photos.length ? Array.from(groups.entries()).map(([grpTitle, list]) => `
          <div style="margin-bottom:14px">
            <div style="font-size:.875rem;font-weight:700;color:var(--gold);border-bottom:1px solid var(--line);padding-bottom:4px;display:flex;justify-content:space-between">
              <span>${esc(grpTitle)}</span>
              <span style="font-size:.875rem;color:var(--mut)">${list.length} صورة</span>
            </div>
            <div class="mem-album-grid">
              ${list.map(p => `
                <div class="mem-album-card" data-album-img="${esc(p.url)}" data-album-cap="${esc(p.caption)}" data-album-id="${esc(p.id)}" tabindex="0" role="button">
                  <img src="${esc(p.url)}" class="mem-album-img" alt="${esc(p.caption)}" loading="lazy">
                  <div class="mem-album-cap" title="${esc(p.caption)}">${esc(p.caption)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('') : `
          <div style="text-align:center;padding:30px 10px;color:var(--mut)">
            <div style="font-size:2.5rem;margin-bottom:8px">📷</div>
            <p style="margin:0">لا توجد صور مضافة في هذا الألبوم بعد.</p>
            ${canMember(m) ? '<p style="font-size:.875rem;color:var(--gold);margin-top:4px">يمكنك إضافة أول صورة عبر الزر أعلاه!</p>' : ''}
          </div>
        `}
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;border-top:1px solid var(--line);padding-top:10px">
        <button type="button" data-m04="profile" data-m04-id="${esc(m.id)}" class="fstats-btn" style="padding:6px 14px;font-size:.875rem">
          ← رجوع لملف العضو
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const bEv = $('#album-grp-ev');
  if (bEv) bEv.onclick = () => openMemberPhotoAlbum(memberId, 'event');
  const bYr = $('#album-grp-yr');
  if (bYr) bYr.onclick = () => openMemberPhotoAlbum(memberId, 'year');

  document.querySelectorAll('[data-album-img]').forEach(card => {
    card.onclick = () => {
      const url = card.dataset.albumImg;
      const cap = card.dataset.albumCap, own = canMember(m) && albumRead(memberId).find(x => x.id === card.dataset.albumId);
      showInfo(`
        <div style="text-align:center;max-width:550px">
          <img src="${esc(url)}" style="max-width:100%;max-height:65vh;border-radius:10px;border:1.5px solid var(--gold);display:block;margin:0 auto 10px auto">
          <b style="color:var(--txt);font-size:.9rem">${esc(cap)}</b>
          <div style="margin-top:12px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" data-m04="photo-album" data-m04-id="${esc(memberId)}" data-m04-group="${groupBy}">← رجوع للألبوم</button>
            ${own ? '<button type="button" class="fstats-btn" id="album-edit" style="border-color:var(--gold);color:var(--gold)">✏️ تعديل</button>' : ''}
            ${secOk('ai-photo-restore') ? `<button type="button" class="fstats-btn" data-m04="ai-restore" data-m04-url="${esc(url)}" data-m04-id="${esc(memberId)}" style="background:rgba(245,158,11,.2);color:var(--gold);border-color:var(--gold)">🎨 ترميم وتلوين الصورة</button>` : ''}
            <a href="${esc(url)}" download="almatarid-photo.jpg" class="fstats-btn" style="text-decoration:none;background:var(--gold);color:#0f172a;font-weight:700">💾 تحميل الصورة</a>
          </div>
        </div>
      `);
      const ed = $('#album-edit');
      if (ed) ed.onclick = () => openForm('✏️ تعديل بيانات الصورة', [
        { k: 'caption', label: 'التعليق على الصورة', req: true, val: own.caption || '' },
        { k: 'eventTitle', label: 'المناسبة', val: own.eventTitle || '' },
        { k: 'year', label: 'السنة الميلادية (اختياري)', type: 'select', opts: yearOpts(false, 1900, '— غير محددة —'), val: own.year || '' }], async d => {
        const list = albumRead(memberId), x = list.find(y => y.id === own.id); if (!x) throw famGone();
        famPatch(x, own, { caption: d.caption.trim(), eventTitle: d.eventTitle.trim() || d.caption.trim(), year: d.year ? +d.year : '' });
        famListSave('almatarid_album_' + memberId, list);
        toast('✅ تم تعديل بيانات الصورة'); openMemberPhotoAlbum(memberId, groupBy);
      }, 'حفظ', { msg: 'حذف هذه الصورة من الألبوم نهائياً؟', run: () => { /* الألبوم في ذاكرة الجلسة لا في تخزين الجهاز، فيُقرأ بدالته */
        const list = albumRead(memberId), at = list.findIndex(y => y.id === own.id); if (at < 0) throw famGone();
        list.splice(at, 1); famListSave('almatarid_album_' + memberId, list); toast('🗑️ حُذف'); openMemberPhotoAlbum(memberId, groupBy);
      } });
    };
  });

  const uploadInput = $('#album-upload-input');
  if (uploadInput) {
    uploadInput.onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = '';
      const url = file && await readImage(file); if (!url) return;
      const ans = await promptDlg('اكتب تعليقاً على الصورة (مثال: حفل تخرج / مناسبة العيد):'); if (ans === null) return;
      const cap = ans.trim() || 'صورة عائلية';
      if (await albumAdd(m.id, { id: 'user_img_' + Date.now(), url, eventTitle: cap, year: new Date().getFullYear(), caption: cap })) {
        toast('✅ تمت إضافة الصورة إلى ألبوم العضو بنجاح!');
        openMemberPhotoAlbum(memberId, groupBy);
      }
    };
  }
}

/* ---------- 83) قراءة بيانات الصور وعرض مكانها على الخريطة (فرع تجربة) ---------- */
function parseExifDataFromBuffer(buffer) {
  try {
    const view = new DataView(buffer);
    if (view.getUint16(0, false) !== 0xFFD8) return null; // Not JPEG
    let offset = 2;
    const length = view.byteLength;
    while (offset < length) {
      if (view.getUint16(offset, false) === 0xFFE1) { // APP1
        const exifLength = view.getUint16(offset + 2, false);
        const header = String.fromCharCode(
          view.getUint8(offset + 4),
          view.getUint8(offset + 5),
          view.getUint8(offset + 6),
          view.getUint8(offset + 7)
        );
        if (header !== 'Exif') return null;
        const tiffOffset = offset + 10;
        const littleEndian = view.getUint16(tiffOffset, false) === 0x4949;
        const ifd0Offset = tiffOffset + view.getUint32(tiffOffset + 4, littleEndian);
        
        let make = '', model = '', dateTaken = '', gpsOffset = 0;
        const numEntries = view.getUint16(ifd0Offset, littleEndian);
        for (let i = 0; i < numEntries; i++) {
          const entryOffset = ifd0Offset + 2 + (i * 12);
          const tag = view.getUint16(entryOffset, littleEndian);
          if (tag === 0x010F) { // Make
            const strOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
            make = getStringFromBuffer(view, strOffset, 20);
          } else if (tag === 0x0110) { // Model
            const strOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
            model = getStringFromBuffer(view, strOffset, 25);
          } else if (tag === 0x0132 || tag === 0x9003) { // DateTime
            const strOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
            dateTaken = getStringFromBuffer(view, strOffset, 20);
          } else if (tag === 0x8825) { // GPS IFD Pointer
            gpsOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
          }
        }

        let lat = null, lng = null, latRef = 'N', lngRef = 'E';
        if (gpsOffset > 0 && gpsOffset < length - 2) {
          const gpsEntries = view.getUint16(gpsOffset, littleEndian);
          for (let i = 0; i < gpsEntries; i++) {
            const entryOffset = gpsOffset + 2 + (i * 12);
            const tag = view.getUint16(entryOffset, littleEndian);
            if (tag === 0x0001) { // LatRef
              latRef = String.fromCharCode(view.getUint8(entryOffset + 8));
            } else if (tag === 0x0002) { // Latitude
              const valOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
              lat = parseRational3(view, valOffset, littleEndian);
            } else if (tag === 0x0003) { // LngRef
              lngRef = String.fromCharCode(view.getUint8(entryOffset + 8));
            } else if (tag === 0x0004) { // Longitude
              const valOffset = tiffOffset + view.getUint32(entryOffset + 8, littleEndian);
              lng = parseRational3(view, valOffset, littleEndian);
            }
          }
        }

        if (lat !== null && latRef === 'S') lat = -lat;
        if (lng !== null && lngRef === 'W') lng = -lng;

        return {
          make: make.trim(),
          model: model.trim(),
          dateTaken: dateTaken.trim(),
          lat,
          lng,
          hasGPS: (lat !== null && lng !== null)
        };
      }
      offset += 2 + view.getUint16(offset + 2, false);
    }
  } catch (e) {
    console.warn('EXIF parse error:', e);
  }
  return null;
}
function getStringFromBuffer(view, offset, maxLen) {
  let str = '';
  for (let i = 0; i < maxLen; i++) {
    const c = view.getUint8(offset + i);
    if (c === 0) break;
    str += String.fromCharCode(c);
  }
  return str;
}
function parseRational3(view, offset, littleEndian) {
  try {
    const dNum = view.getUint32(offset, littleEndian);
    const dDen = view.getUint32(offset + 4, littleEndian) || 1;
    const mNum = view.getUint32(offset + 8, littleEndian);
    const mDen = view.getUint32(offset + 12, littleEndian) || 1;
    const sNum = view.getUint32(offset + 16, littleEndian);
    const sDen = view.getUint32(offset + 20, littleEndian) || 1;
    return (dNum / dDen) + ((mNum / mDen) / 60) + ((sNum / sDen) / 3600);
  } catch (e) {
    return null;
  }
}
function gpsToSvgCoords(lat, lng) {
  // Approximate projection for Saudi Arabia:
  // Lat: 16.0 (bottom, y~460) to 32.0 (top, y~60)
  // Lng: 35.0 (left, x~60) to 55.0 (right, x~540)
  const minLat = 16.0, maxLat = 32.0;
  const minLng = 34.5, maxLng = 55.5;
  const x = Math.round(60 + ((lng - minLng) / (maxLng - minLng)) * 480);
  const y = Math.round(460 - ((lat - minLat) / (maxLat - minLat)) * 400);
  return { x: Math.max(30, Math.min(570, x)), y: Math.max(30, Math.min(490, y)) };
}
function openPhotoExifMapModal() {
  // Load initial collection from member photos and events
  let photos = [];
  const membersWithPhotos = S.members.filter(m => S.photos.get(m.id)).slice(0, 15);
  membersWithPhotos.forEach(m => {
    // صور الأعضاء بلا GPS — مدينتهم مدينة إقامة العضو لا موقع التقاط الصورة، فلا تُرسم على الخريطة
    photos.push({
      id: 'mem_' + m.id,
      title: m.full_name,
      url: S.photos.get(m.id),
      city: cityOf(m) || 'غير محددة',
      x: null,
      y: null,
      dateTaken: m.birth_date ? m.birth_date.substring(0, 4) + 'م' : 'تاريخ عائلي',
      camera: 'أرشيف العائلة',
      lat: null,
      lng: null,
      isExifLive: false,
      memberId: m.id
    });
  });

  let activePhoto = photos[0] || null;

  function renderMapModal() {
    const html = `
      <div class="exif-map-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📍</span> قراءة بيانات الصور وعرض مكانها على الخريطة (GPS & EXIF)
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          تقرأ الأداة بيانات التقاط الصور (إحداثيات GPS، تاريخ الالتقاط، وطراز الكاميرا/الهاتف) وترسم على خريطة المملكة الصور التي تحمل إحداثيات GPS فقط؛ والصور بلا GPS تظهر في القائمة دون موقع.
        </p>

        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:rgba(15,23,42,.7);padding:10px 14px;border-radius:8px;border:1px solid var(--line)">
          <label class="ai-restore-btn" style="cursor:pointer;margin:0;background:var(--gold);color:#0f172a;font-weight:700">
            📷 رفع صور لقراءة إحداثياتها (GPS)
            <input type="file" id="exif-upload-input" accept="image/*" multiple style="display:none">
          </label>
          <span style="font-size:.875rem;color:var(--mut)">يمكنك رفع عدة صور دفعة واحدة — تُرسم على الخريطة فقط الصور التي تحمل إحداثيات GPS</span>
        </div>

        <div class="exif-photo-list" id="exif-list-container">
          ${photos.map((p, idx) => `
            <div class="exif-photo-item ${p === activePhoto ? 'active' : ''}" data-exif-idx="${idx}" tabindex="0" role="button" aria-pressed="${p === activePhoto}">
              <img src="${esc(p.url)}" class="exif-photo-thumb" alt="${esc(p.title)}" loading="lazy">
              <div style="font-size:.875rem;font-weight:700;color:var(--txt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.title)}</div>
              <div class="exif-meta-pill">${p.isExifLive ? '🛰️ GPS دقيق' : (p.memberId ? '👤 مدينة العضو: ' + esc(p.city) : '📍 بلا إحداثيات GPS')}</div>
            </div>
          `).join('')}
        </div>

        <div style="position:relative;background:#06101e;border:1.5px solid var(--gold);border-radius:12px;overflow:hidden">
          <svg viewBox="0 0 600 520" style="width:100%;height:auto;max-height:360px;display:block">
            <defs>
              <radialGradient id="saudi-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#1e293b" stop-opacity="0.8"/>
                <stop offset="100%" stop-color="#0f172a" stop-opacity="1"/>
              </radialGradient>
            </defs>
            <rect width="600" height="520" fill="url(#saudi-glow)"/>
            
            <!-- Saudi Outline stylized -->
            <path d="M 120 70 L 260 50 L 390 120 L 460 160 L 520 220 L 540 280 L 450 360 L 360 440 L 240 480 L 210 430 L 150 340 L 120 220 Z" fill="#132337" stroke="#334155" stroke-width="2" stroke-dasharray="3 3"/>
            
            <!-- Province lines -->
            <path d="M 220 380 Q 230 420 240 470" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-opacity="0.4"/>
            <text x="215" y="405" fill="#f59e0b" font-size="11" font-weight="bold" opacity="0.6">السراة (النماص)</text>
            <text x="345" y="245" fill="#94a3b8" font-size="11" opacity="0.4">الرياض</text>
            <text x="140" y="325" fill="#94a3b8" font-size="11" opacity="0.4">الحجاز</text>

            <!-- Render photo markers on map -->
            ${photos.map((p, idx) => {
              // على الخريطة الصور ذات GPS الحقيقي فقط — بلا إحداثيات مختلقة
              if (!p.isExifLive || p.x == null) return '';
              const isSel = (p === activePhoto);
              const r = isSel ? 16 : 10;
              return `
                <g class="exif-pin-group" data-exif-idx="${idx}" tabindex="0" role="button" aria-label="${esc(p.title)}" style="cursor:pointer">
                  ${isSel ? `<circle cx="${p.x}" cy="${p.y}" r="${r + 8}" fill="none" stroke="#f59e0b" stroke-width="2" opacity="0.7">
                    <animate attributeName="r" values="${r + 4};${r + 14};${r + 4}" dur="2s" repeatCount="indefinite"/>
                  </circle>` : ''}
                  <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${isSel ? '#f59e0b' : '#0284c7'}" stroke="#fff" stroke-width="2"/>
                  <image href="${esc(p.url)}" x="${p.x - (r - 2)}" y="${p.y - (r - 2)}" width="${(r - 2) * 2}" height="${(r - 2) * 2}" clip-path="circle(${(r - 2)}px at ${(r - 2)}px ${(r - 2)}px)"/>
                  <text x="${p.x}" y="${p.y - r - 4}" fill="${isSel ? '#f59e0b' : '#e2e8f0'}" font-size="10" font-weight="bold" text-anchor="middle">${esc(p.title)}</text>
                </g>
              `;
            }).join('')}
          </svg>

          <!-- Active photo card details overlay -->
          ${activePhoto ? `
            <div style="position:absolute;bottom:10px;right:10px;left:10px;background:rgba(15,23,42,.94);border:1.5px solid var(--gold);border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:12px;backdrop-filter:blur(6px)">
              <img src="${esc(activePhoto.url)}" style="width:65px;height:65px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
              <div style="flex:1;min-width:0;font-size:.875rem;line-height:1.5">
                <b style="color:var(--gold);font-size:.9rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(activePhoto.title)}</b>
                <div style="color:var(--txt)">${activePhoto.isExifLive && activePhoto.lat != null ? `📍 الموقع: <b>${esc(activePhoto.city)}</b> (${activePhoto.lat.toFixed(3)}° N, ${activePhoto.lng.toFixed(3)}° E)` : '📍 بلا إحداثيات GPS في هذه الصورة'}</div>
                <div style="color:var(--mut);font-size:.875rem">📅 التاريخ: ${esc(activePhoto.dateTaken)} · 📷 الجهاز: ${esc(activePhoto.camera)}</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px">
                ${activePhoto.isExifLive && activePhoto.lat != null ? `
                <a href="https://www.google.com/maps?q=${esc(activePhoto.lat)},${esc(activePhoto.lng)}" target="_blank" rel="noopener" class="fstats-btn" style="text-decoration:none;font-size:.875rem;padding:4px 8px;background:rgba(245,158,11,.15);color:var(--gold);border-color:var(--gold);white-space:nowrap">
                  🗺️ خرائط Google ↗
                </a>` : ''}
                ${activePhoto.memberId ? `<button type="button" class="fstats-btn" style="font-size:.875rem;padding:4px 8px" data-m04="profile" data-m04-id="${esc(activePhoto.memberId)}">ملف العضو</button>` : ''}
              </div>
            </div>
          ` : ''}
        </div>

      </div>
    `;

    showInfo(html);

    // Bind item click
    document.querySelectorAll('[data-exif-idx]').forEach(el => {
      el.onclick = () => {
        const idx = parseInt(el.dataset.exifIdx);
        if (photos[idx]) {
          activePhoto = photos[idx];
          renderMapModal();
        }
      };
    });

    // Bind file upload
    const upInp = $('#exif-upload-input');
    if (upInp) {
      upInp.onchange = (e) => {
        const picked = Array.from(e.target.files), files = picked.filter(x => /^image\//.test(x.type)); e.target.value = '';
        if (!files.length) { if (picked.length) toast('⚠️ اختر ملفات صور'); return; }
        let processed = 0;
        let gpsAdded = 0;
        files.forEach(file => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const buffer = ev.target.result;
            const exif = parseExifDataFromBuffer(buffer);
            const dataUrlReader = new FileReader();
            dataUrlReader.onload = (eUrl) => {
              // بلا GPS في الصورة فلا إحداثيات ولا موقع على الخريطة إطلاقاً (لا افتراض للنماص)
              let photoLat = null;
              let photoLng = null;
              let photoCity = 'بلا إحداثيات GPS';
              let isLive = false;
              let coords = null;

              if (exif && exif.hasGPS) {
                photoLat = exif.lat;
                photoLng = exif.lng;
                isLive = true;
                coords = gpsToSvgCoords(photoLat, photoLng);
                photoCity = `إحداثيات GPS مباشرة (${photoLat.toFixed(2)}°, ${photoLng.toFixed(2)}°)`;
              }

              photos.unshift({
                id: 'upload_' + Date.now() + Math.random(),
                title: file.name.replace(/\.[^/.]+$/, ""),
                url: eUrl.target.result,
                city: photoCity,
                x: coords ? coords.x : null,
                y: coords ? coords.y : null,
                dateTaken: exif?.dateTaken || 'غير مسجل في الصورة',
                camera: [exif?.make, exif?.model].filter(Boolean).join(' ') || 'غير مسجل في الصورة',
                lat: photoLat,
                lng: photoLng,
                isExifLive: isLive
              });
              if (isLive) gpsAdded++;

              processed++;
              if (processed === files.length) {
                activePhoto = photos[0];
                toast(gpsAdded ? `✅ تم تحليل ${files.length} صورة — ${gpsAdded} منها بإحداثيات GPS ظهرت على الخريطة` : `✅ تم تحليل ${files.length} صورة — ولا واحدة منها تحمل إحداثيات GPS`);
                renderMapModal();
              }
            };
            dataUrlReader.readAsDataURL(file);
          };
          reader.readAsArrayBuffer(file);
        });
      };
    }
  }

  renderMapModal();
}

/* ---------- 84) نسخ الوثائق الخطية والتسجيلات إلى نص قابل للبحث (فرع تجربة) ---------- */
/* fix85: صورة الوثيقة تُصغَّر حتى يسع القسم (حده في الخادم ميغابايت) */
function compressDocPhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      let side = 1100, out = '';
      for (;;) {
        const k = Math.min(1, side / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), cv = document.createElement('canvas');
        cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h);
        for (let q = .75; q >= .45; q -= .1) { out = cv.toDataURL('image/jpeg', q); if (out.length <= 120000) return res(out); }
        if (side <= 600) return res(out);
        side -= 200;
      }
    };
    img.onerror = () => rej(new Error('تعذرت قراءة الصورة'));
    img.src = URL.createObjectURL(file);
  });
}
function openTranscribeModal(initialTab = 'docs') {
  // Built-in initial sample historical documents and transcripts
  /* بلا نسخ افتراضية مختلقة — النسخ من إدخال المستخدم فقط (يرفع وثيقته ويكتب نسخها بنفسه) */

  // Retrieve any user added transcripts from localStorage
  const allTranscripts = famList('almatarid_transcripts');

  let currentTab = initialTab; // 'docs', 'audio', 'search'
  let activeItem = allTranscripts.find(t => t.type === (currentTab === 'audio' ? 'audio' : 'doc')) || allTranscripts[0];
  const drafts = new Map(); /* fix26: فتح وثيقة أخرى أو تبويب آخر كان يمحو تصحيح النص غير المحفوظ بلا سؤال */
  let searchQuery = '';

  function renderModal() {
    const filteredList = allTranscripts.filter(t => {
      if (currentTab === 'search') {
        if (!searchQuery) return true;
        const q = stripKin(normAr(searchQuery));
        return stripKin(normAr(t.title)).includes(q) ||
          stripKin(normAr(t.extractedText || '')).includes(q) ||
          (Array.isArray(t.tags) && t.tags.some(tag => stripKin(normAr(tag)).includes(q)));
      }
      return t.type === (currentTab === 'audio' ? 'audio' : 'doc');
    });

    const html = `
      <div class="transcribe-wrap" style="max-width:820px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📜</span> نسخ الوثائق الخطية والتسجيلات إلى نص قابل للبحث
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          أرشيف رقمي للنسخ: تُرفع صورة الوثيقة ويُكتب نسخها في حقل التحرير، فتُحفظ الصورة والنص معاً قابلَين للبحث. ملفات التسجيلات لا تُحفظ هنا، مكانها «القصص الصوتية».
        </p>

        <!-- Navigation Tabs -->
        <div class="transcribe-tabs">
          <button type="button" class="transcribe-tab-btn ${currentTab === 'docs' ? 'active' : ''}" id="tab-btn-docs">
            📜 نسخ الوثائق والمخطوطات الخطية
          </button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'audio' ? 'active' : ''}" id="tab-btn-audio">
            🎙️ تفريغ التسجيلات الصوتية
          </button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'search' ? 'active' : ''}" id="tab-btn-search">
            🔍 البحث في كافة النصوص المنسوخة
          </button>
        </div>

        <!-- Toolbar for active tab -->
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:rgba(15,23,42,.7);padding:10px 14px;border-radius:8px;border:1px solid var(--line)">
          ${currentTab === 'search' ? `
            <input type="text" id="transcribe-search-inp" value="${esc(searchQuery)}" placeholder="ابحث باسم الوثيقة، اسم شخص، مكان، أو سنة (مثال: النماص، 1342، حوطة)..." class="fstats-btn" style="flex:1;background:#0f172a;color:var(--txt);border:1px solid var(--line);text-align:start;padding:8px 12px;font-size:.875rem">
          ` : !canEdit() ? `
            <span style="font-size:.875rem;color:var(--mut)">إضافة الوثائق ونسخها للمالك والمحرر وأصحاب الصلاحية.</span>
          ` : currentTab === 'docs' ? `
            <label class="ai-restore-btn" style="cursor:pointer;margin:0;background:var(--gold);color:#0f172a;font-weight:700">
              📄 رفع صورة وثيقة لنسخها
              <input type="file" id="transcribe-upload-input" accept="image/*" style="display:none">
            </label>
            <span style="font-size:.875rem;color:var(--mut)">ارفع صورة الوثيقة ثم اكتب نسخها في حقل التحرير واحفظه</span>
          ` : `
            <button type="button" class="ai-restore-btn" id="btn-add-tr-audio" style="margin:0;background:var(--gold);color:#0f172a;font-weight:700">➕ تفريغ تسجيل جديد</button>
            <span style="font-size:.875rem;color:var(--mut)">اكتب عنوان التسجيل ثم تفريغه. ملف الصوت نفسه لا يُحفظ هنا.</span>
          `}
        </div>

        <!-- Main Body: Two Columns (List + Editor) -->
        <div class="cols-stack" style="display:grid;grid-template-columns:260px 1fr;gap:14px">
          <!-- Side list -->
          <div class="cols-list" style="max-height:420px;overflow-y:auto;border-left:1px solid var(--line);padding-left:10px">
            <div style="font-size:.875rem;color:var(--mut);margin-bottom:8px">
              القائمة (${filteredList.length} سجل متاح):
            </div>
            ${filteredList.map(item => `
              <div class="transcribe-item-row" data-tr-id="${esc(item.id)}" tabindex="0" role="button" style="cursor:pointer;border-color:${item === activeItem ? 'var(--gold)' : 'var(--line)'};background:${item === activeItem ? 'rgba(245,158,11,.1)' : 'rgba(15,23,42,.7)'}">
                <div style="min-width:0;flex:1">
                  <div style="font-size:.875rem;font-weight:700;color:var(--txt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${item.type === 'audio' ? '🎙️' : '📜'} ${esc(item.title)}
                  </div>
                  <div style="font-size:.875rem;color:var(--mut);margin-top:2px">${esc(item.dateText)}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Active Document Viewer & Transcription Editor -->
          <div class="transcribe-preview-box">
            ${activeItem ? `
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;border-bottom:1px solid var(--line);padding-bottom:8px">
                <div>
                  <h3 style="margin:0 0 4px 0;color:var(--gold);font-size:.95rem">${esc(activeItem.title)}</h3>
                  <div style="font-size:.875rem;color:var(--mut)">📅 ${esc(activeItem.dateText)} · 🏷️ ${esc((Array.isArray(activeItem.tags) ? activeItem.tags : []).join('، '))}</div>
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="fstats-btn" id="btn-copy-transcription" style="padding:4px 10px;font-size:.875rem;background:var(--gold);color:#0f172a;font-weight:700">
                    📋 نسخ النص
                  </button>
                  <button type="button" class="fstats-btn" id="btn-dl-transcription" style="padding:4px 10px;font-size:.875rem">
                    💾 تنزيل ملف
                  </button>
                </div>
              </div>

              ${activeItem.originalImg ? `
                <div style="margin-bottom:10px;text-align:center">
                  <img src="${esc(activeItem.originalImg)}" id="tr-img" tabindex="0" role="button" alt="صورة الوثيقة — اضغط للتكبير" style="max-width:100%;max-height:120px;border-radius:6px;border:1px solid var(--line);cursor:zoom-in">
                </div>
              ` : ''}

              <div style="font-size:.875rem;color:var(--gold);margin-bottom:4px;font-weight:700">
                النص المفرغ القابل للتحرير والبحث:
              </div>
              <textarea id="transcribe-edit-text" aria-label="النص المستخرج" class="transcribe-text-area" rows="7"${canEdit() ? '' : ' readonly'}>${esc(drafts.get(activeItem.id) ?? activeItem.extractedText)}</textarea>

              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
                ${canEdit() ? `<button type="button" class="fstats-btn" id="btn-save-edits" style="font-size:.875rem;padding:4px 10px">
                  💾 حفظ التعديلات على النص
                </button>` : '<span></span>'}
                ${isStaff() ? '<button type="button" class="x" id="btn-del-tr" style="font-size:.875rem;color:#fca5a5">🗑️ حذف السجل</button>' : ''}
                <span id="transcribe-save-status" style="font-size:.875rem;color:#22c55e">${drafts.has(activeItem.id) ? '● تعديل لم يُحفظ بعد' : ''}</span>
              </div>
            ` : `
              <div style="text-align:center;padding:40px 10px;color:var(--mut)">
                <div style="font-size:2rem;margin-bottom:8px">📜</div>
                <div>لا توجد عناصر مطابقة، اختر عنصراً أو ارفع وثيقة جديدة.</div>
              </div>
            `}
          </div>
        </div>

      </div>
    `;

    showInfo(html);

    // Tab bindings
    const bDocs = $('#tab-btn-docs');
    if (bDocs) bDocs.onclick = () => { currentTab = 'docs'; activeItem = allTranscripts.find(t => t.type === 'doc'); renderModal(); };
    const bAudio = $('#tab-btn-audio');
    if (bAudio) bAudio.onclick = () => { currentTab = 'audio'; activeItem = allTranscripts.find(t => t.type === 'audio'); renderModal(); };
    const bSearch = $('#tab-btn-search');
    if (bSearch) bSearch.onclick = () => { currentTab = 'search'; renderModal(); };

    // Search input binding
    const sInp = $('#transcribe-search-inp');
    if (sInp) {
      sInp.oninput = (e) => {
        searchQuery = e.target.value;
        const caret = e.target.selectionStart;
        const matched = allTranscripts.filter(t => {
          const q = stripKin(normAr(searchQuery));
          return stripKin(normAr(t.title)).includes(q) ||
            stripKin(normAr(t.extractedText || '')).includes(q) ||
            (Array.isArray(t.tags) && t.tags.some(tag => stripKin(normAr(tag)).includes(q)));
        });
        if (matched.length) activeItem = matched[0];
        renderModal();
        // إعادة التركيز بعد إعادة الرسم حتى لا ينقطع الكتابة
        const inp2 = $('#transcribe-search-inp');
        if (inp2) { inp2.focus(); try { inp2.setSelectionRange(caret, caret); } catch (e) { console.warn('[almatarid]', e);} }
      };
    }

    // Item selection binding
    document.querySelectorAll('[data-tr-id]').forEach(el => {
      el.onclick = () => {
        const id = el.dataset.trId;
        const found = allTranscripts.find(t => t.id === id);
        if (found) {
          activeItem = found;
          renderModal();
        }
      };
    });

    // Copy & Download
    const copyBtn = $('#btn-copy-transcription');
    if (copyBtn && activeItem) {
      copyBtn.onclick = () => {
        const text = $('#transcribe-edit-text')?.value || activeItem.extractedText;
        copyText(text, '✅ تم نسخ النص المفرغ بنجاح!');
      };
    }

    const dlBtn = $('#btn-dl-transcription');
    if (dlBtn && activeItem) {
      dlBtn.onclick = () => {
        const text = $('#transcribe-edit-text')?.value || activeItem.extractedText;
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${String(activeItem.title || 'نص').replace(/[\\/:*?"<>|]/g, '_')}.txt`;
        a.click();
        toast('💾 جارٍ تنزيل الملف النصي...');
      };
    }

    const editBox = $('#transcribe-edit-text'), editId = activeItem && activeItem.id;
    if (editBox) editBox.oninput = () => { drafts.set(editId, editBox.value); const st = $('#transcribe-save-status'); if (st) st.textContent = '● تعديل لم يُحفظ بعد'; };

    // Save edits
    const saveBtn = $('#btn-save-edits');
    if (saveBtn && activeItem) {
      saveBtn.onclick = () => {
        const newText = $('#transcribe-edit-text')?.value || '';
        const cur = famDo(() => famEdit('almatarid_transcripts', activeItem.id, x => { x.extractedText = newText; }, allTranscripts));
        if (!cur) return;
        drafts.delete(cur.id);
        activeItem = allTranscripts.find(x => x.id === cur.id);
        const statusEl = $('#transcribe-save-status');
        if (statusEl) statusEl.textContent = '✓ تم حفظ التعديل بنجاح';
        toast('✅ تم حفظ التعديلات في السجل الرقمي!');
      };
    }

    const img = $('#tr-img');
    if (img) {
      const zoom = () => { const big = img.style.maxHeight !== 'none'; img.style.maxHeight = big ? 'none' : '120px'; img.style.cursor = big ? 'zoom-out' : 'zoom-in'; };
      img.onclick = zoom; img.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom(); } };
    }
    const delTr = $('#btn-del-tr');
    if (delTr && activeItem) delTr.onclick = async () => {
      const id = activeItem.id;
      if (!await confirmDlg('حذف هذا السجل وصورته ونصه؟')) return;
      if (!famDo(() => { famListSave('almatarid_transcripts', famList('almatarid_transcripts').filter(x => x.id !== id), allTranscripts); return true; })) return;
      drafts.delete(id); activeItem = allTranscripts.find(t => t.type === (currentTab === 'audio' ? 'audio' : 'doc')); toast('🗑️ حُذف السجل'); renderModal();
    };

    /* fix85: السجل الجديد يُحفظ بصورته، ويُرفض قبل الحفظ إن امتلأ القسم */
    const addRec = rec => {
      const list = [rec, ...famList('almatarid_transcripts')];
      if (new TextEncoder().encode(JSON.stringify(list)).length > 950000) { toast('⚠️ امتلأ قسم الوثائق — احذف سجلاً قديماً ثم أضف'); return false; }
      if (!famDo(() => famAdd('almatarid_transcripts', rec, allTranscripts))) return false;
      activeItem = allTranscripts.find(x => x.id === rec.id); return true;
    };
    const newRec = (type, title, extra) => ({ id: 'tr_user_' + Date.now(), type, title, dateText: 'تاريخ الإدراج: ' + dayHj(new Date()),
      category: type === 'audio' ? 'تسجيلات صوتية' : 'وثائق ومخطوطات', extractedText: '', tags: ['وثيقة مضافة', type === 'audio' ? 'صوت' : 'مخطوط'], ...extra });
    const upInp = $('#transcribe-upload-input');
    if (upInp) upInp.onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      let photo;
      try { photo = await compressDocPhoto(file); } catch (err) { console.warn('[almatarid]', err); return toast('⚠️ ' + err.message); }
      if (addRec(newRec('doc', file.name.replace(/\.[^/.]+$/, ''), { originalImg: photo }))) { toast('📄 حُفظت صورة الوثيقة — اكتب نسخها ثم احفظه'); renderModal(); }
    };
    const addAudio = $('#btn-add-tr-audio');
    if (addAudio) addAudio.onclick = () => openForm('➕ تفريغ تسجيل جديد', [{ k: 'title', label: 'عنوان التسجيل', req: true, val: '' }], async d => {
      if (addRec(newRec('audio', d.title.trim()))) { toast('أُضيف السجل — اكتب تفريغه ثم احفظه'); renderModal(); }
    });
  }

  renderModal();
}

/* ---------- 85) قبور ومدافن العائلة - المواقع فقط (فرع تجربة) ---------- */
function openCemeteriesModal() {
  /* بلا مقابر افتراضية — المواقع الحقيقية يضيفها المالك/المحرر فقط */

  const allCemeteries = famList('almatarid_cemeteries');
  const cemFields = c => [
    { k: 'name', label: 'اسم المقبرة', req: true, val: c.name || '' },
    { k: 'city', label: 'المدينة (مثال: النماص، الرياض، جدة)', req: true, val: c.city || '' },
    { k: 'description', label: 'وصف المقبرة أو معلم قريب', type: 'area', val: c.description || '' },
    { k: 'lat', label: 'خط العرض (اختياري)', val: c.lat ?? '' },
    { k: 'lng', label: 'خط الطول (اختياري)', val: c.lng ?? '' }];
  const cemValues = d => {
    const num = (v, max, what) => { if (!v.trim()) return null; const n = Number(v); if (!isFinite(n) || Math.abs(n) > max) throw new Error(what + ' غير صحيح'); return n; };
    return { name: d.name.trim(), city: d.city.trim(), description: d.description.trim(), lat: num(d.lat, 90, 'خط العرض'), lng: num(d.lng, 180, 'خط الطول') };
  };

  // Map deceased members
  const deceasedMembers = S.members.filter(m => !m.is_alive);

  let selectedCity = 'all';
  let searchQuery = '';

  function renderModal() {
    const cities = uniqCities(allCemeteries.map(c => c.city));

    const filtered = allCemeteries.filter(c => {
      if (selectedCity !== 'all' && normAr((c.city || '').trim()) !== normAr(selectedCity)) return false;
      if (searchQuery) {
        const q = stripKin(normAr(searchQuery));
        return stripKin(normAr(c.name)).includes(q) ||
          stripKin(normAr(c.city)).includes(q) ||
          stripKin(normAr(c.description || '')).includes(q);
      }
      return true;
    });

    const html = `
      <div class="cemetery-wrap" style="max-width:780px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🌿</span> قبور ومدافن العائلة (المواقع فقط)
          </h2>
        </div>

        <!-- Prophetic Visitation Supplication -->
        <div class="cemetery-dua-banner">
          <b style="display:block;margin-bottom:4px">🤲 دعاء زيارة القبور المأثور عن النبي ﷺ:</b>
          «السَّلَامُ عَلَيْكُمْ أَهْلَ الدِّيَارِ مِنَ الْمُؤْمِنِينَ وَالْمُسْلِمِينَ، وَإِنَّا إِنْ شَاءَ اللهُ بِكُمْ لَلَاحِقُونَ، نَسْأَلُ اللهَ لَنَا وَلَكُمُ الْعَافِيَةَ، يَرْحَمُ اللهُ الْمُسْتَقْدِمِينَ مِنَّا وَالْمُسْتَأْخِرِينَ»
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(15,23,42,.7);padding:8px 14px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <span style="font-size:.875rem;color:var(--mut)">المدينة:</span>
            <button type="button" class="fstats-btn ${selectedCity === 'all' ? 'active' : ''}" id="cem-filter-all" style="padding:4px 10px;font-size:.875rem">الكل</button>
            ${cities.map(c => `
              <button type="button" class="fstats-btn ${selectedCity === c ? 'active' : ''}" data-cem-city="${esc(c)}" style="padding:4px 10px;font-size:.875rem">
                ${esc(c)}
              </button>
            `).join('')}
          </div>

          <div style="display:flex;gap:8px;align-items:center">
            <input type="text" id="cem-search-inp" value="${esc(searchQuery)}" placeholder="بحث باسم المقبرة أو المدينة..." style="background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:4px 10px;font-size:.875rem">
            ${canEdit() ? `
              <button type="button" class="fstats-btn" id="btn-add-cemetery" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:4px 10px">
                ➕ إضافة موقع مقبرة
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Cemeteries List -->
        <div style="display:flex;flex-direction:column;gap:10px;max-height:450px;overflow-y:auto;padding-left:4px">
          ${filtered.length ? filtered.map(cem => {
            // Associated deceased matching this city/origin
            const relatedDeceased = deceasedMembers.filter(m => (m.cemetery_id === cem.id) || (m.gender === 'male' && (m.city === cem.city || (cem.isHistorical && (!m.city || m.city === 'النماص'))))).slice(0, 6);
            return `
              <div class="cemetery-card">
                <div class="cemetery-head">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span style="font-size:1.2rem">🌿</span>
                    <div>
                      <h3 style="margin:0;font-size:.95rem;color:var(--gold)">${esc(cem.name)}</h3>
                      <div style="font-size:.875rem;color:var(--mut)">📍 ${esc(cem.city)} · ${esc(cem.region)}</div>
                    </div>
                  </div>

                  <div style="display:flex;gap:8px;align-items:center">
                    ${(cem.lat != null && cem.lng != null) ? `
                    <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cem.lat + ',' + cem.lng)}" target="_blank" rel="noopener" class="fstats-btn" style="text-decoration:none;background:rgba(245,158,11,.15);color:var(--gold);border-color:var(--gold);font-weight:700;font-size:.875rem;padding:4px 10px;display:flex;align-items:center;gap:4px">
                      <span>🗺️ الاتجاهات والموقع (خرائط Google) ↗</span>
                    </a>` : '<span style="font-size:.875rem;color:var(--mut)">الإحداثيات غير مسجلة</span>'}
                    ${canEdit() ? `<button type="button" class="x" data-edit-cem="${esc(cem.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
                  </div>
                </div>

                <div style="font-size:.875rem;color:var(--txt);line-height:1.5">
                  ${esc(cem.description)}
                </div>

                <div style="font-size:.875rem;color:var(--mut);display:flex;align-items:center;gap:12px;background:rgba(0,0,0,.3);padding:6px 10px;border-radius:6px">
                  ${(cem.lat != null && cem.lng != null) ? `<span>🌐 الإحداثيات: <b>${(+cem.lat).toFixed(4)}° N, ${(+cem.lng).toFixed(4)}° E</b></span>` : '<span>🌐 الإحداثيات: غير مسجلة</span>'}
                  ${cem.isHistorical ? '<span style="color:var(--gold)">🏛️ مقبرة تاريخية قديمة</span>' : ''}
                </div>

                ${relatedDeceased.length ? `
                  <div style="border-top:1px dashed var(--line);padding-top:6px;margin-top:2px">
                    <div style="font-size:.875rem;color:var(--mut);margin-bottom:4px">من المتوفين المسجلة مدينتهم هنا (رحمهم الله) — لا يعني الدفن في هذه المقبرة:</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px">
                      ${relatedDeceased.map(m => `
                        <button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700;background:rgba(245,158,11,.08);padding:2px 8px;border-radius:4px" data-m04="profile" data-m04-id="${esc(m.id)}">
                          🤲 ${esc(m.full_name)}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('') : `
            <div style="text-align:center;padding:36px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">🌿</div>
              <div>لا توجد مقابر مسجلة بعد — يضيف المالك أو المحرر المواقع الحقيقية من زر «إضافة موقع مقبرة».</div>
            </div>`}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px">
          <span style="font-size:.875rem;color:var(--mut)">
            * يُعرض فقط الموقع الجغرافي للمقبرة للتسهيل على الراغبين بالزيارة الشرعية والدعاء للأموات.
          </span>
        </div>
      </div>
    `;

    showInfo(html);

    // Filter bindings
    const bAll = $('#cem-filter-all');
    if (bAll) bAll.onclick = () => { selectedCity = 'all'; renderModal(); };

    document.querySelectorAll('[data-cem-city]').forEach(btn => {
      btn.onclick = () => {
        selectedCity = btn.dataset.cemCity;
        renderModal();
      };
    });

    const sInp = $('#cem-search-inp');
    if (sInp) {
      sInp.oninput = (e) => {
        searchQuery = e.target.value;
        const caret = e.target.selectionStart;
        renderModal();
        const inp2 = $('#cem-search-inp');
        if (inp2) { inp2.focus(); try { inp2.setSelectionRange(caret, caret); } catch (e) { console.warn('[almatarid]', e);} }
      };
    }

    document.querySelectorAll('[data-edit-cem]').forEach(btn => btn.onclick = () => {
      const cem = allCemeteries.find(x => x.id === btn.dataset.editCem); if (!cem) return;
      openForm('✏️ تعديل موقع المقبرة', cemFields(cem), async d => {
        const v = cemValues(d); famEdit('almatarid_cemeteries', cem.id, x => famPatch(x, cem, v), allCemeteries);
        toast('✅ تم تعديل المقبرة'); renderModal();
      }, 'حفظ', delOf(`المقبرة «${cem.name}»`, 'almatarid_cemeteries', cem.id, allCemeteries, renderModal));
    });
    // Add cemetery binding
    const addBtn = $('#btn-add-cemetery');
    if (addBtn) {
      addBtn.onclick = () => openForm('➕ إضافة مقبرة أو مدفن', cemFields({}), async d => {
        famAdd('almatarid_cemeteries', { id: 'cem_user_' + Date.now(), ...cemValues(d), region: 'المملكة العربية السعودية', isHistorical: false }, allCemeteries);
        toast('✅ تمت إضافة المقبرة بنجاح!');
        renderModal();
      });
    }
  }

  renderModal();
}

/* ---------- 86) مشاركة الشجرة وبطاقة العضو برمز QR مع كود (فرع تجربة) ---------- */
/* مولّد QR قياسي (ISO/IEC 18004: نمط البايت، الإصدارات 1–10، تصحيح M ويُرفع إلى Q/H إن اتسع الإصدار نفسه).
   fix26: المولّد السابق كان بلا تصحيح أخطاء ولا معلومات صيغة، فلا يقرؤه أي قارئ. */
const CompactQR = (() => {
  const LV = [ /* بتات المستوى، كلمات التصحيح لكل كتلة، عدد الكتل — للإصدارات 1–10 */
    [2, [17, 28, 22, 16, 22, 28, 26, 26, 24, 28], [1, 1, 2, 4, 4, 4, 5, 6, 8, 8]],
    [3, [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], [1, 1, 2, 2, 4, 4, 6, 6, 8, 8]],
    [0, [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], [1, 1, 1, 2, 2, 4, 4, 4, 5, 5]]];
  const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n >> 3; };
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function rs(data, deg) {
    const g = Array(deg).fill(0); g[deg - 1] = 1;
    for (let i = 0, root = 1; i < deg; i++, root = mul(root, 2)) for (let j = 0; j < deg; j++) { g[j] = mul(g[j], root); if (j + 1 < deg) g[j] ^= g[j + 1]; }
    const out = Array(deg).fill(0);
    for (const b of data) { const f = b ^ out.shift(); out.push(0); g.forEach((c, i) => { out[i] ^= mul(c, f); }); }
    return out;
  }
  const bch = (v, poly, n) => { let r = v; for (let i = 0; i < n; i++) r = (r << 1) ^ ((r >>> (n - 1)) * poly); return (v << n) | r; };
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  function penalty(g, n) {
    let p = 0, dark = 0; const lines = [...g, ...g.map((_, x) => g.map(r => r[x]))];
    for (const l of lines) { const s = l.join(''); for (const m of s.match(/0{5,}|1{5,}/g) || []) p += m.length - 2; for (let i = 0; i + 11 <= n; i++) { const w = s.substr(i, 11); if (w === '10111010000' || w === '00001011101') p += 40; } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += g[y][x]; if (x && y && g[y][x] === g[y - 1][x] && g[y][x] === g[y][x - 1] && g[y][x] === g[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  function createMatrix(text, min = 1) {
    const bytes = [...new TextEncoder().encode(text)], cap = (v, l) => raw(v) - l[1][v - 1] * l[2][v - 1] - (v < 10 ? 2 : 3);
    let ver = min; while (ver <= 10 && cap(ver, LV[2]) < bytes.length) ver++;
    if (ver > 10) throw new Error('الرابط أطول من سعة رمز QR');
    const lv = LV.find(l => cap(ver, l) >= bytes.length), ec = lv[1][ver - 1], blocks = lv[2][ver - 1], total = raw(ver), dataLen = total - ec * blocks;
    let bits = '0100' + bytes.length.toString(2).padStart(ver < 10 ? 8 : 16, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('');
    bits += '0'.repeat(Math.min(4, dataLen * 8 - bits.length)); bits += '0'.repeat((8 - bits.length % 8) % 8);
    const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let pad = 0xec; data.length < dataLen; pad ^= 0xec ^ 0x11) data.push(pad);
    const short = blocks - total % blocks, len = Math.floor(total / blocks) - ec, parts = [];
    for (let i = 0, k = 0; i < blocks; i++) { const d = data.slice(k, k += len + (i < short ? 0 : 1)); parts.push([d, rs(d, ec)]); }
    const words = [];
    for (let i = 0; i <= len; i++) parts.forEach(([d]) => { if (i < d.length) words.push(d[i]); });
    for (let i = 0; i < ec; i++) parts.forEach(([, e]) => words.push(e[i]));
    const size = ver * 4 + 17, grid = Array.from({ length: size }, () => Array(size).fill(0)), fixed = grid.map(() => Array(size).fill(false));
    const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = d ? 1 : 0; fixed[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
    if (ver > 1) {
      const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, pos = [6]; for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
      pos.forEach((x, i) => pos.forEach((y, j) => { if ((!i && !j) || (!i && j === n - 1) || (i === n - 1 && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    if (ver > 6) { const b = bch(ver, 0x1f25, 12); for (let i = 0; i < 18; i++) { const d = (b >>> i) & 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); } }
    const format = m => {
      const b = bch(lv[0] << 3 | m, 0x537, 10) ^ 0x5412, at = i => (b >>> i) & 1;
      for (let i = 0; i < 6; i++) set(8, i, at(i)); set(8, 7, at(6)); set(8, 8, at(7)); set(7, 8, at(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, at(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, at(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, at(i)); set(8, size - 8, 1);
    };
    format(0);
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1) & 2 ? v : size - 1 - v; if (!fixed[y][x] && k < words.length * 8) { grid[y][x] = (words[k >>> 3] >>> (7 - (k & 7))) & 1; k++; } } }
    const flip = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASK[m](x, y) === 0) grid[y][x] ^= 1; };
    let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { flip(m); format(m); const p = penalty(grid, size); if (p < low) { low = p; best = m; } flip(m); }
    flip(best); format(best);
    return { size, grid };
  }

  function drawToCanvas(canvas, text, options = {}) {
    const { size, grid } = createMatrix(text, options.emblem !== false ? 3 : 1);
    const scale = options.scale || 8;
    const margin = options.margin || 4;
    const totalDim = (size + margin * 2) * scale;
    canvas.width = totalDim;
    canvas.height = totalDim;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = options.bg || '#ffffff';
    ctx.fillRect(0, 0, totalDim, totalDim);

    ctx.fillStyle = options.fg || '#0f172a';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y][x]) {
          const px = (x + margin) * scale;
          const py = (y + margin) * scale;
          ctx.fillRect(px, py, scale, scale);
        }
      }
    }

    if (options.emblem !== false) {
      const emblemSize = scale * 6; /* fix26: شريط بعرض الاسم لا مربّع — ما يغطيه أقل كثيراً مما يستعيده تصحيح الأخطاء */
      const ew = scale * 8, eh = scale * 3, ex = (totalDim - ew) / 2, ey = (totalDim - eh) / 2;
      ctx.fillStyle = options.bg || '#ffffff';
      ctx.fillRect(ex, ey, ew, eh);
      ctx.strokeStyle = options.fg || '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(ex + 1, ey + 1, ew - 2, eh - 2);

      ctx.fillStyle = options.fg || '#b45309';
      ctx.font = `bold ${Math.round(emblemSize * 0.34)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('آل مطارد', totalDim / 2, totalDim / 2);
    }
  }

  return { createMatrix, drawToCanvas };
})();
function openQrShareModal(targetMemberId = null) {
  let activeMid = targetMemberId || '';
  let activeBranch = '';
  let activeTheme = 'gold';

  function getShareUrl() {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    if (activeMid) {
      params.set('p', activeMid);
    } else if (activeBranch) {
      params.set('b', activeBranch);
    }
    /* الجولة 11 (ن-4): لا يُضمَّن كود الدخول في الرابط/QR أبداً — المعامل
       ?code= ميت (لا يقرأه الإقلاع) ويُسرّب الرمز في لقطات الشاشة؛
       يُشارك الكود بشكل منفصل برسالة خاصة. */
    const query = params.toString();
    return query ? `${base}?${query}` : base;
  }

  function getThemeColors() {
    if (activeTheme === 'gold') {
      return { fg: '#92400e', bg: '#fffbeb' };
    } else if (activeTheme === 'emerald') {
      return { fg: '#065f46', bg: '#ecfdf5' };
    } else {
      return { fg: '#0f172a', bg: '#ffffff' };
    }
  }

  function renderModal() {
    const curM = activeMid ? S.byId.get(activeMid) : null;
    const shareUrl = getShareUrl();
    const colors = getThemeColors();

    const html = `
      <div class="qr-share-wrap" style="max-width:720px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📱</span> مشاركة الشجرة أو بطاقة العضو برمز QR
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          توليد بطاقة رمز استجابة سريعة (QR Code) عالية الدقة لمشاركتها في الواتساب أو طباعتها في مجالس واجتماعات العائلة. كود الدخول لا يُضمَّن في الرابط أو الصورة — شاركه بشكل منفصل برسالة خاصة.
        </p>

        <div class="cols-stack" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          <!-- Controls Column -->
          <div style="display:flex;flex-direction:column;gap:10px">
            <div>
              <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">وجهة الرمز (الهدف):</label>
              <select id="qr-target-select" class="fstats-btn" style="width:100%;background:#0f172a;color:var(--txt);border:1px solid var(--line);padding:6px 10px;font-size:.875rem">
                <option value="" ${!activeMid ? 'selected' : ''}>🌐 شجرة العائلة بالكامل (الرئيسية)</option>
                ${S.members.map(m => `
                  <option value="${esc(m.id)}" ${m.id === activeMid ? 'selected' : ''}>
                    👤 بطاقة نسب: ${esc(m.full_name)}
                  </option>
                `).join('')}
              </select>
            </div>

            <div>
              <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">سمة وألوان الرمز:</label>
              <div style="display:flex;gap:6px">
                <button type="button" class="fstats-btn ${activeTheme === 'gold' ? 'active' : ''}" id="qr-thm-gold" style="flex:1;padding:4px 8px;font-size:.875rem">👑 ذهبي ملكي</button>
                <button type="button" class="fstats-btn ${activeTheme === 'emerald' ? 'active' : ''}" id="qr-thm-emerald" style="flex:1;padding:4px 8px;font-size:.875rem">🌿 أخضر سعودي</button>
                <button type="button" class="fstats-btn ${activeTheme === 'dark' ? 'active' : ''}" id="qr-thm-dark" style="flex:1;padding:4px 8px;font-size:.875rem">🖤 كلاسيكي</button>
              </div>
            </div>

            <div style="background:rgba(15,23,42,.5);border:1px dashed var(--line);border-radius:8px;padding:8px 10px;font-size:.875rem;color:var(--mut)">
              🔗 الرابط المضمن:
              <div style="color:var(--gold);word-break:break-all;direction:ltr;text-align:left;margin-top:2px;font-family:monospace">
                ${esc(shareUrl)}
              </div>
            </div>
          </div>

          <!-- Preview & Card Column -->
          <div style="display:flex;flex-direction:column;align-items:center;justify-content:center">
            <div class="qr-card-preview" id="qr-card-container">
              <div style="color:var(--gold);font-weight:700;font-size:.95rem">
                ${curM ? 'بطاقة نسب رقمية' : 'شجرة أسرة آل مطارد'}
              </div>
              ${curM ? `<div style="font-size:.875rem;color:#e2e8f0;margin-top:-6px">${esc(curM.full_name)}</div>` : ''}

              <div class="qr-canvas-box">
                <canvas id="qr-share-canvas" style="display:block;width:180px;height:180px"></canvas>
              </div>

              <div style="font-size:.875rem;color:var(--mut)">امسح بالكاميرا لفتح الموقع، ثم أدخل رمزك</div>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" id="btn-qr-download" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              💾 تحميل الرمز (PNG)
            </button>
            <button type="button" class="fstats-btn" id="btn-qr-wa" style="background:#25d366;color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📲 مشاركة عبر واتساب
            </button>
            <button type="button" class="fstats-btn" id="btn-qr-copy" style="padding:6px 14px;font-size:.875rem">
              📋 نسخ الرابط
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    // Draw QR canvas
    const canvas = $('#qr-share-canvas');
    if (canvas) {
      CompactQR.drawToCanvas(canvas, shareUrl, {
        scale: 7,
        margin: 4,
        fg: colors.fg,
        bg: colors.bg,
        emblem: true
      });
    }

    // Bind controls
    const sel = $('#qr-target-select');
    if (sel) {
      sel.onchange = () => {
        activeMid = sel.value;
        renderModal();
      };
    }

    const tGold = $('#qr-thm-gold');
    if (tGold) tGold.onclick = () => { activeTheme = 'gold'; renderModal(); };
    const tEmd = $('#qr-thm-emerald');
    if (tEmd) tEmd.onclick = () => { activeTheme = 'emerald'; renderModal(); };
    const tDrk = $('#qr-thm-dark');
    if (tDrk) tDrk.onclick = () => { activeTheme = 'dark'; renderModal(); };

    // Download action
    const dlBtn = $('#btn-qr-download');
    if (dlBtn && canvas) {
      dlBtn.onclick = () => {
        const a = document.createElement('a');
        a.download = `almatarid-qr-${activeMid || 'family'}-${Date.now()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        toast('💾 جارٍ تنزيل رمز QR...');
      };
    }

    // WhatsApp action
    const waBtn = $('#btn-qr-wa');
    if (waBtn) {
      waBtn.onclick = () => {
        const title = curM ? `بطاقة نسب: ${curM.full_name}` : 'شجرة أسرة آل مطارد التفاعلية';
        const msg = `🌿 السلام عليكم ورحمة الله وبركاته،\nأدعوكم لزيارة وتصفح ${title}:\n🔗 ${shareUrl}\nحياكم الله بين أهلكم وأقاربكم.`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
      };
    }

    // Copy action
    const copyBtn = $('#btn-qr-copy');
    if (copyBtn) {
      copyBtn.onclick = () => {
        const text = `رابط الوصول: ${shareUrl}`;
        copyText(text, '✅ تم نسخ رابط الدخول!');
      };
    }
  }

  renderModal();
}

/* ---------- 87) روابط دعوة شخصية تحمل اسم المدعو (فرع تجربة) ---------- */
function openPersonalInvitesModal() {
  const TITLES = [
    'ابن العم الكريم',
    'الأخ الفاضل',
    'العم العزيز',
    'الخال الفاضل',
    'بنت العم الكريمة',
    'الأخت الفاضلة',
    'العمة الفاضلة',
    'الخالة العزيزة',
    'الأستاذ الفاضل',
    'الضيف الكريم'
  ];

  const EVENTS = [
    'تصفح شجرة وتاريخ عائلة آل مطارد',
    'اجتماع العائلة السنوي (عيد الفطر المبارك)',
    'اجتماع العائلة السنوي (عيد الأضحى المبارك)',
    'ملتقى أبناء الأسرة الصيفي بالسراة',
    'حفل زواج ومناسبة كريمة',
    'لقاء صلة الرحم والتواصل'
  ];

  let guestName = ''; /* fix26: كان اسماً مختلقاً يُرسل إن نُسي تغييره */
  let guestTitle = 'ابن العم الكريم';
  let eventType = EVENTS[0];
  let hostName = 'مجلس أسرة آل مطارد';
  let customNote = 'يسرنا ويسعدنا حضوركم وتشريفكم لصلة الرحم والتعرف على تاريخ وآباء وأجداد الأسرة.';

  function generateLink() {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('inv_to', guestName.trim());
    params.set('inv_title', guestTitle);
    params.set('inv_ev', eventType);
    params.set('inv_from', hostName.trim());
    if (customNote.trim()) params.set('inv_msg', customNote.trim().slice(0, 300));
    return `${base}?${params.toString()}`;
  }

  function renderModal() {
    const inviteLink = generateLink();
    const savedInvites = famList('almatarid_personal_invites');

    const html = `
      <div class="pinv-wrap" style="max-width:760px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>💌</span> روابط دعوة شخصية تحمل اسم المدعو
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          أنشئ دعوة شخصية فريدة لكل قريب تحمل اسمه ولقبه التقديري ورسالة ترحيب خاصة تظهر له فور فتح الرابط، لتصل به إلى الشجرة بكل حفاوة وتقدير.
        </p>

        <div class="cols-stack" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          <!-- Inputs Form -->
          <div style="display:flex;flex-direction:column;gap:10px">
            <div>
              <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">اسم المدعو (الضيف / القريب):</label>
              <input type="text" id="pinv-name-inp" value="${esc(guestName)}" placeholder="مثال: فلان بن فلان المطارد" style="width:100%;box-sizing:border-box;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div>
                <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">اللقب / صفة القرابة:</label>
                <select id="pinv-title-sel" class="fstats-btn" style="width:100%;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font-size:.875rem">
                  ${TITLES.map(t => `<option value="${esc(t)}" ${t === guestTitle ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                </select>
              </div>

              <div>
                <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">المُرسل (الداعي):</label>
                <input type="text" id="pinv-host-inp" value="${esc(hostName)}" placeholder="مجلس الأسرة / ابنكم..." style="width:100%;box-sizing:border-box;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font-size:.875rem">
              </div>
            </div>

            <div>
              <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">المناسبة أو الغرض:</label>
              <select id="pinv-ev-sel" class="fstats-btn" style="width:100%;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font-size:.875rem">
                ${EVENTS.map(ev => `<option value="${esc(ev)}" ${ev === eventType ? 'selected' : ''}>${esc(ev)}</option>`).join('')}
              </select>
            </div>

            <div>
              <label style="font-size:.875rem;color:var(--gold);display:block;margin-bottom:4px">رسالة الدعوة والترحيب المخصصة:</label>
              <textarea id="pinv-note-inp" rows="3" maxlength="300" style="width:100%;box-sizing:border-box;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem;line-height:1.5;resize:none">${esc(customNote)}</textarea>
            </div>
          </div>

          <!-- Preview Card -->
          <div style="display:flex;flex-direction:column;justify-content:center">
            <div class="pinv-card">
              <div style="font-size:.875rem;color:var(--gold);font-weight:700">بِسْمِ اللَّـهِ الرَّحْمَـٰنِ الرَّحِيمِ</div>
              <div class="pinv-badge" style="align-self:center">دعوة كريمة وخاصة</div>
              <div class="pinv-guest-title" id="pinv-p-to">إلى: ${esc(guestTitle)} / ${esc(guestName || 'المدعو')}</div>
              <div style="font-size:.875rem;color:var(--txt);line-height:1.6" id="pinv-p-note">${esc(customNote)}</div>
              <div style="font-size:.875rem;color:var(--gold);margin-top:4px">
                المناسبة: <b id="pinv-p-ev">${esc(eventType)}</b>
              </div>
              <div style="font-size:.875rem;color:var(--mut);border-top:1px dashed var(--line);padding-top:6px;margin-top:6px">
                الداعي: <b id="pinv-p-host">${esc(hostName)}</b>
              </div>
            </div>
          </div>
        </div>

        <!-- Share & Actions -->
        <div style="background:rgba(15,23,42,.7);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:8px">
          <div style="font-size:.875rem;color:var(--gold);margin-bottom:4px;font-weight:700">🔗 رابط الدعوة الشخصي المولد:</div>
          <div style="color:var(--txt);word-break:break-all;direction:ltr;text-align:left;font-family:monospace;font-size:.875rem;background:#06101e;padding:6px 10px;border-radius:6px" id="pinv-p-link">${esc(inviteLink)}</div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" id="btn-pinv-wa" style="background:#25d366;color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📲 إرسال الدعوة عبر واتساب
            </button>
            <button type="button" class="fstats-btn" id="btn-pinv-copy" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📋 نسخ رابط الدعوة
            </button>
            <button type="button" class="fstats-btn" id="btn-pinv-save" style="padding:6px 14px;font-size:.875rem">
              💾 حفظ في سجل الدعوات
            </button>
          </div>
        </div>
        ${savedInvites.length ? `<div style="border:1px solid var(--line);border-radius:8px;padding:8px 12px">
          <b style="font-size:.875rem;color:var(--gold)">🗂️ سجل الدعوات المحفوظة (${savedInvites.length}):</b>
          <div style="max-height:170px;overflow-y:auto;margin-top:4px">${savedInvites.map(v => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px dashed var(--line);padding:5px 0;font-size:.875rem">
              <span style="min-width:0;overflow-wrap:anywhere">${esc(v.guestTitle)} / <b>${esc(v.guestName)}</b> · ${esc(v.eventType)} · <span style="color:var(--mut)">${esc(v.date)}</span></span>
              ${canEdit() ? `<button type="button" class="x" data-edit-inv="${esc(v.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700;flex:none">✏️ تعديل</button>` : ''}
            </div>`).join('')}</div>
        </div>` : ''}
      </div>
    `;

    showInfo(html);

    // Live inputs
    const nInp = $('#pinv-name-inp');
    /* fix26: المعاينة تتحدث في مكانها — كانت النافذة تُعاد كلها مع كل حرف فيضيع المؤشر ولا يُكتب إلا حرف واحد */
    const live = () => { const put = (id, v) => { const el = $('#pinv-p-' + id); if (el) el.textContent = v; }; put('to', `إلى: ${guestTitle} / ${guestName || 'المدعو'}`); put('note', customNote); put('ev', eventType); put('host', hostName); put('link', generateLink()); };
    const named = () => { if (guestName.trim()) return true; toast('اكتب اسم المدعو أولاً'); if (nInp) nInp.focus(); return false; };
    if (nInp) nInp.oninput = (e) => { guestName = e.target.value; live(); };
    const tSel = $('#pinv-title-sel');
    if (tSel) tSel.onchange = (e) => { guestTitle = e.target.value; live(); };
    const evSel = $('#pinv-ev-sel');
    if (evSel) evSel.onchange = (e) => { eventType = e.target.value; live(); };
    const hInp = $('#pinv-host-inp');
    if (hInp) hInp.oninput = (e) => { hostName = e.target.value; live(); };
    const noteInp = $('#pinv-note-inp');
    if (noteInp) noteInp.oninput = (e) => { customNote = e.target.value; live(); };

    // WhatsApp action
    const waBtn = $('#btn-pinv-wa');
    if (waBtn) {
      waBtn.onclick = () => {
        if (!named()) return;
        const link = generateLink();
        const msg = `🌿 السلام عليكم ورحمة الله وبركاته،\nإلى: ${guestTitle} / ${guestName} حفظكم الله،\n\n${customNote}\n\n📍 المناسبة: ${eventType}\n🔗 رابط دعوتكم الشخصي المباشر:\n${link}\n\nمع فائق التقدير والمحبة،\n${hostName}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
      };
    }

    // Copy action
    const copyBtn = $('#btn-pinv-copy');
    if (copyBtn) {
      copyBtn.onclick = () => {
        if (named()) copyText(generateLink(), `✅ تم نسخ رابط الدعوة الشخصي لـ «${guestName}»!`);
      };
    }

    // Save action
    const saveBtn = $('#btn-pinv-save');
    if (saveBtn) {
      saveBtn.onclick = () => {
        if (!named()) return;
        if (!famDo(() => famAdd('almatarid_personal_invites', { id: 'inv_' + Date.now(), guestName: guestName.trim(), guestTitle, eventType, date: dayHj(new Date()) }))) return;
        toast('✅ تم حفظ الدعوة في السجل بنجاح!'); renderModal();
      };
    }
    document.querySelectorAll('[data-edit-inv]').forEach(btn => { btn.onclick = () => {
      const v = savedInvites.find(x => String(x.id) === btn.dataset.editInv); if (!v) return;
      const pick = (list, x) => [...new Set([x || '', ...list])].map(t => [t, t]);
      openForm('✏️ تعديل دعوة محفوظة', [
        { k: 'guestName', label: 'اسم المدعو', req: true, val: v.guestName },
        { k: 'guestTitle', label: 'اللقب / صفة القرابة', type: 'select', opts: pick(TITLES, v.guestTitle), val: v.guestTitle },
        { k: 'eventType', label: 'المناسبة أو الغرض', type: 'select', opts: pick(EVENTS, v.eventType), val: v.eventType }], async d => {
        famEdit('almatarid_personal_invites', v.id, x => famPatch(x, v, { guestName: d.guestName.trim(), guestTitle: d.guestTitle, eventType: d.eventType }));
        toast('✅ تم تعديل الدعوة'); renderModal();
      }, 'حفظ', delOf(`دعوة «${v.guestName}»`, 'almatarid_personal_invites', v.id, null, renderModal));
    }; });
  }

  renderModal();
}

/* ---------- 88) لوحة أخبار العائلة ومنشورات الأقارب (فرع تجربة) ---------- */
function openFamilyNewsModal(filterCat = 'all') {
  /* بلا منشورات افتراضية مختلقة — الأخبار الحقيقية ينشرها أفراد العائلة فقط */

  const POSTS = 'almatarid_family_posts', allPosts = famList(POSTS);
  const POST_CATS = { grad: '🎓 إنجازات وتخرج', baby: '👶 مواليد', wedding: '💍 أفراح وزواجات', meet: '🤝 اجتماعات' }, COND = 'condolence', COND_LABEL = '🕊️ تعزية';
  /* fix27 (طلب المالك): الأخبار والتهاني قسم، والتعازي قسم — التصنيف وحده يحدد القسم، والقسم يحدد أزرار التفاعل والنصوص، فلا تظهر تعزية تحت «تهنئة وتبريك» */
  const SECS = {
    news: { tab: '🎉 الأخبار والتهاني', intro: 'المساحة الاجتماعية المشتركة لأفراد أسرة آل مطارد لمشاركة الأخبار السارّة، وتبريكات التخرج والمواليد والأفراح، وتغطيات الاجتماعات العائلية مع تفاعل مباشر من الأقارب.',
      add: '✍️ إضافة خبر أو منشور جديد', edit: '✏️ تعديل الخبر', posted: '✅ تم نشر الخبر على لوحة أخبار العائلة بنجاح!', edited: '✅ تم تعديل الخبر', empty: ['📰', 'لا توجد أخبار منشورة بعد — انشر أول خبر عائلي من زر «إضافة خبر أو منشور جديد».'],
      react: [['congrats', '❤️ تهنئة وتبريك'], ['proud', '👏 فخر واعتزاز'], ['dua', '🤲 دعاء بالبركة']], reacted: '❤️ تم تسجيل تفاعلك ومباركتك!',
      comments: 'تبريكات وتهاني الأقارب', ph: 'اكتب تهنئتك أو مباركتك...', aria: 'تهنئة على: ', ask: 'اكتب اسمك ليظهر مع التهنئة:', sent: '✅ تم نشر تهنئتك ومباركتك بنجاح!', wa: ['📰', 'منشور عبر لوحة أخبار عائلة آل مطارد'] },
    cond: { tab: '🕊️ التعازي', intro: 'إعلان الوفاة والدعاء للفقيد ومواساة ذويه — قسم مستقل بلا تهانٍ ولا تفاعلات فرح.',
      add: '🕊️ إضافة تعزية', edit: '✏️ تعديل التعزية', posted: '🕊️ نُشرت التعزية — رحم الله الفقيد وغفر له', edited: '✅ تم تعديل التعزية', empty: ['🕊️', 'لا توجد تعازٍ منشورة.'],
      react: [['dua', '🤲 دعاء بالرحمة والمغفرة'], ['condole', '🕊️ عظّم الله أجركم']], reacted: '🤲 سُجّلت مواساتك — تقبّل الله دعاءك',
      comments: 'تعازي الأقارب ودعاؤهم', ph: 'اكتب تعزيتك أو دعاءك للفقيد...', aria: 'تعزية في: ', ask: 'اكتب اسمك ليظهر مع التعزية:', sent: '✅ نُشرت تعزيتك', wa: ['🕊️', 'قسم التعازي في موقع عائلة آل مطارد'] }
  };
  const secOf = p => SECS[p.category === COND ? 'cond' : 'news'];
  /* fix26: نموذج واحد للإضافة والتعديل — كانت الإضافة خمسة أسئلة متتالية «إلغاء» أيٍّ منها ينشر الخبر، والتصنيف يُكتب بالإنجليزية */
  const postFields = (p, cond = p.category === COND) => [
    { k: 'title', label: cond ? 'اسم الفقيد أو عنوان التعزية' : 'عنوان الخبر أو المناسبة (مثال: تخرج فلان)', req: true, val: p.title || '' },
    { k: 'author', label: 'اسم الكاتب أو صاحب المنشور', val: p.author || '' },
    { k: 'body', label: cond ? 'نص التعزية، ومكان الصلاة والعزاء إن وُجد' : 'تفاصيل الخبر أو التهنئة', type: 'area', val: p.body || '' },
    /* الإضافة من قسم التعازي بلا سؤال عن التصنيف؛ والتعديل (للمالك والمحرر) ينقل ما نُشر في غير قسمه */
    ...(cond && !p.id ? [] : [{ k: 'category', label: p.id ? 'التصنيف (يحدد القسم)' : 'التصنيف', type: 'select', opts: [...Object.entries(POST_CATS), ...(p.id ? [[COND, COND_LABEL + ' — قسم التعازي']] : []), ...(p.category && p.category !== COND && !POST_CATS[p.category] ? [[p.category, p.categoryLabel || p.category]] : [])], val: p.category || 'meet' }]),
    { k: 'imageUrl', label: cond ? 'رابط صورة (اختياري)' : 'رابط صورة للخبر (اختياري)', val: p.imageUrl || '' }];
  const postValues = (d, p) => { const category = d.category || COND; return { title: d.title.trim(), author: d.author.trim() || 'أحد أفراد الأسرة', body: d.body.trim(), category, categoryLabel: category === COND ? COND_LABEL : POST_CATS[category] || (p && p.categoryLabel) || '📢 إعلانات عامة', imageUrl: d.imageUrl.trim() }; };
  /* «الآن» كانت تُحفظ نصاً فيبقى الخبر «الآن» إلى الأبد — تاريخ ما نُشر قبلها من معرّفه */
  const postComments = p => (Array.isArray(p.comments) ? p.comments : []).filter(c => c && typeof c === 'object');
  const postWhen = p => { const t = p.dateText === 'الآن' && /^post_user_(\d{13})/.exec(p.id || ''); return t ? dayHj(+t[1]) : p.dateText; };

  let activeCat = filterCat === COND ? 'all' : filterCat, sec = filterCat === COND ? 'cond' : 'news';

  function renderNewsModal() {
    const G = SECS[sec], mine = allPosts.filter(p => secOf(p) === G), filtered = mine.filter(p => sec === 'cond' || activeCat === 'all' || p.category === activeCat);

    const html = `
      <div class="fnews-wrap" style="max-width:760px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📰</span> لوحة أخبار العائلة ومنشورات الأقارب
          </h2>
        </div>

        <div class="transcribe-tabs fnews-secs">
          ${Object.entries(SECS).map(([k, x]) => `<button type="button" class="transcribe-tab-btn ${k === sec ? 'active' : ''}" data-news-sec="${k}" aria-pressed="${k === sec}">${x.tab} (${allPosts.filter(p => secOf(p) === x).length})</button>`).join('')}
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">${G.intro}</p>

        <!-- Category Filter & Add Button -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
          <div style="display:flex;gap:6px;flex-wrap:wrap"${sec === 'cond' ? ' hidden' : ''}>
            <button type="button" class="fstats-btn ${activeCat === 'all' ? 'active' : ''}" id="cat-all" style="padding:4px 10px;font-size:.875rem">الكل</button>
            <button type="button" class="fstats-btn ${activeCat === 'grad' ? 'active' : ''}" id="cat-grad" style="padding:4px 10px;font-size:.875rem">🎓 إنجازات وتخرج</button>
            <button type="button" class="fstats-btn ${activeCat === 'baby' ? 'active' : ''}" id="cat-baby" style="padding:4px 10px;font-size:.875rem">👶 مواليد</button>
            <button type="button" class="fstats-btn ${activeCat === 'wedding' ? 'active' : ''}" id="cat-wedding" style="padding:4px 10px;font-size:.875rem">💍 أفراح وزواجات</button>
            <button type="button" class="fstats-btn ${activeCat === 'meet' ? 'active' : ''}" id="cat-meet" style="padding:4px 10px;font-size:.875rem">🤝 اجتماعات</button>
          </div>

          <button type="button" class="fstats-btn" id="btn-add-fnews" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
            ${G.add}
          </button>
        </div>

        <!-- Posts Feed -->
        <div style="display:flex;flex-direction:column;gap:14px;max-height:500px;overflow-y:auto;padding-left:4px">
          ${filtered.length ? filtered.map(post => `
            <div class="fnews-post" data-post-id="${esc(post.id)}">
              <div class="fnews-post-header">
                <div style="display:flex;align-items:center;gap:10px">
                  <div class="fnews-author-avatar">${esc(String(post.author || '؟').charAt(0))}</div>
                  <div>
                    <b style="color:var(--txt);font-size:.88rem">${esc(post.author)}</b>
                    <div style="font-size:.875rem;color:var(--mut)">${esc(post.authorBranch || 'الأسرة')} · 🕒 ${esc(postWhen(post))}</div>
                  </div>
                </div>

                <span class="fnews-tag" style="${sec === 'cond' ? 'background:rgba(148,163,184,.15);color:#cbd5e1;border:1px solid #94a3b8' : 'background:rgba(245,158,11,.15);color:var(--gold);border:1px solid var(--gold)'}">
                  ${esc(post.categoryLabel)}
                </span>
                ${canEdit() ? `<button type="button" class="x" data-edit-post="${esc(post.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
                ${isStaff() ? `<button type="button" class="x" data-del-post="${esc(post.id)}" style="font-size:.875rem;color:#fca5a5">🗑️ حذف</button>` : ''}
              </div>

              <div>
                <h3 style="margin:0 0 6px 0;color:var(--gold);font-size:.96rem">${esc(post.title)}</h3>
                <p style="margin:0;font-size:.875rem;color:var(--txt);line-height:1.65;white-space:pre-line">${esc(post.body)}</p>
              </div>

              ${post.imageUrl ? `
                <div style="border-radius:8px;overflow:hidden;border:1px solid var(--line);max-height:260px;background:#000">
                  <img src="${esc(post.imageUrl)}" style="width:100%;height:auto;max-height:260px;object-fit:cover;display:block" loading="lazy">
                </div>
              ` : ''}

              <!-- Reactions Toolbar -->
              <div class="fnews-reactions">
                ${G.react.map(([k, lab]) => `<button type="button" class="fnews-react-btn" data-react="${k}" data-pid="${esc(post.id)}">
                  ${lab} <b>${esc(post.reactions?.[k] || 0)}</b>
                </button>`).join('')}
                <button type="button" class="fnews-react-btn" data-share-wa="${esc(post.id)}" style="margin-right:auto;border-color:rgba(37,211,102,.5);color:#25d366">
                  📲 واتساب
                </button>
              </div>

              <!-- Comments Section -->
              <div style="background:rgba(0,0,0,.25);border-radius:8px;padding:8px 12px;margin-top:2px">
                <div style="font-size:.875rem;color:var(--mut);margin-bottom:6px">${G.comments} (${postComments(post).length}):</div>
                <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:6px">
                  ${postComments(post).map((c, i) => `
                    <div style="font-size:.875rem;line-height:1.4">
                      <b style="color:var(--gold)">${esc(c.name)}:</b>
                      <span style="color:var(--txt)"> ${esc(c.text)}</span>${isStaff() ? ` <button type="button" class="x" data-del-comm="${esc(post.id)}" data-ci="${i}" aria-label="حذف التعليق" style="color:#fca5a5">✕</button>` : ''}
                    </div>
                  `).join('')}
                </div>

                <div style="display:flex;gap:6px;margin-top:6px">
                  <input type="text" placeholder="${G.ph}" data-comm-inp="${esc(post.id)}" aria-label="${G.aria}${esc(post.title)}" style="flex:1;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font-size:.875rem">
                  <button type="button" class="fstats-btn" data-comm-send="${esc(post.id)}" style="font-size:.875rem;padding:4px 10px;background:var(--gold);color:#0f172a;font-weight:700">إرسال</button>
                </div>
              </div>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:36px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">${G.empty[0]}</div>
              <div>${G.empty[1]}</div>
            </div>`}
        </div>

      </div>
    `;

    showInfo(html);

    // Filter bindings
    const setCat = (cat) => { activeCat = cat; renderNewsModal(); };
    document.querySelectorAll('[data-news-sec]').forEach(b => { b.onclick = () => { sec = b.dataset.newsSec; renderNewsModal(); }; });
    $('#cat-all').onclick = () => setCat('all');
    $('#cat-grad').onclick = () => setCat('grad');
    $('#cat-baby').onclick = () => setCat('baby');
    $('#cat-wedding').onclick = () => setCat('wedding');
    $('#cat-meet').onclick = () => setCat('meet');

    // Reaction bindings
    document.querySelectorAll('[data-react]').forEach(btn => {
      btn.onclick = () => {
        const type = btn.dataset.react, seenKey = btn.dataset.pid + ':' + type;
        let mine = []; try { mine = JSON.parse(localStorage.getItem('almatarid_reacted') || '[]'); } catch (e) { console.warn('[almatarid]', e); }
        if (!Array.isArray(mine)) mine = [];
        if (mine.includes(seenKey)) return toast('سُجّل تفاعلك من قبل');
        if (!famDo(() => famEdit(POSTS, btn.dataset.pid, p => { p.reactions = { ...(p.reactions || {}), [type]: (Number((p.reactions || {})[type]) || 0) + 1 }; }, allPosts))) return;
        try { localStorage.setItem('almatarid_reacted', JSON.stringify([...mine, seenKey].slice(-500))); } catch (e) { console.warn('[almatarid]', e); }
        toast(G.reacted);
        renderNewsModal();
      };
    });

    // Comment sending
    document.querySelectorAll('[data-comm-send]').forEach(btn => {
      btn.onclick = async () => {
        const pid = btn.dataset.commSend;
        const inp = document.querySelector(`[data-comm-inp="${CSS.escape(pid)}"]`);
        if (!inp) return; if (!inp.value.trim()) { toast('اكتب التعليق أولاً'); inp.focus(); return; } /* fix26: كان الزر صامتاً */
        const text = inp.value.trim();
        /* fix85: صاحب الحساب يُنشر باسمه، وغيره يُسأل (معبّأ بمن عرّف به نفسه على هذا الجهاز) */
        let meName = ''; try { meName = S.byId.get(localStorage.getItem('almatarid_me_id'))?.full_name || ''; } catch (e) { console.warn('[almatarid]', e); }
        const name = S.role === 'user' && S.user ? S.user.name : await promptDlg(G.ask, meName || 'قريب من العائلة');
        if (name === null) return; /* fix26: «إلغاء» يُلغي — كان ينشرها باسم افتراضي */
        if (!famDo(() => famEdit(POSTS, pid, p => { p.comments = [...postComments(p), { id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim() || 'أحد أفراد العائلة', text }]; }, allPosts))) return;
        toast(G.sent);
        renderNewsModal();
      };
    });

    // WhatsApp share
    document.querySelectorAll('[data-share-wa]').forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.shareWa;
        const post = allPosts.find(p => p.id === pid);
        if (post) {
          const msg = `${G.wa[0]} *${post.title}*\n\n${post.body || ''}\n\n— ${G.wa[1]}:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });

    document.querySelectorAll('[data-del-post]').forEach(btn => btn.onclick = async () => {
      if (!await confirmDlg('حذف هذا المنشور وتعليقاته؟')) return;
      if (!famDo(() => { famListSave(POSTS, famList(POSTS).filter(x => x.id !== btn.dataset.delPost), allPosts); return true; })) return;
      toast('🗑️ حُذف المنشور'); renderNewsModal();
    });
    document.querySelectorAll('[data-del-comm]').forEach(btn => btn.onclick = async () => {
      const post = allPosts.find(x => x.id === btn.dataset.delComm), c = post && postComments(post)[+btn.dataset.ci];
      if (!c || !await confirmDlg('حذف هذا التعليق؟')) return;
      if (!famDo(() => famEdit(POSTS, post.id, x => { x.comments = postComments(x).filter(y => !(y.id === c.id && y.name === c.name && y.text === c.text)); }, allPosts))) return;
      toast('🗑️ حُذف التعليق'); renderNewsModal();
    });
    document.querySelectorAll('[data-edit-post]').forEach(btn => btn.onclick = () => {
      const post = allPosts.find(x => x.id === btn.dataset.editPost); if (!post) return;
      const seen = { ...post };
      openForm(G.edit, postFields(post), async d => {
        const v = postValues(d, post); famEdit(POSTS, seen.id, p => famPatch(p, seen, v), allPosts);
        sec = v.category === COND ? 'cond' : 'news'; if (sec === 'news' && activeCat !== 'all') activeCat = v.category; /* ما نُقل يُعرض في قسمه الجديد لا يختفي */
        toast(G.edited); renderNewsModal();
      }, 'حفظ', { msg: 'حذف هذا المنشور وتعليقاته؟', run: () => { famDel(POSTS, seen.id, allPosts); toast('🗑️ حُذف المنشور'); renderNewsModal(); } });
    });
    // Add new post
    const addBtn = $('#btn-add-fnews');
    if (addBtn) addBtn.onclick = () => openForm(G.add, postFields({}, sec === 'cond'), async d => {
      famAdd(POSTS, { id: 'post_user_' + Date.now(), ...postValues(d), authorBranch: 'عائلة آل مطارد', dateText: dayHj(new Date()), reactions: Object.fromEntries(G.react.map(([k]) => [k, 0])), comments: [] }, allPosts);
      toast(G.posted);
      renderNewsModal();
    });
  }

  renderNewsModal();
}

/* ---------- 89) تصويت العائلة على القرارات (فرع تجربة) ---------- */
let voteSrv = true; /* fix27: false = دالة التصويت على الخادم (SQL 22) غير مفعّلة */
function openFamilyVoteModal() {
  /* بلا استطلاعات افتراضية مختلقة — التصويت الحقيقي ينشئه أفراد العائلة فقط */

  /* الجولة 10 — البند 11: أمين الأسرة — يستقبل آراء «أخرى» في التصويت عبر واتساب.
     الاسم والجوال خادميان مشتركان (06_family_secretary.sql: get_family_secretary /
     secure_set_family_secretary)؛ احتياط localStorage عند غياب SQL (كالإخفاء).
     الرقم غير معيّن بعد = الخيار «أخرى» يُسجَّل محلياً فقط ويُعلَّم ذلك. */
  const readSecretaryLocal = () => { try { return JSON.parse(localStorage.getItem('almatarid_family_secretary') || 'null') || {}; } catch (e) { console.warn('[almatarid]', e); return {}; } };
  async function getFamilySecretary() {
    if (CFG.DEMO) return readSecretaryLocal();
    try { const o = await fetchSecretary(); return { name: o.name || '', phone: o.phone || '' }; }
    catch (e) { console.warn('[almatarid]', e); return readSecretaryLocal(); }
  }
  let secretary = {};

  const POLLS = 'almatarid_family_polls', readPolls = () => famList(POLLS), pollOpts = p => Array.isArray(p.options) ? p.options.filter(o => o && typeof o === 'object') : [];
  const readVotes = () => { try { return JSON.parse(localStorage.getItem('almatarid_user_votes') || '{}'); } catch (e) { console.warn('[almatarid]', e); return {}; } };
  const allPolls = readPolls();
  const userVotes = readVotes();
  /* fix14: الاستطلاع يُسحب من الخادم قبل احتساب الصوت فلا تمحو عدّاداتُ الجهاز القديمة أصواتَ غيرك؛ وصوت واحد في كل مرة */
  let voteBusy = false;
  /* fix25: كل صوت عنصر مستقل في قسم خاص بالاستطلاع (rsvp:<poll>) يدمجه الخادم ذرّياً — كان الصوت يزيد عدّاداً داخل الاستطلاع نفسه
     فيمحو صوتٌ صوتاً وصلا معاً. العدد = العدّاد القديم + الأصوات، و«was» صوت سابق لهذا الجهاز محسوب في العدّاد القديم.
     المعرّف عشوائي لكل جهاز واستطلاع: لا يكشف المصوّت. إن رفض الخادم القسم يعود التصويت للطريقة السابقة. */
  const ballotKey = pid => 'almatarid_rsvp_' + pid, ballotOk = pid => /^poll_[A-Za-z0-9_-]{1,59}$/.test(String(pid));
  const readBallots = pid => { const v = ballotOk(pid) ? familyRead(ballotKey(pid), []) : []; return Array.isArray(v) ? v.filter(b => b && b.id && b.opt) : []; };
  const voterIds = () => { try { return JSON.parse(localStorage.getItem('almatarid_vote_ids') || '{}') || {}; } catch (e) { return {}; } };
  const myChoice = pid => { const all = readBallots(pid), has = id => id && all.find(x => x.id === id), b = has(acctId(pid)) || has(voterIds()[pid]); return (b && b.opt) || userVotes[pid] || null; };
  const tally = poll => { const n = { other: Number(poll.otherVotes) || 0 }; pollOpts(poll).forEach(o => { n[o.id] = Number(o.votes) || 0; }); readBallots(poll.id).forEach(b => { if (b.opt in n) n[b.opt]++; if (b.was in n) n[b.was]--; }); Object.keys(n).forEach(k => { n[k] = Math.max(0, n[k]); }); return n; };
  const voteUp = () => !!document.querySelector('#profile[open] .fvote-wrap');
  /* fix27: SQL 22 يسجّل الصوت بخطوة واحدة على الخادم: يرفضه بعد حذف الاستطلاع أو الخيار، وللحساب الفردي صوت واحد على كل أجهزته.
     acct معرّفات أصوات الحساب الفردي من الخادم، في الذاكرة فقط. إن لم تُفعَّل الدالة (voteSrv) تبقى الطريقة السابقة كما هي */
  let acct = { code: '', ids: {} };
  const acctId = pid => acct.code && acct.code === S.code ? acct.ids[pid] : undefined;
  async function loadAcctVotes() {
    if (CFG.DEMO || S.role !== 'user' || !voteSrv || !familyServer) return false;
    const code = S.code;
    try {
      const r = await rpc('get_my_ballot_ids', { p_passcode: code, p_poll_ids: allPolls.map(p => p.id).filter(ballotOk) });
      if (!r || !r.success || S.code !== code) return false;
      acct = { code, ids: { ...r.ids, ...(acct.code === code ? acct.ids : {}) } }; return true;
    } catch (e) { if (_fnMissing(e)) voteSrv = false; else console.warn('[almatarid]', e); return false; }
  }
  /* true = سُجّل، null = على الجهاز ويُرسل لاحقاً، false = رفضه الخادم، 'no' = رفضه الخادم برسالة ظهرت */
  async function castBallot(pid, opt, extra) {
    if (!ballotOk(pid)) return false;
    const ids = voterIds(), kind = 'rsvp:' + pid, prev = readBallots(pid), id = ids[pid] || 'v_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const was = prev.find(x => x.id === id)?.was || userVotes[pid];
    ids[pid] = id; localStorage.setItem('almatarid_vote_ids', JSON.stringify(ids));
    if (voteSrv && !CFG.DEMO && S.code && familyServer) {
      const code = S.code; await familyChain;
      if (!spGet('f:family_polls')) try { /* استطلاع لم يصل الخادم بعد: يبقى صوته معه في الطابور */
        const r = await rpc('secure_cast_vote', { p_passcode: code, p_poll_id: pid, p_option_id: opt, p_ballot_id: id, p_was: was || null, p_text: (extra && extra.text) || null, p_name: (extra && extra.name) || null });
        if (!r || r.success === false) { toast('⚠️ لم يُسجل صوتك: ' + ((r && r.message) || 'حاول مرة أخرى')); return 'no'; }
        if (S.code !== code) return 'no';
        if (r.ballot_id && r.ballot_id !== id) { acct = { code, ids: { ...(acct.code === code ? acct.ids : {}), [pid]: r.ballot_id } }; if (userVotes[pid]) { delete userVotes[pid]; localStorage.setItem('almatarid_user_votes', JSON.stringify(userVotes)); } } /* الصوت القديم صار داخل صوت الحساب (was) */
        await syncLock('f:' + kind, async () => { spSet('f:' + kind, null); familyBase[kind] = famSig(r.items || []); familyWriteLocal(kind, r.items || []); });
        return true;
      } catch (e) {
        if (_fnMissing(e)) voteSrv = false;
        else if (acct.code === code) { toast('⚠️ لم يصل رد الخادم، حاول مرة أخرى: ' + e.message); return 'no'; } /* صوت الحساب لا يُصفّ باسم الجهاز كي لا يُحسب مرتين */
        else console.warn('[almatarid]', e); /* رمز مشترك: المعرّف نفسه يُرسل لاحقاً، فلا يتكرر الصوت */
      }
    }
    localStorage.setItem(ballotKey(pid), JSON.stringify([...prev.filter(x => x.id !== id), { id, opt, ...(was ? { was } : {}), ...extra }]));
    if (CFG.DEMO || !S.code || !familyServer) return true;
    await familyChain;
    if (!spGet('f:' + kind)) return true;
    if (!familyLastErr) return null;
    spSet('f:' + kind, null); familyWriteLocal(kind, prev.length ? prev : null); return false;
  }
  const freshPoll = async pid => { await familyPull('family_polls'); if (ballotOk(pid)) await familyPull('rsvp:' + pid); const f = readPolls().find(p => p.id === pid), i = allPolls.findIndex(p => p.id === pid); if (f && i >= 0) allPolls[i] = f; return f || allPolls.find(p => p.id === pid); };

  function renderVoteModal() {
    const html = `
      <div class="fvote-wrap" style="max-width:760px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🗳️</span> تصويت واستطلاعات قرارات العائلة
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          منصة شورى وتصويت تفاعلية لأفراد أسرة آل مطارد للمشاركة في القرارات العائلية، وتحديد مواعيد الاجتماعات، واختيار المبادرات والمشاريع التكافلية بنزاهة وشفافية.
        </p>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
          <div style="font-size:.875rem;color:var(--txt)">
            📊 الاستطلاعات المتاحة: <b>${allPolls.length} تصويتات</b>
          </div>

          <button type="button" class="fstats-btn" id="btn-create-poll" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
            ➕ إنشاء تصويت أو استطلاع جديد
          </button>
        </div>

        <!-- Polls List -->
        <div style="display:flex;flex-direction:column;gap:14px;max-height:500px;overflow-y:auto;padding-left:4px">
          ${allPolls.length ? allPolls.map(poll => {
            const cnt = tally(poll), otherVotes = cnt.other;
            const totalVotes = Object.values(cnt).reduce((a, x) => a + x, 0);
            const userChoice = myChoice(poll.id);
            /* fix85: المغلق يعرض النتيجة ولا يقبل صوتاً */
            const closed = poll.status === 'closed', top = Math.max(0, ...Object.values(cnt));
            const winners = [...pollOpts(poll).filter(o => top && cnt[o.id] === top).map(o => o.text), ...(top && cnt.other === top ? ['أخرى'] : [])];
            const others = isStaff() ? [...readBallots(poll.id).filter(x => x.opt === 'other' && x.text), ...(Array.isArray(poll.otherTexts) ? poll.otherTexts.filter(x => x && x.text) : [])] : [];

            return `
              <div class="fvote-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div>
                    <h3 style="margin:0 0 4px 0;color:var(--gold);font-size:.98rem">${esc(poll.title)}</h3>
                    <div style="font-size:.875rem;color:var(--mut)">🕒 ${esc(poll.endDateText)} · إجمالي الأصوات: <b>${totalVotes}</b></div>
                  </div>
                  <span class="fnews-tag" style="${closed ? 'background:rgba(148,163,184,.15);color:#cbd5e1;border:1px solid #94a3b8' : 'background:rgba(34,197,94,.15);color:#22c55e;border:1px solid #22c55e'}">
                    ${closed ? '🔒 أُغلق التصويت' : '🟢 تصويت متاح'}
                  </span>
                  ${canEdit() ? `<button type="button" class="x" data-edit-poll="${esc(poll.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
                </div>

                <p style="margin:0;font-size:.875rem;color:var(--txt);line-height:1.6">${esc(poll.description)}</p>

                <!-- Options -->
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${pollOpts(poll).map(opt => {
                    const pct = totalVotes > 0 ? Math.round((cnt[opt.id] / totalVotes) * 100) : 0;
                    const isVoted = userChoice === opt.id;

                    return `
                      <div class="fvote-option-row ${isVoted ? 'voted' : ''}"${closed ? '' : ` data-poll-id="${esc(poll.id)}" data-opt-id="${esc(opt.id)}" role="button" tabindex="0" aria-pressed="${isVoted}"`}>
                        <div class="fvote-progress-fill" style="width:${pct}%"></div>

                        <div style="position:relative;z-index:2;display:flex;align-items:center;gap:8px">
                          <span style="font-size:.9rem">${isVoted ? '✅' : '🔘'}</span>
                          <span style="font-size:.875rem;font-weight:${isVoted ? '700' : '400'};color:var(--txt)">${esc(opt.text)}</span>
                        </div>

                        <div style="position:relative;z-index:2;font-size:.875rem;font-weight:700;color:var(--gold);display:flex;align-items:center;gap:8px">
                          <span>${pct}%</span>
                          <span style="font-size:.875rem;color:var(--mut)">(${cnt[opt.id]})</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                  ${(() => { const pct = totalVotes > 0 ? Math.round(((otherVotes || 0) / totalVotes) * 100) : 0; const isVoted = userChoice === 'other'; return `
                      <div class="fvote-option-row ${isVoted ? 'voted' : ''}"${closed ? '' : ` data-opt-other="${esc(poll.id)}" role="button" tabindex="0" aria-pressed="${isVoted}"`}>
                        <div class="fvote-progress-fill" style="width:${pct}%"></div>

                        <div style="position:relative;z-index:2;display:flex;align-items:center;gap:8px">
                          <span style="font-size:.9rem">${isVoted ? '✅' : '🔘'}</span>
                          <span style="font-size:.875rem;font-weight:${isVoted ? '700' : '400'};color:var(--txt)">أخرى — اقترح رأياً آخر (يُرسل إلى أمين الأسرة على واتساب)</span>
                        </div>

                        <div style="position:relative;z-index:2;font-size:.875rem;font-weight:700;color:var(--gold);display:flex;align-items:center;gap:8px">
                          <span>${pct}%</span>
                          <span style="font-size:.875rem;color:var(--mut)">(${otherVotes || 0})</span>
                        </div>
                      </div>`; })()}
                </div>
                ${closed ? `<p style="margin:0;font-size:.875rem;color:var(--gold);font-weight:700">🏆 النتيجة: ${winners.length ? esc(winners.join('، ')) + ' (' + top + ')' : 'لا أصوات'}</p>` : ''}
                ${others.length ? `<details><summary style="cursor:pointer;font-size:.875rem;color:var(--gold)">💬 آراء «أخرى» (${others.length})</summary>${others.map(o => `<div style="font-size:.875rem;color:var(--txt);line-height:1.6">• ${esc(o.text)}${o.name ? ' — <span style="color:var(--mut)">' + esc(o.name) + '</span>' : ''}</div>`).join('')}</details>` : ''}
                ${canEdit() ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="fstats-btn" data-close-poll="${esc(poll.id)}" style="padding:3px 10px;font-size:.875rem">${closed ? '🔓 إعادة فتح التصويت' : '🔒 إغلاق التصويت'}</button>${closed ? `<button type="button" class="fstats-btn" data-announce-poll="${esc(poll.id)}" style="padding:3px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">📢 إعلان النتيجة</button>` : ''}</div>` : ''}

                <!-- Footer & Share -->
                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px;margin-top:2px">
                  <div style="font-size:.875rem;color:${userChoice ? '#22c55e' : 'var(--mut)'}">
                    ${userChoice ? '✓ تم تسجيل صوتك بنجاح في هذا الاستطلاع' : 'انقر على أحد الخيارات أعلاه للتصويت مباشرة'}
                  </div>

                  <button type="button" class="fstats-btn" data-share-poll="${esc(poll.id)}" style="padding:3px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">
                    📲 دعوة الأقارب للتصويت
                  </button>
                </div>
              </div>
            `;
          }).join('') : `
            <div style="text-align:center;padding:36px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">🗳️</div>
              <div>لا توجد استطلاعات بعد — أنشئ أول تصويت عائلي من زر «إنشاء استطلاع جديد».</div>
            </div>`}
        </div>

      </div>
    `;

    showInfo(html);

    // Voting click handlers
    document.querySelectorAll('[data-poll-id][data-opt-id]').forEach(row => {
      row.onclick = async () => {
        const pid = row.dataset.pollId;
        const oid = row.dataset.optId;
        if (readPolls().find(x => x.id === pid)?.status === 'closed') { toast('أُغلق هذا التصويت'); return renderVoteModal(); }
        if (voteBusy || (myChoice(pid) === oid && !acctId(pid))) { if (!voteBusy) toast('لقد صوّت بالفعل لهذا الخيار!'); return; } /* صاحب الحساب قد يكون غيّر صوته من جهاز آخر: يُسأل الخادم أولاً */
        voteBusy = true; let poll, done; try { poll = await freshPoll(pid); if (poll && poll.status !== 'closed' && myChoice(pid) !== oid) done = await castBallot(pid, oid); } finally { voteBusy = false; }
        if (!poll) return;
        if (poll.status === 'closed') { toast('أُغلق هذا التصويت'); return renderVoteModal(); }
        if (done !== undefined && done !== false) { if (done === true) toast('🗳️ تم تسجيل صوتك بنجاح، شكراً لمشاركتك!'); if (voteUp()) renderVoteModal(); return; }

        const prevChoice = myChoice(pid);
        if (prevChoice === oid) {
          toast('لقد صوّت بالفعل لهذا الخيار!');
          return;
        }

        // Adjust counts
        if (prevChoice) {
          const oldOpt = pollOpts(poll).find(o => o.id === prevChoice);
          if (oldOpt && oldOpt.votes > 0) oldOpt.votes--;
        }

        const newOpt = pollOpts(poll).find(o => o.id === oid);
        if (newOpt) newOpt.votes = (newOpt.votes || 0) + 1;

        userVotes[pid] = oid;
        localStorage.setItem('almatarid_user_votes', JSON.stringify(userVotes));

        // Persist poll
        const stored = readPolls();
        const idx = stored.findIndex(s => s.id === pid);
        if (idx >= 0) stored[idx] = poll; else stored.push(poll);
        localStorage.setItem('almatarid_family_polls', JSON.stringify(stored));

        toast('🗳️ تم تسجيل صوتك بنجاح، شكراً لمشاركتك!');
        renderVoteModal();
      };
    });

    // «أخرى» — رأي يُرسل لأمين الأسرة على واتساب (الجولة 10 — البند 11)
    document.querySelectorAll('[data-opt-other]').forEach(row => {
      row.onclick = async () => {
        const pid = row.dataset.optOther;
        if (myChoice(pid) === 'other' && acctId(pid)) await freshPoll(pid);
        if (myChoice(pid) === 'other') { toast('سُجّل رأيك الآخر بالفعل في هذا الاستطلاع!'); return; }
        const opinion = await promptDlg('رأيك الآخر في هذا الاستطلاع (يُرسل إلى أمين الأسرة على واتساب):');
        if (!opinion || !opinion.trim() || voteBusy) return;
        const me = S.byId.get(localStorage.getItem('almatarid_me_id') || '');
        const say = { text: opinion.trim(), name: me ? me.full_name : 'أحد أفراد الأسرة', time: new Date().toISOString() };
        voteBusy = true; let poll, done; try { poll = await freshPoll(pid); if (poll && poll.status !== 'closed' && myChoice(pid) !== 'other') done = await castBallot(pid, 'other', { text: say.text.slice(0, 500), name: say.name, time: say.time }); } finally { voteBusy = false; }
        if (!poll) return;
        if (poll.status === 'closed') { toast('أُغلق هذا التصويت'); return renderVoteModal(); }
        const prevChoice = myChoice(pid);
        if (done === undefined) { toast('سُجّل رأيك الآخر بالفعل في هذا الاستطلاع!'); return; }
        if (done === 'no') { if (voteUp()) renderVoteModal(); return; }
        if (done === false) {
          if (prevChoice) {
            const oldOpt = pollOpts(poll).find(o => o.id === prevChoice);
            if (oldOpt && oldOpt.votes > 0) oldOpt.votes--;
          }
          poll.otherVotes = (poll.otherVotes || 0) + 1;
          (poll.otherTexts = poll.otherTexts || []).push(say);
          userVotes[pid] = 'other';
          localStorage.setItem('almatarid_user_votes', JSON.stringify(userVotes));
          const stored = readPolls();
          const idx = stored.findIndex(s => s.id === pid);
          if (idx >= 0) stored[idx] = poll; else stored.push(poll);
          localStorage.setItem('almatarid_family_polls', JSON.stringify(stored));
        }
        if (secretary.phone) {
          const msg = `🗳️ *رأي آخر في استطلاع عائلي:*\n*${poll.title}*\n\n👤 من: ${me ? me.full_name : 'أحد أفراد الأسرة'}\n💬 الرأي: ${opinion.trim()}`;
          window.open(`https://api.whatsapp.com/send?phone=${secretary.phone}&text=${encodeURIComponent(msg)}`, '_blank');
          toast('🗳️ تم تسجيل رأيك، وفتح واتساب لإرساله إلى أمين الأسرة' + (secretary.name ? ' (' + secretary.name + ')' : ''));
        } else {
          toast('🗳️ تم تسجيل رأيك محلياً. لم يُضبط رقم أمين الأسرة بعد — يضبطه المالك من الإعدادات ليصل الرأي واتساب.');
        }
        renderVoteModal();
      };
    });

    // WhatsApp share
    document.querySelectorAll('[data-share-poll]').forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.sharePoll;
        const poll = allPolls.find(p => p.id === pid);
        if (poll) {
          const msg = `🗳️ *استطلاع وتصويت عائلي:*\n*${poll.title}*\n\n${poll.description || ''}\n\nشاركونا رأيكم وصوتكم عبر شجرة آل مطارد:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });

    document.querySelectorAll('[data-close-poll]').forEach(btn => btn.onclick = async () => {
      const pid = btn.dataset.closePoll, cur = readPolls().find(x => x.id === pid), closing = !!cur && cur.status !== 'closed';
      if (closing && !await confirmDlg('إغلاق التصويت؟ لا يُقبل بعده صوت.')) return;
      if (!await freshPoll(pid)) return;
      if (!famDo(() => famEdit(POLLS, pid, x => { x.status = closing ? 'closed' : 'active'; x.endDateText = closing ? 'أُغلق في ' + dayHj(new Date()) : 'مفتوح'; }, allPolls))) return;
      toast(closing ? '🔒 أُغلق التصويت' : '🔓 فُتح التصويت'); renderVoteModal();
    });
    document.querySelectorAll('[data-announce-poll]').forEach(btn => btn.onclick = () => {
      const poll = readPolls().find(x => x.id === btn.dataset.announcePoll); if (!poll) return;
      const cnt = tally(poll), lines = pollOpts(poll).map(o => `• ${o.text}: ${cnt[o.id]}`);
      if (cnt.other) lines.push(`• أخرى: ${cnt.other}`);
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`🗳️ *نتيجة التصويت:* ${poll.title}\n\n${lines.join('\n')}`)}`, '_blank');
    });
    document.querySelectorAll('[data-edit-poll]').forEach(btn => btn.onclick = () => {
      const poll = allPolls.find(x => x.id === btn.dataset.editPoll); if (!poll) return;
      const seen = JSON.parse(JSON.stringify(poll));
      openForm('✏️ تعديل الاستطلاع', [
        { k: 'title', label: 'عنوان التصويت أو القرار المطروح', req: true, val: poll.title },
        { k: 'description', label: 'شرح موجز لموضوع الاستطلاع', type: 'area', val: poll.description || '' },
        ...pollOpts(seen).map((o, i) => ({ k: 'opt' + i, label: 'الخيار ' + (i + 1), val: o.text }))], async d => {
        await freshPoll(seen.id); /* fix14: النص فقط يتغير — العدّادات من الخادم لا من نسخة فتح النافذة */
        famEdit(POLLS, seen.id, p => {
          famPatch(p, seen, { title: d.title.trim(), description: d.description.trim() });
          pollOpts(seen).forEach((o, i) => { const t = (d['opt' + i] || '').trim(), c = pollOpts(p).find(x => x.id === o.id); if (t && t !== o.text && c) c.text = t; });
        }, allPolls);
        toast('✅ تم تعديل الاستطلاع'); renderVoteModal();
      }, 'حفظ', { msg: `حذف الاستطلاع «${seen.title}» وأصواته نهائياً؟`, run: async () => { await familyPull('family_polls'); famDel(POLLS, seen.id, allPolls); toast('🗑️ حُذف'); renderVoteModal(); } });
    });
    // Create poll — fix26: نموذج بدل سلسلة أسئلة «إلغاء» أيٍّ منها ينشئ الاستطلاع بخيارات افتراضية
    const createBtn = $('#btn-create-poll');
    if (createBtn) createBtn.onclick = () => openForm('➕ إنشاء تصويت أو استطلاع جديد', [
      { k: 'title', label: 'عنوان التصويت أو القرار المطروح', req: true, val: '' },
      { k: 'description', label: 'شرح موجز لموضوع الاستطلاع', type: 'area', val: '' },
      { k: 'opt1', label: 'الخيار الأول', req: true, val: 'نعم، أوافق' },
      { k: 'opt2', label: 'الخيار الثاني', req: true, val: 'لا أوافق' },
      { k: 'opt3', label: 'الخيار الثالث (اختياري)', val: '' }], async d => {
      const at = Date.now(), options = [d.opt1, d.opt2, d.opt3].map((t, i) => ({ id: `opt_${at}_${i + 1}`, text: (t || '').trim(), votes: 0 })).filter(o => o.text);
      if (options.length < 2) throw new Error('اكتب خيارين على الأقل');
      famAdd(POLLS, { id: 'poll_user_' + at, title: d.title.trim(), description: d.description.trim(), endDateText: 'مفتوح', status: 'active', options }, allPolls);
      toast('✅ تم إنشاء الاستطلاع والتصويت العائلي بنجاح!');
      renderVoteModal();
    });
  }

  loadAcctVotes().then(ok => { if (ok && voteUp()) renderVoteModal(); });
  getFamilySecretary().then(s => { secretary = s; renderVoteModal(); });
}

/* ---------- 90) دليل مهن وأعمال أفراد العائلة (فرع تجربة) ---------- */
function openCareersDirectoryModal() {
  const CAREER_CATS = [
    { key: 'all', label: 'الكل' },
    { key: 'med', label: '🩺 الطب والصحة' },
    { key: 'eng', label: '🏗️ الهندسة والتقنية' },
    { key: 'law', label: '⚖️ القانون والعدل' },
    { key: 'edu', label: '🎓 التعليم والأكاديميا' },
    { key: 'biz', label: '💼 التجارة والأعمال' },
    { key: 'gov', label: '🏛️ القطاع العام' },
    { key: 'mil', label: '🎖️ السلك العسكري' },
    { key: 'other', label: '📌 مهن أخرى' }
  ];

  // مهن حقيقية من بيانات الشجرة فقط: الأعضاء الموسومة وظيفة (badge_is_job) — بلا أسماء أو أرقام مختلقة
  const JOB_CATS = [
    { keys: ['مهندس'], key: 'eng', label: '🏗️ الهندسة والتقنية' },
    { keys: ['طبيب', 'دكتور', 'استشاري', 'صيدل'], key: 'med', label: '🩺 الطب والصحة' },
    { keys: ['محام', 'قاض'], key: 'law', label: '⚖️ القانون والعدل' },
    { keys: ['معلم', 'مشرف تربوي', 'استاذ', 'أستاذ', 'مدرس'], key: 'edu', label: '🎓 التعليم والأكاديميا' },
    { keys: ['رجل أعمال', 'تاجر'], key: 'biz', label: '💼 التجارة والأعمال' },
    { keys: ['عقيد', 'عميد', 'لواء', 'عسكري', 'ضابط'], key: 'mil', label: '🎖️ السلك العسكري' }
  ];
  function jobCatFor(title) {
    const t = title || '';
    return JOB_CATS.find(c => c.keys.some(k => t.includes(k))) || { key: 'other', label: '📌 مهن أخرى' };
  }
  const memberCareers = S.members
    .filter(m => m.achievement_badge && m.badge_is_job)
    .map(m => {
      const cat = jobCatFor(m.achievement_badge);
      return {
        id: 'car_member_' + m.id,
        memberId: m.id,
        name: m.full_name,
        category: cat.key,
        categoryLabel: cat.label,
        title: m.achievement_badge,
        workplace: '',
        specialty: m.achievement_badge,
        city: (typeof livingHidden === 'function' && livingHidden(m)) ? '' : cityOf(m),
        phone: (typeof canEdit === 'function' && canEdit() && m.phone) ? m.phone : ''
      };
    });

  // Retrieve user registered careers
  /* fix26: مهنةٌ من الشجرة عُدّلت هنا تظهر مرة واحدة (كانت تتكرر)، والبيانات الناقصة لا تُسقط القسم */
  const CAREERS = 'almatarid_careers', allCareers = [];
  const loadCareers = () => { const own = famList(CAREERS), ids = new Set(own.map(x => x.id)); allCareers.splice(0, allCareers.length, ...own, ...memberCareers.filter(x => !ids.has(x.id))); };
  loadCareers();
  /* fix84: صاحب البطاقة (حساب فردي مربوط باسمه) يعدّلها ويحذفها، والفرد يُختار من قائمة لا بتشابه الاسم */
  const carMe = () => S.role === 'user' && S.user && S.user.member_id ? String(S.user.member_id) : '';
  const carMay = c => canEdit() || (!!carMe() && String(c.memberId || '') === carMe());
  const carOpts = () => [['', '— بدون ربط بعضو —'], ...[...S.members].filter(m => !m.name_masked).sort(byName).map(m => [m.id, cardLongName(m)])];
  const careerFields = c => [
    ...(canEdit() ? [{ k: 'memberId', label: 'صاحب البطاقة (من أفراد الشجرة)', type: 'select', opts: carOpts(), val: c.memberId || '' }] : []),
    { k: 'name', label: 'الاسم مع اللقب (مثال: د. عبدالله بن صالح المطارد)', req: true, val: c.name || '' },
    { k: 'title', label: 'المسمى المهني والوظيفة', req: true, val: c.title || '' },
    { k: 'category', label: 'التصنيف', type: 'select', opts: CAREER_CATS.filter(x => x.key !== 'all').map(x => [x.key, x.label]), val: c.category || 'other' },
    { k: 'workplace', label: 'جهة العمل (اختياري)', val: c.workplace || '' },
    { k: 'specialty', label: 'التخصص الدقيق (اختياري)', val: c.specialty || '' },
    { k: 'city', label: 'المدينة (اختياري)', val: c.city || '' },
    { k: 'phone', label: 'رقم الجوال للتواصل المهني (اختياري — يظهر لكل من يفتح الدليل)', val: c.phone || '' }];
  const careerValues = d => ({ name: d.name.trim(), title: d.title.trim(), category: d.category, categoryLabel: (CAREER_CATS.find(x => x.key === d.category) || {}).label || '📌 مهن أخرى', workplace: d.workplace.trim(), specialty: d.specialty.trim(), city: d.city.trim(), phone: d.phone.trim(), memberId: (canEdit() ? d.memberId : carMe()) || null });

  let activeCat = 'all';
  let searchQuery = '';

  function renderModal() {
    const filtered = allCareers.filter(item => {
      if (activeCat !== 'all' && item.category !== activeCat) return false;
      if (searchQuery) {
        return stripKin(normAr([item.name, item.title, item.specialty, item.workplace, item.city].map(x => x || '').join(' '))).includes(stripKin(normAr(searchQuery)));
      }
      return true;
    });

    const html = `
      <div class="career-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>💼</span> دليل مهن وأعمال أفراد العائلة
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          شبكة مهنية عائلية للتواصل وتبادل الخبرات بين أبناء وبنات أسرة آل مطارد: ابحث عن قريب بحسب تخصصه أو مهنته للاستشارة والتعاون التجاري وصلة الرحم.
        </p>

        <!-- Search Bar and Add Button -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
          <input type="text" id="career-search-inp" value="${esc(searchQuery)}" placeholder="ابحث باسم القريب، المهنة، التخصص، أو المدينة (مثال: طبيب، مهندس، الرياض)..." style="flex:1;min-width:200px;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">

          ${canEdit() || carMe() ? `<button type="button" class="fstats-btn" id="btn-add-career" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 12px;font-size:.875rem">
            ➕ إضافة مهنتي وتخصصي في الدليل
          </button>` : '<span style="font-size:.875rem;color:var(--mut)">لإضافة مهنتك ادخل بكودك الفردي، أو أرسلها للمشرف من زر الاقتراحات.</span>'}
        </div>

        <!-- Category Pills -->
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${CAREER_CATS.map(c => `
            <button type="button" class="fstats-btn ${activeCat === c.key ? 'active' : ''}" data-car-cat="${esc(c.key)}" style="padding:4px 10px;font-size:.875rem">
              ${c.label}
            </button>
          `).join('')}
        </div>

        <!-- Directory Grid -->
        <div class="career-grid" style="max-height:480px;overflow-y:auto;padding-left:4px">
          ${filtered.length ? filtered.map(item => {
            const own = /^car_member_/.test(item.id || '') && S.byId.get(item.id.slice(11));
            const matchedMember = (item.memberId && S.byId.get(item.memberId)) || own, wa = saPhone(item.phone) || String(item.phone || '').replace(/\D/g, '');
            return `
              <div class="career-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
                  <span class="career-badge">${esc(item.categoryLabel)}</span>
                  ${item.city ? `<span style="font-size:.875rem;color:var(--mut)">📍 ${esc(item.city)}</span>` : ''}
                </div>

                <div>
                  <h3 style="margin:0 0 2px 0;font-size:.9rem;color:var(--gold)">${esc(item.name)}</h3>
                  <div style="font-size:.875rem;font-weight:700;color:var(--txt)">${esc(item.title)}</div>
                </div>

                <div style="font-size:.875rem;color:var(--mut);line-height:1.4">
                  ${item.workplace ? `<div>🏢 <b>الجهة:</b> ${esc(item.workplace)}</div>` : ''}
                  ${item.specialty ? `<div>🎯 <b>التخصص:</b> ${esc(item.specialty)}</div>` : ''}
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px;margin-top:auto">
                  ${matchedMember ? `
                    <button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" data-m04="profile" data-m04-id="${esc(matchedMember.id)}">
                      👤 الملف بالشجرة
                    </button>
                  ` : `<span></span>`}

                  ${carMay(item) ? `<button type="button" class="x" data-edit-career="${esc(item.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
                  ${carMay(item) && famList(CAREERS).some(x => x.id === item.id) ? `<button type="button" class="x" data-del-career="${esc(item.id)}" style="font-size:.875rem;color:#fca5a5">🗑️ حذف</button>` : ''}
                  ${wa ? `
                    <a href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent('السلام عليكم ورحمة الله، تواصل مهني عبر دليل أسرة آل مطارد.')}" target="_blank" rel="noopener" class="fstats-btn" style="text-decoration:none;font-size:.875rem;padding:3px 8px;background:rgba(37,211,102,.15);color:#25d366;border-color:#25d366">
                      📲 واتساب
                    </a>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('') : `
            <div style="grid-column:1/-1;text-align:center;padding:40px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">💼</div>
              <div>لا توجد نتائج مطابقة لبحثك، جرّب البحث بكلمة أخرى أو أضف تخصصك أعلاه!</div>
            </div>
          `}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px">
          <span style="font-size:.875rem;color:var(--mut)">إجمالي الكفاءات المسجلة: <b>${allCareers.length} ${fardW(allCareers.length)}</b></span>
        </div>
      </div>
    `;

    showInfo(html);

    // Bind category filters
    document.querySelectorAll('[data-car-cat]').forEach(btn => {
      btn.onclick = () => {
        activeCat = btn.dataset.carCat;
        renderModal();
      };
    });

    // Bind search
    const sInp = $('#career-search-inp');
    if (sInp) {
      sInp.oninput = (e) => {
        searchQuery = e.target.value; const caret = e.target.selectionStart;
        renderModal();
        const inp2 = $('#career-search-inp'); /* fix26: كان المؤشر يضيع بعد أول حرف */
        if (inp2) { inp2.focus(); try { inp2.setSelectionRange(caret, caret); } catch (x) { console.warn('[almatarid]', x); } }
      };
    }

    // Add career
    document.querySelectorAll('[data-edit-career]').forEach(btn => btn.onclick = () => {
      const item = allCareers.find(x => x.id === btn.dataset.editCareer); if (!item) return;
      const derived = !famList(CAREERS).some(x => x.id === item.id), seen = { ...item, ...(derived ? { phone: '' } : {}) }; /* جوال العضو الخاص لا يُنشر في الدليل تلقائياً */
      openForm('✏️ تعديل بيانات الدليل المهني', careerFields(seen), async d => {
        const v = careerValues(d);
        if (famList(CAREERS).some(x => x.id === seen.id)) famEdit(CAREERS, seen.id, x => famPatch(x, seen, v)); else if (derived) famAdd(CAREERS, { ...seen, ...v }); else throw famGone();
        loadCareers(); toast('✅ تم تعديل بيانات الدليل'); renderModal();
      }, 'حفظ', derived ? null /* مصدرها وظيفة الفرد في سجله */ : { msg: 'حذف هذه البطاقة من دليل المهن؟', run: () => { famDel(CAREERS, seen.id); loadCareers(); toast('🗑️ حُذفت البطاقة'); renderModal(); } });
    });
    document.querySelectorAll('[data-del-career]').forEach(btn => btn.onclick = async () => {
      if (!await confirmDlg('حذف هذه البطاقة من دليل المهن؟')) return;
      if (!famDo(() => { famListSave(CAREERS, famList(CAREERS).filter(x => x.id !== btn.dataset.delCareer)); return true; })) return;
      loadCareers(); toast('🗑️ حُذفت البطاقة'); renderModal();
    });
    const addBtn = $('#btn-add-career'), me = carMe() ? S.byId.get(carMe()) : null;
    if (addBtn) addBtn.onclick = () => openForm('➕ إضافة مهنتي وتخصصي في الدليل', careerFields(me && !canEdit() ? { name: cardLongName(me) } : {}), async d => {
      famAdd(CAREERS, { id: 'car_user_' + Date.now(), ...careerValues(d) }); loadCareers();
      toast('✅ تمت إضافة بياناتك المهنية إلى دليل العائلة بنجاح!');
      renderModal();
    });
  }

  renderModal();
}

/* ---------- 91) رسائل موقوتة من كبار العائلة (فرع تجربة) ---------- */
/* الجولة 13 (هـ): تجزئة SHA-256 — رمز الكبسولة لا يُحفظ نصاً صريحاً ولا يُقارن نصاً (يعيد null إن غاب crypto.subtle) */
async function sha256Hex(s) {
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { console.warn('[almatarid]', e); }
  return null;
}
const isSha256Hex = v => /^[0-9a-f]{64}$/.test(String(v || ''));
function openTimeCapsuleModal(activeFilter = 'all') {
  /* بلا كبسولات افتراضية مختلقة — الرسائل والوصايا الحقيقية يكتبها كبار العائلة فقط */

  const CAPS = 'almatarid_time_capsules', allCapsules = famList(CAPS);
  const capFields = c => [
    { k: 'author', label: 'اسم الوالد / الجد / كاتب الرسالة', req: true, val: c.author || '' },
    { k: 'occasion', label: 'المناسبة المستهدفة (مثال: يوم تخرج فلان)', val: c.occasion || '' },
    { k: 'unlockConditionText', label: 'شرط وموعد فتح الرسالة (مثال: عام 1448هـ)', val: c.unlockConditionText || '' },
    { k: 'openDate', label: 'تاريخ الفتح (اختياري): تُفتح للجميع تلقائياً في هذا اليوم', type: 'date', val: c.openDate || '' },
    { k: 'body', label: 'نص الرسالة أو الوصية', type: 'area', req: true, val: c.body || '' }];
  const capValues = d => ({ author: d.author.trim(), occasion: d.occasion.trim() || 'مناسبة عائلية خاصة', unlockConditionText: d.unlockConditionText.trim() || 'عند حلول المناسبة', body: d.body.trim(), openDate: d.openDate || '' });
  const capOpen = c => c.status === 'unlocked' || (!!c.openDate && c.openDate <= isoToday());

  let currentTab = activeFilter;

  function renderModal() {
    const filtered = allCapsules.filter(c => {
      if (currentTab === 'unlocked') return capOpen(c);
      if (currentTab === 'locked') return !capOpen(c);
      return true;
    });

    const html = `
      <div class="capsule-wrap" style="max-width:760px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>⏳</span> رسائل موقوتة من كبار العائلة (كبسولة الزمن)
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          وصايا خالدة وكلمات أبوية غالية كتبها أجداد وكبار الأسرة لتُفتح وتُسلَّم في مناسبات محددة يختارها صاحبها (كالتخرج، الزواج، أو مواعيد مستقبلية) لتبقى قبساً يهتدي به الأبناء والأحفاد.
        </p>

        <p style="margin:6px 0 0;font-size:.875rem;color:#fbbf24;line-height:1.6">
          ${S.caps && S.caps.capsule ? '🔒 نص الرسالة المقفلة محفوظ في الخادم، ولا يصل إلى أجهزة العائلة قبل فتحها. يراه المالك والمحرر وصاحب صلاحية التعديل.' : '⚠️ تنبيه: قفل الرسالة تنظيمي فقط — الرسالة ورمزها محفوظان كنص صريح في هذا الجهاز، وأي من يصل إلى الجهاز يستطيع قراءتها؛ لا تضع فيها معلومات حساسة.'}
        </p>

        <!-- Filters & Action Toolbar -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="fstats-btn ${currentTab === 'all' ? 'active' : ''}" id="cap-all" style="padding:4px 10px;font-size:.875rem">الكل</button>
            <button type="button" class="fstats-btn ${currentTab === 'unlocked' ? 'active' : ''}" id="cap-unlocked" style="padding:4px 10px;font-size:.875rem">🔓 رسائل حان وقتها</button>
            <button type="button" class="fstats-btn ${currentTab === 'locked' ? 'active' : ''}" id="cap-locked" style="padding:4px 10px;font-size:.875rem">🔒 رسائل موقوتة مغلقة</button>
          </div>

          ${canEdit() ? `<button type="button" class="fstats-btn" id="btn-add-capsule" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
            ✍️ تدوين رسالة موقوتة جديدة
          </button>` : ''}
        </div>

        <!-- Messages List -->
        <div style="display:flex;flex-direction:column;gap:12px;max-height:480px;overflow-y:auto;padding-left:4px">
          ${filtered.length ? filtered.map(item => {
            const isUnlocked = capOpen(item);
            return `
              <div class="capsule-card ${isUnlocked ? 'unlocked' : 'locked'}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div style="display:flex;align-items:center;gap:10px">
                    <span style="font-size:1.6rem">${isUnlocked ? '📜' : '🔒'}</span>
                    <div>
                      <h3 style="margin:0 0 2px 0;font-size:.95rem;color:var(--gold)">${esc(item.author)}</h3>
                      <div style="font-size:.875rem;color:var(--mut)">المناسبة: <b>${esc(item.occasion)}</b> · تاريخ التدوين: ${esc(item.writtenDateText)}</div>
                    </div>
                  </div>

                  ${canEdit() ? `<button type="button" class="x" data-edit-cap="${esc(item.id)}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
                  <span class="capsule-seal" style="background:${isUnlocked ? 'rgba(34,197,94,.15)' : 'rgba(239,68,68,.15)'};color:${isUnlocked ? '#22c55e' : '#f87171'};border:1px solid ${isUnlocked ? '#22c55e' : '#f87171'}">
                    ${isUnlocked ? '🔓 مفتوحة للقراءة' : '🔒 موقوتة ومحفوظة'}
                  </span>
                </div>

                <div style="font-size:.875rem;color:var(--gold);background:rgba(0,0,0,.25);padding:4px 8px;border-radius:6px">
                  شرط الفتح: <b>${esc(item.unlockConditionText)}</b>
                </div>

                <div style="font-size:.875rem;color:var(--txt);line-height:1.7;white-space:pre-line;font-style:${isUnlocked ? 'italic' : 'normal'};background:${isUnlocked ? 'rgba(245,158,11,.04)' : 'rgba(0,0,0,.3)'};padding:10px 14px;border-radius:8px">
                  ${isUnlocked ? esc(item.body) : '🔒 هذه الرسالة مغلقة في كبسولة الزمن حتى موعد فتحها.'}
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px;margin-top:2px">
                  <span style="font-size:.875rem;color:var(--mut)">
                    ${isUnlocked ? '🤲 نسأل الله له المغفرة والرحمة والبركة في عقبه' : item.openDate ? '⏳ تُفتح تلقائياً في ' + esc(dayHj(item.openDate)) : '⏳ يفتحها من لديه رمزها عند حلول المناسبة'}
                  </span>

                  ${isUnlocked ? `
                    <button type="button" class="fstats-btn" data-share-cap="${esc(item.id)}" style="padding:3px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">
                      📲 مشاركة الوصية عبر واتساب
                    </button>
                  ` : canEdit() || S.role === 'branch' || item.hasSecret || item.secretCode ? `
                    <button type="button" class="fstats-btn" data-unlock-cap="${esc(item.id)}" style="padding:3px 10px;font-size:.875rem">
                      🔑 فتح برمز خاص
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('') : `
            <div style="text-align:center;padding:36px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">⏳</div>
              <div>لا توجد رسائل موقوتة بعد — يدوّن كبار العائلة أول رسالة من زر «تدوين رسالة موقوتة جديدة».</div>
            </div>`}
        </div>

      </div>
    `;

    showInfo(html);

    // Filter bindings
    $('#cap-all').onclick = () => { currentTab = 'all'; renderModal(); };
    $('#cap-unlocked').onclick = () => { currentTab = 'unlocked'; renderModal(); };
    $('#cap-locked').onclick = () => { currentTab = 'locked'; renderModal(); };

    // WhatsApp share
    document.querySelectorAll('[data-share-cap]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.shareCap;
        const cap = allCapsules.find(c => c.id === id);
        if (cap) {
          const msg = `⏳ *وصية ورسالة موقوتة من كبار عائلة آل مطارد:*\n*${cap.author}*\nالمناسبة: ${cap.occasion}\n\n${cap.body || ''}\n\n— محفوظة عبر كبسولة الزمن بموقع شجرة العائلة:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });

    // Secret unlock action
    document.querySelectorAll('[data-unlock-cap]').forEach(btn => {
      btn.onclick = async () => {
        const id = btn.dataset.unlockCap;
        const cap = allCapsules.find(c => c.id === id);
        if (cap) {
          const pass = await promptDlg('أدخل رمز الفتح الخاص بالكبسولة (أو رمز المالك/المحرر/الفرع):');
          if (!pass) return;
          /* fix84: النص المقفل لا يصل الجهاز؛ الخادم يفتحه بالرمز ويحد المحاولات */
          if (!canEdit() && S.caps && S.caps.capsule && !CFG.DEMO) {
            try {
              const r = await rpc('open_capsule', { p_code: S.code, p_id: id, p_secret: pass.trim() });
              if (!r || !r.success) return toast((r && r.message) || 'تعذر الفتح');
              cap.body = r.body; cap.status = 'unlocked'; toast('🔓 فُتحت الرسالة لك على هذه الشاشة'); renderModal();
            } catch (e) { console.warn('[almatarid]', e); toast(e.message); }
            return;
          }
          /* fix26: رمز الدخول يفتحها لمن له الإدارة فقط — كان رمز العائلة المشترك يفتح كل كبسولة مقفلة لأي فرد */
          const master = canEdit() || S.role === 'branch' ? (S.code || '').trim() : '', h = cap.secretCode ? await sha256Hex(pass) : null;
          /* الجولة 13 (هـ): قارن تجزئة الرمز لا نصّه — مع ترحيل الكبسولات القديمة المخزنة نصاً عند أول فتح ناجح */
          const passOk = (master && pass.trim() === master) || (cap.secretCode && (isSha256Hex(cap.secretCode) ? h === cap.secretCode : pass === cap.secretCode));
          if (!passOk) { toast('عذراً، الرمز غير صحيح أو لم يحن موعد فتح الكبسولة بعد.'); return; }
          if (!canEdit()) { cap.status = 'unlocked'; toast('🔓 فُتحت الرسالة لك على هذه الشاشة'); renderModal(); return; } /* الفتح للجميع بيد المالك والمحرر — كان يُحفظ هنا ويرفضه الخادم */
          const realMsg = await promptDlg('أدخل أو عدّل النص الكامل للوصية ليظهر للجميع:', cap.body);
          if (!famDo(() => famEdit(CAPS, id, x => { x.status = 'unlocked'; if (realMsg) x.body = realMsg; if (h && x.secretCode && !isSha256Hex(x.secretCode)) x.secretCode = h; }, allCapsules))) return;
          toast('🔓 تم فتح الكبسولة بنجاح!');
          renderModal();
        }
      };
    });

    document.querySelectorAll('[data-edit-cap]').forEach(btn => btn.onclick = () => {
      const cap = allCapsules.find(x => x.id === btn.dataset.editCap); if (!cap) return;
      if (cap.sealed) return toast('أعد تحميل الصفحة ثم عدّل الرسالة'); /* نسخة بلا نص لا تُحفظ فوق الأصل */
      const seen = { ...cap };
      openForm('✏️ تعديل الرسالة الموقوتة', [...capFields(cap), { k: 'status', label: 'الحالة', type: 'select', opts: [['locked', '🔒 مغلقة حتى موعدها'], ['unlocked', '🔓 مفتوحة للجميع']], val: cap.status }], async d => {
        famEdit(CAPS, seen.id, x => famPatch(x, seen, { ...capValues(d), status: d.status }), allCapsules);
        toast('✅ تم تعديل الرسالة'); renderModal();
      }, 'حفظ', delOf(`الرسالة «${seen.title}»`, CAPS, seen.id, allCapsules, renderModal));
    });
    // Add new timed capsule — fix26: نموذج بدل ستة أسئلة «إلغاء» أيٍّ منها يحفظ الرسالة ناقصة
    const addBtn = $('#btn-add-capsule');
    if (addBtn) addBtn.onclick = () => openForm('✍️ تدوين رسالة موقوتة جديدة', [...capFields({}),
      { k: 'status', label: 'الحالة', type: 'select', opts: [['locked', '🔒 مغلقة حتى موعدها'], ['unlocked', '🔓 مفتوحة للجميع الآن']], val: 'locked' },
      { k: 'secret', label: 'رمز سري لفتحها تشاركه مع من تريد (بدونه لا يفتحها إلا المالك أو المحرر أو الفرع)', val: '' }], async d => {
      const secret = d.status === 'locked' ? d.secret.trim() : '';
      /* الجولة 13 (هـ): خزّن تجزئة الرمز لا نصّه (الاحتياط للنص فقط إن غاب crypto.subtle في سياق غير آمن) */
      const secretCode = secret ? ((await sha256Hex(secret)) || secret) : '';
      famAdd(CAPS, { id: 'cap_user_' + Date.now(), ...capValues(d), status: d.status, writtenDateText: dayHj(new Date()), secretCode }, allCapsules);
      toast('✅ تم حفظ الرسالة الموقوتة في كبسولة زمن العائلة بنجاح!');
      renderModal();
    });
  }

  renderModal();
}
/* LS-PURE-START */
function lstoryYearLabel(iso, text) {
  if (iso) { const y = new Date(String(iso).slice(0, 10) + 'T00:00:00Z').getFullYear(); if (!Number.isNaN(y)) return y + 'م'; }
  if (text && String(text).trim()) return String(text).trim();
  return null;
}
function lifeStoryMilestones(m, d) {
  const fem = isFemale(m);
  const list = [];
  const loc = d.lh || m.gender !== 'male' ? 'محمية 🔒' : (m.city || 'غير محددة');
  const bLabel = lstoryYearLabel(m.birth_date, m.birth_year_text);
  const dLabel = lstoryYearLabel(m.death_date, m.death_year_text);

  // Birth — only from recorded data (year / parents)
  if (bLabel || d.father || d.mother) {
    const who = fem ? 'وُلدت' : 'وُلد';
    const parts = [];
    if (d.father) parts.push('والد' + (fem ? 'ها' : 'ه') + ' ' + d.father.full_name);
    if (d.mother && !d.isVisitor) parts.push('والدت' + (fem ? 'ها' : 'ه') + ' ' + (d.mother.full_name || ''));
    list.push({
      icon: '👶',
      title: 'الميلاد والنشأة الأولى',
      periodText: d.lh ? 'محمي 🔒' : (bLabel || 'السنة غير مدونة'),
      location: loc,
      desc: who + ' ' + m.full_name + (parts.length ? '، ' + parts.join('، ') : '') + '.'
    });
  }

  // Marriage & children — only from recorded wives/kids/husband
  const husbandName = d.husband ? d.husband.full_name : fem && !d.lh ? outHusband(m) : ''; /* fix71: والزوج من خارج الأسرة من سطره في النبذة */
  if (d.wives.length || d.kids.length || husbandName) {
    const kidNames = d.kids.slice(0, 6).map(k => k.full_name).join('، ') + (d.kids.length > 6 ? ' وغيرهم' : '');
    let desc;
    if (fem) {
      desc = [husbandName ? 'زوجها ' + husbandName : '', d.kids.length ? 'أم لـ (' + d.kids.length + ' من الأبناء والبنات) وهم: ' + kidNames : ''].filter(Boolean).join('، ') + '.';
    } else {
      desc = (d.wives.length ? 'تزوج من ' + d.wives.map(w => w.full_name + (w.family_name ? ' (' + w.family_name + ')' : '')).join('، ') + '، ' : '') + 'ورزقه الله بذرية وعددها (' + d.kids.length + ' من الأبناء والبنات)' + (d.kids.length ? ' وهم: ' + kidNames : '') + '.';
    }
    list.push({ icon: '💍', title: 'تأسيس الأسرة والذرية', periodText: 'مرحلة بناء الأسرة', location: loc, desc });
  }

  // Career/bio — only the recorded text, and never for living members shown to visitors
  if (storyText(m) && !d.lh) {
    list.push({ icon: '💼', title: 'السيرة والمسيرة كما دُوّنت', periodText: 'من السيرة المدونة', location: loc, desc: storyText(m) });
  }

  // Death / alive — conventional wording only, gender-aware
  if (m.is_alive === false) {
    list.push({
      icon: '🤲',
      title: 'الوفاة والأثر الخالد (' + ripText(m) + ')',
      periodText: dLabel ? (fem ? 'توفيت عام ' : 'توفي عام ') + dLabel : 'تغمده الله بواسع رحمته',
      location: loc,
      desc: fem ? 'انتقلت إلى رحمة الله تعالى، نسأل الله أن يرحمها ويغفر لها ويسكنها فسيح جناته.' : 'انتقل إلى رحمة الله تعالى، نسأل الله أن يرحمه ويغفر له ويسكنه فسيح جناته.'
    });
  } else {
    list.push({
      icon: '🌟',
      title: fem ? 'حفظها الله وبارك في عمرها' : 'حفظه الله وبارك في عمره',
      periodText: 'الحاضر',
      location: loc,
      desc: fem ? 'نسأل الله لها دوام الصحة والعافية والتوفيق.' : 'نسأل الله له دوام الصحة والعافية والتوفيق.'
    });
  }
  return { list, bLabel, dLabel };
}
/* LS-PURE-END */
function lsReadMilestones(id) { try { return objs(JSON.parse(localStorage.getItem('almatarid_milestones_' + id) || '[]')); } catch (e) { console.warn('[almatarid]', e); return []; } }

/* ---------- 93) صفحة «قصة حياة» ومحطات العمر لكل فرد (فرع تجربة) ---------- */
function openLifeStoryModal(targetMemberId = null) {
  let activeId = targetMemberId || (S.members[0] ? S.members[0].id : '');

  function renderModal() {
    const m = S.byId.get(activeId) || S.members[0];
    if (!m) return;

    const father = m.father_id ? S.byId.get(m.father_id) : null;
    const mother = m.wife_mother_id ? (S.wives.find(w => w.id === m.wife_mother_id) || S.byId.get(m.wife_mother_id)) : null;
    const wives = (S.wives || []).filter(w => w.husband_id === m.id);
    const kids = kidsAll(m.id);
    const hub = (S.wives || []).find(w => w.member_id === m.id);
    const husband = hub ? S.byId.get(hub.husband_id) : null;
    const lh = livingHidden(m);
    const isVisitor = S.role === 'visitor' || !S.role;
    const photoUrl = S.photos.get(m.id);

    // Milestones from recorded data only — never invent facts (lifeStoryMilestones).
    const { list: defaultMilestones, bLabel: birthLabel, dLabel: deathLabel } = lifeStoryMilestones(m, { father, mother, wives, kids, husband, lh, isVisitor });

    // Custom user added milestones for this member
    const userMilestones = lsReadMilestones(m.id).map((x, i) => ({ ...x, _local: true, _localIdx: i }));
    const allMilestones = [...defaultMilestones, ...userMilestones];

    const html = `
      <div class="lstory-wrap" style="max-width:780px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📖</span> صفحة «قصة حياة» ومحطات العمر لكل فرد
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          عرض زمني سردي متكامل يجمع محطات العمر والنشأة، والأحداث الكبرى، وتأسيس الأسرة، ومسيرة العمل والعطاء لكل فرد من أفراد العائلة في خط زمني موحد.
        </p>

        <!-- Member Picker & Controls -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:220px">
            <span style="font-size:.875rem;color:var(--gold);font-weight:700">اختر العضو:</span>
            <select id="lstory-member-sel" class="fstats-btn" style="flex:1;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">
              ${S.members.slice().sort(byName).map(mem => `
                <option value="${esc(mem.id)}" ${mem.id === activeId ? 'selected' : ''}>
                  ${esc(mem.full_name)} (${esc(cityOf(mem) || 'العائلة')})
                </option>
              `).join('')}
            </select>
          </div>

          <div style="display:flex;gap:6px">
            ${canEdit() ? `<button type="button" class="fstats-btn" id="btn-add-milestone" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              ➕ إضافة محطة حياة جديدة
            </button>` : ''}
            <button type="button" class="fstats-btn" data-m04="profile" data-m04-id="${esc(m.id)}" style="padding:5px 10px;font-size:.875rem">
              👤 الملف الشخصي
            </button>
          </div>
        </div>

        <!-- Person Hero Header -->
        <div style="background:linear-gradient(135deg, rgba(245,158,11,.15) 0%, rgba(15,23,42,.95) 100%);border:1.5px solid var(--gold);border-radius:12px;padding:14px 18px;display:flex;align-items:center;gap:14px">
          ${photoUrl && !lh ? `
            <img src="${esc(photoUrl)}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--gold)">
          ` : `
            <div style="width:64px;height:64px;border-radius:50%;background:rgba(245,158,11,.2);border:2px solid var(--gold);color:var(--gold);font-weight:700;font-size:1.5rem;display:flex;align-items:center;justify-content:center">
              ${esc(m.full_name.charAt(0))}
            </div>
          `}
          <div>
            <h3 style="margin:0 0 4px 0;font-size:1.15rem;color:var(--gold)">${esc(m.full_name)}</h3>
            <div style="font-size:.875rem;color:var(--txt)">
              ${!lh && cityOf(m) ? '📍 ' + esc(cityOf(m)) + ' · ' : ''}📅 الميلاد: ${lh ? 'محمي 🔒' : esc(birthLabel || 'غير مدون')}${deathLabel ? ' · 🤲 الوفاة: ' + esc(deathLabel) : (m.is_alive === false ? '' : ' · 🌿 ' + aliveText(m))}
            </div>
          </div>
        </div>

        <!-- Chronological Milestones Timeline -->
        <div class="lstory-timeline" style="max-height:450px;overflow-y:auto;padding-left:4px">
          ${allMilestones.map((ms, idx) => `
            <div class="lstory-node">
              <div class="lstory-dot"></div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:1.2rem">${esc(ms.icon)}</span>
                  <b style="color:var(--gold);font-size:.92rem">${esc(ms.title)}</b>
                </div>
                <span class="career-badge" style="background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3)">
                  ${esc(ms.periodText)}
                </span>
                ${canEdit() && ms._local ? `<button type="button" class="x" data-edit-ms="${ms._localIdx}" style="font-size:.875rem;color:var(--gold);font-weight:700">✏️ تعديل</button>` : ''}
              </div>

              <div style="font-size:.875rem;color:var(--mut)">📍 ${esc(ms.location)}</div>
              <div style="font-size:.875rem;color:var(--txt);line-height:1.65;white-space:pre-line;margin-top:2px">
                ${esc(ms.desc)}
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Footer Actions -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" id="btn-share-lstory" style="background:#25d366;color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              📲 مشاركة السيرة بالواتساب
            </button>
            <button type="button" class="fstats-btn" id="btn-copy-lstory" style="padding:5px 12px;font-size:.875rem">
              📋 نسخ قصة الحياة
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    // Selection (+ search in the picker, ann97)
    const sel = $('#lstory-member-sel');
    if (sel) {
      const inp = document.createElement('input');
      inp.className = 'selfilter'; inp.type = 'search'; inp.placeholder = '🔍 ابحث بالاسم…';
      const wrap = document.createElement('div'); wrap.className = 'selrow';
      sel.before(wrap); wrap.append(inp, sel);
      bindSelectSearch(sel, inp);
      sel.onchange = () => {
        activeId = sel.value;
        renderModal();
      };
    }

    // Add milestone
    const MS = 'almatarid_milestones_' + m.id;
    const msFields = x => [
      { k: 'title', label: 'عنوان المحطة (مثال: رحلة الحج عام 1395هـ)', req: true, val: x.title || '' },
      { k: 'periodText', label: 'الفترة أو السنة', val: x.periodText || '' },
      { k: 'location', label: 'المكان', val: x.location || '' },
      { k: 'desc', label: 'تفاصيل المحطة أو الحدث', type: 'area', val: x.desc || '' },
      { k: 'icon', label: 'رمز تعبيري (أيقونة)', val: x.icon || '🌟' }];
    const msValues = d => ({ title: d.title.trim(), periodText: d.periodText.trim() || 'محطة تاريخية', location: d.location.trim() || 'غير محدد', desc: d.desc.trim(), icon: d.icon.trim() || '🌟' });
    document.querySelectorAll('[data-edit-ms]').forEach(btn => btn.onclick = () => {
      const ms = lsReadMilestones(m.id)[+btn.dataset.editMs]; if (!ms) return;
      openForm('✏️ تعديل محطة الحياة', msFields(ms), async d => {
        const list = lsReadMilestones(m.id), cur = list.find(x => famItemKey(x) === famItemKey(ms)); if (!cur) throw famGone(); /* fix26: بمفتاحها لا بترتيبها */
        famPatch(cur, ms, msValues(d)); famListSave(MS, list);
        toast('✅ تم تعديل المحطة'); renderModal();
      }, 'حفظ', { msg: `حذف المحطة «${ms.title}» نهائياً؟`, run: () => { const list = lsReadMilestones(m.id), at = list.findIndex(x => famItemKey(x) === famItemKey(ms)); if (at < 0) throw famGone(); list.splice(at, 1); famListSave(MS, list); toast('🗑️ حُذف'); renderModal(); } });
    });
    const addBtn = $('#btn-add-milestone');
    if (addBtn) addBtn.onclick = () => openForm('➕ إضافة محطة حياة جديدة', msFields({}), async d => {
      famAdd(MS, { id: 'ms_' + Date.now(), ...msValues(d) }, null, true);
      toast('✅ تمت إضافة محطة الحياة بنجاح!');
      renderModal();
    });

    // WhatsApp share
    const waBtn = $('#btn-share-lstory');
    if (waBtn) {
      waBtn.onclick = () => {
        let text = `📖 *قصة ومحطات حياة: ${m.full_name}*\n${(!lh && cityOf(m)) ? '📍 المدينة: ' + cityOf(m) + '\n' : ''}\n`;
        allMilestones.forEach(ms => {
          text += `• *${ms.title}* (${ms.periodText}):\n${ms.desc}\n\n`;
        });
        text += `— عبر شجرة وتاريخ عائلة آل مطارد:\n${window.location.href}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
      };
    }

    // Copy story
    const copyBtn = $('#btn-copy-lstory');
    if (copyBtn) {
      copyBtn.onclick = () => {
        let text = `📖 قصة ومحطات حياة: ${m.full_name}\n\n`;
        allMilestones.forEach(ms => {
          text += `[${ms.periodText}] ${ms.title}:\n${ms.desc}\n\n`;
        });
        copyText(text, '✅ تم نسخ نص السيرة ومحطات الحياة بنجاح!');
      };
    }
  }

  renderModal();
}

/* ---------- 94) قصص ومأثورات أفراد العائلة المكتوبة (فرع تجربة) ---------- */
function openMemberStoriesModal(filterMemberId = null) {
  const STORY_CATS = [
    { key: 'all', label: 'الكل' },
    { key: 'bravery', label: '⚔️ شجاعة ومروءة' },
    { key: 'travel', label: '🐪 رحلات وذكريات' },
    { key: 'waqf', label: '🏛️ أوقاف وبناء' },
    { key: 'generosity', label: '☕ كرم وضيافة' }
  ];

  /* قصص المستخدم فقط — بلا قصص افتراضية مختلقة: تُدوَّن القصص من أفراد العائلة وتربط بعضو حقيقي من الشجرة */
  const STORIES = 'almatarid_written_stories', allStories = famList(STORIES);

  let activeCat = 'all';
  let searchQuery = '';
  let refocusSearch = false; /* إعادة التركيز لحقل البحث بعد إعادة الرسم عند الكتابة */
  let activeMid = filterMemberId || '';

  function renderModal() {
    const filtered = allStories.filter(s => {
      if (activeCat !== 'all' && s.category !== activeCat) return false;
      if (activeMid && s.memberId !== activeMid) return false;
      if (searchQuery) {
        const q = stripKin(normAr(searchQuery));
        const hay = s => stripKin(normAr([s.title, s.memberName, s.body, s.era || ''].join(' ')));
        return hay(s).includes(q);
      }
      return true;
    });

    const html = `
      <div class="mstory-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📜</span> قصص ومأثورات أفراد العائلة المكتوبة
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          ديوان القصص المكتوبة والحكايات التراثية المنسوبة لأصحابها من أفراد أسرة آل مطارد، يدوّنها أفراد العائلة لحفظ مآثر الأجداد والقدوات الصالحة للأجيال القادمة.
        </p>

        <!-- Search Bar and Add Button -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
          <input type="text" id="mstory-search-inp" value="${esc(searchQuery)}" placeholder="ابحث بعنوان القصة، اسم الشخص، الحقبة، أو كلمة مفتاحية..." style="flex:1;min-width:200px;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">

          <button type="button" class="fstats-btn" id="btn-add-story" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 12px;font-size:.875rem">
            ✍️ تدوين وإضافة قصة جديدة
          </button>
        </div>

        <!-- Category Filter Pills -->
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${STORY_CATS.map(c => `
            <button type="button" class="fstats-btn ${activeCat === c.key ? 'active' : ''}" data-story-cat="${esc(c.key)}" style="padding:4px 10px;font-size:.875rem">
              ${c.label}
            </button>
          `).join('')}
        </div>

        <!-- Stories Feed -->
        <div style="display:flex;flex-direction:column;gap:14px;max-height:480px;overflow-y:auto;padding-left:4px">
          ${filtered.length ? filtered.map(story => `
            <div class="mstory-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                <div>
                  <h3 style="margin:0 0 4px 0;font-size:1.05rem;color:var(--gold);display:flex;align-items:center;gap:6px">
                    <span>📖</span> ${esc(story.title)}
                  </h3>
                  <div style="font-size:.875rem;color:var(--mut)">
                    صاحب القصة: <b style="color:var(--txt)">${esc(story.memberName)}</b> · 🕒 الحقبة: ${esc(story.era || 'زمن الأجداد')}
                  </div>
                </div>

                <div style="display:flex;align-items:center;gap:6px">
                  <span class="mstory-badge">${esc(story.categoryLabel)}</span>
                </div>
              </div>

              <div style="font-size:.875rem;color:var(--txt);line-height:1.75;white-space:pre-line;background:rgba(0,0,0,.25);padding:12px 14px;border-radius:8px">
                ${esc(story.body)}
              </div>

              ${story.narrator ? `
                <div style="font-size:.875rem;color:var(--mut)">
                  📜 مصدر الرواية: <i>${esc(story.narrator)}</i>
                </div>
              ` : ''}

              <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px;margin-top:2px;flex-wrap:wrap;gap:6px">
                ${story.memberId ? `
                  <button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" data-m04="profile" data-m04-id="${esc(story.memberId)}">
                    👤 ملف صاحب القصة بالشجرة
                  </button>
                ` : `<span></span>`}

                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${canEdit() ? `<button type="button" class="fstats-btn" data-edit-story="${esc(story.id)}" style="padding:4px 10px;font-size:.875rem">✏️ تعديل</button>` : ''}
                  <button type="button" class="fstats-btn" data-share-story="${esc(story.id)}" style="padding:4px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">
                    📲 مشاركة بالواتساب
                  </button>
                  <button type="button" class="fstats-btn" data-copy-story="${esc(story.id)}" style="padding:4px 10px;font-size:.875rem">
                    📋 نسخ القصة
                  </button>
                </div>
              </div>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:40px 10px;color:var(--mut)">
              <div style="font-size:2rem;margin-bottom:8px">📜</div>
              <div>لا توجد قصص مطابقة، يمكنك تدوين وإضافة أول قصة عبر الزر أعلاه!</div>
            </div>
          `}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px">
          <span style="font-size:.875rem;color:var(--mut)">القصص المدونة: <b>${allStories.length} قصة</b></span>
        </div>
      </div>
    `;

    showInfo(html);

    // Bind category filters
    document.querySelectorAll('[data-story-cat]').forEach(btn => {
      btn.onclick = () => {
        activeCat = btn.dataset.storyCat;
        renderModal();
      };
    });

    // Bind search
    const sInp = $('#mstory-search-inp');
    if (sInp) {
      sInp.oninput = (e) => {
        searchQuery = e.target.value;
        refocusSearch = true;
        renderModal();
      };
      if (refocusSearch) { refocusSearch = false; sInp.focus(); try { sInp.setSelectionRange(sInp.value.length, sInp.value.length); } catch (e) { console.warn('[almatarid]', e);} }
    }

    // WhatsApp share
    document.querySelectorAll('[data-share-story]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.shareStory;
        const story = allStories.find(s => s.id === id);
        if (story) {
          const msg = `📜 *قصة من مآثر عائلة آل مطارد:*\n*${story.title}*\nصاحب القصة: ${story.memberName}\nالحقبة: ${story.era}\n\n${story.body}\n\n— عبر شجرة عائلة آل مطارد:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });

    // Copy story
    document.querySelectorAll('[data-copy-story]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.copyStory;
        const story = allStories.find(s => s.id === id);
        if (story) {
          const text = `📜 ${story.title}\nصاحب القصة: ${story.memberName} (${story.era})\n\n${story.body}\n\n(عبر شجرة آل مطارد)`;
          copyText(text, '✅ تم نسخ نص القصة بنجاح!');
        }
      };
    });

    // Edit story — نفس نموذج التدوين معبّأً (المالك/المحرر/صاحب صلاحية الأعضاء)
    document.querySelectorAll('[data-edit-story]').forEach(btn => {
      btn.onclick = () => {
        const story = allStories.find(x => x.id === btn.dataset.editStory);
        if (!story) return;
        const memOpts = [['', '— بدون ربط بعضو —'], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm('✏️ تعديل القصة', [
          { k: 'title', label: 'عنوان القصة أو المأثرة', req: true, val: story.title },
          { k: 'memberId', label: 'صاحب القصة (من أفراد الشجرة)', type: 'select', opts: memOpts, val: story.memberId || '' },
          { k: 'category', label: 'التصنيف', type: 'select', opts: [['bravery', '⚔️ شجاعة ومروءة'], ['travel', '🐪 رحلات وذكريات'], ['waqf', '🏛️ أوقاف وبناء'], ['generosity', '☕ كرم وضيافة']], val: story.category || 'bravery' },
          { k: 'era', label: 'الحقبة أو السنة التقريبية', val: story.era || '' },
          { k: 'body', label: 'نص وتفاصيل القصة', type: 'area', req: true, val: story.body },
          { k: 'narrator', label: 'مصدر الرواية أو الراوي (اختياري)', val: story.narrator || '' }
        ], async d => {
          const m = S.byId.get(d.memberId);
          const catLabels = { bravery: '⚔️ شجاعة ومروءة', travel: '🐪 رحلات وذكريات', waqf: '🏛️ أوقاف وبناء', generosity: '☕ كرم وضيافة' };
          famEdit(STORIES, story.id, x => famPatch(x, story, { title: (d.title || '').trim(), memberId: m ? m.id : '', memberName: m ? cardLongName(m) : story.memberName, category: d.category, categoryLabel: catLabels[d.category] || story.categoryLabel, era: (d.era || '').trim(), narrator: (d.narrator || '').trim(), body: (d.body || '').trim() }), allStories);
          toast('✅ تم تعديل القصة'); renderModal();
        }, 'حفظ', delOf(`القصة «${story.title}»`, STORIES, story.id, allStories, renderModal));
      };
    });

    // Add new story — نموذج بمنتقي عضو حقيقي من الشجرة (بحث مطبَّع) بدل سلسلة النوافذ المنبثقة والاسم النصي الحر
    const addBtn = $('#btn-add-story');
    if (addBtn) {
      addBtn.onclick = () => {
        const memOpts = [['', '— بدون ربط بعضو —'], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm('✍️ تدوين وإضافة قصة جديدة', [
          { k: 'title', label: 'عنوان القصة أو المأثرة', req: true, val: '' },
          { k: 'memberId', label: 'صاحب القصة (من أفراد الشجرة)', type: 'select', opts: memOpts, val: '' },
          { k: 'category', label: 'التصنيف', type: 'select', opts: [['bravery', '⚔️ شجاعة ومروءة'], ['travel', '🐪 رحلات وذكريات'], ['waqf', '🏛️ أوقاف وبناء'], ['generosity', '☕ كرم وضيافة']], val: 'bravery' },
          { k: 'era', label: 'الحقبة أو السنة التقريبية', val: 'زمن الأجداد' },
          { k: 'body', label: 'نص وتفاصيل القصة', type: 'area', req: true, val: '' },
          { k: 'narrator', label: 'مصدر الرواية أو الراوي (اختياري)', val: '' }
        ], async d => {
          const m = S.byId.get(d.memberId);
          const catLabels = { bravery: '⚔️ شجاعة ومروءة', travel: '🐪 رحلات وذكريات', waqf: '🏛️ أوقاف وبناء', generosity: '☕ كرم وضيافة' };
          const newStory = {
            id: 'story_user_' + Date.now(),
            title: (d.title || '').trim(),
            memberId: m ? m.id : '',
            memberName: m ? cardLongName(m) : 'أحد الأجداد',
            category: d.category,
            categoryLabel: catLabels[d.category] || '📜 مأثورات عامة',
            era: (d.era || '').trim() || 'زمن الأجداد',
            narrator: (d.narrator || '').trim(),
            body: (d.body || '').trim()
          };
          famAdd(STORIES, newStory, allStories);
          toast('✅ تم حفظ القصة في ديوان العائلة بنجاح!');
          renderModal();
        });
      };
    }
  }

  renderModal();
}

/* ---------- 39أ) ميثاق وقواعد العائلة — قسم مستقل (الجولة 10: فُصل عن التراجم بقرار المالك 2026-11-25) ---------- */
/* نص الميثاق محتوى عائلي ثابت بالعربية (كبيانات الأعضاء — لا يُترجم) */
const FAMILY_RULES = [
  {
    num: 1,
    title: 'صلة الرحم والتراحم والمسؤولية المشتركة',
    text: 'المحافظة التامة على صلة الرحم والتواصل المستمر بين عموم أفراد الأسرة في كافة المناطق، وتوقير كبير العائلة والعطف على صغيرها، والحرص على عيادة المرضى ومواساة المصابين ومشاركة الجميع في المسرات.'
  },
  {
    num: 2,
    title: 'تنظيم الاجتماعات السنوية والدورية',
    text: 'يُعقد اجتماع الأسرة السنوي دورياً في عيدي الفطر والأضحى وخلال موسم الصيف في موطن الأسرة بالسراة (النماص) أو العاصمة الرياض، ويهدف لتجديد أواصر القربى والتعارف وتكريم الأجيال الشابة المتميزة.'
  },
  {
    num: 3,
    title: 'صندوق التكافل العائلي والأوقاف',
    text: 'يُدار صندوق العائلة بإشراف لجنة مالية أمينة بهدف سد عوز المحتاجين من الأقارب، ودعم الشباب المقبلين على الزواج، وصيانة وإحياء أوقاف الأسرة ومصالحها الخيرية وفق الضوابط الشرعية.'
  },
  {
    num: 4,
    title: 'فض النزاعات وإصلاح ذات البين',
    text: 'في حال نشوء أي خلاف مالي أو شخصي، يُرجع فيه إلى مجلس حكماء وأعيان العائلة للفصل فيه بالحكمة والعدل والتراضي، درءاً للقطيعة وحفظاً لهيبة الأسرة وتلاحمها.'
  },
  {
    num: 5,
    title: 'حفظ وتوثيق النسب والمشجرات التاريخية',
    text: 'تعتبر شجرة العائلة وسجلاتها وثيقة جامعة معتمدة، ويُمنع أي تعديل أو إضافة دون الرجوع لمسؤول الفرع أو المالك وتوثيق البيانات بالأدلة الشرعية والشهادات المعتمدة.'
  }
];
/* تراجم المستخدم فقط — بلا تراجم افتراضية مختلقة لأسلاف مسمّين بتواريخ وإنجازات لم تُوثَّق */
const BIOS = 'almatarid_luminary_bios';
function openFamilyRules() {
  const html = `
      <div class="frules-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            ${T('rulesTitle')}
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          ${T('rulesIntro')}
        </p>

        <div style="max-height:480px;overflow-y:auto;padding-left:4px">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="background:rgba(245,158,11,.1);border:1.5px solid var(--gold);border-radius:10px;padding:12px 16px;text-align:center">
              <b style="color:var(--gold);font-size:.95rem">${T('rulesBanner')}</b>
              <div style="font-size:.875rem;color:var(--txt);margin-top:4px">${T('rulesBannerSub')}</div>
            </div>

            ${FAMILY_RULES.map(r => `
              <div class="frules-rule-box">
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="background:var(--gold);color:#0f172a;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.875rem">
                    ${r.num}
                  </span>
                  <h3 style="margin:0;color:var(--gold);font-size:.92rem">${esc(r.title)}</h3>
                </div>
                <p style="margin:0;font-size:.875rem;color:var(--txt);line-height:1.65;padding-right:32px">
                  ${esc(r.text)}
                </p>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px">
            <button type="button" class="fstats-btn" id="btn-share-charter" style="background:#25d366;color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              ${T('shareWa')}
            </button>
            <button type="button" class="fstats-btn" id="btn-copy-charter" style="padding:5px 12px;font-size:.875rem">
              ${T('copyText')}
            </button>
          </div>
        </div>
      </div>
    `;

  showInfo(html);

  const waBtn = $('#btn-share-charter');
  if (waBtn) {
    waBtn.onclick = () => {
      let msg = `⚖️ *ميثاق وقواعد أسرة آل مطارد (مسودة):*\n_${T('rulesBannerSub')}_\n\n`;
      FAMILY_RULES.forEach(r => { msg += `${r.num}. *${r.title}*:\n${r.text}\n\n`; });
      msg += `— عبر موقع شجرة آل مطارد:\n${window.location.href}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    };
  }

  const copyBtn = $('#btn-copy-charter');
  if (copyBtn) {
    copyBtn.onclick = () => {
      let text = `ميثاق وقواعد أسرة آل مطارد:\n\n`;
      FAMILY_RULES.forEach(r => { text += `${r.num}. ${r.title}:\n${r.text}\n\n`; });
      copyText(text, T('toastCopied'));
    };
  }
}

/* ---------- 39ب) تراجم أعلام ورجالات آل مطارد — قسم مستقل (الجولة 10: فُصل عن الميثاق بقرار المالك 2026-11-25) ---------- */
function openNotablesBiographies() {
  const allBios = famList(BIOS);

  function renderBios() {
    const html = `
      <div class="frules-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            ${T('biosTitle')}
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          ${T('biosIntro')}
        </p>

        <div style="max-height:480px;overflow-y:auto;padding-left:4px">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line)">
              <button type="button" class="fstats-btn" id="btn-add-bio" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:4px 10px">
                ${T('biosAdd')}
              </button>
            </div>

            ${allBios.length ? allBios.map(b => `
              <div class="frules-bio-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div>
                    <h3 style="margin:0 0 2px 0;color:var(--gold);font-size:1.05rem;display:flex;align-items:center;gap:6px">
                      <span>🏅</span> ${esc(b.name)}
                    </h3>
                    <div style="font-size:.875rem;font-weight:700;color:var(--txt)">${esc(b.title)}</div>
                  </div>
                  <span style="display:flex;gap:6px;align-items:center">
                    <span class="mstory-badge">🕒 ${esc(b.era)}</span>
                    ${b.memberId ? `<button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" data-m04="profile" data-m04-id="${esc(b.memberId)}">${T('biosProfile')}</button>` : ''}
                    ${canEdit() ? `<button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" data-edit-bio="${esc(b.id)}">✏️ تعديل</button>` : ''}
                  </span>
                </div>

                <div style="font-size:.875rem;color:var(--mut)">${T('biosHome')} <b>${esc(b.location)}</b></div>

                <div style="font-size:.875rem;color:var(--txt);line-height:1.7;background:rgba(0,0,0,.25);padding:10px 14px;border-radius:8px">
                  <div><b>${T('biosAch')}</b> ${esc(b.achievements)}</div>
                  <div style="margin-top:4px"><b>${T('biosDesc')}</b> ${esc(b.descendants)}</div>
                  <div style="margin-top:4px"><b>${T('biosLegacy')}</b> ${esc(b.legacy)}</div>
                </div>
              </div>
            `).join('') : `
              <div style="text-align:center;padding:32px 10px;color:var(--mut)">
                <div style="font-size:2rem;margin-bottom:8px">🏅</div>
                <div>${T('biosEmpty')}</div>
              </div>
            `}
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px">
            <button type="button" class="fstats-btn" id="btn-share-charter" style="background:#25d366;color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              ${T('shareWa')}
            </button>
            <button type="button" class="fstats-btn" id="btn-copy-charter" style="padding:5px 12px;font-size:.875rem">
              ${T('copyText')}
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    const waBtn = $('#btn-share-charter');
    if (waBtn) {
      waBtn.onclick = () => {
        let msg = `🏅 *من أعلام ورجالات أسرة آل مطارد:*\n\n`;
        allBios.forEach(b => { msg += `• *${b.name}* (${b.era}):\n${b.title} - ${b.achievements}\n\n`; });
        msg += `— عبر موقع شجرة آل مطارد:\n${window.location.href}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
      };
    }

    const copyBtn = $('#btn-copy-charter');
    if (copyBtn) {
      copyBtn.onclick = () => {
        let text = `تراجم أعلام ورجالات أسرة آل مطارد:\n\n`;
        allBios.forEach(b => { text += `${b.name} (${b.era})\n${b.title}\n${b.achievements}\n\n`; });
        copyText(text, T('toastCopied'));
      };
    }

    // Edit bio — نفس نموذج الإضافة معبّأً (المالك/المحرر/صاحب صلاحية الأعضاء)
    document.querySelectorAll('[data-edit-bio]').forEach(btn => {
      btn.onclick = () => {
        const bio = allBios.find(x => x.id === btn.dataset.editBio);
        if (!bio) return;
        const memOpts = [['', T('bioFMemberPick')], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm('✏️ تعديل الترجمة — ' + bio.name, [
          { k: 'memberId', label: T('bioFMember'), type: 'select', opts: memOpts, val: bio.memberId || '' },
          { k: 'name', label: T('bioFName'), val: bio.name },
          { k: 'title', label: T('bioFTitle'), val: bio.title },
          { k: 'era', label: T('bioFEra'), val: bio.era },
          { k: 'location', label: T('bioFLocation'), val: bio.location || '' },
          { k: 'achievements', label: T('bioFAch'), type: 'area', val: bio.achievements || '' },
          { k: 'descendants', label: T('bioFDesc'), val: bio.descendants || '' },
          { k: 'legacy', label: T('bioFLegacy'), val: bio.legacy || '' }
        ], async d => {
          const m = S.byId.get(d.memberId);
          const name = (m ? cardLongName(m) : (d.name || '').trim());
          if (!name) throw new Error(T('bioErrNoName'));
          famEdit(BIOS, bio.id, x => famPatch(x, bio, { memberId: m ? m.id : '', name, title: (d.title || '').trim(), era: (d.era || '').trim(), location: (d.location || '').trim(), achievements: (d.achievements || '').trim(), descendants: (d.descendants || '').trim(), legacy: (d.legacy || '').trim() }), allBios);
          toast('✅ تم تعديل الترجمة'); renderBios();
        }, 'حفظ', delOf(`ترجمة «${bio.name}»`, BIOS, bio.id, allBios, renderBios));
      };
    });

    // Add bio action — نموذج بمنتقي عضو من الشجرة (أو اسم نصي إن لم يكن في الشجرة) بدل سلسلة النوافذ المنبثقة
    const addBioBtn = $('#btn-add-bio');
    if (addBioBtn) {
      addBioBtn.onclick = () => {
        const memOpts = [['', T('bioFMemberPick')], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm(T('biosAdd'), [
          { k: 'memberId', label: T('bioFMember'), type: 'select', opts: memOpts, val: '' },
          { k: 'name', label: T('bioFName'), val: '' },
          { k: 'title', label: T('bioFTitle'), val: T('bioFTitleDef') },
          { k: 'era', label: T('bioFEra'), val: T('bioFEraDef') },
          { k: 'location', label: T('bioFLocation'), val: '' },
          { k: 'achievements', label: T('bioFAch'), type: 'area', val: '' },
          { k: 'descendants', label: T('bioFDesc'), val: '' },
          { k: 'legacy', label: T('bioFLegacy'), val: '' }
        ], async d => {
          const m = S.byId.get(d.memberId);
          const name = (m ? cardLongName(m) : (d.name || '').trim());
          if (!name) throw new Error(T('bioErrNoName'));
          const newBio = {
            id: 'bio_user_' + Date.now(),
            memberId: m ? m.id : '',
            name,
            title: (d.title || '').trim() || T('bioFTitleDef'),
            era: (d.era || '').trim() || T('bioFEraDef'),
            location: (d.location || '').trim(),
            achievements: (d.achievements || '').trim(),
            descendants: (d.descendants || '').trim(),
            legacy: (d.legacy || '').trim()
          };
          famAdd(BIOS, newBio, allBios, true);
          toast(T('toastBioAdded'));
          renderBios();
        });
      };
    }
  }

  renderBios();
}

/* ---------- 96) مجلس العائلة - الأعضاء والأمناء والقرارات (فرع تجربة) ---------- */
/* الجولة 10 — البنود 7 و8 و9:
   - عضوية متعاقبة: لكل عضو حالة (حالي/سابق) + دورة + تواريخ؛ «إنهاء العضوية» ينقله للسابقين مع التاريخ بدل حذفه،
     و«إعادة للعضوية» تنشئ سجل دورة جديدة ويبقى القديم. السجلات القديمة بلا حالة تُهاجَر كحالية.
   - المناصب والأمناء: سجل مناصب عام COUNCIL_OFFICES (عميد الأسرة + أمين المجلس — بقية قائمة الأمناء بانتظار المالك)؛
     عمداء الأسرة وأمناؤها بذرة في الكود من جدول الاجتماعات السنوية تظهر لكل زائر وتُدمج مع المحلي دون تكرار؛
     لكل منصب حامل حالي أو «شاغر» + حاملون سابقون بدوراتهم؛ تغيير الأمين ينقل السابق للسابقين بدل حذفه.
   - أقسام مستقلة: تبويبات منفصلة (القرارات والتعاميم / الأعضاء / الأمناء) — لا خلط.
   التخزين محلي (localStorage) كما كان — لا جدول خادم للمجلس بعد؛ موثّق في تقرير الجولة 10. */
const COUNCIL_OFFICES = ['عميد الأسرة', 'أمين الأسرة']; /* أمين الأسرة هو أمين المجلس بقرار المالك 18 ديسمبر 2026 */
/* سجل العمداء والأمناء لا يُكتب في الكود (ملف عام): مصدره «مناصب المجلس» على الخادم، ولا يصل إلا برمز */
/* لجان الأسرة بأمر المالك 19 ديسمبر 2026: ثلاث لجان ثابتة تندرج تحت مجلس العائلة.
   التخزين محلي (localStorage) كالمجلس القائم — لا جدول خادم بعد؛ SQL لاحق منفصل
   في database/11_committees.sql (محلي، لا يُدفع ولا يُشغَّل إلا بأمر المالك). */
const COUNCIL_COMMITTEES = [
  { key: 'cultural', name: 'اللجنة الثقافية', icon: '📚', tasks: 'الأنشطة الثقافية والمسابقات والمحتوى الثقافي للأسرة.' },
  { key: 'financial', name: 'اللجنة المالية', icon: '💰', tasks: 'إدارة صندوق الأسرة ومساهماته ومصروفاته، ورفع تقارير مالية دورية للمجلس.' },
  { key: 'social', name: 'اللجنة الاجتماعية', icon: '🤝', tasks: 'صلة الأرحام ومتابعة أحوال أفراد الأسرة والزيارات.' },
  { key: 'documentation', name: 'لجنة التوثيق', icon: '📜', tasks: 'توثيق أنساب الأسرة ووثائقها وصورها وقصصها وحفظها.' },
  { key: 'media', name: 'لجنة الإعلام', icon: '📣', tasks: 'إعلام الأسرة وأخبارها ومنشوراتها وقنواتها.' },
  { key: 'events', name: 'لجنة المناسبات', icon: '🎉', tasks: 'تنظيم اجتماعات الأسرة ومناسباتها السنوية.' },
  { key: 'hospitality', name: 'لجنة الضيافة', icon: '☕', tasks: 'ضيافة الأسرة وضيوفها في الاجتماعات والمناسبات.' },
  { key: 'women', name: 'لجنة النساء', icon: '🌸', tasks: 'شؤون نساء الأسرة وبوابتهن وأنشطتهن.' },
  { key: 'youth', name: 'لجنة الشباب', icon: '🌱', tasks: 'أنشطة شباب الأسرة وبرامجهم ومبادراتهم.' },
  { key: 'education', name: 'لجنة التعليم', icon: '🎓', tasks: 'تشجيع التعليم وتكريم المتفوقين ومتابعة أبناء الأسرة دراسياً.' },
  { key: 'reconciliation', name: 'لجنة الصلح', icon: '🕊️', tasks: 'الإصلاح بين أفراد الأسرة وحل الخلافات بالحسنى.' }
];
function openCouncilDecreesModal(initialTab = 'decrees') {
  /* قرارات وأعضاء المجلس من إدخال المستخدم فقط — بلا قرارات ولا تشكيل افتراضيين مختلقين */
  const readDecrees = () => { try { return objs(JSON.parse(localStorage.getItem('almatarid_council_decrees') || '[]')); } catch (e) { console.warn('[almatarid]', e); return []; } };
  const localDecrees = readDecrees();
  const allDecrees = [...localDecrees];
  const normMember = r => ({ ...r, status: r.status || 'current', term: r.term || '', startDate: r.startDate || '', endDate: r.endDate || '' });
  const readMembers = () => { try { return objs(JSON.parse(localStorage.getItem('almatarid_council_members') || '[]')).map(normMember); } catch (e) { console.warn('[almatarid]', e); return []; } };
  const allMembers = readMembers();
  const normOffice = r => ({ ...r, status: r.status || 'current', term: r.term || '', startDate: r.startDate || '', endDate: r.endDate || '' });
  const readOffices = () => { try { return objs(JSON.parse(localStorage.getItem('almatarid_council_offices') || '[]')).map(normOffice); } catch (e) { console.warn('[almatarid]', e); return []; } };
  const allOffices = readOffices();
  /* fix26: امتلاء التخزين كان يُتجاهل فيقول «تم التعديل» ولا يصل الخادم شيء */
  const councilPut = (kind, v) => { try { localStorage.setItem(COUNCIL_LS[kind], JSON.stringify(v)); } catch (e) { console.warn('[almatarid]', e); toast('⚠️ ' + QUOTA_MSG); throw new Error(QUOTA_MSG); } pushCouncil(kind); };
  const saveMembers = () => councilPut('members', allMembers), saveOffices = () => councilPut('offices', allOffices), saveDecrees = () => councilPut('decrees', allDecrees);
  /* لجان الأسرة: { meta: {key:{tasks,formedDate,status}}, members: [{id,committee,memberId,name,role,status,term,startDate,endDate}] } */
  const readCommittees = () => { try { const d = JSON.parse(localStorage.getItem('almatarid_council_committees') || '{}'); return { meta: d.meta || {}, members: objs(d.members), custom: objs(d.custom) }; } catch (e) { console.warn('[almatarid]', e); return { meta: {}, members: [], custom: [] }; } };
  const commData = readCommittees();
  const saveCommittees = () => councilPut('committees', commData);
  /* المجلس واللجان خادمياً (SQL 12، محلي لا يُدفع): قراءة من الخادم وكتابة إليه،
     ترحيل بيانات المالك المحلية مرة واحدة إن كان الخادم فارغاً، واحتياط محلي
     عند غياب الجدول حتى يشغّل المالك SQL. الخادم مرجع بعد أول نجاح. */
  /* المجلس واللجان على محرك المزامنة المشترك (أعلى الملف): فرقٌ لا استبدال، معلّق محفوظ على الجهاز،
     وتعديل قبل وصول نسخة الخادم لا يضيع. openSig أساس ما قبل أول تعديل في هذه الجلسة. */
  const councilServer = () => councilSync.server;
  const councilPayload = kind => kind === 'decrees' ? allDecrees : kind === 'members' ? allMembers : kind === 'offices' ? allOffices : commData;
  const openSig = Object.fromEntries(['decrees', 'members', 'offices', 'committees'].map(k => [k, councilSigOf(k, councilPayload(k))]));
  const councilApplied = (kind, v) => {
    if (kind === 'decrees' && Array.isArray(v)) allDecrees.splice(0, allDecrees.length, ...objs(v));
    else if (kind === 'members' && Array.isArray(v)) allMembers.splice(0, allMembers.length, ...objs(v).map(normMember));
    else if (kind === 'offices' && Array.isArray(v) && v.length) allOffices.splice(0, allOffices.length, ...objs(v).map(normOffice));
    else if (kind === 'committees' && v && typeof v === 'object' && !Array.isArray(v)) { commData.meta = v.meta || {}; commData.members = objs(v.members); commData.custom = objs(v.custom); }
    if (document.querySelector('#profile[open] .council-wrap')) try { renderModal(); } catch (e) { console.warn('[almatarid]', e); } /* fix26: كان يستبدل أي نافذة أخرى مفتوحة (ملف عضو) بنافذة المجلس */
  };
  /* fix26: رد الخادم يستبدل كائنات القوائم والنموذج مفتوح، فكان التعديل يُكتب على نسخة منفصلة ويضيع مع «✅ تم» — يُطلب السجل الحالي عند الحفظ */
  const fresh = (list, seen) => { const h = famHash(seen), k = famItemKey(seen), y = list.find(x => famHash(x) === h) || list.find(x => famItemKey(x) === k && (x.status || 'current') === (seen.status || 'current')); if (!y) throw famGone(); return y; };
  /* fix95: حذف سجل من المجلس من داخل نموذجه — القائمة تُقرأ وقت الحذف لأن رد الخادم يستبدلها */
  const councilDel = (msg, list, seen, save) => ({ msg, run: () => { const l = list(); l.splice(l.indexOf(fresh(l, seen)), 1); save(); toast('🗑️ حُذف'); renderModal(); } });
  function pushCouncil(kind) { pushCouncilKind(kind, councilPayload(kind), openSig[kind], councilApplied); }
  councilLoad(councilApplied);
  const canManageComm = () => isStaff() || ['council.decisions', 'council.members', 'council.offices'].some(hasPerm);
  const commMeta = c => ({ tasks: c.tasks, formedDate: '', status: 'قيد التشكيل', ...(commData.meta[c.key] || {}) });
  const commCur = key => commData.members.filter(m => m.committee === key && (m.status || 'current') === 'current');
  const commFormer = key => commData.members.filter(m => m.committee === key && m.status === 'former');
  const commPresident = key => commCur(key).find(m => m.role === 'رئيس اللجنة');
  const allCommittees = () => [...COUNCIL_COMMITTEES, ...commData.custom];
  const commVisible = () => allCommittees().filter(c => canManageComm() || !(commData.meta[c.key] || {}).hidden);

  let currentTab = initialTab; // 'decrees', 'members', 'secretaries'
  let memberSubTab = 'current'; // 'current' | 'former'
  let searchQuery = '', sumQuery = '';
  let refocusSearch = false; /* إعادة التركيز لحقل البحث بعد إعادة الرسم عند الكتابة */
  const todayStr = () => dateWords(isoToday());
  /* ملخص قرارات المجلس (fix78): بنوده محفوظة على الخادم ضمن القرارات بعلامة type، لا في ملفات الموقع العامة */
  const isSum = d => d.type === 'reg' || d.type === 'cycle';
  const SUM_CATS = ['مجلس وقرارات', 'لجان', 'صندوق', 'تكريم', 'ملتقى', 'بيانات'];
  const TRIBE_TAG = 'بند قبيلة — ليس من مجلس العائلة';
  const canEditSum = () => S.role === 'owner' || S.role === 'editor';
  const sumDate = t => { const d = textIso(t); return d ? esc(dateWords(d)) : `<bdi>${esc(t)}</bdi> م`; };
  const ar = 'translate="no" lang="ar" dir="rtl"';
  function cycleHtml(y, c, rows) {
    const rank = r => [r.date || '', String(r.dateText).length, r.tribe ? 1 : 0, SUM_CATS.indexOf(r.category)];
    const sorted = [...rows].sort((a, b) => { const x = rank(a), z = rank(b), i = x.findIndex((v, k) => v !== z[k]); return i < 0 ? 0 : x[i] < z[i] ? -1 : 1; });
    const cards = [];
    for (const r of sorted) { /* بطاقة لكل تاريخ؛ وبنود القبيلة ببطاقة مستقلة */
      let card = cards.find(x => x.dateText === r.dateText && x.tribe === !!r.tribe);
      if (!card) cards.push(card = { dateText: r.dateText, tribe: !!r.tribe, rows: [] });
      card.rows.push(r);
    }
    return `<section class="csum-cycle" id="csum-c${y}">
      <div class="csum-head"><h3 ${ar}>${esc(c ? c.title : y + 'هـ')}</h3>${c && canEditSum() ? `<button type="button" class="x csum-edit" data-csum-cyc="${esc(c.id)}">✏️ تعديل</button>` : ''}</div>
      ${c && c.summary ? `<p class="csum-meet" ${ar}>${linkNames(c.summary)}</p>` : ''}
      ${(c && c.notes || []).map(n => `<p class="csum-meet">${n.category ? `<b>${esc(n.category)}</b>: ` : ''}<span ${ar}>${esc(n.text)}</span></p>`).join('')}
      ${c && c.note && canEditSum() ? `<p class="csum-ednote">ملاحظة للمحرر: <span ${ar}>${esc(c.note)}</span></p>` : ''}
      ${cards.length ? `<div class="csum-line">${cards.map(k => `
        <article class="csum-card${k.tribe ? ' tribe' : ''}">
          <div class="csum-date">🗓️ ${sumDate(k.dateText)}</div>
          ${k.tribe ? `<span class="csum-tribe">${TRIBE_TAG}</span>` : ''}
          ${k.rows.map(r => `<div class="csum-entry">
            <div class="csum-top"><span class="csum-cat">${esc(r.category)}</span>${canEditSum() ? `<button type="button" class="x csum-edit" data-csum-edit="${esc(r.id)}">✏️ تعديل</button>` : ''}</div>
            ${r.span ? `<div class="csum-by">يشمل إعلاني <bdi>${esc(r.span)}</bdi></div>` : ''}
            <div class="csum-text" ${ar}>${linkNames(r.summary)}</div>
            ${r.by ? `<div class="csum-by">المعلِن: <span translate="no">${esc(r.by)}</span></div>` : ''}
            ${r.note && canEditSum() ? `<div class="csum-ednote">ملاحظة للمحرر: <span ${ar}>${esc(r.note)}</span></div>` : ''}
          </div>`).join('')}
        </article>`).join('')}
      </div>` : ''}
    </section>`;
  }
  function summaryHtml() {
    const cycles = allDecrees.filter(d => d.type === 'cycle'), rows = allDecrees.filter(d => d.type === 'reg');
    const years = [...new Set([...cycles, ...rows].map(d => +d.cycle))].sort((a, b) => a - b);
    if (!years.length) return `<div style="text-align:center;padding:32px 10px;color:var(--mut)"><div style="font-size:2rem;margin-bottom:8px">📜</div><div>لا يوجد ملخص معروض — يظهر لمن دخل برمز الأسرة.</div></div>`;
    return `<div class="csum-wrap">
      <p class="csum-meet">التاريخ المعروض هو تاريخ الإعلان، وتاريخ الحدث بين قوسين إن ذُكر.</p>
      <input type="search" id="csum-q" class="csum-q" placeholder="ابحث في الملخص…" aria-label="ابحث في الملخص">
      ${canEditSum() ? `<button type="button" class="fstats-btn" id="csum-add">➕ إضافة بند</button>` : ''}
      <div class="csum-bar">${years.map(y => `<button type="button" class="csum-jump" data-jump="${y}">${y}</button>`).join('')}</div>
      ${years.map(y => cycleHtml(y, cycles.find(c => +c.cycle === y), rows.filter(r => +r.cycle === y))).join('')}
      <p class="csum-meet" id="csum-none" hidden>لا نتائج</p>
    </div>`;
  }
  const sumSaved = () => { saveDecrees(); toast('✅ حُفظ البند'); renderModal(); };
  function sumForm(r) {
    const seen = r && { ...r }, years = allDecrees.filter(d => d.type === 'cycle').map(c => +c.cycle).sort((a, b) => a - b);
    openForm(r ? '✏️ تعديل بند' : '➕ إضافة بند', [
      { k: 'cycle', label: 'دورة الاجتماع', type: 'select', opts: years.map(y => [y, y + 'هـ']), val: r ? r.cycle : years[years.length - 1] },
      { k: 'dateText', label: 'التاريخ', type: 'cal', text: true, val: r ? r.dateText : todayStr() },
      { k: 'category', label: 'القسم', type: 'select', opts: SUM_CATS.map(c => [c, c]), val: r ? r.category : SUM_CATS[0] },
      { k: 'summary', label: 'نص البند', type: 'area', req: true, val: r ? r.summary : '' },
      { k: 'by', label: 'المعلِن', val: r ? r.by : '' },
      { k: 'tribe', label: 'الجهة', type: 'select', opts: [['', 'مجلس العائلة'], ['1', TRIBE_TAG]], val: r && r.tribe ? '1' : '' },
      { k: 'note', label: 'ملاحظة للمحرر (تُعرض للمالك والمحرر فقط)', val: r ? r.note : '' }
    ], async d => {
      const dateText = (d.dateText || '').trim(), cycle = +d.cycle;
      const next = { cycle, dateText, date: textIso(dateText) || (r && r.date) || isoToday(), category: d.category, summary: (d.summary || '').trim(), by: (d.by || '').trim(), tribe: d.tribe === '1', note: (d.note || '').trim(), title: `ملخص قرارات المجلس — ${cycle}هـ` };
      if (r) famPatch(fresh(allDecrees, seen), seen, next);
      else allDecrees.push({ id: 'reg-u' + Date.now(), type: 'reg', number: '', statusLabel: '', signatories: '', span: '', ...next });
      sumSaved();
    }, 'حفظ', r && councilDel('حذف هذا البند من ملخص قرارات المجلس نهائياً؟', () => allDecrees, seen, saveDecrees));
  }
  function sumCycleForm(c) {
    const seen = { ...c };
    openForm('✏️ تعديل دورة الاجتماع', [
      { k: 'title', label: 'عنوان الدورة', req: true, val: c.title },
      { k: 'summary', label: 'سطر الاجتماع', type: 'area', val: c.summary },
      { k: 'notes', label: 'ملاحظات الدورة — كل ملاحظة في سطر', type: 'area', val: (c.notes || []).map(n => n.category ? n.category + ': ' + n.text : n.text).join('\n') },
      { k: 'note', label: 'ملاحظة للمحرر (تُعرض للمالك والمحرر فقط)', val: c.note }
    ], async d => {
      const notes = (d.notes || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => { const cat = SUM_CATS.find(k => s.startsWith(k + ':')); return cat ? { category: cat, text: s.slice(cat.length + 1).trim() } : { category: '', text: s }; });
      famPatch(fresh(allDecrees, seen), seen, { title: (d.title || '').trim(), summary: (d.summary || '').trim(), notes, note: (d.note || '').trim() });
      sumSaved();
    }, 'حفظ', { msg: `حذف دورة «${c.title}» نهائياً؟`, run: () => {
      const n = allDecrees.filter(d => d.type === 'reg' && +d.cycle === +c.cycle).length;
      if (n) throw new Error(`لا يمكن حذف دورة فيها بنود (${n}) — احذفها أو انقلها إلى دورة أخرى أولاً`);
      if (allDecrees.filter(d => d.type === 'cycle').length < 2) throw new Error('لا يمكن حذف الدورة الأخيرة — كل بند يُضاف إلى دورة، فعدّل بياناتها بدل حذفها');
      councilDel('', () => allDecrees, seen, saveDecrees).run();
    } });
  }
  function bindSummary() {
    const add = $('#csum-add'); if (add) add.onclick = () => sumForm(null);
    document.querySelectorAll('[data-csum-edit]').forEach(b => b.onclick = () => { const r = allDecrees.find(x => x.id === b.dataset.csumEdit); if (r) sumForm(r); });
    document.querySelectorAll('[data-csum-cyc]').forEach(b => b.onclick = () => { const c = allDecrees.find(x => x.id === b.dataset.csumCyc); if (c) sumCycleForm(c); });
    document.querySelectorAll('.csum-jump').forEach(b => b.onclick = () => { const s = $('#csum-c' + b.dataset.jump); if (s) s.scrollIntoView({ block: 'start' }); });
    const q = $('#csum-q'); if (!q) return;
    const filter = () => {
      sumQuery = q.value;
      const n = stripKin(normAr(sumQuery)).trim(); let any = false;
      document.querySelectorAll('.csum-cycle').forEach(sec => {
        let shown = 0;
        sec.querySelectorAll('.csum-card').forEach(card => { card.hidden = !!n && !stripKin(normAr(card.textContent)).includes(n); if (!card.hidden) shown++; });
        sec.hidden = !!n && !shown; if (!sec.hidden) any = true;
      });
      $('#csum-none').hidden = any;
    };
    q.value = sumQuery; q.oninput = filter; if (sumQuery) filter();
  }
  const inOrder = d => { const a = textIso(d.startDate), b = textIso(d.endDate); if (a && b && b < a) throw new Error('تاريخ الانتهاء قبل تاريخ البداية — راجع التاريخين'); };
  const curMembers = () => allMembers.filter(m => (m.status || 'current') === 'current');
  const formerMembers = () => allMembers.filter(m => m.status === 'former');
  const officeHolder = office => allOffices.find(o => o.office === office && o.status === 'current');
  const officeFormers = office => allOffices.filter(o => o.office === office && o.status === 'former');
  const termLine = r => [r.term, r.startDate ? (T('councilStartDate') + ': ' + dateShow(r.startDate)) : '', r.endDate ? (T('councilEndDate') + ': ' + dateShow(r.endDate)) : ''].filter(Boolean).join(' · ');

  function memberCard(m, opts) {
    const former = m.status === 'former';
    const noManage = opts && opts.noManage; /* بطاقات الأمناء: إدارتهم من التعيين/التغيير لا من أزرار العضوية */
    const curBadge = opts && opts.currentBadge; /* تمييز الحامل الحالي للمنصب */
    const inTree = nameMemberId(m.memberId, m.name); /* fix27 */
    return `
      <div class="council-member-card">
        <div style="font-size:1.6rem">${esc(m.icon || '👤')}</div>
        <div style="min-width:0;flex:1">
          <b style="color:var(--gold);font-size:.88rem;display:block;overflow-wrap:anywhere">${inTree ? nameLink(inTree, m.name) : esc(m.name)}</b>
          <div style="font-size:.875rem;color:var(--txt);font-weight:700">${esc(m.role)}</div>
          <div style="font-size:.875rem;color:var(--mut)">${linkNames(m.branch)}</div>
          ${termLine(m) ? `<div style="font-size:.875rem;color:var(--mut)">${esc(termLine(m))}</div>` : ''}
          ${former ? `<span class="fnews-tag" style="background:rgba(148,163,184,.15);color:#94a3b8;border:1px solid #94a3b8">${T('councilFormer')}</span>` : curBadge ? `<span class="fnews-tag" style="background:rgba(34,197,94,.15);color:#22c55e;border:1px solid #22c55e">${T('councilCur')}</span>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
            ${inTree ? `<button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" data-m04="profile" data-m04-id="${esc(inTree)}">👤 ملفه بالشجرة</button>` : opts && opts.manage && noManage ? '<small style="font-size:.875rem;color:var(--mut)">غير مربوط بالشجرة — اربطه من «✏️ تعديل»</small>' : ''}
            ${((opts && opts.manage) || isStaff() || hasPerm('council.members')) && ((opts && opts.editAttr) || !noManage) ? `<button type="button" class="x" style="font-size:.875rem;color:var(--gold);font-weight:700" ${(opts && opts.editAttr) || `data-edit-mem="${allMembers.indexOf(m)}"`}>✏️ تعديل</button>` : ''}
            ${((opts && opts.manage) || isStaff() || hasPerm('council.members')) && !former && !noManage ? `<button type="button" class="x" style="font-size:.875rem;color:#f87171;font-weight:700" ${(opts && opts.endAttr) || `data-end-mem="${allMembers.indexOf(m)}"`}>${T('councilEndMem')}</button>` : ''}
            ${((opts && opts.manage) || isStaff() || hasPerm('council.members')) && former && !noManage ? `<button type="button" class="x" style="font-size:.875rem;color:#34d399;font-weight:700" ${(opts && opts.rejoinAttr) || `data-rejoin-mem="${allMembers.indexOf(m)}"`}>${T('councilRejoin')}</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderModal() {
    const ownDecrees = allDecrees.filter(d => !isSum(d)), keepTop = currentTab === 'summary' && $('#profile-body .csum-wrap') ? $('#profile-body').scrollTop : 0;
    const filteredDecrees = ownDecrees.filter(d => {
      if (!searchQuery) return true;
      const q = stripKin(normAr(searchQuery));
      const hay = x => stripKin(normAr([x.title, x.number, x.summary, x.category].join(' ')));
      return hay(d).includes(q);
    });
    const shownMembers = memberSubTab === 'former' ? formerMembers() : curMembers();

    const html = `
      <div class="council-wrap" style="max-width:820px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🏛️</span> مجلس عائلة آل مطارد (الأعضاء والأمناء والقرارات)
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          صفحة مجلس عائلة آل مطارد: تشكيل الهيئة والأمناء وسجل القرارات والتعاميم — يُضاف التشكيل والقرارات من المالك أو المحرر.
        </p>

        <!-- Navigation Tabs — أقسام مستقلة (الجولة 10 — البند 9) -->
        <div class="transcribe-tabs">
          <button type="button" class="transcribe-tab-btn ${currentTab === 'summary' ? 'active' : ''}" id="tab-btn-summary">📜 ملخص قرارات المجلس</button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'decrees' ? 'active' : ''}" id="tab-btn-decrees">
            ${T('councilTabDecrees')} (${ownDecrees.length})
          </button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'members' ? 'active' : ''}" id="tab-btn-members">
            ${T('councilTabMembers')} (${curMembers().length + (officeHolder('عميد الأسرة') ? 1 : 0)})
          </button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'committees' ? 'active' : ''}" id="tab-btn-committees">
            ${T('councilTabCommittees')} (${commVisible().reduce((n, c) => n + commCur(c.key).length, 0)})
          </button>
          <button type="button" class="transcribe-tab-btn ${currentTab === 'secretaries' ? 'active' : ''}" id="tab-btn-secretaries">
            ${T('councilTabSec')} (${allOffices.filter(o => o.office !== 'عميد الأسرة').length})
          </button>
        </div>

        <!-- Content Area -->
        <div style="${currentTab === 'summary' ? '' : 'max-height:480px;overflow-y:auto;'}padding-left:4px">
          ${currentTab === 'summary' ? summaryHtml() : currentTab === 'decrees' ? `
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap;gap:8px">
                <input type="text" id="decree-search-inp" value="${esc(searchQuery)}" placeholder="ابحث برقم القرار، الموضوع، أو التصنيف..." style="flex:1;min-width:200px;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">
                ${(isStaff() || hasPerm('council.decisions')) ? `
                  <button type="button" class="fstats-btn" id="btn-add-decree" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:5px 12px">
                    ➕ إصدار قرار مجلس جديد
                  </button>
                ` : ''}
              </div>

              ${filteredDecrees.length ? filteredDecrees.map(d => `
                <div class="council-decree-card">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px">
                        <span style="font-size:1.1rem">📜</span>
                        <h3 style="margin:0;font-size:.98rem;color:var(--gold)">${linkNames(d.title)}</h3>
                      </div>
                      <div style="font-size:.875rem;color:var(--mut);margin-top:3px">
                        قرار رقم: <b style="color:var(--txt)">${esc(d.number)}</b> · 📅 التاريخ: ${esc(dateShow(d.dateText))} · 🏷️ ${esc(d.category)}
                      </div>
                    </div>

                    <span class="fnews-tag" style="background:${decStatus(d)[2]}26;color:${decStatus(d)[2]};border:1px solid ${decStatus(d)[2]}">
                      ${esc(d.statusLabel || decStatus(d)[1])}
                    </span>
                  </div>

                  <div style="font-size:.875rem;color:var(--txt);line-height:1.7;background:rgba(0,0,0,.25);padding:12px 14px;border-radius:8px">
                    ${linkNames(d.summary)}
                  </div>

                  <div style="font-size:.875rem;color:var(--mut)">
                    ✍️ الموقعون والمعتمدون: <b>${linkNames(d.signatories)}</b>
                  </div>

                  <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px dashed var(--line);padding-top:8px;flex-wrap:wrap">
                    ${(isStaff() || hasPerm('council.decisions')) ? `<button type="button" class="fstats-btn" data-edit-dec="${esc(d.id)}" style="padding:4px 10px;font-size:.875rem">✏️ تعديل</button>` : ''}
                    <button type="button" class="fstats-btn" data-share-dec="${esc(d.id)}" style="padding:4px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">
                      📲 مشاركة القرار بالواتساب
                    </button>
                    <button type="button" class="fstats-btn" data-copy-dec="${esc(d.id)}" style="padding:4px 10px;font-size:.875rem">
                      📋 نسخ نص القرار
                    </button>
                  </div>
                </div>
              `).join('') : `
                <div style="text-align:center;padding:32px 10px;color:var(--mut)">
                  <div style="font-size:2rem;margin-bottom:8px">📜</div>
                  <div>لا توجد قرارات بعد — يُصدر المالك أو المحرر أول قرار عبر الزر أعلاه.</div>
                </div>
              `}
            </div>
          ` : currentTab === 'members' ? `
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="background:rgba(245,158,11,.1);border:1.5px solid var(--gold);border-radius:10px;padding:12px 16px;text-align:center">
                <b style="color:var(--gold);font-size:.95rem">هيئة مجلس أسرة آل مطارد لدورته الحالية</b>
                <div style="font-size:.875rem;color:var(--txt);margin-top:3px">يُشكَّل المجلس من المالك أو المحرر، ويظهر هنا بعد إضافته — كل عضو مربوط بملفه في الشجرة.</div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                <div class="transcribe-tabs" style="margin:0">
                  <button type="button" class="transcribe-tab-btn ${memberSubTab === 'current' ? 'active' : ''}" id="tab-btn-cur">${T('councilCur')} (${curMembers().length + (officeHolder('عميد الأسرة') ? 1 : 0)})</button>
                  <button type="button" class="transcribe-tab-btn ${memberSubTab === 'former' ? 'active' : ''}" id="tab-btn-former">${T('councilFormer')} (${formerMembers().length + officeFormers('عميد الأسرة').length})</button>
                </div>
                ${(isStaff() || hasPerm('council.members')) ? `
                  <button type="button" class="fstats-btn" id="btn-add-council-member" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:5px 12px">
                    ➕ إضافة عضو مجلس
                  </button>
                ` : ''}
              </div>

              ${memberSubTab === 'current' && officeHolder('عميد الأسرة') ? (() => { const dean = officeHolder('عميد الأسرة'); return `
              <div style="border:1.5px solid var(--gold);border-radius:10px;padding:12px 14px">
                <b style="color:var(--gold);font-size:.95rem">🏛️ عميد الأسرة — على رأس المجلس</b>
                <div class="council-grid" style="margin-top:10px">${memberCard({ ...dean, name: dean.holderName, memberId: dean.holderMemberId, role: dean.office, branch: '' }, { noManage: true, currentBadge: true, manage: isStaff() || hasPerm('council.offices'), editAttr: `data-edit-office="${esc(dean.id)}"` })}</div>
              </div>`; })() : ''}
              ${memberSubTab === 'former' && officeFormers('عميد الأسرة').length ? `
              <div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px">
                <b style="color:var(--gold);font-size:.95rem">🏛️ عمداء الأسرة السابقون</b>
                <div class="council-grid" style="margin-top:10px">${officeFormers('عميد الأسرة').map(f => memberCard({ ...f, name: f.holderName, memberId: f.holderMemberId, role: f.office, branch: '' }, { noManage: true, manage: isStaff() || hasPerm('council.offices'), editAttr: `data-edit-office="${esc(f.id)}"` })).join('')}</div>
              </div>` : ''}
              <div class="council-grid">
                ${shownMembers.length ? shownMembers.map(m => memberCard(m)).join('') : `
                  <div style="text-align:center;padding:32px 10px;color:var(--mut);grid-column:1/-1">
                    <div style="font-size:2rem;margin-bottom:8px">👥</div>
                    <div>${memberSubTab === 'former' ? (officeFormers('عميد الأسرة').length ? 'لا أعضاء سابقون مسجلون غير العمداء السابقين أعلاه.' : T('councilFormerEmpty')) : (officeHolder('عميد الأسرة') ? 'بقية أعضاء المجلس لم يُضافوا بعد — يضيفهم المالك أو المحرر من أفراد الشجرة.' : T('councilCurrentEmpty'))}</div>
                  </div>
                `}
              </div>
            </div>
          ` : currentTab === 'committees' ? `
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="background:rgba(245,158,11,.1);border:1.5px solid var(--gold);border-radius:10px;padding:12px 16px;text-align:center">
                <b style="color:var(--gold);font-size:.95rem">🧩 لجان الأسرة</b>
                <div style="font-size:.875rem;color:var(--txt);margin-top:3px">لجان تندرج تحت مجلس العائلة، لكل لجنة رئيس وأعضاء من أفراد الشجرة. المخفية لا تظهر للعائلة.</div>
                ${canManageComm() ? '<button type="button" class="fstats-btn" id="btn-comm-new" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:5px 12px;margin-top:8px">➕ إضافة لجنة جديدة</button>' : ''}
                <div style="font-size:.875rem;color:var(--mut);margin-top:2px">${councilServer() ? 'تشكيل اللجان محفوظ على الخادم كالمجلس، ويصل العائلة.' : 'تنبيه صادق: تشكيل اللجان محفوظ على هذا الجهاز حالياً، لا على الخادم بعد.'}</div>
              </div>
              ${commVisible().map(c => { const meta = commMeta(c); const pres = commPresident(c.key); const mems = commCur(c.key).filter(m => m.role !== 'رئيس اللجنة'); const formers = commFormer(c.key); const stColor = meta.status === 'قائمة' ? '#22c55e' : meta.status === 'موقوفة' ? '#f87171' : '#f59e0b'; return `
              <div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                  <b style="color:var(--gold);font-size:.98rem">${esc(c.icon)} ${esc(c.name)}</b>
                  <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="fnews-tag" style="background:rgba(148,163,184,.12);color:${stColor};border:1px solid ${stColor}">${esc(meta.status)}</span>${meta.hidden ? '<span class="fnews-tag" style="background:rgba(248,113,113,.12);color:#f87171;border:1px solid #f87171">مخفية عن العائلة</span>' : ''}</span>
                </div>
                <div style="font-size:.875rem;color:var(--txt);line-height:1.7;margin-top:6px"><b>مهامها:</b> ${linkNames(meta.tasks)}</div>
                <div style="font-size:.875rem;color:var(--mut);margin-top:2px">تاريخ التشكيل: ${meta.formedDate ? esc(dateShow(meta.formedDate)) : 'لم يُسجل بعد'} · الأعضاء الحاليون: ${commCur(c.key).length}</div>
                ${canManageComm() ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                  <button type="button" class="fstats-btn" data-comm-pres="${esc(c.key)}" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:5px 10px">${pres ? 'تغيير الرئيس' : 'تعيين الرئيس'}</button>
                  <button type="button" class="fstats-btn" data-comm-add="${esc(c.key)}" style="font-size:.875rem;padding:5px 10px">➕ إضافة عضو</button>
                  <button type="button" class="fstats-btn" data-comm-edit="${esc(c.key)}" style="font-size:.875rem;padding:5px 10px">✏️ المهام والتشكيل والحالة</button>
                  <button type="button" class="fstats-btn" data-comm-hide="${esc(c.key)}" style="font-size:.875rem;padding:5px 10px">${meta.hidden ? '👁️ إظهار للعائلة' : 'إخفاء عن العائلة'}</button>
                </div>` : ''}
                <div style="font-size:.875rem;color:var(--mut);font-weight:700;margin:10px 0 6px">رئيس اللجنة</div>
                ${pres ? `<div class="council-grid">${memberCard({ ...pres, branch: c.name, icon: c.icon }, { manage: canManageComm(), currentBadge: true, endAttr: `data-comm-end="${esc(pres.id)}"`, rejoinAttr: `data-comm-rejoin="${esc(pres.id)}"`, editAttr: `data-comm-editmem="${esc(pres.id)}"` })}</div>` : '<div style="text-align:center;padding:12px;color:var(--mut)">شاغر — لم يُعيَّن رئيس بعد.</div>'}
                <div style="font-size:.875rem;color:var(--mut);font-weight:700;margin:10px 0 6px">الأعضاء (${mems.length})</div>
                ${mems.length ? `<div class="council-grid">${mems.map(m => memberCard({ ...m, branch: c.name, icon: '👤' }, { manage: canManageComm(), endAttr: `data-comm-end="${esc(m.id)}"`, rejoinAttr: `data-comm-rejoin="${esc(m.id)}"`, editAttr: `data-comm-editmem="${esc(m.id)}"` })).join('')}</div>` : '<div style="text-align:center;padding:12px;color:var(--mut)">لا أعضاء بعد.</div>'}
                ${formers.length ? `<div style="font-size:.875rem;color:var(--mut);font-weight:700;margin:10px 0 6px">${T('councilFormer')} (${formers.length})</div>
                <div class="council-grid">${formers.map(m => memberCard({ ...m, branch: c.name, icon: '👤' }, { manage: canManageComm(), endAttr: `data-comm-end="${esc(m.id)}"`, rejoinAttr: `data-comm-rejoin="${esc(m.id)}"`, editAttr: `data-comm-editmem="${esc(m.id)}"` })).join('')}</div>` : ''}
              </div>`; }).join('')}
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="background:rgba(245,158,11,.1);border:1.5px solid var(--gold);border-radius:10px;padding:12px 16px;text-align:center">
                <b style="color:var(--gold);font-size:.95rem">${T('councilTabSec')}</b>
                <div style="font-size:.875rem;color:var(--txt);margin-top:3px">${T('councilSecNote')}</div>
                <div style="font-size:.875rem;color:var(--mut);margin-top:2px">${T('councilPeriodBasis')}</div>
              </div>
              ${COUNCIL_OFFICES.filter(office => office !== 'عميد الأسرة').map(office => {
                const holder = officeHolder(office);
                const formers = officeFormers(office);
                return `
                <div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                    <b style="color:var(--gold);font-size:.95rem">🗝️ ${esc(office)}</b>
                    ${(isStaff() || hasPerm('council.offices')) ? `<button type="button" class="fstats-btn" data-appoint-sec="${esc(office)}" style="background:var(--gold);color:#0f172a;font-weight:700;font-size:.875rem;padding:5px 12px">${holder ? T('councilChangeOffice') : T('councilAppointOffice')}</button>` : ''}
                  </div>
                  ${holder ? `
                    <div class="council-grid" style="margin-top:10px">${memberCard({ ...holder, name: holder.holderName, memberId: holder.holderMemberId, role: holder.office, branch: '' }, { noManage: true, currentBadge: true, manage: isStaff() || hasPerm('council.offices'), editAttr: `data-edit-office="${esc(holder.id)}"` })}</div>
                  ` : `
                    <div style="text-align:center;padding:18px 10px;color:var(--mut)">${T('councilVacant')}</div>
                  `}
                  ${formers.length ? `
                    <div style="margin-top:10px">
                      <div style="font-size:.875rem;color:var(--mut);font-weight:700;margin-bottom:6px">${T('councilFormer')} (${formers.length})</div>
                      <div class="council-grid">${formers.map(f => memberCard({ ...f, name: f.holderName, memberId: f.holderMemberId, role: f.office, branch: '' }, { noManage: true, manage: isStaff() || hasPerm('council.offices'), editAttr: `data-edit-office="${esc(f.id)}"` })).join('')}</div>
                    </div>
                  ` : ''}
                </div>`;
              }).join('')}
            </div>
          `}
        </div>

      </div>
    `;

    showInfo(html);
    if (currentTab === 'summary') { bindSummary(); $('#profile-body').scrollTop = keepTop; }

    // Tab bindings
    $('#tab-btn-summary').onclick = () => { currentTab = 'summary'; renderModal(); };
    $('#tab-btn-decrees').onclick = () => { currentTab = 'decrees'; renderModal(); };
    $('#tab-btn-members').onclick = () => { currentTab = 'members'; renderModal(); };
    $('#tab-btn-committees').onclick = () => { currentTab = 'committees'; renderModal(); };
    $('#tab-btn-secretaries').onclick = () => { currentTab = 'secretaries'; renderModal(); };
    const bCur = $('#tab-btn-cur'); if (bCur) bCur.onclick = () => { memberSubTab = 'current'; renderModal(); };
    const bFormer = $('#tab-btn-former'); if (bFormer) bFormer.onclick = () => { memberSubTab = 'former'; renderModal(); };

    // Search binding
    const sInp = $('#decree-search-inp');
    if (sInp) {
      sInp.oninput = (e) => {
        searchQuery = e.target.value;
        refocusSearch = true;
        renderModal();
      };
      if (refocusSearch) { refocusSearch = false; sInp.focus(); try { sInp.setSelectionRange(sInp.value.length, sInp.value.length); } catch (e) { console.warn('[almatarid]', e); } }
    }

    // WhatsApp share
    document.querySelectorAll('[data-share-dec]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.shareDec;
        const d = allDecrees.find(x => x.id === id);
        if (d) {
          const msg = `🏛️ *قرار صادر عن مجلس عائلة آل مطارد:*\n*قرار رقم ${d.number}*\nالموضوع: ${d.title}\nالتاريخ: ${dateShow(d.dateText)}\n\n${d.summary}\n\nالمعتمدون: ${d.signatories}\n\n— عبر موقع شجرة آل مطارد:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });

    // Copy action
    document.querySelectorAll('[data-copy-dec]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.copyDec;
        const d = allDecrees.find(x => x.id === id);
        if (d) {
          const text = `قرار مجلس أسرة آل مطارد رقم ${d.number}\nالموضوع: ${d.title}\nالتاريخ: ${dateShow(d.dateText)}${decStatus(d)[0] === 'active' ? '' : `\nالحالة: ${d.statusLabel || decStatus(d)[1]}`}\n\n${d.summary}\n\nالمعتمدون: ${d.signatories}`;
          copyText(text, '✅ تم نسخ نص القرار بنجاح!');
        }
      };
    });

    // Add decree action — نموذج بدل سلسلة النوافذ المنبثقة (الزر يظهر للمالك/المحرر فقط)
    const addBtn = $('#btn-add-decree');
    if (addBtn) {
      addBtn.onclick = () => {
        openForm('➕ إصدار قرار مجلس جديد', [
          { k: 'number', label: 'رقم القرار (مثال: 1446/01)', req: true, val: '' },
          { k: 'title', label: 'موضوع القرار أو التعميم', req: true, val: '' },
          { k: 'category', label: 'التصنيف', type: 'select', opts: [['عام', 'عام'], ['تنظيمي', 'تنظيمي'], ['مالي', 'مالي'], ['اجتماعي', 'اجتماعي'], ['أنساب', 'أنساب']], val: 'عام' },
          { k: 'dateText', label: 'التاريخ', type: 'cal', text: true, val: todayStr() },
          { k: 'summary', label: 'نص القرار وموجزه التنفيذي', type: 'area', req: true, val: '' },
          { k: 'signatories', label: 'المعتمدون والموقعون', val: 'مجلس الأسرة' }
        ], async d => {
          const newDec = {
            id: 'dec_user_' + Date.now(),
            number: (d.number || '').trim(),
            title: (d.title || '').trim(),
            dateText: (d.dateText || '').trim(),
            status: 'active',
            statusLabel: '🟢 نافذ وسارٍ',
            category: d.category,
            signatories: (d.signatories || '').trim() || 'مجلس الأسرة',
            summary: (d.summary || '').trim()
          };
          allDecrees.unshift(newDec);
          saveDecrees();
          toast('✅ تم إصدار قرار المجلس بنجاح!');
          renderModal();
        });
      };
    }

    // Edit decree — نفس نموذج الإصدار معبّأً (المالك/المحرر/صاحب صلاحية القرارات)
    document.querySelectorAll('[data-edit-dec]').forEach(btn => {
      btn.onclick = () => {
        const dec = allDecrees.find(x => x.id === btn.dataset.editDec);
        if (!dec) return;
        const seen = { ...dec };
        openForm('✏️ تعديل قرار المجلس', [
          { k: 'number', label: 'رقم القرار (مثال: 1446/01)', req: true, val: dec.number },
          { k: 'title', label: 'موضوع القرار أو التعميم', req: true, val: dec.title },
          { k: 'category', label: 'التصنيف', type: 'select', opts: [['عام', 'عام'], ['تنظيمي', 'تنظيمي'], ['مالي', 'مالي'], ['اجتماعي', 'اجتماعي'], ['أنساب', 'أنساب']], val: dec.category },
          { k: 'dateText', label: 'التاريخ', type: 'cal', text: true, val: dec.dateText },
          { k: 'summary', label: 'نص القرار وموجزه التنفيذي', type: 'area', req: true, val: dec.summary },
          { k: 'signatories', label: 'المعتمدون والموقعون', val: dec.signatories },
          { k: 'status', label: 'حالة القرار', type: 'select', opts: DEC_STATUS.map(([k, t]) => [k, t]), val: decStatus(dec)[0] }
        ], async d => {
          const st = DEC_STATUS.find(x => x[0] === d.status) || DEC_STATUS[0];
          famPatch(fresh(allDecrees, seen), seen, { status: st[0], statusLabel: st[1], number: (d.number || '').trim(), title: (d.title || '').trim(), category: d.category, dateText: (d.dateText || '').trim(), summary: (d.summary || '').trim(), signatories: (d.signatories || '').trim() || 'مجلس الأسرة' });
          saveDecrees();
          toast('✅ تم تعديل قرار المجلس'); renderModal();
        }, 'حفظ', councilDel(`حذف القرار «${dec.title}» نهائياً؟`, () => allDecrees, seen, saveDecrees));
      };
    });

    // Edit council member — المنصب والفرع والفترة (المالك/المحرر/صاحب صلاحية الأعضاء)
    document.querySelectorAll('[data-edit-mem]').forEach(btn => {
      btn.onclick = () => {
        const m = allMembers[+btn.dataset.editMem];
        if (!m) return;
        const seen = { ...m };
        openForm('✏️ تعديل عضو المجلس — ' + m.name, [
          { k: 'role', label: 'المنصب في المجلس', req: true, val: m.role },
          { k: 'branch', label: 'الفرع أو اللجنة', val: m.branch || '' },
          { k: 'term', label: T('councilTerm'), val: m.term || '' },
          { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: m.startDate || '' },
          { k: 'endDate', type: 'cal', text: true, label: 'تاريخ انتهاء العضوية (للسابقين)', val: m.endDate || '' }
        ], async d => {
          inOrder(d); famPatch(fresh(allMembers, seen), seen, { role: (d.role || '').trim(), branch: (d.branch || '').trim(), term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: (d.endDate || '').trim() });
          saveMembers(); toast('✅ تم تعديل عضو المجلس'); renderModal();
        }, 'حفظ', councilDel(`حذف سجل «${m.name}» من أعضاء المجلس نهائياً؟`, () => allMembers, seen, saveMembers));
      };
    });

    // Edit office holder — الفترة والتواريخ (المالك/المحرر/صاحب صلاحية المناصب)
    document.querySelectorAll('[data-edit-office]').forEach(btn => {
      btn.onclick = () => {
        const o = allOffices.find(x => x.id === btn.dataset.editOffice);
        if (!o) return;
        const seen = { ...o };
        openForm('✏️ تعديل — ' + o.office + ': ' + o.holderName, [
          { k: 'holderName', label: 'اسم الحامل', req: true, val: o.holderName },
          { k: 'holderMemberId', label: 'سجله في الشجرة (يُفتح بالضغط على اسمه)', type: 'select', opts: [['', nameMemberId('', o.holderName) ? 'تلقائي من الاسم — مطابق لفرد واحد' : '— غير مربوط: اختره من أفراد الشجرة —'], ...[...S.members].filter(m => !m.name_masked).sort(byName).map(m => [m.id, cardLongName(m)])], val: o.holderMemberId || '' },
          { k: 'term', label: T('councilTerm'), val: o.term || '' },
          { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: o.startDate || '' },
          { k: 'endDate', type: 'cal', text: true, label: 'تاريخ الانتهاء (للسابقين)', val: o.endDate || '' }
        ], async d => {
          inOrder(d); famPatch(fresh(allOffices, seen), seen, { holderName: (d.holderName || '').trim(), holderMemberId: d.holderMemberId || '', term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: (d.endDate || '').trim() });
          saveOffices(); toast('✅ تم تعديل بيانات المنصب'); renderModal();
        }, 'حفظ', councilDel(`حذف سجل «${o.holderName}» من منصب ${o.office} نهائياً؟`, () => allOffices, seen, saveOffices));
      };
    });

    // Add council member action — عضو مربوط بملفه في الشجرة (المالك/المحرر فقط)
    const addMemBtn = $('#btn-add-council-member');
    if (addMemBtn) {
      addMemBtn.onclick = () => addMemberForm(null);
    }

    // End membership — ينقل للسابقين مع التاريخ بدل الحذف (الجولة 10 — البند 7)
    document.querySelectorAll('[data-end-mem]').forEach(btn => {
      btn.onclick = async () => {
        const m = allMembers[+btn.dataset.endMem];
        if (!m) return;
        const seen = { ...m };
        if (!await confirmDlg(T('councilEndMemConfirm').replace('{n}', m.name))) return;
        if (!famDo(() => Object.assign(fresh(allMembers, seen), { status: 'former', endDate: todayStr() }))) return;
        saveMembers();
        toast('✅ تم إنهاء عضوية «' + m.name + '» — بقي في قائمة السابقين.');
        renderModal();
      };
    });

    // Rejoin — دورة جديدة بسجل جديد ويبقى القديم (الجولة 10 — البند 7)
    document.querySelectorAll('[data-rejoin-mem]').forEach(btn => {
      btn.onclick = () => {
        const old = allMembers[+btn.dataset.rejoinMem];
        if (!old) return;
        memberSubTab = 'current';
        addMemberForm(old);
      };
    });

    // Appoint / change secretary — السابق ينقل للسابقين بدل حذفه (الجولة 10 — البند 8)
    document.querySelectorAll('[data-appoint-sec]').forEach(btn => {
      btn.onclick = () => {
        const office = btn.dataset.appointSec;
        const memOpts = [['', '— اختر من أفراد الشجرة —'], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm((officeHolder(office) ? T('councilChangeOffice') : T('councilAppointOffice')) + ' — ' + office, [
          { k: 'memberId', label: T('councilHolder'), type: 'select', opts: memOpts, val: '' },
          { k: 'term', label: T('councilTerm'), val: '' },
          { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: '' }
        ], async d => {
          const m = S.byId.get(d.memberId);
          if (!m) throw new Error('اختر الحامل من الشجرة');
          const cur = officeHolder(office);
          if (cur) { cur.status = 'former'; cur.endDate = todayStr(); }
          allOffices.push({ id: 'off_' + Date.now(), office, holderMemberId: m.id, holderName: cardLongName(m), status: 'current', term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: '' });
          saveOffices();
          toast('✅ تم تعيين ' + office + ': ' + cardLongName(m));
          renderModal();
        });
      };
    });
    bindCommittees();
  }

  /* لجان الأسرة: تعيين رئيس/أعضاء وإنهاء وإعادة — السابقون محفوظون بفتراتهم كالمجلس */
  function commMemberForm(c, role, prefill) {
    const memOpts = [['', '— اختر من أفراد الشجرة —'], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
    openForm((role === 'رئيس اللجنة' ? 'تعيين رئيس ' : 'إضافة عضو إلى ') + c.name, [
      { k: 'memberId', label: 'العضو (من أفراد الشجرة)', type: 'select', opts: memOpts, val: prefill ? prefill.memberId : '' },
      { k: 'term', label: T('councilTerm'), val: '' },
      { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: '' }
    ], async d => {
      const m = S.byId.get(d.memberId);
      if (!m) throw new Error('اختر العضو من الشجرة');
      const existing = commCur(c.key).find(x => x.memberId === m.id);
      if (role === 'رئيس اللجنة') {
        const pres = commPresident(c.key);
        if (pres && pres.memberId === m.id) throw new Error('هو رئيس اللجنة بالفعل');
        if (pres) { pres.status = 'former'; pres.endDate = todayStr(); }
        if (existing) { existing.role = 'رئيس اللجنة'; existing.term = (d.term || '').trim() || existing.term; existing.startDate = (d.startDate || '').trim() || existing.startDate; }
        else commData.members.push({ id: 'comm_' + Date.now(), committee: c.key, memberId: m.id, name: cardLongName(m), role, status: 'current', term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: '' });
      } else {
        if (existing) throw new Error('هذا العضو في اللجنة بالفعل');
        commData.members.push({ id: 'comm_' + Date.now(), committee: c.key, memberId: m.id, name: cardLongName(m), role, status: 'current', term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: '' });
      }
      if (!commData.meta[c.key]) commData.meta[c.key] = {};
      if (!commData.meta[c.key].formedDate) commData.meta[c.key].formedDate = todayStr();
      if (!commData.meta[c.key].status || commData.meta[c.key].status === 'قيد التشكيل') commData.meta[c.key].status = 'قائمة';
      saveCommittees();
      toast('✅ تم في ' + c.name + ': ' + cardLongName(m));
      renderModal();
    });
  }
  function bindCommittees() {
    const nb = $('#btn-comm-new');
    if (nb) nb.onclick = () => openForm('➕ إضافة لجنة جديدة', [
      { k: 'name', label: 'اسم اللجنة', req: true, val: '' },
      { k: 'icon', label: 'أيقونة (رمز واحد)', val: '🧩' },
      { k: 'tasks', label: 'مهام اللجنة', type: 'area', req: true, val: '' }
    ], async d => {
      const name = (d.name || '').trim();
      if (allCommittees().some(c => c.name === name)) throw new Error('لجنة بهذا الاسم موجودة');
      commData.custom.push({ key: 'custom_' + Date.now(), name, icon: (d.icon || '🧩').trim() || '🧩', tasks: (d.tasks || '').trim() });
      saveCommittees(); toast('✅ أُضيفت ' + name); renderModal();
    });
    document.querySelectorAll('[data-comm-hide]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.commHide;
        commData.meta[key] = { ...(commData.meta[key] || {}), hidden: !(commData.meta[key] || {}).hidden };
        saveCommittees();
        toast(commData.meta[key].hidden ? 'أُخفيت اللجنة عن العائلة' : '👁️ أُظهرت اللجنة للعائلة');
        renderModal();
      };
    });
    document.querySelectorAll('[data-comm-pres]').forEach(btn => { btn.onclick = () => commMemberForm(allCommittees().find(c => c.key === btn.dataset.commPres), 'رئيس اللجنة'); });
    document.querySelectorAll('[data-comm-add]').forEach(btn => { btn.onclick = () => commMemberForm(allCommittees().find(c => c.key === btn.dataset.commAdd), 'عضو'); });
    document.querySelectorAll('[data-comm-edit]').forEach(btn => {
      btn.onclick = () => {
        const c = allCommittees().find(x => x.key === btn.dataset.commEdit); const meta = commMeta(c);
        openForm('✏️ ' + c.name, [
          { k: 'tasks', label: 'مهام اللجنة', type: 'area', req: true, val: meta.tasks },
          { k: 'formedDate', label: 'تاريخ التشكيل', type: 'cal', text: true, val: meta.formedDate },
          { k: 'status', label: 'الحالة', type: 'select', opts: [['قيد التشكيل', 'قيد التشكيل'], ['قائمة', 'قائمة'], ['موقوفة', 'موقوفة']], val: meta.status }
        ], async d => {
          commData.meta[c.key] = famPatch({ ...(commData.meta[c.key] || {}) }, meta, { tasks: (d.tasks || '').trim(), formedDate: (d.formedDate || '').trim(), status: d.status });
          saveCommittees(); toast('✅ حُفظت بيانات ' + c.name); renderModal();
        }, 'حفظ', commData.custom.some(x => x.key === c.key) ? { msg: `حذف «${c.name}» نهائياً؟`, run: () => { /* اللجان الأساسية جزء من الموقع: تُخفى ولا تُحذف */
          const n = commData.members.filter(x => x.committee === c.key).length;
          if (n) throw new Error(`لا يمكن حذف لجنة فيها سجلات أعضاء (${n}) — احذفها أولاً`);
          const at = commData.custom.findIndex(x => x.key === c.key); if (at < 0) throw famGone();
          commData.custom.splice(at, 1); delete commData.meta[c.key]; saveCommittees(); toast('🗑️ حُذف'); renderModal();
        } } : null);
      };
    });
    document.querySelectorAll('[data-comm-editmem]').forEach(btn => {
      btn.onclick = () => {
        const m = commData.members.find(x => x.id === btn.dataset.commEditmem);
        if (!m) return;
        const seen = { ...m };
        openForm('✏️ تعديل عضو اللجنة — ' + m.name, [
          { k: 'role', label: 'الدور في اللجنة', type: 'select', opts: [['رئيس اللجنة', 'رئيس اللجنة'], ['عضو', 'عضو']], val: m.role },
          { k: 'term', label: T('councilTerm'), val: m.term || '' },
          { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: m.startDate || '' },
          { k: 'endDate', type: 'cal', text: true, label: 'تاريخ الانتهاء (للسابقين)', val: m.endDate || '' }
        ], async d => {
          inOrder(d); const cur = fresh(commData.members, seen), pres = commPresident(cur.committee);
          if (d.role === 'رئيس اللجنة' && cur.status !== 'former' && pres && pres !== cur) throw new Error('للجنة رئيس حالي: ' + pres.name + ' — استخدم زر «تغيير الرئيس»'); /* fix26: رئيسان كان أحدهما يختفي من الصفحة */
          famPatch(cur, seen, { role: d.role, term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: (d.endDate || '').trim() });
          saveCommittees(); toast('✅ تم تعديل عضو اللجنة'); renderModal();
        }, 'حفظ', councilDel(`حذف سجل «${m.name}» من اللجنة نهائياً؟`, () => commData.members, seen, saveCommittees));
      };
    });
    document.querySelectorAll('[data-comm-end]').forEach(btn => {
      btn.onclick = async () => {
        const m = commData.members.find(x => x.id === btn.dataset.commEnd && (x.status || 'current') === 'current');
        if (!m) return;
        const seen = { ...m };
        if (!await confirmDlg(T('councilEndMemConfirm').replace('{n}', m.name))) return;
        if (!famDo(() => Object.assign(fresh(commData.members, seen), { status: 'former', endDate: todayStr() }))) return;
        saveCommittees();
        toast('✅ تم إنهاء عضوية «' + m.name + '» — بقي في سابقين اللجنة.');
        renderModal();
      };
    });
    document.querySelectorAll('[data-comm-rejoin]').forEach(btn => {
      btn.onclick = () => {
        const old = commData.members.find(x => x.id === btn.dataset.commRejoin && x.status === 'former');
        if (!old) return;
        commMemberForm(allCommittees().find(c => c.key === old.committee), 'عضو', old);
      };
    });
  }

  function addMemberForm(prefill) {
    const memOpts = [...S.members].sort(byName).map(m => [m.id, cardLongName(m)]);
    openForm('➕ إضافة عضو مجلس', [
      { k: 'memberId', label: 'العضو (من أفراد الشجرة)', type: 'select', opts: memOpts, val: prefill ? prefill.memberId : '' },
      { k: 'role', label: 'المنصب في المجلس', req: true, val: prefill ? prefill.role : '' },
      { k: 'branch', label: 'الفرع أو اللجنة', val: prefill ? prefill.branch : '' },
      { k: 'term', label: T('councilTerm'), val: '' },
      { k: 'startDate', type: 'cal', text: true, label: T('councilStartDate'), val: '' }
    ], async d => {
      const m = S.byId.get(d.memberId);
      if (!m) throw new Error('اختر العضو من الشجرة');
      if (curMembers().some(x => x.memberId === m.id)) throw new Error('هذا العضو في المجلس بالفعل');
      const nm = { id: 'cm_' + Date.now(), memberId: m.id, name: cardLongName(m), role: (d.role || '').trim(), branch: (d.branch || '').trim(), icon: '👤', status: 'current', term: (d.term || '').trim(), startDate: (d.startDate || '').trim(), endDate: '' };
      allMembers.push(nm);
      saveMembers();
      toast('✅ تمت إضافة عضو المجلس بنجاح!');
      renderModal();
    });
  }

  renderModal();
}

/* ---------- 97) صندوق العائلة التكافلي والخيري (فرع تجربة) ---------- */
function openFamilyFundModal() {
  /* حملات المستخدم فقط — بلا حملات افتراضية بمبالغ مختلقة؛ والحساب البنكي يحدده المالك/المحرر (بلا آيبان مكتوب) */
  const CAMPS = 'almatarid_fund_campaigns', allCampaigns = famList(CAMPS);
  const readAccount = () => { try { const a = JSON.parse(localStorage.getItem('almatarid_fund_account') || 'null'); return a && typeof a.iban === 'string' && a.iban ? a : null; } catch (e) { console.warn('[almatarid]', e); return null; } }; /* fix80: القسم الفارغ على الخادم «[]» كان يُقرأ حساباً فتتعطل الصفحة للمالك */
  let fundAccount = readAccount();

  /* الجولة 10 — البند 10: خصوصية الصندوق — التفاصيل (المبالغ والآيبان) للمالك وأمين الصندوق ومن يعيّنهم المالك (حتى 3 أشخاص مع الأمين)؛ والعموم يرون النسبة فقط.
     التعيين محلي (localStorage) كسائر الصندوق. المالك/المحرر يديران الصندوق (تحديد الحساب وإضافة المبادرات) فيريان البطاقة البنكية بحكم الإدارة؛
     أما الاطلاع على المبالغ فمقصور على المالك والأمين والمطلعين المعيّنين. */
  const readFundViewers = () => { try { return JSON.parse(localStorage.getItem('almatarid_fund_viewers') || 'null') || {}; } catch (e) { console.warn('[almatarid]', e); return {}; } };
  const isFundPrivileged = () => {
    /* fix05: بعد SQL 19 حكم الخادم (الأمين والمطّلعون والمالك إن سمح الأمين)؛ قبله كما في fix04 */
    return familyPrivateOk();
  };
  const fundViewerNames = () => {
    const v = readFundViewers();
    const nm = id => S.byId.get(id)?.full_name || '؟';
    const parts = [];
    if (v.treasurerId) parts.push('أمين الصندوق: ' + nm(v.treasurerId));
    (v.extraIds || []).forEach(id => parts.push(nm(id)));
    return parts.length ? parts.join(' · ') : 'لم يُعيَّن أحد بعد (المالك فقط يرى التفاصيل)';
  };

  function renderModal() {
    /* الإحصاءات تُحسب عند كل رسم — حتى تتحدث بعد تسجيل مساهمة أو إضافة مبادرة دون إعادة فتح النافذة */
    const campPct = c => c.targetAmount > 0 ? Math.min(100, Math.round(((c.raisedAmount || 0) / c.targetAmount) * 100)) : (typeof c.pct === 'number' ? c.pct : 100); /* غير المخوَّل يصله pct فقط (SQL 19) */
    const totalRaised = allCampaigns.reduce((sum, c) => sum + (c.raisedAmount || 0), 0);
    const totalTarget = allCampaigns.reduce((sum, c) => sum + (c.targetAmount || 0), 0);
    const completedCount = allCampaigns.filter(c => campPct(c) >= 100).length;
    const priv = isFundPrivileged();
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalRaised / totalTarget) * 100)) : (allCampaigns.length ? Math.round(allCampaigns.reduce((s, c) => s + campPct(c), 0) / allCampaigns.length) : 0);
    const ctl = S.fundCtl, qView = familyPrivateOk();
    const html = `
      <div class="fund-wrap" style="max-width:800px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🤝</span> صندوق عائلة آل مطارد التكافلي والخيري
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          صندوق تكافلي غير ربحي قائم على التراحم والتعاون بين أفراد أسرة آل مطارد، لسد حاجة المحتاج، وإعانة المقبلين على الزواج، ورعاية أوقاف الأسرة ومصالحها العامة وفق أعلى معايير الأمانة والشفافية.
        </p>

        <!-- Stats Overview — العموم يرون النسبة فقط (البند 10) -->
        ${!allCampaigns.length ? '<p class="sub" style="text-align:center;margin:10px 0">لا توجد مبادرات أو حملات حالياً.</p>' : priv ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(160px, 1fr));gap:10px">
          <div class="fund-stat-box">
            <div style="font-size:1.2rem;font-weight:700;color:var(--gold)">${totalRaised.toLocaleString(dloc('ar-SA'))} ر.س</div>
            <div style="font-size:.875rem;color:var(--mut);margin-top:2px">إجمالي المساهمات المحصلة</div>
          </div>

          <div class="fund-stat-box">
            <div style="font-size:1.2rem;font-weight:700;color:#22c55e">${completedCount}</div>
            <div style="font-size:.875rem;color:var(--mut);margin-top:2px">مبادرات مكتملة</div>
          </div>

          <div class="fund-stat-box">
            <div style="font-size:1.2rem;font-weight:700;color:var(--txt)">${allCampaigns.length} مبادرات</div>
            <div style="font-size:.875rem;color:var(--mut);margin-top:2px">حملات تكافلية نشطة</div>
          </div>
        </div>` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(160px, 1fr));gap:10px">
          <div class="fund-stat-box">
            <div style="font-size:1.2rem;font-weight:700;color:var(--gold)">${overallPct}%</div>
            <div style="font-size:.875rem;color:var(--mut);margin-top:2px">النسبة المحصلة إجمالاً من أهداف المبادرات</div>
          </div>
        </div>
        <p style="font-size:.875rem;color:var(--mut);margin:2px 0 0">تفاصيل الصندوق (المبالغ والحساب) خاصة بالمالك وأمين الصندوق والمطّلعين المعيّنين.</p>`}

        ${ctl ? fundTrustHtml(ctl) : (S.role === 'owner' ? `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:4px"><span style="font-size:.875rem;color:var(--mut)">👁️ المطّلعون على التفاصيل: ${esc(fundViewerNames())}</span><button type="button" class="fstats-btn" id="btn-fund-viewers" style="padding:4px 10px;font-size:.875rem">👁️ إدارة المطّلعين على التفاصيل</button></div>` : '')}
        ${qView ? `<button type="button" class="fstats-btn" id="btn-qatiya" style="background:var(--gold);color:#0f172a;font-weight:700;padding:8px 12px;font-size:.875rem">📅 القطّية السنوية</button>` : ''}

        <!-- Bank Account Card — يظهر فقط بعد أن يحدد المالك/المحرر الحساب البنكي الحقيقي للصندوق (ولا يظهر للعموم أصلاً) -->
        ${(priv || (!(ctl && ctl.has_treasurer) && isStaff())) ? (fundAccount ? `
        <div class="fund-bank-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <b style="color:var(--gold);font-size:.95rem">🏛️ الحساب البنكي المعتمد للصندوق:</b>
              <div style="font-size:.875rem;color:var(--txt);margin-top:2px">${esc(fundAccount.bank)} · اسم الحساب: <b>${esc(fundAccount.name)}</b></div>
            </div>
            <button type="button" class="fstats-btn" id="btn-copy-iban" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              📋 نسخ رقم الآيبان (IBAN)
            </button>
          </div>

          <div style="background:rgba(0,0,0,.35);padding:8px 12px;border-radius:8px;display:flex;align-items:center;justify-content:space-between;direction:ltr;font-family:monospace;font-size:.875rem;font-weight:700;color:var(--gold);border:1px dashed var(--gold);margin-top:4px">
            <span>${esc(fundAccount.iban.replace(/(.{4})/g, '$1 ').trim())}</span>
          </div>
        </div>
        ` : `
        <div class="fund-bank-card" style="text-align:center;color:#e2e8f0;font-size:.875rem">
          لم يُحدد حساب الصندوق البنكي بعد — ${ctl && ctl.has_treasurer ? 'يحدده أمين الصندوق' : 'يحدده المالك أو المحرر'} من هنا.
          ${familyPrivateWriteOk('fund_account') ? `<button type="button" class="fstats-btn" id="btn-set-account" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">🏛️ تحديد حساب الصندوق</button>` : ''}
        </div>
        `) : ''}
        ${familyPrivateWriteOk('fund_account') && fundAccount ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="fstats-btn" id="btn-set-account" style="padding:4px 10px;font-size:.875rem">تعديل حساب الصندوق</button></div>` : ''}

        <!-- Active Initiatives -->
        <div style="display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="color:var(--gold);font-size:.9rem">🎯 مبادرات ومشاريع التكافل النشطة:</b>
            ${fundCampWrite() ? `<button type="button" class="fstats-btn" id="btn-add-campaign" style="background:var(--gold);color:#0f172a;font-weight:700;padding:4px 10px;font-size:.875rem">➕ إضافة مبادرة</button>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto;padding-left:4px">
            ${allCampaigns.length ? allCampaigns.map(camp => {
              const pct = campPct(camp);
              const isComp = pct >= 100;

              return `
                <div class="fund-campaign-card">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                    <div>
                      <h3 style="margin:0 0 4px 0;font-size:.95rem;color:var(--gold)">${esc(camp.title)}</h3>
                      <p style="margin:0;font-size:.875rem;color:var(--txt);line-height:1.5">${esc(camp.desc)}</p>
                    </div>

                    <span class="fnews-tag" style="background:${isComp ? 'rgba(34,197,94,.15)' : 'rgba(245,158,11,.15)'};color:${isComp ? '#22c55e' : 'var(--gold)'};border:1px solid ${isComp ? '#22c55e' : 'var(--gold)'}">
                      ${isComp ? '✅ مكتمل' : '⏳ جارٍ جمع المساهمات'}
                    </span>
                  </div>

                  <!-- Progress Bar -->
                  <div style="margin-top:4px">
                    <div style="display:flex;justify-content:space-between;font-size:.875rem;color:var(--mut);margin-bottom:4px">
                      ${priv && camp.targetAmount != null ? `<span>المحصل: <b>${(camp.raisedAmount || 0).toLocaleString(dloc('ar-SA'))} ر.س</b></span>
                      <span>الهدف: <b>${camp.targetAmount.toLocaleString(dloc('ar-SA'))} ر.س</b> (${pct}%)</span>` : `<span>نسبة الإنجاز: <b>${pct}%</b></span><span></span>`}
                    </div>
                    <div style="height:8px;background:rgba(255,255,255,.1);border-radius:4px;overflow:hidden">
                      <div style="height:100%;width:${pct}%;background:${isComp ? '#22c55e' : 'linear-gradient(90deg, #f59e0b, #22c55e)'};border-radius:4px;transition:width .4s ease"></div>
                    </div>
                  </div>

                  <div style="display:flex;justify-content:flex-end;gap:6px;border-top:1px dashed var(--line);padding-top:8px;margin-top:2px">
                    ${fundCampWrite() && camp.targetAmount != null ? `<button type="button" class="fstats-btn" data-edit-camp="${esc(camp.id)}" style="padding:4px 10px;font-size:.875rem">✏️ تعديل</button>` : ''}
                    ${fundCampWrite() && camp.targetAmount != null ? `<button type="button" class="fstats-btn" data-record-don="${esc(camp.id)}" style="padding:4px 10px;font-size:.875rem;background:var(--gold);color:#0f172a;font-weight:700">
                      🤝 تسجيل مساهمة
                    </button>
                    <button type="button" class="fstats-btn" data-don-log="${esc(camp.id)}" style="padding:4px 10px;font-size:.875rem">📒 سجل المساهمات (${campDons(camp).length})</button>` : ''}
                    <button type="button" class="fstats-btn" data-share-camp="${esc(camp.id)}" style="padding:4px 10px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700">
                      📲 مشاركة بالواتساب
                    </button>
                  </div>
                </div>
              `;
            }).join('') : `
              <div style="text-align:center;padding:32px 10px;color:var(--mut)">
                <div style="font-size:2rem;margin-bottom:8px">🤝</div>
                <div>لا توجد مبادرات بعد — يضيف المالك أو المحرر أول مبادرة تكافلية.</div>
              </div>
            `}
          </div>
        </div>

        <!-- Footer Actions -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px">
          <span style="font-size:.875rem;color:var(--mut)">* تصرف التبرعات والمساهمات بإشراف مجلس الأسرة وأمين الصندوق بعد تعيينه.</span>
        </div>
      </div>
    `;

    showInfo(html);
    if (ctl) bindFundTrust(ctl, renderModal);
    const qBtn = $('#btn-qatiya'); if (qBtn) qBtn.onclick = () => openQatiyaModal();

    // Copy IBAN — الحساب الحقيقي الذي حدده المالك/المحرر فقط
    const ibanBtn = $('#btn-copy-iban');
    if (ibanBtn && fundAccount) {
      ibanBtn.onclick = () => {
        copyText(fundAccount.iban, '✅ تم نسخ رقم الآيبان (IBAN) بنجاح!');
      };
    }

    // Manage fund viewers — المالك فقط: أمين الصندوق + حتى مطلعين إضافيين (المجموع 3 مع الأمين)
    const viewersBtn = $('#btn-fund-viewers');
    if (viewersBtn) {
      viewersBtn.onclick = () => {
        const v = readFundViewers();
        const memOpts = [['', '— اختر من أفراد الشجرة —'], ...[...S.members].sort(byName).map(m => [m.id, cardLongName(m)])];
        openForm('👁️ إدارة المطّلعين على تفاصيل الصندوق', [
          { k: 'treasurerId', label: 'أمين الصندوق (يرى التفاصيل)', type: 'select', opts: memOpts, val: v.treasurerId || '' },
          { k: 'viewer2', label: 'مطّلع إضافي (اختياري)', type: 'select', opts: memOpts, val: (v.extraIds || [])[0] || '' },
          { k: 'viewer3', label: 'مطّلع إضافي ثانٍ (اختياري)', type: 'select', opts: memOpts, val: (v.extraIds || [])[1] || '' }
        ], async d => {
          const extraIds = [d.viewer2, d.viewer3].filter(x => x && x !== d.treasurerId);
          localStorage.setItem('almatarid_fund_viewers', JSON.stringify({ treasurerId: d.treasurerId || '', extraIds }));
          toast('✅ تم حفظ المطّلعين على تفاصيل الصندوق');
          renderModal();
        });
      };
    }

    // Set/edit fund account (owner/editor only) — آيبان سعودي 24 خانة يبدأ بـ SA
    const setAccBtn = $('#btn-set-account');
    if (setAccBtn) {
      setAccBtn.onclick = async () => {
        await familyPull('fund_account'); fundAccount = readAccount(); /* fix25: النموذج يُعبّأ بآخر حساب على الخادم */
        openForm('🏛️ تحديد حساب الصندوق البنكي', [
          { k: 'bank', label: 'البنك', req: true, val: fundAccount ? fundAccount.bank : 'مصرف الراجحي' },
          { k: 'name', label: 'اسم الحساب', req: true, val: fundAccount ? fundAccount.name : 'صندوق أسرة آل مطارد التكافلي' },
          { k: 'iban', label: 'رقم الآيبان (24 خانة يبدأ بـ SA)', req: true, val: fundAccount ? fundAccount.iban : '' }
        ], async d => {
          const iban = (d.iban || '').replace(/\s+/g, '').toUpperCase();
          if (!/^SA\d{22}$/.test(iban)) throw new Error('الآيبان السعودي 24 خانة: SA ثم 22 رقماً');
          fundAccount = { bank: (d.bank || '').trim(), name: (d.name || '').trim(), iban };
          localStorage.setItem('almatarid_fund_account', JSON.stringify(fundAccount));
          toast('✅ تم حفظ حساب الصندوق بنجاح!');
          renderModal();
        });
      };
    }

    // زر طلب المساندة أُزيل مؤقتاً: كان يجمع الاسم والجوال ثم يعرض «تم الاستلام» دون تخزين أو إرسال — يعود مع البناء المشترك حيث تصل الطلبات فعلاً إلى أمين الصندوق.

    // Add campaign (owner/editor only)
    const addCampBtn = $('#btn-add-campaign');
    if (addCampBtn) {
      addCampBtn.onclick = () => {
        openForm('➕ إضافة مبادرة تكافلية', [
          { k: 'title', label: 'عنوان المبادرة', req: true, val: '' },
          { k: 'desc', label: 'وصف المبادرة', type: 'area', req: true, val: '' },
          { k: 'targetAmount', label: 'الهدف (ريال سعودي)', type: 'number', req: true, val: '' }
        ], async d => {
          const target = parseFloat(d.targetAmount);
          if (isNaN(target) || target <= 0) throw new Error('أدخل هدفاً صحيحاً أكبر من صفر');
          const camp = { id: 'camp_user_' + Date.now(), title: (d.title || '').trim(), targetAmount: target, raisedAmount: 0, status: 'active', desc: (d.desc || '').trim() };
          famAdd(CAMPS, camp, allCampaigns);
          toast('✅ تمت إضافة المبادرة بنجاح!');
          renderModal();
        });
      };
    }

    // Edit campaign — نفس نموذج الإضافة معبّأً (المالك/المحرر/صاحب صلاحية الأعضاء)
    document.querySelectorAll('[data-edit-camp]').forEach(btn => {
      btn.onclick = () => {
        const camp = allCampaigns.find(c => c.id === btn.dataset.editCamp);
        if (!camp) return;
        const seen = { ...camp };
        openForm('✏️ تعديل المبادرة التكافلية', [
          { k: 'title', label: 'عنوان المبادرة', req: true, val: camp.title },
          { k: 'desc', label: 'وصف المبادرة', type: 'area', req: true, val: camp.desc },
          { k: 'targetAmount', label: 'الهدف (ريال سعودي)', type: 'number', req: true, val: camp.targetAmount }
        ], async d => {
          const target = parseFloat(d.targetAmount);
          if (isNaN(target) || target <= 0) throw new Error('أدخل هدفاً صحيحاً أكبر من صفر');
          famEdit(CAMPS, seen.id, x => famPatch(x, seen, { title: (d.title || '').trim(), desc: (d.desc || '').trim(), targetAmount: target }), allCampaigns);
          toast('✅ تم تعديل المبادرة'); renderModal();
        });
      };
    });

    // Record Donation
    document.querySelectorAll('[data-record-don]').forEach(btn => {
      btn.onclick = async () => {
        const cid = btn.dataset.recordDon;
        const camp = allCampaigns.find(c => c.id === cid);
        if (!camp) return;
        const dn = await promptDlg('اسم المساهم لرسالة الشكر (لا يُحفظ، فالسجل يحفظ المبلغ والتاريخ فقط):');
        if (dn === null) return; /* fix14: «إلغاء» يُلغي — كان يتابع إلى المبلغ باسم «فاعل خير» */
        const donator = dn.trim() || 'فاعل خير من الأسرة';
        const amtStr = await promptDlg(`المبلغ المحول لمبادرة «${camp.title}» (بالريال السعودي):`, '500');
        if (!amtStr) return;
        const amt = parseFloat(amtStr);
        if (isNaN(amt) || amt <= 0) {
          toast('يرجى إدخال مبلغ صحيح');
          return;
        }

        /* fix14: المجموع عدّاد مشترك — يُسحب من الخادم قبل الإضافة فلا تمحو نسخةُ الجهاز القديمة مساهمات سُجّلت بعد فتحها */
        await familyPull('fund_campaigns');
        const cur = famDo(() => famEdit(CAMPS, cid, x => { x.raisedAmount = (Number(x.raisedAmount) || 0) + amt; x['don_' + Date.now()] = { a: amt, t: new Date().toISOString() }; }, allCampaigns)); /* fix83: كل دفعة مفتاح مستقل، فلا تمحو دفعةٌ من جهاز آخر أختها */
        if (!cur) return;
        toast(`جزاك الله خيراً يا ${donator}، سُجّلت ${amt.toLocaleString(dloc('ar-SA'))} ر.س (المجموع ${cur.raisedAmount.toLocaleString(dloc('ar-SA'))}) — تقبّل الله مساهمتك المباركة! 🤲`);
        renderModal();
      };
    });

    document.querySelectorAll('[data-don-log]').forEach(btn => { btn.onclick = () => openDonLog(btn.dataset.donLog); });

    // Share Campaign WhatsApp
    document.querySelectorAll('[data-share-camp]').forEach(btn => {
      btn.onclick = () => {
        const cid = btn.dataset.shareCamp;
        const camp = allCampaigns.find(c => c.id === cid);
        if (camp) {
          const msg = `🤝 *مبادرة صندوق أسرة آل مطارد التكافلي:*\n*${camp.title}*\n\n${camp.desc}\n\n${isFundPrivileged() && camp.targetAmount != null ? `المحصل: ${(camp.raisedAmount || 0).toLocaleString(dloc('ar-SA'))} ر.س من أصل ${camp.targetAmount.toLocaleString(dloc('ar-SA'))} ر.س` : `نسبة الإنجاز: ${camp.targetAmount > 0 ? Math.min(100, Math.round(((camp.raisedAmount || 0) / camp.targetAmount) * 100)) : (typeof camp.pct === 'number' ? camp.pct : 100)}%`}\n\n— عبر شجرة أسرة آل مطارد:\n${window.location.href}`;
          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
        }
      };
    });
  }

  renderModal();
  if (!CFG.DEMO) fundCtlLoad().then(() => { if (document.querySelector('#profile[open] .fund-wrap:not(.qatiya-wrap)')) renderModal(); }); /* حكم الخادم الأحدث في الأمانة */
}

/* ---------- 97ب) أمانة الصندوق والقطّية السنوية (fix05 — SQL 19) ---------- */
const FUND_AUDIT_AR = { owner_assign: 'عيّن المالك أمين الصندوق', owner_emergency_assign: '⚠️ تعيين طارئ من المالك (حساب الأمين السابق معطّل)', transfer: 'نقل الأمين الأمانة', access_owner_on: 'حدّث الأمين المطّلعين وسمح للمالك بالاطلاع', access_owner_off: 'حدّث الأمين المطّلعين (المالك لا يطّلع)' };
function fundTrustHtml(c) {
  const me = c.me;
  const who = c.has_treasurer
    ? `🔐 الصندوق والقطّية بيد أمين الصندوق: <b>${esc(c.treasurer_name || '—')}</b>${c.treasurer_active ? '' : ' <span style="color:#f87171">(حسابه معطّل)</span>'}`
    : '🔐 لم يُعيَّن أمين للصندوق بعد — يعيّنه المالك مرة واحدة، ثم يصبح الصندوق بيد الأمين وحده.';
  const mine = me === 'treasurer' ? 'أنت أمين الصندوق' : me === 'viewer' ? 'أنت مطّلع (قراءة فقط)' : me === 'owner_view' ? 'سمح لك الأمين بالاطلاع (قراءة فقط)' : '';
  const btn = (id, label) => `<button type="button" class="fstats-btn" id="${id}" style="padding:4px 10px;font-size:.875rem">${label}</button>`;
  const btns = [me === 'treasurer' && btn('btn-fund-access', '👁️ المطّلعون واطلاع المالك'), me === 'treasurer' && btn('btn-fund-transfer', '🔁 نقل الأمانة'),
    c.can_assign && me !== 'treasurer' && btn('btn-fund-assign', c.has_treasurer ? '⚠️ تعيين أمين بدل المعطّل' : '🔐 تعيين أمين الصندوق')].filter(Boolean).join('');
  const aud = (c.audit || []).map(a => `<li>${esc(dayHj(a.at))} — ${esc(FUND_AUDIT_AR[a.action] || a.action)}${a.name ? ': ' + esc(a.name) : ''}</li>`).join('');
  return `<div class="fund-trust" style="border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px">
    <div style="font-size:.875rem;line-height:1.6">${who}${mine ? ` · <span style="color:var(--gold)">${mine}</span>` : ''}</div>
    ${btns ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>` : ''}
    ${aud ? `<details style="font-size:.875rem;color:var(--mut)"><summary>سجل الأمانة (يراه كل أفراد الأسرة)</summary><ul style="margin:4px 0;padding-inline-start:18px">${aud}</ul></details>` : ''}
  </div>`;
}
function bindFundTrust(c, rerender) {
  const users = (c.users || []).map(u => [u.id, u.name + (u.title ? ' — ' + u.title : '')]);
  const after = async () => { await fundCtlLoad(); await loadFamilyState(); rerender(); };
  const acc = $('#btn-fund-access');
  if (acc) acc.onclick = () => {
    const opts = [['', '— بلا —'], ...users], v = (c.viewers || []).map(x => x.id);
    openForm('👁️ المطّلعون على الصندوق والقطّية (قراءة فقط)', [
      { k: 'v1', label: 'مطّلع', type: 'select', opts, val: v[0] || '' },
      { k: 'v2', label: 'مطّلع ثانٍ', type: 'select', opts, val: v[1] || '' },
      { k: 'v3', label: 'مطّلع ثالث', type: 'select', opts, val: v[2] || '' },
      { k: 'ov', label: 'هل يطّلع مالك الموقع على التفاصيل؟', type: 'select', opts: [['0', 'لا — لا يرى المالك المبالغ ولا القطّية'], ['1', 'نعم — قراءة فقط']], val: c.owner_view ? '1' : '0' }
    ], async d => {
      const ids = [...new Set([d.v1, d.v2, d.v3].filter(Boolean))];
      const r = await rpc('secure_set_fund_access', { p_passcode: S.code, p_viewer_ids: ids, p_owner_view: d.ov === '1' });
      if (!r || r.success === false) throw new Error((r && r.message) || 'تعذر الحفظ');
      toast('✅ حُفظت صلاحيات الاطلاع'); await after();
    });
  };
  const tr = $('#btn-fund-transfer');
  if (tr) tr.onclick = () => openForm('🔁 نقل أمانة الصندوق', [{ k: 'u', label: 'الأمين الجديد (حساب مستخدم مفعّل)', type: 'select', opts: [['', '— اختر —'], ...users], val: '' }], async d => {
    if (!d.u) throw new Error('اختر الأمين الجديد');
    if (!(await confirmDlg('بعد النقل لن ترى الصندوق ولا القطّية إلا إن أضافك الأمين الجديد مطّلعاً. متابعة؟'))) throw new Error('لم تُنقل الأمانة'); /* fix26: كان النموذج يُغلق بلا رسالة */
    const r = await rpc('secure_set_fund_treasurer', { p_passcode: S.code, p_user_id: d.u });
    if (!r || r.success === false) throw new Error((r && r.message) || 'تعذر النقل');
    toast('✅ نُقلت الأمانة'); await after();
  });
  const as = $('#btn-fund-assign');
  if (as) as.onclick = () => verifyOwner2FA(() => openForm(c.has_treasurer ? '⚠️ تعيين أمين بدل الحساب المعطّل' : '🔐 تعيين أمين الصندوق', [
    { k: 'raw', type: 'raw', html: `<p style="font-size:.875rem;color:var(--mut);line-height:1.6;margin:0">بعد التعيين يصبح الصندوق والقطّية بيد الأمين وحده، ولا ترى التفاصيل إلا إن سمح لك. التعيين يُسجل ويراه كل أفراد الأسرة.</p>` },
    { k: 'u', label: 'الأمين (حساب مستخدم مفعّل)', type: 'select', opts: [['', '— اختر —'], ...users], val: '' }
  ], async d => {
    if (!d.u) throw new Error('اختر الأمين');
    await op('secure_set_fund_treasurer', { p_passcode: S.code, p_user_id: d.u }, () => {});
    toast('✅ عُيّن أمين الصندوق'); await after();
  }));
}
const QATIYA_KEY = 'almatarid_fund_qatiya';
const qatiyaRead = () => {
  const q = familyRead(QATIYA_KEY, null), d = q && typeof q === 'object' && !Array.isArray(q) ? q : {};
  const o = { amount: Number(d.amount) || 0, year: d.year || '', due: d.due || '', receiver: { name: '', phone: '', iban: '', ...(d.receiver || {}) }, payers: objs(d.payers), history: objs(d.history) };
  qatiyaSeen.set(o, famObjSig({ ...o, amount: o.amount || null })); return o;
};
const qatiyaSeen = new WeakMap(); /* fix25: بصمة ما قرأته النافذة — نافذة مفتوحة منذ مدة تكتب ما غيّرته هي فقط، لا نسختها القديمة كاملة */
const qatiyaSave = q => { try { localStorage.setItem(QATIYA_KEY, JSON.stringify(famMergeQatiya(qatiyaSeen.get(q), { ...q, updatedAt: Date.now() }, familyRead(QATIYA_KEY, null)))); qatiyaSeen.set(q, famObjSig({ ...q, amount: q.amount || null })); return true; } catch (e) { console.warn('[almatarid]', e); toast('⚠️ تعذر الحفظ — مساحة الجهاز ممتلئة'); return false; } };
/* جوال سعودي → 9665xxxxxxxx (وإلا '') */
const saPhone = s => { let p = String(s || '').replace(/\D/g, ''); if (p.startsWith('00')) p = p.slice(2); if (/^05\d{8}$/.test(p)) p = '966' + p.slice(1); else if (/^5\d{8}$/.test(p)) p = '966' + p; return /^9665\d{8}$/.test(p) ? p : ''; };
const qatiyaDuePassed = q => { if (!q.due) return false; const d = new Date(q.due + 'T23:59:59'); return !isNaN(d) && Date.now() > d.getTime(); };
/* الحالة: مسدَّد/متأخر/معفى محفوظة؛ وبلا حالة: متأخر بعد موعد السداد، و«لم يُسدَّد» قبله */
const qatiyaStatus = (q, p) => ['paid', 'late', 'exempt'].includes(p.status) ? p.status : (qatiyaDuePassed(q) ? 'late' : 'due');
const qatiyaAmt = (q, p) => p.amount !== undefined && p.amount !== null && p.amount !== '' && !isNaN(Number(p.amount)) ? Number(p.amount) : q.amount;
const qatiyaName = p => p.name || (S.byId.get(p.member_id) ? cardLongName(S.byId.get(p.member_id)) : '—');
function qatiyaMsg(q, p) {
  const r = q.receiver, late = qatiyaStatus(q, p) === 'late';
  return [`السلام عليكم ورحمة الله وبركاته ${qatiyaName(p).split(' ')[0]}،`,
    `تذكير كريم بالقطّية السنوية لأسرة آل مطارد${q.year ? ' لعام ' + q.year : ''}:`,
    `• المبلغ: ${qatiyaAmt(q, p).toLocaleString(dloc('ar-SA'))} ريال`,
    q.due ? `• موعد السداد: ${dateShow(q.due)}` : '', r.name ? `• المستلم: ${r.name}` : '', r.iban ? `• الآيبان: ${r.iban}` : '', r.phone ? `• جوال المستلم: ${r.phone}` : '',
    late ? 'نأمل التكرم بالسداد، فقد تجاوز موعد الاستحقاق.' : '', 'جزاكم الله خيراً وبارك فيكم 🤝'].filter(Boolean).join('\n');
}
const qatiyaWa = (q, p) => `https://wa.me/${saPhone(p.phone)}?text=${encodeURIComponent(qatiyaMsg(q, p))}`;
const QST = { paid: ['✅ مسدَّد', '#22c55e'], late: ['⏰ متأخر', '#ef4444'], exempt: ['🤝 معفى', '#94a3b8'], due: ['⏳ لم يُسدَّد', 'var(--gold)'] };
function openQatiyaModal(filter = 'all') {
  if (!familyPrivateOk()) { toast('القطّية بيد أمين الصندوق — لا صلاحية اطلاع'); return; }
  const W = familyPrivateWriteOk('fund_qatiya');
  const q = qatiyaRead();
  const rows = q.payers.map((p, i) => ({ p, i, st: qatiyaStatus(q, p) }));
  const cnt = s => rows.filter(r => r.st === s).length;
  const sum = rs => rs.reduce((s, r) => s + qatiyaAmt(q, r.p), 0);
  const expected = sum(rows.filter(r => r.st !== 'exempt')), collected = sum(rows.filter(r => r.st === 'paid'));
  const late = rows.filter(r => r.st === 'late');
  const shown = filter === 'all' ? rows : rows.filter(r => r.st === filter);
  const n = x => Number(x || 0).toLocaleString(dloc('ar-SA'));
  const b = (attr, label, extra = '') => `<button type="button" class="fstats-btn" ${attr} style="padding:4px 9px;font-size:.875rem;${extra}">${label}</button>`;
  const html = `
    <div class="fund-wrap qatiya-wrap" style="max-width:800px;text-align:start;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-bottom:1.5px solid var(--gold);padding-bottom:8px">
        <h2 style="margin:0;font-size:1.1rem;color:var(--gold)">📅 القطّية السنوية${q.year ? ' — ' + esc(q.year) : ''}</h2>
        ${b('id="q-back"', '↩ الصندوق')}
      </div>
      <div class="fund-bank-card" style="display:flex;flex-direction:column;gap:4px;font-size:.875rem">
        <div>المبلغ المعتاد: <b>${n(q.amount)} ريال</b> · موعد السداد: <b>${esc(q.due ? dateShow(q.due) : 'لم يُحدد')}</b>${qatiyaDuePassed(q) ? ' <span style="color:#f87171">(انقضى)</span>' : ''}</div>
        <div>المستلم: <b>${esc(q.receiver.name || 'لم يُحدد')}</b>${q.receiver.phone ? ` · <span dir="ltr">${esc(q.receiver.phone)}</span>` : ''}${q.receiver.iban ? ` · <span dir="ltr" style="font-family:monospace">${esc(q.receiver.iban)}</span>` : ''}</div>
        ${W ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${b('id="q-settings"', '✏️ تعديل الإعدادات')}${b('id="q-cycle"', '🔄 دورة جديدة')}</div>` : ''}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px">
        ${['paid', 'late', 'exempt', 'due'].map(s => `<div class="fund-stat-box"><div style="font-size:1.1rem;font-weight:700;color:${QST[s][1]}">${cnt(s)}</div><div style="font-size:.875rem;color:var(--mut)">${QST[s][0]}</div></div>`).join('')}
        <div class="fund-stat-box"><div style="font-size:1rem;font-weight:700;color:var(--gold)">${n(collected)} / ${n(expected)}</div><div style="font-size:.875rem;color:var(--mut)">المحصل من المستحق (ريال)</div></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${[['all', 'الكل'], ['late', 'المتأخرون'], ['due', 'لم يُسدَّد'], ['paid', 'المسدِّدون'], ['exempt', 'المعفون']].map(([k, l]) => b(`data-qf="${k}"`, l, filter === k ? 'background:var(--gold);color:#0f172a;font-weight:700' : '')).join('')}
      </div>
      ${W ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
        ${b('id="q-add"', '➕ إضافة مكلَّف')}${b('id="q-add-all"', '👥 إضافة كل الأحياء الذكور')}
        ${b('id="q-bulk"', `📲 تذكير المتأخرين (${late.length})`, 'background:#25d366;color:#0f172a;font-weight:700')}
      </div>` : `<p style="font-size:.875rem;color:var(--mut);margin:0">للاطلاع فقط — التعديل والتذكير لأمين الصندوق.</p>`}
      <div style="display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow-y:auto">
        ${shown.length ? shown.map(({ p, i, st }) => `
          <div class="fund-campaign-card" style="display:flex;flex-direction:column;gap:6px">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
              <b style="font-size:.88rem">${esc(qatiyaName(p))}</b>
              <span class="fnews-tag" style="color:${QST[st][1]};border:1px solid ${QST[st][1]}">${QST[st][0]}</span>
            </div>
            <div style="font-size:.875rem;color:var(--mut);display:flex;gap:10px;flex-wrap:wrap">
              <span>المبلغ: <b style="color:var(--txt)">${n(qatiyaAmt(q, p))}</b></span>
              ${p.phone ? `<span dir="ltr">${esc(p.phone)}</span>` : '<span>بلا جوال</span>'}
              ${p.paidAt && st === 'paid' ? `<span>سُدِّد: ${esc(dateShow(p.paidAt))}</span>` : ''}
              ${p.remindedAt ? `<span>آخر تذكير: ${esc(dayHj(p.remindedAt))}</span>` : ''}
              ${p.note ? `<span>${esc(p.note)}</span>` : ''}
            </div>
            ${W ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
              ${st !== 'paid' ? b(`data-qs="${i}:paid"`, '✅ مسدَّد') : ''}${st !== 'late' ? b(`data-qs="${i}:late"`, '⏰ متأخر') : ''}${st !== 'exempt' ? b(`data-qs="${i}:exempt"`, '🤝 معفى') : ''}${p.status ? b(`data-qs="${i}:"`, '↺ بلا حالة') : ''}
              ${(st === 'late' || st === 'due') && saPhone(p.phone) ? `<a class="fstats-btn" data-qw="${i}" href="${esc(qatiyaWa(q, p))}" target="_blank" rel="noopener" style="padding:4px 9px;font-size:.875rem;background:#25d366;color:#0f172a;font-weight:700;text-decoration:none;display:inline-flex;align-items:center">📲 تذكير واتساب</a>` : ''}
              ${b(`data-qe="${i}"`, '✏️ تعديل')}${b(`data-qd="${i}"`, '🗑️')}
            </div>` : ''}
          </div>`).join('') : `<div style="text-align:center;padding:24px;color:var(--mut)">${q.payers.length ? 'لا أحد في هذا التصنيف.' : 'لم يُضف مكلَّفون بعد' + (W ? ' — ابدأ بـ«➕ إضافة مكلَّف».' : '.')}</div>`}
      </div>
    </div>`;
  showInfo(html);
  const save = () => qatiyaSave(q);
  const re = (f = filter) => openQatiyaModal(f);
  $('#q-back').onclick = () => openFamilyFundModal();
  document.querySelectorAll('[data-qf]').forEach(x => { x.onclick = () => re(x.dataset.qf); });
  if (!W) return;
  const payerForm = (p, title) => openForm(title, [
    ...(p ? [] : [{ k: 'm', label: 'الفرد (من الشجرة)', type: 'select', opts: [['', '— اختر —'], ...[...S.members].filter(m => !q.payers.some(x => x.member_id === m.id)).sort(byName).map(m => [m.id, cardLongName(m)])], val: '' }]),
    { k: 'phone', label: 'جوال الواتساب (05xxxxxxxx)', val: p ? p.phone || '' : '' },
    { k: 'amount', label: `المبلغ (فارغ = المعتاد ${q.amount})`, type: 'number', val: p && p.amount != null ? p.amount : '' },
    { k: 'note', label: 'ملاحظة (اختياري)', val: p ? p.note || '' : '' }
  ], async d => {
    const phone = String(d.phone || '').trim();
    if (phone && !saPhone(phone)) throw new Error('الجوال السعودي: 05xxxxxxxx أو 9665xxxxxxxx');
    if (d.amount !== '' && d.amount != null && (isNaN(Number(d.amount)) || Number(d.amount) < 0)) throw new Error('المبلغ رقم صفر فأكثر');
    const fields = { phone, amount: d.amount === '' || d.amount == null ? null : Number(d.amount), note: String(d.note || '').trim().slice(0, 200) };
    if (p) Object.assign(p, fields);
    else {
      const m = S.byId.get(d.m); if (!m) throw new Error('اختر الفرد من الشجرة');
      q.payers.push({ member_id: m.id, name: cardLongName(m), status: '', ...fields });
    }
    if (save()) { toast('✅ حُفظ'); re(); }
  });
  $('#q-add').onclick = () => payerForm(null, '➕ إضافة مكلَّف بالقطّية');
  /* fix83: «كل الأحياء الذكور» كانت تضيف الأطفال */
  $('#q-add-all').onclick = () => openForm('👥 إضافة الأحياء الذكور', [
    { k: 'min', label: 'العمر الأدنى بالسنوات الهجرية', type: 'number', req: true, val: '18' },
    { k: 'unk', label: 'من لا يُعرف عام ميلاده', type: 'select', opts: [['0', 'لا تُضفه، أضيفه بنفسي إن لزم'], ['1', 'أضفه']], val: '0' }
  ], async d => {
    const min = +d.min; if (!(min >= 0 && min <= 100)) throw new Error('اكتب عمراً بين 0 و100');
    const pool = S.members.filter(m => m.gender === 'male' && m.is_alive !== false && !q.payers.some(x => x.member_id === m.id)), age = m => { const y = birthHy(m); return y ? isoH(isoToday()).y - y : null; };
    const add = pool.filter(m => { const y = age(m); return y == null ? d.unk === '1' : y >= min; }), young = pool.filter(m => { const y = age(m); return y != null && y < min; }).length, unk = pool.filter(m => age(m) == null).length;
    if (!add.length) throw new Error(`لا أحد يُضاف: ${young} أصغر من ${min}، و${unk} بلا عام ميلاد`);
    add.forEach(m => q.payers.push({ member_id: m.id, name: cardLongName(m), status: '', phone: '', amount: null, note: '' }));
    if (!save()) throw new Error('تعذر الحفظ'); toast(`✅ أُضيف ${add.length}${young ? `، واستُبعد ${young} أصغر من ${min}` : ''}${unk && d.unk !== '1' ? `، و${unk} بلا عام ميلاد` : ''}`); re();
  }, 'إضافة');
  $('#q-settings').onclick = () => openForm('✏️ إعدادات القطّية', [
    { k: 'year', label: 'السنة/الدورة (مثال 1447)', req: true, val: q.year },
    { k: 'amount', label: 'المبلغ المعتاد للفرد (ريال)', type: 'number', req: true, val: q.amount || '' },
    { k: 'due', label: 'موعد السداد', type: 'cal', sys: 'g', val: q.due },
    { k: 'rname', label: 'المستلم (الاسم)', val: q.receiver.name },
    { k: 'rphone', label: 'جوال المستلم (اختياري)', val: q.receiver.phone },
    { k: 'riban', label: 'آيبان الاستلام (اختياري، SA + 22 رقماً)', val: q.receiver.iban }
  ], async d => {
    const amount = Number(d.amount), iban = String(d.riban || '').replace(/\s+/g, '').toUpperCase(), rphone = String(d.rphone || '').trim();
    if (isNaN(amount) || amount < 0) throw new Error('المبلغ رقم صفر فأكثر');
    if (iban && !/^SA\d{22}$/.test(iban)) throw new Error('الآيبان السعودي: SA ثم 22 رقماً');
    if (rphone && !saPhone(rphone)) throw new Error('جوال المستلم: 05xxxxxxxx');
    if (d.due && !/^\d{4}-\d{2}-\d{2}$/.test(d.due)) throw new Error('موعد السداد تاريخ صحيح');
    Object.assign(q, { year: String(d.year || '').trim().slice(0, 20), amount, due: d.due || '', receiver: { name: String(d.rname || '').trim().slice(0, 80), phone: rphone, iban } });
    if (save()) { toast('✅ حُفظت الإعدادات'); re(); }
  });
  $('#q-cycle').onclick = async () => {
    const y = await promptDlg('السنة/الدورة الجديدة (تُحفظ خلاصة الحالية في السجل وتُصفَّر الحالات، ويبقى المكلَّفون وجوالاتهم):', '');
    if (!y) return;
    q.history = [{ year: q.year, payers: q.payers.length, paid: cnt('paid'), collected, expected, closedAt: new Date().toISOString().slice(0, 10) }, ...q.history].slice(0, 30);
    q.year = String(y).trim().slice(0, 20); q.due = '';
    q.payers.forEach(p => { p.status = ''; delete p.paidAt; delete p.remindedAt; });
    if (save()) { toast('✅ بدأت دورة جديدة — حدّد موعد السداد من الإعدادات'); re('all'); }
  };
  document.querySelectorAll('[data-qs]').forEach(x => { x.onclick = () => {
    const [i, s] = x.dataset.qs.split(':'), p = q.payers[+i]; if (!p) return;
    p.status = s; if (s === 'paid') p.paidAt = new Date().toISOString().slice(0, 10); else delete p.paidAt;
    if (save()) re();
  }; });
  document.querySelectorAll('[data-qe]').forEach(x => { x.onclick = () => { const p = q.payers[+x.dataset.qe]; if (p) payerForm(p, '✏️ تعديل: ' + qatiyaName(p)); }; });
  document.querySelectorAll('[data-qd]').forEach(x => { x.onclick = async () => {
    const p = q.payers[+x.dataset.qd]; if (!p) return;
    if (!(await confirmDlg(`حذف ${qatiyaName(p)} من قائمة القطّية؟`))) return;
    q.payers.splice(+x.dataset.qd, 1); if (save()) re();
  }; });
  document.querySelectorAll('[data-qw]').forEach(x => { x.onclick = () => { const p = q.payers[+x.dataset.qw]; if (p) { p.remindedAt = Date.now(); save(); setTimeout(() => re(), 300); } }; });
  $('#q-bulk').onclick = () => openQatiyaBulk();
}
/* تذكير المتأخرين فقط: واتساب لا يرسل لعدة أرقام دفعة واحدة — زر «التالي» يفتح محادثة كل متأخر برسالته الجاهزة بالدور */
function openQatiyaBulk() {
  if (!familyPrivateWriteOk('fund_qatiya')) return;
  const q = qatiyaRead();
  const late = q.payers.map((p, i) => ({ p, i })).filter(r => qatiyaStatus(q, r.p) === 'late');
  const withPhone = late.filter(r => saPhone(r.p.phone)), noPhone = late.filter(r => !saPhone(r.p.phone));
  let k = withPhone.findIndex(r => !r.p.remindedAt || Date.now() - r.p.remindedAt > 864e5); if (k < 0) k = 0;
  const html = `
    <div class="fund-wrap qatiya-wrap" style="max-width:640px;text-align:start;display:flex;flex-direction:column;gap:10px">
      <h2 style="margin:0;font-size:1.05rem;color:var(--gold)">📲 تذكير المتأخرين بالقطّية (${late.length})</h2>
      <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">واتساب لا يسمح بإرسال جماعي من الموقع؛ اضغط «التالي» ليفتح محادثة كل متأخر برسالته الجاهزة، ثم اضغط إرسال في واتساب. المسدِّدون والمعفون ومن لم يحن موعده لا يظهرون هنا.</p>
      ${withPhone.length ? `<button type="button" class="fstats-btn" id="qb-next" style="background:#25d366;color:#0f172a;font-weight:700;padding:10px;font-size:.9rem"></button>` : '<p style="margin:0;color:var(--mut)">لا متأخر بجوال.</p>'}
      <ol style="margin:0;padding-inline-start:20px;font-size:.875rem;display:flex;flex-direction:column;gap:4px">
        ${withPhone.map((r, j) => `<li data-qbi="${j}">${esc(qatiyaName(r.p))} — <a href="${esc(qatiyaWa(q, r.p))}" target="_blank" rel="noopener" data-qbw="${j}">فتح المحادثة</a> <span class="qb-st" style="color:var(--mut)">${r.p.remindedAt ? '· ذُكِّر ' + esc(dayHj(r.p.remindedAt)) : ''}</span></li>`).join('')}
      </ol>
      ${noPhone.length ? `<p style="margin:0;font-size:.875rem;color:#f87171">بلا جوال (${noPhone.length}): ${noPhone.map(r => esc(qatiyaName(r.p))).join('، ')} — أضف جوالاتهم من «✏️ تعديل».</p>` : ''}
      <button type="button" class="fstats-btn" id="qb-back">↩ القطّية</button>
    </div>`;
  showInfo(html);
  const mark = j => { const r = withPhone[j]; if (!r) return; r.p.remindedAt = Date.now(); qatiyaSave(q); const st = document.querySelector(`[data-qbi="${j}"] .qb-st`); if (st) st.textContent = '· ✅ فُتحت الآن'; };
  const nb = $('#qb-next');
  const label = () => { if (nb) nb.textContent = k < withPhone.length ? `📲 التالي: ${qatiyaName(withPhone[k].p)} (${k + 1}/${withPhone.length})` : '✅ انتهت القائمة'; };
  label();
  if (nb) nb.onclick = () => { if (k >= withPhone.length) return; window.open(qatiyaWa(q, withPhone[k].p), '_blank', 'noopener'); mark(k); k++; label(); };
  document.querySelectorAll('[data-qbw]').forEach(a => { a.onclick = () => mark(+a.dataset.qbw); });
  $('#qb-back').onclick = () => openQatiyaModal('late');
}

/* ---------- 98) شجرة فارغة قابلة للطباعة والتعبئة يدوياً (فرع تجربة) ---------- */
function generateBlankTreeSvg(depth = 4, style = 'tree', rootName = '') {
  const width = 1100, height = 750;
  let elements = '';

  // Background & Decorative Borders
  elements += `
    <rect width="${width}" height="${height}" fill="#fffdfa" stroke="#b45309" stroke-width="6"/>
    <rect x="14" y="14" width="${width - 28}" height="${height - 28}" fill="none" stroke="#d97706" stroke-width="1.5" stroke-dasharray="6 3"/>
    <rect x="22" y="22" width="${width - 44}" height="${height - 44}" fill="none" stroke="#f59e0b" stroke-width="1"/>
    
    <!-- Ornate Corner Motifs -->
    <g fill="#b45309" opacity="0.8">
      <circle cx="34" cy="34" r="5"/><circle cx="${width - 34}" cy="34" r="5"/>
      <circle cx="34" cy="${height - 34}" r="5"/><circle cx="${width - 34}" cy="${height - 34}" r="5"/>
    </g>

    <!-- Header Banner -->
    <g transform="translate(${width / 2}, 65)" text-anchor="middle">
      <text y="-14" fill="#78350f" font-size="12" font-family="sans-serif">بِسْمِ اللَّـهِ الرَّحْمَـٰنِ الرَّحِيمِ</text>
      <text y="14" fill="#92400e" font-size="24" font-weight="bold" font-family="sans-serif">شَجَرَةُ نَسَبِ عَائِلَةِ آلِ مُطَارِدِ المُبَارَكَة</text>
      <text y="36" fill="#b45309" font-size="13" font-family="sans-serif">مُخَطَّطُ تَدْوِينِ الأَنْسَابِ وَصِلَةِ الأَرْحَامِ بِخَطِّ اليَدِ (${depth} أَجْيَال)</text>
      <line x1="-220" y1="46" x2="220" y2="46" stroke="#b45309" stroke-width="1.5"/>
    </g>
  `;

  if (style === 'tree') {
    // Hierarchical Tree
    const genCount = depth; // 3, 4, or 5
    const startY = 150;
    const endY = 620;
    const yStep = (endY - startY) / (genCount - 1);

    // Generation 1 (Root / Grandfather) at bottom or top (Ancestral tree with root at top)
    const genBoxes = [];

    // Gen 1 (1 root)
    genBoxes.push([{ x: width / 2, y: startY, w: 200, h: 54, label: 'الجد الأكبر / رأس الفرع', val: rootName }]);

    // Gen 2
    const g2Count = genCount >= 4 ? 3 : 2;
    const g2List = [];
    const g2Step = (width - 240) / (g2Count + 1);
    for (let i = 1; i <= g2Count; i++) {
      g2List.push({ x: 120 + i * g2Step, y: startY + yStep, w: 160, h: 50, label: `الابن / الجد (${i})` });
    }
    genBoxes.push(g2List);

    // Gen 3
    const g3Count = genCount === 5 ? 6 : (genCount === 4 ? 6 : 4);
    const g3List = [];
    const g3Step = (width - 160) / (g3Count + 1);
    for (let i = 1; i <= g3Count; i++) {
      g3List.push({ x: 80 + i * g3Step, y: startY + yStep * 2, w: 120, h: 48, label: `الحفيد (${i})` });
    }
    genBoxes.push(g3List);

    // Gen 4 (if depth >= 4)
    if (genCount >= 4) {
      const g4Count = genCount === 5 ? 12 : 8;
      const g4List = [];
      const g4Step = (width - 100) / (g4Count + 1);
      for (let i = 1; i <= g4Count; i++) {
        g4List.push({ x: 50 + i * g4Step, y: startY + yStep * 3, w: 90, h: 44, label: `ابن الحفيد` });
      }
      genBoxes.push(g4List);
    }

    // Gen 5 (if depth === 5)
    if (genCount === 5) {
      const g5Count = 16;
      const g5List = [];
      const g5Step = (width - 60) / (g5Count + 1);
      for (let i = 1; i <= g5Count; i++) {
        g5List.push({ x: 30 + i * g5Step, y: startY + yStep * 4, w: 60, h: 40, label: `الجيل 5` });
      }
      genBoxes.push(g5List);
    }

    // Draw connecting lines between generations
    for (let g = 0; g < genBoxes.length - 1; g++) {
      const parents = genBoxes[g];
      const children = genBoxes[g + 1];
      parents.forEach(p => {
        children.forEach(c => {
          if (Math.abs(p.x - c.x) < (width / parents.length) * 0.9) {
            elements += `<line x1="${p.x}" y1="${p.y + p.h / 2}" x2="${c.x}" y2="${c.y - c.h / 2}" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 2"/>`;
          }
        });
      });
    }

    // Draw boxes with handwriting dotted lines
    genBoxes.forEach(list => {
      list.forEach(box => {
        const bx = box.x - box.w / 2;
        const by = box.y - box.h / 2;
        elements += `
          <g>
            <rect x="${bx}" y="${by}" width="${box.w}" height="${box.h}" rx="6" fill="#ffffff" stroke="#92400e" stroke-width="1.5"/>
            <text x="${box.x}" y="${by + 14}" fill="#78350f" font-size="10" font-family="sans-serif" text-anchor="middle" font-weight="bold">${esc(box.label)}</text>
            <line x1="${bx + 8}" y1="${by + box.h * 0.55}" x2="${bx + box.w - 8}" y2="${by + box.h * 0.55}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 2"/>
            <line x1="${bx + 8}" y1="${by + box.h * 0.85}" x2="${bx + box.w - 8}" y2="${by + box.h * 0.85}" stroke="#cbd5e1" stroke-width="0.8" stroke-dasharray="2 2"/>
            ${box.val ? `<text x="${box.x}" y="${by + box.h * 0.6}" fill="#0f172a" font-size="12" font-family="sans-serif" text-anchor="middle" font-weight="bold">${esc(box.val)}</text>` : ''}
          </g>
        `;
      });
    });
  } else {
    // Heritage Fan Chart layout (Arc radial)
    const cx = width / 2, cy = 640;
    const rStart = 70;
    const rStep = 95;

    for (let g = 0; g < depth; g++) {
      const rInner = rStart + g * rStep;
      const rOuter = rInner + rStep;
      const count = Math.pow(2, g);
      const angleStep = Math.PI / count;

      for (let i = 0; i < count; i++) {
        const a1 = Math.PI - (i * angleStep);
        const a2 = a1 - angleStep;

        const x1 = cx + rInner * Math.cos(a1);
        const y1 = cy - rInner * Math.sin(a1);
        const x2 = cx + rOuter * Math.cos(a1);
        const y2 = cy - rOuter * Math.sin(a1);
        const x3 = cx + rOuter * Math.cos(a2);
        const y3 = cy - rOuter * Math.sin(a2);
        const x4 = cx + rInner * Math.cos(a2);
        const y4 = cy - rInner * Math.sin(a2);

        /* تسمية كل خلية وخط إرشاد منقّط للكتابة اليدوية — كانت خلايا المروحة فارغة تماماً */
        const midA = (a1 + a2) / 2, midR = (rInner + rOuter) / 2;
        const gx1 = cx + midR * Math.cos(a1), gy1 = cy - midR * Math.sin(a1);
        const gx2 = cx + midR * Math.cos(a2), gy2 = cy - midR * Math.sin(a2);
        const tx = cx + midR * Math.cos(midA), ty = cy - midR * Math.sin(midA);
        const rot = (midA * 180 / Math.PI) - 90;
        const cellLabel = (g === 0 && i === 0) ? rootName : `الجيل ${g + 1}`;
        elements += `
          <path d="M ${x1} ${y1} L ${x2} ${y2} A ${rOuter} ${rOuter} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${rInner} ${rInner} 0 0 0 ${x1} ${y1}" fill="${g % 2 === 0 ? '#ffffff' : '#fffbeb'}" stroke="#b45309" stroke-width="1.2"/>
          <path d="M ${gx1} ${gy1} A ${midR} ${midR} 0 0 1 ${gx2} ${gy2}" fill="none" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 2"/>
          <text x="${tx}" y="${ty}" fill="#78350f" font-size="${g === 0 ? 12 : 10}" font-family="sans-serif" text-anchor="middle" font-weight="bold" transform="rotate(${rot} ${tx} ${ty})">${esc(cellLabel)}</text>
        `;
      }
    }
  }

  // Footer Signature & Handwriting Record Block
  elements += `
    <g transform="translate(40, ${height - 50})" font-family="sans-serif" font-size="11" fill="#78350f">
      <text x="0" y="0">دُوّنت بخط اليد بواسطة: ................................................................</text>
      <text x="440" y="0">التاريخ: ...... / ...... / 144..هـ</text>
      <text x="700" y="0">الموقع / المدينة: ........................................</text>
      <text x="0" y="24" fill="#b45309" font-size="10">قال رسول الله ﷺ: «تَعَلَّمُوا مِنْ أَنْسَابِكُمْ مَا تَصِلُونَ بِهِ أَرْحَامَكُمْ»</text>
    </g>
  `;

  return enSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;max-width:1000px;display:block;margin:0 auto" id="blank-tree-svg-el">${elements}</svg>`);
}
function openBlankTreeModal() {
  let depth = 4;
  let style = 'tree'; // 'tree', 'fan'
  let rootName = S.roots[0] ? S.roots[0].full_name : (S.members[0] ? S.members[0].full_name : 'الجد الجامع لآل مطارد');

  function renderModal() {
    const svgCode = generateBlankTreeSvg(depth, style, rootName);

    const html = `
      <div class="blank-tree-wrap" style="max-width:920px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🖨️</span> شجرة فارغة قابلة للطباعة والتعبئة يدوياً (3–5 أجيال)
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          قالب شجرة نسب فارغ ومزخرف فائق الدقة مخصص للطباعة على ورق (A4 أو A3)، لتمكين الأبناء والأحفاد وكبار العائلة من تدوين أسماء الأجداد والآباء والأبناء بخط اليد وحفظها في إطار تذكاري.
        </p>

        <!-- Configuration Toolbar -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(15,23,42,.7);padding:8px 14px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:.875rem;color:var(--gold);font-weight:700">عدد الأجيال:</span>
            <button type="button" class="fstats-btn ${depth === 3 ? 'active' : ''}" id="btn-dep-3" style="padding:4px 10px;font-size:.875rem">3 أجيال</button>
            <button type="button" class="fstats-btn ${depth === 4 ? 'active' : ''}" id="btn-dep-4" style="padding:4px 10px;font-size:.875rem">4 أجيال (موصى به)</button>
            <button type="button" class="fstats-btn ${depth === 5 ? 'active' : ''}" id="btn-dep-5" style="padding:4px 10px;font-size:.875rem">5 أجيال</button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:.875rem;color:var(--gold);font-weight:700">نمط المخطط:</span>
            <button type="button" class="fstats-btn ${style === 'tree' ? 'active' : ''}" id="btn-sty-tree" style="padding:4px 10px;font-size:.875rem">🌳 شجرة هرمية</button>
            <button type="button" class="fstats-btn ${style === 'fan' ? 'active' : ''}" id="btn-sty-fan" style="padding:4px 10px;font-size:.875rem">🪭 مروحة دائرية</button>
          </div>
        </div>

        <!-- SVG Preview Container -->
        <div class="blank-tree-preview-box" id="blank-tree-print-area">
          ${svgCode}
        </div>

        <!-- Action Buttons -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" id="btn-print-blank" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              🖨️ طباعة فورية (Print A4 / A3)
            </button>
            <button type="button" class="fstats-btn" id="btn-dl-svg" style="padding:6px 14px;font-size:.875rem">
              📄 تنزيل كملف SVG متجهي
            </button>
            <button type="button" class="fstats-btn" id="btn-dl-png" style="padding:6px 14px;font-size:.875rem">
              💾 تنزيل صورة عالية الدقة (PNG)
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    // Bind controls
    $('#btn-dep-3').onclick = () => { depth = 3; renderModal(); };
    $('#btn-dep-4').onclick = () => { depth = 4; renderModal(); };
    $('#btn-dep-5').onclick = () => { depth = 5; renderModal(); };

    $('#btn-sty-tree').onclick = () => { style = 'tree'; renderModal(); };
    $('#btn-sty-fan').onclick = () => { style = 'fan'; renderModal(); };

    // Print action — عبر نافذة طباعة مخصصة تحمل الشجرة الفارغة (زر window.print() كان يطبع صفحة الشجرة خلف النافذة لأن CSS الطباعة يخفي الـ dialog)
    $('#btn-print-blank').onclick = () => {
      printHtml('شجرة فارغة — آل مطارد', generateBlankTreeSvg(depth, style, rootName));
    };

    // Download SVG
    $('#btn-dl-svg').onclick = () => {
      const blob = new Blob([generateBlankTreeSvg(depth, style, rootName)], { type: 'image/svg+xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `almatarid-blank-tree-${depth}gen.svg`;
      a.click();
      toast('📄 جارٍ تنزيل ملف SVG المتجهي للطباعة...');
    };

    // Download PNG
    $('#btn-dl-png').onclick = () => {
      const svgEl = document.getElementById('blank-tree-svg-el');
      if (!svgEl) return;
      const svgData = new XMLSerializer().serializeToString(svgEl);
      const canvas = document.createElement('canvas');
      canvas.width = 2200;
      canvas.height = 1500;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 2200, 1500);
        ctx.drawImage(img, 0, 0, 2200, 1500);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `almatarid-blank-tree-${depth}gen.png`;
        a.click();
        toast('💾 جارٍ تنزيل الصورة عالية الدقة للطباعة...');
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
    };
  }

  renderModal();
}

/* ---------- 99) تقارير جاهزة: فرع كامل، قائمة جيل، سجل الأماكن (فرع تجربة) ---------- */
function openReadyReportsModal(initialReportType = 'branch') {
  let reportType = initialReportType; // 'branch', 'gen', 'places'
  let selectedBranchId = (S.branches[0] && S.branches[0].root_id) ? S.branches[0].root_id : (S.members[0] ? S.members[0].id : '');
  let selectedGen = 2;
  /* إخفاء بيانات الأحياء عن الزوار في التقارير وCSV (livingHidden) + حالة الحي تُحسب بـ !== false كما في الملف الشخصي */
  const repBirth = m => livingHidden(m) ? 'محمي 🔒' : (m.birth_date ? m.birth_date.substring(0, 4) : (m.birth_year_text || '—'));
  const repCity = m => livingHidden(m) || m.gender !== 'male' ? '—' : (m.city || 'غير محددة');
  const repAlive = m => m.is_alive !== false, repState = m => repAlive(m) ? (isFemale(m) ? 'حية' : 'حي') : (isFemale(m) ? 'متوفاة' : 'متوفى');

  function renderModal() {
    if (reportType === 'gaps' && !featOn('branch-gaps')) reportType = 'branch'; /* التبويب مخفي افتراضياً — يظهره المالك من جدول الميزات */
    let reportTitle = '';
    let reportSummaryHtml = '';
    let reportTableHtml = '';
    let csvRows = [];

    if (reportType === 'branch') {
      const rootM = S.byId.get(selectedBranchId) || S.members[0];
      const branchMembers = getSubtree(rootM ? rootM.id : null);
      const aliveCount = branchMembers.filter(m => repAlive(m)).length;
      const deceasedCount = branchMembers.length - aliveCount;
      const maleCount = branchMembers.filter(m => m.gender === 'male').length;
      const femaleCount = branchMembers.filter(isFemale).length, otherCount = branchMembers.length - maleCount - femaleCount; /* fix26: غير محدد الجنس كان يُعدّ أنثى */
      const cities = uniqCities(branchMembers.map(cityOf));

      reportTitle = `تقرير فرع: ${rootM ? rootM.full_name : 'الفرع'}`;
      reportSummaryHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(130px, 1fr));gap:8px;margin-bottom:12px">
          <div class="fund-stat-box"><b style="color:var(--gold);font-size:1.1rem">${branchMembers.length}</b><div style="font-size:.875rem;color:var(--mut)">إجمالي أفراد الفرع</div></div>
          <div class="fund-stat-box"><b style="color:#22c55e;font-size:1.1rem">${aliveCount}</b><div style="font-size:.875rem;color:var(--mut)">الأحياء</div></div>
          <div class="fund-stat-box"><b style="color:#f87171;font-size:1.1rem">${deceasedCount}</b><div style="font-size:.875rem;color:var(--mut)">المتوفون</div></div>
          <div class="fund-stat-box"><b style="color:var(--txt);font-size:1.1rem">${maleCount} ذكور / ${femaleCount} إناث${otherCount ? ` / ${otherCount} غير محدد` : ''}</b><div style="font-size:.875rem;color:var(--mut)">توزيع الجنس</div></div>
        </div>
      `;

      reportTableHtml = `
        <table class="reports-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الأب</th>
              <th>الجيل</th>
              <th>الحالة</th>
              <th>الميلاد</th>
              <th>المدينة</th>
            </tr>
          </thead>
          <tbody>
            ${branchMembers.map((m, idx) => {
              const f = m.father_id ? S.byId.get(m.father_id) : null;
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${esc(m.full_name)}</b></td>
                  <td>${f ? esc(parentCell(f)) : '—'}</td>
                  <td>${T('genWord')} ${gen(m)}</td>
                  <td>${repAlive(m) ? '<span style="color:#22c55e">' + repState(m) + '</span>' : '<span style="color:#f87171">' + repState(m) + '</span>'}</td>
                  <td>${esc(repBirth(m))}</td>
                  <td>${esc(repCity(m))}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      csvRows = [
        ['#', 'الاسم', 'الأب', 'الجيل', 'الحالة', 'الميلاد', 'المدينة'],
        ...branchMembers.map((m, idx) => [
          idx + 1,
          m.full_name,
          m.father_id ? parentCell(S.byId.get(m.father_id)) : '',
          gen(m),
          repState(m),
          livingHidden(m) ? 'محمي' : (m.birth_date ? m.birth_date.substring(0, 4) : (m.birth_year_text || '')),
          livingHidden(m) || m.gender !== 'male' ? '' : (m.city || 'غير محددة')
        ])
      ];

    } else if (reportType === 'gen') {
      const genMembers = S.members.filter(m => gen(m) === selectedGen);
      const aliveCount = genMembers.filter(m => repAlive(m)).length;

      reportTitle = `قائمة وتعداد الجيل ${selectedGen}`;
      reportSummaryHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(140px, 1fr));gap:8px;margin-bottom:12px">
          <div class="fund-stat-box"><b style="color:var(--gold);font-size:1.1rem">${genMembers.length} ${fardW(genMembers.length)}</b><div style="font-size:.875rem;color:var(--mut)">أفراد هذا الجيل</div></div>
          <div class="fund-stat-box"><b style="color:#22c55e;font-size:1.1rem">${aliveCount}</b><div style="font-size:.875rem;color:var(--mut)">الأحياء</div></div>
          <div class="fund-stat-box"><b style="color:var(--txt);font-size:1.1rem">${genMembers.length - aliveCount}</b><div style="font-size:.875rem;color:var(--mut)">المتوفون</div></div>
        </div>
      `;

      reportTableHtml = `
        <table class="reports-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الأب</th>
              <th>الحالة</th>
              <th>سنة الميلاد</th>
              <th>المدينة</th>
            </tr>
          </thead>
          <tbody>
            ${genMembers.map((m, idx) => {
              const f = m.father_id ? S.byId.get(m.father_id) : null;
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${esc(m.full_name)}</b></td>
                  <td>${f ? esc(parentCell(f)) : '—'}</td>
                  <td>${repAlive(m) ? '<span style="color:#22c55e">' + repState(m) + '</span>' : '<span style="color:#f87171">' + repState(m) + '</span>'}</td>
                  <td>${esc(repBirth(m))}</td>
                  <td>${esc(repCity(m))}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      csvRows = [
        ['#', 'الاسم', 'الأب', 'الجيل', 'الحالة', 'سنة الميلاد', 'المدينة'],
        ...genMembers.map((m, idx) => [
          idx + 1,
          m.full_name,
          m.father_id ? parentCell(S.byId.get(m.father_id)) : '',
          selectedGen,
          repState(m),
          livingHidden(m) ? 'محمي' : (m.birth_date ? m.birth_date.substring(0, 4) : (m.birth_year_text || '')),
          livingHidden(m) || m.gender !== 'male' ? '' : (m.city || 'غير محددة')
        ])
      ];

    } else if (reportType === 'gaps') {
      /* تقرير النواقص لكل فرع (E-05 / أداة حملة إكمال البيانات): لا تُملأ أي بيانة هنا ولا تُخترع
         تواريخ — التقرير للمتابعة فقط، والتعبئة عمل مسؤولو الفروع عبر «طلب مساعدة» أو
         نموذج التصحيح. النواقص: بلا سنة ميلاد، ومتوفى بلا تاريخ وفاة، وابن بلا أم مسجلة،
         وسجل زوجة غير مربوط بسجل في الشجرة. */
      const rootM = S.byId.get(selectedBranchId) || S.members[0];
      const branchMembers = getSubtree(rootM ? rootM.id : null);
      const gapOf = m => {
        const g = [];
        if (!m.birth_date && !m.birth_year_text) g.push('بلا سنة ميلاد');
        if (m.is_alive === false && !m.death_date && !m.death_year_text) g.push('بلا تاريخ وفاة');
        if (m.father_id && !m.wife_mother_id) g.push('بلا أم مسجلة');
        return g;
      };
      const gapMembers = branchMembers.filter(m => gapOf(m).length);
      const noBirthB = branchMembers.filter(m => !m.birth_date && !m.birth_year_text).length;
      const noDeathB = branchMembers.filter(m => m.is_alive === false && !m.death_date && !m.death_year_text).length;
      const noMotherB = branchMembers.filter(m => m.father_id && !m.wife_mother_id).length;
      const noBirthAll = S.members.filter(m => !m.birth_date && !m.birth_year_text).length;
      const noDeathAll = S.members.filter(m => m.is_alive === false && !m.death_date && !m.death_year_text).length;
      const noMotherAll = S.members.filter(m => m.father_id && !m.wife_mother_id).length;
      const branchIds = new Set(branchMembers.map(m => m.id));
      const branchWives = S.wives.filter(w => !w.member_id && branchIds.has(w.husband_id));
      const unlinkedAll = S.wives.filter(w => !w.member_id).length;

      reportTitle = `تقرير النواقص — فرع: ${rootM ? rootM.full_name : 'الفرع'}`;
      reportSummaryHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(130px, 1fr));gap:8px;margin-bottom:12px">
          <div class="fund-stat-box"><b style="color:var(--gold);font-size:1.1rem">${gapMembers.length} / ${branchMembers.length}</b><div style="font-size:.875rem;color:var(--mut)">أفراد بنواقص في هذا الفرع</div></div>
          <div class="fund-stat-box"><b style="color:#f59e0b;font-size:1.1rem">${noBirthB}</b><div style="font-size:.875rem;color:var(--mut)">بلا سنة ميلاد (الفرع)</div></div>
          <div class="fund-stat-box"><b style="color:#f87171;font-size:1.1rem">${noDeathB}</b><div style="font-size:.875rem;color:var(--mut)">متوفون بلا تاريخ وفاة</div></div>
          <div class="fund-stat-box"><b style="color:#f472b6;font-size:1.1rem">${noMotherB}</b><div style="font-size:.875rem;color:var(--mut)">أبناء بلا أم مسجلة</div></div>
          <div class="fund-stat-box"><b style="color:var(--txt);font-size:1.1rem">${branchWives.length}</b><div style="font-size:.875rem;color:var(--mut)">سجلات زوجات غير مربوطة</div></div>
        </div>
        <p class="sub" style="margin:0 0 10px">حملة إكمال البيانات — الشجرة كلها: ${noBirthAll} بلا سنة ميلاد، ${noDeathAll} متوفون بلا تاريخ وفاة، ${noMotherAll} أبناء بلا أم، ${unlinkedAll} سجلات زوجات غير مربوطة. التعبئة عمل مسؤولو الفروع — أرسلوا النواقص عبر «طلب مساعدة من الأقارب» أو نموذج التصحيح.</p>
      `;

      reportTableHtml = `
        <table class="reports-table">
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الأب</th>
              <th>الجيل</th>
              <th>الحالة</th>
              <th>النواقص</th>
              <th>المدينة</th>
            </tr>
          </thead>
          <tbody>
            ${gapMembers.map((m, idx) => {
              const f = m.father_id ? S.byId.get(m.father_id) : null;
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${esc(m.full_name)}</b></td>
                  <td>${f ? esc(parentCell(f)) : '—'}</td>
                  <td>${T('genWord')} ${gen(m)}</td>
                  <td>${repAlive(m) ? '<span style="color:#22c55e">' + repState(m) + '</span>' : '<span style="color:#f87171">' + repState(m) + '</span>'}</td>
                  <td>${gapOf(m).map(g => `<span style="display:inline-block;background:rgba(245,158,11,.14);border:1px solid var(--gold);border-radius:6px;padding:1px 7px;margin:1px;font-size:.875rem">${esc(g)}</span>`).join('')}</td>
                  <td>${esc(repCity(m))}</td>
                </tr>
              `;
            }).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--mut)">لا نواقص في هذا الفرع 🎉</td></tr>'}
          </tbody>
        </table>
        ${branchWives.length ? `<h4 style="color:var(--gold);margin:14px 0 6px">سجلات زوجات غير مربوطة بسجل في الشجرة (${branchWives.length})</h4><p class="sub" style="margin:0">${branchWives.map(w => { const h = S.byId.get(w.husband_id); return esc(w.full_name) + (h ? ' — زوجة ' + esc(h.full_name) : ''); }).join('؛ ')}</p>` : ''}
      `;

      csvRows = [
        ['#', 'الاسم', 'الأب', 'الجيل', 'الحالة', 'النواقص', 'المدينة'],
        ...gapMembers.map((m, idx) => [
          idx + 1,
          m.full_name,
          m.father_id ? parentCell(S.byId.get(m.father_id)) : '',
          gen(m),
          repState(m),
          gapOf(m).join('؛ '),
          livingHidden(m) || m.gender !== 'male' ? '' : (m.city || 'غير محددة')
        ])
      ];

    } else {
      // Places report
      const cityMap = new Map(), cityCanon = new Map();
      S.members.forEach(m => {
        const raw = livingHidden(m) || m.gender !== 'male' ? 'محمية 🔒' : (m.city || 'غير محددة');
        const c = cityCanon.get(normAr(raw)) || raw; cityCanon.set(normAr(raw), c);
        if (!cityMap.has(c)) cityMap.set(c, { total: 0, alive: 0, deceased: 0 });
        const obj = cityMap.get(c);
        obj.total++;
        if (repAlive(m)) obj.alive++; else obj.deceased++;
      });

      const cityList = Array.from(cityMap.entries()).sort((a, b) => b[1].total - a[1].total);

      reportTitle = 'سجل وأطلس أماكن ومدن استقرار العائلة';
      reportSummaryHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(140px, 1fr));gap:8px;margin-bottom:12px">
          <div class="fund-stat-box"><b style="color:var(--gold);font-size:1.1rem">${cityList.length} مناطق ومدن</b><div style="font-size:.875rem;color:var(--mut)">أماكن التواجد المسجلة</div></div>
          <div class="fund-stat-box"><b style="color:#22c55e;font-size:1.1rem">${S.members.length} ${fardW(S.members.length)}</b><div style="font-size:.875rem;color:var(--mut)">إجمالي الأفراد المحصين</div></div>
        </div>
      `;

      reportTableHtml = `
        <table class="reports-table">
          <thead>
            <tr>
              <th>#</th>
              <th>المدينة / المنطقة</th>
              <th>إجمالي الأفراد</th>
              <th>الأحياء</th>
              <th>المتوفون</th>
              <th>نسبة التواجد</th>
            </tr>
          </thead>
          <tbody>
            ${cityList.map(([cName, data], idx) => {
              const pct = Math.round((data.total / Math.max(1, S.members.length)) * 100);
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>📍 ${esc(cName)}</b></td>
                  <td><b>${data.total}</b></td>
                  <td><span style="color:#22c55e">${data.alive}</span></td>
                  <td><span style="color:#f87171">${data.deceased}</span></td>
                  <td>${pct}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      csvRows = [
        ['#', 'المدينة', 'الإجمالي', 'الأحياء', 'المتوفون', 'النسبة'],
        ...cityList.map(([cName, data], idx) => [
          idx + 1,
          cName,
          data.total,
          data.alive,
          data.deceased,
          Math.round((data.total / Math.max(1, S.members.length)) * 100) + '%'
        ])
      ];
    }

    const html = `
      <div class="reports-wrap" style="max-width:850px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>📑</span> مركز التقارير الجاهزة والتعداد
          </h2>
        </div>

        <!-- Report Tabs -->
        <div class="transcribe-tabs">
          <button type="button" class="transcribe-tab-btn ${reportType === 'branch' ? 'active' : ''}" id="rep-btn-branch">
            🌿 تقرير فرع كامل
          </button>
          <button type="button" class="transcribe-tab-btn ${reportType === 'gen' ? 'active' : ''}" id="rep-btn-gen">
            📜 قائمة وتعداد الجيل
          </button>
          <button type="button" class="transcribe-tab-btn ${reportType === 'places' ? 'active' : ''}" id="rep-btn-places">
            📍 سجل وأطلس الأماكن
          </button>
          ${featOn('branch-gaps') ? `
          <button type="button" class="transcribe-tab-btn ${reportType === 'gaps' ? 'active' : ''}" id="rep-btn-gaps">
            📋 تقرير النواقص لكل فرع
          </button>` : ''}
        </div>

        <!-- Filter Controls -->
        <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,.7);padding:8px 12px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap;gap:8px">
          ${reportType === 'branch' || reportType === 'gaps' ? `
            <div style="display:flex;align-items:center;gap:8px;flex:1">
              <span style="font-size:.875rem;color:var(--gold);font-weight:700">اختر الفرع:</span>
              <select id="rep-branch-sel" class="fstats-btn" style="flex:1;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">
                ${S.branches.map(b => {
                  const rootObj = S.byId.get(b.root_id);
                  return `<option value="${esc(b.root_id)}" ${b.root_id === selectedBranchId ? 'selected' : ''}>فرع ${esc(b.name || (rootObj ? rootObj.full_name : 'الفرع'))}</option>`;
                }).join('')}
                ${!S.branches.length ? S.members.slice(0, 10).map(m => `<option value="${esc(m.id)}" ${m.id === selectedBranchId ? 'selected' : ''}>فرع ${esc(m.full_name)}</option>`).join('') : ''}
              </select>
            </div>
          ` : reportType === 'gen' ? `
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:.875rem;color:var(--gold);font-weight:700">الجيل:</span>
              ${[...new Set(S.members.map(gen))].sort((a, b) => a - b).map(g => `
                <button type="button" class="fstats-btn ${selectedGen === g ? 'active' : ''}" data-rep-gen="${g}" style="padding:4px 10px;font-size:.875rem">
                  الجيل ${g}
                </button>
              `).join('')}
            </div>
          ` : `
            <span style="font-size:.875rem;color:var(--mut)">توزيع أماكن ومدن استقرار العائلة ونسب التواجد في المملكة</span>
          `}

          <div style="display:flex;gap:6px">
            <button type="button" class="fstats-btn" id="btn-print-rep" style="background:var(--gold);color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              🖨️ طباعة التقرير
            </button>
            <button type="button" class="fstats-btn" id="btn-csv-rep" style="padding:5px 12px;font-size:.875rem">
              📊 إكسل CSV
            </button>
          </div>
        </div>

        <!-- Report Render Area -->
        <div id="ready-report-print-container" style="background:rgba(15,23,42,.85);border:1.5px solid var(--gold);border-radius:10px;padding:16px;max-height:480px;overflow-y:auto">
          <div style="border-bottom:1.5px solid var(--gold);padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
            <h3 style="margin:0;color:var(--gold);font-size:1.05rem">${esc(reportTitle)}</h3>
            <span style="font-size:.875rem;color:var(--mut)">تاريخ التقرير: ${dayBoth(new Date())}</span>
          </div>

          ${reportSummaryHtml}
          ${reportTableHtml}
        </div>

        <!-- Footer Actions -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px">
            <button type="button" class="fstats-btn" id="btn-wa-rep" style="background:#25d366;color:#0f172a;font-weight:700;padding:5px 12px;font-size:.875rem">
              📲 مشاركة بالواتساب
            </button>
            <button type="button" class="fstats-btn" id="btn-copy-rep" style="padding:5px 12px;font-size:.875rem">
              📋 نسخ الملخص
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    // Tab bindings
    $('#rep-btn-branch').onclick = () => { reportType = 'branch'; renderModal(); };
    $('#rep-btn-gen').onclick = () => { reportType = 'gen'; renderModal(); };
    $('#rep-btn-places').onclick = () => { reportType = 'places'; renderModal(); };
    const gbBtn = $('#rep-btn-gaps'); if (gbBtn) gbBtn.onclick = () => { reportType = 'gaps'; renderModal(); };

    // Branch select binding
    const bSel = $('#rep-branch-sel');
    if (bSel) {
      bSel.onchange = () => {
        selectedBranchId = bSel.value;
        renderModal();
      };
    }

    // Gen select binding
    document.querySelectorAll('[data-rep-gen]').forEach(btn => {
      btn.onclick = () => {
        selectedGen = parseInt(btn.dataset.repGen);
        renderModal();
      };
    });

    // Print action — عبر نافذة طباعة مخصصة تحمل التقرير (زر window.print() كان يطبع صفحة الشجرة خلف النافذة لأن CSS الطباعة يخفي الـ dialog)
    $('#btn-print-rep').onclick = () => {
      const area = $('#ready-report-print-container');
      printHtml(reportTitle, area ? area.innerHTML : reportTableHtml);
    };

    // CSV export
    $('#btn-csv-rep').onclick = () => {
      const csvContent = '\uFEFF' + csvRows.map(row => row.map(v => { v = enT(String(v ?? '')); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `almatarid-report-${reportType}-${Date.now()}.csv`;
      a.click();
      toast('📊 جارٍ تنزيل ملف الإكسل (CSV)...');
    };

    /* fix87: أرقام التقرير كما تظهر في بطاقاته — كانت المشاركة ترسل العنوان وحده */
    const repSummary = () => [...document.querySelectorAll('#ready-report-print-container .fund-stat-box')].map(x => { const b = x.querySelector('b'), d = x.querySelector('div'); return b && d ? `• ${d.textContent.trim()}: ${b.textContent.trim()}` : ''; }).filter(Boolean).join('\n');

    // WhatsApp share
    $('#btn-wa-rep').onclick = () => {
      const msg = `📑 *${reportTitle}*\nتاريخ الاستخراج: ${dayBoth(new Date())}\n\n${repSummary()}\n\n— مستخرج عبر شجرة عائلة آل مطارد:\n${window.location.href}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    };

    // Copy action
    $('#btn-copy-rep').onclick = () => {
      const text = `${reportTitle}\nتاريخ التقرير: ${dayBoth(new Date())}\n${repSummary()}\nعبر شجرة آل مطارد`;
      copyText(text, '✅ تم نسخ ملخص التقرير بنجاح!');
    };
  }

  renderModal();
}

/* ---------- تصدير GEDCOM 5.5.1 (E-02) ---------- */
/* صيغة الأنساب القياسية — تُفتح في Gramps وFamilySearch وAncestry وغيرها.
   بلا بيانات مخترعة: التواريخ الميلادية الكاملة من birth_date/death_date فقط؛
   سنة ميلادية مذكورة في النص تُصدَّر ABT؛ والنص الهجري التقريبي يُحفظ NOTE.
   الأحياء محميون عن الزوار كما في CSV (بلا تواريخ ولا أماكن). الزوجات غير
   المربوطة بسجل في الشجرة تُصدَّر كأفراد من سجلات S.wives الحقيقية (بلا تواريخ). */
const GED_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const gedClean = s => String(s || '').replace(/[@\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
function gedDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const mo = GED_MONTHS[parseInt(m[2], 10) - 1];
  if (!mo) return null;
  return (parseInt(m[3], 10) || '') + (parseInt(m[3], 10) ? ' ' : '') + mo + ' ' + m[1];
}
function gedYearFromText(t) {
  const g = String(t || '').match(/(19|20)\d{2}/); /* سنة ميلادية مذكورة صراحة (مثلاً «1950–1951م») */
  return g ? g[0] : null;
}
function buildGedcom(scope = 'all') {
  const members = scope === 'all' ? S.members : getSubtree(scope);
  const inScope = new Set(members.map(m => m.id));
  const gid = id => 'I' + String(id).replace(/[^A-Za-z0-9]/g, '');
  const fams = new Map(); /* father|wifeRec -> { husb, wifeRec, chil[] } */
  for (const m of members) {
    if (!m.father_id) continue;
    const key = m.father_id + '|' + (m.wife_mother_id || '');
    if (!fams.has(key)) fams.set(key, { husb: m.father_id, wifeRec: m.wife_mother_id || null, chil: [] });
    fams.get(key).chil.push(m.id);
  }
  for (const w of S.wives) { const key = w.husband_id + '|' + w.id; if (inScope.has(w.husband_id) && !fams.has(key)) fams.set(key, { husb: w.husband_id, wifeRec: w.id, chil: [] }); } /* fix26: زواج بلا أبناء كان لا يُصدَّر */
  const famKeys = [...fams.keys()];
  const famGid = k => 'F' + (famKeys.indexOf(k) + 1);
  /* الأفراد: أعضاء النطاق + آباء/أمهات مشار إليهم من خارجه (من S.byId — سجلات حقيقية) */
  const indiList = [...members];
  const indiSeen = new Set(members.map(m => m.id));
  const extraWives = new Map(); /* wifeRecId -> wife record */
  for (const f of fams.values()) {
    if (!inScope.has(f.husb)) { const p = S.byId.get(f.husb); if (p && !indiSeen.has(p.id)) { indiList.push(p); indiSeen.add(p.id); } }
    if (!f.wifeRec) continue;
    const w = S.wives.find(x => String(x.id) === String(f.wifeRec));
    if (!w) continue;
    if (w.member_id) { const mm = S.byId.get(w.member_id); if (mm && !indiSeen.has(mm.id)) { indiList.push(mm); indiSeen.add(mm.id); } }
    else extraWives.set(String(w.id), w);
  }
  const wifeGidOf = recId => {
    const w = S.wives.find(x => String(x.id) === String(recId));
    if (!w) return null;
    return w.member_id ? gid(w.member_id) : ('W' + String(w.id).replace(/[^A-Za-z0-9]/g, ''));
  };
  const famcOf = new Map(), famsOf = new Map(); /* memberId -> [famGids] */
  for (const k of famKeys) {
    const f = fams.get(k);
    for (const c of f.chil) { if (!famcOf.has(c)) famcOf.set(c, []); famcOf.get(c).push(famGid(k)); }
    if (!famsOf.has(f.husb)) famsOf.set(f.husb, []);
    famsOf.get(f.husb).push(famGid(k));
    if (f.wifeRec) {
      const w = S.wives.find(x => String(x.id) === String(f.wifeRec));
      const wid = w && w.member_id ? w.member_id : null;
      if (wid) { if (!famsOf.has(wid)) famsOf.set(wid, []); famsOf.get(wid).push(famGid(k)); }
    }
  }
  const lines = ['0 HEAD', '1 SOUR ALMatarid', '2 VERS 1.0', '2 NAME شجرة أسرة آل مطارد', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8'];
  const indiDates = m => {
    const out = [];
    const lh = livingHidden(m);
    if (!lh) {
      const bd = gedDate(m.birth_date), by = bd ? null : gedYearFromText(m.birth_year_text);
      if (bd || by) { out.push('1 BIRT'); out.push('2 DATE ' + (bd || ('ABT ' + by))); if (cityOf(m)) out.push('2 PLAC ' + gedClean(cityOf(m))); }
      else if (m.birth_year_text) out.push('1 NOTE سنة الميلاد المسجلة: ' + gedClean(m.birth_year_text));
      if (m.is_alive === false) {
        const dd = gedDate(m.death_date), dy = dd ? null : gedYearFromText(m.death_year_text);
        if (dd || dy) { out.push('1 DEAT'); out.push('2 DATE ' + (dd || ('ABT ' + dy))); if (cityOf(m)) out.push('2 PLAC ' + gedClean(cityOf(m))); }
        else { out.push('1 DEAT Y'); if (m.death_year_text) out.push('1 NOTE سنة الوفاة المسجلة: ' + gedClean(m.death_year_text)); } /* fix26: متوفى بلا تاريخ كان يُقرأ حياً */
      }
    }
    return out;
  };
  for (const m of indiList) {
    lines.push('0 @' + gid(m.id) + '@ INDI');
    lines.push('1 NAME ' + gedClean(m.full_name) + ' /آل مطارد/');
    lines.push('1 SEX ' + (isFemale(m) ? 'F' : m.gender === 'male' ? 'M' : 'U'));
    lines.push(...indiDates(m));
    for (const f of (famcOf.get(m.id) || [])) lines.push('1 FAMC @' + f + '@');
    for (const f of (famsOf.get(m.id) || [])) lines.push('1 FAMS @' + f + '@');
  }
  for (const w of extraWives.values()) {
    lines.push('0 @W' + String(w.id).replace(/[^A-Za-z0-9]/g, '') + '@ INDI');
    lines.push('1 NAME ' + gedClean(w.full_name) + (gedClean(w.family_name) ? ' /' + gedClean(w.family_name) + '/' : '')); /* fix26: لقب أسرتها لا لقبنا */
    lines.push('1 SEX F');
    lines.push('1 NOTE زوجة غير مربوطة بسجل في الشجرة');
  }
  for (const k of famKeys) {
    const f = fams.get(k);
    lines.push('0 @' + famGid(k) + '@ FAM');
    lines.push('1 HUSB @' + gid(f.husb) + '@');
    const wg = f.wifeRec ? wifeGidOf(f.wifeRec) : null;
    if (wg) lines.push('1 WIFE @' + wg + '@');
    for (const c of f.chil) lines.push('1 CHIL @' + gid(c) + '@');
  }
  lines.push('0 TRLR');
  return lines.join('\r\n') + '\r\n';
}

/* ---------- 100) تصدير الشجرة كصورة PNG أو ملف SVG (فرع تجربة) ---------- */
/* fix58: مشجر التصدير متراص — من لا ذرية له يُرصّ عموداً تحت أبيه بدل صف واحد لكل جيل كان عرضه آلاف البكسلات،
   والطباعة على A4/A3 تُقسَّم صفحةً لكل فرع حتى يبقى الاسم مقروءاً */
const TREE_W = 150, TREE_GAP = 16, TREE_DROP = 40, TREE_LEAF = 8, TREE_TRUNK = 14;
let _textCtx;
const textW = (t, font) => { _textCtx ||= document.createElement('canvas').getContext('2d'); _textCtx.font = font; return _textCtx.measureText(t).width; };
function wrapName(name, maxW) {
  const out = []; let line = '';
  for (const w of String(name).split(/\s+/)) {
    const next = line ? line + ' ' + w : w;
    if (line && textW(next, 'bold 13px sans-serif') > maxW) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  return out;
}
/* نسب قصير للعناوين: الأسماء الأولى وحدها، فاسم المؤسس المسجَّل سلسلة طويلة */
const treeName = (m, k, noW) => { const first = x => noW && isFemale(x) ? 'ابنة الأسرة' : shortName(x).split(/ (?:بن|بنت) /)[0]; let out = first(m), cur = m, p = S.byId.get(m.father_id), n = 1; while (p && n < k) { out += (isFemale(cur) ? ' بنت ' : ' بن ') + first(p); cur = p; p = S.byId.get(p.father_id); n++; } return out; };
/* فروع التصدير: فروع المالك المعرَّفة، ثم أبناء المؤسس وأحفاده ممن تحتهم عشرة فأكثر */
function exportBranches() {
  const out = [], seen = new Set();
  for (const b of S.branches || []) if (S.byId.has(b.root_id) && !seen.has(b.root_id)) { seen.add(b.root_id); out.push([b.root_id, `🌿 فرع ${b.name || S.byId.get(b.root_id).full_name}`]); }
  const walk = (m, d) => (S.kids.get(m.id) || []).forEach(k => {
    const n = getSubtree(k.id).length;
    if (n >= 10 && !seen.has(k.id)) { seen.add(k.id); out.push([k.id, `${d ? '— ' : ''}🌿 فرع ${treeName(k, d + 2)} (${n} ${fardW(n)})`]); }
    if (d < 1) walk(k, d + 1);
  });
  (S.roots || []).forEach(r => walk(r, 0));
  return out;
}
/* سياق التخطيط: من يدخل المشجر، ومن طُوي منه إلى صفحة مستقلة */
function treeContext(scope, opts, showPhotos) {
  let list = scope === 'all' ? S.members : getSubtree(scope);
  if (opts.maxGen) list = list.filter(m => gen(m) <= opts.maxGen);
  const noW = !!opts.noWomen; if (noW) list = list.filter(m => !isFemale(m)); /* fix99: أبناء من أُخفيت يظهرون مكانها كما في شجرة العائلة (dispKids) */
  const inc = new Set(list.map(m => m.id));
  const kids = m => (S.kids.get(m.id) || []).flatMap(k => inc.has(k.id) ? [k] : noW && isFemale(k) ? kids(k) : []);
  const up = m => { let p = S.byId.get(m.father_id); for (let i = 0; noW && p && isFemale(p) && i < 60; i++) p = S.byId.get(p.father_id); return p; };
  return { list, kids, noW, roots: list.filter(m => { const p = up(m); return !p || !inc.has(p.id); }), cut: new Set(), rows: 8, wrap: Infinity, photos: showPhotos, ref: null, cache: new Map() };
}
function treeCard(m, t, top) {
  const cut = !top && t.cut.has(m.id), ref = cut ? (t.ref ? t.ref(m) : '…') : '', key = m.id + (top ? 't' : '') + ref;
  if (t.cache.has(key)) return t.cache.get(key);
  const w = top ? TREE_W * 2 + TREE_GAP : TREE_W, hidden = livingHidden(m); /* الزائر لا يصدّر صور الأحياء ولا مدنهم ولا سنوات ميلادهم */
  const photo = t.photos && !hidden ? S.photos.get(m.id) : '';
  const room = w - 18 - (photo ? 40 : 0);
  const lines = wrapName(top && m.father_id ? treeName(m, 3, t.noW) : shortName(m), room);
  /* المدينة وسنة الميلاد: سطر واحد إن وسعهما، وإلا سطران يُقصّ منهما ما يزيد */
  const fitInfo = x => { if (textW(x, '10px sans-serif') <= room) return x; x = x.replace(/\s*\(.*$/, ''); while (x.length > 3 && textW(x + '…', '10px sans-serif') > room) x = x.slice(0, -1); return textW(x, '10px sans-serif') <= room ? x : x + '…'; };
  const bits = hidden ? [] : [cityOf(m) ? '📍 ' + cityOf(m) : '', m.birth_year_text || ''].filter(Boolean), both = bits.join(' · ');
  const info = !both ? [] : textW(both, '10px sans-serif') <= room ? [both] : bits.map(fitInfo);
  const h = Math.max(photo ? 50 : 34, 12 + lines.length * 17 + info.length * 14 + (cut ? 15 : 0));
  const c = { m, w, h, lines, info, photo, ref, cut };
  t.cache.set(key, c); return c;
}
/* الكتلة: بطاقات وخطوط بإحداثيات محلية، وax موضع وصلها من أعلى */
function treeLeaves(list, t) {
  const cards = [], segs = [], tx = TREE_W + TREE_TRUNK / 2; let y = 0;
  for (const m of list) { const c = treeCard(m, t); cards.push({ c, x: 0, y }); segs.push([tx, y + c.h / 2, TREE_W, y + c.h / 2]); y += c.h + TREE_LEAF; }
  const last = cards[cards.length - 1];
  segs.push([tx, 0, tx, last.y + last.c.h / 2]);
  return { w: TREE_W + TREE_TRUNK, h: y - TREE_LEAF, ax: tx, cards, segs };
}
function treeBlock(m, t, top) {
  const card = treeCard(m, t, top), kids = !top && t.cut.has(m.id) ? [] : t.kids(m);
  if (!kids.length) return { w: card.w, h: card.h, ax: card.w / 2, cards: [{ c: card, x: 0, y: 0 }], segs: [] };
  const parts = []; let run = null;
  for (const k of kids) {
    if (t.cut.has(k.id) || !t.kids(k).length) { if (!run) parts.push(run = []); run.push(k); }
    else { run = null; parts.push(k); }
  }
  const blocks = [];
  for (const p of parts) {
    if (!Array.isArray(p)) blocks.push(treeBlock(p, t));
    else if (p.length === 1) blocks.push(treeBlock(p[0], t));
    else for (let i = 0; i < p.length; i += t.rows) blocks.push(treeLeaves(p.slice(i, i + t.rows), t));
  }
  return treeJoin(card, blocks, t.wrap);
}
/* الابن الأكبر في اليمين كما في الشاشة، وما ضاق عنه العرض ينزل سطراً ثانياً يتصل بجذع جانبي */
function treeJoin(card, blocks, wrap) {
  const shelves = []; let used = 0;
  for (const b of blocks) {
    if (shelves.length && used + TREE_GAP + b.w <= wrap) { shelves[shelves.length - 1].push(b); used += TREE_GAP + b.w; }
    else { shelves.push([b]); used = b.w; }
  }
  const width = list => list.reduce((s, b) => s + b.w, 0) + TREE_GAP * (list.length - 1);
  const inner = Math.max(...shelves.map(width)), gutter = card && shelves.length > 1 ? TREE_TRUNK * 2 : 0;
  const w = Math.max(card ? card.w : 0, inner + gutter), tx = (w + inner + gutter) / 2 - TREE_TRUNK / 2;
  const cards = [], segs = [], rows = [];
  let y = card ? card.h + TREE_DROP : 0;
  for (const list of shelves) {
    let x = gutter ? tx - TREE_TRUNK * 1.5 : (w + width(list)) / 2, h = 0;
    const anchors = [];
    for (const b of list) {
      x -= b.w; anchors.push(x + b.ax);
      for (const k of b.cards) cards.push({ c: k.c, x: x + k.x, y: y + k.y });
      for (const [x1, y1, x2, y2] of b.segs) segs.push([x1 + x, y1 + y, x2 + x, y2 + y]);
      h = Math.max(h, b.h); x -= TREE_GAP;
    }
    rows.push({ y, anchors }); y += h + TREE_DROP;
  }
  let ax = w / 2;
  if (card) {
    const first = rows[0].anchors, last = rows[rows.length - 1].y - TREE_DROP / 2;
    if (!gutter) ax = Math.min(w - card.w / 2, Math.max(card.w / 2, (Math.min(...first) + Math.max(...first)) / 2));
    cards.unshift({ c: card, x: ax - card.w / 2, y: 0 });
    segs.push([ax, card.h, ax, card.h + TREE_DROP / 2]);
    for (const { y: top, anchors } of rows) {
      const busY = top - TREE_DROP / 2, ends = gutter ? [...anchors, tx, ...(top === rows[0].y ? [ax] : [])] : [...anchors, ax];
      segs.push([Math.min(...ends), busY, Math.max(...ends), busY], ...anchors.map(a => [a, busY, a, top]));
    }
    if (gutter) segs.push([tx, card.h + TREE_DROP / 2, tx, last]);
  }
  return { w, h: y - TREE_DROP, ax, cards, segs };
}
/* أنسب عدد صفوف لأعمدة الأوراق وأنسب عرض للسطر حتى يملأ المشجر الورقة بأكبر خط */
function treeFit(roots, t, W, H) {
  let best;
  for (const rows of [4, 6, 8, 12, 16]) for (const wrap of [Infinity, 9000, 6500, 4800, 3600, 2700, 2000, 1500, 1100, 700, 360]) {
    t.rows = rows; t.wrap = wrap;
    const L = roots.length === 1 ? treeBlock(roots[0], t, true) : treeJoin(null, roots.map(r => treeBlock(r, t, true)), wrap);
    const s = Math.min(W / Math.max(L.w + 80, 720), H / (L.h + 170));
    if (!best || s > best.s * 1.001) best = { L, s };
  }
  return best;
}
function treeSheet(L, theme, o) { /* o: frame، sub، note */
  const isDark = theme === 'dark', bg = isDark ? '#06101e' : '#ffffff', text = isDark ? '#f8fafc' : '#0f172a', cardBg = isDark ? '#0f172a' : '#fffbeb';
  const border = '#b45309', gold = isDark ? '#f59e0b' : '#92400e', line = isDark ? '#d97706' : '#92400e';
  const head = 120, W = Math.ceil(Math.max(L.w + 80, 720)), H = Math.ceil(L.h + 170), dx = (W - L.w) / 2, r = v => Math.round(v * 10) / 10;
  const t = (x, y, size, fill, value, bold) => `<text x="${r(x)}" y="${r(y)}" text-anchor="middle" direction="rtl" font-family="sans-serif" font-size="${size}" fill="${fill}"${bold ? ' font-weight="bold"' : ''}>${esc(value)}</text>`;
  let body = `<rect width="${W}" height="${H}" fill="${bg}"/>${o.frame === false ? '' : `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="#f59e0b" stroke-width="3"/><rect x="17" y="17" width="${W - 34}" height="${H - 34}" fill="none" stroke="${border}" stroke-width="1.2" stroke-dasharray="6 3"/>`}`;
  body += t(W / 2, 36, 13, gold, 'بِسْمِ اللَّـهِ الرَّحْمَـٰنِ الرَّحِيمِ') + t(W / 2, 65, 24, gold, 'شَجَرَةُ نَسَبِ وَتَارِيخِ آلِ مُطَارِدِ المُبَارَكَة', true) + t(W / 2, 88, 13, text, o.sub);
  body += `<line x1="${W / 2 - 280}" y1="102" x2="${W / 2 + 280}" y2="102" stroke="#f59e0b" stroke-width="1.5"/>`;
  body += `<path d="${L.segs.map(([x1, y1, x2, y2]) => `M${r(x1 + dx)} ${r(y1 + head)}L${r(x2 + dx)} ${r(y2 + head)}`).join('')}" fill="none" stroke="${line}" stroke-width="1.6" stroke-opacity="0.8"/>`;
  for (const { c, x, y } of L.cards) {
    const cx = (c.w + (c.photo ? 40 : 0)) / 2 + 2;
    let ty = (c.h - (c.lines.length * 17 + c.info.length * 14 + (c.cut ? 15 : 0))) / 2 + 13;
    let g = `<rect width="${c.w}" height="${c.h}" rx="8" fill="${cardBg}" stroke="${border}" stroke-width="1.4"${c.cut ? ' stroke-dasharray="5 3"' : ''}/><rect width="6" height="${c.h}" rx="3" fill="${c.m.is_alive !== false ? '#22c55e' : '#64748b'}"/>`;
    if (c.photo) g += `<image href="${esc(c.photo)}" x="10" y="${r((c.h - 38) / 2)}" width="38" height="38" clip-path="circle(19px at 19px 19px)"/>`;
    for (const l of c.lines) { g += t(cx, ty, 13, gold, l, true); ty += 17; }
    for (const l of c.info) { g += t(cx, ty - 2, 10, text, l); ty += 14; }
    if (c.cut) g += t(cx, ty - 1, 10.5, line, c.ref, true);
    body += `<g transform="translate(${r(x + dx)},${r(y + head)})">${g}</g>`;
  }
  body += t(W / 2, H - 24, 11, gold, o.note);
  return enSvg(`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`);
}
const treeStamp = () => `بَنُو عَمْرٍو · رِجَالُ الحَجْرِ · عَسِير (تَصْدِيرٌ ${dayHj(new Date())})`;
/* صورة واحدة للنطاق كله */
function buildTreeExportSvg(scope = 'all', theme = 'dark', showPhotos = true, opts = {}) { /* opts: maxGen أقصى جيل، frame=false بلا إطارات، noWomen بلا النساء */
  const t = treeContext(scope, opts, showPhotos), L = treeFit(t.roots, t, 16, 10).L, n = t.list.length, root = scope !== 'all' && S.byId.get(scope);
  return treeSheet(L, theme, { frame: opts.frame, sub: root ? `فرع ${treeName(root, 4, t.noW)} · ${treeStamp()}` : treeStamp(), note: `© شجرة آل مطارد التفاعلية · عدد الأفراد في المخطط: ${n} ${fardW(n)}` });
}
/* صفحات الطباعة: ما لا يُقرأ في ورقة واحدة تُطوى أكبر فروعه إلى صفحات تالية */
function buildTreePages(scope, opts, showPhotos, W, H, split = true) {
  const t = treeContext(scope, opts, showPhotos), pages = [], queue = t.roots.slice(), MIN = 2.1 / 13; /* اسم لا يصغر عن 2.1 مم */
  const size = (m, cut) => cut.has(m.id) ? 1 : 1 + t.kids(m).reduce((s, k) => s + size(k, cut), 0);
  while (queue.length && pages.length < 80) {
    const root = queue.shift(), cut = new Set();
    t.cut = cut; t.cache.clear();
    let fit = treeFit([root], t, W, H);
    while (split && fit.s < MIN) {
      const cands = [];
      (function walk(m, d) { for (const k of t.kids(m)) if (!cut.has(k.id) && t.kids(k).length) { cands.push({ k, d, n: size(k, cut) }); walk(k, d + 1); } })(root, 1);
      if (!cands.length) break;
      const big = a => a.sort((x, y) => y.n - x.n || x.d - y.d)[0];
      cut.add((big(cands.filter(c => c.d === 1 && c.n >= 12)) || big(cands)).k.id);
      t.cache.clear(); fit = treeFit([root], t, W, H);
    }
    pages.push({ root, cut });
    (function walk(m) { for (const k of t.kids(m)) if (cut.has(k.id)) queue.push(k); else walk(k); })(root);
  }
  const pageOf = new Map(pages.map((p, i) => [p.root.id, i + 1])), total = pages.length;
  const below = m => t.kids(m).reduce((s, k) => s + 1 + below(k), 0);
  return pages.map((p, i) => {
    t.cut = p.cut; t.cache.clear();
    t.ref = m => { const n = below(m); return `↙ صفحة ${pageOf.get(m.id) || '—'} · ${n} ${fardW(n)}`; };
    const L = treeFit([p.root], t, W, H).L, where = i || scope !== 'all' ? `فرع ${treeName(p.root, 4, t.noW)}` : treeStamp();
    return treeSheet(L, 'light', { frame: opts.frame, sub: total > 1 ? `${where} · صفحة ${i + 1} من ${total}` : where, note: `© شجرة آل مطارد التفاعلية · الأفراد في هذه الصفحة: ${L.cards.length}` });
  });
}
function openExportTreeMediaModal() {
  let activeScope = 'all';
  let activeTheme = 'dark'; // 'dark', 'light'
  let showPhotos = true;

  function renderModal() {
    const svgData = buildTreeExportSvg(activeScope, activeTheme, showPhotos);

    const html = `
      <div class="export-media-wrap" style="max-width:850px;text-align:start">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
          <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
            <span>🖼️</span> تصدير الشجرة كصورة (PNG) أو ملف رسومي (SVG)
          </h2>
        </div>

        <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
          تصدير مشجرة العائلة بملفات رسومية فائقة الدقة: ملف متجهي (SVG) مفتوح للطباعة الجدارية واللوحات دون فقدان للجودة، أو صورة رقمية (PNG) عريضة جاهزة للمشاركة في الواتساب والحفظ.
        </p>

        <!-- Config Toolbar -->
        <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,.7);padding:8px 14px;border-radius:8px;border:1px solid var(--line);flex-wrap:wrap;gap:12px">
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:240px">
            <span style="font-size:.875rem;color:var(--gold);font-weight:700;white-space:nowrap">النطاق:</span>
            <select id="export-scope-sel" class="fstats-btn" style="flex:1;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:.875rem">
              <option value="all" ${activeScope === 'all' ? 'selected' : ''}>🌐 الشجرة بالكامل (${S.members.length} ${fardW(S.members.length)})</option>
              ${exportBranches().map(([v, l]) => `<option value="${esc(v)}" ${activeScope === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
            </select>
          </div>

          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:.875rem;color:var(--gold);font-weight:700">السمة:</span>
            <button type="button" class="fstats-btn active" id="btn-exp-theme" title="${activeTheme === 'dark' ? 'التبديل إلى الأبيض للطباعة' : 'التبديل إلى الداكن الملكي'}" style="padding:4px 10px;font-size:.875rem">${activeTheme === 'dark' ? '👑 داكن ملكي' : '📄 أبيض للطباعة'} <span class="swap" aria-hidden="true">⇄</span></button>
          </div>

          <label style="display:flex;align-items:center;gap:6px;font-size:.875rem;color:var(--txt);cursor:pointer">
            <input type="checkbox" id="export-inc-photos" ${showPhotos ? 'checked' : ''} style="accent-color:var(--gold)">
            <span>إظهار الصور الشخصية</span>
          </label>
        </div>

        <!-- Preview Box -->
        <div class="export-media-preview" id="export-preview-container">
          <div style="max-height:44vh;overflow:auto">
            ${svgData}
          </div>
        </div>

        <!-- Action Buttons -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="fstats-btn" id="btn-dl-tree-svg" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📄 تنزيل كملف متجهي (SVG)
            </button>
            <button type="button" class="fstats-btn" id="btn-dl-tree-png" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              💾 تنزيل كصورة عريضة (PNG)
            </button>
            <button type="button" class="fstats-btn" id="btn-dl-tree-gedcom" style="background:var(--gold);color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📜 تنزيل GEDCOM (للبرامج الأنساب)
            </button>
            <button type="button" class="fstats-btn" id="btn-share-tree-wa" style="background:#25d366;color:#0f172a;font-weight:700;padding:6px 14px;font-size:.875rem">
              📲 مشاركة بالواتساب
            </button>
          </div>
        </div>
      </div>
    `;

    showInfo(html);

    // Bind controls
    const sSel = $('#export-scope-sel');
    if (sSel) {
      sSel.onchange = () => {
        activeScope = sSel.value;
        renderModal();
      };
    }

    $('#btn-exp-theme').onclick = () => { activeTheme = activeTheme === 'dark' ? 'light' : 'dark'; renderModal(); $('#btn-exp-theme')?.focus({ preventScroll: true }); };

    const pChk = $('#export-inc-photos');
    if (pChk) {
      pChk.onchange = () => {
        showPhotos = pChk.checked;
        renderModal();
      };
    }

    // Download SVG
    $('#btn-dl-tree-svg').onclick = () => {
      const code = buildTreeExportSvg(activeScope, activeTheme, showPhotos);
      const blob = new Blob([code], { type: 'image/svg+xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `almatarid-tree-${activeScope}-${activeTheme}.svg`;
      a.click();
      toast('📄 جارٍ تنزيل ملف SVG المتجهي للشجرة...');
    };

    // Download PNG — مع حماية من فشل التحويل عند صور بعيدة (canvas ملوث) وبديل تنزيل SVG
    $('#btn-dl-tree-png').onclick = () => {
      const code = buildTreeExportSvg(activeScope, activeTheme, showPhotos);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onerror = () => { toast('تعذر تحويل الصورة إلى PNG — جرّب تنزيل ملف SVG بدلاً منه'); };
      img.onload = () => {
        try {
          /* fix26: للمتصفحات حدٌّ لأبعاد الصورة (أضيق على الجوال)، وتجاوزه كان ينزّل ملفاً فارغاً مع رسالة نجاح */
          const area = matchMedia('(pointer: coarse)').matches ? 16e6 : 1e8, k = Math.min(1.5, 16000 / Math.max(img.width, img.height), Math.sqrt(area / (img.width * img.height)));
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(img.width * k);
          canvas.height = Math.floor(img.height * k);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const name = `almatarid-tree-${activeScope}-${activeTheme}.png`;
          canvas.toBlob(blob => {
            if (!blob || blob.size < 100) { toast('⚠️ الشجرة أكبر من حد الصورة في هذا المتصفح — نزّل ملف SVG أو اختر فرعاً واحداً'); return; }
            const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            toast(k < 0.7 ? '💾 نُزّلت الصورة مصغّرة لعرض الشجرة الكبير — للوضوح نزّل ملف SVG أو اختر فرعاً واحداً' : '💾 جارٍ تنزيل صورة PNG عالية الدقة للشجرة...');
          }, 'image/png');
        } catch (e) { console.warn('[almatarid]', e);
          toast('تعذر تحويل الصورة إلى PNG (صور بعيدة بلا إذن مشاركة) — جرّب تنزيل ملف SVG بدلاً منه');
        }
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(code)));
    };

    // Download GEDCOM (E-02) — صيغة الأنساب القياسية 5.5.1
    $('#btn-dl-tree-gedcom').onclick = () => {
      try {
        const ged = buildGedcom(activeScope);
        const blob = new Blob(['\uFEFF' + ged], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `almatarid-tree-${activeScope}.ged`;
        a.click();
        toast('📜 جارٍ تنزيل ملف GEDCOM...');
      } catch (e) { console.warn('[almatarid]', e); toast('تعذر إنشاء ملف GEDCOM'); }
    };

    // WhatsApp share
    $('#btn-share-tree-wa').onclick = () => {
      const msg = `🌳 *شجرة نسب عائلة آل مطارد المباركة*\nجرى تصدير الشجرة بنجاح كملف رسومي فائق الدقة.\n\nتصفح الشجرة التفاعلية مباشرة:\n${window.location.href}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    };
  }

  renderModal();
}
