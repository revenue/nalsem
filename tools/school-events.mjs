// 나이스 학사일정(SchoolSchedule) 행 → 겨울방학·봄방학 날짜. 순수 함수(시험: test/school-break.test.mjs)
const iso = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
/** rows: [{ AA_YMD, EVENT_NM }] → { w1, w2?, s1?, s2 } (찾지 못한 값은 넣지 않는다) */
export function parseEvents(rows) {
  const ev = rows.map((r) => ({ d: iso(r.AA_YMD), n: String(r.EVENT_NM || "").replace(/\s/g, "") })).sort((a, b) => a.d.localeCompare(b.d));
  const pick = (re, from, to, no) => ev.find((e) => re.test(e.n) && !(no && no.test(e.n)) && e.d >= from && e.d <= to);
  const out = {};
  const w1 = pick(/방학식/, "2026-12-14", "2027-01-20", /여름|봄/);
  if (w1) out.w1 = w1.d;
  const w2 = pick(/개학/, "2027-01-11", "2027-02-20", /방학식|입학/);
  const s2 = pick(/시업식|입학식|개학/, "2027-03-01", "2027-03-05");
  const s1 = pick(/종업식|졸업식|수료식|종업|졸업/, "2027-01-25", "2027-02-26", /준비|예행|연습/);
  if (w2) { out.w2 = w2.d; if (s1 && s1.d > w2.d) { out.s1 = s1.d; out.s2 = s2 ? s2.d : "2027-03-02"; } }
  else if (w1 && s2) out.w2 = s2.d;
  return out;
}
