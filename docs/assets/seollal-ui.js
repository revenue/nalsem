/* 날셈 설 연휴 계산 화면. 공휴일·음력은 N(calc.js), 연차 붙이기는 LP(leave-plan.js).
   주소에는 연도와 연차 일수만 남긴다. 통계는 N.bump가 계산기 이름만 보낸다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, LP = window.LP;
  const form = $("sl"), out = $("result");
  if (!form || !N || !LP) return;
  const DEF_Y = +form.querySelector("[data-y][aria-pressed=true]").dataset.y;
  const state = { y: DEF_Y, l: 3 };
  const qy = +N.qs("y"), ql = N.qs("l");
  if (form.querySelector(`[data-y="${qy}"]`)) state.y = qy;
  if (ql !== null && form.querySelector(`[data-l="${ql}"]`)) state.l = +ql;
  const T = N.today();

  function steps(y) {
    const row = LP.ladder(y, 5).find((r) => /설/.test(r.first.name));
    return row ? row.steps : [];
  }

  function strip(w) {
    const hol = new Map(N.holidays(N.Y(w.start)).concat(N.holidays(N.Y(w.end) + 1)).map((h) => [h.date.getTime(), h.name]));
    const leave = new Set(w.leaveDays.map((d) => d.getTime()));
    const from = N.addDays(w.start, -N.W(w.start)), to = N.addDays(w.end, 6 - N.W(w.end));
    const cells = [];
    for (let t = from; t <= to; t = N.addDays(t, 1)) {
      const k = t.getTime(), inside = t >= w.start && t <= w.end, h = hol.get(k);
      const cls = ["sl-d", leave.has(k) ? "lv" : h ? "off" : N.W(t) === 0 || N.W(t) === 6 ? "wk" : "", inside ? "" : "out"].filter(Boolean).join(" ");
      const label = leave.has(k) ? "연차" : h ? h.replace(/^대체공휴일\(.*\)$/, "대체").replace(/ 연휴$/, "") : N.WEEK[N.W(t)];
      cells.push(`<div class="${cls}"><b>${N.M(t)}/${N.D(t)}</b><small>${N.esc(label)}</small></div>`);
    }
    return `<div class="sl-strip" aria-label="일정표">${cells.join("")}</div><div class="sl-legend"><span><i style="background:rgba(217,58,58,.35)"></i>공휴일</span><span><i style="background:rgba(45,107,214,.3)"></i>주말</span><span><i style="background:var(--accent,#2d6bd6)"></i>연차</span></div>`;
  }

  function render(bump) {
    form.querySelectorAll("[data-y]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.y === state.y)));
    form.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.l === state.l)));
    const s = steps(state.y);
    if (!s.length) { out.hidden = true; return; }
    const base = s[0], best = s.filter((w) => w.leave <= state.l).pop();
    const seol = N.toSolar(state.y, 1, 1), dd = N.diffDays(T, seol);
    const next = s.find((w) => w.leave > state.l);
    const note = best.leave < state.l
      ? `<p class="note">연차 ${state.l}일을 다 써도 ${best.leave}일 쓸 때(${best.total}일)보다 앞뒤가 쉬는 날로 이어지지 않습니다. 남는 연차는 연휴 끝에 하루씩 붙이면 그만큼 늘어납니다.</p>`
      : "";
    out.innerHTML = `<div class="result-hero"><div class="k">${state.y} 설 연휴 · 연차 ${best.leave}일</div><div class="v accent">${best.total}<small>일 쉼</small></div></div>`
      + `<div class="stats cols-3"><div class="stat"><div class="k">쉬는 기간</div><div class="v" style="font-size:16px">${N.fmtShort(best.start)} ~ ${N.fmtShort(best.end)}</div></div><div class="stat"><div class="k">연차 없이</div><div class="v">${base.total}<small>일</small></div></div><div class="stat"><div class="k">설날까지</div><div class="v" style="font-size:16px">${dd > 0 ? "D-" + dd : dd === 0 ? "오늘" : "지남"}</div></div></div>`
      + (best.leaveDays.length ? `<p>연차 쓰는 날: <b>${best.leaveDays.map(N.fmtShort).join(", ")}</b></p>` : `<p>연차 없이 <b>${N.fmtShort(base.start)} ~ ${N.fmtShort(base.end)}</b> 쉽니다.</p>`)
      + strip(best) + note
      + (next ? `<p class="note">연차를 ${next.leave}일 쓰면 ${N.fmtShort(next.start)} ~ ${N.fmtShort(next.end)}, ${next.total}일까지 쉴 수 있습니다.</p>` : "");
    out.hidden = false;
    if (bump) N.bump(out);
    N.setQS({ y: state.y === DEF_Y ? null : state.y, l: state.l === 3 ? null : state.l });
  }

  form.addEventListener("click", (e) => {
    const b = e.target.closest("[data-y],[data-l]");
    if (!b) return;
    if (b.dataset.y) state.y = +b.dataset.y; else state.l = +b.dataset.l;
    render(true);
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a) N.track("affiliate_click", { calculator: "seollal-2027", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  render(false);
})();
