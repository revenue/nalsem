// 2027 이직·부업운 "한 장 풀이" 생성기 (무료 맛보기 + 유료 미리보기 틀).
// LLM 없이 문장 은행으로 만든다: 비용 0, 같은 입력이면 같은 결과(재현성). 유료판 확장 문장은 LLM 프롬프트(prompts/)로 따로.
// 표현 원칙: "맞힌다"·"반드시" 같은 단정·과장 금지, 불안을 미끼로 쓰지 않는다. 모든 풀이는 행동 제안으로 끝낸다.

import {
  saju, seun, tenGod, pillarOf, sixtyIndex, solarTermsOf, JEOL,
} from './saju-manseryeok.js';

export const YEAR = 2027;
export const CONCERNS = {
  move: '이직',
  side: '부업',
  promote: '승진·인정',
  first: '첫 취업',
};

// 십신 → 다섯 갈래
const GROUP = {
  비견: 'peer', 겁재: 'peer', 식신: 'output', 상관: 'output',
  편재: 'wealth', 정재: 'wealth', 편관: 'power', 정관: 'power', 편인: 'resource', 정인: 'resource',
};

// 일간별 일하는 방식 (한 줄)
export const DAY_MASTER = [
  { label: '갑목', image: '곧게 뻗는 큰 나무', style: '방향을 먼저 정하고 앞장서서 판을 키우는 편' },
  { label: '을목', image: '어디든 감고 오르는 덩굴', style: '사람과 환경에 맞춰 길을 찾아내는 편' },
  { label: '병화', image: '한낮의 해', style: '드러내고 알리는 일에서 힘이 나는 편' },
  { label: '정화', image: '어둠을 밝히는 등불', style: '한 가지를 깊게 파고들어 완성도를 올리는 편' },
  { label: '무토', image: '넓고 단단한 산', style: '버티고 지키면서 신뢰를 쌓는 편' },
  { label: '기토', image: '씨앗을 키우는 논밭', style: '사람과 일을 돌보며 조용히 성과를 모으는 편' },
  { label: '경금', image: '단단한 원석', style: '결단이 빠르고 정리·개선에 강한 편' },
  { label: '신금', image: '다듬어진 보석', style: '기준이 높고 디테일로 차이를 만드는 편' },
  { label: '임수', image: '큰 강', style: '넓게 보고 흐름을 읽어 기회를 잡는 편' },
  { label: '계수', image: '스며드는 비', style: '관찰하고 계획한 뒤 조용히 움직이는 편' },
];

// 2027 정미년 천간(丁)의 십신별 큰 흐름. 일간마다 하나씩 대응한다.
export const SEUN_STEM = {
  상관: { title: '틀을 깨고 내 방식을 보여 주는 해', body: '정해진 틀보다 내 생각을 드러낼 때 평가가 갈리는 흐름으로 봅니다. 말보다 결과물로 보여 주면 장점이 됩니다.' },
  식신: { title: '손에 익은 기술을 상품으로 다듬는 해', body: '잘하는 일을 꾸준히 내놓을수록 쌓이는 흐름으로 봅니다. 새 분야보다 지금 하던 일에서 시작하기 좋습니다.' },
  겁재: { title: '사람이 모이고 경쟁도 붙는 해', body: '함께할 사람과 경쟁자가 같이 늘어나는 흐름으로 봅니다. 혼자 결정하기보다 조건을 글로 정리해 두면 편합니다.' },
  비견: { title: '내 이름으로 서는 연습을 하는 해', body: '남의 판보다 내 판을 만들고 싶은 마음이 커지는 흐름으로 봅니다. 작게 독립해 보는 실험이 잘 맞습니다.' },
  정인: { title: '배우고 자격을 쌓아 문이 열리는 해', body: '공부·자격·추천처럼 나를 증명하는 것들이 도움이 되는 흐름으로 봅니다. 서두르기보다 준비가 곧 기회가 됩니다.' },
  편인: { title: '남다른 전문성을 키우는 해', body: '남들이 잘 안 하는 분야에 관심이 가는 흐름으로 봅니다. 한 우물을 깊게 파서 나만의 무기를 만들기 좋습니다.' },
  정관: { title: '자리와 직함이 정리되는 해', body: '조직 안에서 역할·책임이 분명해지는 흐름으로 봅니다. 평판을 지키며 공식 경로로 움직이면 유리합니다.' },
  편관: { title: '압박 속에서 판이 바뀌는 해', body: '일이 몰리거나 환경이 바뀌며 결단을 요구받는 흐름으로 봅니다. 버틸지 옮길지 기준을 먼저 적어 두면 흔들림이 줄어듭니다.' },
  정재: { title: '꾸준한 수입 구조를 만드는 해', body: '안정적으로 들어오는 돈을 늘리는 데 마음이 가는 흐름으로 봅니다. 연봉·조건 협상이나 고정 부수입 설계에 좋습니다.' },
  편재: { title: '바깥에서 기회가 들어오는 해', body: '제안·소개·새 시장처럼 밖에서 오는 기회가 많아지는 흐름으로 봅니다. 크게 걸기보다 여러 개를 작게 시험해 보기 좋습니다.' },
};

// 2027 지지(未, 본기 己)의 십신: 생활·현실 쪽 보조 문장
const SEUN_BRANCH = {
  정재: '생활에서는 지출 관리와 저축이 눈에 들어오는 해입니다.',
  편재: '생활에서는 예상 밖 수입·지출이 함께 커질 수 있어 기록이 도움이 됩니다.',
  상관: '생활에서는 하고 싶은 말이 많아지는 해라, 중요한 자리에서는 한 번 더 고르고 말하면 좋습니다.',
  식신: '생활에서는 먹고 쉬는 리듬을 지키는 것이 일의 꾸준함으로 이어집니다.',
  겁재: '생활에서는 돈 거래·공동 지출을 분명히 해 두면 편합니다.',
  비견: '생활에서는 혼자만의 시간과 내 공간을 챙기고 싶어지는 해입니다.',
  정인: '생활에서는 도와주는 사람·좋은 선배를 만나기 쉬운 해입니다.',
  편인: '생활에서는 생각이 많아질 수 있어 메모와 산책이 도움이 됩니다.',
  정관: '생활에서는 약속과 규칙을 지키는 모습이 신뢰로 돌아옵니다.',
  편관: '생활에서는 체력 관리가 곧 일의 체력이니 잠을 먼저 챙기세요.',
};

// 고민별 × 갈래별 한 줄 제안
const CONCERN_LINE = {
  move: {
    peer: '이직은 같은 업계 사람의 소개가 가장 빠른 길입니다. 아는 사람에게 먼저 근황을 알려 보세요.',
    output: '이직은 포트폴리오가 말해 주는 해입니다. 이력서보다 최근 결과물 3개를 먼저 정리하세요.',
    wealth: '이직은 연봉·조건을 숫자로 비교할 때 결정이 쉬워집니다. 지금 회사와 비교표를 만들어 보세요.',
    power: '이직은 직함·책임이 커지는 자리를 고를 때 잘 맞습니다. 공식 채용 경로를 우선하세요.',
    resource: '이직은 자격·교육 이수 뒤에 움직이면 협상력이 생깁니다. 먼저 증명할 것 하나를 끝내세요.',
  },
  side: {
    peer: '부업은 동료와 같이 시작하면 빨라지지만, 수익 배분을 처음부터 글로 정해 두세요.',
    output: '부업은 지금 하는 일의 기술을 작은 상품으로 바꾸기 좋습니다. 첫 판매 1건을 목표로 하세요.',
    wealth: '부업은 고정 수입을 만드는 쪽이 잘 맞습니다. 한 달에 한 번 들어오는 구조를 먼저 설계하세요.',
    power: '부업은 회사 규정(겸업 금지 여부)부터 확인한 뒤 공식적인 형태로 시작하세요.',
    resource: '부업은 배운 것을 가르치거나 정리해 파는 형태가 잘 맞습니다. 강의·전자책을 떠올려 보세요.',
  },
  promote: {
    peer: '승진·인정은 동료와 성과를 나눌 때 오히려 빨라집니다. 팀 성과로 말하세요.',
    output: '승진·인정은 눈에 보이는 결과물에서 옵니다. 분기마다 성과를 한 장으로 정리하세요.',
    wealth: '승진·인정은 숫자로 증명할 때 유리합니다. 내가 만든 매출·절감액을 기록해 두세요.',
    power: '승진·인정의 흐름이 직접 들어오는 해로 봅니다. 맡은 책임을 끝까지 마무리하는 모습이 중요합니다.',
    resource: '승진·인정은 윗사람의 추천에서 옵니다. 멘토 한 명과 정기적으로 이야기하세요.',
  },
  first: {
    peer: '첫 취업은 같은 목표를 가진 사람들과 정보를 나눌 때 빨라집니다. 스터디나 커뮤니티를 활용하세요.',
    output: '첫 취업은 작은 결과물이라도 직접 만든 것이 있을 때 유리합니다. 프로젝트 하나를 끝까지 완성하세요.',
    wealth: '첫 취업은 조건이 분명한 곳부터 넓게 지원해 보는 것이 좋습니다. 지원 목록을 숫자로 관리하세요.',
    power: '첫 취업은 공채·공식 채용처럼 정해진 길에 힘을 싣기 좋은 해로 봅니다.',
    resource: '첫 취업은 자격증·교육 이수가 문을 열어 주는 해로 봅니다. 하나를 골라 끝내세요.',
  },
};

// 오행이 적을 때 보완 습관 (재미·참고용)
const ELEMENT_TIP = {
  목: '새 계획을 세우는 아침 10분',
  화: '내 일을 알리는 짧은 글 한 편',
  토: '일정과 돈을 한곳에 모아 보는 정리 시간',
  금: '하지 않을 일을 정하는 결단',
  수: '쉬면서 정보를 모으는 시간',
};

// 고민별로 달(월운 천간 십신 갈래)마다 움직이기 좋은 정도. 2 = 움직이기, 1 = 준비하기, 0 = 지키기
const MONTH_FIT = {
  move: { power: 2, wealth: 2, resource: 1, output: 1, peer: 0 },
  side: { output: 2, wealth: 2, peer: 1, resource: 1, power: 0 },
  promote: { power: 2, resource: 2, output: 1, wealth: 1, peer: 0 },
  first: { power: 2, resource: 2, wealth: 1, output: 1, peer: 0 },
};
const FIT_LABEL = ['지키기', '준비하기', '움직이기'];

// 한글 마지막 글자 받침 여부로 조사 고르기
const hasBatchim = (word) => {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0;
};
const josa = (word, withB, withoutB) => word + (hasBatchim(word) ? withB : withoutB);

/** 오행 한 줄. 넷이 똑같이 적으면 "넷이 적다"가 아니라 "하나가 많다"로 말하고 습관은 하나만 고르게 한다 */
function elementTip(counts) {
  const min = Math.min(...counts.map(([, n]) => n));
  const weak = counts.filter(([, n]) => n === min).map(([e]) => e);
  const tips = weak.map((e) => ELEMENT_TIP[e]).join(', ');
  if (weak.length >= 4) {
    const strong = counts.find(([, n]) => n > min)[0];
    return `오행 중 ${strong} 기운이 많은 편이고 나머지 네 기운은 비슷해서, ${YEAR}년에는 ${tips} 중 끌리는 것 하나만 습관으로 더해도 좋습니다.`;
  }
  return `오행 중 ${weak.join('·')} 기운이 적은 편이라, ${YEAR}년에는 ${josa(tips, '을', '를')} 습관으로 더하면 균형에 도움이 됩니다.`;
}

/** 한국 날짜로 본 오늘 {year, month, day} (기기 시간대와 상관없음) */
export function todayKst(now = new Date()) {
  const d = new Date(now.getTime() + 9 * 3_600_000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}
const ymd = (d) => d.year * 10000 + d.month * 100 + d.day;

/** 2027년 12달(입춘~이듬해 소한)의 월주와 일간 기준 십신 */
export function months2027(dayStem) {
  const terms = solarTermsOf(YEAR);
  const nextSohan = solarTermsOf(YEAR + 1).find((t) => t.name === '소한');
  const yearStem = pillarOf(YEAR - 4).stem; // 정
  const firstStem = ((yearStem % 5) * 2 + 2) % 10; // 정임년 임인월
  return JEOL.map(([name], order) => {
    const start = order === 11 ? nextSohan : terms.find((t) => t.name === name);
    const p = pillarOf(sixtyIndex((firstStem + order) % 10, (2 + order) % 12));
    const god = tenGod(dayStem, p.stem);
    return { order, jeol: name, start: { year: start.year, month: start.month, day: start.day }, pillar: p, tenGod: god, group: GROUP[god] };
  });
}

/**
 * 한 장 풀이.
 * @param {object} birth 양력 {year, month, day, hour?, minute?}
 * @param {object} [opts] {concern: 'move'|'side'|'promote'|'first', gender?: 'male'|'female', today?: {year, month, day}}
 *   today(한국 날짜)를 넣으면 이미 끝난 달에 past를 붙이고, 권하는 첫 달을 아직 끝나지 않은 달에서 고른다
 */
export function careerReading(birth, opts = {}) {
  const concern = CONCERNS[opts.concern] ? opts.concern : 'move';
  const s = saju(birth, { gender: opts.gender });
  const dayStem = s.pillars.day.stem;
  const y = seun(dayStem, YEAR);
  const dm = DAY_MASTER[dayStem];
  const theme = SEUN_STEM[y.stemTenGod];
  const group = GROUP[y.stemTenGod];

  const raw = months2027(dayStem);
  const ends = [...raw.slice(1).map((m) => m.start), solarTermsOf(YEAR + 1).find((t) => t.name === '입춘')];
  const months = raw.map((m, i) => {
    const fit = MONTH_FIT[concern][m.group];
    return { ...m, fit, fitLabel: FIT_LABEL[fit], past: Boolean(opts.today) && ymd(opts.today) >= ymd(ends[i]) };
  });
  const best = months.filter((m) => m.fit === 2);
  const left = best.filter((m) => !m.past);

  return {
    concern,
    concernLabel: CONCERNS[concern],
    saju: s,
    dayMaster: dm,
    seun: y,
    headline: `${dm.label}에게 2027 정미년은 "${theme.title}"`,
    free: [
      `${dm.label}(${dm.image})${hasBatchim(dm.label) ? '은' : '는'} ${dm.style}입니다.`,
      theme.body,
      CONCERN_LINE[concern][group],
    ],
    lifeLine: SEUN_BRANCH[y.branchTenGod],
    tip: elementTip(Object.entries(s.elements)),
    // 무료판은 "움직이기 좋은 달" 개수와 첫 달만 보여 주고, 12달 풀이는 유료판
    teaser: {
      bestCount: best.length,
      bestLeft: left.length, // 아직 끝나지 않은 달만
      firstBest: left[0] ? `${left[0].start.month}월 ${left[0].start.day}일(${left[0].jeol}) 무렵부터` : null,
      firstBestOrder: left[0] ? left[0].order : null,
    },
    months,
    basis: '계산 기준: 양력 입력, 한국 표준시 변경 이력 반영, 지방시 동경 127도(약 −32분), 23시부터 다음 날 자시. 재미·참고용 풀이이며 결정은 본인 판단으로 하세요.',
    warnings: s.warnings,
  };
}

/** 공유 카드 문구 (생년월일은 넣지 않는다: 개인정보) */
export function shareCard(reading) {
  return {
    title: '2027 이직·부업운 한 장',
    line1: `${reading.dayMaster.label} · ${reading.concernLabel}`,
    line2: SEUN_STEM[reading.seun.stemTenGod].title,
    line3: reading.teaser.bestCount ? `움직이기 좋은 달 ${reading.teaser.bestCount}개` : '2027년은 준비가 곧 기회',
  };
}
