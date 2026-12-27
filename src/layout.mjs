// 페이지 셸. 모든 페이지가 같은 헤더·검색·푸터를 공유한다.
import { appCard } from "./apps.mjs";
import { svg } from "./icons.mjs";
import { MENU, CATS } from "./menu.mjs";
export { CATS };
export const V = Date.now().toString(36); // 자산 캐시 무효화
// GA4 측정 ID (G-XXXXXXXXXX). 비어 있으면 GA 스크립트를 넣지 않는다.
export const GA_ID = process.env.GA_ID ?? "G-7V7PNG5749";
export const SITE = { name: "날셈", url: "https://nalsem.suik.me", tagline: "나이·날짜·음력 생활계산기" };
// 판매자(사업자) 정보: 사업자등록증명·통신판매업 신고 내용 그대로. 공용 하단·약관·환불 안내가 같이 쓴다.
export const BIZ = {
  name: "와이제이스토어",
  owner: "정수익",
  regNo: "737-51-01082",
  mailOrderNo: "제2025-경기김포-10473호",
  address: "서울특별시 강남구 테헤란로70길 12, 4층 402-J957호 (대치동, H 타워)",
  email: "suik79@gmail.com",
  phone: "010-8625-8749",
};

// 아이콘: Iconify Solar 세트만 사용
const ICON = {
  search: svg("magnifier"),
  menu: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  theme: '<iconify-icon icon="solar:sun-linear" id="theme-icon"></iconify-icon>',
};
export const ARROW = '<span class="ico" aria-hidden="true"><iconify-icon icon="solar:arrow-right-linear"></iconify-icon></span>';

// 스크롤 효과(본부 CLAUDE.md 11장): 읽기 진행 막대가 기본, 글이 긴 쪽(1,570자 이상)만 바탕이 천천히 밝아진다. 입력칸·결과·표는 움직이지 않는다.
// 약관·문의·404는 넣지 않는다.
// 계산 코드가 다 받아지기 전에 [계산]을 누르면 브라우저가 폼을 그냥 제출해 새로고침되고 입력이 사라진다.
// 쪽의 코드가 처리하지 않은 제출은 막고, 처리될 때까지 0.2초마다 최대 20초 다시 제출한다. DOMContentLoaded를 기다리지 않는 이유: Firefox는 모듈이 다 오기 전에 이 신호를 보낸다.
// 검색창(method=dialog)은 건드리지 않는다.
const EARLY_SUBMIT = `<script>(function(){var n=0,t;addEventListener("submit",function(e){var f=e.target;if(f.getAttribute("method")==="dialog")return;clearTimeout(t);if(e.defaultPrevented)return;e.preventDefault();if(e.isTrusted)n=0;if(n++<100)t=setTimeout(function(){if(f.isConnected)f.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));},200);});})();</script>`;
const NO_SCROLL_FX = new Set(["/terms/", "/privacy/", "/refund/", "/contact/", "/404.html"]);
export function scrollFx(path, body) {
  if (NO_SCROLL_FX.has(path)) return "";
  const text = body.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").length;
  return `${text >= 1570 ? '<div class="read-tone" aria-hidden="true"></div>\n' : ""}<div class="read-bar" aria-hidden="true"></div>\n`;
}
export const BUILD_DATE = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // KST 기준
// "가족에게 보내기" 링크에 붙는 고정 표시. docs/assets/calc.js 의 SHARE_QS 와 같아야 한다.
export const SHARE_QS = "?utm_source=share&utm_medium=family&utm_campaign=seollal2027";
// og: { image: "/assets/og/<slug>.png", alt } 를 준 쪽만 전용 미리보기 이미지를 쓰고, 공유 링크로 온 방문(고정 표시와 똑같은 쿼리)을 GA4 주소에 남긴다.
export function shell({ title, description, path, body, script = "", nav = "", jsonld = null, keywords = [], assets = [], modules = [], og = null }) {
  const ogImage = `${SITE.url}${og ? og.image : "/assets/og.png"}`, ogAlt = og ? og.alt : `${SITE.name}: ${SITE.tagline}`;
  const fullTitle = path === "/" ? `${SITE.name}: ${SITE.tagline}` : `${title} | ${SITE.name}`;
  const ld = Array.isArray(jsonld) ? jsonld : jsonld ? [jsonld] : [];
  return `<!doctype html>
<html lang="ko">
<head>
${/* 자동 시험(navigator.webdriver)은 방문으로 세지 않는다: 2026-12-26 하루 86명 중 약 80명이 우리 시험이었다 */ GA_ID ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>if(navigator.webdriver)window["ga-disable-${GA_ID}"]=true;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());(function(){var st=function(u){try{var x=new URL(u);return x.origin+x.pathname;}catch(e){return "";}};var r=document.referrer;if(r&&/(^|\.)suik\.me$/.test(new URL(r).hostname))r=st(r);gtag("config","${GA_ID}",{content_group:"${nav || (path === "/" ? "home" : "info")}",page_location:st(location.href)${og ? `+(location.search.indexOf("${SHARE_QS}")===0?"${SHARE_QS}":"")` : ""},page_referrer:r});})();</script>` : ""}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${keywords.length ? `<meta name="keywords" content="${esc(keywords.join(", "))}">` : ""}
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<meta name="author" content="${SITE.name}">
<meta name="google-site-verification" content="4xD7Nv4vd_ABr-AbzHS7bG4BPbM-FVy0nVW8v0wqTwU">
<meta name="google-site-verification" content="PO4IBHGRHsJC8ucC1dzmMBEXnc1pYPSAKte26dSNnec">
<meta name="naver-site-verification" content="6c395cdbed509811f0fd70e84bfcc38ae9202bf8">
<meta name="google-adsense-account" content="ca-pub-2298882938781262">
<link rel="canonical" href="${SITE.url}${path}">
<link rel="alternate" hreflang="ko" href="${SITE.url}${path}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE.url}${path}">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage}">
<meta name="theme-color" content="#e6f0fb">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://code.iconify.design" crossorigin>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2298882938781262" crossorigin="anonymous"></script>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=${V}">
${EARLY_SUBMIT}
<script>try{var t=localStorage.getItem("theme");if(t==="dark")document.documentElement.dataset.theme="dark";}catch(e){}</script>
<script src="https://code.iconify.design/iconify-icon/2.3.0/iconify-icon.min.js" defer></script>
${ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
${scrollFx(path, body)}<div class="orbs" aria-hidden="true"><div class="orb orb-1"></div><div class="orb orb-2"></div></div>
<div class="noise" aria-hidden="true"></div>
<header class="hdr">
  <div class="pill">
    <a class="brand" href="/" aria-label="${SITE.name} 홈"><span class="brand-mark" aria-hidden="true">날</span>${SITE.name}</a>
    <nav class="nav" aria-label="주 메뉴">
      ${MENU.map((m) => `<a href="/#${m.id}"${nav === m.id ? ' aria-current="true"' : ""}>${m.name}</a>`).join("\n      ")}
    </nav>
    <div class="hdr-right">
      <button class="icon-btn" id="open-search" type="button" aria-label="계산기 검색 (/)">${ICON.search}</button>
      <button class="icon-btn" id="toggle-theme" type="button" aria-label="라이트/다크 전환">${ICON.theme}</button>
      <a class="icon-btn menu-btn" id="open-menu" href="/#all" role="button" aria-haspopup="dialog" aria-label="전체 메뉴">${ICON.menu}<span>메뉴</span></a>
    </div>
  </div>
</header>
<dialog class="search-dlg" id="search">
  <form class="search-box" method="dialog">
    <input id="search-input" type="search" placeholder="계산기 이름으로 찾기" autocomplete="off" aria-label="계산기 검색">
    <div class="search-list" id="search-list"></div>
  </form>
</dialog>
<dialog class="menu-dlg" id="menu" aria-label="전체 메뉴"><div class="menu-top"><b>전체 메뉴</b><button class="icon-btn" id="close-menu" type="button" aria-label="메뉴 닫기"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div><div class="menu-body" id="menu-body"></div></dialog>
<main>
${body}
</main>
<footer class="ftr">
  <div class="wrap">
    <nav class="ftr-nav" aria-label="사이트 정보"><a href="/about/">사이트 소개</a><a href="/terms/">이용약관</a><a href="/privacy/"><b>개인정보처리방침</b></a><a href="/refund/">환불·청약철회</a><a href="/contact/">문의</a></nav>
    <p class="ftr-biz">상호 ${BIZ.name} · 대표자 ${BIZ.owner} · 사업자등록번호 ${BIZ.regNo} · 통신판매업 신고 ${BIZ.mailOrderNo}<br>사업장 주소 ${BIZ.address}<br>고객센터 <a href="mailto:${BIZ.email}">${BIZ.email}</a> · ${BIZ.phone}</p>
    <p>연말정산 계산기는 2026년 귀속 소득세법·조세특례제한법 기준 추정이며, 실제 세액은 홈택스에서 확인하세요. 간이과세자 부가세 계산기는 2026년 귀속 부가가치세법 기준 참고용 추정이며 세무 상담·신고 대리를 하지 않습니다. 음력 변환은 한국천문연구원 음양력 자료를 따르는 <a href="https://github.com/usingsky/korean_lunar_calendar_js" rel="noopener">korean-lunar-calendar</a>(MIT)를 사용합니다. 띠궁합·삼재·손없는 날은 민속 참고 자료이며, 법률·행정 판단은 관련 기관에서 확인하세요.</p>
    <p>© ${new Date().getFullYear()} ${SITE.name}. 모든 계산은 브라우저 안에서 처리되며 입력값은 서버로 전송되지 않습니다.</p>
  </div>
</footer>
<script src="/assets/vendor/korean-lunar-calendar.min.js"></script>
<script src="/assets/calc.js?v=${V}"></script>
<script src="/assets/site.js?v=${V}"></script>
${assets.map((a) => `<script src="/assets/${a}?v=${V}"></script>`).join("\n")}
${modules.map((a) => `<script type="module" src="/assets/${a}?v=${V}"></script>`).join("\n")}
${script ? `<script>(function(){"use strict";\n${script}\n})();</script>` : ""}
</body>
</html>`;
}

export function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

// 년·월·일 입력 그룹
export function ymd(id, label, help = "", { year = "", month = "", day = "" } = {}) {
  return `<div class="field" id="${id}">
  <label for="${id}-y">${label}</label>
  <div class="ymd">
    <div class="unit" data-unit="년"><input id="${id}-y" type="text" inputmode="numeric" pattern="\\d*" maxlength="4" data-len="4" placeholder="1990" value="${year}" autocomplete="off"></div>
    <div class="unit" data-unit="월"><input id="${id}-m" type="text" inputmode="numeric" pattern="\\d*" maxlength="2" data-len="2" placeholder="5" value="${month}" autocomplete="off" aria-label="${label} 월"></div>
    <div class="unit" data-unit="일"><input id="${id}-d" type="text" inputmode="numeric" pattern="\\d*" maxlength="2" data-len="2" placeholder="3" value="${day}" autocomplete="off" aria-label="${label} 일"></div>
  </div>
  ${help ? `<p class="help">${help}</p>` : ""}
  <p class="err" role="alert"></p>
</div>`;
}

export function yearField(id, label, help = "") {
  return `<div class="field" id="${id}">
  <label for="${id}-y">${label}</label>
  <div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="년"><input id="${id}-y" type="text" inputmode="numeric" pattern="\\d*" maxlength="4" placeholder="1990" autocomplete="off"></div></div>
  ${help ? `<p class="help">${help}</p>` : ""}
  <p class="err" role="alert"></p>
</div>`;
}

// 계산기 페이지 본문
// 설명 카드(h2 + 본문)를 FAQ 로 변환: 생성형 검색·리치 결과용
export function faqOf(c) {
  const strip = (h) => h.replace(/<\/(p|li|td)>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const josa = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? "은" : "는") : "은(는)"; };
  // 표는 "머리글 값, 머리글 값" 문장으로 풀어 쓴다(그대로 벗기면 머리글과 칸이 붙어 뜻 없는 글이 된다).
  const cellsOf = (row) => [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((x) => strip(x[1].replace(/<br\s*\/?>/g, " ")));
  const tableText = (t) => {
    const rows = [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => cellsOf(r[1]));
    const head = /<thead/.test(t) && rows.length ? rows.shift() : null;
    return rows.map((r) => (head && head.length === r.length && r.length > 1 ? `${r[0]}: ${r.slice(1).map((v, i) => `${head[i + 1]} ${v}`).join(", ")}.` : r.join(", ") + ".")).join(" ");
  };
  const out = [];
  for (const m of c.info.matchAll(/<div class="card[^"]*"><h2>(.*?)<\/h2>([\s\S]*?)(?:<p class="src">|<\/div>)/g)) {
    // 제휴(쿠팡 등) 상품 묶음 카드는 질문이 아니므로 FAQ에서 뺀다. 대가 고지 문장도 답에 넣지 않는다.
    if (/rel="sponsored/.test(m[2])) continue;
    const body = m[2].replace(/<(p|span) class="kp-disc[^"]*">[\s\S]*?<\/\1>/g, "").replace(/<table[\s\S]*?<\/table>/g, (t) => ` ${tableText(t)} `);
    const q = strip(m[1]), a = strip(body).replace(/\s*이 페이지의 쿠팡 링크는 쿠팡 파트너스 활동의 일환으로[^.]*\.(\s*구매 가격은 같습니다\.)?/g, "").trim();
    if (q && a.length > 20) out.push({ q: /[?？]$/.test(q) ? q : q + josa(q) + " 무엇인가요?", a });
  }
  return out;
}
export function calcPage(c, all) {
  const cat = CATS[c.cat];
  const related = (c.related || []).map((s) => all.find((x) => x.slug === s)).filter(Boolean);
  return `<article class="page wrap">
  <nav class="crumb" aria-label="경로"><a href="/">홈</a><span class="sep">/</span><a href="/#${c.cat}">${cat.name}</a></nav>
  <h1>${c.title}</h1>
  <p class="lede">${c.lede}</p>
  <div class="page-grid">
    <section class="tool bz bz-in" aria-label="${c.title}">
      ${c.form}
      <div class="result" id="result" hidden></div>
    </section>
    <aside class="aside">
      <div class="card bz summary"><h2>핵심 요약</h2><p>${c.description}</p><p class="src">${SITE.name} · 최종 수정 ${c.updated || BUILD_DATE} · 계산은 브라우저에서 실시간</p></div>
      ${c.info}
      ${appCard(c.slug)}
      ${related.length ? `<div class="card bz"><h2>함께 보기</h2><div class="related">${related.map((r) => `<a href="/${r.slug}/">${r.title}<iconify-icon icon="solar:arrow-right-linear"></iconify-icon></a>`).join("")}</div></div>` : ""}
    </aside>
  </div>
</article>`;
}

