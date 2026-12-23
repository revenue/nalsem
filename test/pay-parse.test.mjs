// 급여·연차 계산기와 근로계약서 입력칸 해석 검증. 사람이 실제로 치는 값이 조용히 다른 숫자로 바뀌지 않아야 한다.
// 화면 모듈을 가짜 문서에 띄워 값을 넣고, 같은 값을 숫자로 넣었을 때와 결과가 같은지(또는 못 읽었다고 알리는지) 본다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { won, hours, days, percent, minutes, comma, reader } from "../docs/assets/pay-parse.js";

const table = (fn, ok, bad) => {
  for (const [t, v] of ok) assert.equal(fn(t), v, t);
  for (const t of bad) assert.ok(Number.isNaN(fn(t)), `${t} → ${fn(t)}`);
};

test("금액: 만·천·억, 전각, 원, 소수점", () => table(won,
  [["", 0], ["10700", 10700], ["10,700원", 10700], ["2,500,000", 2500000], ["250만", 2500000], ["250만원", 2500000], ["250만 원", 2500000], ["1만2천", 12000], ["1만 700원", 10700], ["２５０만", 2500000], ["10700.5", 10700], ["1억400만", 104000000]],
  ["-10700", "250만~300만", "모름", "1,2"]));
test("시간: 8시간 30분, 8:30, 8.5", () => table(hours,
  [["", 0], ["8", 8], ["8.5", 8.5], ["８", 8], ["8시간", 8], ["8시간 30분", 8.5], ["8시간30분", 8.5], ["8시간 반", 8.5], ["8:30", 8.5], ["8 : 30", 8.5], ["30분", 0.5], ["1.5시간", 1.5]],
  ["-8", "8~10", "8:75", "8시30분", "시간"]));
test("날수·요율·휴게 분", () => {
  table(days, [["", 0], ["1.5일", 1.5], ["5 일", 5], ["3개", 3], ["１０", 10]], ["-1", "3~5"]);
  table(percent, [["0.9", 0.9], ["0.9%", 0.9], ["０．９", 0.9]], ["-1", "0,9"]);
  table(minutes, [["", 0], ["30", 30], ["30분", 30], ["1시간", 60], ["1시간 30분", 90], ["1:00", 60]], ["-30", "30~60", "1.5"]);
});
test("쉼표 붙이기: 숫자만 바꾸고 '250만'의 글자는 지우지 않는다", () => {
  for (const [a, b] of [["2500000", "2,500,000"], ["2,5000", "25,000"], ["２５００", "2,500"], ["250만", "250만"], ["-5000", "-5000"], ["", ""]]) assert.equal(comma(a), b);
});

// 화면: 빌드된 쪽의 입력칸 기본값에서 시작해 한 칸만 바꾼다
let seq = 0;
async function render(slug, ui, set = {}, seg = {}) {
  const html = readFileSync(`docs/${slug}/index.html`, "utf8"), els = {};
  const attr = (t, k) => (t.match(new RegExp(`\\b${k}="([^"]*)"`)) || [])[1];
  for (const [t] of html.matchAll(/<input\b[^>]*>/g)) if (attr(t, "id")) els[attr(t, "id")] = { value: attr(t, "value") || "" };
  for (const [, id, body] of html.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) els[id] = { value: (body.match(/value="([^"]*)" selected/) || body.match(/value="([^"]*)"/))[1] };
  for (const [, id, body] of html.matchAll(/<div class="seg[^"]*" id="([^"]+)"[^>]*>([\s\S]*?)<\/div>/g)) els[id] = { v: seg[id] || (body.match(/data-v="([^"]*)" aria-pressed="true"/) || body.match(/aria-pressed="true" data-v="([^"]*)"/))[1] };
  const get = (id) => {
    const e = (els[id] ||= {});
    e.addEventListener ||= (type, fn) => { if (type === "input") e.onInput = fn; };
    e.querySelectorAll ||= () => []; e.querySelector ||= () => ({ dataset: { v: e.v } }); e.closest ||= () => null;
    return e;
  };
  for (const id of Object.keys(els)) get(id);
  const old = { document: globalThis.document, window: globalThis.window };
  globalThis.document = { getElementById: get, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  globalThis.window = globalThis.window || {};
  for (const [id, val] of Object.entries(set)) get(id).value = val;
  try {
    await import(`../docs/assets/${ui}-ui.js?t=${++seq}`);
    // 금액 칸은 입력하는 동안 쉼표를 붙인다: 화면에 남는 글자로 다시 계산한다
    for (const [id, val] of Object.entries(set)) { const e = get(id); if (e.onInput) { e.value = val; e.onInput({ target: e }); set = { ...set, [id]: e.value }; } }
    for (const id of Object.keys(els)) delete els[id].onInput;
    const shown = Object.fromEntries(Object.keys(set).map((id) => [id, get(id).value]));
    await import(`../docs/assets/${ui}-ui.js?t=${++seq}`);
    return { html: get("result").innerHTML, shown };
  } finally { Object.assign(globalThis, old); }
}
const same = async (slug, ui, id, typed, plain, seg) => {
  const a = await render(slug, ui, { [id]: typed }, seg), b = await render(slug, ui, { [id]: plain }, seg);
  assert.match(b.html, /result-hero/, `${id} ${plain}`);
  assert.equal(a.html, b.html, `${slug} ${id}: "${typed}"은 ${plain}과 같아야 한다`);
};
const asks = async (slug, ui, id, typed, seg) => {
  const { html } = await render(slug, ui, { [id]: typed }, seg);
  assert.doesNotMatch(html, /result-hero/, `${slug} ${id}: "${typed}"로 계산하면 안 된다`);
  assert.match(html, /알 수 없어요/, `${slug} ${id}: "${typed}"`);
};
const monthly = { "ot-type": "monthly" };
const MONEY = [["alba-pay", "alba-pay", "ap-wage"], ["juhyu-pay", "juhyu-pay", "jh-wage"], ["minimum-wage", "minimum-wage", "mw-wage"], ["minimum-wage", "minimum-wage", "mw-monthly", { "mw-mode": "check" }], ["overtime-pay", "overtime-pay", "ot-wage"], ["overtime-pay", "overtime-pay", "ot-monthly", monthly], ["severance", "severance", "sv-pay"], ["severance", "severance", "sv-bonus"], ["severance", "severance", "sv-leave"], ["severance", "severance", "sv-three"], ["insurance", "insurance", "is-pay"], ["daily-worker-tax", "daily-worker", "dw-wage"], ["annual-leave", "annual-leave", "al-monthly"], ["annual-leave", "annual-leave", "al-hourly", { "al-paytype": "hourly" }]];
test("화면 금액 칸 14개: 1만2천·250만원·전각은 그 금액으로, 음수는 되묻는다", async () => {
  for (const [slug, ui, id, seg] of MONEY) {
    await same(slug, ui, id, "1만2천", "12000", seg);
    await same(slug, ui, id, "250만원", "2500000", seg);
    await same(slug, ui, id, "２５００００", "250000", seg);
    await asks(slug, ui, id, "-12000", seg);
  }
  await same("insurance", "insurance", "is-nontax", "20만", "200000");
});
test("화면 시간 칸: 시간·분 표기는 그 시간으로, 범위는 되묻는다", async () => {
  for (const [slug, ui, id, seg] of [["alba-pay", "alba-pay", "ap-hours"], ["alba-pay", "alba-pay", "ap-holiday"], ["juhyu-pay", "juhyu-pay", "jh-hours"], ["minimum-wage", "minimum-wage", "mw-hours"], ["overtime-pay", "overtime-pay", "ot-weekly", monthly], ["overtime-pay", "overtime-pay", "ot-over"], ["overtime-pay", "overtime-pay", "ot-night"], ["overtime-pay", "overtime-pay", "ot-hol"], ["overtime-pay", "overtime-pay", "ot-hol8"], ["annual-leave", "annual-leave", "al-hours"]]) {
    await same(slug, ui, id, "8시간 30분", "8.5", seg);
    await same(slug, ui, id, "8:30", "8.5", seg);
    await asks(slug, ui, id, "8~10", seg);
  }
  for (const id of ["ap-night", "ap-contract"]) { await same("alba-pay", "alba-pay", id, "3시간 30분", "3.5"); await asks("alba-pay", "alba-pay", id, "-3"); }
});
test("화면 날수·요율 칸", async () => {
  await same("annual-leave", "annual-leave", "al-used", "1.5일", "1.5"); await asks("annual-leave", "annual-leave", "al-used", "-1");
  await asks("daily-worker-tax", "daily-worker", "dw-days", "3~5");
  for (const [slug, ui, id] of [["insurance", "insurance", "is-acc"], ["alba-pay", "alba-pay", "ap-acc"]]) { await same(slug, ui, id, "0.9%", "0.9"); await asks(slug, ui, id, "-1"); }
});
test("못 읽은 칸 안내: 보이는 칸만 알리고, 고치면 사라진다", () => {
  const old = globalThis.document, el = (value, hidden) => ({ value, closest: () => (hidden ? {} : null) });
  const els = { a: el("-3", true), b: el("모름") };
  globalThis.document = { getElementById: (id) => els[id], querySelector: () => ({ textContent: "시급" }) };
  try {
    const r = reader();
    r.num("a", "won"); assert.equal(r.error(), "", "숨긴 칸은 계산을 막지 않는다");
    r.num("b", "won"); assert.match(r.error(), /^시급 칸의 "모름"/);
    els.b.value = "250만"; assert.equal(r.num("b", "won"), 2500000); assert.equal(r.error(), "");
  } finally { globalThis.document = old; }
});
test("급여 화면 9개: 숫자가 아닌 글자를 지워서 읽는 칸이 남아 있지 않다 (연·월·일 칸 제외)", () => {
  for (const ui of ["alba-pay", "juhyu-pay", "minimum-wage", "overtime-pay", "severance", "insurance", "daily-worker", "annual-leave", "work-contract"]) {
    const left = readFileSync(`docs/assets/${ui}-ui.js`, "utf8").split("\n").filter((l) => /replace\(\/\[\^0-9/.test(l) && !l.includes('["y", "m", "d"]'));
    assert.deepEqual(left, [], ui);
  }
});
