/* 날셈 명절·정월대보름 날짜 화면. 자료는 페이지 안 #fd-data(빌드할 때 계산한 [이름, 양력, 음력, 공휴일, 설명]).
   주소에는 연도만 남긴다. 통계는 N.bump가 계산기 이름만 보낸다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N;
  const form = $("fd"), out = $("result"), raw = $("fd-data");
  if (!form || !N || !raw) return;
  const D = JSON.parse(raw.textContent);
  const YEARS = Object.keys(D).map(Number).sort();
  const DEF_Y = +form.querySelector("[data-y][aria-pressed=true]").dataset.y;
  const T = N.today();
  let y = YEARS.includes(+N.qs("y")) ? +N.qs("y") : DEF_Y;
  const parse = (s) => { const p = s.split("-").map(Number); return N.mk(p[0], p[1], p[2]); };
  const list = (yy) => D[yy].map((r) => ({ name: r[0], date: parse(r[1]), lunar: r[2], off: !!r[3], note: r[4] }));

  function upcoming() {
    for (const yy of YEARS) { const n = list(yy).find((r) => r.date >= T); if (n) return n; }
    return null;
  }

  function render(bump) {
    form.querySelectorAll("[data-y]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.y === y)));
    const rows = list(y), nx = upcoming();
    const isNext = (r) => nx && r.name === nx.name && r.date.getTime() === nx.date.getTime();
    const dd = nx ? N.diffDays(T, nx.date) : 0;
    const hero = nx
      ? `<div class="result-hero"><div class="k">다음 명절 · ${N.fmt(nx.date)}</div><div class="v accent">${nx.name} <small>${dd === 0 ? "오늘" : "D-" + dd}</small></div></div><p class="note">${N.esc(nx.note)}</p>`
      : `<div class="result-hero"><div class="k">${y}년 명절</div><div class="v">${rows.length}<small>개</small></div></div>`;
    out.innerHTML = hero
      + `<div class="tbl-wrap"><table class="tbl fd-tbl"><thead><tr><th>명절</th><th>양력</th><th>음력</th></tr></thead><tbody>`
      + rows.map((r) => `<tr class="${isNext(r) ? "next" : r.date < T ? "past" : ""}"><td><b>${r.name}</b>${r.off ? '<span class="hol">공휴일</span>' : ""}<small>${N.esc(r.note)}</small></td><td>${N.fmtShort(r.date)}</td><td>${r.lunar}</td></tr>`).join("")
      + `</tbody></table></div><p class="note">설날·추석은 앞뒤 하루씩 사흘 쉬고, 일요일·다른 공휴일과 겹치면 대체공휴일이 붙습니다.</p>`;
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
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a) N.track("affiliate_click", { calculator: "folk-holidays-2027", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  render(false);
})();
