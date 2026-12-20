// 날짜·음력: 2027 자격증 시험일 역산 공부 계획표. 일정 자료와 계산 docs/assets/exam-planner.js, 화면 exam-planner-ui.js.
import { ARROW } from "../layout.mjs";
import { pickCard, hasLinks, COUPANG_DISCLOSURE } from "../affiliate.mjs";
import { card, P, UL, a, numField, dateField, selField, table } from "./kit.mjs";
// 쿠팡 파트너스 검색 결과 링크(만든 날 2026-12-02, 각 검색어로 이동 확인). 특정 교재를 추천하지 않는다.
const S = (url, name) => ({ url: `https://link.coupang.com/a/${url}`, name });
export const BOOKS = [{ label: "교재", items: [S("i8yPErRM6K", "기사 필기 교재 검색 결과"), S("i8yPYtMTAa", "한국사능력검정 심화 교재 검색 결과")] }, { label: "공부 도구", items: [S("i8yQido0GW", "독서대 검색 결과"), S("i8yQB2Mjgy", "공부 타이머 검색 결과")] }];
const HAS = hasLinks(BOOKS);
const CHECKED = "2026-12-02";
const GROUPS = [["기사·산업기사·서비스", [["g1w", "1회 필기"], ["g1p", "1회 실기"], ["g2w", "2회 필기"], ["g2p", "2회 실기"], ["g3w", "3회 필기"], ["g3p", "3회 실기"]]], ["기능사", [["f1w", "1회 필기"], ["f1p", "1회 실기"], ["f2w", "2회 필기"], ["f2p", "2회 실기"], ["f3w", "3회 필기"], ["f3p", "3회 실기"], ["f4w", "4회 필기"], ["f4p", "4회 실기"]]], ["기능장", [["m81w", "81회 필기"], ["m81p", "81회 실기"], ["m82w", "82회 필기"], ["m82p", "82회 실기"]]], ["기술사", [["t141", "141회 필기"], ["t142", "142회 필기"], ["t143", "143회 필기"]]], ["한국사능력검정", [["k82", "82회 (심화)"], ["k83", "83회 (기본·심화)"], ["k84", "84회 (기본·심화)"], ["k85", "85회 (심화)"], ["k86", "86회 (심화)"]]]];
export const EXAM_IDS = GROUPS.flatMap(([, l]) => l.map((x) => x[0]));
const FORM = `<form id="ep" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>시험</legend>
    <div class="field"><label for="ep-exam">2027년 시험</label><select id="ep-exam">${GROUPS.map(([g, l]) => `<optgroup label="${g}">${l.map(([id, n]) => `<option value="${id}">${g} ${n}</option>`).join("")}</optgroup>`).join("")}<option value="">다른 시험 (날짜 직접 넣기)</option></select><p class="help" id="ep-info" role="status"></p></div>
    <div class="field" id="ep-name-box" hidden><label for="ep-name">시험 이름</label><input id="ep-name" type="text" maxlength="30" autocomplete="off"></div>
    <div class="form-row cols-2">${dateField("ep-start", "공부 시작일", "")}${dateField("ep-date", "시험일", "")}</div>
  </fieldset>
  <fieldset class="tx-group"><legend>공부 시간</legend>
    <div class="form-row cols-2">${numField("ep-total", "필요한 전체 시간", "시간", "120", "강의 시간 + 문제 풀이 시간")}${numField("ep-review", "마지막 복습", "일", "7")}${numField("ep-wd", "평일 하루", "시간", "2")}${numField("ep-we", "주말 하루", "시간", "4")}</div>
    <div class="field"><span class="lbl">쉬는 요일</span><div class="ck-row">${["일", "월", "화", "수", "목", "금", "토"].map((d, i) => `<label class="ck"><input type="checkbox" data-off="${i}"> ${d}</label>`).join("")}</div></div>
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계획 세우기${ARROW}</button></div>
</form>`;
const T1 = table(["회차", "필기 접수", "필기 시험", "실기 접수", "실기 시험"], [["1회", "1/18~1/21", "2/12~3/2", "3/22~3/25", "4/17~5/4"], ["2회", "4/12~4/15", "5/7~5/26", "6/15~6/18", "7/10~7/28"], ["3회", "7/20~7/23", "8/13~9/1", "9/21~9/24", "10/30~11/19"]]);
const T2 = table(["회차", "필기 접수", "필기 시험", "실기 접수", "실기 시험"], [["1회", "1/5~1/8", "1/19~1/23", "2/2~2/5", "3/13~3/31"], ["2회", "3/15~3/19", "4/3~4/8", "4/26~4/29", "5/29~6/13"], ["3회", "6/7~6/10", "6/26~6/30", "7/26~7/29", "8/28~9/17"], ["4회", "8/23~8/26", "9/21~9/25", "10/5~10/8", "11/27~12/15"]]);
const NOTICE = `고용노동부 공고 제2026-518호(${a("https://gosiweek.com/article/1065598323893781", "피앤피뉴스 2026-11-30")}로 대조, ${CHECKED})`;
const INFO = [
  card("2027년 기사·산업기사 시험일정은 언제인가요?", T1 + P("전기기사·정보처리기사·산업안전기사·건설안전기사·소방설비기사·건축기사 등은 1~3회 모두 시행합니다. 종목마다 시행 회차가 다르니 큐넷에서 확인하세요."), NOTICE),
  card("2027년 기능사 시험일정은 언제인가요?", T2 + P("2회 필기 접수는 3월 18일(목)을 빼고 받습니다."), NOTICE),
  card("접수할 때 알아 둘 것은?", UL(["필기(CBT)는 시험 기간 가운데 하루를 골라 봅니다. 빨리 접수할수록 날짜와 장소를 고르기 쉽습니다.", "필답형 실기는 정해진 주말에 전국에서 함께 봅니다. 기사 3회 필답형은 종목에 따라 11월 6일 또는 11월 14일입니다.", "2027년 10월에는 전산시스템 교체로 큐넷 서비스가 잠시 멈출 예정입니다. 기능사 4회 실기 접수(10월 5~8일) 전후 공지를 꼭 확인하세요."]), NOTICE),
  card("하루 몇 시간씩 공부하면 되나요?", P("전체 시간을 시험일까지 남은 공부일로 나눕니다. 예를 들어 120시간이 필요하고 평일 2시간, 주말 4시간씩 쓰면 한 주에 18시간이라 복습 7일을 빼고 <b>약 7주</b>가 걸립니다. 필요한 시간은 종목과 기초에 따라 다르니, 강의 시간에 문제 풀이 시간을 더해 넣으세요.")),
  ...(HAS ? [pickCard({ title: "교재와 공부 도구 찾아보기", intro: "쿠팡 검색 결과로 이동합니다. 교재는 2027년 시험에 맞는 개정판인지 확인하세요.", groups: BOOKS })] : []),
  card("이 페이지에 대해", UL(["날셈은 한국산업인력공단·국사편찬위원회 공식 사이트가 아닙니다. 일정은 바뀔 수 있으니 접수 전에 큐넷과 한국사능력검정시험 누리집에서 확인하세요.", "한국사능력검정 일정은 국사편찬위원회 시행계획을 옮긴 자료로 확인했습니다.", "계산과 달력 파일 만들기는 브라우저 안에서 합니다.", HAS ? COUPANG_DISCLOSURE : "이 페이지에는 광고 수수료를 받는 쇼핑 링크가 없습니다."])),
].join("");
export const examPlanner = [{
  slug: "exam-planner", cat: "date", title: "2027 자격증 공부 계획표", short: "시험일에서 거꾸로, 하루 몇 시간씩",
  lede: `2027년 기사·산업기사·기능사·한국사 시험을 고르면 접수일과 시험일에 맞춰 하루 공부 시간과 주별 목표를 거꾸로 계산합니다. 달력 파일로 받을 수 있습니다.${HAS ? ` <span class="kp-disc">${COUPANG_DISCLOSURE}</span>` : ""}`,
  description: "2027년 국가기술자격(기사·산업기사·기능사·기능장·기술사)과 한국사능력검정 시험일정을 담은 공부 계획표. 시험을 고르면 원서접수 D-day와 하루 필요 공부 시간, 주별 목표를 시험일에서 거꾸로 계산하고 달력 파일(.ics)로 저장합니다.",
  keys: ["2027 기사 시험일정", "2027 기능사 시험일정", "2027 산업기사 시험일정", "정보처리기사 2027", "전기기사 2027", "한국사능력검정 2027", "큐넷 시험일정", "자격증 공부 계획표", "공부 시간 계산", "기사 필기 접수"],
  related: ["d-day", "date-diff", "holiday-leave", "saju-2027-career"],
  form: FORM, assets: ["exam-planner.js", "exam-planner-ui.js"], info: INFO,
}];
