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
