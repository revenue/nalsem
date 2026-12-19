// 2027 연장·야간·휴일수당 계산기(docs/assets/overtime-pay-calc.js) 검증. `npm test`
// 기대값: 근로기준법 제56조(연장 50%, 야간 50%, 휴일 8시간 이내 50%·초과 100%) 손계산. 시급 10,700원.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { overtimePay, EXAMPLE, MIN_2027, MULTIPLIERS } from "../docs/assets/overtime-pay-calc.js";

const byKey = (r, k) => r.items.find((i) => i.key === k);

test("예시(시급 10,700원, 연장 10·야간 4·휴일 8시간): 160,500 + 21,400 + 128,400 = 310,300원", () => {
  const r = overtimePay(EXAMPLE);
  assert.equal(MIN_2027, 10700);
  assert.equal(byKey(r, "overtime").total, 160500); // 10 × 10,700 × 1.5
  assert.equal(byKey(r, "overtime").premium, 53500);
  assert.equal(byKey(r, "night").total, 21400); // 4 × 10,700 × 0.5, 기본 임금은 따로
  assert.equal(byKey(r, "night").base, 0);
  assert.equal(byKey(r, "holiday").total, 128400); // 8 × 10,700 × 1.5
  assert.equal(r.base, 192600);
  assert.equal(r.premium, 117700);
  assert.equal(r.total, 310300);
  assert.equal(r.belowMin, false);
  assert.equal(r.overLimit, false);
});

test("휴일 8시간 초과분은 2배: 2시간 → 42,800원", () => {
  const r = overtimePay({ ...EXAMPLE, overtimeHours: 0, nightHours: 0, holidayHours: 8, holidayOver8Hours: 2 });
  assert.equal(byKey(r, "holidayOver8").total, 42800);
  assert.equal(byKey(r, "holidayOver8").premium, 21400);
  assert.equal(r.total, 128400 + 42800);
});

test("5인 미만: 가산 없이 일한 시간분만 (연장 107,000 + 휴일 85,600, 야간 가산 0)", () => {
  const r = overtimePay({ ...EXAMPLE, scale: "under5" });
  assert.equal(r.five, false);
  assert.equal(r.premium, 0);
  assert.equal(byKey(r, "overtime").total, 107000);
  assert.equal(byKey(r, "night").total, 0);
  assert.equal(r.total, 192600);
});

test("월급제: 2,508,000원 ÷ 209시간 = 통상시급 12,000원, 연장 10시간 180,000원", () => {
  const r = overtimePay({ payType: "monthly", monthly: 2508000, weeklyHours: 40, overtimeHours: 10, scale: "5plus" });
  assert.equal(r.paidHours, 209);
  assert.equal(r.wage, 12000);
  assert.equal(r.total, 180000);
  assert.equal(r.items.length, 1);
});

test("월급제 단시간(주 20시간): 104시간으로 나눔", () => {
  const r = overtimePay({ payType: "monthly", monthly: 1248000, weeklyHours: 20, overtimeHours: 2, scale: "5plus" });
  assert.equal(r.paidHours, 104);
  assert.equal(r.wage, 12000);
  assert.equal(r.total, 36000);
});

test("소수 시간과 반올림: 시급 10,700원 연장 1.5시간 = 24,075원", () => {
  const r = overtimePay({ payType: "hourly", wage: 10700, overtimeHours: 1.5, scale: "5plus" });
  assert.equal(r.total, 16050 + 8025);
});

test("배율표: 조합별 배율이 계산과 일치", () => {
  const m = Object.fromEntries(MULTIPLIERS);
  const w = 10000, one = (h) => overtimePay({ payType: "hourly", wage: w, scale: "5plus", ...h });
  assert.equal(one({ overtimeHours: 1 }).total / w, m["연장근로"]);
  assert.equal(one({ overtimeHours: 1, nightHours: 1 }).total / w, m["연장 + 야간"]);
  assert.equal(one({ holidayHours: 1 }).total / w, m["휴일근로 (8시간 이내)"]);
  assert.equal(one({ holidayHours: 1, nightHours: 1 }).total / w, m["휴일 + 야간"]);
  assert.equal(one({ holidayOver8Hours: 1 }).total / w, m["휴일근로 (8시간 초과)"]);
  assert.equal(one({ holidayOver8Hours: 1, nightHours: 1 }).total / w, m["휴일 8시간 초과 + 야간"]);
  assert.equal((w + one({ nightHours: 1 }).total) / w, m["야간근로 (22~06시)"]); // 기본 임금 1배 + 가산 0.5배
});

test("경고: 최저임금 미만 시급, 연장 한도(한 달 약 52시간) 초과", () => {
  assert.equal(overtimePay({ ...EXAMPLE, wage: 10320 }).belowMin, true);
  assert.equal(overtimePay({ ...EXAMPLE, overtimeHours: 52 }).overLimit, false);
  assert.equal(overtimePay({ ...EXAMPLE, overtimeHours: 53 }).overLimit, true);
});

test("입력 오류", () => {
  assert.ok(overtimePay({ ...EXAMPLE, wage: 0 }).error);
  assert.ok(overtimePay({ ...EXAMPLE, overtimeHours: 0, nightHours: 0, holidayHours: 0 }).error);
  assert.ok(overtimePay({ ...EXAMPLE, payType: "monthly", monthly: 0 }).error);
  assert.ok(overtimePay({ ...EXAMPLE, payType: "monthly", weeklyHours: 41 }).error);
  assert.ok(overtimePay({ ...EXAMPLE, overtimeHours: 401 }).error);
});

test("페이지: 폼·예시 금액·판매 링크·출처가 들어 있고 금액이 통계로 나가지 않음", () => {
  const h = readFileSync(new URL("../docs/overtime-pay/index.html", import.meta.url), "utf8");
  assert.ok(h.includes('id="otf"') && h.includes("overtime-pay-ui.js"));
  assert.ok(h.includes("310,300원"), "예시 합계");
  assert.ok(h.includes('data-placement="promo"') && h.includes("suikster0.gumroad.com/l/horyty"));
  assert.ok(h.includes("근로기준법 제56조"));
  const ui = readFileSync(new URL("../docs/assets/overtime-pay-ui.js", import.meta.url), "utf8");
  assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon/.test(ui), "입력값을 저장·전송하지 않음");
});

test("숨긴 입력칸: .field 의 display:grid 가 hidden 속성을 덮지 않게 하는 CSS가 있음 (시급·월급 전환)", () => {
  const css = readFileSync(new URL("../docs/assets/site.css", import.meta.url), "utf8");
  assert.match(css, /\.field\[hidden\]\s*\{\s*display:\s*none;?\s*\}/);
});
