// 생활비: 2027 설 세뱃돈 계산기. 토스 미니앱 '설날 세뱃돈 계산기'(본부 저장소 ventures/sebaetdon/)의 웹판.
// 계산은 docs/assets/sebaetdon-calc.js(토스 앱과 같은 표·규칙)가, 화면은 docs/assets/sebaetdon-ui.js가 한다. 예시 카드 숫자는 빌드 때 엔진으로 계산한다.
// 입력값(인원·금액)은 주소·통계·저장소에 넣지 않는다.
import { ARROW } from "../layout.mjs";
import { sebaetdon, AGE_GROUPS, LEVELS, KID_AMOUNTS, ADULT_AMOUNTS, REPORTED_RANGES, REPORTED_SOURCE, inReportedRange, SOURCES, EXAMPLE, HOLIDAY_TEXT, formatManwon, budgetMessage, MAX_KIDS_PER_GROUP, MAX_ADULTS } from "../../docs/assets/sebaetdon-calc.js";

const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
const P = (s) => `<p>${s}</p>`;
const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const M = formatManwon;

// ── 제휴 링크 묶음 (페이지당 1곳) ─────────────
// 근거: 본부 저장소 ops/operating-policy.md 5장(시즌 상품: 설 선물), research/제휴플랫폼_국내_2026-11-26.md.
// 쿠팡 검색 결과 링크(상품을 고르지 않고 가격을 저장·표시하지 않는다). url이 빈 항목은 내지 않고, 모두 비면 묶음 전체를 내지 않는다.
// 대가 문구는 묶음 맨 위에 확정 표현으로 쓴다. <aside>로 감싸 FAQ 구조화 데이터(layout.mjs faqOf)에 들어가지 않게 한다.
// 클릭은 화면 스크립트가 affiliate_click(계산기·항목 id·플랫폼)만 보낸다.
export const AFF = {
  title: "설 준비물 찾아보기",
  items: [
    // 2026-11-26 쿠팡 파트너스 간편 링크로 만듦, curl -I 로 q=세뱃돈봉투·용돈박스·설 선물세트와 AF 태그 확인
    { id: "envelope", name: "세뱃돈 봉투", note: "쿠팡 검색 결과", url: "https://link.coupang.com/a/iYxLX4Cxj2" },
    { id: "money-box", name: "용돈 박스 (부모님 용돈)", note: "쿠팡 검색 결과", url: "https://link.coupang.com/a/iYxNTzTdvw" },
    { id: "gift-set", name: "설 선물세트 (귀성·부모님 선물)", note: "쿠팡 검색 결과", url: "https://link.coupang.com/a/iYxOMGcj2y" },
  ],
};
export const AFF_DISC = "이 영역의 링크로 구매하면 날셈이 판매 수수료를 받습니다. 구매 가격은 같습니다. 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
export function affBox() {
  const list = AFF.items.filter((x) => x.url);
  if (!list.length) return "";
  return `<aside class="card bz wd-aff" aria-label="광고: ${AFF.title}"><p class="wd-aff-disc"><b>광고</b> ${AFF_DISC}</p><h2>${AFF.title}</h2><ul class="wd-aff-list">${list.map((x) => `<li><a href="${x.url}" target="_blank" rel="sponsored nofollow noopener" data-aff-link data-aff-id="${x.id}" data-aff-net="coupang">${x.name}</a><small>${x.note}</small></li>`).join("")}</ul><p class="wd-aff-note">가격과 재고는 쿠팡에서 확인하세요. 날셈은 상품을 팔거나 추천 순위를 매기지 않습니다.</p></aside>`;
}

// ── 입력 양식 ─────────────
const unitInput = (attr, unit, { value = "", ph = "", label = "" } = {}) => `<div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="${unit}"><input ${attr} type="text" inputmode="numeric" autocomplete="off"${value !== "" ? ` value="${value}"` : ""}${ph ? ` placeholder="${ph}"` : ""}${label ? ` aria-label="${label}"` : ""}></div></div>`;
const field = (id, label, input, help = "") => `<div class="field"><label for="${id}">${label}</label>${input}${help ? `<p class="help">${help}</p>` : ""}</div>`;
const seg = (id, label, opts, sel, help = "") => `<div class="field"><label id="${id}-l">${label}</label><div class="seg" id="${id}" role="group" aria-labelledby="${id}-l">${opts.map((o) => `<button type="button" data-v="${o.value}" aria-pressed="${o.value === sel}">${o.label}</button>`).join("")}</div>${help ? `<p class="help">${help}</p>` : ""}</div>`;

// 결과 화면 아래 맥락형 제휴 줄(봉투 매수 안내 + 기존 봉투·용돈 박스 링크). 링크는 위 AFF에서만 가져온다(새로 만들지 않음).
const affUrl = (id) => (AFF.items.find((x) => x.id === id) || {}).url || "";
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
// 대가 문구를 링크보다 먼저 둔다(페이지에서 대가 문구가 쿠팡 주소보다 앞에 오게).
const RESULT_AFF = `data-aff-disc="${attr(AFF_DISC)}" data-aff-envelope="${attr(affUrl("envelope"))}" data-aff-money-box="${attr(affUrl("money-box"))}"`;

const FORM = `<form id="sbf" autocomplete="off" novalidate ${RESULT_AFF}>
  <p class="note" id="sb-dday" aria-live="polite">2027 설날은 2월 7일(일)이에요.</p>
  <fieldset class="tx-group"><legend>세뱃돈 줄 아이 (나이대별 인원)</legend>
    <div class="form-row cols-3">
      ${AGE_GROUPS.map((g) => field(`sb-${g.id}`, g.label, unitInput(`id="sb-${g.id}" data-kid="${g.id}"`, "명", { ph: "0" }))).join("\n      ")}
    </div>
    <p class="help">나이대마다 최대 ${MAX_KIDS_PER_GROUP}명까지 넣을 수 있어요. 빈칸은 0명이에요.</p>
  </fieldset>
  <fieldset class="tx-group"><legend>용돈 드릴 어른</legend>
    ${field("sb-adults", "부모님·어른 수", unitInput(`id="sb-adults"`, "분", { ph: "0" }), `양가 부모님, 조부모님처럼 용돈 봉투를 따로 드릴 분 수예요. 최대 ${MAX_ADULTS}분이에요.`)}
  </fieldset>
  ${seg("sb-level", "금액 기준", LEVELS, "normal", "보통 금액은 모두 2026년 설 보도에 정리된 나이대별 범위(일반적 관행, 공식 통계 아님) 안에 있어요. 아래 '나이대별 세뱃돈' 표에서 범위와 같이 볼 수 있어요.")}
  <fieldset class="tx-group"><legend>선택 입력 (만 원)</legend>
    <div class="form-row cols-3">
      ${field("sb-budget", "세뱃돈 예산", unitInput(`id="sb-budget"`, "만 원", { ph: "예: 30" }), "넣으면 이 안에 맞춰 1인 금액을 다시 나눠요.")}
      ${field("sb-travel", "귀성 교통비", unitInput(`id="sb-travel"`, "만 원", { ph: "예: 12" }), "기름값·통행료·기차표")}
      ${field("sb-gifts", "차례·선물비", unitInput(`id="sb-gifts"`, "만 원", { ph: "예: 30" }), "장보기·선물세트")}
    </div>
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계산${ARROW}</button><button class="btn btn-ghost btn-sm" type="button" id="sb-example"><iconify-icon icon="solar:magic-stick-3-linear"></iconify-icon> 예시로 채우기</button></div>
  <p class="note tx-privacy">입력한 인원과 금액은 이 브라우저 안에서만 계산해요. 어디에도 보내거나 저장하지 않아요.</p>
</form>`;

// ── 설명 카드 ─────────────
const ex = sebaetdon(EXAMPLE);
const exKids = ex.rows.map((r) => `${r.label} ${r.count}명`).join(", ");
// 2026-12-21: 나이대별 '2026 설 보도 범위'와 알뜰하게·보통·넉넉하게 금액을 한 표로. 보도 범위 밖인 칸은 *로 표시한다(조사 수치가 아님을 숨기지 않는다).
const range = (g) => { const [lo, hi] = REPORTED_RANGES[g]; return `${lo}만~${M(hi)}`; };
const amountTable = `<div class="tbl-wrap"><table class="tbl sb-range"><thead><tr><th>나이대</th>${LEVELS.map((l) => `<th>${l.label}</th>`).join("")}</tr></thead><tbody>${AGE_GROUPS.map((g) => `<tr><td>${g.label}<br><small>보도 ${range(g.id)}</small></td>${LEVELS.map((l) => `<td style="white-space:nowrap">${M(KID_AMOUNTS[g.id][l.value])}${inReportedRange(g.id, l.value) ? "" : "*"}</td>`).join("")}</tr>`).join("")}<tr><td>부모님·어른 (1분)<br><small>보도 범위 없음</small></td>${LEVELS.map((l) => `<td style="white-space:nowrap">${M(ADULT_AMOUNTS[l.value])}</td>`).join("")}</tr></tbody></table></div>`;
const OUT_OF_RANGE = AGE_GROUPS.flatMap((g) => LEVELS.filter((l) => !inReportedRange(g.id, l.value)).map((l) => `${g.label} ${l.label} ${M(KID_AMOUNTS[g.id][l.value])}`));

const INFO = [
  affBox(),
  card("2027년 설 연휴는 언제인가요?", UL([
    `설날은 <b>2027년 2월 7일(일)</b>이에요. 연휴는 ${HOLIDAY_TEXT}이라 4일 쉬어요.`,
    "설날이 일요일과 겹쳐서 연휴 다음 평일인 2월 9일(화)이 대체공휴일이에요.",
    "세뱃돈 신권은 연휴 직전 주에 은행 창구가 붐비니 미리 준비하는 편이 편해요.",
  ]), "한국천문연구원 월력 자료 2027, 관공서의 공휴일에 관한 규정"),
  card("나이대별 세뱃돈, 알뜰·보통·넉넉하게 얼마씩인가요?", P(`나이대마다 2026년 설 보도에 정리된 범위(작은 글씨)와 이 계산기의 알뜰하게·보통·넉넉하게 금액을 같이 적었어요. 정답이 아니라 참고값이에요. <b>이 범위는 공식 통계가 아니에요.</b> 기사가 어느 기관의 몇 명 조사인지 밝히지 않아, 흔히 주고받는 금액(일반적 관행)을 정리한 것으로 보는 편이 맞아요. 보도는 미취학과 초등 저학년을 1만~3만 원, 중학생과 고등학생을 5만~10만 원으로 묶어 적었어요.`) + amountTable + UL([
    "<b>보통</b> 금액은 모두 보도 범위 안에 있어요. 2024년 설 중고생 평균 7.4만 원(카카오페이 송금봉투)과 중고생 적정액 투표 1위 5만 원(카카오페이 투표)도 같이 봤어요.",
    `<b>*</b> 표시는 보도 범위 밖이에요(${OUT_OF_RANGE.join(", ")}). 형편에 맞게 고를 수 있게 계산기가 둔 값이고, 조사에서 나온 숫자가 아니에요.`,
    "부모님·어른 용돈은 이 보도에 범위가 없어요. 보통 20만 원은 카카오페이 송금봉투 평균(약 20만 원), 넉넉하게 30만 원은 당근 설문에서 가장 많이 고른 금액이에요. 알뜰하게 10만 원은 계산기가 둔 값이에요.",
  ]), [REPORTED_SOURCE, ...SOURCES.slice(0, 3)].join(" / ")),
  card("초등학생 세뱃돈은 얼마가 적당한가요?", UL([
    `2026년 설 보도에 정리된 일반적 범위(공식 통계 아님)로는 <b>초등 1~3학년은 ${range("elementaryLow")}</b>, <b>초등 4~6학년은 ${range("elementaryHigh")}</b>이에요.`,
    `이 계산기의 '보통'은 초등 1~3학년 ${M(KID_AMOUNTS.elementaryLow.normal)}, 4~6학년 ${M(KID_AMOUNTS.elementaryHigh.normal)}으로 범위의 위쪽 끝이에요. 조카가 여럿이면 '알뜰하게'(${M(KID_AMOUNTS.elementaryLow.thrifty)}·${M(KID_AMOUNTS.elementaryHigh.thrifty)})로 합계를 먼저 비교해 보세요.`,
    "정해진 금액은 없어요. 형제·사촌끼리 나이대별 금액을 미리 맞춰 두면 아이들끼리 비교할 일이 줄어요.",
  ]), REPORTED_SOURCE),
  card(`예시: 아이 ${ex.kidsCount}명, 부모님 ${ex.adults}분`, P(`${exKids}에게 '보통' 기준으로 주고, 부모님 두 분께 용돈을 드리고, 교통비 ${M(EXAMPLE.travel)}·차례·선물비 ${M(EXAMPLE.gifts)}을 넣었어요.`) + UL([
    `세뱃돈 ${M(ex.kidsTotal)} + 부모님 용돈 ${M(ex.adultTotal)} + 교통비 ${M(ex.travel)} + 차례·선물비 ${M(ex.gifts)} = <b>${M(ex.grandTotal)}</b>`,
    `신권은 5만 원권 ${ex.bills.fiveMan}장, 1만 원권 ${ex.bills.oneMan}장 (세뱃돈·용돈 봉투만 셈)`,
    `세뱃돈 예산을 ${M(EXAMPLE.budget)}으로 잡으면 1인 금액을 ${ex.budgetPlan.rows.map((r) => `${r.label} ${r.perPerson}만`).join(", ")} 원으로 줄여요. ${budgetMessage(ex.budgetPlan)}`,
  ])),
  // 2026-12-20: 출처를 확인한 평균 지출 수치가 없어 숫자 없이 항목만 적는다(평균·통계를 지어내지 않는다).
  card("설 총 지출은 세뱃돈만이 아니에요. 무엇을 같이 잡아야 하나요?", UL([
    "<b>세뱃돈</b>: 조카·자녀 나이대별 인원. 위 계산기에 넣으면 예산 안으로 1인 금액을 맞춰 줘요.",
    "<b>부모님·어른 용돈</b>: 양가 부모님, 조부모님처럼 봉투를 따로 드릴 분. 예산 맞추기에서 줄이지 않고 따로 더해요.",
    "<b>선물</b>: 양가 부모님·친척 댁에 가져갈 선물세트. 이 페이지 위 광고 묶음의 '설 선물세트' 링크에서 둘러볼 수 있어요.",
    "<b>귀성 교통비</b>: 기름값·고속도로 통행료·기차나 버스표, 오가는 길 식비. 왕복으로 잡아요.",
    "<b>차례 장보기</b>: 차례상·명절 음식 재료. 양가를 모두 들르면 두 번 나갈 수 있어요. 인원별 금액은 <a href=\"/charye-cost/\">2027 설 차례상 비용 계산기</a>에서 볼 수 있어요.",
    "선물·장보기는 '차례·선물비', 교통비는 '귀성 교통비' 칸에 넣으면 올해 설에 나갈 돈 전체가 한 번에 나와요.",
  ])),
  card("신권은 몇 장 바꿔야 하나요?", UL([
    "봉투마다 5만 원권을 먼저 넣고, 나머지를 1만 원권으로 채운다고 보고 장수를 세요. 7만 원이면 5만 원권 1장 + 1만 원권 2장이에요.",
    "봉투끼리 합치지 않아요. 3만 원 봉투 두 개는 5만 원권 없이 1만 원권 6장이 필요해요.",
    "명절 전에는 은행 창구에서 신권으로 바꾸려는 사람이 많아요. 교환 기간과 1인 한도는 은행·지점마다 달라서 미리 확인하세요.",
  ])),
  // 2026-12-20: 2027 설 교환 일정은 이날까지 한국은행 공고가 없어 2026 설 사례만 적는다(날짜를 지어내지 않는다).
  card("세뱃돈 신권은 어디서, 언제 바꾸나요?", UL([
    "한국은행 본부·지역본부 화폐 창구에서 설 전에 신권 교환을 받아요. 가까운 은행 지점에 신권이 있는지는 지점에 미리 물어보세요.",
    "2026년 설에는 한국은행 본점이 2월 4~13일, 다른 16개 지역본부가 2월 9~13일에 평일 오전 9시~오후 4시(점심시간 제외) 신권을 바꿔 줬어요.",
    "그때는 현금으로만 바꿀 수 있었고 카드·수표·계좌이체와 동전 교환은 안 됐어요. 1인 한도는 본부마다 달랐어요(5만 원권 기준 100만~200만 원).",
    "<b>2027년 설 교환 기간과 한도는 아직 발표되지 않았어요.</b> 한국은행과 거래 은행의 발표를 확인하세요.",
  ]), "이투데이 2026-02-04 보도(한국은행 2026 설 신권 교환 안내), 한국은행 화폐교환 안내(bok.or.kr)"),
  card("세뱃돈 봉투는 어떻게 쓰고 건네나요?", UL([
    "봉투 앞면에 받는 사람 이름과 덕담 한 줄을, 뒷면에 주는 사람 이름을 흔히 적어요. 아이가 여럿이면 봉투가 섞이지 않아 편해요.",
    "신권이 구겨지지 않게 지폐를 접지 않고 넣을 수 있는 크기의 봉투를 고르는 경우가 많아요.",
    "금액에 정해진 규칙은 없어요. 형제·사촌끼리 나이대별 금액을 미리 맞춰 두는 집도 있어요. 집안에서 정한 방식이 있으면 그걸 따르세요.",
  ])),
  // 2026-12-20: 법령 원문(law.go.kr 제46조 제5호)과 국세청 안내(세액계산 흐름도·항목별 설명)에서 확인한 내용만 쓴다.
  // '통상'의 금액 기준은 법에 숫자로 없으므로 금액을 지어내지 않는다.
  // 2026-12-21: law.go.kr 현행 본문 재확인 — 법 [시행 2025.10.1. 법률 제21065호] 제46조 제5호·제53조(직계존속 5천만, 미성년 2천만,
  // 4촌 이내 혈족·3촌 이내 인척 1천만, 10년 합산), 시행령 [시행 2026.10.1. 대통령령 제36741호] 제35조 제4항
  // ('해당 용도에 직접 지출한 것', 제3호 기념품·축하금·부의금 ... 통상 필요하다고 인정되는 금품). 예금·투자 줄은 이 '직접 지출' 문구에 근거하고 단정하지 않는다.
  card("세뱃돈에도 증여세가 붙나요?", UL([
    "상속세 및 증여세법은 사회통념상 인정되는 피부양자의 생활비·교육비 등에는 증여세를 매기지 않는다고 정해 두었어요(제46조). 같은 법 시행령 제35조는 축하금·기념품처럼 <b>통상 필요하다고 인정되는</b> 금품도 여기에 넣어요.",
    "어디까지가 '통상'인지는 법에 금액으로 정해져 있지 않아요. 주고받은 사람의 관계와 사정을 보고 판단해요. 흔히 주고받는 세뱃돈은 대개 비과세로 보는 편이에요.",
    "다만 시행령은 이 비과세를 <b>해당 용도에 직접 지출한 것</b>으로 정해 두었어요(제35조 제4항). 세뱃돈을 쓰지 않고 큰 금액으로 모아 아이 이름으로 예금하거나 투자하면 증여로 볼 수 있어요.",
    "비과세로 보지 않는 돈이라도 받는 사람이 10년 동안 받은 금액을 합쳐 증여재산공제를 빼 줘요. 부모·조부모 같은 직계존속에게 받으면 성년 5,000만 원, 미성년자 2,000만 원, 4촌 이내 혈족·3촌 이내 인척에게 받으면 1,000만 원까지예요(제53조).",
    "<b>일반적인 안내예요.</b> 큰 금액을 주고받거나 아이 이름으로 모아 둘 계획이면 국세청 국세상담센터(국번 없이 126)나 가까운 세무서에 먼저 물어보세요.",
  ]), "상속세 및 증여세법 <a href=\"https://www.law.go.kr/법령/상속세및증여세법/제46조\" rel=\"noopener\">제46조</a>·<a href=\"https://www.law.go.kr/법령/상속세및증여세법/제53조\" rel=\"noopener\">제53조</a>, 같은 법 시행령 <a href=\"https://www.law.go.kr/법령/상속세및증여세법시행령/제35조\" rel=\"noopener\">제35조</a>(국가법령정보센터 law.go.kr, 2026년 12월 21일 현행 본문 확인), 국세청 증여세 세액계산 흐름도·항목별 설명(nts.go.kr)"),
  card("이렇게 계산해요", UL([
    "세뱃돈 = 나이대별 1인 금액 × 인원. 금액은 위 표의 고른 기준 열을 써요.",
    "부모님 용돈 = 1분 금액 × 인원. 올해 설에 나갈 돈 = 세뱃돈 + 용돈 + 교통비 + 차례·선물비",
    "예산을 넣고 세뱃돈 합계가 예산을 넘으면, 1인 금액에 (예산 ÷ 합계)를 곱해 1만 원 단위로 내려요. 최소 1만 원이고, 나이가 많은 쪽이 어린 쪽보다 적어지지 않게 맞춰요. 남는 돈은 다시 나누지 않아요.",
    "부모님 용돈은 예산 맞추기에서 건드리지 않아요.",
  ])),
  card("이 페이지에 대해", UL([
    "<b>참고값이에요.</b> 집안마다 정한 금액이 있으면 그걸 따르세요.",
    "토스 앱에서도 같은 계산을 할 수 있어요. 토스에서 '설날 세뱃돈 계산기'를 검색하세요.",
    "2027년 1월 설 무렵 새 조사가 나오면 금액표를 다시 확인해요.",
  ])),
].join("");

export const sebaetdonCalc = [
  {
    slug: "sebaetdon", cat: "bill", title: "2027 설 세뱃돈 계산기", short: "조카 나이대별 세뱃돈·부모님 용돈과 설 지출 합계",
    lede: "세뱃돈 줄 아이를 나이대별로, 용돈 드릴 어른 수를 넣으면 보도된 조사 기준의 보통 금액으로 세뱃돈과 부모님 용돈 합계, 예산에 맞춘 1인 금액, 은행에서 바꿀 5만 원권·1만 원권 신권 장수를 계산해요. 귀성 교통비와 차례·선물비를 넣으면 올해 설에 나갈 돈 전체가 나와요.",
    description: `2027 설 세뱃돈 계산기. 미취학·초등·중고생·대학생 조카 인원과 부모님 수를 넣으면 나이대별 세뱃돈 보통 금액(미취학 2만, 초등 고학년 5만, 고등 7만, 대학생 10만 원)과 부모님 용돈 합계, 예산에 맞춘 금액, 신권 장수, 교통비·차례·선물비를 더한 설 지출을 계산합니다. 2027 설 연휴 2월 6~9일.`,
    keys: ["세뱃돈 계산기", "세뱃돈 얼마", "2027 세뱃돈", "조카 세뱃돈", "세뱃돈 시세", "부모님 설 용돈", "설 용돈 얼마", "세뱃돈 신권", "설날 지출", "세뱃돈 적정 금액"],
    og: { image: "/assets/og/sebaetdon.png", alt: `2027 설 세뱃돈, 얼마가 적당할까? 미취학 2만, 초등 고학년 5만, 고등 7만, 대학생 10만 원 (보도된 조사 참고값)` },
    form: FORM, modules: ["sebaetdon-ui.js"], related: ["charye-cost", "seollal-gift-2027", "seollal-2027", "holidays", "holiday-leave", "lunar-to-solar", "d-day", "saju-2027-career"],
    info: INFO,
  },
];
