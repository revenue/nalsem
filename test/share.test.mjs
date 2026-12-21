// 설 시즌 3쪽 "가족에게 보내기"와 전용 미리보기 이미지 (G-1222-09)
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { SHARE_QS } from "../src/layout.mjs";
import * as S from "../docs/assets/sebaetdon-calc.js";
import * as C from "../docs/assets/charye-calc.js";
import * as G from "../docs/assets/seolgift-calc.js";

const PAGES = { sebaetdon: "2027 설 세뱃돈", "charye-cost": "2027 설 차례상", "seollal-gift-2027": "2027 설 선물" };
const page = (slug) => readFileSync(`docs/${slug}/index.html`, "utf8");

// calc.js 를 가짜 브라우저에서 불러온다
function load({ share, clipboard, exec = true } = {}) {
  const copied = [];
  const document = {
    addEventListener() {}, execCommand: () => exec,
    createElement: () => ({ style: {}, setAttribute() {}, select() { copied.push(this.value); }, remove() {} }),
    body: { appendChild() {} },
  };
  const ctx = { document, navigator: { share, clipboard }, URLSearchParams, location: { origin: "https://nalsem.suik.me", pathname: "/sebaetdon/", search: "?secret=37", href: "https://nalsem.suik.me/sebaetdon/?secret=37" } };
  ctx.window = ctx;
  vm.runInNewContext(readFileSync("docs/assets/calc.js", "utf8"), ctx);
  return { N: ctx.N, copied };
}

test("보내는 주소: 지금 주소의 쿼리를 버리고 고정 표시만 붙인다. 엔진과 페이지 셸의 표시가 같다", () => {
  const { N } = load();
  assert.equal(N.SHARE_QS, SHARE_QS);
  assert.equal(N.familyUrl(), "https://nalsem.suik.me/sebaetdon/" + SHARE_QS);
});

test("공유 가능: 글과 주소를 그대로 넘기고, 사용자가 닫으면 복사하지 않는다", async () => {
  const sent = [], wrote = [];
  const clipboard = { writeText: async (s) => { wrote.push(s); } };
  assert.equal(await load({ share: async (d) => { sent.push(d); }, clipboard }).N.share("제목", "글", "https://x/"), "shared");
  assert.deepEqual({ ...sent[0] }, { title: "제목", text: "글", url: "https://x/" });
  const abort = async () => { throw Object.assign(new Error("x"), { name: "AbortError" }); };
  assert.equal(await load({ share: abort, clipboard }).N.share("제목", "글", "https://x/"), "cancel");
  assert.equal(wrote.length, 0);
});

test("공유 불가: 글과 주소를 복사한다. 주소를 안 준 기존 버튼은 지금 주소만 복사한다", async () => {
  const wrote = [], clipboard = { writeText: async (s) => { wrote.push(s); } };
  const { N } = load({ clipboard });
  assert.equal(await N.share("제목", "글", "https://x/"), "copied");
  assert.equal(await N.share("제목", "글"), "copied");
  assert.deepEqual(wrote, ["글\nhttps://x/", "https://nalsem.suik.me/sebaetdon/?secret=37"]);
  const denied = async () => { throw Object.assign(new Error("x"), { name: "NotAllowedError" }); };
  assert.equal(await load({ share: denied, clipboard }).N.share("제목", "글", "https://x/"), "copied", "공유가 막히면 복사로");
});

test("클립보드 API가 없으면 예전 방식으로 복사하고, 그것도 안 되면 실패로 알린다", async () => {
  const a = load();
  assert.equal(await a.N.share("제목", "글", "https://x/"), "copied");
  assert.deepEqual(a.copied, ["글\nhttps://x/"]);
  assert.equal(await load({ exec: false }).N.share("제목", "글", "https://x/"), "failed");
});

test("공유 글: 결과 합계 한 줄. 주소·제휴 문구가 없다", () => {
  const kids = S.emptyKids(); kids[S.AGE_GROUPS[0].id] = "2";
  const s = S.sebaetdon({ kids, adults: "2", level: S.DEFAULT_LEVEL, budget: "", travel: "10", gifts: "5" });
  const c = C.charyeCost({ people: 4, houses: 1, groups: C.GROUPS.map((g) => g.id) });
  const g = G.giftBudget({ ...G.EXAMPLE });
  assert.ok(S.shareText(s).includes(`나갈 돈 ${S.formatManwon(s.grandTotal)} (`) && S.shareText(s).includes("교통·차례·선물 15만 원"));
  assert.ok(C.shareText(c).includes(`4인: 전통시장 ${C.formatWon(c.market)}, 대형마트 ${C.formatWon(c.mart)} (2026 설 조사 기준)`));
  assert.ok(G.shareText(g).includes(G.formatManwon(g.total)));
  for (const t of [S.shareText(s), C.shareText(c), G.shareText(g)]) assert.ok(!/https?:|쿠팡|광고|파트너스|\n|undefined|NaN/.test(t), t);
});

test("버튼: 글을 이스케이프하고 기존 공유 버튼 처리(data-share)를 탄다", () => {
  const h = load().N.familyButton('a"<b>');
  assert.ok(h.includes('data-share="a&quot;&lt;b&gt;" data-share-family') && h.includes("가족에게 보내기"));
  for (const ui of ["sebaetdon", "charye", "seolgift"]) assert.equal(readFileSync(`docs/assets/${ui}-ui.js`, "utf8").split("N.familyButton(").length - 1, 1, ui);
});

for (const [slug, name] of Object.entries(PAGES)) test(`빌드된 /${slug}/: 전용 1200x630 이미지, canonical 그대로, 공유 방문 표시`, () => {
  const h = page(slug), url = `https://nalsem.suik.me/assets/og/${slug}.png`;
  assert.ok(h.includes(`<meta property="og:image" content="${url}">`) && h.includes(`<meta name="twitter:image" content="${url}">`));
  assert.ok(h.includes('<meta property="og:image:width" content="1200">') && h.includes('<meta property="og:image:height" content="630">'));
  assert.ok(h.includes(`<link rel="canonical" href="https://nalsem.suik.me/${slug}/">`));
  assert.ok(h.includes(`location.search.indexOf("${SHARE_QS}")===0?"${SHARE_QS}":""`));
  const png = readFileSync(`docs/assets/og/${slug}.png`);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.ok(png.length < 100_000, `${png.length} bytes`);
  // 이미지에 그린 글(og.alt)의 숫자는 모두 그 쪽 설명에 있는 값이다
  const alt = h.match(/og:image:alt" content="([^"]+)"/)[1], desc = h.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(alt.startsWith(name + ","));
  for (const n of alt.match(/\d[\d,]*/g)) assert.ok(desc.includes(n), `${slug}: ${n}`);
});

test("다른 쪽은 공용 이미지와 쿼리 없는 통계 주소 그대로", () => {
  const h = page("holiday-leave");
  assert.ok(h.includes('<meta property="og:image" content="https://nalsem.suik.me/assets/og.png">') && !h.includes("utm_source"));
});
