/* 웹용(정답 없음): 난이도·역량 축·패턴 이름만 둡니다. 채점은 서버가 합니다. */
(function (g) {
  const AX = g.AX = g.AX || {};
  AX.banks = AX.banks || {};
  AX.stripped = true;
  AX.TIERS = [{"tier":1,"name":"입문","desc":"상황 속 분명한 위험·실수를 알아본다."},{"tier":2,"name":"기초","desc":"기본 원칙에 맞는 선택을 한다."},{"tier":3,"name":"중급","desc":"그럴듯한 선택지 중 가장 적절한 대응을 고른다."},{"tier":4,"name":"응용","desc":"여러 조건과 예외를 함께 따져 판단한다."},{"tier":5,"name":"고급","desc":"미묘한 오류·상충하는 조건 속에서 판단한다."}];
  AX.CELL_TYPES = ["mc","mc","mc","sa","mc","mc","sa","mc","mc","sa"];
  AX.AXES = ["프롬프트 작성·구조화","문제 정의·업무 분해·맡김 판단","업무 맥락·도구/기능 선택","출력 검증·환각 판별·책임 있는 수정"];
  AX.PATS = {"overtrust":"AI 결과를 근거 확인 없이 그대로 쓰는 선택","confidential":"개인정보·내부 자료를 그대로 AI에 입력하는 선택","overdelegate":"사람이 판단·책임져야 할 일을 AI에 통째로 맡기는 선택","underuse":"AI가 도울 수 있는 반복·정리 작업을 굳이 직접 처리하는 선택","tool":"업무 성격에 맞지 않는 도구·기능을 고르는 선택","vague":"맥락·조건 없이 막연하게 요청하는 선택"};
})(typeof window !== 'undefined' ? window : globalThis);
