/* 날셈 2027 설 선물 예산 계산기 화면 (ES 모듈): #sgf 폼을 읽어 seolgift-calc.js 로 계산하고 #result 에 그린다.
   인원·금액은 주소·localStorage·통계 이벤트에 넣지 않는다. 결과 갱신은 N.bump 가 계산기 이름만 보낸다.
   쿠팡 묶음 클릭은 공용 calc.js 가 data-aff-pick 으로 affiliate_click 을 보낸다(여기서 따로 세지 않음). */
const v = new URL(import.meta.url).search;
const C = await import("./seolgift-calc.js" + v);
const { reader } = await import("./seol-input.js" + v);

const $ = (id) => document.getElementById(id);
const form = $("sgf"), out = $("result");
const N = window.N;
if (form && out) init();

function init() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const M = C.formatManwon;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  const read = () => {
    const rows = {}, gov = {}, kind = {}, q = reader(), blank = [];
    for (const r of C.ROLES) {
      const count = q.count(`sg-${r.id}-n`, `${r.label} 인원`, { max: C.MAX_COUNT, unit: r.unit }), amount = q.manwon(`sg-${r.id}-a`, `${r.label} 1인 금액`, C.MAX_AMOUNT);
      if (count === null && amount) blank.push(`${r.label}: 인원이 비어 있어 합계에서 뺐어요.`);
      if (count && amount === null) blank.push(`${r.label}: 1인 금액이 비어 있어 0원으로 계산했어요.`);
      rows[r.id] = { count: count || 0, amount: amount || 0 };
      if (r.gov) { gov[r.id] = $(`sg-${r.id}-gov`).checked; kind[r.id] = $(`sg-${r.id}-kind`).value; }
    }
    return { rows, gov, kind, date: $("sg-date").value || today(), blank, bad: q.html() };
  };
  const fill = (x) => {
    for (const r of C.ROLES) {
      const row = x.rows[r.id] || { count: 0, amount: 0 };
      $(`sg-${r.id}-n`).value = row.count ? String(row.count) : "";
      $(`sg-${r.id}-a`).value = row.amount ? String(row.amount) : "";
      if (r.gov) { $(`sg-${r.id}-gov`).checked = Boolean(x.gov[r.id]); $(`sg-${r.id}-kind`).value = x.kind[r.id] || "agri"; }
    }
    $("sg-date").value = x.date || "";
  };

  const h3 = (t) => `<h3 class="tx-h">${t}</h3>`;
  function render(r, x) {
    let html = `<div class="result-hero"><div class="k">설 선물·용돈 합계 (${r.people}명)</div><div class="v accent">${M(r.total)}</div></div>` + N.familyButton(C.shareText(r));
    html += h3("받는 사람별") + `<div class="tbl-wrap"><table class="tbl tx-tbl"><thead><tr><th>받는 사람</th><th>인원</th><th>1인 금액</th><th>소계</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${esc(x.label)}</td><td>${x.count}${esc(x.unit)}</td><td>${M(x.amount)}</td><td>${M(x.subtotal)}</td></tr>`).join("")}</tbody></table></div>`;
    const gov = r.rows.filter((x) => x.gov);
    if (gov.length) {
      html += h3("공무원·교사·언론인 등에게 주는 선물") + `<ul class="tx-ul">${gov.map((x) => `<li>${esc(x.label)}: ${x.gov.kind === "agri" ? "농수산물·가공품" : "그 밖의 물건"} 상한 <b>${M(x.gov.limit)}</b>${x.gov.over ? ` → <b>1인 ${M(x.amount)}은 상한을 넘어요.</b>` : " 안이에요."}</li>`).join("")}</ul>`;
      html += `<p class="note">농수산물 30만 원 상한은 ${+C.PERIOD.from.slice(5, 7)}월 ${+C.PERIOD.from.slice(8)}일~${+C.PERIOD.to.slice(5, 7)}월 ${+C.PERIOD.to.slice(8)}일(2027 설 기간)에만 적용돼요. 현금과 백화점상품권 같은 금액상품권은 선물로 줄 수 없어요.</p>`;
    }
    html += h3("설 지출 전체로 보기") + `<p>세뱃돈·귀성 교통비·차례상까지 합치려면 <a href="/sebaetdon/">2027 설 세뱃돈 계산기</a>의 '차례·선물비' 칸에 이 합계를 넣고(부모님 용돈·조카 세뱃돈을 여기서 이미 더했다면 그쪽 인원에서는 빼야 두 번 더해지지 않아요), 장보기 비용은 <a href="/charye-cost/">2027 설 차례상 비용 계산기</a>로 따로 보세요.</p>`;
    html += `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${x.blank.map((w) => `<li>${esc(w)}</li>`).join("")}<li>입력한 금액을 더한 값이에요. 받는 사람별 '적정 금액'은 정해진 답이 없어요.</li><li>법 위반 여부는 직무 관련성 등 사정에 따라 달라요. 애매하면 받는 분 소속 기관에 확인하세요.</li></ul></div>`;
    show(html);
  }

  // 입력칸을 떠날 때도 change가 와서 다시 계산한다. 내용이 같으면 그대로 둬야 방금 누른 버튼의 '링크 복사됨'이 지워지지 않는다.
  let shown = "";
  const show = (html) => { if (html !== shown) { shown = html; out.innerHTML = html; } };

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(true), 180); }
  function run(count = true) {
    const x = read(), r = C.giftBudget(x);
    out.hidden = false;
    if (x.bad) { show(x.bad); return; }
    if (r.error) { show(`<p class="note">${esc(r.error)}</p>`); return; }
    render(r, x);
    if (N && count) N.bump(out);
  }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("sg-example").addEventListener("click", () => { fill(C.EXAMPLE); run(true); });
}
