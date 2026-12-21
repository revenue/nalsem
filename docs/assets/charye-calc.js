// 날셈 2027 설 차례상 비용 계산기 엔진. 금액은 원 단위 정수다.
// 브라우저(charye-ui.js), Node 시험(test/charye.test.mjs), 빌드(src/calculators/charye.mjs)가 같이 쓴다. 입력값은 어디로도 보내지 않는다.
//
// 가격 근거 (2026-12-21 확인, 2027 설 조사는 아직 없음 → 2027년 1월 aT 발표 뒤 갱신):
// - 한국농수산식품유통공사(aT) 2026 설 차례상 비용 조사, 2026-02-06 기준, 4인 가족·24개 품목,
//   전국 전통시장 17곳·대형유통업체 36곳. 뉴시스 2026-02-07 보도(newsis.com/view/NISX20260207_0003506439)의 품목군별 금액.
//   품목군 합계 = 전통시장 185,313원, 대형유통업체 227,876원(보도 총액과 일치).
// - 참고용: 한국물가정보 2026 설 차례상 비용(4인 기준) 전통시장 약 296,500원, 대형마트 약 406,880원. 경향신문 2026-01-25 보도.
//   품목 구성이 aT와 달라 계산에는 쓰지 않고 "조사마다 다르다"는 범위로만 보여 준다.

export const SURVEY = {
  name: "한국농수산식품유통공사(aT) 2026 설 차례상 비용 조사",
  basis: "2026년 2월 6일 기준, 4인 가족, 24개 품목, 전국 전통시장 17곳·대형유통업체 36곳",
  reported: "뉴시스 2026-02-07 보도",
  basePeople: 4,
  total: { market: 185313, mart: 227876 },
};

export const REF_SURVEY = {
  name: "한국물가정보 2026 설 차례상 비용 조사",
  basis: "4인 가족",
  reported: "경향신문 2026-01-25 보도",
  total: { market: 296500, mart: 406880 },
};

/** aT 조사의 품목군(4인 기준 금액, 원). 예시 품목은 보도 본문 기준. */
export const GROUPS = [
  { id: "veg", label: "채소", examples: "배추·무·시금치·애호박 등", market: 8455, mart: 9913 },
  { id: "fruit", label: "과일", examples: "사과·배 등", market: 26816, mart: 20946 },
  { id: "meat", label: "축산물", examples: "소고기·돼지고기·계란 등", market: 66327, mart: 92930 },
  { id: "fish", label: "수산물", examples: "동태·조기 등", market: 18791, mart: 22389 },
  { id: "forest", label: "임산물", examples: "고사리·대추·밤·곶감 등", market: 28300, mart: 39369 },
  { id: "processed", label: "가공식품", examples: "떡국떡·두부·밀가루 등", market: 36624, mart: 42329 },
];

export const MIN_PEOPLE = 1, MAX_PEOPLE = 20, MAX_HOUSES = 3;
export const EXAMPLE = { people: 6, houses: 1, groups: GROUPS.map((g) => g.id) };

const int = (v, def) => {
  const n = Number(String(v ?? "").replace(/[^0-9]/g, ""));
  return String(v ?? "").replace(/[^0-9]/g, "") === "" || !Number.isFinite(n) ? def : Math.trunc(n);
};
/** 100원 단위 반올림 */
export const round100 = (n) => Math.round(n / 100) * 100;

export function clampInputs(x = {}) {
  const people = Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, int(x.people, SURVEY.basePeople)));
  const houses = Math.min(MAX_HOUSES, Math.max(1, int(x.houses, 1)));
  const ids = new Set(GROUPS.map((g) => g.id));
  const groups = Array.isArray(x.groups) ? x.groups.filter((id) => ids.has(id)) : GROUPS.map((g) => g.id);
  return { people, houses, groups };
}

/**
 * 차례상 비용 추정.
 * 4인 기준 품목군 금액 × (인원 ÷ 4)로 단순 비례 환산하고, 차리는 상 수(houses)를 곱한다. 품목군별·합계 모두 100원 단위.
 */
export function charyeCost(input = {}) {
  const x = clampInputs(input);
  if (!x.groups.length) return { ...x, error: "품목군을 하나 이상 고르세요." };
  const scale = x.people / SURVEY.basePeople;
  const rows = GROUPS.filter((g) => x.groups.includes(g.id)).map((g) => ({
    id: g.id, label: g.label, examples: g.examples,
    market: round100(g.market * scale * x.houses),
    mart: round100(g.mart * scale * x.houses),
  }));
  const market = round100(GROUPS.filter((g) => x.groups.includes(g.id)).reduce((s, g) => s + g.market, 0) * scale * x.houses);
  const mart = round100(GROUPS.filter((g) => x.groups.includes(g.id)).reduce((s, g) => s + g.mart, 0) * scale * x.houses);
  const diff = mart - market;
  const cheaper = diff > 0 ? "market" : diff < 0 ? "mart" : "same";
  const pct = Math.max(market, mart) ? Math.round((Math.abs(diff) / Math.max(market, mart)) * 1000) / 10 : 0;
  // 장보는 곳마다 품목군별로 더 싼 쪽만 골라 산다고 볼 때(참고)
  const mix = round100(GROUPS.filter((g) => x.groups.includes(g.id)).reduce((s, g) => s + Math.min(g.market, g.mart), 0) * scale * x.houses);
  return { ...x, scale, rows, market, mart, diff, cheaper, pct, mix, allGroups: x.groups.length === GROUPS.length };
}

/** 원 → "18만 5,300원" */
export function formatWon(n) {
  const v = Math.round(Number(n) || 0);
  const man = Math.floor(v / 10000), rest = v % 10000;
  if (!man) return `${rest.toLocaleString("ko-KR")}원`;
  return rest ? `${man.toLocaleString("ko-KR")}만 ${rest.toLocaleString("ko-KR")}원` : `${man.toLocaleString("ko-KR")}만 원`;
}

/** 세뱃돈 계산기의 '차례·선물비(만 원)' 칸에 넣을 값: 만 원 단위 올림 */
export const toManwonCeil = (won) => Math.ceil((Number(won) || 0) / 10000);

// 공유 글 한 줄 (합계만, 주소는 붙이지 않는다)
export const shareText = (r) => `2027 설 차례상 장보기 추정 ${r.people}인${r.houses > 1 ? ` 상 ${r.houses}번` : ""}${r.allGroups ? "" : " 일부 품목"}: 전통시장 ${formatWon(r.market)}, 대형마트 ${formatWon(r.mart)} (2026 설 조사 기준).`;
