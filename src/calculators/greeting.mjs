// 날짜·음력: 새해 인사말 만들기 (신정·설날). 문구 조합은 docs/assets/greeting.js(GREET), 화면은 greeting-ui.js.
// 빌드할 때 같은 엔진을 vm으로 불러 받는 사람별 예시 문구를 HTML에 미리 써 넣는다(검색엔진이 JS 없이 읽도록).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { card, P, UL } from "./kit.mjs";
import { affBox } from "./sebaetdon.mjs";

const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync("docs/assets/greeting.js", "utf8"), ctx, { filename: "greeting.js" });
export const G = ctx.GREET;
const Y = G.YEAR, I = G.INFO;
// 2027 설날 2월 7일(일): calc.js N.toSolar(2027,1,1)과 같은 값 (test/greeting.test.mjs가 대조)
export const SEOL = "2월 7일(일)";

const ex = (opt, seed) => `<blockquote class="gr-ex">${G.compose(opt, seed).replace(/\n/g, "<br>")}</blockquote>`;
const exCard = (title, intro, list) => card(title, P(intro) + list.map(([o, s]) => ex(o, s)).join(""));

const CSS = `<style>
.gr-chips{margin:2px 0 4px}
.gr-row{display:flex;flex-wrap:wrap;gap:10px 18px}
.gr-row .field{margin:0}
.gr-card{border:1px solid rgba(127,140,160,.28);border-radius:16px;padding:14px 16px 12px;margin:0 0 12px}
.gr-text{margin:0 0 10px;white-space:pre-line;line-height:1.7;font-size:16px;word-break:keep-all}
.gr-ex{margin:10px 0;padding:10px 14px;border-left:3px solid var(--accent,#2d6bd6);background:rgba(127,140,160,.08);border-radius:0 10px 10px 0;line-height:1.7;font-size:14.5px}
.gr-opt{display:flex;gap:6px;align-items:center;font-weight:500;color:var(--muted);font-size:14px;margin:6px 0 2px}
.gr-opt input{width:18px;height:18px}
</style>`;

const chip = (k, v, label) => `<button type="button" class="chip" data-k="${k}" data-v="${v}" aria-pressed="false">${label}</button>`;
const segBtns = (k, obj) => `<div class="seg" role="group" aria-label="${{ tone: "말투", length: "길이", season: "시기" }[k]}">${Object.entries(obj).map(([v, label]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${label.replace(" (1월 1일)", "")}</button>`).join("")}</div>`;

const FORM = `${CSS}<form id="gr" autocomplete="off" novalidate>
  <div class="field"><label id="gr-target-l">누구에게 보내나요?</label><div class="chips gr-chips" role="group" aria-labelledby="gr-target-l">${Object.entries(G.TARGETS).map(([v, t]) => chip("target", v, t.name)).join("")}</div></div>
  <div class="gr-row">
    <div class="field"><label>시기</label>${segBtns("season", G.SEASONS)}</div>
    <div class="field"><label>말투</label>${segBtns("tone", G.TONES)}</div>
    <div class="field"><label>길이</label>${segBtns("length", G.LENGTHS)}</div>
  </div>
  <div class="form-row cols-2">
    <div class="field"><label for="gr-to">받는 사람 호칭 (선택)</label><input id="gr-to" type="text" maxlength="20" autocomplete="off"><p class="help">비우면 기본 호칭을 씁니다.</p></div>
    <div class="field"><label for="gr-from">보내는 사람 이름 (선택)</label><input id="gr-from" type="text" maxlength="20" placeholder="예: 홍길동" autocomplete="off"><p class="help">입력한 이름은 이 화면에만 있고 어디에도 보내지 않습니다.</p></div>
  </div>
  <label class="gr-opt"><input type="checkbox" id="gr-emoji"> 이모티콘 넣기</label>
</form>`;

const INFO = [
  card(`${Y}년은 무슨 해인가요?`, P(`${Y}년은 <b>${I.ganji}</b>, ${I.color} ${I.animal}의 해입니다. 천간 '정(丁)'이 불을 뜻해 붉은색, 지지 '미(未)'가 ${I.animal}입니다.`) + P(`신정은 1월 1일(금), 설날은 <b>${SEOL}</b>입니다. 띠가 바뀌는 날은 설날로 보는 쪽과 입춘(해마다 2월 4일 무렵)으로 보는 쪽이 있어, 1월에 보내는 인사에서는 '${I.animal}의 해'라고 써도 어색하지 않습니다.`)),
  exCard("부모님께 보낼 새해 인사말은 어떻게 쓰나요?", "고마움 한 줄과 건강을 바라는 말 한 줄이면 충분합니다. 자주 찾아뵙겠다는 약속을 넣으면 마음이 더 잘 전해집니다. 아래는 이 도구로 만든 예시입니다.", [[{ target: "parents", tone: "polite", length: "medium" }, 3], [{ target: "parents", tone: "warm", length: "long" }, 11], [{ target: "parents", tone: "warm", length: "medium", season: "seol" }, 5]]),
  exCard("직장 상사에게 보낼 새해 인사말은 어떻게 쓰나요?", "지난해 이끌어 준 데 대한 감사와 올해의 다짐을 짧게 담습니다. 회사 메신저라면 '보통' 길이가 알맞습니다.", [[{ target: "boss", tone: "polite", length: "medium" }, 2], [{ target: "boss", tone: "warm", length: "long" }, 9]]),
  exCard("거래처·고객에게 보낼 새해 인사말은 어떻게 쓰나요?", "회사 이름과 보내는 사람 이름을 함께 적고, 지난해 거래에 대한 감사와 올해의 약속을 넣습니다. 여러 곳에 보낼 때도 받는 곳 이름을 넣으면 단체 문자처럼 보이지 않습니다.", [[{ target: "client", tone: "polite", length: "long", to: "○○상사 대표님", from: "△△컴퍼니 홍길동" }, 4], [{ target: "client", tone: "polite", length: "medium", season: "seol" }, 8]]),
  exCard("친구·연인에게 보낼 새해 인사말은 어떻게 쓰나요?", "편한 사이일수록 짧고 구체적인 한마디가 좋습니다. 함께한 일을 떠올리는 문장을 하나 넣어 보세요.", [[{ target: "friend", tone: "fun", length: "medium" }, 6], [{ target: "partner", tone: "warm", length: "long" }, 7]]),
  card("새해 인사는 언제, 어떻게 보내면 좋나요?", UL(["신정 인사는 12월 31일 저녁부터 1월 첫 출근 주까지, 설 인사는 설 연휴 전날부터 설날 당일까지 많이 보냅니다.", "직장 상사·거래처에는 늦은 밤이나 이른 새벽을 피하고, 연휴라면 낮 시간에 보냅니다.", "단체 문자는 받는 사람 호칭을 넣으면 훨씬 덜 형식적으로 보입니다. '받는 사람 호칭' 칸에 이름을 넣어 보세요.", "카드 이미지로 보내고 싶다면 날셈이 만든 토스 미니앱 '날마다 인사 카드'를 쓸 수 있습니다."])),
  card("이 도구에 대해", UL([`문구는 날셈이 직접 쓴 문장을 받는 사람·말투·길이에 맞춰 조합합니다. 받는 사람마다 높임말 수준을 맞춰 두었습니다(부모님·상사·거래처·선생님은 높임말, 동료는 해요체, 친구·연인은 반말).`, "'다른 문구 보기'를 누르면 같은 조건으로 다른 조합이 나옵니다.", "입력한 호칭과 이름은 브라우저 안에서만 쓰이고 주소나 기록에 남지 않습니다."])),
  affBox(),
].join("");

export const greeting = [{
  slug: "new-year-greeting", cat: "date", title: `${Y} 새해 인사말 만들기`, short: "받는 사람·말투 고르면 문구 완성",
  lede: `부모님, 직장 상사, 거래처, 친구 등 받는 사람과 말투, 길이를 고르면 ${Y}년 새해 인사말을 바로 만들어 줍니다. 신정과 설날 인사 모두 되고, 누르면 복사됩니다.`,
  description: `${Y} 새해 인사말 만들기. ${I.ganji} ${I.color} ${I.animal}의 해 신정·설날(${SEOL}) 인사 문구를 부모님·상사·거래처·선생님·동료·친구·연인·단체 문자용으로, 정중하게·다정하게·재치 있게 골라 만들고 복사하세요.`,
  keys: [`${Y} 새해 인사말`, "새해 인사말", "새해 인사 문구", "신년 인사말", "설날 인사말", "새해 문자", "거래처 새해 인사", "부모님 새해 인사", "직장 상사 새해 인사", `${I.ganji} 인사말`],
  related: ["sebaetdon", "charye-cost", "calendar-2027", "saju-2027-career", "holidays", "holiday-leave"],
  form: FORM, assets: ["greeting.js", "greeting-ui.js"], info: INFO,
}];
