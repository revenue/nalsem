/* 날셈 2027 연장·야간·휴일수당 계산기 화면 (ES 모듈): #otf 폼을 읽어 overtime-pay-calc.js 로 계산하고 #result 에 그린다.
   금액·시간은 주소·브라우저 저장소·통계 이벤트에 넣지 않고 어디로도 보내지 않는다.
   통계: 결과 갱신은 N.bump 가 계산기 이름만 보낸다. 급여대장 안내 링크는 "template_click", 제휴 묶음은 "affiliate_click"(입력값 없음). */
const v = new URL(import.meta.url).search; // 캐시 문자열(?v=)을 계산 모듈 쪽에도 붙인다
const C = await import("./overtime-pay-calc.js" + v);
const TEMPLATE_URL = "https://suikster0.gumroad.com/l/horyty";

const $ = (id) => document.getElementById(id);
const form = $("otf"), out = $("result");
const N = window.N;
if (form && out) init();

function init() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
  const num = (id) => { const s = String($(id).value).replace(/[^0-9.]/g, ""); if (s === "") return 0; const x = parseFloat(s); return isFinite(x) ? x : 0; };
  const segVal = (id) => ($(id).querySelector('[aria-pressed="true"]') || {}).dataset?.v;
  const setSeg = (id, val) => $(id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
  const syncType = () => { const m = segVal("ot-type") === "monthly"; $("ot-wage-f").hidden = m; $("ot-monthly-f").hidden = !m; $("ot-weekly-f").hidden = !m; };
  form.querySelectorAll(".seg").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setSeg(g.id, b.dataset.v); syncType(); schedule(); }));
  for (const id of ["ot-wage", "ot-monthly"]) {
    $(id).addEventListener("input", (e) => {
      const el = e.target, digits = el.value.replace(/[^0-9]/g, "");
      const s = digits === "" ? "" : Number(digits).toLocaleString("ko-KR");
      if (s !== el.value) el.value = s;
    });
  }

  const read = () => ({
    payType: segVal("ot-type"), wage: num("ot-wage"), monthly: num("ot-monthly"), weeklyHours: num("ot-weekly"),
    overtimeHours: num("ot-over"), nightHours: num("ot-night"), holidayHours: num("ot-hol"), holidayOver8Hours: num("ot-hol8"),
    scale: segVal("ot-scale"),
  });
  const kv = (rows) => `<div class="kv">${rows.map(([k, val]) => `<div><span class="k">${k}</span><span class="v">${val}</span></div>`).join("")}</div>`;
  const h3 = (t) => `<h3 class="tx-h">${t}</h3>`;
  const hh = (n) => `${Number(n).toLocaleString("ko-KR")}시간`;
  const mult = (i) => (i.base ? (i.total / i.base) : null);

  function render(h, r) {
    const warn = [];
    const hero = `<div class="result-hero"><div class="k">이번 달 연장·야간·휴일수당</div><div class="v accent">${won(r.total)} <small>${r.five ? `일한 시간분 ${won(r.base)} + 가산 ${won(r.premium)}` : "5인 미만이라 가산 없이 일한 시간분만"}</small></div></div>`;
    const rows = [["통상시급", `${won(r.wage)}${r.paidHours ? ` <small>(월 ${hh(r.paidHours)} 기준)</small>` : ""}`]];
    for (const i of r.items) {
      const rate = i.key === "night" ? (r.five ? "× 0.5" : "가산 없음") : `× ${r.five ? mult(i).toFixed(1) : "1.0"}`;
      rows.push([`${esc(i.label)} <small>${hh(i.hours)} ${rate}</small>`, won(i.total)]);
    }
    rows.push(["합계", `<b>${won(r.total)}</b>`]);
    if (!r.five) warn.push("상시 근로자 5인 미만 사업장은 연장·야간·휴일 가산(50%)이 적용되지 않아요. 일한 시간만큼의 시급은 받아야 해요.");
    else if (h.nightHours > 0) warn.push("야간근로 가산은 밤 10시~아침 6시에 일한 시간의 50%예요. 그 시간의 기본 임금은 월급이나 연장·휴일수당에 이미 들어 있다고 보고 가산분만 더했어요.");
    if (r.belowMin) warn.push(`통상시급이 2027년 최저임금 ${won(C.MIN_2027)}보다 낮아요. 월급이라면 고정 수당이 빠지지 않았는지 확인해 보세요.`);
    if (r.overLimit) warn.push("연장근로는 1주 12시간까지만 할 수 있어요(한 달 약 52시간). 넣은 시간이 한도를 넘어요.");
    if (h.payType === "monthly") warn.push("월 통상임금에는 기본급과 정기적으로 받는 고정 수당·정기상여금을 넣고, 연장·야간·휴일수당과 실비는 빼요.");
    warn.push("포괄임금제나 고정 연장수당(고정 OT)이 있으면 약정한 시간을 넘긴 만큼만 더 받아요.");
    const warnHtml = `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    const funnel = `<p class="ap-funnel">직원별 연장·야간·휴일수당을 근무기록에서 자동으로 계산하려면 → <a href="${TEMPLATE_URL}" rel="noopener" data-template-link data-placement="result">2027 급여대장 엑셀(9,900원)</a></p>`;
    out.innerHTML = hero + h3("계산 내역") + kv(rows) + warnHtml + funnel + `<p class="note">참고용 계산이에요. 노무 자문이 아니에요.</p>`;
  }

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(true), 180); }
  function run(count = true) {
    const h = read();
    out.hidden = false;
    const r = C.overtimePay(h);
    if (r.error) { out.innerHTML = `<p class="note">${esc(r.error)}</p>`; return; }
    render(h, r);
    if (N && count) N.bump(out);
  }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); });

  // 급여대장 안내 링크 클릭 (판매 링크 클릭 가설 H1 측정). 입력값은 넣지 않는다.
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-template-link]");
    if (!link) return;
    if (N) N.track("template_click", { calculator: "overtime-pay", item_id: "payroll-template-2027", placement: link.dataset.placement || "result" });
  });
  // 제휴 묶음(쿠팡·예스24) 클릭. 상품 id와 플랫폼만 보낸다.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a && N) N.track("affiliate_click", { calculator: "overtime-pay", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  syncType();
  run(false); // 첫 화면 예시 결과 (통계는 보내지 않음)
}
