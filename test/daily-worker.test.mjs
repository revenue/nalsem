// 2027 일용직 세금 계산기(docs/assets/daily-worker-calc.js) 검증. `npm test`
// 기대값: 소득세법 제47조②(1일 15만 원 공제)·제129조①4호(6%)·제59조③(55% 세액공제)·제86조(1,000원 미만 부징수) 손계산.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dailyWorker, zeroTaxLimit, EXAMPLE, DEDUCTION, EFFECTIVE_RATE } from "../docs/assets/daily-worker-calc.js";

const one = (h) => dailyWorker({ days: 1, payMode: "daily", emp: "current", ...h });

test("예시(일당 250,000원 × 5일, 날마다 지급): 하루 소득세 2,700·지방세 270·고용보험 2,500 → 1,222,650원", () => {
  const r = dailyWorker(EXAMPLE);
  assert.equal(DEDUCTION, 150000);
  assert.ok(Math.abs(EFFECTIVE_RATE - 0.027) < 1e-12);
  assert.equal(r.gross, 1250000);
  assert.equal(r.incomeTax, 13500); // (250,000 − 150,000) × 2.7% = 2,700 × 5
  assert.equal(r.localTax, 1350);
  assert.equal(r.employment, 12500); // 250,000 × 1.0% = 2,500 × 5
  assert.equal(r.deductions, 27350);
  assert.equal(r.net, 1222650);
  assert.equal(r.netPerDay, 244530);
  assert.equal(r.payments, 5);
});

test("일당 15만 원 이하는 소득세 0원, 고용보험만", () => {
  const r = one({ dailyWage: 150000 });
  assert.equal(r.incomeTax, 0);
  assert.equal(r.localTax, 0);
  assert.equal(r.underDeduction, true);
  assert.equal(r.employment, 1350);
  assert.equal(r.net, 148650);
});

test("소액 부징수: 하루씩 받으면 일당 187,000원까지 0원, 188,000원부터 1,020원", () => {
  assert.equal(zeroTaxLimit(), 187000);
  const a = one({ dailyWage: 187000 }); // 37,000 × 2.7% = 999원 → 0
  assert.equal(a.incomeTax, 0);
  assert.equal(a.taxFree, true);
  assert.equal(a.underDeduction, false);
  const b = one({ dailyWage: 188000 }); // 1,026 → 10원 미만 버림 1,020
  assert.equal(b.incomeTax, 1020);
  assert.equal(b.localTax, 100); // 102 → 100
});

test("지급 건 단위: 일당 170,000원 5일, 날마다 받으면 0원·모아서 받으면 2,700원", () => {
  const daily = dailyWorker({ dailyWage: 170000, days: 5, payMode: "daily", emp: "current" });
  const lump = dailyWorker({ dailyWage: 170000, days: 5, payMode: "lump", emp: "current" });
  assert.equal(daily.incomeTax, 0); // 하루 540원 < 1,000원
  assert.equal(lump.incomeTax, 2700); // 540 × 5
  assert.equal(lump.localTax, 270);
  assert.equal(lump.payments, 1);
  assert.equal(daily.employment, 7650); // 1,530 × 5
  assert.equal(lump.employment, 7650); // 850,000 × 0.9%
  assert.equal(lump.net, 850000 - 2700 - 270 - 7650);
});

test("10원 미만 버림은 지급 건마다: 일당 183,300원 3일", () => {
  // 하루 33,300 × 2.7% = 899.1원. 날마다: 0원. 모아서: 2,697.3 → 2,690원
  assert.equal(dailyWorker({ dailyWage: 183300, days: 3, payMode: "daily" }).incomeTax, 0);
  const lump = dailyWorker({ dailyWage: 183300, days: 3, payMode: "lump" });
  assert.equal(lump.incomeTax, 2690);
  assert.equal(lump.localTax, 260); // 269 → 260
});

test("고용보험: 2027년 1.0%, 공제 안 함", () => {
  assert.equal(one({ dailyWage: 250000, emp: "proposal" }).employment, 2500);
  const r = one({ dailyWage: 250000, insured: false });
  assert.equal(r.employment, 0);
  assert.equal(r.net, 250000 - 2700 - 270);
});

test("8일 이상이면 국민연금·건강보험 안내 표시", () => {
  assert.equal(dailyWorker({ ...EXAMPLE, days: 7 }).manyDays, false);
  assert.equal(dailyWorker({ ...EXAMPLE, days: 8 }).manyDays, true);
});

test("입력 오류", () => {
  assert.ok(dailyWorker({ ...EXAMPLE, dailyWage: 0 }).error);
  assert.ok(dailyWorker({ ...EXAMPLE, dailyWage: 10000001 }).error);
  assert.ok(dailyWorker({ ...EXAMPLE, days: 0 }).error);
  assert.ok(dailyWorker({ ...EXAMPLE, days: 32 }).error);
  assert.ok(dailyWorker({ ...EXAMPLE, days: 2.5 }).error);
});

test("페이지: 폼·예시 금액·판매 링크·출처가 들어 있고 금액이 통계로 나가지 않음", () => {
  const h = readFileSync(new URL("../docs/daily-worker-tax/index.html", import.meta.url), "utf8");
  assert.ok(h.includes('id="dwf"') && h.includes("daily-worker-ui.js"));
  assert.ok(h.includes("1,222,650원"), "예시 5일 실수령액");
  assert.ok(h.includes("187,000원"), "소득세 0원 한도");
  assert.ok(h.includes('data-placement="promo"') && h.includes("suikster0.gumroad.com/l/horyty"));
  assert.ok(h.includes("소득세법 제47조"));
  const ui = readFileSync(new URL("../docs/assets/daily-worker-ui.js", import.meta.url), "utf8");
  assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon/.test(ui), "입력값을 저장·전송하지 않음");
});

// 화면 코드(daily-worker-ui.js)를 가짜 DOM으로 실제 실행해, 입력칸 글자가 계산까지 그대로 가는지 본다.
async function renderWith(days) {
  const el = (value = "", v) => ({ value, hidden: true, innerHTML: "", addEventListener() {}, querySelectorAll: () => [], querySelector: () => (v ? { dataset: { v } } : null) });
  const els = { dwf: el(), result: el(), "dw-wage": el("250,000"), "dw-days": el(days), "dw-mode": el("", "daily"), "dw-emp": el("", "current"), "dw-ins": el("", "yes") };
  const saved = { document: globalThis.document, window: globalThis.window };
  globalThis.document = { getElementById: (id) => els[id], addEventListener() {} };
  globalThis.window = (renderWith.window ||= {}); // 해석 함수(simple-vat.js)는 첫 창에 한 번만 붙는다
  try { await import(`../docs/assets/daily-worker-ui.js?days=${encodeURIComponent(days)}`); } finally { Object.assign(globalThis, saved); }
  return els.result.innerHTML;
}

test("화면: 일한 날 수에 소수점을 넣으면 점을 지워 25일로 계산하지 않고 입력 오류를 알린다", async () => {
  assert.match(await renderWith("5"), /1,223,900원/);
  for (const d of ["2.5", "0.5"]) {
    const html = await renderWith(d);
    assert.match(html, /1~31일로 넣어 주세요/, `${d}일`);
    assert.doesNotMatch(html, /실수령액/, `${d}일`);
  }
});

// 프리랜서 원천징수 3.3% → 2.2%: 소득세법 법률 제22151호(2026-12-22 공포) 제129조①3호·부칙 제16조 원문 대조 (2026-12-25)
test("2027년 지급분 프리랜서 원천징수 2.2%와 3.3%로 남는 예외를 적는다", () => {
  const page = (p) => readFileSync(new URL(`../docs/${p}/index.html`, import.meta.url), "utf8");
  const d = page("daily-worker-tax");
  for (const s of ["2027년 1월 1일부터 지급하는 돈은 대부분 2.2%", "보험모집·방문판매·음료품 배달과 일부 의료보건 용역은 3.3% 그대로", "부칙 제16조", "lsiSeq=292829"]) assert.ok(d.includes(s), s);
  assert.ok(page("simple-vat").includes("3.3%(2027년 1월 1일 지급분부터 대부분 2.2%)"));
});
