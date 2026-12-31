// 2027 4대보험 계산기(docs/assets/insurance-calc.js) 검증. `npm test`
// 요율·끝수 규칙은 test/alba-pay-engine.test.mjs 가 원본으로 검사한다. 여기서는 페이지가 엔진을
// 맞게 부르는지(비과세 차감, 가입 조건, 고용보험 요율 선택, 산재)와 손계산 숫자를 대조한다.
// 손계산: 연금 5%(기준소득월액 천 원 미만 절사, 하한 41만·상한 659만), 건강 3.595% 10원 미만 버림,
// 장기요양 = 건강 × 13.90% 10원 미만 버림, 고용 근로자 1.0%(2026년 12월까지 0.9%) / 사업주 +0.25%.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { insure, EXAMPLE, R } from "../docs/assets/insurance-calc.js";

test("기준 요율: 연금 5%, 건강 3.595%, 고용 2027년 1.0%·2026년 0.9%", () => {
  assert.equal(R.pensionEmployee, 0.05);
  assert.equal(R.healthEmployee, 0.03595);
  assert.equal(R.employmentCurrent, 0.009);
  assert.equal(R.employmentProposal, 0.01);
});

test("예시: 월 300만 원", () => {
  const r = insure(EXAMPLE);
  assert.deepEqual(r.employee, { pension: 150000, health: 107850, employment: 30000, ltc: 14990, total: 302840 });
  assert.deepEqual(r.employer, { pension: 150000, health: 107850, employment: 37500, accident: 0, ltc: 14990, total: 310340 });
  assert.equal(r.afterInsurance, 2697160);
  assert.equal(r.ownerCost, 3310340);
});

test("2027 최저 월급 2,236,300원: 연금 기준소득월액 2,236,000원", () => {
  const r = insure({ ...EXAMPLE, pay: 2236300 });
  assert.equal(r.pensionBase, 2236000);
  assert.equal(r.employee.pension, 111800);
  assert.equal(r.employee.health, 80390); // 80,394.985
  assert.equal(r.employee.ltc, 11170); // 80,390 × 0.139 = 11,174.21
  assert.equal(r.employee.employment, 22360); // 22,363
  assert.equal(r.employee.total, 225720);
  assert.equal(r.employer.employment, 27950); // 2,236,300 × 1.25% = 27,953.75
});

test("월 800만 원: 연금은 상한 659만 원 기준 329,500원", () => {
  const r = insure({ ...EXAMPLE, pay: 8000000 });
  assert.equal(r.pensionBase, 6590000);
  assert.equal(r.employee.pension, 329500);
  assert.equal(r.pensionCapped, true);
  assert.equal(r.employee.health, 287600);
});

test("월 30만 원: 연금은 하한 41만 원 기준 20,500원", () => {
  const r = insure({ ...EXAMPLE, pay: 300000 });
  assert.equal(r.pensionBase, 410000);
  assert.equal(r.employee.pension, 20500);
  assert.equal(r.pensionFloored, true);
});

test("고용보험 2026년 12월 요율 0.9%를 고르면: 근로자 27,000원, 사업주 34,500원", () => {
  const r = insure({ ...EXAMPLE, emp: "current" });
  assert.equal(r.employee.employment, 27000);
  assert.equal(r.employer.employment, 34500);
});

test("비과세 20만 원은 보험료 계산에서 빠진다", () => {
  const r = insure({ ...EXAMPLE, pay: 3200000, nonTax: 200000 });
  assert.equal(r.base, 3000000);
  assert.equal(r.employee.total, 302840);
  assert.equal(r.afterInsurance, 3200000 - 302840);
});

test("주 15시간 미만: 연금·건강 없음, 고용은 3개월 이상이면 가입", () => {
  const a = insure({ ...EXAMPLE, pay: 600000, over15: false, months3: false });
  assert.equal(a.employee.total, 0);
  assert.equal(a.employer.total, 0);
  const b = insure({ ...EXAMPLE, pay: 600000, over15: false, months3: true });
  assert.equal(b.employee.pension, 0);
  assert.equal(b.employee.health, 0);
  assert.equal(b.employee.employment, 6000);
  assert.equal(b.employer.employment, 7500);
});

test("2027년 가입 기준: 짧게·3개월 미만 일해도 월 보수 80만 원 이상이면 고용보험, 2026년 요율을 고르면 옛 기준", () => {
  const short = { ...EXAMPLE, over15: false, months3: false };
  assert.equal(insure({ ...short, pay: 800000 }).employee.employment, 8000);
  assert.equal(insure({ ...short, pay: 800000 }).employee.health, 0);
  assert.equal(insure({ ...short, pay: 799000 }).employee.employment, 0);
  assert.equal(insure({ ...short, pay: 900000, nonTax: 200000 }).employee.employment, 0); // 보수 70만 원
  assert.equal(insure({ ...short, pay: 900000, emp: "current" }).employee.employment, 0);
  assert.equal(insure({ ...EXAMPLE, months3: false, pay: 750000 }).employee.employment, 0); // 3개월 미만, 80만 원 미만
  assert.equal(insure({ ...EXAMPLE, months3: true, pay: 750000 }).employee.employment, 7500);
});

test("산재 0.7%는 사업주만 21,000원", () => {
  const r = insure({ ...EXAMPLE, accidentPct: 0.7 });
  assert.equal(r.employer.accident, 21000);
  assert.equal(r.employer.total, 331340);
  assert.equal(r.employee.total, 302840);
});

test("입력 오류", () => {
  assert.ok(insure({ ...EXAMPLE, pay: 0 }).error);
  assert.ok(insure({ ...EXAMPLE, nonTax: 3000000 }).error);
  assert.ok(insure({ ...EXAMPLE, accidentPct: 30 }).error);
});

// 2027 비교 페이지(insurance-2027-change): 2026년 12월 → 2027년 1월 근로자 공제 차이를 손 계산과 맞춘다
test("2027 비교: 월급 300만 원은 국민연금 +7,500, 장기요양 +820, 고용보험 +3,000 = +11,320원", async () => {
  const { changeRow, eeTotal } = await import("../src/calculators/insurance.mjs");
  const before = eeTotal(3_000_000, { y2026: true }), after = eeTotal(3_000_000);
  assert.equal(before.pension, 142_500); assert.equal(after.pension, 150_000);
  assert.equal(before.health, after.health);
  assert.equal(before.ltc, 14_170); assert.equal(after.ltc, 14_990);
  assert.equal(before.employment, 27_000); assert.equal(after.employment, 30_000);
  assert.equal(changeRow(3_000_000).diff, 11_320);
  assert.equal(changeRow(3_000_000).empDiff, 3_000);
});
test("2027 비교: 659만 원 넘으면 국민연금 증가분이 상한에서 멈춤", async () => {
  const { eeTotal } = await import("../src/calculators/insurance.mjs");
  const d = (p) => eeTotal(p).pension - eeTotal(p, { y2026: true }).pension;
  assert.equal(d(7_000_000), d(6_590_000));
});

test("건강보험 상·하한: 2027년 고시 값(제2026-280호, 근로자 10,080원~4,715,790원)을 쓰고, 페이지가 그 사실을 밝힌다", () => {
  assert.equal(R.healthPremiumMinTotal / 2, 10080);
  assert.equal(R.healthPremiumMaxTotal / 2, 4715790);
  assert.equal(insure({ ...EXAMPLE, pay: 100000000 }).employee.health, 3595000); // 입력 한도 1억 원은 상한 아래
  assert.equal(insure({ ...EXAMPLE, pay: 200000 }).employee.health, 10080); // 200,000 × 3.595% = 7,190원 → 하한
  const h = readFileSync(new URL("../docs/insurance/index.html", import.meta.url), "utf8");
  assert.match(h, /보험료 상·하한\(근로자 몫 월 10,080원~4,715,790원\)은 2027년 1월분부터 적용되는 고시 값이에요/);
});

test("고용보험 공포 반영: 공포 전 문구가 남지 않고 근거 번호가 있음 (2026-12-31)", async () => {
  const { readFileSync } = await import("node:fs");
  for (const k of ["insurance", "insurance-2027-change", "alba-pay", "daily-worker-tax"]) {
    const h = readFileSync(new URL(`../docs/${k}/index.html`, import.meta.url), "utf8");
    assert.ok(!/국무회의|공포는 아직|공포 확인|공포는 확인하지/.test(h), k);
    assert.ok(h.includes("공포"), k);
    if (k !== "daily-worker-tax") assert.ok(h.includes("제37053호") && h.includes("제37052호"), k);
  }
});
