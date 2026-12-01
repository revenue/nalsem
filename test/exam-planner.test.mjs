import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { EXAM_IDS } from "../src/calculators/exam-planner.mjs";
const ctx = { console, TextEncoder }; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["vendor/korean-lunar-calendar.min.js", "calc.js", "exam-planner.js"]) vm.runInContext(readFileSync(`docs/assets/${f}`, "utf8"), ctx);
const { N, EP } = ctx, d = (s) => N.parseISO(s);
test("일정: 화면 목록과 같고 접수 < 시험 < 발표 순서", () => {
  assert.deepEqual([...EP.EXAMS.map((e) => e.id)].sort(), [...EXAM_IDS].sort());
  for (const e of EP.EXAMS) { assert.ok(e.a1 <= e.a2 && e.a2 < e.t1 && e.t1 <= e.t2 && (!e.r || e.r > e.t2), e.id); for (const k of ["a1", "a2", "t1", "t2"]) assert.ok(d(e[k]), e.id + k); }
});
test("공고에 적힌 요일과 맞다", () => {
  const w = (id, k) => N.WEEK[N.W(d(EP.EXAMS.find((e) => e.id === id)[k]))];
  assert.equal(w("g1w", "a1"), "월"); assert.equal(w("g1w", "t1"), "금"); assert.equal(w("g3p", "t1"), "토"); assert.equal(w("f2w", "a2"), "금"); assert.equal(w("f4p", "t2"), "수"); assert.equal(w("k83", "t1"), "일"); assert.equal(w("k86", "a1"), "화"); assert.equal(w("t141", "t1"), "토"); assert.equal(w("g1p", "r"), "금");
});
test("설명 카드 예: 주 18시간, 120시간은 약 7주", () => { const r = EP.plan({ start: d("2026-12-07"), exam: d("2027-02-08"), total: 120, wd: 2, we: 4, off: [], review: 7 }); assert.equal(r.span, 63); assert.equal(r.cap, 8 * 18); assert.ok(r.enough); assert.ok(120 / 18 > 6 && 120 / 18 < 7); });
test("모자랄 때와 쉬는 요일", () => {
  const r = EP.plan({ start: d("2027-01-04"), exam: d("2027-01-18"), total: 100, wd: 2, we: 4, off: [0], review: 0 });
  assert.equal(r.cap, 2 * (10 + 4)); assert.ok(!r.enough); assert.equal(r.short, 72); assert.equal(r.studyDays, 12);
});
test("여유 있을 때 주별 합은 전체 시간과 같다", () => { const r = EP.plan({ start: d("2027-01-04"), exam: d("2027-03-01"), total: 60, wd: 2, we: 4, off: [], review: 7 }); assert.ok(Math.abs(r.weeks.reduce((s, w) => s + w.hours, 0) - 60) < 1e-9); assert.ok(Math.abs(r.weeks.filter((w) => w.hours).at(-1).end - 60) < 1e-9); });
test("경계: 하루 전, 시간 0, 잘못된 날짜", () => {
  const r = EP.plan({ start: d("2027-01-04"), exam: d("2027-01-05"), total: 1, wd: 2, we: 2, review: 9 }); assert.equal(r.review, 0); assert.ok(r.enough);
  const z = EP.plan({ start: d("2027-01-04"), exam: d("2027-01-08"), total: 1, wd: 0, we: 0, review: 0 }); assert.equal(z.needPerDay, Infinity); assert.ok(!z.enough);
  assert.ok(EP.plan({ start: d("2027-01-05"), exam: d("2027-01-05"), total: 1, wd: 1, we: 1 }).error); assert.ok(EP.plan({ start: d("2027-01-05"), exam: d("2030-01-05"), total: 1, wd: 1, we: 1 }).error);
});
test("달력 파일 형식", () => {
  const s = EP.ics([{ date: d("2027-01-18"), end: d("2027-01-21"), title: "기사, 접수; 아주 긴 제목을 넣어 줄이 일흔다섯 바이트를 넘도록 만들어 접히는지 봅니다", note: "a\nb" }], "20261202T000000Z");
  assert.ok(s.startsWith("BEGIN:VCALENDAR\r\n") && s.endsWith("END:VCALENDAR\r\n")); assert.ok(s.includes("DTSTART;VALUE=DATE:20270118") && s.includes("DTEND;VALUE=DATE:20270122")); assert.ok(s.includes("기사\\, 접수\\;")); assert.ok(s.includes("a\\nb"));
  for (const l of s.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
});
