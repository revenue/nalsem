// 사업자 세금: 프리랜서 원천징수 계산기 (2026년 지급분 3.3%, 2027년 지급분 2.2%). 세전 ↔ 실수령액.
// 계산은 docs/assets/freelancer-calc.js, 화면은 docs/assets/freelancer-ui.js. 예시 숫자는 빌드 때 계산한다. 입력값은 주소·통계·저장소에 넣지 않는다.
// 조문은 2026-12-25 국가법령정보센터 원문 대조. 세무사법: 계산과 공식 자료 안내만 하고 상담·신고 대리·절세 표현을 쓰지 않는다.
import { ARROW } from "../layout.mjs";
import { COUPANG_DISCLOSURE, pickCard } from "../affiliate.mjs";
import { PICKS } from "./simple-vat.mjs";
import { withhold, grossFor, EXAMPLE } from "../../docs/assets/freelancer-calc.js";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const a = (href, text) => `<a href="${href}" rel="noopener">${text}</a>`;
const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
const LAW = "https://www.law.go.kr/법령/";
const SRC = {
  act: a("https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829", "소득세법 법률 제22151호(2026-12-22 공포)"),
  art76: a(`${LAW}소득세법/제76조`, "소득세법 제76조"),
  art86: a(`${LAW}소득세법/제86조`, "소득세법 제86조"),
  dec149: a(`${LAW}소득세법시행령/제149조의3`, "시행령 제149조의3"),
  art128: a(`${LAW}소득세법/제128조`, "소득세법 제128조"),
  art164: a(`${LAW}소득세법/제164조의3`, "제164조의3"),
};

const seg = (id, label, opts, help = "") => `<div class="field"><label id="${id}-l">${label}</label><div class="seg" id="${id}" role="group" aria-labelledby="${id}-l">${opts.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>${help ? `<p class="help">${help}</p>` : ""}</div>`;

const FORM = `<form id="frf" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>받는 돈</legend>
    ${seg("fr-mode", "무엇을 알고 있나요?", [["gross", "세전 금액"], ["net", "통장에 받을 금액"]], "통장에 받을 금액을 고르면 계약서에 적을 세전 금액을 거꾸로 계산해요.")}
    <div class="field"><label for="fr-amount">금액</label><div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="원"><input id="fr-amount" type="text" inputmode="numeric" autocomplete="off" value="${EXAMPLE.amount.toLocaleString("ko-KR")}"></div></div><p class="help">한 번에 받는 금액이에요. 250만처럼 적어도 돼요.</p></div>
    ${seg("fr-paid", "돈을 주는 날", [["2027", "2027년부터"], ["2026", "2026년까지"]], "2027년 1월 1일에 세율이 바뀌어요. 일한 날이나 계약한 날이 아니라 돈을 지급하는 날로 정해져요.")}
    ${seg("fr-job", "하는 일", [["normal", "그 밖의 대부분"], ["keep", "3.3%로 남는 일"]], "보험모집, 방문판매, 음료품 배달, 대통령령으로 정하는 의료보건 용역은 2027년에도 3.3%예요.")}
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button></div>
  <p class="note tx-privacy">입력한 금액은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

const m27 = withhold(1000000, 2), m26 = withhold(1000000, 3);
const AMOUNTS = [300000, 500000, 1000000, 2000000, 3000000, 5000000, 10000000];
const TABLE = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>세전 금액</th><th>2026년 지급 (3.3%)</th><th>2027년 지급 (2.2%)</th><th>차이</th></tr></thead><tbody>
  ${AMOUNTS.map((g) => { const o = withhold(g, 3), n = withhold(g, 2); return `<tr><td>${won(g)}</td><td>${won(o.net)}</td><td>${won(n.net)}</td><td>${won(n.net - o.net)}</td></tr>`; }).join("")}
</tbody></table></div>`;
const small = withhold(40000, 2);

const INFO = [
  card("프리랜서 3.3%가 2027년부터 2.2%로 바뀌나요?", UL([
    "네. 소득세가 3%에서 <b>2%</b>로 내려가고, 지방소득세(소득세의 10%)를 더하면 3.3%에서 <b>2.2%</b>가 돼요. 2026년 12월 22일에 공포된 법이에요.",
    `100만 원을 받으면 2026년에는 ${won(m26.net)}, 2027년에는 <b>${won(m27.net)}</b>이 들어와요. ${won(m27.net - m26.net)} 차이예요.`,
    "보험모집, 방문판매, 음료품 배달을 하고 실적에 따라 받는 수당과 대통령령으로 정하는 의료보건 용역은 3.3% 그대로예요.",
  ]), `${SRC.act} 제129조①3호`),
  card("12월에 일하고 1월에 받으면 몇 %인가요?", UL([
    "<b>2.2%</b>예요. 새 세율은 2027년 1월 1일 이후에 돈을 <b>지급하는</b> 경우부터 적용해요. 일한 날이나 계약한 날로 따지지 않아요.",
    "반대로 1월에 할 일의 대금을 2026년 12월에 미리 받으면 3.3%예요.",
  ]), `${SRC.act} 부칙 제16조`),
  card("금액별 실수령액", TABLE),
  card("통장에 받을 금액으로 세전 금액을 구하려면?", UL([
    `받을 금액을 0.978로 나누면 돼요(2026년 지급분은 0.967). 100만 원을 그대로 받으려면 2027년에는 세전 <b>${won(grossFor(1000000, 2))}</b>, 2026년에는 ${won(grossFor(1000000, 3))}이에요.`,
    "세금은 소득세와 지방소득세를 따로 계산하고 10원 미만을 버려서, 나눗셈 결과와 몇 원 다를 수 있어요. 위 계산기는 그것까지 맞춰요.",
  ])),
  card("세금이 줄어드는 건가요?", UL([
    "아니에요. 미리 떼는 돈이 줄어드는 거예요. 1년 치 세금은 다음 해 5월 종합소득세 신고에서 정하고, 미리 뗀 세금을 빼서 정산해요.",
    "그래서 5월에 돌려받는 돈이 줄거나, 더 내는 돈이 생길 수 있어요.",
  ]), SRC.art76),
  card("금액이 적으면 세금을 안 떼나요?", UL([
    "계속 반복해서 일하는 프리랜서라면 적은 금액도 떼요. 소득세가 1,000원 미만이면 떼지 않는 규정이 있지만, 이런 소득은 그 규정에서 빠져 있어요.",
    `예: 4만 원을 받으면 소득세 ${won(small.incomeTax)}과 지방소득세 ${won(small.localTax)}을 떼고 ${won(small.net)}을 받아요.`,
    `하루 단위로 고용된 일용직은 계산법이 달라요. <a href="/daily-worker-tax/">일용직 세금 계산기</a>에서 볼 수 있어요.`,
  ]), `${SRC.art86}, ${SRC.dec149}`),
  card("돈을 주는 쪽이 할 일", UL([
    "2027년 1월 1일 이후 지급분부터 2.2%로 떼요. 계산에 쓰는 엑셀이나 프로그램에 3.3%가 고정돼 있지 않은지 확인하세요.",
    "뗀 소득세는 다음 달 10일까지 내요.",
    "<b>간이지급명세서</b>는 지급한 달의 다음 달 말일까지 내요.",
  ]), `${SRC.art128}, ${SRC.art164}`),
  pickCard({
    title: "영수증·장부 정리에 쓰는 물건",
    intro: "5월 종합소득세 신고 때 쓸 경비 영수증과 수입 기록을 모아 두는 데 쓰는 물건이에요. 이 물건이 없어도 신고할 수 있어요. 책은 판에 따라 개정 전 세법이 실려 있을 수 있으니 출간 연도를 확인하세요.",
    groups: PICKS,
  }),
  card("이 페이지에 대해", UL([
    "<b>참고용 계산이에요. 세무 자문이 아니에요.</b> 날셈은 국세청 사이트가 아니에요.",
    "사업소득으로 받는 돈만 계산해요. 기타소득, 근로소득, 부가가치세, 외국인 직업운동가는 다루지 않아요.",
    "세율과 적용 시점은 2026년 12월 25일에 국가법령정보센터 원문으로 확인했어요.",
  ])),
].join("");

export const freelancerCalc = [
  {
    slug: "freelancer-tax", cat: "biz", title: "프리랜서 3.3% 계산기 (2027년 2.2%)", short: "원천징수 떼고 받는 돈, 세전 금액 역산",
    lede: `프리랜서 대금에서 원천징수 세금을 떼고 통장에 들어오는 돈을 계산해요. 2027년 1월 1일 이후에 지급하는 돈은 대부분 2.2%, 그 전은 3.3%예요. 받을 금액을 넣어 세전 금액을 거꾸로 구할 수도 있어요. 참고용이고 세무 자문이 아니에요. <span class="kp-disc">${COUPANG_DISCLOSURE}</span>`,
    description: `프리랜서 원천징수 계산기. 2027년 1월 1일 지급분부터 3.3%에서 2.2%로 바뀐 세율로 실수령액을 계산하고, 받을 금액에서 세전 금액을 역산합니다. 100만 원이면 ${won(m26.net)}에서 ${won(m27.net)}. 12월에 일하고 1월에 받는 경우, 3.3%로 남는 업종, 금액별 실수령액 표 안내.`,
    keys: ["프리랜서 3.3% 계산기", "프리랜서 2.2%", "프리랜서 원천징수 2027", "3.3% 계산기", "2.2% 원천징수", "프리랜서 실수령액", "3.3% 역산", "사업소득 원천징수", "프리랜서 세금 계산"],
    form: FORM, modules: ["freelancer-ui.js"], related: ["daily-worker-tax", "simple-vat", "work-contract"],
    info: INFO,
  },
];
