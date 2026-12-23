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

test("화면 입력: 1인 금액을 원 단위까지 바르게 읽는다 ('39,900원'→500만, '1만5천'→15만, '３'→0 이던 결함)", async () => {
  const { openPage } = await import("./seol-page.mjs"), go = await openPage("seolgift", "sgf");
  const sum = (v) => go({ "sg-parents-n": "2분", "sg-parents-a": v }).text;
  for (const [v, s] of [["5", "10"], ["5만원", "10"], ["50,000원", "10"], ["1만5천", "3"], ["1만 5천원", "3"], ["7.5", "15"], ["３", "6"], ["39,900원", "7.98"]]) assert.ok(sum(v).includes(`합계 (2명) ${s}만 원 `), `${v} → ${sum(v).slice(0, 60)}`);
});
test("화면 입력: 못 읽는 값과 한도 초과는 계산하지 않고, 인원이나 금액이 빈 줄은 알린다", async () => {
  const { openPage } = await import("./seol-page.mjs"), go = await openPage("seolgift", "sgf");
  for (const [id, label, values] of [["sg-parents-a", "부모님 (양가) 1인 금액", ["-3", "3~5", "50000", "5천", "501"]], ["sg-kids-n", "조카·아이 인원", ["3~5", "-3", "31", "2.5", "세 명"]]]) for (const v of values) {
    const r = go({ "sg-parents-n": "2", "sg-parents-a": "10", "sg-kids-a": "5", [id]: v });
    assert.ok(r.text.includes(`${label} '${v}'`) && !r.text.includes("용돈 합계") && !r.counted, `${label} ${v} → ${r.text.slice(0, 90)}`);
  }
  const r = go({ "sg-parents-n": "2", "sg-parents-a": "10", "sg-elders-a": "7", "sg-kids-n": "3" }).text;
  assert.match(r, /합계 \(5명\) 20만 원 .*친척 어른: 인원이 비어 있어 합계에서 뺐어요.*조카·아이: 1인 금액이 비어 있어 0원으로 계산했어요/);
});
test("상한 비교: 5만 400원은 5만 원으로 깎여 '안'이 되지 않는다", () => {
  const r = giftBudget({ rows: { boss: { count: 1, amount: 5.04 } }, gov: { boss: true }, kind: { boss: "other" }, date: "2027-01-20" });
  assert.equal(r.overs.length, 1); assert.equal(r.total, 5.04); assert.equal(formatManwon(3.9999), "3.9999만 원");
});
test("세뱃돈 계산기로 합계를 옮길 때 용돈·세뱃돈이 두 번 더해질 수 있음을 화면과 카드에서 알린다", async () => {
  const { openPage } = await import("./seol-page.mjs"), go = await openPage("seolgift", "sgf");
  assert.ok(go({ "sg-parents-n": "2", "sg-parents-a": "20" }).text.includes("두 번 더해지지 않아요"));
  assert.ok(readFileSync("docs/seollal-gift-2027/index.html", "utf8").includes("두 번 더해지지 않아요"));
});
