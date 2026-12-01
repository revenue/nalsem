// 전기요금·생활비: 대형폐기물 값 조회. 자료는 tools/build-waste.mjs 로 만든다(갱신: 분기 1회, data.go.kr 15114146).
import { readFileSync } from "node:fs";

import { pickCard, COUPANG_DISCLOSURE } from "../affiliate.mjs";
import { MOVE_PICKS } from "./date.mjs";
import { card, P, UL, a, selField } from "./kit.mjs";
export const D = JSON.parse(readFileSync("src/calculators/waste-data.json", "utf8"));
const won = (n) => n.toLocaleString("ko-KR") + "원";
const SRC = a("https://www.data.go.kr/data/15114146/standard.do", "공공데이터포털 전국대형폐기물수거수수료정보표준데이터");
const CHIPS = ["매트리스", "침대", "소파", "장롱", "책상", "의자", "식탁", "서랍장", "냉장고", "세탁기", "텔레비전", "자전거"];
const FORM = `<form id="bw" autocomplete="off" novalidate>
  <div class="form-row cols-2">${selField("bw-sido", "시·도", [["", "불러오는 중"]])}${selField("bw-sgg", "시·군·구", [["", "시·도를 먼저 고르세요"]])}</div>
  <p class="help" id="bw-msg" role="status">지역을 고르면 그 지역의 품목과 값을 보여 줍니다.</p>
  <div id="bw-search" hidden>
    <div class="field"><label for="bw-q">버릴 물건 찾기</label><input id="bw-q" type="search" placeholder="매트리스" autocomplete="off"><p class="help">찾은 품목을 누르면 아래 합계에 들어갑니다.</p></div>
    <div class="chips" id="bw-chips">${CHIPS.map((c) => `<button type="button" class="chip">${c}</button>`).join("")}</div>
    <div class="bw-hits" id="bw-hits" aria-live="polite"></div>
  </div>
</form>`;
const M = D.mattress;
const INFO = [
  card("같은 매트리스도 지역마다 값이 다른가요?", P(`네. 대형폐기물 수수료는 시·군·구가 조례로 정합니다. 1인용 일반 매트리스 값을 읽을 수 있는 ${M.n}개 지역을 비교하면 가장 싼 곳은 <b>${won(M.min.fee)}</b>(${M.min.sgg} 등 ${M.low}곳), 가장 비싼 곳은 <b>${won(M.max.fee)}</b>(${M.max.sgg}), 가운데 값은 <b>${won(M.median)}</b>입니다.`), `${SRC}, 날셈 집계 (${D.date})`),
  card("대형폐기물은 어떤 순서로 버리나요?", UL(["구청 홈페이지나 주민센터, 지역에서 쓰는 신고 앱에서 품목을 골라 신고합니다.", "수수료를 내고 받은 신고번호나 스티커를 물건에 붙입니다.", "정한 날짜와 장소에 내놓습니다. 장롱처럼 큰 물건은 분리해서 내놓아야 하는 곳이 많습니다.", "표에 없는 품목은 가장 비슷한 품목의 값을 적용하는 곳이 많습니다. 신고할 때 확인하세요."])),
  card("가전제품도 돈을 내야 하나요?", P(`냉장고·세탁기·에어컨·텔레비전 같은 가전은 ${a("https://15990903.or.kr", "폐가전 무상방문수거")}(1599-0903)로 무료로 버릴 수 있습니다. 작은 가전은 여러 개를 모아야 하는 등 조건이 있고, 부품이 빠졌거나 원형이 훼손된 제품은 안 될 수 있으니 신청할 때 확인하세요.`)),
  pickCard({ title: "이사 짐 싸기", intro: "버릴 짐을 정리한 뒤 많이 찾는 이사 박스와 압축팩입니다(2026-11-26 확인).", groups: MOVE_PICKS }),
  card("이 페이지에 대해", UL([`전국 지자체가 올린 자료 가운데 <b>${D.regions}개 지역 ${D.items.toLocaleString("ko-KR")}개 품목</b>을 담았습니다. 자료를 올리지 않은 지역은 목록에 없습니다.`, `지역마다 자료 기준일이 다르고 ${D.old}곳은 2024년 이전 자료입니다. 값이 바뀌었을 수 있으니 신고 전에 구청 금액을 확인하세요.`, "날셈은 정부·지자체 공식 사이트가 아니며 신고를 대신하지 않습니다.", COUPANG_DISCLOSURE])),
].join("");
export const waste = [{
  slug: "bulky-waste", cat: "bill", title: "대형폐기물 스티커 값 조회", short: "우리 동네에서 이 짐 버리면 얼마",
  lede: `시·군·구를 고르고 버릴 물건을 담으면 대형폐기물 스티커 값을 더해 줍니다. 전국 ${D.regions}개 지역이 공개한 수수료 자료를 씁니다. <span class="kp-disc">${COUPANG_DISCLOSURE}</span>`,
  description: `대형폐기물 스티커 값 조회. 전국 ${D.regions}개 시·군·구가 공공데이터로 공개한 수수료 ${D.items.toLocaleString("ko-KR")}개 품목에서 매트리스·소파·장롱·책상 등 버릴 물건을 골라 합계를 계산하고, 무료로 버릴 수 있는 가전도 알려 줍니다.`,
  keys: ["대형폐기물 스티커 가격", "대형폐기물 수수료", "매트리스 버리는 비용", "소파 버리기", "장롱 버리는 가격", "침대 폐기 비용", "가구 버리는 법", "이사 버릴 짐", "폐가전 무상수거"],
  related: ["son-eomneun-nal", "kepco-appliance"],
  form: FORM, assets: ["waste.js", "waste-ui.js"], info: INFO,
}];
