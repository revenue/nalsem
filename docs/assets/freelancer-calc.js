// 날셈 프리랜서 원천징수 계산기: 세전 ↔ 실수령액. 2026년 지급분 3.3%, 2027년 지급분 2.2%(예외 업종 3.3%).
// 근거(국가법령정보센터 원문, 2026-12-25 확인):
//   소득세법 제129조①3호(법률 제22151호, 2026-12-22 공포): 원천징수대상 사업소득 2%. 의료보건 용역(대통령령)·보험모집·방문판매·음료품 배달은 3%
//   같은 법 부칙 제16조: 2027-01-01 이후 소득을 "지급하는" 경우부터
//   지방소득세 = 소득세의 10%
//   소액 부징수(1,000원 미만)는 적용하지 않는다: 소득세법 제86조 1호 괄호와 시행령 제149조의3(계속·반복 공급하는 인적용역은 예외)
// 세액은 세목마다 10원 미만 버림. 실수 오차가 없게 정수로만 계산한다.
// 브라우저(freelancer-ui.js)와 Node 테스트(test/freelancer.test.mjs)가 같이 쓴다. 입력값은 어디로도 보내지 않는다.

export const MAX = 1000000000; // 10억 원
export const EXAMPLE = { mode: "gross", amount: 1000000, paid: "2027", job: "normal" };

/** 소득세율(%) */
export const ratePct = ({ paid, job }) => (job === "keep" || paid === "2026" ? 3 : 2);

/** 세전 금액(원, 정수) → 세금과 실수령액 */
export function withhold(gross, pct) {
  const incomeTax = Math.floor((gross * pct) / 1000) * 10;
  const localTax = Math.floor(incomeTax / 100) * 10;
  return { gross, pct, incomeTax, localTax, tax: incomeTax + localTax, net: gross - incomeTax - localTax };
}

const zeros = (n) => { let k = 0; while (n && n % 10 === 0) { n /= 10; k++; } return k; };

/**
 * 실수령액 → 세전 금액. 10원 미만을 버리기 때문에 같은 실수령액이 되는 세전 금액이 여러 개일 수 있다.
 * 그중 끝자리가 가장 딱 떨어지는 금액을 고른다(978,000원 → 1,000,000원). 정확히 맞는 금액이 없으면 그보다 조금 많이 받게 되는 가장 작은 금액.
 */
export function grossFor(net, pct) {
  const mid = Math.round((net * 1000) / (1000 - pct * 11));
  let exact = null, over = null;
  for (let g = Math.max(net, mid - 60); g <= mid + 60; g++) {
    const n = withhold(g, pct).net;
    if (n === net && (exact === null || zeros(g) > zeros(exact))) exact = g;
    if (n > net && over === null) over = g;
  }
  return exact ?? over;
}

/** h: { mode:'gross'|'net', amount, paid:'2026'|'2027', job:'normal'|'keep' } */
export function freelancer(h) {
  const amount = Number(h.amount);
  if (!(amount > 0)) return { error: "금액을 넣어 주세요." };
  if (amount > MAX) return { error: "금액은 10억 원 이하로 넣어 주세요." };
  if (!Number.isInteger(amount)) return { error: "금액은 원 단위로 넣어 주세요." };
  const pct = ratePct(h);
  const gross = h.mode === "net" ? grossFor(amount, pct) : amount;
  const r = withhold(gross, pct);
  const other = withhold(gross, pct === 2 ? 3 : 2);
  return { ...r, exact: h.mode !== "net" || r.net === amount, other, gap: Math.abs(r.net - other.net), canChange: h.job !== "keep" };
}
