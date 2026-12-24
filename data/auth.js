/* 로그인·회원가입·결과 저장 연결 (서버 모드 / 로컬 데모 모드)
 *  - 서버 모드 : data/config.js 의 endpoint(구글 Apps Script)로 요청 → 구글 시트에 누적 저장
 *  - 로컬 데모 모드 : endpoint 가 비어 있을 때. 이 브라우저(localStorage)에만 저장. 테스트 용도.
 */
(function () {
  var SK = 'ax-session-v1';
  var cfg = window.AXCFG || {};
  var remote = !!(cfg.endpoint && /^https:\/\//.test(cfg.endpoint));

  /* ---- 공통 ---- */
  function readSession() { try { return JSON.parse(sessionStorage.getItem(SK) || 'null'); } catch (e) { return null; } }
  function writeSession(s) { try { sessionStorage.setItem(SK, JSON.stringify(s)); } catch (e) {} }
  function clearSession() { try { sessionStorage.removeItem(SK); } catch (e) {} }

  /* 고객사 링크(?c=코드): 가입할 때 소속 고객사로 기록됩니다. */
  var CK = 'ax-cust-v1';
  (function () { try { var c = new URLSearchParams(location.search).get('c'); if (c) sessionStorage.setItem(CK, String(c).trim().toLowerCase().slice(0, 20)); } catch (e) {} })();
  function custCode() { try { return sessionStorage.getItem(CK) || ''; } catch (e) { return ''; } }

  var NET = { ok: false, error: '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.' };

  async function call(payload) {
    try {
      var res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
      var data = await res.json();
      if (data && data.code === 'auth') clearSession();
      return data;
    } catch (e) { return NET; }
  }

  /* ---- 로컬 데모 모드용 ---- */
  function sha256(str) {
    var K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    (function () { var p = 2, n = 0; while (n < 64) { var ok = true; for (var d = 2; d * d <= p; d++) if (p % d === 0) { ok = false; break; } if (ok) { K[n++] = (Math.pow(p, 1 / 3) % 1) * 4294967296 | 0; } p++; } })();
    var bytes = unescape(encodeURIComponent(str)), l = bytes.length, w = [];
    for (var i = 0; i < l; i++) w[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    w[l >> 2] |= 0x80 << (24 - (l % 4) * 8); w[(((l + 8) >> 6) << 4) + 15] = l * 8;
    function ror(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var o = 0; o < w.length; o += 16) {
      var s = w.slice(o, o + 16), a = H.slice();
      for (var t = 0; t < 64; t++) {
        if (t >= 16) {
          var g0 = ror(s[t - 15], 7) ^ ror(s[t - 15], 18) ^ (s[t - 15] >>> 3), g1 = ror(s[t - 2], 17) ^ ror(s[t - 2], 19) ^ (s[t - 2] >>> 10);
          s[t] = (s[t - 16] + g0 + s[t - 7] + g1) | 0;
        }
        var S1 = ror(a[4], 6) ^ ror(a[4], 11) ^ ror(a[4], 25), ch = (a[4] & a[5]) ^ (~a[4] & a[6]);
        var t1 = (a[7] + S1 + ch + K[t] + s[t]) | 0;
        var S0 = ror(a[0], 2) ^ ror(a[0], 13) ^ ror(a[0], 22), mj = (a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]);
        var t2 = (S0 + mj) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (var j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function rnd() { return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
  function lget(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var LM = 'ax-local-members', LR = 'ax-local-results', LC = 'ax4-customers';
  var ALL = { basic: true, p2: true, asset: true, apa: true, apa1: true, apa2: true };
  /* 평가 일정(로컬 데모용): 서버(Code.gs p2Sched_)와 같은 계산 — 시작일부터 5일간 고정, 1차 시작일은 관리자 지정(비우면 배포일) */
  var LS_SCHED = 'ax4-p2sched', PRE_DEFAULT = '2026-12-17', WIN_DAYS = 5;
  function okDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + 'T00:00:00+09:00')); }
  function localSched() {
    var sv = {}; try { sv = JSON.parse(localStorage.getItem(LS_SCHED) || '{}') || {}; } catch (e) { sv = {}; }
    function one(v) { v = String(v || ''); if (!okDate(v)) return { date: '', start: 0, end: 0 }; var st = Date.parse(v + 'T00:00:00+09:00'); return { date: v, start: st, end: st + WIN_DAYS * 86400000 - 1 }; }
    return { days: WIN_DAYS, pre: one(sv.pre || PRE_DEFAULT), post1: one(sv.post1), basic: one(sv.basic), apa1: one(sv.apa1), apa2: one(sv.apa2) };
  }
  function lcust(code) { return lget(LC).filter(function (c) { return c.code === code; })[0] || null; }
  function pubUser(m) {
    var c = m.customer ? lcust(m.customer) : null;
    return { id: m.id, name: m.name, role: m.role, customer: m.customer || '', customerName: c ? c.name : '', steps: (m.role === 'admin' || !c) ? ALL : c.steps };
  }

  /* ---- 입력 검사(서버와 같은 규칙) ---- */
  function check(o) {
    var id = String(o.id || '').trim().toLowerCase(), pw = String(o.pw || ''), name = String(o.name || '').trim();
    var phone = String(o.phone || '').replace(/[^0-9]/g, ''), email = String(o.email || '').trim();
    if (!o.consent) return '개인정보 수집·이용에 동의해 주세요.';
    if (!/^[a-z0-9_]{4,20}$/.test(id)) return '아이디는 영문 소문자·숫자·밑줄 4~20자로 입력해 주세요.';
    if (pw.length < 8 || pw.length > 64 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return '비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력해 주세요.';
    if (o.pw2 !== undefined && o.pw2 !== pw) return '비밀번호 확인이 일치하지 않습니다.';
    if (name.length < 1 || name.length > 20) return '이름을 20자 이내로 입력해 주세요.';
    if (!/^01[016789][0-9]{7,8}$/.test(phone)) return '전화번호 형식을 확인해 주세요. (예: 010-0000-0000)';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 100) return '메일 주소 형식을 확인해 주세요.';
    return '';
  }
  function fmtPhone(p) { p = String(p).replace(/[^0-9]/g, ''); return p.length === 11 ? p.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1-$2-$3') : p.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1-$2-$3'); }
  function stamp() { var d = new Date(), z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()); }

  var RESULT_HEAD = ['저장일시', 'ID', '이름', '대상', '역할·직군', '종합점수', '레벨', '객관식점수', '서술형점수', '프롬프트 작성·구조화', '문제 정의·업무 분해', '도구·맥락 선택', '검증·책임', '도달 난이도', '문항1', '문항2', '문항3', '문항4', '문항5', '문항6', '문항7', '문항8', '문항9', '문항10'];
  var MEMBER_HEAD = ['가입일시', 'ID', '이름', '전화번호', '메일주소', '권한', '고객사'];

  var API = {
    mode: remote ? 'remote' : 'local',
    session: function () { return readSession(); },

    signup: async function (o) {
      var err = check(o);
      if (err) return { ok: false, error: err };
      var body = { id: String(o.id).trim().toLowerCase(), pw: o.pw, name: String(o.name).trim(), phone: String(o.phone).trim(), email: String(o.email).trim(), consent: true, customer: custCode() };
      if (remote) return call(Object.assign({ action: 'signup' }, body));
      var ms = lget(LM);
      if (body.customer) { var lc = lcust(body.customer); if (!lc || !lc.active) return { ok: false, error: '고객사 링크가 올바르지 않거나 이용이 중지되었습니다.' }; }
      if (ms.some(function (m) { return m.id === body.id; })) return { ok: false, error: '이미 사용 중인 아이디입니다.' };
      var salt = rnd();
      ms.push({ at: stamp(), id: body.id, salt: salt, h: sha256(salt + body.pw), name: body.name, phone: fmtPhone(body.phone), email: body.email, role: ms.length === 0 ? 'admin' : 'user', customer: body.customer || '' });
      lset(LM, ms);
      return { ok: true, first: ms.length === 1 };
    },

    login: async function (id, pw) {
      id = String(id || '').trim().toLowerCase();
      var r;
      if (remote) r = await call({ action: 'login', id: id, pw: pw });
      else {
        var m = lget(LM).filter(function (x) { return x.id === id; })[0];
        r = m && m.h === sha256(m.salt + String(pw || ''))
          ? m.role !== 'admin' && m.customer && !lcust(m.customer) ? { ok: false, error: '소속 고객사가 삭제되어 이용할 수 없습니다. 관리자에게 문의해 주세요.' } :(m.role !== 'admin' && m.customer && lcust(m.customer) && !lcust(m.customer).active ? { ok: false, error: '소속 고객사의 이용이 중지되었습니다. 관리자에게 문의해 주세요.' } : { ok: true, token: 'local-' + rnd(), user: pubUser(m) })
          : { ok: false, error: '아이디 또는 비밀번호가 올바르지 않습니다.' };
      }
      if (r && r.ok) writeSession({ token: r.token, user: r.user });
      return r;
    },

    logout: async function () {
      var s = readSession();
      clearSession();
      if (remote && s) { try { await call({ action: 'logout', token: s.token }); } catch (e) {} }
      return { ok: true };
    },

    saveResult: async function (result) {
      var s = readSession();
      if (!s) return { ok: false, code: 'auth', error: '로그인이 필요합니다.' };
      if (remote) return call({ action: 'saveResult', token: s.token, result: result });
      var a = result.areas || [], q = result.qids || [], an = result.answers || [];
      var row = [stamp(), s.user.id, s.user.name, result.aud === 'school' ? '학교' : '기업', result.sub || '', result.score, result.lv, result.mc, result.sa, a[0], a[1], a[2], a[3], result.reach];
      for (var i = 0; i < 10; i++) row.push((q[i] || '') + ' | ' + (an[i] == null ? '' : an[i]));
      var rs = lget(LR); rs.push(row); lset(LR, rs);
      return { ok: true };
    },

    adminStats: async function () {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminStats', token: s.token });
      return { ok: true, members: lget(LM).length, results: lget(LR).length };
    },

    customerCode: function () { return custCode(); },
    customerInfo: async function (code) {
      if (remote) return call({ action: 'customerInfo', code: code });
      var c = lcust(String(code || '').toLowerCase());
      return c && c.active ? { ok: true, name: c.name } : { ok: false, error: '고객사 링크가 올바르지 않거나 이용이 중지되었습니다.' };
    },
    /* 관리자 전용: 회원·권한·고객사 */
    adminMembers: async function () {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminMembers', token: s.token });
      return { ok: true, me: s.user.id, members: lget(LM).map(function (m) { return { at: m.at, id: m.id, name: m.name, customer: m.customer || '', role: m.role }; }) };
    },
    adminSetRole: async function (id, role) {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminSetRole', token: s.token, id: id, role: role });
      var ms = lget(LM), t = ms.filter(function (m) { return m.id === id; })[0];
      if (id === s.user.id) return { ok: false, error: '본인의 권한은 바꿀 수 없습니다.' };
      if (!t) return { ok: false, error: '해당 회원을 찾을 수 없습니다.' };
      if (t.role === 'admin' && role !== 'admin' && ms.filter(function (m) { return m.role === 'admin'; }).length <= 1) return { ok: false, error: '마지막 관리자는 해제할 수 없습니다.' };
      t.role = role === 'admin' ? 'admin' : 'user'; lset(LM, ms); return { ok: true };
    },
    adminCustomers: async function () {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminCustomers', token: s.token });
      return { ok: true, customers: lget(LC) };
    },
    adminSaveCustomer: async function (c) {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminSaveCustomer', token: s.token, code: c.code, name: c.name, steps: c.steps, active: c.active });
      var code = String(c.code || '').trim().toLowerCase(), name = String(c.name || '').trim(), st = c.steps || {};
      if (!/^[a-z0-9_-]{2,20}$/.test(code)) return { ok: false, error: '고객사 코드는 영문 소문자·숫자·-·_ 2~20자로 입력해 주세요.' };
      if (name.length < 1 || name.length > 30) return { ok: false, error: '고객사 이름을 30자 이내로 입력해 주세요.' };
      var steps = { basic: !!st.basic, p2: !!st.p2, asset: !!st.asset,
        apa1: !!(st.apa1 === undefined ? st.apa : st.apa1), apa2: !!(st.apa2 === undefined ? st.apa : st.apa2) };
      steps.apa = steps.apa1 || steps.apa2;
      if (!steps.basic && !steps.p2 && !steps.asset && !steps.apa) return { ok: false, error: '최소 한 단계는 선택해야 합니다.' };
      var l = lget(LC), ex = l.filter(function (x) { return x.code === code; })[0];
      var o = { code: code, name: name, steps: steps, active: c.active !== false, at: ex ? ex.at : stamp() };
      if (ex) l[l.indexOf(ex)] = o; else l.push(o);
      lset(LC, l); return { ok: true };
    },
    /* 업무 역량평가 일정(1차·2차 시작일): 서버 모드는 서버에, 로컬 데모는 이 브라우저에 저장 */
    adminP2Sched: async function () {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminP2Sched', token: s.token });
      return { ok: true, sched: localSched() };
    },
    adminSetP2Sched: async function (pre, post1, more) {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call(Object.assign({ action: 'adminSetP2Sched', token: s.token, pre: pre, post1: post1 }, more || {}));
      pre = String(pre || '').trim(); post1 = String(post1 || '').trim();
      if (pre && !okDate(pre)) return { ok: false, error: '1차 평가 시작일 형식이 올바르지 않습니다.' };
      if (post1 && !okDate(post1)) return { ok: false, error: '2차 평가 시작일 형식이 올바르지 않습니다.' };
      var saved = {}; try { saved = JSON.parse(localStorage.getItem(LS_SCHED) || '{}') || {}; } catch (e) {}
      var next = { pre: pre, post1: post1 };
      var names = { basic: '기본 진단', apa1: 'AI 활용도 1차', apa2: 'AI 활용도 2차' }, keys = Object.keys(names);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], v = String(more && more[k] !== undefined ? more[k] : (saved[k] || '')).trim();
        if (v && !okDate(v)) return { ok: false, error: names[k] + ' 시작일 형식이 올바르지 않습니다.' };
        next[k] = v;
      }
      try { localStorage.setItem(LS_SCHED, JSON.stringify(next)); } catch (e) {}
      return { ok: true, sched: localSched() };
    },
    adminDeleteCustomer: async function (code, force) {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminDeleteCustomer', token: s.token, code: code, force: !!force });
      code = String(code || '').trim().toLowerCase();
      var n = lget(LM).filter(function (m) { return (m.customer || '') === code; }).length;
      if (n > 0 && !force) return { ok: false, error: '소속 회원이 ' + n + '명 있습니다. 화면을 새로고침한 뒤 다시 삭제해 주세요.' };
      var l = lget(LC), k = l.filter(function (x) { return x.code !== code; });
      if (k.length === l.length) return { ok: false, error: '해당 고객사를 찾을 수 없습니다.' };
      lset(LC, k); return { ok: true };
    },
    /* 업무 역량평가·자산 기록의 서버 저장·조회(서버 모드에서만 동작) */
    remote: remote,
    localSched: localSched,
    /* 서버 채점(정답은 서버에만 있음) — 서버에 연결된 상태에서만 동작 */
    gradeBasic: async function (answers) { var s = readSession(); if (!remote || !s) return { ok: false, error: '서버에 연결되어 있지 않아 채점할 수 없습니다.' }; return call({ action: 'gradeBasic', token: s.token, answers: answers }); },
    p2Items: async function (domain, pick, phase, set) { var s = readSession(); if (!remote || !s) return { ok: false, error: '서버에 연결되어 있지 않아 문항을 불러올 수 없습니다.' }; return call({ action: 'p2Items', token: s.token, domain: domain, pick: pick, phase: phase || 'pre', set: set || '' }); },
    p2Grade: async function (domain, pick, txt, phase, set) { var s = readSession(); if (!remote || !s) return { ok: false, error: '서버에 연결되어 있지 않아 채점할 수 없습니다.' }; return call({ action: 'p2Grade', token: s.token, domain: domain, pick: pick, txt: txt, phase: phase || 'pre', set: set || '' }); },
    saveP2: async function (rec) { var s = readSession(); if (!remote || !s) return { ok: true, local: true }; return call({ action: 'saveP2', token: s.token, record: rec }); },
    saveAsset: async function (a) { var s = readSession(); if (!remote || !s) return { ok: true, local: true }; return call({ action: 'saveAsset', token: s.token, asset: a }); },
    /* AI 활용도 평가(STEP 4): 서버 모드는 Apps Script 로, 로컬 데모는 이 브라우저 안의 같은 로직으로 처리 */
    apa: async function (action, payload) {
      var s = readSession();
      if (!s) return { ok: false, code: 'auth', error: '로그인이 필요합니다.' };
      if (remote) return call(Object.assign({}, payload || {}, { action: action, token: s.token }));
      if (!window.AXAPA_LOCAL) return { ok: false, error: '로컬 데모용 코드를 찾을 수 없습니다.' };
      return AXAPA_LOCAL.handle(action, payload || {}, s.user);
    },
    pullData: async function () {
      var s = readSession(); if (!remote || !s) return { ok: true, local: true };
      return call({ action: s.user.role === 'admin' ? 'adminData' : 'myData', token: s.token });
    },

    adminExport: async function (kind) {
      var s = readSession();
      if (!s || s.user.role !== 'admin') return { ok: false, error: '관리자만 사용할 수 있습니다.' };
      if (remote) return call({ action: 'adminExport', token: s.token, kind: kind });
      if (kind === 'members') return { ok: true, rows: [MEMBER_HEAD].concat(lget(LM).map(function (m) { return [m.at, m.id, m.name, m.phone, m.email, m.role, m.customer || '']; })) };
      return { ok: true, rows: [RESULT_HEAD].concat(lget(LR)) };
    }
  };
  window.AXAuth = API;
})();

