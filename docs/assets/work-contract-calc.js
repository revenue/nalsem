// 날셈 알바 근로계약서: 요일별 근무시간 → 소정근로시간·주휴·점검 항목. 급여 규칙은 alba-pay-engine.js 에만 있다.
// 법 근거(국가법령정보센터 2026-12-02 확인): 근로기준법 제17조·제18조③·제54조(2026-06-09 개정)·제55조, 기간제법 제6조·제17조
import { dayMetrics, weeklyHolidayAllowance, monthlySalaryForWeeklyHours, eligibility, RATES_2027, LIMITS } from "./alba-pay-engine.js";
export const MIN = RATES_2027.minimumWage.value;
export const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const hm = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return `${h}시간${m ? ` ${m}분` : ""}`; };
/** 법정 휴게(분). 4시간 이상 30분, 8시간 이상 1시간 */
export const needBreak = (workMin) => (workMin >= 480 ? 60 : workMin >= 240 ? 30 : 0);

/** h: { wage, days: [{ on, start, end, breakMin }×7], restDay: 0~6, shopDays: 5|6, five: bool(5인 이상) } */
export function contract(h) {
  const errors = [], warns = [], rows = [];
  if (!(h.wage > 0)) errors.push("시급을 넣어 주세요.");
  h.days.forEach((d, i) => {
    if (!d.on) { rows.push(null); return; }
    if (!TIME.test(d.start) || !TIME.test(d.end)) { errors.push(`${DAYS[i]}요일 시작·끝 시각을 넣어 주세요.`); rows.push(null); return; }
    if (d.start === d.end) { errors.push(`${DAYS[i]}요일 시작과 끝 시각이 같아요.`); rows.push(null); return; }
    const b = Math.max(0, Math.round(d.breakMin) || 0), m = dayMetrics({ start: d.start, end: d.end, breakMin: b });
    if (m.workedMin <= 0) { errors.push(`${DAYS[i]}요일 휴게시간이 근무시간보다 길어요.`); rows.push(null); return; }
    rows.push({ i, start: d.start, end: d.end, breakMin: b, workMin: m.workedMin, nightMin: m.nightMin, overnight: d.end < d.start });
    const need = needBreak(m.workedMin);
    if (b < need) warns.push(m.workedMin === 240 ? `${DAYS[i]}요일: 4시간 근무는 휴게 30분이 원칙이에요. 직원이 휴게를 쓰지 않겠다고 명시적으로 요청한 때만 줄일 수 있어요(제54조, 2026-06-09 개정).` : `${DAYS[i]}요일: ${hm(m.workedMin)} 일하면 휴게를 ${need}분 이상 줘야 해요(제54조).`);
    if (m.workedMin > LIMITS.dailyLimitMin) warns.push(`${DAYS[i]}요일: 하루 8시간을 넘어요. 넘는 시간은 연장근로예요.`);
    if (m.nightMin > 0) warns.push(`${DAYS[i]}요일: 밤 10시~오전 6시 근무가 ${hm(m.nightMin)} 있어요.${h.five ? " 5인 이상 사업장은 50%를 더 줘요." : ""}`);
  });
  const on = rows.filter(Boolean);
  if (!on.length && !errors.length) errors.push("일하는 요일을 하나 이상 고르세요.");
  const weekMin = on.reduce((s, r) => s + r.workMin, 0), weekly = weekMin / 60;
  if (weekMin > LIMITS.weeklyLimitMin) errors.push(`주 ${hm(weekMin)}이에요. 1주 소정근로시간은 40시간까지예요.`);
  if (h.wage > 0 && h.wage < MIN) errors.push(`2027년 최저임금은 시급 ${MIN.toLocaleString("ko-KR")}원이에요. 그보다 낮게 쓸 수 없어요.`);
  if (on.length > 6) errors.push("일주일에 하루는 쉬는 날(주휴일)이 있어야 해요.");
  const over15 = weekly >= LIMITS.weeklyThresholdHours;
  if (over15 && on.some((r) => r.i === h.restDay)) errors.push(`주휴일(${DAYS[h.restDay]}요일)에 근무가 들어 있어요. 다른 요일을 고르세요.`);
  if (weekMin === LIMITS.weeklyLimitMin) warns.push("주 40시간이면 단시간 근로자가 아니라 통상 근로자예요. 이 양식을 그대로 써도 요일별 시간은 명시돼요.");
  if (errors.length) return { errors, warns, rows };
  const irregular = new Set(on.map((r) => r.workMin)).size > 1;
  const hol = weeklyHolidayAllowance({ weeklyHours: weekly, wage: h.wage, shopDays: h.shopDays, irregular, fullAttendance: true });
  const ms = monthlySalaryForWeeklyHours(weekly, h.wage, { shopDays: h.shopDays, irregular });
  return { errors, warns, rows, weekly, weekMin, over15, irregular, holiday: hol, month: ms, elig: eligibility({ weeklyHours: weekly }) };
}
