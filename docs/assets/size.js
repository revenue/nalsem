/* 날셈 규격·수량 엔진 (전역 SZ): 캠핑 전력, 벽지·페인트 양, TV 크기. 순수 계산. */
(function (global) {
  "use strict";
  // 입력칸 글자 → 숫자 -----------------------------------------------------
  // 전각 숫자·쉼표·단위("360cm", "1시간 30분")를 읽는다. 빈칸은 null, 음수·범위(2~3)·모르는 글자처럼 뜻이 분명하지 않으면 NaN.
  const UNIT = {
    m: { "": 1, m: 1, 미터: 1, cm: 0.01, 센티: 0.01, 센티미터: 0.01, mm: 0.001, 밀리: 0.001, 밀리미터: 0.001 },
    cm: { "": 1, m: 100, 미터: 100, cm: 1, 센티: 1, 센티미터: 1, mm: 0.1, 밀리: 0.1, 밀리미터: 0.1 },
    w: { "": 1, w: 1, 와트: 1, kw: 1000 }, v: { "": 1, v: 1, 볼트: 1 }, pct: { "": 1, "%": 1, 퍼센트: 1, 프로: 1 },
    h: { "": 1, 시간: 1, h: 1, 분: 1 / 60 }, m2: { "": 1, m2: 1, 제곱미터: 1 }, n: { "": 1, 개: 1, 회: 1, 번: 1 },
    Wh: { "": 1, wh: 1, kwh: 1000 }, mAh: { "": 1, mah: 1 }, Ah: { "": 1, ah: 1 },
  };
  const NUM = "(\\d{1,3}(?:,\\d{3})+(?:\\.\\d*)?|\\d+\\.?\\d*|\\.\\d+)", num = (t) => Number(t.replace(/,/g, "")), fix = (x) => Math.round(x * 1e9) / 1e9;
  function read(text, kind) {
    let s = String(text ?? "").normalize("NFKC").trim().toLowerCase();
    if (!s) return null;
    if (/[\d.,]\s+[\d.,]/.test(s)) return NaN; // "3 6"
    s = s.replace(/\s+/g, "");
    let m;
    if (kind === "h" && (m = s.match(/^(\d+):([0-5]\d)$/) || s.match(/^(\d+)시간([0-5]?\d)분$/))) return +m[1] + m[2] / 60;
    if ((kind === "m" || kind === "cm") && (m = s.match(/^(\d+)(?:m|미터)(\d{1,2}(?:\.\d+)?)(?:cm|센티|센티미터)$/))) return fix((+m[1] + m[2] / 100) * UNIT[kind].m);
    if (/^(mAh|Ah|Wh)$/.test(kind) && (m = s.match(/^(\d+(?:\.\d+)?)만(\D*)$/))) s = fix(m[1] * 10000) + m[2]; // "2만mAh"
    m = s.match(new RegExp(`^${NUM}(\\D*)$`)) || (kind === "m2" && s.match(new RegExp(`^${NUM}(m2)$`)));
    if (!m || !Object.hasOwn(UNIT[kind], m[2])) return NaN;
    const v = fix(num(m[1]) * UNIT[kind][m[2]]);
    return kind === "n" && !Number.isInteger(v) ? NaN : v;
  }
  // 캠핑 전력 ------------------------------------------------------------
  const toWh = (v, u, volt = 3.7) => (u === "mAh" ? (v * volt) / 1000 : u === "Ah" ? v * volt : v);
  /** items: [{ w, hours, qty, duty(%) , ac: bool }]  eff: AC·DC 효율(%), reserve: 남길 비율(%), cold: 추울 때 줄어드는 비율(%) */
  function power({ wh, items, acEff = 85, dcEff = 90, reserve = 10, cold = 0 }) {
    const list = items.filter((x) => x.w > 0 && x.hours > 0);
    const rows = list.map((x) => { const avg = x.w * (x.qty || 1) * (x.duty ?? 100) / 100; return { ...x, avg, use: avg * x.hours, draw: avg * x.hours / ((x.ac ? acEff : dcEff) / 100) }; });
    const draw = rows.reduce((s, r) => s + r.draw, 0), peak = list.reduce((s, x) => s + x.w * (x.qty || 1), 0);
    const usable = wh * (1 - reserve / 100) * (1 - cold / 100);
    const need = draw / ((1 - reserve / 100) * (1 - cold / 100));
    rows.forEach((r) => { r.alone = usable * ((r.ac ? acEff : dcEff) / 100) / r.avg; });
    return { rows, draw, peak, usable, need, ok: usable >= draw && draw > 0, left: usable - draw, nights: draw > 0 ? usable / draw : 0 };
  }
  // 벽지 ---------------------------------------------------------------
  const ROLLS = { silk: { name: "실크·광폭(폭 106cm, 길이 15.6m)", w: 1.06, l: 15.6 }, wide: { name: "광폭 합지(폭 93cm, 길이 17.75m)", w: 0.93, l: 17.75 }, small: { name: "소폭 합지(폭 53cm, 길이 12.5m)", w: 0.53, l: 12.5 } };
  /** 폭 수 방식: 벽 둘레를 폭으로 나눈 장수 ÷ 한 롤에서 나오는 장수. 문·창 위아래 자투리는 문 폭의 절반만 뺀다(무늬 맞춤 여유) */
  function wallpaper({ a, b, height, doors = 1, windows = 1, repeat = 0, roll, walls = 4 }) {
    const R = typeof roll === "string" ? ROLLS[roll] : roll;
    const per = walls === 4 ? 2 * (a + b) : walls === 1 ? a : a + b;
    const cut = repeat > 0 ? Math.ceil((height + 0.1) / repeat) * repeat : height + 0.1;
    const net = Math.max(0, per - (doors * 0.9 + windows * 1.5) / 2);
    const strips = Math.ceil(net / R.w - 1e-9), perRoll = Math.floor(R.l / cut + 1e-9);
    if (perRoll < 1) return { error: "벽이 한 롤보다 높습니다. 롤 길이와 높이를 확인해 주세요" };
    const rolls = Math.ceil(strips / perRoll);
    return { per, net, cut, strips, perRoll, rolls, spare: rolls * perRoll - strips, area: per * height };
  }
  // 페인트 --------------------------------------------------------------
  const CANS = [18, 10, 4, 1];
  function cans(liters) { // 남는 양이 가장 적은 조합(같으면 통 수가 적은 쪽)
    const L = Math.max(0.1, liters); let best = null;
    for (let a = 0; a <= Math.ceil(L / 18); a++) for (let b = 0; b <= Math.ceil(L / 10); b++) for (let R = L - a * 18 - b * 10, c = Math.max(0, Math.ceil((R - 3 - 1e-9) / 4)); c <= Math.max(0, Math.ceil(R / 4)); c++) {
      const rest = R - c * 4, d = Math.max(0, Math.ceil(rest - 1e-9));
      if (d > 3) continue;
      const sum = a * 18 + b * 10 + c * 4 + d, n = a + b + c + d;
      if (!best || sum < best.sum || (sum === best.sum && n < best.n)) best = { sum, n, list: [[18, a], [10, b], [4, c], [1, d]].filter((x) => x[1]) };
    }
    return best;
  }
  function paint({ area, coats = 2, cover = 8, loss = 10 }) { const liters = area * coats / cover * (1 + loss / 100); return { liters, cans: cans(liters) }; }
  const roomArea = ({ a, b, height, doors = 1, windows = 1, ceiling = false }) => Math.max(0, 2 * (a + b) * height - doors * 0.9 * 2.1 - windows * 1.5 * 1.2) + (ceiling ? a * b : 0);
  // TV -------------------------------------------------------------------
  const K = 16 / Math.sqrt(337), tan = (deg) => Math.tan(deg * Math.PI / 360);
  const tvSize = (inch) => ({ w: inch * 2.54 * K, h: inch * 2.54 * 9 / Math.sqrt(337) });
  const tvDist = (inch, deg) => tvSize(inch).w / 2 / tan(deg); // cm
  const tvInch = (cm, deg) => 2 * cm * tan(deg) / (2.54 * K);
  const SIZES = [32, 43, 50, 55, 65, 75, 85, 98];
  function tv({ dist, maxW = 0 }) {
    const lo = tvInch(dist, 30), hi = tvInch(dist, 40);
    const fit = SIZES.filter((s) => !maxW || tvSize(s).w <= maxW);
    const inBand = fit.filter((s) => s >= lo - 1 && s <= hi + 1);
    const near = (t) => fit.reduce((b, s) => (b === null || Math.abs(s - t) < Math.abs(b - t) ? s : b), null);
    return { lo, hi, rec: inBand.length ? inBand : fit.length ? [near((lo + hi) / 2)] : [], inBand: inBand.length > 0, rows: SIZES.map((s) => ({ s, ...tvSize(s), far: tvDist(s, 30), nearD: tvDist(s, 40), fits: !maxW || tvSize(s).w <= maxW })) };
  }
  global.SZ = { read, toWh, power, ROLLS, wallpaper, paint, cans, roomArea, tv, tvSize, tvDist, tvInch, SIZES };
})(typeof window !== "undefined" ? window : globalThis);
