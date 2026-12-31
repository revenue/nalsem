// 고효율 가전 지원금 엔진 검증 (docs/assets/kepco.js). `npm test`
// 기대값은 손으로 계산했다. 규칙 출처: 한전 고효율 가전 지원사업 사업안내·지원품목·자주묻는질문 (2026-11-22 확인)
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";

const ctx = { console };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync("docs/assets/kepco.js", "utf8"), ctx, { filename: "kepco.js" });
const K = ctx.KEPCO;
assert.ok(K, "KEPCO 전역이 없음");
const J = (x) => JSON.parse(JSON.stringify(x));

let n = 0, failed = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { failed++; console.error("FAIL " + name + "\n  " + e.message); } };

// ── 1. 공식 표와 같은가 ──
t("지원율: 6개 유형 30%, 3개 유형 15%", () => {
  assert.equal(K.TYPES.length, 9);
  assert.equal(K.TYPES.filter((x) => x.rate === 30).length, 6);
  assert.deepEqual(J(K.TYPES.filter((x) => x.rate === 15).map((x) => x.id)), ["multichild", "bigfamily", "birth"]);
});
t("지원품목 표 (등급·적용기준 시행일)", () => {
  const got = Object.fromEntries(K.ITEMS.map((i) => [i.id, `${i.grade}/${K.dot(i.since)}`]));
  assert.deepEqual(J(got), {
    fridge: "1/21.10.01", kimchi: "1/23.05.01", "ac-wall": "1/21.10.01", "ac-other": "3/21.10.01",
    washer: "2/22.11.01", drum: "1/22.11.01", rice: "1/18.04.01", vacuum: "3/19.01.01", purifier: "1/18.01.01",
    tv: "1/22.01.01", dehumid: "1/24.07.01", dryer: "1/20.03.01", dishwasher: "1/25.01.01",
  });
  assert.equal(new Set(K.ITEMS.map((i) => i.label)).size, K.ITEMS.length);
  assert.equal(K.LIMIT, 300000);
});

// ── 2. 대상 여부 ──
t("등급 기준: 드럼 2등급 불가, 일반 세탁기 2등급 가능, 스탠드 에어컨 3등급 가능, 벽걸이 2등급 불가", () => {
  assert.equal(K.eligible("drum", 2, "yes").reason, "grade");
  assert.equal(K.eligible("drum", 2, "yes").need, 1);
  assert.equal(K.eligible("washer", 2, "yes").ok, true);
  assert.equal(K.eligible("ac-other", 3, "yes").ok, true);
  assert.equal(K.eligible("ac-wall", 2, "yes").ok, false);
  assert.equal(K.eligible("vacuum", 4, "yes").ok, false);
});
t("적용기준 시행일: 이전이면 불가, 모르면 가능하되 확인 표시", () => {
  assert.equal(K.eligible("tv", 1, "no").reason, "date");
  const u = K.eligible("tv", 1, "unknown");
  assert.equal(u.ok, true); assert.equal(u.check, "date"); assert.equal(u.since, "2022-01-01");
  assert.equal(K.eligible("tv", 1, "yes").check, null);
});
t("등급 미입력·없는 품목", () => {
  assert.equal(K.eligible("tv", 0, "yes").reason, "grade-missing");
  assert.equal(K.eligible("freezer", 1, "yes").reason, "item");
});

// ── 3. 지원금 계산 ──
t("수급자 30%, 작년 10만 원 받음, 냉장고 150만 원 → 남은 한도 20만 원에서 멈춤", () => {
  const r = K.calc({ typeId: "basic", prior: 100000, rows: [{ item: "fridge", grade: 1, dateOk: "yes", price: 1500000 }] });
  assert.equal(r.rate, 30);
  assert.equal(r.remainingBefore, 200000);
  assert.equal(r.rows[0].raw, 450000); // 150만 × 30%
  assert.equal(r.total, 200000);
  assert.equal(r.rows[0].capped, true);
  assert.equal(r.net, 1300000);
  assert.equal(r.remainingAfter, 0);
  assert.equal(r.limitHit, true);
});
t("다자녀 15%, 세탁기 89만 + TV 120만 → 13.35만 + 16.65만(한도) = 30만 원", () => {
  const r = K.calc({ typeId: "multichild", rows: [
    { item: "washer", grade: 2, dateOk: "yes", price: 890000 },
    { item: "tv", grade: 1, dateOk: "unknown", price: 1200000 },
  ] });
  assert.equal(r.rows[0].support, 133500); // 89만 × 15%
  assert.equal(r.rows[1].raw, 180000); // 120만 × 15%
  assert.equal(r.rows[1].support, 166500); // 30만 − 13.35만
  assert.equal(r.total, 300000);
  assert.equal(r.price, 2090000);
  assert.equal(r.net, 1790000);
});
t("대상이 아닌 제품은 0원이고 한도를 쓰지 않음", () => {
  const r = K.calc({ typeId: "birth", rows: [
    { item: "drum", grade: 2, dateOk: "yes", price: 1000000 },
    { item: "dryer", grade: 1, dateOk: "yes", price: 1000000 },
  ] });
  assert.equal(r.rows[0].support, 0);
  assert.equal(r.rows[1].support, 150000);
  assert.equal(r.remainingAfter, 150000);
});
t("이미 30만 원 넘게 받았으면 0원", () => {
  const r = K.calc({ typeId: "disabled", prior: 300000, rows: [{ item: "tv", grade: 1, dateOk: "yes", price: 2000000 }] });
  assert.equal(r.total, 0); assert.equal(r.remainingBefore, 0); assert.equal(r.limitHit, false);
  assert.equal(K.calc({ typeId: "disabled", prior: 450000, rows: [] }).remainingBefore, 0);
});
t("원 미만 버림", () => {
  const r = K.calc({ typeId: "bigfamily", rows: [{ item: "purifier", grade: 1, dateOk: "yes", price: 1234567 }] });
  assert.equal(r.total, 185185); // 1,234,567 × 15% = 185,185.05
});
t("유형 없음 → 오류", () => {
  assert.equal(K.calc({ typeId: "", rows: [] }).error, "type");
});

// ── 4. 마감까지 남은 날 (한국 시간) ──
t("마감 D-day", () => {
  assert.equal(K.daysLeft(new Date("2026-11-21T15:30:00Z")), 39); // 11-22 00:30 KST
  assert.equal(K.daysLeft(new Date("2026-11-22T14:59:00Z")), 39); // 11-22 23:59 KST
  assert.equal(K.daysLeft(new Date("2026-12-31T03:00:00Z")), 0);
  assert.equal(K.daysLeft(new Date("2027-01-01T03:00:00Z")), -1);
});

// ── 5. 표시 형식 ──
t("만 원 표기", () => {
  assert.equal(K.man(200000), "20만 원");
  assert.equal(K.man(0), "0원");
  assert.equal(K.man(133500), "13.4만 원");
  assert.equal(K.wonStr(1300000), "1,300,000원");
});

// ── 6. 공식 사이트 점검 안내 ──
const page = () => readFileSync("docs/kepco-appliance/index.html", "utf8");
t("점검 안내: 값이 있으면 페이지 위쪽(입력칸 앞)에 한 번 나온다", () => {
  const html = page();
  const at = html.indexOf('id="kp-outage"');
  if (!K.OUTAGE) { assert.equal(at, -1); return; }
  assert.ok(at > 0 && at < html.indexOf('id="kf"'), "입력칸보다 앞에 있어야 함");
  assert.equal(html.split('id="kp-outage"').length, 2);
  assert.ok(html.includes(K.outageText(K.OUTAGE).status));
});
t("점검 안내: 공지 시작일·확인일·신청 마감이 들어가고 마감이 늦춰진다고 쓰지 않는다", () => {
  const x = K.outageText({ since: "2026-11-23T12:00", checked: "2026-12-01" });
  assert.ok(x.status.includes("11월 23일 12시"));
  assert.ok(x.status.includes("2026-12-01"));
  assert.ok(x.todo.some((v) => v.includes("1551-1212")));
  assert.ok(x.todo.some((v) => v.includes("12월 31일") && v.includes("연장 안내는 확인하지 못했습니다")));
  // 마감 전 재개 여부는 확정되지 않았으므로 '~수 있어요'로만 쓰고 확인일을 붙인다
  const late = x.todo.find((v) => v.includes("올해분"));
  assert.ok(late && late.includes("어려울 수 있어요") && late.includes("2026-12-01 확인") && late.includes("한전 공지"));
});
t("점검 안내: 값을 null 로 두면 문구가 없다", () => { assert.equal(K.outageText(null), null); });

t("신청 안내 상자: 입력칸 앞에 한 번, 진행 중이면 확인일·마감·예산·대상 불일치를, 예산 0이면 소진 안내를 정적 HTML 에 낸다", () => {
  const html = page();
  const at = html.indexOf('id="kp-notice"');
  assert.ok(at > 0 && at < html.indexOf('id="kf"'));
  assert.equal(html.split('id="kp-notice"').length, 2);
  assert.ok(!html.includes("멈춰 있습니다") || K.OUTAGE);
  if (K.BUDGET.won <= 0) { for (const line of K.closedText("soldout").lines) assert.ok(html.includes(line), line); return; }
  if (!K.NOTICE) return;
  assert.equal(K.OUTAGE, null, "멈춤 안내와 신청 안내를 같이 내면 안 됨");
  const x = K.noticeText(K.NOTICE);
  for (const line of x.lines) assert.ok(html.includes(line), line);
  const all = x.lines.join(" ");
  for (const w of ["2026년 12월 31일까지", "더 일찍 끝납니다", "평일 09:00~18:00", K.eok(K.BUDGET.won), `${K.BUDGET.checked} ${K.BUDGET.time} 기준`, "한전 첫 화면에서 확인하세요", "다자녀·대가족·출산", "1551-1212"]) assert.ok(all.includes(w), w);
});

// ── 7. 신청 상태: 진행 중 / 예산 소진 / 기간 종료 ──
const LEFT = { won: 10000000, checked: "2026-12-22", time: "13시" }, ZERO = { won: 0, checked: "2026-12-24", time: "10시" };
t("상태: 한국 시간 12-31 자정에 종료로 바뀌고, 예산 0이면 소진, 둘 다면 종료", () => {
  assert.equal(K.status(new Date("2026-12-31T14:59:59Z"), LEFT), "shut"); // 18:00에 신청 사이트가 닫힌 뒤
  assert.equal(K.status(new Date("2026-12-31T15:00:00Z"), LEFT), "ended"); // 2027-01-01 00:00 KST
  assert.equal(K.status(new Date("2026-12-24T03:00:00Z"), ZERO), "soldout");
  assert.equal(K.status(new Date("2027-01-02T03:00:00Z"), ZERO), "ended");
});
t("종료·소진 문구: 끝났다는 것, 2027년 발표 미확인, 지원금 없이 사는 제품임을 알린다", () => {
  assert.equal(K.closedText("open"), null);
  const e = K.closedText("ended"), s = K.closedText("soldout", ZERO);
  assert.ok(e.lines[0].includes("2026년 12월 31일에 끝났습니다"));
  assert.ok(s.lines[0].includes("0원") && s.lines[0].includes("2026-12-24 10시 확인"));
  for (const c of [e, s]) {
    const all = c.lines.join(" ");
    assert.ok(all.includes(`아직 확인된 발표가 없습니다(${K.NEXT.checked} 확인)`));
    assert.ok(c.buy.includes("지원금 없이"));
    assert.ok(c.calc.includes("참고용"));
    assert.ok(!/남았습니다|받을 수 있습니다|신청하세요/.test(all));
  }
});
t("오래된 예산값: 확인한 날에는 없고, 다음 날(한국 시간)부터 며칠 전 값인지 알린다", () => {
  assert.equal(K.staleText(new Date("2026-12-22T14:59:00Z"), LEFT), null);
  assert.ok(K.staleText(new Date("2026-12-22T15:00:00Z"), LEFT).includes("1일 전"));
  assert.ok(K.staleText(new Date("2026-12-28T03:00:00Z"), LEFT).includes("6일 전"));
});
t("정적 HTML: 날짜가 지나면 거짓이 되는 문구가 없고, 제품표 안내가 대가 문구 바로 뒤에 있다", () => {
  const html = page();
  for (const w of ["한전 신청 사이트 다시 열림", "올해는 15만 원", "지금 기준으로 지원 대상"]) assert.ok(!html.includes(w), w);
  assert.match(html, /kp-disc-top">[^<]*수수료를 받습니다[^<]*<\/p><p id="kp-pick-state">/);
  for (const m of html.matchAll(/<a [^>]*link\.coupang\.com[^>]*>/g)) assert.ok(m[0].includes('rel="sponsored nofollow noopener"'));
});
t("화면: 종료·소진이면 지원금 대신 상태를, 실제 부담은 결제 금액 그대로 보인다", () => {
  const ui = readFileSync("docs/assets/kepco-ui.js", "utf8");
  assert.ok(ui.includes("const hero = closed"));
  assert.match(ui, /실제 부담 \(지원금 없음\)<\/div><div class="v">\$\{K\.man\(r\.price\)\}</);
  assert.ok(ui.includes('closed ? "지원 없음" : K.wonStr(x.support)'));
  assert.ok(ui.includes("쿠팡 파트너스 링크로, 구매하면 날셈이 수수료를 받습니다"));
});
t("재개 안내: 15% 유형 결과에만 확인 문구를 붙인다", () => {
  const ui = readFileSync("docs/assets/kepco-ui.js", "utf8");
  assert.ok(ui.includes("t.id === h.typeId)"), "입력값 이름은 typeId");
  assert.ok(ui.includes("kind.rate === 15) warn.push(notice.rate15)"));
  assert.equal(K.noticeText(null), null);
});

// ── 8. 신청 사이트 운영시간 (평일 09:00~18:00, 12-31까지, 한국 시간) ──
const kst = (s) => new Date(s + "+09:00");
const hrs = (s, b = LEFT) => K.hoursText(kst(s), b);
t("운영시간: 평일 09:00~17:59는 안내 없음, 08:59·18:00은 닫힘", () => {
  assert.equal(hrs("2026-12-23T09:00:00"), null);
  assert.equal(hrs("2026-12-23T17:59:59"), null);
  assert.ok(hrs("2026-12-23T08:59:59").includes("다음 여는 때는 오늘 12월 23일(수) 09:00입니다"));
  assert.ok(hrs("2026-12-23T18:00:00").includes("다음 여는 때는 12월 24일(목) 09:00입니다"));
  assert.ok(hrs("2026-12-22T23:30:00").includes("12월 23일(수) 09:00"));
  assert.ok(hrs("2026-12-23T00:00:00").includes("오늘 12월 23일(수) 09:00"));
});
t("운영시간: 닫힌 안내는 알림·점검 공지·끝난 것이 아님을 알린다", () => {
  const x = hrs("2026-12-22T23:30:00");
  for (const w of ["닫혀 있는 시간", "평일 09:00~18:00", "운영시간이 아닙니다", "점검 공지", "사업이 끝났다는 뜻은 아닙니다", `${K.HOURS.checked} 확인`]) assert.ok(x.includes(w), w);
  assert.ok(!x.includes("공휴일"));
});
t("운영시간: 금요일 밤·토·일은 월요일로 건너뛴다", () => {
  for (const d of ["2026-12-25T22:00:00", "2026-12-26T12:00:00", "2026-12-27T12:00:00"]) {
    assert.ok(hrs(d).includes("다음 여는 때는 12월 28일(월) 09:00입니다"), d);
    assert.ok(!hrs(d).includes("성탄절"), d);
  }
  assert.ok(hrs("2026-12-18T20:00:00").includes("12월 21일(월) 09:00")); // 공휴일이 끼지 않은 금요일 밤
});
t("운영시간: 성탄절은 쉬는 날로 알리고 건너뛴다(한전 안내: 주말 및 공휴일 미운영)", () => {
  const eve = hrs("2026-12-24T20:00:00"), am = hrs("2026-12-25T08:00:00"), day = hrs("2026-12-25T12:00:00");
  for (const x of [eve, am, day]) {
    assert.ok(x.includes("12월 28일(월) 09:00"), x);
    assert.ok(x.includes("12월 25일(금)은 공휴일(성탄절)이라 열지 않습니다") && !x.includes("확인하지 못했습니다"), x);
  }
  assert.ok(eve.includes("닫혀 있는 시간입니다"));
  assert.ok(!day.includes("닫혀 있는 시간입니다") && day.includes("쉬는 날입니다"));
  const line = K.noticeText(K.NOTICE).lines[0];
  assert.ok(line.includes("공휴일인 12월 25일은 열지 않습니다") && !line.includes("확인하지 못했습니다"));
});
t("운영시간: 12-31 17:59까지 열림, 18:00부터는 다음에 연다고 하지 않는다", () => {
  assert.ok(hrs("2026-12-30T19:00:00").includes("12월 31일(목) 09:00"));
  assert.equal(hrs("2026-12-31T17:59:59"), null);
  // 18:00부터는 상태가 "shut"이라 운영시간 줄 대신 상자 전체가 닫힘 안내로 바뀐다
  for (const d of ["2026-12-31T18:00:00", "2026-12-31T23:59:59"]) assert.equal(hrs(d), null, d);
});
t("12-31 18:00~자정: 온라인 신청 사이트가 닫혔으므로 돌려받을 금액 대신 닫힘 안내를 낸다", () => {
  assert.equal(K.status(kst("2026-12-31T17:59:59"), LEFT), "open");
  assert.equal(K.status(kst("2026-12-31T18:00:00"), LEFT), "shut");
  assert.equal(K.status(kst("2026-12-31T23:59:59"), LEFT), "shut");
  assert.equal(K.status(kst("2027-01-01T00:00:00"), LEFT), "ended");
  assert.equal(K.status(kst("2026-12-31T20:00:00"), ZERO), "soldout");
  assert.equal(K.status(kst("2026-12-30T20:00:00"), LEFT), "open");
  const c = K.closedText("shut"), all = [c.title, ...c.lines, c.calc].join(" ");
  assert.ok(c.lines[0].includes("12월 31일 18:00에 끝났습니다") && c.lines[0].includes("신청하기 어렵습니다"));
  assert.ok(c.lines.some((v) => v.includes("아직 확인된 발표가 없습니다")));
  assert.ok(c.buy.includes("지원금 없이"));
  assert.ok(!/다음 여는 때|사업이 끝났다는 뜻은 아닙니다|남았습니다/.test(all));
});
t("마감 뒤: 한전이 띄운 접수 마감 알림을 확인 시각과 함께 알리고, 닫힌 신청내역 화면으로 보내지 않는다", () => {
  for (const st of ["shut", "ended"]) {
    const all = K.closedText(st).lines.join(" ");
    assert.ok(all.includes('"사업종료로 접수가 마감되었습니다."') && all.includes("12월 31일 21시 27분"), st);
    assert.ok(!all.includes("신청내역에서 진행 단계를 확인하세요") && all.includes("신청내역") && all.includes("1551-1212"), st);
    assert.ok(!all.includes("그 뒤에 다시 연다는 안내는"), st);
  }
  // 예산만 떨어진 경우는 신청 사이트가 열려 있으므로 예전 안내를 그대로 쓴다
  const sold = K.closedText("soldout").lines.join(" ");
  assert.ok(sold.includes("신청내역에서 진행 단계를 확인하세요") && !sold.includes("사업종료로"));
  const ui = readFileSync("docs/assets/kepco-ui.js", "utf8");
  assert.ok(ui.includes("closedNote"), "계산 결과의 한전 링크 앞에도 알린다");
  assert.ok(ui.includes("closed.lines.filter((x) => x !== K.closedNote).slice(0, 2)"), "'확인할 것'에 같은 문장을 두 번 내지 않는다");
});
t("정적 문구: 검색 설명·구조화 데이터·예시·홈 카드가 2026년분과 마감을 밝힌다(끝난 뒤에도 거짓이 되지 않게)", () => {
  const html = page(), due = "2026년분 신청은 2026년 12월 31일까지(예산 소진 시 조기 종료)";
  assert.ok(html.match(/<meta name="description" content="([^"]*)"/)[1].includes(due));
  const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
  assert.ok(ld.find((x) => x["@type"] === "WebApplication").description.includes(due));
  const ex = ld.find((x) => x["@type"] === "FAQPage").mainEntity.find((q) => q.name.startsWith("예시"));
  assert.ok(ex.acceptedAnswer.text.startsWith("2026년분 기준 예시입니다."));
  const home = readFileSync("docs/index.html", "utf8");
  assert.ok(!home.includes("가전 사면 얼마 돌려받나") && home.includes("복지할인 가구 가전 지원금, 2026년분 기준"));
});
t("운영시간: 기간 종료·예산 0원이면 안내가 없다", () => {
  assert.equal(hrs("2027-01-01T00:00:00"), null);
  assert.equal(hrs("2027-01-04T20:00:00"), null);
  assert.equal(hrs("2026-12-24T20:00:00", ZERO), null);
});
t("운영시간: 기기 시간대가 달라도 한국 시간으로 계산한다", () => {
  const code = `const c={};c.window=c;require("vm").runInNewContext(require("fs").readFileSync("docs/assets/kepco.js","utf8"),c);`
    + `const b={won:1,checked:"2026-12-22",time:"13시"};console.log(JSON.stringify(["2026-12-22T23:59:59Z","2026-12-23T00:00:00Z","2026-12-23T09:00:00Z","2026-12-31T09:00:00Z"].map((d)=>c.KEPCO.hoursText(new Date(d),b))))`;
  const run = (TZ) => execFileSync(process.execPath, ["-e", code], { env: { ...process.env, TZ }, encoding: "utf8" });
  const seoul = run("Asia/Seoul"), v = JSON.parse(seoul);
  assert.ok(v[0].includes("오늘 12월 23일(수)") && v[1] === null && v[2].includes("12월 24일(목)") && v[3] === null);
  for (const z of ["America/Los_Angeles", "UTC", "Pacific/Kiritimati"]) assert.equal(run(z), seoul, z);
});
t("운영시간: 정적 HTML 에는 '지금' 안내를 넣지 않고 화면에서만 붙인다", () => {
  assert.ok(!page().includes("닫혀 있는 시간"));
});

// ── 쿠팡 링크 클릭 측정 (H1 클릭 10회를 쿠팡 리포트 말고 GA4로도 센다) ──
t("쿠팡 링크에 클릭 표시가 있고 affiliate_click 은 입력값을 보내지 않는다", () => {
  const ui = readFileSync("docs/assets/kepco-ui.js", "utf8");
  const a = ui.match(/<a class="kp-buy kp-buy-row"[^>]*>/);
  assert.ok(a, "쿠팡 링크 템플릿을 못 찾음");
  // 클릭은 calc.js 공용 처리(data-aff-pick)가 센다. 페이지에 따로 세는 코드가 있으면 두 번 세므로 없어야 한다.
  for (const k of ['rel="sponsored nofollow noopener"', "data-aff-pick", 'data-aff-net="coupang"']) assert.ok(a[0].includes(k), k);
  assert.ok(!ui.includes("affiliate_click"), "페이지 자체 affiliate_click 이 있으면 중복 집계");
  const calc = readFileSync("docs/assets/calc.js", "utf8");
  assert.ok(calc.includes('closest("a[data-aff-pick]")'), "공용 클릭 처리가 없음");
  const call = calc.match(/track\("affiliate_click", \{([^}]*)\}/);
  assert.ok(call, "affiliate_click 호출이 없음");
  const keys = [...call[1].matchAll(/(\w+):/g)].map((m) => m[1]).sort();
  assert.deepEqual(keys, ["calculator", "item_id", "network"]);
});

// ── 9. 입력 해석 (2026-12-23): 글자를 지우고 숫자만 읽어 다른 금액으로 계산하던 것 ──
t("입력: 전각 숫자·쉼표·'만원'·'원'을 붙인 금액을 바르게 읽는다", () => {
  for (const [s, v] of [["", 0], ["0", 0], ["0원", 0], ["150", 1500000], ["１５０", 1500000], ["150.5", 1505000], ["150만", 1500000], ["150 만원", 1500000], ["1백50만", 1500000], ["1,500,000원", 1500000], ["₩1,500,000", 1500000],
    ["50만 9천원", 509000], ["９９만 ９천", 999000], ["150만 9,000원", 1509000], ["89,000원", 89000], ["10만원", 100000], ["1억 5천만", 150000000], ["1,500", 15000000], ["9999", 99990000]]) assert.equal(K.parse(s), v, s);
});
t("입력: 음수·범위·글자·단위가 불분명한 수는 읽지 않는다", () => {
  for (const s of ["-150", "−150", "100~150", "150-200", "100 150", "1500000", "1,500,000", "300000", "89000", "10000", "150원", "5천", "150만 5", "약 150만원", "백오십만", "abc", "원", "만원", "15,00", "1.500.000"]) assert.ok(Number.isNaN(K.parse(s)), `${s} → ${K.parse(s)}`);
});
t("입력 → 지원금: 30만 원 밥솥은 9만 원, 이미 받은 5만 5천 원은 남은 한도 24만 5천 원", () => {
  const go = (price, prior) => K.calc({ typeId: "basic", prior: K.parse(prior), rows: [{ item: "rice", grade: 1, dateOk: "yes", price: K.parse(price) }] });
  assert.equal(go("300,000원", "").total, 90000);
  assert.equal(go("300,000원", "").net, 210000);
  assert.equal(go("150", "5만 5천원").total, 245000);
});
t("화면: 못 읽은 칸은 이름과 함께 알리고 계산하지 않으며, 가격이 빈 제품은 뺐다고 알린다", () => {
  const ui = readFileSync("docs/assets/kepco-ui.js", "utf8");
  assert.ok(!ui.includes('replace(/[^0-9.]/g, "")'), "숫자만 남기던 옛 읽기");
  assert.ok(ui.includes("K.parse(el.value)") && ui.includes("금액을 정확히 읽지 못한 칸"));
  assert.ok(ui.indexOf("if (h.bad.length)") > 0 && ui.indexOf("if (h.bad.length)") < ui.indexOf("K.calc(h)"));
  assert.ok(ui.includes("구매 가격이 없어 계산에서 뺐습니다"));
});

console.log(`kepco: ${n}개 통과${failed ? `, ${failed}개 실패` : ""}`);
if (failed) process.exit(1);
