// 대형폐기물 수수료 자료 만들기: node tools/build-waste.mjs <raw.json> <받은 날>
// 원자료: 공공데이터포털 전국대형폐기물수거수수료정보표준데이터 (https://www.data.go.kr/data/15114146/standard.do) JSON 내려받기의 records 배열
// 결과: docs/assets/waste/<제공기관코드>.json = [[품목, 규격, 금액]], docs/assets/waste/index.json, src/calculators/waste-data.json(설명 카드용 통계)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const [, , SRC, DATE] = process.argv;
const rows = JSON.parse(readFileSync(SRC, "utf8"));
const clean = (s) => String(s ?? "").replace(/[<>]/g, "").replace(/[—–]/g, "-").replace(/\s+/g, " ").trim();
const SIDO = { "전남광주통합특별시": "전남·광주", "전라남도": "전남·광주", "서울특별시": "서울", "부산광역시": "부산", "대구광역시": "대구", "인천광역시": "인천", "대전광역시": "대전", "울산광역시": "울산", "세종특별자치시": "세종", "경기도": "경기", "강원특별자치도": "강원", "충청북도": "충북", "충청남도": "충남", "전북특별자치도": "전북", "경상북도": "경북", "경상남도": "경남", "제주특별자치도": "제주" };
const by = new Map();
let dropped = 0;
for (const r of rows) {
  const fee = Number(String(r.FEE).replace(/,/g, "")), name = clean(r.LAR_WAS_NM), sido = SIDO[clean(r.CTPV_NM)];
  if (!name || !Number.isFinite(fee) || fee < 0 || !sido) { dropped++; continue; }
  const k = `${sido}|${clean(r.SGG_NM)}`;
  if (!by.has(k)) by.set(k, { id: String(r.INSTT_CODE).replace(/\W/g, ""), sido, sgg: clean(r.SGG_NM) || clean(r.CTPV_NM), date: "", m: new Map() });
  const o = by.get(k); const d = clean(r.CRTR_YMD); if (d > o.date) o.date = d;
  let spec = clean(r.LAR_WAS_SPCFCT); if (spec === name) spec = "";
  const free = clean(r.PAID_FREE_YN) === "무료";
  o.m.set(`${name}|${spec}|${free ? 0 : fee}`, [name, spec, free ? 0 : fee]);
}
mkdirSync("docs/assets/waste", { recursive: true });
const regions = [...by.values()].sort((a, b) => a.sido.localeCompare(b.sido, "ko") || a.sgg.localeCompare(b.sgg, "ko"));
const ids = new Set(); for (const r of regions) { while (ids.has(r.id)) r.id += "x"; ids.add(r.id); }
let total = 0;
for (const r of regions) { r.items = [...r.m.values()].sort((a, b) => a[0].localeCompare(b[0], "ko") || a[2] - b[2]); r.n = r.items.length; total += r.n; writeFileSync(`docs/assets/waste/${r.id}.json`, JSON.stringify(r.items)); }
writeFileSync("docs/assets/waste/index.json", JSON.stringify({ date: DATE, regions: regions.map(({ id, sido, sgg, date, n }) => [id, sido, sgg, date, n]) }));
// 통계: '침대/매트리스' 가운데 1인용 매트리스로 읽히는 값(라텍스·모션·커버·틀·세트 등 제외), 지역마다 가장 싼 값
const mat = regions.map((r) => { const c = r.items.filter(([n, s, f]) => { const t = `${n} ${s}`; return /매트리스/.test(t) && /(1인|싱글)/.test(t) && !/(라텍스|모션|전동|커버|틀|세트|프레임|토퍼|돌|흙|유아|아기|2층|이층|포함|접이|물)/.test(t) && !/2인|퀸|더블/.test(t) && f > 0; }).map((x) => x[2]); return c.length ? { sgg: `${r.sido} ${r.sgg}`, fee: Math.min(...c) } : null; }).filter(Boolean).sort((a, b) => a.fee - b.fee);
const med = mat[Math.floor((mat.length - 1) / 2)].fee;
writeFileSync("src/calculators/waste-data.json", JSON.stringify({ date: DATE, regions: regions.length, items: total, old: regions.filter((r) => r.date < "2025-01-01").length, mattress: { n: mat.length, min: mat[0], max: mat.at(-1), median: med, low: mat.filter((x) => x.fee === mat[0].fee).length, high: mat.filter((x) => x.fee === mat.at(-1).fee).length } }, null, 1) + "\n");
console.log({ regions: regions.length, total, dropped, mattress: [mat[0], med, mat.at(-1), mat.length] });
