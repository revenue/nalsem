// 날셈 2027 설 선물 예산 계산기 엔진. 금액은 만 원 단위이고 원 단위까지 소수로 둔다.
// 브라우저(seolgift-ui.js), Node 시험(test/seolgift.test.mjs), 빌드(src/calculators/seolgift.mjs)가 같이 쓴다. 입력값은 어디로도 보내지 않는다.
//
// 근거 (2026-12-21 확인). 받는 사람별 적정 선물 금액을 나눠 낸 공개 조사는 찾지 못해 '정답 금액'은 두지 않는다.
// - 청탁금지법 시행령 [별표 1] 음식물·경조사비·선물 등의 가액 범위(국가법령정보센터 별표 원문):
//   선물 5만 원, 농수산물·농수산가공품(원료 50% 초과)·그 상품권 15만 원(시행령 제17조제2항 기간 중 30만 원).
//   금전, 유가증권, 금액상품권(백화점·온누리·지역사랑·문화상품권 등)은 선물에서 제외.
// - 제17조제2항 기간 = 설날 전 24일부터 설날 후 5일까지(법제처 찾기쉬운 생활법령정보). 2027 설날 2월 7일 → 1월 14일~2월 12일.
// - aT 2025 설 성수품·선물세트 구매의향 조사(2024-12-03~08, 3,000여 명): 선물세트 예산 평균 19만 원, 개당 5만 원 이하 43%. CEO스코어데일리 2025-01-10 보도. 2027 조사 아님.
// - 카카오페이 송금봉투 분석(파이낸셜뉴스 2025-01-24): 2024 설 부모님 용돈 평균 약 20만 원. 당근 설문(같은 기사): 조카 용돈 5만 원 38%, 부모님 용돈 30만 원 31%.
// - 2027 설 사전예약(이마트·롯데마트 2026-12-17~2027-01-27): 롯데마트 설 5만 원 미만 세트 비중 평균 67%, 이마트 축산 5만~10만 원대 구색 20% 확대. koreancenter.or.kr 2026-12-15 보도.

export const SEOLLAL = { year: 2027, month: 2, day: 7 };
/** 시행령 제17조제2항 기간(설날 전 24일 ~ 후 5일) */
export const PERIOD = { from: "2027-01-14", to: "2027-02-12" };
export const BASE_DATE = "2026-12-21";

export const LIMITS = { other: 5, agri: 15, agriHoliday: 30 }; // 만 원

export const ROLES = [
  { id: "parents", label: "부모님 (양가)", unit: "분", gov: false },
  { id: "elders", label: "친척 어른", unit: "분", gov: false },
  { id: "boss", label: "직장 상사·동료", unit: "명", gov: true },
  { id: "client", label: "거래처", unit: "곳", gov: true },
  { id: "kids", label: "조카·아이", unit: "명", gov: false },
];
export const KINDS = [
  { value: "agri", label: "농수산물·가공품" },
  { value: "other", label: "그 밖의 물건" },
];

export const MAX_COUNT = 30;
export const MAX_AMOUNT = 500; // 만 원

export const EXAMPLE = {
  rows: { parents: { count: 2, amount: 20 }, elders: { count: 0, amount: 0 }, boss: { count: 1, amount: 5 }, client: { count: 0, amount: 0 }, kids: { count: 3, amount: 5 } },
  gov: { boss: true, client: false },
  kind: { boss: "agri", client: "agri" },
  date: "2027-01-20",
};

const clampInt = (v, max) => {
  const n = typeof v === "string" ? parseFloat(v.replace(/[^0-9.]/g, "")) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(0, Math.trunc(n)));
};

// 원 단위까지 살린다. 천 원 단위로 반올림하면 5만 400원이 상한 5만 원 "안"으로 나온다
const toWon = (n) => Math.round(n * 10000) / 10000;
/** 1인 금액(만 원): 3.99(3만 9,900원)처럼 원 단위까지 받는다 */
const clampAmount = (v) => {
  const n = typeof v === "string" ? parseFloat(v.replace(/[^0-9.]/g, "")) : v;
  return typeof n === "number" && Number.isFinite(n) ? toWon(Math.min(MAX_AMOUNT, Math.max(0, n))) : 0;
};

/** YYYY-MM-DD 가 2027 설 선물 기간 안인지 */
export const inHolidayPeriod = (ymd) => typeof ymd === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ymd) && ymd >= PERIOD.from && ymd <= PERIOD.to;

/** 공직자등에게 주는 1인당 선물 상한(만 원) */
export const giftLimit = (kind, ymd) => (kind === "agri" ? (inHolidayPeriod(ymd) ? LIMITS.agriHoliday : LIMITS.agri) : LIMITS.other);

export function clampInputs(raw = {}) {
  const rows = {}, gov = {}, kind = {};
  for (const r of ROLES) {
    const x = (raw.rows || {})[r.id] || {};
    rows[r.id] = { count: clampInt(x.count, MAX_COUNT), amount: clampAmount(x.amount) };
    if (r.gov) {
      gov[r.id] = Boolean((raw.gov || {})[r.id]);
      kind[r.id] = (raw.kind || {})[r.id] === "other" ? "other" : "agri";
    }
  }
  return { rows, gov, kind, date: typeof raw.date === "string" ? raw.date : "" };
}

export function giftBudget(raw) {
  const x = clampInputs(raw);
  const rows = ROLES.filter((r) => x.rows[r.id].count > 0).map((r) => {
    const { count, amount } = x.rows[r.id];
    const row = { id: r.id, label: r.label, unit: r.unit, count, amount, subtotal: toWon(count * amount) };
    if (r.gov && x.gov[r.id]) {
      const limit = giftLimit(x.kind[r.id], x.date);
      row.gov = { kind: x.kind[r.id], limit, over: amount > limit };
    }
    return row;
  });
  if (!rows.length) return { error: "선물할 사람 수를 한 칸 이상 넣어 주세요." };
  const total = toWon(rows.reduce((s, r) => s + r.subtotal, 0));
  const people = rows.reduce((s, r) => s + r.count, 0);
  return { rows, total, people, inPeriod: inHolidayPeriod(x.date), overs: rows.filter((r) => r.gov && r.gov.over) };
}

export const formatManwon = (n) => `${Number(n).toLocaleString("ko-KR", { maximumFractionDigits: 4 })}만 원`;

// 공유 글 한 줄 (합계만, 받는 사람·1인 금액은 넣지 않는다)
export const shareText = (r) => `2027 설 선물·용돈 예산 합계 ${formatManwon(r.total)}. 받는 사람별 예산은 여기서 계산해 봐요.`;
