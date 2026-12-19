// 날셈이 만든 토스 미니앱(앱인토스) 안내 카드. 관련 있는 계산기 페이지에만 한두 개씩 넣는다.
// 목적: 웹 검색으로 온 방문자를 우리 미니앱으로 보내 '토스 밖 방문(외부 링크)' 자연 유입을 만든다
//       (본부 저장소 ventures/toss-miniapp/organic-500-plan.md, 2026-11-30 "유입 방안 정리해서 바로 진행해 줘").
// 링크: 앱인토스 콘솔이 준 공유 링크(minion.toss.im). 날마다 새 링크가 나오지만 옛 링크도 같은 앱을 연다(11-30 확인).
// 지킬 것: 우리 앱이라는 것이 보이게(제목 "날셈이 만든 토스 앱"), 과장 없는 해요체, 의료·진단 표현 없음, 페이지당 2개까지.
// 클릭은 site.js 가 app_click(앱 id·페이지)만 보낸다. 입력값은 보내지 않는다.
// layout.mjs 가 이 파일을 불러오므로 순환을 피해 esc 를 따로 둔다.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const TOSS_APPS = {
  "lunar-jesa": { name: "음력 제사 계산기", url: "https://minion.toss.im/zNszOHDe", desc: "음력 기일을 고르면 올해·내년 양력 날짜와 요일, 10년 치를 한 번에 보여 줘요. 가족 기일을 저장해 두고 다가오는 순서로 볼 수 있어요." },
  "sebaetdon": { name: "설날 세뱃돈 계산기", url: "https://minion.toss.im/t5T2yhX6", desc: "조카 나이대별 세뱃돈과 부모님 용돈, 설 지출 합계를 토스 앱에서 계산해요." },
  "greeting-card": { name: "날마다 인사 카드", url: "https://minion.toss.im/9ajEYMR7", desc: "오늘 날짜에 맞는 인사 카드가 매일 새로 나와요. 명절·기념일 카드를 사진으로 저장해 메신저로 보내면 돼요." },
  "parents-calendar": { name: "부모님 검진 달력", url: "https://minion.toss.im/pfM9lwd", desc: "부모님 출생연도와 성별을 넣으면 2027년에 대상일 가능성이 높은 국가건강검진·예방접종을 달력 한 장으로 정리해요." },
  "kid-height": { name: "우리 아이 키", url: "https://minion.toss.im/bQyWdbxx", desc: "아이 키·몸무게를 기록하면 질병관리청 성장도표 기준 또래 백분위를 참고로 보여 줘요." },
  "baby-diary": { name: "육아 일기", url: "https://minion.toss.im/H7ZgWeta", desc: "아이 개월 수에 맞춘 질문 하나에 답하면 육아일기가 하루씩 쌓여요." },
  "business-luck": { name: "오늘의 사업운", url: "https://minion.toss.im/jhTVMu99", desc: "생년월일을 한 번 넣으면 매일 아침 사장님용 오늘의 운세와 행운의 시간을 보여 줘요. 재미로 보는 참고용이에요." },
};

// 페이지 slug → 앱 id (앞의 것이 먼저). 관련이 분명한 페이지만.
export const APP_SLOTS = {
  "solar-to-lunar": ["lunar-jesa"],
  "lunar-to-solar": ["lunar-jesa"],
  "lunar-yearly": ["lunar-jesa"],
  "holidays": ["sebaetdon", "greeting-card"],
  "sebaetdon": ["sebaetdon", "greeting-card"],
  "seollal-2027": ["sebaetdon", "greeting-card"],
  "new-year-greeting": ["greeting-card", "sebaetdon"],
  "anniversary": ["greeting-card"],
  "baby-100": ["baby-diary", "kid-height"],
  "student-age": ["kid-height"],
  "school-break": ["kid-height"],
  "age-table": ["parents-calendar"],
  "birthyear-age": ["parents-calendar"],
  "simple-vat": ["business-luck"],
  "alba-pay": ["business-luck"],
};

for (const [slug, ids] of Object.entries(APP_SLOTS)) {
  if (ids.length > 2) throw new Error(`${slug}: 앱 카드는 2개까지`);
  for (const id of ids) if (!TOSS_APPS[id]) throw new Error(`${slug}: 없는 앱 ${id}`);
}

export function appCard(slug) {
  const ids = APP_SLOTS[slug] || [];
  if (!ids.length) return "";
  const item = (id) => {
    const a = TOSS_APPS[id];
    return `<div class="app-item"><h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p>`
      + `<div class="app-go"><a class="btn btn-primary btn-sm" href="${esc(a.url)}" target="_blank" rel="noopener" data-app-link data-app-id="${id}">토스에서 열기</a><small class="app-note">토스 앱에서 열려요</small></div></div>`;
  };
  return `<div class="card bz app-card" id="toss-apps"><h2>날셈이 만든 토스 앱</h2><div class="app-list">${ids.map(item).join("")}</div></div>`;
}
