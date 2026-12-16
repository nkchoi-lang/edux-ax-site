/* 실무 자산 제출·검수(학습자) + 성과 대시보드·ROI·자산 아카이브·결과보고서(관리자) — part3 기능을 통합 앱에 맞게 옮긴 것.
 *  - 계산은 data/p3_core.js(AX3)와 data/p2/*.js(AX2)를 씁니다. 화면은 part1 디자인 클래스를 재사용합니다.
 *  - 데이터: 이 브라우저에 저장된 업무 역량평가 기록(EDUXP2)과 자산(ax4-assets). 필요하면 가상 데모 30명을 함께 볼 수 있습니다.
 * window.EDUX 가 만들어진 뒤 EDUXP3.init(EDUX)로 연결됩니다. */
(function () {
  'use strict';
  var E = null;
  var K_ASSET = 'ax4-assets', K_SET = 'ax4-settings', K_EXCL = 'ax4-asset-excluded';
  var AD = { tab: 'sum', src: null, wired: false, phase: 'postConf', q: '', dom: 'all', cat: 'all', open: null, cust: 'all', cmap: {} };
  function isAdmin() { return E && E.SESS && E.SESS.user.role === 'admin'; }
  function custOf(uidv, rec) { return (rec && rec.customer != null && rec.customer !== '') ? rec.customer : (AD.cmap[uidv] || ''); }
  function custOk(uidv, rec) { return !isAdmin() || AD.cust === 'all' || custOf(uidv, rec) === (AD.cust === '_none' ? '' : AD.cust); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return E.esc(s == null ? '' : s); }
  function jget(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function pct(v) { return AX3.fmtPct(v); }
  function domName(k) { return (AX2.DOMAINS[k] || { name: k }).name; }
  function uid() { return E.SESS ? E.SESS.user.id : 'anon'; }
  function settings() { return Object.assign({}, AX3.DEFAULT_SETTINGS, jget(K_SET, {})); }
  function stamp() { var d = new Date(), z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }

  /* ---------- 공통 조각 ---------- */
  function reviewHtml(r) {
    return '<div class="rvbox ' + (r.passed ? 'ok' : 'no') + '"><div class="rvscore num">' + r.score + '<small>/ 100점</small></div><div><b>' + (r.passed ? '검수 통과' : '검수 반려') + '</b><p>' + esc(r.summary) + '</p><p class="tiny">검수 방식: 규칙 기반(이 브라우저 안에서 수행, 외부 전송 없음)</p></div></div>' +
      '<h4 class="sub4">① 실무 완성도 세부 점수</h4>' + r.breakdown.map(function (b) {
        return '<div class="mini"><div class="mh"><span>' + esc(b.label) + '</span><span class="num">' + b.got + '/' + b.max + '</span></div><div class="mt"><i style="width:' + (b.got / b.max * 100) + '%"></i></div>' + (b.tip && b.got < b.max ? '<div class="mtip">💡 ' + esc(b.tip) + '</div>' : '') + '</div>';
      }).join('') +
      '<h4 class="sub4">② 보안·개인정보 노출 리스크</h4>' + (r.risks.length === 0 ? '<div class="okmsg" style="margin-top:6px">탐지된 위험 요소가 없습니다.</div>' :
        '<ul class="rks">' + r.risks.map(function (k) { return '<li class="rk ' + k.severity + '"><b>[' + (k.severity === 'high' ? '경고' : '주의') + '] ' + esc(k.kind) + '</b> <code>' + esc(k.sample) + '</code> — ' + esc(k.message) + '</li>'; }).join('') + '</ul>');
  }
  function assetsAll(includeDemo) {
    var list = jget(K_ASSET, []).filter(function (a) { return custOk(a.authorId, a); });
    if (includeDemo) list = list.concat(AX3.demoAssets());
    var ex = jget(K_EXCL, []);
    return list.map(function (a) { return ex.indexOf(a.id) >= 0 ? Object.assign({}, a, { status: 'rejected', excluded: true }) : a; });
  }

  /* ---------- 학습자: 실무 자산 제출 ---------- */
  var GOOD = '당신은 영업지원 담당자입니다. 목적: 거래처 안내 메일 초안 작성.\n입력: [거래처명], [안내 내용], [회신 기한]\n출력 형식: 제목 1줄 + 본문 5문장 이내 + 맺음말\n제약: 존댓말, 확정되지 않은 일정은 약속하지 않는다.\n예시) 제목: 납기 일정 안내 / 본문: 안녕하세요. ...\n작성 후 수치와 일정은 원문과 대조해 확인하세요.';
  var RISK = '\n[테스트] 담당자 연락처 010-0000-0000, 주민번호 000000-1000000, 문의 test@example.com\n※ 대외비 자료이므로 외부 공유 금지';
  var AS = { title: '', domain: 'plan', category: 'prompt', content: '', result: null };

  function renderAssets() {
    var mine = assetsAll(false).filter(function (a) { return a.authorId === uid(); });
    var h = '<div class="ws-top"><h1>실무 자산 제출</h1><span class="tag">검수를 통과하면 아카이브에 등록됩니다</span></div>' +
      '<form id="asForm" class="ws nc" autocomplete="off" onsubmit="return false">' +
      '<div class="wc"><h3>자산 정보</h3>' +
      '<label class="fl" for="asTitle">제목<input id="asTitle" maxlength="60" placeholder="예: 주간 보고서 자동 초안 프롬프트" value="' + esc(AS.title) + '"></label>' +
      '<label class="fl" for="asDom">업무 도메인<select id="asDom">' + Object.keys(AX2.DOMAINS).map(function (k) { return '<option value="' + k + '"' + (AS.domain === k ? ' selected' : '') + '>' + esc(domName(k)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fl" for="asCat">유형<select id="asCat">' + Object.keys(AX3.CATEGORY_LABEL).map(function (k) { return '<option value="' + k + '"' + (AS.category === k ? ' selected' : '') + '>' + esc(AX3.CATEGORY_LABEL[k]) + '</option>'; }).join('') + '</select></label>' +
      '<p class="hint">교육 후 만든 AI 업무 도구(프롬프트·워크플로·에이전트 지침)를 제출하면 <b>완성도와 보안 위험을 자동 검수</b>합니다. 개인정보·기밀은 넣지 마세요. 탐지는 이 브라우저 안에서만 이뤄집니다.</p>' +
      '<div style="margin-top:auto;padding-top:12px"><button class="btn ghost sm" type="button" id="asHome">← 홈으로</button></div></div>' +
      '<div class="wc"><div class="wfill"><label class="fl" for="asBody" style="flex:1;display:flex;flex-direction:column;margin:0">내용 <small>프롬프트 / 워크플로 설명 / 에이전트 지침 — 역할, 입력, 출력 형식, 제약 조건, 예시를 포함하세요</small><textarea id="asBody" maxlength="4000" style="font-size:14px">' + esc(AS.content) + '</textarea></label></div>' +
      '<div class="actions" style="margin-top:12px"><button class="btn sm ghost" type="button" id="asEx">예시 불러오기</button><button class="btn sm ghost" type="button" id="asRisk">보안 경고 테스트 문구 삽입</button><button class="btn" type="button" id="asGo" disabled style="margin-left:auto">AI 검수 후 제출</button></div></div>' +
      '<div class="wc"><h3>자동 검수 결과</h3><div id="asRes">' + (AS.result ? reviewHtml(AS.result) : '<div class="aistat">제출하면 완성도 점수와 보안 리스크 점검 결과가 표시됩니다.</div>') + '</div>' +
      '<h3 style="margin-top:22px">내 제출 이력 (' + mine.length + ')</h3>' + (mine.length ? '<div class="tl">' + mine.slice().reverse().map(function (a) { return '<div style="grid-template-columns:minmax(0,1fr) auto"><span><b>' + esc(a.title) + '</b><br>' + esc(AX3.CATEGORY_LABEL[a.category]) + ' · ' + esc(a.submittedAt) + ' · ' + a.review.score + '점</span><span class="xev ' + (a.status === 'approved' ? 'ok' : 'no') + '">' + (a.status === 'approved' ? '아카이브 등록' : a.excluded ? '관리자 제외' : '반려') + '</span></div>'; }).join('') + '</div>' : '<p class="muted" style="margin-top:8px">제출 이력이 없습니다.</p>') + '</div></form>';
    $('assetApp').innerHTML = h;
    var t = $('asTitle'), b = $('asBody'), go = $('asGo');
    function sync() { AS.title = t.value; AS.content = b.value; AS.domain = $('asDom').value; AS.category = $('asCat').value; go.disabled = !(t.value.trim() && b.value.trim().length >= 10); }
    ['input', 'change'].forEach(function (ev) { $('asForm').addEventListener(ev, sync); });
    sync();
    $('asEx').onclick = function () { t.value = '거래처 안내 메일 초안 프롬프트'; b.value = GOOD; sync(); };
    $('asRisk').onclick = function () { b.value += RISK; sync(); };
    $('asHome').onclick = function () { E.home(); };
    go.onclick = function () {
      sync();
      var review = AX3.reviewAsset({ title: AS.title, category: AS.category, content: AS.content });
      var list = jget(K_ASSET, []);
      list.push({ id: 'a-' + Date.now(), title: AS.title.trim(), domain: AS.domain, category: AS.category, authorId: uid(), authorName: E.SESS.user.name, content: AS.content, submittedAt: stamp(), review: review, status: review.passed ? 'approved' : 'rejected' });
      jset(K_ASSET, list);
      if (window.EDUXSYNC) EDUXSYNC.pushAsset(list[list.length - 1]);
      AS.result = review;
      if (review.passed) { AS.title = ''; AS.content = ''; }
      renderAssets(); E.toast(review.passed ? '검수를 통과해 아카이브에 등록했습니다' : '검수 결과 반려되었습니다. 개선 후 다시 제출하세요');
    };
  }

  /* ---------- 관리자 공통 ---------- */
  function realRecords() { return EDUXP2.allRecords().filter(function (r) { return custOk(r.uid || r.code, r); }); }
  function pairedReal() { return AX3.groupStats(realRecords()).all.n; }
  function records() {
    var out = [];
    if (AD.src === 'real' || AD.src === 'both') out = out.concat(realRecords());
    if (AD.src === 'demo' || AD.src === 'both') out = out.concat(AX3.demoRecords());
    return out;
  }
  function custLabel() { if (AD.cust === 'all') return ''; if (AD.cust === '_none') return '고객사 미지정'; var c = (window.EDUXADM ? EDUXADM.customers() : []).filter(function (x) { return x.code === AD.cust; })[0]; return c ? c.name : AD.cust; }
  function custSel() {
    var cs = (window.EDUXADM ? EDUXADM.customers() : []);
    return '<label for="adCust">고객사<select id="adCust"><option value="all">전체</option>' + cs.map(function (c) { return '<option value="' + esc(c.code) + '">' + esc(c.name) + '</option>'; }).join('') + '<option value="_none">(고객사 없음)</option></select>' + (cs.length ? '' : '<small>등록된 고객사가 없습니다. 회원·고객사 관리에서 먼저 등록하세요.</small>') + '</label>';
  }
  function srcBar() {
    var real = pairedReal();
    return '<div class="srcbar noprint">' + custSel() + '<label for="adSrc">데이터 범위<select id="adSrc"><option value="real">실제 기록 (' + (AXAuth.remote ? '서버 전체' : '이 브라우저') + ', 1차·2차 완료 ' + real + '명)</option><option value="demo">가상 데모 30명</option><option value="both">실제 + 가상 데모</option></select></label>' +
      '<p class="tiny">' + (AD.src === 'real' && real < AX2.CFG.minOrgN ? '실제 기록의 1차·2차 완료자가 ' + AX2.CFG.minOrgN + '명 미만이면 집계 값은 공개하지 않습니다(개인 식별 방지). 가상 데모로 화면을 확인해 보세요.' : '' + (AXAuth.remote ? '서버(구글 시트)에 저장된 전체 회원의 업무 역량평가 기록입니다.' : '업무 역량평가 기록은 각 응시자의 브라우저에 저장됩니다. 여러 PC의 기록을 합친 전사 집계는 서버 연동 후 가능합니다.') + '') + '</p></div>';
  }
  function bindSrc(rerender) {
    var s = $('adSrc'); if (!s) return; s.value = AD.src;
    s.onchange = function () { AD.src = s.value; rerender(); };
    var c = $('adCust'); if (c) { c.value = AD.cust; c.onchange = function () { AD.cust = c.value; rerender(); }; }
  }
  function kpi(label, value, unit, sub, accent) { return '<div class="kpi' + (accent ? ' acc' : '') + '"><span>' + label + '</span><b class="num">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</b><em>' + sub + '</em></div>'; }
  function hidden(a) { return !a || a.hidden || !a.n; }
  function heat(rows, cols, cell) {
    return '<div class="xt"><table class="xtbl heat"><thead><tr><th></th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r, i) {
      return '<tr><td>' + esc(r) + '</td>' + cols.map(function (c, j) { var x = cell(i, j); return '<td class="c" style="background:rgba(255,216,74,' + (x.t == null ? 0 : (0.08 + 0.55 * x.t)).toFixed(2) + ')">' + x.text + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function pairBars(rows, aLabel, bLabel, max, fmt) {   /* rows: [{name,a,b}] */
    return '<div class="pbars"><div class="lg"><span><i class="a"></i>' + aLabel + '</span><span><i class="b"></i>' + bLabel + '</span></div>' + rows.map(function (r) {
      return '<div class="pb"><div class="pn2">' + esc(r.name) + '</div><div class="pt2"><div class="t a"><i style="width:' + Math.max(0, Math.min(100, r.a / max * 100)) + '%"></i><span class="num">' + fmt(r.a) + '</span></div><div class="t b"><i style="width:' + Math.max(0, Math.min(100, r.b / max * 100)) + '%"></i><span class="num">' + fmt(r.b) + '</span></div></div></div>';
    }).join('') + '</div>';
  }
  function roiOf(gs) {
    var a = gs.all, s = settings(), head = s.headcountOverride != null ? s.headcountOverride : a.n;
    return { roi: AX3.calcRoi(head, hidden(a) ? 0 : a.saving.mean, s), s: s, base: a.n };
  }

  /* ---------- 관리자: 요약·내보내기 보조 ---------- */
  async function renderSumExtra() {
    var box = $('adSumExtra'); if (!box) return;
    box.innerHTML = '<div class="aistat"><span class="spin"></span>기본 진단 현황을 불러오는 중입니다.</div>';
    var r = await AXAuth.adminExport('results'), rows = (r && r.ok) ? r.rows.slice(1) : [];
    var lvc = [0, 0, 0, 0], aud = { '기업': 0, '학교': 0 }, sum = 0, n = 0;
    rows.forEach(function (x) { var lv = +x[6]; if (lv >= 1 && lv <= 4) lvc[lv - 1]++; if (aud[x[3]] != null) aud[x[3]]++; var sc = parseFloat(x[5]); if (isFinite(sc)) { sum += sc; n++; } });
    var p2 = realRecords(), p2u = {}; p2.forEach(function (x) { p2u[x.uid || x.code] = 1; });
    var as = assetsAll(false);
    var LV = ['입문', '기초활용', '실무적용', '고도화·선도'], mx = Math.max.apply(null, lvc.concat([1]));
    box.innerHTML = '<h2 style="font-size:20px;margin-top:28px">통합 현황</h2><div class="kpis" style="margin-top:12px">' +
      kpi('기본 진단 완료', rows.length, '건', '평균 ' + (n ? f1(sum / n) : '-') + ' / 5점 · 기업 ' + aud['기업'] + ' · 학교 ' + aud['학교']) +
      kpi('업무 역량평가 기록', p2.length, '건', '응시자 ' + Object.keys(p2u).length + '명 · 이 브라우저 기준') +
      kpi('실무 자산', as.length, '건', '통과 ' + as.filter(function (a) { return a.status === 'approved'; }).length + ' · 반려 ' + as.filter(function (a) { return a.status !== 'approved'; }).length + ' · 이 브라우저 기준') + '</div>' +
      '<h3 style="margin-top:22px;font-size:16px">기본 진단 레벨 분포</h3><div class="pbars" style="margin-top:8px">' + LV.map(function (nm, i) { return '<div class="pb"><div class="pn2">Lv.' + (i + 1) + ' ' + nm + '</div><div class="pt2"><div class="t b"><i style="width:' + (lvc[i] / mx * 100) + '%"></i><span class="num">' + lvc[i] + '명</span></div></div></div>'; }).join('') + '</div>' +
      '<div class="dl"><button class="btn ghost" type="button" id="bDlP2">업무 역량평가 기록 CSV 받기</button></div>' +
      '<p class="note">업무 역량평가·자산 데이터는 서버가 아니라 각 응시자 브라우저에 저장되므로, 이 버튼은 이 브라우저에 쌓인 기록만 내려받습니다(ID·점수만 포함, 답안 원문·이름은 제외).</p>';
    $('bDlP2').onclick = function () {
      var recs = realRecords(); if (!recs.length) { E.toast('내려받을 업무 역량평가 기록이 없습니다'); return; }
      var head = ['저장일시', 'ID', '도메인', '단계', '종합평균(4점)', '레벨(인식)', '레벨(확정)', '영역A', '영역B', '영역C', '증빙수(E1~E4)', '인정 월 절감시간(h)'];
      var data = recs.map(function (x) { var d = AX2.derive(x), t = new Date(x.ts), z = function (v) { return String(v).padStart(2, '0'); };
        return [t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()) + ' ' + z(t.getHours()) + ':' + z(t.getMinutes()), x.uid || x.code, domName(x.domain), AX2.PHASES[x.phase], f2(d.sc.overall), d.sel, d.conf, f2(d.sc.area.A), f2(d.sc.area.B), f2(d.sc.area.C), d.evd ? d.evd.count : '', d.evd ? f2(d.evd.monthlyMin / 60) : '']; });
      E.download('EDUX_업무역량평가_' + E.stampName() + '.csv', E.toCSV([head].concat(data)), 'text/csv;charset=utf-8'); E.toast('업무 역량평가 ' + data.length + '건을 내려받았습니다');
    };
  }

  /* ---------- 관리자: 성과 대시보드 ---------- */
  function renderDash() {
    var el = $('adDash'), gs = AX3.groupStats(records()), a = gs.all, doms = Object.keys(AX2.DOMAINS), ro = roiOf(gs);
    var h = srcBar();
    if (hidden(a)) { el.innerHTML = h + '<div class="aistat">1차·2차를 모두 완료한 응시자가 ' + AX2.CFG.minOrgN + '명 미만이라 집계를 표시하지 않습니다(현재 ' + a.n + '명). 위에서 ‘가상 데모 30명’을 선택하면 화면 구성을 확인할 수 있습니다.</div>'; bindSrc(renderDash); return; }
    var phaseKey = AD.phase, phaseLabel = { pre: '1차', postSel: '2차(작성 평가)', postConf: '2차(확정)' };
    h += '<div class="kpis">' +
      kpi('1차·2차 완료', a.n, '명', '전체 응시 ' + a.total + '명 · 2차 응시율 ' + pct(a.postRate)) +
      kpi('평균 종합 점수 상승', '+' + f2(a.avgDelta), '점', f2(a.preAvg) + ' → ' + f2(a.postAvg) + ' (4점 만점)', true) +
      kpi('Lv.3(실무 적용) 이상', pct(a.lv3.postConf), '', '1차 ' + pct(a.lv3.pre) + ' → 2차 확정 ' + pct(a.lv3.postConf) + ' (' + ((a.lv3.postConf - a.lv3.pre) >= 0 ? '+' : '') + Math.round((a.lv3.postConf - a.lv3.pre) * 100) + '%p)') +
      kpi('월간 절감 인건비(ROI)', AX3.fmtKRW(ro.roi.monthlyCost), '', '월 ' + Math.round(ro.roi.monthlyHours).toLocaleString('ko-KR') + '시간 · 연 ' + AX3.fmtKRW(ro.roi.annualCost)) + '</div>' +

      '<div class="band" style="padding:28px 0 0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h2 style="font-size:20px">도메인별 역량 레벨 분포 히트맵 <small class="muted" style="font-weight:400;font-size:14px">도메인 내 Lv별 인원 비율(%)</small></h2>' +
      '<div class="seg noprint">' + ['pre', 'postSel', 'postConf'].map(function (k) { return '<button type="button" data-ph="' + k + '" aria-pressed="' + (phaseKey === k) + '">' + phaseLabel[k] + '</button>'; }).join('') + '</div></div>' +
      heat(doms.map(function (k) { var g = gs.byDom[k]; return domName(k) + ' (' + g.n + '명)'; }), ['Lv.1 탐색·인지', 'Lv.2 기초 활용', 'Lv.3 실무 적용', 'Lv.4 고도화·확산'], function (i, j) {
        var g = gs.byDom[doms[i]]; if (hidden(g)) return { text: '표본 부족', t: null };
        var t = g.dist[phaseKey][j] / g.n; return { text: Math.round(t * 100) + '%', t: t };
      }) + '</div>' +

      '<div class="grid2" style="align-items:start"><div><h2 style="font-size:20px">도메인 × 영역 평균 점수 <small class="muted" style="font-weight:400;font-size:14px">2차 · 1~4점</small></h2>' +
      heat(doms.map(domName), ['A 활용 태도·리스크', 'B 프롬프트·워크플로', 'C 현업 적용·성과'], function (i, j) { var g = gs.byDom[doms[i]]; if (hidden(g)) return { text: '표본 부족', t: null }; var v = g.area['ABC'[j]].post; return { text: f2(v), t: (v - 1) / 3 }; }) + '</div>' +
      '<div><h2 style="font-size:20px">Lv.3 이상 비율 변화 <small class="muted" style="font-weight:400;font-size:14px">1차 → 2차(확정)</small></h2>' +
      pairBars([{ name: '전체', a: a.lv3.pre, b: a.lv3.postConf }].concat(doms.filter(function (k) { return !hidden(gs.byDom[k]); }).map(function (k) { return { name: domName(k), a: gs.byDom[k].lv3.pre, b: gs.byDom[k].lv3.postConf }; })), '1차', '2차(확정)', 1, pct) + '</div></div>' +

      '<div class="grid2" style="align-items:start"><div><h2 style="font-size:20px">3대 영역 평균 점수 <small class="muted" style="font-weight:400;font-size:14px">전체 · 1~4점</small></h2>' +
      pairBars(['A', 'B', 'C'].map(function (k) { return { name: k + ' ' + AX2.AREAS[k], a: a.area[k].pre, b: a.area[k].post }; }), '1차', '2차', 4, f2) + '</div>' +
      '<div><h2 style="font-size:20px">2차 증빙·정착 지표</h2><div class="xt"><table class="xtbl"><tbody>' +
      [['성장 판정(▲) 비율', pct(a.growth)], ['확인 필요(▼) 비율', pct(a.down)], ['취약 영역 개선 비율', pct(a.weakImproved)], ['증빙 2개 이상 인정', pct(a.evRate)], ['E1(절감 시간) 인정', pct(a.saving.withE1)], ['확정 레벨이 한 단계 이상 낮게 보정', pct(a.gapRate)], ['정착률(1·2차 모두 Lv.3 이상)', a.settle == null ? '2차 응시자 없음' : pct(a.settle) + ' (' + a.settleN + '명)']].map(function (x) { return '<tr><td>' + x[0] + '</td><td class="c"><b>' + x[1] + '</b></td></tr>'; }).join('') + '</tbody></table></div></div></div>';
    el.innerHTML = h; bindSrc(renderDash);
    el.querySelectorAll('[data-ph]').forEach(function (b) { b.onclick = function () { AD.phase = b.getAttribute('data-ph'); renderDash(); }; });
  }

  /* ---------- 관리자: ROI 계산기 ---------- */
  function renderRoi() {
    var el = $('adRoi'), gs = AX3.groupStats(records()), a = gs.all, ro = roiOf(gs), s = ro.s, r = ro.roi;
    var h = srcBar() + '<h2 style="font-size:20px">업무 시간 단축 · ROI 자동 계산기 <small class="muted" style="font-weight:400;font-size:14px">인원 × 1인 월 평균 절감 시간 × 평균 시급</small></h2>';
    if (hidden(a)) h += '<div class="aistat" style="margin-top:12px">절감 시간을 계산할 1차·2차 완료자가 ' + AX2.CFG.minOrgN + '명 미만입니다(현재 ' + a.n + '명). ‘가상 데모 30명’을 선택하면 계산 방식을 확인할 수 있습니다.</div>';
    var cum = Array.from({ length: 12 }, function (_, i) { return Math.round(r.monthlyCost * (i + 1) / 10000); }), mx = Math.max.apply(null, cum.concat([1]));
    h += '<div class="grid2" style="align-items:start"><form class="form" onsubmit="return false" style="margin-top:0">' +
      '<label for="rHead">대상 인원(명)<input id="rHead" type="number" min="1" value="' + (s.headcountOverride != null ? s.headcountOverride : a.n) + '"><small>기본값: 1차·2차 완료 ' + a.n + '명 (전사 확산 시 인원으로 조정)</small></label>' +
      '<label for="rWage">평균 시급(원)<input id="rWage" type="number" min="0" step="1000" value="' + s.hourlyWage + '"></label>' +
      '<label for="rCost">교육 투자비(원, 선택)<input id="rCost" type="number" min="0" step="1000000" value="' + s.trainingCost + '"><small>입력하면 연간 투자수익률(%)을 함께 표시합니다.</small></label>' +
      '<div class="note">1인 월 평균 절감 시간 <b>' + f1(r.perPerson) + '시간</b> (2차 현업 적용 기록 중 <b>인정된 E1</b>만 집계 · 보수적)</div></form>' +
      '<div><div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      kpi('월간 절감 시간', Math.round(r.monthlyHours).toLocaleString('ko-KR'), '시간', r.headcount + '명 × ' + f1(r.perPerson) + '시간') +
      kpi('연간 절감 시간', Math.round(r.annualHours).toLocaleString('ko-KR'), '시간', '월간 × 12') +
      kpi('월간 인건비 환산', AX3.fmtKRW(r.monthlyCost), '', Math.round(r.monthlyCost).toLocaleString('ko-KR') + '원', true) +
      kpi('연간 인건비 환산', AX3.fmtKRW(r.annualCost), '', r.roiPct !== null ? '투자 대비 수익률 ' + Math.round(r.roiPct) + '%' : Math.round(r.annualCost).toLocaleString('ko-KR') + '원', true) + '</div>' +
      '<h3 style="margin-top:20px;font-size:15px">월별 누적 절감 인건비 추정 <small class="muted" style="font-weight:400">단위: 만원</small></h3><div class="cum">' + cum.map(function (v, i) { return '<div><i style="height:' + Math.max(2, v / mx * 100) + '%" title="' + (i + 1) + '개월 ' + v.toLocaleString('ko-KR') + '만원"></i><span>' + (i + 1) + '</span></div>'; }).join('') + '</div><p class="tiny" style="text-align:center">개월</p></div></div>';
    el.innerHTML = h; bindSrc(renderRoi);
    function upd() { jset(K_SET, { hourlyWage: Math.max(0, +$('rWage').value || 0), trainingCost: Math.max(0, +$('rCost').value || 0), headcountOverride: $('rHead').value === '' ? null : Math.max(1, +$('rHead').value || 1) }); }
    ['rHead', 'rWage', 'rCost'].forEach(function (id) { $(id).onchange = function () { upd(); renderRoi(); }; });
  }

  /* ---------- 관리자: 자산 아카이브 ---------- */
  function renderArchive() {
    var el = $('adAssets'), all = assetsAll(AD.src === 'demo' || AD.src === 'both'), approved = all.filter(function (a) { return a.status === 'approved'; });
    if (AD.src === 'demo') { all = AX3.demoAssets(); approved = all; }
    var q = AD.q.trim().toLowerCase();
    var list = approved.filter(function (a) { return (AD.dom === 'all' || a.domain === AD.dom) && (AD.cat === 'all' || a.category === AD.cat) && (!q || (a.title + a.content + a.authorName).toLowerCase().indexOf(q) >= 0); })
      .sort(function (x, y) { return y.submittedAt.localeCompare(x.submittedAt); });
    var sel = all.filter(function (a) { return a.id === AD.open; })[0];
    var h = srcBar() + '<h2 style="font-size:20px">전사 AI 업무 자산 아카이브 <small class="muted" style="font-weight:400;font-size:14px">검수 통과 ' + approved.length + '건 · 반려·제외 ' + (all.length - approved.length) + '건</small></h2>' +
      '<div class="row noprint" style="margin-top:12px;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)"><input id="arQ" placeholder="제목·내용·작성자 검색" value="' + esc(AD.q) + '" aria-label="검색">' +
      '<select id="arDom" aria-label="도메인"><option value="all">전체 도메인</option>' + Object.keys(AX2.DOMAINS).map(function (k) { return '<option value="' + k + '"' + (AD.dom === k ? ' selected' : '') + '>' + esc(domName(k)) + '</option>'; }).join('') + '</select>' +
      '<select id="arCat" aria-label="유형"><option value="all">전체 유형</option>' + Object.keys(AX3.CATEGORY_LABEL).map(function (k) { return '<option value="' + k + '"' + (AD.cat === k ? ' selected' : '') + '>' + esc(AX3.CATEGORY_LABEL[k]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="hero" style="margin-top:16px;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)"><div class="agrid">' + (list.length ? list.map(function (a) {
        return '<button type="button" class="acard' + (a.id === AD.open ? ' on' : '') + '" data-id="' + esc(a.id) + '"><div class="ah"><span>' + esc(domName(a.domain)) + '</span><span>' + esc(AX3.CATEGORY_LABEL[a.category]) + '</span></div><h4>' + esc(a.title) + '</h4><p>' + esc(a.content) + '</p><div class="af"><span>' + esc(a.authorName) + ' · ' + esc(a.submittedAt) + '</span><b class="num">' + (a.review.risks.length ? '⚠ ' : '') + a.review.score + '점</b></div></button>';
      }).join('') : '<p class="aistat" style="grid-column:1/-1">조건에 맞는 자산이 없습니다.</p>') + '</div>' +
      '<aside class="dpanel" style="margin-top:0;position:sticky;top:76px"><div class="dhead"><b>' + (sel ? esc(sel.title) : '상세 보기') + '</b></div><div class="dbody">' + (sel ? '<pre class="code" style="max-height:220px;overflow:auto;margin:0 0 12px">' + esc(sel.content) + '</pre>' + reviewHtml(sel.review) + (sel.demo ? '<p class="note" style="margin-top:10px">가상 데모 자산입니다.</p>' : sel.status === 'approved' ? '<button class="btn sm ghost" type="button" id="arExcl" style="margin-top:12px">관리자 판단으로 아카이브에서 제외</button>' : '') : '<p class="muted">카드를 선택하면 내용과 AI 검수 결과가 표시됩니다.</p>') + '</div></aside></div>';
    el.innerHTML = h; bindSrc(renderArchive);
    $('arQ').oninput = function () { AD.q = this.value; var p = this.selectionStart; renderArchive(); var n = $('arQ'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} };
    $('arDom').onchange = function () { AD.dom = this.value; renderArchive(); };
    $('arCat').onchange = function () { AD.cat = this.value; renderArchive(); };
    el.querySelectorAll('.acard').forEach(function (c) { c.onclick = function () { AD.open = c.getAttribute('data-id'); renderArchive(); }; });
    var ex = $('arExcl'); if (ex) ex.onclick = function () { var l = jget(K_EXCL, []); l.push(sel.id); jset(K_EXCL, l); AD.open = null; renderArchive(); E.toast('아카이브에서 제외했습니다'); };
  }

  /* ---------- 관리자: 결과보고서 ---------- */
  function renderReport() {
    var el = $('adReport'), gs = AX3.groupStats(records()), a = gs.all, ro = roiOf(gs), r = ro.roi, doms = Object.keys(AX2.DOMAINS);
    var approved = assetsAll(AD.src !== 'real').filter(function (x) { return x.status === 'approved'; }).length;
    var h = srcBar() + '<div class="noprint actions" style="margin-bottom:14px"><button class="btn sm" type="button" id="rpPrint">인쇄 / PDF로 저장</button><span class="tiny" style="align-self:center">인쇄 대상을 ‘PDF로 저장’으로 선택하면 파일로 저장됩니다.</span></div>';
    if (hidden(a)) { el.innerHTML = h + '<div class="aistat">보고서를 만들 1차·2차 완료자가 ' + AX2.CFG.minOrgN + '명 미만입니다(현재 ' + a.n + '명). ‘가상 데모 30명’을 선택하면 보고서 구성을 확인할 수 있습니다.</div>'; bindSrc(renderReport); return; }
    var d = new Date();
    h += '<article class="rpt"><header><div class="eyebrow">EDUWILL AX · 기업교육 성과보고</div><h1>' + (custLabel() ? esc(custLabel()) + ' ' : '') + 'AX 역량 진단 및 성과관리 결과보고서</h1><p class="note">작성일 ' + d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') + ' · 대상 ' + a.n + '명 (' + doms.filter(function (k) { return gs.byDom[k].total; }).length + '개 도메인) · ' + (AD.src === 'real' ? '실제 기록' : AD.src === 'demo' ? '가상 데모 데이터' : '실제 기록 + 가상 데모 데이터') + '</p></header>' +
      '<h2>1. 핵심 성과 요약</h2><ul class="rl"><li>▪ 평균 종합 점수 ' + f2(a.preAvg) + ' → ' + f2(a.postAvg) + ' (+' + f2(a.avgDelta) + '점, 4점 만점)</li>' +
      '<li>▪ Lv.3(실무 적용) 이상 비율 ' + pct(a.lv3.pre) + ' → ' + pct(a.lv3.postConf) + ' (2차 확정 레벨 기준, ' + (a.lv3.postConf - a.lv3.pre >= 0 ? '+' : '') + Math.round((a.lv3.postConf - a.lv3.pre) * 100) + '%p)</li>' +
      '<li>▪ 1인 월 평균 ' + f1(a.saving.mean) + '시간 절감 (인정된 현업 적용 기록 기준)</li></ul>' +
      '<h2>2. 업무 시간 단축 및 ROI</h2><div class="xt"><table class="xtbl"><tbody>' + [
        ['산출식', r.headcount + '명 × ' + f1(r.perPerson) + '시간/월 × ' + ro.s.hourlyWage.toLocaleString('ko-KR') + '원/시간'], ['월간 절감 시간', Math.round(r.monthlyHours).toLocaleString('ko-KR') + '시간'], ['연간 절감 시간', Math.round(r.annualHours).toLocaleString('ko-KR') + '시간'],
        ['월간 인건비 환산', AX3.fmtKRW(r.monthlyCost) + ' (' + Math.round(r.monthlyCost).toLocaleString('ko-KR') + '원)'], ['연간 인건비 환산', AX3.fmtKRW(r.annualCost) + ' (' + Math.round(r.annualCost).toLocaleString('ko-KR') + '원)']]
        .concat(r.roiPct !== null ? [['연간 투자수익률', Math.round(r.roiPct) + '% (투자비 ' + AX3.fmtKRW(ro.s.trainingCost) + ' 기준)']] : []).map(function (x) { return '<tr><th style="width:170px;text-align:left">' + x[0] + '</th><td><b>' + x[1] + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h2>3. 도메인별 1차·2차 비교</h2><div class="xt"><table class="xtbl"><thead><tr><th>도메인</th><th>인원</th><th>1차 평균</th><th>2차 평균</th><th>상승폭</th><th>Lv.3+ 1차</th><th>Lv.3+ 2차(확정)</th></tr></thead><tbody>' +
      doms.map(function (k) { var g = gs.byDom[k]; return hidden(g) ? '<tr><td>' + esc(domName(k)) + '</td><td class="c">' + g.n + '</td><td class="c" colspan="5">표본 ' + AX2.CFG.minOrgN + '명 미만 — 비공개</td></tr>' : '<tr><td>' + esc(domName(k)) + '</td><td class="c">' + g.n + '</td><td class="c">' + f2(g.preAvg) + '</td><td class="c"><b>' + f2(g.postAvg) + '</b></td><td class="c">' + (g.avgDelta >= 0 ? '+' : '') + f2(g.avgDelta) + '</td><td class="c">' + pct(g.lv3.pre) + '</td><td class="c"><b>' + pct(g.lv3.postConf) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h2>4. 영역별 평균 (1차 vs 2차)</h2>' + pairBars(['A', 'B', 'C'].map(function (k) { return { name: k + ' ' + AX2.AREAS[k], a: a.area[k].pre, b: a.area[k].post }; }), '1차', '2차', 4, f2) +
      '<p style="text-align:right;margin-top:24px"><b>끝.</b></p></article>';
    el.innerHTML = h; bindSrc(renderReport);
    $('rpPrint').onclick = function () { try { window.print(); } catch (e) { E.toast('인쇄를 사용할 수 없습니다'); } };
  }

  /* ---------- 관리자: 회사 리포트 ---------- */
  var CORP = { target: 3, mask: true };
  function renderCorp() {
    var el = $('adCorp'), gs = AX3.groupStats(records()), names = {};
    (window.EDUXADM ? EDUXADM.members() : []).forEach(function (m) { names[m.id] = m.name; });
    gs.people.forEach(function (p) { var r = p.pre && p.pre.rec; if (r && r.demo) names[r.uid] = '가상 응시자 ' + r.uid.replace('demo-', ''); });
    var o = { title: (custLabel() ? custLabel() + ' ' : '') + 'EDUX 역량 진단 성과 리포트', target: CORP.target, mask: CORP.mask, names: names, minN: AX2.CFG.minOrgN,
      srcNote: AD.src === 'real' ? '실제 기록' : AD.src === 'demo' ? '가상 데모 데이터' : '실제 기록 + 가상 데모', hourlyWage: settings().hourlyWage };
    function draw() {
      CORP.target = o.target; CORP.mask = o.mask;
      el.innerHTML = srcBar() + '<div class="noprint actions" style="margin-bottom:14px"><button class="btn sm" type="button" id="rcPrint">인쇄 / PDF로 저장</button></div><div id="rcBody">' + EDUXREPORT.corp(gs.people, o) + '</div>';
      bindSrc(renderCorp); EDUXREPORT.corpBind(el, draw, o);
      $('rcPrint').onclick = function () { try { window.print(); } catch (e) {} };
    }
    draw();
  }

  /* ---------- 관리자 탭 ---------- */
  var PANELS = { sum: 'adSum', dash: 'adDash', roi: 'adRoi', assets: 'adAssets', report: 'adReport', corp: 'adCorp', people: 'adPeople', mgmt: 'adMgmt', apa: 'adApa' };
  function selectTab(t) {
    AD.tab = t;
    Object.keys(PANELS).forEach(function (k) { $(PANELS[k]).hidden = k !== t; });
    $('adTabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-t') === t); });
    if (AD.src == null) AD.src = pairedReal() >= AX2.CFG.minOrgN ? 'real' : 'demo';
    if (t === 'sum') renderSumExtra();
    else if (t === 'dash') renderDash();
    else if (t === 'roi') renderRoi();
    else if (t === 'assets') renderArchive();
    else if (t === 'report') renderReport();
    else if (t === 'corp') renderCorp();
    else if (t === 'people') EDUXREPORT.adminOpen();
    else if (t === 'mgmt') window.EDUXADM.open();
    else if (t === 'apa') { if (window.EDUXAPA) window.EDUXAPA.adminOpen(); }
  }

  window.EDUXP3 = {
    init: function (edux) { E = edux; },
    openAssets: function () { AS.result = null; renderAssets(); E.show('vAsset'); },
    myAssetCount: function () { return assetsAll(false).filter(function (a) { return a.authorId === uid(); }).length; },
    adminOpen: function () {
      if (!AD.wired) { AD.wired = true; $('adTabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (b) selectTab(b.getAttribute('data-t')); }); }
      selectTab('sum');
      /* 서버 모드: 전체 기록·회원·고객사를 불러온 뒤 현재 탭을 다시 그립니다 */
      Promise.all([window.EDUXSYNC ? EDUXSYNC.pull() : null, window.EDUXADM ? EDUXADM.load() : null]).then(function () {
        AD.cmap = {}; (window.EDUXADM ? EDUXADM.members() : []).forEach(function (m) { AD.cmap[m.id] = m.customer || ''; });
        if (AD.tab !== 'mgmt') selectTab(AD.tab);
      });
    }
  };
})();


