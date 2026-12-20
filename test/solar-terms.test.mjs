// 24절기 자료 검증: 한국천문연구원 달력자료 원본 값, 순서, 간격, 해마다 움직임. `npm test`
import test from "node:test";
import assert from "node:assert/strict";
import { DATA, rows, YEARS } from "../src/calculators/solar-terms.mjs";

const NAMES = "소한 대한 입춘 우수 경칩 춘분 청명 곡우 입하 소만 망종 하지 소서 대서 입추 처서 백로 추분 한로 상강 입동 소설 대설 동지".split(" ");
const ms = (y, r) => Date.UTC(y, r[1] - 1, r[2], r[3], r[4]);

test("2026~2028 세 해, 해마다 24개가 소한부터 순서대로", () => {
  assert.equal(YEARS.join(), "2026,2027,2028");
  for (const y of YEARS) assert.equal(DATA[y].map((r) => r[0]).join(" "), NAMES.join(" "), String(y));
});

test("한국천문연구원 2027년 달력자료 원본과 같다 (표본)", () => {
  const g = (n) => DATA[2027].find((r) => r[0] === n).slice(1).join(",");
  assert.equal(g("소한"), "1,5,23,10");
  assert.equal(g("입춘"), "2,4,10,46");
  assert.equal(g("춘분"), "3,21,5,25");
  assert.equal(g("하지"), "6,21,23,11");
  assert.equal(g("추분"), "9,23,15,2");
  assert.equal(g("동지"), "12,22,11,42");
});

test("절기 사이 간격은 14.7~15.8일 (황경 15도)", () => {
  for (const y of YEARS) for (let i = 1; i < 24; i++) {
    const d = (ms(y, DATA[y][i]) - ms(y, DATA[y][i - 1])) / 864e5;
    assert.ok(d > 14.7 && d < 15.8, `${y} ${DATA[y][i - 1][0]}→${DATA[y][i][0]} ${d.toFixed(2)}일`);
  }
});

test("같은 절기는 이듬해 약 365.24일 뒤 (±0.1일)", () => {
  for (let k = 1; k < YEARS.length; k++) for (let i = 0; i < 24; i++) {
    const d = (ms(YEARS[k], DATA[YEARS[k]][i]) - ms(YEARS[k - 1], DATA[YEARS[k - 1]][i])) / 864e5;
    assert.ok(Math.abs(d - 365.2422) < 0.1, `${NAMES[i]} ${YEARS[k - 1]}→${YEARS[k]} ${d.toFixed(3)}`);
  }
});

test("rows: 황경과 음력", () => {
  const r = rows(2027);
  assert.equal(r[0].lon, 285);
  assert.equal(r.find((x) => x.name === "춘분").lon, 0);
  assert.equal(r.find((x) => x.name === "하지").lon, 90);
  assert.equal(r.find((x) => x.name === "입춘").lunar, "12.28"); // 2027-02-04 = 음력 2026년 12월 28일
});
