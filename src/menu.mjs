// 메뉴의 단일 진실. 상단 메뉴·전체 메뉴·홈 구역·경로(빵부스러기)·검색·llms.txt가 모두 이 순서와 이름을 쓴다.
// 새 쪽을 만들면 여기에 slug를 한 번 적는다. 빠지거나 두 번 적으면 빌드가 멈춘다.
// 각 계산기 파일의 cat 값은 쓰지 않는다(여기 값으로 덮는다. src/calculators/index.mjs).
export const MENU = [
  { id: "age", name: "나이·띠·사주", icon: "user-rounded", desc: "만나이, 띠, 학번, 삼재처럼 태어난 날로 보는 계산", groups: [
    { name: "내 생년월일로 보기", items: ["age", "man-age", "birthyear-zodiac", "zodiac-gap", "adult", "school", "samjae", "indian-name", "joseon-name", "zodiac-match"] },
    { name: "표와 사주", items: ["age-table", "age-terms", "zodiac-age", "birthyear-age", "student-age", "saju-2027-career"] },
  ] },
  { id: "date", name: "날짜·음력", icon: "calendar", desc: "디데이와 기념일, 음력 변환, 달력과 쉬는 날, 방학과 시험 계획", groups: [
    { name: "날짜 세기", items: ["d-day", "date-diff", "date-add", "anniversary", "baby-100", "suneung"] },
    { name: "음력·절기", items: ["solar-to-lunar", "lunar-to-solar", "today-lunar", "lunar-yearly", "24-solar-terms", "son-eomneun-nal"] },
    { name: "달력·휴일·학교", items: ["today", "calendar-2027", "holidays", "holiday-leave", "school-break", "exam-planner"] },
  ] },
  { id: "season", name: "설·명절", icon: "gift", desc: "설 연휴 일정부터 세뱃돈, 선물, 차례상 비용까지", groups: [
    { name: "설·명절", items: ["seollal-2027", "sebaetdon", "seollal-gift-2027", "charye-cost", "new-year-greeting", "folk-holidays-2027"] },
  ] },
  { id: "pay", name: "급여·알바", icon: "wallet-money", desc: "2027년 최저임금 기준 월급과 수당, 4대보험, 근로계약서", groups: [
    { name: "급여·알바", items: ["minimum-wage", "juhyu-pay", "alba-pay", "overtime-pay", "annual-leave", "severance", "insurance", "insurance-2027-change", "daily-worker-tax", "work-contract"] },
  ] },
  { id: "tax", name: "세금·연말정산", icon: "calculator-minimalistic", desc: "맞벌이 연말정산, 간이과세자 부가세, 프리랜서 원천징수", groups: [
    { name: "세금·연말정산", items: ["dual-income", "dual-income-card", "dual-income-dependents", "dual-income-medical", "simple-vat", "freelancer-tax"] },
  ] },
  { id: "life", name: "생활비·집", icon: "home-2", desc: "전기요금과 가전 지원금, 폐기물 스티커, 도배, TV 크기, 캠핑 전력", groups: [
    { name: "생활비·집", items: ["heater-electricity", "kepco-appliance", "bulky-waste", "wallpaper-paint", "tv-size", "camping-power"] },
  ] },
  { id: "wedding", name: "결혼 준비", icon: "heart", desc: "식대와 축의금, 양가 분담, 결제 일정", groups: [
    { name: "결혼 준비", items: ["wedding-meal", "wedding-split", "wedding-payment"] },
  ] },
];
// 2026-12-28 전에 쓰던 홈 구역 주소(#biz 등)로 들어와도 맞는 구역에 닿게 한다.
export const OLD_ANCHORS = { biz: "tax", benefit: "life", bill: "life" };
// 검색어 보탬: 제목·검색어에 없지만 사람들이 치는 말
const EXTRA_KEYS = { insurance: ["사대보험"], age: ["생일"], anniversary: ["생일"] };
export const itemsOf = (m) => m.groups.flatMap((g) => g.items);
export const CATS = Object.fromEntries(MENU.map((m) => [m.id, m]));

/** 계산기 목록에 묶음을 붙이고 메뉴 순서로 늘어놓는다. 빠짐·겹침·없는 slug는 오류. */
export function arrange(list) {
  const order = MENU.flatMap((m) => itemsOf(m).map((slug) => ({ slug, cat: m.id })));
  const seen = order.map((o) => o.slug), bad = [];
  for (const s of seen) { if (!list.some((c) => c.slug === s)) bad.push(`메뉴에만 있음: ${s}`); if (seen.indexOf(s) !== seen.lastIndexOf(s)) bad.push(`메뉴에 두 번: ${s}`); }
  for (const c of list) if (!seen.includes(c.slug)) bad.push(`메뉴에 빠짐: ${c.slug}`);
  if (bad.length) throw new Error("src/menu.mjs " + bad.join(", "));
  return order.map((o) => { const c = list.find((x) => x.slug === o.slug); return { ...c, cat: o.cat, search: EXTRA_KEYS[o.slug] || [] }; });
}
