// 날셈 2027 일용직 세금 계산기: 일당·일한 날 수 → 소득세·지방소득세·고용보험·실수령액.
// 세금은 급여 엔진(alba-pay-engine.js) dailyWorkerWithholding 을 그대로 쓴다.
//   1일 세액 = (일당 − 150,000) × 6% × (1 − 55%) = 초과분의 2.7% (소득세법 제47조②·제129조①4호·제59조③)
//   지급 건마다 10원 미만 버림, 1,000원 미만이면 0원(소액부징수, 제86조). 지방소득세는 소득세의 10%.
// 고용보험(실업급여) 근로자 몫 = 지급액 × 1.0%(2027년 1월부터) 또는 0.9%(2026년 12월까지), 지급 건마다 10원 미만 버림.
// 국민연금·건강보험은 넣지 않는다(1개월 이상·월 8일 이상 등 가입 요건은 안내만).
// 브라우저(daily-worker-ui.js)와 Node 테스트(test/daily-worker.test.mjs)가 같이 쓴다. 입력값은 어디로도 보내지 않는다.
import { dailyWorkerWithholding, floor10, RATES_2027 } from "./alba-pay-engine.js";

export const DEDUCTION = RATES_2027.dailyWorkerDeduction.value; // 150,000
export const SMALL = RATES_2027.smallAmountExemption.value; // 1,000
export const EMPLOYMENT = { current: RATES_2027.employmentCurrent.value, proposal: RATES_2027.employmentProposal.value };
/** 초과분에 붙는 실제 세율 2.7% */
export const EFFECTIVE_RATE = RATES_2027.dailyWorkerTaxRate.value * (1 - RATES_2027.dailyWorkerTaxCredit.value);
export const EXAMPLE = { dailyWage: 250000, days: 5, payMode: "daily", emp: "proposal", insured: true };

/** 하루씩 받을 때 소득세가 0원인 가장 큰 일당 (1,000원 단위) */
export function zeroTaxLimit() {
  let w = DEDUCTION;
  while (dailyWorkerWithholding({ dailyWage: w + 1000 }).incomeTax === 0) w += 1000;
  return w;
}

/**
 * h: { dailyWage, days, payMode:'daily'(일한 날마다 지급)|'lump'(모아서 한 번에 지급), emp:'current'|'proposal', insured(고용보험 공제 여부) }
 * → { gross, perDayTax, incomeTax, localTax, employment, deductions, net, netPerDay, payments, taxFree, manyDays }
 * 소액부징수와 10원 미만 버림은 지급 건 단위라, 하루씩 받으면 하루치 세액을 구해 일수를 곱하고 모아서 받으면 합계에 한 번 적용한다.
 */
export function dailyWorker(h) {
  const wage = Number(h.dailyWage), days = Number(h.days);
  if (!(wage > 0)) return { error: "일당을 넣어 주세요." };
  if (wage > 10000000) return { error: "일당은 1,000만 원 이하로 넣어 주세요." };
  if (!Number.isInteger(days) || days < 1 || days > 31) return { error: "일한 날 수를 1~31일로 넣어 주세요." };
  const lump = h.payMode === "lump";
  const payments = lump ? 1 : days;
  const rate = EMPLOYMENT[h.emp] ?? EMPLOYMENT.proposal;
  const insured = h.insured !== false;

  const one = dailyWorkerWithholding({ dailyWage: wage, days: lump ? days : 1 });
  const k = lump ? 1 : days;
  const incomeTax = one.incomeTax * k;
  const localTax = one.localTax * k;
  const employment = insured ? floor10(wage * (lump ? days : 1) * rate) * k : 0;
  const gross = wage * days;
  const deductions = incomeTax + localTax + employment;
  return {
    gross, perDayTax: one.perDay, incomeTax, localTax, employment, deductions,
    net: gross - deductions, netPerDay: (gross - deductions) / days,
    payments, rate, insured,
    taxFree: incomeTax === 0,
    underDeduction: wage <= DEDUCTION,
    manyDays: days >= 8, // 한 달 8일 이상이면 국민연금·건강보험 가입 대상일 수 있음
  };
}
