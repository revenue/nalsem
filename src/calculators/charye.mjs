// 생활비: 2027 설 차례상 비용 계산기. 계산은 docs/assets/charye-calc.js, 화면은 docs/assets/charye-ui.js.
// 가격은 aT 2026 설 조사(4인 기준) 품목군 금액. 2027 조사는 2026-12-21 현재 없음 → 2027년 1월 aT 발표 뒤 GROUPS·카드 문구·시험을 갱신한다.
// 입력값(인원·선택)은 주소·통계·저장소에 넣지 않는다.
import { ARROW } from "../layout.mjs";
import { pickCard } from "../affiliate.mjs";
import { charyeCost, formatWon, GROUPS, SURVEY, REF_SURVEY, EXAMPLE, MAX_PEOPLE } from "../../docs/assets/charye-calc.js";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const W = formatWon;

// ── 쿠팡 묶음: 저장소에 이미 있는 설 시즌 간편 링크만 재사용(2026-11-26 생성, /sebaetdon/·/holiday-leave/와 같은 링크). 새 링크는 만들지 않았다.
// 클릭은 pickCard의 data-aff-pick → 공용 calc.js가 affiliate_click(계산기·단축 코드·플랫폼)으로 보낸다.
export const PICKS = [
  { label: "양가 방문 선물", items: [{ url: "https://link.coupang.com/a/iYxOMGcj2y", name: "설 선물세트 (쿠팡 검색 결과)" }] },
  { label: "부모님 용돈", items: [{ url: "https://link.coupang.com/a/iYxNTzTdvw", name: "용돈 박스 (쿠팡 검색 결과)" }] },
  { label: "세뱃돈", items: [{ url: "https://link.coupang.com/a/iYxLX4Cxj2", name: "세뱃돈 봉투 (쿠팡 검색 결과)" }] },
];
const AFF = pickCard({
  title: "장보기 말고 같이 챙길 설 준비물",
  intro: "차례 음식 재료는 시장·마트에서 사고, 양가에 가져갈 선물과 봉투는 미리 둘러보세요.",
  groups: PICKS,
  note: "가격과 재고는 쿠팡에서 수시로 바뀝니다. 날셈은 상품을 팔거나 추천 순위를 매기지 않습니다.",
});

const groupChecks = GROUPS.map((g) => `<label><input type="checkbox" data-group="${g.id}" checked> ${g.label} <small class="note">${g.examples}</small></label>`).join("");
const FORM = `<form id="cyf" autocomplete="off" novalidate>
  <p class="note">2027 설날은 2월 7일(일), 연휴는 2월 6일(토)~9일(화)이에요.</p>
  <div class="field"><label for="cy-people">차례 음식 먹을 인원</label><div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="명"><input id="cy-people" type="text" inputmode="numeric" autocomplete="off" placeholder="4"></div></div><p class="help">조사는 4인 가족 기준이에요. 1~${MAX_PEOPLE}명, 빈칸은 4명으로 계산해요.</p></div>
  <div class="field"><label id="cy-houses-l">차리는 상</label><div class="seg" id="cy-houses" role="group" aria-labelledby="cy-houses-l"><button type="button" data-v="1" aria-pressed="true">1번</button><button type="button" data-v="2" aria-pressed="false">2번 (양가)</button><button type="button" data-v="3" aria-pressed="false">3번</button></div><p class="help">양가에서 각각 장을 보면 2번을 고르세요.</p></div>
  <fieldset class="tx-group"><legend>살 품목군 (가짓수)</legend><div class="tx-checks">${groupChecks}</div><p class="help">이미 있는 것(예: 집에서 담근 나물, 선물 받은 과일)은 빼세요.</p></fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button><button class="btn btn-ghost btn-sm" type="button" id="cy-example"><iconify-icon icon="solar:magic-stick-3-linear"></iconify-icon> 6인 예시</button></div>
  <p class="note tx-privacy">입력한 인원과 선택은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

const base = charyeCost({ people: 4 });
const ex = charyeCost(EXAMPLE);
const SRC = `${SURVEY.name}(${SURVEY.basis}), ${SURVEY.reported}`;
const groupTable = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>품목군</th><th>전통시장</th><th>대형마트</th></tr></thead><tbody>${GROUPS.map((g) => `<tr><td>${g.label}<br><small>${g.examples}</small></td><td>${W(g.market)}</td><td>${W(g.mart)}</td></tr>`).join("")}<tr><td><b>합계 (4인)</b></td><td><b>${W(SURVEY.total.market)}</b></td><td><b>${W(SURVEY.total.mart)}</b></td></tr></tbody></table></div>`;
const fruitCheaperAtMart = GROUPS.filter((g) => g.mart < g.market).map((g) => g.label);

const INFO = [
  card("2027 설 차례상 비용, 얼마 드나요?", UL([
    `<b>2027년 설 조사는 아직 발표되지 않았어요.</b> 이 페이지는 2026년 설 조사 기준이고, 2027년 조사가 나오면 갱신해요.`,
    `aT 2026년 설 조사에서 4인 가족 차례상은 전통시장 <b>${W(SURVEY.total.market)}</b>, 대형유통업체 <b>${W(SURVEY.total.mart)}</b>이었어요.`,
    `전통시장이 ${W(SURVEY.total.mart - SURVEY.total.market)} 덜 들었어요(대형마트 대비 약 ${Math.round(((SURVEY.total.mart - SURVEY.total.market) / SURVEY.total.mart) * 100)}%).`,
    `다만 ${fruitCheaperAtMart.join("·")}은 대형마트가 더 쌌어요. 품목군마다 싼 곳에서 사면 4인 기준 ${W(base.mix)}이에요.`,
  ]), SRC),
  card("2026 설 품목군별 금액은 얼마였나요?", P("aT가 조사한 24개 품목을 품목군으로 묶은 금액이에요. 계산기는 이 표를 인원과 상 수에 맞춰 환산해요.") + groupTable, SRC),
  card("조사마다 금액이 왜 다른가요?", UL([
    `${REF_SURVEY.name}에서는 4인 기준 전통시장 약 ${W(REF_SURVEY.total.market)}, 대형마트 약 ${W(REF_SURVEY.total.mart)}이었어요.`,
    "조사 기관마다 품목 수, 품목별 양과 등급, 조사 날짜가 달라서 금액이 차이 나요. 이 계산기는 품목군별 금액이 공개된 aT 조사를 써요.",
    "어느 조사에서든 전통시장이 대형마트보다 적게 들었어요.",
  ]), `${REF_SURVEY.name}, ${REF_SURVEY.reported}`),
  card(`${ex.people}인 가족이 상을 ${ex.houses}번 차리면 얼마인가요?`, UL([
    `전통시장 ${W(ex.market)}, 대형마트 ${W(ex.mart)} (4인 금액 × ${ex.people}/4)`,
    `품목군마다 싼 곳에서 사면 ${W(ex.mix)}`,
    `양가에서 상을 두 번 차리면 두 배로 잡으세요.`,
  ])),
  AFF,
  card("설에 나갈 돈 전체는 어떻게 계산하나요?", UL([
    `차례상 비용은 설 지출의 일부예요. <a href="/sebaetdon/">2027 설 세뱃돈 계산기</a>에서 세뱃돈·부모님 용돈·귀성 교통비와 함께 '차례·선물비' 칸에 넣으면 설에 나갈 돈 전체가 나와요.`,
    `연휴(2월 6~9일)에 연차를 붙여 길게 쉬려면 <a href="/holiday-leave/">연차 황금연휴 계산기</a>를, 연휴 날짜와 귀성 계획은 <a href="/seollal-2027/">2027 설 연휴 계산</a>을 보세요.`,
  ])),
  card("차례상 비용은 어떻게 계산하나요?", UL([
    "품목군 금액(4인 기준) × (인원 ÷ 4) × 차리는 상 수. 품목군별·합계 모두 100원 단위로 반올림해요.",
    "고르지 않은 품목군은 빼고 더해요.",
    "'품목군마다 싼 곳'은 품목군별로 전통시장과 대형마트 중 싼 금액만 더한 값이에요.",
    "인원에 단순 비례한 추정이라, 품목 수가 그대로인 상에서는 인원이 많을수록 실제보다 크게 나올 수 있어요.",
  ])),
  card("이 금액은 정확한가요?", UL([
    "<b>참고용 추정이에요.</b> 실제 가격은 지역·가게·날짜·상 차림에 따라 달라요.",
    "날셈은 정부·aT 공식 사이트가 아니에요. 공개된 조사 보도를 옮겨 계산해요.",
    "2027년 1월 aT 설 차례상 비용 조사가 나오면 금액을 바꿔요.",
  ])),
].join("");

export const charye = [
  {
    slug: "charye-cost", cat: "bill", title: "2027 설 차례상 비용 계산기", short: "인원·품목군별 전통시장·대형마트 차례상 비용",
    lede: `차례 음식 먹을 인원과 차리는 상 수, 살 품목군을 고르면 aT 설 차례상 비용 조사(2026년 설, 4인 기준) 금액으로 전통시장과 대형마트 장보기 비용을 계산해요. 2027년 조사가 나오면 갱신해요.`,
    description: `2027 설 차례상 비용 계산기. 인원·상 수·품목군을 고르면 aT 2026 설 조사 기준(4인 전통시장 ${W(SURVEY.total.market)}, 대형마트 ${W(SURVEY.total.mart)})으로 전통시장과 대형마트 차례상 비용을 계산합니다. 2027 설 연휴 2월 6~9일.`,
    keys: ["차례상 비용", "2027 차례상 비용", "설 차례상 비용", "차례상 비용 계산기", "설 장보기 비용", "차례상 전통시장 대형마트", "설 제수용품 가격", "차례상 가격", "설 명절 장보기", "차례상 비용 4인"],
    og: { image: "/assets/og/charye-cost.png", alt: `2027 설 차례상, 장보기 얼마나 들까? 4인 전통시장 ${W(SURVEY.total.market)}, 대형마트 ${W(SURVEY.total.mart)} (aT 2026 설 조사)` },
    form: FORM, modules: ["charye-ui.js"], related: ["sebaetdon", "seollal-gift-2027", "holiday-leave", "seollal-2027", "holidays"],
    info: INFO,
  },
];
