// 설 연휴 계산 검증: 공표된 설날 날짜(한국천문연구원 음양력)와 대체공휴일, 연차 붙이기 손계산과 대조. `npm test`
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seolLadder, seolBase, SUMMARY } from "../src/calculators/seollal.mjs";

const iso = (t) => t.toISOString().slice(0, 10);

test("설날 양력 날짜 2027~2030", () => {
  assert.deepEqual([2027, 2028, 2029, 2030].map((y) => iso(seolBase(y).seol)), ["2027-02-07", "2028-01-27", "2029-02-13", "2030-02-03"]);
});

test("2027 설 연휴: 2-6(토)~2-9(화) 4일, 2-9는 대체공휴일", () => {
  const b = seolBase(2027);
  assert.equal(b.days.map(iso).join(), "2027-02-06,2027-02-07,2027-02-08,2027-02-09");
  const s = seolLadder(2027);
  assert.equal(s[0].leave, 0);
  assert.equal(s[0].total, 4);
  assert.equal(SUMMARY.base.total, 4);
});

test("2027 연차 3일(2-10~12)이면 2-6~2-14 9일", () => {
  const w = seolLadder(2027).find((x) => x.leave === 3);
  assert.equal(w.total, 9);
  assert.equal(iso(w.start), "2027-02-06");
  assert.equal(iso(w.end), "2027-02-14");
  assert.equal(w.leaveDays.map(iso).join(), "2027-02-10,2027-02-11,2027-02-12");
});

test("사다리는 연차가 늘수록 더 길다", () => {
  for (const y of [2027, 2028, 2029, 2030]) {
    const s = seolLadder(y);
    assert.ok(s.length >= 2, String(y));
    for (let i = 1; i < s.length; i++) { assert.ok(s[i].leave > s[i - 1].leave); assert.ok(s[i].total > s[i - 1].total); }
  }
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
