// 날짜·음력: 2027년 달력 (공휴일·대체공휴일·음력·손없는 날, A4 인쇄).
// 날짜는 모두 docs/assets/calc.js 엔진(N.holidays·N.toLunar)으로 만든다. 빌드할 때도 같은 엔진을 vm으로 불러
// 공휴일 표·연휴 목록을 HTML에 미리 써 넣는다(검색엔진이 JS 없이 읽도록). 화면 달력은 브라우저에서 그린다(calendar-ui.js).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { card, P, UL, a, table } from "./kit.mjs";

const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const N = ctx.N;

export const YEAR = 2027;

// 쉬는 날(주말+공휴일)이 3일 이상 이어지고 공휴일이 하나라도 낀 구간
export function longBreaks(year) {
  const off = new Map(N.holidays(year).map((h) => [h.date.getTime(), h.name]));
  const isOff = (t) => N.W(t) === 0 || N.W(t) === 6 || off.has(t.getTime());
  const clean = (s) => s.replace(/ 연휴$/, "").replace(/^대체공휴일\((.*)\)$/, "$1");
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length >= 3 && run.some((x) => off.has(x.getTime()))) out.push({ from: run[0], to: run[run.length - 1], days: run.length, names: [...new Set(run.filter((x) => off.has(x.getTime())).map((x) => clean(off.get(x.getTime()))))] });
    run = [];
  };
  for (let t = N.mk(year, 1, 1); N.Y(t) === year; t = N.addDays(t, 1)) { if (isOff(t)) run.push(t); else flush(); }
  flush();
  return out;
}

const HS = N.holidays(YEAR);
const BREAKS = longBreaks(YEAR);
const weekdayOff = HS.filter((h) => N.W(h.date) > 0 && N.W(h.date) < 6).length;
let sonCount = 0;
for (let t = N.mk(YEAR, 1, 1); N.Y(t) === YEAR; t = N.addDays(t, 1)) { const L = N.toLunar(t); if (L && N.isSonEomneun(L.day)) sonCount++; }
const md = (t) => `${N.M(t)}월 ${N.D(t)}일(${N.WEEK[N.W(t)]})`;
const range = (b) => `${md(b.from)} ~ ${md(b.to)}`;
const seol = HS.find((h) => h.name === "설날"), chuseok = HS.find((h) => h.name === "추석");
export const SUMMARY = { holidays: HS.length, weekdayOff, breaks: BREAKS.length, son: sonCount, seol: N.iso(seol.date), chuseok: N.iso(chuseok.date) };

const CSS = `<style>
.cal-opts{display:flex;flex-wrap:wrap;gap:8px 16px;margin:4px 0 12px}
.cal-opts label{display:flex;gap:6px;align-items:center;font-weight:500;color:var(--muted);font-size:14px}
.cal-opts input{width:18px;height:18px}
.cal-sum{margin:0 0 12px}
.cal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:14px}
.cal-m{border:1px solid rgba(127,140,160,.28);border-radius:14px;padding:10px 10px 6px;break-inside:avoid}
.cal-m h3{margin:0 0 6px;font-size:16px;display:flex;justify-content:space-between;align-items:baseline}
.cal-m h3 small{font-weight:500;color:var(--muted);font-size:12px}
.cal-t{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:tabular-nums}
.cal-t th{font-size:11px;color:var(--muted);font-weight:600;padding:2px 0}
.cal-t td{vertical-align:top;text-align:center;padding:3px 0 2px;font-size:14px;line-height:1.15;height:38px}
.cal-t td .l{display:block;font-size:9.5px;color:var(--muted);margin-top:1px;white-space:nowrap;overflow:hidden}
.cal-t .sun,.cal-t .hol{color:#d93a3a}.cal-t .sat{color:#2d6bd6}
.cal-t .hol .l{color:#d93a3a}
.cal-t .son::after{content:"";display:block;width:5px;height:5px;border-radius:50%;background:#2fa36b;margin:1px auto 0}
.cal-t .today{outline:2px solid var(--accent,#2d6bd6);outline-offset:-2px;border-radius:8px}
.cal-hl{margin:6px 0 0;padding:0;list-style:none;font-size:11.5px;color:#d93a3a;line-height:1.45}
.cal-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--muted);margin:10px 0 0}
.cal-legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;vertical-align:middle}
.cal-print-h{display:none}
@media print{
  @page{size:A4 portrait;margin:10mm}
  :root{color-scheme:light!important;--bg:#fff!important;--text:#111!important;--muted:#555!important}
  html,body{background:#fff!important;color:#111}
  *,*::before,*::after{animation:none!important;transition:none!important}
  /* 달력을 담은 상자만 남기고 나머지는 자리까지 없앤다(visibility로 숨기면 빈 종이가 여러 장 나온다) */
  body>:not(main),main :not(:has(#result),#result,#result *){display:none!important}
  main,main :has(#result){display:block!important;position:static!important;transform:none!important;opacity:1!important;width:auto!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important;background:none!important}
  main::before,main::after,main :has(#result)::before,main :has(#result)::after,#result::before,#result::after{display:none!important}
  #result{display:block;margin:0;padding:0 0.4mm;border:0;border-radius:0;box-shadow:none;background:#fff}
  #result .cal-sum,#result .cal-legend{display:none!important}
  .cal-print-h{display:block;margin:0 0 4mm;font-size:16pt;color:#000}
  .cal-grid{grid-template-columns:repeat(3,1fr);gap:3mm}
  .cal-m{border:0.3mm solid #999;padding:2mm;border-radius:2mm}
  .cal-t td{height:7.6mm;padding:0.6mm 0 0;font-size:9pt}.cal-t td .l{font-size:6pt}.cal-t .today{outline:0}
  .cal-hl{display:none}
  .cal-one .cal-print-h{display:none}
  .cal-one .cal-grid{grid-template-columns:1fr;gap:0}.cal-one .cal-m{break-after:page;border:0}.cal-one .cal-m:last-child{break-after:auto}
  .cal-one .cal-t td{height:30mm;font-size:16pt;text-align:left;padding:2mm;border:0.2mm solid #bbb}.cal-one .cal-t td .l{font-size:8pt}
  .cal-one .cal-m h3{font-size:22pt}.cal-one .cal-hl{display:block;font-size:9pt}
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
</style>`;

const FORM = `${CSS}<form id="cal" autocomplete="off" novalidate>
  <div class="field"><label for="cal-y">연도</label><div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="년"><input id="cal-y" type="text" inputmode="numeric" maxlength="4" value="${YEAR}" autocomplete="off"></div></div><p class="help">공휴일은 관공서의 공휴일에 관한 규정과 대체공휴일 규칙으로 계산합니다. 임시공휴일은 정부 지정 뒤에 반영합니다.</p></div>
  <div class="cal-opts" role="group" aria-label="표시할 것">
    <label><input type="checkbox" id="cal-lunar" checked> 음력 날짜</label>
    <label><input type="checkbox" id="cal-son"> 손없는 날</label>
    <label><input type="checkbox" id="cal-mon"> 월요일부터</label>
  </div>
  <div class="actions"><button class="btn btn-primary" type="button" id="cal-print">인쇄 (한 장에 12달)</button><button class="btn btn-ghost btn-sm" type="button" id="cal-print1">한 달에 한 장</button><button class="btn btn-ghost btn-sm" type="button" data-share=""><iconify-icon icon="solar:share-linear"></iconify-icon> 공유</button></div>
</form>`;

// ── 제휴 링크 묶음 (페이지당 1곳, 성장 루프 실험 G-1220-01) ─────────────
// 근거: 본부 저장소 ops/growth-loop/experiments.md G-1220-01. 12-20 이전엔 시즌 1순위 페이지인데 쿠팡 링크 0개였다.
// 쿠팡 검색 결과 링크(상품을 고르지 않고 가격을 저장·표시하지 않는다). 대가 문구는 묶음 맨 위에 확정 표현.
// <aside>라 FAQ 구조화 데이터에 안 들어가고, 인쇄 CSS가 #result 밖을 숨겨 인쇄에도 안 나온다.
// 클릭은 calendar-ui.js가 affiliate_click(계산기·항목 id·플랫폼)만 보낸다.
const AFF_DISC = "이 영역의 링크로 구매하면 날셈이 판매 수수료를 받습니다. 구매 가격은 같습니다. 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
const AFF = [
  { id: "desk-calendar", name: `${YEAR} 탁상달력`, url: "https://link.coupang.com/a/jCYBdso7XM" },
  { id: "wall-calendar", name: `${YEAR} 벽걸이 달력`, url: "https://link.coupang.com/a/jCYCh5ZjlA" },
  { id: "diary-planner", name: `${YEAR} 다이어리·플래너`, url: "https://link.coupang.com/a/jEzHY4JlyC" },
];
const AFF_BOX = `<aside class="card bz wd-aff" aria-label="광고: 종이 달력 찾아보기"><p class="wd-aff-disc"><b>광고</b> ${AFF_DISC}</p><h2>인쇄 대신 종이 달력이 필요하면</h2><ul class="wd-aff-list">${AFF.map((x) => `<li><a href="${x.url}" target="_blank" rel="sponsored nofollow noopener" data-aff-link data-aff-id="${x.id}" data-aff-net="coupang">${x.name}</a><small>쿠팡 검색 결과</small></li>`).join("")}</ul><p class="wd-aff-note">가격과 재고는 쿠팡에서 확인하세요. 날셈은 상품을 팔거나 추천 순위를 매기지 않습니다.</p><p class="wd-aff-note" data-cal-next>달력을 걸었다면 다음은 설 준비입니다. 설 선물세트·세뱃돈 봉투 찾아보기는 <a href="/sebaetdon/">세뱃돈 계산기</a>와 <a href="/seollal-${YEAR}/">${YEAR} 설 연휴 계산</a>에 모아 두었습니다.</p></aside>`;

const INFO = [
  AFF_BOX,
  card(`${YEAR}년 공휴일은 며칠인가요?`, P(`${YEAR}년 공휴일은 대체공휴일을 포함해 <b>${HS.length}일</b>이고, 그중 평일에 쉬는 날은 <b>${weekdayOff}일</b>입니다. 설날은 ${md(seol.date)}, 추석은 ${md(chuseok.date)}입니다.`)
    + table(["날짜", "공휴일"], HS.map((h) => [md(h.date), h.name])), a("https://www.law.go.kr/법령/관공서의공휴일에관한규정", "관공서의 공휴일에 관한 규정")),
  card(`${YEAR}년 3일 이상 연휴는 언제인가요?`, P(`주말과 공휴일이 이어져 3일 이상 쉬는 연휴는 <b>${BREAKS.length}번</b>입니다. 연차를 하루 이틀 붙여 더 길게 쉬는 방법은 <a href="/holiday-leave/">연차 황금연휴 계산기</a>에서 볼 수 있습니다.`)
    + table(["기간", "일수", "공휴일"], BREAKS.map((b) => [range(b), b.days + "일", b.names.join(", ")]))),
  card("음력과 손없는 날은 어떻게 표시하나요?", P("날짜 아래 작은 숫자가 음력입니다. 음력 1일과 15일은 '1.1', '1.15'처럼 달까지 적고, 윤달은 '윤'을 붙입니다. 음력은 한국천문연구원 기준 자료를 씁니다.") + P(`'손없는 날'을 켜면 음력 끝자리가 9·0인 날(이사·개업 날짜로 많이 찾는 민속 날짜)에 초록 점이 찍힙니다. ${YEAR}년에는 <b>${sonCount}일</b>입니다. 과학적 근거가 있는 날은 아니니 일정과 비용을 함께 보세요. 달별 목록은 <a href="/son-eomneun-nal/">손없는 날</a>에 있습니다.`)),
  card("달력은 어떻게 인쇄하나요?", UL(["'인쇄'를 누르면 A4 한 장에 12달이 들어갑니다. 냉장고나 책상에 붙여 두기 좋습니다.", "'한 달에 한 장'은 칸이 커서 일정을 손으로 적기 좋습니다. 12장이 나옵니다.", "인쇄 창에서 'PDF로 저장'을 고르면 파일로 받을 수 있습니다.", "색이 안 나오면 인쇄 설정에서 '배경 그래픽'을 켜세요."])),
  card("이 달력에 대해", UL([`공휴일은 <a href="/holidays/">우리나라 공휴일</a> 계산과 같은 엔진으로 만듭니다. 2026년부터 공휴일이 된 노동절(5월 1일)과 제헌절(7월 17일)을 넣었습니다.`, "정부가 따로 지정하는 임시공휴일과 선거일은 확정된 것만 넣습니다.", "달력과 인쇄는 브라우저 안에서 만들어지고, 입력한 내용은 어디에도 보내지 않습니다."])),
].join("");

export const calendar = [{
  slug: `calendar-${YEAR}`, cat: "date", title: `${YEAR}년 달력`, short: "공휴일·음력·손없는 날, A4 인쇄",
  lede: `${YEAR}년 12달을 한 화면에 보여주는 달력입니다. 공휴일과 대체공휴일은 빨간색, 날짜 아래는 음력입니다. 손없는 날 표시를 켜고, A4 한 장이나 한 달 한 장으로 인쇄할 수 있습니다.`,
  description: `${YEAR}년 달력. 공휴일 ${HS.length}일(대체공휴일 포함)과 설날 ${N.M(seol.date)}월 ${N.D(seol.date)}일·추석 ${N.M(chuseok.date)}월 ${N.D(chuseok.date)}일, 3일 이상 연휴 ${BREAKS.length}번, 음력과 손없는 날을 표시하고 A4로 인쇄하거나 PDF로 저장하세요.`,
  keys: [`${YEAR}년 달력`, `${YEAR} 달력`, `${YEAR}년 달력 인쇄`, `${YEAR} 달력 pdf`, `${YEAR}년 공휴일`, `${YEAR} 음력 달력`, `${YEAR}년 연휴`, "달력 출력", "탁상달력"],
  related: ["holidays", "holiday-leave", "seollal-2027", "sebaetdon", "charye-cost", "son-eomneun-nal", "today-lunar", "saju-2027-career"],
  form: FORM, assets: ["calendar-ui.js"], info: INFO,
}];
