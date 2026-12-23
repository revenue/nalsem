// 날셈 설 계산기 3쪽(세뱃돈·차례상·설 선물) 입력칸 글자 → 숫자. 입력값은 어디로도 보내지 않는다.
// 전각 숫자·쉼표·단위를 읽는다. 음수·범위(3~5)·모르는 글자처럼 뜻이 분명하지 않거나 계산 범위를 넘으면
// 다른 숫자로 바꾸지 않고 어느 칸인지 모아 알린다. 금액 해석은 간이과세 계산기(simple-vat.js)의 parse 를 같이 쓴다.
import "./simple-vat.js";
const { parse } = (typeof window !== "undefined" && window.SVAT) || globalThis.SVAT;

const clean = (v) => String(v == null ? "" : v).normalize("NFKC").trim();

/** 인원: "3", "３명", "2분". 빈칸은 null, 못 읽으면 NaN */
export function parseCount(v) {
  const s = clean(v);
  if (!s) return null;
  const m = s.match(/^(\d+|\d{1,3}(?:,\d{3})+)\s*(?:명|분|곳|인)?$/);
  return m ? Number(m[1].replace(/,/g, "")) : NaN;
}

/** 만 원 칸 금액 → 만 원(원 단위까지 소수): "5", "5만", "50,000원", "1만5천". 빈칸은 null, 못 읽으면 NaN */
export function parseManwon(v) {
  const s = clean(v).replace(/(\D)\s+|\s+(?=\D)/g, "$1");
  if (!s) return null;
  if (/[천백십]/.test(s) && !/[만억원]/.test(s)) return NaN; // "5천": 5천 원인지 5천만 원인지 모른다
  if (/만\d{1,3}$/.test(s)) return NaN; // "1만5": 1만 5천 원인지 모른다
  const won = parse(s, 10000);
  return won > 0 && won < 1000 ? NaN : won / 10000; // 만 원 칸의 "5원"은 단위를 잘못 붙인 값일 수 있다
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** 폼 한 번 읽기. 문제가 있는 칸은 표시하고 모아서 html()로 안내한다(없으면 ""). */
export function reader() {
  const bad = [];
  const take = (id, label, parser, why) => {
    const el = document.getElementById(id), x = parser(el.value), msg = x === null ? "" : why(x, clean(el.value));
    const box = el.closest && el.closest(".field");
    if (box) box.classList.toggle("is-error", Boolean(msg));
    if (msg) bad.push(`<li><b>${esc(label)} '${esc(clean(el.value))}'</b>: ${esc(msg)}</li>`);
    return msg ? null : x;
  };
  return {
    count: (id, label, { min = 0, max, unit = "명" }) => take(id, label, parseCount, (x) =>
      Number.isNaN(x) ? "인원을 3처럼 숫자 하나로 넣어 주세요."
        : x < min || x > max ? `${min ? `${min}~${max}${unit}` : `최대 ${max}${unit}`}까지 계산할 수 있어요.` : ""),
    manwon: (id, label, max) => take(id, label, parseManwon, (x, s) =>
      Number.isNaN(x) ? "금액을 5나 1만 5천 원처럼 넣어 주세요. 숫자만 넣으면 만 원 단위로 읽어요."
        : x > max ? `최대 ${max.toLocaleString("ko-KR")}만 원까지 계산할 수 있어요.${/^[\d,]+$/.test(s) ? ` 원 단위로 넣었다면 ${s}원처럼 '원'을 붙여 주세요.` : ""}` : ""),
    html: () => (bad.length ? `<p class="note">아래 칸을 확인해 주세요. 고치면 바로 계산해요.</p><ul class="tx-ul">${bad.join("")}</ul>` : ""),
  };
}
