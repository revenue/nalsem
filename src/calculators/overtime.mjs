// 급여·인건비: 2027 연장·야간·휴일수당 계산기 (한 달 연장·야간·휴일근로 시간 → 수당 합계).
// 계산은 docs/assets/overtime-pay-calc.js (급여 엔진의 가산수당 식 사용). 화면은 docs/assets/overtime-pay-ui.js.
// 예시 숫자는 빌드 때 계산한다. 입력값은 주소·통계·저장소에 넣지 않는다.
import { ARROW } from "../layout.mjs";
import { overtimePay, EXAMPLE, MIN_2027, MULTIPLIERS } from "../../docs/assets/overtime-pay-calc.js";
import { TEMPLATE } from "./alba.mjs";
import { gearCard } from "./pay-gear.mjs";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const a = (href, text) => `<a href="${href}" rel="noopener">${text}</a>`;
const won = (n) => `${Math.round(Number(n)).toLocaleString("ko-KR")}원`;
const SRC = {
  art56: a("https://casenote.kr/법령/근로기준법/제56조", "근로기준법 제56조(연장·야간 및 휴일 근로)"),
  art53: a("https://casenote.kr/법령/근로기준법/제53조", "제53조(연장 근로의 제한)"),
  art11: a("https://casenote.kr/법령/근로기준법/제11조", "제11조(적용 범위)"),
  art55: a("https://casenote.kr/법령/근로기준법/제55조", "제55조(휴일)"),
  art57: a("https://casenote.kr/법령/근로기준법/제57조", "제57조(보상 휴가제)"),
  part6: a("https://casenote.kr/법령/기간제_및_단시간근로자_보호_등에_관한_법률/제6조", "기간제법 제6조(단시간근로자의 초과근로 제한)"),
};

const unitInput = (id, unit, { value = "", mode = "numeric" } = {}) => `<div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="${unit}"><input id="${id}" type="text" inputmode="${mode}" autocomplete="off"${value !== "" ? ` value="${value}"` : ""}></div></div>`;
const field = (id, label, input, help = "", extra = "") => `<div class="field"${extra}><label for="${id}">${label}</label>${input}${help ? `<p class="help">${help}</p>` : ""}</div>`;
const seg = (id, label, opts, help = "") => `<div class="field"><label id="${id}-l">${label}</label><div class="seg" id="${id}" role="group" aria-labelledby="${id}-l">${opts.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>${help ? `<p class="help">${help}</p>` : ""}</div>`;
const hours = (id, label, value, help) => field(id, label, unitInput(id, "시간", { value, mode: "decimal" }), help);

const FORM = `<form id="otf" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>임금</legend>
    ${seg("ot-type", "급여 형태", [["hourly", "시급"], ["monthly", "월급"]])}
    ${field("ot-wage", "시급", unitInput("ot-wage", "원", { value: MIN_2027.toLocaleString("ko-KR") }), `2027년 최저임금은 ${won(MIN_2027)}이에요.`, ' id="ot-wage-f"')}
    ${field("ot-monthly", "월 통상임금 (세전)", unitInput("ot-monthly", "원", { value: EXAMPLE.monthly.toLocaleString("ko-KR") }), "기본급과 매달 정해져 나오는 수당을 더한 금액. 연장·야간·휴일수당은 빼요.", ' id="ot-monthly-f" hidden')}
    ${field("ot-weekly", "1주 소정근로시간 (계약)", unitInput("ot-weekly", "시간", { value: "40", mode: "decimal" }), "주 40시간이면 월 209시간으로 나눠 통상시급을 구해요.", ' id="ot-weekly-f" hidden')}
    ${seg("ot-scale", "사업장 규모 (상시 근로자)", [["5plus", "5인 이상"], ["under5", "5인 미만"]], "5인 미만 사업장은 가산(50%)이 적용되지 않아요.")}
  </fieldset>
  <fieldset class="tx-group"><legend>이번 달 일한 시간</legend>
    ${hours("ot-over", "연장근로", EXAMPLE.overtimeHours, "하루 8시간이나 1주 40시간을 넘겨 일한 시간. 단시간 근로자는 계약한 시간을 넘긴 시간.")}
    ${hours("ot-night", "야간근로", EXAMPLE.nightHours, "밤 10시부터 아침 6시 사이에 일한 시간. 연장·휴일과 겹쳐도 그대로 넣어요.")}
    ${hours("ot-hol", "휴일근로 (하루 8시간까지)", EXAMPLE.holidayHours, "주휴일, 노동절, 공휴일(5인 이상)에 일한 시간 중 하루 8시간 이내 분.")}
    ${hours("ot-hol8", "휴일근로 (8시간 넘긴 시간)", "", "휴일에 하루 8시간을 넘겨 일한 시간만 넣어요.")}
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button></div>
  <p class="note tx-privacy">입력한 금액은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

const ex = overtimePay(EXAMPLE);
const item = (k) => ex.items.find((i) => i.key === k);
const exMonthly = overtimePay({ ...EXAMPLE, payType: "monthly", monthly: 2508000, weeklyHours: 40, nightHours: 0, holidayHours: 0 });
const RATE_TABLE = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>일한 시간</th><th>받는 배율</th><th>시급 ${won(MIN_2027)}이면</th></tr></thead><tbody>
  ${MULTIPLIERS.map(([label, m]) => `<tr><td>${label}</td><td>${m.toFixed(1)}배</td><td>${won(MIN_2027 * m)}</td></tr>`).join("")}
</tbody></table></div>`;

const INFO = [
  card("연장·야간·휴일수당 계산법", UL([
    "<b>연장근로</b>: 하루 8시간이나 1주 40시간을 넘겨 일한 시간. 통상임금의 50%를 더해 <b>1.5배</b>를 받아요.",
    "<b>야간근로</b>: 밤 10시~아침 6시에 일한 시간. 50%를 더 받아요. 연장이나 휴일과 겹치면 가산이 각각 붙어요.",
    "<b>휴일근로</b>: 하루 8시간까지는 50%를 더해 1.5배, 8시간을 넘긴 시간은 100%를 더해 <b>2배</b>를 받아요. 휴일에 일한 시간은 연장근로 가산과 겹쳐 계산하지 않아요.",
    `예: 시급 ${won(MIN_2027)}에 한 달 연장 ${EXAMPLE.overtimeHours}시간, 야간 ${EXAMPLE.nightHours}시간, 휴일 ${EXAMPLE.holidayHours}시간이면 연장 ${won(item("overtime").total)} + 야간 가산 ${won(item("night").total)} + 휴일 ${won(item("holiday").total)} = <b>${won(ex.total)}</b>이에요.`,
  ]), SRC.art56),
  card("겹칠 때 받는 배율", RATE_TABLE + UL([
    "배율은 통상시급 기준이에요. 야간 가산(0.5배)은 그 시간의 기본 임금(1배)에 얹는 금액이라, 평소 근무시간이 밤이면 기본 임금 외에 0.5배만 더 받아요.",
    "휴일은 주휴일(주 15시간 이상 일하고 개근한 주), 노동절(5월 1일), 그리고 5인 이상 사업장의 관공서 공휴일·대체공휴일이에요.",
  ]), SRC.art55),
  card("월급제는 통상시급부터", UL([
    "통상시급 = 월 통상임금 ÷ 월 유급시간이에요. 주 40시간이면 주휴시간을 더해 한 달 209시간으로 나눠요.",
    `예: 월 통상임금 2,508,000원(주 40시간)이면 통상시급 ${won(exMonthly.wage)}, 연장 ${EXAMPLE.overtimeHours}시간 수당은 ${won(exMonthly.total)}이에요.`,
    "통상임금은 기본급과 정기적·일률적으로 받는 수당이에요. 2024년 12월 19일 대법원 전원합의체 판결 뒤로는 재직 조건이나 근무일수 조건이 붙은 정기상여금도 통상임금에 들어가요. 연장·야간·휴일수당, 실비, 성과에 따라 달라지는 성과급은 빼요.",
  ])),
  card("5인 미만 사업장과 단시간 근로자", UL([
    "상시 근로자 5인 미만 사업장은 제56조가 적용되지 않아 가산(50%)이 없어요. 더 일한 시간만큼 시급 100%는 받아야 해요.",
    "알바처럼 계약한 시간이 주 40시간보다 짧은 단시간 근로자는 계약 시간을 넘겨 일하면 하루 8시간이 안 되어도 50% 가산을 받아요(5인 이상).",
    "연장근로는 당사자가 합의해도 1주 12시간까지예요. 한 달로 보면 약 52시간이에요.",
    "근로자대표와 서면으로 합의하면 수당 대신 휴가를 줄 수 있어요(보상휴가제). 연장 1시간이면 휴가 1.5시간이에요.",
  ]), `${SRC.art11}, ${SRC.part6}, ${SRC.art53}, ${SRC.art57}`),
  card(`사장님이라면: ${TEMPLATE.name}`, P(`직원마다 출퇴근 시간을 넣으면 하루 8시간·주 40시간 초과, 밤 10시 이후, 휴일 근무를 알아서 나눠 가산수당을 계산해요. 주휴수당과 4대보험, 사장님 월 인건비까지 한 번에 나와요. 구글시트에서도 열려요. 가격은 ${TEMPLATE.price}이에요.`)
    + P(`<a href="${TEMPLATE.href}" rel="noopener" data-template-link data-placement="promo">판매 페이지에서 자세히 보기 ${ARROW}</a>`)
    + P(`근무기록으로 한 달 인건비를 보려면 <a href="/alba-pay/">알바 인건비 계산기</a>, 주휴수당만 보려면 <a href="/juhyu-pay/">주휴수당 계산기</a>에서 볼 수 있어요.`)),
  gearCard(),
  card("이 페이지에 대해", UL([
    "<b>참고용 계산이에요. 노무 자문이 아니에요.</b>",
    "포괄임금제, 탄력·선택 근로시간제, 감시·단속적 근로, 농림·축산·수산업처럼 근로시간 규정이 다르게 적용되는 경우는 다루지 않아요.",
    "금액은 항목별로 원 단위에서 반올림해요.",
  ])),
].join("");

export const overtimePayCalc = [
  {
    slug: "overtime-pay", cat: "pay", title: "2027 연장·야간·휴일수당 계산기", short: "연장 1.5배·야간·휴일 2배까지 한 번에",
    lede: "시급이나 월급, 이번 달 연장·야간·휴일근로 시간을 넣으면 받아야 할 수당을 항목별로 계산해요. 연장 1.5배, 야간 가산 50%, 휴일 8시간 이내 1.5배·초과 2배, 겹칠 때 배율과 5인 미만 사업장까지 반영해요. 참고용이고 노무 자문이 아니에요.",
    description: `2027 연장수당·야간수당·휴일수당 계산기. 시급 또는 월급(통상시급 = 월 통상임금 ÷ 209시간)과 한 달 연장·야간·휴일근로 시간으로 가산수당을 계산합니다. 연장 1.5배, 야간(22~06시) 50% 가산, 휴일 8시간 이내 1.5배·초과 2배, 5인 미만 사업장 미적용, 2027 최저임금 ${won(MIN_2027)} 기준 예시.`,
    keys: ["연장수당 계산기", "야간수당 계산기", "휴일수당 계산기", "연장근로수당 계산", "야간근로수당", "휴일근로수당", "통상시급 계산", "가산수당 1.5배", "2027 야간수당"],
    form: FORM, modules: ["overtime-pay-ui.js"], related: ["juhyu-pay", "minimum-wage", "alba-pay", "saju-2027-career"],
    info: INFO,
  },
];
