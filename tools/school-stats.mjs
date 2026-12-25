// 교육청 한 곳의 학교 목록([{ w1, w2, s1? }]) → 가장 많은 방학식·개학 날과 봄방학 있는 학교 비율.
// 한 곳이라도 다르면 100%라고 쓰지 않는다(99로 멈춘다).
const pct = (n, all) => (n === all ? 100 : Math.min(99, Math.round((n / all) * 100)));
function mode(dates) {
  const c = new Map();
  for (const d of dates) c.set(d, (c.get(d) || 0) + 1);
  const [d, n] = [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]; // 같으면 이른 날
  return { d, pct: pct(n, dates.length) };
}
export function regionStats(list) {
  return { count: list.length, w1: mode(list.map((s) => s.w1)), w2: mode(list.map((s) => s.w2)), spring: pct(list.filter((s) => s.s1).length, list.length) };
}
