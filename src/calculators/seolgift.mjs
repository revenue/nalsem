// 생활비: 2027 설 선물, 받는 사람별 얼마가 적당할까 (설 선물 예산 계산기). 계산은 docs/assets/seolgift-calc.js, 화면은 docs/assets/seolgift-ui.js.
// 받는 사람별 적정 금액을 나눈 공개 조사는 2026-12-21 현재 찾지 못해, 확인한 조사·법령 수치만 보여 주고 금액은 사용자가 정한다.
// 입력값(인원·금액)은 주소·통계·저장소에 넣지 않는다.
import { ARROW } from "../layout.mjs";
import { pickCard } from "../affiliate.mjs";
import { ROLES, KINDS, PERIOD, LIMITS, BASE_DATE, MAX_COUNT, giftBudget, EXAMPLE, formatManwon } from "../../docs/assets/seolgift-calc.js";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const M = formatManwon;
const md = (ymd) => `${Number(ymd.slice(5, 7))}월 ${Number(ymd.slice(8))}일`;

const SRC = {
  law: "부정청탁 및 금품등 수수의 금지에 관한 법률 시행령 [별표 1](국가법령정보센터), 법제처 찾기쉬운 생활법령정보 '예외적으로 허용되는 금품 등' (${BASE_DATE} 확인)".replace("${BASE_DATE}", BASE_DATE),
  at: "aT 2025 설 성수품·선물세트 구매의향 조사(2024년 12월 3~8일, 3,000여 명), CEO스코어데일리 2025-01-10 보도",
  kakao: "카카오페이 송금봉투 분석·당근 설문, 파이낸셜뉴스 2025-01-24 보도",
  pre: "이마트·롯데마트 2027 설 사전예약 보도, koreancenter.or.kr 2026-12-15",
};

// ── 쿠팡 묶음: 저장소에 이미 있는 설 시즌 간편 링크만 재사용(2026-11-26 생성, /sebaetdon/·/charye-cost/와 같은 링크). 새 링크는 만들지 않았다.
export const PICKS = [
  { label: "부모님·어른 선물", items: [{ url: "https://link.coupang.com/a/iYxOMGcj2y", name: "설 선물세트 (쿠팡 검색 결과)" }] },
  { label: "부모님 용돈", items: [{ url: "https://link.coupang.com/a/iYxNTzTdvw", name: "용돈 박스 (쿠팡 검색 결과)" }] },
  { label: "조카·아이", items: [{ url: "https://link.coupang.com/a/iYxLX4Cxj2", name: "세뱃돈 봉투 (쿠팡 검색 결과)" }] },
];
const AFF = pickCard({
  title: "설 선물·용돈 준비물 둘러보기",
  intro: "금액을 정했다면 선물세트와 용돈 박스, 세뱃돈 봉투를 미리 둘러보세요.",
  groups: PICKS,
  note: "가격과 재고는 쿠팡에서 수시로 바뀝니다. 날셈은 상품을 팔거나 추천 순위를 매기지 않습니다.",
});

const num = (id, unit, label, mode = "numeric") => `<div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="${unit}"><input id="${id}" type="text" inputmode="${mode}" autocomplete="off" placeholder="0" aria-label="${label}"></div></div>`;
const roleRow = (r) => `<fieldset class="tx-group"><legend>${r.label}</legend><div class="form-row cols-2">
    <div class="field"><label for="sg-${r.id}-n">인원</label>${num(`sg-${r.id}-n`, r.unit, `${r.label} 인원`)}</div>
    <div class="field"><label for="sg-${r.id}-a">1인 금액</label>${num(`sg-${r.id}-a`, "만 원", `${r.label} 1인 금액`, "decimal")}</div>
  </div>${r.gov ? `<div class="form-row cols-2"><label><input type="checkbox" id="sg-${r.id}-gov"> 받는 사람이 공무원·교사·언론인 등</label><div class="field"><label for="sg-${r.id}-kind">선물 종류</label><select id="sg-${r.id}-kind">${KINDS.map((k) => `<option value="${k.value}">${k.label}</option>`).join("")}</select></div></div>` : ""}</fieldset>`;
const FORM = `<form id="sgf" autocomplete="off" novalidate>
  <p class="note">2027 설날은 2월 7일(일)이에요. 가격 기준일 ${BASE_DATE}.</p>
  ${ROLES.map(roleRow).join("\n  ")}
  <div class="field"><label for="sg-date">선물 주는 날 (공무원 등 상한 확인용)</label><input id="sg-date" type="date" min="2026-12-01" max="2027-03-31"><p class="help">비우면 오늘 날짜로 봐요. 인원은 칸마다 최대 ${MAX_COUNT}까지예요.</p></div>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button><button class="btn btn-ghost btn-sm" type="button" id="sg-example"><iconify-icon icon="solar:magic-stick-3-linear"></iconify-icon> 예시로 채우기</button></div>
  <p class="note tx-privacy">입력한 인원과 금액은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

const ex = giftBudget(EXAMPLE);
const refTable = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>받는 사람</th><th>참고할 수 있는 수치</th></tr></thead><tbody>
<tr><td>부모님 (양가)</td><td>2024 설 부모님 용돈 평균 약 20만 원(카카오페이 송금봉투), 부모님 용돈으로 30만 원을 고른 사람 31%(당근 설문)</td></tr>
<tr><td>친척 어른·시부모·처가</td><td>따로 나눈 조사 없음. 아래 선물세트 개당 가격대를 참고</td></tr>
<tr><td>직장 상사·동료, 거래처</td><td>받는 사람이 공무원·교사·언론인 등이면 법정 상한: 일반 선물 ${LIMITS.other}만 원, 농수산물·가공품 ${LIMITS.agri}만 원(${md(PERIOD.from)}~${md(PERIOD.to)} ${LIMITS.agriHoliday}만 원)</td></tr>
<tr><td>조카·아이</td><td>조카 용돈으로 5만 원을 고른 사람 38%(당근 설문). 나이대별 금액은 세뱃돈 계산기에</td></tr>
<tr><td>선물세트 1개</td><td>개당 5만 원 이하를 사겠다는 응답 43%, 선물세트 예산 평균 19만 원(aT 2025 설 조사, 2027 조사 아님)</td></tr>
</tbody></table></div>`;

const INFO = [
  card("2027 설 선물, 받는 사람별 얼마가 적당한가요?", P(`<b>받는 사람별로 금액을 나눠 낸 공개 조사는 찾지 못했어요</b>(${BASE_DATE} 기준). 그래서 정답 금액 대신 확인한 조사와 법령 수치를 모았어요. 계산기에 내 금액을 넣어 합계를 보세요.`) + refTable, `${SRC.kakao} / ${SRC.at} / ${SRC.law}`),
  card("공무원·교사에게 주는 설 선물은 얼마까지인가요?", UL([
    `청탁금지법 시행령 별표 1의 선물 상한은 <b>${LIMITS.other}만 원</b>이에요.`,
    `농수산물과 농수산가공품(원료의 50% 넘게 농수산물), 그 상품권은 <b>${LIMITS.agri}만 원</b>이고, 설날 전 24일부터 설날 후 5일까지는 <b>${LIMITS.agriHoliday}만 원</b>이에요. 2027 설은 <b>${md(PERIOD.from)}~${md(PERIOD.to)}</b>이에요.`,
    "현금, 유가증권, 백화점·온누리·지역사랑·문화상품권 같은 금액상품권은 선물로 줄 수 없어요.",
    "상한 안이라도 사교·의례 목적이 아니면 허용되지 않을 수 있어요. 애매하면 받는 분 소속 기관에 확인하세요.",
  ]), SRC.law),
  card("2027 설 선물세트는 어떤 가격대가 많나요?", UL([
    "이마트·롯데마트의 2027 설 사전예약은 2026년 12월 17일부터 2027년 1월 27일까지예요.",
    "롯데마트는 설 선물세트 중 5만 원 미만 세트 비중이 평균 67%라고 밝혔고, 이마트는 축산 세트 5만~10만 원대 구색을 지난해보다 20% 늘렸어요.",
    "aT의 2025 설 조사(2024년 12월 조사, 2027 조사 아님)에서도 선물세트 개당 5만 원 이하를 사겠다는 응답이 43%로 가장 많았어요. 사고 싶은 세트는 과일 혼합, 사과, 소고기, 귤, 배 순이었어요.",
  ]), `${SRC.pre} / ${SRC.at}`),
  AFF,
  card(`예시: 부모님 2분, 상사 1명, 조카 3명이면 얼마인가요?`, UL([
    `부모님 2분 × 20만 원(카카오페이 평균) = ${M(40)}`,
    `직장 상사 1명 × 5만 원 = ${M(5)} (공무원 등이고 농수산물이면 ${md(PERIOD.from)}~${md(PERIOD.to)} 상한 ${LIMITS.agriHoliday}만 원 안)`,
    `조카 3명 × 5만 원(당근 설문 38%가 고른 금액) = ${M(15)}`,
    `합계 <b>${M(ex.total)}</b>`,
  ])),
  card("설에 나갈 돈 전체는 어떻게 계산하나요?", UL([
    `선물·용돈 합계를 <a href="/sebaetdon/">2027 설 세뱃돈 계산기</a>의 '차례·선물비' 칸에 넣으면 세뱃돈·귀성 교통비와 함께 설 지출 전체가 나와요. 부모님 용돈·조카 세뱃돈을 여기서 이미 더했다면 그쪽 인원에서는 빼야 두 번 더해지지 않아요.`,
    `차례 음식 장보기는 <a href="/charye-cost/">2027 설 차례상 비용 계산기</a>, 연휴 날짜는 <a href="/seollal-2027/">2027 설 연휴 계산</a>, 연차 붙여 쉬는 법은 <a href="/holiday-leave/">연차 황금연휴 계산기</a>에서 보세요.`,
  ])),
  card("이 수치는 정확한가요?", UL([
    `<b>참고용이에요.</b> 조사 수치는 각 기관이 발표한 시점 기준이고, 가격 기준일은 ${BASE_DATE}이에요.`,
    "날셈은 정부·법률 상담 사이트가 아니에요. 법령 원문과 공개 보도를 옮겨 정리했어요.",
    "2027 설 무렵 새 조사가 나오면 수치를 바꿔요.",
  ])),
].join("");

export const seolgift = [
  {
    slug: "seollal-gift-2027", cat: "bill", title: "2027 설 선물, 받는 사람별 얼마가 적당할까", short: "부모님·상사·거래처·조카 선물 예산과 청탁금지법 상한",
    lede: `부모님·친척 어른·직장 상사·거래처·조카별로 인원과 1인 금액을 넣으면 설 선물·용돈 합계를 계산하고, 받는 사람이 공무원·교사 등이면 청탁금지법 선물 상한(2027 설 기간 ${md(PERIOD.from)}~${md(PERIOD.to)} 농수산물 ${LIMITS.agriHoliday}만 원)을 넘는지 알려 줘요. 가격 기준일 ${BASE_DATE}.`,
    description: `2027 설 선물 예산 계산기. 받는 사람별 인원·금액으로 합계를 내고, 공무원 등에게 주는 선물은 청탁금지법 상한(일반 ${LIMITS.other}만 원, 농수산물 ${LIMITS.agri}만 원·설 기간 ${LIMITS.agriHoliday}만 원)을 확인합니다. 부모님 용돈 평균 약 20만 원(카카오페이 2024 설), 선물세트 개당 5만 원 이하 43%(aT 2025 설 조사).`,
    keys: ["설 선물 얼마", "설 선물 가격대", "2027 설 선물", "부모님 설 선물 금액", "직장 상사 설 선물", "거래처 설 선물", "김영란법 설 선물", "청탁금지법 명절 선물 30만원", "설 선물 예산", "시댁 처가 설 선물"],
    og: { image: "/assets/og/seollal-gift-2027.png", alt: `2027 설 선물, 누구에게 얼마가 적당할까? 부모님 용돈 평균 약 20만 원 (카카오페이 2024 설)` },
    form: FORM, modules: ["seolgift-ui.js"], related: ["sebaetdon", "charye-cost", "seollal-2027", "holiday-leave"],
    info: INFO,
  },
];
