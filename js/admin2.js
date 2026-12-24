/* 관리자 화면: 회원·관리자 지정, 고객사(제공 단계·접속 링크) 관리 */
(function () {
  var E = null, CU = [], MB = [], ME = '', msg = '', SC = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return E.esc(s == null ? '' : s); }
  var SN = { basic: '기본 진단', p2: 'AI 리터러시 평가', apa1: 'AI 활용도 평가 1차', apa2: 'AI 활용도 평가 2차' };   /* 실무 자산 제출은 제공 중단(숨김) */
  function has(s, k) { if (!s) return false; return !!(s[k] === undefined && (k === 'apa1' || k === 'apa2') ? s.apa : s[k]); }
  function stepsText(s) { return Object.keys(SN).filter(function (k) { return has(s, k); }).map(function (k) { return SN[k]; }).join(' · '); }
  function link(code) { var u = location.href.split('#')[0].split('?')[0]; return u + '?c=' + encodeURIComponent(code); }
  function rng(w, n) {   /* '2026-12-17' → '2026-12-17 ~ 2026-12-21 (5일간)' */
    if (!w || !w.date) return '미지정';
    var a = w.date.split('-'), t = new Date(Date.UTC(+a[0], +a[1] - 1, +a[2] + (n || 5) - 1)), z = function (x) { return (x < 10 ? '0' : '') + x; };
    return w.date + ' ~ ' + t.getUTCFullYear() + '-' + z(t.getUTCMonth() + 1) + '-' + z(t.getUTCDate()) + ' (' + (n || 5) + '일간)';
  }
  function custName(code) { var c = CU.filter(function (x) { return x.code === code; })[0]; return code ? (c ? c.name : code) : '(없음)'; }

  async function load() {
    var a = await AXAuth.adminCustomers(), b = await AXAuth.adminMembers(), c = await AXAuth.adminP2Sched();
    if (c && c.ok) SC = c.sched;
    if (a && a.ok) CU = a.customers || [];
    if (b && b.ok) { MB = b.members || []; ME = b.me || ''; }
    return { cust: a, mem: b };
  }

  function askDel(text) {
    return new Promise(function (res) {
      var m = document.createElement('div'); m.className = 'xmodal';
      m.innerHTML = '<div class="xm" role="dialog" aria-modal="true"><p style="margin:0 0 16px">' + esc(text) + '</p><div class="actions"><button class="btn sm" data-r="1">삭제</button><button class="btn sm ghost" data-r="0">취소</button></div></div>';
      m.addEventListener('click', function (e) { var x = e.target.closest('[data-r]'); if (!x) return; m.remove(); res(x.getAttribute('data-r') === '1'); });
      document.body.appendChild(m); m.querySelector('.btn.ghost').focus();
    });
  }

  function render(editCode) {
    var el = $('adMgmt'); if (!el) return;
    var ed = CU.filter(function (c) { return c.code === editCode; })[0] || { code: '', name: '', steps: { basic: true, p2: true, asset: false, apa: true, apa1: true, apa2: true }, active: true };
    var sc = SC || { days: 5, pre: { date: '' }, post1: { date: '' } };
    var n = sc.days || 5;
    function field(id, key, label, hint) {
      var w = sc[key] || { date: '' };
      return '<label for="' + id + '">' + label + ' <small>' + hint + '</small><input id="' + id + '" type="date" value="' + esc(w.date || '') + '">' +
        '<small>평가 기간: ' + esc(rng(w, n)) + '</small></label>';
    }
    var h = (msg ? '<div class="okmsg" style="margin:0 0 14px">' + esc(msg) + '</div>' : '') + '<h2 style="font-size:20px">평가 일정</h2>' +
      '<p class="note">응시 기간은 <b>시작일부터 ' + n + '일간 고정</b>입니다. 기간이 시작되기 전과 끝난 뒤에는 새로 응시를 시작할 수 없습니다(이미 풀고 있던 응시는 제출 가능, 저장된 결과 보기는 계속 가능, 관리자 계정은 제한 없음).</p>' +
      '<div class="box"><div class="row">' +
      field('scBasic', 'basic', '기본 진단 시작일', '비우면 기간 제한 없음') +
      field('scPre', 'pre', 'AI 리터러시 평가 시작일', '비우면 배포일(2026-12-17)') + '</div><div class="row">' +
      field('scApa1', 'apa1', 'AI 활용도 1차 시작일', '비우면 기간 제한 없음') +
      field('scApa2', 'apa2', 'AI 활용도 2차 시작일', '비우면 2차 응시 불가') +
      '<input id="scPost" type="hidden" value=""></div>' +
      '<div class="err" id="scErr" hidden></div>' +
      '<div class="actions"><button class="btn sm" type="button" id="scSave">일정 저장</button></div></div>' +
      '<h2 style="font-size:20px;margin-top:32px">고객사 관리</h2>' +
      '<p class="note">고객사마다 제공할 단계를 정하고, 접속 링크를 만들어 전달합니다. 링크로 가입한 회원은 해당 고객사 소속이 되어 설정한 단계만 보게 됩니다. 관리자는 항상 모든 단계를 봅니다.</p>' +
      '<div class="xt"><table class="xtbl"><thead><tr><th>코드</th><th>이름</th><th>제공 단계</th><th>상태</th><th>접속 링크</th><th></th></tr></thead><tbody>' +
      (CU.length ? CU.map(function (c) {
        return '<tr><td>' + esc(c.code) + '</td><td>' + esc(c.name) + '</td><td>' + esc(stepsText(c.steps)) + '</td><td>' + (c.active ? '사용' : '<b>중지</b>') + '</td>' +
          '<td><button class="btn sm ghost" type="button" data-cp="' + esc(c.code) + '">링크 복사</button></td>' +
          '<td><button class="btn sm ghost" type="button" data-ed="' + esc(c.code) + '">수정</button> <button class="btn sm ghost" type="button" data-del="' + esc(c.code) + '">삭제</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">등록된 고객사가 없습니다. 아래에서 추가하세요.</td></tr>') + '</tbody></table></div>' +
      '<form class="form" id="cuForm" autocomplete="off" onsubmit="return false" style="margin-top:14px"><div class="box"><div class="lab">' + (editCode ? '고객사 수정' : '고객사 추가') + '</div>' +
      '<div class="row"><label for="cuCode">코드 <small>영문 소문자·숫자·-·_ 2~20자, 링크에 사용</small><input id="cuCode" maxlength="20" value="' + esc(ed.code) + '"' + (editCode ? ' readonly' : '') + '></label>' +
      '<label for="cuName">이름<input id="cuName" maxlength="30" value="' + esc(ed.name) + '"></label></div>' +
      '<div style="display:grid;gap:6px;margin:8px 0">' + Object.keys(SN).map(function (k, i) {
        return '<label class="chk" for="cu_' + k + '"><input id="cu_' + k + '" type="checkbox"' + (has(ed.steps, k) ? ' checked' : '') + '>' + SN[k] + '</label>';
      }).join('') + '<p class="note" style="margin:0">AI 활용도 평가 2차는 1차를 제출한 회원만 응시할 수 있고, 응시 날짜는 위 [평가 일정]을 따릅니다.</p><label class="chk" for="cuOn"><input id="cuOn" type="checkbox"' + (ed.active ? ' checked' : '') + '>이용 중 (해제하면 이 고객사 회원은 로그인·가입할 수 없습니다)</label></div>' +
      '<div class="err" id="cuErr" hidden></div>' +
      '<div class="actions"><button class="btn sm" type="button" id="cuSave">' + (editCode ? '수정 저장' : '고객사 추가') + '</button>' + (editCode ? '<button class="btn sm ghost" type="button" id="cuCancel">취소</button>' : '') + '</div></div></form>' +

      '<h2 style="font-size:20px;margin-top:32px">회원·관리자</h2>' +
      '<p class="note">관리자로 지정하면 이 화면의 모든 기능(회원·고객사 관리, 전체 데이터 조회)을 사용할 수 있습니다. 본인의 권한은 바꿀 수 없고, 마지막 관리자는 해제할 수 없습니다.</p>' +
      '<div class="xt"><table class="xtbl"><thead><tr><th>ID</th><th>이름</th><th>고객사</th><th>권한</th><th></th></tr></thead><tbody>' +
      (MB.length ? MB.map(function (m) {
        var self = m.id === ME;
        return '<tr><td>' + esc(m.id) + (self ? ' (나)' : '') + '</td><td>' + esc(m.name) + '</td><td>' + esc(custName(m.customer)) + '</td><td>' + (m.role === 'admin' ? '<b>관리자</b>' : '일반') + '</td><td>' +
          (self ? '' : '<button class="btn sm ghost" type="button" data-role="' + esc(m.id) + '" data-to="' + (m.role === 'admin' ? 'user' : 'admin') + '">' + (m.role === 'admin' ? '관리자 해제' : '관리자로 지정') + '</button>') + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="muted">회원이 없습니다.</td></tr>') + '</tbody></table></div>';
    el.innerHTML = h; msg = '';

    el.onclick = async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-ed')) { render(b.getAttribute('data-ed')); return; }
      if (b.hasAttribute('data-del')) {
        var dc = b.getAttribute('data-del'), cn = custName(dc), mc = MB.filter(function (m) { return m.customer === dc; }).length;
        var ask = '고객사 "' + cn + '"(' + dc + ')을(를) 삭제할까요? ' + (mc > 0
          ? '소속 회원 ' + mc + '명은 로그인할 수 없게 됩니다. 회원 계정과 진단·평가 기록은 지워지지 않으며, 같은 코드로 고객사를 다시 만들면 다시 이용할 수 있습니다.'
          : '이 코드의 접속 링크는 더 이상 쓸 수 없습니다.');
        if (!(await askDel(ask))) return;
        b.disabled = true;
        var rd = await AXAuth.adminDeleteCustomer(dc, mc > 0);
        if (!(rd && rd.ok)) { b.disabled = false; E.toast((rd && rd.error) || '삭제하지 못했습니다.'); return; }
        await load(); msg = '고객사 "' + cn + '"을(를) 삭제했습니다.'; render(); return;
      }
      if (b.hasAttribute('data-cp')) {
        var u = link(b.getAttribute('data-cp'));
        try { await navigator.clipboard.writeText(u); E.toast('링크를 복사했습니다'); } catch (x) { window.prompt('아래 링크를 복사하세요', u); }
        return;
      }
      if (b.id === 'cuCancel') { render(); return; }
      if (b.id === 'scSave') {
        var se = $('scErr'); se.hidden = true; b.disabled = true;
        var rs = await AXAuth.adminSetP2Sched($('scPre').value, $('scPost').value, { basic: $('scBasic').value, apa1: $('scApa1').value, apa2: $('scApa2').value });
        b.disabled = false;
        if (!(rs && rs.ok)) { se.textContent = (rs && rs.error) || '저장하지 못했습니다.'; se.hidden = false; return; }
        SC = rs.sched; if (window.EDUXP2 && EDUXP2.setSched) EDUXP2.setSched(rs.sched);
        msg = SC.apa1 ? '평가 일정을 저장했습니다.' : '서버가 이전 버전이라 리터러시 일정만 저장됐습니다. Apps Script를 새 버전으로 배포해 주세요.'; render(); return;
      }
      if (b.id === 'cuSave') {
        var er = $('cuErr'); er.hidden = true;
        b.disabled = true;
        var r = await AXAuth.adminSaveCustomer({ code: $('cuCode').value, name: $('cuName').value, active: $('cuOn').checked,
          steps: { basic: $('cu_basic').checked, p2: $('cu_p2').checked, asset: false, apa1: $('cu_apa1').checked, apa2: $('cu_apa2').checked, apa: $('cu_apa1').checked || $('cu_apa2').checked } });
        b.disabled = false;
        if (!(r && r.ok)) { er.textContent = (r && r.error) || '저장하지 못했습니다.'; er.hidden = false; return; }
        await load(); msg = '고객사 설정을 저장했습니다. 접속 링크: ' + link($('cuCode') ? String($('cuCode').value).trim().toLowerCase() : ''); render(); return;
      }
      if (b.hasAttribute('data-role')) {
        var to = b.getAttribute('data-to'), id = b.getAttribute('data-role');
        b.disabled = true;
        var r2 = await AXAuth.adminSetRole(id, to);
        if (!(r2 && r2.ok)) { b.disabled = false; E.toast((r2 && r2.error) || '변경하지 못했습니다.'); return; }
        await load(); msg = id + ' 회원을 ' + (to === 'admin' ? '관리자로 지정' : '일반 회원으로 변경') + '했습니다.'; render();
      }
    };
  }

  window.EDUXADM = {
    init: function (edux) { E = edux; },
    open: async function () {
      var el = $('adMgmt'); if (!el) return;
      el.innerHTML = '<div class="aistat"><span class="spin"></span>불러오는 중입니다.</div>';
      var r = await load();
      if (r.mem && !r.mem.ok) { el.innerHTML = '<div class="err">' + esc(r.mem.error || '불러오지 못했습니다.') + '</div>'; return; }
      render();
    },
    customers: function () { return CU.slice(); },
    members: function () { return MB.slice(); },
    load: load
  };
})();
