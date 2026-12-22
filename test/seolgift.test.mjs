// 2027 설 선물 예산 계산기(docs/assets/seolgift-calc.js)와 빌드된 /seollal-gift-2027/ 검증. `npm test` (빌드 뒤)
// 기대값: 청탁금지법 시행령 별표 1(선물 5만 원, 농수산물 15만 원·설 기간 30만 원), 설날 2027-02-07 전 24일~후 5일.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { giftBudget, giftLimit, inHolidayPeriod, PERIOD, clampInputs, EXAMPLE, formatManwon } from "../docs/assets/seolgift-calc.js";

test("2027 설 선물 기간은 1월 14일~2월 12일 (설날 2월 7일 전 24일~후 5일)", () => {
  const d = (s) => new Date(s + "T00:00:00Z");
  assert.equal((d("2027-02-07") - d(PERIOD.from)) / 864e5, 24);
  assert.equal((d(PERIOD.to) - d("2027-02-07")) / 864e5, 5);
  assert.equal(inHolidayPeriod("2027-01-13"), false);
  assert.equal(inHolidayPeriod("2027-01-14"), true);
  assert.equal(inHolidayPeriod("2027-02-12"), true);
  assert.equal(inHolidayPeriod("2027-02-13"), false);
});

test("공직자등 선물 상한: 일반 5만, 농수산물 15만, 설 기간 농수산물 30만", () => {
  assert.equal(giftLimit("other", "2027-01-20"), 5);
  assert.equal(giftLimit("agri", "2026-12-21"), 15);
  assert.equal(giftLimit("agri", "2027-01-20"), 30);
});

test("합계·소계와 상한 초과 표시", () => {
  const r = giftBudget(EXAMPLE);
  assert.equal(r.total, 60); // 2×20 + 1×5 + 3×5
  assert.equal(r.people, 6);
  assert.equal(r.overs.length, 0);
  const over = giftBudget({ rows: { client: { count: 2, amount: 10 } }, gov: { client: true }, kind: { client: "other" }, date: "2027-01-20" });
  assert.equal(over.total, 20);
  assert.equal(over.overs.length, 1);
  assert.equal(over.rows[0].gov.limit, 5);
  const ok = giftBudget({ rows: { boss: { count: 1, amount: 20 } }, gov: { boss: true }, kind: { boss: "agri" }, date: "2027-02-01" });
  assert.equal(ok.overs.length, 0);
  assert.ok(giftBudget({ rows: {} }).error);
});

test("입력 범위와 표기", () => {
  const x = clampInputs({ rows: { kids: { count: "99", amount: "1,000" } } });
  assert.equal(x.rows.kids.count, 30);
  assert.equal(x.rows.kids.amount, 500);
  assert.equal(formatManwon(1200), "1,200만 원");
});

test("빌드된 /seollal-gift-2027/: 폼·법령 상한·기존 쿠팡 3개(대가 문구 먼저)·상호 링크·사이트맵", () => {
  const h = readFileSync("docs/seollal-gift-2027/index.html", "utf8");
  assert.ok(h.includes('id="sgf"') && h.includes("/assets/seolgift-ui.js?v="));
  assert.ok(h.includes("1월 14일~2월 12일"));
  assert.ok(h.includes("받는 사람별로 금액을 나눠 낸 공개 조사는 찾지 못했어요"));
  assert.ok(h.includes("2027 조사 아님"));
  const disc = h.indexOf("쿠팡 파트너스 활동의 일환"), link = h.indexOf("link.coupang.com");
  assert.ok(disc > 0 && link > disc, "대가 문구가 쿠팡 링크보다 먼저");
  assert.equal((h.match(/href="https:\/\/link\.coupang\.com/g) || []).length, 3);
  for (const code of ["iYxOMGcj2y", "iYxNTzTdvw", "iYxLX4Cxj2"]) assert.ok(h.includes(`data-aff-pick data-aff-id="${code}"`), code);
  for (const s of ["sebaetdon", "charye-cost", "seollal-2027", "holiday-leave"]) {
    assert.ok(h.includes(`href="/${s}/"`), s);
    assert.ok(readFileSync(`docs/${s}/index.html`, "utf8").includes('href="/seollal-gift-2027/"'), `${s} → 새 쪽`);
  }
  assert.ok(readFileSync("docs/sitemap.xml", "utf8").includes("/seollal-gift-2027/"));
});

test("빌드된 /seollal-gift-2027/: FAQ 구조화 데이터는 질문형, 제휴 카드·대가 문구 없음", () => {
  const h = readFileSync("docs/seollal-gift-2027/index.html", "utf8");
  const faq = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [].concat(JSON.parse(m[1]))).filter((x) => x["@type"] === "FAQPage").flatMap((x) => x.mainEntity);
  assert.ok(faq.length >= 5);
  const text = JSON.stringify(faq);
  assert.ok(!text.includes("쿠팡") && !text.includes("파트너스") && !text.includes("준비물 둘러보기"));
  for (const q of faq) assert.match(q.name, /[?？]$/);
});

test("소수점: 1인 7.5만 원은 75만 원이 아니라 7.5만 원, 5.5만 원은 상한 5만 원 초과", async () => {
  const G = await import("../docs/assets/seolgift-calc.js");
  const run = (count, amount) => G.giftBudget({ rows: { boss: { count, amount } }, gov: { boss: true }, kind: { boss: "other" }, date: "2027-01-20" });
  assert.deepEqual([run("2", "7.5").rows[0].amount, run("2", "7.5").total], [7.5, 15]);
  assert.equal(run("3", "0.1").total, 0.3);
  assert.equal(run("1", "5.5").overs.length, 1);
  assert.equal(run("1", "5").overs.length, 0);
  assert.equal(run("2.5", "1,00").total, 200);
  assert.equal(G.formatManwon(22.5), "22.5만 원");
});
