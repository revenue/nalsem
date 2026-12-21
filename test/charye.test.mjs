// 2027 설 차례상 비용 계산기(docs/assets/charye-calc.js) 검증. `npm test` (빌드 뒤)
// 기대값: aT 2026 설 조사 보도(뉴시스 2026-02-07) 품목군 금액과 손계산.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { charyeCost, GROUPS, SURVEY, formatWon, clampInputs, toManwonCeil } from "../docs/assets/charye-calc.js";

test("품목군 합계가 보도된 총액과 같다 (전통시장 185,313원, 대형유통 227,876원)", () => {
  assert.equal(GROUPS.reduce((s, g) => s + g.market, 0), 185313);
  assert.equal(GROUPS.reduce((s, g) => s + g.mart, 0), 227876);
  assert.deepEqual(SURVEY.total, { market: 185313, mart: 227876 });
  assert.equal(GROUPS.length, 6);
});

test("4인·상 1번·전 품목군: 100원 단위, 전통시장이 18.7% 덜 든다, 품목군마다 싼 곳 179,400원", () => {
  const r = charyeCost({ people: 4 });
  assert.equal(r.market, 185300);
  assert.equal(r.mart, 227900);
  assert.equal(r.diff, 42600);
  assert.equal(r.cheaper, "market");
  assert.equal(r.pct, 18.7);
  assert.equal(r.mix, 179400); // 과일만 대형마트(20,946)가 전통시장(26,816)보다 싸다
  assert.ok(r.allGroups);
});

test("6인은 4인 금액 × 1.5, 양가 2번이면 두 배", () => {
  const r6 = charyeCost({ people: 6, houses: 1 });
  assert.equal(r6.market, 278000); // 277,969.5
  assert.equal(r6.mart, 341800); // 341,814
  assert.equal(r6.mix, 269200); // 269,164.5
  const r2 = charyeCost({ people: 4, houses: 2 });
  assert.equal(r2.market, 370600);
  assert.equal(r2.mart, 455800);
});

test("품목군을 고르면 그 품목군만 더한다: 과일만이면 대형마트가 싸다", () => {
  const r = charyeCost({ people: 4, groups: ["fruit"] });
  assert.equal(r.rows.length, 1);
  assert.equal(r.market, 26800);
  assert.equal(r.mart, 20900);
  assert.equal(r.cheaper, "mart");
  assert.equal(r.allGroups, false);
  assert.equal(charyeCost({ people: 2, groups: ["fish"] }).rows[0].market, 9400); // 9,395.5
});

test("입력 범위: 빈칸은 4명, 1~20명, 상 1~3번, 품목군 0개는 오류", () => {
  assert.deepEqual(clampInputs({ people: "", houses: "" }).people, 4);
  assert.equal(clampInputs({ people: "0" }).people, 1);
  assert.equal(clampInputs({ people: "99" }).people, 20);
  assert.equal(clampInputs({ houses: "7" }).houses, 3);
  assert.deepEqual(clampInputs({ groups: ["fruit", "nope"] }).groups, ["fruit"]);
  assert.ok(charyeCost({ groups: [] }).error);
});

test("금액 표기·세뱃돈 칸 만 원 올림", () => {
  assert.equal(formatWon(185300), "18만 5,300원");
  assert.equal(formatWon(200000), "20만 원");
  assert.equal(formatWon(9400), "9,400원");
  assert.equal(toManwonCeil(185300), 19);
});

test("빌드된 페이지: 계산기 폼·2026 조사 기준 고지·쿠팡 묶음(대가 문구 먼저, data-aff-pick)·세뱃돈·연차 계산기 링크", () => {
  const h = readFileSync("docs/charye-cost/index.html", "utf8");
  assert.ok(h.includes('id="cyf"'));
  assert.ok(h.includes("/assets/charye-ui.js?v="));
  assert.ok(h.includes("2027년 설 조사는 아직 발표되지 않았어요"));
  assert.ok(h.includes("18만 5,313원") && h.includes("22만 7,876원"));
  const disc = h.indexOf("쿠팡 파트너스 활동의 일환"), link = h.indexOf("link.coupang.com");
  assert.ok(disc > 0 && link > disc, "대가 문구가 쿠팡 링크보다 먼저");
  for (const code of ["iYxOMGcj2y", "iYxNTzTdvw", "iYxLX4Cxj2"]) assert.ok(h.includes(`data-aff-pick data-aff-id="${code}"`), code);
  assert.ok(h.includes('href="/sebaetdon/"') && h.includes('href="/holiday-leave/"'));
  assert.ok(readFileSync("docs/sebaetdon/index.html", "utf8").includes('href="/charye-cost/"'));
  assert.ok(readFileSync("docs/holiday-leave/index.html", "utf8").includes('href="/charye-cost/"'));
  assert.ok(readFileSync("docs/sitemap.xml", "utf8").includes("/charye-cost/"));
});
