// 결혼 준비 계산기 3개(식대·축의금, 양가 분담, 결제 일정): 화면 입력 → 결혼 시트 엔진 변환(docs/assets/wedding-input.js) 검증. `npm test`
// 엔진(docs/assets/wedding-engine.js)은 본부 저장소 ventures/wedding-sheet/template/engine.mjs 를 그대로 복사했다.
// 엔진 자체는 본부에서 엑셀 수식과 53개 상황(검사 78,381개)을 대조했다. 여기서는 입력 변환과 페이지 예시 숫자를
// 시트 예시판 기대값(본부 test-report.md 4-2)과 손계산으로 확인한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { mealCalc, splitCalc, payCalc, payExampleFor, MEAL_EXAMPLE, SPLIT_EXAMPLE, PAY_EXAMPLE } from "../docs/assets/wedding-input.js";
import { HALLS } from "../src/calculators/wedding.mjs";
import { money, people, rate, reader } from "../docs/assets/wedding-read.js";

test("식대 예시 = 시트 예시판 하객식대 탭 (식사 135/121, 식대 16,896,000, 축의금 − 식대 13,194,000)", () => {
  const r = mealCalc(MEAL_EXAMPLE);
  assert.equal(r.groom.attend, 150);
  assert.equal(r.bride.attend, 134);
  assert.equal(r.groom.eat, 135);
  assert.equal(r.bride.eat, 121);
  assert.equal(r.billed, 256); // 보증 200 < 식사 256
  assert.equal(r.mealTotal, 16896000);
  assert.equal(r.shortfall, 0);
  assert.equal(r.groom.meal, 8910000); // 16,896,000 × 135/256
  assert.equal(r.bride.meal, 7986000);
  assert.equal(r.total.gift, 30090000);
  assert.equal(r.groom.net, 6970000);
  assert.equal(r.bride.net, 6224000);
  assert.equal(r.total.net, 13194000);
  assert.equal(r.breakEven, Math.ceil(16896000 / 284)); // 59,493원
});

test("보증 미달: 식사 인원이 보증보다 적으면 보증인원 기준으로 내고, 빈 자리 식대를 따로 보여 준다", () => {
  const r = mealCalc({ guarantee: 250, mealPrice: 80000, mealRatePct: null, groups: [{ side: "신랑측", invited: 100, ratePct: 100, gift: 100000 }, { side: "신부측", invited: 80, ratePct: 100, gift: 100000 }] });
  assert.equal(r.total.eat, 180);
  assert.equal(r.billed, 250);
  assert.equal(r.mealTotal, 250 * 80000);
  assert.equal(r.shortfall, 70 * 80000);
  assert.equal(r.toFill, 70);
  assert.equal(r.groom.meal + r.bride.meal, r.mealTotal); // 양가 몫 합 = 식대
});

test("식대 입력 오류: 식대·초대 인원이 없거나 100% 넘는 비율", () => {
  assert.ok(mealCalc({ ...MEAL_EXAMPLE, mealPrice: null }).error);
  assert.ok(mealCalc({ ...MEAL_EXAMPLE, groups: [] }).error);
  assert.ok(mealCalc({ ...MEAL_EXAMPLE, mealRatePct: 120 }).error);
  assert.ok(mealCalc({ ...MEAL_EXAMPLE, groups: [{ side: "신랑측", invited: 10, ratePct: 150, gift: 0 }] }).error);
});

test("분담 예시 손계산: 신부측 → 신랑측 2,584,297원", () => {
  const r = splitCalc(SPLIT_EXAMPLE), s = r.split;
  // 하객 비율 135/256 = 0.52734375 → 3,500,000 × 0.52734375 = 1,845,703.125 → 1,845,703
  assert.deepEqual(r.lines.map((x) => [x.groom, x.bride]), [[1845703, 1654297], [1470000, 1470000], [4000000, 0], [0, 2000000], [3600000, 2400000], [600000, 600000]]);
  assert.equal(s.groomBurden, 11515703);
  assert.equal(s.brideBurden, 8124297);
  assert.equal(s.totalBurden, 19640000);
  assert.equal(s.groomPaid, 13500000); // 예식장 + 예물 + 신혼여행
  assert.equal(s.bridePaid, 4940000); // 스드메 + 예단 (청첩장은 아직)
  assert.equal(s.groomShould, 10915703);
  assert.equal(s.direction, "신부측 → 신랑측");
  assert.equal(s.settleAmount, 2584297);
});

test("분담: 반올림해도 항목마다 양가 몫 합 = 금액, 하객 수가 비면 하객 비율은 반반", () => {
  const r = splitCalc({ defaultRatioPct: 33.3, guestsGroom: null, guestsBride: null, rows: [
    { name: "A", amount: 1455575, method: "비율", ratioPct: 70, payer: "신랑측" },
    { name: "B", amount: 1000001, method: "비율", ratioPct: null, payer: "분담대로" },
    { name: "C", amount: 999999, method: "하객 비율", ratioPct: null, payer: "아직" },
  ] });
  assert.equal(r.lines[0].groom, 1018903); // 1,455,575 × 70% = 1,018,902.5 → 1,018,903 (시트 NOTES.md 3장)
  for (const x of r.lines) assert.equal(x.groom + x.bride, x.amount);
  assert.equal(r.lines[1].groom, Math.round(1000001 * 0.333));
  assert.equal(r.lines[2].groom, 500000); // 999,999 × 0.5 = 499,999.5 → 500,000
  assert.ok(r.noGuests);
  // 분담대로 낸 항목은 정산 0, 아직 안 낸 항목은 정산에서 빠짐 → 신랑측이 A 전액을 냈으니 신부측 몫만큼 받는다
  assert.equal(r.split.direction, "신부측 → 신랑측");
  assert.equal(r.split.settleAmount, 1455575 - 1018903);
});

test("분담 입력 오류: 금액 있는 줄이 없거나 비율이 100% 넘음", () => {
  assert.ok(splitCalc({ rows: [{ name: "x", amount: null, method: "반반", payer: "아직" }] }).error);
  assert.ok(splitCalc({ defaultRatioPct: 150, rows: [{ name: "x", amount: 100, method: "반반", payer: "아직" }] }).error);
});

test("엔진 사본이 본부 원본과 같은지 (본부 저장소가 옆에 있을 때만)", (t) => {
  const hq = new URL("../../../ventures/wedding-sheet/template/engine.mjs", import.meta.url);
  if (!existsSync(hq)) return t.skip("본부 원본 없음");
  assert.equal(readFileSync(new URL("../docs/assets/wedding-engine.js", import.meta.url), "utf8"), readFileSync(hq, "utf8"));
});

test("결제 일정 예시 = 시트 예시판 요약 탭 (D-173, 39,236,000 / 1,800,000 / 37,436,000, 다음 12-01 D-8 임박)", () => {
  const r = payCalc(PAY_EXAMPLE);
  assert.equal(r.weddingDday, 173);
  assert.equal(r.contractTotal, 39236000);
  assert.equal(r.paid, 1800000);
  assert.equal(r.unpaid, 37436000);
  assert.equal(r.budgetLeft, 2764000);
  assert.equal(r.soonCount, 2);
  assert.equal(r.overdueCount, 0);
  assert.deepEqual([r.upcoming[0].date, r.upcoming[0].amount, r.upcoming[0].dday, r.upcoming[0].status], ["2026-12-01", 1000000, 8, "임박"]);
  assert.equal(r.upcoming.length, 5);
  // 월별: 11월 800,000(스드메·스냅 계약금), 예식 달 5월 23,536,000, 누적 39,236,000
  assert.deepEqual([r.months[0].month, r.months[0].total], ["2026-11", 800000]);
  assert.deepEqual([r.months.at(-1).month, r.months.at(-1).total, r.months.at(-1).cumulative], ["2027-05", 23536000, 39236000]);
  assert.equal(r.before.total, 1000000); // 10월 예식장 계약금
  assert.equal(r.noDate.total, 0); // 잔금 날짜가 빈 항목은 예식일로 잡힌다
});

test("결제 일정: 예시로 채우기는 날짜를 오늘 기준으로 옮겨도 D-day·상태가 같다", () => {
  const e = payExampleFor("2027-03-02");
  assert.equal(e.wedding, "2027-08-22");
  const r = payCalc(e);
  assert.equal(r.weddingDday, 173);
  assert.deepEqual([r.upcoming[0].dday, r.upcoming[0].status, r.contractTotal], [8, "임박", 39236000]);
});

test("결제 일정: 연체·금액 확인·날짜 없음·완료", () => {
  const r = payCalc({ today: "2026-12-10", wedding: "", budget: null, rows: [
    { name: "A", total: 1000000, dep: { amount: 300000, date: "2026-12-01", paid: false }, mid: {}, bal: { date: "2027-01-10", paid: false } },
    { name: "B", total: 500000, dep: { amount: 400000, date: "2026-12-20" }, mid: { amount: 200000, date: "2027-01-01" }, bal: { date: "" } },
    { name: "C", total: 300000, dep: {}, mid: {}, bal: { date: "" } },
    { name: "D", total: 200000, dep: { amount: 200000, date: "2026-11-01", paid: true }, mid: {}, bal: { date: "" } },
  ] });
  assert.deepEqual(r.lines.map((x) => x.status), ["연체", "금액 확인", "날짜 입력", "완료"]);
  assert.equal(r.overdueAmount, 300000);
  assert.equal(r.thisMonthDue, 400000); // B 계약금 12-20 (12-10 ~ 12-31)
  assert.deepEqual(r.amountIssues, ["B"]);
  assert.deepEqual(r.noDateItems, ["C"]);
  assert.equal(r.weddingDday, "");
});

test("결제 일정: 일부 회차만 날짜가 비어도 알려 준다", () => {
  const r = payCalc({ today: "2026-12-10", wedding: "2027-05-15", budget: null, rows: [
    { name: "예식장", total: 5000000, dep: { amount: 1000000, date: "" }, mid: { amount: 500000, date: "2027-02-01" }, bal: { date: "" } }, // 계약금만 날짜 없음
    { name: "스냅", total: 800000, dep: { amount: 300000, date: "", paid: true }, mid: {}, bal: { date: "" } }, // 낸 회차는 날짜가 없어도 알리지 않는다
    { name: "예물", total: 900000, dep: { amount: 400000, date: "" }, mid: { amount: 100000, date: "" }, bal: { date: "" } },
  ] });
  assert.deepEqual(r.noDateParts, [
    { name: "예식장", parts: ["계약금"], amount: 1000000 },
    { name: "예물", parts: ["계약금", "중도금"], amount: 500000 },
  ]);
  // 예식일이 없으면 잔금도 날짜 없음, 금액이 0인 회차는 빼고 센다
  const s = payCalc({ today: "2026-12-10", wedding: "", rows: [{ name: "C", total: 300000, dep: {}, mid: {}, bal: { date: "" } }] });
  assert.deepEqual(s.noDateParts, [{ name: "C", parts: ["잔금"], amount: 300000 }]);
  assert.deepEqual(payCalc(PAY_EXAMPLE).noDateParts, []);
});

test("결제 일정 입력 오류: 총액 없음, 기준일 없음", () => {
  assert.ok(payCalc({ ...PAY_EXAMPLE, rows: [] }).error);
  assert.ok(payCalc({ ...PAY_EXAMPLE, today: "" }).error);
});

test("제휴 링크 묶음: 페이지당 1곳, 대가 문구가 링크보다 먼저, 플랫폼 지정 문구, FAQ에 안 들어감, 가격 없음", () => {
  for (const slug of ["wedding-meal", "wedding-split", "wedding-payment"]) {
    const h = readFileSync(`docs/${slug}/index.html`, "utf8");
    const boxes = h.match(/<aside class="card bz wd-aff"[\s\S]*?<\/aside>/g) || [];
    assert.equal(boxes.length, 1, slug);
    const box = boxes[0];
    assert.ok(box.indexOf("수수료를 받습니다") < box.indexOf("<a "), `${slug}: 대가 문구가 첫 링크보다 앞`);
    if (box.includes("link.coupang.com")) assert.ok(box.includes("쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."), slug);
    if (box.includes("m=agoda")) assert.ok(box.includes("제휴마케팅이 포함된 광고로 커미션을 지급 받습니다."), slug);
    for (const a of box.match(/<a [^>]+>/g)) {
      assert.ok(a.includes('rel="sponsored nofollow noopener"'), a);
      assert.ok(/href="https:\/\//.test(a), a);
    }
    assert.ok(!/\d[\d,]*원/.test(box.replace(/<[^>]+>/g, "")), `${slug}: 가격 표시 없음`);
    assert.ok(!/대출|할부|카드 추천/.test(box), `${slug}: 금융 추천 없음`);
    // 결과(#result) 바로 다음, 설명 카드보다 앞
    assert.ok(h.indexOf('id="result"') < h.indexOf("wd-aff") && h.indexOf("wd-aff") < h.indexOf("ap-promo"), slug);
    // FAQ 구조화 데이터에 제휴 묶음 제목이 들어가지 않는다
    const ld = (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []).join("");
    assert.ok(!/찾아보기/.test(ld), `${slug}: FAQ 제외`);
  }
});

test("검색 노출: 세 쪽 title·설명에 2027과 검색어, 시세 기준일, 결과 아래 시트 링크", () => {
  const want = {
    "wedding-meal": ["2027 결혼식 식대·축의금 계산기", "축의금 식대 계산기", "결혼식 식대 계산", "2026-11-23 확인", "2027년 시세가 아닙니다"],
    "wedding-split": ["2027 결혼 비용 양가 분담 계산기", "결혼 비용 분담", "2027년 예식 준비용"],
    "wedding-payment": ["2027 결혼 준비 결제 일정 계산기", "계약금 중도금 잔금 계산", "2,214만 원", "2026-11-23 확인"],
  };
  for (const [slug, words] of Object.entries(want)) {
    const h = readFileSync(new URL(`../docs/${slug}/index.html`, import.meta.url), "utf8");
    const title = h.match(/<title>([^<]*)<\/title>/)[1];
    const desc = h.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(title.startsWith(words[0]), `${slug}: title ${title}`);
    for (const w of words.slice(1)) assert.ok(desc.includes(w), `${slug}: 설명에 ${w}`);
  }
  const ui = readFileSync(new URL("../docs/assets/wedding-ui.js", import.meta.url), "utf8");
  for (const slug of Object.keys(want)) assert.ok(ui.includes(`funnel("${slug}"`), `${slug}: 결과 아래 시트 링크`);
});

test("시트 소개 카드: 판매 파일 v2 내용, 판매 버튼 1개, 옛 문구 없음, 비교 예시는 판매 파일과 같은 값", () => {
  // 판매 파일 예시판 [업체비교] 탭의 '실제로 낼 총액'
  assert.deepEqual(HALLS.map((h) => h.total), [20652000, 21925200, 20396000]);
  assert.equal(Math.min(...HALLS.map((h) => h.meal)), HALLS[0].meal); // 식대는 A가 가장 싸지만 총액은 두 번째
  for (const slug of ["wedding-meal", "wedding-split", "wedding-payment"]) {
    const h = readFileSync(`docs/${slug}/index.html`, "utf8");
    const card = (h.match(/<div class="card bz ap-promo"[\s\S]*?<\/div>/) || [""])[0];
    assert.equal((card.match(/gumroad\.com\/l\/szoblx/g) || []).length, 1, slug);
    assert.ok(/class="btn btn-primary"[^>]*data-template-link/.test(card), slug);
    assert.ok(card.includes("엑셀 파일 2개"), slug);
    assert.ok(!card.includes("식대는 시작일 뿐이에요"), slug);
  }
});

test("입력 해석: 말하듯 넣은 금액·인원·비율을 바르게 읽고, 뜻이 분명하지 않으면 다른 숫자로 바꾸지 않는다", () => {
  const same = (fn, rows) => { for (const [t, x] of rows) assert.equal(fn(t), x, t); };
  const unsure = (fn, list) => { for (const t of list) assert.ok(Number.isNaN(fn(t)), `${t} → ${fn(t)}`); };
  same(money, [["", null], [" ", null], ["0", 0], ["2940000", 2940000], ["2,940,000원", 2940000], ["294만", 2940000], ["294만 원", 2940000], ["6만6천", 66000], ["1억 2천만", 120000000], ["５０만", 500000], ["1만 5,000원", 15000]]);
  unsure(money, ["50만~70만", "-50만", "모름", "2.94.0", "1만5"]);
  same(people, [["", null], ["200", 200], ["200명", 200], ["1,200", 1200], ["２００", 200]]);
  unsure(people, ["180~200", "-5", "50.5", "이백"]);
  same(rate, [["", null], ["90", 90], ["90%", 90], ["87.5", 87.5], ["９０", 90], ["0", 0]]);
  unsure(rate, ["60~70", "-10", "6:4"]);
});

test("입력 읽기: 못 읽은 칸은 이름과 넣은 글자를 알리고 표시한다. 1,000원 미만은 막지 않고 단위를 묻는다", () => {
  const el = (value) => ({ value, attrs: {}, setAttribute(k, x) { this.attrs[k] = x; }, removeAttribute(k) { delete this.attrs[k]; } });
  const ok = el("294만"), bad = el("180~200"), small = el("294"), xss = el("<b>1"), blank = el("");
  const r = reader();
  assert.equal(r.money(ok, "총액"), 2940000);
  assert.equal(r.people(bad, "최소 보증인원"), null);
  assert.equal(r.money(small, "예물 총액"), 294);
  assert.equal(r.money(xss, "<i>예단</i> 금액"), null);
  assert.equal(r.rate(blank, "식사 비율"), null);
  assert.equal(bad.attrs["aria-invalid"], "true");
  assert.equal(ok.attrs["aria-invalid"], undefined);
  assert.equal(blank.attrs["aria-invalid"], undefined);
  assert.match(r.html(), /최소 보증인원 '180~200'/);
  assert.doesNotMatch(r.html(), /<i>|<b>1/);
  assert.equal(r.small.length, 1);
  assert.match(r.small[0], /예물 총액.*294원.*294만/);
  assert.equal(reader().html(), "");
  bad.value = "200"; reader().people(bad, "최소 보증인원");
  assert.equal(bad.attrs["aria-invalid"], undefined);
});
