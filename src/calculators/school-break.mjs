// 날짜·음력: 겨울방학 돌봄 공백 계산기 (2026학년도 겨울방학). 계산 docs/assets/school-break.js, 화면 school-break-ui.js.
// 학교별 학사일정: tools/fetch-schools.mjs 가 나이스 교육정보 개방포털에서 받아 docs/assets/school/ 에 둔다(인증키는 환경변수, 저장소에 넣지 않음). 자료가 없으면 학교 찾기를 내지 않는다.
// 단기 육아휴직은 날짜만 다룬다. 급여 산식은 공식 안내를 확인하기 전이라 금액을 보여 주지 않는다.
import { existsSync, readFileSync } from "node:fs";
import { ARROW } from "../layout.mjs";
import { pickCard, COUPANG_DISCLOSURE } from "../affiliate.mjs";
import { SCHOOL_PICKS } from "./age.mjs";
import { card, P, UL, a, numField, dateField, selField, table } from "./kit.mjs";
import { regionStats } from "../../tools/school-stats.mjs";

const META = "docs/assets/school/meta.json";
const SCHOOLS = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : null;
const REGIONS = SCHOOLS ? SCHOOLS.offices.map((o) => ({ n: o.n, ...regionStats(JSON.parse(readFileSync(`docs/assets/school/${o.c}.json`, "utf8"))) })) : [];
const TOTAL = REGIONS.reduce((n, r) => n + r.count, 0).toLocaleString("ko-KR");
const md = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
const CHECKED = "2026-12-02";
const WEEKS = [[0, "쓰지 않음"], [1, "1주 (7일)"], [2, "2주 (14일)"]];

const FORM = `<form id="sb" autocomplete="off" novalidate>
  ${SCHOOLS ? `<fieldset class="tx-group"><legend>우리 학교 찾기</legend><div class="form-row cols-2">${selField("sb-ofc", "교육청", [["", "고르기"], ...SCHOOLS.offices.map((o) => [o.c, o.n])])}${selField("sb-school", "학교", [["", "교육청을 먼저 고르세요"]])}</div><p class="help">나이스 교육정보 개방 포털의 학사일정(${SCHOOLS.date} 기준)을 사용한 결과입니다. 학교가 일정을 바꾸면 다를 수 있으니 가정통신문과 맞춰 보세요. 목록에 없는 학교는 아래 날짜 칸에 직접 넣으면 됩니다.</p></fieldset>` : ""}
  <fieldset class="tx-group"><legend>겨울방학 날짜</legend>
    <div class="form-row cols-2">${dateField("sb-w1", "방학식 날", "2026-12-31", "마지막으로 등교하는 날")}${dateField("sb-w2", "개학식 날", "2027-02-01", "다시 등교하는 첫날")}</div>
    <label class="ck"><input type="checkbox" id="sb-spring"> 봄방학도 따로 있습니다</label>
    <div class="form-row cols-2" id="sb-spring-box" hidden>${dateField("sb-s1", "종업식(졸업식) 날", "2027-02-10")}${dateField("sb-s2", "새 학년 첫 등교일", "2027-03-02")}</div>
  </fieldset>
  <fieldset class="tx-group"><legend>메울 수 있는 날</legend>
    <div class="form-row cols-2">${numField("sb-care", "돌봄교실·캠프", "일", "5")}${numField("sb-other", "조부모·도우미", "일", "2")}${numField("sb-a", "A 연차", "일", "5")}${numField("sb-b", "B 연차", "일", "5")}</div>
    <div class="form-row cols-2">${selField("sb-la", "A 단기 육아휴직", WEEKS, 0)}${selField("sb-lb", "B 단기 육아휴직", WEEKS, 0)}</div>
  </fieldset>
  <p class="tx-warn" id="sb-err" role="alert" hidden></p>
  <div class="actions"><button class="btn btn-primary" type="submit">돌봄표 만들기${ARROW}</button></div>
  <p class="note tx-privacy">이름이나 학교 이름은 저장하거나 보내지 않습니다. 날짜와 일수만 주소에 담아 배우자에게 보낼 수 있습니다.</p>
</form>`;

const REGION_CARD = SCHOOLS ? card("지역별 초등학교 겨울방학은 언제부터 언제까지인가요?", P(`전국 초등학교 ${TOTAL}곳이 나이스에 올린 2026학년도 학사일정을 날셈이 모아 세었습니다. 지역마다 <b>가장 많은 날</b>과 그 날을 고른 학교의 비율입니다. 같은 지역에서도 학교마다 다르니, 우리 학교 날짜는 위 <b>우리 학교 찾기</b>에서 확인하세요.`)
  + table(["지역", "방학식", "개학", "봄방학 따로"], REGIONS.map((r) => [r.n, `${md(r.w1.d)} (${r.w1.pct}%)`, `${md(r.w2.d)} (${r.w2.pct}%)`, `${r.spring}%`]))
  + P("개학이 <b>3월 2일</b>인 학교는 겨울방학과 봄방학을 이어 쉬고 바로 새 학년을 시작합니다. 1월 말이나 2월 초에 개학하는 학교는 며칠 다닌 뒤 봄방학을 따로 둡니다."), `나이스 교육정보 개방 포털 학사일정(${SCHOOLS.date} 기준), 날셈 집계`) : "";

const INFO = [
  REGION_CARD,
  card("겨울방학에 메워야 할 평일은 며칠인가요?", P("2026년 12월 31일에 방학식을 하고 2027년 2월 1일에 개학하면, 주말과 신정을 뺀 <b>평일은 20일</b>입니다. 1월 7일 방학식에 3월 2일 첫 등교라면 설 연휴와 대체공휴일, 삼일절을 빼고 <b>평일 34일</b>입니다. 부부가 연차를 10일씩 써도 모자랄 수 있어 먼저 세어 보는 것이 좋습니다."), "관공서의 공휴일에 관한 규정, 날셈 계산"),
  card("단기 육아휴직은 어떻게 쓰나요?", UL([
    "2026년 8월 20일부터 자녀의 방학·휴원·휴교·질병 등으로 돌봄이 필요할 때 <b>1년에 한 번, 1주 또는 2주</b> 단위로 쓸 수 있습니다.",
    "대상은 만 8세 이하 또는 초등학교 2학년 이하 자녀를 둔 근로자 등입니다. 쓴 기간은 전체 육아휴직 기간에서 빠집니다.",
    "이 계산기는 이어진 7일 또는 14일을 월요일부터 넣어 평일을 가장 많이 메우는 주를 찾습니다. 실제 시작일과 급여는 회사와 고용24에서 확인하세요.",
  ]), `${a("https://www.work24.go.kr", "고용24")}, 세계일보 2026-08-11·YTN 2026-06-30 보도 (${CHECKED} 확인)`),
  card("우리 학교 방학 날짜는 어디서 보나요?", UL([
    `학교 홈페이지의 학사일정이나 ${a("https://open.neis.go.kr", "나이스 교육정보 개방포털")}에서 확인합니다.`,
    "겨울방학을 길게 하고 2월 등교 없이 3월에 시작하는 학교도 있고, 1월 말이나 2월 초에 개학해 봄방학을 따로 두는 학교도 있습니다.",
    "2027년 3월 1일은 삼일절(월요일)이라 새 학년 첫 등교일은 3월 2일인 학교가 많을 것으로 보입니다. 학교 안내를 확인하세요.",
  ])),
  pickCard({ title: "새 학년 준비물", intro: "새 학년에 많이 찾는 책가방과 이름 스티커입니다(2026-11-26 확인).", groups: SCHOOL_PICKS }),
  card("이 페이지에 대해", UL(["학교 행사나 재량휴업일, 회사 휴무일은 넣지 않았습니다.", "채우는 순서는 단기 육아휴직, 돌봄교실·캠프, 조부모·도우미, 부모 연차(번갈아)입니다. 실제 순서는 가족이 정하세요.", COUPANG_DISCLOSURE])),
].join("");

export const schoolBreak = [{
  slug: "school-break", cat: "date", title: "초등학교 겨울방학 기간·개학일 찾기 (2026~2027)", short: "우리 학교 방학식·개학일과 맞벌이 돌봄표",
  lede: `교육청과 학교를 고르면 2026학년도 겨울방학식과 개학일을 찾아 줍니다. 이어서 맞벌이 부부가 메워야 할 평일을 세고, 연차·돌봄교실·단기 육아휴직으로 나눈 돌봄표를 만듭니다. 만든 표는 배우자에게 링크로 보낼 수 있습니다. <span class="kp-disc">${COUPANG_DISCLOSURE}</span>`,
  description: `2026~2027 초등학교 겨울방학 기간과 개학일을 전국 ${TOTAL}개 학교에서 찾습니다. 서울·경기·부산 등 지역별로 가장 많은 방학식·개학 날짜를 비교하고, 방학 평일을 부모 연차·돌봄교실로 나눈 맞벌이 돌봄표도 만듭니다.`,
  keys: ["겨울방학 기간", "초등학교 겨울방학", "겨울방학 개학일", "초등학교 개학일", "2027 겨울방학", "우리 학교 방학", "겨울방학 돌봄", "방학 돌봄 공백", "맞벌이 방학", "단기 육아휴직", "방학 연차", "초등 겨울방학", "방학 며칠", "개학 디데이", "2027 개학", "봄방학"],
  related: ["holiday-leave", "annual-leave", "school", "student-age"],
  form: FORM, assets: ["school-break.js", "school-break-ui.js"], info: INFO,
}];
