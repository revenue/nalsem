/* 날셈 프리랜서 원천징수 계산기 화면 (ES 모듈): #frf 폼을 읽어 freelancer-calc.js 로 계산하고 #result 에 그린다.
   금액은 주소·브라우저 저장소·통계 이벤트에 넣지 않고 어디로도 보내지 않는다. 통계는 N.bump 가 계산기 이름만 보낸다. */
const v = new URL(import.meta.url).search; // 캐시 문자열(?v=)을 계산 모듈 쪽에도 붙인다
const C = await import("./freelancer-calc.js" + v);
const { reader, commaInput } = await import("./pay-parse.js" + v);

const $ = (id) => document.getElementById(id);
const form = $("frf"), out = $("result");
const N = window.N;
if (form && out) init();

function init() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
  const input = reader();
  const segVal = (id) => ($(id).querySelector('[aria-pressed="true"]') || {}).dataset?.v;
  const setSeg = (id, val) => $(id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
  form.querySelectorAll(".seg").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setSeg(g.id, b.dataset.v); schedule(); }));
  commaInput("fr-amount");

  const read = () => ({ mode: segVal("fr-mode"), amount: input.num("fr-amount", "won"), paid: segVal("fr-paid"), job: segVal("fr-job") });
  const kv = (rows) => `<div class="kv">${rows.map(([k, val]) => `<div><span class="k">${k}</span><span class="v">${val}</span></div>`).join("")}</div>`;

  function render(h, r) {
    const total = (r.pct * 1.1).toFixed(1);
    const back = h.mode === "net";
    const hero = `<div class="result-hero"><div class="k">${back ? "세전으로 받아야 할 금액" : "실수령액"} (${total}%)</div><div class="v accent">${won(back ? r.gross : r.net)} <small>${back ? `세금 ${won(r.tax)}을 떼면 ${won(r.net)}` : `세전 ${won(r.gross)}에서 ${won(r.tax)}을 뗌`}</small></div></div>`;
    const rows = [
      ["세전 금액", won(r.gross)],
      [`소득세 <small>${r.pct}%</small>`, `−${won(r.incomeTax)}`],
      ["지방소득세 <small>소득세의 10%</small>", `−${won(r.localTax)}`],
      ["실수령액", `<b>${won(r.net)}</b>`],
    ];
    const notes = [];
    if (!r.canChange) notes.push("고른 업종은 2027년에도 3.3% 그대로예요.");
    else if (r.pct === 2 && N && N.Y(N.today()) >= 2027) notes.push(`2026년에 지급했다면 3.3%라 ${won(r.other.net)}이에요. 2.2%로 바뀌어 ${won(r.gap)}을 더 받아요.`);
    else if (r.pct === 2) notes.push(`2026년 12월 31일까지 지급하면 3.3%라 ${won(r.other.net)}을 받아요. 2027년에 지급하면 ${won(r.gap)}을 더 받아요.`);
    else notes.push(`같은 금액을 2027년 1월 1일 이후에 지급하면 2.2%라 ${won(r.other.net)}을 받아요. ${won(r.gap)} 차이예요.`);
    if (!r.exact) notes.push("세금의 10원 미만을 버려서 딱 맞는 세전 금액이 없어요. 조금 더 받게 되는 가장 가까운 금액이에요.");
    notes.push("세금이 줄거나 느는 게 아니라 미리 떼는 돈이 달라지는 거예요. 5월 종합소득세 신고에서 정산해요.");
    out.innerHTML = hero + `<h3 class="tx-h">계산 내역</h3>` + kv(rows)
      + `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${notes.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`
      + `<p class="note">참고용 계산이에요. 세무 자문이 아니에요.</p>`;
  }

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(true), 180); }
  function run(count = true) {
    const h = read(), unread = input.error();
    out.hidden = false;
    if (unread) { out.innerHTML = `<p class="note">${esc(unread)}</p>`; return; }
    const r = C.freelancer(h);
    if (r.error) { out.innerHTML = `<p class="note">${esc(r.error)}</p>`; return; }
    render(h, r);
    if (N && count) N.bump(out);
  }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); });
  run(false); // 첫 화면 예시 결과 (통계는 보내지 않음)
}
