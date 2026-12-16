/* 개인 종합 리포트 — 내 STEP 1·2·4 결과를 한 화면에 모아 보여 줍니다(읽기 전용).
 *  - STEP 1 기본 진단: 4개 역량 축(index.html 의 E.step1() 에서 받음)
 *  - STEP 2 업무 역량평가: 사전·사후 영역 점수, 증빙(E1 절감 시간 등) — AX2.byCode
 *  - STEP 4 AI 활용도: 서버에 저장된 내 채점 결과(apaState → apaMyResult)
 * 새 데이터를 저장하지 않고, 이미 있는 결과만 읽어 그립니다. 없는 칸은 숨기거나 '아직 없음'으로 표시합니다. */
(function () {
  var E = null, $root = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function sg(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + f1(Math.abs(n)); }
  var AREA_KEYS = ['A', 'B', 'C'];
  var AREA_SHORT = { A: '판단·신뢰·책임', B: '접근·맥락·개선', C: '자동화·워크플로' };
  var METHOD = { timer: '직접 시간 측정', calendar: '달력·기록 확인', estimate: '대략 추정' };

  var CSS = '' +
    '.rp{--g:#16a34a;--r:#dc2626}.rp h2{font-size:15px;margin:0 0 12px}.rp .sub{color:var(--sub);font-size:13.5px}' +
    '.rp-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:6px}.rp-top h1{margin:0}' +
    '.rp-meta{color:var(--sub);font-size:14px;margin:4px 0 18px}' +
    '.rp-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}' +
    '.rp-card{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:18px 20px;min-width:0}' +
    '.rp-k .lab{font-size:13.5px;color:var(--sub);font-weight:600}.rp-k .val{font-size:34px;font-weight:800;line-height:1.15;margin:6px 0 2px;letter-spacing:-.5px}' +
    '.rp-k .val small{font-size:15px;font-weight:700;margin-left:6px}.rp-k .note{font-size:13px;color:var(--sub)}' +
    '.up{color:var(--g)}.dn{color:var(--r)}' +
    '.rp-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:14px;margin-bottom:14px}' +
    '.rp-radar{display:flex;flex-direction:column;align-items:center}.rp-radar svg{width:100%;max-width:340px;height:auto}' +
    '.rp-leg{display:flex;gap:16px;font-size:13px;color:var(--sub);margin-top:4px}.rp-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}' +
    '.rp table{width:100%;border-collapse:collapse;font-size:14.5px}.rp th{font-size:12.5px;color:var(--sub);font-weight:600;text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}' +
    '.rp td{padding:11px 10px;border-bottom:1px solid var(--line);vertical-align:middle}.rp td.n,.rp th.n{text-align:right;font-variant-numeric:tabular-nums}.rp tr:last-child td{border-bottom:0}' +
    '.rp-bar{position:relative;height:8px;border-radius:4px;background:var(--soft);min-width:90px}.rp-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--acc)}.rp-bar b{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--sub);opacity:.7}' +
    '.rp-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}' +
    '.rp-st,.rp-wk{border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.65}.rp-st{background:light-dark(#e8f6ee,#15301f)}.rp-wk{background:light-dark(#fff4dc,#3a2e12)}' +
    '.rp-st b,.rp-wk b{display:block;font-size:13.5px;margin-bottom:4px}.rp-st ul,.rp-wk ul{margin:0;padding-left:18px}' +
    '.rp-badge{display:inline-block;font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px;background:var(--soft);color:var(--slate);border:1px solid var(--line)}.rp-badge.ok{background:light-dark(#e8f6ee,#15301f);color:var(--g);border-color:transparent}' +
    '.rp-empty{padding:28px 8px;text-align:center;color:var(--sub)}.rp-foot{font-size:12.5px;color:var(--sub);margin-top:16px;line-height:1.6}' +
    '.rp .rp-sel{width:auto;min-height:0;display:inline-block;padding:2px 24px 2px 8px;font-size:13px;font-weight:600}.rp input[type=checkbox]{width:auto;min-height:0;height:auto;margin-right:6px;vertical-align:-2px}' +
    '.rp-g2{grid-template-columns:minmax(0,4fr) minmax(0,6fr)}.rp-sel{font:inherit;font-size:13px;padding:2px 6px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}' +
    '.rp-ab{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(0,4fr) 56px;gap:14px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}.rp-ab:last-child{border-bottom:0}.rp-ab .nm{font-size:14.5px;font-weight:600}.rp-ab .bars{display:grid;gap:5px}.rp-ab .t{position:relative;height:16px;background:var(--soft);border-radius:4px}.rp-ab .t i{position:absolute;left:0;top:0;bottom:0;border-radius:4px}.rp-ab .t span{position:absolute;left:8px;top:0;line-height:16px;font-size:11.5px;font-weight:700;color:var(--ink);mix-blend-mode:normal}.rp-ab .ch{text-align:right;font-weight:800;font-size:15px}.lg1,.lg2{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 3px 0 6px}.lg1{background:#94a3b8}.lg2{background:var(--acc)}' +
    '@media(max-width:1100px){.rp-g2{grid-template-columns:minmax(0,1fr)}.rp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.rp-grid{grid-template-columns:minmax(0,1fr)}}' +
    '@media(max-width:600px){.rp-kpis{grid-template-columns:minmax(0,1fr)}.rp-two{grid-template-columns:minmax(0,1fr)}.rp td,.rp th{padding:8px 6px}}' +
    '@media print{header.top,.rp-noprint,.noprint,#adTabs,#vAdmin>div:first-child,#vAdmin>.lead{display:none!important}#vReport,#vAdmin{width:auto!important;margin:0!important;padding:0!important}body{background:#fff}.rp-card{break-inside:avoid}@page{size:A4;margin:10mm}.rp{zoom:.72}.rp-kpis{grid-template-columns:repeat(4,minmax(0,1fr))!important}.rp-grid{grid-template-columns:minmax(0,5fr) minmax(0,7fr)!important}.rp-g2{grid-template-columns:minmax(0,4fr) minmax(0,6fr)!important}.rp-two{grid-template-columns:repeat(2,minmax(0,1fr))!important}.rp h1{font-size:30px}.rp-meta{margin-bottom:12px}}';

  function ensureCss() {
    if ($('rpCss')) return;
    var s = document.createElement('style'); s.id = 'rpCss'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------- 데이터 모으기 ---------- */
  function gatherP2() {
    if (!window.EDUXP2 || !window.AX2 || !EDUXP2.mine) return null;
    var mine = EDUXP2.mine();
    var P = mine.length ? AX2.byCode(mine)[0] : null;
    if (!P || !P.pre) return P && (P.post1 || P.post2) ? { P: P, pre: null, post: P.post2 || P.post1 } : null;
    return { P: P, pre: P.pre, post: P.post2 || P.post1 || null };
  }
  async function gatherApa() {
    var out = [];
    try {
      var st = await AXAuth.apa('apaState', {});
      if (!st || !st.ok) return out;
      var past = (st.past || []).filter(function (p) { return p.scored; });
      for (var i = 0; i < past.length; i++) {
        var r = await AXAuth.apa('apaMyResult', { aid: past[i].aid });
        if (r && r.ok && r.result) out.push(r.result);
      }
    } catch (e) {}
    return out;
  }

  /* ---------- 그리기 ---------- */
  function radar(pre, post) {
    var cx = 170, cy = 150, R = 105, n = AREA_KEYS.length;
    function pt(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * Math.max(0, Math.min(1, (v - 1) / 3)); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var s = '<svg viewBox="0 0 340 300" role="img" aria-label="영역별 점수 레이더 차트">';
    [1, 2, 3, 4].forEach(function (lv) {
      var p = AREA_KEYS.map(function (k, i) { return pt(i, lv).map(function (x) { return x.toFixed(1); }).join(','); }).join(' ');
      s += '<polygon points="' + p + '" fill="none" stroke="currentColor" stroke-opacity="' + (lv === 4 ? .28 : .14) + '"/>';
    });
    AREA_KEYS.forEach(function (k, i) { var p = pt(i, 4); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="currentColor" stroke-opacity=".14"/>'; });
    function poly(d, col, fillOp, dash) {
      var p = AREA_KEYS.map(function (k, i) { return pt(i, d.sc.area[k]).map(function (x) { return x.toFixed(1); }).join(','); }).join(' ');
      var dots = AREA_KEYS.map(function (k, i) { var q = pt(i, d.sc.area[k]); return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.5" fill="' + col + '"/>'; }).join('');
      return '<polygon points="' + p + '" fill="' + col + '" fill-opacity="' + fillOp + '" stroke="' + col + '" stroke-width="2"' + (dash ? ' stroke-dasharray="5 4"' : '') + '/>' + dots;
    }
    if (pre) s += poly(pre, '#94a3b8', .12, true);
    if (post) s += poly(post, '#3b6df0', .22, false);
    AREA_KEYS.forEach(function (k, i) {
      var p = pt(i, 4.9), anchor = i === 0 ? 'middle' : (p[0] < cx ? 'end' : 'start');
      s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + (i === 0 ? -2 : 8)).toFixed(1) + '" text-anchor="' + anchor + '" font-size="13" font-weight="700" fill="currentColor">' + esc(AREA_SHORT[k]) + '</text>';
    });
    return s + '</svg>';
  }

  function kpi(lab, val, small, note, cls) {
    return '<div class="rp-card rp-k"><div class="lab">' + esc(lab) + '</div><div class="val">' + val + (small ? '<small class="' + (cls || '') + '">' + small + '</small>' : '') + '</div><div class="note">' + note + '</div></div>';
  }

  function build(D) {
    var s1 = D.s1, p2 = D.p2, apa = D.apa, h = '';
    var latestApa = apa.length ? apa[apa.length - 1] : null;
    var post = p2 && p2.post, pre = p2 && p2.pre, cur = post || pre;
    var name = D.name != null ? D.name : ((E.SESS && E.SESS.user && E.SESS.user.name) || '');
    h += '<div class="rp-top"><h1>' + (D.admin ? 'EDUX 종합 리포트' : '내 EDUX 종합 리포트') + '</h1><div class="rp-noprint"><button class="btn sm" type="button" id="rpPrint">인쇄 · PDF 저장</button> <button class="btn sm ghost" type="button" id="' + (D.admin ? 'rpBack">← 목록으로' : 'rpHome">← 홈으로') + '</button></div></div>' +
      '<p class="rp-meta">' + esc(name) + (cur && cur.rec.job ? ' · ' + esc(cur.rec.job) : '') + (cur && cur.rec.org ? ' · ' + esc(cur.rec.org) : '') + ' · 지금까지 응시한 결과를 한 화면에 모았습니다.</p>';

    if (!s1 && !p2 && !apa.length) {
      return h + '<div class="rp-card rp-empty">아직 표시할 결과가 없습니다.<br>기본 진단, 업무 역량평가, AI 활용도 평가 중 하나를 끝내면 이곳에 정리됩니다.</div>';
    }

    /* KPI 4칸 */
    var k = '';
    if (cur) {
      var sc = cur.sc.overall / 4 * 100, d = pre && post ? sc - pre.sc.overall / 4 * 100 : null;
      k += kpi('종합 업무 역량 점수', f1(sc), d == null ? '' : sg(d) + '점', d == null ? '업무 역량평가 ' + (post ? '사후' : '사전') + ' · 100점 환산' : '사전 ' + f1(pre.sc.overall / 4 * 100) + ' → 현재 · 100점 환산', d == null ? '' : d >= 0 ? 'up' : 'dn');
    } else if (s1) {
      k += kpi('기본 진단 점수', f1(s1.pc), '점', 'AX 역량 기본 진단 · 100점 환산', '');
    } else k += kpi('종합 업무 역량 점수', '-', '', '업무 역량평가 응시 전', '');
    var ev = post && post.evd;
    var hrs = ev ? (ev.monthlyMin || ev.monthlyMinRaw) / 60 : 0;
    if (post && hrs > 0) {
      var e1 = post.rec.ev && post.rec.ev.e1, red = e1 && +e1.before > 0 ? (e1.before - e1.after) / e1.before * 100 : null;
      k += kpi('월 업무 절감 시간', f1(hrs) + '<small>시간</small>', red != null ? '−' + Math.round(red) + '%' : '', ev.monthlyMin ? '증빙으로 인정된 값' : '추정값(직접 측정·기록 확인 시 인정)', 'up');
    } else k += kpi('월 업무 절감 시간', '-', '', post ? '사후 기록에 절감 시간이 없습니다' : '사후 평가 후 표시됩니다', '');
    if (latestApa) k += kpi('AI 활용도 레벨', esc(latestApa.levelLabel || (latestApa.level === 'REVIEW' ? '확인 중' : '-')), '', '결과 점수 ' + f1(latestApa.resultScore) + (latestApa.methodGrade ? ' · 방식 ' + esc(latestApa.methodGrade) : '') + ' (' + esc(latestApa.label) + ')', '');
    else k += kpi('AI 활용도 레벨', '-', '', '활용도 평가 응시 전', '');
    if (ev) k += kpi('증빙 점수', ev.count + '<small>/ 4</small>', '', '확정 레벨 Lv.' + post.conf + ' (작성 평가 Lv.' + post.sel + ')', '');
    else if (s1) k += kpi('기본 진단 레벨', 'Lv.' + s1.lv, '', f1(s1.pt) + ' / 5점 · 안정적으로 푼 난이도 ' + s1.reach + '단계', '');
    else k += kpi('증빙 점수', '-', '', '사후 평가 후 표시됩니다', '');
    h += '<div class="rp-kpis">' + k + '</div>';

    /* 레이더 + 영역표 */
    if (cur) {
      var rows = AREA_KEYS.map(function (a) {
        var vp = pre ? pre.sc.area[a] / 4 * 100 : null, vc = cur.sc.area[a] / 4 * 100, dd = pre && post ? vc - vp : null;
        return '<tr><td><b>' + a + '</b> ' + esc(AREA_SHORT[a]) + '</td><td class="n">' + (vp == null ? '-' : f1(vp)) + '</td><td class="n"><b>' + f1(vc) + '</b></td><td class="n ' + (dd == null ? '' : dd >= 0 ? 'up' : 'dn') + '">' + (dd == null ? '-' : sg(dd)) + '</td>' +
          '<td><div class="rp-bar"><i style="width:' + Math.min(100, vc).toFixed(1) + '%"></i>' + (vp != null ? '<b style="left:' + Math.min(100, vp).toFixed(1) + '%"></b>' : '') + '</div></td></tr>';
      }).join('');
      h += '<div class="rp-grid"><div class="rp-card rp-radar"><h2 style="align-self:flex-start">영역별 역량 (업무 역량평가)</h2>' + radar(pre && post ? pre : null, cur) +
        '<div class="rp-leg">' + (pre && post ? '<span><i style="background:#94a3b8"></i>교육 전(사전)</span>' : '') + '<span><i style="background:#3b6df0"></i>' + (post ? '재진단(사후)' : '사전') + '</span></div></div>' +
        '<div class="rp-card"><h2>영역별 점수 <span class="sub">100점 만점 환산 · 막대의 세로선은 사전 점수</span></h2><div class="xt"><table><thead><tr><th>영역</th><th class="n">교육 전</th><th class="n">' + (post ? '재진단' : '현재') + '</th><th class="n">변화</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      var ord = AREA_KEYS.slice().sort(function (x, y) { return cur.sc.area[y] - cur.sc.area[x]; }), best = ord[0], weak = ord[ord.length - 1];
      var st = [], wk = [];
      if (cur.sc.area[best] - cur.sc.area[weak] > 1e-9) {
        st.push('영역 ' + best + '(' + AREA_SHORT[best] + ')의 점수가 가장 높습니다 — ' + f1(cur.sc.area[best] / 4 * 100) + '점.');
        wk.push('영역 ' + weak + '(' + AREA_SHORT[weak] + ')의 점수가 가장 낮습니다 — ' + f1(cur.sc.area[weak] / 4 * 100) + '점.');
      }
      if (pre && post && post.sc.area) {
        var gain = AREA_KEYS.slice().sort(function (x, y) { return (post.sc.area[y] - pre.sc.area[y]) - (post.sc.area[x] - pre.sc.area[x]); })[0];
        if (post.sc.area[gain] - pre.sc.area[gain] > 0) st.push('사전보다 가장 많이 오른 영역은 ' + gain + '(' + AREA_SHORT[gain] + ')입니다.');
      }
      if (s1 && s1.best && s1.weak) { st.push(s1.best.up); wk.push(s1.weak.down); }
      if (cur.sc.capped) wk.push('개인정보가 든 자료를 다룰 때 점검이 부족해 종합 레벨이 제한되었습니다.');
      var li = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
      h += '<div class="rp-two"><div class="rp-st"><b>강점</b>' + (st.length ? li(st) : '확인할 내용이 아직 없습니다.') + '</div><div class="rp-wk"><b>보완</b>' + (wk.length ? li(wk) : '확인할 내용이 아직 없습니다.') + '</div></div></div></div>';
    }

    /* 업무 시간 변화(사후 증빙 E1) */
    var trows = [];
    if (p2 && p2.P) ['post1', 'post2'].forEach(function (ph) {
      var d2 = p2.P[ph]; if (!d2 || !d2.rec.ev || !d2.rec.ev.e1) return;
      var e = d2.rec.ev.e1, b = +e.before, a = +e.after, w = +e.perWeek, wm = (window.AX2 && AX2.CFG && AX2.CFG.weeksPerMonth) || 4.345;
      if (!(b > 0 && a >= 0 && w > 0) || !String(e.task || '').trim()) return;
      var hb = b * w * wm / 60, ha = a * w * wm / 60, ch = (ha - hb) / hb * 100;
      trows.push('<tr><td>' + esc(e.task) + '</td><td class="n">' + f1(hb) + 'h</td><td class="n">' + f1(ha) + 'h</td><td class="n ' + (ch <= 0 ? 'up' : 'dn') + '">' + (ch > 0 ? '+' : '−') + Math.abs(Math.round(ch)) + '%</td><td>' + esc(METHOD[e.method] || '-') + '</td><td>' + (d2.evd && d2.evd.E1 ? '<span class="rp-badge ok">증빙 인정</span>' : '<span class="rp-badge">미인정</span>') + '</td></tr>');
    });
    if (trows.length) h += '<div class="rp-card" style="margin-bottom:14px"><h2>내 업무 시간 변화 <span class="sub">월 환산 · 사후 증빙 기록 기준</span></h2><div class="xt"><table><thead><tr><th>업무</th><th class="n">적용 전</th><th class="n">적용 후</th><th class="n">변화</th><th>측정 방법</th><th></th></tr></thead><tbody>' + trows.join('') + '</tbody></table></div></div>';

    /* 기본 진단 4개 축 + AI 활용도 */
    var sec = '';
    if (s1) sec += '<div class="rp-card"><h2>기본 진단 · 4개 역량 축 <span class="sub">Lv.' + s1.lv + ' · ' + f1(s1.pc) + '점</span></h2><div class="xt"><table><tbody>' +
      s1.areas.map(function (a) { return '<tr><td>' + esc(a.short) + '</td><td class="n"><b>' + f1(a.pc) + '</b></td><td style="width:42%"><div class="rp-bar"><i style="width:' + Math.min(100, a.pc).toFixed(1) + '%"></i></div></td></tr>'; }).join('') + '</tbody></table></div></div>';
    if (apa.length) sec += '<div class="rp-card"><h2>AI 활용도 평가</h2><div class="xt"><table><thead><tr><th>시점</th><th>레벨</th><th class="n">결과 점수</th><th class="n">AI 대비</th><th class="n">방식</th></tr></thead><tbody>' +
      apa.map(function (r) { return '<tr><td>' + esc(r.label) + '</td><td>' + esc(r.level === 'REVIEW' ? '담당자 확인 중' : r.levelLabel) + '</td><td class="n"><b>' + f1(r.resultScore) + '</b></td><td class="n ' + (r.addedValue != null && r.addedValue >= 0 ? 'up' : 'dn') + '">' + (r.addedValue == null || isNaN(r.addedValue) ? '-' : sg(r.addedValue)) + '</td><td class="n">' + (r.methodCount != null ? r.methodCount + '/6 · ' + esc(r.methodGrade) : (r.methodGrade ? esc(r.methodGrade) : '-')) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    if (sec) h += '<div class="rp-grid" style="grid-template-columns:' + (s1 && apa.length ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)') + '">' + sec + '</div>';

    h += '<p class="rp-foot">· 점수는 각 평가의 4점·5점 만점을 100점으로 환산해 한눈에 보도록 한 값입니다. 평가 사이의 직접 비교용 점수가 아닙니다.<br>· 확정 레벨과 증빙 인정 여부는 업무 역량평가의 사후 기록 기준입니다. 일부 AI 활용도 결과는 담당자 확인 후 달라질 수 있습니다.</p>';
    return h;
  }

  /* =====================================================================
   * 회사(고객사) 리포트 — 관리자 전용. people: AX2.byCode(records) 결과
   *  opts: {title, target(3|4), mask(bool), names:{uid:이름}, minN, srcNote, hourlyWage}
   * ===================================================================== */
  var DOMN = function (k) { return (window.AX2 && AX2.DOMAINS && AX2.DOMAINS[k] && AX2.DOMAINS[k].name) || k || '-'; };
  function donut(pct, label) {
    var R = 70, C = 2 * Math.PI * R, v = Math.max(0, Math.min(1, pct)), on = C * v;
    return '<svg viewBox="0 0 180 180" role="img" aria-label="' + esc(label) + '"><circle cx="90" cy="90" r="' + R + '" fill="none" stroke="var(--soft)" stroke-width="22"/>' +
      '<circle cx="90" cy="90" r="' + R + '" fill="none" stroke="var(--acc)" stroke-width="22" stroke-dasharray="' + on.toFixed(1) + ' ' + (C - on).toFixed(1) + '" transform="rotate(-90 90 90)" stroke-linecap="butt"/>' +
      '<text x="90" y="92" text-anchor="middle" font-size="34" font-weight="800" fill="currentColor">' + Math.round(v * 100) + '%</text><text x="90" y="116" text-anchor="middle" font-size="12.5" fill="currentColor" fill-opacity=".6">' + esc(label) + '</text></svg>';
  }
  function trend(pts) {   /* pts: [{x:라벨, y:점수(100)}] */
    var W = 460, H = 220, L = 50, B = 32, T = 16, Rr = 40, n = pts.length;
    function X(i) { return L + (n === 1 ? (W - L - Rr) / 2 : i * (W - L - Rr) / (n - 1)); }
    function Y(v) { return T + (H - T - B) * (1 - v / 100); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="평가 시점별 평균 점수">';
    [0, 25, 50, 75, 100].forEach(function (g) { s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L - 6) + '" y="' + (Y(g) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".55">' + g + '</text>'; });
    s += '<polyline fill="none" stroke="var(--acc)" stroke-width="3" points="' + pts.map(function (p, i) { return X(i).toFixed(1) + ',' + Y(p.y).toFixed(1); }).join(' ') + '"/>';
    pts.forEach(function (p, i) { s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="5" fill="var(--acc)"/><text x="' + X(i).toFixed(1) + '" y="' + (Y(p.y) - 11).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">' + f1(p.y) + '</text><text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12.5" fill="currentColor" fill-opacity=".7">' + esc(p.x) + '<tspan x="' + X(i).toFixed(1) + '" dy="0"></tspan></text>'; });
    return s + '</svg>';
  }
  function corp(people, o) {
    ensureCss(); o = o || {};
    var minN = o.minN || 5, target = o.target === 4 ? 4 : 3, names = o.names || {}, wage = o.hourlyWage || 35000;
    var last = function (p) { return p.post2 || p.post1 || null; };
    var paired = people.filter(function (p) { return p.pre && last(p); });
    var h = '<article class="rp rp-corp"><div class="rp-top"><div><div class="sub" style="font-weight:700;letter-spacing:.3px">EDUWILL AX · 고객사 성과 리포트</div><h1>' + esc(o.title || 'EDUX 역량 진단 성과 리포트') + '</h1></div></div>' +
      '<p class="rp-meta">' + esc(o.srcNote || '') + ' · 응시 ' + people.length + '명 · 사전·사후 모두 마친 ' + paired.length + '명 기준으로 집계했습니다.</p>';
    if (paired.length < minN) return h + '<div class="rp-card rp-empty">사전·사후를 모두 마친 응시자가 ' + minN + '명 미만(현재 ' + paired.length + '명)이라 집계 값을 공개하지 않습니다.<br>개인이 식별되는 것을 막기 위한 기준입니다.</div></article>';

    var rows = paired.map(function (p) {
      var po = last(p), uid = p.pre.rec.uid || p.code, e1 = po.rec.ev && po.rec.ev.e1;
      var pr = p.pre.sc.overall / 4 * 100, pt = po.sc.overall / 4 * 100;
      return { p: p, uid: uid, name: names[uid] || p.org || '응시자', dom: p.pre.rec.domain, org: p.org || '', pre: pr, post: pt, d: pt - pr, conf: po.conf, hrs: po.evd ? po.evd.monthlyMin / 60 : 0, ok: po.conf >= target, e1: po.evd && po.evd.E1 ? e1 : null };
    });
    var n = rows.length, ach = rows.filter(function (r) { return r.ok; }).length;
    var avgPre = rows.reduce(function (s, r) { return s + r.pre; }, 0) / n, avgPost = rows.reduce(function (s, r) { return s + r.post; }, 0) / n;
    var hrs = rows.reduce(function (s, r) { return s + r.hrs; }, 0), ev = rows.filter(function (r) { return r.hrs > 0; }).length;
    h += '<div class="rp-kpis">' +
      kpi('목표 달성 인원', ach + '<small>/ ' + n + '명</small>', '', '사후 확정 Lv.' + target + ' 이상', '') +
      kpi('평균 역량 점수', f1(avgPost), sg(avgPost - avgPre) + '점', '사전 ' + f1(avgPre) + ' → 사후 ' + f1(avgPost) + ' · 100점 환산', avgPost >= avgPre ? 'up' : 'dn') +
      kpi('월 절감 시간 합계', f1(hrs) + '<small>시간</small>', '', '증빙 인정 ' + ev + '명 · 1인 평균 ' + f1(ev ? hrs / ev : 0) + '시간', '') +
      kpi('월 인건비 환산', (hrs * wage >= 1e8 ? (hrs * wage / 1e8).toFixed(2) + '억' : Math.round(hrs * wage / 1e4).toLocaleString('ko-KR') + '만') + '<small>원</small>', '', '시급 ' + wage.toLocaleString('ko-KR') + '원 기준(설정 가능)', '') + '</div>';

    /* 달성률 + 시점별 추이 */
    var pts = [{ x: '사전', y: avgPre }];
    var p1 = people.filter(function (p) { return p.pre && p.post1; });
    if (p1.length >= minN) pts.push({ x: '사후 1차', y: p1.reduce(function (s, p) { return s + p.post1.sc.overall / 4 * 100; }, 0) / p1.length });
    var p2 = people.filter(function (p) { return p.pre && p.post2; });
    if (p2.length >= minN) pts.push({ x: '사후 2차', y: p2.reduce(function (s, p) { return s + p.post2.sc.overall / 4 * 100; }, 0) / p2.length });
    if (pts.length === 1) pts.push({ x: '최신 사후', y: avgPost });
    h += '<div class="rp-grid rp-g2"><div class="rp-card rp-radar"><h2 style="align-self:flex-start">목표 달성률 <span class="sub">기준 Lv.' + target + ' 이상 · <select id="rcTarget" class="rp-sel" aria-label="목표 레벨"><option value="3"' + (target === 3 ? ' selected' : '') + '>Lv.3 이상</option><option value="4"' + (target === 4 ? ' selected' : '') + '>Lv.4</option></select></span></h2>' +
      '<div style="width:230px;max-width:100%">' + donut(ach / n, '달성') + '</div><div class="rp-leg"><span><i style="background:var(--acc)"></i>달성 ' + ach + '명</span><span><i style="background:var(--soft);border:1px solid var(--line)"></i>진행 중 ' + (n - ach) + '명</span></div></div>' +
      '<div class="rp-card"><h2>평가 시점별 평균 점수 <span class="sub">100점 환산 · 같은 사람끼리 비교</span></h2>' + trend(pts) + '<p class="sub" style="margin:4px 0 0">※ 주 단위 추이는 아직 수집하지 않습니다. 사전·사후 시점별 평균을 보여 드립니다.</p></div></div>';

    /* 활동(업무)별 시간 전후 */
    var act = {};
    rows.forEach(function (r) {
      if (!r.e1) return; var k = String(r.e1.task).trim().replace(/\s+/g, ' ').slice(0, 24), wm = (window.AX2 && AX2.CFG.weeksPerMonth) || 4.345;
      act[k] = act[k] || { b: 0, a: 0, n: 0 }; act[k].b += r.e1.before * r.e1.perWeek * wm / 60; act[k].a += r.e1.after * r.e1.perWeek * wm / 60; act[k].n++;
    });
    var al = Object.keys(act).map(function (k) { return { k: k, b: act[k].b, a: act[k].a, n: act[k].n }; }).sort(function (x, y) { return (y.b - y.a) - (x.b - x.a); }).slice(0, 6);
    var mx = Math.max.apply(null, al.map(function (x) { return x.b; }).concat([1]));
    var actH = al.length ? al.map(function (x) {
      return '<div class="rp-ab"><div class="nm">' + esc(x.k) + ' <span class="sub">' + x.n + '명</span></div><div class="bars"><div class="t"><i style="width:' + (x.b / mx * 100).toFixed(1) + '%;background:#94a3b8"></i><span>' + f1(x.b) + 'h</span></div><div class="t"><i style="width:' + (x.a / mx * 100).toFixed(1) + '%;background:var(--acc)"></i><span>' + f1(x.a) + 'h</span></div></div><div class="ch up">−' + Math.round((1 - x.a / x.b) * 100) + '%</div></div>';
    }).join('') : '<p class="sub">증빙으로 인정된 업무 시간 기록이 아직 없습니다.</p>';
    h += '<div class="rp-card" style="margin-bottom:14px"><h2>업무(활동)별 월 시간 변화 <span class="sub">증빙 인정 기록 합계 · 절감이 큰 순 상위 6개 · <i class="lg1"></i>적용 전 <i class="lg2"></i>적용 후</span></h2>' + actH + '</div>';

    /* 응시자별 표 */
    var mask = o.mask !== false;
    var nm = function (r, i) { return mask ? '응시자 ' + String(i + 1).padStart(2, '0') : esc(r.name); };
    var sorted = rows.slice().sort(function (a, b) { return b.d - a.d; });
    h += '<div class="rp-card"><h2>응시자별 현황 <span class="sub">변화가 큰 순 · ' + n + '명</span> <label class="rp-noprint" style="float:right;font-size:13.5px;font-weight:500"><input type="checkbox" id="rcMask"' + (mask ? ' checked' : '') + '> 이름 가리기</label></h2><div class="xt"><table><thead><tr><th>응시자</th><th>업무 분야</th><th class="n">사전</th><th class="n">사후</th><th class="n">변화</th><th class="n">월 절감</th><th class="n">확정 Lv</th><th></th></tr></thead><tbody>' +
      sorted.map(function (r, i) {
        return '<tr><td><b>' + nm(r, i) + '</b></td><td>' + esc(DOMN(r.dom)) + '</td><td class="n">' + f1(r.pre) + '</td><td class="n"><b>' + f1(r.post) + '</b></td><td class="n ' + (r.d >= 0 ? 'up' : 'dn') + '">' + sg(r.d) + '</td><td class="n">' + (r.hrs ? f1(r.hrs) + 'h' : '-') + '</td><td class="n">Lv.' + r.conf + '</td><td>' + (r.ok ? '<span class="rp-badge ok">달성</span>' : '<span class="rp-badge">진행 중</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<p class="rp-foot">· 달성 기준(사후 확정 Lv.' + target + ' 이상)은 임시 기준이며 위 선택 상자에서 바꿀 수 있습니다. 확정 레벨은 증빙 기록으로 상한이 정해집니다.<br>· 응시자 이름은 관리자 화면에서만 보입니다. 외부에 전달할 때는 ‘이름 가리기’를 켠 채로 인쇄하세요.<br>· 팀·직급 구분은 아직 수집하지 않아 업무 분야로 대신 표시했습니다.</p></article>';
    return h;
  }
  function corpBind(root, rerender, o) {
    var t = root.querySelector('#rcTarget'); if (t) t.onchange = function () { o.target = +t.value; rerender(); };
    var m = root.querySelector('#rcMask'); if (m) m.onchange = function () { o.mask = m.checked; rerender(); };
  }

  /* =====================================================================
   * 관리자: 응시자별 개인 리포트 (확인 후 인쇄·PDF로 내려받아 전달)
   * ===================================================================== */
  var S1N = [
    { s: '프롬프트 구조화', up: '요청의 목적·맥락·조건·형식을 구조화해 전달하는 힘이 좋습니다.', down: '요청이 막연해지기 쉽습니다. 역할·맥락·조건·출력 형식을 나눠 적는 습관이 필요합니다.' },
    { s: '업무 분해·판단', up: 'AI에 맡길 일과 직접 판단·책임질 일을 가르는 감각이 좋습니다.', down: '업무를 쪼개 맡길 부분과 사람이 책임질 부분을 가르는 연습이 필요합니다.' },
    { s: '맥락·도구 선택', up: '업무 맥락에 맞는 도구·기능·입력 방식을 고르는 감각이 좋습니다.', down: '업무 성격(최신 정보·파일 분석·반복 처리·보안)에 맞는 도구·기능을 고르는 기준이 필요합니다.' },
    { s: '검증·책임', up: 'AI 결과의 오류·근거 부족을 짚고 책임 있게 고치는 힘이 좋습니다.', down: 'AI 결과를 그대로 쓰기 쉽습니다. 수치·출처·단정 표현을 확인하고 수정 내역을 남기는 습관이 필요합니다.' }
  ];
  var LVNAME = { 1: 'Lv.1 입문', 2: 'Lv.2 기초활용', 3: 'Lv.3 실무적용', 4: 'Lv.4 고도화·선도' };
  var AP = { loaded: false, members: [], s1: {}, apa: [], q: '', sel: null };

  function s1Of(row) {   /* 시트 한 줄 → 기본 진단 요약(5점 만점 → 100점 환산) */
    var pt = +row[5], lv = +row[6]; if (!isFinite(pt) || !pt) return null;
    var ar = [9, 10, 11, 12].map(function (i) { return +row[i] || 0; });
    var sorted = ar.map(function (v, i) { return { v: v, i: i }; }).sort(function (a, b) { return a.v - b.v || a.i - b.i; });
    var flat = sorted[0].v === sorted[3].v;
    return { pt: pt, pc: pt / 5 * 100, lv: lv, reach: +row[13] || 0, areas: ar.map(function (v, i) { return { short: S1N[i].s, pt: v, pc: v / 5 * 100 }; }),
      best: flat ? null : { up: S1N[sorted[3].i].up }, weak: flat ? null : { down: S1N[sorted[0].i].down } };
  }
  async function apLoad(force) {
    if (AP.loaded && !force) return;
    var res = null, apa = null;
    try { res = await AXAuth.adminExport('results'); } catch (e) {}
    try { apa = await AXAuth.apa('apaAdminList', {}); } catch (e) {}
    AP.s1 = {};
    if (res && res.ok && res.rows && res.rows.length > 1) res.rows.slice(1).forEach(function (r) { var x = s1Of(r); if (x) AP.s1[String(r[1])] = x; });   /* 같은 ID는 마지막(최신) 줄이 남음 */
    AP.apa = apa && apa.ok ? (apa.rows || []) : [];
    AP.members = window.EDUXADM ? EDUXADM.members() : [];
    AP.loaded = true;
  }
  function p2Of(id) {
    var recs = EDUXP2.allRecords().filter(function (r) { return (r.uid || r.code) === id; });
    var P = recs.length ? AX2.byCode(recs)[0] : null;
    if (!P) return null;
    return { P: P, pre: P.pre || null, post: P.post2 || P.post1 || null };
  }
  function apaOf(id) {
    return AP.apa.filter(function (x) { return String(x.uid) === id && (x.scored || x.reviewed) && x.lv; })
      .sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); })
      .map(function (x) { return { label: x.label || ({ pre: '사전', post: '사후', followup: '1개월 후' }[x.phase] || x.phase), aid: x.aid, level: 'L' + x.lv, levelLabel: LVNAME[x.lv] || '', methodGrade: x.methodGrade || '', resultScore: +x.resultScore, addedValue: x.addedValue === '' || x.addedValue == null ? null : +x.addedValue }; });
  }
  function custName(c) { var l = window.EDUXADM ? EDUXADM.customers() : []; var f = l.filter(function (x) { return x.code === c; })[0]; return c ? (f ? f.name : c) : '-'; }

  function apList() {
    var el = $('adPeople'), q = AP.q.trim().toLowerCase();
    var rows = AP.members.map(function (m) { return { m: m, s1: AP.s1[m.id], p2: p2Of(m.id), apa: apaOf(m.id) }; })
      .filter(function (r) { return !q || (r.m.name + ' ' + r.m.id).toLowerCase().indexOf(q) >= 0; });
    var chip = function (on, t) { return '<span class="rp-badge' + (on ? ' ok' : '') + '">' + esc(t) + '</span> '; };
    el.innerHTML = '<h2 style="font-size:20px">응시자별 개인 리포트</h2><p class="note">응시자별로 기본 진단·업무 역량평가·AI 활용도 결과를 한 장으로 모아 보여 줍니다. 내용을 확인한 뒤 <b>인쇄 · PDF 저장</b>으로 내려받아 응시자에게 전달하세요. 응시자 본인에게는 이 종합 리포트가 보이지 않고, 각 평가 직후의 점수 화면만 보입니다.</p>' +
      '<div class="noprint actions" style="margin:12px 0"><input id="apQ" placeholder="이름·아이디 검색" value="' + esc(AP.q) + '" style="max-width:260px" aria-label="검색"><button class="btn sm ghost" type="button" id="apReload">새로고침</button></div>' +
      '<div class="xt"><table class="xtbl"><thead><tr><th>이름</th><th>고객사</th><th>기본 진단</th><th>업무 역량평가</th><th>AI 활용도</th><th></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        var p2 = r.p2;
        return '<tr><td>' + esc(r.m.name) + '</td><td>' + esc(custName(r.m.customer)) + '</td><td>' + (r.s1 ? chip(true, 'Lv.' + r.s1.lv + ' · ' + f1(r.s1.pc) + '점') : chip(false, '미응시')) + '</td><td>' +
          (p2 ? (p2.pre ? chip(true, '사전') : '') + (p2.P.post1 ? chip(true, '사후1') : '') + (p2.P.post2 ? chip(true, '사후2') : '') : chip(false, '미응시')) + '</td><td>' + (r.apa.length ? chip(true, r.apa.length + '회 · ' + (r.apa[r.apa.length - 1].levelLabel || '')) : chip(false, '미응시')) + '</td>' +
          '<td><button class="btn sm ghost" type="button" data-pid="' + esc(r.m.id) + '"' + (r.s1 || p2 || r.apa.length ? '' : ' disabled') + '>리포트 보기</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">응시자가 없습니다.</td></tr>') + '</tbody></table></div>';
    $('apQ').oninput = function () { AP.q = this.value; var pos = this.selectionStart; apList(); var n = $('apQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    $('apReload').onclick = function () { AP.loaded = false; adminOpen(); };
    el.querySelectorAll('[data-pid]').forEach(function (b) { b.onclick = function () { AP.sel = b.getAttribute('data-pid'); apDetail(); }; });
  }
  async function apDetail() {
    ensureCss();
    var el = $('adPeople'), m = AP.members.filter(function (x) { return x.id === AP.sel; })[0] || { id: AP.sel, name: AP.sel };
    var apa = apaOf(m.id);
    if (apa.length) {   /* 방식 점수(K 항목 충족 수)는 응시 기록 안에 있어 하나씩 불러옵니다 */
      el.innerHTML = '<p class="sub"><span class="spin"></span> 리포트를 만드는 중입니다…</p>';
      await Promise.all(apa.map(async function (x) {
        try { var g = await AXAuth.apa('apaAdminGet', { aid: x.aid }); var f = g && g.ok && g.rec && g.rec.score && (g.rec.score.human || g.rec.score.ai); if (f) { x.methodCount = f.methodCount; x.methodGrade = f.methodGrade || x.methodGrade; } } catch (e) {}
      }));
    }
    el.innerHTML = '<div class="rp">' + build({ s1: AP.s1[m.id] || null, p2: p2Of(m.id), apa: apa, name: m.name, admin: true }) + '</div>';
    $('rpBack').onclick = apList;
    $('rpPrint').onclick = function () { try { window.print(); } catch (e) {} };
    window.scrollTo(0, 0);
  }
  async function adminOpen() {
    var el = $('adPeople'); ensureCss();
    el.innerHTML = '<p class="sub"><span class="spin"></span> 응시자 결과를 모으는 중입니다…</p>';
    await apLoad(false); AP.sel = null; apList();
  }

  async function open() {
    ensureCss();
    $root.innerHTML = '<div class="rp"><p class="sub"><span class="spin"></span> 내 결과를 모으는 중입니다…</p></div>';
    E.show('vReport');
    var s1 = null; try { s1 = E.step1 ? E.step1() : null; } catch (e) {}
    var p2 = null; try { p2 = gatherP2(); } catch (e) {}
    var apa = await gatherApa();
    $root.innerHTML = '<div class="rp">' + build({ s1: s1, p2: p2, apa: apa }) + '</div>';
    var b = $('rpHome'); if (b) b.onclick = function () { E.home(); };
    var p = $('rpPrint'); if (p) p.onclick = function () { window.print(); };
    window.scrollTo(0, 0);
  }

  window.EDUXREPORT = { init: function (edux) { E = edux; $root = $('rptApp'); }, open: open, adminOpen: adminOpen, corp: corp, corpBind: corpBind, _build: build };
})();
