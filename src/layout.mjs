// 페이지 셸. 모든 페이지가 같은 헤더·검색·푸터를 공유한다.
import { appCard } from "./apps.mjs";
export const V = Date.now().toString(36); // 자산 캐시 무효화
// GA4 측정 ID (G-XXXXXXXXXX). 비어 있으면 GA 스크립트를 넣지 않는다.
export const GA_ID = process.env.GA_ID ?? "G-7V7PNG5749";
export const SITE = { name: "날셈", url: "https://nalsem.suik.me", tagline: "나이·날짜·음력 생활계산기" };

// 아이콘: Iconify Solar 세트만 사용
const ICON = {
  search: '<iconify-icon icon="solar:magnifier-linear"></iconify-icon>',
  theme: '<iconify-icon icon="solar:sun-linear" id="theme-icon"></iconify-icon>',
};
export const ARROW = '<span class="ico" aria-hidden="true"><iconify-icon icon="solar:arrow-right-linear"></iconify-icon></span>';

// suik.me 패밀리 (revenue/suik-me 의 sites/sites.mjs ALL 과 같은 목록·색, 날셈 제외)
const FAMILY = [
  { name: "겜토리", host: "gamtori.suik.me", color: "#ff9f2e", kind: "보드게임" },
  { name: "Rust &amp; Shine", host: "rustshine.suik.me", color: "#e0612b", kind: "녹 벗기기 방치형" },
  { name: "Color Stroke", host: "colorstroke.suik.me", color: "#ff4d7d", kind: "색 한붓그리기 퍼즐" },
  { name: "한붓그리기", host: "oneline.suik.me", color: "#2fc48d", kind: "Bend Line · Room Run" },
  { name: "거래처 지킴이", host: "bizcheck.suik.me", color: "#6b7bff", kind: "거래처 휴·폐업 알림" },
];

export const BUILD_DATE = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // KST 기준
export function shell({ title, description, path, body, script = "", nav = "", jsonld = null, keywords = [], assets = [], modules = [] }) {
  const fullTitle = path === "/" ? `${SITE.name}: ${SITE.tagline}` : `${title} | ${SITE.name}`;
  const ld = Array.isArray(jsonld) ? jsonld : jsonld ? [jsonld] : [];
  return `<!doctype html>
<html lang="ko">
<head>
${GA_ID ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());(function(){var st=function(u){try{var x=new URL(u);return x.origin+x.pathname;}catch(e){return "";}};var r=document.referrer;if(r&&/(^|\.)suik\.me$/.test(new URL(r).hostname))r=st(r);gtag("config","${GA_ID}",{content_group:"${nav || (path === "/" ? "home" : "info")}",page_location:st(location.href),page_referrer:r});})();</script>` : ""}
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
<meta property="og:image" content="${SITE.url}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE.name}: ${SITE.tagline}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.url}/assets/og.png">
<meta name="theme-color" content="#0b0b10">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://code.iconify.design" crossorigin>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2298882938781262" crossorigin="anonymous"></script>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=${V}">
<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("theme");if(t==="light")document.documentElement.dataset.theme="light";}catch(e){}</script>
<script src="https://code.iconify.design/iconify-icon/2.3.0/iconify-icon.min.js" defer></script>
${ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
<a class="sr-only" href="#main">본문 바로가기</a>
<div class="orbs" aria-hidden="true"><div class="orb orb-1"></div><div class="orb orb-2"></div></div>
<div class="noise" aria-hidden="true"></div>
<header class="hdr">
  <div class="hdr-in">
    <a class="family" href="https://suik.me/">suik.me</a><span class="family-sep" aria-hidden="true">/</span>
    <a class="brand" href="/" aria-label="${SITE.name} 홈"><span class="brand-mark" aria-hidden="true">날</span><span class="brand-txt">${SITE.name}</span></a>
    <nav class="nav" aria-label="카테고리">
      <a href="/#age" ${nav === "age" ? 'aria-current="page"' : ""}>나이·띠</a>
      <a href="/#date" ${nav === "date" ? 'aria-current="page"' : ""}>날짜·음력</a>
      <a href="/#tax" ${nav === "tax" ? 'aria-current="page"' : ""}>연말정산</a>
    </nav>
    <div class="hdr-right">
      <button class="search-trigger" id="open-search" type="button" aria-label="계산기 검색 (/)">${ICON.search}<span>계산기 검색</span><kbd>/</kbd></button>
      <button class="icon-btn" id="toggle-theme" type="button" aria-label="라이트/다크 전환">${ICON.theme}</button>
    </div>
  </div>
</header>
<dialog class="search-dlg" id="search">
  <form class="search-box" method="dialog">
    <input id="search-input" type="search" placeholder="계산기 이름으로 찾기" autocomplete="off" aria-label="계산기 검색">
    <div class="search-list" id="search-list"></div>
  </form>
</dialog>
<main id="main">
${body}
</main>
<section class="family-sec wrap" aria-label="suik.me의 다른 서비스">
  <h2>suik.me의 <em>다른 것들</em></h2>
  <div class="more">${FAMILY.map((f) => `<a href="https://${f.host}/" style="--c:${f.color}"><b>${f.name}</b><span>${f.kind} · ${f.host}</span><i></i></a>`).join("")}<a href="https://suik.me/" style="--c:#f6f3ee"><b>suik.me</b><span>전체 보기</span><i></i></a></div>
</section>
<footer class="ftr">
  <div class="wrap">
    <p class="ftr-brand"><span class="brand-mark" aria-hidden="true">날</span>${SITE.name} <small>${SITE.tagline} · 계산은 모두 브라우저 안에서</small></p>
    <nav class="ftr-nav" aria-label="사이트 정보"><a href="/about/">사이트 소개</a><a href="/privacy/"><b>개인정보처리방침</b></a><a href="/contact/">문의</a></nav>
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
  const out = [];
  for (const m of c.info.matchAll(/<div class="card[^"]*"><h2>(.*?)<\/h2>([\s\S]*?)(?:<p class="src">|<\/div>)/g)) {
    const q = strip(m[1]), a = strip(m[2]);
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

export const CATS = {
  age: { name: "나이·띠·사람", id: "age" },
  date: { name: "날짜·음력", id: "date" },
  tax: { name: "연말정산", id: "tax" },
  biz: { name: "사업자 세금", id: "biz" },
  benefit: { name: "생활 지원금", id: "benefit" },
  bill: { name: "전기요금·생활비", id: "bill" },
  pay: { name: "급여·인건비", id: "pay" },
  wedding: { name: "결혼 준비", id: "wedding" },
};
