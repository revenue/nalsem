// 급여·인건비: 알바 근로계약서 만들기(요일별 시간). 계산 docs/assets/work-contract-calc.js(급여 엔진 사용), 화면 work-contract-ui.js.
// 양식 문구는 근로기준법 제17조·기간제법 제17조가 정한 항목을 채우는 것이며 노무 상담·문서 대리를 하지 않는다.
import { ARROW } from "../layout.mjs";
import { gearCard, GEAR_DISCLOSURE } from "./pay-gear.mjs";
import { card, P, UL, a, numField, dateField, selField } from "./kit.mjs";
import { TEMPLATE } from "./alba.mjs";
const CHECKED = "2026-12-02";
const L = { b17: a("https://www.law.go.kr/법령/근로기준법/제17조", "근로기준법 제17조"), b54: a("https://www.law.go.kr/법령/근로기준법/제54조", "근로기준법 제54조"), g17: a("https://www.law.go.kr/법령/기간제및단시간근로자보호등에관한법률/제17조", "기간제법 제17조"), g6: a("https://www.law.go.kr/법령/기간제및단시간근로자보호등에관한법률/제6조", "기간제법 제6조"), b18: a("https://www.law.go.kr/법령/근로기준법/제18조", "근로기준법 제18조") };
const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const DEF = { 0: ["18:00", "22:00", 30], 2: ["18:00", "22:00", 30], 5: ["11:00", "20:00", 60] };
const dayRow = (d, i) => { const x = DEF[i]; return `<div class="wc-day" data-day="${i}"><label class="ck"><input type="checkbox" data-on${x ? " checked" : ""} aria-label="${d}요일 근무"> ${d}</label><input type="time" data-s value="${x ? x[0] : "10:00"}" aria-label="${d}요일 시작"><span>~</span><input type="time" data-e value="${x ? x[1] : "15:00"}" aria-label="${d}요일 끝"><div class="unit" data-unit="분"><input type="text" inputmode="numeric" maxlength="8" data-b value="${x ? x[2] : 30}" aria-label="${d}요일 휴게 분"></div></div>`; };
const txt = (id, label, ph = "") => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="text" autocomplete="off" maxlength="60" placeholder="${ph}"></div>`;
const FORM = `<form id="wc" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>요일별 근무시간</legend>
    <p class="help">일하는 요일을 켜고 시작·끝·휴게 시간을 넣으세요. 끝이 시작보다 빠르면 다음 날로 봐요.</p>
    <div class="wc-days">${DAYS.map(dayRow).join("")}</div>
    <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="wc-same">켠 요일을 모두 같은 시간으로</button></div>
    <div class="form-row cols-2">${selField("wc-rest", "주휴일", DAYS.map((d, i) => [i, `${d}요일`]), 6)}${selField("wc-shop", "매장 통상 근로일", [[5, "주 5일"], [6, "주 6일"]], 5)}</div>
    <label class="ck"><input type="checkbox" id="wc-five"> 상시 근로자가 5명 이상이에요</label>
  </fieldset>
  <fieldset class="tx-group"><legend>임금</legend>
    <div class="form-row cols-2">${numField("wc-wage", "시급", "원", "10,700", "2027년 최저임금은 10,700원이에요.")}${numField("wc-pay", "임금 지급일", "일", "10")}</div>
    <div class="form-row cols-2">${selField("wc-how", "지급 방법", [["bank", "통장 입금"], ["cash", "직접 지급"]], "bank")}${numField("wc-bonus", "상여금", "원", "")}</div>
    ${txt("wc-extra", "그 밖의 급여 (없으면 비워 두세요)", "식대 월 10만 원")}
  </fieldset>
  <fieldset class="tx-group"><legend>계약 내용</legend>
    <div class="form-row cols-2">${txt("wc-boss", "사업체 이름")}${txt("wc-ceo", "대표자")}${txt("wc-addr", "사업장 주소")}${txt("wc-tel", "사업장 전화")}${txt("wc-worker", "직원 이름")}${txt("wc-job", "업무 내용", "홀 서빙, 계산")}</div>
    ${txt("wc-place", "근무 장소")}
    <div class="form-row cols-2">${dateField("wc-from", "시작일", "2027-01-04")}<div id="wc-to-box" hidden>${dateField("wc-to", "종료일", "")}</div></div>
    <label class="ck"><input type="checkbox" id="wc-open" checked> 끝나는 날을 정하지 않아요</label>
    <div class="form-row cols-2">${dateField("wc-date", "계약서 쓰는 날", "")}</div>
    ${txt("wc-etc", "더 적을 내용")}
    <p class="wc-ins"><b>사회보험</b> <label class="ck"><input type="checkbox" id="wc-i1"> 고용</label> <label class="ck"><input type="checkbox" id="wc-i2" checked> 산재</label> <label class="ck"><input type="checkbox" id="wc-i3"> 연금</label> <label class="ck"><input type="checkbox" id="wc-i4"> 건강</label></p>
    <p class="help">보험은 주 15시간 기준으로 미리 골라 둬요. 고용보험은 짧게 일해도 3개월 이상이면 들어가고, 2027년부터 기준이 보수로 바뀌어요. 실제 가입 여부에 맞게 고치세요.</p>
  </fieldset>
  <div class="actions"><button class="btn btn-primary" type="submit">계약서 만들기${ARROW}</button></div>
  <p class="note tx-privacy">이름·주소·시급은 이 브라우저 안에서만 쓰고 저장하거나 보내지 않아요. 창을 닫으면 사라져요.</p>
</form>`;
const INFO = [
  card("알바 근로계약서에 꼭 들어가야 하는 것은?", P("단시간 근로자는 아래 여섯 가지를 모두 글로 적어야 해요. 특히 <b>근로일과 근로일별 근로시간</b>은 단시간 근로자에게만 따로 정한 항목이라, '주 18시간'처럼 합계만 적으면 부족해요.") + UL(["근로계약기간", "근로시간·휴게", "임금의 구성항목·계산방법·지불방법", "휴일·휴가", "취업 장소와 업무", "<b>근로일 및 근로일별 근로시간</b>"]), `${L.g17}, ${L.b17} (${CHECKED} 확인)`),
  card("휴게시간은 몇 분을 줘야 하나요?", UL(["근로시간이 4시간이면 30분 이상, 8시간이면 1시간 이상을 일하는 도중에 줘요.", "근로시간이 4시간인 경우, 근로자가 휴게를 이용하지 않겠다고 <b>명시적으로 요청한 때</b>에는 주지 않아도 돼요(2026년 6월 9일 개정).", "휴게시간은 임금을 주지 않는 대신 직원이 자유롭게 써야 해요."]), `${L.b54} (${CHECKED} 확인)`),
  card("주 15시간이 왜 중요한가요?", UL(["4주 평균 1주 소정근로시간이 15시간 미만이면 주휴일과 연차유급휴가가 적용되지 않아요.", "15시간 이상이면 한 주를 개근했을 때 주휴수당을 줘요. 이 도구는 요일마다 시간이 다르면 주 시간 ÷ 40 × 8로 주휴시간을 계산해요."]), `${L.b18} (${CHECKED} 확인)`),
  card("계약보다 더 일하게 하려면?", P("직원의 동의를 받아야 하고 1주 12시간을 넘길 수 없어요. 상시 5명 이상 사업장은 넘는 시간에 통상임금의 50% 이상을 더 줘야 해요."), `${L.g6} (${CHECKED} 확인)`),
  `<div class="card bz ap-promo"><h2>${TEMPLATE.name}</h2>${P(`계약서를 쓴 다음에는 근무기록이에요. 직원 10명까지 근무기록을 넣으면 주휴·가산·4대보험과 사장님 월 인건비를 한 번에 계산해요. 가격은 ${TEMPLATE.price}이에요.`)}${P(`<a href="${TEMPLATE.href}" rel="noopener" data-template-link data-placement="promo">급여대장 보기</a>`)}</div>`,
  gearCard(),
  card("이 페이지에 대해", UL(["고용노동부 공식 양식이 아니라, 법이 정한 항목을 빠짐없이 채우도록 만든 양식이에요. 노무 상담이나 법률 자문이 아니에요.", "만 18세 미만 직원은 가족관계증명서와 친권자 동의서를 갖춰야 하고 근로시간 제한도 달라서 이 양식만으로는 부족해요.", "서명한 계약서는 직원에게 한 부를 꼭 주고, 사업장에도 보관하세요.", GEAR_DISCLOSURE])),
].join("");
export const workContract = [{
  slug: "work-contract", cat: "pay", title: "알바 근로계약서 만들기", short: "요일마다 시간이 달라도, 주휴까지 채워 PDF로",
  lede: `요일마다 근무시간이 다른 알바 근로계약서를 만들어요. 근로일별 시간, 휴게, 주휴일, 2027년 시급을 점검해서 채우고 인쇄하거나 PDF로 저장해요. <span class="kp-disc">${GEAR_DISCLOSURE}</span>`,
  description: "알바·단시간 근로자 근로계약서를 무료로 만듭니다. 요일별 근무시간과 휴게시간을 넣으면 기간제법이 정한 근로일별 근로시간, 주휴일·주휴수당, 2027년 최저임금 10,700원, 법정 휴게시간을 점검해 채우고 PDF로 저장합니다. 이름과 시급은 서버로 보내지 않습니다.",
  keys: ["알바 근로계약서", "단시간 근로계약서", "근로계약서 양식", "근로계약서 작성", "근로계약서 pdf", "아르바이트 계약서", "요일별 근로시간", "2027 근로계약서", "주휴일 근로계약서", "휴게시간"],
  related: ["juhyu-pay", "alba-pay", "insurance", "minimum-wage", "simple-vat"],
  form: FORM, modules: ["work-contract-ui.js"], assets: [], info: INFO,
}];
