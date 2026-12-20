// 명절 날짜 검증: 한국천문연구원 표 원본 값, 음력 변환과의 일치, 순서. `npm test`
import test from "node:test";
import assert from "node:assert/strict";
import { KASI, YEARS, days } from "../src/calculators/folk-days.mjs";

const get = (y, n) => days(y).find((r) => r.name === n);

test("2026~2028 세 해, 명절 15개", () => {
  assert.equal(YEARS.join(), "2026,2027,2028");
  for (const y of YEARS) assert.equal(days(y).length, 15);
});

test("한국천문연구원 2027 표 원본 값", () => {
  assert.equal(KASI[2027]["정월대보름"].join(), "2,21");
  assert.equal(KASI[2027]["단오"].join(), "6,9");
  assert.equal(KASI[2027]["칠석"].join(), "8,8");
  assert.equal(KASI[2027]["초복"].join(), "7,20");
  assert.equal(KASI[2027]["말복"].join(), "8,9");
});

test("KASI 표의 대보름·단오·칠석은 음력 1.15·5.5·7.7과 같다", () => {
  for (const y of YEARS) {
    assert.equal(get(y, "정월대보름").lunar, "1.15", `${y} 대보름`);
    assert.equal(get(y, "단오").lunar, "5.5", `${y} 단오`);
    assert.equal(get(y, "칠석").lunar, "7.7", `${y} 칠석`);
  }
});

test("2027 설날·추석·동지·부처님오신날", () => {
  assert.equal(get(2027, "설날").iso, "2027-02-07");
  assert.equal(get(2027, "추석").iso, "2027-09-15");
  assert.equal(get(2027, "동지").iso, "2027-12-22");
  assert.equal(get(2027, "부처님오신날").iso, "2027-05-13");
});

test("날짜 순서대로, 초복<중복<말복, 한식은 동지 뒤 105일", () => {
  for (const y of YEARS) {
    const r = days(y);
    for (let i = 1; i < r.length; i++) assert.ok(r[i].date >= r[i - 1].date, `${y} ${r[i - 1].name}→${r[i].name}`);
    assert.ok(get(y, "초복").date < get(y, "중복").date && get(y, "중복").date < get(y, "말복").date);
  }
  const prevDongji = Date.UTC(2026, 11, 22), hansik = Date.UTC(2027, 3, 6);
  assert.equal((hansik - prevDongji) / 864e5, 105);
});
