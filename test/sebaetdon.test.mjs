// 2027 설 세뱃돈 계산기(docs/assets/sebaetdon-calc.js) 검증. `npm test`
// 기대값: 토스 미니앱 '설날 세뱃돈 계산기'의 시험(toss-miniapp apps/sebaetdon/src/lib/calc.test.ts·dday.test.ts)과 같은 사례 + 손계산.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sebaetdon, fitBudget, billsForEnvelope, countBills, budgetMessage, daysUntilSeollal, ddayLabel, KID_AMOUNTS, ADULT_AMOUNTS, AGE_GROUPS, LEVELS, EXAMPLE, clampInputs, envelopeCount } from "../docs/assets/sebaetdon-calc.js";

const kids = (k = {}) => ({ preschool: 0, elementaryLow: 0, elementaryHigh: 0, middle: 0, high: 0, college: 0, ...k });
const inp = (o = {}) => ({ kids: kids(o.kids), adults: 0, level: "normal", budget: null, travel: null, gifts: null, ...o, kids: kids(o.kids) });

test("금액표: 토스 앱과 같은 6개 나이대 × 3개 기준, 어른 10·20·30만 원", () => {
  assert.deepEqual(KID_AMOUNTS, {
    preschool: { thrifty: 1, normal: 2, generous: 3 },
    elementaryLow: { thrifty: 2, normal: 3, generous: 5 },
    elementaryHigh: { thrifty: 3, normal: 5, generous: 7 },
    middle: { thrifty: 3, normal: 5, generous: 10 },
    high: { thrifty: 5, normal: 7, generous: 10 },
    college: { thrifty: 5, normal: 10, generous: 20 },
  });
  assert.deepEqual(ADULT_AMOUNTS, { thrifty: 10, normal: 20, generous: 30 });
  for (const { value } of LEVELS) {
    const a = AGE_GROUPS.map((g) => KID_AMOUNTS[g.id][value]);
    for (let i = 1; i < a.length; i++) assert.ok(a[i] >= a[i - 1], `${value}: 나이가 많을수록 같거나 많다`);
  }
});

test("신권: 봉투마다 5만 원권 먼저, 봉투끼리 합치지 않는다", () => {
  assert.deepEqual(billsForEnvelope(7), { fiveMan: 1, oneMan: 2 });
  assert.deepEqual(billsForEnvelope(20), { fiveMan: 4, oneMan: 0 });
  assert.deepEqual(countBills([{ perPerson: 3, count: 2 }]), { fiveMan: 0, oneMan: 6 });
  for (let n = 0; n <= 40; n++) { const b = billsForEnvelope(n); assert.equal(b.fiveMan * 5 + b.oneMan, n); }
});

test("토스 앱 표본: 미취학1·초등저2·중1·대1, 어른 2, 교통 10·선물 15 → 23 + 40 + 25 = 88만 원", () => {
  const r = sebaetdon(inp({ kids: { preschool: 1, elementaryLow: 2, middle: 1, college: 1 }, adults: 2, travel: 10, gifts: 15 }));
  assert.deepEqual(r.rows.map((x) => [x.label, x.perPerson, x.count, x.subtotal]), [["미취학", 2, 1, 2], ["초등 1~3학년", 3, 2, 6], ["중학생", 5, 1, 5], ["대학생·취준생", 10, 1, 10]]);
  assert.equal(r.kidsCount, 5);
  assert.equal(r.kidsTotal, 23);
  assert.equal(r.adultTotal, 40);
  assert.equal(r.grandTotal, 88);
  assert.deepEqual(r.bills, { fiveMan: 11, oneMan: 8 }); // 교통비·선물비는 신권에서 뺀다
  assert.equal(r.budgetPlan, null);
});

test("기준을 바꾸면 다른 열: 알뜰 58, 보통 88, 넉넉 128만 원", () => {
  const base = { kids: { preschool: 1, elementaryLow: 2, middle: 1, college: 1 }, adults: 2, travel: 10, gifts: 15 };
  assert.deepEqual(["thrifty", "normal", "generous"].map((level) => sebaetdon(inp({ ...base, level })).grandTotal), [1 + 4 + 3 + 5 + 20 + 25, 88, 3 + 10 + 10 + 20 + 60 + 25]);
});

test("아이 없이 어른 3분(넉넉) → 90만 원, 5만 원권 18장 / 사람이 없으면 오류", () => {
  const r = sebaetdon(inp({ adults: 3, level: "generous" }));
  assert.equal(r.kidsTotal, 0);
  assert.equal(r.grandTotal, 90);
  assert.deepEqual(r.bills, { fiveMan: 18, oneMan: 0 });
  assert.ok(sebaetdon(inp({})).error);
});

test("예산: 그대로·줄이기·딱 맞음·모자람 (토스 앱 사례)", () => {
  const eq = sebaetdon(inp({ kids: { middle: 1 }, budget: 5 })).budgetPlan;
  assert.equal(eq.status, "within"); assert.equal(budgetMessage(eq), "예산과 딱 맞아요.");
  const under = sebaetdon(inp({ kids: { elementaryHigh: 2 }, budget: 13 })).budgetPlan;
  assert.equal(under.diff, 3); assert.equal(budgetMessage(under), "예산보다 3만 원 적어요.");
  const fit = sebaetdon(inp({ kids: { elementaryHigh: 2, high: 2 }, budget: 12 })).budgetPlan;
  assert.deepEqual(fit.rows.map((x) => [x.perPerson, x.subtotal]), [[2, 4], [3, 6]]);
  assert.equal(budgetMessage(fit), "예산에 맞췄어요. 2만 원 남아요.");
  const exact = sebaetdon(inp({ level: "generous", kids: { middle: 1, college: 1 }, budget: 15 })).budgetPlan;
  assert.deepEqual(exact.rows.map((x) => x.perPerson), [5, 10]); assert.equal(budgetMessage(exact), "예산에 딱 맞췄어요.");
  const short = sebaetdon(inp({ kids: { preschool: 10, elementaryLow: 10 }, budget: 5 })).budgetPlan;
  assert.equal(short.status, "short"); assert.equal(short.diff, -15);
  assert.equal(budgetMessage(short), "1인 최소 1만 원으로 줄여도 예산이 15만 원 모자라요.");
  const mono = fitBudget([{ group: "preschool", perPerson: 5, count: 1, subtotal: 5 }, { group: "college", perPerson: 3, count: 1, subtotal: 3 }], 4);
  assert.deepEqual(mono.rows.map((x) => x.perPerson), [2, 2]);
});

test("페이지 예시: 아이 5명·어른 2분·예산 25 → 111만 원, 예산 안 105만 원 (손계산)", () => {
  const r = sebaetdon(EXAMPLE);
  assert.equal(r.kidsTotal, 29); // 2 + 5×2 + 7 + 10
  assert.equal(r.grandTotal, 111); // 29 + 40 + 12 + 30
  assert.deepEqual(r.bills, { fiveMan: 13, oneMan: 4 });
  const p = r.budgetPlan;
  assert.equal(p.status, "fitted");
  assert.deepEqual(p.rows.map((x) => x.perPerson), [1, 4, 6, 8]); // ⌊2·25/29⌋, ⌊5·25/29⌋, ⌊7·25/29⌋, ⌊10·25/29⌋
  assert.equal(p.kidsTotal, 23);
  assert.equal(p.diff, 2);
  assert.equal(p.grandTotal, 105);
  assert.deepEqual(p.bills, { fiveMan: 10, oneMan: 13 });
});

test("입력 정리: 범위 밖·글자는 범위 안으로, 0은 넣지 않음", () => {
  const c = clampInputs({ kids: { preschool: 99, high: -3, college: "2명" }, adults: 9, level: "x", budget: "0", travel: "12만 원", gifts: 123456 });
  assert.equal(c.kids.preschool, 10); assert.equal(c.kids.high, 0); assert.equal(c.kids.college, 2);
  assert.equal(c.adults, 6); assert.equal(c.level, "normal");
  assert.equal(c.budget, null); assert.equal(c.travel, 12); assert.equal(c.gifts, 9999);
});

test("설날 D-day: 2027-02-07 한국 시각 기준", () => {
  const kst = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h - 9);
  assert.equal(daysUntilSeollal(kst(2026, 11, 26)), 73);
  assert.equal(ddayLabel(kst(2027, 2, 6)), "2027 설날까지 D-1");
  assert.equal(ddayLabel(kst(2027, 2, 7, 0)), "오늘이 설날이에요"); // 한국 0시(UTC 전날 15시)
  assert.equal(ddayLabel(kst(2027, 2, 8)), "설날이 지났어요");
});

test("빌드된 /sebaetdon/: 신권 교환·봉투 카드가 화면과 FAQ 구조화 데이터에 같은 질문으로 들어가고 2027 교환 날짜를 지어내지 않는다", async () => {
  const { readFileSync } = await import("node:fs");
  const h = readFileSync(new URL("../docs/sebaetdon/index.html", import.meta.url), "utf8");
  for (const q of ["세뱃돈 신권은 어디서, 언제 바꾸나요?", "세뱃돈 봉투는 어떻게 쓰고 건네나요?"]) {
    assert.ok(h.includes(`<h2>${q}</h2>`), `화면: ${q}`);
    assert.ok(h.includes(`"name":"${q}"`) || h.includes(`"name": "${q}"`), `FAQ: ${q}`);
  }
  assert.ok(h.includes("2027년 설 교환 기간과 한도는 아직 발표되지 않았어요"));
  assert.ok(!/2027년 (1|2)월 \d+일?~/.test(h), "2027 교환 기간 날짜 없음");
  const coupang = h.match(/<a [^>]*link\.coupang\.com[^>]*>/g) || [];
  assert.equal(coupang.length, 3);
  for (const a of coupang) assert.equal((a.match(/data-aff-(link|pick)\b/g) || []).length, 1);
  assert.ok(h.indexOf("쿠팡 파트너스 활동의 일환") < h.indexOf("link.coupang.com"), "대가 문구가 묶음 위");
});

test("빌드된 /sebaetdon/: 설 총 지출 체크 카드가 화면과 FAQ에 같이 들어가고, 출처 없는 평균 금액을 쓰지 않으며 쿠팡 링크는 3개 그대로", async () => {
  const { readFileSync } = await import("node:fs");
  const h = readFileSync(new URL("../docs/sebaetdon/index.html", import.meta.url), "utf8");
  const q = "설 총 지출은 세뱃돈만이 아니에요. 무엇을 같이 잡아야 하나요?";
  assert.ok(h.includes(`<h2>${q}</h2>`), "화면 카드");
  assert.ok(h.includes(`"name":"${q}"`) || h.includes(`"name": "${q}"`), "FAQ 구조화 데이터");
  const start = h.indexOf(`<h2>${q}</h2>`);
  const body = h.slice(start, h.indexOf("</div>", start));
  for (const w of ["세뱃돈", "부모님", "선물", "귀성 교통비", "차례 장보기"]) assert.ok(body.includes(w), `항목: ${w}`);
  assert.ok(!/평균|\d+\s*만\s*원/.test(body), "출처 없는 평균·금액 없음");
  assert.equal((h.match(/<a [^>]*link\.coupang\.com[^>]*>/g) || []).length, 3);
});

test("빌드된 /sebaetdon/: 증여세 안내 카드가 화면과 FAQ에 같이 들어가고, 공식 출처·공제 한도·상담 안내가 있으며 쿠팡 링크는 3개 그대로", async () => {
  const { readFileSync } = await import("node:fs");
  const h = readFileSync(new URL("../docs/sebaetdon/index.html", import.meta.url), "utf8");
  const q = "세뱃돈에도 증여세가 붙나요?";
  assert.ok(h.includes(`<h2>${q}</h2>`), "화면 카드");
  assert.ok(h.includes(`"name":"${q}"`) || h.includes(`"name": "${q}"`), "FAQ 구조화 데이터");
  const start = h.indexOf(`<h2>${q}</h2>`);
  const body = h.slice(start, h.indexOf("</div>", start));
  for (const w of ["제46조", "시행령 제35조", "통상 필요하다고 인정되는", "해당 용도에 직접 지출한 것", "제35조 제4항", "예금하거나 투자하면 증여로 볼 수 있어요", "4촌 이내 혈족·3촌 이내 인척", "제53조", "5,000만 원", "2,000만 원", "1,000만 원", "10년", "126"]) assert.ok(body.includes(w), `내용: ${w}`);
  assert.ok(body.includes('<p class="src">출처: ') && body.includes("국세청") && body.includes("law.go.kr"), "공식 출처");
  assert.ok(!/무조건|절대|걱정 없|안 내도 돼/.test(body), "단정 표현 없음");
  for (const u of ["https://www.law.go.kr/법령/상속세및증여세법/제46조", "https://www.law.go.kr/법령/상속세및증여세법/제53조", "https://www.law.go.kr/법령/상속세및증여세법시행령/제35조"]) assert.ok(body.includes(`href="${u}"`), `원문 링크: ${u}`);
  assert.ok(!/coupang|sponsored/.test(body), "이 카드엔 제휴 링크 없음");
  const faq = JSON.parse(h.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage".*?)<\/script>/)[1]);
  const a = faq.mainEntity.find((e) => e.name === q).acceptedAnswer.text;
  assert.ok(a.includes("해당 용도에 직접 지출한 것") && a.includes("126") && !/<a |law\.go\.kr\/법령/.test(a), "FAQ 답에 새 문장, 링크 태그 없음");
  assert.equal((h.match(/<a [^>]*link\.coupang\.com[^>]*>/g) || []).length, 3);
});

test("봉투 매수: 아이 1명당 세뱃돈 봉투 1장, 어른 1분당 용돈 봉투 1장", () => {
  assert.deepEqual(envelopeCount(sebaetdon(EXAMPLE)), { kids: sebaetdon(EXAMPLE).kidsCount, adults: 2, total: sebaetdon(EXAMPLE).kidsCount + 2 });
  assert.deepEqual(envelopeCount(sebaetdon(inp({ kids: { high: 3 } }))), { kids: 3, adults: 0, total: 3 });
  assert.deepEqual(envelopeCount(sebaetdon(inp({ adults: 4 }))), { kids: 0, adults: 4, total: 4 });
  assert.deepEqual(envelopeCount(null), { kids: 0, adults: 0, total: 0 });
});

test("빌드된 /sebaetdon/: 결과 봉투 준비 줄은 기존 쿠팡 링크(봉투·용돈 박스)와 대가 문구를 폼에서 받아 쓰고, 측정 속성이 붙는다", async () => {
  const { readFileSync } = await import("node:fs");
  const { AFF, AFF_DISC } = await import("../src/calculators/sebaetdon.mjs");
  const h = readFileSync(new URL("../docs/sebaetdon/index.html", import.meta.url), "utf8");
  const form = (h.match(/<form id="sbf"[^>]*>/) || [""])[0];
  const url = (id) => AFF.items.find((x) => x.id === id).url;
  assert.ok(form.includes(`data-aff-envelope="${url("envelope")}"`), "봉투 링크");
  assert.ok(form.includes(`data-aff-money-box="${url("money-box")}"`), "용돈 박스 링크");
  assert.ok(form.includes(`data-aff-disc="${AFF_DISC}"`), "대가 문구");
  assert.equal((h.match(/<a [^>]*link\.coupang\.com[^>]*>/g) || []).length, 3, "정적 쿠팡 링크는 3개 그대로");
  const ui = readFileSync(new URL("../docs/assets/sebaetdon-ui.js", import.meta.url), "utf8");
  for (const id of ["result-envelope", "result-money-box"]) assert.ok(new RegExp(`data-aff-link data-aff-id="${id}" data-aff-net="coupang"`).test(ui), id);
  assert.ok(/<p class="wd-aff-disc"><b>광고<\/b> \$\{esc\(affDisc\)\}<\/p><ul class="wd-aff-list">\$\{links\.join/.test(ui), "대가 문구가 링크 목록 위");
  assert.ok(/rel="sponsored nofollow noopener" data-aff-link data-aff-id="result-envelope"/.test(ui));
});

test("나이대별 범위 보기: 보도 범위와 알뜰·보통·넉넉, 보통은 모두 범위 안, 범위 밖 칸은 * 표시, 한계 문구", async () => {
  const { REPORTED_RANGES, inReportedRange, REPORTED_SOURCE } = await import("../docs/assets/sebaetdon-calc.js");
  assert.deepEqual(REPORTED_RANGES, { preschool: [1, 3], elementaryLow: [1, 3], elementaryHigh: [3, 5], middle: [5, 10], high: [5, 10], college: [10, 20] });
  for (const g of AGE_GROUPS) assert.ok(inReportedRange(g.id, "normal"), `${g.label} 보통은 보도 범위 안`);
  const out = AGE_GROUPS.flatMap((g) => LEVELS.filter((l) => !inReportedRange(g.id, l.value)).map((l) => `${g.id}:${l.value}`));
  assert.deepEqual(out, ["elementaryLow:generous", "elementaryHigh:generous", "middle:thrifty", "college:thrifty"]);
  const { readFileSync } = await import("node:fs");
  const h = readFileSync(new URL("../docs/sebaetdon/index.html", import.meta.url), "utf8");
  assert.ok(h.includes("나이대별 세뱃돈, 알뜰·보통·넉넉하게 얼마씩인가요?"));
  assert.ok(h.includes("보도 1만~3만 원") && h.includes("보도 10만~20만 원"));
  assert.ok(h.includes("이 범위는 공식 통계가 아니에요") && h.includes("조사에서 나온 숫자가 아니에요"));
  assert.ok(h.includes(REPORTED_SOURCE.slice(0, 20)));
  assert.ok(!h.includes("범위의 가운데 값"), "사실과 다른 '가운데 값' 설명 제거");
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const faq = ld.flatMap((x) => (x["@graph"] || [x])).find((x) => x["@type"] === "FAQPage");
  const qs = faq.mainEntity.map((e) => e.name);
  assert.ok(qs.includes("초등학생 세뱃돈은 얼마가 적당한가요?"));
  assert.ok(!faq.mainEntity.some((e) => /쿠팡|수수료/.test(e.acceptedAnswer.text)), "FAQ에 제휴 문구 없음");
});

test("소수점: 12.5를 125로 읽지 않는다 (인원·예산은 버림, 교통·선물비는 반올림)", async () => {
  const S = await import("../docs/assets/sebaetdon-calc.js");
  const r = S.sebaetdon({ kids: { middle: "1.5" }, adults: "2.9", level: "normal", budget: "4.9", travel: "12.5", gifts: "1,000" });
  assert.deepEqual([r.kidsCount, r.adults, r.inputs.budget, r.travel, r.gifts], [1, 2, 4, 13, 1000]);
  assert.doesNotMatch(readFileSync("docs/assets/sebaetdon-ui.js", "utf8"), /value\)\.replace\(\/\[\^0-9\]/, "화면에서 소수점을 먼저 지우면 안 된다");
});

test("화면 입력: 원·천·전각을 바르게 읽고 만 원 단위로 맞춘 금액은 알린다 ('50,000원'→9,999만, '1만5천'→15만, '３'→0 이던 결함)", async () => {
  const { openPage } = await import("./seol-page.mjs"), go = await openPage("sebaetdon", "sbf");
  const travel = (v) => go({ "sb-adults": "1", "sb-travel": v }).text;
  for (const [v, sum] of [["5", 25], ["5만", 25], ["5만원", 25], ["50,000원", 25], ["12만 원", 32], ["３", 23], ["", 20]]) assert.ok(travel(v).includes(`기준) ${sum}만 원 `), `${v} → ${travel(v).slice(0, 90)}`);
  assert.match(travel("1만5천"), /기준\) 22만 원 .*귀성 교통비 1\.5만 원은 만 원 단위로 반올림해 2만 원으로 계산했어요/);
  assert.match(travel("4천원"), /기준\) 20만 원 .*귀성 교통비 0\.4만 원은 1만 원이 안 돼 계산에 넣지 않았어요/);
  assert.match(go({ "sb-middle": "３명", "sb-budget": "12만5천원" }).text, /세뱃돈 15만 원 .*예산 12만 원에 맞춘 안 .*세뱃돈 예산 12\.5만 원은 만 원 단위로 내려 12만 원/);
  assert.ok(!travel("12").includes("만 원 단위로"), "그대로 계산한 값에는 알림이 없다");
});
test("화면 입력: 음수·범위·모호한 글자·한도 초과는 어느 칸인지 알리고 계산하지 않는다 ('3~5'→35, 어른 8분→6분이던 결함)", async () => {
  const { openPage } = await import("./seol-page.mjs"), go = await openPage("sebaetdon", "sbf");
  for (const [id, label, values] of [
    ["sb-travel", "귀성 교통비", ["-3", "3~5", "50000", "5천", "1만5", "3명", "약 5만"]],
    ["sb-budget", "세뱃돈 예산", ["-30", "20~30", "300000"]],
    ["sb-middle", "중학생", ["-3", "3~5", "1.5", "세 명", "12", "5만원"]],
    ["sb-adults", "부모님·어른 수", ["8", "2~4"]],
  ]) for (const v of values) {
    const r = go({ "sb-high": "1", [id]: v });
    assert.ok(r.text.includes(`${label} '${v}'`) && !r.text.includes("올해 설에 나갈 돈") && !r.counted, `${label} ${v} → ${r.text.slice(0, 90)}`);
  }
  assert.match(go({ "sb-high": "1", "sb-travel": "50000" }).text, /50000원처럼 '원'을 붙여/);
});
