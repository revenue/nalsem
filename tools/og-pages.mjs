// 쪽별 공유 미리보기 이미지 (1200x630 PNG): 계산기 정의의 og.alt 글("쪽 이름, 핵심 질문? 근거 숫자")을 그대로 그린다.
//   PLAYWRIGHT=/경로/node_modules/playwright/index.mjs node tools/og-pages.mjs
// playwright 는 이 저장소 의존성이 아니라서 설치된 곳의 경로를 넘긴다. 숫자가 바뀌면 og.alt 를 고치고 다시 돌린다.
import { mkdirSync, statSync } from "node:fs";
import { calculators } from "../src/calculators/index.mjs";
import { esc, SITE } from "../src/layout.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
const html = ({ alt }) => {
  const [, name, ask, fact] = alt.match(/^([^,]+), ([^?]+\?) (.+)$/);
  const [, main, src] = fact.match(/^(.+?)(?: \(([^)]+)\))?$/);
  return `<!doctype html><html lang="ko"><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#e6f0fb;padding:40px;font-family:Pretendard,"Apple SD Gothic Neo",sans-serif;color:#0f1b2d;word-break:keep-all}
.c{height:550px;background:#f7fafe;border:2px solid #c8d6eb;border-radius:48px;padding:48px 60px;display:flex;flex-direction:column;justify-content:space-between}
.b{display:flex;align-items:center;gap:16px;font-size:34px;font-weight:700}.m{width:56px;height:56px;border-radius:16px;background:#2d6bd6;color:#fff;display:grid;place-items:center;font-weight:800;font-size:30px}
h1{font-size:104px;line-height:1.15;letter-spacing:-.03em;font-weight:800}h1 span{display:block;color:#2d6bd6;font-size:84px}
p{font-size:38px;line-height:1.35;font-weight:600;color:#33445c}small{display:block;font-size:26px;font-weight:500;color:#4b5a70}</style>
<div class="c"><div class="b"><span class="m">날</span>${SITE.name}</div><h1>${esc(name)}<span>${esc(ask)}</span></h1><p>${esc(main)}${src ? `<small>${esc(src)}</small>` : ""}</p></div></html>`;
};

mkdirSync("docs/assets/og", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of calculators.filter((x) => x.og)) {
  await page.setContent(html(c.og), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => { const b = document.querySelector(".c"); return b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight; });
  if (over) throw new Error(`${c.slug}: 글자가 카드 밖으로 넘칩니다`);
  const path = `docs${c.og.image}`;
  await page.screenshot({ path });
  console.log(path, statSync(path).size, "bytes");
}
await browser.close();
