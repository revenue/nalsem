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
