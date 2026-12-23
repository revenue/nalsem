// 날셈 급여 계산기 입력칸 글자 → 숫자. 급여·연차 계산기와 근로계약서 화면이 같이 쓴다. 입력값은 어디로도 보내지 않는다.
// 전각 숫자·쉼표·단위를 읽는다. 빈칸은 0. 음수·범위(8~10)·모르는 글자처럼 뜻이 분명하지 않으면 다른 숫자로 바꾸지 않고 NaN 을 돌려준다.
// 금액은 간이과세 부가세 계산기와 같은 해석 함수(simple-vat.js)를 원 단위로 쓴다: "250만", "1만2천", "1억 400만", "10,700원".
import "./simple-vat.js";
const { parse } = (typeof window !== "undefined" && window.SVAT) || globalThis.SVAT;

const clean = (v) => String(v == null ? "" : v).normalize("NFKC").trim();
const NUM = "(\\d+\\.?\\d*|\\.\\d+)";
const unitNumber = (re) => (v) => { const s = clean(v).replace(/(\d)\s+(?=\D)/g, "$1"); if (!s) return 0; const m = s.match(re); return m ? Number(m[1]) : NaN; };
const PLAIN = new RegExp(`^${NUM}$`);

/** 원 */
export const won = (v) => parse(v, 1);
/** 일(연차는 "3개"로도 적는다) */
export const days = unitNumber(new RegExp(`^${NUM}(?:일|개)?$`));
/** % */
export const percent = unitNumber(new RegExp(`^${NUM}(?:%|퍼센트|프로)?$`));

/** "8시간 30분", "8시간반", "8:30", "30분" → 분. 단위가 없으면 null, 못 읽으면 NaN */
function clock(v) {
  const s = clean(v).replace(/\s*(시간|분|반|:)\s*/g, "$1");
  if (PLAIN.test(s)) return null;
  const c = s.match(/^(\d{1,3}):([0-5]\d)$/);
  if (c) return Number(c[1]) * 60 + Number(c[2]);
  const m = s.match(/^(?:(\d+(?:\.\d+)?)시간)?(?:(\d+)분|(반))?$/);
  return m && s ? Number(m[1] || 0) * 60 + Number(m[2] || 0) + (m[3] ? 30 : 0) : NaN;
}
/** 시간. 단위 없는 숫자는 시간 */
export const hours = (v) => { const s = clean(v); if (!s) return 0; const m = clock(s); return m === null ? Number(s) : m / 60; };
/** 분(휴게시간). 단위 없는 숫자는 분. "1.5"는 1.5시간인지 알 수 없어 되묻는다 */
export const minutes = (v) => { const s = clean(v); if (!s) return 0; const m = clock(s); return m === null ? (/^\d+$/.test(s) ? Number(s) : NaN) : m; };

const KIND = { won, hours, days, percent, minutes };
const HINT = { won: "10,700이나 250만", hours: "8.5나 8시간 30분", days: "5나 1.5", percent: "0.9", minutes: "30이나 1시간" };
export const message = (label, text, kind) => `${label} 칸의 "${text}"은(는) 얼마인지 알 수 없어요. ${HINT[kind]}처럼 넣어 주세요.`;

/** 폼 읽기. num(id, kind, 빈칸 값)으로 읽고, 숨기지 않은 칸 중 못 읽은 첫 칸의 안내를 error()로 받는다(없으면 ""). */
export function reader() {
  let bad = "";
  return {
    num(id, kind, blank = 0) {
      const el = document.getElementById(id), text = clean(el.value);
      if (!text) return blank;
      const x = KIND[kind](text);
      if (Number.isNaN(x) && !bad && !el.closest("[hidden]")) bad = message((document.querySelector(`label[for="${id}"]`) || {}).textContent || "입력", text, kind);
      return x;
    },
    error() { const e = bad; bad = ""; return e; },
  };
}

/** 금액 칸: 숫자만 있을 때 천 단위 쉼표를 붙인다. "250만"처럼 글자가 섞이면 지우지 않고 그대로 둔다 */
export const comma = (v) => { const s = clean(v).replace(/,/g, ""); return /^\d+$/.test(s) ? Number(s).toLocaleString("ko-KR") : String(v); };
export function commaInput(id) {
  document.getElementById(id).addEventListener("input", (e) => { if (e.isComposing) return; const s = comma(e.target.value); if (s !== e.target.value) e.target.value = s; });
}
