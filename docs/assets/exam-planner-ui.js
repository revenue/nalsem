/* 날셈 자격증 역산 계획표 화면. 시험·시간은 개인정보가 아니라 주소에 남겨 공유할 수 있다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, EP = window.EP, form = $("ep"), out = $("result");
  if (!form || !EP) return;
  const f = (t) => `${N.M(t)}/${N.D(t)}(${N.WEEK[N.W(t)]})`, p = (s) => N.parseISO(s);
  const h1 = (x) => `${Math.round(x * 10) / 10}`;
  const num = (id, d) => { const s = String($(id).value).replace(/[^0-9.]/g, ""); const x = parseFloat(s); return isFinite(x) ? x : d; };
  const exam = () => EP.EXAMS.find((e) => e.id === $("ep-exam").value);
  let last = null;
  function onExam(set) {
    const e = exam(), d = $("ep-date"), info = $("ep-info");
    if (!e) { d.min = d.max = ""; info.textContent = "시험일을 직접 넣으세요."; return; }
    d.min = e.t1; d.max = e.t2;
    // 시험 기간이 이미 시작됐으면 내일(기간 안에서)을 고른다. 첫날로 두면 시작일(오늘)보다 앞서 계획이 안 나온다
    const next = N.iso(N.addDays(N.today(), 1));
    if (set || d.value < e.t1 || d.value > e.t2) d.value = next > e.t1 && next <= e.t2 ? next : e.t1;
    const today = N.today(), a1 = p(e.a1), a2 = p(e.a2);
    const st = today < a1 ? `접수 시작까지 D-${N.diffDays(today, a1)}` : today <= a2 ? "지금 접수 기간입니다" : "접수가 끝났습니다";
    info.textContent = `원서접수 ${f(a1)}~${f(a2)}${e.id === "f2w" ? " (3/18 제외)" : ""} · ${st} · 시험 ${e.t1 === e.t2 ? f(p(e.t1)) : `${f(p(e.t1))}~${f(p(e.t2))} 가운데 하루`}${e.r ? ` · 발표 ${f(p(e.r))}` : ""}`;
  }
  function render(user) {
    const start = p($("ep-start").value), ex = p($("ep-date").value), total = num("ep-total", 0);
    const err = (m) => { out.innerHTML = `<p class="tx-warn">${m}</p>`; out.hidden = false; last = null; };
    if (!start || !ex) return err("시작일과 시험일을 넣어 주세요");
    if (!(total > 0)) return err("필요한 공부 시간을 넣어 주세요");
    const wd = Math.min(24, num("ep-wd", 0)), we = Math.min(24, num("ep-we", 0));
    const off = [...form.querySelectorAll("[data-off]:checked")].map((c) => +c.dataset.off);
    const r = EP.plan({ start, exam: ex, total, wd, we, off, review: Math.round(num("ep-review", 0)) });
    if (r.error) return err(r.error);
    const e = exam(), title = e ? `${e.group} ${e.name}` : ($("ep-name").value.trim() || "시험");
    const dd = N.diffDays(N.today(), ex);
    out.innerHTML = `<div class="result-hero"><div class="k">${N.esc(title)} · ${dd > 0 ? `D-${dd}` : dd === 0 ? "오늘" : "지난 시험"}</div><div class="v accent">${r.enough ? `${Math.round(r.ratio * 100)}<small>%만 쓰면 됩니다</small>` : `${h1(r.short)}<small>시간 모자랍니다</small>`}</div></div>`
      + `<div class="stats cols-3"><div class="stat"><div class="k">진도 나갈 날</div><div class="v">${r.studyDays}<small>일</small></div></div><div class="stat"><div class="k">낼 수 있는 시간</div><div class="v">${h1(r.cap)}<small>시간</small></div></div><div class="stat"><div class="k">하루 필요량</div><div class="v">${isFinite(r.needPerDay) ? h1(r.needPerDay) : "-"}<small>시간</small></div></div></div>`
      + (r.enough ? `<p class="note">마지막 ${r.review}일은 복습으로 비워 두었습니다(${h1(r.revCap)}시간).</p>` : `<div class="tx-warn"><h3>이렇게 바꿔 보세요</h3><ul><li>진도 나갈 날마다 ${isFinite(r.needPerDay) ? h1(r.needPerDay) : "-"}시간이면 맞습니다.</li><li>복습 일수를 줄이거나 쉬는 요일을 하루 줄여 보세요.</li>${e ? "<li>다음 회차 시험을 골라 비교해 보세요.</li>" : ""}</ul></div>`)
      + `<h3 class="lp-h">주별 목표</h3><div class="tbl-wrap"><table class="tbl dt-tbl"><thead><tr><th>주</th><th>공부</th><th>여기까지</th></tr></thead><tbody>${r.weeks.map((w) => `<tr><td>${f(w.mon)} 주</td><td>${w.hours ? `진도 ${h1(w.hours)}시간` : ""}${w.hours && w.review ? ", " : ""}${w.review ? `복습 ${h1(w.review)}시간` : ""}${!w.hours && !w.review ? "쉼" : ""}</td><td>${w.hours ? `${Math.min(100, Math.round(w.end / total * 100))}%` : ""}</td></tr>`).join("")}</tbody></table></div>`
      + `<div class="actions"><button class="btn btn-primary btn-sm" type="button" id="ep-ics"><iconify-icon icon="solar:calendar-add-linear"></iconify-icon> 달력 파일(.ics) 받기</button><button class="btn btn-ghost btn-sm" type="button" data-share="${N.esc(title)} 공부 계획"><iconify-icon icon="solar:share-linear"></iconify-icon> 공유</button></div>`;
    last = { r, e, ex, title, total };
    N.setQS({ e: $("ep-exam").value || null, d: $("ep-date").value, t: total, wd, we, rv: r.review, off: off.join("") || null });
    if (user) N.bump(out); else out.hidden = false;
  }
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("#ep-ics") || !last) return;
    const { r, e, ex, title, total } = last, evs = [];
    if (e) evs.push({ date: p(e.a1), end: p(e.a2), title: `${title} 원서접수`, note: "접수 전 큐넷·국사편찬위원회 공고를 확인하세요" });
    r.weeks.filter((w) => w.hours || w.review).forEach((w) => evs.push({ date: w.mon < r.days[0].date ? r.days[0].date : w.mon, title: w.hours ? `[공부] ${h1(w.hours)}시간, ${Math.min(100, Math.round(w.end / total * 100))}%까지` : `[복습] ${h1(w.review)}시간`, note: title }));
    evs.push({ date: ex, title: `${title} 시험일` });
    if (e && e.r) evs.push({ date: p(e.r), title: `${title} 합격 발표` });
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const url = URL.createObjectURL(new Blob([EP.ics(evs, stamp)], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "nalsem-exam-plan.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    N.track("ics_download", { calculator: "exam-planner" });
  });
  $("ep-start").value = N.iso(N.today());
  const q = N.qs, setIf = (k, id, re) => { const v = q(k); if (v != null && re.test(v)) $(id).value = v; };
  if (q("e") === null && q("d") === null) { const e = EP.defaultExam(N.iso(N.today())); $("ep-exam").value = e ? e.id : ""; }
  else if (q("e") === null) $("ep-exam").value = ""; else if (EP.EXAMS.some((x) => x.id === q("e"))) $("ep-exam").value = q("e");
  setIf("d", "ep-date", /^\d{4}-\d{2}-\d{2}$/); setIf("t", "ep-total", /^\d{1,4}(\.\d)?$/); setIf("wd", "ep-wd", /^\d{1,2}(\.\d)?$/); setIf("we", "ep-we", /^\d{1,2}(\.\d)?$/); setIf("rv", "ep-review", /^\d{1,2}$/);
  if (/^[0-6]+$/.test(q("off") || "")) form.querySelectorAll("[data-off]").forEach((c) => { c.checked = q("off").includes(c.dataset.off); });
  onExam(!q("d"));
  const toggle = () => { $("ep-name-box").hidden = !!exam(); };
  toggle();
  $("ep-exam").addEventListener("change", () => { onExam(true); toggle(); render(true); });
  form.addEventListener("submit", (e) => { e.preventDefault(); render(true); });
  form.addEventListener("input", (e) => { if (e.target.id !== "ep-exam") render(false); });
  render(false);
})();
