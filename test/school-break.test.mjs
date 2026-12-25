import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { parseEvents } from "../tools/school-events.mjs";
import { regionStats } from "../tools/school-stats.mjs";
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ["vendor/korean-lunar-calendar.min.js", "calc.js", "school-break.js"]) vm.runInContext(readFileSync(`docs/assets/${f}`, "utf8"), ctx);
const { N, SB } = ctx;
const d = (s) => N.parseISO(s);
const R = (l, f) => ({ last: d(l), first: d(f) });
test("설명 카드 숫자: 12/31~2/1 = 평일 20일, 1/7~3/2 = 평일 34일", () => {
  assert.equal(SB.gapDays([R("2026-12-31", "2027-02-01")]).length, 20);
  assert.equal(SB.gapDays([R("2027-01-07", "2027-03-02")]).length, 34);
});
test("공휴일·주말·방학식·개학식 날은 빠진다", () => {
  const k = SB.gapDays([R("2027-02-04", "2027-02-11")]).map((x) => x.iso);
  assert.deepEqual([...k], ["2027-02-05", "2027-02-10"]); // 2/8(설 연휴) 2/9(대체)
  assert.equal(SB.gapDays([R("2026-12-31", "2027-01-01")]).length, 0);
});
test("겹친 기간은 한 번만 센다", () => {
  assert.equal(SB.gapDays([R("2027-01-07", "2027-01-18"), R("2027-01-07", "2027-01-18")]).length, SB.gapDays([R("2027-01-07", "2027-01-18")]).length);
});
test("채우기: 합계가 맞고 넘치지 않는다", () => {
  const p = SB.plan({ ranges: [R("2026-12-31", "2027-02-01")], care: 5, other: 2, a: 5, b: 5, la: 0, lb: 0 });
  assert.equal(p.total, 20); assert.equal(p.covered, 17); assert.equal(p.open.length, 3);
  assert.equal(p.used.care + p.used.other + p.used.A + p.used.B, 17);
});
test("연차는 번갈아 쓰고 한쪽이 떨어지면 다른 쪽을 쓴다", () => {
  const p = SB.plan({ ranges: [R("2026-12-31", "2027-02-01")], a: 2, b: 9 });
  assert.equal(p.used.A, 2); assert.equal(p.used.B, 9);
  assert.deepEqual([...p.weeks[0].days.map((x) => x.who)].slice(0, 4), ["A", "B", "A", "B"]);
});
test("단기 육아휴직은 평일이 가장 많은 주에 이어서 넣고 두 사람이 겹치지 않는다", () => {
  const p = SB.plan({ ranges: [R("2026-12-31", "2027-02-01")], la: 1, lb: 2 });
  assert.equal(p.leaves[0].days, 5); assert.equal(p.leaves[1].days, 10); assert.equal(p.covered, 15);
  assert.ok(p.leaves.every((l) => N.W(l.start) === 1));
});
test("설 연휴 주는 피한다", () => {
  const p = SB.plan({ ranges: [R("2027-02-05", "2027-03-02")], la: 1 });
  assert.equal(p.leaves[0].days, 5);
});
test("입력 검사", () => {
  assert.ok(SB.validate([{ last: null, first: d("2027-02-01") }]).length);
  assert.ok(SB.validate([R("2027-02-01", "2027-01-01")]).length);
  assert.ok(SB.validate([R("2026-12-31", "2027-12-31")]).length);
  assert.ok(SB.validate([R("2026-12-31", "2027-02-01"), R("2027-01-10", "2027-03-02")]).length);
  assert.equal(SB.validate([R("2026-12-31", "2027-02-01"), R("2027-02-10", "2027-03-02")]).length, 0);
});
test("나이스 일정 해석: 봄방학 있는 학교 / 3월까지 쉬는 학교 / 자료 없음", () => {
  const e = (x) => x.map(([AA_YMD, EVENT_NM]) => ({ AA_YMD, EVENT_NM }));
  assert.deepEqual(parseEvents(e([["20261225", "성탄절"], ["20261231", "방학식"], ["20270201", "개학식"], ["20270210", "졸업식 및 종업식"], ["20270302", "시업식"]])), { w1: "2026-12-31", w2: "2027-02-01", s1: "2027-02-10", s2: "2027-03-02" });
  assert.deepEqual(parseEvents(e([["20270107", "겨울방학식, 졸업식"], ["20270302", "입학식"]])), { w1: "2027-01-07", w2: "2027-03-02" });
  assert.deepEqual(parseEvents(e([["20261225", "성탄절"]])), {});
});
// 2026-12-02 실제 세종 초등학교 일정 모양: 방학식 행사 없이 방학 기간을 날마다 "겨울방학"으로 적는다
const days = (from, to, name = "겨울방학", weekdaysOnly = false) => {
  const out = [];
  for (let t = Date.parse(from + "T00:00:00Z"); t <= Date.parse(to + "T00:00:00Z"); t += 864e5) {
    const d = new Date(t); if (weekdaysOnly && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) continue;
    out.push({ AA_YMD: d.toISOString().slice(0, 10).replace(/-/g, ""), EVENT_NM: name });
  }
  return out;
};
test("나이스 일정 해석: 방학 기간만 날마다 적은 학교", () => {
  const ev = (ymd, n) => ({ AA_YMD: ymd, EVENT_NM: n });
  // 가득초 모양: 1/5 종업식·졸업식, 1/6~2/28 겨울방학 → 3월 첫 평일(3/1 삼일절 제외)
  assert.deepEqual(parseEvents([ev("20270105", "졸업식"), ev("20270105", "종업식"), ...days("2027-01-06", "2027-02-28")]), { w1: "2027-01-05", w2: "2027-03-02" });
  // 가락초 모양: 방학이 2/26(금)에 끝나도 다음 등교는 3/2
  assert.deepEqual(parseEvents([ev("20270105", "종업식"), ...days("2027-01-06", "2027-02-26")]), { w1: "2027-01-05", w2: "2027-03-02" });
  // 종업식 표시 없이 방학 날만 있고 주말은 빠진 학교 → 방학 첫날 전 평일
  assert.deepEqual(parseEvents(days("2027-01-06", "2027-02-26", "학년말방학", true)), { w1: "2027-01-05", w2: "2027-03-02" });
  // 상야분교장 모양: 방학식·종업식·졸업식이 같은 날이고 방학 날은 안 적음 → 학년이 끝났으니 3월 첫 등교
  assert.deepEqual(parseEvents([ev("20261231", "종업식"), ev("20261231", "겨울방학식"), ev("20261231", "졸업식")]), { w1: "2026-12-31", w2: "2027-03-02" });
  // 대전갑천초 모양(12-16 확인): 12/7 종업식, 12/8부터 학년말방학 → 12월 초에 학년을 마친 학교
  assert.deepEqual(parseEvents([ev("20261207", "종업식"), ...days("2026-12-08", "2027-02-28", "학년말방학")]), { w1: "2026-12-07", w2: "2027-03-02" });
  // 고산초 모양(12-16 확인): 겨울방학 사이 하루를 "여름방학"으로 잘못 적음 → 한 방학으로 본다
  const gosan = days("2027-01-07", "2027-02-26").map((r) => r.AA_YMD === "20270211" ? { ...r, EVENT_NM: "여름방학" } : r);
  assert.deepEqual(parseEvents([ev("20270106", "겨울방학식"), ...gosan]), { w1: "2027-01-06", w2: "2027-03-02" });
  // 추자초 신양분교장 모양: 방학 중 수요일만 빠짐(하루 등교) → 한 방학으로 본다
  const wedOff = days("2027-01-08", "2027-02-26").filter((r) => new Date(`${r.AA_YMD.slice(0, 4)}-${r.AA_YMD.slice(4, 6)}-${r.AA_YMD.slice(6)}T00:00:00Z`).getUTCDay() !== 3);
  assert.deepEqual(parseEvents([ev("20270107", "수료식 및 졸업식"), ...wedOff]), { w1: "2027-01-07", w2: "2027-03-02" });
  // 봄방학 있는 학교: 1/1~1/31 겨울방학, 2/1 등교, 2/13~2/28 봄방학 → 종업식은 2/12(금)
  assert.deepEqual(parseEvents([...days("2027-01-01", "2027-01-31"), ...days("2027-02-13", "2027-02-28", "봄방학")]), { w1: "2026-12-31", w2: "2027-02-01", s1: "2027-02-12", s2: "2027-03-02" });
});
test("지역별 집계: 가장 많은 방학식·개학 날, 봄방학 비율", () => {
  const S = (w1, w2, s1) => ({ n: "가", g: "", w1, w2, ...(s1 ? { s1, s2: "2027-03-02" } : {}) });
  const r = regionStats([S("2026-12-30", "2027-01-25", "2027-02-10"), S("2026-12-30", "2027-01-25", "2027-02-10"), S("2026-12-31", "2027-03-02")]);
  assert.deepEqual(r, { count: 3, w1: { d: "2026-12-30", pct: 67 }, w2: { d: "2027-01-25", pct: 67 }, spring: 67 });
  // 수가 같으면 이른 날, 한 곳이라도 다르면 100%라고 쓰지 않는다
  const many = Array.from({ length: 999 }, () => S("2026-12-31", "2027-03-02"));
  assert.equal(regionStats([...many, S("2026-12-30", "2027-02-01")]).w2.pct, 99);
  assert.equal(regionStats([S("2026-12-31", "2027-03-02"), S("2026-12-30", "2027-03-02")]).w1.d, "2026-12-30");
  assert.equal(regionStats([S("2026-12-31", "2027-03-02")]).w2.pct, 100);
});
test("방학 페이지: 지역 표 17줄이 실제 학교 자료와 같다", () => {
  const html = readFileSync("docs/school-break/index.html", "utf8");
  const meta = JSON.parse(readFileSync("docs/assets/school/meta.json", "utf8"));
  const md = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
  for (const o of meta.offices) {
    const r = regionStats(JSON.parse(readFileSync(`docs/assets/school/${o.c}.json`, "utf8")));
    assert.ok(html.includes(`<td>${o.n}</td><td>${md(r.w1.d)} (${r.w1.pct}%)</td><td>${md(r.w2.d)} (${r.w2.pct}%)</td><td>${r.spring}%</td>`), o.n);
  }
  assert.match(html, /<title>[^<]*겨울방학 기간[^<]*개학일/);
});
