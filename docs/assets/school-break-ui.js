/* 날셈 겨울방학 돌봄 공백 계산기 화면. 주소에는 날짜와 일수만 넣는다(이름·학교 이름은 넣지 않는다). */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, SB = window.SB;
  const form = $("sb"), out = $("result");
  if (!form || !SB) return;
  const DATES = { w1: "sb-w1", w2: "sb-w2", s1: "sb-s1", s2: "sb-s2" }, NUMS = { care: "sb-care", other: "sb-other", a: "sb-a", b: "sb-b" }, SELS = { la: "sb-la", lb: "sb-lb" };
  const NAME = { care: "돌봄교실·캠프", other: "조부모·도우미", A: "A 연차", B: "B 연차", "A휴직": "A 단기 육아휴직", "B휴직": "B 단기 육아휴직" };
  const CLS = { care: "c", other: "o", A: "a", B: "b", "A휴직": "a", "B휴직": "b" };
  const f = (t) => `${N.M(t)}/${N.D(t)}(${N.WEEK[N.W(t)]})`;
  const date = (id) => (/^\d{4}-\d{2}-\d{2}$/.test($(id).value) ? N.parseISO($(id).value) : null);
  const num = (id) => Math.max(0, Math.min(60, parseInt(String($(id).value).replace(/[^0-9]/g, ""), 10) || 0));

  function read() {
    const spring = $("sb-spring").checked;
    $("sb-spring-box").hidden = !spring;
    return { ranges: [{ last: date("sb-w1"), first: date("sb-w2") }, ...(spring ? [{ last: date("sb-s1"), first: date("sb-s2") }] : [])],
      care: num("sb-care"), other: num("sb-other"), a: num("sb-a"), b: num("sb-b"), la: +$("sb-la").value, lb: +$("sb-lb").value, spring };
  }

  function render(user) {
    const h = read(), errs = SB.validate(h.ranges), box = $("sb-err");
    box.hidden = !errs.length; box.textContent = errs[0] || "";
    if (errs.length) { out.hidden = true; return; }
    const p = SB.plan(h), dday = N.diffDays(N.today(), h.ranges[0].last);
    const back = N.diffDays(N.today(), h.ranges[0].first);
    const d = dday > 0 ? `방학식까지 D-${dday}` : dday === 0 ? "오늘이 방학식" : back > 0 ? `개학까지 D-${back}` : "방학이 끝났습니다";
    const ok = p.open.length === 0;
    out.innerHTML = `<div class="result-hero"><div class="k">${d} · 메워야 할 평일 ${p.total}일</div><div class="v accent">${ok ? "모두 메웠습니다" : `${p.open.length}<small>일이 비어 있습니다</small>`}</div></div>`
      + `<div class="stats cols-3"><div class="stat"><div class="k">메운 평일</div><div class="v">${p.covered}<small>일</small></div></div><div class="stat"><div class="k">A가 쓰는 연차</div><div class="v">${p.used.A}<small>일</small></div></div><div class="stat"><div class="k">B가 쓰는 연차</div><div class="v">${p.used.B}<small>일</small></div></div></div>`
      + (p.leaves.length ? `<p class="note">${p.leaves.map((l) => `<b>${NAME[l.who]}</b> ${f(l.start)} ~ ${f(l.end)} (평일 ${l.days}일)`).join("<br>")}</p>` : "")
      + (p.open.length ? `<div class="tx-warn"><h3>아직 비어 있는 날</h3><p>${p.open.map((x) => f(x.date)).join(", ")}</p></div>` : "")
      + `<h3 class="lp-h">주별 돌봄표</h3><div class="sb-weeks">${p.weeks.map((w) => `<div class="sb-week"><div class="sb-wk">${N.M(w.mon)}월 ${N.D(w.mon)}일 주</div><div class="sb-days">${w.days.map((x) => `<span class="sb-day ${x.who ? "is-" + CLS[x.who] : "is-open"}"><b>${f(x.date)}</b><small>${x.who ? NAME[x.who] : "비어 있음"}</small></span>`).join("")}</div></div>`).join("")}</div>`
      + (p.spare.A + p.spare.B + p.spare.care + p.spare.other > 0 && ok ? `<p class="help">남는 날: ${[["돌봄교실·캠프", p.spare.care], ["조부모·도우미", p.spare.other], ["A 연차", p.spare.A], ["B 연차", p.spare.B]].filter((x) => x[1]).map((x) => `${x[0]} ${x[1]}일`).join(", ")}</p>` : "")
      + `<div class="actions"><button class="btn btn-primary btn-sm" type="button" data-share="겨울방학 평일 ${p.total}일, 우리 집 돌봄표입니다"><iconify-icon icon="solar:share-linear"></iconify-icon> 배우자에게 보내기</button></div>`;
    const q = { la: h.la || null, lb: h.lb || null };
    Object.entries(DATES).forEach(([k, id]) => { q[k] = k[0] === "s" && !h.spring ? null : $(id).value; });
    Object.entries(NUMS).forEach(([k, id]) => { q[k] = num(id) || null; });
    N.setQS(q);
    if (user) N.bump(out); else out.hidden = false;
  }

  Object.entries({ ...DATES, ...NUMS, ...SELS }).forEach(([k, id]) => { const v = N.qs(k); if (v == null) return; if (k in DATES ? /^\d{4}-\d{2}-\d{2}$/.test(v) : k in SELS ? /^[012]$/.test(v) : /^\d{1,2}$/.test(v)) $(id).value = v; });
  if (N.qs("w1")) Object.entries(NUMS).forEach(([k, id]) => { if (N.qs(k) == null) $(id).value = "0"; });
  if (N.qs("s1")) $("sb-spring").checked = true;

  // 학교 찾기: 빌드 때 학사일정 자료가 있으면 칸이 생긴다. 교육청 → 학교를 골라 날짜를 채운다
  const ofc = $("sb-ofc"), sch = $("sb-school");
  if (ofc && sch) {
    let list = [];
    ofc.addEventListener("change", async () => {
      sch.innerHTML = ""; list = [];
      if (!ofc.value) return;
      try { list = await (await fetch(`/assets/school/${ofc.value}.json`)).json(); } catch (e) { sch.innerHTML = "<option value=''>불러오지 못했습니다</option>"; return; }
      // 시·군·구별로 묶어 긴 목록(경기 1,300여 곳)도 찾기 쉽게 한다. value는 list 안 위치 그대로.
      const groups = new Map();
      list.forEach((s, i) => { const g = s.g || "기타"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(`<option value="${i}">${N.esc(s.n)}</option>`); });
      const keys = [...groups.keys()].sort((a, b) => (a === "기타") - (b === "기타") || a.localeCompare(b, "ko"));
      sch.innerHTML = "<option value=''>학교 고르기</option>" + (keys.length === 1 ? groups.get(keys[0]).join("") : keys.map((g) => `<optgroup label="${N.esc(g)}">${groups.get(g).join("")}</optgroup>`).join(""));
    });
    sch.addEventListener("change", () => {
      const s = list[+sch.value]; if (!s || sch.value === "") return;
      if (s.w1) $("sb-w1").value = s.w1; if (s.w2) $("sb-w2").value = s.w2;
      $("sb-spring").checked = !!(s.s1 && s.s2); if (s.s1) $("sb-s1").value = s.s1; if (s.s2) $("sb-s2").value = s.s2;
      render(true);
    });
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); render(true); });
  form.addEventListener("input", () => render(false));
  form.addEventListener("change", () => render(false));
  render(false);
})();
