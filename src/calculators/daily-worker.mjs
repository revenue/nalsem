// 급여·인건비: 2027 일용직 세금 계산기 (일당·일한 날 수 → 소득세·지방소득세·고용보험·실수령액).
// 계산은 docs/assets/daily-worker-calc.js (급여 엔진의 일용근로 원천징수 식 사용). 화면은 docs/assets/daily-worker-ui.js.
// 예시 숫자는 빌드 때 계산한다. 입력값은 주소·통계·저장소에 넣지 않는다.
import { ARROW } from "../layout.mjs";
import { dailyWorker, zeroTaxLimit, EXAMPLE, DEDUCTION, SMALL } from "../../docs/assets/daily-worker-calc.js";
import { TEMPLATE } from "./alba.mjs";
import { gearCard } from "./pay-gear.mjs";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const a = (href, text) => `<a href="${href}" rel="noopener">${text}</a>`;
const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
const law = (art, text) => a(`https://www.law.go.kr/법령/소득세법/${art}`, text);
const SRC = {
  art47: law("제47조", "소득세법 제47조(근로소득공제)"),
  art59: law("제59조", "제59조(근로소득세액공제)"),
  art129: law("제129조", "제129조(원천징수세율)"),
  art86: law("제86조", "제86조(소액 부징수)"),
  art164: law("제164조", "제164조(지급명세서의 제출)"),
  pension2: a("https://www.law.go.kr/법령/국민연금법시행령/제2조", "국민연금법 시행령 제2조"),
  health6: a("https://www.law.go.kr/법령/국민건강보험법/제6조", "국민건강보험법 제6조"),
  emp10: a("https://www.law.go.kr/법령/고용보험법/제10조", "고용보험법 제10조(2027-01-01 시행분 포함)"),
  emp7: a("https://www.law.go.kr/법령/고용보험법시행령/제7조", "고용보험법 시행령 제7조"),
  dec20: a("https://www.law.go.kr/법령/소득세법시행령/제20조", "소득세법 시행령 제20조(일용근로자의 범위)"),
};

const unitInput = (id, unit, { value = "", mode = "numeric" } = {}) => `<div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="${unit}"><input id="${id}" type="text" inputmode="${mode}" autocomplete="off"${value !== "" ? ` value="${value}"` : ""}></div></div>`;
const field = (id, label, input, help = "") => `<div class="field"><label for="${id}">${label}</label>${input}${help ? `<p class="help">${help}</p>` : ""}</div>`;
const seg = (id, label, opts, help = "") => `<div class="field"><label id="${id}-l">${label}</label><div class="seg" id="${id}" role="group" aria-labelledby="${id}-l">${opts.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>${help ? `<p class="help">${help}</p>` : ""}</div>`;

const LIMIT = zeroTaxLimit();
const FORM = `<form id="dwf" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>일당과 일한 날</legend>
    ${field("dw-wage", "일당 (세전)", unitInput("dw-wage", "원", { value: EXAMPLE.dailyWage.toLocaleString("ko-KR") }), `하루 ${won(DEDUCTION)}까지는 소득세가 없어요. 식대처럼 비과세인 금액은 빼고 넣어요.`)}
    ${field("dw-days", "일한 날 수", unitInput("dw-days", "일", { value: EXAMPLE.days }), "한 사업장에서 이번 달에 일한 날 수예요.")}
    ${seg("dw-mode", "돈 받는 방식", [["daily", "일한 날마다"], ["lump", "모아서 한 번에"]], `세금이 ${won(SMALL)} 미만이면 떼지 않는데, 이 기준은 돈을 받는 건마다 따져요.`)}
  </fieldset>
  <fieldset class="tx-group"><legend>고용보험</legend>
    ${seg("dw-ins", "고용보험 공제", [["yes", "뗀다"], ["no", "안 뗀다"]], "일용직도 하루만 일해도 고용보험 대상이에요. 만 65세 이후에 새로 고용됐다면 실업급여 보험료는 내지 않아요.")}
    ${seg("dw-emp", "고용보험 근로자 요율", [["proposal", "1.0% (2027년)"], ["current", "0.9% (2026년)"]], "2027년 1월 1일부터 1.0%예요. 2026-12-29 국무회의에서 의결됐고, 공포는 아직 확인하지 못했어요.")}
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button></div>
  <p class="note tx-privacy">입력한 금액은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

const ex = dailyWorker(EXAMPLE);
const exDay = dailyWorker({ ...EXAMPLE, days: 1 });
const lowDaily = dailyWorker({ dailyWage: 170000, days: 5, payMode: "daily", emp: "proposal" });
const lowLump = dailyWorker({ dailyWage: 170000, days: 5, payMode: "lump", emp: "proposal" });
const WAGES = [150000, LIMIT, 200000, 250000, 300000, 400000];
const WAGE_TABLE = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>일당</th><th>소득세</th><th>지방소득세</th><th>고용보험 1.0%</th><th>하루 실수령</th></tr></thead><tbody>
  ${WAGES.map((w) => { const r = dailyWorker({ dailyWage: w, days: 1, payMode: "daily", emp: "proposal" }); return `<tr><td>${won(w)}</td><td>${won(r.incomeTax)}</td><td>${won(r.localTax)}</td><td>${won(r.employment)}</td><td>${won(r.net)}</td></tr>`; }).join("")}
</tbody></table></div>`;

const INFO = [
  card("일용직 세금 계산법", UL([
    `<b>소득세</b> = (일당 − ${won(DEDUCTION)}) × 6% × (1 − 55%)예요. 줄이면 ${won(DEDUCTION)}을 넘는 금액의 <b>2.7%</b>예요.`,
    "<b>지방소득세</b>는 소득세의 10%예요. 둘을 더하면 넘는 금액의 2.97%예요.",
    `예: 일당 ${won(EXAMPLE.dailyWage)}이면 소득세 ${won(exDay.incomeTax)}, 지방소득세 ${won(exDay.localTax)}, 고용보험 ${won(exDay.employment)}을 떼고 하루 <b>${won(exDay.net)}</b>을 받아요. ${EXAMPLE.days}일 일하면 ${won(ex.net)}이에요.`,
    "세액은 10원 미만을 버려요.",
  ]), `${SRC.art47}, ${SRC.art129}, ${SRC.art59}`),
  card("일당별 세금과 실수령액", WAGE_TABLE + UL([
    "일한 날마다 돈을 받을 때의 하루치예요. 고용보험은 2027년 1월부터의 1.0%로 계산했어요.",
    "국민연금과 건강보험은 넣지 않았어요.",
  ])),
  card(`일당 ${won(LIMIT)}까지는 세금 0원`, UL([
    `한 번에 떼는 소득세가 ${won(SMALL)} 미만이면 떼지 않아요(소액 부징수). 하루씩 받으면 일당 <b>${won(LIMIT)}</b>까지 소득세가 0원이에요.`,
    `이 기준은 돈을 주는 건마다 따져요. 일당 170,000원을 5일 일하고 날마다 받으면 소득세가 ${won(lowDaily.incomeTax)}이지만, 모아서 한 번에 받으면 ${won(lowLump.incomeTax)}(지방소득세 ${won(lowLump.localTax)})을 떼요.`,
  ]), SRC.art86),
  card("일용직과 3.3%는 달라요", UL([
    "세법에서 일용근로자는 같은 고용주에게 <b>3개월 이상</b>(건설 현장은 1년 이상) 계속 고용되지 않은 사람이에요. 그 기간을 넘기면 일반 근로자로 보고 근로소득 간이세액표로 세금을 떼요.",
    "일용근로소득은 일할 때 뗀 세금으로 끝나요(분리과세). 연말정산이나 5월 종합소득세 신고를 하지 않아요.",
    "3.3%는 근로자가 아니라 프리랜서(사업소득)로 일할 때 떼는 세금이에요. <b>2027년 1월 1일부터 지급하는 돈은 대부분 2.2%</b>로 내려가요. 12월에 한 일도 1월에 받으면 2.2%예요. 보험모집·방문판매·음료품 배달과 일부 의료보건 용역은 3.3% 그대로예요. 떼고 받는 돈은 <a href=\"/freelancer-tax/\">프리랜서 원천징수 계산기</a>에서 볼 수 있어요.",
    "지휘·감독을 받으며 일하는 알바·현장 일은 근로소득이에요.",
  ]), `${SRC.dec20}, <a href="https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829" rel="noopener">소득세법 법률 제22151호</a> 제129조①3호·부칙 제16조(2026-12-22 공포, 2026-12-25 확인)`),
  card("국민연금·건강보험·고용보험", UL([
    "<b>고용보험·산재보험</b>은 하루만 일해도 대상이에요. 근로자는 고용보험 실업급여 보험료만 내고, 산재보험은 사업주가 내요.",
    "<b>국민연금</b>은 한 사업장에서 1개월 이상 계속 일하면서 한 달에 8일 이상 또는 60시간 이상 일하거나 소득이 고시 금액 이상이면 사업장 가입 대상이에요. 건설 현장은 60시간 기준 없이 8일 이상이거나 소득 기준으로 봐요.",
    "<b>건강보험</b>은 고용 기간이 1개월 미만인 일용근로자를 빼요. 1개월 이상이면 일한 날과 시간에 따라 직장가입 대상이 될 수 있으니 국민건강보험공단에 확인하세요.",
    "이 계산기에는 국민연금·건강보험을 넣지 않았어요.",
    "2027년 1월 1일부터 고용보험 기준이 근로시간에서 보수로 바뀌어도 <b>일용근로자는 금액과 관계없이</b> 그대로 대상이에요.",
    `월급으로 받는 직원의 공제액은 <a href="/insurance/">4대보험 계산기</a>에서 볼 수 있어요.`,
  ]), `${SRC.pension2}, ${SRC.health6}, ${SRC.emp10}`),
  card("사장님이 챙길 신고", UL([
    "뗀 소득세는 다음 달 10일까지 원천세로 신고하고 내요.",
    "<b>일용근로소득 지급명세서</b>는 지급한 달의 다음 달 말일까지 내요.",
    "고용보험 <b>근로내용 확인신고서</b>는 다음 달 15일까지 내요. 국세청 항목까지 적어 내면 지급명세서를 따로 내지 않아도 돼요.",
  ]), `${SRC.art164}, ${SRC.emp7}`),
  card(`사장님이라면: ${TEMPLATE.name}`, P(`직원마다 출퇴근 시간을 넣으면 주휴수당, 연장·야간·휴일 가산, 4대보험, 사장님 월 인건비까지 한 번에 계산해요. 2027년 1월 급여부터는 설정 시트의 고용보험 요율에서 1.0%를 고르세요. 구글시트에서도 열려요. 가격은 ${TEMPLATE.price}이에요.`)
    + P(`<a href="${TEMPLATE.href}" rel="noopener" data-template-link data-placement="promo">판매 페이지에서 자세히 보기 ${ARROW}</a>`)
    + P(`근무기록으로 한 달 인건비를 보려면 <a href="/alba-pay/">알바 인건비 계산기</a>, 주휴수당만 보려면 <a href="/juhyu-pay/">주휴수당 계산기</a>에서 볼 수 있어요.`)),
  gearCard(),
  card("이 페이지에 대해", UL([
    "<b>참고용 계산이에요. 세무·노무 자문이 아니에요.</b>",
    "한 사업장에서 받은 일당만 계산해요. 비과세 수당, 국민연금·건강보험, 건설업 퇴직공제는 다루지 않아요.",
    "고용보험 1.0%는 2026년 12월 29일 국무회의에서 의결된 값이에요(시행일 2027년 1월 1일). 12월 30일까지 공포는 확인하지 못했어요.",
  ])),
].join("");

export const dailyWorkerCalc = [
  {
    slug: "daily-worker-tax", cat: "pay", title: "2027 일용직 세금 계산기", short: "일당 실수령액, 소득세 2.7%와 고용보험",
    lede: `일당과 일한 날 수를 넣으면 일용직 소득세·지방소득세·고용보험을 떼고 받는 실수령액을 계산해요. 하루 ${won(DEDUCTION)} 공제, 세금 ${won(SMALL)} 미만 면제, 날마다 받을 때와 모아서 받을 때의 차이까지 반영해요. 참고용이고 세무 자문이 아니에요.`,
    description: `2027 일용직 세금 계산기. 일당과 일한 날 수로 일용근로소득 원천징수 세액(일당 − 15만 원의 2.7%)과 지방소득세, 고용보험(1.0%), 실수령액을 계산합니다. 일당 ${won(LIMIT)}까지 소득세 0원(소액 부징수), 일당별 세금 표, 일용직과 3.3% 차이, 지급명세서 기한 안내.`,
    keys: ["일용직 세금 계산기", "일용직 소득세 계산", "일당 실수령액", "일용근로소득 원천징수", "일용직 세금", "일당 세금 계산", "일용직 고용보험", "소액부징수", "일용직 3.3"],
    form: FORM, modules: ["daily-worker-ui.js"], related: ["freelancer-tax", "alba-pay", "insurance", "juhyu-pay"],
    info: INFO,
  },
];
