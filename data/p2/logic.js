/* 점수 산출·증빙 확정·사전/사후 변화 판정·조직 집계 로직(화면과 분리, 브라우저/Node 공용). 기준값은 rubric.js의 AX2.CFG. */
var AX2 = (typeof window !== 'undefined') ? (window.AX2 = window.AX2 || {}) : (global.AX2 = global.AX2 || {});

AX2.mean = function (a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; };
AX2.r2 = function (v) { return Math.round(v * 100) / 100; };

/* 종합 평균 → 레벨 */
AX2.levelOf = function (m) {
  var c = AX2.CFG.cuts;
  return m < c[0] ? 1 : m < c[1] ? 2 : m < c[2] ? 3 : 4;
};

/* ans: {문항ID: 수준(1~4)} — AX2.ITEMS의 모든 문항이 있어야 함. flags: {leak:true}(자료 속 개인정보를 그대로 입력) */
AX2.score = function (ans, flags) {
  var byArea = {A: [], B: [], C: []}, all = [], sub = {}, cnt = {}, picks = {1: 0, 2: 0, 3: 0, 4: 0};
  /* 현재 문항(W1~W6) → 이전 D1~D8 → 이전 T/P/Z 순으로, 답이 모두 있는 문항 묶음으로 계산 */
  function full(s) { return !!s && s.every(function (it) { return ans[it.id] != null; }); }
  var set = full(AX2.ITEMS) ? AX2.ITEMS : full(AX2.D_ITEMS) ? AX2.D_ITEMS : full(AX2.LEGACY_ITEMS) ? AX2.LEGACY_ITEMS : AX2.ITEMS;
  var riskKey = set === AX2.ITEMS ? (AX2.RISK_ID || 'D3') : set === AX2.D_ITEMS ? 'D3' : 'T2';
  set.forEach(function (it) {
    var v = +ans[it.id];
    all.push(v); picks[v]++;
    it.areas.forEach(function (a) { byArea[a].push(v); });
    sub[it.sub] = (sub[it.sub] || 0) + v; cnt[it.sub] = (cnt[it.sub] || 0) + 1;
  });
  Object.keys(sub).forEach(function (k) { sub[k] = sub[k] / cnt[k]; });
  var area = {A: AX2.mean(byArea.A), B: AX2.mean(byArea.B), C: AX2.mean(byArea.C)};
  var overall = AX2.mean(all), level = AX2.levelOf(overall);
  var riskA = (+ans[riskKey] === 1) || !!(flags && flags.leak), capped = false;
  if (riskA && level > AX2.CFG.capAWhenLv1) { level = AX2.CFG.capAWhenLv1; capped = true; }
  return {area: area, overall: overall, level: level, capped: capped, riskA: riskA, sub: sub, picks: picks};
};
/* 사후 증빙 E1~E4 판정. ev: {e1:{task,before,after,perWeek,method}, e2:{text,type}, e3:{kind,name}, e4:{people,change}} */
AX2.evidence = function (ev) {
  ev = ev || {};
  var e1 = ev.e1 || {}, e2 = ev.e2 || {}, e3 = ev.e3 || {}, e4 = ev.e4 || {};
  var b = +e1.before, a = +e1.after, w = +e1.perWeek;
  var numsOk = b > 0 && a >= 0 && w > 0 && isFinite(b) && isFinite(a) && isFinite(w);
  var E1 = !!(String(e1.task || '').trim() && numsOk && (e1.method === 'timer' || e1.method === 'calendar'));
  var E2 = String(e2.text || '').trim().length >= 10 && !!e2.type;
  var E3 = !!(String(e3.kind || '').trim() || String(e3.name || '').trim());
  var E4 = (+e4.people >= 1) && String(e4.change || '').trim().length >= 5;
  var count = (E1 ? 1 : 0) + (E2 ? 1 : 0) + (E3 ? 1 : 0) + (E4 ? 1 : 0);
  var cap = count >= 4 ? 4 : (count >= 2 && E1 && E2) ? 3 : 2;
  var monthlyMin = (E1 && b > a) ? (b - a) * w * AX2.CFG.weeksPerMonth : 0;   // 인정된 E1만 집계(보수적)
  var monthlyMinRaw = (numsOk && b > a) ? (b - a) * w * AX2.CFG.weeksPerMonth : 0;
  return {E1: E1, E2: E2, E3: E3, E4: E4, count: count, cap: cap, monthlyMin: monthlyMin, monthlyMinRaw: monthlyMinRaw};
};

/* 기록 1건(rec: {code,org,job,phase,ans,ev}) → 계산 결과. 사전은 증빙 없이 ‘인식 레벨’ */
AX2.derive = function (rec) {
  var sc = AX2.score(rec.ans, rec.flags), d = {rec: rec, sc: sc, sel: sc.level, conf: sc.level, gap: 0, evd: null};
  if (rec.phase !== 'pre') {
    d.evd = AX2.evidence(rec.ev);
    d.conf = Math.min(sc.level, d.evd.cap);
    d.gap = sc.level - d.conf;
  }
  return d;
};

AX2.verdict = function (lvPre, lvPost, delta) {
  var g = AX2.CFG.growthDelta;
  if (lvPost > lvPre || delta >= g) return 'up';
  if (lvPost < lvPre || delta <= -g) return 'down';
  return 'keep';
};

/* 사전 d0, 사후 d1(, 1차 d1 / 2차 d2) 비교 */
AX2.compare = function (pre, post, post1) {
  var delta = post.sc.overall - pre.sc.overall;
  var weakVal = Math.min.apply(null, ['A', 'B', 'C'].map(function (k) { return pre.sc.area[k]; }));
  var weak = ['A', 'B', 'C'].filter(function (k) { return pre.sc.area[k] - weakVal < 1e-9; });
  var postMin = Math.min.apply(null, ['A', 'B', 'C'].map(function (k) { return post.sc.area[k]; }));
  var areaDelta = {};
  ['A', 'B', 'C'].forEach(function (k) { areaDelta[k] = post.sc.area[k] - pre.sc.area[k]; });
  var weakImproved = weak.every(function (k) {
    var out = post.sc.area[k] - postMin > 1e-9;       // 사후에 최저에서 벗어남
    return areaDelta[k] >= AX2.CFG.growthDelta || out;
  });
  var settled = null;
  if (post1 && post1 !== post) {
    settled = post1.conf >= 3 && post.conf >= 3 && post.evd.monthlyMin >= post1.evd.monthlyMin && post.evd.E1;
  }
  return {
    delta: delta,
    same: AX2.verdict(pre.sel, post.sel, delta),      // ⒜ 동일 기준(선택 레벨)
    strict: AX2.verdict(pre.sel, post.conf, delta),   // ⒝ 보수적(사후 확정 레벨)
    weak: weak, weakImproved: weakImproved, areaDelta: areaDelta, settled: settled
  };
};

/* 응시자 코드별로 묶어 {pre, post1, post2} 반환 */
AX2.byCode = function (records) {
  var m = {};
  records.forEach(function (r) {
    var k = r.code; m[k] = m[k] || {code: k, org: r.org, job: r.job};
    m[k][r.phase] = AX2.derive(r);
    if (r.org) m[k].org = r.org;
  });
  return Object.keys(m).map(function (k) { return m[k]; });
};

AX2.median = function (a) {
  if (!a.length) return 0;
  var s = a.slice().sort(function (x, y) { return x - y; }), h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/* 조직 집계: 사전·사후가 모두 있는 인원(매칭 표본)만 변화 지표에 사용. 최신 사후(2차 우선) 기준 */
AX2.aggregate = function (people) {
  var pairs = people.filter(function (p) { return p.pre && (p.post2 || p.post1); });
  var n = pairs.length, out = {total: people.length, n: n, hidden: n < AX2.CFG.minOrgN};
  out.postRate = people.length ? n / people.length : 0;
  if (!n) return out;
  var P = pairs.map(function (p) { var po = p.post2 || p.post1; return {p: p, pre: p.pre, post: po, cmp: AX2.compare(p.pre, po, p.post2 ? p.post1 : null)}; });
  var ratio = function (f) { return P.filter(f).length / n; };
  out.lv3 = {
    pre: ratio(function (x) { return x.pre.sel >= 3; }),
    postSel: ratio(function (x) { return x.post.sel >= 3; }),
    postConf: ratio(function (x) { return x.post.conf >= 3; })
  };
  out.dist = {pre: [0, 0, 0, 0], postSel: [0, 0, 0, 0], postConf: [0, 0, 0, 0]};
  P.forEach(function (x) { out.dist.pre[x.pre.sel - 1]++; out.dist.postSel[x.post.sel - 1]++; out.dist.postConf[x.post.conf - 1]++; });
  out.growth = ratio(function (x) { return x.cmp.strict === 'up'; });
  out.down = ratio(function (x) { return x.cmp.strict === 'down'; });
  out.avgDelta = AX2.mean(P.map(function (x) { return x.cmp.delta; }));
  out.area = {};
  ['A', 'B', 'C'].forEach(function (k) {
    out.area[k] = {pre: AX2.mean(P.map(function (x) { return x.pre.sc.area[k]; })), post: AX2.mean(P.map(function (x) { return x.post.sc.area[k]; }))};
  });
  out.weakImproved = ratio(function (x) { return x.cmp.weakImproved; });
  var mins = P.map(function (x) { return x.post.evd.monthlyMin; });
  out.saving = {sum: mins.reduce(function (s, v) { return s + v; }, 0) / 60, mean: AX2.mean(mins) / 60, median: AX2.median(mins) / 60, withE1: P.filter(function (x) { return x.post.evd.E1; }).length / n};
  out.gapRate = ratio(function (x) { return x.post.gap >= 1; });
  out.evRate = ratio(function (x) { return x.post.evd.count >= 2; });
  var both = pairs.filter(function (p) { return p.post1 && p.post2; });
  out.settle = both.length ? both.filter(function (p) { return AX2.compare(p.pre, p.post2, p.post1).settled; }).length / both.length : null;
  out.settleN = both.length;
  return out;
};
