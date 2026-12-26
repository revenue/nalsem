/* 날셈 연간 달력 화면. 공휴일·음력은 calc.js(N) 엔진. 주소에는 연도와 표시 설정만 남긴다. 인쇄는 브라우저 인쇄 창. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N;
  const form = $("cal"), out = $("result");
  if (!form || !N) return;
  const yi = $("cal-y"), lunarOn = $("cal-lunar"), sonOn = $("cal-son"), monOn = $("cal-mon");
  const T = N.today();
  const MIN = N.LUNAR_MIN + 1, MAX = N.LUNAR_MAX - 1;
  const DEFAULT_Y = parseInt(yi.value, 10);

  if (N.qs("y")) yi.value = N.qs("y");
  if (N.qs("son") === "1") sonOn.checked = true;
  if (N.qs("mon") === "1") monOn.checked = true;
  if (N.qs("lunar") === "0") lunarOn.checked = false;

  function lunarLabel(L) {
    if (!L) return "";
    const lp = L.leap ? "윤" : "";
    return L.day === 1 || L.day === 15 ? `${lp}${L.month}.${L.day}` : `${lp}${L.day}`;
  }

  function month(y, m, hol, opt) {
    const first = N.mk(y, m, 1), n = N.daysInMonth(y, m);
    const shift = opt.mon ? (N.W(first) + 6) % 7 : N.W(first);
    const heads = opt.mon ? ["월", "화", "수", "목", "금", "토", "일"] : ["일", "월", "화", "수", "목", "금", "토"];
    const cells = [];
    for (let i = 0; i < shift; i++) cells.push("<td></td>");
    const names = [];
    for (let d = 1; d <= n; d++) {
      const t = N.mk(y, m, d), w = N.W(t), h = hol.get(t.getTime());
      const L = opt.lunar || opt.son ? N.toLunar(t) : null;
      const cls = [w === 0 ? "sun" : w === 6 ? "sat" : "", h ? "hol" : "", opt.son && L && N.isSonEomneun(L.day) ? "son" : "", t.getTime() === T.getTime() ? "today" : ""].filter(Boolean).join(" ");
      const sub = h ? h.short : opt.lunar ? lunarLabel(L) : "";
      cells.push(`<td${cls ? ` class="${cls}"` : ""}${h ? ` title="${N.esc(h.names.join(", "))}"` : ""}>${d}${sub ? `<span class="l">${N.esc(sub)}</span>` : ""}</td>`);
      if (h) names.push(`${d}일 ${h.names.join(", ")}`);
    }
    while (cells.length % 7) cells.push("<td></td>");
    let rows = "";
    for (let i = 0; i < cells.length; i += 7) rows += `<tr>${cells.slice(i, i + 7).join("")}</tr>`;
    const L1 = N.toLunar(first);
    const lunarHead = L1 ? `음력 ${L1.leap ? "윤" : ""}${L1.month}월 ${L1.day}일부터` : "";
    const sunIdx = opt.mon ? 6 : 0, satIdx = opt.mon ? 5 : 6;
    return `<section class="cal-m" aria-label="${y}년 ${m}월"><h3>${m}월 <small>${lunarHead}</small></h3><table class="cal-t"><thead><tr>${heads.map((x, i) => `<th${i === sunIdx ? ' class="sun"' : i === satIdx ? ' class="sat"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>${names.length ? `<ul class="cal-hl">${names.map((s) => `<li>${N.esc(s)}</li>`).join("")}</ul>` : ""}</section>`;
  }

  function shortName(name) {
    if (/^대체공휴일/.test(name)) return "대체";
    return name.replace(/ 연휴$/, "").replace("부처님오신날", "부처님").replace(/선거$/, "").replace("전국동시지방", "선거").replace("국회의원", "선거");
  }

  function render() {
    const y = parseInt(yi.value, 10);
    if (!(y >= MIN && y <= MAX)) { out.hidden = true; return; }
    const opt = { lunar: lunarOn.checked, son: sonOn.checked, mon: monOn.checked };
    const hs = N.holidays(y);
    const hol = new Map();
    hs.forEach((h) => {
      const k = h.date.getTime(), cur = hol.get(k) || { names: [], short: "" };
      cur.names.push(h.name);
      cur.short = cur.short || shortName(h.name);
      hol.set(k, cur);
    });
    const weekday = hs.filter((h) => N.W(h.date) > 0 && N.W(h.date) < 6).length;
    let son = 0;
    if (opt.son) for (let t = N.mk(y, 1, 1); N.Y(t) === y; t = N.addDays(t, 1)) { const L = N.toLunar(t); if (L && N.isSonEomneun(L.day)) son++; }
    const seol = hs.find((h) => h.name === "설날");
    const months = [];
    for (let m = 1; m <= 12; m++) months.push(month(y, m, hol, opt));
    out.innerHTML = `<h2 class="cal-print-h">${y}년 달력</h2>`
      + `<div class="stats cols-3 cal-sum"><div class="stat"><div class="k">${y}년 공휴일</div><div class="v">${hs.length}<small>일</small></div></div><div class="stat"><div class="k">평일에 쉬는 날</div><div class="v">${weekday}<small>일</small></div></div><div class="stat"><div class="k">${opt.son ? "손없는 날" : "설날"}</div><div class="v" style="font-size:16px">${opt.son ? son + "일" : seol ? N.fmtShort(seol.date) : "-"}</div></div></div>`
      + `<div class="cal-grid">${months.join("")}</div>`
      + `<div class="cal-legend"><span><i style="background:#d93a3a"></i>공휴일·일요일</span><span><i style="background:#2d6bd6"></i>토요일</span>${opt.son ? '<span><i style="background:#2fa36b"></i>손없는 날</span>' : ""}${opt.lunar ? "<span>작은 숫자: 음력</span>" : ""}</div>`;
    out.hidden = false;
    N.setQS({ y: y === DEFAULT_Y ? null : y, son: opt.son ? 1 : null, mon: opt.mon ? 1 : null, lunar: opt.lunar ? null : 0 });
  }

  function print(one) {
    render();
    out.classList.toggle("cal-one", !!one);
    N.track("calendar_print", { layout: one ? "monthly" : "year" });
    window.print();
  }
  // 휴대폰은 window.print()가 바로 돌아와 타이머로 지우면 인쇄 전에 풀린다. 인쇄 창을 닫고 쪽을 다시 만질 때 지운다.
  ["pointerdown", "keydown"].forEach((t) => window.addEventListener(t, () => out.classList.remove("cal-one"), true));

  yi.addEventListener("input", render);
  [lunarOn, sonOn, monOn].forEach((c) => c.addEventListener("change", render));
  $("cal-print").addEventListener("click", () => print(false));
  $("cal-print1").addEventListener("click", () => print(true));
  form.addEventListener("submit", (e) => { e.preventDefault(); render(); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a && N.track) N.track("affiliate_click", { calculator: "calendar-2027", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  render();
})();
