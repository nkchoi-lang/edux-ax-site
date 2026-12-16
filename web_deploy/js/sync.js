/* 서버 동기화 — 서버 모드(구글 Apps Script)에서 업무 역량평가·자산 기록을 서버에 저장·불러옵니다.
 *  - 저장: 제출할 때 서버(구글 시트)로 보냅니다. 실패하면 이 브라우저에 임시 보관했다가 다음 접속 때 다시 보냅니다.
 *  - 불러오기: 접속할 때 일반 회원은 내 기록, 관리자는 전체 기록을 받아 화면용으로 보관합니다.
 *  - 로컬 데모 모드(서버 주소가 비어 있음)에서는 아무 것도 하지 않습니다.
 */
(function () {
  var KP = 'ax4-sync-pending', K_AS = 'ax4-assets';
  var E = null;
  function remote() { return !!(window.AXAuth && AXAuth.remote && AXAuth.session()); }
  function pend() { try { return JSON.parse(localStorage.getItem(KP) || '[]'); } catch (e) { return []; } }
  function setPend(l) { try { localStorage.setItem(KP, JSON.stringify(l)); } catch (e) {} }
  async function send(it) { try { return it.t === 'p2' ? await AXAuth.saveP2(it.d) : await AXAuth.saveAsset(it.d); } catch (e) { return { ok: false }; } }

  async function flush() {
    if (!remote()) return 0;
    var l = pend(), keep = [];
    for (var i = 0; i < l.length; i++) { var r = await send(l[i]); if (!(r && r.ok)) { if (r && r.code === 'auth') { keep = keep.concat(l.slice(i)); break; } keep.push(l[i]); } }
    setPend(keep);
    return keep.length;
  }
  async function push(t, d) {
    if (!remote()) return;
    var l = pend(); l.push({ t: t, d: d }); setPend(l);
    var left = await flush();
    if (left && E) E.toast('서버 저장에 실패해 이 브라우저에 임시 보관했습니다. 다음 접속 때 다시 보냅니다.');
  }
  async function pull() {
    if (!remote()) return { ok: true, local: true };
    await flush();
    var r = await AXAuth.pullData();
    if (r && r.ok && r.p2) {
      var p2 = r.p2, as = r.assets || [];
      pend().forEach(function (it) {   /* 아직 못 보낸 기록은 화면에 유지 */
        if (it.t === 'p2') { p2 = p2.filter(function (x) { return !((x.uid === it.d.uid) && x.phase === it.d.phase); }); p2.push(it.d); }
        else { as = as.filter(function (x) { return x.id !== it.d.id; }); as.push(it.d); }
      });
      if (window.EDUXP2 && EDUXP2.setRecords) EDUXP2.setRecords(p2);
      if (r.p2GapDays != null && window.EDUXP2 && EDUXP2.setGap) EDUXP2.setGap(r.p2GapDays);
      try { localStorage.setItem(K_AS, JSON.stringify(as)); } catch (e) {}
    }
    return r;
  }
  /* 공용 PC 보호: 로그아웃할 때 화면용으로 받아 둔 기록을 지웁니다(서버 모드). */
  function clear() {
    if (!(window.AXAuth && AXAuth.remote)) return;
    ['ax4-p2-records', K_AS, 'ax4-asset-excluded'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  }
  window.EDUXSYNC = {
    init: function (edux) { E = edux; },
    push: push, pull: pull, flush: flush, clear: clear,
    pushP2: function (rec) { return push('p2', rec); },
    pushAsset: function (a) { return push('asset', a); }
  };
})();
