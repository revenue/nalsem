// AI 사주 만세력 엔진: 양력 생년월일시 → 사주 네 기둥(연·월·일·시), 십신, 오행, 대운.
// 기본 간지·절기 식은 toss-business-luck-paid/apps/business-luck/src/lib/{ganji,year-ganji}.ts에서 옮겨 왔고,
// 이 파일에서 시주, 한국 역사적 표준시·일광절약시간, 지방시 보정, 절입 시각 기준 연·월주, 대운을 더했다.
// 의존성 없음. 시간대는 Node/브라우저 내장 IANA 시간대(Asia/Seoul)로 구한다.

export const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
export const BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const ELEMENTS = ['목', '화', '토', '금', '수'];
// 천간 오행 번호 (0목 1화 2토 3금 4수)
const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
// 지지 오행 번호
const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
// 지지 본기(지장간 정기): 子癸 丑己 寅甲 卯乙 辰戊 巳丙 午丁 未己 申庚 酉辛 戌戊 亥壬. 지지 십신은 본기로 정한다
const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];

export const TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];

/** 12절: 寅월(입춘)부터 丑월(소한)까지 각 달이 시작되는 태양 황경 */
export const JEOL = [
  ['입춘', 315], ['경칩', 345], ['청명', 15], ['입하', 45], ['망종', 75], ['소서', 105],
  ['입추', 135], ['백로', 165], ['한로', 195], ['입동', 225], ['대설', 255], ['소한', 285],
];

/** 24절기 (소한부터 양력 순서) */
export const TERMS_24 = [
  ['소한', 285], ['대한', 300], ['입춘', 315], ['우수', 330], ['경칩', 345], ['춘분', 0],
  ['청명', 15], ['곡우', 30], ['입하', 45], ['소만', 60], ['망종', 75], ['하지', 90],
  ['소서', 105], ['대서', 120], ['입추', 135], ['처서', 150], ['백로', 165], ['추분', 180],
  ['한로', 195], ['상강', 210], ['입동', 225], ['소설', 240], ['대설', 255], ['동지', 270],
];

const DEG = Math.PI / 180;
const TROPICAL_YEAR = 365.2422;
const UNIX_EPOCH_JD = 2440587.5;

const norm360 = (x) => ((x % 360) + 360) % 360;
const mod = (a, n) => ((a % n) + n) % n;

export function pillarOf(index) {
  const i = mod(index, 60);
  const stem = i % 10;
  const branch = i % 12;
  return {
    index: i,
    stem,
    branch,
    name: STEMS[stem] + BRANCHES[branch],
    hanja: STEMS_HANJA[stem] + BRANCHES_HANJA[branch],
  };
}

/** 천간·지지 번호로 60갑자 번호 (홀짝이 같아야 한다) */
export function sixtyIndex(stem, branch) {
  for (let i = 0; i < 60; i += 1) if (i % 10 === stem && i % 12 === branch) return i;
  throw new Error(`없는 조합: ${STEMS[stem]}${BRANCHES[branch]}`);
}

/** 양력 날짜의 율리우스 적일 (정수, 그레고리력) */
export function julianDayNumber(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/** 일진: (JDN + 49) mod 60, 0이 갑자. 2000-01-01이 무오(54). */
export function dayPillarOfDate(year, month, day) {
  return pillarOf(julianDayNumber(year, month, day) + 49);
}

/** ΔT(초) 대략값 (TT − UT). 1분 안팎 오차는 결과에 거의 영향이 없다 */
function deltaTSeconds(year) {
  const table = [[1900, -2.7], [1920, 21.2], [1940, 24.3], [1960, 33.2], [1980, 50.5], [2000, 63.8], [2020, 69.4], [2050, 75]];
  if (year <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    const [y1, v1] = table[i];
    const [y0, v0] = table[i - 1];
    if (year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return table[table.length - 1][1];
}

// VSOP87 지구 일심 황경 L 줄임 급수 (Meeus, Astronomical Algorithms 부록 III). [A, B, C] → A·cos(B + C·τ), 단위 1e-8 rad
const VSOP_L = [
  [[175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849],
    [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097],
    [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
    [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694], [753, 2.533, 5507.553],
    [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629],
    [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
    [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463],
    [126, 1.083, 20.775], [115, 0.645, 0.98], [103, 0.636, 4694.003], [102, 0.976, 15720.839],
    [102, 4.267, 7.114], [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
    [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15], [79, 3.04, 12036.46],
    [75, 1.76, 5088.63], [74, 3.5, 3154.69], [74, 4.68, 801.82], [70, 0.83, 9437.76],
    [62, 3.98, 8827.39], [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5],
    [56, 3.47, 6279.55], [52, 0.19, 12139.55], [52, 1.33, 1748.02], [51, 0.28, 5856.48],
    [49, 0.49, 1194.45], [41, 5.37, 8429.24], [41, 2.4, 19651.05], [39, 6.17, 10447.39],
    [37, 6.04, 10213.29], [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
    [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87], [25, 3.16, 4690.48]],
  [[628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523],
    [119, 5.796, 26.298], [109, 2.966, 1577.344], [93, 2.59, 18849.23], [72, 1.14, 529.69],
    [68, 1.87, 398.15], [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
    [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11], [21, 5.34, 0.98],
    [19, 1.85, 5486.78], [19, 4.97, 213.3], [17, 2.99, 6275.96], [16, 0.03, 2544.31],
    [16, 1.43, 2146.17], [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
    [12, 5.27, 1194.45], [12, 2.08, 4694], [11, 0.77, 553.57], [10, 1.3, 6286.6],
    [10, 4.24, 1349.87], [9, 2.7, 242.73], [9, 5.64, 951.72], [8, 5.3, 2352.87],
    [6, 2.65, 9437.76], [6, 4.67, 4690.48]],
  [[52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152], [27, 0.05, 3.52],
    [16, 5.19, 26.3], [16, 3.68, 155.42], [10, 0.76, 18849.23], [9, 2.06, 77713.77],
    [7, 0.83, 775.52], [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
    [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73], [3, 6.12, 529.69],
    [3, 0.31, 398.15], [3, 2.28, 553.57], [2, 4.38, 5223.69], [2, 3.75, 0.98]],
  [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15], [3, 5.2, 155.42],
    [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73]],
  [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]],
  [[1, 3.14, 0]],
];
const VSOP_R0 = [[100013989, 0, 0], [1670700, 3.0984635, 6283.07585], [13956, 3.05525, 12566.1517]];

const series = (terms, tau) => terms.reduce((s, [a, b, c]) => s + a * Math.cos(b + c * tau), 0);

/** 역학시(TT) 율리우스일 → 태양 겉보기 황경(도). VSOP87 줄임 급수 + 장동 주요항 + 광행차 (Meeus 25장 고정밀법) */
export function sunApparentLongitude(jdTT) {
  const tau = (jdTT - 2451545.0) / 365250;
  const t = tau * 10;
  let lRad = 0;
  for (let i = VSOP_L.length - 1; i >= 0; i -= 1) lRad = lRad * tau + series(VSOP_L[i], tau);
  const earthL = (lRad / 1e8) / DEG;
  const r = series(VSOP_R0, tau) / 1e8;
  const omega = (125.04452 - 1934.136261 * t) * DEG;
  const ls = (280.4665 + 36000.7698 * t) * DEG;
  const lm = (218.3165 + 481267.8813 * t) * DEG;
  const nutation = -17.2 * Math.sin(omega) - 1.32 * Math.sin(2 * ls) - 0.23 * Math.sin(2 * lm) + 0.21 * Math.sin(2 * omega);
  const arcsec = -0.09033 + nutation - 20.4898 / r; // FK5 보정 + 장동 + 광행차
  return norm360(earthL + 180 + arcsec / 3600);
}

/** 역학시(TT) 율리우스일 → 태양 겉보기 황경(도). Meeus 25장 저정밀식 (오차 약 0.01도, 비교용) */
export function sunApparentLongitudeLow(jdTT) {
  const t = (jdTT - 2451545.0) / 36525;
  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * DEG;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m);
  const omega = (125.04 - 1934.136 * t) * DEG;
  return norm360(l0 + c - 0.00569 - 0.00478 * Math.sin(omega));
}

/** 그 해(양력) 안에서 태양 황경이 longitude가 되는 순간 (UT 율리우스일, 실수) */
export function solarTermJD(year, longitude) {
  let jd = julianDayNumber(year, 3, 20) + (norm360(longitude) / 360) * TROPICAL_YEAR;
  if (jd >= julianDayNumber(year + 1, 1, 1)) jd -= TROPICAL_YEAR;
  const dt = deltaTSeconds(year) / 86400;
  for (let i = 0; i < 50; i += 1) {
    const diff = mod(longitude - sunApparentLongitude(jd + dt) + 180, 360) - 180;
    jd += (diff / 360) * TROPICAL_YEAR;
    if (Math.abs(diff) < 1e-8) break;
  }
  return jd;
}

export const jdToMs = (jd) => (jd - UNIX_EPOCH_JD) * 86_400_000;

/** UTC 밀리초 → 한국(Asia/Seoul) 벽시계 {year,month,day,hour,minute} */
export function seoulWallClock(ms) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(new Date(ms));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') };
}

/** 한국 벽시계(그때의 법정 시각, 일광절약시간 포함)를 UTC 밀리초로. offsetMinutes도 돌려준다 */
export function seoulToUtcMs({ year, month, day, hour = 0, minute = 0 }) {
  const naive = Date.UTC(year, month - 1, day, hour, minute);
  let guess = naive - 9 * 3_600_000;
  for (let i = 0; i < 3; i += 1) {
    const w = seoulWallClock(guess);
    guess += naive - Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);
  }
  const w = seoulWallClock(guess);
  // 일광절약시간이 시작될 때 건너뛴 시각(존재하지 않는 시각)은 되돌린 값이 달라진다
  const nonexistent = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) !== naive;
  return { ms: guess, offsetMinutes: Math.round((naive - guess) / 60_000), nonexistent };
}

function termMs(year, longitude) {
  return jdToMs(solarTermJD(year, longitude));
}

/** 사주 해(입춘 기준)의 60갑자. 2027 → 정미 */
export function yearPillar(sajuYear) {
  return pillarOf(sajuYear - 4);
}

/** 일간 기준 다른 천간의 십신 */
export function tenGod(dayStem, otherStem) {
  const diff = mod(STEM_ELEMENT[otherStem] - STEM_ELEMENT[dayStem], 5); // 0 같음 1 내가 생 2 내가 극 3 나를 극 4 나를 생
  const samePolarity = dayStem % 2 === otherStem % 2;
  return TEN_GODS[diff * 2 + (samePolarity ? 0 : 1)];
}

/**
 * 사주 네 기둥.
 *
 * @param {object} birth 양력 {year, month, day, hour?, minute?}. hour를 비우면 시주 없이 계산한다(시간 모름).
 *   시각은 그때 한국의 법정 시각(일광절약시간, 1954~1961 UTC+8:30 포함)으로 받는다.
 * @param {object} [options]
 * @param {'male'|'female'} [options.gender] 대운 방향에 쓴다. 없으면 대운을 계산하지 않는다.
 * @param {number|null} [options.longitude=127] 지방평균시 보정 경도(동경, 도). 일주·시주는 이 경도의 지방평균시로 본다.
 *   null이면 법정 시각 그대로 쓴다. 127은 서울(126.98)을 반올림한 값으로 UTC+9 기준 약 −32분.
 * @param {boolean} [options.splitZi=false] 야자시 구분. true면 23시대 자시는 그날 일주를 유지하고 시주만 다음 날 기준.
 *   false(기본)면 23시대 자시부터 다음 날 일주로 본다.
 */
export function saju(birth, options = {}) {
  const { gender, longitude = 127, splitZi = false } = options;
  const hasTime = birth.hour !== undefined && birth.hour !== null;
  const { ms, offsetMinutes, nonexistent } = seoulToUtcMs({
    ...birth, hour: hasTime ? birth.hour : 12, minute: hasTime ? birth.minute ?? 0 : 0,
  });

  // 연주: 입춘 순간 기준
  const y = birth.year;
  let sajuYear = ms < termMs(y, 315) ? y - 1 : y;
  if (ms >= termMs(y + 1, 315)) sajuYear = y + 1;
  const yearP = yearPillar(sajuYear);

  // 월주: 직전 절입 순간 기준
  const starts = JEOL.map(([name, lon], order) => ({ name, order, ms: termMs(order === 11 ? sajuYear + 1 : sajuYear, lon) }));
  let month = starts[0];
  for (const s of starts) if (ms >= s.ms) month = s;
  const firstStem = ((yearP.stem % 5) * 2 + 2) % 10; // 갑기년 병인월, 을경년 무인월, 병신년 경인월, 정임년 임인월, 무계년 갑인월
  const monthP = pillarOf(sixtyIndex((firstStem + month.order) % 10, (2 + month.order) % 12));
  const nextJeolMs = month.order === 11 ? termMs(sajuYear + 1, 315) : starts[month.order + 1].ms;

  // 일주·시주: 지방평균시(또는 법정 시각) 기준 벽시계
  const shiftMin = longitude === null ? offsetMinutes : longitude * 4; // 경도 1도 = 4분
  const local = new Date(ms + shiftMin * 60_000);
  const minutesOfDay = local.getUTCHours() * 60 + local.getUTCMinutes();
  const lateZi = hasTime && minutesOfDay >= 23 * 60;
  let dayIndex = julianDayNumber(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate()) + 49;
  if (lateZi && !splitZi) dayIndex += 1;
  const dayP = pillarOf(dayIndex);

  let hourP = null;
  if (hasTime) {
    const branch = Math.floor(mod(minutesOfDay + 60, 1440) / 120);
    const baseStem = lateZi && splitZi ? (dayP.stem + 1) % 10 : dayP.stem; // 갑기일 갑자시부터
    hourP = pillarOf(sixtyIndex(((baseStem % 5) * 2 + branch) % 10, branch));
  }

  const pillars = { year: yearP, month: monthP, day: dayP, hour: hourP };
  const elements = [0, 0, 0, 0, 0];
  const tenGods = {};
  for (const [key, p] of Object.entries(pillars)) {
    if (!p) continue;
    elements[STEM_ELEMENT[p.stem]] += 1;
    elements[BRANCH_ELEMENT[p.branch]] += 1;
    tenGods[key] = {
      stem: key === 'day' ? '일간' : tenGod(dayP.stem, p.stem),
      branch: tenGod(dayP.stem, BRANCH_MAIN_STEM[p.branch]),
    };
  }

  // 경고: 결과가 입력 오차에 민감한 경우를 화면에 밝힌다
  const MIN30 = 30 * 60_000;
  const warnings = [];
  if (!hasTime) warnings.push('시간 모름: 시주 없이 계산했고, 절입일 출생이면 연·월주가 다를 수 있다');
  if (hasTime && (Math.abs(ms - month.ms) < MIN30 || Math.abs(nextJeolMs - ms) < MIN30)) {
    warnings.push('절입 시각과 30분 안이라 연·월주가 바뀔 수 있다');
  }
  if (nonexistent) warnings.push('일광절약시간 시작으로 건너뛴(존재하지 않는) 시각이다');
  if (hasTime && (mod(minutesOfDay + 60, 120) < 3 || mod(minutesOfDay + 60, 120) > 117)) {
    warnings.push('시진 경계 3분 안이라 시주가 바뀔 수 있다');
  }

  let daeun = null;
  if (gender) {
    const yangYear = yearP.stem % 2 === 0;
    const forward = (yangYear && gender === 'male') || (!yangYear && gender === 'female');
    const days = (forward ? nextJeolMs - ms : ms - month.ms) / 86_400_000;
    const startAge = Math.max(1, Math.round(days / 3)); // 3일 = 1년
    const list = [];
    for (let i = 1; i <= 8; i += 1) {
      list.push({ ...pillarOf(monthP.index + (forward ? i : -i)), age: startAge + (i - 1) * 10 });
    }
    daeun = { forward, startAge, list };
  }

  return {
    input: { ...birth, utcOffsetMinutes: offsetMinutes, longitude, splitZi },
    sajuYear,
    pillars,
    tenGods,
    elements: Object.fromEntries(ELEMENTS.map((e, i) => [e, elements[i]])),
    jeol: { name: month.name, startUtcMs: month.ms, nextUtcMs: nextJeolMs },
    daeun,
    warnings,
  };
}

/** 세운: 그 해(입춘 기준) 간지와 일간 기준 십신. 2027 이직·부업운 리포트의 축 */
export function seun(dayStem, year) {
  const p = yearPillar(year);
  return { ...p, stemTenGod: tenGod(dayStem, p.stem), branchTenGod: tenGod(dayStem, BRANCH_MAIN_STEM[p.branch]) };
}

/** 그 해의 24절기 한국 시각 (검증·표시용, 분 단위 반올림) */
export function solarTermsOf(year) {
  return TERMS_24.map(([name, lon]) => ({ name, ...seoulWallClock(Math.round(termMs(year, lon) / 60_000) * 60_000) }));
}

/** 표시용 문자열: "병오년 경인월 무오일 정사시" */
export function formatSaju(result) {
  const { year, month, day, hour } = result.pillars;
  return [`${year.name}년`, `${month.name}월`, `${day.name}일`, hour ? `${hour.name}시` : '시 모름'].join(' ');
}
