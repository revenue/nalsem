// 설 시즌 쪽 휴대폰 결함(2026-12-23 WebKit·Chromium 점검)이 다시 생기지 않게 한다.
// 화면 모듈을 가짜 DOM에서 실제로 돌려, 값이 그대로면 결과를 다시 그리지 않는지 본다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../docs/assets/simple-vat.js"; // 금액 해석 함수. 가짜 window 를 만들기 전에 전역에 올린다

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function fakePage(formId) {
  const els = {}, make = (id) => {
    const on = {}; let html = "", writes = 0;
    return { id, value: "", checked: false, dataset: {}, hidden: false, on, children: [],
      addEventListener: (t, f) => { on[t] = f; }, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, scrollIntoView() {},
      get innerHTML() { return html; }, set innerHTML(v) { html = v; writes++; }, get writes() { return writes; } };
  };
  globalThis.document = { getElementById: (id) => (els[id] ??= make(id)), addEventListener() {} };
  globalThis.window = { N: { familyButton: (t) => `<button data-share="${t}"></button>`, bump() {}, track() {} } };
  return { form: document.getElementById(formId), out: document.getElementById("result"), $: (id) => document.getElementById(id) };
}

for (const [ui, formId, field, value, next] of [
  ["sebaetdon", "sbf", "sb-adults", "2", "3"],
  ["seolgift", "sgf", "sg-parents-n", "2", "3"],
  ["charye", "cyf", "cy-people", "4", "5"],
]) test(`${ui}: 입력칸을 떠날 때(change) 값이 그대로면 결과를 다시 그리지 않는다('링크 복사됨'이 지워지지 않게)`, async () => {
  const { form, out, $ } = fakePage(formId);
  if (ui === "seolgift") $("sg-parents-a").value = "10";
  // 차례상은 품목군이 하나는 있어야 결과가 나온다
  form.querySelectorAll = (s) => s.includes("data-group") ? [{ checked: true, dataset: { group: "veg" } }] : [];
  await import(`../docs/assets/${ui}-ui.js?t=${ui}`);
  if (ui === "seolgift") $("sg-parents-a").value = "10";
  $(field).value = value; form.on.input(); await sleep(220);
  const n = out.writes; assert.ok(out.innerHTML.includes("data-share"), "결과가 나와야 한다");
  form.on.change(); await sleep(220);
  assert.equal(out.writes, n, "값이 그대로인데 다시 그렸다");
  $(field).value = next; form.on.input(); await sleep(220);
  assert.equal(out.writes, n + 1, "값이 바뀌면 다시 그린다");
});

test("설 선물 1인 금액: 소수점을 계산하므로 아이폰에서 소수점이 있는 자판을 띄운다. 인원은 숫자 자판 그대로", () => {
  const h = readFileSync("docs/seollal-gift-2027/index.html", "utf8");
  const amounts = h.match(/<input id="sg-\w+-a"[^>]*>/g), counts = h.match(/<input id="sg-\w+-n"[^>]*>/g);
  assert.equal(amounts.length, 5); assert.equal(counts.length, 5);
  for (const a of amounts) assert.ok(a.includes('inputmode="decimal"'), a);
  for (const c of counts) assert.ok(c.includes('inputmode="numeric"'), c);
});

test("결과 표: 좁은 화면에서 금액·날짜가 잘리지 않게 줄이는 tx-tbl을 쓴다", () => {
  for (const ui of ["sebaetdon", "seolgift", "charye", "leave-plan"]) {
    const s = readFileSync(`docs/assets/${ui}-ui.js`, "utf8");
    for (const t of s.match(/<table class="[^"]*"/g)) assert.ok(t.includes("tx-tbl"), `${ui}: ${t}`);
  }
});
