/* 날셈 24절기 달력 화면. 절기 자료는 페이지 안 #st-data(한국천문연구원 달력자료), 음력은 N.toLunar.
   주소에는 연도만 남긴다. 통계는 N.bump가 계산기 이름만 보낸다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N;
  const form = $("st"), out = $("result"), raw = $("st-data");
  if (!form || !N || !raw) return;
  const D = JSON.parse(raw.textContent);
  const YEARS = Object.keys(D.data).map(Number).sort();
  const DEF_Y = +form.querySelector("[data-y][aria-pressed=true]").dataset.y;
  const T = N.today();
  let y = YEARS.includes(+N.qs("y")) ? +N.qs("y") : YEARS.includes(N.Y(T)) && N.Y(T) > DEF_Y ? N.Y(T) : DEF_Y;
  const pad = (n) => String(n).padStart(2, "0");

  function list(year) {
    return D.data[year].map((r, i) => {
      const t = N.mk(year, r[1], r[2]), L = N.toLunar(t);
      return { name: r[0], date: t, time: `${pad(r[3])}:${pad(r[4])}`, season: D.season[i], lunar: L ? `${L.leap ? "윤" : ""}${L.month}월 ${L.day}일` : "", mean: D.mean[r[0]] };
    });
  }

  function upcoming() {
    for (const yy of YEARS) { const n = list(yy).find((r) => r.date >= T); if (n) return n; }
    return null;
  }

  function render(bump) {
    form.querySelectorAll("[data-y]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.y === y)));
    const rows = list(y), nx = upcoming();
    const isNext = (r) => nx && r.date.getTime() === nx.date.getTime() && r.name === nx.name;
    const dd = nx ? N.diffDays(T, nx.date) : 0;
    const hero = nx
      ? `<div class="result-hero"><div class="k">다음 절기 · ${N.fmt(nx.date)} ${nx.time}</div><div class="v accent">${nx.name} <small>${dd === 0 ? "오늘" : "D-" + dd}</small></div></div><p class="note">${N.esc(nx.mean)}</p>`
      : `<div class="result-hero"><div class="k">${y}년 24절기</div><div class="v">24<small>개</small></div></div>`;
    out.innerHTML = hero
      + `<div class="tbl-wrap"><table class="tbl st-tbl"><thead><tr><th>절기</th><th>양력</th><th>시각</th><th>음력</th></tr></thead><tbody>`
      + rows.map((r) => `<tr class="${isNext(r) ? "next" : r.date < T ? "past" : ""}"><td><b>${r.name}</b><span class="ss">${r.season}</span><small>${N.esc(r.mean)}</small></td><td>${N.fmtShort(r.date)}</td><td>${r.time}</td><td>${r.lunar.replace("월 ", ".").replace("일", "")}</td></tr>`).join("")
      + `</tbody></table></div><p class="note">시각은 한국표준시이고, 한국천문연구원 ${y}년 달력자료 그대로입니다.</p>`;
    out.hidden = false;
    if (bump) N.bump(out);
    N.setQS({ y: y === DEF_Y ? null : y });
  }

  form.addEventListener("click", (e) => {
    const b = e.target.closest("[data-y]");
    if (!b) return;
    y = +b.dataset.y;
    render(true);
  });
  render(false);
})();
