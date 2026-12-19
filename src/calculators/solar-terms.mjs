// 날짜·음력: 24절기 달력. 절기 날짜·시각은 계산하지 않고 한국천문연구원(KASI) 달력자료를 그대로 쓴다
// (solar-terms-data.json: { "연도": [[이름, 월, 일, 시, 분], ...24개] }, 한국표준시).
// 갱신: KASI가 해마다 6월 무렵 다음다음 해 달력자료를 올린다(https://astro.kasi.re.kr/kor/life/post/calendarData?year=YYYY).
// 음력 날짜는 calc.js(N.toLunar). 빌드할 때 표를 HTML에 미리 써 넣고, 화면은 solar-terms-ui.js가 연도를 바꿔 그린다.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { card, P, UL, table } from "./kit.mjs";

export const DATA = JSON.parse(readFileSync("src/calculators/solar-terms-data.json", "utf8"));
const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const N = ctx.N;

export const YEAR = 2027;
export const YEARS = Object.keys(DATA).map(Number).sort();
const SEASON = ["겨울", "겨울", "봄", "봄", "봄", "봄", "봄", "봄", "여름", "여름", "여름", "여름", "여름", "여름", "가을", "가을", "가을", "가을", "가을", "가을", "겨울", "겨울", "겨울", "겨울"];
// 이름의 뜻 (소한부터). 풍속은 널리 알려진 것만 짧게.
export const MEAN = {
  소한: "작은 추위. 한겨울 추위가 본격적으로 시작되는 때", 대한: "큰 추위. 겨울을 마무리하는 절기",
  입춘: "봄이 시작되는 날. 대문에 입춘첩(입춘대길)을 붙이는 풍속", 우수: "눈이 녹아 비가 되는 때", 경칩: "겨울잠 자던 개구리가 깨어난다는 때", 춘분: "낮과 밤의 길이가 거의 같아지는 날", 청명: "하늘이 맑고 밝아지는 때", 곡우: "곡식을 기르는 봄비가 내리는 때",
  입하: "여름이 시작되는 날", 소만: "만물이 자라 가득 차기 시작하는 때", 망종: "보리를 거두고 벼를 심는 때", 하지: "낮이 가장 긴 날", 소서: "작은 더위", 대서: "큰 더위. 한 해 중 가장 더운 무렵",
  입추: "가을이 시작되는 날", 처서: "더위가 그친다는 때", 백로: "풀잎에 흰 이슬이 맺히는 때", 추분: "밤과 낮의 길이가 거의 같아지는 날", 한로: "찬 이슬이 맺히는 때", 상강: "서리가 내리기 시작하는 때",
  입동: "겨울이 시작되는 날. 김장을 서두르는 무렵", 소설: "첫눈이 내린다는 때", 대설: "눈이 많이 내린다는 때", 동지: "밤이 가장 긴 날. 팥죽을 먹는 풍속",
};

const mk = (y, r) => N.mk(y, r[1], r[2]);
const pad = (n) => String(n).padStart(2, "0");
const hm = (r) => `${pad(r[3])}:${pad(r[4])}`;
const lunarText = (t) => { const L = N.toLunar(t); return L ? `${L.leap ? "윤" : ""}${L.month}.${L.day}` : ""; };
export function rows(y) {
  return DATA[y].map((r, i) => { const t = mk(y, r); return { name: r[0], i, date: t, time: hm(r), lon: (285 + 15 * i) % 360, season: SEASON[i], lunar: lunarText(t) }; });
}

const R = rows(YEAR);
const by = (n) => R.find((r) => r.name === n);
const md = (t) => N.fmtShort(t);
const srcKasi = '<a href="https://astro.kasi.re.kr/kor/life/post/calendarData?year=2027" target="_blank" rel="noopener">한국천문연구원 2027년 달력자료</a>';

const CSS = `<style>
.st-tbl td:nth-child(1){font-weight:700;min-width:8.5em}
.st-tbl td:nth-child(n+2){white-space:nowrap}
.st-tbl td b{white-space:nowrap}
.st-tbl tr.next td{background:rgba(45,107,214,.10)}
.st-tbl tr.past td{opacity:.55}
.st-tbl small{display:block;white-space:normal;color:var(--muted);font-size:12px;font-weight:400;line-height:1.4}
.st-tbl .ss{display:inline-block;font-size:11px;padding:0 6px;border-radius:999px;background:rgba(127,140,160,.14);margin-left:4px;font-weight:500}
</style>`;

const FORM = `${CSS}<form id="st" autocomplete="off" novalidate>
  <div class="field"><label id="st-y-l">연도</label><div class="seg" role="group" aria-labelledby="st-y-l">${YEARS.map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === YEAR}">${y}</button>`).join("")}</div><p class="help">날짜와 시각은 한국천문연구원 달력자료(한국표준시) 그대로입니다.</p></div>
  <script type="application/json" id="st-data">${JSON.stringify({ data: DATA, mean: MEAN, season: SEASON })}</script>
</form>`;

const main = ["입춘", "춘분", "하지", "추분", "동지"].map(by);
const INFO = [
  card(`${YEAR}년 24절기 날짜와 시각은?`, P(`${YEAR}년 입춘은 <b>${md(by("입춘").date)} ${by("입춘").time}</b>, 하지는 ${md(by("하지").date)}, 동지는 ${md(by("동지").date)}입니다. 시각은 태양이 그 절기의 황경에 닿는 순간(한국표준시)입니다.`) + table(["절기", "양력", "시각", "음력"], R.map((r) => [r.name, md(r.date), r.time, r.lunar])), srcKasi),
  card("24절기는 양력인가요, 음력인가요?", P("<b>양력</b>입니다. 해가 하늘에서 지나는 길(황도)을 15도씩 24개로 나눈 것이라 양력 날짜가 해마다 거의 같고, 하루쯤만 오갑니다. 음력 날짜는 해마다 크게 달라집니다.") + P("농사 시기를 맞추려고 쓰던 달력이라 '음력 절기'로 잘못 알려진 경우가 많습니다. 음력 달력에 절기를 함께 적어 두던 관습 때문입니다.")),
  card(`${YEAR}년 계절이 바뀌는 절기는 언제인가요?`, UL(main.map((r) => `<b>${r.name}</b> ${md(r.date)} ${r.time}: ${MEAN[r.name]}`)) + P(`입춘·입하·입추·입동이 계절의 시작, 춘분·하지·추분·동지가 계절의 한가운데입니다. 띠와 해가 바뀌는 기준을 입춘으로 보는 쪽이 있어 ${YEAR}년 입춘 시각을 많이 찾습니다.`)),
  card("절기 날짜는 왜 해마다 하루씩 달라지나요?", P("1년(태양이 한 바퀴 도는 시간)이 365일이 아니라 약 365.24일이라, 절기 시각이 해마다 6시간쯤 늦어지다가 윤년에 하루 당겨집니다. 그래서 같은 절기가 해에 따라 하루 앞뒤로 움직입니다.") + table(["절기", ...YEARS.map((y) => `${y}`)], ["입춘", "하지", "동지"].map((n) => [n, ...YEARS.map((y) => { const r = rows(y).find((x) => x.name === n); return `${N.M(r.date)}/${N.D(r.date)} ${r.time}`; })])), srcKasi),
  card("이 달력에 대해", UL(["절기 날짜와 시각은 계산하지 않고 한국천문연구원이 공개한 달력자료를 그대로 옮겼습니다. 한국천문연구원은 이 자료가 공식 발표(관보의 월력요항)가 아니라고 안내합니다.", "음력 날짜는 같은 한국천문연구원 기준 음양력 자료로 바꿉니다.", `다른 달력 도구: <a href="/calendar-2027/">2027년 달력</a>, <a href="/today-lunar/">오늘 음력</a>, <a href="/son-eomneun-nal/">손없는 날</a>`])),
].join("");

export const solarTerms = [{
  slug: "24-solar-terms", cat: "date", title: `${YEAR} 24절기 달력`, short: "절기 날짜·시각·음력, 다음 절기까지",
  lede: `${YEAR}년 24절기의 날짜와 정확한 시각, 음력 날짜, 뜻을 한 표로 보여 줍니다. 다음 절기까지 며칠 남았는지 알려 주고, ${YEARS[0]}·${YEARS[YEARS.length - 1]}년과 비교할 수 있습니다.`,
  description: `${YEAR} 24절기 달력. 입춘 ${md(by("입춘").date)} ${by("입춘").time}, 춘분 ${md(by("춘분").date)}, 하지 ${md(by("하지").date)}, 추분 ${md(by("추분").date)}, 동지 ${md(by("동지").date)} 등 24절기 날짜·시각(한국천문연구원 자료)과 음력, 절기의 뜻을 확인하세요.`,
  keys: [`${YEAR} 24절기`, "24절기", "절기 달력", `${YEAR} 입춘 시간`, `${YEAR} 동지`, `${YEAR} 하지`, "절입 시간", "절기 날짜", "입춘 날짜"],
  related: ["calendar-2027", "saju-2027-career", "today-lunar", "solar-to-lunar", "seollal-2027"],
  form: FORM, assets: ["solar-terms-ui.js"], info: INFO,
}];
