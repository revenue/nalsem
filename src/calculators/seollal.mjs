// 날짜·음력: 2027 설 연휴 계산 (연차 붙이면 며칠 쉬는지, 해마다 설 연휴 표, 정월대보름).
// 공휴일·음력은 docs/assets/calc.js(N), 연차 붙이기는 연차 황금연휴 엔진 docs/assets/leave-plan.js(LP)를 그대로 쓴다.
// 빌드할 때 같은 엔진을 vm으로 불러 표를 HTML에 미리 써 넣는다(검색엔진이 JS 없이 읽도록). 화면은 seollal-ui.js.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { card, P, UL, table } from "./kit.mjs";
import { affBox } from "./sebaetdon.mjs";

const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js", "docs/assets/leave-plan.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const N = ctx.N, LP = ctx.LP;

export const YEAR = 2027;
const MAXL = 5;

// 연차 0~MAXL일을 모두 설 연휴에 이어 붙였을 때 가장 긴 기간들(길이가 같은 것 모두, 첫째가 대표)
export function seolLeave(y) {
  const seol = N.toSolar(y, 1, 1);
  return Array.from({ length: MAXL + 1 }, (_, n) => LP.stretch(y, seol, n));
}
export function seolBase(y) {
  const hs = N.holidays(y).filter((h) => /설날|대체공휴일\(설날\)/.test(h.name));
  return { seol: N.toSolar(y, 1, 1), days: hs.map((h) => h.date), boreum: N.toSolar(y, 1, 15) };
}

const md = (t) => N.fmtShort(t);
const range = (w) => `${md(w.start)} ~ ${md(w.end)}`;
// 표 안에서는 날짜 하나가 두 줄로 갈라지지 않게 묶는다
const nb = (s) => `<span class="sl-n">${s}</span>`;
const rangeCell = (w) => `${nb(md(w.start) + " ~")} ${nb(md(w.end))}`;
const dayCell = (t) => nb(`${N.M(t)}/${N.D(t)}(${N.WEEK[N.W(t)]})`);
const WAYS = seolLeave(YEAR), L = WAYS.map((w) => w[0]), B = seolBase(YEAR);
const base = L[0];
const tied = WAYS.flatMap((w, n) => (w.length > 1 ? [n] : []));
const sub = N.holidays(YEAR).find((h) => h.name === "대체공휴일(설날)");
export const SUMMARY = { base: base && { range: range(base), total: base.total }, steps: L.map((w) => ({ leave: w.leave, total: w.total, range: range(w) })) };

const CSS = `<style>
#sl .seg{display:flex;flex-wrap:wrap;max-width:100%}
#sl .seg button{padding:0 12px;flex:1 0 auto}
.sl-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:10px 0 4px}
.sl-d{border-radius:10px;padding:6px 2px;text-align:center;font-size:13px;line-height:1.3;background:rgba(127,140,160,.08)}
.sl-d b{display:block;font-size:15px}
.sl-d small{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden}
.sl-d.off{background:rgba(217,58,58,.12);color:#c33}.sl-d.off small{color:#c33}
.sl-d.wk{background:rgba(45,107,214,.10);color:#2d6bd6}
.sl-d.lv{background:var(--accent,#2d6bd6);color:#fff}.sl-d.lv small{color:#fff}
.sl-d.out{opacity:.45}
.sl-alt{display:block;margin-top:4px}
.sl-n{white-space:nowrap}
@media (max-width:480px){.sl-d{padding:6px 0}.sl-d b{font-size:12.5px;letter-spacing:-.03em;white-space:nowrap}.card .dt-tbl th,.card .dt-tbl td{padding:10px 7px;font-size:13px}}
@media (max-width:360px){#result .stat .sl-n{font-size:14.5px}}
.sl-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--muted);margin:6px 0 0}
.sl-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:middle}
</style>`;

const FORM = `${CSS}<form id="sl" autocomplete="off" novalidate>
  <div class="field"><label id="sl-y-l">연도</label><div class="seg" role="group" aria-labelledby="sl-y-l">${[YEAR, YEAR + 1, YEAR + 2, YEAR + 3].map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === YEAR}">${y}</button>`).join("")}</div></div>
  <div class="field"><label id="sl-l-l">쓸 연차</label><div class="seg" role="group" aria-labelledby="sl-l-l">${[0, 1, 2, 3, 4, 5].map((n) => `<button type="button" data-l="${n}" aria-pressed="${n === 3}">${n}일</button>`).join("")}</div><p class="help">토·일과 관공서 공휴일에 쉬는 직장인 기준입니다. 회사 휴무일과 반차는 넣지 않습니다.</p></div>
</form>`;

const years = [YEAR, YEAR + 1, YEAR + 2, YEAR + 3];
const yearRows = years.map((y) => { const s = seolLeave(y).map((w) => w[0]); const d = seolBase(y).seol; return [`${y}`, `${nb(`${N.M(d)}/${N.D(d)}`)} ${nb(`(${N.WEEK[N.W(d)]})`)}`, `${rangeCell(s[0])} ${nb(`(${s[0].total}일)`)}`, `${s[MAXL].total}일`]; });

const INFO = [
  card(`${YEAR} 설 연휴는 며칠인가요?`, P(`${YEAR}년 설날은 <b>${md(B.seol)}</b>입니다. 연휴는 <b>${range(base)}</b>로 <b>${base.total}일</b>입니다.`) + P(`설날이 일요일과 겹쳐 연휴 다음 평일인 ${md(sub.date)}이 대체공휴일입니다. 섣달그믐(설 전날)은 ${md(N.addDays(B.seol, -1))}, 정월대보름은 ${md(B.boreum)}입니다.`), '<a href="https://www.law.go.kr/법령/관공서의공휴일에관한규정" target="_blank" rel="noopener">관공서의 공휴일에 관한 규정</a>, 한국천문연구원 음양력 자료'),
  card(`${YEAR} 설 연휴에 연차를 붙이면 며칠 쉬나요?`, P(`연차를 모두 설 연휴에 이어 붙였을 때 가장 길게 쉬는 기간입니다. 연차 ${tied.join("·")}일은 길이가 같은 다른 날짜도 있어 하나만 적었습니다. 다른 날짜는 계산기에서 연차 일수를 누르면 나옵니다.`) + table(["쓰는 연차", "쉬는 기간", "모두", "연차 쓰는 날"], L.map((w) => [`${w.leave}일`, rangeCell(w), nb(`${w.total}일`), w.leaveDays.length ? w.leaveDays.map(dayCell).join(", ") : "없음"]))),
  card("해마다 설 연휴는 언제인가요?", P("설날은 음력 1월 1일이라 양력 날짜가 해마다 바뀝니다. 설 전날·설날·다음 날이 공휴일이고, 그중 하루가 일요일과 겹치면 대체공휴일이 붙습니다.") + table(["연도", "설날", "기본 연휴", `연차 ${MAXL}일을 붙이면`], yearRows)),
  card("설 연휴 이동은 언제 몰리나요?", UL(["귀성은 연휴 첫날 오전, 귀경은 설날 당일 오후와 연휴 마지막 날에 많이 몰립니다. 연차를 붙이면 몰리는 날을 피해 움직이기 쉽습니다.", "명절 고속도로 통행료 면제 여부와 기간은 해마다 정부가 발표합니다. 출발 전에 한국도로공사 안내를 확인하세요.", "기차·고속버스 명절 예매는 보통 연휴 3~4주 전에 열립니다. 정확한 날짜는 코레일·버스 회사 공지를 보세요."])),
  card("이 계산에 대해", UL([`공휴일은 <a href="/holidays/">우리나라 공휴일</a>, 연차 붙이기는 <a href="/holiday-leave/">연차 황금연휴 계산기</a>와 같은 엔진입니다. 1년 전체 연휴 계획은 그 페이지에서 볼 수 있습니다.`, "5인 이상 사업장은 관공서 공휴일이 유급휴일입니다(근로기준법 제55조 제2항). 5인 미만 사업장이나 교대 근무는 회사 규칙을 따르세요.", "정부가 따로 지정하는 임시공휴일은 발표된 뒤에 반영합니다."])),
  affBox(),
].join("");

export const seollal = [{
  slug: `seollal-${YEAR}`, cat: "date", title: `${YEAR} 설 연휴 계산`, short: "연차 붙이면 며칠 쉬는지",
  lede: `${YEAR}년 설 연휴 날짜와, 연차를 하루부터 닷새까지 붙이면 며칠 쉴 수 있는지 계산합니다. 연차 쓸 날짜와 일정표, 해마다 설 연휴 날짜도 함께 보여 줍니다.`,
  description: `${YEAR} 설 연휴 계산. 설날 ${md(B.seol)}, 연휴 ${range(base)} ${base.total}일(대체공휴일 포함). 연차 3일이면 ${L[3].total}일, 5일이면 ${L[5].total}일 쉬는 날짜와 ${years[1]}~${years[3]}년 설 연휴도 확인하세요.`,
  keys: [`${YEAR} 설 연휴`, `${YEAR} 설날`, "설 연휴 계산", "설 연휴 연차", `${YEAR} 설 대체공휴일`, `${YEAR + 1} 설 연휴`, "설날 연휴 며칠", "정월대보름"],
  related: ["sebaetdon", "charye-cost", "seollal-gift-2027", "new-year-greeting", "holiday-leave", "calendar-2027", "saju-2027-career"],
  form: FORM, assets: ["leave-plan.js", "seollal-ui.js"], info: INFO,
}];
