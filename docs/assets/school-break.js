/* 날셈 겨울방학 돌봄 공백 엔진 (전역 SB). 날짜는 calc.js 의 N(UTC 날짜)을 쓴다.
   - 방학 = 방학식 다음 날 ~ 개학식 전날. 그 가운데 토·일과 관공서 공휴일을 뺀 날이 '메워야 할 평일'.
   - 단기 육아휴직은 7일 또는 14일을 이어 쓰므로, 월요일에 시작해 메울 날이 가장 많은 주를 고른다(같으면 빠른 주).
   - 그다음 돌봄교실·캠프 → 조부모 등 → 두 사람 연차(번갈아) 순서로 앞에서부터 채운다. */
(function (global) {
  "use strict";
  const N = global.N;
  const holidayMap = (y1, y2) => { const m = new Map(); for (let y = y1; y <= y2; y++) N.holidays(y).forEach((h) => m.set(N.iso(h.date), h.name)); return m; };

  /** ranges: [{ last: Date(방학식), first: Date(개학식) }] → [{ iso, date, range }] */
  function gapDays(ranges) {
    const rs = ranges.filter((r) => r && r.last && r.first);
    if (!rs.length) return [];
    const hol = holidayMap(Math.min(...rs.map((r) => N.Y(r.last))), Math.max(...rs.map((r) => N.Y(r.first))));
    const out = new Map();
    rs.forEach((r, i) => {
      for (let t = N.addDays(r.last, 1); t < r.first; t = N.addDays(t, 1)) {
        const k = N.iso(t), w = N.W(t);
        if (w === 0 || w === 6 || hol.has(k) || out.has(k)) continue;
        out.set(k, { iso: k, date: t, range: i });
      }
    });
    return [...out.values()].sort((a, b) => a.date - b.date);
  }

  function validate(ranges) {
    const e = [];
    ranges.forEach((r, i) => {
      if (!r) return;
      const label = i === 0 ? "겨울방학" : "봄방학";
      if (!r.last || !r.first) e.push(`${label} 방학식 날과 개학식 날을 모두 넣어 주세요`);
      else if (r.first <= r.last) e.push(`${label} 개학식 날은 방학식 날보다 뒤여야 합니다`);
      else if (N.diffDays(r.last, r.first) > 120) e.push(`${label} 기간이 120일을 넘습니다. 날짜를 다시 확인해 주세요`);
    });
    const [a, b] = ranges;
    if (!e.length && a && b && b.last < a.first) e.push("봄방학은 겨울방학 개학식 뒤에 시작해야 합니다");
    return e;
  }

  /** h: { ranges, care, other, a, b, la, lb }  la·lb = 단기 육아휴직 주 수(0·1·2) */
  function plan(h) {
    const days = gapDays(h.ranges), who = new Map(), leaves = [];
    const free = (d) => !who.has(d.iso);
    const block = (label, weeks) => {
      if (!weeks) return;
      let best = null;
      const starts = [...new Set(days.filter(free).map((d) => N.iso(N.addDays(d.date, -((N.W(d.date) + 6) % 7)))))].sort();
      starts.forEach((s) => {
        const st = N.parseISO(s), en = N.addDays(st, weeks * 7 - 1);
        const hit = days.filter((d) => free(d) && d.date >= st && d.date <= en);
        if (!best || hit.length > best.hit.length) best = { st, en, hit };
      });
      if (!best) return;
      best.hit.forEach((d) => who.set(d.iso, label));
      leaves.push({ who: label, start: best.st, end: best.en, days: best.hit.length });
    };
    block("A휴직", h.la); block("B휴직", h.lb);
    const left = { care: h.care || 0, other: h.other || 0, A: h.a || 0, B: h.b || 0 };
    const used = { care: 0, other: 0, A: 0, B: 0 };
    let turn = "A";
    days.filter(free).forEach((d) => {
      let k = left.care > 0 ? "care" : left.other > 0 ? "other" : null;
      if (!k) { k = left[turn] > 0 ? turn : left[turn === "A" ? "B" : "A"] > 0 ? (turn === "A" ? "B" : "A") : null; if (k) turn = k === "A" ? "B" : "A"; }
      if (!k) return;
      left[k]--; used[k]++; who.set(d.iso, k);
    });
    const open = days.filter(free);
    const weeks = [];
    days.forEach((d) => {
      const mon = N.addDays(d.date, -((N.W(d.date) + 6) % 7)), k = N.iso(mon);
      let w = weeks.find((x) => x.k === k);
      if (!w) weeks.push((w = { k, mon, days: [] }));
      w.days.push({ ...d, who: who.get(d.iso) || null });
    });
    return { days, total: days.length, covered: days.length - open.length, open, weeks, leaves, used, spare: left };
  }

  global.SB = { gapDays, validate, plan };
})(typeof window !== "undefined" ? window : globalThis);
