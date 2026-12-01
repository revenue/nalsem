import test from "node:test";
import assert from "node:assert/strict";
import { contract, needBreak, MIN, hm } from "../docs/assets/work-contract-calc.js";
const off = () => Array.from({ length: 7 }, () => ({ on: false, start: "", end: "", breakMin: 0 }));
const mk = (o, x = {}) => { const days = off(); Object.entries(o).forEach(([i, [s, e, b]]) => { days[i] = { on: true, start: s, end: e, breakMin: b }; }); return contract({ wage: 10700, days, restDay: 6, shopDays: 5, five: false, ...x }); };
test("요일별 시간이 다른 주 15시간: 월·수 3.5시간 + 토 8시간", () => {
  const r = mk({ 0: ["18:00", "22:00", 30], 2: ["18:00", "22:00", 30], 5: ["11:00", "20:00", 60] });
  assert.deepEqual(r.errors, []); assert.equal(r.weekly, 15); assert.ok(r.over15 && r.irregular);
  assert.equal(r.holiday.hours, 3); assert.equal(r.holiday.amount, 32100);
  assert.equal(r.month.hours, Math.round(18 * 365 / 84)); assert.equal(r.month.amount, 78 * 10700);
});
test("주 15시간 미만이면 주휴 없음", () => { const r = mk({ 0: ["18:00", "22:00", 30], 5: ["11:00", "20:00", 60] }); assert.equal(r.weekly, 11.5); assert.ok(!r.over15); assert.equal(r.holiday.amount, 0); assert.equal(r.elig.pension, false); });
test("같은 시간 5일이면 주 시간 ÷ 5", () => { const d = ["10:00", "14:30", 30]; const r = mk({ 0: d, 1: d, 2: d, 3: d, 4: d }); assert.equal(r.weekly, 20); assert.ok(!r.irregular); assert.equal(r.holiday.hours, 4); });
test("자정을 넘는 근무와 야간", () => { const r = mk({ 4: ["20:00", "02:00", 30], 5: ["20:00", "02:00", 30], 2: ["12:00", "17:00", 30] }); assert.equal(r.weekMin, 330 * 2 + 270); assert.ok(r.warns.some((w) => w.includes("밤 10시"))); });
test("법정 휴게: 4시간 30분, 8시간 1시간, 4시간 예외 안내", () => {
  assert.deepEqual([239, 240, 479, 480].map(needBreak), [0, 30, 30, 60]);
  assert.ok(mk({ 0: ["10:00", "14:00", 0] }).warns[0].includes("명시적으로 요청"));
  assert.ok(mk({ 0: ["10:00", "15:00", 0] }).warns[0].includes("30분 이상"));
  assert.ok(mk({ 0: ["10:00", "19:00", 30] }).warns[0].includes("60분 이상"));
});
test("막아야 하는 입력", () => {
  assert.ok(mk({ 0: ["10:00", "15:00", 30] }, { wage: MIN - 1 }).errors[0].includes("최저임금"));
  assert.ok(mk({}).errors.length); assert.ok(mk({ 0: ["10:00", "10:00", 0] }).errors.length); assert.ok(mk({ 0: ["", "15:00", 0] }).errors.length); assert.ok(mk({ 0: ["10:00", "11:00", 90] }).errors.length);
  const d = ["09:00", "18:00", 60]; assert.ok(mk({ 0: d, 1: d, 2: d, 3: d, 4: d, 5: d }).errors.some((e) => e.includes("40시간")));
  const s = ["09:00", "12:00", 0]; assert.ok(mk({ 0: s, 1: s, 2: s, 3: s, 4: s, 5: s, 6: s }).errors.some((e) => e.includes("주휴일")));
  assert.ok(mk({ 6: ["09:00", "18:00", 60], 5: ["09:00", "18:00", 60] }).errors.some((e) => e.includes("일요일")));
});
test("시간 표시", () => { assert.equal(hm(930), "15시간 30분"); assert.equal(hm(900), "15시간"); });
