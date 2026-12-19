// 새해 인사말 엔진 검증: 모든 조합이 빈칸·자리표시 없이 나오고, 말높이가 받는 사람에 맞는지. `npm test`
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";

const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ["docs/assets/vendor/korean-lunar-calendar.min.js", "docs/assets/calc.js", "docs/assets/greeting.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
const { N, GREET: G } = ctx;
const { SEOL } = await import("../src/calculators/greeting.mjs");

test("2027년은 정미년 붉은 양의 해, 공용 엔진 간지와 같다", () => {
  assert.equal(G.INFO.ganji, "정미년");
  assert.equal(G.INFO.label, "붉은 양의 해");
  const g = N.ganjiOf(2027);
  assert.equal(g.name + "년", G.INFO.ganji);
  assert.equal(g.animal, G.INFO.animal);
  assert.equal(g.color, G.INFO.color);
});

test("페이지의 설날 날짜가 음력 엔진과 같다", () => {
  assert.equal(N.fmtShort(N.toSolar(2027, 1, 1)), SEOL);
});

const combos = [];
for (const target of Object.keys(G.TARGETS)) for (const tone of Object.keys(G.TONES)) for (const length of Object.keys(G.LENGTHS)) for (const season of Object.keys(G.SEASONS)) combos.push({ target, tone, length, season });

test(`모든 조합(${combos.length}개 × 시드 20)에 빈칸·자리표시·em-dash가 없다`, () => {
  for (const o of combos) for (let s = 1; s <= 20; s++) {
    const t = G.compose(o, s);
    assert.ok(t.length > 10, JSON.stringify(o));
    assert.doesNotMatch(t, /undefined|null|\{|\}|  |[—–]/, `${JSON.stringify(o)} → ${t}`);
  }
});

test("반말 대상에는 높임 어미가, 높임 대상에는 반말 맺음이 없다", () => {
  for (const o of combos) for (let s = 1; s <= 10; s++) {
    const t = G.compose(o, s), reg = G.TARGETS[o.target].reg;
    if (reg === "casual") assert.doesNotMatch(t, /습니다|십시오|세요/, `${o.target}: ${t}`);
    if (reg === "formal") assert.doesNotMatch(t, /(받아|보내|하자|챙기자|보자)[.!]|고마워\.|했어\./, `${o.target}: ${t}`);
  }
});

test("길이: 짧게 < 보통 < 길게 (문장 수)", () => {
  const n = (t) => t.split(/[.!?]\s/).length;
  for (const target of Object.keys(G.TARGETS)) {
    const o = { target, tone: "polite", season: "newyear" };
    assert.ok(n(G.compose({ ...o, length: "short" }, 3)) < n(G.compose({ ...o, length: "medium" }, 3)));
    assert.ok(n(G.compose({ ...o, length: "medium" }, 3)) < n(G.compose({ ...o, length: "long" }, 3)));
  }
});

test("호칭·서명 넣기, 꺾쇠는 지우고 20자로 자른다", () => {
  const t = G.compose({ target: "client", tone: "polite", length: "medium", to: "김 대표님", from: "<b>홍길동</b>" }, 1);
  assert.match(t, /^김 대표님, /);
  assert.match(t, /\n\nb홍길동\/b 드림$/);
  assert.equal(G.compose({ target: "friend", from: "민지" }, 1).endsWith("\n\n- 민지"), true);
  assert.match(G.compose({ target: "parents", from: "아들 철수" }, 1), /아들 철수 올림$/);
  assert.ok(G.compose({ target: "boss", to: "가".repeat(40) }, 1).startsWith("가".repeat(20) + ", "));
});

test("같은 시드는 같은 문구, many는 서로 다른 3개", () => {
  const o = { target: "boss", tone: "warm", length: "long", season: "seol" };
  assert.equal(G.compose(o, 42), G.compose(o, 42));
  const m = G.many(o, 1, 3);
  assert.equal(m.length, 3);
  assert.equal(new Set(m).size, 3);
});

test("재치 있게 + 양의 해에는 '양껏' 문장이 나올 수 있다", () => {
  let hit = false;
  for (let s = 1; s <= 60 && !hit; s++) hit = /양껏/.test(G.compose({ target: "friend", tone: "fun", length: "long" }, s));
  assert.ok(hit);
});
