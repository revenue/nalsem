/* 날셈 고효율 가전 지원금 엔진 (한전 고효율 가전제품 구매비용 지원사업, 2026년분).
   순수 함수만 둔다. 브라우저(window.KEPCO)와 Node 테스트(test/kepco.test.mjs, vm) 양쪽에서 쓴다.
   금액 단위는 원. 원 미만은 버린다. 한전이 지원금을 어떤 단위에서 끊는지는 공개 자료에 없어 화면에 "약"으로 표시한다.
   출처(2026-11-22 확인): 사업안내 https://en-ter.co.kr/support/info/info01/info.do ,
   지원품목 https://en-ter.co.kr/support/info/info03/info.do , 자주묻는질문 https://en-ter.co.kr/support/bbs/faq/info.do
   본부 저장소 ventures/kepco-appliance/benchmark.md 에 같은 표가 있다.
   입력값(복지할인 유형·금액)은 이 파일 밖으로 나가지 않는다(전송·저장 없음). 해마다 2월 새 공고가 나오면 YEAR·ITEMS·BUDGET 을 고친다. */
(function (g) {
  "use strict";

  const YEAR = 2026;
  const LIMIT = 300000; // 가구당 누적 한도(과거 연도 수령액 포함, 매년 갱신 안 됨)
  const DEADLINE = "2026-12-31"; // 신청 마감(예산 소진 시 조기 종료)
  // 공식 사이트 첫 화면 "잔여예산" 표시값. 0원이 되면 won 을 0 으로, checked·time 을 본 날짜와 시각으로 바꾼다 → 페이지 전체가 "예산 소진" 안내로 바뀐다.
  const BUDGET = { won: 170000000, checked: "2026-12-31", time: "15시 27분", trend: "12월 22일 9시대 2.8억, 17시대 2.3억, 12월 23일 12시대 2.1억, 17시대 1.9억, 12월 24일 9시대 1.9억, 15시대 1.6억, 12월 28일 15시대 1.3억, 12월 29일 9시대 1.1억 원까지 줄었다가 같은 날 15시대 2.4억 원으로 다시 늘었고, 12월 30일 9시대는 2.3억, 15시대는 2.1억, 12월 31일 9시대는 2.0억 원이었습니다. 늘어난 이유는 한전 공지에서 찾지 못했습니다." };
  // 다음 해 공고: 공식 발표를 확인하기 전까지는 확인한 날짜만 둔다. 새 공고가 나오면 YEAR·DEADLINE·BUDGET 을 함께 고친다.
  const NEXT = { year: 2027, checked: "2026-12-22" };
  // 공식 사이트 점검 안내. 신청 화면이 다시 열리면 null 로 바꾼다(문구가 모두 사라진다). since·checked 는 공지에서 확인한 값
  const OUTAGE = null;
  // 점검 안내 문구(페이지 위쪽과 계산 결과가 같이 쓴다)
  function outageText(o) {
    if (!o) return null;
    const [, m, d, h] = o.since.match(/^\d{4}-(\d{2})-(\d{2})T(\d{2})/);
    return {
      status: `한전 신청 사이트가 ${+m}월 ${+d}일 ${+h}시부터 시스템 점검으로 멈춰 있습니다(${o.checked} 확인). 공지에 끝나는 날은 없고, 확인할 때 사업안내·신청·잔여 예산 화면이 열리지 않았습니다.`,
      todo: [
        "이미 샀다면 영수증, 거래내역서, 효율등급 라벨·제조번호 사진을 지금 모아 두면 다시 열렸을 때 바로 신청할 수 있습니다.",
        "아직 안 샀다면 지금은 접수와 잔여 예산을 확인할 수 없으니, 지원금을 못 받아도 괜찮은 가격인지 먼저 따져 보세요.",
        "공고된 신청 마감은 12월 31일입니다. 마감 연장 안내는 확인하지 못했습니다. 문의는 1551-1212입니다.",
        `2026년분은 12월 31일 마감이라, 그 전에 신청이 다시 열리지 않으면 올해분은 신청하기 어려울 수 있어요. 재개·연장 소식은 한전 공지에서 확인하세요(${o.checked} 확인).`,
      ],
    };
  }
  // 신청 기간 중 안내(2026-12-31 한전 첫 화면·사업안내 확인). 기간이 끝나거나 예산이 0이면 closedText 가 대신 나온다.
  // 첫 화면 팝업(날짜 없음)은 사회적 배려 6개 유형만 계속 지원한다고 하고, 사업안내 쪽은 15% 유형을 그대로 적는다. 어느 쪽이 맞는지 확정하지 못해 둘 다 알린다.
  // 이 문구는 정적 HTML 에도 그대로 들어가므로, 날짜가 지나도 거짓이 되지 않게 확인일과 마감일을 붙여 쓴다.
  const NOTICE = { checked: "2026-12-31" };
  const eok = (won) => (won / 1e8).toFixed(1) + "억 원";
  function noticeText(n) {
    if (!n) return null;
    return {
      title: `${YEAR}년분 신청 안내 (${n.checked} 확인)`,
      lines: [
        `${YEAR}년분 신청은 ${YEAR}년 12월 31일까지이고, 예산이 떨어지면 더 일찍 끝납니다. 11월 23일부터 멈췄던 한전 신청 사이트는 다시 열렸고, 12월 31일까지 평일 09:00~18:00에만 운영한다고 안내합니다(주말과 공휴일인 12월 25일은 열지 않습니다).`,
        `잔여 예산은 ${BUDGET.checked} ${BUDGET.time} 기준 ${eok(BUDGET.won)}입니다. ${BUDGET.trend ? BUDGET.trend + " " : ""}사기 전과 신청 전에 지금 남은 금액을 한전 첫 화면에서 확인하세요.`,
        "한전 첫 화면에는 정부 예산이 소진돼 기초생활수급자, 차상위계층, 장애인, 국가유공자, 생명유지장치, 사회복지시설만 한전 예산으로 계속 지원한다는 안내(날짜 없음)도 떠 있습니다.",
        "사업안내 쪽에는 다자녀·대가족·출산 가구 15%가 그대로 적혀 있어 서로 다릅니다. 이 세 유형은 사기 전에 1551-1212로 지금도 받을 수 있는지 꼭 확인하세요.",
      ],
      rate15: `다자녀·대가족·출산 가구는 지금 지원이 안 될 수 있습니다. 한전 첫 화면 안내와 사업안내 내용이 서로 달라(${n.checked} 확인), 사기 전에 1551-1212로 확인하세요.`,
    };
  }
  // 신청 상태: "open"(진행 중) | "soldout"(예산 소진) | "shut"(마감일 신청 사이트 운영이 끝난 뒤 자정까지) | "ended"(기간 종료). 날짜는 한국 시간. 기간 종료가 예산 소진보다 먼저다.
  // 신청은 온라인으로만 받으므로, 마감일 18:00에 사이트 운영이 끝나면 돌려받을 금액을 보이지 않는다.
  function status(now, budget = BUDGET) {
    if (daysLeft(now) < 0) return "ended";
    if (budget.won <= 0) return "soldout";
    return HOURS && now >= new Date(`${HOURS.last}T${pad(HOURS.close)}:00:00+09:00`) ? "shut" : "open";
  }
  // 잔여 예산을 확인한 날이 오늘(한국 시간)보다 이전이면 알린다. 확인이 늦어지는 사이 예산이 떨어졌을 수 있다.
  function staleText(now, budget = BUDGET) {
    const days = daysLeft(new Date(budget.checked + "T00:00:00+09:00")) - daysLeft(now);
    return days > 0 ? `위 잔여 예산은 ${days}일 전에 본 값입니다. 그 사이 예산이 떨어져 신청이 끝났을 수 있으니, 한전 첫 화면에서 확인하기 전에는 지원금을 받는다고 보고 사지 마세요.` : null;
  }
  // 한전 신청 사이트 운영시간(첫 화면의 12-21~12-31 안내와 운영시간 밖 알림에서 확인). 한국 시간. holidays 는 그 안내의 "주말 및 공휴일 미운영"에 따라 쉬는 날. 상시 운영으로 바뀌면 null
  const HOURS = { open: 9, close: 18, last: DEADLINE, holidays: { "2026-12-25": "성탄절" }, checked: "2026-12-24" };
  const pad = (v) => String(v).padStart(2, "0");
  // 마감 뒤 한전 지원사업 화면(/support/ 첫 화면·사업안내·신청방법·대상 제품·자주묻는질문)을 열면 뜨는 알림과 확인 시각. 다시 열리면 null
  const CLOSED = { at: "12월 31일 21시 27분", alert: "사업종료로 접수가 마감되었습니다." };
  const closedNote = CLOSED ? `한전 지원사업 화면은 "${CLOSED.alert}"라는 알림을 띄운 뒤 한전 에너지마켓플레이스 첫 화면으로 넘어갑니다(${YEAR}년 ${CLOSED.at} 확인).` : null;
  // 운영시간 밖이면 안내 문장, 열려 있을 시간이거나 신청이 끝난 상태(status 가 open 이 아님)면 null
  function hoursText(now, budget = BUDGET, h = HOURS) {
    if (!h || status(now, budget) !== "open") return null;
    const k = new Date(now.getTime() + 9 * 3600 * 1000), hour = k.getUTCHours(); // k 의 UTC 값 = 한국 시각
    const day = (i) => new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + i));
    const iso = (d) => d.toISOString().slice(0, 10);
    const name = (d) => `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${"일월화수목금토"[d.getUTCDay()]})`;
    const weekday = (d) => d.getUTCDay() % 6 !== 0;
    const today = day(0), inHours = weekday(today) && hour >= h.open && hour < h.close;
    if (inHours && !h.holidays[iso(today)]) return null;
    // 다음 평일. 오늘 18시가 지났으면 내일부터 본다. 공휴일은 건너뛰고 따로 알린다
    const skipped = [];
    let i = hour >= h.close ? 1 : 0, d = day(i);
    for (; iso(d) <= h.last; d = day(++i)) {
      if (!weekday(d)) continue;
      if (!h.holidays[iso(d)]) break;
      skipped.push(`${name(d)}은 공휴일(${h.holidays[iso(d)]})이라 열지 않습니다.`);
    }
    if (iso(d) > h.last) return null; // 마지막 날 운영이 끝난 뒤는 status 가 "shut" 이라 closedText 가 알린다
    return [
      inHours ? "오늘은 한전 신청 사이트가 쉬는 날입니다." : "지금은 한전 신청 사이트가 닫혀 있는 시간입니다.",
      `운영시간은 평일 ${pad(h.open)}:00~${h.close}:00이고, 다음 여는 때는 ${i === 0 ? "오늘 " : ""}${name(d)} ${pad(h.open)}:00입니다.`,
      ...skipped,
      `닫힌 시간에 누르면 "운영시간이 아닙니다"라는 알림이 뜨고 예전 점검 공지가 있는 화면으로 넘어갈 수 있지만, 사업이 끝났다는 뜻은 아닙니다(${h.checked} 확인).`,
    ].join(" ");
  }
  // 종료·소진·마감일 운영 종료 안내 (페이지 위쪽 상자, 결과, 제품표가 같이 쓴다). 진행 중이면 null
  function closedText(st, budget = BUDGET) {
    if (st !== "ended" && st !== "soldout" && st !== "shut") return null;
    const ended = st === "ended", shut = st === "shut";
    const [, m, d] = HOURS ? HOURS.last.split("-").map(Number) : [];
    return {
      title: ended ? `${YEAR}년분 신청이 끝났습니다` : shut ? `${YEAR}년분 신청 사이트 운영이 끝났습니다` : `${YEAR}년분 예산이 모두 떨어졌습니다`,
      short: ended ? "신청 종료" : shut ? "신청 사이트 닫힘" : "예산 소진",
      small: ended ? `${DEADLINE} 마감` : shut ? `${m}월 ${d}일 ${HOURS.close}:00 운영 종료` : `${budget.checked} 확인`,
      lines: [
        ended ? `${YEAR}년분 신청 기간은 ${YEAR}년 12월 31일에 끝났습니다. ${YEAR}년분 지원금은 이제 새로 신청할 수 없습니다.`
          : shut ? `한전이 안내한 신청 사이트 운영 기간은 ${m}월 ${d}일 ${HOURS.close}:00에 끝났습니다. 온라인으로만 신청받는 사업이라 ${YEAR}년분은 이제 새로 신청하기 어렵습니다.`
          : `한전 첫 화면의 잔여 예산이 0원입니다(${budget.checked}${budget.time ? " " + budget.time : ""} 확인). ${YEAR}년분은 새로 신청해도 지원금을 받기 어렵습니다.`,
        ...(closedNote && st !== "soldout" ? [closedNote] : []),
        `${NEXT.year}년 공고는 아직 확인된 발표가 없습니다(${NEXT.checked} 확인). 2025년에는 2월 17일, 2026년에는 2월 9일에 신청이 시작됐지만 ${NEXT.year}년에도 같다는 보장은 없습니다.`,
        `지금 산 제품이 다음 공고의 대상이 될지도 알 수 없습니다. ${YEAR}년분은 ${YEAR}년 1월 1일 이후에 산 제품만 대상이었습니다.`,
        closedNote && st !== "soldout" ? "이미 신청했다면 진행 상황은 1551-1212에 문의하세요. 지원사업 화면이 닫혀 있어 신청내역이 열리지 않을 수 있습니다. 보완 요청 문자를 받으면 2주 안에 보완해야 합니다."
          : "이미 신청했다면 한전 홈페이지의 신청내역에서 진행 단계를 확인하세요. 보완 요청 문자를 받으면 2주 안에 보완해야 합니다. 문의는 1551-1212입니다.",
      ],
      calc: `아래 계산기는 ${YEAR}년 기준으로 얼마였을지 보는 참고용입니다.`,
      buy: "지원금 없이 제값을 내고 사는 경우의 제품입니다.",
    };
  }
  const SRC = {
    info: "https://en-ter.co.kr/support/info/info01/info.do",
    items: "https://en-ter.co.kr/support/info/info03/info.do",
    apply: "https://en-ter.co.kr/support/info/info02/info.do",
    faq: "https://en-ter.co.kr/support/bbs/faq/info.do",
    home: "https://en-ter.co.kr/support/main/main.do",
    search: "https://eep.energy.or.kr/certification/certi_intro.aspx",
  };

  // 복지할인 유형 → 지원율(%)
  const TYPES = [
    { id: "disabled", label: "장애인(중증)", rate: 30 },
    { id: "merit", label: "유공자", rate: 30 },
    { id: "basic", label: "기초생활수급자", rate: 30 },
    { id: "facility", label: "사회복지시설", rate: 30 },
    { id: "nearpoor", label: "차상위계층", rate: 30 },
    { id: "lifesupport", label: "생명유지장치 사용", rate: 30 },
    { id: "multichild", label: "다자녀 가구", rate: 15 },
    { id: "bigfamily", label: "대가족 가구", rate: 15 },
    { id: "birth", label: "출산 가구", rate: 15 },
  ];

  // 지원 품목: 등급(이하)과 적용기준 시행일(이후) 두 가지를 모두 충족해야 한다
  const ITEMS = [
    { id: "fridge", label: "냉장고", grade: 1, since: "2021-10-01", eep: "https://eep.energy.or.kr/certification/certi_list_252.aspx" },
    { id: "kimchi", label: "김치냉장고", grade: 1, since: "2023-05-01", eep: "https://eep.energy.or.kr/certification/certi_list_241.aspx" },
    { id: "ac-wall", label: "에어컨 (벽걸이)", grade: 1, since: "2021-10-01", eep: "https://eep.energy.or.kr/certification/certi_list_260.aspx" },
    { id: "ac-other", label: "에어컨 (스탠드·투인원 등, 시스템 에어컨 제외)", grade: 3, since: "2021-10-01", eep: "https://eep.energy.or.kr/certification/certi_list_260.aspx" },
    { id: "washer", label: "세탁기 (일반)", grade: 2, since: "2022-11-01", eep: "https://eep.energy.or.kr/certification/certi_list_298.aspx" },
    { id: "drum", label: "세탁기 (드럼·세탁건조 콤보)", grade: 1, since: "2022-11-01", eep: "https://eep.energy.or.kr/certification/certi_list_299.aspx" },
    { id: "rice", label: "전기밥솥", grade: 1, since: "2018-04-01", eep: "https://eep.energy.or.kr/certification/certi_list_295.aspx" },
    { id: "vacuum", label: "진공청소기 (유선)", grade: 3, since: "2019-01-01", eep: "https://eep.energy.or.kr/certification/certi_list_115.aspx" },
    { id: "purifier", label: "공기청정기", grade: 1, since: "2018-01-01", eep: "https://eep.energy.or.kr/certification/certi_list_121.aspx" },
    { id: "tv", label: "TV", grade: 1, since: "2022-01-01", eep: "https://eep.energy.or.kr/certification/certi_list_143.aspx" },
    { id: "dehumid", label: "제습기", grade: 1, since: "2024-07-01", eep: "https://eep.energy.or.kr/certification/certi_list_145.aspx" },
    { id: "dryer", label: "의류건조기", grade: 1, since: "2020-03-01", eep: "https://eep.energy.or.kr/certification/certi_list_306.aspx" },
    { id: "dishwasher", label: "식기세척기", grade: 1, since: "2025-01-01", eep: "https://eep.energy.or.kr/certification/certi_list_292.aspx" },
  ];
  const EXCLUDED = ["시스템에어컨", "이동식 에어컨", "냉난방기", "멀티전기히트펌프시스템", "냉동고", "냉온수기", "구독·렌탈 제품", "둥근 모양의 옛 효율등급 라벨 제품"];

  const fl = Math.floor;
  const type = (id) => TYPES.find((t) => t.id === id) || null;
  const item = (id) => ITEMS.find((i) => i.id === id) || null;
  const dot = (iso) => iso.slice(2).replace(/-/g, "."); // 2021-10-01 → 21.10.01

  // 한 제품의 대상 여부. grade: 라벨 등급(1~5), dateOk: "yes" | "no" | "unknown"
  function eligible(itemId, grade, dateOk) {
    const it = item(itemId);
    if (!it) return { ok: false, reason: "item" };
    if (!(grade >= 1 && grade <= 5)) return { ok: false, reason: "grade-missing" };
    if (grade > it.grade) return { ok: false, reason: "grade", need: it.grade };
    if (dateOk === "no") return { ok: false, reason: "date", since: it.since };
    return { ok: true, check: dateOk === "yes" ? null : "date", since: it.since };
  }

  // 가구 계산. typeId: 복지할인 유형, prior: 과거 연도 포함 이미 받은 지원금(원), rows: [{ item, grade, dateOk, price }]
  // 지원금 = 제품별 구매가 × 지원율, 남은 한도 안에서 입력 순서대로 채운다(같은 품목 여러 개도 합계 30만 원까지, FAQ 42번).
  function calc({ typeId, prior = 0, rows = [] }) {
    const t = type(typeId);
    if (!t) return { error: "type" };
    const remaining0 = Math.max(0, LIMIT - Math.max(0, fl(prior)));
    let remaining = remaining0;
    const out = rows.map((r) => {
      const price = Math.max(0, fl(r.price || 0));
      const e = eligible(r.item, r.grade, r.dateOk);
      const raw = e.ok ? fl((price * t.rate) / 100) : 0;
      const support = Math.min(raw, remaining);
      remaining -= support;
      return { item: r.item, label: (item(r.item) || {}).label || "", price, eligible: e, raw, support, capped: support < raw, net: price - support };
    });
    const total = out.reduce((s, r) => s + r.support, 0);
    const price = out.reduce((s, r) => s + r.price, 0);
    return { rate: t.rate, type: t, remainingBefore: remaining0, remainingAfter: remaining, rows: out, total, price, net: price - total, limitHit: remaining === 0 && total > 0 };
  }

  // 마감까지 남은 날 (한국 시간 기준, 오늘 포함하지 않음). today: Date
  function daysLeft(today) {
    const k = new Date(today.getTime() + 9 * 3600 * 1000);
    const t0 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
    const [y, m, d] = DEADLINE.split("-").map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - t0) / 86400000);
  }

  const man = (won) => { if (!won) return "0원"; const v = won / 10000; return (Math.round(v * 10) / 10).toLocaleString("ko-KR") + "만 원"; };
  const wonStr = (won) => won.toLocaleString("ko-KR") + "원";

  // 입력칸 글자(만 원 칸) → 원. 간이과세 계산기(simple-vat.js parse)와 같은 규칙에 가전 가격에 맞는 확인을 더했다.
  // 전각 숫자·쉼표·"150만원"·"50만 9천원"·"1,500,000원"을 읽는다. 빈칸은 0. 음수·범위·글자처럼 뜻이 분명하지 않으면 NaN.
  // 단위 없이 1만(= 1억 원) 이상이면 원 단위로 넣은 값(1500000, 89000)일 수 있고, "150원"이나 만 없는 "5천"도 뜻이 갈려 NaN 으로 두고 되묻는다.
  const UNSURE = 10000;
  function parse(value) {
    let s = String(value == null ? "" : value).normalize("NFKC").trim();
    if (!s) return 0;
    if (/\d\s+\d/.test(s)) return NaN;
    s = s.replace(/\s/g, "");
    let asWon = false;
    if (/^[₩\\]/.test(s)) { asWon = true; s = s.slice(1); }
    if (/원$/.test(s)) { asWon = true; s = s.slice(0, -1); }
    if (s.includes(",")) { if (/\d,(?!\d{3}(?!\d))|(^|\D),|\.\d*,|\d{4,},/.test(s)) return NaN; s = s.replace(/,/g, ""); }
    const m = s.match(/^(?:([^억만]+)억)?(?:([^억만]+)만)?([^억만]*)$/);
    if (!s || !m) return NaN;
    const eok = chunk(m[1]), man = chunk(m[2]), rest = chunk(m[3]);
    if ([eok, man, rest].some(Number.isNaN)) return NaN;
    if (m[1] || m[2]) {
      if (m[2] && !asWon && rest > 0 && rest < 1000) return NaN; // "150만 5"
      return fl(eok * 1e8 + man * 1e4 + rest * (asWon || m[2] ? 1 : 1e4) + 1e-4);
    }
    if (asWon) return rest > 0 && rest < 1000 ? NaN : fl(rest);
    return rest >= UNSURE || s.includes("천") ? NaN : fl(rest * 1e4 + 1e-4);
  }
  // "3천5백", "400", "1.2" → 수. 없으면 0, 못 읽으면 NaN
  function chunk(t) {
    if (!t) return 0;
    const m = t.match(/^(?:(\d+(?:\.\d+)?)?천)?(?:(\d+(?:\.\d+)?)?백)?(?:(\d+(?:\.\d+)?)?십)?(\d+\.?\d*|\.\d+)?$/);
    if (!m) return NaN;
    const has = (c) => t.includes(c);
    return (has("천") ? Number(m[1] || 1) * 1000 : 0) + (has("백") ? Number(m[2] || 1) * 100 : 0) + (has("십") ? Number(m[3] || 1) * 10 : 0) + Number(m[4] || 0);
  }

  g.KEPCO = { YEAR, LIMIT, DEADLINE, BUDGET, OUTAGE, outageText, NOTICE, noticeText, NEXT, status, staleText, HOURS, hoursText, closedNote, closedText, eok, SRC, TYPES, ITEMS, EXCLUDED, type, item, eligible, calc, daysLeft, dot, man, wonStr, parse };
})(typeof window !== "undefined" ? window : globalThis);
