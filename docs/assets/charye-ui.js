/* 날셈 2027 설 차례상 비용 계산기 화면 (ES 모듈): #cyf 폼을 읽어 charye-calc.js 로 계산하고 #result 에 그린다.
   인원·선택은 주소·localStorage·통계 이벤트에 넣지 않는다. 결과 갱신은 N.bump 가 계산기 이름만 보낸다.
   쿠팡 묶음 클릭은 공용 calc.js 가 data-aff-pick 으로 affiliate_click(계산기·단축 코드·플랫폼만)을 보낸다(여기서 따로 세지 않음). */
const v = new URL(import.meta.url).search;
const C = await import("./charye-calc.js" + v);
const { reader } = await import("./seol-input.js" + v);

const $ = (id) => document.getElementById(id);
const form = $("cyf"), out = $("result");
const N = window.N;
if (form && out) init();

function init() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const W = C.formatWon;
  const segVal = () => ($("cy-houses").querySelector('[aria-pressed="true"]') || {}).dataset?.v || "1";
  const setSeg = (x) => $("cy-houses").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(x))));
  $("cy-houses").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setSeg(b.dataset.v); schedule(); });

  const read = () => {
    const q = reader(), people = q.count("cy-people", "인원", { min: C.MIN_PEOPLE, max: C.MAX_PEOPLE });
    const groups = [...form.querySelectorAll("input[data-group]")].filter((i) => i.checked).map((i) => i.dataset.group);
    return { people, houses: segVal(), groups, bad: q.html() };
  };
  const fill = (x) => {
    $("cy-people").value = String(x.people);
    setSeg(x.houses);
    form.querySelectorAll("input[data-group]").forEach((i) => { i.checked = x.groups.includes(i.dataset.group); });
  };

  const h3 = (t) => `<h3 class="tx-h">${t}</h3>`;
  function render(r) {
    const cheap = r.cheaper === "market" ? `전통시장이 <b>${W(r.diff)}</b>(${r.pct}%) 덜 들어요.` : r.cheaper === "mart" ? `대형마트가 <b>${W(-r.diff)}</b>(${r.pct}%) 덜 들어요.` : "두 곳 금액이 같아요.";
    const who = `${r.people}인${r.houses > 1 ? ` · 상 ${r.houses}번` : ""}${r.allGroups ? "" : ` · 품목군 ${r.groups.length}개`}`;
    let html = `<div class="result-hero"><div class="k">차례상 장보기 추정 (${esc(who)})</div><div class="v accent">${W(r.market)}<small>전통시장 기준 · 대형마트는 ${W(r.mart)}</small></div></div>`;
    html += `<div class="stats cols-3"><div class="stat"><div class="k">전통시장</div><div class="v">${W(r.market)}</div></div><div class="stat"><div class="k">대형마트</div><div class="v">${W(r.mart)}</div></div><div class="stat"><div class="k">품목군마다 싼 곳</div><div class="v">${W(r.mix)}</div></div></div>`;
    html += `<p>${cheap}</p>` + N.familyButton(C.shareText(r));
    html += h3("품목군별 금액") + `<div class="tbl-wrap"><table class="tbl tx-tbl"><thead><tr><th>품목군</th><th>전통시장</th><th>대형마트</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${esc(x.label)}</td><td>${W(x.market)}</td><td>${W(x.mart)}</td></tr>`).join("")}</tbody></table></div>`;
    const man = C.toManwonCeil(r.market);
    html += h3("설 지출 전체로 보기") + `<p>세뱃돈·부모님 용돈·귀성 교통비까지 합치려면 <a href="/sebaetdon/">2027 설 세뱃돈 계산기</a>의 '차례·선물비' 칸에 <b>${man}만 원</b>(전통시장 기준)을 넣으세요. 연휴에 연차를 붙일 계획이면 <a href="/holiday-leave/">연차 황금연휴 계산기</a>도 같이 보세요.</p>`;
    const warn = [
      "aT 2026년 설 조사(4인 기준)를 인원에 비례해 단순 환산한 추정이에요. 실제 장보기는 상 차림·지역·가게에 따라 달라요.",
      "2027년 설 조사는 아직 발표되지 않았어요. 발표되면 금액을 바꿔요.",
    ];
    if (r.people !== C.SURVEY.basePeople) warn.push("차례상은 인원이 늘어도 품목 수가 그대로인 경우가 많아, 인원이 많을수록 실제보다 크게 나올 수 있어요.");
    html += `<div class="tx-warn" role="note"><h3>확인할 것</h3><ul>${warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    show(html);
  }

  // 입력칸을 떠날 때도 change가 와서 다시 계산한다. 내용이 같으면 그대로 둬야 방금 누른 버튼의 '링크 복사됨'이 지워지지 않는다.
  let shown = "";
  const show = (html) => { if (html !== shown) { shown = html; out.innerHTML = html; } };

  let timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(true), 180); }
  function run(count = true) {
    const x = read(), r = C.charyeCost(x);
    out.hidden = false;
    if (x.bad) { show(x.bad); return; }
    if (r.error) { show(`<p class="note">${esc(r.error)}</p>`); return; }
    render(r);
    if (N && count) N.bump(out);
  }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("cy-example").addEventListener("click", () => { fill(C.EXAMPLE); run(true); });
  fill({ people: C.SURVEY.basePeople, houses: 1, groups: C.GROUPS.map((g) => g.id) });
  run(false);
}
