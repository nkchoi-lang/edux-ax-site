/* EDUX 웹용 서버 연결 설정 (웹에 올리는 폴더 전용 — build_secure.js 가 덮어쓰지 않습니다)
 * endpoint : 구글 Apps Script 웹 앱 주소. 비밀번호·키는 적지 않습니다(주소만).
 * steps    : 고객사별 단계 제한은 관리자 화면의 고객사 설정이 우선합니다. */
window.AXCFG = {
  endpoint: 'https://script.google.com/macros/s/AKfycbz_9XHfsuIhSObntbgsjjp6kN8Gt-zr-9ZGb6dsiBUCHKZOZPImZw6XBVR1c7XylG2m/exec',
  steps: { basic: true, p2: true, asset: true, apa: true }
};
