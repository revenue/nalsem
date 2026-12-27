import { ymd } from "./layout.mjs";
import { MENU, OLD_ANCHORS, itemsOf } from "./menu.mjs";
import { svg } from "./icons.mjs";
import { minimumWage, MIN_2027 } from "../docs/assets/minimum-wage-calc.js";

const won = (n) => n.toLocaleString("ko-KR");

export function home(all) {
  const find = (s) => all.find((c) => c.slug === s);
  const tile = (slug, cls = "", live = "") => { const c = find(slug); return `<a class="tile bz rv ${cls}" href="/${c.slug}/"><div class="t">${c.title}</div><p class="sub">${c.short}</p>${live ? `<div class="live" id="${live}"></div>` : ""}</a>`; };
  const row = (slug, live = "") => { const c = find(slug); return `<a class="rv" href="/${c.slug}/"><div><div class="t">${c.title}</div><p class="sub">${c.short}</p></div>${live ? `<span class="live" id="${live}"></span>` : ""}</a>`; };
  // 생년월일과 연동되는 카드: 제목 + 결과 한 줄. 링크는 #d= 를 달고 이동(# 뒤는 서버로 가지 않는다)
  const lk = (slug) => { const c = find(slug); return `<a class="lk bz rv" href="/${c.slug}/" data-slug="${c.slug}"><div class="k">${c.title}<iconify-icon icon="solar:arrow-right-linear"></iconify-icon></div><div class="v" data-v="${c.slug}">생년월일을 입력하면 표시</div><div class="s" data-s="${c.slug}"></div></a>`; };
  const LIVE = { "solar-to-lunar": "l-lunar", suneung: "l-suneung", holidays: "l-hol", "seollal-2027": "l-seol" };
  const [ageLinked, ageTables] = MENU.find((m) => m.id === "age").groups;
  const wage = minimumWage({ mode: "wage", wage: MIN_2027, weeklyHours: 40, shopDays: 5 }).monthly;

  // 묶음마다 다른 배치. 이름·순서·들어갈 계산기는 전부 src/menu.mjs 에서 온다.
  const tiles = (m, cls) => `<div class="tiles">
    ${itemsOf(m).map((s, i) => tile(s, cls[i] || "", LIVE[s])).join("\n    ")}
  </div>`;
  const BODY = {
    age: () => `<div class="birth bz bz-in rv">
    <form id="quick" autocomplete="off">
      ${ymd("qb", "생년월일", "한 번 넣으면 아래 항목이 함께 계산됩니다")}
      <div class="result" id="quick-result" hidden></div>
    </form>
  </div>
  <h3 class="sub-head rv">${ageLinked.name} <span class="who" id="who"></span></h3>
  <div class="lks">
    ${ageLinked.items.filter((s) => s !== "zodiac-match").map(lk).join("\n    ")}
    <div class="lk bz rv lk-form" data-slug="zodiac-match">
      <div class="k"><a href="/zodiac-match/">띠궁합<iconify-icon icon="solar:arrow-right-linear"></iconify-icon></a></div>
      <div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="년"><input id="zm-y" type="text" inputmode="numeric" maxlength="4" placeholder="상대 출생연도" autocomplete="off" aria-label="상대 출생연도"></div></div>
      <div class="v" data-v="zodiac-match">상대 출생연도를 입력하면 표시</div><div class="s" data-s="zodiac-match"></div>
    </div>
  </div>
  <h3 class="sub-head rv">${ageTables.name}</h3>
  <div class="rows rows-3">
    ${ageTables.items.map((s) => row(s)).join("\n    ")}
  </div>`,
    date: (m) => `<div class="cols">
    ${m.groups.map((g) => `<div><h3 class="sub-head rv">${g.name}</h3><div class="rows rows-1">${g.items.map((s) => row(s, LIVE[s])).join("")}</div></div>`).join("\n    ")}
  </div>`,
    season: (m) => tiles(m, ["wide soft", "", "", "wide", "half", "half"]),
    tax: (m) => tiles(m, ["half accent", "half", "quarter", "quarter", "quarter", "quarter"]),
    life: (m) => `<div class="rows rows-3">
    ${itemsOf(m).map((s) => row(s)).join("\n    ")}
  </div>`,
    wedding: (m) => tiles(m, []),
  };
  const rows = (m) => `<div class="rows">
    ${itemsOf(m).map((s) => row(s)).join("\n    ")}
  </div>`;
  const section = (m) => `<section class="section wrap" id="${m.id}">
  ${Object.entries(OLD_ANCHORS).filter(([, to]) => to === m.id).map(([old]) => `<span class="old-anchor" id="${old}"></span>`).join("")}<div class="section-head rv"><div><h2>${m.name}</h2><p>${m.desc}</p></div><span class="count">${itemsOf(m).length}개</span></div>
  ${(BODY[m.id] || rows)(m)}
</section>`;

  return `<section class="hero wrap">
  <div class="hero-grid">
    <div class="hero-text">
      <h1 class="rise">나이, 날짜, 월급, 세금.<br>필요한 숫자를 <em>바로 셈합니다</em></h1>
      <p class="lede rise d1">생활계산기 ${all.length}개를 한곳에 모았습니다. 가입 없이 무료이고, 계산에 넣은 값은 서버로 보내지 않습니다.</p>
      <a class="hero-find rise d2" id="hero-find" href="#all" role="button" aria-haspopup="dialog">${svg("magnifier")}<span>무엇을 계산할까요?</span><b>찾기</b></a>
      <p class="hero-links rise d2"><span>바로 가기</span><a href="/man-age/">만나이</a><a href="/d-day/">디데이</a><a href="/solar-to-lunar/">음력 변환</a><a href="/juhyu-pay/">주휴수당</a><a href="/dual-income/">맞벌이 연말정산</a></p>
    </div>
    <div class="hero-show rise d2">
      <a class="cal" href="/today/">
        <span class="sr-only">오늘 날짜 정보:</span>
        <span class="cal-ring" aria-hidden="true"></span>
        <span class="cal-ym" id="c-ym">오늘</span>
        <span class="cal-d" id="c-d">셈</span>
        <span class="cal-w" id="c-w"></span>
        <span class="cal-l" id="c-l">음력과 간지까지 한눈에</span>
      </a>
      <a class="ask ask-1" href="/holidays/"><span>다음 공휴일은?</span><b id="a-hol">며칠 남았는지 보기</b><small id="a-hol-d"></small></a>
      <a class="ask ask-2" href="/man-age/" id="a-age-link"><span id="a-age-q">1990년 5월 3일생, 만 나이는?</span><b id="a-age">만나이 보기</b></a>
      <a class="ask ask-3" href="/minimum-wage/"><span>2027년 최저시급 ${won(MIN_2027)}원, 월급으로?</span><b>${won(wage)}원</b><small>주 40시간, 주휴수당 포함</small></a>
    </div>
  </div>
  <nav class="hero-cats rise d3" id="all" aria-label="계산기 묶음">
    ${MENU.map((m) => `<a href="#${m.id}">${svg(m.icon)}<span>${m.name}</span><small>${itemsOf(m).length}개</small></a>`).join("\n    ")}
  </nav>
</section>

${MENU.map(section).join("\n\n")}
`;
}

home.script = (all) => `
const t = N.today(), y = N.Y(t);
const L = N.toLunar(t);
const $ = (id) => document.getElementById(id);
$("c-ym").textContent = \`\${y}년 \${N.M(t)}월\`;
$("c-d").textContent = N.D(t);
$("c-w").textContent = N.WEEK[N.W(t)] + "요일";
$("c-l").textContent = L ? \`음력 \${L.leap ? "윤" : ""}\${L.month}월 \${L.day}일 · \${L.gapja.day}\` : "";
const next = N.holidays(y).concat(N.holidays(y + 1)).find((h) => h.date > t);
if (next) { $("a-hol").textContent = \`\${N.diffDays(t, next.date)}일 뒤\`; $("a-hol-d").textContent = \`\${N.fmtShort(next.date)} \${next.name}\`; }
const seol = N.diffDays(t, N.mk(2027, 2, 7));
$("l-seol").textContent = seol > 0 ? \`설날까지 \${seol}일\` : "";
const heroAge = (b) => { const d = b || N.mk(1990, 5, 3); $("a-age-q").textContent = b ? "내 만 나이는?" : "1990년 5월 3일생, 만 나이는?"; $("a-age").textContent = \`만 \${N.ages(d, t).man}세\`; $("a-age-link").href = "/man-age/#d=" + N.iso(d); };
heroAge(null);
$("l-lunar").textContent = L ? \`오늘 음력 \${L.month}.\${L.day}\` : "";
const sd = N.diffDays(t, N.nextSuneung(t).date);
$("l-suneung").textContent = sd >= 0 ? \`D-\${sd}\` : "";
$("l-hol").textContent = next ? \`다음 \${N.fmtShort(next.date)}\` : "";

// 생년월일 연동: 아래 카드 전부 갱신
const q = $("qb"), get = N.ymdInputs(q), out = $("quick-result"), zm = $("zm-y");
const V = (s, v, sub) => { const a = document.querySelector('[data-v="' + s + '"]'), b = document.querySelector('[data-s="' + s + '"]'); a.textContent = v; b.textContent = sub || ""; a.parentElement.classList.toggle("on", !!v && !/입력/.test(v)); };
const at = (b, n) => { const yy = N.Y(b) + n; return (N.M(b) === 2 && N.D(b) === 29 && !N.isLeap(yy)) ? N.mk(yy, 3, 1) : N.mk(yy, N.M(b), N.D(b)); };
const dd = (d) => { const n = N.diffDays(t, d); return n === 0 ? "오늘" : n > 0 ? "D-" + n : "지남"; };
let cur = null;
function match() {
  const yb = parseInt(zm.value, 10);
  if (!cur || !(yb > 0)) { V("zodiac-match", cur ? "상대 출생연도를 입력하면 표시" : "생년월일을 먼저 입력해 주세요"); return; }
  const ja = N.jijiIndexOf(N.Y(cur)), jb = N.jijiIndexOf(yb), m = N.zodiacMatch(ja, jb), gb = N.ganjiOf(yb);
  N.calcEvent({ calculator: "home_zodiac_match" });
  V("zodiac-match", m.label + " · " + m.grade, N.ganjiOf(N.Y(cur)).animal + "띠와 " + gb.animal + "띠(" + yb + "년생), " + Math.abs(N.Y(cur) - yb) + "살 차이");
  document.querySelector('[data-slug="zodiac-match"] a').href = "/zodiac-match/#a=" + N.Y(cur) + "&b=" + yb;
}
function run() {
  let b = get();
  const future = b && b > t; if (future) b = null;
  heroAge(b);
  if (!b) { cur = null; out.hidden = true; $("who").textContent = ""; document.querySelectorAll(".lk[data-v], .lk .v").forEach(() => {}); ["age","man-age","birthyear-zodiac","zodiac-gap","adult","school","samjae","indian-name","joseon-name"].forEach((s) => V(s, "생년월일을 입력하면 표시")); document.querySelectorAll("a.lk").forEach((a) => a.href = "/" + a.dataset.slug + "/"); match(); if (future) N.showErr(q, "오늘 이전 날짜를 입력해 주세요"); return; }
  N.showErr(q, ""); cur = b;
  const by = N.Y(b), a = N.ages(b, t), nb = N.nextBirthday(b, t), g = N.ganjiOf(by), s = N.samjae(N.jijiIndexOf(by), y), sc = N.school(by), I = N.INDIAN, J = N.JOSEON;
  $("who").textContent = N.fmt(b, false) + "생";
  out.innerHTML = \`<p class="note">만 <b>\${a.man}세</b> · 세는나이 <b>\${a.korean}살</b> · \${g.color} \${g.animal}띠. 아래 항목이 이 날짜로 계산됐습니다.</p>\`; N.bump(out);
  V("age", \`만 \${a.man}세 · 세는 \${a.korean}살 · 연 \${a.yearAge}세\`, \`살아온 날 \${N.comma(a.full.days)}일, 다음 생일 \${dd(nb.date)}\`);
  V("man-age", \`\${a.man}세 \${a.full.m}개월 \${a.full.d}일\`, \`올해 생일 \${N.mk(y, N.M(b), N.D(b)) <= t ? "지남" : "아직"}\`);
  V("birthyear-zodiac", \`\${g.color} \${g.animal}띠\`, \`\${g.name}년 · 태어난 요일 \${N.WEEK[N.W(b)]}요일\`);
  V("zodiac-gap", [by - 24, by - 12, by + 12, by + 24].filter((v) => v <= y).join(" · ") + "년생", "12살 터울 같은 띠");
  V("adult", a.man >= 19 ? "성년" : "미성년", a.man >= 19 ? \`만 19세 \${N.fmt(at(b, 19), false)}\` : \`민법 성년 \${N.fmt(at(b, 19), false)} (\${dd(at(b, 19))})\`);
  V("school", \`\${String(sc.univIn).slice(2)}학번\`, \`초등 \${sc.elemIn} · 중 \${sc.midIn} · 고 \${sc.highIn} · 대학 \${sc.univIn}년 입학\`);
  V("samjae", s.active ? \`올해 \${s.phase}\` : "올해 삼재 아님", s.active ? s.years.join(" · ") : \`다음 삼재 \${s.nextStart}년부터\`);
  V("indian-name", \`\${I.y[by % 10]} \${I.m[N.M(b) - 1]}\${I.d[N.D(b) - 1]}\`, "연도 끝자리 · 월 · 일 조합");
  V("joseon-name", \`김\${J.m[N.M(b) - 1]}\${J.d[N.D(b) - 1]}\`, "성은 페이지에서 바꿀 수 있습니다");
  document.querySelectorAll("a.lk").forEach((el) => { const sl = el.dataset.slug; el.href = "/" + sl + "/#" + (["birthyear-zodiac", "zodiac-gap", "samjae", "school"].includes(sl) ? "y=" + by : sl === "zodiac-gap" ? "a=" + by : "d=" + N.iso(b)) + (sl === "zodiac-gap" ? "" : ""); });
  document.querySelector('a.lk[data-slug="zodiac-gap"]').href = "/zodiac-gap/#a=" + by;
  try { localStorage.setItem("birth", N.iso(b)); } catch (e) {}
  match();
}
q.addEventListener("input", run);
zm.addEventListener("input", match);
$("quick").addEventListener("submit", (e) => { e.preventDefault(); run(); });
try { const sv = localStorage.getItem("birth"), d = sv && N.parseISO(sv); if (d) { N.setYMD(q, d); } } catch (e) {}
run();
`;
