// 해가 바뀌는 때 틀리던 것들 (2026-12-23 점검). 기대값은 달력·교육부 발표·학사 규칙(3월 입학, 2월 졸업)에서 손으로 정했다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { calculators } from "../src/calculators/index.mjs";
import { home } from "../src/home.mjs";
const ctx = { console, URLSearchParams, TextEncoder }; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["vendor/korean-lunar-calendar.min.js", "calc.js", "exam-planner.js", "tax.js"]) vm.runInContext(readFileSync(`docs/assets/${f}`, "utf8"), ctx);
const { N, EP, TAX } = ctx, d = (s) => N.parseISO(s);
const page = (slug) => calculators.find((c) => c.slug === slug).script;

test("다음 공휴일: 12월 26~31일에는 다음 해 신정, 지난해를 볼 때는 그해 첫 공휴일", () => {
  const h = (y, t) => { const x = N.headHoliday(y, d(t)); return `${N.iso(x.date)} ${x.name}`; };
  assert.equal(h(2026, "2026-12-25"), "2026-12-25 성탄절");
  assert.equal(h(2026, "2026-12-26"), "2027-01-01 신정");
  assert.equal(h(2026, "2026-12-31"), "2027-01-01 신정");
  assert.equal(h(2027, "2027-01-01"), "2027-01-01 신정");
  assert.equal(h(2026, "2027-01-15"), "2026-01-01 신정");
  assert.match(page("holidays"), /N\.headHoliday\(y,T\)/);
});
test("학교 상태: 1~2월에는 그해 3월 입학 예정 학교가 입학 전", () => {
  const st = (y, t) => { const s = N.school(y); return [[s.elemIn, s.elemOut], [s.midIn, s.midOut], [s.highIn, s.highOut], [s.univIn, s.univOut]].map(([i, o]) => N.schoolStatus(i, o, d(t))).join(); };
  assert.equal(st(2020, "2027-01-01"), "입학 전,입학 전,입학 전,입학 전");
  assert.equal(st(2020, "2027-03-02"), "재학 중,입학 전,입학 전,입학 전");
  assert.equal(st(2014, "2027-02-28"), "재학 중,입학 전,입학 전,입학 전");
  assert.equal(st(2014, "2027-03-01"), "졸업,재학 중,입학 전,입학 전");
  assert.equal(st(2008, "2027-01-15"), "졸업,졸업,재학 중,입학 전");
  assert.equal(st(2014, "2026-12-31"), "재학 중,입학 전,입학 전,입학 전");
  assert.match(page("school"), /N\.schoolStatus\(i,o,T\)/);
});
test("홈 수능 D-day: 수능이 지난 11~12월에도 다음 수능을 센다", () => {
  const n = (t) => N.iso(N.nextSuneung(d(t)).date);
  assert.equal(n("2026-11-19"), "2026-11-19");
  assert.equal(n("2026-11-20"), "2027-11-18");
  assert.equal(n("2026-12-31"), "2027-11-18");
  assert.equal(n("2027-01-01"), "2027-11-18");
  assert.match(home.script([]), /N\.nextSuneung\(t\)/);
});
test("수능 쪽 문구의 날짜는 지난 수능이 아니라 다음 수능", () => {
  const c = calculators.find((x) => x.slug === "suneung");
  for (const s of [c.lede, c.description]) assert.match(s, /2028학년도 수능.*2027년 11월 18일/);
});
test("자격증 계획표: 시험 기간이 시작된 회차를 처음 값으로 고르지 않는다", () => {
  assert.equal(EP.defaultExam("2026-12-31").id, "g1w");
  assert.equal(EP.defaultExam("2027-02-11").id, "g1w");
  assert.equal(EP.defaultExam("2027-02-12").id, "g2w");
  assert.equal(EP.defaultExam("2027-08-13"), null);
  for (const t of ["2026-12-31", "2027-02-11", "2027-02-12", "2027-03-02"]) assert.ok(!EP.plan({ start: d(t), exam: d(EP.defaultExam(t).t1), total: 120, wd: 2, we: 4, off: [], review: 7 }).error, t);
});
test("맞벌이: 12월 사용분 안내는 한국 시간 2027-01-01 0시부터", () => {
  assert.equal(TAX.afterYearEnd(Date.parse("2026-12-31T23:59:59+09:00")), null);
  assert.match(TAX.afterYearEnd(Date.parse("2027-01-01T00:00:00+09:00")), /12월 31일에 끝나/);
});
test("2월 29일생: 평년에는 3월 1일에 한 살이 는다", () => {
  const b = d("2008-02-29"), a = (t) => { const x = N.ages(b, d(t)); return `${x.man} ${x.full.y}.${x.full.m}.${x.full.d}`; };
  assert.equal(a("2027-02-27"), "18 18.11.29");
  assert.equal(a("2027-02-28"), "18 18.11.30");
  assert.equal(a("2027-03-01"), "19 19.0.1");
  assert.equal(a("2028-02-28"), "19 19.11.30");
  assert.equal(a("2028-02-29"), "20 20.0.0");
  assert.equal(N.nextBirthday(b, d("2027-02-28")).days, 1);
});
test("프리랜서 계산기: 2027년이 되면 2026년 지급을 지난 일로 말한다", () => {
  const ui = readFileSync("docs/assets/freelancer-ui.js", "utf8");
  assert.match(ui, /N\.Y\(N\.today\(\)\) >= 2027\) notes\.push\(`2026년에 지급했다면/);
});
test("연차 계산기 화면: 오늘 이후로 추천하고 지난 연도 주소는 무시한다", () => {
  const ui = readFileSync("docs/assets/leave-plan-ui.js", "utf8");
  for (const s of ["LP.plan(y, n, T)", "LP.ladder(y, 4, T)", "LP.longest(y, k, T)", "qy >= now"]) assert.ok(ui.includes(s), s);
});
test("홈: 사이트맵의 모든 계산기 쪽으로 가는 링크가 있다 (사주 진로 쪽은 다른 17쪽에서 연결)", () => {
  const h = readFileSync("docs/index.html", "utf8");
  const missing = calculators.map((c) => c.slug).filter((s) => !h.includes(`href="/${s}/"`));
  assert.deepEqual(missing.filter((s) => s !== "saju-2027-career"), []);
});
