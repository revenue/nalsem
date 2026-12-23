// 2027 이직·부업운 페이지: 복사한 엔진이 원본과 같은 결과를 내는지(표본), 화면 문구 원칙, 개인정보. `npm test`
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { careerReading, shareCard } from "../docs/assets/saju-reading.js";

const html = readFileSync("docs/saju-2027-career/index.html", "utf8");
const ui = readFileSync("docs/assets/saju-2027-ui.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // 주석 제외

test("만세력 표본: 1992-08-14 07:20 → 임신년 무신월 (원본 저장소 시험과 같은 기준)", () => {
  const r = careerReading({ year: 1992, month: 8, day: 14, hour: 7, minute: 20 }, { concern: "move" });
  assert.equal(r.saju.pillars.year.name, "임신");
  assert.equal(r.saju.pillars.month.name, "무신");
  assert.ok(r.saju.pillars.hour);
  assert.equal(r.months.length, 12);
});

test("고민 4종 × 생년 표본에서 빈 문장·과장 표현이 없다", () => {
  const BAD = /반드시|무조건|100%|확실히|맞힌|대박|undefined|null|NaN/;
  for (const concern of ["move", "side", "promote", "first"]) for (const y of [1950, 1975, 1988, 1999, 2010]) {
    const r = careerReading({ year: y, month: 3, day: 9 }, { concern });
    const text = [r.headline, ...r.free, r.lifeLine, r.tip, r.basis, ...Object.values(shareCard(r))].join(" ");
    assert.doesNotMatch(text, BAD, `${concern} ${y}`);
    assert.ok(r.free.every((t) => t.length > 10), `${concern} ${y}`);
    assert.ok(!r.saju.pillars.hour, "시간 없으면 시 기둥 없음");
  }
});

test("페이지: 재미·참고용 고지, 계산 기준, 유료판은 준비 중", () => {
  assert.match(html, /재미·참고용/);
  assert.match(html, /동경 127도/);
  assert.match(html, /준비 중/);
  assert.match(html, /saju-2027-ui\.js/);
});

test("개인정보: 생년월일을 통계·저장소·주소로 보내지 않는다", () => {
  assert.doesNotMatch(ui, /localStorage|sessionStorage|history\.|location\.(search|hash)\s*=|fetch\(/);
  for (const call of ui.match(/track\("[a-z_]+", \{[^}]*\}/g) || []) assert.doesNotMatch(call, /year|month|day|birth|date/, call);
});

test("음력 입력: 화면에 양력·음력 선택과 윤달, 변환은 공용 엔진(N.toSolar) 사용", () => {
  assert.match(html, /data-cal="lunar"/);
  assert.match(html, /id="sj-leap"/);
  assert.match(ui, /N\.toSolar\(y, m, d, leap\)/);
});

test("유료 미리보기: 결과 상자에서 예시 미리보기로 잇고, 결제는 준비 중으로만 보인다", () => {
  assert.match(ui, /id="sj-preview"/);
  assert.match(ui, /trackShown\("saju_paid_preview", shown\)/);
  const sec = (html.match(/<section class="sj-paid" id="sj-paid" hidden[\s\S]*?<\/section>/) || [])[0];
  assert.ok(sec, "미리보기 칸이 페이지에 있다");
  assert.match(sec, /예시/);
  assert.match(sec, /준비 중/);
  assert.match(sec, /재미·참고용/);
  assert.equal((sec.match(/class="on"/g) || []).length, 2, "열린 달은 2개");
  assert.equal((sec.match(/잠긴 달/g) || []).length, 10, "잠긴 달은 10개");
  assert.match(sec, /움직이기 좋은 달<\/b>/, "둘째로 연 달은 움직이기 달");
  assert.doesNotMatch(sec, /결제하기|구매하기|지금 결제|<form/, "결제가 되는 것처럼 보이지 않음");
  const btns = sec.match(/<button[^>]*>/g) || [];
  assert.equal(btns.length, 2, "미리보기 안 버튼은 가격 반응 2개뿐");
  btns.forEach((b) => assert.match(b, /data-vote="(ok|lower)"/));
  assert.doesNotMatch(sec, /반드시|무조건|100%|확실히|맞힌|대박/);
});

test("고지: 미리보기에 자동 생성·재미 참고용·본인 판단, 'AI가 쓴' 같은 과장 표시 없음", () => {
  const sec = (html.match(/<section class="sj-paid" id="sj-paid" hidden[\s\S]*?<\/section>/) || [])[0];
  const notice = (sec.match(/<p class="note sj-notice">([\s\S]*?)<\/p>/) || [])[1];
  assert.ok(notice, "미리보기 고지 한 줄이 있다");
  assert.match(notice, /자동으로 만든/);
  assert.match(notice, /재미·참고용/);
  assert.match(notice, /본인 판단/);
  assert.match(html, /프로그램이 미리 써 둔 문장/, "이 풀이에 대해 칸에도 만드는 방식을 밝힌다");
  const page = html.replace(/<script[\s\S]*?<\/script>/g, "");
  assert.doesNotMatch(page, /AI|인공지능|역술가가 직접|전문가가 (쓴|풀이)/, "만드는 방식을 과장하지 않는다");
});

test("취업운 FAQ: 실제 '첫 취업' 문장 갈래와 맞고, 합격을 약속하지 않으며, FAQPage에 들어간다", () => {
  assert.match(html, /<h2>2027 취업운은 어떻게 보나요\?<\/h2>/);
  assert.match(html, /"name":"2027 취업운은 어떻게 보나요\?"/, "FAQPage 구조화 데이터에 반영");
  assert.match(html, /합격 여부는 풀이로 알 수 없어요/);
  assert.doesNotMatch(html, /합격(을)? (보장|확실)|반드시 (합격|붙)/);
  assert.match(html, /data-c="first"[^>]*>첫 취업</, "FAQ가 말하는 '첫 취업' 선택지가 화면에 있다");
  for (const href of ["/exam-planner/", "/insurance/", "/minimum-wage/"]) assert.ok(html.includes(`href="${href}"`), href);
});

test("가격 반응: 미리보기에서 2,900원 괜찮음/더 싸야 함을 묻고, 결제 없음을 밝히고, 고민·답만 보낸다", () => {
  const sec = (html.match(/<section class="sj-paid" id="sj-paid" hidden[\s\S]*?<\/section>/) || [])[0];
  assert.match(sec, /결제는 아직 없어요/);
  assert.match(sec, /2,900원이면 볼래요/);
  assert.match(sec, /더 싸야 볼래요/);
  assert.match(sec, /id="sj-vote-msg" hidden>[^<]*결제는 아직 열리지 않았어요/);
  assert.match(ui, /trackShown\("saju_price_vote", lastShown, \{ vote: b\.dataset\.vote \}\)/);
  assert.doesNotMatch(ui, /saju_price_vote[^\n]*(year|month|day|hour|birth)/, "가격 반응에 생년월일을 넣지 않는다");
});

test("승진운 FAQ: 실제 '승진·인정' 문장 갈래와 맞고, 승진을 단정하지 않으며, FAQPage에 들어간다", () => {
  assert.match(html, /<h2>2027 승진운은 어떻게 보나요\?<\/h2>/);
  assert.match(html, /"name":"2027 승진운은 어떻게 보나요\?"/, "FAQPage 구조화 데이터에 반영");
  assert.match(html, /승진 여부·시기는 풀이로 단정할 수 없어요/);
  assert.doesNotMatch(html, /승진(을|이)? (보장|확실)|반드시 승진/);
  assert.match(html, /data-c="promote"[^>]*>승진·인정</, "FAQ가 말하는 '승진·인정' 선택지가 화면에 있다");
  const eng = readFileSync("docs/assets/saju-reading.js", "utf8");
  for (const k of ["팀 성과로 말하세요", "분기마다 성과를 한 장으로 정리하세요", "매출·절감액을 기록해 두세요", "맡은 책임을 끝까지 마무리", "멘토 한 명과 정기적으로 이야기하세요"]) assert.ok(eng.includes(k), `화면 갈래 문장: ${k}`);
  for (const href of ["/insurance-2027-change/", "/overtime-pay/"]) assert.ok(html.includes(`href="${href}"`), href);
  for (const p of ["insurance-2027-change", "overtime-pay"]) assert.ok(readFileSync(`docs/${p}/index.html`, "utf8").includes('href="/saju-2027-career/"'), `${p} 함께 보기`);
});

test("설 시즌 쪽(세뱃돈·명절 날짜) '함께 보기'에 무료판 링크가 있다", () => {
  for (const p of ["sebaetdon", "folk-holidays-2027"]) assert.ok(readFileSync(`docs/${p}/index.html`, "utf8").includes('href="/saju-2027-career/"'), `${p} 함께 보기`);
});

test("신년운세 직업운·재물운 FAQ: 직업운 갈래만 있고 재물운 전체 풀이가 없다고 밝히며, FAQPage에 들어간다", () => {
  assert.match(html, /<h2>2027 신년운세 직업운·재물운도 볼 수 있나요\?<\/h2>/);
  assert.match(html, /"name":"2027 신년운세 직업운·재물운도 볼 수 있나요\?"/, "FAQPage 구조화 데이터에 반영");
  assert.match(html, /재물운\(돈이 들어오고 나가는 흐름\) 전체 풀이는 없어요/);
  assert.match(html, /수입이 얼마일지는 예측하지 않아요/);
  assert.doesNotMatch(html, /정확한 (운세|풀이)|재물운 (보장|대박)/);
  for (const c of ["move", "side", "promote"]) assert.match(html, new RegExp(`data-c="${c}"`), `고민 선택지 ${c}`);
  for (const p of ["zodiac-age", "lunar-yearly"]) assert.ok(readFileSync(`docs/${p}/index.html`, "utf8").includes('href="/saju-2027-career/"'), `${p} 함께 보기`);
});

test("삼재 페이지: 2027년 삼재띠(엔진과 같은 돼지·토끼·양띠 날삼재)와 무료판 본문 링크", () => {
  const p = readFileSync("docs/samjae/index.html", "utf8");
  assert.match(p, /<title>삼재 계산기 \| 날셈<\/title>/);
  assert.match(p, /2027년\(정미년\) 삼재띠는 돼지·토끼·양띠\(날삼재\)/);
  assert.match(p, /<b>2027년\(정미년\)<\/b>은 돼지·토끼·양띠의 날삼재/);
  assert.match(p, /<a href="\/saju-2027-career\/">2027 이직운·부업운 무료 사주<\/a>/);
  assert.doesNotMatch(p, /coupang/i, "삼재 쪽에 제휴 링크를 새로 넣지 않음");
  // 2028년(무신)부터 드는 띠: 본문·구조화 데이터 모두 인·오·술(호랑이·말·개)띠. 신년에 드는 삼재는 신자진이 아니라 인오술이다
  const next = [...p.matchAll(/2028년\(무신년\)부터는 ([^ ]+)띠의 들삼재/g)].map((m) => m[1]);
  assert.ok(next.length >= 2 && next.every((x) => x === "호랑이·말·개"), `2028 들삼재 띠: ${next}`);
});

test("출생년도 나이 일람표: 2027년 환갑·칠순·팔순 출생연도가 calc.js 나이 용어(세는나이)와 같음", () => {
  const p = readFileSync("docs/birthyear-age/index.html", "utf8");
  const src = readFileSync("docs/assets/calc.js", "utf8");
  for (const [a, t] of [[61, "환갑"], [70, "고희"], [80, "산수"]]) assert.match(src, new RegExp(`\\[${a}, "${t}`), `${t}=세는나이 ${a}`);
  const born = (a) => 2027 - a + 1;
  assert.match(p, new RegExp(`2027년 환갑은 ${born(61)}년생, 칠순은 ${born(70)}년생, 팔순은 ${born(80)}년생\\(세는나이 기준\\)`));
  assert.match(p, new RegExp(`<b>2027년</b>에 환갑\\(만 60세\\)을 맞는 사람은 ${born(61)}년생`));
  assert.match(p, new RegExp(`만나이로 치르는 집이라면 ${born(70) - 1}년생·${born(80) - 1}년생`));
  assert.doesNotMatch(p, /coupang/i, "제휴 링크를 새로 넣지 않음");
});

test("휴대폰 화면: 풀이·미리보기·입력 오류로 스크롤할 때 고정 머리글(아래끝 72px)에 가리지 않는다", () => {
  const m = readFileSync("docs/assets/site.css", "utf8").match(/^html \{[^}]*scroll-padding-top: (\d+)px/m);
  assert.ok(m, "공용 스크롤 여백");
  assert.doesNotMatch(html, /scroll-margin-top/, "쪽별 여백이 겹치지 않는다");
  assert.ok(Number(m[1]) >= 80, "머리글 72px보다 넉넉히");
  assert.equal((ui.match(/dateErr\(/g) || []).length, 3, "음력·양력 오류가 같은 안내 함수를 쓴다(정의 1 + 호출 2)");
  assert.match(ui, /function dateErr\(msg\)[^\n]*scrollIntoView/, "안내가 화면 밖이면 보이게 스크롤");
});

test("느린 망: 스크립트가 뜨기 전에 '무료로 보기'를 눌러도 새로고침으로 입력이 지워지지 않는다", () => {
  assert.match(html, /<form id="sj"[^>]* onsubmit="return false"/);
});

// 화면 스크립트에서 통계 함수만 불러온다(입력 양식이 없으면 화면 연결은 건너뛴다)
async function stats() {
  const had = "document" in globalThis, old = globalThis.document;
  globalThis.document = { getElementById: () => null };
  try { return await import("../docs/assets/saju-2027-ui.js"); } finally { if (had) globalThis.document = old; else delete globalThis.document; }
}

test("표본 구분: 미리 채운 날짜와 같은 날이면 표본, 하루라도 다르면 자기 입력(고민·시각은 보지 않음)", async () => {
  const { isSample } = await stats();
  assert.match(html, /id="sj-date"[^>]* value="1992-08-14"/, "표본 채움은 그대로");
  assert.equal(isSample({ year: 1992, month: 8, day: 14 }, "1992-08-14"), true);
  assert.equal(isSample({ year: 1992, month: 8, day: 14, hour: 3, minute: 0 }, "1992-08-14"), true, "시각만 바꾸면 표본");
  assert.equal(isSample({ year: 1992, month: 8, day: 15 }, "1992-08-14"), false);
  assert.equal(isSample({ year: 1985, month: 8, day: 14 }, "1992-08-14"), false);
  assert.equal(isSample({ year: 1992, month: 8, day: 14 }, ""), false, "빈 칸 시작으로 바꾸면 표본이 없다");
});

test("표본 구분: 기존 이벤트 이름은 그대로 1번, 자기 입력이면 saju_own_* 을 하나 더 보낸다", async () => {
  const { statEvents } = await stats();
  for (const n of ["reading_complete", "card_save", "paid_preview", "paid_interest"]) {
    assert.deepEqual(statEvents("saju_" + n, { concern: "side", sample: true }), [["saju_" + n, { concern: "side", sample_input: 1 }]]);
    assert.deepEqual(statEvents("saju_" + n, { concern: "side", sample: false }), [["saju_" + n, { concern: "side", sample_input: 0 }], ["saju_own_" + n, { concern: "side" }]]);
  }
});

test("가격 반응: 답(ok/lower)과 표본 여부를 이벤트 이름만으로 읽을 수 있다", async () => {
  const { statEvents } = await stats();
  const names = (sample, vote) => statEvents("saju_price_vote", { concern: "move", sample }, { vote }).map((e) => e[0]);
  assert.deepEqual(names(false, "ok"), ["saju_price_vote", "saju_own_price_ok"]);
  assert.deepEqual(names(false, "lower"), ["saju_price_vote", "saju_own_price_lower"]);
  assert.deepEqual(names(true, "ok"), ["saju_price_vote", "saju_sample_price_ok"]);
  assert.deepEqual(names(true, "lower"), ["saju_price_vote", "saju_sample_price_lower"]);
});

test("표본 구분: 생년월일 값은 매개변수에 없고, 표본 여부는 풀이를 그릴 때 정해진다", async () => {
  const { statEvents } = await stats();
  const ok = new Set(["concern", "sample_input", "has_time", "lunar_input", "vote"]);
  const all = [...statEvents("saju_reading_complete", { concern: "move", sample: false }, { has_time: 1, lunar_input: 0 }), ...statEvents("saju_price_vote", { concern: "move", sample: false }, { vote: "ok" })];
  for (const [, p] of all) for (const k of Object.keys(p)) assert.ok(ok.has(k), k);
  assert.match(ui, /render\(R\.careerReading\(birth, \{ concern, today: R\.todayKst\(\) \}\), conv && conv\.label, isSample\(birth, \$\("sj-date"\)\.defaultValue\)\)/);
  assert.equal((ui.match(/[^.\w]track\(/g) || []).length, 1, "모든 이벤트가 trackShown을 거친다");
});

test("풀이 문장: 2026년 12월에 읽어도 맞는 연도, 넷을 모두 '적은 편'이라 하지 않음, 수입·취업 결과 단정 없음", () => {
  for (const concern of ["move", "side", "promote", "first"]) for (let d = 1; d <= 10; d += 1) {
    const r = careerReading({ year: 1995, month: 3, day: d, hour: 9 }, { concern });
    const text = [r.headline, ...r.free, r.lifeLine, r.tip, ...Object.values(shareCard(r))].join(" ");
    assert.doesNotMatch(text, /올해|돈이 되는 해|결과가 나오기 쉬운/, `${concern} ${d}`);
  }
  assert.doesNotMatch(careerReading({ year: 1969, month: 3, day: 2 }).tip, /적은 편/);
  assert.doesNotMatch(ui, /올해/, "결과 화면 문구");
  assert.match(ui, /m\.start\.year === 2027 \? "" : `\$\{m\.start\.year\}년 `/, "소한 달은 2028년으로 표시");
});

test("해가 지나도: 이미 끝난 달을 '첫 달'로 권하지 않고, 입춘 전과 첫 달에는 문구가 그대로다", async () => {
  const { teaserText } = await stats();
  const birth = { year: 1987, month: 7, day: 26 };
  for (const concern of ["move", "side", "promote", "first"]) for (let d = 1; d <= 10; d += 1) {
    const at = (today) => careerReading({ ...birth, day: d }, { concern, today });
    const base = at(undefined);
    for (const t of [{ year: 2026, month: 12, day: 27 }, { year: 2027, month: 1, day: 2 }, { year: 2027, month: 2, day: 5 }]) assert.equal(teaserText(at(t)), teaserText(base));
    assert.match(teaserText(base), /움직이기 좋은 달은 <b>\d+개<\/b>예요\. 첫 달은 <b>/);
    const r = at({ year: 2027, month: 3, day: 15 }), text = teaserText(r);
    assert.doesNotMatch(text, /2월 4일\(입춘\)/, text);
    if (base.months[0].fit === 2) assert.match(text, /이미 지난 달을 빼면 <b>\d+개<\/b>/, text);
    assert.equal(r.months[r.teaser.firstBestOrder].past, false);
  }
  const end = teaserText(careerReading(birth, { concern: "move", today: { year: 2028, month: 2, day: 10 } }));
  assert.match(end, /모두 지났어요/);
  assert.doesNotMatch(end, /null|undefined/);
});

test("화면: 오늘 날짜(한국)를 풀이에 넘기고, 안내에 2027년을 '올해'라 쓰지 않는다", () => {
  assert.match(ui, /R\.careerReading\(birth, \{ concern, today: R\.todayKst\(\) \}\)/);
  const page = html.replace(/<script[\s\S]*?<\/script>/g, "");
  assert.doesNotMatch(page, /올해 일하는 흐름/);
  assert.match(page, /이미 지난 달은 빼고/);
});
