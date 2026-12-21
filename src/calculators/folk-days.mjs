// 날짜·음력: 명절·정월대보름 날짜. 정월대보름·한식·단오·칠석·삼복은 한국천문연구원(KASI) 달력자료의
// "기타 명절과 잡절" 표를 그대로 쓰고(folk-days-data.json: { "연도": { 이름: [월, 일] } }), 동지는 solar-terms-data.json,
// 나머지 음력 명절(설·삼짇날·부처님오신날·유두·백중·추석·중양절)은 calc.js의 N.toSolar로 바꾼다.
// 갱신: 해마다 7월 KASI 다음 해 달력자료가 올라오면 두 JSON에 한 해씩 더한다(README 연례 표).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { card, P, UL, table } from "./kit.mjs";
import { affBox } from "./sebaetdon.mjs";

export const KASI = JSON.parse(readFileSync("src/calculators/folk-days-data.json", "utf8"));
const TERMS = JSON.parse(readFileSync("src/calculators/solar-terms-data.json", "utf8"));
const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const N = ctx.N;

export const YEAR = 2027;
export const YEARS = Object.keys(KASI).map(Number).sort();

// 이름, 음력(없으면 KASI 표·절기), 공휴일 여부, 한 줄 설명
const DEF = [
  ["설날", [1, 1], true, "새해 첫날. 차례·세배·떡국. 앞뒤 하루씩 사흘 공휴일"],
  ["정월대보름", "kasi", false, "새해 첫 보름. 부럼 깨기, 오곡밥·묵은 나물, 귀밝이술, 달맞이·쥐불놀이"],
  ["삼짇날", [3, 3], false, "강남 갔던 제비가 돌아온다는 날. 진달래 화전"],
  ["한식", "kasi", false, "동지 뒤 105일째. 불을 피우지 않고 찬 음식을 먹으며 성묘"],
  ["부처님오신날", [4, 8], true, "석가탄신일. 연등을 다는 날. 공휴일"],
  ["단오", "kasi", false, "수릿날. 창포물에 머리 감기, 그네뛰기, 씨름"],
  ["유두", [6, 15], false, "동쪽으로 흐르는 물에 머리를 감는 날"],
  ["초복", "kasi", false, "삼복 더위의 시작. 삼계탕 먹는 날"],
  ["중복", "kasi", false, "삼복의 두 번째 날"],
  ["칠석", "kasi", false, "견우와 직녀가 만나는 날"],
  ["말복", "kasi", false, "삼복의 마지막 날"],
  ["백중", [7, 15], false, "백종일. 여름 농사를 마치고 쉬는 날"],
  ["추석", [8, 15], true, "한가위. 차례·성묘·송편. 앞뒤 하루씩 사흘 공휴일"],
  ["중양절", [9, 9], false, "9가 겹치는 날. 국화전·국화주"],
  ["동지", "term", false, "밤이 가장 긴 날. 팥죽"],
];

const iso = (t) => `${N.Y(t)}-${String(N.M(t)).padStart(2, "0")}-${String(N.D(t)).padStart(2, "0")}`;
const lunarText = (t) => { const L = N.toLunar(t); return L ? `${L.leap ? "윤" : ""}${L.month}.${L.day}` : ""; };
export function days(y) {
  return DEF.map(([name, src, off, note]) => {
    let t;
    if (src === "kasi") t = N.mk(y, KASI[y][name][0], KASI[y][name][1]);
    else if (src === "term") { const r = TERMS[y].find((x) => x[0] === "동지"); t = N.mk(y, r[1], r[2]); }
    else t = N.toSolar(y, src[0], src[1], false);
    return { name, date: t, iso: iso(t), lunar: lunarText(t), off, note };
  }).sort((a, b) => a.date - b.date);
}

const R = days(YEAR);
const by = (n) => R.find((r) => r.name === n);
const md = (t) => N.fmtShort(t);
const bo = by("정월대보름");
const srcKasi = '<a href="https://astro.kasi.re.kr/kor/life/post/calendarData?year=2027" target="_blank" rel="noopener">한국천문연구원 2027년 달력자료</a>';
const DATA = Object.fromEntries(YEARS.map((y) => [y, days(y).map((r) => [r.name, r.iso, r.lunar, r.off ? 1 : 0, r.note])]));

const CSS = `<style>
.fd-tbl td:nth-child(1){font-weight:700;min-width:8em}
.fd-tbl td:nth-child(n+2){white-space:nowrap}
.fd-tbl td b{white-space:nowrap}
.fd-tbl tr.next td{background:rgba(45,107,214,.10)}
.fd-tbl tr.past td{opacity:.55}
.fd-tbl small{display:block;color:var(--muted);font-size:12px;font-weight:400;line-height:1.4;white-space:normal}
.fd-tbl .hol{display:inline-block;font-size:11px;padding:0 6px;border-radius:999px;background:rgba(220,60,60,.12);color:#c43;margin-left:4px;font-weight:600}
</style>`;

const FORM = `${CSS}<form id="fd" autocomplete="off" novalidate>
  <div class="field"><label id="fd-y-l">연도</label><div class="seg" role="group" aria-labelledby="fd-y-l">${YEARS.map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === YEAR}">${y}</button>`).join("")}</div><p class="help">정월대보름·한식·단오·칠석·삼복은 한국천문연구원 달력자료 그대로, 나머지는 음력을 양력으로 바꾼 날짜입니다.</p></div>
  <script type="application/json" id="fd-data">${JSON.stringify(DATA)}</script>
</form>`;

const boYears = [...YEARS, YEARS[YEARS.length - 1] + 1, YEARS[YEARS.length - 1] + 2].map((y) => { const t = N.toSolar(y, 1, 15, false); return [`${y}`, md(t)]; });
const INFO = [
  card(`${YEAR} 정월대보름은 언제인가요?`, P(`${YEAR}년 정월대보름은 <b>${md(bo.date)}</b>(음력 1월 15일)입니다. 공휴일은 아닙니다. 전날 밤(${md(N.addDays(bo.date, -1))})에 오곡밥과 묵은 나물을 먹고, 대보름 아침에 부럼을 깹니다.`) + UL(["<b>부럼 깨기</b>: 땅콩·호두·밤 같은 견과를 깨물며 한 해 부스럼이 없기를 빈다", "<b>귀밝이술</b>: 아침에 찬 술을 한 잔 마시면 귀가 밝아진다는 풍속", "<b>더위팔기</b>: 아침에 이름을 불러 대답하면 '내 더위 사 가라'", "<b>달맞이·쥐불놀이</b>: 저녁에 뜨는 보름달을 보며 소원을 빈다"]) + table(["연도", "정월대보름"], boYears), srcKasi),
  card(`${YEAR}년 명절 날짜를 한 번에 보면?`, table(["명절", "양력", "음력"], R.map((r) => [r.name + (r.off ? " (공휴일)" : ""), md(r.date), r.lunar]))),
  card(`${YEAR} 단오와 칠석은 언제인가요?`, P(`단오(음력 5월 5일)는 <b>${md(by("단오").date)}</b>, 칠석(음력 7월 7일)은 <b>${md(by("칠석").date)}</b>, 백중(음력 7월 15일)은 ${md(by("백중").date)}입니다. 모두 공휴일이 아닙니다. 음력 날짜라 양력으로는 해마다 열흘 넘게 오갑니다.`)),
  card(`${YEAR} 복날(초복·중복·말복)은 언제인가요?`, P(`${YEAR}년 초복은 <b>${md(by("초복").date)}</b>, 중복은 <b>${md(by("중복").date)}</b>, 말복은 <b>${md(by("말복").date)}</b>입니다.`) + P("삼복은 음력이 아니라 절기와 날의 간지로 정합니다. 하지 뒤 셋째 경일(庚日)이 초복, 넷째 경일이 중복, 입추 뒤 첫 경일이 말복입니다. 그래서 중복과 말복 사이가 10일일 때도 20일일 때(월복)도 있습니다."), srcKasi),
  card("음력 명절은 왜 해마다 날짜가 바뀌나요?", P("음력 한 해는 약 354일이라 양력보다 11일쯤 짧습니다. 그래서 음력 명절은 양력으로 해마다 11일쯤 앞당겨지다가, 2~3년에 한 번 윤달이 들어 한 달쯤 뒤로 밀립니다. 한식은 동지 뒤 105일째, 동지는 절기라 양력 날짜가 거의 같습니다.")),
  card("이 표에 대해", UL(["정월대보름·한식·단오·칠석·초복·중복·말복은 한국천문연구원이 공개한 달력자료의 '기타 명절과 잡절' 표를 그대로 옮겼습니다. 한국천문연구원은 이 자료가 공식 발표(관보의 월력요항)가 아니라고 안내합니다.", "설날·삼짇날·부처님오신날·유두·백중·추석·중양절은 같은 한국천문연구원 기준 음양력 자료로 음력을 양력으로 바꾼 날짜입니다.", `함께 보기: <a href="/seollal-2027/">2027 설 연휴 계산</a>, <a href="/24-solar-terms/">24절기 달력</a>, <a href="/calendar-2027/">2027년 달력</a>, <a href="/solar-to-lunar/">양력 음력 변환</a>`])),
  affBox(),
].join("");

export const folkDays = [{
  slug: "folk-holidays-2027", cat: "date", title: `${YEAR} 명절·정월대보름 날짜`, short: "대보름·단오·칠석·복날·추석 한눈에",
  lede: `${YEAR}년 설날, 정월대보름, 한식, 단오, 초복·중복·말복, 칠석, 백중, 추석, 중양절, 동지의 양력·음력 날짜를 한 표로 보여 줍니다. 다음 명절까지 며칠 남았는지도 알려 줍니다.`,
  description: `${YEAR} 정월대보름 ${md(bo.date)}, 단오 ${md(by("단오").date)}, 칠석 ${md(by("칠석").date)}, 초복 ${md(by("초복").date)}, 추석 ${md(by("추석").date)} 등 ${YEAR}년 명절·복날 날짜를 한국천문연구원 자료로 확인하세요.`,
  keys: [`${YEAR} 정월대보름`, "정월대보름 날짜", `${YEAR} 단오`, `${YEAR} 칠석`, `${YEAR} 복날`, `${YEAR} 초복`, `${YEAR} 명절`, "음력 명절", "백중"],
  related: ["seollal-2027", "charye-cost", "24-solar-terms", "calendar-2027", "solar-to-lunar", "saju-2027-career"],
  form: FORM, assets: ["folk-days-ui.js"], info: INFO,
}];
