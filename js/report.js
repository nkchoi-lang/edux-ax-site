/* 개인 종합 리포트 — 내 STEP 1·2·4 결과를 한 화면에 모아 보여 줍니다(읽기 전용).
 *  - STEP 1 기본 진단: 4개 역량 축(index.html 의 E.step1() 에서 받음)
 *  - STEP 2 AI 리터러시 평가: 1차·2차 영역 점수, 증빙(E1 절감 시간 등) — AX2.byCode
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
      var done = (st.phases || []).filter(function (p) { return p.complete; });
      for (var i = 0; i < done.length; i++) {
        var r = await AXAuth.apa('apaPhaseResult', { phase: done[i].phase });
        if (r && r.ok && r.summary) out.push(Object.assign({ label: r.label }, r.summary));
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
      return h + '<div class="rp-card rp-empty">아직 표시할 결과가 없습니다.<br>기본 진단, AI 리터러시 평가, AI 활용도 평가 중 하나를 끝내면 이곳에 정리됩니다.</div>';
    }

    /* KPI 4칸 */
    var k = '';
    if (cur) {
      var sc = cur.sc.overall / 4 * 100, d = pre && post ? sc - pre.sc.overall / 4 * 100 : null;
      k += kpi('종합 업무 역량 점수', f1(sc), d == null ? '' : sg(d) + '점', d == null ? 'AI 리터러시 평가 · 100점 환산' : '1차 ' + f1(pre.sc.overall / 4 * 100) + ' → 현재 · 100점 환산', d == null ? '' : d >= 0 ? 'up' : 'dn');
    } else if (s1) {
      k += kpi('기본 진단 점수', f1(s1.pc), '점', 'AX 역량 기본 진단 · 100점 환산', '');
    } else k += kpi('종합 업무 역량 점수', '-', '', 'AI 리터러시 평가 응시 전', '');
    var ev = post && post.evd;
    var hrs = ev ? (ev.monthlyMin || ev.monthlyMinRaw) / 60 : 0;
    if (post && hrs > 0) {
      var e1 = post.rec.ev && post.rec.ev.e1, red = e1 && +e1.before > 0 ? (e1.before - e1.after) / e1.before * 100 : null;
      k += kpi('월 업무 절감 시간', f1(hrs) + '<small>시간</small>', red != null ? '−' + Math.round(red) + '%' : '', ev.monthlyMin ? '증빙으로 인정된 값' : '추정값(직접 측정·기록 확인 시 인정)', 'up');
    } else k += kpi('월 업무 절감 시간', '-', '', post ? '2차 기록에 절감 시간이 없습니다' : '2차 평가 후 표시됩니다', '');
    if (latestApa) k += kpi('AI 활용도 레벨', esc(latestApa.levelLabel || (latestApa.level === 'REVIEW' ? '확인 중' : '-')), '', '결과 점수 ' + f1(latestApa.resultScore) + (latestApa.methodGrade ? ' · 방식 ' + esc(latestApa.methodGrade) : '') + ' (' + esc(latestApa.label) + ')', '');
    else k += kpi('AI 활용도 레벨', '-', '', '활용도 평가 응시 전', '');
    if (ev) k += kpi('증빙 점수', ev.count + '<small>/ 4</small>', '', '확정 레벨 Lv.' + post.conf + ' (작성 평가 Lv.' + post.sel + ')', '');
    else if (s1) k += kpi('기본 진단 레벨', 'Lv.' + s1.lv, '', f1(s1.pt) + ' / 5점 · 안정적으로 푼 난이도 ' + s1.reach + '단계', '');
    else k += kpi('증빙 점수', '-', '', '2차 평가 후 표시됩니다', '');
    h += '<div class="rp-kpis">' + k + '</div>';

    /* 레이더 + 영역표 */
    if (cur) {
      var rows = AREA_KEYS.map(function (a) {
        var vp = pre ? pre.sc.area[a] / 4 * 100 : null, vc = cur.sc.area[a] / 4 * 100, dd = pre && post ? vc - vp : null;
        return '<tr><td><b>' + a + '</b> ' + esc(AREA_SHORT[a]) + '</td><td class="n">' + (vp == null ? '-' : f1(vp)) + '</td><td class="n"><b>' + f1(vc) + '</b></td><td class="n ' + (dd == null ? '' : dd >= 0 ? 'up' : 'dn') + '">' + (dd == null ? '-' : sg(dd)) + '</td>' +
          '<td><div class="rp-bar"><i style="width:' + Math.min(100, vc).toFixed(1) + '%"></i>' + (vp != null ? '<b style="left:' + Math.min(100, vp).toFixed(1) + '%"></b>' : '') + '</div></td></tr>';
      }).join('');
      h += '<div class="rp-grid"><div class="rp-card rp-radar"><h2 style="align-self:flex-start">영역별 역량 (AI 리터러시 평가)</h2>' + radar(pre && post ? pre : null, cur) +
        '<div class="rp-leg">' + (pre && post ? '<span><i style="background:#94a3b8"></i>1차</span>' : '') + '<span><i style="background:#3b6df0"></i>' + (post ? '2차' : '1차') + '</span></div></div>' +
        '<div class="rp-card"><h2>영역별 점수 <span class="sub">100점 만점 환산 · 막대의 세로선은 1차 점수</span></h2><div class="xt"><table><thead><tr><th>영역</th><th class="n">교육 전</th><th class="n">' + (post ? '재진단' : '현재') + '</th><th class="n">변화</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      var ord = AREA_KEYS.slice().sort(function (x, y) { return cur.sc.area[y] - cur.sc.area[x]; }), best = ord[0], weak = ord[ord.length - 1];
      var st = [], wk = [];
      if (cur.sc.area[best] - cur.sc.area[weak] > 1e-9) {
        st.push('영역 ' + best + '(' + AREA_SHORT[best] + ')의 점수가 가장 높습니다 — ' + f1(cur.sc.area[best] / 4 * 100) + '점.');
        wk.push('영역 ' + weak + '(' + AREA_SHORT[weak] + ')의 점수가 가장 낮습니다 — ' + f1(cur.sc.area[weak] / 4 * 100) + '점.');
      }
      if (pre && post && post.sc.area) {
        var gain = AREA_KEYS.slice().sort(function (x, y) { return (post.sc.area[y] - pre.sc.area[y]) - (post.sc.area[x] - pre.sc.area[x]); })[0];
        if (post.sc.area[gain] - pre.sc.area[gain] > 0) st.push('1차보다 가장 많이 오른 영역은 ' + gain + '(' + AREA_SHORT[gain] + ')입니다.');
      }
      if (s1 && s1.best && s1.weak) { st.push(s1.best.up); wk.push(s1.weak.down); }
      if (cur.sc.capped) wk.push('개인정보가 든 자료를 다룰 때 점검이 부족해 종합 레벨이 제한되었습니다.');
      var li = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
      h += '<div class="rp-two"><div class="rp-st"><b>강점</b>' + (st.length ? li(st) : '확인할 내용이 아직 없습니다.') + '</div><div class="rp-wk"><b>보완</b>' + (wk.length ? li(wk) : '확인할 내용이 아직 없습니다.') + '</div></div></div></div>';
    }

    /* 업무 시간 변화(2차 증빙 E1) */
    var trows = [];
    if (p2 && p2.P) ['post1', 'post2'].forEach(function (ph) {
      var d2 = p2.P[ph]; if (!d2 || !d2.rec.ev || !d2.rec.ev.e1) return;
      var e = d2.rec.ev.e1, b = +e.before, a = +e.after, w = +e.perWeek, wm = (window.AX2 && AX2.CFG && AX2.CFG.weeksPerMonth) || 4.345;
      if (!(b > 0 && a >= 0 && w > 0) || !String(e.task || '').trim()) return;
      var hb = b * w * wm / 60, ha = a * w * wm / 60, ch = (ha - hb) / hb * 100;
      trows.push('<tr><td>' + esc(e.task) + '</td><td class="n">' + f1(hb) + 'h</td><td class="n">' + f1(ha) + 'h</td><td class="n ' + (ch <= 0 ? 'up' : 'dn') + '">' + (ch > 0 ? '+' : '−') + Math.abs(Math.round(ch)) + '%</td><td>' + esc(METHOD[e.method] || '-') + '</td><td>' + (d2.evd && d2.evd.E1 ? '<span class="rp-badge ok">증빙 인정</span>' : '<span class="rp-badge">미인정</span>') + '</td></tr>');
    });
    if (trows.length) h += '<div class="rp-card" style="margin-bottom:14px"><h2>내 업무 시간 변화 <span class="sub">월 환산 · 2차 증빙 기록 기준</span></h2><div class="xt"><table><thead><tr><th>업무</th><th class="n">적용 전</th><th class="n">적용 후</th><th class="n">변화</th><th>측정 방법</th><th></th></tr></thead><tbody>' + trows.join('') + '</tbody></table></div></div>';

    /* 기본 진단 4개 축 + AI 활용도 */
    var sec = '';
    if (s1) sec += '<div class="rp-card"><h2>기본 진단 · 4개 역량 축 <span class="sub">Lv.' + s1.lv + ' · ' + f1(s1.pc) + '점</span></h2><div class="xt"><table><tbody>' +
      s1.areas.map(function (a) { return '<tr><td>' + esc(a.short) + '</td><td class="n"><b>' + f1(a.pc) + '</b></td><td style="width:42%"><div class="rp-bar"><i style="width:' + Math.min(100, a.pc).toFixed(1) + '%"></i></div></td></tr>'; }).join('') + '</tbody></table></div></div>';
    if (apa.length) sec += '<div class="rp-card"><h2>AI 활용도 평가</h2><div class="xt"><table><thead><tr><th>시점</th><th>레벨</th><th class="n">결과 점수</th><th class="n">AI 대비</th><th class="n">방식</th></tr></thead><tbody>' +
      apa.map(function (r) { return '<tr><td>' + esc(r.label) + '</td><td>' + esc(r.level === 'REVIEW' ? '담당자 확인 중' : r.levelLabel) + '</td><td class="n"><b>' + f1(r.resultScore) + '</b></td><td class="n ' + (r.addedValue != null && r.addedValue >= 0 ? 'up' : 'dn') + '">' + (r.addedValue == null || isNaN(r.addedValue) ? '-' : sg(r.addedValue)) + '</td><td class="n">' + (r.methodCount != null ? r.methodCount + '/6 · ' + esc(r.methodGrade) : (r.methodGrade ? esc(r.methodGrade) : '-')) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      apa.map(function (r) { var ul = function (t, l) { return l && l.length ? '<p style="margin:8px 0 2px"><b>' + esc(r.label) + ' ' + t + '</b></p><ul>' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }; return ul('잘한 점', r.strengths) + ul('보완·개선하면 좋은 점', r.improvements); }).join('') + '</div>';
    if (sec) h += '<div class="rp-grid" style="grid-template-columns:' + (s1 && apa.length ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)') + '">' + sec + '</div>';

    h += '<p class="rp-foot">· 점수는 각 평가의 4점·5점 만점을 100점으로 환산해 한눈에 보도록 한 값입니다. 평가 사이의 직접 비교용 점수가 아닙니다.<br>· 일부 AI 활용도 결과는 담당자 확인 후 달라질 수 있습니다.</p>';
    return h;
  }

  /* =====================================================================
   * 회사(고객사) 리포트 — 관리자 전용. people: AX3.apaPeople(내보내기 행) 결과(AI 활용도 1차·2차)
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
    var minN = o.minN || 5, target = o.target === 4 ? 4 : 3, wage = o.hourlyWage || 35000, A3 = window.AX3;
    var paired = people.filter(function (p) { return p.pre && p.post; });
    var h = '<article class="rp rp-corp"><div class="rp-top"><div><div class="sub" style="font-weight:700;letter-spacing:.3px">EDUWILL AX · 고객사 성과 리포트</div><h1>' + esc(o.title || 'EDUX 역량 진단 성과 리포트') + '</h1></div></div>' +
      '<p class="rp-meta">' + esc(o.srcNote || '') + ' · AI 활용도 평가 응시 ' + people.length + '명 · 1차·2차를 모두 마친 ' + paired.length + '명 기준으로 집계했습니다.</p>';
    if (paired.length < minN) return h + '<div class="rp-card rp-empty">AI 활용도 1차·2차를 모두 마친 응시자가 ' + minN + '명 미만(현재 ' + paired.length + '명)이라 집계 값을 공개하지 않습니다.<br>개인이 식별되는 것을 막기 위한 기준입니다.</div></article>';

    var ag = A3.apaAgg(people, minN), n = paired.length;
    var rows = paired.map(function (p) {
      var hrs = p.pre.q3 != null && p.post.q3 != null ? Math.max(0, p.post.q3 - p.pre.q3) * 4.345 : 0;
      return { p: p, name: p.name || '응시자', job: p.job || '', pre: p.pre.rs, post: p.post.rs, d: p.post.rs - p.pre.rs, lv: p.post.lv, hrs: hrs, ok: p.post.lv >= target };
    });
    var ach = rows.filter(function (r) { return r.ok; }).length, hrs = rows.reduce(function (s, r) { return s + r.hrs; }, 0), ev = rows.filter(function (r) { return r.hrs > 0; }).length;
    h += '<div class="rp-kpis">' +
      kpi('목표 달성 인원', ach + '<small>/ ' + n + '명</small>', '', '2차 Lv.' + target + ' 이상', '') +
      kpi('평균 결과 점수', f1(ag.rs.post), sg(ag.delta) + '점', '1차 ' + f1(ag.rs.pre) + ' → 2차 ' + f1(ag.rs.post) + ' · 100점 만점', ag.delta >= 0 ? 'up' : 'dn') +
      kpi('월 절감 시간 합계', f1(hrs) + '<small>시간</small>', '', '설문 응답 ' + ev + '명 · 1인 평균 ' + f1(ev ? hrs / ev : 0) + '시간', '') +
      kpi('월 인건비 환산', (hrs * wage >= 1e8 ? (hrs * wage / 1e8).toFixed(2) + '억' : Math.round(hrs * wage / 1e4).toLocaleString('ko-KR') + '만') + '<small>원</small>', '', '시급 ' + wage.toLocaleString('ko-KR') + '원 기준(설정 가능)', '') + '</div>';

    /* 달성률 + 1차·2차 평균 */
    h += '<div class="rp-grid rp-g2"><div class="rp-card rp-radar"><h2 style="align-self:flex-start">목표 달성률 <span class="sub">기준 Lv.' + target + ' 이상 · <select id="rcTarget" class="rp-sel" aria-label="목표 레벨"><option value="3"' + (target === 3 ? ' selected' : '') + '>Lv.3 이상</option><option value="4"' + (target === 4 ? ' selected' : '') + '>Lv.4</option></select></span></h2>' +
      '<div style="width:230px;max-width:100%">' + donut(ach / n, '달성') + '</div><div class="rp-leg"><span><i style="background:var(--acc)"></i>달성 ' + ach + '명</span><span><i style="background:var(--soft);border:1px solid var(--line)"></i>진행 중 ' + (n - ach) + '명</span></div></div>' +
      '<div class="rp-card"><h2>평가 시점별 평균 점수 <span class="sub">100점 만점 · 같은 사람끼리 비교</span></h2>' + trend([{ x: '1차', y: ag.rs.pre }, { x: '2차', y: ag.rs.post }]) + '<p class="sub" style="margin:4px 0 0">※ 1차·2차 두 시점의 평균입니다. 중간 시점은 수집하지 않습니다.</p></div></div>';

    /* AI 활용 방식 실천율 1차 → 2차 */
    var mx = 1;
    var actH = A3.APA_KS.map(function (x) {
      var b = ag.ks[x[0]].pre, a = ag.ks[x[0]].post, dd = Math.round((a - b) * 100);
      return '<div class="rp-ab"><div class="nm">' + esc(x[1]) + '</div><div class="bars"><div class="t"><i style="width:' + (b / mx * 100).toFixed(1) + '%;background:#94a3b8"></i><span>' + Math.round(b * 100) + '%</span></div><div class="t"><i style="width:' + (a / mx * 100).toFixed(1) + '%;background:var(--acc)"></i><span>' + Math.round(a * 100) + '%</span></div></div><div class="ch ' + (dd >= 0 ? 'up' : 'dn') + '">' + (dd >= 0 ? '+' : '−') + Math.abs(dd) + '%p</div></div>';
    }).join('');
    h += '<div class="rp-card" style="margin-bottom:14px"><h2>AI 활용 방식 실천율 <span class="sub">6가지 핵심 결정을 한 응시자 비율 · <i class="lg1"></i>1차 <i class="lg2"></i>2차</span></h2>' + actH + '</div>';

    /* 응시자별 표 */
    var mask = o.mask !== false;
    var nm = function (r, i) { return mask ? '응시자 ' + String(i + 1).padStart(2, '0') : esc(r.name); };
    var sorted = rows.slice().sort(function (a, b) { return b.d - a.d; });
    h += '<div class="rp-card"><h2>응시자별 현황 <span class="sub">변화가 큰 순 · ' + n + '명</span> <label class="rp-noprint" style="float:right;font-size:13.5px;font-weight:500"><input type="checkbox" id="rcMask"' + (mask ? ' checked' : '') + '> 이름 가리기</label></h2><div class="xt"><table><thead><tr><th>응시자</th><th>직무</th><th class="n">1차</th><th class="n">2차</th><th class="n">변화</th><th class="n">월 절감</th><th class="n">2차 Lv</th><th></th></tr></thead><tbody>' +
      sorted.map(function (r, i) {
        return '<tr><td><b>' + nm(r, i) + '</b></td><td>' + esc(r.job || '-') + '</td><td class="n">' + f1(r.pre) + '</td><td class="n"><b>' + f1(r.post) + '</b></td><td class="n ' + (r.d >= 0 ? 'up' : 'dn') + '">' + sg(r.d) + '</td><td class="n">' + (r.hrs ? f1(r.hrs) + 'h' : '-') + '</td><td class="n">Lv.' + r.lv + '</td><td>' + (r.ok ? '<span class="rp-badge ok">달성</span>' : '<span class="rp-badge">진행 중</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<p class="rp-foot">· 점수는 AI 활용도 평가의 결과 점수(100점 만점)입니다. 달성 기준(2차 Lv.' + target + ' 이상)은 임시 기준이며 위 선택 상자에서 바꿀 수 있습니다.<br>· 월 절감 시간은 설문(“AI 덕분에 줄어든 주당 업무 시간”)이 1차보다 2차에 늘어난 만큼만 월로 환산한 자가 응답 값입니다.<br>· 응시자 이름은 관리자 화면에서만 보입니다. 외부에 전달할 때는 ‘이름 가리기’를 켠 채로 인쇄하세요.</p></article>';
    return h;
  }  function corpBind(root, rerender, o) {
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
    AP.apa = apa && apa.ok ? (apa.phases || []) : [];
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
    return AP.apa.filter(function (x) { return String(x.uid) === id && x.complete && x.lv; })
      .sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); })
      .map(function (x) { return { label: x.label || ({ pre: '1차', post: '2차', followup: '3차(이전 기록)' }[x.phase] || x.phase), level: 'L' + x.lv, methodCount: x.methodCount, strengths: x.strengths || [], improvements: x.improvements || [], levelLabel: LVNAME[x.lv] || '', methodGrade: x.methodGrade || '', resultScore: +x.resultScore, addedValue: x.addedValue === '' || x.addedValue == null ? null : +x.addedValue }; });
  }
  function custName(c) { var l = window.EDUXADM ? EDUXADM.customers() : []; var f = l.filter(function (x) { return x.code === c; })[0]; return c ? (f ? f.name : c) : '-'; }

  function apList() {
    E.changed();
    var el = $('adPeople'), q = AP.q.trim().toLowerCase();
    var rows = AP.members.map(function (m) { return { m: m, s1: AP.s1[m.id], p2: p2Of(m.id), apa: apaOf(m.id) }; })
      .filter(function (r) { return !q || (r.m.name + ' ' + r.m.id).toLowerCase().indexOf(q) >= 0; });
    var chip = function (on, t) { return '<span class="rp-badge' + (on ? ' ok' : '') + '">' + esc(t) + '</span> '; };
    el.innerHTML = '<h2 style="font-size:20px">응시자별 개인 리포트</h2><p class="note">응시자별로 기본 진단·AI 리터러시 평가·AI 활용도 결과를 한 장으로 모아 보여 줍니다. 내용을 확인한 뒤 <b>인쇄 · PDF 저장</b>으로 내려받아 응시자에게 전달하세요. 응시자 본인에게는 이 종합 리포트가 보이지 않고, 기본 진단·AI 리터러시의 점수 화면만 보입니다. AI 활용도는 [AI 활용도 평가] 화면에서 먼저 채점해 주세요.</p>' +
      '<div class="noprint actions" style="margin:12px 0"><input id="apQ" placeholder="이름·아이디 검색" value="' + esc(AP.q) + '" style="max-width:260px" aria-label="검색"><button class="btn sm ghost" type="button" id="apReload">새로고침</button></div>' +
      '<div class="xt"><table class="xtbl"><thead><tr><th>이름</th><th>고객사</th><th>기본 진단</th><th>AI 리터러시 평가</th><th>AI 활용도</th><th></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        var p2 = r.p2;
        return '<tr><td>' + esc(r.m.name) + '</td><td>' + esc(custName(r.m.customer)) + '</td><td>' + (r.s1 ? chip(true, 'Lv.' + r.s1.lv + ' · ' + f1(r.s1.pc) + '점') : chip(false, '미응시')) + '</td><td>' +
          (p2 ? (p2.pre ? chip(true, '응시 완료') : '') + (p2.P.post1 ? chip(true, '2차 기록(이전)') : '') + (p2.P.post2 ? chip(true, '3차 기록(이전)') : '') : chip(false, '미응시')) + '</td><td>' + (r.apa.length ? chip(true, r.apa.length + '회 · ' + (r.apa[r.apa.length - 1].levelLabel || '')) : chip(false, '미응시')) + '</td>' +
          '<td><button class="btn sm ghost" type="button" data-pid="' + esc(r.m.id) + '"' + (r.s1 || p2 || r.apa.length ? '' : ' disabled') + '>리포트 보기</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">응시자가 없습니다.</td></tr>') + '</tbody></table></div>';
    $('apQ').oninput = function () { AP.q = this.value; var pos = this.selectionStart; apList(); var n = $('apQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    $('apReload').onclick = function () { AP.loaded = false; adminOpen(); };
    el.querySelectorAll('[data-pid]').forEach(function (b) { b.onclick = function () { AP.sel = b.getAttribute('data-pid'); apDetail(); }; });
  }
  async function apDetail() {
    ensureCss(); E.changed();
    var el = $('adPeople'), m = AP.members.filter(function (x) { return x.id === AP.sel; })[0] || { id: AP.sel, name: AP.sel };
    var apa = apaOf(m.id);
    el.innerHTML = '<div class="rp">' + build({ s1: AP.s1[m.id] || null, p2: p2Of(m.id), apa: apa, name: m.name, admin: true }) + '</div>';
    $('rpBack').onclick = function () { AP.sel = null; apList(); };
    $('rpPrint').onclick = function () { try { window.print(); } catch (e) {} };
    window.scrollTo(0, 0);
  }
  async function adminOpen() {
    var el = $('adPeople'); ensureCss();
    el.innerHTML = '<p class="sub"><span class="spin"></span> 응시자 결과를 모으는 중입니다…</p>';
    await apLoad(false); if (AP.sel) apDetail(); else apList();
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

  window.EDUXREPORT = { init: function (edux) { E = edux; $root = $('rptApp'); }, open: open, adminOpen: adminOpen, adminPath: function () { return AP.sel ? encodeURIComponent(AP.sel) : ''; }, adminSet: function (p) { AP.sel = p[0] ? decodeURIComponent(p[0]) : null; }, corp: corp, corpBind: corpBind, _build: build };
})();
