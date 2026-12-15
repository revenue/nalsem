// 나이스 학사일정(SchoolSchedule) 행 → 겨울방학·봄방학 날짜. 순수 함수(시험: test/school-break.test.mjs)
const iso = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const DAY = 864e5;
const add = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
// 2026-12~2027-03 평일 공휴일: 성탄절, 신정, 설 연휴(2/8)·대체공휴일(2/9), 삼일절
const HOLIDAYS = new Set(["2026-12-25", "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-01"]);
const isSchoolDay = (d) => { const w = new Date(d + "T00:00:00Z").getUTCDay(); return w !== 0 && w !== 6 && !HOLIDAYS.has(d); };
const prevSchool = (d) => { let x = add(d, -1); while (!isSchoolDay(x)) x = add(x, -1); return x; };
const nextSchool = (d) => { let x = add(d, 1); while (!isSchoolDay(x)) x = add(x, 1); return x; };

/** rows: [{ AA_YMD, EVENT_NM }] → { w1, w2?, s1?, s2 } (찾지 못한 값은 넣지 않는다)
 *  방학식·개학 행사가 적혀 있으면 그 날짜를 쓰고, 없으면 날마다 적힌 "겨울방학"·"봄방학" 기간에서 앞뒤 등교일을 구한다. */
export function parseEvents(rows) {
  const ev = rows.map((r) => ({ d: iso(r.AA_YMD), n: String(r.EVENT_NM || "").replace(/\s/g, "") })).sort((a, b) => a.d.localeCompare(b.d));
  const pick = (re, from, to, no) => ev.find((e) => re.test(e.n) && !(no && no.test(e.n)) && e.d >= from && e.d <= to);
  // 방학 기간 묶음: 사이 등교일이 하루 이하면 같은 묶음(주말·공휴일을 빼고 적은 학교, 방학 중 하루 등교, 하루만 "여름방학"으로 잘못 적은 학교도 한 묶음)
  const vac = [...new Set(ev.filter((e) => /방학/.test(e.n) && !/방학식/.test(e.n) && e.d >= "2026-11-23" && e.d <= "2027-03-05").map((e) => e.d))];
  const runs = [];
  for (const d of vac) { const r = runs.at(-1); if (r && d <= nextSchool(nextSchool(r.end))) r.end = d; else runs.push({ start: d, end: d }); }
  const long = runs.filter((r) => Date.parse(r.end) - Date.parse(r.start) >= 4 * DAY);
  const r0 = long.find((r) => r.start <= "2027-01-31");

  const out = {};
  const w1 = pick(/방학식/, "2026-11-23", "2027-01-20", /여름|봄/);
  if (w1) out.w1 = w1.d; else if (r0) out.w1 = prevSchool(r0.start);
  const w2 = pick(/개학/, "2027-01-11", "2027-02-20", /방학식|입학/);
  const s2 = pick(/시업식|입학식|개학/, "2027-03-01", "2027-03-05");
  const s1 = pick(/종업식|졸업식|수료식|종업|졸업/, "2027-01-25", "2027-02-26", /준비|예행|연습/);
  const back = w2 ? w2.d : r0 && r0.end < "2027-02-20" ? nextSchool(r0.end) : null;
  if (back) {
    out.w2 = back;
    const r1 = long.find((r) => r.start > back);
    if (s1 && s1.d > back) { out.s1 = s1.d; out.s2 = s2 ? s2.d : r1 ? nextSchool(r1.end) : "2027-03-02"; }
    else if (r1) { out.s1 = prevSchool(r1.start); out.s2 = s2 ? s2.d : nextSchool(r1.end); }
  } else if (out.w1 && s2) out.w2 = s2.d;
  else if (out.w1 && r0) out.w2 = nextSchool(r0.end);
  else if (out.w1 && pick(/종업|졸업|수료/, "2026-11-23", "2027-01-20", /준비|예행|연습/)) out.w2 = "2027-03-02"; // 학년이 끝난 학교
  return out;
}
