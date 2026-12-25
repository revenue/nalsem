// 날셈 결혼 계산기 3쪽(식대·축의금, 양가 분담, 결제 일정) 입력칸 글자 → 숫자. 입력값은 어디로도 보내지 않는다.
// "294만", "6만6천", "2,940,000원", 전각 숫자를 읽는다. 음수·범위(50만~70만)·모르는 글자처럼 뜻이 분명하지 않으면
// 다른 숫자로 바꾸지 않고 어느 칸인지 모아 알린다. 해석은 급여·설 계산기와 같은 함수를 쓴다.
import { won, percent } from "./pay-parse.js";
import { parseCount } from "./seol-input.js";

const clean = (v) => String(v == null ? "" : v).normalize("NFKC").trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 원. 빈칸은 null, 못 읽으면 NaN. "1만5"는 1만 5천 원인지 알 수 없어 되묻는다 */
export const money = (v) => { const s = clean(v); return !s ? null : /만\s*\d{1,3}$/.test(s) ? NaN : won(s); };
/** 명. 빈칸은 null, 못 읽으면 NaN */
export const people = parseCount;
/** %. 빈칸은 null(칸마다 정한 기본값을 쓴다), 못 읽으면 NaN */
export const rate = (v) => (clean(v) ? percent(v) : null);

const KIND = {
  money: [money, "금액을 2940000이나 294만처럼 하나로 넣어 주세요."],
  people: [people, "인원을 200처럼 숫자 하나로 넣어 주세요."],
  rate: [rate, "비율을 90처럼 숫자 하나로 넣어 주세요."],
};
const SMALL = 1000; // 결혼 비용 칸에 1,000원 미만이면 만 원 단위로 넣은 값일 수 있다

/** 폼 한 번 읽기. 못 읽은 칸은 표시하고 html()로 모아 알린다(없으면 ""). small: 막지는 않고 단위를 묻는 문장 */
export function reader() {
  const bad = [], small = [];
  const take = (kind) => (el, label) => {
    const [parser, hint] = KIND[kind], text = clean(el.value), x = parser(text), wrong = Number.isNaN(x);
    if (wrong) { el.setAttribute("aria-invalid", "true"); bad.push(`<li><b>${esc(label)} '${esc(text)}'</b>: ${hint}</li>`); }
    else el.removeAttribute("aria-invalid");
    if (kind === "money" && x > 0 && x < SMALL) small.push(`${label}: ${x}원으로 계산했어요. 만 원 단위로 넣었다면 ${x}만처럼 '만'을 붙여 주세요.`);
    return wrong ? null : x;
  };
  return {
    money: take("money"), people: take("people"), rate: take("rate"), small,
    html: () => (bad.length ? `<p class="note">아래 칸을 확인해 주세요. 고치면 바로 계산해요.</p><ul class="tx-ul">${bad.join("")}</ul>` : ""),
  };
}
