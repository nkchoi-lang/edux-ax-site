/* 웹용(정답 없음): 문항 목록·도메인 이름만 둡니다. 문항 내용과 채점은 서버가 합니다. */
var AX2 = window.AX2 = window.AX2 || {};
AX2.secure = true;
AX2.ITEMS = [{"id":"W1","type":"S","tier":2,"areas":["A"],"sub":"R11"},{"id":"W2","type":"S","tier":2,"areas":["B"],"sub":"R12"},{"id":"W3","type":"S","tier":3,"areas":["C"],"sub":"R13"},{"id":"W4","type":"S","tier":3,"areas":["B"],"sub":"R3"},{"id":"W5","type":"S","tier":3,"areas":["C"],"sub":"R14"},{"id":"W6","type":"S","tier":4,"areas":["C","A"],"sub":"R10"}];
AX2.LEGACY_ITEMS = [{"id":"T1","type":"T","tier":1,"areas":["B"],"sub":"B-1"},{"id":"T2","type":"T","tier":2,"areas":["A"],"sub":"A-1"},{"id":"P1","type":"P","tier":2,"areas":["B"],"sub":"B-1"},{"id":"T3","type":"T","tier":3,"areas":["A"],"sub":"A-2"},{"id":"P2","type":"P","tier":3,"areas":["B","A"],"sub":"B-1"},{"id":"P3","type":"P","tier":4,"areas":["B"],"sub":"B-2"},{"id":"Z1","type":"Z","tier":4,"areas":["C","B"],"sub":"C-1"},{"id":"Z2","type":"Z","tier":5,"areas":["C","B"],"sub":"C-2"}];
AX2.D_ITEMS = [{"id":"D1","type":"S","tier":2,"areas":["A"],"sub":"R1"},{"id":"D2","type":"S","tier":3,"areas":["B"],"sub":"R2"},{"id":"D3","type":"S","tier":3,"areas":["B","A"],"sub":"R3"},{"id":"D4","type":"S","tier":3,"areas":["A"],"sub":"R4"},{"id":"D5","type":"S","tier":2,"areas":["B"],"sub":"R5"},{"id":"D6","type":"S","tier":4,"areas":["C","B"],"sub":"R6"},{"id":"D7","type":"S","tier":3,"areas":["A"],"sub":"R7"},{"id":"D8","type":"S","tier":5,"areas":["A","B"],"sub":"R4"}];
AX2.RISK_ID = "W4";
AX2.TYPES = {"T":"짧은 서술","P":"프롬프트 작성","Z":"자동화 설계","S":"선택·판단형"};
AX2.DOMAINS = {"plan":{"name":"기획·마케팅","z":{"cands":["주간 캠페인 성과 리포트 작성","고객 설문 응답 분류·요약","SNS 게시물 초안 일괄 작성","경쟁사 동향 정리","회의록 → 실행 과제 정리"]}},"sales":{"name":"영업·고객응대","z":{"cands":["상담 후 후속 메일 초안","주간 영업 보고 취합","견적 문의 응대 템플릿","고객사 사전 조사 요약","상담 기록 정리"]}},"admin":{"name":"경영지원·운영","z":{"cands":["월간 경비 집행 보고","회의록 정리·공유","계약·비품 갱신 일정 정리","사내 공지 초안","증빙 서류 점검 체크리스트"]}},"pub":{"name":"공공·행정","z":{"cands":["민원 답변 초안","월간 민원 통계 보고","보도자료·안내문 초안","회의 결과 정리","법령·지침 개정 사항 요약"]}}};
AX2.taskName = function (domain, pick) {
  var d = AX2.DOMAINS[domain];
  if (pick && pick.key === 'custom') return (pick.custom || '').trim() || '(직접 입력한 업무)';
  var i = pick && pick.key !== '' && pick.key != null ? +pick.key : -1;
  return i >= 0 && d.z.cands[i] ? d.z.cands[i] : '';
};
