/* 고객사별 제공 단계(STEP) 적용.
 *  - 일반 회원: 소속 고객사에 설정된 단계만 보입니다(로그인 응답의 user.steps).
 *  - 관리자: 항상 모든 단계를 봅니다(고객사 설정은 [회원·고객사 관리]에서 바꿉니다).
 *  - 고객사가 없는 회원: data/config.js 의 steps(기본값은 모두 사용)를 따릅니다. */
(function () {
  var STEPS = [
    { k: 'basic', name: 'AX 역량 기본 진단' },
    { k: 'p2', name: '업무 역량평가 (사전·사후)' },
        { k: 'apa', name: 'AI 활용도 평가' }
  ];
  function $(id) { return document.getElementById(id); }
  function norm(o) {
    var r = { basic: !o || o.basic !== false, p2: !o || o.p2 !== false, asset: false, apa: !o || o.apa !== false };   /* 실무 자산 제출은 제공 중단 */
    if (!r.basic && !r.p2 && !r.apa) return { basic: true, p2: true, asset: false, apa: true };
    return r;
  }
  function get() {
    var s = window.AXAuth && AXAuth.session && AXAuth.session();
    var u = s && s.user;
    if (u && u.role === 'admin') return { basic: true, p2: true, asset: false, apa: true };
    if (u && u.steps) return norm(u.steps);
    return norm((window.AXCFG || {}).steps);
  }
  function apply() {
    var s = get(), n = 0;
    STEPS.forEach(function (st) {
      var card = document.querySelector('[data-step="' + st.k + '"]');
      if (!card) return;
      card.hidden = !s[st.k];
      if (s[st.k]) { n++; var lab = card.querySelector('.step1'); if (lab) lab.textContent = lab.getAttribute('data-name').replace('#', n); }
    });
    var ac = document.querySelector('[data-step="asset"]'); if (ac) ac.hidden = true;
    var tabs = { dash: s.p2, roi: s.p2, report: s.p2, corp: s.p2, people: true, assets: false, apa: s.apa };
    Object.keys(tabs).forEach(function (t) {
      var b = document.querySelector('#adTabs [data-t="' + t + '"]'); if (b) b.hidden = !tabs[t];
    });
    var bd = $('bDlRes'); if (bd) bd.hidden = !s.basic;
    var sr = $('stRes'); if (sr && sr.parentNode) sr.parentNode.hidden = !s.basic;
  }
  window.EDUXSTEPS = {
    init: function () { apply(); },
    get: get, apply: apply,
    on: function (k) { return !!get()[k]; }
  };
})();
