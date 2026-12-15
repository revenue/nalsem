// 나이스 학사일정 받기: NEIS_KEY=... node tools/fetch-schools.mjs [교육청코드 ...]
// 초등학교만, 학교마다 12~3월 일정 한 번(초당 3회 이하). 결과: docs/assets/school/<교육청>.json, meta.json. 키는 환경변수로만 쓰고 저장하지 않는다.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { parseEvents } from "./school-events.mjs";
const KEY = process.env.NEIS_KEY;
if (!KEY) { console.error("NEIS_KEY 환경변수가 필요합니다"); process.exit(1); }
const API = "https://open.neis.go.kr/hub/", OUT = "docs/assets/school/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function call(path, q) {
  const u = `${API}${path}?${new URLSearchParams({ KEY, Type: "json", ...q })}`;
  for (let i = 0; i < 3; i++) {
    try {
      const j = await (await fetch(u, { signal: AbortSignal.timeout(20000) })).json();
      if (j[path]) return { rows: j[path][1].row, total: j[path][0].head[0].list_total_count };
      const code = j.RESULT?.CODE;
      if (code === "INFO-200") return { rows: [], total: 0 };
      if (code === "ERROR-337") { console.error("일별 트래픽 제한에 닿아 멈춥니다"); process.exit(2); }
      throw new Error(code || "응답 이상");
    } catch (e) { if (i === 2) throw e; await sleep(2000 * (i + 1)); }
  }
}
const OFFICES = { B10: "서울", C10: "부산", D10: "대구", E10: "인천", F10: "광주", G10: "대전", H10: "울산", I10: "세종", J10: "경기", K10: "강원", M10: "충북", N10: "충남", P10: "전북", Q10: "전남", R10: "경북", S10: "경남", T10: "제주" };
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(OFFICES);
mkdirSync(OUT, { recursive: true });
const meta = existsSync(OUT + "meta.json") ? JSON.parse(readFileSync(OUT + "meta.json", "utf8")) : { offices: [] };
for (const c of want) {
  const list = [];
  for (let p = 1; ; p++) { const r = await call("schoolInfo", { ATPT_OFCDC_SC_CODE: c, SCHUL_KND_SC_NM: "초등학교", pIndex: p, pSize: 1000 }); list.push(...r.rows); if (list.length >= r.total) break; await sleep(350); }
  const out = [];
  for (const s of list) {
    const r = await call("SchoolSchedule", { ATPT_OFCDC_SC_CODE: c, SD_SCHUL_CODE: s.SD_SCHUL_CODE, AA_FROM_YMD: "20261123", AA_TO_YMD: "20270305", pIndex: 1, pSize: 300 });
    const d = parseEvents(r.rows);
    if (d.w1) out.push({ n: s.SCHUL_NM, g: ((s.ORG_RDNMA || "").split(" ")[1] || "").replace(/^(?!.*[시군구]$).*/, ""), ...d });
    await sleep(350);
  }
  out.sort((x, y) => x.n.localeCompare(y.n, "ko"));
  writeFileSync(`${OUT}${c}.json`, JSON.stringify(out));
  meta.offices = [...meta.offices.filter((o) => o.c !== c), { c, n: OFFICES[c], count: out.length, of: list.length }];
  meta.date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  writeFileSync(OUT + "meta.json", JSON.stringify(meta));
  console.log(c, OFFICES[c], `${out.length}/${list.length}`);
}
