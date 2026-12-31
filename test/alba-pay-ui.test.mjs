// 알바 인건비 화면(alba-pay-ui.js)의 고용보험 안내 문장: 고른 요율과 맞는 문장만 나오는지 가짜 DOM 으로 본다 (2026-12-31)
import { test } from "node:test";
import assert from "node:assert/strict";

const S = {};
const el = (id) => S[id] ??= { value: "", v: null, innerHTML: "", dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
  addEventListener() {}, setAttribute() {}, removeAttribute() {}, getAttribute() { return null; },
  querySelector() { return { dataset: { v: this.v } }; }, querySelectorAll() { return []; }, closest() { return null; },
  insertAdjacentElement() {}, after() {}, append() {}, scrollIntoView() {} };
globalThis.window = {};
globalThis.document = { getElementById: el, addEventListener() {}, createElement: () => el("tmp"), querySelector() { return null; }, querySelectorAll() { return []; } };
const BASE = { scale: "5인 이상", month: "2027-01", wage: "10700", days: "5", hours: "6", night: "", holiday: "", absent: "0", emp: "proposal", acc: "", shop: "5", tenure: "3plus", contract: "", full: "no", last: "" };
let n = 0;
async function render(o) {
  for (const [k, v] of Object.entries({ ...BASE, ...o })) { el("ap-" + k).value = v; el("ap-" + k).v = v; }
  el("result").innerHTML = "";
  await import(`../docs/assets/alba-pay-ui.js?t=${n++}`);
  const h = el("result").innerHTML;
  assert.ok(h, "결과가 비어 있음");
  return { rate10: h.includes("1.0%로 계산했어요"), rate09: h.includes("0.9%로 계산했어요"), low: h.includes("80만 원보다 적어요") };
}
const SHORT = { days: "2", hours: "8", tenure: "new", last: "2027-01-15" }; // 지급총액 410,880원

test("1.0%를 고르면 1.0% 안내만, 0.9%를 고르면 0.9% 안내만", async () => {
  assert.deepEqual(await render({}), { rate10: true, rate09: false, low: false });
  assert.deepEqual(await render({ emp: "current" }), { rate10: false, rate09: true, low: false });
});
test("80만 원 미만 알림: 2027년 요율·3개월 미만일 때만", async () => {
  assert.deepEqual(await render(SHORT), { rate10: true, rate09: false, low: true });
  assert.equal((await render({ ...SHORT, emp: "current" })).low, false);
  assert.equal((await render({ ...SHORT, tenure: "3plus" })).low, false);
  assert.equal((await render({ tenure: "new" })).low, false);
});
