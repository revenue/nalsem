// 전기요금·생활비: 규격·수량 계산 3종(캠핑 전력, 도배·페인트, TV 크기). 계산 docs/assets/size.js, 화면 size-ui.js.
import { ARROW } from "../layout.mjs";
import { pickCard, hasLinks, COUPANG_DISCLOSURE } from "../affiliate.mjs";
import { card, P, UL, numField, selField } from "./kit.mjs";
// 쿠팡 파트너스 검색 결과 링크(만든 날 2026-12-02, 각 검색어로 이동 확인). 특정 제품을 추천하지 않는다.
const S = (label, url, name) => ({ label, items: [{ url: `https://link.coupang.com/a/${url}`, name }] });
export const PICKS = {
  camping: [S("파워뱅크", "i8yNl69R2O", "캠핑 파워뱅크 검색 결과"), S("전기매트", "i8yNE0G2uq", "캠핑 전기매트 검색 결과")],
  wall: [S("벽지", "i8yOnp36ce", "풀바른 벽지 검색 결과"), S("페인트 도구", "i8yOGT8TMO", "페인트 롤러 세트 검색 결과")],
  tv: [S("TV", "i8yO0JJ04i", "75인치 TV 검색 결과"), S("설치 용품", "i8yPkBEhm8", "TV 벽걸이 브라켓 검색 결과")],
};
const disc = (g) => (hasLinks(g) ? ` <span class="kp-disc">${COUPANG_DISCLOSURE}</span>` : "");
const tail = (g) => (hasLinks(g) ? COUPANG_DISCLOSURE : "이 페이지에는 광고 수수료를 받는 쇼핑 링크가 없습니다.");
const picks = (g, title, intro) => (hasLinks(g) ? pickCard({ title, intro, groups: g }) : "");
const go = (t) => `<div class="actions"><button class="btn btn-primary" type="submit">${t}${ARROW}</button></div>`;

export const KIND = { mat: { t: "전기요·전기매트(1인)", w: 60, h: 8, duty: 70, ac: true }, mat2: { t: "전기요·전기매트(2인)", w: 120, h: 8, duty: 70, ac: true }, blanket: { t: "USB 온열 담요", w: 10, h: 8, duty: 100, ac: false }, heater: { t: "팬히터(등유) 송풍", w: 80, h: 6, duty: 70, ac: true }, light: { t: "LED 랜턴", w: 10, h: 6, duty: 100, ac: false }, phone: { t: "휴대폰 충전", w: 20, h: 1, duty: 100, ac: false }, fridge: { t: "차량용 냉장고", w: 45, h: 24, duty: 40, ac: false }, cooker: { t: "전기밥솥", w: 500, h: 0.7, duty: 100, ac: true }, laptop: { t: "노트북", w: 60, h: 3, duty: 100, ac: true }, etc: { t: "그 밖의 기기", w: 50, h: 3, duty: 100, ac: true } };
const CP_FORM = `<form id="cp" autocomplete="off" novalidate>
  <fieldset class="tx-group"><legend>파워뱅크</legend>
    <div class="form-row cols-2">${numField("cp-cap", "표시 용량", "", "512")}${selField("cp-unit", "단위", [["Wh", "Wh"], ["mAh", "mAh"], ["Ah", "Ah"]], "Wh")}</div>
    <div id="cp-volt-box" hidden>${numField("cp-volt", "전압", "V", "3.7", "mAh 표시 보조배터리는 3.7V, 12V 인산철 배터리는 12.8V를 넣으세요.")}</div>
    <div class="form-row cols-3">${numField("cp-out", "정격 출력", "W", "500")}${numField("cp-res", "남길 비율", "%", "10")}${numField("cp-cold", "추위로 감소", "%", "10")}</div>
  </fieldset>
  <fieldset class="tx-group"><legend>쓸 기기 (최대 8개)</legend><div id="cp-rows" class="tx-deps"></div>
    <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="cp-add"><iconify-icon icon="solar:add-circle-linear"></iconify-icon> 기기 더하기</button></div>
    <p class="help">기본값은 흔한 제품의 예입니다. 라벨의 소비전력으로 바꿔 넣으세요.</p></fieldset>
  ${go("계산")}
</form><template id="cp-tpl"><div class="tx-dep"><div class="tx-dep-head"><select data-k="kind" aria-label="기기 종류">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" data-w="${v.w}" data-h="${v.h}" data-duty="${v.duty}" data-ac="${v.ac ? 1 : 0}">${v.t}</option>`).join("")}</select><button type="button" class="tx-x" data-remove aria-label="이 기기 빼기"><iconify-icon icon="solar:close-circle-linear"></iconify-icon></button></div>
<div class="form-row cols-3">${[["w", "소비전력", "W"], ["hours", "시간", "시간"], ["qty", "개수", "개"]].map(([k, l, u]) => `<div class="field"><span class="lbl">${l}</span><div class="unit" data-unit="${u}"><input data-k="${k}" type="text" inputmode="decimal" aria-label="${l}"></div></div>`).join("")}</div>
<div class="form-row cols-2"><div class="field"><span class="lbl">켜져 있는 비율</span><div class="unit" data-unit="%"><input data-k="duty" type="text" inputmode="decimal" aria-label="켜져 있는 비율"></div></div><div class="field"><span class="lbl">꽂는 곳</span><select data-k="ac" aria-label="꽂는 곳"><option value="1">콘센트(AC)</option><option value="0">USB·DC</option></select></div></div></div></template>`;
const CP_INFO = [
  card("60W 전기매트를 512Wh 파워뱅크로 몇 시간 쓰나요?", P("배터리를 10% 남기고 추위로 10% 줄어든다고 보면 512Wh 가운데 쓸 수 있는 것은 약 415Wh입니다. 콘센트 효율 85%를 곱하고 60W로 나누면 <b>계속 켤 때 약 5.9시간</b>, 온도조절로 70%만 켜지면 <b>약 8.4시간</b>입니다."), "날셈 계산"),
  card("mAh를 Wh로 어떻게 바꾸나요?", P("Wh = mAh × 전압 ÷ 1000입니다. 20,000mAh 보조배터리(3.7V)는 74Wh, 12.8V 100Ah 인산철 배터리는 1,280Wh입니다. 서로 다른 배터리를 비교할 때는 Wh로 바꿔 보세요.")),
  card("추운 날 덜 쓰이는 이유는?", UL(["배터리는 기온이 낮으면 꺼낼 수 있는 양이 줄어듭니다. 얼마나 줄어드는지는 배터리 종류와 기온에 따라 달라 직접 고치게 했습니다.", "콘센트(AC)를 쓰면 직류를 교류로 바꾸면서 손실이 생깁니다. 가능하면 USB나 DC로 쓰는 편이 오래갑니다.", "영하에서는 충전이 막히는 배터리가 많으니 설명서를 확인하세요."])),
  card("안전하게 쓰려면", UL(["기기를 한꺼번에 켰을 때의 소비전력 합이 정격 출력을 넘지 않아야 합니다.", "텐트 안에서 연소식 난로를 쓸 때는 환기하고 일산화탄소 경보기를 함께 쓰세요.", "배터리를 이불이나 침낭으로 덮지 마세요."])),
  picks(PICKS.camping, "겨울 캠핑 전기 용품 찾아보기", "쿠팡 검색 결과로 이동합니다. 사기 전에 상세페이지의 Wh와 소비전력을 위 계산기에 넣어 보세요."),
  card("이 페이지에 대해", UL(["제품 소비전력은 예시이며 실제 사용 시간은 기온과 배터리 상태에 따라 달라집니다.", tail(PICKS.camping)])),
].join("");

const WP_FORM = `<form id="wp2" autocomplete="off" novalidate>
  ${selField("w2-mode", "무엇을 하나요", [["wall", "도배(벽지)"], ["paint", "페인트"]], "wall")}
  <fieldset class="tx-group"><legend>방 크기</legend><div class="form-row cols-3">${numField("w2-a", "가로", "m", "3.6")}${numField("w2-b", "세로", "m", "3.0")}${numField("w2-h", "높이", "m", "2.3")}</div>
  <div class="form-row cols-2">${numField("w2-door", "문", "개", "1")}${numField("w2-win", "창문", "개", "1")}</div></fieldset>
  <fieldset class="tx-group" data-m="wall"><legend>벽지</legend>${selField("w2-roll", "벽지 규격", [["silk", "실크·광폭 (폭 106cm, 길이 15.6m)"], ["wide", "광폭 합지 (폭 93cm, 길이 17.75m)"], ["small", "소폭 합지 (폭 53cm, 길이 12.5m)"]], "silk", "제품마다 다르니 상세페이지의 규격을 확인하세요.")}
  <div class="form-row cols-2">${selField("w2-walls", "바를 벽", [[4, "네 면"], [2, "두 면(가로+세로)"], [1, "한 면(가로)"]], 4)}${numField("w2-rep", "무늬 간격", "cm", "0")}</div></fieldset>
  <fieldset class="tx-group" data-m="paint" hidden><legend>페인트</legend><div class="form-row cols-3">${numField("w2-coat", "칠 횟수", "회", "2")}${numField("w2-cover", "1L로 칠하는 넓이", "㎡", "8")}${numField("w2-loss", "여유", "%", "10")}</div><label class="ck"><input type="checkbox" id="w2-ceil"> 천장도 칠합니다</label></fieldset>
  ${go("계산")}
</form>`;
const WP_INFO = [
  card("3.6m × 3m 방을 도배하면 벽지가 몇 롤 필요한가요?", P("높이 2.3m, 문 1개와 창문 1개가 있는 방을 폭 106cm 벽지로 네 면 도배하면 벽지 12장, 한 롤에서 6장이 나와 <b>2롤</b>입니다. 딱 맞게 떨어지므로 처음 하는 도배라면 1롤을 더 준비하는 편이 안전합니다."), "날셈 계산"),
  card("벽지 양은 어떻게 계산하나요?", UL(["벽 둘레를 벽지 폭으로 나눠 필요한 장수를 구합니다.", "벽 높이에 위아래 여유 10cm를 더해 한 장의 길이로 잡습니다. 무늬가 있으면 무늬 간격의 배수로 늘립니다.", "문(90cm)과 창문(150cm)은 폭의 절반만 뺍니다. 위아래 자투리를 다시 쓰기 어렵기 때문입니다."])),
  card("페인트는 몇 리터 필요한가요?", P("칠할 넓이 × 칠 횟수 ÷ 1리터로 칠하는 넓이에 여유를 더합니다. 1리터로 칠하는 넓이는 제품과 벽 상태에 따라 다르니 통에 적힌 값을 넣으세요. 거친 벽이나 짙은 색 위에 칠할 때는 더 듭니다.")),
  picks(PICKS.wall, "셀프 도배·페인트 준비물", "쿠팡 검색 결과로 이동합니다. 필요한 양을 먼저 계산한 뒤 고르세요."),
  card("이 페이지에 대해", UL(["기둥, 붙박이장, 경사진 천장은 넣지 않았습니다.", tail(PICKS.wall)])),
].join("");

const TV_FORM = `<form id="tvf" autocomplete="off" novalidate><div class="form-row cols-2">${numField("tv-dist", "소파에서 TV까지", "cm", "250", "눈에서 화면까지 거리입니다.")}${numField("tv-w", "TV 놓을 폭 (선택)", "cm", "", "거실장이나 벽의 폭")}</div>${go("크기 찾기")}</form>`;
const TV_INFO = [
  card("거실 거리 2.5m에는 몇 인치 TV가 맞나요?", P("화면이 시야를 30도에서 40도쯤 채우면 보기 좋다고 봅니다. 2.5m라면 <b>61~82인치</b>가 그 범위라 <b>65인치와 75인치</b>가 맞습니다. 뉴스를 편하게 보려면 작은 쪽, 영화와 경기를 크게 보려면 큰 쪽을 고르세요."), "날셈 계산 (SMPTE 30도, 삼성전자 TV 구매 가이드 40도 기준)"),
  card("TV 인치별 가로 길이는 얼마인가요?", P("16:9 화면의 가로는 인치 × 2.21cm입니다. 55인치 약 122cm, 65인치 약 144cm, 75인치 약 166cm, 85인치 약 188cm입니다. 테두리와 받침대는 따로 더해야 합니다.")),
  card("벽걸이와 스탠드는 무엇이 다른가요?", UL(["벽걸이는 화면이 벽에 붙어 거리가 길어지므로 한 단계 큰 크기도 볼 만합니다.", "스탠드는 받침대 폭이 거실장보다 넓을 수 있습니다. 제품 규격에서 받침대 간격을 확인하세요.", "엘리베이터와 현관문, 복도 폭도 미리 재 두세요."])),
  picks(PICKS.tv, "TV와 설치 용품 찾아보기", "쿠팡 검색 결과로 이동합니다. 크기를 정한 뒤 상세 규격의 폭과 받침대 간격을 확인하세요."),
  card("이 페이지에 대해", UL(["시력과 취향에 따라 편한 거리는 다를 수 있습니다. 추천은 참고용입니다.", tail(PICKS.tv)])),
].join("");

const base = { cat: "bill", assets: ["size.js", "size-ui.js"] };
export const size = [
  { ...base, slug: "camping-power", title: "캠핑 파워뱅크 사용시간 계산기", short: "전기매트·랜턴, 파워뱅크로 몇 시간", lede: `파워뱅크 용량과 쓸 기기를 넣으면 몇 시간 쓸 수 있는지, 얼마나 큰 파워뱅크가 필요한지 계산합니다. 추위와 콘센트 효율도 넣었습니다.${disc(PICKS.camping)}`, description: "캠핑 파워뱅크 사용시간 계산기. 파워뱅크 용량(Wh·mAh·Ah)과 전기매트·랜턴·냉장고 같은 기기의 소비전력을 넣으면 사용 가능 시간, 필요한 용량, 동시에 켤 때의 출력을 계산합니다. 추위로 줄어드는 양과 콘센트 효율을 반영합니다.", keys: ["캠핑 파워뱅크 용량", "파워뱅크 사용시간", "전기매트 파워뱅크", "캠핑 전기 계산", "mAh Wh 변환", "차박 파워뱅크", "인산철 배터리 용량", "동계 캠핑 전기"], related: ["heater-electricity", "holiday-leave"], form: CP_FORM, info: CP_INFO },
  { ...base, slug: "wallpaper-paint", title: "도배·페인트 양 계산기", short: "벽지 몇 롤, 페인트 몇 리터", lede: `방 크기를 넣으면 벽지가 몇 롤, 페인트가 몇 리터 필요한지 계산합니다. 문과 창문, 무늬 간격까지 넣을 수 있습니다.${disc(PICKS.wall)}`, description: "도배·페인트 양 계산기. 방의 가로·세로·높이와 문·창문 수를 넣으면 벽지 장수와 롤 수(실크·광폭 합지·소폭 합지), 페인트 리터와 통 조합을 계산합니다. 무늬 간격과 칠 횟수, 여유분을 반영합니다.", keys: ["도배 계산기", "벽지 몇 롤", "셀프도배 벽지 양", "페인트 양 계산", "페인트 몇 리터", "벽지 소요량", "방 도배 롤수", "셀프 페인트"], related: ["bulky-waste", "son-eomneun-nal"], form: WP_FORM, info: WP_INFO },
  { ...base, slug: "tv-size", title: "TV 크기 거리 계산기", short: "소파 거리에 맞는 TV 인치", lede: `소파에서 TV까지 거리와 놓을 폭을 넣으면 맞는 TV 인치를 찾습니다. 인치별 가로 길이와 보기 좋은 거리도 함께 보여 줍니다.${disc(PICKS.tv)}`, description: "TV 크기 거리 계산기. 소파에서 TV까지 거리와 놓을 자리의 폭을 넣으면 시야각 30도와 40도 기준으로 맞는 TV 인치를 추천하고, 32~98인치 화면의 가로·세로 길이와 보기 좋은 거리를 보여 줍니다.", keys: ["TV 크기 추천", "TV 거리 인치", "TV 시청거리", "65인치 75인치 거리", "거실 TV 크기", "TV 인치별 가로 길이", "75인치 크기", "85인치 거리"], related: ["kepco-appliance", "bulky-waste"], form: TV_FORM, info: TV_INFO },
];
