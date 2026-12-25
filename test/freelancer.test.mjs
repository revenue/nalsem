// 프리랜서 원천징수 계산기(docs/assets/freelancer-calc.js) 검증. `npm test` (빌드 뒤)
// 기대값: 소득세법 제129조①3호·부칙 제16조(법률 제22151호), 시행령 제149조의3 원문을 보고 손으로 계산.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freelancer, withhold, grossFor, ratePct } from "../docs/assets/freelancer-calc.js";

const f = (h) => freelancer({ mode: "gross", paid: "2027", job: "normal", ...h });

test("100만 원: 2027년 978,000원, 2026년 967,000원, 차이 11,000원", () => {
  const r = f({ amount: 1000000 });
  assert.deepEqual([r.incomeTax, r.localTax, r.net, r.other.net, r.gap], [20000, 2000, 978000, 967000, 11000]);
  const o = f({ amount: 1000000, paid: "2026" });
  assert.deepEqual([o.incomeTax, o.localTax, o.net, o.other.net], [30000, 3000, 967000, 978000]);
});

test("세율: 예외 업종은 2027년에도 3%", () => {
  assert.equal(ratePct({ paid: "2027", job: "normal" }), 2);
  for (const paid of ["2026", "2027"]) assert.equal(ratePct({ paid, job: "keep" }), 3);
  const r = f({ amount: 1000000, job: "keep" });
  assert.equal(r.net, 967000);
  assert.equal(r.canChange, false);
});

test("10원 미만은 세목마다 버림: 1,234,567원 × 2% = 24,691.34 → 24,690, 지방 2,469 → 2,460", () => {
  const r = withhold(1234567, 2);
  assert.deepEqual([r.incomeTax, r.localTax, r.net], [24690, 2460, 1207417]);
});

test("소액도 뗀다(소액 부징수 예외): 40,000원 → 소득세 800원·지방 80원", () => {
  const r = f({ amount: 40000 });
  assert.deepEqual([r.incomeTax, r.localTax, r.net], [800, 80, 39120]);
});

test("역산: 딱 떨어지는 세전 금액으로 돌아온다", () => {
  for (const pct of [2, 3]) for (const g of [40000, 300000, 500000, 1000000, 1500000, 3000000, 12000000, 500000000]) assert.equal(grossFor(withhold(g, pct).net, pct), g, `${pct}% ${g}`);
});

test("역산: 1~3,000,000원에서 받는 금액이 모자라지 않고, 넘더라도 20원 미만", () => {
  for (const pct of [2, 3]) for (let net = 1; net <= 3000000; net += 997) {
    const g = grossFor(net, pct), n = withhold(g, pct).net;
    assert.ok(g !== null && n >= net && n - net < 20, `${pct}% ${net} → ${g} → ${n}`);
  }
});

test("입력 오류", () => {
  assert.ok(f({ amount: 0 }).error && f({ amount: 1000000001 }).error && f({ amount: 1000.5 }).error);
});

test("페이지: 근거·지급일 기준·예외·대가 문구·연결", () => {
  const page = (p) => readFileSync(p, "utf8"), h = page("docs/freelancer-tax/index.html");
  for (const s of ["978,000원", "967,000원", "부칙 제16조", "lsiSeq=292829", "시행령 제149조의3", "2027년 1월 1일에 세율이 바뀌어요", "세무 자문이 아니에요"]) assert.ok(h.includes(s), s);
  assert.ok(h.indexOf("쿠팡 파트너스 활동의 일환") > 0 && h.indexOf("쿠팡 파트너스 활동의 일환") < h.indexOf("link.coupang.com"), "대가 문구가 링크보다 앞");
  assert.ok(!/절세|무료 상담|신고 대행/.test(h.replace(/<table class="tbl kp-pick">[\s\S]*?<\/table>/, "")), "상담·대행 표현 없음");
  for (const p of ["docs/index.html", "docs/daily-worker-tax/index.html", "docs/simple-vat/index.html"]) assert.ok(page(p).includes('href="/freelancer-tax/"'), p);
  assert.ok(page("docs/sitemap.xml").includes("https://nalsem.suik.me/freelancer-tax/"));
  assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon/.test(page("docs/assets/freelancer-ui.js")), "입력값을 저장·전송하지 않음");
});

// 화면 코드를 가짜 DOM으로 실제 실행해 입력칸 글자가 결과까지 가는지 본다.
let n = 0;
async function render(amount, { mode = "gross", paid = "2027", job = "normal" } = {}) {
  const el = (value = "", v) => ({ value, hidden: true, innerHTML: "", addEventListener() {}, closest: () => null, querySelectorAll: () => [], querySelector: () => (v ? { dataset: { v } } : null) });
  const els = { frf: el(), result: el(), "fr-amount": el(amount), "fr-mode": el("", mode), "fr-paid": el("", paid), "fr-job": el("", job) };
  const saved = { document: globalThis.document, window: globalThis.window };
  globalThis.document = { getElementById: (id) => els[id], querySelector: () => ({ textContent: "금액" }), addEventListener() {} };
  globalThis.window = (render.window ||= {});
  try { await import(`../docs/assets/freelancer-ui.js?n=${n++}`); } finally { Object.assign(globalThis, saved); }
  return els.result.innerHTML;
}
test("화면: 250만·전각·역산·예외·못 읽는 값", async () => {
  assert.match(await render("250만"), /2,445,000원/);
  assert.match(await render("２５００００"), /244,500원/);
  assert.match(await render("978,000", { mode: "net" }), /세전으로 받아야 할 금액 \(2\.2%\)[\s\S]*1,000,000원/);
  const keep = await render("1,000,000", { job: "keep" });
  assert.match(keep, /967,000원/); assert.match(keep, /2027년에도 3\.3% 그대로/); assert.doesNotMatch(keep, /978,000/);
  for (const bad of ["-5000", "100~200"]) { const h = await render(bad); assert.match(h, /알 수 없어요/); assert.doesNotMatch(h, /result-hero/); }
});
