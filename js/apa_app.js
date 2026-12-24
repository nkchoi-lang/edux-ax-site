/* STEP 4 · AI 활용도 평가 (화면)
 *  응시자: 입장(직무·동의) → 설문 → 안내 → 작업(AI 대화 + 편집기 + 미리보기) → 제출 → PDF
 *  관리자: 응시 목록·채점·사람 검토·CSV (관리자 화면의 'AI 활용도 평가' 탭)
 *  시간·횟수·점수 계산은 모두 서버가 판단합니다. 이 화면은 보여 주기와 입력만 맡습니다.
 *  화면 디자인은 우리 앱의 변수·클래스(.band .btn .box .form .chipx .xtbl …)를 그대로 쓰고, 이 화면에만 필요한 .apa 스타일을 덧붙였습니다. */
(function () {
  'use strict';
  var E = null, ST = null, STAT = 0, W = null, tm = null, saveTm = null, AD = { rows: null, cfg: null, filter: { ph: '', lv: '', stt: '' } };
  var VIEW = 'home', PAGE = '', ADM = { phase: '', level: 0 };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return E.esc(s == null ? '' : s); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var LVN = { 1: 'Lv.1 입문', 2: 'Lv.2 기초활용', 3: 'Lv.3 실무적용', 4: 'Lv.4 고도화·선도' };
  var PHN = { pre: '1차', post: '2차', followup: '3차(이전 기록)' };
  var STN = { entered: '입장', surveyed: '설문 완료', working: '진행 중', submitted: '제출 완료' };
  var LEVEL_OF = { L1: 'Lv.1 입문', L2: 'Lv.2 기초활용', L3: 'Lv.3 실무적용', L4: 'Lv.4 고도화·선도', REVIEW: '사람 검토 필요' };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(ms) { ms = Math.max(0, ms); var s = Math.ceil(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function fdt(s) {
    if (!s) return '-';
    s = String(s);
    if (/(Z|[+-]\d\d:?\d\d)$/.test(s)) {            /* 서버가 UTC로 적은 시각 → 한국 시간(UTC+9)으로 표시 */
      var d = new Date(s);
      if (!isNaN(d)) { var k = new Date(d.getTime() + 9 * 3600000).toISOString(); return k.replace('T', ' ').slice(0, 16); }
    }
    return s.replace('T', ' ').slice(0, 16);
  }

  /* ------------------------------------------------------------ 스타일 */
  var CSS = '\
.apa .apa-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px}\
.apa .apa-grid{display:grid;gap:14px}\
.apa ol.rules,.apa ul.rules{margin:8px 0 0;padding-left:20px;color:var(--sub);font-size:15px;display:grid;gap:4px}\
.apa .q{border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--card);margin-bottom:12px}\
.apa .q h3{font-size:16px;margin:0 0 10px}\
.apa .aopts{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}\
.apa .pick span{min-height:48px;padding:10px 14px}\
.apa.wk{width:min(1760px,calc(100vw - 64px));margin-left:calc(50% - min(880px,calc(50vw - 32px)))}\
.apa .work{display:grid;grid-template-columns:220px minmax(0,.85fr) minmax(0,1.7fr) 260px;gap:14px;align-items:stretch}\
.apa .side .sta{flex:1 1 0;min-height:140px;resize:none}\
.apa .side .err{color:var(--warn);font-size:13px;margin-top:6px}\
.apa .side .btn{margin-top:10px;width:100%}\
.apa .col{border:1px solid var(--line);border-radius:16px;background:var(--card);padding:16px;display:flex;flex-direction:column;min-width:0;height:calc(100vh - 235px);min-height:520px}\
.apa .col h3{font-size:15px;margin:0 0 8px;color:var(--sub)}\
.apa .col>*{flex-shrink:0}.apa .col>.msgs,.apa .col>.pv,.apa .col>.ed{flex:1 1 0;min-height:120px}\
.apa .timer{font-size:38px;font-weight:800;font-family:Manrope,Pretendard,sans-serif;line-height:1.1}\
.apa .timer.warn{color:var(--warn)}\
.apa .meter{height:8px;border-radius:99px;background:var(--soft);overflow:hidden;margin:6px 0 10px}.apa .meter i{display:block;height:100%;background:var(--ink)}\
.apa .atask{font-size:15px;line-height:1.6;padding:12px 14px;background:var(--soft);border-radius:12px;margin-bottom:12px}\
.apa .convs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}\
.apa .convs button{font:inherit;font-size:13px;font-weight:700;padding:4px 12px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--sub);cursor:pointer}\
.apa .convs button[aria-selected=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}\
.apa .msgs{flex:1;overflow:auto;display:grid;gap:10px;align-content:start;padding:2px 2px 8px}\
.apa .m{border-radius:14px;padding:10px 14px;font-size:14.5px;line-height:1.65;max-width:100%;overflow-wrap:anywhere}\
.apa .m.u{background:var(--soft);justify-self:end;max-width:92%;white-space:pre-wrap}\
.apa .m.a{border:1px solid var(--line);background:var(--card)}\
.apa .m.a :is(h1,h2,h3){font-size:16px;margin:10px 0 4px}.apa .m.a :is(p,ul,ol){margin:6px 0}.apa .m.a pre{overflow:auto;background:var(--soft);padding:10px;border-radius:8px;font-size:12.5px}\
.apa .m.a table{border-collapse:collapse;font-size:13px}.apa .m.a :is(td,th){border:1px solid var(--line);padding:4px 8px}\
.apa .m .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}\
.apa .composer{display:grid;gap:8px;margin-top:8px}.apa .composer textarea{height:92px;min-height:92px;resize:none}\
.apa textarea{font:inherit;width:100%;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg);color:var(--ink);resize:vertical;box-sizing:border-box}\
.apa textarea:focus-visible,.apa input[type=text]:focus-visible{outline:3px solid var(--acc);outline-offset:1px}\
.apa .ed{flex:1;min-height:200px;font-family:ui-monospace,Consolas,monospace;font-size:13px;line-height:1.6}\
.apa .pv{flex:1;overflow:auto;border:1px solid var(--line);border-radius:12px;background:#e9eaee;padding:10px}\
.apa .pvw{position:relative;transform-origin:top left}\
.apa .pvw iframe{border:0;background:#fff;display:block;transform-origin:top left;box-shadow:0 1px 6px rgba(0,0,0,.18)}\
.apa .abar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}\
.apa .aseg{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden}\
.apa .aseg button{font:inherit;font-size:13px;font-weight:700;padding:6px 14px;border:0;background:var(--card);color:var(--sub);cursor:pointer}\
.apa .aseg button[aria-pressed=true]{background:var(--ink);color:var(--bg)}\
.apa .thinking{display:flex;gap:8px;align-items:center;color:var(--sub);font-size:14px}\
.apa .ovl{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:50;padding:16px}\
.apa .ovl .box{max-width:520px;width:100%}\
.apa .score{display:grid;gap:6px}.apa .score .r{display:grid;grid-template-columns:70px 1fr 36px;gap:8px;align-items:start;font-size:14px;padding:8px 0;border-bottom:1px solid var(--line)}\
.apa .ev{color:var(--sub);font-size:13px}\
.apa .cmp{display:grid;grid-template-columns:1fr 1fr;gap:14px}.apa .cmp .pv{max-height:560px}\
.apa .lvbar{display:flex;height:14px;border-radius:99px;overflow:hidden;background:var(--soft);margin:8px 0}.apa .lvbar i{display:block;height:100%}\
.apa .log{max-height:360px;overflow:auto;display:grid;gap:8px}\
.apa .log .m{font-size:13.5px}\
.apa .hid{position:fixed;left:-99999px;top:0}\
.apa .rkpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}.apa .rkpi div{background:var(--soft);border-radius:12px;padding:12px 14px}.apa .rkpi b{display:block;font-size:26px;font-family:Manrope,Pretendard,sans-serif;line-height:1.2}.apa .rkpi span{font-size:13px;color:var(--sub)}\
.apa .rh{font-size:15px;margin:16px 0 4px}\
.apa .stg{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:10px 0 4px}\
@media(min-width:1101px) and (max-width:1380px){.apa .work{grid-template-columns:176px minmax(0,.8fr) minmax(0,1.7fr) 224px;gap:10px}.apa .col{padding:12px}.apa .timer{font-size:30px}}\
@media(max-width:1100px){.apa .work{grid-template-columns:1fr}.apa .col.side .sta{flex:none;height:90px;min-height:90px}.apa .col{height:auto;min-height:0}.apa .msgs{max-height:60vh}.apa .pv{min-height:420px}.apa .cmp{grid-template-columns:1fr}}';
  function injectCss() {
    if ($('apaCss')) return;
    var s = document.createElement('style'); s.id = 'apaCss'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ------------------------------------------------------------ 라이브러리(필요할 때만 불러옴) */
  var LIBS = { marked: 'vendor/marked.min.js', purify: 'vendor/purify.min.js', h2c: 'vendor/html2canvas.min.js', pdf: 'vendor/jspdf.umd.min.js' }, LP = {};
  function loadLib(k) {
    if (LP[k]) return LP[k];
    LP[k] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = LIBS[k] + '?v=1'; s.onload = res;
      s.onerror = function () { delete LP[k]; rej(new Error('lib ' + k)); };
      document.head.appendChild(s);
    });
    return LP[k];
  }

  /* ------------------------------------------------------------ 안전한 렌더링 */
  var MODE = 'doc', hooked = false;
  function hook() {
    if (hooked || !window.DOMPurify) return; hooked = true;
    DOMPurify.addHook('afterSanitizeAttributes', function (n) {
      var t = n.tagName;
      if (t === 'IMG') { if (!/^(data:image\/|blob:)/i.test(n.getAttribute('src') || '')) n.remove(); return; }
      if (t === 'A') {
        if (MODE === 'chat') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); } else n.removeAttribute('href');
        return;
      }
      if (t === 'LINK') {
        var h = n.getAttribute('href') || '';
        if (!(/stylesheet/i.test(n.getAttribute('rel') || '') && /^https:\/\/fonts\.googleapis\.com\//.test(h))) n.remove();
        return;
      }
      if (n.hasAttribute && n.hasAttribute('style')) {
        n.setAttribute('style', n.getAttribute('style').replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!data:image\/)[^)]*\)/gi, 'none'));
      }
    });
  }
  function cleanCss(css) {
    return String(css).replace(/@import\s+(?:url\()?\s*['"]?(?!https:\/\/fonts\.googleapis\.com)[^;]*;?/gi, '')
      .replace(/url\(\s*(['"]?)(?!data:image\/|https:\/\/fonts\.gstatic\.com)[^)]*\)/gi, 'none');
  }
  function sanitizeDoc(html) {
    hook(); MODE = 'doc';
    var out = DOMPurify.sanitize(html, { ADD_TAGS: ['style', 'link', 'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'g', 'text', 'defs', 'lineargradient', 'stop'],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'meta', 'base', 'audio', 'video'], FORBID_ATTR: ['srcset', 'formaction', 'ping'], FORCE_BODY: true });
    var d = document.createElement('div'); d.innerHTML = out;
    d.querySelectorAll('style').forEach(function (s) { s.textContent = cleanCss(s.textContent); });
    return d.innerHTML;
  }
  function md(text) {
    if (!window.marked || !window.DOMPurify) return '<div style="white-space:pre-wrap">' + esc(text) + '</div>';
    hook(); MODE = 'chat';
    return DOMPurify.sanitize(marked.parse(String(text || ''), { gfm: true, breaks: true }), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe'], FORBID_ATTR: ['style'] });
  }
  function pickDoc(text) {
    var t = String(text || ''), re = /```[ \t]*(html|HTML|htm)?[ \t]*\r?\n([\s\S]*?)```/g, m, bl = [];
    while ((m = re.exec(t))) { if (m[1] || /^\s*</.test(m[2])) bl.push(m[2]); }
    return bl.length ? bl.sort(function (a, b) { return b.length - a.length; })[0].trim() : t;
  }
  function isHtml(t) { return /<\s*(html|body|div|section|style|p|h[1-6]|table|svg|ul|ol|main|article|header)\b/i.test(t); }
  var SIZE = { document: { w: 794, h: 1123 }, slides: { w: 1009, h: 567 } };
  var BASE = ':where(html){background:#fff}:where(body){margin:0;font:14px/1.7 Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#1a1a1a;overflow-wrap:anywhere}' +
    ':where(h1){font-size:26px;margin:0 0 12px}:where(h2){font-size:20px;margin:22px 0 8px}:where(h3){font-size:16px;margin:16px 0 6px}:where(p,ul,ol){margin:8px 0}' +
    ':where(table){border-collapse:collapse;width:100%}:where(th,td){border:1px solid #d6d8de;padding:6px 10px;text-align:left}:where(th){background:#f2f3f6}:where(img,svg){max-width:100%}' +
    ':where(blockquote){margin:10px 0;padding:6px 14px;border-left:4px solid #ccc;color:#555}:where(code){background:#f2f3f6;padding:1px 5px;border-radius:4px}';
  function buildDoc(content, layout) {
    var raw = pickDoc(content), sz = SIZE[layout] || SIZE.document, body, css = BASE;
    if (isHtml(raw)) body = sanitizeDoc(raw);
    else {
      hook(); MODE = 'doc';
      var parts = layout === 'slides' ? String(raw).split(/\r?\n[ \t]*-{3,}[ \t]*\r?\n/) : [raw];
      body = parts.map(function (p) { return '<section class="apa-pg">' + DOMPurify.sanitize(marked.parse(p, { gfm: true, breaks: true }), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe'], FORBID_ATTR: ['style', 'srcset'] }) + '</section>'; }).join('');
    }
    if (layout === 'slides') css += ':where(body){background:#e9eaee}:where(body>section,body>.apa-pg){width:' + sz.w + 'px;height:' + sz.h + 'px;box-sizing:border-box;overflow:hidden;position:relative;background:#fff;margin:0 0 16px;padding:40px 56px}';
    else css += ':where(body){width:' + sz.w + 'px;box-sizing:border-box;padding:56px 64px}';
    var csp = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src data: blob:";
    return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '"><style>' + css + '</style></head><body>' + body + '</body></html>';
  }
  /* 미리보기: 폭에 맞게 줄여서 보여 줌 */
  function renderInto(host, content, layout) {
    var sz = SIZE[layout] || SIZE.document;
    host.innerHTML = '<div class="pvw"><iframe sandbox="allow-same-origin" title="미리보기" scrolling="no"></iframe></div>';
    var wrap = host.firstChild, f = wrap.firstChild;
    f.style.width = sz.w + 'px'; f.style.height = '400px';
    function fit() {
      var cw = host.clientWidth - 20; if (cw < 60) return;
      var sc = Math.min(1, cw / sz.w), h = 400;
      try { var d = f.contentDocument; h = Math.max(200, d.documentElement.scrollHeight); } catch (e) {}
      f.style.height = h + 'px'; f.style.transform = 'scale(' + sc + ')'; wrap.style.width = sz.w * sc + 'px'; wrap.style.height = h * sc + 'px';
    }
    f.onload = function () { fit(); setTimeout(fit, 500); };
    try { f.srcdoc = buildDoc(content, layout); } catch (e) { host.innerHTML = '<p class="note">미리보기를 만들 수 없습니다.</p>'; }
    return fit;
  }
  /* 페이지 이미지(PDF·채점용) */
  async function capturePages(content, layout, o) {
    o = o || {};
    await Promise.all([loadLib('marked'), loadLib('purify'), loadLib('h2c')]);
    var sz = SIZE[layout] || SIZE.document, scale = o.scale || 1.5, max = o.max || 40;
    var f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.className = 'hid'; f.style.width = sz.w + 'px'; f.style.height = '1200px';
    f.srcdoc = buildDoc(content, layout); $('apaApp').appendChild(f);
    await new Promise(function (r) { f.onload = r; }); await sleep(700);
    var d = f.contentDocument, pages = [];
    try {
      var h = d.documentElement.scrollHeight; f.style.height = h + 'px';
      if (layout === 'slides') {
        var secs = Array.prototype.filter.call(d.body.children, function (n) { return n.tagName === 'SECTION' || /apa-pg/.test(n.className); });
        if (!secs.length) secs = [d.body];
        for (var i = 0; i < secs.length && i < max; i++) {
          var c = await html2canvas(secs[i], { scale: scale, backgroundColor: '#fff', logging: false });
          pages.push({ canvas: c, wmm: 267, hmm: 150 });
        }
      } else {
        var full = await html2canvas(d.body, { scale: scale, width: sz.w, height: h, windowWidth: sz.w, windowHeight: h, backgroundColor: '#fff', logging: false });
        var ph = Math.round(sz.h * scale), n = Math.max(1, Math.ceil(full.height / ph));
        for (var p = 0; p < n && p < max; p++) {
          var sh = Math.min(ph, full.height - p * ph), cv = document.createElement('canvas'); cv.width = full.width; cv.height = sh;
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, sh); cx.drawImage(full, 0, p * ph, full.width, sh, 0, 0, full.width, sh);
          pages.push({ canvas: cv, wmm: 210, hmm: 297 * sh / ph });
        }
      }
    } finally { f.remove(); }
    return pages;
  }
  async function savePdf(content, layout, name) {
    await loadLib('pdf');
    var pages = await capturePages(content, layout, { scale: 1.5 }), J = window.jspdf.jsPDF, pdf = null;
    pages.forEach(function (pg, i) {
      var land = layout === 'slides', fmt = land ? [267, 150] : [210, 297];
      if (!pdf) pdf = new J({ unit: 'mm', format: fmt, orientation: land ? 'landscape' : 'portrait' }); else pdf.addPage(fmt, land ? 'landscape' : 'portrait');
      pdf.addImage(pg.canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, pg.wmm, pg.hmm);
    });
    if (!pdf) throw new Error('empty');
    pdf.save(name + '.pdf');
  }
  async function judgeImages(content, layout) {
    try {
      var pages = await capturePages(content, layout, { scale: 1, max: 6 });
      return pages.map(function (pg) { return pg.canvas.toDataURL('image/jpeg', 0.7).split(',')[1]; });
    } catch (e) { return []; }
  }

  /* ------------------------------------------------------------ 서버 호출 */
  async function A(action, payload) {
    var r;
    try { r = await AXAuth.apa(action, payload || {}); } catch (e) { r = { ok: false, error: '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.' }; }
    if (!r) r = { ok: false, error: '응답이 없습니다.' };
    if (r.code === 'auth') { E.toast('로그인이 만료되었습니다. 다시 로그인해 주세요.'); }
    return r;
  }
  function setState(r) { if (r && r.ok && r.cfg) { ST = r; STAT = Date.now(); } return r; }
  function sOff() { return ST ? ST.serverNow - STAT : 0; }
  function nowS() { return Date.now() + sOff(); }
  function hold(on) { window.onbeforeunload = on ? function (e) { e.preventDefault(); e.returnValue = ''; return ''; } : null; }
  function stopTimers() { clearInterval(tm); tm = null; clearInterval(saveTm); saveTm = null; hold(false); document.removeEventListener('visibilitychange', onVis); }

  /* ------------------------------------------------------------ 응시자 화면 */
  function root() { var r = $('apaApp'); if (!r.classList.contains('apa')) r.classList.add('apa'); if (!(W && !W.done && $('apaWhy'))) r.classList.remove('wk'); return r; }
  function head(title, sub, back) {
    return '<div class="apa-top"><h1>' + esc(title) + '</h1>' + (back === false ? '' : '<button class="btn sm ghost" type="button" id="apaHome">← 홈으로</button>') + '</div>' + (sub ? '<p class="lead">' + sub + '</p>' : '');
  }
  function bindHome() { var b = $('apaHome'); if (b) b.onclick = function () { stopTimers(); VIEW = 'home'; E.home(); }; }
  function busy(msg) { root().innerHTML = head('AI 활용도 평가', '', false) + '<p class="thinking"><span class="spin"></span>' + esc(msg || '불러오는 중입니다…') + '</p>'; }
  function fail(r) { return '<div class="err" role="alert">' + esc((r && r.error) || '처리하지 못했습니다. 다시 시도해 주세요.') + '</div>'; }

  async function open() {
    PAGE = ''; injectCss(); stopTimers(); E.show('vApa'); busy();
    var r = setState(await A('apaState'));
    if (!r.ok) { root().innerHTML = head('AI 활용도 평가') + fail(r); bindHome(); return; }
    await Promise.all([loadLib('marked'), loadLib('purify')]).catch(function () {});
    route();
  }
  function route() {
    var a = ST.active;
    PAGE = ''; E.changed();
    if (!a) return viewEntry();
    if (a.status === 'entered') return viewSurvey();
    if (a.status === 'surveyed') return viewIntro();
    if (a.status === 'working') return viewWork();
    viewEntry();
  }

  function pastList() {
    if (!ST.past.length) return '';
    var per = ST.perPhase || 1;
    return (ST.phases || []).map(function (p) {
      var rows = ST.past.filter(function (x) { return x.phase === p.phase; }).slice(0, per);
      return '<div class="box" style="margin-top:14px"><div class="lab">' + esc(p.label) + ' 제출 ' + p.done + ' / ' + per + '</div><div class="xt"><table class="xtbl"><thead><tr><th>문제</th><th>제출 일시</th><th></th></tr></thead><tbody>' +
        rows.map(function (x, i) { return '<tr><td>문제 ' + (i + 1) + '</td><td>' + esc(fdt(x.submittedAt)) + '</td><td><button class="btn sm ghost" type="button" data-pdf="' + esc(x.aid) + '">결과물 PDF 받기</button></td></tr>'; }).join('') +
        '</tbody></table></div>' +
        (ST.isAdmin ? (p.done < per ? '<p class="note">' + per + '문제를 모두 제출해 주세요.</p>' : '<div class="actions" style="margin-top:12px"><button class="btn sm" type="button" data-phase="' + esc(p.phase) + '">' + (p.complete ? esc(p.label) + ' 평가 결과 보기' : esc(p.label) + ' 평가 받기') + '</button></div>') :
          (p.done < per ? '<p class="note">' + per + '문제를 모두 제출해 주세요.</p>' : stageBar(p.stage) + '<p class="note">' + SENT + '</p>')) + '</div>';
    }).join('');
  }
  function bindPdf() {
    root().querySelectorAll('[data-phase]').forEach(function (b) { b.onclick = function () { renderPhase(b.getAttribute('data-phase'), {}); }; });
    root().querySelectorAll('[data-pdf]').forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true; var t = b.textContent; b.textContent = '만드는 중…';
        try {
          var r = await A('apaMine', { aid: b.getAttribute('data-pdf') });
          if (!r.ok) throw new Error(r.error);
          await Promise.all([loadLib('marked'), loadLib('purify')]);
          await savePdf(r.content, r.layout, 'AI활용도평가_' + r.label);
        } catch (e) { E.toast('PDF를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
        b.disabled = false; b.textContent = t;
      };
    });
  }

  function viewEntry() {
    VIEW = 'entry';
    var c = ST.cfg, adm = ST.isAdmin, nx = ST.nextPhase;
    var min = ST.minutes, per = ST.perPhase || 1, got = (ST.phaseCount && ST.phaseCount[nx]) || 0, more = !adm && got > 0 && !!ST.lastJob;
    var w = ST.window || { state: 'open' }, open_ = w.state === 'open';
    var until = '';
    if (w.date) { var p_ = w.date.split('-'), e_ = new Date(Date.UTC(+p_[0], +p_[1] - 1, +p_[2] + (w.days || 5) - 1)); until = w.date + ' ~ ' + e_.toISOString().slice(0, 10) + ' (' + (w.days || 5) + '일간)'; }
    var h = head('AI 활용도 평가', 'AI와 함께 실제 업무 문서를 만드는 열린 과제입니다. 결과물의 완성도와 AI를 다룬 방식을 함께 보고 레벨을 판정합니다.');
    h += '<div class="box"><div class="lab">응시 안내</div><h3>' + (ST.canStart ? esc(c.phases[nx]) + ' 평가 · 문제 ' + Math.min(got + 1, per) + ' / ' + per : '응시 완료') + '</h3>' +
      '<ul class="rules">' + (ST.canStart && until ? '<li><b>응시 기간:</b> ' + esc(until) + '</li>' : '') + '<li><b>1차 ' + per + '문제, 2차 ' + per + '문제</b>를 풉니다. 문제은행(' + c.tasks.length + '개)에서 겹치지 않게 무작위로 출제됩니다.</li>' +
      '<li><b>문제당 제한 시간 ' + min + '분</b> — [평가 시작]을 누르는 순간부터 서버에서 잽니다. 문제와 문제 사이에는 쉴 수 있습니다.</li>' +
      '<li><b>' + per + '문제를 모두 제출해 주세요.</b> 평가 결과는 시험 종료 후 3일 이내에 담당자가 메일로 보내 드립니다. 응시 기간 안에 마쳐 주세요.</li>' +
      '<li>AI와 대화는 <b>문제당 최대 ' + c.limits.maxMsgs + '회</b>, 한 번에 ' + c.limits.maxChars.toLocaleString() + '자까지 입력할 수 있습니다.</li>' +
      '<li>AI는 이 화면 안에서만 사용합니다. 다른 화면으로 나간 횟수·시간과 붙여넣기는 기록되어 검토에 쓰입니다.</li>' +
      '<li>시간이 끝나면 작성 중인 내용이 자동으로 제출됩니다.</li></ul></div>';
    if (ST.canStart && !open_) {
      h += '<div class="err" role="alert" style="margin-top:14px">' + esc(w.error) + '</div>';
    } else if (ST.canStart && more) {
      h += '<div class="err" id="apaErr" hidden role="alert"></div><div class="actions" style="margin-top:14px"><button class="btn" type="button" id="apaNext">문제 ' + (got + 1) + ' 시작하기</button></div>';
    } else if (ST.canStart) {
      h += '<form class="form" id="apaEntry" autocomplete="off" onsubmit="return false" style="margin-top:14px"><div class="box">' +
        '<div class="row"><label for="apaJob">내 직무(한 줄)</label><input id="apaJob" type="text" maxlength="100" placeholder="예: 교육 콘텐츠 기획" style="font:inherit;width:100%;border:1.5px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--bg);color:var(--ink);box-sizing:border-box"></div>' +
        (adm ? '<div class="row" style="margin-top:10px"><label>관리자 시험 응시 옵션</label><div class="abar"><select id="apaAdmPh" style="font:inherit;padding:8px;border-radius:10px;border:1.5px solid var(--line)">' +
          Object.keys(c.phases).map(function (k) { return '<option value="' + k + '"' + (k === nx ? ' selected' : '') + '>' + esc(c.phases[k]) + '</option>'; }).join('') + '</select>' +
          '<select id="apaAdmTk" style="font:inherit;padding:8px;border-radius:10px;border:1.5px solid var(--line)"><option value="">과제: 문제은행에서 무작위</option>' + (c.tasks || []).map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.id + ' ' + t.title) + '</option>'; }).join('') + '</select>' +
          '<select id="apaAdmLv" style="font:inherit;padding:8px;border-radius:10px;border:1.5px solid var(--line)"><option value="0">시간: 현재 레벨 기준</option>' +
          [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '">시간: ' + esc(LVN[n]) + ' (' + c.minutes[n] + '분)</option>'; }).join('') + '</select></div></div>' : '') +
        '<label class="chk" for="apaConsent" style="margin-top:12px"><input id="apaConsent" type="checkbox">입력한 대화와 결과물이 AI 서비스(외부 AI 모델)로 전달되어 응답·채점에 쓰이고, 응시 기록이 담당 관리자의 보관 저장소에 저장되는 것에 동의합니다. 개인정보·기밀은 입력하지 않겠습니다.</label>' +
        '<div class="err" id="apaErr" hidden role="alert"></div><div class="actions" style="margin-top:14px"><button class="btn" type="submit" id="apaGo">' + (nx === 'pre' && !got ? '다음: 설문으로' : '다음: 과제 안내') + '</button></div></div></form>';
    } else h += '<p class="note" style="margin-top:14px">1차·2차 응시를 모두 마쳤습니다.</p>';
    h += pastList();
    root().innerHTML = h; bindHome(); bindPdf();
    var nb = $('apaNext');
    if (nb) nb.onclick = async function () {
      nb.disabled = true;
      var r = await A('apaStart', { job: ST.lastJob, consent: true });
      if (!r.ok) { var er = $('apaErr'); er.textContent = r.error; er.hidden = false; nb.disabled = false; return; }
      setState(r); route();
    };
    var f = $('apaEntry');
    if (f) f.onsubmit = async function (ev) {
      ev.preventDefault(); var err = $('apaErr'); err.hidden = true;
      var job = $('apaJob').value.trim();
      if (!job) { err.textContent = '직무를 한 줄로 입력해 주세요.'; err.hidden = false; return; }
      if (!$('apaConsent').checked) { err.textContent = '안내 사항에 동의해 주세요.'; err.hidden = false; return; }
      $('apaGo').disabled = true;
      if (adm) { ADM.phase = $('apaAdmPh').value; ADM.level = parseInt($('apaAdmLv').value, 10) || 0; }
      var r = await A('apaStart', { job: job, consent: true, phase: adm ? ADM.phase : undefined, tid: adm ? ($('apaAdmTk').value || undefined) : undefined });
      if (!r.ok) { err.textContent = r.error; err.hidden = false; $('apaGo').disabled = false; return; }
      setState(r); route();
    };
  }

  function viewSurvey() {
    VIEW = 'survey';
    var h = head('AI 활용도 평가 · 시작 전 설문', '점수에는 반영되지 않는 참고용 설문입니다. 솔직하게 답해 주세요.');
    h += '<form id="apaSv" onsubmit="return false">' + ST.cfg.survey.map(function (q) {
      return '<fieldset class="q" style="border:1px solid var(--line)"><legend style="font-weight:700;padding:0 6px">' + esc(q.id + '. ' + q.t) + (q.multi ? ' <small>(여러 개 선택)</small>' : '') + '</legend><div class="aopts">' +
        q.o.map(function (o) { return '<label class="pick"><input type="' + (q.multi ? 'checkbox' : 'radio') + '" name="' + q.id + '" value="' + esc(o) + '"><span><b>' + esc(o) + '</b></span></label>'; }).join('') + '</div></fieldset>';
    }).join('') + '<div class="err" id="apaErr" hidden role="alert"></div><div class="actions"><button class="btn" type="submit" id="apaGo">다음: 과제 안내</button></div></form>';
    root().innerHTML = h; bindHome();
    $('apaSv').onsubmit = async function (ev) {
      ev.preventDefault(); var sv = {}, err = $('apaErr');
      for (var i = 0; i < ST.cfg.survey.length; i++) {
        var q = ST.cfg.survey[i], els = Array.prototype.slice.call($('apaSv').querySelectorAll('[name=' + q.id + ']:checked')).map(function (x) { return x.value; });
        if (!els.length) { err.textContent = q.id + ' 문항에 응답해 주세요.'; err.hidden = false; return; }
        sv[q.id] = q.multi ? els : els[0];
      }
      $('apaGo').disabled = true;
      var r = await A('apaSurvey', { aid: ST.active.aid, survey: sv });
      if (!r.ok) { err.textContent = r.error; err.hidden = false; $('apaGo').disabled = false; return; }
      setState(r); route();
    };
  }

  function viewIntro() {
    VIEW = 'intro';
    var a = ST.active, c = ST.cfg, min = (ST.isAdmin && ADM.level) ? c.minutes[ADM.level] : ST.minutes;
    var h = head('AI 활용도 평가 · ' + a.label, '') +
      '<div class="box"><div class="lab">과제</div><h3>' + esc(PHN[a.phase] ? c.phases[a.phase] : '') + ' 과제 · 문제 ' + (a.seq || 1) + ' / ' + (ST.perPhase || 1) + '</h3><p style="color:var(--ink)">' + esc(ST.cfg.phases[a.phase]) + ' 평가에서 만들 자료의 주제는 [평가 시작]을 누르면 화면에 나타납니다.</p>' +
      '<ul class="rules"><li>제한 시간 <b>' + min + '분</b> · AI 대화 최대 ' + c.limits.maxMsgs + '회</li>' +
      '<li>화면 가운데에서 AI와 대화하고, 오른쪽 편집기에서 결과물을 다듬습니다. AI 답변 아래의 [편집기로 보내기]를 누르면 편집기에 들어갑니다.</li>' +
      '<li>문서형(A4 세로)과 발표형(가로 슬라이드) 중 이해에 도움이 되는 모양을 직접 고르고, 제출할 때 고른 이유를 한 줄로 적습니다.</li>' +
      '<li>작성 내용은 30초마다 자동 저장됩니다. 창을 실수로 닫아도 같은 화면에서 이어서 할 수 있고, 시간은 계속 흐릅니다.</li></ul>' +
      '<div class="actions" style="margin-top:14px"><button class="btn" type="button" id="apaBegin">평가 시작 (' + min + '분)</button></div></div>';
    root().innerHTML = h; bindHome();
    $('apaBegin').onclick = async function () {
      this.disabled = true;
      var r = await A('apaBegin', { aid: a.aid, level: ADM.level || undefined });
      if (!r.ok) { E.toast(r.error || '시작하지 못했습니다.'); this.disabled = false; return; }
      setState(r); route();
    };
  }

  /* ---- 작업 화면 ---- */
  function onVis() {
    if (!W) return;
    if (document.hidden) W.hiddenAt = Date.now();
    else if (W.hiddenAt) { W.ev.blurCount++; W.ev.blurMs += Date.now() - W.hiddenAt; W.hiddenAt = 0; }
  }
  function viewWork() {
    VIEW = 'work';
    var a = ST.active, msgs = ST.msgs || [];
    W = { aid: a.aid, att: a, msgs: msgs.slice(), conv: 1, layout: (a.editor && a.editor.layout) || 'document', sends: (a.sends || []).slice(), ev: { blurCount: 0, blurMs: 0, pastes: [] },
      deadline: Date.parse(a.deadline), total: a.minutes * 60000, used: a.usedMsgs || 0, pending: false, dirty: false, saving: false, mode: 'edit', fit: null, warned: false, done: false };
    var maxConv = msgs.reduce(function (m, x) { return Math.max(m, x.conv || 1); }, 1); W.nconv = maxConv;
    var lim = ST.cfg.limits;
    root().innerHTML = '<div class="apa-top"><h1>AI 활용도 평가 · ' + esc(a.label) + ' · 문제 ' + (a.seq || 1) + ' / ' + (ST.perPhase || 1) + '</h1><span class="tag">작업 중 — 다른 화면으로 나가면 기록됩니다</span></div>' +
      '<div class="work">' +
      '<section class="col" aria-label="과제와 남은 시간"><h3>남은 시간</h3><div class="timer" id="apaTime" aria-live="off">--:--</div><div class="meter"><i id="apaMeter" style="width:100%"></i></div>' +
      '<h3>AI 대화 남은 횟수</h3><div class="timer" style="font-size:26px" id="apaLeft">' + (lim.maxMsgs - W.used) + ' / ' + lim.maxMsgs + '</div>' +
      '<h3 style="margin-top:14px">과제</h3><div class="atask">' + esc(a.task) + '</div><div class="note" style="font-size:13px">직무: ' + esc(a.job) + '</div></section>' +
      '<section class="col" aria-label="AI 대화"><h3>AI 대화</h3><div class="convs" id="apaConvs" role="tablist"></div><div class="msgs" id="apaMsgs" aria-live="polite"></div>' +
      '<div class="composer"><textarea id="apaIn" rows="3" maxlength="' + lim.maxChars + '" placeholder="AI에게 요청하세요. (Enter: 줄바꿈 · Ctrl+Enter: 보내기)"></textarea>' +
      '<div class="abar" style="justify-content:space-between;margin:0"><span class="note" id="apaCnt" style="font-size:12.5px">0 / ' + lim.maxChars + '자</span><button class="btn sm" type="button" id="apaSend">보내기</button></div></div></section>' +
      '<section class="col" aria-label="편집기와 미리보기"><div class="abar"><div class="aseg" role="group" aria-label="보기"><button type="button" data-md="edit" aria-pressed="true">편집</button><button type="button" data-md="view" aria-pressed="false">미리보기</button></div>' +
      '<div class="aseg" role="group" aria-label="페이지 모양"><button type="button" data-ly="document">문서형</button><button type="button" data-ly="slides">발표형</button></div>' +
      '<span class="note" id="apaSaved" style="font-size:12.5px;margin-left:auto"></span></div>' +
      '<textarea class="ed" id="apaEd" spellcheck="false" placeholder="AI 답변에서 [편집기로 보내기]를 누르거나 직접 입력하세요. Markdown 또는 HTML을 쓸 수 있습니다."></textarea>' +
      '<div class="pv" id="apaPv" hidden></div></section>' +
      '<section class="col side" aria-label="제출"><h3>구성·페이지 모양을 고른 이유</h3><p class="note" style="font-size:13px;margin:0 0 8px">이 결과물의 구성과 페이지 모양(<b id="apaLyName">문서형</b>)을 왜 골랐는지 한 줄로 적어 주세요. 제출하면 수정할 수 없습니다.</p>' +
      '<textarea class="sta" id="apaWhy" maxlength="300" placeholder="예: 처음 듣는 사람이 흐름을 따라가기 쉽도록 단계별로 나누었다"></textarea><div class="err" id="apaWhyErr" hidden role="alert"></div>' +
      '<div class="note" id="apaWhyCnt" style="font-size:12.5px;margin-top:6px">0 / 300자</div><button class="btn" type="button" id="apaSubmit">제출하기</button></section></div>';
    root().classList.add('wk');
    $('apaEd').value = (a.editor && a.editor.content) || '';
    unkeep(); paintLayout(); paintConvs(); paintMsgs();
    wireWork();
    document.addEventListener('visibilitychange', onVis);
    hold(true);
    tick(); tm = setInterval(tick, 1000);
    saveTm = setInterval(function () { if (W && W.dirty) save('auto'); }, 30000);
  }
  /* 새로고침해도 방금 쓴 글이 남도록 이 탭에 임시 보관합니다(서버 자동 저장은 30초마다) */
  function keep() { if (!W || W.done) return; try { sessionStorage.setItem('apa-keep:' + W.aid, JSON.stringify({ ed: $('apaEd').value, why: $('apaWhy').value })); } catch (e) {} }
  function unkeep() {
    var k = null; try { k = JSON.parse(sessionStorage.getItem('apa-keep:' + W.aid) || 'null'); } catch (e) {}
    if (!k) return;
    if (k.why) { $('apaWhy').value = k.why; $('apaWhyCnt').textContent = k.why.length + ' / 300자'; }
    if (typeof k.ed === 'string' && k.ed !== $('apaEd').value) { $('apaEd').value = k.ed; W.dirty = true; $('apaSaved').textContent = '저장 대기'; }
  }
  function paintLayout() { var ln = $('apaLyName'); if (ln) ln.textContent = W.layout === 'slides' ? '발표형' : '문서형'; root().querySelectorAll('[data-ly]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ly') === W.layout); }); }
  function paintConvs() {
    var h = ''; for (var i = 1; i <= W.nconv; i++) { var cn = W.msgs.filter(function (m) { return (m.conv || 1) === i && m.role === 'user'; }).length; h += '<button type="button" role="tab" data-cv="' + i + '" aria-selected="' + (i === W.conv) + '">대화 ' + i + (cn ? ' (' + cn + ')' : '') + '</button>'; }
    if (W.nconv < ST.cfg.limits.maxMsgs && W.nconv < 10) h += '<button type="button" data-new="1" title="기억이 이어지지 않는 새 대화창을 엽니다">＋ 새 대화</button>';
    $('apaConvs').innerHTML = h;
  }
  function paintMsgs() {
    var box = $('apaMsgs'), list = W.msgs.filter(function (m) { return (m.conv || 1) === W.conv; });
    box.innerHTML = (list.length ? '' : '<p class="note" style="font-size:14px"><b>대화 ' + W.conv + '</b>에는 아직 주고받은 내용이 없습니다. 대화창마다 기록이 따로이며, 새 대화는 앞선 대화를 기억하지 않습니다.</p>') + list.map(function (m) {
      if (m.role === 'user') return '<div class="m u">' + esc(m.content) + '</div>';
      return '<div class="m a">' + md(m.content) + (m.truncated ? '<p class="note" style="font-size:12.5px">※ 답변이 길어 중간에 잘렸습니다. "이어서 써줘"라고 요청할 수 있습니다.</p>' : '') +
        '<div class="acts"><button class="btn sm ghost" type="button" data-send="' + m.seq + '" data-mode="replace">편집기로 보내기(바꾸기)</button><button class="btn sm ghost" type="button" data-send="' + m.seq + '" data-mode="append">끝에 붙이기</button></div></div>';
    }).join('') + (W.pending ? '<div class="thinking"><span class="spin"></span>AI가 답변을 쓰는 중입니다… (최대 1~2분)</div>' : '');
    box.scrollTop = box.scrollHeight;
  }
  function wireWork() {
    var inp = $('apaIn'), lim = ST.cfg.limits;
    inp.oninput = function () { $('apaCnt').textContent = inp.value.length + ' / ' + lim.maxChars + '자'; };
    inp.onkeydown = function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } };
    inp.addEventListener('paste', function (e) { var t = (e.clipboardData && e.clipboardData.getData('text')) || ''; W.ev.pastes.push({ where: 'chat', size: t.length, at: new Date().toISOString() }); });
    var ed = $('apaEd');
    ed.addEventListener('paste', function (e) { var t = (e.clipboardData && e.clipboardData.getData('text')) || ''; W.ev.pastes.push({ where: 'editor', size: t.length, at: new Date().toISOString() }); });
    ed.oninput = function () { W.dirty = true; $('apaSaved').textContent = '저장 대기'; keep(); };
    $('apaSend').onclick = send;
    $('apaSubmit').onclick = confirmSubmit;
    $('apaWhy').addEventListener('input', function () { keep(); $('apaWhyCnt').textContent = this.value.length + ' / 300자'; $('apaWhyErr').hidden = true; });
    $('apaConvs').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.getAttribute('data-new')) { W.nconv++; W.conv = W.nconv; } else if (b.getAttribute('data-cv')) W.conv = parseInt(b.getAttribute('data-cv'), 10); else return;
      paintConvs(); paintMsgs();
    };
    $('apaMsgs').onclick = function (e) {
      var b = e.target.closest('[data-send]'); if (!b) return;
      var m = W.msgs.filter(function (x) { return x.seq === parseInt(b.getAttribute('data-send'), 10); })[0]; if (!m) return;
      var txt = pickDoc(m.content), mode = b.getAttribute('data-mode');
      $('apaEd').value = mode === 'append' && $('apaEd').value ? $('apaEd').value.replace(/\s+$/, '') + '\n\n' + txt : txt;
      W.sends.push({ seq: m.seq, mode: mode, at: new Date().toISOString() }); W.dirty = true;
      if (isHtml(txt) && /<section\b/i.test(txt) && W.layout !== 'slides') { /* 발표형으로 바꿀지는 응시자가 직접 고릅니다 */ }
      keep(); save('send_to_editor', m.seq); E.toast('편집기에 넣었습니다');
      if (W.mode === 'view') drawPv();
    };
    root().querySelectorAll('[data-md]').forEach(function (b) { b.onclick = function () { setMode(b.getAttribute('data-md')); }; });
    root().querySelectorAll('[data-ly]').forEach(function (b) { b.onclick = function () { if (W.layout === b.getAttribute('data-ly')) return; W.layout = b.getAttribute('data-ly'); W.dirty = true; paintLayout(); save('layout_change'); if (W.mode === 'view') drawPv(); }; });
  }
  function setMode(m) {
    W.mode = m; root().querySelectorAll('[data-md]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-md') === m); });
    $('apaEd').hidden = m !== 'edit'; $('apaPv').hidden = m !== 'view';
    if (m === 'view') drawPv();
  }
  function drawPv() { var v = $('apaPv'); W.fit = renderInto(v, $('apaEd').value, W.layout); }
  window.addEventListener('resize', function () { if (W && W.fit && VIEW === 'work') W.fit(); });

  async function send() {
    if (!W || W.pending || W.done) return;
    var inp = $('apaIn'), text = inp.value.trim(), lim = ST.cfg.limits;
    if (!text) return;
    if (W.used >= lim.maxMsgs) { E.toast('대화 횟수를 모두 사용했습니다.'); return; }
    var conv = W.conv; W.pending = true; $('apaSend').disabled = true;
    W.msgs.push({ seq: -1, conv: conv, role: 'user', content: text }); inp.value = ''; inp.oninput(); paintMsgs();
    var aid = W.aid, r = await A('apaChat', { aid: aid, conv: conv, text: text });
    for (var n = 1; n <= 3 && W && !W.done && r.code === 'busy'; n++) {
      E.toast('AI 요청이 몰려 있습니다. 20초 뒤 자동으로 다시 보냅니다. (' + n + '/3)');
      await sleep(20000);
      if (!W || W.done) break;
      r = await A('apaChat', { aid: aid, conv: conv, text: text });
    }
    if (!W) return;
    W.msgs = W.msgs.filter(function (m) { return m.seq !== -1; });
    W.pending = false; $('apaSend').disabled = false;
    if (r.usedMsgs != null) { W.used = r.usedMsgs; $('apaLeft').textContent = (lim.maxMsgs - W.used) + ' / ' + lim.maxMsgs; }
    if (r.userSeq) W.msgs.push({ seq: r.userSeq, conv: conv, role: 'user', content: text });
    if (r.ok) W.msgs.push(r.reply);
    else {
      if (!r.userSeq) inp.value = text;
      W.msgs.push({ seq: 0, conv: conv, role: 'ai', content: '⚠ ' + (r.error || 'AI 답변을 받지 못했습니다.'), failed: true });
      if (r.code === 'time') finish(true);
    }
    paintConvs(); paintMsgs();
  }

  function payload(trigger, fromSeq) {
    return { aid: W.aid, editor: { content: $('apaEd').value, layout: W.layout }, trigger: trigger, fromSeq: fromSeq, sends: W.sends, events: W.ev };
  }
  async function save(trigger, fromSeq) {
    if (!W || W.saving || W.done) return;
    W.saving = true; var el = $('apaSaved'); if (el) el.textContent = '저장 중…';
    var r = await A('apaSave', payload(trigger || 'auto', fromSeq));
    if (!W) return;
    W.saving = false;
    if (r.ok) { W.dirty = false; if (el) el.textContent = '저장됨 ' + new Date().toTimeString().slice(0, 5); }
    else if (el) el.textContent = r.code === 'time' ? '시간 종료' : '저장 실패 — 다시 시도합니다';
  }
  function tick() {
    if (!W || !$('apaTime')) { clearInterval(tm); return; }
    var left = W.deadline - nowS(), t = $('apaTime');
    t.textContent = mmss(left); t.className = 'timer' + (left <= 120000 ? ' warn' : '');
    $('apaMeter').style.width = Math.max(0, Math.min(100, left / W.total * 100)) + '%';
    if (left <= 120000 && !W.warned) { W.warned = true; E.toast('남은 시간이 2분입니다. 마무리해 주세요.'); }
    if (left <= 0 && !W.done) finish(true);
  }

  function confirmSubmit() {
    if (!W || W.done) return;
    var why = $('apaWhy').value.trim();
    if (why.length < 3) { $('apaWhyErr').textContent = '구성·페이지 모양을 고른 이유를 한 줄로 적어 주세요.'; $('apaWhyErr').hidden = false; $('apaWhy').focus(); return; }
    var o = document.createElement('div'); o.className = 'ovl'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = '<div class="box"><div class="lab">제출 전 확인</div><h3>지금 제출할까요?</h3><p>제출하면 수정할 수 없습니다. 결과물과 고른 이유가 그대로 제출됩니다.</p>' +
      '<div class="actions" style="margin-top:12px"><button class="btn" type="button" id="apaOk">제출하기</button><button class="btn ghost" type="button" id="apaNo">돌아가기</button></div></div>';
    document.body.appendChild(o); $('apaOk').focus();
    $('apaNo').onclick = function () { o.remove(); };
    $('apaOk').onclick = function () { o.remove(); finish(false, why); };
  }
  async function finish(auto, why) {
    if (!W || W.done) return; W.done = true;
    var ph = W.att.phase;
    var body = $('apaApp'); var pn = document.querySelector('.ovl'); if (pn) pn.remove();
    stopTimers();
    var p = { aid: W.aid, content: $('apaEd').value, layout: W.layout, reason: why || '', auto: !!auto, sends: W.sends, events: W.ev };
    root().innerHTML = head('AI 활용도 평가', '', false) + '<p class="thinking"><span class="spin"></span>' + (auto ? '시간이 끝나 자동으로 제출하는 중입니다…' : '제출하는 중입니다…') + '</p>';
    var r = await A('apaSubmit', p), tries = 0;
    while (!r.ok && r.code !== 'state' && tries < 3) { await sleep(1500); r = await A('apaSubmit', p); tries++; }
    W = null; ST = null;
    if (!r.ok && r.code !== 'state') {
      root().innerHTML = head('AI 활용도 평가') + fail(r) + '<p class="note">작성한 내용은 마지막 자동 저장본으로 보관되어 있습니다. 잠시 후 다시 열어 확인해 주세요.</p>'; bindHome(); return;
    }
    setState(await A('apaState'));
    var per = (ST && ST.perPhase) || 1, got = (ST && ST.phaseCount && ST.phaseCount[ph]) || 0;
    if (got >= per && ST.isAdmin) { await renderPhase(ph, { done: true, auto: auto }); return; }
    if (got >= per) {
      VIEW = 'entry';
      root().innerHTML = head('제출이 완료되었습니다', (auto ? '시간 종료로 자동 제출되었습니다. ' : '') + SENT, false) + stageBar('submitted') +
        '<div class="actions" style="margin-top:14px"><button class="btn ghost" type="button" data-pdf="' + esc(p.aid) + '">마지막 결과물 PDF 받기</button><button class="btn" type="button" id="apaHome2">홈으로</button></div>';
      bindPdf();
      $('apaHome2').onclick = function () { VIEW = 'home'; E.home(); };
      return;
    }
    VIEW = 'entry';
    root().innerHTML = head('문제 ' + got + ' / ' + per + ' 제출 완료', (auto ? '시간 종료로 자동 제출되었습니다. ' : '') + '남은 문제를 이어서 풀어 주세요. 잠시 쉬었다가 해도 됩니다.', false) +
      '<div class="actions" style="margin-top:14px"><button class="btn" type="button" id="apaGoNext">다음 문제로</button><button class="btn ghost" type="button" data-pdf="' + esc(p.aid) + '">결과물 PDF 받기</button><button class="btn ghost" type="button" id="apaHome2">홈으로</button></div>';
    bindPdf();
    $('apaGoNext').onclick = function () { route(); };
    $('apaHome2').onclick = function () { VIEW = 'home'; E.home(); };
  }
  function sgn(n) { n = Number(n) || 0; return (n > 0 ? '+' : '') + n; }
  function resultBox(r) {
    function ul(a) { return a && a.length ? '<ul class="rules">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="note">-</p>'; }
    var lv = r.level === 'REVIEW' ? '담당자 확인 후 확정됩니다' : r.levelLabel;
    return '<div class="box"><div class="lab">평가 결과 · ' + esc(r.label) + '</div><h3>' + esc(lv) + '</h3>' +
      '<div class="rkpi"><div><b>' + esc(r.resultScore) + '</b><span>결과 점수 (100점 만점)</span></div><div><b>' + sgn(r.addedValue) + '</b><span>AI에게 그냥 맡겼을 때 대비 점수 (참고)</span></div><div><b>' + r.methodCount + ' / 6</b><span>AI 활용 방식 · ' + esc(r.methodGrade) + '</span></div></div>' +
      '<p class="note" style="margin:8px 0 0">레벨은 결과 점수 구간과 AI 활용 방식을 보고 정합니다. 가장 높은 Lv.4는 같은 과제를 AI에게 그냥 맡겼을 때보다 결과가 눈에 띄게 좋아야 받을 수 있어, 위의 대비 점수를 함께 봅니다.</p>' +
      (r.summary ? '<p style="margin:10px 0 0;line-height:1.7">' + esc(r.summary) + '</p>' : '') +
      (r.pending ? '<p class="note">일부 판정은 담당자가 확인한 뒤 확정되며, 확정되면 점수가 달라질 수 있습니다.</p>' : '') +
      '<h4 class="rh">잘한 점</h4>' + ul(r.strengths) + '<h4 class="rh">보완·개선하면 좋은 점</h4>' + ul(r.improvements) +
      '<h4 class="rh">결과물 항목별 점수</h4><div class="xt"><table class="xtbl"><thead><tr><th>항목</th><th>점수</th><th>근거</th></tr></thead><tbody>' +
      r.items.map(function (i) { return '<tr><td>' + esc(i.name) + '</td><td>' + i.score + ' / 3</td><td>' + esc(i.comment || '-') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h4 class="rh">AI 활용 방식</h4><div class="xt"><table class="xtbl"><thead><tr><th>항목</th><th>결과</th><th>근거</th></tr></thead><tbody>' +
      r.methods.map(function (m) { return '<tr><td>' + esc(m.name) + '</td><td>' + (m.done ? '했음' : '안 했음') + '</td><td>' + esc(m.comment || '-') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  var SENT = '모든 문제를 제출했습니다. 평가 결과는 시험 종료 후 3일 이내에 담당자가 메일로 보내 드립니다.';
  var STAGE = { progress: '문제 푸는 중', submitted: '제출 완료', grading: '채점 중', released: '결과 메일 전달' };
  /* 제출 완료 → 채점 중 → 결과 메일 전달. 메일은 앱 밖에서 보내므로 마지막 단계는 표시만 합니다 */
  function stageBar(st) {
    var order = ['submitted', 'grading', 'released'], at = order.indexOf(st === 'released' ? 'grading' : st);
    return '<div class="stg" aria-label="진행 상태: ' + esc(STAGE[st] || '') + '">' + order.map(function (k, i) { return '<span class="chipx' + (i <= at ? ' on' : '') + '"' + (i === at ? ' aria-current="step"' : '') + '>' + (i < at ? '✓ ' : '') + STAGE[k] + '</span>'; }).join('<span class="muted">→</span>') + '</div>';
  }
  /* 차수 결과: 채점 안 된 문제를 차례로 채점한 뒤(AI 호출), 종합과 문제별 결과를 보여 줍니다 */
  async function renderPhase(phase, o) {
    o = o || {}; PAGE = phase; E.changed();
    var ttl = o.done ? '제출이 완료되었습니다' : 'AI 활용도 평가 결과';
    function wait(m) { root().innerHTML = head(ttl, '', false) + '<p class="thinking"><span class="spin"></span>' + esc(m) + '</p>'; }
    wait('결과를 불러오는 중입니다…');
    var st = await A('apaPhaseResult', { phase: phase }), bad = null;
    if (!st.ok) { root().innerHTML = head(ttl) + fail(st); bindHome(); return; }
    var adm = !!(ST && ST.isAdmin), todo = adm && st.done >= st.total ? st.tasks.filter(function (t) { return !t.result; }) : [];
    for (var i = 0; i < todo.length; i++) {
      wait((o.auto ? '시간이 끝나 자동으로 제출되었습니다. ' : '') + 'AI가 결과물을 평가하는 중입니다 — 문제 ' + todo[i].seq + ' (' + (i + 1) + ' / ' + todo.length + '). 몇 분 걸립니다. 이 화면을 닫지 마세요.');
      var m = await A('apaMine', { aid: todo[i].aid });
      if (!m.ok) { bad = m; continue; }
      var imgs = String(m.content || '').trim() ? await judgeImages(m.content, m.layout) : [];
      var r = await A('apaMyResult', { aid: todo[i].aid, run: true, images: { cand: imgs } });
      if (!r.ok) { bad = r; if (/설정|요청이 많아/.test(r.error || '')) break; }
    }
    if (todo.length) st = await A('apaPhaseResult', { phase: phase });
    if (!st.ok) { root().innerHTML = head(ttl) + fail(st); bindHome(); return; }
    setState(await A('apaState'));
    var body = st.summary ? summaryBox(st) : !adm ? '<div class="box"><div class="lab">' + esc(st.label) + ' 평가</div>' + stageBar(st.stage) + '<p class="note">' + (st.tasks.some(function (t) { return t.result; }) ? '공개된 문제별 결과는 아래에서 확인할 수 있습니다.' : '아직 공개된 결과가 없습니다.') + '</p></div>' : '<div class="box"><div class="lab">평가</div>' + (st.done < st.total ? '<p class="note">' + st.total + '문제를 모두 제출하면 결과가 나옵니다. (' + st.done + ' / ' + st.total + ')</p>' : fail(bad) + '<div class="actions"><button class="btn" type="button" id="apaRetry">다시 평가하기</button></div>') + '</div>';
    body += st.tasks.map(function (t) { return t.result ? '<details style="margin-top:10px"><summary><b>문제 ' + t.seq + ' · ' + esc(t.title) + '</b> — ' + esc(t.result.level === 'REVIEW' ? '담당자 확인' : t.result.levelLabel) + ' · ' + esc(t.result.resultScore) + '점</summary>' + resultBox(t.result) + '<div class="actions" style="margin-top:8px"><button class="btn sm ghost" type="button" data-pdf="' + esc(t.aid) + '">결과물 PDF 받기</button></div></details>' : ''; }).join('');
    root().innerHTML = head(ttl, o.done ? '수고하셨습니다. 문제별 결과물은 PDF로 받아 보관할 수 있습니다.' : '', !o.done) + body +
      (o.done ? '<div class="actions" style="margin-top:14px"><button class="btn ghost" type="button" id="apaHome2">홈으로</button></div>' : '');
    bindPdf(); bindHome();
    if (o.done) $('apaHome2').onclick = function () { VIEW = 'home'; E.home(); };
    var rt = $('apaRetry'); if (rt) rt.onclick = function () { renderPhase(phase, o); };
  }
  function summaryBox(st) {
    var s = st.summary;
    function ul(a) { return a && a.length ? '<ul class="rules">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="note">-</p>'; }
    return '<div class="box"><div class="lab">' + esc(st.label) + ' 종합 결과 · ' + st.total + '문제 평균</div><h3>' + esc(s.level === 'REVIEW' ? '담당자 확인 후 확정됩니다' : s.levelLabel) + '</h3>' +
      '<div class="rkpi"><div><b>' + esc(s.resultScore) + '</b><span>결과 점수 (100점 만점)</span></div><div><b>' + sgn(s.addedValue) + '</b><span>AI에게 그냥 맡겼을 때 대비 점수 (참고)</span></div><div><b>' + s.methodCount + ' / 6</b><span>AI 활용 방식 · ' + esc(s.methodGrade) + '</span></div></div>' +
      (s.pending ? '<p class="note">일부 판정은 담당자가 확인한 뒤 확정되며, 확정되면 점수가 달라질 수 있습니다.</p>' : '') +
      '<h4 class="rh">잘한 점</h4>' + ul(s.strengths) + '<h4 class="rh">보완·개선하면 좋은 점</h4>' + ul(s.improvements) + '</div>';
  }

  /* ------------------------------------------------------------ 홈 카드 */
  function homeStatus(stEl, btn) {
    if (!stEl) return;
    function paint() {
      if (!ST) { stEl.innerHTML = '<span class="chipx">불러오는 중</span>'; return; }
      var a = ST.active, h = '';
      var per = ST.perPhase || 1;
      (ST.phases || []).forEach(function (p) { h += p.done >= per ? '<span class="chipx on">' + esc(p.label) + ' ' + (!ST.isAdmin && (p.stage === 'grading' || p.stage === 'released') ? '채점 중' : '✓ 제출') + '</span>' : '<span class="chipx">' + esc(p.label) + ' ' + p.done + ' / ' + per + ' 제출</span>'; });
      if (a) h += '<span class="chipx">' + esc(a.label) + ' 문제 ' + (a.seq || 1) + ' ' + esc(STN[a.status] || '') + '</span>';
      var w = ST.window || { state: 'open' }, shut = !a && ST.canStart && w.state !== 'open';
      if (shut && !(w.state === 'off' && ST.past.length)) h += '<span class="chipx">' + (w.state === 'off' ? '제공 안 함' : w.state === 'before' ? (+w.date.slice(5, 7)) + '/' + (+w.date.slice(8, 10)) + '부터 가능' : w.state === 'closed' ? '기간 종료' : '2차 · 일정 준비 중') + '</span>';
      if (!h) h = '<span class="chipx">미응시</span>';
      stEl.innerHTML = h;
      if (btn) btn.textContent = a ? '이어서 진행' : shut ? (ST.past.length ? '제출 내역 보기' : '응시 안내 보기') : ST.canStart ? ((ST.phaseCount && ST.phaseCount[ST.nextPhase]) ? '다음 문제 풀기' : 'AI 활용도 평가 시작') : '제출 내역 보기';
    }
    paint();
    if (!ST || Date.now() - STAT > 20000) A('apaState').then(function (r) { if (r.ok) { setState(r); } paint(); });
  }

  /* ------------------------------------------------------------ 관리자 */
  function levelChip(r) {
    if (!r.level) return '<span class="muted">-</span>';
    return '<b>' + esc(LEVEL_OF[r.level] || r.level) + '</b>';
  }
  function backToList() { AD.aid = null; adminOpen(); }
  async function adminOpen() {
    injectCss(); var el = $('adApa'); if (!el) return;
    el.classList.add('apa'); el.innerHTML = '<p class="thinking"><span class="spin"></span>불러오는 중…</p>';
    await Promise.all([loadLib('marked'), loadLib('purify')]).catch(function () {});
    var r = await A('apaAdminList');
    if (!r.ok) { el.innerHTML = fail(r); return; }
    AD.rows = r.rows; AD.phases = r.phases || []; AD.cfg = r.cfg; if (AD.aid) adminDetail(AD.aid); else adminList();
  }
  /* 관리자 목록은 두 단계입니다: 고객사 목록(AD.cust === null) → 고객사 하나의 평가자·응시 기록('' 는 고객사 미지정) */
  function custLabel(c) { return c || '고객사 미지정'; }
  function custTable(rows, phases) {
    var map = {}, names = [];
    function get(c) { c = c || ''; if (!map[c]) { map[c] = { uid: {}, pre: [0, 0], post: [0, 0], wait: 0, ready: 0, first: '', last: '' }; names.push(c); } return map[c]; }
    rows.forEach(function (x) {
      var g = get(x.customer);
      if (x.status === 'submitted' && !x.scored) g.wait++;
    });
    phases.forEach(function (p) {
      var g = get(p.customer), ph = g[p.phase], d = String(p.submittedAt || '').slice(0, 10) ? fdt(p.submittedAt).slice(0, 10) : '';
      g.uid[p.uid] = 1;
      if (ph) { ph[1]++; if (p.done >= p.total) ph[0]++; }
      if (p.complete) g.ready++;
      if (d && (!g.first || d < g.first)) g.first = d;
      if (d && d > g.last) g.last = d;
    });
    names.sort(function (a, b) { return String(map[b].last).localeCompare(String(map[a].last)) || a.localeCompare(b); });
    function cnt(v) { return v[1] ? v[0] + ' / ' + v[1] + '명' : '<span class="muted">-</span>'; }
    return '<h3 style="margin:16px 0 4px;font-size:15px">고객사별 현황</h3><p class="note" style="font-size:13px;margin:0 0 6px">고객사를 누르면 평가자별 결과를 봅니다. 1차·2차는 5문제를 모두 낸 인원 / 응시한 인원입니다.</p>' +
      '<div class="xt"><table class="xtbl"><thead><tr><th>고객사</th><th>평가자</th><th>1차 제출 완료</th><th>2차 제출 완료</th><th>채점 대기</th><th>5문제 채점 완료</th><th>제출일</th><th></th></tr></thead><tbody>' +
      (names.length ? names.map(function (c) {
        var g = map[c];
        return '<tr data-cust="' + esc(c) + '" style="cursor:pointer"><td><b>' + esc(custLabel(c)) + '</b></td><td class="c">' + Object.keys(g.uid).length + '명</td><td class="c">' + cnt(g.pre) + '</td><td class="c">' + cnt(g.post) + '</td><td class="c">' + (g.wait ? g.wait + '건' : '-') + '</td><td class="c">' + (g.ready ? g.ready + '건' : '-') + '</td><td>' + (g.first ? esc(g.first) + (g.last !== g.first ? ' ~ ' + esc(g.last) : '') : '-') + '</td><td><button class="btn sm ghost" type="button" data-cust="' + esc(c) + '">보기</button></td></tr>';
      }).join('') : '<tr><td colspan="8" class="muted">아직 응시 기록이 없습니다.</td></tr>') + '</tbody></table></div>';
  }
  function adminList() {
    AD.aid = null; E.changed();
    var el = $('adApa'), f = AD.filter, inCust = AD.cust != null;
    function mine(x) { return !inCust || (x.customer || '') === AD.cust; }
    var rows = AD.rows.filter(mine), phases = (AD.phases || []).filter(mine);
    var sub = rows.filter(function (x) { return x.status === 'submitted'; }), unscored = rows.filter(function (x) { return x.status === 'submitted' && !x.scored; }), review = rows.filter(function (x) { return x.needsReview; });
    var q = inCust ? String(f.q || '').trim().toLowerCase() : '';
    function named(x) { return !q || String(x.name || '').toLowerCase().indexOf(q) >= 0; }
    var shown = rows.filter(function (x) { return named(x) && (!f.ph || x.phase === f.ph) && (!f.lv || String(x.lv) === f.lv) && (!f.stt || (f.stt === 'review' ? x.needsReview : f.stt === 'unscored' ? (x.status === 'submitted' && !x.scored) : x.status === f.stt)); });
    var people = phases.filter(function (x) { return named(x) && (!f.ph || x.phase === f.ph) && (!f.lv || (x.complete && String(x.lv) === f.lv)); })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)) || String(b.phase).localeCompare(String(a.phase)); });
    var ready = phases.filter(function (p) { return p.complete; });
    var dist = [0, 0, 0, 0, 0]; phases.forEach(function (p) { if (p.complete) dist[p.lv || 0]++; });
    var tot = dist.reduce(function (a, b) { return a + b; }, 0), cols = ['#9aa0ac', '#cfd3dc', '#ffd84a', '#8bc34a', '#2e9d5f'];
    var sel = 'font:inherit;padding:8px;border-radius:10px;border:1.5px solid var(--line);width:auto;margin:0';
    var h = '<h2 style="font-size:20px">AI 활용도 평가</h2>' +
      (inCust ? '<div class="abar" style="align-items:center"><button class="btn sm ghost" type="button" id="apaCustBack">← 고객사 목록</button><h3 style="margin:0;font-size:18px">' + esc(custLabel(AD.cust)) + '</h3></div>'
        : '<p class="note">응시 기록은 담당자의 구글 드라이브 폴더에 파일로 저장되고, 이 목록은 시트의 요약을 보여 줍니다. AI 채점 결과는 참고용이며, 사람 검토 점수를 따로 저장해 최종 판정에 씁니다.</p>') +
      '<div class="kpis"><div class="kpi"><b class="num">' + rows.length + '</b><span>전체 응시</span></div><div class="kpi"><b class="num">' + sub.length + '</b><span>제출 완료</span></div><div class="kpi"><b class="num">' + unscored.length + '</b><span>채점 대기</span></div><div class="kpi"><b class="num">' + review.length + '</b><span>사람 검토 필요</span></div></div>' +
      '<div class="lvbar" title="레벨 분포">' + (tot ? dist.map(function (n, i) { return n ? '<i style="width:' + n / tot * 100 + '%;background:' + cols[i] + '" title="' + (i ? LVN[i] : '사람 검토') + ' ' + n + '명"></i>' : ''; }).join('') : '') + '</div>' +
      '<div class="note" style="font-size:13px">' + (tot ? [1, 2, 3, 4].map(function (i) { return LVN[i] + ' ' + dist[i]; }).join(' · ') + (dist[0] ? ' · 사람 검토 ' + dist[0] : '') : '5문제를 모두 채점한 차수가 아직 없습니다.') + '</div>' +
      '<div class="abar" style="margin-top:12px">' +
      (inCust ? '<input id="apaFq" type="search" placeholder="이름 검색" value="' + esc(f.q || '') + '" style="' + sel + ';width:150px">' +
        '<select id="apaFph" style="' + sel + '"><option value="">시점 전체</option>' + Object.keys(PHN).map(function (k) { return '<option value="' + k + '"' + (f.ph === k ? ' selected' : '') + '>' + PHN[k] + '</option>'; }).join('') + '</select>' +
        '<select id="apaFlv" style="' + sel + '"><option value="">레벨 전체</option>' + [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (f.lv === String(n) ? ' selected' : '') + '>' + LVN[n] + '</option>'; }).join('') + '</select>' +
        '<select id="apaFst" style="' + sel + '"><option value="">상태 전체</option><option value="working"' + (f.stt === 'working' ? ' selected' : '') + '>진행 중</option><option value="submitted"' + (f.stt === 'submitted' ? ' selected' : '') + '>제출 완료</option><option value="unscored"' + (f.stt === 'unscored' ? ' selected' : '') + '>채점 대기</option><option value="review"' + (f.stt === 'review' ? ' selected' : '') + '>검토 필요</option></select>' : '') +
      '<button class="btn sm" type="button" id="apaScoreAll"' + (unscored.length ? '' : ' disabled') + '>채점 대기 ' + unscored.length + '건 채점</button><button class="btn sm ghost" type="button" id="apaAnsDown"' + (unscored.length ? '' : ' disabled') + '>답안 내려받기</button><button class="btn sm ghost" type="button" id="apaScoreUp">점수 올리기</button><input type="file" id="apaScoreFile" accept=".json,application/json" hidden>' +
      '<button class="btn sm" type="button" id="apaRepAll"' + (ready.length ? '' : ' disabled') + '>채점 완료 ' + ready.length + '건 결과지 받기</button>' +
      (inCust ? '' : '<button class="btn sm ghost" type="button" id="apaCsv">CSV 받기</button><button class="btn sm ghost" type="button" id="apaTry">관리자 시험 응시</button>') +
      '<button class="btn sm ghost" type="button" id="apaReload">새로고침</button></div>' +
      '<p class="note" style="font-size:13px">답안과 결과지(PDF)는 [평가 채점] 폴더를 고르면 고객사 → 1차 평가 / 2차 평가 폴더에 저장됩니다(크롬·엣지). 결과지는 메일로 직접 보내 주세요.</p>' +
      '<div class="note" id="apaProg" hidden></div>';
    if (!inCust) h += custTable(rows, phases);
    else {
      h += '<h3 style="margin:16px 0 4px;font-size:15px">평가자별 결과</h3><div class="xt"><table class="xtbl"><thead><tr><th>이름</th><th>시점</th><th>제출</th><th>채점</th><th>종합 레벨</th><th>평균 점수</th><th>결과지</th></tr></thead><tbody>' +
        (people.length ? people.map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.label) + '</td><td class="c">' + p.done + ' / ' + p.total + '</td><td class="c">' + p.scored + ' / ' + p.total + '</td><td>' + (p.complete ? levelChip(p) : '<span class="muted">미완료</span>') + '</td><td class="c">' + (p.complete ? esc(p.resultScore) : '-') + '</td><td>' + reportCell(p) + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="muted">조건에 맞는 평가자가 없습니다.</td></tr>') + '</tbody></table></div>' +
        '<details id="apaRec"' + (AD.rec || f.stt ? ' open' : '') + ' style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">문제별 응시 기록 (' + shown.length + '건)</summary>' +
        '<div class="xt"><table class="xtbl"><thead><tr><th>이름</th><th>시점</th><th>문제</th><th>직무</th><th>상태</th><th>레벨</th><th>결과점수</th><th>부가가치</th><th>표시</th><th></th></tr></thead><tbody>' +
        (shown.length ? shown.map(function (x) {
          return '<tr><td>' + esc(x.name) + '</td><td>' + esc(PHN[x.phase] || x.phase) + '</td><td class="c">' + esc(x.seq || 1) + '</td><td>' + esc(x.job) + '</td><td>' + esc(STN[x.status] || x.status) + (x.closed ? ' <small>(자동 마감)</small>' : '') + '</td><td>' + levelChip(x) + (x.reviewed ? ' <small>(사람)</small>' : '') + '</td><td class="c">' + (x.resultScore === '' ? '-' : esc(x.resultScore)) + '</td><td class="c">' + (x.addedValue === '' ? '-' : esc(x.addedValue)) + '</td><td>' + (x.needsReview ? '<span class="tag">검토 필요</span>' : '') + '</td><td><button class="btn sm ghost" type="button" data-open="' + esc(x.aid) + '">상세</button></td></tr>';
        }).join('') : '<tr><td colspan="10" class="muted">조건에 맞는 응시가 없습니다.</td></tr>') + '</tbody></table></div></details>';
    }
    el.innerHTML = h;
    if (inCust) {
      $('apaCustBack').onclick = function () { AD.cust = null; AD.rec = false; AD.filter.q = AD.filter.ph = AD.filter.lv = AD.filter.stt = ''; adminList(); };
      $('apaFq').onchange = function () { f.q = this.value; adminList(); };
      $('apaFph').onchange = function () { f.ph = this.value; adminList(); };
      $('apaFlv').onchange = function () { f.lv = this.value; adminList(); };
      $('apaFst').onchange = function () { f.stt = this.value; adminList(); };
      $('apaRec').ontoggle = function () { AD.rec = this.open; };
    }
    $('apaReload').onclick = adminOpen;
    if (!inCust) $('apaTry').onclick = function () { open(); };
    if (!inCust) $('apaCsv').onclick = async function () {
      var r = await A('apaAdminExport'); if (!r.ok) { E.toast(r.error); return; }
      E.download('AI활용도평가_' + E.stampName() + '.csv', E.toCSV(r.rows), 'text/csv;charset=utf-8');
    };
    $('apaScoreAll').onclick = async function () {
      var btn = this, pr = $('apaProg'); btn.disabled = true; pr.hidden = false; var okN = 0, bad = 0;
      for (var i = 0; i < unscored.length; i++) {
        pr.textContent = '채점 중 ' + (i + 1) + ' / ' + unscored.length + ' — 이 화면을 닫지 마세요. (한 건에 1~3분)';
        var r = await scoreOne(unscored[i].aid);
        for (var n = 0; n < 2 && r.code === 'busy'; n++) { pr.textContent = 'AI 요청이 몰려 60초 기다립니다…'; await sleep(60000); r = await scoreOne(unscored[i].aid); }
        if (r.ok) okN++;
        else if (r.code === 'busy') { pr.textContent = 'AI 무료 한도에 걸려 ' + okN + '건 채점 후 멈췄습니다. 하루 한도라면 오후 5시 이후에 버튼을 다시 눌러 주세요. 남은 것만 채점합니다.'; btn.disabled = false; return; }
        else { bad++; if (r.code === 'ai' && /키/.test(r.error || '')) { pr.textContent = r.error; break; } }
      }
      pr.textContent = '채점 완료 ' + okN + '건' + (bad ? ', 실패 ' + bad + '건(상세 화면에서 다시 시도)' : ''); await sleep(800); adminOpen();
    };
    function prog(t) { var pr = $('apaProg'); pr.hidden = false; pr.textContent = t; }
    $('apaAnsDown').onclick = async function () {
      var btn = this, dir = await pickDir();
      if (dir === false) { prog('폴더 선택을 취소했습니다.'); return; }
      btn.disabled = true; prog('답안을 모으는 중입니다… 이 화면을 닫지 마세요.');
      var r = await A('apaAdminAnswers');
      btn.disabled = false;
      if (!r.ok) { prog(r.error); return; }
      var cust = {}, groups = {};
      AD.rows.forEach(function (x) { cust[x.aid] = x.customer; });
      var items = inCust ? r.pack.items.filter(function (it) { return (cust[it.aid] || '') === AD.cust; }) : r.pack.items;
      if (!items.length) { prog('내려받을 답안이 없습니다. [새로고침]을 눌러 주세요.'); return; }
      items.forEach(function (it) { var k = JSON.stringify([cust[it.aid] || '', it.phase]); (groups[k] = groups[k] || []).push(it); });
      try {
        var keys = Object.keys(groups);
        for (var i = 0; i < keys.length; i++) {
          var g = JSON.parse(keys[i]), pack = Object.assign({}, r.pack, { items: groups[keys[i]] });
          await saveFile(dir, g[0], g[1], 'AI활용도_답안_' + E.stampName() + '.json', new Blob([JSON.stringify(pack, null, 1)], { type: 'application/json;charset=utf-8' }));
        }
      } catch (e) { prog('파일을 저장하지 못했습니다. 폴더의 쓰기 권한을 확인하고 다시 눌러 주세요.'); return; }
      prog('답안 ' + items.length + '건을 ' + (dir ? '고객사·차수 폴더에 저장했습니다.' : '내려받았습니다.') + ' 이름·아이디는 들어 있지 않습니다. 채점이 끝나면 [점수 올리기]로 결과 파일을 올려 주세요.');
    };
    $('apaScoreUp').onclick = function () { $('apaScoreFile').click(); };
    $('apaScoreFile').onchange = async function () {
      var file = this.files && this.files[0], data = null; this.value = '';
      if (!file) return;
      try { data = JSON.parse(await file.text()); } catch (e) {}
      if (!data || data.kind !== 'eduxapa-scores' || !Array.isArray(data.items) || !data.items.length) { prog('점수 파일이 아닙니다. 채점 결과 파일(eduxapa-scores)을 골라 주세요.'); return; }
      var okN = 0, bad = [];
      for (var i = 0; i < data.items.length; i += 5) {
        prog('점수 올리는 중 ' + i + ' / ' + data.items.length + '건 — 이 화면을 닫지 마세요.');
        var r = await A('apaAdminImport', { rubricVersion: data.rubricVersion, grader: data.grader, items: data.items.slice(i, i + 5) });
        if (!r.ok) { prog(r.error + (okN ? ' (앞의 ' + okN + '건은 저장됨)' : '')); return; }
        okN += r.done; bad = bad.concat(r.failed || []);
      }
      var msg = '점수 ' + okN + '건을 저장했습니다. 확인한 뒤 [결과지]를 받아 메일로 보내 주세요.' + (bad.length ? ' 실패 ' + bad.length + '건: ' + bad.slice(0, 3).map(function (x) { return x.aid + ' (' + x.error + ')'; }).join(', ') : '');
      await adminOpen(); if ($('apaProg')) prog(msg);
    };
    async function reports(list, btn) {
      var dir = await pickDir(), okN = 0, bad = [];
      if (dir === false) { prog('폴더 선택을 취소했습니다.'); return; }
      btn.disabled = true;
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        prog('결과지 만드는 중 ' + (i + 1) + ' / ' + list.length + '건 — 이 화면을 닫지 마세요.');
        var r = await A('apaAdminReport', { uid: p.uid, phase: p.phase });
        if (!r.ok) { bad.push(p.name + ' (' + r.error + ')'); continue; }
        try {
          var pdf = await reportPdf(r);
          await saveFile(dir, r.customer, r.phase, 'AI활용도_결과지_' + safeName(r.name) + '_' + (PHN[r.phase] || r.phase) + '_' + String(p.uid).slice(-4) + '_' + E.stampName() + '.pdf', pdf.output('blob'));
          okN++;
        } catch (e) { bad.push(p.name + ' (PDF를 저장하지 못했습니다)'); }
      }
      btn.disabled = false;
      prog('결과지 ' + okN + '건을 ' + (dir ? '고객사·차수 폴더에 저장했습니다.' : '내려받았습니다.') + (bad.length ? ' 실패 ' + bad.length + '건: ' + bad.slice(0, 3).join(', ') : ''));
    }
    $('apaRepAll').onclick = function () { reports(ready, this); };
    el.onclick = function (e) {
      var c = e.target.closest('[data-cust]');
      if (c) { AD.cust = c.getAttribute('data-cust'); adminList(); return; }
      var rb = e.target.closest('[data-rep]');
      if (rb) { reports([AD.phases[+rb.getAttribute('data-rep')]], rb); return; }
      var b = e.target.closest('[data-open]'); if (b) adminDetail(b.getAttribute('data-open'));
    };
  }
  function reportCell(p) {
    if (p.scored < p.done) return '<span class="muted">채점 전</span>';
    return '<button class="btn sm" type="button" data-rep="' + AD.phases.indexOf(p) + '">PDF 받기' + (p.complete ? '' : ' (' + p.done + '/' + p.total + ')') + '</button>';
  }

  /* ---- 파일 저장: [평가 채점] 폴더를 고르면 고객사/N차 평가 폴더에 씁니다. 지원하지 않는 브라우저는 내려받기 ---- */
  var DIR = null;
  function safeName(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 60) || '이름없음'; }
  /* 돌려주는 값: 폴더 / null(내려받기로 처리) / false(사용자가 취소) */
  async function pickDir() {
    if (!window.showDirectoryPicker) return null;
    try {
      if (DIR && (await DIR.queryPermission({ mode: 'readwrite' })) === 'granted') return DIR;
      DIR = await window.showDirectoryPicker({ id: 'apa-grading', mode: 'readwrite' });
      return DIR;
    } catch (e) { return e && e.name === 'AbortError' ? false : null; }
  }
  async function saveFile(dir, customer, phase, name, blob) {
    var cn = customer ? safeName(customer) : '고객사 미지정', pn = safeName((PHN[phase] || phase) + ' 평가');
    if (!dir) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = cn + '_' + pn + '_' + name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      return;
    }
    var c = await dir.getDirectoryHandle(cn, { create: true });
    await c.getDirectoryHandle('1차 평가', { create: true }); await c.getDirectoryHandle('2차 평가', { create: true });
    var d = await c.getDirectoryHandle(pn, { create: true }), f = await d.getFileHandle(name, { create: true }), w = await f.createWritable();
    await w.write(blob); await w.close();
  }

  /* ---- 결과지 PDF: 덩어리(section)마다 그려서, 남은 자리가 모자라면 다음 쪽으로 넘깁니다 ---- */
  /* 결과지 도표: 인쇄용이라 색은 파랑 한 가지와 회색만 쓰고, 값은 글자로도 적습니다 */
  function rBar(label, v, max, text) {
    var w = Math.max(0, Math.min(100, (Number(v) || 0) / max * 100));
    return '<tr><td class="bl">' + esc(label) + '</td><td><div class="tr"><div class="fl" style="width:' + w + '%"></div></div></td><td class="bv">' + esc(text) + '</td></tr>';
  }
  function rChart(rows) { return '<table class="bars">' + rows.join('') + '</table>'; }
  function rLevel(x) {
    if (x.level === 'REVIEW') return '<p><b>레벨: 담당자 확인 후 확정</b></p>';
    var n = Number(String(x.level).replace('L', ''));
    return '<table class="steps"><tr>' + [1, 2, 3, 4].map(function (k) { return '<td class="' + (k === n ? 'on' : '') + '">' + (k === n ? '▶ ' : '') + esc(LVN[k]) + '</td>'; }).join('') + '</tr></table>';
  }
  function rTiles(x) {
    function t(lab, val, unit) { return '<td><div class="tl">' + lab + '</div><div class="tv">' + esc(val) + '<span>' + unit + '</span></div></td>'; }
    return '<table class="tiles"><tr>' + t('결과 점수', x.resultScore, ' / 100') + t('AI에게 그냥 맡겼을 때 대비', sgn(x.addedValue), '점') + t('AI 활용 방식', x.methodCount + ' / 6', ' · ' + esc(x.methodGrade)) + '</tr></table>';
  }
  /* '\f'로 시작하는 덩어리는 새 쪽에서 시작합니다 */
  function reportBlocks(r) {
    function ul(a) { return a && a.length ? '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>-</p>'; }
    function fb(x) { return '<table class="two"><tr><td><h3>잘한 점</h3>' + ul(x.strengths) + '</td><td><h3>보완·개선하면 좋은 점</h3>' + ul(x.improvements) + '</td></tr></table>'; }
    var out = ['<h1>AI 활용도 평가 결과</h1><p>' + esc(r.name) + (r.customer ? ' · ' + esc(r.customer) : '') + ' · ' + esc(r.label) + ' · 제출 ' + esc(fdt(r.submittedAt).slice(0, 10)) + ' · 제출 문제 ' + r.done + ' / ' + r.total + '</p>'];
    var s = r.summary, tasks = r.tasks;
    if (s) {
      out.push('<h2>종합 결과 (' + r.total + '문제 평균)</h2>' + rLevel(s) + rTiles(s));
      out.push('<h3>문제별 결과 점수 (100점 만점)</h3>' + rChart(tasks.map(function (t) { return rBar('문제 ' + t.seq + ' · ' + t.title, t.result.resultScore, 100, t.result.resultScore); })));
      var names = [], sum = {};
      tasks.forEach(function (t) { t.result.items.forEach(function (i) { if (!sum[i.name]) { sum[i.name] = []; names.push(i.name); } sum[i.name].push(Number(i.score) || 0); }); });
      out.push('<h3>결과물 항목별 평균 (3점 만점)</h3>' + rChart(names.map(function (n) { var v = sum[n].reduce(function (a, b) { return a + b; }, 0) / sum[n].length; return rBar(n, v, 3, (Math.round(v * 10) / 10).toFixed(1)); })));
      out.push('<h3>AI 활용 방식 (● 했음 · ○ 안 함)</h3><table class="grid"><tr><th>항목</th>' + tasks.map(function (t) { return '<th class="c">문제 ' + esc(t.seq) + '</th>'; }).join('') + '<th class="c">합계</th></tr>' +
        tasks[0].result.methods.map(function (m, k) {
          var n = 0, cells = tasks.map(function (t) { var d = t.result.methods[k] && t.result.methods[k].done; if (d) n++; return '<td class="c ' + (d ? 'yes' : 'no') + '">' + (d ? '●' : '○') + '</td>'; }).join('');
          return '<tr><td>' + esc(m.name) + '</td>' + cells + '<td class="c">' + n + ' / ' + tasks.length + '</td></tr>';
        }).join('') + '</table>');
      out.push(fb(s));
    } else out.push('<p>' + r.total + '문제를 모두 제출하지 않아 종합 레벨은 내지 않고, 제출한 문제별 결과만 담았습니다.</p>');
    tasks.forEach(function (t, idx) {
      var x = t.result;
      out.push((s || idx ? '\f' : '') + '<h2>문제 ' + esc(t.seq) + ' · ' + esc(t.title) + '</h2>' + rLevel(x) + rTiles(x) + (x.summary ? '<p>' + esc(x.summary) + '</p>' : '') + fb(x));
      out.push('<h3>결과물 항목별 점수</h3><table class="grid"><tr><th style="width:19%">항목</th><th style="width:19%">점수 (3점 만점)</th><th>근거</th></tr>' + x.items.map(function (i) { return '<tr><td>' + esc(i.name) + '</td><td><table class="mini"><tr><td><div class="tr"><div class="fl" style="width:' + (Number(i.score) || 0) / 3 * 100 + '%"></div></div></td><td class="bv">' + esc(i.score) + '</td></tr></table></td><td>' + esc(i.comment || '-') + '</td></tr>'; }).join('') + '</table>');
      out.push('<h3>AI 활용 방식</h3><table class="grid"><tr><th style="width:19%">항목</th><th style="width:19%">결과</th><th>근거</th></tr>' + x.methods.map(function (m) { return '<tr><td>' + esc(m.name) + '</td><td class="' + (m.done ? 'yes' : 'no') + '">' + (m.done ? '● 했음' : '○ 안 했음') + '</td><td>' + esc(m.comment || '-') + '</td></tr>'; }).join('') + '</table>');
    });
    return out;
  }
  async function reportPdf(r) {
    await Promise.all([loadLib('h2c'), loadLib('pdf')]);
    var css = 'body{margin:0;width:760px;background:#fff;color:#111;font:13px/1.6 "KoPubWorld돋움체",Pretendard,"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}section{padding:4px 2px 10px;background:#fff}' +
      'h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:8px 0 6px;border-bottom:2px solid #222;padding-bottom:4px}h3{font-size:13.5px;margin:10px 0 4px}p{margin:4px 0}ul{margin:4px 0;padding-left:20px}' +
      'table{border-collapse:collapse;width:100%;margin:4px 0}th,td{text-align:left;vertical-align:top}.grid th,.grid td{border:1px solid #ccc;padding:3px 8px}.grid th{background:#f2f2f2}.grid .c{text-align:center}.yes{color:#111;font-weight:700}.no{color:#777}' +
      '.bars td{padding:2px 6px;vertical-align:middle;border:0}.bars .bl{width:230px}.bv{width:40px;text-align:right;font-weight:700;white-space:nowrap}.tr{height:11px;background:#ececec;border-radius:3px}.fl{height:11px;background:#2a78d6;border-radius:0 4px 4px 0}' +
      '.mini td{border:0!important;padding:0!important;vertical-align:middle}.mini .bv{width:20px}.steps{table-layout:fixed;border-spacing:3px;border-collapse:separate}.steps td{text-align:center;padding:5px;background:#f2f2f2;color:#666;border-radius:4px}.steps td.on{background:#2a78d6;color:#fff;font-weight:700}' +
      '.tiles{table-layout:fixed}.tiles td{border:1px solid #ccc;padding:6px 10px}.tl{font-size:12px;color:#555}.tv{font-size:22px;font-weight:700}.tv span{font-size:12px;font-weight:400;color:#555}.two{table-layout:fixed}.two td{padding:0 10px 0 0;border:0}';
    var f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.style.cssText = 'position:fixed;left:-99999px;top:0;width:760px;height:1200px;border:0';
    f.srcdoc = '<!doctype html><meta charset="utf-8"><style>' + css + '</style><body>' + reportBlocks(r).map(function (b) { return b.charAt(0) === '\f' ? '<section data-brk>' + b.slice(1) + '</section>' : '<section>' + b + '</section>'; }).join('') + '</body>';
    var loaded = new Promise(function (res) { f.onload = res; });
    document.body.appendChild(f);
    try {
      await loaded; await sleep(200);
      var J = window.jspdf.jsPDF, pdf = new J({ unit: 'mm', format: [210, 297], orientation: 'portrait' }), y = 14, W_ = 182, H_ = 269;
      var secs = f.contentDocument.body.children;
      for (var i = 0; i < secs.length; i++) {
        var c = await html2canvas(secs[i], { scale: 1.6, backgroundColor: '#fff', logging: false });
        var w = W_, h = c.height / c.width * W_;
        if (h > H_) { w = W_ * H_ / h; h = H_; }
        if (y > 14 && (secs[i].hasAttribute('data-brk') || y + h > 14 + H_)) { pdf.addPage([210, 297], 'portrait'); y = 14; }
        pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 14, y, w, h); y += h + 2;
      }
      return pdf;
    } finally { f.remove(); }
  }
  async function scoreOne(aid) {
    var g = await A('apaAdminGet', { aid: aid }); if (!g.ok) return g;
    var a = g.rec.att, sub = a.submission || { content: (a.editor && a.editor.content) || '', layout: (a.editor && a.editor.layout) || 'document' };
    var b = await A('apaAdminBaseline', { aid: aid }); if (!b.ok) return b;
    var ci = String(sub.content || '').trim() ? await judgeImages(sub.content, sub.layout) : [], bi = await judgeImages(b.baseline.content, 'document');
    return A('apaAdminScore', { aid: aid, images: { cand: ci, base: bi } });
  }

  function adminFeedback(f) {
    if (!f) return '';
    var li = function (a) { return (a || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); };
    return '<div class="box" style="margin-top:14px"><div class="lab">응시자에게 나간 코멘트 (' + (f.source === 'ai' ? 'AI 작성' : '기준 문구') + ')</div>' +
      (f.summary ? '<p style="color:var(--ink);margin:6px 0">' + esc(f.summary) + '</p>' : '') +
      (f.strengths && f.strengths.length ? '<div class="lab">잘한 점</div><ul class="rules">' + li(f.strengths) + '</ul>' : '') +
      (f.improvements && f.improvements.length ? '<div class="lab">보완·개선하면 좋은 점</div><ul class="rules">' + li(f.improvements) + '</ul>' : '') + '</div>';
  }
  function scoreTable(cfg, run, base) {
    if (!run) return '<p class="note">아직 채점하지 않았습니다.</p>';
    var r7 = cfg.items.map(function (it) {
      var c = run.candidate[it.id], b = base && base[it.id];
      return '<div class="r"><b>' + it.id + '</b><div>' + esc(it.name) + '<div class="ev">' + esc(c.evidence || '') + '</div></div><b>' + c.score + (b ? ' <small class="muted">(기본값 ' + b.score + ')</small>' : '') + '</b></div>';
    }).join('');
    var k6 = cfg.ks.map(function (k) { var m = run.method[k.id]; return '<div class="r"><b>' + k.id + '</b><div>' + esc(k.name) + '<div class="ev">' + esc(m.evidence || '') + '</div></div><b>' + (m.done ? '✓' : '–') + '</b></div>'; }).join('');
    return '<div class="kpis"><div class="kpi"><b class="num">' + run.resultScore + '</b><span>결과 점수</span></div><div class="kpi"><b class="num">' + run.baselineScore + '</b><span>AI 기본값 점수</span></div><div class="kpi"><b class="num">' + run.addedValue + '</b><span>부가가치</span></div><div class="kpi"><b class="num">' + esc(run.r) + '</b><span>결과 등급</span></div><div class="kpi"><b class="num">' + esc(run.methodGrade) + '</b><span>방식 등급(' + run.methodCount + '/6)</span></div></div>' +
      '<p><b>판정 레벨: ' + esc(LEVEL_OF[run.level] || run.level) + '</b></p>' +
      (run.flags && run.flags.length ? '<div class="box w"><div class="lab">검토 표시</div><ul class="rules">' + run.flags.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="score"><h3 style="margin:10px 0 0;font-size:15px">결과물 평가 (0~3점)</h3>' + r7 + '<h3 style="margin:14px 0 0;font-size:15px">AI 활용 방식 (핵심 결정 6가지)</h3>' + k6 + '</div>';
  }
  async function adminDetail(aid) {
    AD.aid = aid; E.changed();
    var el = $('adApa'); el.innerHTML = '<p class="thinking"><span class="spin"></span>불러오는 중…</p>';
    var g = await A('apaAdminGet', { aid: aid }); if (!g.ok) { el.innerHTML = fail(g) + '<button class="btn sm ghost" type="button" id="apaBack">← 목록</button>'; $('apaBack').onclick = backToList; return; }
    var rec = g.rec, a = rec.att, sc = rec.score || {}, cfg = g.cfg, sub = a.submission, base = sc.baseline, ai = sc.ai, hu = sc.human, run = hu || ai;
    var ev = a.events || {}, sv = a.survey || {};
    var h = '<div class="apa-top"><h2 style="font-size:20px;margin:0">' + esc(a.name) + ' · ' + esc(PHN[a.phase] || a.phase) + '</h2><button class="btn sm ghost" type="button" id="apaBack">← 목록</button></div>' +
      '<p class="note">고객사 ' + esc(a.customer || '-') + ' · 직무 ' + esc(a.job) + ' · 제한 ' + esc(a.minutes) + '분(시작 시 레벨 ' + (a.levelAtStart ? esc(LVN[a.levelAtStart]) : '정보 없음') + ') · 시작 ' + esc(fdt(a.startedAt)) + ' · 제출 ' + esc(fdt(a.submittedAt)) + ' · 대화 ' + (a.usedMsgs || 0) + '회 · 화면 이탈 ' + (ev.blurCount || 0) + '회/' + Math.round((ev.blurMs || 0) / 1000) + '초 · 붙여넣기 ' + ((ev.pastes || []).length) + '회 · 채점 기준 ' + esc(cfg.version) + '</p>' +
      '<div class="abar"><button class="btn sm" type="button" id="apaRescore">' + (ai ? 'AI 다시 채점' : 'AI 채점') + '</button><button class="btn sm ghost" type="button" id="apaPdf"' + (a.status === 'submitted' || (a.editor && a.editor.content) ? '' : ' disabled') + '>결과물 PDF</button><button class="btn sm ghost" type="button" id="apaDel" style="margin-left:auto">이 응시 삭제</button></div>' +
      '<div class="note" id="apaMsg" hidden></div>' +
      '<div class="box" style="margin:12px 0"><div class="lab">과제</div><p style="color:var(--ink);margin:4px 0 0">' + esc(a.task) + '</p></div>' +
      '<div class="cmp"><div><h3 style="font-size:15px">응시자 결과물 (' + (sub && sub.layout === 'slides' || (!sub && a.editor && a.editor.layout === 'slides') ? '발표형' : '문서형') + ')</h3><div class="pv" id="apaPvC"></div>' + (sub && sub.reason ? '<p class="note">고른 이유: ' + esc(sub.reason) + '</p>' : '') + '</div>' +
      '<div><h3 style="font-size:15px">AI 기본값 (고정 문장 한 번 요청)</h3><div class="pv" id="apaPvB">' + (base ? '' : '<p class="note">채점하면 생성됩니다.</p>') + '</div>' + (base ? '<p class="note" style="font-size:12.5px">요청: ' + esc(base.prompt) + '</p>' : '') + '</div></div>' +
      '<h3 style="margin-top:18px">' + (hu ? '사람 검토 결과(최종)' : 'AI 채점 결과') + '</h3>' + scoreTable(cfg, run, ai && ai.baselineItems) + adminFeedback(ai && ai.feedback) +
      (hu ? '<p class="note">사유: ' + esc(hu.note) + ' · AI 판정은 ' + esc(LEVEL_OF[ai.level] || ai.level) + '</p>' : '');
    if (ai) {
      h += '<div class="box" style="margin-top:14px"><div class="lab">사람 검토 입력 (사유 필수)</div><div class="score">' + cfg.items.map(function (it) {
        var cur = (hu || ai).candidate[it.id].score; return '<div class="r" style="grid-template-columns:70px 1fr 90px"><b>' + it.id + '</b><div>' + esc(it.name) + '</div><select data-hc="' + it.id + '" style="font:inherit;padding:6px;border-radius:8px;border:1.5px solid var(--line)">' + [0, 1, 2, 3].map(function (n) { return '<option' + (n === cur ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>';
      }).join('') + cfg.ks.map(function (k) { var cur = (hu || ai).method[k.id].done; return '<label class="chk" style="margin-top:6px"><input type="checkbox" data-hk="' + k.id + '"' + (cur ? ' checked' : '') + '>' + k.id + ' ' + esc(k.name) + '</label>'; }).join('') +
        '</div><textarea id="apaNote" rows="2" maxlength="500" placeholder="점수를 조정한 이유 (필수)" style="margin-top:8px"></textarea><div class="actions" style="margin-top:8px"><button class="btn sm" type="button" id="apaSaveRev">사람 검토 저장</button></div></div>';
    }
    var byConv = {}; rec.msgs.forEach(function (m) { (byConv[m.conv || 1] = byConv[m.conv || 1] || []).push(m); });
    h += '<details style="margin-top:14px"><summary><b>대화 기록 (' + rec.msgs.length + '건)</b></summary><div class="log">' + (rec.msgs.map(function (m) { return '<div class="m ' + (m.role === 'user' ? 'u' : 'a') + '"><small class="muted">#' + m.seq + ' · 대화 ' + (m.conv || 1) + ' · ' + (m.role === 'user' ? '응시자' : 'AI') + '</small><div style="white-space:pre-wrap">' + esc(m.content) + '</div></div>'; }).join('') || '<p class="note">대화가 없습니다.</p>') + '</div></details>' +
      '<details style="margin-top:8px"><summary><b>편집 기록·설문</b></summary><p class="note">편집 저장 ' + ((a.snaps || []).length) + '회 · 편집기로 보낸 AI 답변 ' + ((a.sends || []).length) + '회</p><p class="note">설문: ' + (cfg.survey.map(function (q) { var v = sv[q.id]; return esc(q.id) + ' ' + esc(Array.isArray(v) ? v.join(', ') : v || '-'); }).join(' · ')) + '</p></details>';
    el.innerHTML = h;
    var cl = sub ? sub.layout : (a.editor && a.editor.layout) || 'document';
    Promise.all([loadLib('marked'), loadLib('purify')]).then(function () {
      var cf = renderInto($('apaPvC'), (sub ? sub.content : (a.editor && a.editor.content)) || '', cl), bf = base ? renderInto($('apaPvB'), base.content, 'document') : null;
      setTimeout(function () { cf(); if (bf) bf(); }, 700);
    });
    $('apaBack').onclick = backToList;
    var msg = $('apaMsg');
    $('apaRescore').onclick = async function () {
      this.disabled = true; msg.hidden = false; msg.textContent = 'AI가 채점하는 중입니다… (1~3분)';
      var r = await scoreOne(aid);
      if (!r.ok) { msg.textContent = r.error || '채점하지 못했습니다.'; this.disabled = false; return; }
      adminDetail(aid);
    };
    $('apaPdf').onclick = async function () { this.disabled = true; try { await loadLib('pdf'); await savePdf((sub ? sub.content : (a.editor && a.editor.content)) || '', cl, 'AI활용도_' + a.name + '_' + (PHN[a.phase] || a.phase)); } catch (e) { E.toast('PDF를 만들지 못했습니다.'); } this.disabled = false; };
    $('apaDel').onclick = async function () {
      if (!window.confirm('이 응시 기록(대화·결과물·점수)을 삭제합니다. 드라이브 파일은 휴지통으로 이동합니다. 계속할까요?')) return;
      var r = await A('apaAdminDelete', { aid: aid }); if (!r.ok) { E.toast(r.error); return; } E.toast('삭제했습니다'); backToList();
    };
    var sr = $('apaSaveRev');
    if (sr) sr.onclick = async function () {
      var cand = {}, meth = {};
      el.querySelectorAll('[data-hc]').forEach(function (s) { cand[s.getAttribute('data-hc')] = parseInt(s.value, 10); });
      el.querySelectorAll('[data-hk]').forEach(function (s) { meth[s.getAttribute('data-hk')] = s.checked ? 1 : 0; });
      var note = $('apaNote').value.trim(); if (!note) { msg.hidden = false; msg.textContent = '수정 사유를 입력해 주세요.'; return; }
      var r = await A('apaAdminReview', { aid: aid, cand: cand, meth: meth, note: note });
      if (!r.ok) { msg.hidden = false; msg.textContent = r.error; return; }
      E.toast('사람 검토를 저장했습니다'); adminDetail(aid);
    };
  }

  window.EDUXAPA = {
    init: function (edux) { E = edux; },
    open: open,
    working: function () { return !!W; },
    /* 방문 기록(뒤로가기·새로고침): 응시자 결과 화면, 관리자 고객사·상세 */
    path: function () { return PAGE ? 'result/' + PAGE : ''; },
    openResult: async function (phase) { await open(); if (!W) renderPhase(phase, {}); },
    adminPath: function () { return (AD.cust != null ? 'c/' + encodeURIComponent(AD.cust) : '') + (AD.aid ? (AD.cust != null ? '/' : '') + 'a/' + encodeURIComponent(AD.aid) : ''); },
    adminReset: function () { AD.aid = null; },
    adminSet: function (p) {   /* 목록으로 돌아가는 이동은 이미 받은 자료로 바로 그립니다(true) */
      var i = p.indexOf('a');
      AD.cust = p[0] === 'c' ? decodeURIComponent(p[1] || '') : null;
      AD.aid = i === 0 || i === 2 ? decodeURIComponent(p[i + 1] || '') : null;
      if (AD.aid || !AD.rows || !$('adApa') || !$('adApa').innerHTML) return false;
      adminList(); return true;
    },
    homeStatus: homeStatus,
    adminOpen: adminOpen,
    /* 관리자 성과 화면용: 전체 기록 내보내기 행(첫 줄 = 머리글) */
    exportRows: function () { return A('apaAdminExport'); }
  };
})();
