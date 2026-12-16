/* 선택형(S) 문항의 응답 형식 도우미 — 정답이 없는 공개 코드(웹·서버 공용).
   응답은 문항별로 JSON 문자열로 저장합니다: {블록ID: 값}
   블록 종류(kind): rank(순서 배열) / radio(하나 고르기) / multi(여러 개 고르기) / classify(항목별 분류+선택적 한 줄) / text(짧은 서술) */
var AX2 = window.AX2 = window.AX2 || {};

AX2.parseS = function (t) {
  try { var o = JSON.parse(String(t || '')); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; }
};

/* 모든 블록이 채워졌는지 */
AX2.sReady = function (form, text) {
  var a = AX2.parseS(text);
  return (form || []).every(function (b) {
    var v = a[b.id];
    if (b.kind === 'rank') return Array.isArray(v) && v.length === b.opts.length;
    if (b.kind === 'radio') return typeof v === 'string' && v !== '';
    if (b.kind === 'multi') { var n = Array.isArray(v) ? v.length : 0; return n >= (b.min == null ? 1 : b.min) && n <= (b.max || b.opts.length); }
    if (b.kind === 'classify') {
      var t = a[b.id + '_t'] || {};
      return b.rows.every(function (r) {
        var c = v && v[r.k]; if (!c) return false;
        if (b.textFor && b.textFor.indexOf(c) >= 0) return String(t[r.k] || '').trim().length >= (b.textMin || 2);
        return true;
      });
    }
    if (b.kind === 'text') return String(v || '').trim().length >= (b.min || 5);
    return true;
  });
};

/* 결과 화면에 보여 줄 '내가 한 답' 요약 */
AX2.sMine = function (form, a) {
  a = a || {};
  var nm = function (list, k) { var o = (list || []).filter(function (x) { return x.k === k; })[0]; return o ? o.t : String(k); };
  return (form || []).map(function (b) {
    var v = a[b.id], s = '';
    if (b.kind === 'rank') s = Array.isArray(v) ? v.map(function (k, i) { return (i + 1) + ') ' + nm(b.opts, k); }).join('  ') : '(미응답)';
    else if (b.kind === 'radio') s = v ? nm(b.opts, v) : '(미응답)';
    else if (b.kind === 'multi') s = Array.isArray(v) && v.length ? v.map(function (k) { return nm(b.opts, k); }).join(' / ') : '(선택 없음)';
    else if (b.kind === 'classify') {
      var t = a[b.id + '_t'] || {};
      s = b.rows.map(function (r) { var c = v && v[r.k]; return r.k + ' → ' + (c ? nm(b.choices, c) : '(미응답)') + (c && t[r.k] ? ' [' + t[r.k] + ']' : ''); }).join('\n');
    } else s = String(v || '(미작성)');
    return '▪ ' + (b.short || b.label) + '\n' + s;
  }).join('\n\n');
};
