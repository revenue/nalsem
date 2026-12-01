import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { parseEvents } from "../tools/school-events.mjs";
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
