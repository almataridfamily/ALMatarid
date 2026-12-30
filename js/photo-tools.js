/* أداتا الصور (مخفيتان عن الأفراد حتى يفعّلهما المالك) — نُقلتا من app.js كما هما؛ تعتمدان على دواله العامة */
/* ---------- 81) ترميم وتلوين الصور القديمة بالذكاء الاصطناعي (فرع تجربة) ---------- */
function photoRestoreModal(initialUrl = '', memberId = '') {
  let originalImg = new Image();
  let currentImgData = null;
  let originalImgData = null;
  let activeMemberId = memberId;
  let isComparing = false;

  // Find candidate members with photos
  const membersWithPhotos = S.members.filter(m => S.photos.get(m.id));

  const html = `
    <div class="ai-restore-wrap" style="max-width:720px;text-align:right">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
        <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
          <span>🎨</span> تحسين الصور القديمة
        </h2>
      </div>

      <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6;white-space:normal;overflow:visible">
        أداة لتحسين صور الأجداد والوثائق التاريخية القديمة: تصفية الخدوش والتشويش، ضبط التباين والإضاءة، وتلوين الصور بالألوان الطبيعية التراثية بمرشحات تعمل على جهازك.
      </p>

      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:rgba(15,23,42,.7);padding:10px 14px;border-radius:8px;border:1px solid var(--line)">
        <label class="ai-restore-btn" style="cursor:pointer;margin:0">
          📁 رفع صورة من جهازك
          <input type="file" id="ai-restore-file" accept="image/*" style="display:none">
        </label>

        <span style="font-size:.875rem;color:var(--mut)">أو اختر صورة من العائلة:</span>
        <select id="ai-restore-select" class="fstats-btn" style="flex:1;min-width:180px;font-size:.875rem;padding:6px 10px;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px">
          <option value="">-- اختر صورة عضو أو وثيقة --</option>
          ${membersWithPhotos.map(m => `
            <option value="${esc(S.photos.get(m.id))}" data-mid="${esc(m.id)}" ${m.id === memberId ? 'selected' : ''}>
              ${esc(m.full_name)} (${esc(m.city || 'العائلة')})
            </option>
          `).join('')}
        </select>
      </div>

      <div class="ai-restore-compare" style="position:relative">
        <canvas id="ai-restore-canvas" class="ai-restore-canvas"></canvas>
        <div id="ai-restore-badge" style="position:absolute;top:10px;right:10px;background:rgba(0,0,0,.75);color:var(--gold);padding:3px 10px;border-radius:12px;font-size:.875rem;border:1px solid var(--gold);pointer-events:none">
          الصورة المعالجة ✨
        </div>
      </div>

      <div class="ai-restore-tools">
        <button type="button" class="ai-restore-btn" id="btn-ai-auto" style="background:var(--gold);color:#0f172a;font-weight:700">
          🌟 تحسين وتلوين شامل
        </button>
        <button type="button" class="ai-restore-btn" id="btn-ai-colorize">
          🎨 تلوين الصورة القديمة
        </button>
        <button type="button" class="ai-restore-btn" id="btn-ai-clean">
          ✨ إزالة الخدوش وتصفية الشوائب
        </button>
        <button type="button" class="ai-restore-btn" id="btn-ai-sharpen">
          🔍 تحسين التباين والحدة
        </button>
        <button type="button" class="ai-restore-btn" id="btn-ai-compare" style="border-color:var(--mut);color:var(--txt)">
          👁️ اضغط للمقارنة بالأصل
        </button>
        <button type="button" class="ai-restore-btn" id="btn-ai-reset" style="border-color:#f87171;color:#f87171">
          ↩ إعادة للأصل
        </button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
        <div style="display:flex;gap:8px">
          <button type="button" class="fstats-btn" id="btn-ai-download" style="background:var(--gold);color:#0f172a;font-weight:700">
            💾 تحميل الصورة المرممة
          </button>
          <button type="button" class="fstats-btn" id="btn-ai-save-album" style="display:none">
            🖼️ حفظ في ألبوم العضو
          </button>
        </div>
      </div>
    </div>
  `;

  showInfo(html);

  const canvas = $('#ai-restore-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const badge = $('#ai-restore-badge');
  const saveAlbumBtn = $('#btn-ai-save-album');

  function updateSaveBtn() {
    if (saveAlbumBtn) {
      if (activeMemberId) {
        saveAlbumBtn.style.display = 'inline-block';
        const m = S.byId.get(activeMemberId);
        saveAlbumBtn.textContent = `🖼️ حفظ في ألبوم ${m ? esc(m.full_name) : 'العضو'}`;
      } else {
        saveAlbumBtn.style.display = 'none';
      }
    }
  }

  function loadImage(src) {
    if (!src) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      originalImg = img;
      // Cap canvas resolution for snappy processing while preserving high detail
      let maxDim = 900;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      originalImgData = ctx.getImageData(0, 0, w, h);
      currentImgData = ctx.getImageData(0, 0, w, h);
      if (badge) badge.textContent = 'الصورة الأصلية';
      updateSaveBtn();
    };
    img.src = src;
  }

  // Load initial image or fallback
  if (initialUrl) {
    loadImage(initialUrl);
  } else if (membersWithPhotos.length > 0) {
    const firstM = membersWithPhotos[0];
    activeMemberId = firstM.id;
    loadImage(S.photos.get(firstM.id));
  } else {
    // Generate a default vintage portrait placeholder
    canvas.width = 400;
    canvas.height = 400;
    ctx.fillStyle = '#2d251e';
    ctx.fillRect(0, 0, 400, 400);
    ctx.fillStyle = '#a89078';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('يرجى رفع صورة قديمة لبدء الترميم والتلوين', 200, 200);
  }

  // File input handler
  const fileInp = $('#ai-restore-file');
  if (fileInp) {
    fileInp.onchange = async e => {
      const file = e.target.files[0]; e.target.value = '';
      const url = file && await readImage(file); if (!url) return;
      loadImage(url);
      activeMemberId = '';
      updateSaveBtn();
    };
  }

  // Select dropdown handler
  const selInp = $('#ai-restore-select');
  if (selInp) {
    selInp.onchange = (e) => {
      const val = e.target.value;
      const opt = e.target.selectedOptions[0];
      activeMemberId = opt?.dataset?.mid || '';
      if (val) loadImage(val);
      updateSaveBtn();
    };
  }

  // Scratch and noise reduction filter
  function filterCleanScratches(data, w, h) {
    const copy = new Uint8ClampedArray(data);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const curLum = 0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2];
        
        let sumR = 0, sumG = 0, sumB = 0, count = 0;
        let neighbors = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nIdx = ((y + dy) * w + (x + dx)) * 4;
            const nLum = 0.299 * copy[nIdx] + 0.587 * copy[nIdx + 1] + 0.114 * copy[nIdx + 2];
            neighbors.push(nLum);
            sumR += copy[nIdx];
            sumG += copy[nIdx + 1];
            sumB += copy[nIdx + 2];
            count++;
          }
        }
        const avgLum = neighbors.reduce((a, b) => a + b, 0) / count;
        // If current pixel is a drastic speckle/dust/scratch deviation
        if (Math.abs(curLum - avgLum) > 38) {
          data[idx] = sumR / count;
          data[idx + 1] = sumG / count;
          data[idx + 2] = sumB / count;
        }
      }
    }
  }

  // Contrast & sharpness enhancement
  function filterSharpenAndContrast(data, w, h) {
    // Histogram stretch & contrast boost
    let minLum = 255, maxLum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
    }
    const range = Math.max(1, maxLum - minLum);

    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        let val = ((data[i + c] - minLum) / range) * 255;
        // S-curve contrast boost
        val = 128 + 1.2 * (val - 128);
        data[i + c] = Math.min(255, Math.max(0, val));
      }
    }
  }

  // Intelligent vintage colorization
  function filterColorize(data, w, h) {
    for (let y = 0; y < h; y++) {
      const yRel = y / h; // 0 (top) to 1 (bottom)
      for (let x = 0; x < w; x++) {
        const xRel = x / w; // 0 (left) to 1 (right)
        const idx = (y * w + x) * 4;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

        // Default neutral warmth
        let r = lum, g = lum, b = lum;

        // Face and skin tone region: center mid-upper
        const isCenterFace = (xRel > 0.22 && xRel < 0.78 && yRel > 0.18 && yRel < 0.65);
        if (isCenterFace && lum > 65 && lum < 210) {
          // Warm Arabian/Gulf skin tone synthesis
          r = Math.min(255, lum * 1.25 + 24);
          g = Math.min(255, lum * 0.98 + 12);
          b = Math.max(0, lum * 0.76 - 4);
        } else if (yRel < 0.28 && lum > 175) {
          // White ghutra / turban highlights
          r = Math.min(255, lum * 1.02);
          g = Math.min(255, lum * 1.01);
          b = Math.min(255, lum * 1.05);
        } else if (yRel < 0.25 && lum < 70) {
          // Dark agal / headdress band
          r = lum * 0.85;
          g = lum * 0.85;
          b = lum * 0.95;
        } else if (yRel >= 0.65) {
          // Thobe and traditional garments: warm cream or earth tones
          if (lum > 140) {
            r = Math.min(255, lum * 1.04);
            g = Math.min(255, lum * 1.02);
            b = Math.min(255, lum * 0.94);
          } else {
            // Bisht / brown mantle tones
            r = Math.min(255, lum * 1.15 + 10);
            g = Math.min(255, lum * 0.92);
            b = Math.max(0, lum * 0.70);
          }
        } else {
          // Background ambient: subtle Sarawat stone / heritage warmth
          r = Math.min(255, lum * 1.08 + 8);
          g = Math.min(255, lum * 1.02 + 4);
          b = Math.max(0, lum * 0.90);
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
    }
  }

  // Button actions
  const noImg = () => { if (originalImgData) return false; toast('اختر صورة أولاً'); return true; }; /* fix26: كانت الأزرار صامتة بلا صورة، والتنزيل ينزّل لوحة فارغة */
  const bAuto = $('#btn-ai-auto');
  if (bAuto) {
    bAuto.onclick = () => {
      if (noImg()) return;
      const w = canvas.width, h = canvas.height;
      const data = new Uint8ClampedArray(originalImgData.data);
      filterCleanScratches(data, w, h);
      filterSharpenAndContrast(data, w, h);
      filterColorize(data, w, h);
      currentImgData = new ImageData(data, w, h);
      ctx.putImageData(currentImgData, 0, 0);
      if (badge) badge.textContent = '🌟 تحسين وتلوين كامل';
      toast('✨ تم تحسين الصورة!');
    };
  }

  const bCol = $('#btn-ai-colorize');
  if (bCol) {
    bCol.onclick = () => {
      if (noImg()) return;
      const w = canvas.width, h = canvas.height;
      const data = new Uint8ClampedArray(currentImgData ? currentImgData.data : originalImgData.data);
      filterColorize(data, w, h);
      currentImgData = new ImageData(data, w, h);
      ctx.putImageData(currentImgData, 0, 0);
      if (badge) badge.textContent = '🎨 تلوين الصورة القديمة';
      toast('🎨 تم تلوين الصورة بنجاح!');
    };
  }

  const bClean = $('#btn-ai-clean');
  if (bClean) {
    bClean.onclick = () => {
      if (noImg()) return;
      const w = canvas.width, h = canvas.height;
      const data = new Uint8ClampedArray(currentImgData ? currentImgData.data : originalImgData.data);
      filterCleanScratches(data, w, h);
      currentImgData = new ImageData(data, w, h);
      ctx.putImageData(currentImgData, 0, 0);
      if (badge) badge.textContent = '✨ إزالة الخدوش وتصفية الشوائب';
      toast('✨ تم تنظيف الخدوش والتشويش!');
    };
  }

  const bSharp = $('#btn-ai-sharpen');
  if (bSharp) {
    bSharp.onclick = () => {
      if (noImg()) return;
      const w = canvas.width, h = canvas.height;
      const data = new Uint8ClampedArray(currentImgData ? currentImgData.data : originalImgData.data);
      filterSharpenAndContrast(data, w, h);
      currentImgData = new ImageData(data, w, h);
      ctx.putImageData(currentImgData, 0, 0);
      if (badge) badge.textContent = '🔍 تحسين التباين والحدة';
      toast('🔍 تم تحسين حدة ووضوح الملامح!');
    };
  }

  const bCompare = $('#btn-ai-compare');
  if (bCompare) {
    const showOrig = () => {
      if (!originalImgData) return;
      ctx.putImageData(originalImgData, 0, 0);
      if (badge) badge.textContent = '📷 الصورة الأصلية (قبل)';
    };
    const showProcessed = () => {
      if (!currentImgData) return;
      ctx.putImageData(currentImgData, 0, 0);
      if (badge) badge.textContent = '✨ الصورة المعالجة (بعد)';
    };

    bCompare.onmousedown = showOrig;
    bCompare.onmouseup = showProcessed;
    bCompare.ontouchstart = showOrig;
    bCompare.ontouchend = showProcessed;
    bCompare.onclick = () => {
      if (noImg()) return;
      isComparing = !isComparing;
      if (isComparing) showOrig(); else showProcessed();
    };
  }

  const bReset = $('#btn-ai-reset');
  if (bReset) {
    bReset.onclick = () => {
      if (noImg()) return;
      currentImgData = new ImageData(new Uint8ClampedArray(originalImgData.data), canvas.width, canvas.height);
      ctx.putImageData(originalImgData, 0, 0);
      if (badge) badge.textContent = '📷 الصورة الأصلية';
      toast('↩ تمت الإعادة للصورة الأصلية');
    };
  }

  const showResult = () => { isComparing = false; if (currentImgData) ctx.putImageData(currentImgData, 0, 0); }; /* fix26: التنزيل أو الحفظ أثناء «المقارنة» كان يأخذ الأصل باسم المرممة */
  const bDown = $('#btn-ai-download');
  if (bDown) {
    bDown.onclick = () => {
      if (noImg()) return;
      showResult();
      const a = document.createElement('a');
      a.download = 'almatarid-ai-restored-' + Date.now() + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast('💾 جارٍ تنزيل الصورة المرممة...');
    };
  }

  if (saveAlbumBtn) {
    saveAlbumBtn.onclick = async () => {
      if (!activeMemberId || noImg()) return;
      const m = S.byId.get(activeMemberId);
      const ans = await promptDlg('اكتب تعليقاً على الصورة المرممة:', `صورة تاريخية مرممة - ${m ? m.full_name : ''}`); if (ans === null) return;
      const cap = ans.trim() || 'صورة تاريخية مرممة'; showResult();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      if (await albumAdd(activeMemberId, { id: 'ai_restore_' + Date.now(), url: dataUrl, eventTitle: cap, year: '', caption: cap + ' (محسّنة)' }))
        toast('✅ تم حفظ الصورة المرممة في ألبوم العضو بنجاح!');
    };
  }
}

/* ---------- 82) تحليل الصور القديمة واستنتاج تاريخها ومكانها (فرع تجربة) ---------- */
function photoMeasureModal(initialUrl = '', memberId = '') {
  let activeUrl = initialUrl;
  let activeMid = memberId;
  const membersWithPhotos = S.members.filter(m => S.photos.get(m.id));

  const html = `
    <div class="photo-analysis-wrap" style="max-width:760px;text-align:right">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:10px">
        <h2 style="margin:0;font-size:1.15rem;color:var(--gold);display:flex;align-items:center;gap:8px">
          <span>🔍</span> قياس الصورة القديمة
        </h2>
      </div>

      <p style="margin:0;font-size:.875rem;color:var(--mut);line-height:1.6">
        يقيس ألوان الصورة وأبعادها داخل جهازك، ويجمع ما هو مسجل في الشجرة عن صاحبها. التقدير ظني من اللون وسنة الميلاد فقط، والتاريخ والمكان المؤكدان عند من يعرف الصورة من كبار العائلة.
      </p>

      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:rgba(15,23,42,.7);padding:10px 14px;border-radius:8px;border:1px solid var(--line)">
        <label class="ai-restore-btn" style="cursor:pointer;margin:0">
          📁 رفع صورة للفحص
          <input type="file" id="analysis-file-input" accept="image/*" style="display:none">
        </label>
        <span style="font-size:.875rem;color:var(--mut)">أو اختر صورة من العائلة:</span>
        <select id="analysis-member-select" class="fstats-btn" style="flex:1;min-width:180px;font-size:.875rem;padding:6px 10px;background:#0f172a;color:var(--txt);border:1px solid var(--line);border-radius:6px">
          <option value="">-- اختر صورة عضو لتحليلها --</option>
          ${membersWithPhotos.map(m => `
            <option value="${esc(S.photos.get(m.id))}" data-mid="${esc(m.id)}" ${m.id === memberId ? 'selected' : ''}>
              ${esc(m.full_name)} (${esc(m.city || 'العائلة')})
            </option>
          `).join('')}
        </select>
      </div>

      <div class="photo-analysis-grid">
        <div class="analysis-img-box">
          <img id="analysis-preview-img" src="" alt="صورة للتحليل" style="max-width:100%;max-height:280px;border-radius:8px;display:none;object-fit:contain;margin:0 auto">
          <div id="analysis-empty-box" style="padding:40px 10px;color:var(--mut)">
            <div style="font-size:2.5rem;margin-bottom:8px">🖼️</div>
            <div style="font-size:.875rem">اختر أو ارفع صورة قديمة لبدء التحليل الفوري</div>
          </div>
          <div id="analysis-quick-tags" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center"></div>
        </div>

        <div id="analysis-results-box" style="display:flex;flex-direction:column;gap:10px">
          <div class="analysis-card" style="border-color:var(--gold);background:rgba(245,158,11,.08)">
            <h4>📅 الفترة الزمنية والعقد المقدر</h4>
            <div id="analysis-era-text" style="font-size:1.05rem;font-weight:700;color:var(--gold);margin-bottom:4px">
              بانتظار الصورة...
            </div>
            <div id="analysis-era-detail" style="font-size:.875rem;color:var(--mut);line-height:1.5"></div>
          </div>

          <div class="analysis-card">
            <h4>📐 ما قيس من الصورة</h4>
            <div id="analysis-measure-text" style="font-size:.875rem;color:var(--txt);line-height:1.6">الألوان والأبعاد والإضاءة تظهر هنا فور إدراج الصورة.</div>
          </div>

          <div class="analysis-card">
            <h4>📍 المكان</h4>
            <div id="analysis-geo-text" style="font-size:.875rem;color:var(--txt);line-height:1.6">لا يُعرف مكان الصورة من ألوانها؛ إن كانت من جوال فيه تحديد الموقع فاستخدم «قراءة بيانات الصور».</div>
          </div>

          <div class="analysis-card">
            <h4>👥 المطابقة مع معاصري الفترة في الشجرة</h4>
            <div id="analysis-matched-members" style="font-size:.875rem;color:var(--mut);line-height:1.5"></div>
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap;gap:8px">
        <button type="button" class="fstats-btn" id="btn-copy-analysis" style="display:none;background:var(--gold);color:#0f172a;font-weight:700">
          📋 نسخ تقرير التحليل
        </button>
      </div>
    </div>
  `;

  showInfo(html);

  const imgEl = $('#analysis-preview-img');
  const emptyBox = $('#analysis-empty-box');
  const tagsBox = $('#analysis-quick-tags');
  const eraText = $('#analysis-era-text');
  const eraDetail = $('#analysis-era-detail');
  const measureText = $('#analysis-measure-text');
  const geoText = $('#analysis-geo-text');
  const matchedEl = $('#analysis-matched-members');
  const copyBtn = $('#btn-copy-analysis');

  function runAnalysis(url, mid = '') {
    if (!url) return;
    imgEl.src = url;
    imgEl.style.display = 'block';
    emptyBox.style.display = 'none';

    // Offscreen canvas analysis
    const offImg = new Image();
    offImg.crossOrigin = 'anonymous';
    offImg.onload = () => {
      const oc = document.createElement('canvas');
      const ctx = oc.getContext('2d');
      oc.width = Math.min(200, offImg.width);
      oc.height = Math.min(200, offImg.height);
      ctx.drawImage(offImg, 0, 0, oc.width, oc.height);
      const imgData = ctx.getImageData(0, 0, oc.width, oc.height).data;

      let rSum = 0, gSum = 0, bSum = 0;
      for (let i = 0; i < imgData.length; i += 4) {
        rSum += imgData[i];
        gSum += imgData[i + 1];
        bSum += imgData[i + 2];
      }
      const totalPix = imgData.length / 4;
      const rAvg = rSum / totalPix, gAvg = gSum / totalPix, bAvg = bSum / totalPix;
      let spread = 0, dev = 0; const light = (rAvg + gAvg + bAvg) / 3;
      for (let i = 0; i < imgData.length; i += 4) { spread += Math.max(imgData[i], imgData[i + 1], imgData[i + 2]) - Math.min(imgData[i], imgData[i + 1], imgData[i + 2]); dev += Math.abs((imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3 - light); }
      spread /= totalPix; dev /= totalPix;
      /* fix26: كانت تُعرض أزياء وأماكن ونسب دقة (88–94%) ثابتة لا علاقة لها بالصورة؛ الآن ما يُقاس فعلاً وما هو مسجّل فقط */
      const kind = spread < 8 ? 'أبيض وأسود' : (rAvg - bAvg > 18 && rAvg >= gAvg && gAvg >= bAvg && spread < 70) ? 'بدرجات بنية (سيبيا)' : 'ملونة';
      const born = m => { let y = m?.birth_date ? +String(m.birth_date).slice(0, 4) : parseInt(String(m?.birth_year_text || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/\d{4}/)?.[0]); if (y >= 1200 && y < 1600) y = Math.round(y * 0.970224 + 621.577); return y || 0; };
      const memberObj = mid ? S.byId.get(mid) : null, by = born(memberObj);
      const era = by ? `بعد ميلاد صاحبها (نحو ${by}م)` : 'لا يمكن الجزم بتاريخها';
      const eraNote = kind === 'ملونة' ? 'الصورة ملونة، والتصوير الملون شاع بعد 1390هـ (1970م) تقريباً. هذا تخمين من اللون وحده.' : `الصورة ${kind}، وهذا شائع في الصور الأقدم من 1400هـ (1980م) تقريباً. هذا تخمين من اللون وحده، وقد تكون صورة حديثة أُزيلت ألوانها.`;
      const measure = `الأبعاد: ${offImg.width} × ${offImg.height} نقطة · الألوان: ${kind} · الإضاءة: ${light < 85 ? 'داكنة' : light > 170 ? 'فاتحة' : 'متوسطة'} · التباين: ${dev < 28 ? 'منخفض (باهتة)' : dev > 65 ? 'عالٍ' : 'متوسط'}`;
      const place = memberObj?.city ? `المدينة المسجلة لصاحبها في الشجرة: ${memberObj.city} — وليست بالضرورة مكان الصورة.` : 'لا يُعرف مكان الصورة من ألوانها؛ إن كانت من جوال فيه تحديد الموقع فاستخدم «قراءة بيانات الصور».';

      eraText.textContent = era; eraDetail.textContent = eraNote; measureText.textContent = measure; geoText.textContent = place;
      tagsBox.innerHTML = `<span class="help-req-badge">🏷️ ${kind}</span>`;

      const peers = by ? S.members.filter(m => m.id !== mid && !m.name_masked && born(m) && Math.abs(born(m) - by) <= 10).sort((a, b) => Math.abs(born(a) - by) - Math.abs(born(b) - by)).slice(0, 6) : [];
      if (peers.length) matchedEl.innerHTML = `<div>من ولدوا في حدود عشر سنوات من ميلاده حسب الشجرة:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${peers.map(e => `<button type="button" class="x" style="color:var(--gold);font-weight:700" data-m04="profile" data-m04-id="${esc(e.id)}">${esc(e.full_name)}</button>`).join(' · ')}</div>`;
      else matchedEl.textContent = by ? 'لا يوجد في الشجرة من سُجّل ميلاده قريباً منه.' : 'اختر صورة عضو له سنة ميلاد مسجلة ليظهر أقرانه.';

      if (copyBtn) {
        copyBtn.style.display = 'inline-block';
        copyBtn.onclick = () => copyText(`📋 فحص صورة قديمة${memberObj ? ` — ${memberObj.full_name}` : ''}:\n• التاريخ: ${era}\n• ${eraNote}\n• ${measure}\n• المكان: ${place}\n\n— موقع شجرة آل مطارد`, '✅ تم نسخ تقرير الفحص');
      }
    };
    offImg.onerror = () => { imgEl.style.display = 'none'; emptyBox.style.display = ''; toast('تعذرت قراءة هذه الصورة'); };
    offImg.src = url;
  }

  // Handle member selection
  const memSel = $('#analysis-member-select');
  if (memSel) {
    memSel.onchange = (e) => {
      const val = e.target.value;
      const opt = e.target.selectedOptions[0];
      const mid = opt?.dataset?.mid || '';
      runAnalysis(val, mid);
    };
  }

  // Handle file input
  const fInp = $('#analysis-file-input');
  if (fInp) {
    fInp.onchange = async e => {
      const file = e.target.files[0]; e.target.value = '';
      const url = file && await readImage(file); if (url) runAnalysis(url, '');
    };
  }

  // Initial run
  if (initialUrl) {
    runAnalysis(initialUrl, memberId);
  } else if (membersWithPhotos.length) {
    const firstM = membersWithPhotos[0];
    runAnalysis(S.photos.get(firstM.id), firstM.id);
  }
}
