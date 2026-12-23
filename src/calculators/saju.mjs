// 날짜·음력: 2027 이직·부업운 한 장 (AI 사주 사업 ventures/ai-saju 무료판).
// 만세력 엔진·문장 은행은 비공개 저장소 revenue/ai-saju(src/manseryeok.mjs·reading.mjs)를 그대로 복사한 것이다
// (docs/assets/saju-manseryeok.js·saju-reading.js). 엔진을 고치면 그쪽에서 고치고 시험한 뒤 다시 복사한다.
// 계산은 브라우저 안에서만 하고 생년월일은 주소·저장소·통계에 넣지 않는다. 화면 docs/assets/saju-2027-ui.js.
// 표현 원칙: 재미·참고용. "맞힌다"·"반드시" 같은 단정, 불안을 미끼로 쓰는 문구 금지.
import { ARROW } from "../layout.mjs";
import { card, P, UL } from "./kit.mjs";

const CONCERNS = [["move", "이직"], ["side", "부업"], ["promote", "승진·인정"], ["first", "첫 취업"]];

const CSS = `<style>
#result,#sj-paid,#sj-date-err{scroll-margin-top:88px}
.sj-time{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.sj-time input[type=time]{flex:1;min-width:140px}
.sj-seg{display:flex;flex-wrap:wrap;gap:6px}
.sj-pillars{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 14px;text-align:center}
.sj-pillars div{border:1px solid var(--ring);border-radius:12px;padding:8px 4px}
.sj-pillars small{display:block;color:var(--muted);font-size:12px}
.sj-pillars b{font-size:18px}
.sj-head{font-size:19px;font-weight:800;margin:0 0 10px;line-height:1.45}
.sj-warn{border:1px solid rgba(214,160,45,.5);background:rgba(214,160,45,.10);border-radius:10px;padding:8px 12px;font-size:13px}
.sj-months{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.sj-m{border:1px solid var(--ring);border-radius:10px;padding:8px;font-size:13px;min-height:62px}
.sj-m b{display:block}
.sj-m .v{filter:blur(5px);user-select:none}
.sj-m.open{border-color:rgba(45,107,214,.7);background:rgba(45,107,214,.10)}
.sj-m.open .v{filter:none}
.sj-pay{margin-top:12px;padding:14px;border-radius:12px;background:rgba(45,107,214,.08)}
.sj-paid{margin:0 0 18px;padding:16px;border:1px solid rgba(45,107,214,.45);border-radius:14px}
.sj-paid h3{margin:0 0 6px;font-size:17px}
.sj-pm{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:10px 0}
.sj-pm div{border:1px solid var(--ring);border-radius:10px;padding:8px;font-size:13px}
.sj-pm .on{grid-column:1/-1;border-color:rgba(45,107,214,.7);background:rgba(45,107,214,.08);font-size:14px}
.sj-pm .on b{display:block}
.sj-pm .off{color:var(--muted);background:repeating-linear-gradient(135deg,transparent,transparent 8px,rgba(127,127,127,.08) 8px,rgba(127,127,127,.08) 16px)}
.sj-vote{margin:12px 0;padding:12px;border-radius:12px;background:rgba(45,107,214,.08)}
.sj-vote p{margin:0 0 8px}
.sj-share{display:flex;flex-direction:column;align-items:center;gap:10px}
.sj-share canvas{width:100%;max-width:340px;height:auto;border-radius:14px;border:1px solid var(--ring)}
</style>`;

const FORM = `${CSS}<form id="sj" autocomplete="off" novalidate onsubmit="return false">
  <div class="field"><label id="sj-cal-l">생일 기준</label><div class="seg sj-seg" role="group" aria-labelledby="sj-cal-l"><button type="button" data-cal="solar" aria-pressed="true">양력</button><button type="button" data-cal="lunar" aria-pressed="false">음력</button></div></div>
  <div class="field" id="sj-solar"><label for="sj-date">양력 생년월일</label><input class="dt" id="sj-date" type="date" min="1940-01-01" max="2010-12-31" value="1992-08-14"><p class="help">1940~2010년생. 음력 생일이면 위에서 '음력'을 고르세요.</p></div>
  <div class="field" id="sj-lunar" hidden><label for="sj-ly">음력 생년월일</label><div class="sj-time"><input id="sj-ly" type="text" inputmode="numeric" maxlength="4" placeholder="1992" aria-label="음력 연도" style="max-width:110px"> 년 <input id="sj-lm" type="text" inputmode="numeric" maxlength="2" placeholder="7" aria-label="음력 월" style="max-width:70px"> 월 <input id="sj-ld" type="text" inputmode="numeric" maxlength="2" placeholder="17" aria-label="음력 일" style="max-width:70px"> 일 <label class="ck"><input type="checkbox" id="sj-leap"> 윤달</label></div><p class="help" id="sj-lunar-help">한국천문연구원 음양력 자료 기준으로 양력으로 바꿔 계산해요.</p></div>
  <p class="err" id="sj-date-err" hidden>1940~2010년 사이 생년월일을 넣어 주세요.</p>
  <div class="field"><label for="sj-time">태어난 시각</label><div class="sj-time"><input class="dt" id="sj-time" type="time" value="07:20"><label class="ck"><input type="checkbox" id="sj-notime"> 시간을 몰라요</label></div></div>
  <div class="field"><label id="sj-c-l">지금 가장 큰 고민</label><div class="seg sj-seg" role="group" aria-labelledby="sj-c-l">${CONCERNS.map(([v, t], i) => `<button type="button" data-c="${v}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div></div>
  <div class="actions"><button class="btn btn-primary" type="submit">무료로 보기${ARROW}</button></div>
  <p class="note">생년월일은 이 브라우저 안에서만 계산하고 저장하거나 보내지 않아요. 재미·참고용 풀이예요.</p>
</form>`;

// 유료 한 장 미리보기 예시: revenue/ai-saju src/paid-view.mjs 의 paidView(1992-08-14 07:20, 이직) 결과를 옮긴 것.
// 미리보기 규칙(첫 달 + 나머지 중 가장 강한 달)은 그쪽 previewIndices. 이 저장소는 공개라 유료 문장 은행 전체는 옮기지 않고
// 표본 한 명의 열린 2달·질문 1개만 정적으로 싣는다. 결제(PG)가 없으므로 결제 버튼은 두지 않고 '준비 중'만 적는다.
const SAMPLE = {
  title: "2027 이직운 열두 달 한 장",
  headline: "임수에게 2027 정미년은 \"꾸준한 수입 구조를 만드는 해\"",
  open: [
    ["2월 (입춘부터) · 지키기 좋은 달", "2월 4일 ~ 3월 5일 · 임인월", "큰 결정은 미루고 지금 자리에서 평판을 지키세요. 소개는 받아 두기만 하세요.", "설 연휴 뒤 경력 채용 공고가 늘어나는 때입니다."],
    ["6월 (망종부터) · 움직이기 좋은 달", "6월 6일 ~ 7월 6일 · 병오월", "받고 싶은 연봉·조건을 숫자로 적고, 제안이 오면 비교표에 넣어 협상하세요.", "상반기 평가 전이라 남을지 옮길지 기준을 점검하기 좋습니다."],
  ],
  locked: ["3월 6일부터", "4월 5일부터", "5월 6일부터", "7월 7일부터", "8월 8일부터", "9월 8일부터", "10월 8일부터", "11월 8일부터", "12월 7일부터", "2028년 1월 6일부터"],
  question: "지금 회사에 1년 더 있으면 얻는 것은 무엇인가요?",
};
const box = ([t, p, a, c]) => `<div class="on"><b>${t}</b><span class="note">${p}</span><p>${a}</p><p class="note">${c}</p></div>`;
const PAID_PREVIEW = `<section class="sj-paid" id="sj-paid" hidden aria-labelledby="sj-paid-h">
  <p class="note">유료 한 장 미리보기 · 예시: 1992년 8월 14일 07:20생, 이직 고민</p>
  <h3 id="sj-paid-h">${SAMPLE.title}</h3>
  <p><b>${SAMPLE.headline}</b></p>
  <p>움직이기 좋은 달이 4개 있어요. 한 장 풀이에서는 어느 달인지와 달마다 할 일을 모두 볼 수 있어요.</p>
  <div class="sj-pm">${box(SAMPLE.open[0])}${box(SAMPLE.open[1])}${SAMPLE.locked.map((t) => `<div class="off" aria-label="잠긴 달">${t} · 잠김</div>`).join("")}</div>
  <p><b>결정 전에 답해 볼 질문</b> (5개 중 1개)</p>
  <p>1. ${SAMPLE.question}</p>
  <p class="note">미리보기는 첫 달과 가장 움직이기 좋은 달 하나를 열어 보여 줘요. 내 생년월일로 만든 열두 달 전체와 질문 5개는 한 장 풀이(2,900원 예정)에 담을 예정이며, 결제는 아직 열리지 않았어요(준비 중).</p>
  <div class="sj-vote" role="group" aria-labelledby="sj-vote-q"><p id="sj-vote-q"><b>결제는 아직 없어요. 이 한 장이 나오면 어떠세요?</b></p>
    <button class="btn btn-ghost btn-sm" type="button" data-vote="ok">2,900원이면 볼래요</button>
    <button class="btn btn-ghost btn-sm" type="button" data-vote="lower">더 싸야 볼래요</button>
    <p class="note" id="sj-vote-msg" hidden>답해 줘서 고마워요. 가격과 출시 시기를 정할 때 참고할게요. 결제는 아직 열리지 않았어요.</p></div>
  <p class="note sj-notice">사람 역술가가 아니라 프로그램이 미리 써 둔 문장을 골라 자동으로 만든 풀이예요. 재미·참고용이며, 이직·투자 같은 결정은 본인 판단으로 하세요.</p>
</section>`;

const INFO = PAID_PREVIEW + [
  card("무엇을 보여 주나요?", UL([
    "양력이나 음력(윤달 포함) 생년월일·시로 네 기둥(연·월·일·시 간지)을 세우고, 태어난 날의 기운(일간)과 2027 정미년의 관계로 2027년에 일하는 흐름을 한 문단으로 풀어요.",
    "고민(이직·부업·승진·첫 취업)에 맞춘 행동 제안, 생활 한 줄, 부족한 오행을 채우는 습관을 함께 보여 줘요.",
    "2027년 열두 달(절기 기준 월) 중 움직이기 좋은 달이 몇 개인지와 첫 달(이미 지난 달은 빼고)을 무료로 알려 드려요.",
  ])),
  card("2027년 이직하기 좋은 달은 언제인가요?", P("사주 풀이에서는 사람마다 달라요. 태어난 날의 기운(일간)과 2027년 각 달(절기 기준 월)의 간지가 어떤 관계인지에 따라 같은 달도 누구에게는 움직이기 좋은 달, 누구에게는 지키기 좋은 달이 돼요. 위에 생년월일을 넣으면 2027년 열두 달 중 움직이기 좋은 달이 몇 개인지와 그 첫 달을 무료로 보여 드려요.") + P(`실제 이직 시기는 풀이보다 내 상황이 먼저예요. 성과급·연차 정산 시점, 1년 근속을 채웠는지(퇴직금), 지원하려는 회사의 채용 일정을 함께 확인하세요. 퇴직금은 <a href="/severance/">퇴직금 계산기</a>, 남은 연차는 <a href="/annual-leave/">연차 계산기</a>에서 볼 수 있어요.`)),
  card("2027 부업운은 어떻게 보나요?", P("위에서 지금 고민을 '부업'으로 고르면 같은 네 기둥으로 부업에 맞춘 행동 제안이 나와요. 2027 정미년이 태어난 날의 기운과 어떤 관계인지에 따라 동료와 함께 하기, 지금 기술을 작은 상품으로 만들기, 고정 수입 구조 만들기, 배운 것을 가르치거나 정리해 팔기 같은 부업 형태 중 하나를 제안하고, 열두 달 중 움직이기 좋은 달의 개수와 첫 달도 함께 보여 드려요.") + P(`부업을 실제로 시작할지는 풀이보다 시간·돈·회사 규정이 먼저예요. 다니는 회사의 겸업 규정을 먼저 확인하세요. 부업으로 사업자를 낸다면 <a href="/simple-vat/">간이과세자 부가세 계산기</a>로 세금을 미리 가늠해 볼 수 있어요.`)),
  card("2027 취업운은 어떻게 보나요?", P("위에서 지금 고민을 '첫 취업'으로 고르면 같은 네 기둥으로 첫 취업에 맞춘 행동 제안이 나와요. 2027 정미년이 태어난 날의 기운과 어떤 관계인지에 따라 스터디·커뮤니티에서 정보 나누기, 작은 프로젝트 하나를 끝까지 완성하기, 조건이 분명한 곳부터 넓게 지원하기, 공채 같은 정해진 채용 길 따르기, 자격증·교육 하나 끝내기 중 하나를 제안하고, 열두 달 중 움직이기 좋은 달의 개수와 첫 달도 함께 보여 드려요.") + P(`합격 여부는 풀이로 알 수 없어요. 지원 일정과 준비가 먼저예요. 자격증 시험이 있다면 <a href="/exam-planner/">자격증 공부 계획표</a>로 하루 공부 시간을 나눠 보고, 첫 월급 실수령은 <a href="/insurance/">4대보험 계산기</a>, 시급·월급이 최저임금 이상인지는 <a href="/minimum-wage/">최저임금 계산기</a>에서 확인할 수 있어요.`)),
  card("2027 승진운은 어떻게 보나요?", P("위에서 지금 고민을 '승진·인정'으로 고르면 같은 네 기둥으로 승진·인정에 맞춘 행동 제안이 나와요. 2027 정미년이 태어난 날의 기운과 어떤 관계인지에 따라 동료와 성과를 나누며 팀 성과로 말하기, 분기마다 성과를 한 장으로 정리하기, 내가 만든 매출·절감액을 숫자로 기록하기, 맡은 책임을 끝까지 마무리하기, 멘토 한 명과 정기적으로 이야기하기 중 하나를 제안하고, 열두 달 중 움직이기 좋은 달의 개수와 첫 달도 함께 보여 드려요.") + P(`승진 여부·시기는 풀이로 단정할 수 없어요. 회사의 평가 시기와 기준, 그동안 쌓은 성과가 먼저예요. 연봉이 오르면 2027년 공제액이 얼마나 달라지는지는 <a href="/insurance-2027-change/">2027 4대보험 인상 비교</a>, 야근·휴일 근무 수당은 <a href="/overtime-pay/">연장·야간·휴일수당 계산기</a>에서 확인할 수 있어요.`)),
  card("띠별 2027 신년운세와 무엇이 다른가요?", P("띠별 운세는 태어난 해 하나로 사람을 열두 묶음으로 나눠요. 이 풀이는 생년월일과 태어난 시로 네 기둥을 세우고 태어난 날의 기운을 기준으로 보기 때문에, 같은 띠라도 결과가 달라요.") + P(`연애·건강 같은 다른 운은 다루지 않고 일(이직·부업·승진·첫 취업) 하나에만 맞춰요. 띠는 <a href="/birthyear-zodiac/">태어난 해 띠</a>, 삼재는 <a href="/samjae/">삼재 계산기</a>에서 따로 볼 수 있어요.`)),
  card("2027 신년운세 직업운·재물운도 볼 수 있나요?", P("직업운 쪽만 볼 수 있어요. 이 풀이는 2027 신년운세 가운데 일에 관한 부분, 곧 이직·부업·승진·첫 취업 네 가지 고민 중 하나를 골라 2027 정미년 흐름, 고민에 맞춘 행동 제안, 열두 달 중 움직이기 좋은 달의 개수와 첫 달을 보여 줘요.") + P("재물운(돈이 들어오고 나가는 흐름) 전체 풀이는 없어요. 연애운·건강운도 다루지 않아요. '부업'을 골랐을 때 나오는 제안도 부업 형태와 시작 방법에 관한 것이고, 수입이 얼마일지는 예측하지 않아요. 재미·참고용이에요.")),
  card("이직운 사주는 무료로 어디까지 볼 수 있나요?", UL([
    "무료: 네 기둥, 2027년 일하는 흐름 한 문단, 고민별 행동 제안, 생활 한 줄, 움직이기 좋은 달 개수와 첫 달, 생년월일이 안 들어간 공유 카드.",
    "유료 한 장(2,900원 예정, 준비 중): 열두 달 전체의 움직이기·준비하기·지키기와 달별 할 일, 결정 전에 답해 볼 질문 5개. 결제는 아직 열리지 않았어요.",
    "회원가입 없이 보고, 생년월일은 이 브라우저 밖으로 보내지 않아요.",
  ])),
  card("2027년은 무슨 해인가요?", P("2027년은 <b>정미년(丁未年)</b>, 붉은 양의 해예요. 사주에서 해가 바뀌는 기준은 설날이 아니라 <b>입춘</b>이라, 2027년 2월 4일 10:46(한국천문연구원 자료) 전에 태어난 사람은 전년도 띠로 봐요.") + P(`절기 날짜는 <a href="/24-solar-terms/">2027 24절기 달력</a>에서 볼 수 있어요.`)),
  card("계산 기준", UL([
    "절기 시각은 천문 계산(태양 황경)으로 구하고, 한국천문연구원 2026~2028년 24절기 72개와 1분 안으로 맞춰 시험했어요.",
    "독립된 만세력 구현과 생년월일시 1,435건을 맞춰 봐 네 기둥이 모두 같았어요.",
    "태어난 시각은 한국 표준시 변경 이력(1954~1961년 등)과 일광절약시간을 반영하고, 지방시(동경 127도, 약 32분)를 보정해요. 23시부터는 다음 날 자시로 봐요.",
    "시간을 모르면 시 기둥 없이 세 기둥으로 풀어요.",
  ])),
  card("이 풀이에 대해", UL([
    "재미·참고용 풀이예요. 이직·창업 같은 결정은 본인의 상황과 판단으로 하세요.",
    "사람 역술가가 쓰는 글이 아니라, 프로그램이 미리 써 둔 문장 중에서 계산 결과에 맞는 것을 골라 자동으로 만들어요. 같은 생년월일·고민이면 언제 봐도 같은 풀이가 나와요(이미 지난 달은 안내에서 빼요).",
    "열두 달마다 움직이기·준비하기·지키기와 달별 할 일을 담은 한 장 풀이(2,900원 예정)는 준비 중이에요.",
    `함께 보기: <a href="/birthyear-zodiac/">태어난 해 띠</a>, <a href="/holiday-leave/">2027 연차 황금연휴</a>`,
  ])),
].join("");

export const saju = [{
  slug: "saju-2027-career", cat: "date", title: "2027 이직운·부업운 무료 사주", short: "생년월일로 보는 2027 일하는 흐름",
  lede: "생년월일과 지금 고민 하나만 고르면 2027 정미년에 일하는 흐름을 한 장으로 보여 드려요. 움직이기 좋은 달이 몇 개인지도 알려 드려요. 무료, 재미·참고용이에요.",
  description: "2027 이직운·부업운 무료 사주 풀이. 회원가입 없이 생년월일·태어난 시로 네 기둥을 세우고 2027 정미년 흐름, 이직·부업·승진·첫 취업 고민별 행동 제안, 2027년 열두 달 중 이직·움직이기 좋은 달을 보여 줍니다. 2027 신년운세 중 직업운만 다루며 띠별 운세와 달리 생년월일 기준. 재물운 전체 풀이는 없음. 재미·참고용.",
  keys: ["2027 이직운", "2027 부업운", "2027 사주", "음력 생일 사주", "2027 정미년 운세", "이직운 무료", "직장운", "2027 신년운세 무료", "2027 신년운세 직업운", "2027 직업운", "사주 이직 시기", "이직운 사주", "2027 이직하기 좋은 달", "이직운 무료 사주", "부업운 사주", "2027 부업 시작", "2027 취업운", "취업운 사주", "2027 승진운", "승진운 사주"],
  related: ["24-solar-terms", "birthyear-zodiac", "holiday-leave", "calendar-2027"],
  form: FORM, modules: ["saju-2027-ui.js"], assets: [], info: INFO,
}];
