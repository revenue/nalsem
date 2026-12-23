/* 날셈 2027 자격증 시험일 역산 공부 계획 엔진 (전역 EP).
   국가기술자격: 고용노동부 공고 제2026-518호(한국산업인력공단 2027년도 시행계획). 피앤피뉴스 2026-11-30, 문제풀이닷컴 2026-11-23 두 곳의 날짜가 같은 것만 담았다(2026-12-02).
   한국사: 국사편찬위원회 2027년 시행계획을 옮긴 2차 자료(braindetox, 링커리어 2026). 접수 전 공식 공지 확인 필요.
   [id, 묶음, 이름, 접수 시작, 접수 끝, 시험 시작, 시험 끝, 발표] 시험 시작≠끝이면 그 사이 하루를 고른다. */
(function (global) {
  "use strict";
  const G = "기사·산업기사·서비스", F = "기능사", M = "기능장", T = "기술사", K = "한국사능력검정";
  const E = [
    ["g1w", G, "1회 필기", "2027-01-18", "2027-01-21", "2027-02-12", "2027-03-02", "2027-03-10"],
    ["g1p", G, "1회 실기", "2027-03-22", "2027-03-25", "2027-04-17", "2027-05-04", "2027-06-04"],
    ["g2w", G, "2회 필기", "2027-04-12", "2027-04-15", "2027-05-07", "2027-05-26", "2027-06-02"],
    ["g2p", G, "2회 실기", "2027-06-15", "2027-06-18", "2027-07-10", "2027-07-28", "2027-09-03"],
    ["g3w", G, "3회 필기", "2027-07-20", "2027-07-23", "2027-08-13", "2027-09-01", "2027-09-08"],
    ["g3p", G, "3회 실기", "2027-09-21", "2027-09-24", "2027-10-30", "2027-11-19", "2027-12-24"],
    ["f1w", F, "1회 필기", "2027-01-05", "2027-01-08", "2027-01-19", "2027-01-23", "2027-01-29"],
    ["f1p", F, "1회 실기", "2027-02-02", "2027-02-05", "2027-03-13", "2027-03-31", "2027-04-09"],
    ["f2w", F, "2회 필기", "2027-03-15", "2027-03-19", "2027-04-03", "2027-04-08", "2027-04-21"],
    ["f2p", F, "2회 실기", "2027-04-26", "2027-04-29", "2027-05-29", "2027-06-13", "2027-06-25"],
    ["f3w", F, "3회 필기", "2027-06-07", "2027-06-10", "2027-06-26", "2027-06-30", "2027-07-07"],
    ["f3p", F, "3회 실기", "2027-07-26", "2027-07-29", "2027-08-28", "2027-09-17", "2027-09-24"],
    ["f4w", F, "4회 필기", "2027-08-23", "2027-08-26", "2027-09-21", "2027-09-25", "2027-09-30"],
    ["f4p", F, "4회 실기", "2027-10-05", "2027-10-08", "2027-11-27", "2027-12-15", "2027-12-24"],
    ["m81w", M, "81회 필기", "2027-01-05", "2027-01-08", "2027-01-23", "2027-01-23", "2027-01-29"],
    ["m81p", M, "81회 실기", "2027-02-02", "2027-02-05", "2027-03-13", "2027-03-31", "2027-04-09"],
    ["m82w", M, "82회 필기", "2027-06-07", "2027-06-10", "2027-06-26", "2027-06-26", "2027-07-07"],
    ["m82p", M, "82회 실기", "2027-07-26", "2027-07-29", "2027-08-28", "2027-09-17", "2027-09-24"],
    ["t141", T, "141회 필기", "2027-01-05", "2027-01-08", "2027-01-30", "2027-01-30", "2027-03-17"],
    ["t142", T, "142회 필기", "2027-04-05", "2027-04-08", "2027-05-22", "2027-05-22", "2027-06-30"],
    ["t143", T, "143회 필기", "2027-07-12", "2027-07-15", "2027-08-21", "2027-08-21", "2027-10-20"],
    ["k82", K, "82회 (심화)", "2027-01-12", "2027-01-19", "2027-02-13", "2027-02-13", ""],
    ["k83", K, "83회 (기본·심화)", "2027-04-20", "2027-04-27", "2027-05-23", "2027-05-23", ""],
    ["k84", K, "84회 (기본·심화)", "2027-07-06", "2027-07-13", "2027-08-07", "2027-08-07", ""],
    ["k85", K, "85회 (심화)", "2027-09-06", "2027-09-13", "2027-10-16", "2027-10-16", ""],
    ["k86", K, "86회 (심화)", "2027-11-02", "2027-11-09", "2027-11-27", "2027-11-27", ""],
  ].map(([id, group, name, a1, a2, t1, t2, r]) => ({ id, group, name, a1, a2, t1, t2, r }));
  const N = global.N;

  /** h: { start: Date, exam: Date, total(시간), wd, we(하루 시간), off: [0~6], review(복습 일수) }
      공부하는 날 = 시작일 ~ 시험 전날. 마지막 review일은 복습으로 두고 새 진도는 그 앞에 넣는다. */
  function plan(h) {
    const span = N.diffDays(h.start, h.exam);
    if (span < 1) return { error: "시험일이 시작일보다 뒤여야 합니다" };
    if (span > 730) return { error: "기간이 2년을 넘습니다. 날짜를 다시 확인해 주세요" };
    const off = new Set(h.off || []), days = [];
    for (let t = h.start; t < h.exam; t = N.addDays(t, 1)) { const w = N.W(t); days.push({ date: t, cap: off.has(w) ? 0 : w === 0 || w === 6 ? h.we : h.wd }); }
    const review = Math.min(Math.max(0, h.review || 0), days.length - 1);
    days.forEach((d, i) => { d.review = i >= days.length - review; });
    const learn = days.filter((d) => !d.review), cap = learn.reduce((s, d) => s + d.cap, 0), revCap = days.filter((d) => d.review).reduce((s, d) => s + d.cap, 0);
    const ratio = cap > 0 ? h.total / cap : Infinity;
    const studyDays = learn.filter((d) => d.cap > 0).length;
    let acc = 0;
    learn.forEach((d) => { d.hours = ratio <= 1 ? d.cap * ratio : d.cap; acc += d.hours; d.acc = Math.min(h.total, acc); });
    days.filter((d) => d.review).forEach((d) => { d.hours = d.cap; });
    const weeks = [];
    days.forEach((d) => {
      const mon = N.addDays(d.date, -((N.W(d.date) + 6) % 7)), k = N.iso(mon);
      let w = weeks.at(-1); if (!w || w.k !== k) weeks.push((w = { k, mon, hours: 0, review: 0, end: 0, n: 0 }));
      if (d.review) w.review += d.hours; else { w.hours += d.hours; w.end = d.acc; }
      if (d.hours > 0) w.n++;
    });
    return { span, days, cap, revCap, ratio, enough: cap >= h.total, short: Math.max(0, h.total - cap), studyDays, needPerDay: studyDays ? h.total / studyDays : Infinity, weeks, review };
  }

  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const ymd = (t) => N.iso(t).replace(/-/g, "");
  const enc = (s) => new TextEncoder().encode(s).length;
  function fold(line) { let out = "", cur = ""; for (const ch of line) { if (enc(cur + ch) > 73) { out += cur + "\r\n "; cur = ch; } else cur += ch; } return out + cur; }
  /** events: [{ date, end?(포함), title, note? }] 종일 일정 */
  function ics(events, stamp) {
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//nalsem//exam-planner//KO", "CALSCALE:GREGORIAN"];
    events.forEach((e, i) => L.push("BEGIN:VEVENT", `UID:nalsem-${stamp}-${i}@nalsem.suik.me`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(N.addDays(e.end || e.date, 1))}`, `SUMMARY:${esc(e.title)}`, ...(e.note ? [`DESCRIPTION:${esc(e.note)}`] : []), "END:VEVENT"));
    L.push("END:VCALENDAR");
    return L.map(fold).join("\r\n") + "\r\n";
  }
  /** 처음 열었을 때 고를 시험: 기사 필기 가운데 시험 기간이 아직 시작되지 않은 첫 회차. 없으면 null(직접 넣기) */
  const defaultExam = (iso) => E.find((e) => /^g\dw$/.test(e.id) && e.t1 > iso) || null;

  global.EP = { EXAMS: E, plan, ics, defaultExam };
})(typeof window !== "undefined" ? window : globalThis);
