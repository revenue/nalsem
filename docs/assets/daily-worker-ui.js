/* 날셈 2027 일용직 세금 계산기 화면 (ES 모듈): #dwf 폼을 읽어 daily-worker-calc.js 로 계산하고 #result 에 그린다.
   금액·일수는 주소·브라우저 저장소·통계 이벤트에 넣지 않고 어디로도 보내지 않는다.
   통계: 결과 갱신은 N.bump 가 계산기 이름만 보낸다. 급여대장 안내 링크는 "template_click", 제휴 묶음은 "affiliate_click"(입력값 없음). */
const v = new URL(import.meta.url).search; // 캐시 문자열(?v=)을 계산 모듈 쪽에도 붙인다
const C = await import("./daily-worker-calc.js" + v);
const TEMPLATE_URL = "https://suikster0.gumroad.com/l/horyty";

const $ = (id) => document.getElementById(id);
const form = $("dwf"), out = $("result");
const N = window.N;
if (form && out) init();

function init() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
  const num = (id) => { const s = String($(id).value).replace(/[^0-9.]/g, ""); return s === "" ? 0 : Number(s); }; // 소수점을 지우면 2.5일이 25일이 된다
  const segVal = (id) => ($(id).querySelector('[aria-pressed="true"]') || {}).dataset?.v;
  const setSeg = (id, val) => $(id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
  form.querySelectorAll(".seg").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setSeg(g.id, b.dataset.v); schedule(); }));
  $("dw-wage").addEventListener("input", (e) => {
    const el = e.target, digits = el.value.replace(/[^0-9]/g, "");
    const s = digits === "" ? "" : Number(digits).toLocaleString("ko-KR");
    if (s !== el.value) el.value = s;
  });

  const read = () => ({ dailyWage: num("dw-wage"), days: num("dw-days"), payMode: segVal("dw-mode"), emp: segVal("dw-emp"), insured: segVal("dw-ins") !== "no" });
  const kv = (rows) => `<div class="kv">${rows.map(([k, val]) => `<div><span class="k">${k}</span><span class="v">${val}</span></div>`).join("")}</div>`;
  const h3 = (t) => `<h3 class="tx-h">${t}</h3>`;
  const pct = (x) => `${(x * 100).toFixed(1)}%`;

  function render(h, r) {
    const lump = h.payMode === "lump";
    const hero = `<div class="result-hero"><div class="k">${h.days}일 실수령액</div><div class="v accent">${won(r.net)} <small>세전 ${won(r.gross)}에서 ${won(r.deductions)} 공제 · 하루 평균 ${won(r.netPerDay)}</small></div></div>`;
    const rows = [
      [`세전 합계 <small>${won(h.dailyWage)} × ${h.days}일</small>`, won(r.gross)],
      [`소득세 <small>${r.taxFree ? (r.underDeduction ? "일당 15만 원 이하" : "1,000원 미만이라 0원") : "15만 원 넘는 금액의 2.7%"}</small>`, `−${won(r.incomeTax)}`],
      ["지방소득세 <small>소득세의 10%</small>", `−${won(r.localTax)}`],
      [`고용보험 <small>${r.insured ? pct(r.rate) : "공제 안 함"}</small>`, `−${won(r.employment)}`],
      ["실수령액", `<b>${won(r.net)}</b>`],
    ];
    const warn = [];
    if (r.taxFree && !r.underDeduction) warn.push(`${lump ? "모아서 받는 금액의" : "하루치"} 소득세가 1,000원 미만이라 떼지 않아요(소액 부징수).`);
    if (!lump && h.days > 1) warn.push("일한 날마다 돈을 받는 것으로 보고 하루치 세금에 일수를 곱했어요. 모아서 한 번에 받으면 1,000원 미만 면제를 합계에 한 번만 따져요.");
    if (r.manyDays) warn.push("한 사업장에서 1개월 이상 계속 일하면서 한 달에 8일 이상 일하면 국민연금 사업장 가입 대상이에요. 건강보험도 대상이 될 수 있어요. 그 보험료는 이 계산에 없어요.");
    warn.push("같은 고용주에게 3개월 이상(건설 현장은 1년 이상) 계속 일하면 일용직이 아니라 일반 근로자로 세금을 떼요.");
    const warnHtml = `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    const funnel = `<p class="ap-funnel">직원별 근무기록으로 주휴수당·가산수당·4대보험까지 한 번에 계산하려면 → <a href="${TEMPLATE_URL}" rel="noopener" data-template-link data-placement="result">2027 급여대장 엑셀(9,900원)</a></p>`;
    out.innerHTML = hero + h3("계산 내역") + kv(rows) + warnHtml + funnel + `<p class="note">참고용 계산이에요. 세무·노무 자문이 아니에요.</p>`;
  }

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(true), 180); }
  function run(count = true) {
    const h = read();
    out.hidden = false;
    const r = C.dailyWorker(h);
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
    if (N) N.track("template_click", { calculator: "daily-worker-tax", item_id: "payroll-template-2027", placement: link.dataset.placement || "result" });
  });
  // 제휴 묶음(쿠팡·예스24) 클릭. 상품 id와 플랫폼만 보낸다.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a && N) N.track("affiliate_click", { calculator: "daily-worker-tax", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  run(false); // 첫 화면 예시 결과 (통계는 보내지 않음)
}
