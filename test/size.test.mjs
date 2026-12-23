import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(readFileSync("docs/assets/size.js", "utf8"), ctx);
const { SZ } = ctx, near = (x, y, e = 0.05) => assert.ok(Math.abs(x - y) <= e, `${x} != ${y}`);
test("용량 변환", () => { near(SZ.toWh(20000, "mAh"), 74); near(SZ.toWh(100, "Ah", 12.8), 1280); assert.equal(SZ.toWh(512, "Wh"), 512); });
test("설명 카드: 512Wh에 60W 매트", () => {
  const p = (duty) => SZ.power({ wh: 512, items: [{ w: 60, hours: 8, duty, ac: true }], reserve: 10, cold: 10 });
  near(p(100).usable, 414.72, 0.01); near(p(100).rows[0].alone, 5.875, 0.01); near(p(70).rows[0].alone, 8.39, 0.01); assert.ok(!p(100).ok); assert.ok(p(70).ok);
});
test("필요 용량으로 사면 꼭 맞다, 빈 기기는 뺀다", () => {
  const items = [{ w: 60, hours: 8, duty: 70, ac: true }, { w: 10, hours: 6, qty: 2, ac: false }, { w: 0, hours: 3 }];
  const p = SZ.power({ wh: 300, items, reserve: 10, cold: 20 }); assert.equal(p.rows.length, 2); assert.equal(p.peak, 80);
  const q = SZ.power({ wh: p.need + 1e-6, items, reserve: 10, cold: 20 }); assert.ok(q.ok); near(q.left, 0, 0.01);
  assert.equal(SZ.power({ wh: 300, items: [] }).ok, false);
});
test("설명 카드: 3.6×3 방 도배 2롤", () => {
  const w = SZ.wallpaper({ a: 3.6, b: 3, height: 2.3, doors: 1, windows: 1, roll: "silk" }); assert.deepEqual([w.strips, w.perRoll, w.rolls, w.spare], [12, 6, 2, 0]);
});
test("무늬 간격·한 면·너무 높은 벽", () => {
  const r = SZ.wallpaper({ a: 3.6, b: 3, height: 2.3, repeat: 0.53, roll: "silk" }); near(r.cut, 2.65); assert.equal(r.perRoll, 5); assert.equal(r.rolls, 3);
  assert.equal(SZ.wallpaper({ a: 3.18, b: 3, height: 2.3, doors: 0, windows: 0, roll: "silk", walls: 1 }).strips, 3);
  assert.ok(SZ.wallpaper({ a: 3, b: 3, height: 20, roll: "silk" }).error);
});
test("페인트: 리터와 통 조합", () => {
  near(SZ.paint({ area: 40, coats: 2, cover: 8, loss: 10 }).liters, 11, 1e-9); assert.equal(SZ.paint({ area: 40, coats: 2, cover: 8, loss: 10 }).cans.sum, 11);
  for (const l of [0.3, 1, 3.2, 4, 7.9, 12.5, 18, 33.3, 71]) { const c = SZ.cans(l); assert.ok(c.sum >= l - 1e-9 && c.sum < l + 1, `${l} ${c.sum}`); assert.equal(c.list.reduce((s, [a, b]) => s + a * b, 0), c.sum); }
  near(SZ.roomArea({ a: 3.6, b: 3, height: 2.3 }), 2 * 6.6 * 2.3 - 1.89 - 1.8); near(SZ.roomArea({ a: 3.6, b: 3, height: 2.3, ceiling: true }) - SZ.roomArea({ a: 3.6, b: 3, height: 2.3 }), 10.8, 1e-9);
});
test("TV: 공개된 기준과 대조(삼성 40도 = 대각선 × 1.2), 설명 카드 숫자", () => {
  for (const s of SZ.SIZES) near(SZ.tvDist(s, 40) / (s * 2.54), 1.2, 0.005);
  for (const [s, w] of [[55, 122], [65, 144], [75, 166], [85, 188]]) assert.equal(Math.round(SZ.tvSize(s).w), w);
  const t = SZ.tv({ dist: 250 }); assert.equal(Math.round(t.lo), 61); assert.equal(Math.round(t.hi), 82); assert.deepEqual([...t.rec], [65, 75]);
  assert.deepEqual([...SZ.tv({ dist: 250, maxW: 150 }).rec], [65]); assert.equal(SZ.tv({ dist: 100 }).rec.length, 1); assert.equal(SZ.tv({ dist: 250, maxW: 30 }).rec.length, 0);
});
test("제휴 묶음: 빌드된 페이지에 대가 문구가 링크보다 먼저 나온다", () => {
  for (const p of ["camping-power", "wallpaper-paint", "tv-size", "exam-planner", "school-break", "bulky-waste", "work-contract"]) {
    const h = readFileSync(`docs/${p}/index.html`, "utf8"), first = h.search(/href="https:\/\/(link\.coupang\.com|app\.ac)/);
    assert.ok(first > 0, p); const d = h.search(/쿠팡 파트너스 활동의 일환/); assert.ok(d > 0 && d < first, p);
    for (const m of h.matchAll(/<a[^>]*href="https:\/\/(?:link\.coupang\.com|app\.ac)[^>]*>/g)) assert.match(m[0], /rel="sponsored nofollow noopener"/);
  }
});

// 화면 모듈을 가짜 DOM에 띄워, 방문자가 넣은 글자 그대로의 결과 글을 얻는다. set 의 "@칸"은 캠핑 첫 기기 줄
function screen(formId, defaults, qs = {}) {
  const els = {}, on = {}, saved = {};
  const el = (value = "") => ({ value, checked: false, dataset: {}, hidden: false, innerHTML: "", children: [], classList: { toggle() {}, remove() {} }, closest: () => null,
    addEventListener: (t, f) => { (on[t] ??= []).push(f); }, querySelector: () => null, querySelectorAll: () => [], appendChild(x) { this.children.push(x); }, scrollIntoView() { run.scrolls++; } });
  const kinds = { mat: ["전기매트", 60, 8, 70, "1"], light: ["LED 랜턴", 10, 6, 100, "0"], phone: ["휴대폰 충전", 20, 1, 100, "0"] };
  const row = () => { const k = Object.fromEntries(["w", "hours", "qty", "duty", "ac"].map((x) => [x, el()])), s = el();
    Object.defineProperty(s, "selectedOptions", { get: () => { const [t, w, h, duty, ac] = kinds[s.value]; return [{ textContent: t, dataset: { w, h, duty, ac } }]; } });
    return { k, querySelector: (q) => (q.includes("kind") ? s : k[q.match(/k=(\w+)/)[1]]) }; };
  for (const [k, v] of Object.entries(defaults)) els[k] = el(v);
  els.result = el(); els[formId] = el(); els["cp-tpl"] = { content: { firstElementChild: { cloneNode: row } } };
  const forms = ["cp", "wp2", "tvf"];
  const g = { document: { getElementById: (id) => (forms.includes(id) && id !== formId ? null : (els[id] ??= el())) }, console };
  g.window = g; g.N = { bump() {}, esc: (s) => String(s), qs: (k) => qs[k], setQS: (o) => Object.assign(saved, o) };
  vm.createContext(g); for (const f of ["size.js", "size-ui.js"]) vm.runInContext(readFileSync(`docs/assets/${f}`, "utf8"), g);
  const run = (set = {}) => {
    for (const [k, v] of Object.entries(defaults)) els[k].value = v;
    const first = els["cp-rows"]?.children[0]; if (first) ["w", "hours", "duty", "ac", "qty"].forEach((k, i) => { first.k[k].value = ["60", "8", "70", "1", "1"][i]; });
    for (const [k, v] of Object.entries(set)) (k[0] === "@" ? first.k[k.slice(1)] : els[k]).value = v;
    on.submit[0]({ preventDefault() {} });
    return els.result.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  };
  run.els = els; run.saved = saved; run.scrolls = 0; return run;
}
const CP = { "cp-cap": "512", "cp-unit": "Wh", "cp-volt": "3.7", "cp-out": "500", "cp-res": "10", "cp-cold": "10" };
const WP = { "w2-mode": "wall", "w2-a": "3.6", "w2-b": "3.0", "w2-h": "2.3", "w2-door": "1", "w2-win": "1", "w2-roll": "silk", "w2-walls": "4", "w2-rep": "0", "w2-coat": "2", "w2-cover": "8", "w2-loss": "10" };
const TV = { "tv-dist": "250", "tv-w": "" };
const same = (run, base, cases) => { const want = run(base); for (const c of cases) assert.equal(run({ ...base, ...c }), want, JSON.stringify(c)); };
const asks = (run, cases, hero) => { for (const c of cases) { const t = run(c); assert.match(t, /확인해 주세요/, JSON.stringify(c)); assert.ok(!t.includes(hero), `${JSON.stringify(c)} ${t}`); } };

test("캠핑 전력 입력: 단위·전각·'1시간 30분'을 바르게 읽는다", () => {
  const run = screen("cp", CP);
  same(run, {}, [{ "cp-cap": "５１２" }, { "cp-cap": "512 Wh" }, { "cp-cap": "0.512kWh" }, { "cp-out": "0.5kW" }, { "cp-cold": "１０%" }, { "@w": "0.06kW" }, { "@w": "６０W" }, { "@hours": "8시간" }, { "@hours": "480분" }, { "@hours": "8:00" }, { "@qty": "1개" }, { "@duty": "70%" }]);
  same(run, { "@hours": "1.5" }, [{ "@hours": "1시간 30분" }, { "@hours": "90분" }, { "@hours": "1:30" }]);
  same(run, { "cp-unit": "mAh", "cp-cap": "20000" }, [{ "cp-cap": "20,000mAh" }, { "cp-cap": "2만" }, { "cp-volt": "3.7V" }]);
  assert.match(run({ "cp-cap": "1.5kWh" }), /용량 1,500Wh/);
});
test("캠핑 전력 입력: 음수·범위·모르는 글자·한도 밖·빈 칸은 다른 숫자로 계산하지 않고 되묻는다", () => {
  const run = screen("cp", CP);
  asks(run, [{ "cp-cap": "-512" }, { "cp-cap": "500~600" }, { "cp-cap": "1,5" }, { "cp-cap": "20000mAh" }, { "cp-out": "-50" }, { "cp-res": "" }, { "cp-res": "95" }, { "cp-cold": "-10" }, { "cp-cold": "100" },
    { "cp-unit": "mAh", "cp-volt": "3,7" }, { "cp-unit": "mAh", "cp-volt": "" }, { "cp-unit": "mAh", "cp-volt": "0" },
    { "@w": "-60" }, { "@w": "60~80" }, { "@w": "" }, { "@hours": "7~8" }, { "@hours": "" }, { "@qty": "1.5" }, { "@qty": "" }, { "@duty": "150" }, { "@duty": "" }], "실제로 쓸 수 있는");
  assert.match(run({ "@w": "60~80" }), /전기매트 소비전력 '60~80'/);
  assert.match(run({ "cp-volt": "글자" }), /실제로 쓸 수 있는/, "Wh일 때 숨은 전압 칸은 보지 않는다");
});
test("캠핑 전력: 0으로 넣은 기기는 뺐다고 알리고 '∞시간'을 내지 않는다", () => {
  const run = screen("cp", CP);
  for (const c of [{ "@qty": "0" }, { "@duty": "0" }, { "@w": "0" }, { "@hours": "0" }]) { const t = run(c); assert.match(t, /0을 넣은 기기는 뺐습니다: 전기매트/, JSON.stringify(c)); assert.ok(!/∞|60W, 8시간/.test(t), t); }
});
test("캠핑 전력: '필요한 파워뱅크' 용량을 그대로 다시 넣으면 충분하다('0Wh 모자랍니다'가 나오지 않는다)", () => {
  const run = screen("cp", CP);
  for (let cold = 0; cold <= 60; cold += 5) { const need = run({ "cp-cold": String(cold) }).match(/필요한 파워뱅크 ([\d,]+)/)[1]; assert.match(run({ "cp-cold": String(cold), "cp-cap": need }), /충분합니다/, `추위 ${cold}% 용량 ${need}`); }
});
test("도배·페인트 입력: cm·mm·'3m 60cm'·전각을 바르게 읽는다", () => {
  const run = screen("wp2", WP);
  same(run, {}, [{ "w2-a": "360cm" }, { "w2-a": "3600mm" }, { "w2-a": "3m 60cm" }, { "w2-a": "３.６" }, { "w2-a": "3.6미터" }, { "w2-h": "230cm" }, { "w2-door": "1개" }, { "w2-door": "１" }]);
  same(run, { "w2-rep": "53" }, [{ "w2-rep": "0.53m" }, { "w2-rep": "53cm" }]);
  same(run, { "w2-mode": "paint" }, [{ "w2-cover": "8m2" }, { "w2-cover": "8㎡" }, { "w2-cover": "8m²" }, { "w2-coat": "2회" }, { "w2-coat": "2번" }, { "w2-loss": "10%" }]);
});
test("도배·페인트 입력: 음수·범위·한도 밖·빈 칸은 되묻고, 벽보다 넓은 문·창문은 0롤로 답하지 않는다", () => {
  const run = screen("wp2", WP), P = { "w2-mode": "paint" };
  asks(run, [{ "w2-a": "-3.6" }, { "w2-a": "12자" }, { "w2-a": "3~4" }, { "w2-a": "360" }, { "w2-a": "" }, { "w2-h": "2.3~2.4" }, { "w2-door": "-1" }, { "w2-door": "1.5" }, { "w2-rep": "-53" }, { "w2-rep": "0.53" }, { "w2-a": "1", "w2-walls": "1" }], "롤에서");
  asks(run, [{ "w2-coat": "2~3" }, { "w2-coat": "0" }, { "w2-coat": "1.5" }, { "w2-coat": "" }, { "w2-cover": "6~8" }, { "w2-cover": "0" }, { "w2-cover": "-8" }, { "w2-cover": "" }, { "w2-loss": "-10" }, { "w2-loss": "" }, { "w2-door": "20" }].map((c) => ({ ...P, ...c })), "사는 양");
  assert.match(run({ "w2-coat": "글자" }), /필요한 벽지 2 롤/, "도배일 때 숨은 페인트 칸은 보지 않는다");
});
test("TV 입력: m·mm·전각을 바르게 읽고, 음수·범위·단위가 다른 폭은 되묻는다", () => {
  const run = screen("tvf", TV);
  same(run, {}, [{ "tv-dist": "2.5m" }, { "tv-dist": "2m 50cm" }, { "tv-dist": "2500mm" }, { "tv-dist": "２５０" }, { "tv-w": "0" }]);
  same(run, { "tv-w": "150" }, [{ "tv-w": "1.5m" }, { "tv-w": "1500mm" }, { "tv-w": "１５０" }]);
  asks(run, [{ "tv-dist": "-250" }, { "tv-dist": "250~300" }, { "tv-dist": "2.5" }, { "tv-dist": "" }, { "tv-w": "-150" }, { "tv-w": "150~180" }, { "tv-w": "1.5" }, { "tv-w": "거실장" }], "보기 좋은 거리");
});
test("TV 공유 주소: 소수점이 있는 거리·폭도 그대로 다시 열린다", () => {
  const run = screen("tvf", TV); run({ "tv-dist": "182.5", "tv-w": "150.5" }); assert.deepEqual([run.saved.d, run.saved.w], [182.5, 150.5]);
  const next = screen("tvf", TV, { d: "182.5", w: "150.5" }); assert.deepEqual([next.els["tv-dist"].value, next.els["tv-w"].value], ["182.5", "150.5"]);
});
test("페인트 통 조합: 양이 많아도 같은 답을 멈추지 않고 낸다", () => {
  const slow = (L) => { let best = null; for (let a = 0; a <= Math.ceil(L / 18); a++) for (let b = 0; b <= Math.ceil(L / 10); b++) for (let c = 0; c <= Math.ceil(L / 4); c++) { const d = Math.max(0, Math.ceil(L - a * 18 - b * 10 - c * 4 - 1e-9)); if (d > 3) continue; const sum = a * 18 + b * 10 + c * 4 + d, n = a + b + c + d; if (!best || sum < best.sum || (sum === best.sum && n < best.n)) best = { sum, n }; } return best; };
  for (let l = 0.1; l < 90; l += 0.7) { const c = SZ.cans(l), s = slow(l); assert.deepEqual([c.sum, c.n], [s.sum, s.n], String(l)); }
  const t = Date.now(); assert.ok(SZ.cans(2500).sum >= 2500); assert.ok(Date.now() - t < 1000, `${Date.now() - t}ms`);
});
test("'계산'을 누르면 결과나 되묻는 글이 있는 곳으로 화면을 옮긴다", () => {
  for (const [f, d] of [["cp", CP], ["wp2", WP], ["tvf", TV]]) { const run = screen(f, d); run(); run({ [Object.keys(d)[0]]: "-1" }); assert.equal(run.scrolls, 2, f); }
});
