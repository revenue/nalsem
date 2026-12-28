// 설 연휴 계산 검증: 공표된 설날 날짜(한국천문연구원 음양력)와 대체공휴일, 연차 붙이기 손계산과 대조. `npm test`
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { seolLeave, seolBase, SUMMARY } from "../src/calculators/seollal.mjs";

const iso = (t) => t.toISOString().slice(0, 10);

test("설날 양력 날짜 2027~2030", () => {
  assert.deepEqual([2027, 2028, 2029, 2030].map((y) => iso(seolBase(y).seol)), ["2027-02-07", "2028-01-27", "2029-02-13", "2030-02-03"]);
});

// 기대값은 엔진을 쓰지 않는다. 쉬는 날은 관공서 공휴일 규정으로 손으로 적은 날짜 + 토·일이고,
// 설 연휴를 품은 모든 시작일·끝일을 하나씩 세어 연차를 꼭 k일 쓰는 기간 중 가장 긴 것을 모은다.
const HOL = {
  2027: ["2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09"], // 토·일·월 + 대체(화)
  2028: ["2028-01-26", "2028-01-27", "2028-01-28"], // 수·목·금
  2029: ["2029-02-12", "2029-02-13", "2029-02-14"], // 월·화·수
  2030: ["2030-02-02", "2030-02-03", "2030-02-04", "2030-02-05"], // 토·일·월 + 대체(화)
};
// 연차 0~5일의 이어 쉬는 일수(달력을 보고 센 값)
const TOTAL = { 2027: [4, 5, 6, 9, 10, 11], 2028: [5, 6, 9, 10, 11, 12], 2029: [5, 6, 9, 10, 11, 12], 2030: [4, 5, 6, 9, 10, 11] };
const DAY = 864e5, at = (s, n = 0) => new Date(Date.parse(s) + n * DAY);
const isOff = (y, d) => HOL[y].includes(iso(d)) || d.getUTCDay() % 6 === 0;
function count(y, k) {
  const first = HOL[y][0], last = HOL[y].at(-1), found = [];
  for (let a = 0; a < 25; a++) for (let b = 0; b < 25; b++) {
    const s = at(first, -a), e = at(last, b), leave = [];
    for (let d = s; d <= e; d = new Date(+d + DAY)) if (!isOff(y, d)) leave.push(iso(d));
    if (leave.length === k) found.push({ total: (e - s) / DAY + 1, key: `${iso(s)}~${iso(e)}:${leave.join()}` });
  }
  const total = Math.max(...found.map((f) => f.total));
  return { total, keys: found.filter((f) => f.total === total).map((f) => f.key).sort() };
}
const key = (w) => `${iso(w.start)}~${iso(w.end)}:${w.leaveDays.map(iso).join()}`;

for (const y of [2027, 2028, 2029, 2030]) test(`${y} 연차 0~5일: 고른 연차를 모두 쓴 가장 긴 기간이 따로 센 값과 같다`, () => {
  const rows = seolLeave(y);
  assert.equal(rows.length, 6);
  rows.forEach((ways, k) => {
    const want = count(y, k);
    assert.equal(want.total, TOTAL[y][k], `손으로 센 값 ${k}일`);
    assert.deepEqual(Array.from(ways, key).sort(), want.keys, `연차 ${k}일`);
    for (const w of ways) { assert.equal(w.total, want.total); assert.equal(w.leave, k); }
  });
});

test("2027 대표 날짜: 길이가 같으면 덜 나눠 쓰고 설에 가까운 쪽, 그래도 같으면 연휴 뒤", () => {
  assert.deepEqual(Array.from(seolLeave(2027), (ways) => key(ways[0]).split(":")[0]), [
    "2027-02-06~2027-02-09", "2027-02-06~2027-02-10", "2027-02-06~2027-02-11",
    "2027-02-06~2027-02-14", "2027-02-05~2027-02-14", "2027-01-30~2027-02-09"]);
  assert.equal(SUMMARY.base.total, 4);
  assert.equal(iso(seolBase(2027).days.at(-1)), "2027-02-09");
});

// 화면 모듈을 가짜 DOM에서 돌린다
function screen(y, l, today) {
  const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
  for (const f of ["vendor/korean-lunar-calendar.min.js", "calc.js", "leave-plan.js"]) vm.runInContext(readFileSync("docs/assets/" + f, "utf8"), ctx);
  const out = { innerHTML: "", hidden: true };
  const form = { querySelector: () => ({ dataset: { y: "2027" } }), querySelectorAll: () => [], addEventListener() {} };
  ctx.document = { getElementById: (id) => (id === "sl" ? form : out), addEventListener() {} };
  Object.assign(ctx.N, { qs: (k) => String(k === "y" ? y : l), today: () => at(today), setQS() {}, bump() {} });
  vm.runInContext(readFileSync("docs/assets/seollal-ui.js", "utf8"), ctx);
  return out.innerHTML.replace(/<\/?span( class="sl-n")?>/g, "");
}

test("화면: 2027~2030 연차 0~5일의 큰 숫자와 달력이 고른 연차와 맞는다", () => {
  for (const y of [2027, 2028, 2029, 2030]) for (let l = 0; l <= 5; l++) {
    const h = screen(y, l, "2027-01-05");
    assert.ok(h.includes(`${y} 설 연휴 · 연차 ${l}일</div><div class="v accent">${TOTAL[y][l]}<small>일 쉼`), `${y} ${l}`);
    assert.equal((h.match(/class="sl-d lv"/g) || []).length, l, `${y} ${l} 달력의 연차 칸`);
    const others = count(y, l).keys.length - 1;
    assert.equal((h.match(/class="sl-alt"/g) || []).length, others, `${y} ${l} 다른 날짜`);
  }
});

test("화면: 이미 지난 날에 연차를 쓰라고 하지 않는다(길이가 같은 다른 날짜가 있을 때)", () => {
  const h = screen(2027, 5, "2027-02-03");
  assert.match(h, /연차 쓰는 날: <b>2월 4일\(목\), 2월 5일\(금\), 2월 10일/);
  assert.doesNotMatch(h, /1월 30일/);
  // 2028: 1/24·25가 지났으면 남은 1/31·2/1로 1/26~2/1 7일. 1일 화면의 안내도 지난 날을 권하지 않는다
  const late = screen(2028, 2, "2028-01-27");
  assert.match(late, /accent">7<small>/);
  assert.match(late, /연차 쓰는 날: <b>1월 31일\(월\), 2월 1일\(화\)<\/b>/);
  for (let l = 1; l <= 5; l++) assert.doesNotMatch(screen(2028, l, "2028-01-27").replace(/<div class="sl-strip".*?<div class="sl-legend">/s, ""), /1월 2[1-5]일|1\/2[0-5]|1월 (19|20)일/, `2028 ${l}일`);
  assert.match(screen(2027, 1, "2027-02-08"), /연차 쓰는 날: <b>2월 10일\(수\)<\/b>/);
});

test("페이지: 표·구조화 데이터·설명문이 새 결과와 맞고 옛 문구가 없다", () => {
  const h = readFileSync("docs/seollal-2027/index.html", "utf8");
  const table = h.slice(h.indexOf("<h2>2027 설 연휴에 연차를 붙이면")).split("</table>")[0].replace(/<\/?span[^>]*>/g, "");
  assert.deepEqual([...table.matchAll(/<td>(\d)일<\/td><td>[^<]*<\/td><td>(\d+)일<\/td>/g)].map((m) => [+m[1], +m[2]]), TOTAL[2027].map((t, k) => [k, t]));
  const faq = JSON.parse(h.match(/<script type="application\/ld\+json">(\{[^<]*"FAQPage"[^<]*\})<\/script>/)[1]);
  const a = faq.mainEntity.find((q) => q.name.includes("연차를 붙이면")).acceptedAnswer.text;
  for (const [k, t] of TOTAL[2027].entries()) assert.ok(new RegExp(`(^|[ .])${k}일: 쉬는 기간 [^.]*, 모두 ${t}일,`).test(a), `${k}일 → ${t}일: ${a}`);
  assert.match(h, /<meta name="description" content="[^"]*연차 3일이면 9일, 5일이면 11일/);
  assert.doesNotMatch(h, /더 길어지지 않는/);
});

test("정월대보름 2027-02-21", () => {
  assert.equal(iso(seolBase(2027).boreum), "2027-02-21");
});

test("설 연휴 쿠팡 클릭 이름은 계산 이벤트와 같은 쪽 이름(seollal-2027)이다", () => {
  const js = readFileSync("docs/assets/seollal-ui.js", "utf8");
  assert.match(js, /"affiliate_click", \{ calculator: "seollal-2027"/);
  assert.doesNotMatch(js, /calculator: "seollal"/);
});

test("일정표 7칸은 좁은 화면(320px)에서 글자 폭만큼 늘어나지 않는다", () => {
  assert.match(readFileSync("docs/seollal-2027/index.html", "utf8"), /\.sl-strip\{[^}]*repeat\(7,minmax\(0,1fr\)\)/);
});
