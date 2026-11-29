// 날셈 2027 연장·야간·휴일수당 계산기: 한 달 연장·야간·휴일근로 시간 → 수당 합계와 항목별 내역.
// 가산분은 급여 엔진(alba-pay-engine.js) premiums 를 그대로 쓴다(근로기준법 제56조).
//   연장 50%, 야간(22~06시) 50%(연장·휴일과 겹쳐도 따로 더함), 휴일 8시간 이내 50%·8시간 초과 100%.
//   5인 미만 사업장은 가산 없음(제11조·시행령 별표 1). 일한 시간의 시급 100%만 계산한다.
// 월급제는 통상시급 = 월 통상임금 ÷ 월 유급시간(monthlyPaidHours, 주 40시간이면 209시간).
// 브라우저(overtime-pay-ui.js)와 Node 테스트(test/overtime-pay.test.mjs)가 같이 쓴다. 입력값은 어디로도 보내지 않는다.
import { monthlyPaidHours, premiums, RATES_2027 } from "./alba-pay-engine.js";

export const MIN_2027 = RATES_2027.minimumWage.value; // 10,700
export const WEEKLY_OT_LIMIT = 12; // 근로기준법 제53조① 1주 연장근로 한도
export const WEEKS_PER_MONTH = 365 / 7 / 12; // 약 4.345주
export const EXAMPLE = { payType: "hourly", wage: MIN_2027, monthly: 2500000, weeklyHours: 40, overtimeHours: 10, nightHours: 4, holidayHours: 8, holidayOver8Hours: 0, scale: "5plus" };

/** 조합별 배율(5인 이상). 통상시급의 몇 배를 받는지. */
export const MULTIPLIERS = Object.freeze([
  ["연장근로", 1.5], ["야간근로 (22~06시)", 1.5], ["연장 + 야간", 2], ["휴일근로 (8시간 이내)", 1.5],
  ["휴일 + 야간", 2], ["휴일근로 (8시간 초과)", 2], ["휴일 8시간 초과 + 야간", 2.5],
]);

const won = (x) => Math.round(x);
const hrs = (x) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };

/**
 * h: { payType:'hourly'|'monthly', wage, monthly, weeklyHours, overtimeHours, nightHours, holidayHours(8시간 이내분), holidayOver8Hours, scale:'5plus'|'under5' }
 * → { wage(통상시급), paidHours, five, items:[{key,label,hours,base,premium,total}], base, premium, total, belowMin, overLimit }
 * - 연장·휴일근로는 소정근로 밖의 시간이라 시급 100%(base)와 가산분(premium)을 모두 낸다.
 * - 야간은 이미 임금(기본급 또는 연장·휴일 100%)을 받은 시간에 얹는 가산분만 낸다(base 0).
 */
export function overtimePay(h) {
  const five = h.scale !== "under5";
  let wage, paidHours = null;
  if (h.payType === "monthly") {
    const wh = Number(h.weeklyHours);
    if (!(wh > 0) || wh > 40) return { error: "1주 소정근로시간을 1~40시간으로 넣어 주세요." };
    const monthly = Number(h.monthly);
    if (!(monthly > 0)) return { error: "월 통상임금을 넣어 주세요." };
    paidHours = monthlyPaidHours(wh, { shopDays: 5 });
    wage = monthly / paidHours;
  } else {
    wage = Number(h.wage);
    if (!(wage > 0)) return { error: "시급을 넣어 주세요." };
  }
  const ot = hrs(h.overtimeHours), night = hrs(h.nightHours), hol = hrs(h.holidayHours), hol8 = hrs(h.holidayOver8Hours);
  if (ot + night + hol + hol8 === 0) return { error: "연장·야간·휴일근로 시간 중 하나 이상을 넣어 주세요." };
  if (Math.max(ot, night, hol, hol8) > 400) return { error: "한 달 시간으로 넣어 주세요. (최대 400시간)" };

  const scale = five ? "5plus" : "under5";
  const p = (x) => premiums(x, wage, scale);
  const rows = [
    ["overtime", "연장근로수당", ot, won(ot * wage), p({ overtimeMin: ot * 60 }).overtime],
    ["night", "야간근로 가산", night, 0, p({ nightMin: night * 60 }).night],
    ["holiday", "휴일근로수당 (8시간 이내)", hol, won(hol * wage), p({ holidayMin: hol * 60 }).holiday],
    // 8시간 초과분: 엔진 식 (휴일시간 + 초과시간) × 50% 에서 초과분만 떼면 100% 가산
    ["holidayOver8", "휴일근로수당 (8시간 초과)", hol8, won(hol8 * wage), p({ holidayMin: hol8 * 60, holidayOver8Min: hol8 * 60 }).holiday],
  ];
  const items = rows.filter((r) => r[2] > 0).map(([key, label, hours, base, premium]) => ({ key, label, hours, base, premium, total: base + premium }));
  const sum = (k) => items.reduce((s, i) => s + i[k], 0);
  return {
    wage, paidHours, five, items, base: sum("base"), premium: sum("premium"), total: sum("total"),
    belowMin: wage < MIN_2027,
    overLimit: ot > WEEKLY_OT_LIMIT * WEEKS_PER_MONTH, // 한 달 약 52시간
  };
}
