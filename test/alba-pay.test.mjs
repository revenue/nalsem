// 2027 알바 인건비 계산기: 화면 입력 → 엔진 변환(docs/assets/alba-pay-input.js) 검증. `npm test`
// 엔진 자체는 test/alba-pay-engine.test.mjs 가 원본 T1~T19로 검사한다. 여기서는 "주 N일 × 하루 H시간" 입력이
// 엔진에 맞게 펼쳐지는지와 페이지 예시 숫자를 손계산과 대조한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { calc, toRecords, check, EXAMPLE, sundaysOf } from "../docs/assets/alba-pay-input.js";

test("페이지 예시: 5인 이상, 2027-01, 주 5일 × 6시간(야간 2시간), 개근, 고용 1.0%, 산재 없음", () => {
  const r = calc(EXAMPLE), x = r.row;
  // 1월 평일 21일 × 6h = 126h, 일요일 5번(3·10·17·24·31)
  assert.equal(r.weeks, 5);
  assert.equal(x.workedMin, 126 * 60);
  assert.equal(x.basePay, 126 * 10700); // 1,348,200
  assert.equal(x.weeklyHolidayPay, 5 * 6 * 10700); // 주휴 6h × 5주 = 321,000
  assert.equal(x.nightPremium, 21 * 2 * 10700 / 2); // 224,700
  assert.equal(x.overtimePremium + x.holidayPremium, 0);
  assert.equal(x.gross, 1893900);
  // 연금 1,893,000 × 5% / 건강 68,085.7 → 68,080 / 장기요양 68,080 × 13.90% = 9,463 → 9,460 / 고용 1.0% 18,939 → 18,930
  assert.deepEqual({ ...x.employee }, { pension: 94650, health: 68080, ltc: 9460, employment: 18930, total: 191120 });
  // 사업주 고용 1.25% = 23,673.75 → 23,670
  assert.deepEqual({ ...x.employer }, { pension: 94650, health: 68080, ltc: 9460, employment: 23670, accident: 0, total: 195860 });
  assert.equal(x.ownerCost, 2089760);
  assert.equal(x.netPay, 1893900 - 191120);
});

test("같은 근무 5인 미만: 야간 가산 없음 → 지급총액 1,669,200원, 사장님 월 비용 1,841,850원", () => {
  const x = calc(EXAMPLE, "5인 미만").row;
  assert.equal(x.nightPremium, 0);
  assert.equal(x.gross, 1348200 + 321000);
  assert.equal(x.ownerCost, 1841850);
});

test("주 40h(5일 × 8h) 2027-02: 지급총액 2,054,400원", () => {
  // 월급제 209h(T5)와 달리 실제 달력으로 센다. 보험 끝수는 엔진 T14·T15가 검사한다.
  // 2027-02(평일 20일, 일요일 4번): 160h + 주휴 8h × 4 = 192h × 10,700 = 2,054,400원
  const x = calc({ ...EXAMPLE, scale: "5인 미만", month: "2027-02", hours: 8, night: 0 }).row;
  assert.equal(x.basePay, 160 * 10700);
  assert.equal(x.weeklyHolidayPay, 32 * 10700);
  assert.equal(x.gross, 2054400);
});

test("야간 배치: 퇴근을 22시 + 야간시간에 둔다 (6h 중 야간 2h → 18:00~24:00)", () => {
  const r = toRecords(EXAMPLE).find((x) => x.date === "2027-01-04");
  assert.equal(r.start, 18 * 60);
  assert.equal(r.end, 24 * 60);
  const day = toRecords({ ...EXAMPLE, night: 0 }).find((x) => x.date === "2027-01-04");
  assert.deepEqual([day.start, day.end], [600, 960]);
});

test("주 14h(4일 × 3.5h) 3개월 이상: 주휴 0, 연금·건강 제외, 고용·산재 적용 (T18과 같은 판정)", () => {
  const r = calc({ ...EXAMPLE, days: 4, hours: 3.5, night: 0, accidentPct: 1 });
  assert.equal(r.under15, true);
  assert.equal(r.row.weeklyHolidayPay, 0);
  assert.equal(r.row.employee.pension + r.row.employee.health, 0);
  assert.ok(r.row.employee.employment > 0);
  assert.ok(r.row.employer.accident > 0);
  assert.equal(r.row.severanceAccrual, 0);
  // 3개월 미만이면 고용도 제외
  assert.equal(calc({ ...EXAMPLE, days: 4, hours: 3.5, night: 0, tenure: "new" }).row.employee.employment, 0);
  // 2027년 기준: 3개월 미만이어도 월 80만 원 이상이면 고용보험 (시급 15,000 × 4.5h × 12일 = 810,000)
  const short = { ...EXAMPLE, wage: 15000, days: 3, hours: 4.5, night: 0, tenure: "new" };
  const s = calc(short).row;
  assert.equal(s.gross, 810000);
  assert.equal(s.employee.employment, 8100);
  assert.equal(s.employer.employment, 10120); // 1.25% = 10,125
  assert.equal(calc({ ...short, employment: "current" }).row.employee.employment, 0);
});

test("결근 1주 + 휴일근무 10h(5인 이상): 주휴 4주, 휴일 가산 10h × 50%, 결근일 임금 빠짐", () => {
  const x = calc({ ...EXAMPLE, absentWeeks: 1, holidayHours: 10 }).row;
  assert.equal(x.weeklyHolidayPay, 4 * 6 * 10700);
  assert.equal(x.holidayMin, 600);
  assert.equal(x.holidayPremium, 10 * 10700 / 2); // 8h + 2h 두 일요일로 나눠 8h 초과 100% 없음
  assert.equal(x.workedMin, (20 * 6 + 10) * 60);
});

test("5인 이상 하루 10h: 1일 8h 초과 2h × 50% 연장 가산 (T8과 같은 규칙)", () => {
  const x = calc({ ...EXAMPLE, days: 4, hours: 10, night: 0 }).row; // 주 40h
  // 2027-01 평일 월~목: 4·5·6·7, 11~14, 18~21, 25~28 = 16일
  assert.equal(x.dailyOTMin, 16 * 120);
  assert.equal(x.overtimePremium, 16 * 2 * 10700 / 2);
});

test("입력 확인: 시급 없음·근무일 7일·야간 > 근무시간·휴일 한도", () => {
  assert.ok(check({ ...EXAMPLE, wage: 0 }).error);
  assert.ok(check({ ...EXAMPLE, days: 7 }).error);
  assert.ok(check({ ...EXAMPLE, night: 7 }).error);
  assert.ok(check({ ...EXAMPLE, holidayHours: sundaysOf("2027-01").sundays.length * 8 + 1 }).error);
  assert.equal(check(EXAMPLE), null);
});

// 계약시간·재직 마지막 날 (2026-12-23). 근거: 임금근로시간과-1736(2021-08-04), 기간제법 제6조③. 본부 template/NOTES.md "v2.1 원문 확인"
const FOUR = { ...EXAMPLE, hours: 4, night: 0 }; // 주 5일 × 4h, 2027-01 (일요일 3·10·17·24·31)

test("새 칸을 비우면(없음·null·빈 문자열) 결과가 같다", () => {
  for (const h of [EXAMPLE, FOUR, { ...EXAMPLE, absentWeeks: 2, holidayHours: 10 }]) {
    assert.deepEqual(calc({ ...h, contractHours: null, lastDay: "", fullTimer: false }), calc(h));
  }
  assert.equal(calc(FOUR).row.weeklyHolidayPay, 5 * 4 * 10700);
});

test("재직 마지막 날 1/20(수): 그 뒤 근무 없음, 그 주 주휴 없음 (주휴 3주)", () => {
  const r = calc({ ...FOUR, lastDay: "2027-01-20" }), x = r.row;
  assert.equal(x.workedMin, 14 * 4 * 60); // 1, 4~8, 11~15, 18~20
  assert.equal(x.weeklyHolidayPay, 3 * 4 * 10700); // 3·10·17일
  assert.equal(r.paidWeeks, 3);
  // 5인 미만도 주휴 규칙은 같다
  assert.equal(calc({ ...FOUR, scale: "5인 미만", lastDay: "2027-01-20" }).row.weeklyHolidayPay, 3 * 4 * 10700);
});

test("재직 마지막 날 경계: 금·토요일이면 그 주 주휴 없음, 일요일이면 있음", () => {
  assert.equal(calc({ ...FOUR, lastDay: "2027-01-22" }).row.weeklyHolidayPay, 3 * 4 * 10700);
  assert.equal(calc({ ...FOUR, lastDay: "2027-01-23" }).row.weeklyHolidayPay, 3 * 4 * 10700);
  assert.equal(calc({ ...FOUR, lastDay: "2027-01-24" }).row.weeklyHolidayPay, 4 * 4 * 10700);
  // 이 달 뒤의 날짜는 이 달 결과를 바꾸지 않는다
  assert.deepEqual(calc({ ...FOUR, lastDay: "2027-02-10" }).row, calc(FOUR).row);
});

test("재직 마지막 날 + 결근·휴일근무: 결근은 주휴가 있던 주에서 빠지고, 휴일근무는 재직 중인 일요일까지만", () => {
  const h = { ...FOUR, lastDay: "2027-01-20" };
  const x = calc({ ...h, absentWeeks: 1 }).row;
  assert.equal(x.weeklyHolidayPay, 2 * 4 * 10700);
  assert.equal(x.workedMin, 13 * 4 * 60);
  assert.equal(calc({ ...h, holidayHours: 24 }).row.holidayMin, 24 * 60);
  assert.ok(calc({ ...h, holidayHours: 25 }).error);
});

test("계약 4h, 실제 6h (5인 이상): 하루 2h에 50% 가산, 주휴는 계약시간 기준", () => {
  const r = calc({ ...FOUR, hours: 6, contractHours: 4 }), x = r.row;
  assert.equal(x.basePay, 126 * 10700);
  assert.equal(x.weeklyHolidayPay, 5 * 4 * 10700); // 6h가 아니라 4h
  assert.equal(x.shortExcessMin, 21 * 120 + 4 * 120); // 1월 21일 + 1/3 일요일 주의 지난달 4일(12/28~31)
  assert.equal(x.overtimePremium, 25 * 10700); // 50h × 50%
  assert.equal(r.weeklyHours, 20);
});

test("계약시간 초과: 5인 미만·통상근로자는 가산 없음, 하루 8h 초과분은 두 번 세지 않음", () => {
  const h = { ...FOUR, hours: 6, contractHours: 4 };
  assert.equal(calc({ ...h, scale: "5인 미만" }).row.overtimePremium, 0);
  assert.equal(calc({ ...h, fullTimer: true }).row.overtimePremium, 0);
  const x = calc({ ...h, days: 3, hours: 10 }).row; // 하루 4h → 10h: 6h 초과(4h는 계약 초과, 2h는 8h 초과)
  assert.equal(x.dailyOTMin / x.workedMin, 2 / 10);
  assert.equal(x.shortExcessMin, 5 * 3 * 240);
});

test("새 칸 입력 확인: 계약시간 0·8h 초과, 계산할 달보다 앞선 날, 잘못된 날짜", () => {
  assert.ok(check({ ...FOUR, contractHours: 0 }).error);
  assert.ok(check({ ...FOUR, contractHours: 8.5 }).error);
  assert.ok(check({ ...FOUR, lastDay: "2026-12-31" }).error);
  assert.ok(check({ ...FOUR, lastDay: "2027-02-30" }).error);
  assert.equal(check({ ...FOUR, contractHours: 8, lastDay: "2027-01-01" }), null);
});

test("엔진 사본이 본부 원본과 같은지 (본부 저장소가 옆에 있을 때만)", (t) => {
  const hq = new URL("../../../ventures/payroll-template/template/engine.mjs", import.meta.url);
  if (!existsSync(hq)) return t.skip("본부 원본 없음");
  assert.equal(readFileSync(new URL("../docs/assets/alba-pay-engine.js", import.meta.url), "utf8"), readFileSync(hq, "utf8"));
});

test("판매 엑셀은 12-25에 v2.1로 바꿔 옛 차이 안내를 지웠고, 1월 급여는 설정에서 1.0%를 고르라고 알린다 (엑셀 기본값은 아직 0.9%)", async () => {
  const { readFileSync } = await import("node:fs");
  for (const p of ["alba-pay", "insurance", "juhyu-pay", "severance"]) {
    const html = readFileSync(new URL(`../docs/${p}/index.html`, import.meta.url), "utf8");
    assert.ok(!/급여대장 엑셀과 같은 엔진/.test(html), p);
  }
  const alba = readFileSync(new URL("../docs/alba-pay/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(alba, /일요일 전에 그만둔 주에도 주휴수당을 넣고/);
  assert.match(alba, /설정 시트의 고용보험 요율에서 1\.0%를 고르세요/);
});
