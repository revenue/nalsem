/* 날셈 알바 근로계약서 화면 (ES 모듈). 이름·연락처·시급은 주소·localStorage·통계에 넣지 않고 어디로도 보내지 않는다. 인쇄 창에서 PDF로 저장한다. */
const v = new URL(import.meta.url).search;
const C = await import("./work-contract-calc.js" + v);
const { reader, minutes, days, message } = await import("./pay-parse.js" + v);
const $ = (id) => document.getElementById(id), N = window.N, form = $("wc"), out = $("result");
if (form && out) {
  const esc = N.esc, won = (n) => `${Math.round(n).toLocaleString("ko-KR")}원`;
  const input = reader(), num = (id) => input.num(id, "won"), val = (id) => $(id).value.trim();
  const blank = (s, w = 8) => (s ? esc(s) : `<span class="wc-blank">${" ".repeat(w * 2)}</span>`);
  const kd = (s) => { const t = N.parseISO(s); return t ? `${N.Y(t)}년 ${N.M(t)}월 ${N.D(t)}일` : `<span class="wc-blank">${" ".repeat(24)}</span>`; };
  const rows = [...document.querySelectorAll("[data-day]")];
  const read = () => ({ wage: num("wc-wage"), restDay: +$("wc-rest").value, shopDays: +$("wc-shop").value, five: $("wc-five").checked,
    days: rows.map((r) => ({ on: r.querySelector("[data-on]").checked, start: r.querySelector("[data-s]").value, end: r.querySelector("[data-e]").value, breakMin: minutes(r.querySelector("[data-b]").value) })) });
  // 뜻을 알 수 없는 칸은 계약서에 다른 숫자로 찍지 않고 알린다
  const unread = (h) => { num("wc-bonus"); const e = input.error(), i = h.days.findIndex((d) => d.on && Number.isNaN(d.breakMin)); return e || (i < 0 ? "" : message(`${C.DAYS[i]}요일 휴게`, rows[i].querySelector("[data-b]").value, "minutes")); };
  const li = (a) => a.map((x) => `<li>${x}</li>`).join("");

  function paper(h, r) {
    const ins = [["고용보험", "wc-i1"], ["산재보험", "wc-i2"], ["국민연금", "wc-i3"], ["건강보험", "wc-i4"]].map(([t, id]) => `${$(id).checked ? "☑" : "☐"} ${t}`).join("&nbsp;&nbsp;");
    const tbl = `<table class="wc-tbl"><thead><tr><th>요일</th><th>시작</th><th>끝</th><th>휴게</th><th>일하는 시간</th></tr></thead><tbody>${r.rows.filter(Boolean).map((x) => `<tr><td>${C.DAYS[x.i]}</td><td>${x.start}</td><td>${x.overnight ? "다음 날 " : ""}${x.end}</td><td>${x.breakMin}분</td><td>${C.hm(x.workMin)}</td></tr>`).join("")}</tbody></table>`;
    const bonus = num("wc-bonus");
    return `<section class="wc-paper" id="wc-paper" aria-label="근로계약서 미리보기"><h2>단시간근로자 근로계약서</h2>
<p><b>${blank(val("wc-boss"))}</b>(이하 "사업주")와 <b>${blank(val("wc-worker"))}</b>(이하 "근로자")는 다음과 같이 근로계약을 맺는다.</p>
<ol>
<li><b>근로계약기간</b>: ${kd(val("wc-from"))}부터 ${$("wc-open").checked ? "기간의 정함 없음" : `${kd(val("wc-to"))}까지`}</li>
<li><b>근무 장소</b>: ${blank(val("wc-place"), 14)}</li>
<li><b>업무 내용</b>: ${blank(val("wc-job"), 14)}</li>
<li><b>근로일과 근로일별 근로시간</b> (1주 소정근로시간 ${C.hm(r.weekMin)})${tbl}</li>
<li><b>휴일</b>: ${r.over15 ? `주휴일은 매주 ${C.DAYS[h.restDay]}요일로 하고, 1주 소정근로일을 개근하면 유급으로 한다(주휴시간 ${C.hm(Math.round(r.holiday.hours * 60))}).` : "1주 소정근로시간이 15시간 미만이어서 주휴일(유급)과 연차유급휴가를 적용하지 않는다(근로기준법 제18조제3항)."}${h.five && r.over15 ? " 관공서의 공휴일과 대체공휴일은 근로기준법 제55조제2항에 따른다." : ""}</li>
<li><b>임금</b><ul><li>시급: ${won(h.wage)}${r.over15 ? " (주휴수당은 따로 지급)" : ""}</li><li>상여금: ${bonus ? won(bonus) : "없음"} · 그 밖의 급여: ${val("wc-extra") ? esc(val("wc-extra")) : "없음"}</li><li>계산 방법: 실제 일한 시간 × 시급${r.over15 ? " + 주휴시간 × 시급" : ""}</li><li>초과근로: 계약한 시간을 넘겨 일할 때는 근로자의 동의를 받는다. ${h.five ? "넘는 시간에는 통상임금의 50%를 더해 지급한다." : "넘는 시간의 임금은 시급으로 지급한다."}</li><li>임금지급일: 매월 ${days($("wc-pay").value) || "<span class='wc-blank'>&nbsp;&nbsp;&nbsp;&nbsp;</span>"}일 (휴일이면 전날)</li><li>지급 방법: ${$("wc-how").value === "bank" ? "근로자 명의 예금통장에 입금" : "근로자에게 직접 지급"}</li></ul></li>
<li><b>연차유급휴가</b>: ${!r.over15 ? "위 5번과 같이 적용하지 않는다." : h.five ? "통상 근로자의 근로시간에 비례하여 근로기준법에서 정한 바에 따라 준다." : "상시 5명 미만 사업장은 근로기준법의 연차유급휴가 규정이 적용되지 않으며, 주는 경우 따로 정한다."}</li>
<li><b>사회보험 적용</b>: ${ins}</li>
<li><b>근로계약서 교부</b>: 사업주는 이 계약서를 만들어 근로자에게 교부한다(근로기준법 제17조).</li>
<li><b>그 밖의 사항</b>: 이 계약에 정하지 않은 사항은 근로기준법 등 관계 법령에 따른다.${val("wc-etc") ? ` ${esc(val("wc-etc"))}` : ""}</li>
</ol>
<p class="wc-date">${kd(val("wc-date"))}</p>
<div class="wc-sign"><div><b>사업주</b><p>사업체명: ${blank(val("wc-boss"))}</p><p>주소: ${blank(val("wc-addr"), 12)}</p><p>전화: ${blank(val("wc-tel"))}</p><p>대표자: ${blank(val("wc-ceo"))} (서명)</p></div><div><b>근로자</b><p>주소: ${blank("", 12)}</p><p>연락처: ${blank("")}</p><p>성명: ${blank(val("wc-worker"))} (서명)</p></div></div>
<p class="wc-foot">2027년 최저임금 시급 ${won(C.MIN)} 기준. 법률 자문이 아니며 표준 양식은 고용노동부 누리집에서 확인할 수 있다.</p></section>`;
  }
  function render(user) {
    const h = read(), bad = unread(h), r = bad ? { errors: [esc(bad)] } : C.contract(h);
    rows.forEach((row) => row.classList.toggle("is-off", !row.querySelector("[data-on]").checked));
    $("wc-to-box").hidden = $("wc-open").checked;
    if (r.errors.length) { out.innerHTML = `<div class="tx-warn"><h3>먼저 고쳐 주세요</h3><ul>${li(r.errors)}</ul></div>`; out.hidden = false; return; }
    out.innerHTML = `<div class="result-hero"><div class="k">주 ${C.hm(r.weekMin)} · 시급 ${won(h.wage)}</div><div class="v accent">${won(r.month.amount)}<small>한 달 예상(세전${r.over15 ? ", 주휴 포함" : ""})</small></div></div>`
      + `<div class="stats cols-3"><div class="stat"><div class="k">주휴수당(1주)</div><div class="v">${r.over15 ? won(r.holiday.amount) : "없음"}</div></div><div class="stat"><div class="k">연금·건강보험</div><div class="v">${r.elig.pension ? "대상" : "대상 아님"}</div></div><div class="stat"><div class="k">퇴직금(1년 이상)</div><div class="v">${r.elig.severance ? "대상" : "대상 아님"}</div></div></div>`
      + (r.warns.length ? `<div class="tx-warn"><h3>확인할 점</h3><ul>${li(r.warns.map(esc))}</ul></div>` : "")
      + `<div class="actions"><button class="btn btn-primary" type="button" id="wc-print"><iconify-icon icon="solar:printer-linear"></iconify-icon> 인쇄 · PDF로 저장</button></div><p class="help">인쇄 창에서 대상을 'PDF로 저장'으로 고르면 파일로 남습니다. 두 장을 뽑아 서명하고 한 장은 직원에게 주세요.</p>`
      + paper(h, r)
      + `<p class="note">근무기록을 넣으면 주휴·가산·4대보험까지 매달 계산되는 <a href="https://suikster0.gumroad.com/l/horyty" rel="noopener" data-template-link data-placement="result">2027 급여대장 엑셀(9,900원)</a>도 있어요.</p>`;
    if (user) N.bump(out); else out.hidden = false;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-template-link]"); if (t) N.track("template_click", { calculator: "work-contract", item_id: "payroll-template-2027", placement: t.dataset.placement || "result" });
    if (!e.target.closest("#wc-print")) return;
    N.track("contract_print", { calculator: "work-contract" });
    const old = document.title; document.title = "단시간근로자 근로계약서"; document.documentElement.classList.add("wc-printing");
    window.print();
    // 휴대폰은 window.print()가 바로 돌아와 타이머로 풀면 쪽 전체가 인쇄된다. 인쇄 창을 닫고 쪽을 다시 만질 때 푼다.
    const back = () => { document.title = old; document.documentElement.classList.remove("wc-printing"); ["pointerdown", "keydown"].forEach((t) => window.removeEventListener(t, back, true)); };
    ["pointerdown", "keydown"].forEach((t) => window.addEventListener(t, back, true));
  });
  $("wc-same").addEventListener("click", () => { const f = rows.find((r) => r.querySelector("[data-on]").checked); if (!f) return; rows.forEach((r) => { if (r === f || !r.querySelector("[data-on]").checked) return; ["s", "e", "b"].forEach((k) => { r.querySelector(`[data-${k}]`).value = f.querySelector(`[data-${k}]`).value; }); }); render(true); });
  let touched = false;
  ["wc-i1", "wc-i2", "wc-i3", "wc-i4"].forEach((id) => $(id).addEventListener("change", () => { touched = true; }));
  const sync = () => { if (touched) return; const r = C.contract(read()); if (!r.elig) return; $("wc-i1").checked = r.elig.employment; $("wc-i2").checked = true; $("wc-i3").checked = r.elig.pension; $("wc-i4").checked = r.elig.health; };
  const go = (u) => { sync(); render(u); };
  form.addEventListener("submit", (e) => { e.preventDefault(); go(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); });
  form.addEventListener("input", () => go(false)); form.addEventListener("change", () => go(false));
  go(false);
}
