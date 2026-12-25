// 연차 황금연휴 계산기 엔진 검증 (docs/assets/leave-plan.js). `npm test` (빌드 뒤)
// 2027년 숫자는 언론 보도(월력요항 기준: 쉬는 날 119일, 추석 연차 2일로 9일, 개천절~한글날 연차 4일로 10일)와 같아야 한다.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { COMBOS_2027, HOL_2027, TRAVEL_PICKS } from "../src/calculators/holiday-leave.mjs";

const ctx = { console };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js", "docs/assets/leave-plan.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const { N, LP } = ctx;
let n = 0, failed = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { failed++; console.error("FAIL " + name + "\n  " + e.message); } };
const iso = (d) => N.iso(d);

t("2027 쉬는 날 119일, 평일 공휴일 15일", () => {
  const s = LP.yearStats(2027);
  assert.equal(s.offDays, 119); assert.equal(s.weekdayHolidays, 15);
});
t("2027 추석: 연차 2일(9/13, 9/17)로 9/11~9/19 9일", () => {
  const w = LP.windows(2027, 2).find((x) => iso(x.start) === "2027-09-11" && iso(x.end) === "2027-09-19");
  assert.ok(w); assert.equal(w.total, 9); assert.equal(w.leave, 2);
  assert.equal(w.leaveDays.map(iso).join(), "2027-09-13,2027-09-17");
});
t("2027 개천절~한글날: 연차 4일로 10/2~10/11 10일이 연차 4일 이하 최장", () => {
  const w = LP.longest(2027, 4);
  assert.equal(iso(w.start), "2027-10-02"); assert.equal(iso(w.end), "2027-10-11"); assert.equal(w.total, 10);
});
t("설명 카드의 2027 꿀조합 표가 엔진 결과와 같다", () => {
  const ws = LP.windows(2027, 4);
  for (const row of COMBOS_2027) {
    const [s, e, leave, total] = row[4];
    const w = ws.find((x) => iso(x.start) === s && iso(x.end) === e);
    assert.ok(w, row[0] + " " + s + "~" + e + " 구간 없음");
    assert.equal(w.leave, leave, row[0] + " 연차"); assert.equal(w.total, total, row[0] + " 일수");
  }
});
t("설명 카드의 2027 공휴일 표가 N.holidays(2027)과 같다(24일)", () => {
  const hs = N.holidays(2027);
  assert.equal(hs.length, 24);
  const names = HOL_2027.map(([, nm]) => nm);
  for (const h of hs) assert.ok(names.some((nm) => nm.includes(h.name.replace(" 연휴", ""))), h.name + " 표에 없음");
});
t("추천 조합: 연차 예산을 넘지 않고 구간이 겹치지 않는다(2026~2028, 1~15일)", () => {
  for (const y of [2026, 2027, 2028]) for (let b = 1; b <= 15; b++) {
    const p = LP.plan(y, b);
    assert.ok(p.used <= b, `${y} ${b}`);
    for (let i = 1; i < p.chosen.length; i++) assert.ok(p.chosen[i - 1].end < p.chosen[i].start, `${y} ${b} 겹침`);
    if (b > 1) assert.ok(p.total >= LP.plan(y, b - 1).total, `${y} ${b} 단조`);
  }
});
t("2027 연차 5일 추천 = 설 9일 + 노동절 5일 + 추석 6일 = 20일", () => {
  const p = LP.plan(2027, 5);
  assert.equal(p.total, 20); assert.equal(p.used, 5);
});
t("오늘 이후만: 지난 연휴와 연차 쓸 날이 지난 연휴를 뺀다", () => {
  const at = (s, b = 5) => LP.plan(2027, b, N.parseISO(s)), seol = (s) => LP.windows(2027, 3, N.parseISO(s)).some((w) => iso(w.start) === "2027-02-06" && w.leave === 3);
  const all = LP.plan(2027, 5);
  for (const s of ["2026-12-26", "2027-01-01", "2027-02-05", "2027-02-08", "2027-02-10"]) assert.equal(at(s).chosen.map((w) => iso(w.start)).join(), all.chosen.map((w) => iso(w.start)).join(), s);
  assert.ok(seol("2027-02-10"), "연휴 도중 2/10~12 연차는 아직 쓸 수 있다");
  assert.ok(!seol("2027-02-11"), "2/10이 지났으면 뺀다");
  for (const s of ["2027-02-11", "2027-05-10", "2027-09-20", "2027-12-26"]) for (let b = 1; b <= 15; b++) {
    const T = N.parseISO(s), p = at(s, b);
    assert.ok(p.used <= b);
    for (const w of p.chosen) assert.ok(w.end >= T && w.leaveDays.every((d) => d >= T), `${s} ${b}`);
    for (const g of LP.ladder(2027, 4, T)) for (const w of g.steps) assert.ok(w.end >= T, `${s} 사다리`);
  }
  assert.equal(LP.longest(2027, 5, N.parseISO("2027-12-31")), null);
  assert.equal(at("2027-12-31").chosen.length, 0);
});
t("빌드된 페이지: 대가 문구가 첫 쿠팡 링크보다 먼저, 링크 sponsored, 사이트맵", () => {
  const h = readFileSync("docs/holiday-leave/index.html", "utf8");
  const disc = "쿠팡 파트너스 활동의 일환으로, 구매가 일어나면 날셈이 일정액의 수수료를 받습니다";
  const first = h.indexOf("link.coupang.com");
  assert.ok(first > 0 && h.indexOf(disc) > 0 && h.indexOf(disc) < first);
  const links = h.match(/<a [^>]*href="https:\/\/link\.coupang\.com[^>]*>/g) || [];
  assert.equal(links.length, TRAVEL_PICKS.reduce((s, g) => s + g.items.length, 0));
  assert.ok(links.every((a) => a.includes('rel="sponsored nofollow noopener"')));
  assert.ok(h.includes("/assets/leave-plan.js?v=") && h.includes("/assets/leave-plan-ui.js?v="));
  assert.ok(readFileSync("docs/sitemap.xml", "utf8").includes("https://nalsem.suik.me/holiday-leave/"));
});
t("2027 설: 연차 3일(2/10~12)로 2/6~2/14 9일, 설명문·검색어에 설 연휴", () => {
  const w = LP.windows(2027, 3).find((x) => iso(x.start) === "2027-02-06" && iso(x.end) === "2027-02-14");
  assert.ok(w); assert.equal(w.total, 9); assert.equal(w.leaveDays.map(iso).join(), "2027-02-10,2027-02-11,2027-02-12");
  const h = readFileSync("docs/holiday-leave/index.html", "utf8");
  const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  assert.ok(d.includes("2027 설 연휴(2월 6~9일)는 연차 3일(2/10~12)을 붙이면 9일"), d);
  assert.ok(h.includes("2027 설 연휴"));
});
t("제목·H1·설명 앞부분이 '2027 연차 꿀조합'이고 연차 5일 20일 숫자가 엔진과 같다 (G-1222-07)", () => {
  const p = LP.plan(2027, 5);
  assert.equal(p.total, 20);
  assert.equal(p.chosen.map((w) => w.total).join(), "9,5,6");
  const h = readFileSync("docs/holiday-leave/index.html", "utf8");
  assert.ok(h.includes("<title>2027 연차 꿀조합·황금연휴 계산기 | 날셈</title>"));
  assert.ok(h.includes("<h1>2027 연차 꿀조합·황금연휴 계산기</h1>"));
  const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  assert.ok(d.startsWith("2027 연차 꿀조합·황금연휴 계산기. 연차 5일이면 설 9일+노동절 5일+추석 6일로 20일."), d);
});
t("쿠팡 링크 클릭은 공용 data-aff-pick 측정(페이지 스크립트는 따로 안 세서 두 번 세지 않음)", () => {
  const ui = readFileSync("docs/assets/leave-plan-ui.js", "utf8");
  assert.ok(!ui.includes('"affiliate_click"'));
  const h = readFileSync("docs/holiday-leave/index.html", "utf8");
  const total = TRAVEL_PICKS.reduce((s, g) => s + g.items.length, 0);
  assert.equal((h.match(/<a class="kp-buy" href="https:\/\/link\.coupang\.com[^"]*" target="_blank" rel="sponsored nofollow noopener" data-aff-pick data-aff-id="[A-Za-z0-9]+" data-aff-net="coupang">/g) || []).length, total);
});

t("설 시즌 쿠팡 묶음: 귀성 선물이 맨 앞, 묶음은 꿀조합 표 다음·공휴일 표 앞, 함께 보기에 설 연휴 계산", () => {
  assert.equal(TRAVEL_PICKS[0].label, "설 귀성 선물");
  const h = readFileSync("docs/holiday-leave/index.html", "utf8");
  const pick = h.indexOf("<h2>설 연휴 귀성·여행 준비물</h2>");
  assert.ok(pick > h.indexOf("<h2>2027년 연차 꿀조합 한눈에</h2>") && pick < h.indexOf("<h2>2027년 공휴일과 대체공휴일</h2>"));
  assert.ok(h.indexOf("link.coupang.com/a/iYxOMGcj2y") > pick && h.indexOf("link.coupang.com/a/iYxOMGcj2y") < h.indexOf("link.coupang.com/a/iYxobl9gQu"));
  const rel = (h.match(/<h2>함께 보기<\/h2><div class="related">(.*?)<\/div><\/div>/s) || [])[1] || "";
  assert.ok(rel.includes('href="/seollal-2027/"'));
});

t("연휴 ↔ 세뱃돈 함께 보기 서로 링크", () => {
  const rel = (f) => (readFileSync(f, "utf8").match(/<h2>함께 보기<\/h2><div class="related">(.*?)<\/div><\/div>/s) || [])[1] || "";
  assert.ok(rel("docs/holiday-leave/index.html").includes('href="/sebaetdon/"'));
  assert.ok(rel("docs/sebaetdon/index.html").includes('href="/holiday-leave/"'));
});

console.log(`leave plan: ${n} passed, ${failed} failed`);
if (failed) process.exit(1);
