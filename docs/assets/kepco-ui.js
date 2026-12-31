/* 날셈 고효율 가전 지원금 화면: #kf 폼을 읽어 KEPCO.calc 로 계산하고 #result 에 그린다.
   복지할인 유형과 금액은 주소(쿼리)·localStorage·통계 이벤트에 넣지 않고 어디로도 보내지 않는다.
   통계는 N.bump 가 계산기 이름만 보낸다(calc.js). 쿠팡 링크는 window.KEPCO_LINKS(빌드 때 넣음, 품목 id → 제품 배열)가 있을 때만 보인다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("kf"), out = $("result");
  if (!form || !out || !window.KEPCO) return;
  const K = window.KEPCO, MAX = 4;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // 만 원 칸 → 원. 못 읽은 칸은 이름과 값을 bad 에 모으고, 그때는 계산하지 않는다(다른 금액으로 바꿔 읽지 않는다)
  let bad = [];
  const won = (el, name) => {
    const v = K.parse(el.value), no = Number.isNaN(v);
    el.closest(".field").classList.toggle("is-error", no);
    if (no) bad.push(`${name} '${el.value.trim()}'`);
    return no ? 0 : v;
  };
  const links = () => window.KEPCO_LINKS || {};
  // 품목별 시즌 안내 (미세먼지 계절관리제 7차 2025-12~2026-03 기준, 8차 계획 미발표 2026-11-26)
  const SEASON = { purifier: "정부는 해마다 12월~이듬해 3월을 미세먼지 계절관리제 기간으로 운영합니다." };

  // ── 신청 상태(진행 중·예산 소진·기간 종료)에 따라 페이지 위쪽 상자와 제품표 안내를 바꾼다 ──
  // 정적 HTML 은 진행 중 문구라, 날짜가 지나거나 예산이 0이면 여기서 바꿔 쓴다.
  let shown = null;
  function applyStatus() {
    const now = new Date(), st = K.status(now), closed = K.closedText(st);
    const head = $("kp-notice"), pick = $("kp-pick-state"), outage = $("kp-outage");
    shown = st;
    if (closed) {
      if (outage) outage.hidden = true;
      if (head) { head.hidden = false; head.innerHTML = `<h3>${esc(closed.title)}</h3><ul>${[...closed.lines, closed.calc].map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`; }
      if (pick) pick.innerHTML = `<b>${esc(`${closed.title}. ${closed.buy}`)}</b>`;
    } else if (head && !head.hidden && !$("kp-stale")) {
      const stale = K.staleText(now);
      if (stale) head.querySelector("ul").insertAdjacentHTML("beforeend", `<li id="kp-stale"><b>${esc(stale)}</b></li>`);
    }
    paintHours();
    return closed;
  }
  // 한전 신청 사이트가 닫힌 시간이면 위쪽 상자와 결과의 한전 링크 앞에 알린다. 열리는 시각이 되면 다시 계산하지 않고 안내만 지운다.
  function paintHours() {
    const text = K.hoursText(new Date()), list = document.querySelector("#kp-notice ul");
    if (list && !$("kp-hours")) list.insertAdjacentHTML("afterbegin", `<li id="kp-hours" data-kp-hours hidden></li>`);
    document.querySelectorAll("[data-kp-hours]").forEach((el) => { el.hidden = !text; el.innerHTML = text ? `<b>${esc(text)}</b>` : ""; });
  }

  // ── 제품 행 ──
  const box = $("kp-rows"), tpl = $("kp-tpl"), add = $("kp-add");
  let seq = 0;
  function sync(node) {
    const it = K.item(node.querySelector('[data-k="item"]').value);
    node.querySelector(".kp-since").textContent = it ? `이 품목은 ${it.grade === 1 ? "1등급" : it.grade + "등급까지"}, 적용기준 시행일 ${K.dot(it.since)} 이후` : "";
  }
  function renumber() {
    [...box.children].forEach((n, i) => { n.querySelector(".kp-name").textContent = `제품 ${i + 1}`; n.querySelector("[data-remove]").hidden = box.children.length === 1; });
    add.disabled = box.children.length >= MAX;
  }
  function addRow(vals) {
    if (box.children.length >= MAX) return null;
    const node = tpl.content.firstElementChild.cloneNode(true);
    seq++;
    node.querySelectorAll("[data-k]").forEach((el) => (el.id = `k${seq}-${el.dataset.k}`));
    node.querySelectorAll("label[data-for]").forEach((l) => (l.htmlFor = `k${seq}-${l.dataset.for}`));
    if (vals) Object.entries(vals).forEach(([k, v]) => { const el = node.querySelector(`[data-k="${k}"]`); if (el) el.value = v; });
    box.appendChild(node);
    sync(node);
    renumber();
    return node;
  }
  add.addEventListener("click", () => { const n = addRow(); if (n) n.querySelector('[data-k="item"]').focus(); schedule(); });
  box.addEventListener("click", (e) => { const rm = e.target.closest("[data-remove]"); if (rm && box.children.length > 1) { rm.closest(".kp-row").remove(); renumber(); schedule(); } });
  box.addEventListener("change", (e) => { if (e.target.matches('[data-k="item"]')) sync(e.target.closest(".kp-row")); });

  function read() {
    bad = [];
    const prior = won($("kp-prior"), "이미 받은 지원금");
    const all = [...box.children].map((n, i) => {
      const q = (k) => n.querySelector(`[data-k="${k}"]`);
      return { name: `제품 ${i + 1}`, item: q("item").value, grade: parseInt(q("grade").value, 10), dateOk: q("date").value, price: won(q("price"), `제품 ${i + 1} 구매 가격`) };
    });
    return { typeId: $("kp-type").value, prior, rows: all.filter((r) => r.price > 0), blank: all.filter((r) => !r.price).map((r) => r.name), bad };
  }

  const REASON = {
    grade: (r) => `라벨 등급이 기준(${r.eligible.need === 1 ? "1등급" : r.eligible.need + "등급까지"})보다 낮아 대상이 아닙니다.`,
    date: (r) => `라벨의 적용기준 시행일이 ${K.dot(r.eligible.since)}보다 이전이면 대상이 아닙니다.`,
  };

  function render(h, r, closed) {
    const now = new Date(), days = K.daysLeft(now);
    const hero = closed
      ? `<div class="result-hero"><div class="k">${K.YEAR}년분 지원금</div><div class="v">${esc(closed.short)}<small>${esc(closed.small)}</small></div></div>`
      : r.total > 0
      ? `<div class="result-hero"><div class="k">예산이 남아 있을 때 돌려받을 지원금 (${esc(r.type.label)}, ${r.rate}%)</div><div class="v accent">약 ${K.man(r.total)}<small>${K.wonStr(r.total)}</small></div></div>`
      : `<div class="result-hero"><div class="k">돌려받을 지원금</div><div class="v">0원<small>${r.remainingBefore === 0 ? "남은 한도 없음" : "대상 제품 없음"}</small></div></div>`;
    const stats = closed
      ? `<div class="stats cols-3"><div class="stat"><div class="k">결제 금액</div><div class="v">${K.man(r.price)}</div></div><div class="stat"><div class="k">실제 부담 (지원금 없음)</div><div class="v">${K.man(r.price)}</div></div><div class="stat"><div class="k">${K.YEAR}년 기준이었다면</div><div class="v">${K.man(r.total)}<small>참고용</small></div></div></div>`
      : `<div class="stats cols-3"><div class="stat"><div class="k">결제 금액</div><div class="v">${K.man(r.price)}</div></div><div class="stat"><div class="k">실제 부담</div><div class="v">${K.man(r.net)}</div></div><div class="stat"><div class="k">남는 한도</div><div class="v">${K.man(r.remainingAfter)}<small>/ 30만 원</small></div></div></div>`;
    const L = links();
    const rows = `<div class="kv">${r.rows.map((x) => {
      const why = x.eligible.ok ? (x.capped ? `${r.rate}%면 ${K.man(x.raw)}이지만 남은 한도까지만 받습니다.` : `${K.man(x.price)} × ${r.rate}%`) : (REASON[x.eligible.reason] || (() => ""))(x);
      const ps = (L[x.item] || []).filter((p) => p && p.url);
      const img = (p) => p.img ? `<img class="kp-thumb" src="${esc(p.img)}" alt="" width="48" height="48" decoding="async" referrerpolicy="no-referrer">` : "";
      const season = SEASON[x.item] ? `<small class="kp-buys-h">${esc(SEASON[x.item])}</small>` : "";
      const link = ps.length ? `<span class="kp-buys">${season}<small class="kp-buys-h">${closed ? `${esc(closed.buy)} 쿠팡에서 ${esc(x.label)} 보기` : `쿠팡에서 대상 ${esc(x.label)} 보기`} · 쿠팡 파트너스 링크로, 구매하면 날셈이 수수료를 받습니다</small>${ps.map((p) => `<a class="kp-buy kp-buy-row" href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener" data-aff-pick data-aff-net="coupang">${img(p)}<span>${esc(p.name)} (${esc(p.model)})</span></a>`).join("")}</span>` : "";
      return `<div><span class="k">${esc(x.label)}<small class="kp-why">${closed ? `${K.YEAR}년 기준 참고: ` : ""}${esc(why)}</small>${link}</span><span class="v">${x.eligible.ok ? (closed ? "지원 없음" : K.wonStr(x.support)) : "대상 아님"}</span></div>`;
    }).join("")}</div>`;
    const warn = [];
    const outage = closed ? null : K.outageText(K.OUTAGE);
    if (outage) warn.push(outage.status);
    const notice = closed ? null : K.noticeText(K.NOTICE);
    const kind = K.TYPES.find((t) => t.id === h.typeId);
    if (notice && kind && kind.rate === 15) warn.push(notice.rate15);
    if (h.blank.length) warn.push(`${h.blank.join(", ")}: 구매 가격이 없어 계산에서 뺐습니다. 가격을 넣으면 함께 계산합니다.`);
    if (closed) warn.push(...closed.lines.filter((x) => x !== K.closedNote).slice(0, 2)); // 나머지는 위쪽 상자에 있다
    if (!closed && r.rows.some((x) => x.eligible.ok && x.eligible.check === "date")) warn.push("적용기준 시행일을 아직 모르는 제품이 있습니다. 받은 뒤 라벨에서 등급과 함께 확인하세요. 품목별 기준일은 이 페이지의 '지원 품목과 등급 기준' 표에 있습니다.");
    if (!closed && r.limitHit) warn.push("한도 30만 원을 다 씁니다. 더 사도 지원금은 늘지 않습니다.");
    if (!closed && h.prior === 0) warn.push("예전에 이 사업으로 받은 적이 있다면 그 금액을 넣어야 정확합니다(한도는 해마다 새로 생기지 않습니다).");
    if (!closed) warn.push(`${K.YEAR}년 신청 마감까지 ${days === 0 ? "오늘이 마지막 날입니다(한전 신청 사이트는 18:00까지)" : days + "일 남았습니다"}. 잔여 예산은 ${K.BUDGET.checked} ${K.BUDGET.time} 기준 ${K.eok(K.BUDGET.won)}이었고 예산이 떨어지면 일찍 끝납니다.`);
    const stale = closed ? null : K.staleText(now);
    if (stale) warn.push(stale.replace("위 잔여", "이 잔여"));
    const warnHtml = `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${warn.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    const go = `<p class="note" data-kp-hours hidden></p><p class="note">${closed ? "새 공고가 나왔는지는" : "신청과 실시간 잔여 예산은"}${outage ? " 점검이 끝난 뒤" : ""} <a href="${K.SRC.home}" rel="noopener" target="_blank">한전 고효율 가전 지원사업 홈페이지</a>에서 확인하세요.${closed && shown !== "soldout" && K.closedNote ? " " + esc(K.closedNote) : ""} 날셈은 한전 공식 사이트가 아닙니다.</p>`;
    out.innerHTML = hero + stats + rows + warnHtml + go;
    paintHours();
  }

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 160); }
  function run() {
    const h = read(), closed = applyStatus();
    out.hidden = false;
    if (h.bad.length) { out.innerHTML = `<p class="note">금액을 정확히 읽지 못한 칸이 있어 계산하지 않았습니다: <b>${esc(h.bad.join(", "))}</b>. 만 원 단위 숫자(150)나 '150만 원'처럼 넣어 주세요. 원 단위로 넣었다면 뒤에 '원'을 붙이면 됩니다(1,500,000원).</p>`; return; }
    if (!h.typeId) { out.innerHTML = `<p class="note">복지할인 유형을 고르고 제품 가격을 넣으면 ${closed ? `${K.YEAR}년 기준 참고 금액을 보여 줍니다. ${esc(closed.title)}.` : "바로 계산합니다."}</p>`; return; }
    if (!h.rows.length) { out.innerHTML = closed ? `<p class="note">${esc(closed.title)}. 제품 가격을 넣으면 ${K.YEAR}년 기준 참고 금액을 보여 줍니다.</p>` : `<p class="note">살 제품의 가격을 넣으면 바로 계산합니다. 지금 남은 한도는 <b>${K.man(Math.max(0, K.LIMIT - h.prior))}</b>입니다.</p>`; return; }
    const r = K.calc(h);
    if (r.error) { out.innerHTML = `<p class="note">복지할인 유형을 다시 골라 주세요.</p>`; return; }
    render(h, r, closed);
    N.bump(out);
  }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(); out.scrollIntoView({ behavior: "smooth", block: "start" }); });

  // 예시: 설명 카드의 예시와 같은 숫자 (수급자, 이미 10만 원, 1등급 냉장고 150만 원)
  $("kp-example").addEventListener("click", () => {
    form.reset();
    box.innerHTML = "";
    $("kp-type").value = "basic";
    $("kp-prior").value = "10";
    addRow({ item: "fridge", grade: "1", date: "yes", price: "150" });
    run();
  });
  addRow();
  applyStatus();
  // 자정을 넘겨 열어 둔 탭도 돌아왔을 때 맞춘다. 상태가 바뀐 때만 다시 그린다(계산 통계를 헛되이 늘리지 않게).
  function tick() { if (document.hidden) return; if (K.status(new Date()) === shown) paintHours(); else if (out.hidden) applyStatus(); else run(); }
  document.addEventListener("visibilitychange", tick);
  setInterval(tick, 60000); // 열어 둔 화면도 09:00·18:00에 맞춘다
})();
