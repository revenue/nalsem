// 연말정산 엔진 검증 (docs/assets/tax.js). `npm test`
// 기대값은 손으로 계산했다. 계산 과정은 각 테스트 옆 주석. 세법 출처는 ventures/nalsem-dual-income/tax-rules.md (본부 저장소)
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const ctx = { console, URLSearchParams };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync("docs/assets/tax.js", "utf8"), ctx, { filename: "tax.js" });
const T = ctx.TAX;
assert.ok(T, "TAX 전역이 없음");
const J = (x) => JSON.parse(JSON.stringify(x)); // vm 컨텍스트 객체 비교용

let n = 0, failed = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { failed++; console.error("FAIL " + name + "\n  " + e.message); } };

// ── 1. 근로소득공제 (소득세법 제47조) ──
t("근로소득공제 구간 경계", () => {
  assert.equal(T.earnedIncomeDeduction(5_000_000), 3_500_000); // 70%
  assert.equal(T.earnedIncomeDeduction(15_000_000), 7_500_000); // 350만 + 1천만×40%
  assert.equal(T.earnedIncomeDeduction(45_000_000), 12_000_000); // 750만 + 3천만×15%
  assert.equal(T.earnedIncomeDeduction(50_000_000), 12_250_000); // 1,200만 + 500만×5%
  assert.equal(T.earnedIncomeDeduction(100_000_000), 14_750_000);
  assert.equal(T.earnedIncomeDeduction(300_000_000), 18_750_000); // 1,475만 + 2억×2%
  assert.equal(T.earnedIncomeDeduction(400_000_000), 20_000_000); // 한도 2천만
  assert.equal(T.earnedIncomeDeduction(0), 0);
});

// ── 2. 기본세율 (소득세법 제55조) ──
t("기본세율 구간 경계", () => {
  assert.equal(T.basicTax(0), 0);
  assert.equal(T.basicTax(14_000_000), 840_000);
  assert.equal(T.basicTax(30_000_000), 3_240_000); // 84만 + 1,600만×15%
  assert.equal(T.basicTax(50_000_000), 6_240_000);
  assert.equal(T.basicTax(88_000_000), 15_360_000);
  assert.equal(T.basicTax(150_000_000), 37_060_000);
  assert.equal(T.basicTax(300_000_000), 94_060_000);
  assert.equal(T.basicTax(500_000_000), 174_060_000);
  assert.equal(T.basicTax(1_000_000_000), 384_060_000);
});

// ── 3. 근로소득세액공제와 한도 (소득세법 제59조) ──
t("근로소득세액공제", () => {
  assert.equal(T.earnedIncomeCredit(1_000_000, 30_000_000), 550_000); // 55%
  assert.equal(T.earnedIncomeCredit(2_000_000, 33_000_000), 740_000); // 71.5만+21만=92.5만 → 한도 74만
  assert.equal(T.earnedIncomeCredit(3_000_000, 50_000_000), 660_000); // 한도 max(74만-1,700만×0.008, 66만)=66만
  assert.equal(T.earnedIncomeCredit(3_000_000, 40_000_000), 684_000); // 한도 74만-700만×0.008=68.4만
  assert.equal(T.earnedIncomeCredit(5_000_000, 80_000_000), 500_000); // 한도 50만
  assert.equal(T.earnedIncomeCredit(30_000_000, 120_000_000), 500_000); // 1.2억 이하 구간 하한 50만
  assert.equal(T.earnedIncomeCredit(30_000_000, 120_100_000), 450_000); // 50만-(10만×1/2)=45만
  assert.equal(T.earnedIncomeCredit(30_000_000, 200_000_000), 200_000); // 하한 20만
});

// ── 4. 자녀·출산 세액공제 (소득세법 제59조의2) ──
t("자녀세액공제·출산입양", () => {
  assert.equal(T.childCredit(0), 0);
  assert.equal(T.childCredit(1), 250_000);
  assert.equal(T.childCredit(2), 550_000);
  assert.equal(T.childCredit(3), 950_000);
  assert.equal(T.childCredit(4), 1_350_000);
  assert.equal(T.birthCredit([1]), 300_000);
  assert.equal(T.birthCredit([2, 3]), 1_200_000);
});

// ── 5. 신용카드 등 소득공제 (조세특례제한법 제126조의2) ──
t("카드: 25% 문턱은 신용카드분부터 뺀다", () => {
  // 총급여 4천만 → 문턱 1천만. 신용 1,500만(초과 500만×15%=75만) + 체크 500만×30%=150만 + 전통시장 100만×40%=40만 = 265만
  assert.equal(T.cardDeduction(40_000_000, { credit: 15_000_000, debit: 5_000_000, market: 1_000_000 }, 0).amount, 2_650_000);
  // 신용 800만은 전부 문턱에 들어가고, 남은 200만을 체크에서 뺀다 → 체크 300만×30% = 90만
  assert.equal(T.cardDeduction(40_000_000, { credit: 8_000_000, debit: 5_000_000, market: 0 }, 0).amount, 900_000);
  // 문턱 미만이면 0원
  assert.equal(T.cardDeduction(40_000_000, { credit: 9_000_000, debit: 0, market: 0 }, 0).amount, 0);
});
t("카드: 기본한도와 전통시장·대중교통 추가한도", () => {
  // 신용 2천만(1천만 초과×15%=150만) + 체크 1천만×30%=300만 + 시장 300만×40%=120만 = 570만
  // 기본한도 300만 초과분 270만 중 시장분 120만까지 추가 → 420만
  const r = T.cardDeduction(40_000_000, { credit: 20_000_000, debit: 10_000_000, market: 3_000_000 }, 0);
  assert.equal(r.raw, 5_700_000);
  assert.equal(r.amount, 4_200_000);
});

// ── 국세청 「2025년 연말정산 신고안내」(2025.12) 계산 사례와 대조 ──
t("국세청 사례: 근로소득공제(인쇄 p.95), 근로소득세액공제(p.162)", () => {
  assert.equal(T.earnedIncomeDeduction(33_800_000), 10_320_000);
  assert.equal(T.earnedIncomeCredit(900_000, 30_000_000), 495_000);
  assert.equal(T.earnedIncomeCredit(2_000_000, 60_000_000), 660_000);
});
t("국세청 사례1 신용카드(p.137~138): 총급여 6,800만 → 530만", () => {
  // 신용 3,200만(대중교통 200 포함) / 현금영수증 800만(전통시장 300 포함) / 체크 300만(문화체육 100 포함)
  const r = T.cardDeduction(68_000_000, { credit: 30_000_000, debit: 7_000_000, culture: 1_000_000, market: 5_000_000 }, 0);
  assert.equal(r.raw, 6_350_000);
  assert.equal(r.amount, 5_300_000);
});
t("국세청 종합사례(p.212~219): 카드 489.5만, 과세표준 36,285,000 → 산출 4,182,750, 근로소득세액공제 66만", () => {
  // 2025년 귀속 사례라 자녀 수 한도 상향 없이(kids 0) 대조
  const r = T.cardDeduction(65_400_000, { credit: 13_000_000, debit: 12_000_000, culture: 1_000_000, market: 5_000_000 }, 0);
  assert.equal(r.raw, 4_895_000);
  assert.equal(r.amount, 4_895_000);
  assert.equal(T.basicTax(36_285_000), 4_182_750);
  assert.equal(T.earnedIncomeCredit(4_182_750, 65_400_000), 660_000);
});
t("국세청 의료비 사례(p.177): 난임 제외 부분 103.5만 (+난임 30만 = 133.5만)", () => {
  // 그 외 부양가족 (550-300-100-100)+80+200 = 330만, 65세 이상·장애인 450만, 3% = 90만
  assert.equal(T.medicalCredit(30_000_000, { general: 3_300_000, special: 4_500_000 }), 1_035_000);
});
t("국세청 보험료 사례(p.172): 110만 → 12만", () => {
  assert.equal(T.personTax({ salary: 50_000_000, insurance: 1_100_000 }).credits.insurance, 120_000);
});
t("2026년 카드 기본한도: 자녀등 수에 따라 상향(조특법 제126조의2 ⑩)", () => {
  const big = { credit: 40_000_000 };
  assert.equal(T.cardDeduction(40_000_000, big, 0).amount, 3_000_000);
  assert.equal(T.cardDeduction(40_000_000, big, 1).amount, 3_500_000);
  assert.equal(T.cardDeduction(40_000_000, big, 3).amount, 4_000_000);
  assert.equal(T.cardDeduction(80_000_000, { credit: 60_000_000 }, 1).amount, 2_750_000);
});
t("2017년생 자녀: 문언 해석으로 계산하고 경고", () => {
  const r = T.optimize({ spouses: [{ salary: 60_000_000 }, { salary: 50_000_000 }], deps: [{ rel: "child", birthYear: 2017 }] });
  assert.ok(r.warnings.some((w) => /2017년생/.test(w)));
  assert.ok(r.usedUnverified.includes("kid2017"));
});

// ── 6. 의료비 세액공제 (소득세법 제59조의4 ②) ──
t("의료비: 3% 문턱은 일반 의료비부터, 700만 한도", () => {
  assert.equal(T.medicalCredit(40_000_000, { general: 2_000_000, special: 0 }), 120_000); // (200만-120만)×15%
  assert.equal(T.medicalCredit(40_000_000, { general: 500_000, special: 3_000_000 }), 345_000); // 300만-(120만-50만)=230만×15%
  assert.equal(T.medicalCredit(40_000_000, { general: 10_000_000, special: 0 }), 1_050_000); // 한도 700만×15%
  assert.equal(T.medicalCredit(40_000_000, { general: 1_000_000, special: 100_000 }), 0);
});

// ── 7. 사람 한 명 전체 계산 (손계산) ──
t("총급여 5천만, 부양가족 없음", () => {
  // 근로소득금액 3,775만. 4대보험 추정: 연금 4.75%=237.5만, 건강 3.595%=179.75만, 장기요양 179.75만×13.14%=23.6191만, 고용 0.9%=45만
  // 과세표준 3,775만-150만-237.5만-248.3691만 = 3,139.1309만 → 산출 84만+(1,739.1309만×15%)=344.8696만
  // 근로소득세액공제 66만 → 결정세액 278.8696만 (표준세액공제 쪽은 303.125만이라 특별공제 쪽 선택)
  const r = T.personTax({ salary: 50_000_000 });
  assert.equal(r.wageIncome, 37_750_000);
  assert.equal(r.calc, 3_448_696);
  assert.equal(r.decided, 2_788_696);
  assert.equal(r.local, 278_869);
  assert.equal(r.regime, "itemized");
});
t("총급여 0원·300만 원이면 세금 0원, 오류 없음", () => {
  for (const s of [0, 3_000_000]) { const r = T.personTax({ salary: s }); assert.equal(r.decided, 0); assert.ok(r.base >= 0); }
});

// ── 8. 배분 추천 (전수 계산) ──
const sp = (salary, extra = {}) => ({ salary, ...extra });
const child = (birthYear, extra = {}) => ({ rel: "child", birthYear, ...extra });

t("가구1 소득 차이 큰 부부: 10살 자녀는 고소득 쪽", () => {
  // 나 9천만(24% 구간) / 배우자 2,500만(결정세액 약 33만). 자녀를 배우자에게 올리면 자녀세액공제 25만이 결정세액에 걸려 일부 낭비
  const r = T.optimize({ spouses: [sp(90_000_000), sp(25_000_000)], deps: [child(2016)] });
  assert.equal(r.best.assign[0], 0);
  assert.ok(r.diffVsWorst > 200_000, "차이 " + r.diffVsWorst);
});
t("가구2 비슷한 부부: 맞바꾸면 대칭, 추천은 전수 최소", () => {
  const h = { spouses: [sp(50_000_000), sp(50_000_000)], deps: [child(2016), { rel: "parent", birthYear: 1955 }] };
  const r = T.optimize(h);
  for (const c of r.candidates) assert.ok(r.best.total <= c.total);
  const sw = T.optimize({ spouses: [h.spouses[1], h.spouses[0]], deps: h.deps });
  assert.equal(sw.best.total, r.best.total);
});
t("가구3 한쪽 결정세액 0원 근처: 12월 카드는 오히려 고소득 쪽 (통설과 반대)", () => {
  // 나 6천만, 1~11월 신용 1,200만(문턱 1,500만 미달). 배우자 1천만, 신용 500만(문턱 250만 초과), 결정세액 약 4.5만
  // 12월 500만: 나에게 쓰면 200만 초과×15%=30만 공제×15%≈4.5만 절감, 배우자에게 쓰면 결정세액이 거의 바닥이라 약 2만
  const r = T.optimize({ spouses: [sp(60_000_000, { card: { credit: 12_000_000 } }), sp(10_000_000, { card: { credit: 5_000_000 } })], deps: [], december: { amount: 5_000_000, kind: "credit" } });
  assert.equal(r.best.decRatio, 10);
  assert.ok(r.best.persons[1].decided >= 0);
});
t("가구3b zero-tax spouse: 자녀는 세금이 남은 쪽", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(14_000_000)], deps: [child(2016)] });
  assert.equal(r.best.assign[0], 0);
});
t("가구4 의료비 큰 가구: 배우자 본인 수술비 800만 예정은 나가 결제", () => {
  // 배우자 3천만은 결정세액 약 50만이 전부라 본인이 내면 공제(106.5만)가 다 쓰이지 못함. 나(7천만)가 내면 590만×15%=88.5만 전부 사용
  const r = T.optimize({ spouses: [sp(70_000_000), sp(30_000_000)], deps: [], plannedMedicalCouple: [0, 8_000_000] });
  const j = r.planned.findIndex((x) => x.who === "spouse" && x.k === 1); // plannedPayer 는 planned 목록 순서
  assert.equal(r.best.plannedPayer[j], 0);
  // 반대(배우자 본인 결제)일 때 배우자 결정세액은 0원이고 공제가 남아 사라진다
  const alt = r.candidates.find((c) => c.plannedPayer[j] === 1 && c.total === Math.min(...r.candidates.filter((x) => x.plannedPayer[j] === 1).map((x) => x.total)));
  assert.equal(alt.persons[1].decided, 0);
});
t("가구5 카드 문턱 근처: 12월 200만은 이미 문턱을 넘은 쪽", () => {
  // 둘 다 5천만(문턱 1,250만). 나 1,200만, 배우자 2천만. 나에게 쓰면 150만만 공제 대상, 배우자는 200만 전부
  const r = T.optimize({ spouses: [sp(50_000_000, { card: { credit: 12_000_000 } }), sp(50_000_000, { card: { credit: 20_000_000 } })], deps: [], december: { amount: 2_000_000, kind: "credit" } });
  assert.equal(r.best.decRatio, 0);
});
t("이미 낸 돈은 낸 사람에게 고정 (paid medical stays with payer)", () => {
  // 5살 자녀 의료비 300만을 이미 나가 냄. 둘 다 15% 구간. 자녀를 배우자에게 올리면 내가 낸 의료비를 아무도 공제 못 함(규칙 확인 결과에 따름)
  const h = { spouses: [sp(40_000_000), sp(60_000_000)], deps: [child(2021, { medical: { paid: [3_000_000, 0] } })] };
  const before = JSON.stringify(h);
  const r = T.optimize(h);
  assert.equal(JSON.stringify(h), before, "입력이 바뀌었다");
  for (const c of r.candidates) {
    // 어떤 배분에서도 배우자(1)의 의료비에 내가 낸 300만이 들어가지 않는다
    assert.equal(c.persons[1].medicalBase.general + c.persons[1].medicalBase.special, 0);
  }
  assert.equal(r.best.assign[0], 0);
  assert.ok(!r.reasons.some((x) => /옮기|명의로 바꾸|대신 공제/.test(x.text)));
});
t("카드 사용액도 낸 사람에게 고정", () => {
  const r = T.optimize({ spouses: [sp(50_000_000, { card: { credit: 20_000_000 } }), sp(50_000_000, { card: { credit: 1_000_000 } })], deps: [] });
  for (const c of r.candidates) { assert.equal(c.persons[0].cardUse.credit, 20_000_000); assert.equal(c.persons[1].cardUse.credit, 1_000_000); }
});
t("부양가족 없음: 카드 추천만", () => {
  const r = T.optimize({ spouses: [sp(50_000_000), sp(40_000_000)], deps: [], december: { amount: 1_000_000, kind: "debit" } });
  assert.deepEqual(J(r.best.assign), []);
  assert.ok(r.reasons.every((x) => x.kind === "card"));
});
t("나이 요건 밖 가족은 인적공제 배정 제외 + 안내", () => {
  const r = T.optimize({ spouses: [sp(50_000_000), sp(40_000_000)], deps: [{ rel: "parent", birthYear: 1970 }, child(2003)] });
  assert.equal(r.best.persons[0].personal + r.best.persons[1].personal, 3_000_000); // 본인 둘만
  assert.ok(r.warnings.some((w) => /나이/.test(w)));
});
t("나이 계산: 2026년 귀속 기준 출생연도", () => {
  assert.equal(T.depFlags({ rel: "child", birthYear: 2006 }).basic, true); // 20세
  assert.equal(T.depFlags({ rel: "child", birthYear: 2005 }).basic, false);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2005, disabled: true }).basic, true);
  assert.equal(T.depFlags({ rel: "parent", birthYear: 1966 }).basic, true); // 60세
  assert.equal(T.depFlags({ rel: "parent", birthYear: 1956 }).elderly, true); // 70세
  // 자녀세액공제 2026년 9세 이상(소득세법 부칙 제21548호 제2조②1), 2017년생은 같은 조 ③ 문언상 제외
  assert.equal(T.depFlags({ rel: "child", birthYear: 2016 }).kidCredit, true);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2017 }).kidCredit, false);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2017 }, { kid2017: true }).kidCredit, true);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2018 }).kidCredit, false);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2020 }).under6, true);
  assert.equal(T.depFlags({ rel: "child", birthYear: 2019 }).under6, true); // 2026.1.1 현재 6세
  assert.equal(T.depFlags({ rel: "child", birthYear: 2018 }).under6, false);
  assert.equal(T.depFlags({ rel: "parent", birthYear: 1961 }).senior65, true);
});

// ── 설명 카드 예시 (src/calculators/tax.mjs EXAMPLE) 의 숫자가 엔진 결과와 맞는지 ──
const manR = (won) => Math.round(won / 10_000);
const gainOf = (r, kind, i = 0) => manR(r.reasons.filter((x) => x.kind === kind)[i].gain);
t("설명 카드 예시: 연봉 차이 큰 부부(대표 페이지)", () => {
  const r = T.optimize({ spouses: [sp(90_000_000, { card: { credit: 16_000_000 } }), sp(35_000_000, { card: { credit: 12_000_000 } })], deps: [child(2016), { rel: "parent", birthYear: 1958 }], december: { amount: 3_000_000, kind: "credit" } });
  assert.deepEqual(J(r.best.assign), [0, 0]); assert.equal(r.best.decRatio, 0);
  assert.equal(manR(r.diffVsWorst), 47); assert.equal(manR(r.diffVsAllHigh), 7);
  assert.equal(gainOf(r, "dep", 0), 15); assert.equal(gainOf(r, "dep", 1), 15); assert.equal(gainOf(r, "card"), 7);
  assert.equal(Math.round(r.best.persons[0].base / 1_000_000), 63); assert.equal(Math.round(r.best.persons[1].base / 100_000), 187);
});
t("설명 카드 예시: 자녀 둘과 아버지(부양가족 페이지)", () => {
  const r = T.optimize({ spouses: [sp(90_000_000), sp(48_000_000)], deps: [child(2014), child(2019), { rel: "parent", birthYear: 1952 }] });
  assert.deepEqual(J(r.best.assign), [0, 0, 0]);
  assert.equal(manR(r.diffVsWorst), 54); assert.equal(gainOf(r, "dep", 2), 25);
  assert.equal(r.best.persons[0].credits.child, 250_000);
});
t("설명 카드 예시: 수술비와 아이 병원비(의료비 페이지)", () => {
  const r = T.optimize({ spouses: [sp(70_000_000), sp(30_000_000)], deps: [child(2022, { medical: { paid: [0, 1_500_000] } })], plannedMedicalCouple: [0, 8_000_000] });
  assert.equal(r.best.assign[0], 0); assert.equal(r.best.plannedPayer[0], 0);
  assert.equal(gainOf(r, "planned"), 44); assert.equal(gainOf(r, "dep"), 6);
  assert.equal(r.best.persons[0].credits.medical, 885_000);
  assert.ok(r.notes.some((x) => /배우자가 이미 낸 자녀1 의료비/.test(x)));
});
t("설명 카드 예시: 12월 300만 원(카드 페이지)", () => {
  const h = { spouses: [sp(60_000_000, { card: { credit: 13_000_000 } }), sp(40_000_000, { card: { credit: 14_000_000 } })], deps: [], december: { amount: 3_000_000, kind: "credit" } };
  const r = T.optimize(h);
  assert.equal(r.best.decRatio, 0); assert.equal(gainOf(r, "card"), 5);
  const d = T.optimize(Object.assign({}, h, { december: { amount: 3_000_000, kind: "debit" } }));
  const base = T.optimize(Object.assign({}, h, { december: null })).best.total;
  assert.equal(manR(base - d.best.total), 15); // 배우자 체크카드 300만 → 약 15만 원
});

t("이유 문장: 예정 의료비 결제자는 '0원 낭비'로, 교육비 낸 사람 불일치는 '이미 낸 돈'으로 설명", () => {
  const r = T.optimize({ spouses: [sp(70_000_000), sp(30_000_000)], deps: [child(2022, { medical: { paid: [0, 1_500_000] } }), { rel: "parent", birthYear: 1950, incomeOk: false, medical: { paid: [4_000_000, 0] } }], plannedMedicalCouple: [0, 8_000_000] });
  const pl = r.reasons.find((x) => x.kind === "planned");
  assert.ok(/결정세액이 0원/.test(pl.text) && !/이미 낸/.test(pl.text), pl.text);
  const e = T.optimize({ spouses: [sp(90_000_000), sp(48_000_000)], deps: [child(2017, { education: { amount: 2_000_000, kind: "school", payer: 1 } })] });
  assert.equal(e.best.assign[0], 1);
  assert.ok(/이미 낸 의료비·교육비·보험료 약 200만 원/.test(e.reasons[0].text), e.reasons[0].text);
});

// ── 독립 리뷰(2026-11-21) 지적 회귀 테스트 ──
t("리뷰1: 부모님(직계존속) 교육비는 공제 대상 아님(제59조의4 ③1)", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(50_000_000)], deps: [{ rel: "parent", birthYear: 1955, education: { amount: 3_000_000, kind: "univ", payer: 1 } }] });
  for (const c of r.candidates) assert.equal(c.persons[0].credits.education + c.persons[1].credits.education, 0);
});
t("리뷰2: 형제자매 명의 카드는 넣지 않음", () => {
  const r = T.optimize({ spouses: [sp(60_000_000, { card: { credit: 16_000_000 } }), sp(50_000_000)], deps: [{ rel: "other", birthYear: 2010, card: 10_000_000 }] });
  for (const c of r.candidates) assert.equal(c.persons[0].cardUse.credit, 16_000_000);
});
t("리뷰3: 20세 넘은 장애인 자녀도 카드 한도 자녀등", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(55_000_000, { card: { credit: 40_000_000 } })], deps: [child(1998, { disabled: true }), child(2012)] });
  const c = r.candidates.find((x) => x.assign[0] === 1 && x.assign[1] === 1);
  assert.equal(c.persons[1].card.basicLimit, 4_000_000);
});
t("리뷰4: 월세·기부금 세액공제를 받으면 표준세액공제와 같이 쓰지 않음", () => {
  const r = T.personTax({ salary: 30_000_000, itemizedOther: 300_000 });
  if (r.regime === "standard") assert.equal(r.credits.other, 0); else assert.equal(r.credits.other, 300_000);
  const both = T.personTax({ salary: 30_000_000, otherCredits: 300_000 });
  assert.equal(both.credits.other, 300_000); // 연금저축 등은 양쪽 모두
});
t("리뷰6: 나이 요건 밖 가족은 '기본공제는'이라고 쓰지 않음", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(50_000_000)], deps: [child(2002, { education: { amount: 9_000_000, kind: "univ", payer: 1 } })] });
  const x = r.reasons.find((y) => y.kind === "dep");
  assert.ok(!/기본공제는/.test(x.text) && /인적공제 대상 아님/.test(x.text), x.text);
});
t("리뷰7·8: 130만 원 문장은 이미 그 구간이면 '되다'라고 하지 않고, 문턱 아래 의료비를 이유로 들지 않음", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(28_000_000, { card: { credit: 12_000_000 } })], deps: [{ rel: "parent", birthYear: 1950 }], december: { amount: 3_000_000, kind: "credit" } });
  for (const x of r.reasons) assert.ok(!(/130만 원 이하가 됩니다/.test(x.text) && r.best.persons[1].calc <= 1_300_000), x.text);
  const m = T.optimize({ spouses: [sp(90_000_000), sp(40_000_000)], deps: [child(2014, { medical: { paid: [100_000, 0] } })] });
  assert.ok(!/이미 낸/.test(m.reasons[0].text.split("함께 따라가는")[0]), m.reasons[0].text);
});
t("리뷰9: 2017년생 경고는 바뀐 것만, 12월 카드·결제자 변화도 포함", () => {
  const r = T.optimize({ spouses: [sp(60_000_000), sp(50_000_000)], deps: [child(2017), child(2014)] });
  const w = r.warnings.find((x) => /2017년생/.test(x));
  assert.ok(w && !/자녀2은\(는\)/.test(w), w);
});
t("리뷰10: 가족의 예정 의료비는 그 가족 이유 문장에 함께, 따로 '세율 구간' 이유를 만들지 않음", () => {
  const r = T.optimize({ spouses: [sp(90_000_000), sp(60_000_000)], deps: [{ rel: "parent", birthYear: 1950, plannedMedical: 8_000_000 }] });
  assert.ok(!r.reasons.some((x) => x.kind === "planned"));
  const d = r.reasons.find((x) => x.kind === "dep");
  assert.ok(d.even || /12월에 낼 의료비/.test(d.text), d.text);
});

t("샘플 검증(2026-11-22): 독립 계산과 176개 조합 원 단위 일치한 가구의 추천과 이유", () => {
  const M = 10_000;
  const r = T.optimize({ spouses: [sp(6500 * M, { card: { credit: 1400 * M, debit: 300 * M } }), sp(4200 * M, { woman: true, card: { credit: 900 * M, debit: 400 * M, market: 100 * M } })],
    deps: [child(2015, { education: { amount: 200 * M, kind: "school", payer: 0 }, insurance: { amount: 60 * M, payer: 1 } }), child(2021, { medical: { paid: [0, 120 * M] } }), { rel: "parent", birthYear: 1955 }],
    plannedMedicalCouple: [300 * M, 0], december: { amount: 400 * M, kind: "credit" } });
  assert.deepEqual(J(r.best.assign), [0, 1, 0]); assert.equal(r.best.plannedPayer[0], 1); assert.equal(r.best.total, 4_744_558);
  const pl = r.reasons.find((x) => x.kind === "planned");
  assert.ok(/의료비 문턱/.test(pl.text) && !/이미 낸 의료비·교육비·보험료/.test(pl.text), pl.text);
  const cd = r.reasons.find((x) => x.kind === "card");
  assert.ok(!/원로 /.test(cd.text), cd.text);
});

// 쿠팡 파트너스 묶음(2026-11-26): 맞벌이 3개 페이지는 대가 문구가 링크보다 먼저, '12월 카드' 페이지는 쇼핑 링크 없음.
t("페이지: 제휴 묶음 대가 문구 위치와 카드 페이지 제외", () => {
  const disc = "쿠팡 파트너스 활동의 일환으로, 구매가 일어나면 날셈이 일정액의 수수료를 받습니다";
  for (const slug of ["dual-income", "dual-income-dependents", "dual-income-medical"]) {
    const h = readFileSync(`docs/${slug}/index.html`, "utf8");
    const first = h.indexOf("link.coupang.com");
    assert.ok(first > 0 && h.indexOf(disc) > 0 && h.indexOf(disc) < first, slug + ": 대가 문구가 링크보다 먼저");
    const card = h.slice(h.indexOf("연말정산 서류 모아 두기"));
    assert.ok(card.indexOf(disc) >= 0 && card.indexOf(disc) < card.indexOf("link.coupang.com"), slug + ": 묶음 위 문구");
    const links = h.match(/<a [^>]*href="https:\/\/link\.coupang\.com[^>]*>/g) || [];
    assert.ok(links.length >= 5 && links.every((a) => a.includes('rel="sponsored nofollow noopener"')), slug + ": sponsored");
    for (const bad of ["카드 추천", "카드 발급", "세무사 연결", "신고 대행"]) assert.ok(!h.includes(bad), slug + " 금지: " + bad);
  }
  const cardPage = readFileSync("docs/dual-income-card/index.html", "utf8");
  assert.ok(!cardPage.includes("link.coupang.com"), "12월 카드 페이지에는 쇼핑 링크 없음");
});

// 12월 31일 전 할 일 카드(2026-12-21): 메인 페이지에만, 문턱 예시가 엔진과 같고, 쇼핑 링크·금지어 없음.
t("페이지: 12월 31일 전에 맞벌이가 할 일 카드", () => {
  const h = readFileSync("docs/dual-income/index.html", "utf8");
  const i = h.indexOf("<h2>12월 31일 전에 맞벌이가 할 일</h2>");
  assert.ok(i > 0, "카드 제목");
  const c = h.slice(i, h.indexOf("</div>", i));
  for (const s of ["12월 31일까지", "25%", "1,500만 원", "3%", "기준일 2026-12-21", 'href="/dual-income-card/"', 'href="/dual-income-medical/"', "law.go.kr"]) assert.ok(c.includes(s), "포함: " + s);
  assert.ok(!c.includes("link.coupang.com"), "쇼핑 링크 없음");
  assert.equal(ctx.TAX.cardDeduction(60_000_000, { credit: 15_000_000 }, 0).threshold, 15_000_000);
  assert.equal(ctx.TAX.cardDeduction(60_000_000, { credit: 15_000_000 }, 0).amount, 0, "문턱까지는 공제 없음");
  for (const slug of ["dual-income-card", "dual-income-dependents", "dual-income-medical"]) assert.ok(!readFileSync(`docs/${slug}/index.html`, "utf8").includes("12월 31일 전에 맞벌이가 할 일"), slug + ": 중복 없음");
});

// 12월 카드 페이지 질문형 FAQ(2026-12-21): FAQPage에 질문 3개가 그대로 들어가고, 수치가 엔진과 같고, 다른 맞벌이 페이지와 중복되지 않는다.
t("페이지: 12월 카드 질문형 FAQ와 FAQPage", () => {
  const h = readFileSync("docs/dual-income-card/index.html", "utf8");
  const qs = ["12월 카드는 남편·아내 누구 걸로 써야 하나요?", "이미 한쪽이 25% 문턱을 넘었으면 어떻게 하나요?", "12월 31일이 지나면 바꿀 수 있나요?"];
  const names = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [].concat(JSON.parse(m[1]))).filter((x) => x["@type"] === "FAQPage").flatMap((x) => x.mainEntity.map((q) => q.name));
  for (const q of qs) { assert.ok(h.includes(`<h2>${q}</h2>`), "본문: " + q); assert.ok(names.includes(q), "FAQPage: " + q); }
  for (const s of ["기준일 2026-12-21", "개인 상황", "2027년 1월 15일", "30%", "15%", "300만 원"]) assert.ok(h.includes(s), "포함: " + s);
  assert.ok(!h.includes("link.coupang.com"), "쇼핑 링크 없음");
  // 예시 수치: 6,000만 원 문턱 1,500만 원(1,300만 사용 → 200만 남음), 4,000만 원은 1,400만 원으로 문턱 1,000만 원을 이미 넘음.
  assert.equal(ctx.TAX.cardDeduction(60_000_000, { credit: 13_000_000 }, 0).threshold, 15_000_000);
  assert.ok(ctx.TAX.cardDeduction(40_000_000, { credit: 14_000_000 }, 0).amount > 0, "배우자는 이미 문턱을 넘음");
  const credit = ctx.TAX.cardDeduction(40_000_000, { credit: 11_000_000 }, 0).amount, debit = ctx.TAX.cardDeduction(40_000_000, { credit: 10_000_000, debit: 1_000_000 }, 0).amount;
  assert.equal(debit, credit * 2, "문턱을 넘은 뒤 체크 30%는 신용 15%의 두 배");
  for (const slug of ["dual-income", "dual-income-dependents", "dual-income-medical"]) assert.ok(!readFileSync(`docs/${slug}/index.html`, "utf8").includes(qs[0]), slug + ": 중복 없음");
});

// 생활 계산기 쿠팡 파트너스 묶음(2026-11-26): 손없는 날·아기 100일·입학 연도. 대가 문구가 첫 링크보다 먼저, 링크는 sponsored.
t("페이지: 생활 계산기 제휴 묶음 대가 문구 위치", () => {
  const disc = "쿠팡 파트너스 활동의 일환으로, 구매가 일어나면 날셈이 일정액의 수수료를 받습니다";
  for (const [slug, title, min] of [["son-eomneun-nal", "이사 짐 싸기 준비물", 3], ["baby-100", "셀프 백일상과 성장 앨범", 4], ["school", "초등학교 입학 준비물", 3]]) {
    const h = readFileSync(`docs/${slug}/index.html`, "utf8");
    const first = h.indexOf("link.coupang.com");
    assert.ok(first > 0 && h.indexOf(disc) > 0 && h.indexOf(disc) < first, slug + ": 대가 문구가 링크보다 먼저");
    const card = h.slice(h.indexOf(title));
    assert.ok(card.indexOf(disc) >= 0 && card.indexOf(disc) < card.indexOf("link.coupang.com"), slug + ": 묶음 위 문구");
    const links = h.match(/<a [^>]*href="https:\/\/link\.coupang\.com[^>]*>/g) || [];
    assert.ok(links.length >= min && links.every((a) => a.includes('rel="sponsored nofollow noopener"')), slug + ": sponsored");
  }
});

// ── 연봉 조합 표(src/calculators/tax.mjs TABLES, 2026-12-16): 본문 문장과 표가 엔진과 맞는지 ──
const { depRow, medRow, pairLabel } = await import("../src/calculators/tax.mjs");
t("연봉 조합 표: 같은 세율 구간이면 차이 1만 원 미만, 차이 크면 높은 쪽", () => {
  const kid = { rel: "child", birthYear: 2016 }, mom = { rel: "parent", birthYear: 1955 };
  assert.equal(depRow([50, 50], kid).to, "누구든 같음"); assert.equal(depRow([60, 40], kid).to, "누구든 같음");
  assert.equal(depRow([80, 40], kid).to, "연봉 높은 쪽"); assert.ok(depRow([80, 40], mom).gain > depRow([80, 40], kid).gain);
  assert.equal(depRow([40, 30], kid).to, "연봉 높은 쪽");
  assert.equal(medRow([70, 30], 3_000_000).payer, "배우자 본인");
  assert.equal(medRow([70, 30], 8_000_000).payer, "연봉 높은 쪽");
});
t("연봉 조합 표: 총급여를 만 원 단위로 적는다(40 → 4,000만, 100 → 1억)", () => {
  assert.equal(pairLabel([40, 30]), "4,000만 / 3,000만"); assert.equal(pairLabel([100, 50]), "1억 / 5,000만");
  for (const slug of ["dual-income-dependents", "dual-income-medical"]) {
    const h = readFileSync(new URL(`../docs/${slug}/index.html`, import.meta.url), "utf8");
    assert.ok(h.includes("<td>4,000만 / 3,000만</td>") && !h.includes("40만 / 30만"), slug);
  }
});

// 링크 예시 값 미리 채우기(2026-12-22): 허용한 키·숫자만, 값은 카드 예시와 같고, 쿼리는 서버·통계로 가지 않는다.
t("미리 채우기: TAX.prefill 은 허용한 키·숫자만 받는다", () => {
  const r = J(T.prefill("?sal0=6000&sal1=4000&cr0=1300&cr1=1400&dec=300&kind=debit"));
  assert.deepEqual(r.v, { "s0-sal": 6000, "s1-sal": 4000, "s0-credit": 1300, "s1-credit": 1400, "dec-amt": 300 });
  assert.equal(r.kind, "debit");
  assert.equal(T.prefill(""), null);
  assert.equal(T.prefill("?utm_source=x&name=홍길동"), null, "모르는 키는 버림");
  assert.equal(T.prefill("?sal0=-5&sal1=abc&cr0=1e9&dec=0"), null, "음수·문자·지수·0은 버림");
  assert.equal(T.prefill("?sal0=1000000"), null, "10억 원 초과는 버림");
  assert.equal(J(T.prefill("?sal0=6000&kind=bad")).kind, null);
});
t("미리 채우기: 화면은 채운 뒤 주소에서 쿼리를 지우고 통계에는 값을 넣지 않는다", () => {
  const ui = readFileSync("docs/assets/tax-ui.js", "utf8");
  assert.ok(ui.includes("T.prefill(location.search)"));
  assert.ok(/history\.replaceState\(null, "", location\.pathname \+ location\.hash\)/.test(ui), "쿼리 지움");
  const ev = ui.match(/N\.track\("calc_prefill", \{([^}]*)\}\)/);
  assert.ok(ev && !/pre\.|value|sal/.test(ev[1]), "이벤트에 값 없음");
  const layout = readFileSync("src/layout.mjs", "utf8");
  assert.ok(layout.includes("return x.origin+x.pathname"), "GA4 page_location 은 쿼리 제외");
});
t("미리 채우기: 링크 값 = 카드 예시 = '예시로 채우기' 값, 링크는 맞벌이 대표·카드 페이지에", () => {
  const card = readFileSync("docs/dual-income-card/index.html", "utf8"), all = readFileSync("docs/dual-income/index.html", "utf8");
  const m = card.match(/href="(\/dual-income-card\/\?[^"]+)"/);
  assert.ok(m, "카드 페이지 링크");
  const q = m[1].replace(/&amp;/g, "&").split("?")[1];
  const v = J(T.prefill("?" + q)).v;
  const ui = readFileSync("docs/assets/tax-ui.js", "utf8");
  const ex = ui.match(/card: \{ v: (\{[^}]*\})/)[1].replace(/"?([\w-]+)"?:/g, '"$1":');
  assert.deepEqual(v, JSON.parse(ex));
  // 엔진으로 돌린 추천도 설명 카드와 같다: 배우자 카드로 전부
  const r = T.optimize({ spouses: [0, 1].map((k) => sp(v[`s${k}-sal`] * 10_000, { card: { credit: v[`s${k}-credit`] * 10_000 } })), deps: [], december: { amount: v["dec-amt"] * 10_000, kind: "credit" } });
  assert.equal(r.best.decRatio, 0, "12월 카드는 배우자 카드로 전부"); assert.equal(gainOf(r, "card"), 5);
  assert.ok(all.includes(m[1]), "대표 페이지 '12월 31일 전' 카드에도 같은 링크");
  assert.ok((card.match(/이 예시 값으로 계산해 보기/g) || []).length >= 2);
});
t("귀속연도 표기: 맞벌이 4쪽 모두 '2026년 귀속(2027년 1~2월 정산)'", () => {
  for (const slug of ["dual-income", "dual-income-card", "dual-income-dependents", "dual-income-medical"]) assert.ok(readFileSync(`docs/${slug}/index.html`, "utf8").includes("2026년 귀속(2027년 1~2월 정산)"), slug);
  assert.ok(readFileSync("docs/assets/tax-ui.js", "utf8").includes("2026년 귀속(2027년 1~2월 정산) 세법 기준 추정"), "결과 아래 문구");
});

// 부양가족 쪽 미리 채우기·내가 정한 배분 비교(2026-12-22)
t("미리 채우기: 가족 출생연도 kid·par·sib 는 4자리·1900~귀속연도·6명까지만", () => {
  const r = J(T.prefill("?sal0=9000&sal1=4800&kid=2014,2019&par=1952"));
  assert.deepEqual(r.deps, [["child", { by: 2014 }], ["child", { by: 2019 }], ["parent", { by: 1952 }]]);
  assert.deepEqual(r.v, { "s0-sal": 9000, "s1-sal": 4800 });
  assert.deepEqual(J(T.prefill("?kid=2015")).deps, [["child", { by: 2015 }]], "가족만 있어도 채움");
  assert.equal(T.prefill("?kid=15&par=abcd&sib=2014;2019"), null, "형식 밖은 버림");
  assert.equal(T.prefill(`?kid=1899,${T.YEAR + 1}`), null, "연도 범위 밖은 버림");
  assert.equal(J(T.prefill("?kid=2010,2011,2012,2013,2014,2015&par=1950")).deps.length, 6, "6명까지");
});
t("내가 정한 배분: 엔진 후보 중 내 배정을 지키는 최솟값과 비교(새 수치 없음)", () => {
  const h = { spouses: [{ salary: 90_000_000 }, { salary: 48_000_000 }], deps: [{ rel: "child", birthYear: 2014 }, { rel: "child", birthYear: 2019 }, { rel: "parent", birthYear: 1952 }] };
  const r = T.optimize(h);
  assert.equal(T.compareMine(r, [null, null, null]), null, "정하지 않으면 줄 없음");
  const same = T.compareMine(r, r.best.assign.slice());
  assert.ok(same.same && same.diff === 0);
  const all1 = T.compareMine(r, [1, 1, 1]);
  assert.equal(all1.diff, r.worst.total - r.best.total, "셋 다 배우자 = 가장 불리한 배분");
  assert.ok(T.man(all1.diff).includes("54"), "설명 카드 '약 54만 원'과 같음: " + T.man(all1.diff));
  const one = T.compareMine(r, [null, null, 1]);
  assert.ok(one.diff > 0 && one.diff < all1.diff && one.mine.assign[2] === 1, "아버지만 배우자에게");
});
t("부양가족 화면: '기본공제 받을 사람' 칸·비교 줄·예시 값 링크(= 예시로 채우기 값)", () => {
  const ui = readFileSync("docs/assets/tax-ui.js", "utf8");
  assert.ok(ui.includes("T.compareMine(r, h.deps.map((d) => d.who))") && ui.includes("hero + vsHigh + mine + list"));
  assert.ok(ui.includes("pre.deps.forEach(([rel, vals]) => addDep(rel, vals))"));
  const dep = readFileSync("docs/dual-income-dependents/index.html", "utf8"), cardP = readFileSync("docs/dual-income-card/index.html", "utf8");
  assert.ok(dep.includes('data-k="who"') && dep.includes("기본공제 받을 사람 (내 계획, 선택)"));
  const m = dep.match(/href="(\/dual-income-dependents\/\?[^"]+)"/);
  assert.ok(m, "부양가족 쪽 예시 링크");
  const pv = J(T.prefill("?" + m[1].replace(/&amp;/g, "&").split("?")[1]));
  const ex = ui.match(/deps: \{ v: (\{[^}]*\}), deps: (\[.*?\]) \},/);
  assert.deepEqual(pv.v, JSON.parse(ex[1].replace(/"?([\w-]+)"?:/g, '"$1":')));
  assert.deepEqual(pv.deps, JSON.parse(ex[2].replace(/(\w+):/g, '"$1":')));
  assert.ok(cardP.includes(m[1]), "12월 카드 FAQ에도 같은 링크");
});

// 부양가족 소득요건 기준 연도·확인일 안내(2026-12-22, G-1222-06 → 2026-12-25 공포문 확인)
t("부양가족 쪽: 소득요건 기준 연도 한 줄 — 2026년 귀속은 100만/500만, 300만/750만은 2027년 소득분부터", () => {
  const h = readFileSync("docs/dual-income-dependents/index.html", "utf8");
  assert.ok(h.includes("마지막 확인 2026-12-25"), "확인일");
  assert.ok(h.includes("300만 원(근로소득만 있으면 총급여 750만 원) 상향은 2027년 소득분(2028년 1~2월 정산)부터"), "적용 시기");
  assert.ok(h.includes("법률 제22151호") && h.includes("부칙 제20조") && h.includes("lsiSeq=292829"), "공포 근거와 원문 링크");
  assert.ok(!h.includes("정부안 부칙") && !h.includes("아직 확인하지 못했습니다"), "공포 전 문구가 남지 않음");
  assert.ok(h.includes("연 소득 100만 원 이하 (근로소득만 있으면 총급여 500만 원 이하)"), "입력 칸은 2026년 귀속 기준 그대로");
  const js = readFileSync("docs/assets/tax.js", "utf8");
  assert.ok(js.includes("const YEAR = 2026") && js.includes("연 소득금액 100만 원(근로소득만 있으면 총급여 500만 원) 초과"), "엔진은 2026년 귀속 기준");
  for (const slug of ["dual-income", "dual-income-card", "dual-income-medical"]) assert.ok(!readFileSync(`docs/${slug}/index.html`, "utf8").includes("법률 제22151호"), `${slug}에는 넣지 않음`);
});

// ── 방문자처럼 써 본 점검에서 나온 결함 (2026-12-23) ──
t("입력: '5천만'·'1억 400만'·전각 숫자·원 단위를 다른 금액으로 읽지 않는다", () => {
  for (const [s, v] of [["", 0], ["0", 0], ["5000", 50000000], ["5,000", 50000000], ["５０００", 50000000], ["5000.5", 50005000], ["5천만", 50000000], ["5,000만원", 50000000], ["5천", 50000000],
    ["1억 400만", 104000000], ["1억2천", 120000000], ["1.2억", 120000000], ["3천5백만 원", 35000000], ["50,000,000원", 50000000], ["₩50,000,000", 50000000]]) assert.equal(T.parse(s), v, s);
});
t("입력: 음수·범위·글자·단위가 불분명한 큰 수는 계산하지 않는다", () => {
  for (const s of ["-5000", "−5000", "4000~5000", "4000 5000", "abc", "5,00", "1.2.3", "50000000", "50,000,000", "약 5000"]) assert.ok(Number.isNaN(T.parse(s)), s);
});
t("화면: 못 읽은 칸은 이름과 함께 알리고 계산하지 않으며, 출생연도가 빈 가족은 뺐다고 알린다", () => {
  const ui = readFileSync("docs/assets/tax-ui.js", "utf8");
  assert.ok(!ui.includes('replace(/[^0-9.]/g, "")'), "숫자만 남기던 옛 읽기");
  assert.ok(ui.includes("T.parse(el.value)") && ui.includes("if (h.bad.length)") && ui.includes("금액을 정확히 읽지 못한 칸"));
  assert.ok(ui.includes("출생연도가 비어 있어 계산에서 뺐습니다"));
});
t("문장: '나 카드'라고 쓰지 않고, 연봉이 같으면 '소득 높은 쪽'이라고 하지 않는다", () => {
  const r = T.optimize({ spouses: [sp(60_000_000, { card: { credit: 15_000_000 } }), sp(40_000_000, { card: { credit: 7_000_000 } })], deps: [], december: { amount: 3_000_000, kind: "credit" } });
  const x = r.reasons.find((y) => y.kind === "card").text;
  assert.ok(x.includes("전부 내 카드로") && !x.includes("나 카드"), x);
  const ui = readFileSync("docs/assets/tax-ui.js", "utf8");
  assert.ok(ui.includes("h.spouses[0].salary === h.spouses[1].salary") && !ui.includes("${hiName} 카드로"));
});
t("해가 바뀐 뒤: '12월 31일 전에 할 일' 카드에도 지났다는 안내를 붙인다", () => {
  const h = readFileSync("docs/dual-income/index.html", "utf8");
  assert.ok(h.includes('<h2>12월 31일 전에 맞벌이가 할 일</h2><p id="tx-yearend">'));
  assert.ok(h.includes('"name":"12월 31일 전에 맞벌이가 할 일'), "FAQ 구조화 데이터에 그대로 있음");
  assert.ok(readFileSync("docs/assets/tax-ui.js", "utf8").includes('$("tx-yearend")'));
});

console.log(`tax engine: ${n} passed, ${failed} failed`);
if (failed) process.exit(1);
