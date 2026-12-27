// 사이트 전수 점검: docs/ (= 배포본) 의 모든 HTML 이 같은 공통 요소를 갖는지, 내부 링크가 살아 있는지. `node test/site.audit.mjs`
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

import { MENU, CATS, itemsOf } from "../src/menu.mjs";

const ROOT = "docs";
const HOST = readFileSync(join(ROOT, "CNAME"), "utf8").trim();
const BASE = `https://${HOST}`;
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : []; });
const files = walk(ROOT);
const pathOf = (f) => "/" + relative(ROOT, f).replace(/index\.html$/, "");

// 모든 페이지가 가져야 하는 것
const REQUIRED = [
  ["canonical", (h, p) => h.includes(`<link rel="canonical" href="${BASE}${p}">`)],
  ["og:url", (h, p) => h.includes(`<meta property="og:url" content="${BASE}${p}">`)],
  ["og:image(파일 있음·twitter:image와 같음)", (h) => {
    const m = h.match(/<meta property="og:image" content="([^"]+)">/);
    return Boolean(m) && m[1].startsWith(`${BASE}/assets/og`) && existsSync(join(ROOT, m[1].slice(BASE.length))) && h.includes(`<meta name="twitter:image" content="${m[1]}">`);
  }],
  ["애드센스 스크립트", (h) => h.includes("adsbygoogle.js?client=ca-pub-2298882938781262")],
  ["애드센스 계정 메타", (h) => h.includes('name="google-adsense-account" content="ca-pub-2298882938781262"')],
  ["Search Console 태그", (h) => h.includes("4xD7Nv4vd_ABr-AbzHS7bG4BPbM-FVy0nVW8v0wqTwU")],
  ["네이버 서치어드바이저 태그", (h) => h.includes('<meta name="naver-site-verification" content="6c395cdbed509811f0fd70e84bfcc38ae9202bf8">')],
  ["공통 CSS", (h) => /\/assets\/site\.css\?v=/.test(h)],
  ["공통 JS", (h) => h.includes("/assets/site.js?v=") && h.includes("/assets/calc.js?v=")],
  ["상단 메뉴(src/menu.mjs와 같은 이름·순서)", (h) => [...(h.match(/<nav class="nav"[\s\S]*?<\/nav>/) || [""])[0].matchAll(/href="\/#(\w+)"[^>]*>([^<]+)</g)].map((m) => m[1] + m[2]).join() === MENU.map((m) => m.id + m.name).join()],
  ["전체 메뉴 단추", (h) => h.includes('id="open-menu"') && h.includes('id="menu-body"')],
  ["검색 버튼", (h) => h.includes('id="open-search"')],
  ["테마 토글", (h) => h.includes('id="toggle-theme"')],
  ["푸터 링크 5종", (h) => ["/about/", "/terms/", "/privacy/", "/refund/", "/contact/"].every((l) => h.includes(`href="${l}"`))],
  ["푸터 사업자 정보", (h) => ["와이제이스토어", "대표자 정수익", "737-51-01082", "제2025-경기김포-10473호", "테헤란로70길 12, 4층 402-J957호", "suik79@gmail.com"].every((t) => h.includes(t))],
  ["JSON-LD", (h) => h.includes("application/ld+json") || false],
  ["lang=ko", (h) => h.includes('<html lang="ko">')],
];
const OLD_HOSTS = ["nalsem.unitblack.kr", "nalsem.app"];
// GA_ID 로 빌드했으면 모든 페이지에 GA 가 있어야 한다
const GA = (readFileSync(join(ROOT, "index.html"), "utf8").match(/gtag\/js\?id=(G-[A-Z0-9]+)/) || [])[1];
if (GA) REQUIRED.push(["GA4 자동 시험 제외", (h) => h.includes(`if(navigator.webdriver)window["ga-disable-${GA}"]=true;`)]);
if (GA) REQUIRED.push(["GA4 " + GA, (h) => h.includes(`gtag/js?id=${GA}`) && h.includes(`gtag("config","${GA}"`)]);

const problems = [];
const internal = new Set();
const linkedFrom = new Map(); // 쪽 → 그 쪽을 <a>로 가리키는 다른 쪽들
for (const f of files) {
  const h = readFileSync(f, "utf8"), p = pathOf(f);
  const is404 = f.endsWith("404.html");
  for (const [name, ok] of REQUIRED) {
    if (is404 && ["canonical", "og:url", "JSON-LD"].includes(name)) continue;
    if (!ok(h, p)) problems.push(`${p}: ${name} 없음`);
  }
  for (const o of OLD_HOSTS) if (h.includes(o)) problems.push(`${p}: 예전 도메인 ${o} 남음`);
  if (/[—–]/.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) problems.push(`${p}: em-dash`);
  for (const m of h.matchAll(/href="(\/[^"#?]*)/g)) internal.add(m[1]);
  if (!is404) for (const m of h.matchAll(/<a\b[^>]*?\shref="(\/[^"#?]*)/g)) if (m[1] !== p) linkedFrom.set(m[1], (linkedFrom.get(m[1]) || new Set()).add(p));
}
// 고아 쪽: 사이트맵에만 있고 다른 쪽에서 오는 링크가 없으면 검색 로봇이 링크를 따라 닿지 못한다
for (const f of files) { const p = pathOf(f); if (!f.endsWith("404.html") && p !== "/" && !linkedFrom.has(p)) problems.push(`고아 쪽(들어오는 내부 링크 0개): ${p}`); }
// 메뉴와 콘텐츠: 홈 구역이 메뉴와 같은 순서·이름이고, 구역마다 그 묶음의 계산기가 빠짐없이 그 안에만 있다. 각 쪽의 경로도 같은 묶음을 가리킨다.
{
  const h = readFileSync(join(ROOT, "index.html"), "utf8");
  const secs = [...h.matchAll(/<section class="section wrap" id="(\w+)">([\s\S]*?)<\/section>/g)].map((m) => ({ id: m[1], name: (m[2].match(/<h2>(.*?)<\/h2>/) || [])[1], slugs: [...new Set([...m[2].matchAll(/href="\/([\w-]+)\/"/g)].map((x) => x[1]))].sort().join() }));
  if (secs.map((s) => s.id + s.name + s.slugs).join("|") !== MENU.map((m) => m.id + m.name + itemsOf(m).sort().join()).join("|")) problems.push("홈 구역이 메뉴와 다름");
  const quick = [...(h.match(/<nav class="hero-cats[\s\S]*?<\/nav>/) || [""])[0].matchAll(/href="#(\w+)"/g)].map((m) => m[1]).join();
  if (quick !== MENU.map((m) => m.id).join()) problems.push("히어로 묶음이 메뉴와 다름");
  for (const m of MENU) for (const s of itemsOf(m)) { const p = readFileSync(join(ROOT, s, "index.html"), "utf8"); if (!p.includes(`<a href="/#${m.id}">${CATS[m.id].name}</a></nav>`) || !p.includes(`href="/#${m.id}" aria-current="true"`)) problems.push(`/${s}/: 경로나 메뉴 표시가 ${m.name}이 아님`); }
}
// 내부 링크 → 실제 파일
for (const l of internal) {
  const t = l.endsWith("/") ? join(ROOT, l, "index.html") : join(ROOT, l);
  if (!existsSync(t)) problems.push(`깨진 내부 링크: ${l}`);
}
// sitemap 은 404 를 뺀 모든 페이지를 담아야 함
const sm = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
for (const f of files) { if (f.endsWith("404.html")) continue; const u = BASE + pathOf(f); if (!sm.includes(`<loc>${u}</loc>`)) problems.push(`sitemap 누락: ${u}`); }
// llms.txt · robots · ads.txt
const llms = readFileSync(join(ROOT, "llms.txt"), "utf8");
for (const f of files) { if (f.endsWith("404.html") || pathOf(f) === "/") continue; if (!llms.includes(BASE + pathOf(f))) problems.push(`llms.txt 누락: ${pathOf(f)}`); }
if (!readFileSync(join(ROOT, "robots.txt"), "utf8").includes(`${BASE}/sitemap.xml`)) problems.push("robots.txt sitemap 주소");
if (!readFileSync(join(ROOT, "ads.txt"), "utf8").includes("pub-2298882938781262")) problems.push("ads.txt");

// 휴대폰 가로 넘침 방지: Safari·Firefox에서 한 줄보다 긴 말이 카드 밖으로 나가지 않게 하는 규칙 (Chromium에서는 안 보이는 결함)
const css = readFileSync(join(ROOT, "assets/site.css"), "utf8");
if (!/\nbody \{[^}]*overflow-wrap: break-word/.test(css)) problems.push("site.css: body overflow-wrap 규칙 없음");
if (!/\.tx-ul \{[^}]*grid-template-columns: minmax\(0, 1fr\)/.test(css)) problems.push("site.css: .tx-ul 폭 제한 없음");

// 계산 코드가 늦게 와도 [계산]이 쪽을 새로고침하지 않게 하는 코드: 본문보다 앞에 있어야 한다
for (const f of files) { const h = readFileSync(f, "utf8"), i = h.indexOf('(function(){var n=0,t;addEventListener("submit"'); if (i < 0 || i > h.indexOf("<main")) problems.push(`${pathOf(f)}: 이른 제출 막기 코드 없음`); }

// "입력값은 서버로 보내지 않는다"는 말이 참이게: 값을 실은 쪽 이동은 # 뒤로만 한다. 예외는 고정된 예시 값과 공유 표시(utm)
{
  const calc = readFileSync(join(ROOT, "assets/calc.js"), "utf8"), set = calc.slice(calc.indexOf("function setQS"), calc.indexOf("async function copyText"));
  if (!set.includes('"#" + h') || /p\.set\(/.test(set)) problems.push("calc.js: setQS가 입력값을 ? 뒤에 싣는다");
  for (const f of files) { const h = readFileSync(f, "utf8"); if (/\/\?["']?\s*\+|\/[\w-]+\/\?[^"'`\s]*\$\{|\/\?\w+=["']\s*\+/.test(h)) problems.push(`${pathOf(f)}: 입력값을 ? 뒤에 싣는 링크`); }
}

// 인쇄: visibility로만 숨기면 빈 종이가 나오고, 인쇄 뒤 타이머로 모양을 되돌리면 휴대폰에서 엉뚱한 모양이 인쇄된다
if (/visibility:hidden/.test(readFileSync(join(ROOT, "calendar-2027/index.html"), "utf8"))) problems.push("calendar-2027: 인쇄에서 visibility로 숨김(빈 종이가 나옴)");
for (const a of ["calendar-ui.js", "work-contract-ui.js"]) if (/window\.print\(\);\s*setTimeout/.test(readFileSync(join(ROOT, "assets", a), "utf8"))) problems.push(`${a}: 인쇄 뒤 타이머로 모양을 되돌림`);

// 날셈이 만든 토스 앱 카드: 정한 페이지에만, 정한 링크 그대로 (src/apps.mjs)
const { TOSS_APPS, APP_SLOTS } = await import("../src/apps.mjs");
for (const f of files) {
  const h = readFileSync(f, "utf8"), slug = pathOf(f).replace(/^\/|\/$/g, ""), want = APP_SLOTS[slug] || [];
  const got = [...h.matchAll(/data-app-id="([^"]+)"/g)].map((m) => m[1]);
  if (got.join() !== want.join()) problems.push(`${pathOf(f)}: 토스 앱 카드 ${got.join() || "없음"} (기대 ${want.join() || "없음"})`);
  for (const id of want) if (!h.includes(`href="${TOSS_APPS[id].url}" target="_blank" rel="noopener" data-app-link data-app-id="${id}"`)) problems.push(`${pathOf(f)}: ${id} 링크 다름`);
}
console.log(`점검 페이지 ${files.length}개 · 내부 링크 ${internal.size}개 · 도메인 ${HOST}`);
if (problems.length) { console.log(problems.join("\n")); process.exit(1); }
console.log("문제 없음");
