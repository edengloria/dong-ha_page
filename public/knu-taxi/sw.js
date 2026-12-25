// Offline public directory for the app entry only. No caches or writes.
const routes="<h2>오프라인 합승 장소 425곳</h2><p>저장된 공개 장소 목록입니다. 실제 집결 위치는 현장 안내를 확인하세요.</p><details><summary>경북대 출입문 · 13곳</summary><p>경북대 북문 · 경북대 정문 · 경북대 서문 · 경북대 수의문 · 경북대 테크노문 · 경북대 쪽문 · 경북대 동문 · 경북대 농장문 · 경북대 수영장문 · 경북대 나리문 · 경북대 누리문 · 경북대 향토문 · 경북대 교수문</p></details><details><summary>경북대 교내 · 8곳</summary><p>경북대 본관 · 경북대 중앙도서관 · 경북대 대강당 · 경북대 대운동장 · 경북대 학생회관 · 경북대 일청담 · 경북대 글로벌플라자 · 경북대 복지관</p></details><details><summary>1호선 · 35곳</summary><p>설화명곡역 · 화원역 · 대곡역 · 진천역 · 월배역 · 상인역 · 월촌역 · 송현역 · 서부정류장역 · 대명역 · 안지랑역 · 현충로역 · 영대병원역 · 교대역 · 명덕역 · 반월당역 · 중앙로역 · 대구역 · 칠성시장역 · 신천역 · 동대구역 · 동구청역 · 아양교역 · 동촌역 · 해안역 · 방촌역 · 용계역 · 율하역 · 신기역 · 반야월역 · 각산역 · 안심역 · 대구한의대병원역 · 부호역 · 하양역</p></details><details><summary>2호선 · 29곳</summary><p>문양역 · 다사역 · 대실역 · 강창역 · 계명대역 · 성서산업단지역 · 이곡역 · 용산역 · 죽전역 · 감삼역 · 두류역 · 내당역 · 반고개역 · 청라언덕역 · 반월당역 · 경대병원역 · 대구은행역 · 범어역 · 수성구청역 · 만촌역 · 담티역 · 연호역 · 수성알파시티역 · 고산역 · 신매역 · 사월역 · 정평역 · 임당역 · 영남대역</p></details><details><summary>3호선 · 30곳</summary><p>칠곡경대병원역 · 학정역 · 팔거역 · 동천역 · 칠곡운암역 · 구암역 · 태전역 · 매천역 · 매천시장역 · 팔달역 · 공단역 · 만평역 · 팔달시장역 · 원대역 · 북구청역 · 달성공원역 · 서문시장역 · 청라언덕역 · 남산역 · 명덕역 · 건들바위역 · 대봉교역 · 수성시장역 · 수성구민운동장역 · 어린이세상역 · 황금역 · 수성못역 · 지산역 · 범물역 · 용지역</p></details><details><summary>대경선 · 8곳</summary><p>구미역 · 사곡역 · 북삼역 · 왜관역 · 서대구역 · 대구역 · 동대구역 · 경산역</p></details><details><summary>동네 · 54곳</summary><p>상인동 · 연경동 · 복현동 · 산격동 · 대현동 · 검단동 · 침산동 · 서변동 · 동변동 · 태전동 · 구암동 · 동천동 · 읍내동 · 관음동 · 학정동 · 동인동 · 삼덕동 · 남산동 · 대봉동 · 신암동 · 신천동 · 효목동 · 불로동 · 봉무동 · 방촌동 · 율하동 · 신서동 · 수성동 · 범어동 · 만촌동 · 황금동 · 지산동 · 범물동 · 두산동 · 상동 · 시지동 · 사월동 · 대명동 · 봉덕동 · 이천동 · 비산동 · 평리동 · 내당동 · 두류동 · 감삼동 · 죽전동 · 이곡동 · 성당동 · 월성동 · 진천동 · 대곡동 · 유천동 · 도원동 · 용산동</p></details><details><summary>공항·터미널 · 9곳</summary><p>대구국제공항 · 동대구터미널 · 서대구고속버스터미널 · 북부정류장 · 대구서부정류장 · 현풍시외버스터미널 · 군위버스터미널 · 경산시외버스터미널 · 하양시외버스터미널</p></details><details><summary>학교 주변·북구 · 28곳</summary><p>복현오거리 · 경대교 · 대현동 행정복지센터 · 산격시장 · 산격대교 · 산격네거리 · 유통단지 전자관 · 엑스코 · 엑스코 동관 · 검단네거리 · 침산네거리 · 침산공원 · 침산교 · 고성네거리 · 원대오거리 · 노원네거리 · 북대구IC · 무태교 · 연경지구 · 동서변네거리 · 칠곡네거리 · 칠곡시장 · 동천동 행정복지센터 · 관음공원 · 운암지수변공원 · 함지공원 · 금호지구 · 도남지구</p></details><details><summary>도심·상권·시장 · 32곳</summary><p>동성로 · 스파크랜드 · 중앙파출소 · 반월당 메트로센터 · 북성로 · 교동시장 · 교동 귀금속거리 · 대구 약령시 · 서문시장 · 칠성시장 · 방천시장 · 관문시장 · 팔달시장 · 매천시장 · 수성시장 · 서남신시장 · 평화시장 · 불로전통시장 · 목련시장 · 봉덕신시장 · 안지랑 곱창골목 · 앞산 카페거리 · 신세계백화점 대구점 · 더현대 대구 · 롯데백화점 대구점 · 롯데백화점 상인점 · 현대아울렛 대구점 · 롯데아울렛 이시아폴리스점 · 롯데아울렛 율하점 · 모다아울렛 대구점 · 수성못 · 들안길 먹거리타운</p></details><details><summary>대학·교육 · 26곳</summary><p>영진전문대 복현캠퍼스 · 영남대 경산캠퍼스 · 영남대 대명캠퍼스 · 계명대 성서캠퍼스 · 계명대 대명캠퍼스 · 대구교육대 · 대구가톨릭대 효성캠퍼스 · 대구가톨릭대 루가캠퍼스 · 대구대 경산캠퍼스 · 대구대 대명동캠퍼스 · 대구한의대 삼성캠퍼스 · 경일대 · 호산대 · 대경대 · 대구보건대 · 대구과학대 · 대구공업대 · 계명문화대 · 수성대 · 영남이공대 · 대구경북과학기술원 · 한국폴리텍대학 대구캠퍼스 · 대구학생문화센터 · 대구도서관 · 대구광역시교육청 · 국채보상운동기념도서관</p></details><details><summary>병원·의료원 · 14곳</summary><p>경북대학교병원 · 칠곡경북대학교병원 · 경북대학교치과병원 · 대구파티마병원 · 영남대학교병원 · 계명대 동산병원 · 계명대 대구동산병원 · 대구가톨릭대학교병원 · 대구의료원 · 대구보훈병원 · 대구한의대한방병원 · 곽병원 · 구병원 · 칠곡가톨릭병원</p></details><details><summary>관공서·공공기관 · 25곳</summary><p>대구시청 산격청사 · 대구시청 동인청사 · 정부대구지방합동청사 · 대구지방법원 · 대구지방법원 서부지원 · 대구지방검찰청 · 대구경찰청 · 대구중부경찰서 · 대구북부경찰서 · 대구우체국 · 중구청 · 동구청 · 서구청 · 남구청 · 북구청 · 수성구청 · 달서구청 · 달성군청 · 군위군청 · 경산시청 · 한국가스공사 본사 · 한국부동산원 본사 · 한국산업단지공단 본사 · 한국장학재단 본사 · 대구상공회의소</p></details><details><summary>문화·공연·스포츠 · 23곳</summary><p>대구삼성라이온즈파크 · 대구스타디움 · 대구체육관 · 대구iM뱅크PARK · 대구실내빙상장 · 두류수영장 · 대구시민운동장 · 대구콘서트하우스 · 대구오페라하우스 · 대구문화예술회관 · 수성아트피아 · 아양아트센터 · 봉산문화회관 · 대구미술관 · 대구간송미술관 · 국립대구박물관 · 국립대구과학관 · 대구근대역사관 · 대구예술발전소 · 대구어린이세상 · 대구섬유박물관 · 대구창조경제혁신센터 · 대구텍스타일콤플렉스</p></details><details><summary>공원·관광 · 41곳</summary><p>국채보상운동기념공원 · 2·28기념중앙공원 · 경상감영공원 · 달성공원 · 두류공원 · 이월드 · 83타워 · 앞산공원 · 앞산케이블카 · 앞산해넘이전망대 · 대구수목원 · 월광수변공원 · 대명유수지 · 강정보 디아크 · 대구삼성창조캠퍼스 · 동촌유원지 · 아양기찻길 · 수성패밀리파크 · 김광석 다시그리기길 · 계산성당 · 청라언덕 · 근대문화골목 · 불로동 고분군 · 봉무공원 · 팔공산 동화사 · 팔공산 갓바위 주차장 · 팔공산 케이블카 · 팔공산 파계사 · 대구시민안전테마파크 · 비슬산 자연휴양림 · 사문진나루터 · 마비정 벽화마을 · 화원유원지 · 송해공원 · 도동서원 · 하중도 · 수성랜드 · 강정고령보 · 사유원 · 군위 삼국유사테마파크 · 화본역</p></details><details><summary>주요 교차로·생활권 · 55곳</summary><p>공평네거리 · 계산오거리 · 수성교 · 대구은행네거리 · 범어네거리 · 만촌네거리 · 두산오거리 · 황금네거리 · 수성네거리 · 신매광장 · 경산시장 · 경산오거리 · 중산지 · 하양시장 · 큰고개오거리 · 파티마삼거리 · 신천네거리 · 신천교 · 안심뉴타운 · 이시아폴리스 · 신서혁신도시 · 율하광장 · 이곡장미공원 · 두류네거리 · 죽전네거리 · 성서네거리 · 광장코아 · 서대구산업단지 · 성서산업단지관리공단 · 유천네거리 · 상인네거리 · 월배시장 · 감삼네거리 · 성당못 · 용산네거리 · 계명네거리 · 안지랑네거리 · 영대병원네거리 · 명덕네거리 · 대봉교 · 대봉동 행정복지센터 · 달성네거리 · 평리네거리 · 신평리네거리 · 비산네거리 · 이마트 칠성점 · 대곡지구 · 다사읍 행정복지센터 · 세천지구 · 죽곡네거리 · 테크노폴리스 중앙공원 · 현풍백년도깨비시장 · 다사체육공원 · 대구국가산업단지 · 구지면 행정복지센터</p></details>"
const scope=new URL(self.registration.scope)
const fallback=`<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>오프라인 안내 · 경북대 동행</title>
<style>
*{box-sizing:border-box}body{background:#faf8f2;color:#191714;max-width:720px;margin:auto;padding:24px 20px;font:16px/1.65 system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere}header{border-top:3px solid #191714;color:#b8070f;font-weight:800;padding:10px 0}h1{letter-spacing:-.05em;font-size:28px;line-height:1.3;margin:18px 0}h2{font-size:20px;margin-top:32px;border-bottom:2px solid}a{display:block;text-align:center;background:#c50d0d;color:#fff;padding:13px;font-weight:700;text-decoration:none;border:2px solid #1a1817}details{border-bottom:1px solid #aaa59b;padding:8px 0}summary{padding:7px 0;font-weight:bold;cursor:pointer}p{margin:10px 0 18px}a:focus,summary:focus{outline:3px solid #7c5008;outline-offset:2px}
</style></head>
<body><main><header>경북대학교 학생총회　2026. 12. 28</header>
<h1>인터넷 연결을 확인해 주세요</h1>
<p>지금은 신청과 실시간 조회를 할 수 없습니다. 이미 신청하거나 송금했다면 연결 후 <b>내 활동</b>부터 확인하세요. 같은 신청이나 송금을 반복하지 마세요.</p>
<a href="?lite=1">데이터 절약 모드로 다시 연결</a>
${routes}
</main></body></html>`

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    if(self.registration.navigationPreload)await self.registration.navigationPreload.enable().catch(()=>{})
    // A new registration takes over on the next navigation, never mid-form.
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||request.mode!=='navigate')return
  const target=new URL(request.url)
  if(target.origin!==scope.origin||(target.pathname!==scope.pathname&&target.pathname!==scope.pathname+'index.html'))return
  event.respondWith((async()=>{
    try{
      const result=await event.preloadResponse||await fetch(request)
      if(![502,503,504].includes(result.status))return result
    }catch{}
    return new Response(fallback,{status:503,headers:{
      'Content-Type':'text/html;charset=utf-8',
      'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'Referrer-Policy':'no-referrer',
      'Cache-Control':'no-store',
    }})
  })())
})
