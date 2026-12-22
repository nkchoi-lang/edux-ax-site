/* part3(성과관리 플랫폼) 이식 — 순수 로직·데이터(화면 없음, 브라우저/Node 공용).
 *  - 교육 과정 추천(COURSES, recommend)
 *  - 실무 자산 검수(scanRisks: 개인정보·기밀 탐지, reviewAsset: 완성도 규칙 평가)
 *  - 조직 집계 연결(groupStats: part2 AX2.aggregate 재사용), ROI 계산(calcRoi)
 *  - 가상 데모 데이터(demoRecords 30명, demoAssets 5건) — 모든 값은 의미 없는 가상 값입니다.
 * data/p2/*.js(AX2)가 먼저 로드되어야 합니다. */
(function (g) {
  'use strict';
  var AX3 = g.AX3 = g.AX3 || {};

  /* ---------- 교육 과정 ---------- */
  AX3.COURSES = [
    { step: 1, title: 'AX 기초 인지 및 안전한 AI 활용', target: 'Lv.1 탐색·인지', desc: '생성형 AI 개념, 보안·개인정보 가이드라인, 업무 적용 가능 영역 탐색', topics: ['생성형 AI 이해', '보안·저작권 기본', '우리 부서 업무 맵핑'], hours: 4 },
    { step: 2, title: '반복 업무 자동화 및 기초 프롬프트 실습', target: 'Lv.2 기초 활용 (Lv.1~2 권장)', desc: '역할·입력·출력 구조의 프롬프트 작성과 반복 업무 자동화 실습', topics: ['프롬프트 5요소', '보고서·메일 자동화', '결과 검증 습관'], hours: 8 },
    { step: 3, title: '부서 KPI 개선 및 맞춤형 AI 에이전트 제작', target: 'Lv.3 실무 적용 (Lv.3~4 권장)', desc: '부서 KPI 기반 과제 설계, 맞춤형 에이전트·워크플로 제작 및 성과 측정', topics: ['KPI 과제 설계', '에이전트 지침 설계', '적용 전후 성과 측정'], hours: 12 },
    { step: 4, title: 'AX 확산 리더 및 조직 워크플로 고도화', target: 'Lv.4 업무 고도화·확산', desc: '팀 표준 자산화, 사내 확산 전략, 거버넌스 및 ROI 보고 체계 수립', topics: ['자산 아카이브 운영', '확산·코칭 전략', 'ROI 리포팅'], hours: 8 }
  ];
  /* 레벨(1~4) → 우선 추천 과정 / 이어서 들을 과정 */
  AX3.recommend = function (level) {
    var C = AX3.COURSES, lv = Math.max(1, Math.min(4, level | 0));
    var primary = lv <= 2 ? C[1] : C[2];
    var next = lv === 1 ? C[0] : lv === 4 ? C[3] : lv === 2 ? C[2] : C[3];
    return { primary: primary, secondary: next, secondaryLabel: lv === 1 ? '선행 과정' : '후속 과정' };
  };

  /* 추천 과정 카드 HTML(결과 화면 공통). esc: HTML 이스케이프 함수 */
  AX3.courseHtml = function (level, esc) {
    var rec = AX3.recommend(level);
    var h = '<p style="margin:10px 0 0">『<b>' + esc(rec.primary.title) + '</b>』 과정을 우선 추천합니다. 이후 <b>' + esc(rec.secondary.title) + '</b> 과정으로 이어서 학습할 수 있습니다.</p><div class="cgrid">';
    AX3.COURSES.forEach(function (c) {
      var pri = c.step === rec.primary.step, sec = c.step === rec.secondary.step;
      h += '<div class="cc' + (pri ? ' pri' : '') + '"><div class="ch"><span>STEP ' + c.step + '</span>' + (pri ? '<em>우선 추천</em>' : sec ? '<em class="sec">' + esc(rec.secondaryLabel) + '</em>' : '') + '</div>' +
        '<h4>' + esc(c.title) + '</h4><p class="tiny">' + esc(c.target) + '</p><p>' + esc(c.desc) + '</p><ul>' + c.topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><div class="tiny">총 ' + c.hours + '시간</div></div>';
    });
    return h + '</div>';
  };

  AX3.CATEGORY_LABEL = { prompt: '프롬프트 템플릿', workflow: '자동화 워크플로', agent: '에이전트 지침' };

  /* ---------- 실무 자산 검수 ---------- */
  function mask(s) { return s.length <= 4 ? new Array(s.length + 1).join('*') : s.slice(0, 3) + new Array(s.length - 2).join('*'); }
  /* 개인정보·기밀 탐지: 항상 이 브라우저 안에서만 수행(외부 전송 없음) */
  AX3.scanRisks = function (text) {
    var out = [], t = String(text || '');
    function add(kind, severity, re, message) {
      var m, r = new RegExp(re.source, re.flags.indexOf('g') >= 0 ? re.flags : re.flags + 'g');
      while ((m = r.exec(t)) !== null) { out.push({ kind: kind, severity: severity, sample: mask(m[0]), message: message }); if (m[0].length === 0) r.lastIndex++; }
    }
    add('주민등록번호', 'high', /\b\d{6}-?[1-4]\d{6}\b/g, '주민등록번호 형태의 데이터가 포함되어 있습니다.');
    add('전화번호', 'high', /\b01[016789]-?\d{3,4}-?\d{4}\b|\b0\d{1,2}-\d{3,4}-\d{4}\b/g, '전화번호 형태의 데이터가 포함되어 있습니다.');
    add('카드번호', 'high', /\b\d{4}-\d{4}-\d{4}-\d{4}\b/g, '카드번호 형태의 데이터가 포함되어 있습니다.');
    add('인증정보', 'high', /(비밀번호|패스워드|password|api[_ -]?key|secret|token)\s*[:=]\s*\S+|\bsk-[A-Za-z0-9]{10,}/gi, '비밀번호·키 등 인증정보로 보이는 문자열이 있습니다.');
    add('이메일', 'medium', /[\w.+-]+@[\w-]+\.[\w.-]+/g, '이메일 주소가 포함되어 있습니다. 가명 처리를 권장합니다.');
    add('기밀 키워드', 'medium', /대외비|기밀|극비|영업비밀|사외비|confidential/gi, '기밀 분류 키워드가 포함되어 있습니다. 공개 가능 여부를 확인하세요.');
    return out;
  };

  /* 규칙 기반 실무 완성도 평가(100점) + 보안 탐지. 60점 이상이고 '경고'급 위험이 없으면 통과 */
  AX3.reviewAsset = function (input) {
    var t = String(input.content || '');
    function check(label, max, re, tip) { var ok = re.test(t); return { label: label, got: ok ? max : 0, max: max, tip: ok ? undefined : tip }; }
    var len = t.replace(/\s/g, '').length, lenGot = len >= 300 ? 10 : len >= 150 ? 6 : len >= 60 ? 3 : 0;
    var breakdown = [
      check('역할·목적 명시', 20, /역할|당신은|너는|목적|목표|담당/, '"당신은 ○○ 담당자입니다" 등 역할과 목적을 첫머리에 명시하세요.'),
      check('입력 데이터·변수 정의', 15, /입력|변수|\{\{|\[[^\]]{1,20}\]|<[^>]{1,20}>/, '입력값을 [변수명] 형태로 분리해 재사용성을 높이세요.'),
      check('출력 형식 지정', 20, /출력|형식|표로|항목|목록|JSON|분량|\d+\s*(자|줄|문단|개)/, '표·목록·분량 등 출력 형식을 구체적으로 지정하세요.'),
      check('제약·품질 기준', 15, /제약|주의|금지|반드시|하지 말|기준|조건|톤/, '지켜야 할 제약·톤·품질 기준을 추가하세요.'),
      check('예시 포함', 10, /예시|예\)|예:|sample|example/i, '입력/출력 예시를 1개 이상 넣으면 품질이 안정됩니다.'),
      { label: '구체성(분량)', got: lenGot, max: 10, tip: lenGot < 10 ? '업무 맥락이 드러나도록 내용을 좀 더 구체적으로 작성하세요.' : undefined },
      check('검증·보안 지침', 10, /검증|확인|검수|마스킹|개인정보|출처|가명/, '결과 검증 단계나 개인정보 마스킹 지침을 포함하세요.')
    ];
    var score = breakdown.reduce(function (s, b) { return s + b.got; }, 0);
    var risks = AX3.scanRisks(String(input.title || '') + '\n' + t);
    var hasHigh = risks.some(function (r) { return r.severity === 'high'; });
    var passed = score >= 60 && !hasHigh;
    var summary = hasHigh ? '개인정보·인증정보 노출 위험이 탐지되어 반려되었습니다. 민감 정보를 제거하고 다시 제출하세요.'
      : passed ? (risks.length ? '실무 완성도 기준을 충족했습니다. 단, ' + risks.length + '건의 보안 경고를 확인하세요.' : '실무 완성도와 보안 기준을 모두 충족하여 아카이브에 등록되었습니다.')
      : '실무 완성도 기준(60점)에 미달했습니다. 개선 팁을 반영해 다시 제출하세요.';
    return { score: score, breakdown: breakdown, risks: risks, passed: passed, summary: summary, reviewedBy: 'rule' };
  };

  /* ---------- 조직 집계(part2 AX2.aggregate 재사용) ---------- */
  AX3.domainOf = function (p) { var d = p.pre || p.post1 || p.post2; return d ? d.rec.domain : ''; };
  /* records: part2 응시 기록 배열 → {all, byDom, courseCounts, people} */
  AX3.groupStats = function (records) {
    var people = AX2.byCode(records), byDom = {}, courseCounts = [0, 0, 0, 0];
    function agg(list) {   /* aggregate + 매칭 표본의 사전·사후 종합 평균(4점 만점) */
      var o = AX2.aggregate(list), pairs = list.filter(function (p) { return p.pre && (p.post2 || p.post1); });
      o.preAvg = pairs.length ? AX2.mean(pairs.map(function (p) { return p.pre.sc.overall; })) : 0;
      o.postAvg = pairs.length ? AX2.mean(pairs.map(function (p) { var d = p.post2 || p.post1; return d.sc.overall; })) : 0;
      return o;
    }
    byDom.all = agg(people);
    Object.keys(AX2.DOMAINS).forEach(function (k) { byDom[k] = agg(people.filter(function (p) { return AX3.domainOf(p) === k; })); });
    people.forEach(function (p) { var d = p.post2 || p.post1 || p.pre; if (d) courseCounts[AX3.recommend(d.conf).primary.step - 1]++; });
    return { all: byDom.all, byDom: byDom, courseCounts: courseCounts, people: people };
  };

  /* ---------- ROI: 인원 × (1인 월 절감 시간) × 시급 ---------- */
  AX3.calcRoi = function (headcount, monthlyHoursPerPerson, s) {
    var monthlyHours = headcount * monthlyHoursPerPerson, annualHours = monthlyHours * 12;
    var monthlyCost = monthlyHours * s.hourlyWage, annualCost = annualHours * s.hourlyWage;
    return { headcount: headcount, perPerson: monthlyHoursPerPerson, monthlyHours: monthlyHours, annualHours: annualHours, monthlyCost: monthlyCost, annualCost: annualCost,
      roiPct: s.trainingCost > 0 ? ((annualCost - s.trainingCost) / s.trainingCost) * 100 : null };
  };
  AX3.fmtKRW = function (v) {
    var a = Math.abs(v);
    if (a >= 1e8) return (v / 1e8).toFixed(2) + '억원';
    if (a >= 1e4) return Math.round(v / 1e4).toLocaleString('ko-KR') + '만원';
    return Math.round(v).toLocaleString('ko-KR') + '원';
  };
  AX3.fmtPct = function (v) { return (v * 100).toFixed(0) + '%'; };
  AX3.DEFAULT_SETTINGS = { hourlyWage: 35000, headcountOverride: null, trainingCost: 0 };

  /* ---------- 가상 데모 데이터 ---------- */
  function mulberry32(seed) { var a = seed; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var clamp = function (v) { return Math.max(1, Math.min(4, Math.round(v))); };

  /* 가상 30명(도메인 4종)의 사전·사후1차 기록. uid는 demo- 로 시작 */
  AX3.demoRecords = function () {
    var r = mulberry32(20261201), out = [];
    var PLAN = [{ d: 'plan', n: 9, base: 2.3, gain: 0.95 }, { d: 'sales', n: 7, base: 1.8, gain: 0.8 }, { d: 'admin', n: 7, base: 1.9, gain: 0.6 }, { d: 'pub', n: 7, base: 2.0, gain: 0.85 }];
    PLAN.forEach(function (p) {
      for (var i = 1; i <= p.n; i++) {
        var uid = 'demo-' + p.d + '-' + (i < 10 ? '0' : '') + i, ability = p.base + (r() - 0.5) * 1.1, gain = p.gain + (r() - 0.5) * 0.7;
        var pre = {}, post = {};
        AX2.ITEMS.forEach(function (it) {
          var hard = (it.tier - 3) * 0.12;
          pre[it.id] = clamp(ability - hard + (r() - 0.5) * 1.3);
          post[it.id] = clamp(ability + gain - hard + (r() - 0.5) * 1.1);
        });
        var base = { code: uid, uid: uid, org: '', job: '', domain: p.d, flags: { leak: r() < 0.05 }, demo: true };
        out.push(Object.assign({}, base, { phase: 'pre', ts: 1789000000000, ans: pre, ev: null }));
        var q = ability + gain, tier = q > 3.0 ? 3 : q > 2.3 ? 2 : r() < 0.5 ? 1 : 0;
        var before = Math.round(30 + r() * 90), after = Math.round(before * (0.35 + r() * 0.4)), perWeek = 1 + Math.floor(r() * 4);
        var ev = { e1: {}, e2: {}, e3: {}, e4: {} };
        if (tier >= 1) { ev.e2 = { text: '가상 검수 사례: 수치 불일치를 원자료와 대조해 수정함', type: 'number' }; ev.e3 = { kind: '정기 보고', name: '가상 보고 템플릿' }; }
        if (tier >= 2) ev.e1 = { task: '가상 정기 보고 작성', before: before, after: after, perWeek: perWeek, method: r() < 0.6 ? 'timer' : 'calendar' };
        if (tier >= 3) ev.e4 = { people: 1 + Math.floor(r() * 5), change: '입력 양식을 통일함(가상)' };
        out.push(Object.assign({}, base, { phase: 'post1', ts: 1796000000000, ans: post, ev: ev }));
      }
    });
    return out;
  };

  /* 가상 실무 자산 5건(검수 결과는 규칙으로 계산) */
  AX3.demoAssets = function () {
    var raw = [
      { by: '가상 기획·마케팅 02', dom: 'plan', title: '주간 업무 보고서 자동 초안 프롬프트', category: 'prompt', at: '2026-11-20',
        content: '당신은 기획팀 주간 보고 담당자입니다. 목적: 팀장 보고용 주간 보고서 초안 작성.\n입력: [금주 실적 메모], [이슈 목록], [차주 계획 메모]\n출력 형식: 1) 금주 실적(표: 과제/진행률/비고) 2) 주요 이슈(3줄 이내) 3) 차주 계획(목록)\n제약: 추정 수치는 반드시 "(추정)"으로 표기, 어투는 보고체. 분량은 A4 1장 이내.\n예시) 과제: 서비스 개편 / 진행률: 70% / 비고: 디자인 검토 대기\n마지막에 수치와 일정은 원문 메모와 대조해 확인하세요.' },
      { by: '가상 영업·고객응대 03', dom: 'sales', title: '고객 문의 답변 초안 에이전트 지침', category: 'agent', at: '2026-11-24',
        content: '역할: 영업지원 고객 문의 답변 에이전트. 목적: 문의 유형을 분류하고 답변 초안을 작성한다.\n입력: {{문의 원문}} (개인정보는 사전에 마스킹된 상태로 입력)\n처리 단계: 1) 유형 분류(가격/납기/기술/불만) 2) 사내 FAQ 기준에 맞춰 초안 작성 3) 확인 필요 항목 표시\n출력 형식: 분류 / 답변 초안(5문장 이내) / 담당자 확인 필요 사항 목록\n금지: 확정되지 않은 할인·납기 약속, 개인정보 재언급. 반드시 담당자 검수 후 발송한다.\n예시) 분류: 납기 / 초안: 문의하신 제품의 납기는 ...' },
      { by: '가상 기획·마케팅 05', dom: 'plan', title: '캠페인 SNS 문구 A/B 생성 워크플로', category: 'workflow', at: '2026-11-27',
        content: '목적: 캠페인 메시지별 SNS 문구 후보를 빠르게 생성하고 선별한다.\n입력 변수: [핵심 메시지], [타깃 고객], [채널], [톤]\n단계: 1단계 문구 10개 생성 2단계 톤·길이 기준으로 점수화 3단계 상위 3개를 표 형식으로 출력\n출력 형식: 표(문구/예상 반응/채널 적합도). 글자 수는 채널별 기준 준수(예: 90자 이내).\n제약: 과장 표현 금지, 브랜드 톤 가이드 준수. 최종 문구는 담당자가 검수하여 게시한다.' },
      { by: '가상 경영지원·운영 04', dom: 'admin', title: '세금계산서·전표 대조 점검 프롬프트', category: 'prompt', at: '2026-12-01',
        content: '당신은 경영지원 회계 보조 담당자입니다. 목적: 세금계산서 목록과 전표 목록의 불일치 항목 점검.\n입력: [세금계산서 표], [전표 표]\n출력 형식: 불일치 항목 표(거래처/금액차이/추정 원인)와 확인 필요 목록.\n제약: 금액은 원 단위까지 정확히 비교, 판단이 어려운 건은 "확인 필요"로 표기.\n사업자번호 등 식별정보는 마스킹한 데이터만 입력하고, 결과는 원본 증빙과 대조해 검증합니다.\n예시) 거래처 A사 / 차이 11,000원 / 부가세 처리 차이 추정' },
      { by: '가상 공공·행정 01', dom: 'pub', title: '회의록 요약 및 액션 아이템 추출 템플릿', category: 'prompt', at: '2026-12-03',
        content: '역할: 회의록 정리 담당자. 목적: 회의 녹취 메모를 요약하고 액션 아이템을 추출한다.\n입력: [회의 메모 원문], [참석자 직무]\n출력 형식: 1) 핵심 결정 3줄 2) 액션 아이템 표(담당 직무/기한/내용) 3) 미결 안건 목록\n제약: 메모에 없는 내용은 추가하지 않는다. 기한이 불분명하면 "미정"으로 표기한다.\n예시) 담당: 기획 / 기한: 12/20 / 내용: 개편안 1차 초안 공유\n작성 후 결정 사항은 참석자에게 확인 요청하세요.' }
    ];
    return raw.map(function (a, i) {
      return { id: 'a-demo-' + (i + 1), title: a.title, domain: a.dom, category: a.category, authorId: 'demo', authorName: a.by, content: a.content, submittedAt: a.at,
        review: AX3.reviewAsset({ title: a.title, category: a.category, content: a.content }), status: 'approved', demo: true };
    });
  };

  /* ---------- AI 활용도 평가 1차·2차 집계 (관리자 성과 화면용) ----------
   * 입력은 관리자 내보내기(apaAdminExport)의 행 배열(첫 줄 = 머리글). 채점이 끝난 제출만 씁니다.
   * 결과 점수는 100점 만점, 항목(C1~D3)은 0~3점입니다. 이전 3차 기록은 집계에서 뺍니다. */
  AX3.APA_ITEMS = [['C1', '핵심 전달'], ['C2', '대상 맞춤'], ['C3', '구체성·고유성'], ['C4', '정확성'], ['D1', '통일감·위계'], ['D2', '정리·분량'], ['D3', '마감 완성도']];
  AX3.APA_KS = [['K1', '목적·대상 설정'], ['K2', '본인 정보 제공'], ['K3', '기획 선행'], ['K4', '형식 선택'], ['K5', '구체적 개선 요청'], ['K6', '검증·편집']];
  /* 설문 Q3(AI 덕분에 줄어든 주당 업무 시간)의 선택지 → 시간(중간값) */
  AX3.APA_Q3 = { '없음': 0, '1시간 미만': 0.5, '1~3시간': 2, '3~5시간': 4, '5시간 이상': 6 };
  function apaNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(/^'/, '')); return isFinite(n) ? n : null; }
  AX3.apaPeople = function (rows) {
    if (!rows || rows.length < 2) return [];
    var H = {}; rows[0].forEach(function (h, i) { H[h] = i; });
    var by = {}, order = [], got = {};
    rows.slice(1).forEach(function (r) {
      var g = function (k) { var v = r[H[k]]; return v == null ? '' : v; };
      var ph = { '1차': 'pre', '2차': 'post' }[g('시점')], rs = apaNum(g('결과점수'));
      if (!ph || g('상태') !== 'submitted' || rs == null) return;
      var m = /Lv\.(\d)/.exec(String(g('레벨')));
      var a = { aid: g('응시번호'), rs: rs, bs: apaNum(g('기본값점수')), av: apaNum(g('부가가치')), lv: m ? +m[1] : 3, mg: String(g('방식등급')), items: {}, ks: {}, q3: AX3.APA_Q3[String(g('Q3'))] };
      AX3.APA_ITEMS.forEach(function (x) { a.items[x[0]] = apaNum(g(x[0])); });
      AX3.APA_KS.forEach(function (x) { a.ks[x[0]] = apaNum(g(x[0])) === 1 ? 1 : 0; });
      var uid = String(g('ID'));
      if (!by[uid]) { by[uid] = { uid: uid, name: String(g('이름')), cust: String(g('고객사')), job: String(g('직무')), pre: null, post: null }; order.push(uid); got[uid] = { pre: [], post: [] }; }
      by[uid].job = String(g('직무')) || by[uid].job;
      a.need = apaNum(g('문항수')) || 1;
      var tl = /Lv\.(\d)/.exec(String(g('종합레벨')));
      if (tl) { a.lv = +tl[1]; a.mg = String(g('종합방식등급')) || a.mg; }
      got[uid][ph].push(a);
    });
    /* 한 차수의 문제를 모두 채점한 사람만 평균해 씁니다 */
    order.forEach(function (uid) {
      ['pre', 'post'].forEach(function (ph) {
        var l = got[uid][ph]; if (!l.length || l.length < l[0].need) return;
        l = l.slice(0, l[0].need);
        var avg = function (f) { var v = l.map(f).filter(function (x) { return x != null && isFinite(x); }); return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; };
        var last = l[l.length - 1], o = { aid: last.aid, rs: avg(function (a) { return a.rs; }), bs: avg(function (a) { return a.bs; }), av: avg(function (a) { return a.av; }), lv: last.lv, mg: last.mg, q3: last.q3, items: {}, ks: {} };
        AX3.APA_ITEMS.forEach(function (x) { o.items[x[0]] = avg(function (a) { return a.items[x[0]]; }); });
        AX3.APA_KS.forEach(function (x) { o.ks[x[0]] = avg(function (a) { return a.ks[x[0]]; }); });
        by[uid][ph] = o;
      });
    });
    return order.map(function (k) { return by[k]; });
  };
  function mean(a) { a = a.filter(function (x) { return x != null && isFinite(x); }); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  AX3.apaAgg = function (list, minN) {
    var P = list.filter(function (p) { return p.pre && p.post; }), n = P.length, o = { total: list.length, n: n, hidden: n < (minN || 5) };
    var pick = function (f, ph) { return P.map(function (p) { return f(p[ph]); }); };
    o.postRate = list.length ? n / list.length : 0;
    o.rs = { pre: mean(pick(function (a) { return a.rs; }, 'pre')), post: mean(pick(function (a) { return a.rs; }, 'post')) };
    o.delta = o.rs.post - o.rs.pre;
    o.av = { pre: mean(pick(function (a) { return a.av; }, 'pre')), post: mean(pick(function (a) { return a.av; }, 'post')) };
    o.lv = { pre: [0, 0, 0, 0], post: [0, 0, 0, 0] };
    P.forEach(function (p) { ['pre', 'post'].forEach(function (ph) { o.lv[ph][Math.max(1, Math.min(4, p[ph].lv)) - 1]++; }); });
    var r3 = function (ph) { return n ? (o.lv[ph][2] + o.lv[ph][3]) / n : 0; };
    o.lv3 = { pre: r3('pre'), post: r3('post') };
    o.items = {}; AX3.APA_ITEMS.forEach(function (x) { o.items[x[0]] = { pre: mean(pick(function (a) { return a.items[x[0]]; }, 'pre')), post: mean(pick(function (a) { return a.items[x[0]]; }, 'post')) }; });
    o.ks = {}; AX3.APA_KS.forEach(function (x) { o.ks[x[0]] = { pre: mean(pick(function (a) { return a.ks[x[0]]; }, 'pre')), post: mean(pick(function (a) { return a.ks[x[0]]; }, 'post')) }; });
    var kc = function (a) { return AX3.APA_KS.reduce(function (s, x) { return s + a.ks[x[0]]; }, 0); };
    o.kAvg = { pre: mean(pick(kc, 'pre')), post: mean(pick(kc, 'post')) };
    o.growth = n ? P.filter(function (p) { return p.post.rs - p.pre.rs >= 5; }).length / n : 0;
    o.down = n ? P.filter(function (p) { return p.post.rs - p.pre.rs <= -5; }).length / n : 0;
    o.aboveAi = n ? P.filter(function (p) { return p.post.av != null && p.post.av > 0; }).length / n : 0;
    o.settle = n ? P.filter(function (p) { return p.pre.lv >= 3 && p.post.lv >= 3; }).length / n : 0;
    /* 월 절감 시간: 설문 Q3(주당 줄어든 시간)이 1차보다 2차에 늘어난 만큼만 인정(음수는 0) × 월 환산 4.345주 */
    var sv = P.filter(function (p) { return p.pre.q3 != null && p.post.q3 != null; });
    o.saving = { n: sv.length, mean: sv.length ? mean(sv.map(function (p) { return Math.max(0, p.post.q3 - p.pre.q3) * 4.345; })) : 0 };
    return o;
  };
  /* people → {all, byCust:{고객사:집계}, people} */
  AX3.apaStats = function (people, minN) {
    var out = { all: AX3.apaAgg(people, minN), byCust: {}, people: people }, g = {};
    people.forEach(function (p) { var k = p.cust || ''; (g[k] = g[k] || []).push(p); });
    Object.keys(g).forEach(function (k) { out.byCust[k] = AX3.apaAgg(g[k], minN); });
    return out;
  };

  /* 가상 30명(고객사 4곳)의 AI 활용도 1차·2차 기록 — 내보내기와 같은 모양의 행으로 만듭니다(의미 없는 가상 값). */
  AX3.demoApaRows = function () {
    var r = mulberry32(20261217), H = ['응시번호', '고객사', '이름', 'ID', '시점', '직무', '상태', '시작', '제출', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', '채점기준버전', '채점자']
      .concat(AX3.APA_ITEMS.map(function (x) { return x[0]; }), AX3.APA_ITEMS.map(function (x) { return '기본값_' + x[0]; }), AX3.APA_KS.map(function (x) { return x[0]; }), ['결과점수', '기본값점수', '부가가치', '결과등급', '방식등급', '레벨']);
    var rows = [H], Q3 = Object.keys(AX3.APA_Q3);
    var PLAN = [{ c: '가상 기획·마케팅', n: 9, base: 1.85, gain: 0.8 }, { c: '가상 영업·고객응대', n: 7, base: 1.45, gain: 0.7 }, { c: '가상 경영지원·운영', n: 7, base: 1.55, gain: 0.55 }, { c: '가상 공공·행정', n: 7, base: 1.65, gain: 0.7 }];
    var LVN = ['', 'Lv.1 입문', 'Lv.2 기초활용', 'Lv.3 실무적용', 'Lv.4 고도화·선도'], cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    PLAN.forEach(function (p) {
      for (var i = 1; i <= p.n; i++) {
        var uid = 'demo-' + p.c + '-' + i, ability = p.base + (r() - 0.5) * 0.9, gain = p.gain + (r() - 0.5) * 0.6, q3a = Math.floor(r() * 2);
        ['pre', 'post'].forEach(function (ph, pi) {
          var a = ability + (pi ? gain : 0), it = AX3.APA_ITEMS.map(function () { return cl(Math.round(a + (r() - 0.5) * 1.2), 0, 3); }), bt = AX3.APA_ITEMS.map(function () { return cl(Math.round(1.2 + (r() - 0.5) * 1.2), 0, 3); });
          var sc = function (v) { var c = v.slice(0, 4).reduce(function (s, x) { return s + x; }, 0), d = v.slice(4).reduce(function (s, x) { return s + x; }, 0); return Math.round(((c / 12) * 70 + (d / 9) * 30) * 10) / 10; };
          var rs = sc(it), bs = sc(bt), av = Math.round((rs - bs) * 10) / 10;
          var ks = AX3.APA_KS.map(function () { return r() < cl(0.25 + a * 0.22, 0.05, 0.95) ? 1 : 0; }), kc = ks.reduce(function (s, x) { return s + x; }, 0), mg = kc >= 4 ? '상' : kc >= 3 ? '중' : '하';
          var lv = rs >= 80 && av >= 10 && mg !== '하' && it[2] === 3 ? 4 : rs >= 70 ? 3 : rs >= 40 ? 2 : 1;
          var q3 = Q3[cl(q3a + (pi ? 1 + Math.floor(r() * 2) : 0) + Math.floor(r() * 2), 0, 4)];
          rows.push(['demo-' + uid + '-' + ph, p.c, '가상 응시자 ' + uid.slice(5), uid, pi ? '2차' : '1차', '가상 직무', 'submitted', '', '', '', '', q3, '', '', '', 'demo', 'AI']
            .concat(it, bt, ks, [rs, bs, av, '', mg, LVN[lv]]));
        });
      }
    });
    return rows;
  };
})(typeof window !== 'undefined' ? window : globalThis);
