/* 날셈 새해 인사말 엔진 (전역 GREET, 순수 함수). 문구는 날셈이 직접 쓴 것이고 조합만 한다.
   받는 사람(target)마다 말높이가 정해져 있다: formal(합쇼·해요 섞은 높임), haeyo(동료), casual(반말).
   compose({ target, tone, length, season, to, from, emoji }, seed) → 문자열. seed가 같으면 같은 문구. */
(function (global) {
  "use strict";
  const YEAR = 2027;
  const STEM = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  const BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  const ANIMAL = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  const COLOR = ["푸른", "푸른", "붉은", "붉은", "노란", "노란", "흰", "흰", "검은", "검은"];
  function yearInfo(y) {
    const s = (((y - 4) % 10) + 10) % 10, b = (((y - 4) % 12) + 12) % 12;
    return { year: y, ganji: STEM[s] + BRANCH[b] + "년", animal: ANIMAL[b], color: COLOR[s], label: COLOR[s] + " " + ANIMAL[b] + "의 해" };
  }
  const INFO = yearInfo(YEAR);

  const TARGETS = {
    parents: { name: "부모님·어른", reg: "formal", to: "어머니, 아버지", sign: "올림" },
    boss: { name: "직장 상사", reg: "formal", to: "팀장님", sign: "드림" },
    client: { name: "거래처·고객", reg: "formal", to: "", sign: "드림" },
    teacher: { name: "선생님", reg: "formal", to: "선생님", sign: "올림" },
    group: { name: "단체 문자·모임", reg: "formal", to: "", sign: "드림" },
    coworker: { name: "동료", reg: "haeyo", to: "", sign: "" },
    friend: { name: "친구", reg: "casual", to: "", sign: "" },
    partner: { name: "연인·배우자", reg: "casual", to: "", sign: "" },
  };
  const TONES = { polite: "정중하게", warm: "다정하게", fun: "밝고 재치 있게" };
  const LENGTHS = { short: "짧게", medium: "보통", long: "길게" };
  const SEASONS = { newyear: "신정 (1월 1일)", seol: "설날" };

  // {Y}=연도 {G}=간지 {A}=띠 동물 {L}=붉은 양의 해
  const OPEN = {
    formal: {
      newyear: {
        polite: ["{Y}년 새해가 밝았습니다.", "희망찬 {Y}년 새해를 맞아 인사드립니다.", "{G} 새해를 맞아 인사 올립니다."],
        warm: ["어느덧 {Y}년 새해를 맞았습니다.", "새해 첫 인사를 드립니다.", "새 달력을 걸며 가장 먼저 인사드리고 싶었습니다."],
        fun: ["{L}, {Y}년이 힘차게 시작되었습니다.", "{Y}년의 문을 새해 인사로 엽니다.", "새해 첫 인사, 가장 먼저 전해 드립니다."],
      },
      seol: {
        polite: ["{Y}년 설을 맞아 새해 인사 올립니다.", "설 명절을 맞아 인사드립니다.", "{G} 설날을 맞아 인사 올립니다."],
        warm: ["설 명절을 맞아 고마운 마음을 담아 인사드립니다.", "온 가족이 모이는 설입니다.", "어느덧 설이 다가왔습니다."],
        fun: ["떡국 한 그릇 앞에 두고 새해 인사드립니다.", "{L} 첫 명절, 설날입니다.", "설을 맞아 한 살 더 먹은 인사를 드립니다."],
      },
    },
    haeyo: {
      newyear: {
        polite: ["{Y}년 새해가 밝았어요.", "새해를 맞아 인사드려요."],
        warm: ["새해 첫 인사 보내요.", "벌써 {Y}년이에요."],
        fun: ["{L}, {Y}년이 시작됐어요!", "새해 첫 출근 전에 인사부터 보내요."],
      },
      seol: {
        polite: ["설 명절을 맞아 인사드려요.", "{Y}년 설이에요."],
        warm: ["설 연휴 잘 보내고 계세요?", "설 명절 인사 보내요."],
        fun: ["떡국은 드셨어요? 설 인사 보내요!", "{L} 첫 명절이에요!"],
      },
    },
    casual: {
      newyear: {
        polite: ["{Y}년 새해야.", "새해가 밝았어."],
        warm: ["새해 첫 연락은 너한테 하고 싶었어.", "벌써 {Y}년이네."],
        fun: ["{Y}년 됐다!", "{L}이 시작됐어!"],
      },
      seol: {
        polite: ["설날이야.", "{Y}년 설이네."],
        warm: ["설인데 잘 지내고 있어?", "설 연휴 잘 보내고 있지?"],
        fun: ["떡국은 먹었어? 이제 진짜 한 살 더 먹었다!", "설날이다! 세뱃돈은 많이 받았어?"],
      },
    },
  };

  const THANKS = {
    parents: ["지난 한 해도 늘 저를 먼저 챙겨 주셔서 감사했습니다.", "바쁘다는 핑계로 자주 찾아뵙지 못해 죄송한 마음입니다.", "언제나 든든한 버팀목이 되어 주셔서 고맙습니다."],
    boss: ["지난 한 해 부족한 저를 이끌어 주셔서 감사했습니다.", "지난해 보여 주신 믿음과 조언 덕분에 많이 배웠습니다.", "바쁘신 가운데에도 늘 챙겨 주셔서 감사했습니다."],
    client: ["지난 한 해 변함없이 함께해 주셔서 진심으로 감사드립니다.", "보내 주신 믿음 덕분에 한 해를 잘 마무리할 수 있었습니다.", "지난해 베풀어 주신 관심과 성원에 감사드립니다."],
    teacher: ["지난 한 해 따뜻하게 가르쳐 주셔서 감사했습니다.", "선생님 덕분에 한 해 동안 많이 자랐습니다.", "늘 아이를 세심하게 살펴 주셔서 감사했습니다."],
    group: ["지난 한 해 함께해 주신 모든 분께 감사드립니다.", "여러분 덕분에 따뜻하고 든든한 한 해였습니다.", "지난해 보내 주신 관심과 응원에 감사드립니다."],
    coworker: ["작년 한 해 같이 일해서 정말 든든했어요.", "바쁠 때마다 도와주셔서 고마웠어요.", "작년에 같이 고생 많으셨어요."],
    friend: ["작년에도 옆에 있어 줘서 고마웠어.", "힘들 때마다 얘기 들어 줘서 진짜 고마웠다.", "작년에 너 덕분에 많이 웃었어."],
    partner: ["작년 한 해 내 옆에 있어 줘서 고마워.", "네 덕분에 많이 웃은 한 해였어.", "힘들 때마다 네가 있어서 버틸 수 있었어."],
  };

  const WISH = {
    parents: ["올해는 무엇보다 두 분 모두 건강하시길 바랍니다.", "새해에는 웃을 일이 더 많은 한 해 되시길 바랍니다.", "올해는 더 자주 연락드리고 찾아뵙겠습니다.", "바라시는 일들이 하나하나 이루어지는 한 해 되시길 기원합니다."],
    boss: ["새해에도 가정에 건강과 행복이 가득하시길 바랍니다.", "올해는 더 믿음직한 모습으로 보답하겠습니다.", "새해에도 많이 배우겠습니다. 잘 부탁드립니다.", "올 한 해 계획하신 일 모두 이루시길 바랍니다."],
    client: ["새해에도 귀사의 무궁한 발전을 기원합니다.", "올해도 더 좋은 서비스로 보답하겠습니다.", "새해에는 하시는 일마다 좋은 결실 맺으시길 바랍니다.", "올 한 해도 변함없는 동반자가 되겠습니다."],
    teacher: ["새해에도 건강하시고 늘 행복하시길 바랍니다.", "올해도 좋은 가르침 부탁드립니다.", "새해에는 선생님께 기쁜 일만 가득하길 바랍니다.", "올 한 해도 평안하시길 바랍니다."],
    group: ["새해에도 모두 건강하시고 하시는 일마다 좋은 결과 있으시길 바랍니다.", "올해도 즐겁게 자주 만나요.", "가정마다 웃음이 가득한 한 해 되시길 바랍니다.", "올 한 해도 서로 힘이 되는 우리가 되었으면 합니다."],
    coworker: ["올해도 같이 즐겁게 일해요.", "새해에는 야근은 줄고 좋은 일은 늘기를 바랄게요.", "건강 잘 챙기시고 올해도 잘 부탁해요.", "올해는 계획하신 일 다 이루시길 바라요."],
    friend: ["올해는 하고 싶은 거 다 하는 해 되자.", "건강하고, 돈 많이 벌고, 자주 보자.", "새해에는 좋은 일만 잔뜩 생기길!", "올해도 지금처럼 오래오래 보자."],
    partner: ["올해도 지금처럼 같이 웃자.", "새해에도 아프지 말고 행복하자.", "올해는 더 많이 표현할게.", "올해도 같이 맛있는 거 많이 먹으러 다니자."],
  };

  // 양의 해 말장난(양껏). 다른 해에는 쓰지 않는다.
  const PUN = {
    formal: "{A}의 해인 만큼 복도 웃음도 {A}껏 받으시길 바랍니다.",
    haeyo: "{A}의 해니까 복도 웃음도 {A}껏 받아요!",
    casual: "{A}의 해니까 행복도 {A}껏 챙기자!",
  };

  const CLOSE = {
    formal: {
      newyear: { polite: ["새해 복 많이 받으십시오.", "늘 건강하시고 뜻하시는 일 모두 이루시길 바랍니다."], warm: ["새해 복 많이 받으세요.", "늘 건강하시고 새해 복 많이 받으세요."], fun: ["올해도 잘 부탁드립니다. 새해 복 많이 받으세요!", "새해 복 듬뿍 받으세요!"] },
      seol: { polite: ["즐거운 설 명절 보내시고 새해 복 많이 받으십시오.", "평안한 설 명절 보내십시오."], warm: ["가족과 함께 따뜻한 설 보내세요.", "넉넉하고 행복한 설 보내세요."], fun: ["떡국 맛있게 드시고 새해 복 많이 받으세요!", "넉넉하고 즐거운 설 보내세요!"] },
    },
    haeyo: {
      newyear: { polite: ["새해 복 많이 받으세요."], warm: ["올해도 잘 부탁해요. 새해 복 많이 받으세요."], fun: ["올해도 잘 부탁해요! 새해 복 많이 받아요!"] },
      seol: { polite: ["설 명절 잘 보내세요."], warm: ["가족들과 따뜻한 설 보내세요."], fun: ["연휴 푹 쉬고 새해 복 많이 받아요!"] },
    },
    casual: {
      newyear: { polite: ["새해 복 많이 받아."], warm: ["올해도 잘 부탁해. 새해 복 많이 받아."], fun: ["새해 복 왕창 받아라!"] },
      seol: { polite: ["설 잘 보내."], warm: ["가족들이랑 따뜻한 설 보내."], fun: ["떡국 많이 먹고 새해 복 왕창 받아!"] },
    },
  };

  const EMOJI = { formal: " 🙏", haeyo: " 😊", casual: " 🎉" };
  const ANIMAL_EMOJI = { 양: "🐑", 말: "🐴", 원숭이: "🐵" };

  // 시드 고정 난수 (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  function fill(s) { return s.replace(/\{Y\}/g, INFO.year).replace(/\{G\}/g, INFO.ganji).replace(/\{A\}/g, INFO.animal).replace(/\{L\}/g, INFO.label); }
  const clean = (s) => String(s == null ? "" : s).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);

  function compose(opt, seed) {
    const t = TARGETS[opt.target] ? opt.target : "parents";
    const T = TARGETS[t], reg = T.reg;
    const tone = TONES[opt.tone] ? opt.tone : "polite";
    const len = LENGTHS[opt.length] ? opt.length : "medium";
    const season = SEASONS[opt.season] ? opt.season : "newyear";
    const r = rng(seed || 1);
    const to = clean(opt.to) || T.to;
    const from = clean(opt.from);
    const parts = [pick(r, OPEN[reg][season][tone])];
    const wishes = WISH[t].slice();
    if (tone === "fun" && INFO.animal === "양") wishes.push(PUN[reg]);
    const takeWish = () => wishes.splice(Math.floor(r() * wishes.length) % wishes.length, 1)[0];
    if (len === "long") parts.push(pick(r, THANKS[t]));
    if (len !== "short") parts.push(takeWish());
    if (len === "long") parts.push(takeWish());
    parts.push(pick(r, CLOSE[reg][season][tone]));
    let text = parts.map(fill).join(" ");
    if (to) text = to + ", " + text;
    if (opt.emoji) text += EMOJI[reg] + (ANIMAL_EMOJI[INFO.animal] || "");
    if (from) text += "\n\n" + (reg === "formal" && T.sign ? `${from} ${T.sign}` : `- ${from}`);
    return text;
  }

  // 서로 다른 문구 n개 (같은 문구가 나오면 시드를 바꿔 다시)
  function many(opt, seed, n) {
    const out = [];
    for (let i = 0, s = seed; out.length < n && i < n * 8; i++, s += 7919) {
      const x = compose(opt, s);
      if (!out.includes(x)) out.push(x);
    }
    return out;
  }

  global.GREET = { YEAR, INFO, yearInfo, TARGETS, TONES, LENGTHS, SEASONS, compose, many };
})(typeof window !== "undefined" ? window : globalThis);
