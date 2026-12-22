// 공용 쿠팡 묶음 클릭 측정 시험: pickCard 마크업(data-aff-pick) + calc.js 공용 처리 + 빌드된 모든 페이지 점검. `npm test` (빌드 뒤)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { pickCard, affCode } from "../src/affiliate.mjs";

test("affCode는 쿠팡 단축 주소 끝 코드만 뽑는다", () => {
  assert.equal(affCode("https://link.coupang.com/a/iYxobl9gQu"), "iYxobl9gQu");
  assert.equal(affCode("https://link.coupang.com/a/abc123/?x=1#y"), "abc123");
});

test("pickCard 링크에 data-aff-pick·단축 코드·플랫폼이 붙고 data-aff-link는 없다", () => {
  const h = pickCard({ title: "t", intro: "i", groups: [{ label: "g", items: [{ url: "https://link.coupang.com/a/AbC12", name: "상품" }, { url: "https://link.coupang.com/a/ZZ9", name: "상품2" }] }] });
  assert.equal((h.match(/data-aff-pick data-aff-id="(AbC12|ZZ9)" data-aff-net="coupang"/g) || []).length, 2);
  assert.ok(!h.includes("data-aff-link"));
});

test("calc.js 공용 처리: data-aff-pick 클릭은 affiliate_click(계산기·단축 코드·플랫폼만) 1번", () => {
  const listeners = [], sent = [];
  const ctx = { console, location: { pathname: "/holiday-leave/", search: "" }, gtag: (...a) => sent.push(a),
    document: { addEventListener: (type, fn) => listeners.push([type, fn]) } };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
  const fire = (anchor) => listeners.filter(([t]) => t === "click").forEach(([, fn]) => fn({ target: { closest: (sel) => (sel === "a[data-aff-pick]" ? anchor : null) } }));
  fire({ dataset: { affId: "AbC12", affNet: "coupang" }, href: "https://link.coupang.com/a/AbC12" });
  fire({ dataset: {}, href: "https://link.coupang.com/a/Kp77/" });
  fire(null);
  const ev = sent.filter((a) => a[0] === "event" && a[1] === "affiliate_click").map((a) => JSON.stringify(a[2]));
  assert.deepEqual(ev, [
    JSON.stringify({ calculator: "holiday-leave", item_id: "AbC12", network: "coupang" }),
    JSON.stringify({ calculator: "holiday-leave", item_id: "Kp77", network: "coupang" }),
  ]);
});

test("빌드된 모든 페이지: 쿠팡 링크는 측정 속성을 정확히 하나(data-aff-pick 또는 data-aff-link) 갖는다", () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith(".html")) files.push(p); });
  walk("docs");
  const bad = [];
  let count = 0;
  for (const f of files) {
    for (const a of readFileSync(f, "utf8").match(/<a [^>]*href="https:\/\/link\.coupang\.com[^>]*>/g) || []) {
      count++;
      const pick = a.includes("data-aff-pick"), link = a.includes("data-aff-link"), wed = a.includes("data-aff=");
      if ([pick, link, wed].filter(Boolean).length !== 1) bad.push(`${f}: ${a.slice(0, 120)}`);
    }
  }
  assert.ok(count > 0);
  assert.deepEqual(bad, []);
});

test("2027 달력: 종이 달력 쿠팡 묶음 안에서 쿠팡 묶음이 있는 설 페이지(세뱃돈·설 연휴)로 잇는다", () => {
  const h = readFileSync("docs/calendar-2027/index.html", "utf8");
  const box = (h.match(/<aside class="card bz wd-aff"[\s\S]*?<\/aside>/) || [])[0] || "";
  assert.ok(box.includes("쿠팡 파트너스 활동의 일환"));
  assert.ok(box.indexOf("쿠팡 파트너스 활동의 일환") < box.indexOf("link.coupang.com"));
  assert.match(box, /data-cal-next[^>]*>[^<]*<a href="\/sebaetdon\/">/);
  assert.ok(box.includes('href="/seollal-2027/"'));
  for (const s of ["sebaetdon", "seollal-2027"]) {
    const t = readFileSync(`docs/${s}/index.html`, "utf8");
    assert.ok(/href="https:\/\/link\.coupang\.com\/a\//.test(t), `${s}에 쿠팡 링크가 있어야 한다`);
  }
});

test("2027 달력: 종이 달력 쿠팡 묶음에 탁상·벽걸이·다이어리 세 칸, 대가 문구가 먼저", () => {
  const h = readFileSync("docs/calendar-2027/index.html", "utf8");
  const box = (h.match(/<aside class="card bz wd-aff"[\s\S]*?<\/aside>/) || [])[0] || "";
  for (const id of ["desk-calendar", "wall-calendar", "diary-planner"]) assert.ok(box.includes(`data-aff-id="${id}"`), id);
  assert.ok(box.includes('href="https://link.coupang.com/a/jEzHY4JlyC"'));
  assert.ok(box.indexOf("쿠팡 파트너스 활동의 일환") < box.indexOf("jEzHY4JlyC"));
});

test("휴대폰에서 광고 줄·칸 어디를 눌러도 링크가 눌린다 (글자만 21~26px이던 결함)", () => {
  const css = readFileSync("docs/assets/site.css", "utf8");
  assert.match(css, /\.wd-aff-list li, \.kp-pick td\.kp-p \{ position: relative; \}/);
  assert.match(css, /\.wd-aff-list li > a::after, \.kp-pick td\.kp-p > \.kp-buy::after \{ content: ""; position: absolute; inset: 0; \}/);
  // 덮는 영역이 하나뿐이도록 줄·칸마다 링크는 하나여야 한다
  const files = readdirSync("docs").filter((d) => { try { return statSync(join("docs", d, "index.html")).isFile(); } catch { return false; } });
  for (const d of files) {
    const h = readFileSync(join("docs", d, "index.html"), "utf8");
    for (const ul of h.match(/<ul class="wd-aff-list">[\s\S]*?<\/ul>/g) || []) for (const li of ul.match(/<li>[\s\S]*?<\/li>/g) || []) assert.equal((li.match(/<a /g) || []).length, 1, `${d}: ${li.slice(0, 80)}`);
    for (const td of h.match(/<td class="kp-p">[\s\S]*?<\/td>/g) || []) assert.equal((td.match(/<a /g) || []).length, 1, `${d}: ${td.slice(0, 80)}`);
  }
});
