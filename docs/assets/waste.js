/* 날셈 대형폐기물 값 조회 엔진 (전역 BW). 자료: 공공데이터포털 전국대형폐기물수거수수료정보표준데이터 */
(function (global) {
  "use strict";
  const SYN = [["소파", "쇼파"], ["텔레비전", "tv", "티브이", "티비", "텔레비젼"], ["싱크대", "씽크대", "개수대"], ["카펫", "카페트", "양탄자"], ["장롱", "옷장", "장농"], ["레인지", "렌지"], ["캐비닛", "캐비넷"], ["매트리스", "매트레스"], ["책장", "책꽂이"], ["에어컨", "에어콘", "냉방기"], ["세탁기", "드럼세탁"], ["컴퓨터", "pc", "본체"], ["이불", "요", "침구"], ["서랍장", "서랍"], ["자전거", "킥보드"]];
  const norm = (s) => String(s || "").toLowerCase().replace(/[\s()·,./-]/g, "");
  function terms(q) { const n = norm(q); if (!n) return []; const g = SYN.find((x) => x.some((y) => n === y)); return g ? g.filter((y) => y.length > 1 || y === n) : [n]; }
  /** items: [[품목, 규격, 금액]] → 찾은 순서: 품목이 같은 것, 품목에 든 것, 규격에 든 것 */
  function search(items, q, limit = 40) {
    const ts = terms(q); if (!ts.length) return [];
    const out = [];
    items.forEach((it, i) => {
      const n = norm(it[0]), s = norm(it[1]);
      let r = 9;
      ts.forEach((t) => { if (n === t) r = Math.min(r, 0); else if (n.startsWith(t)) r = Math.min(r, 1); else if (n.includes(t)) r = Math.min(r, 2); else if (s.includes(t)) r = Math.min(r, 3); });
      if (r < 9) out.push({ i, r, name: it[0], spec: it[1], fee: it[2] });
    });
    return out.sort((a, b) => a.r - b.r || a.name.localeCompare(b.name, "ko") || a.fee - b.fee).slice(0, limit);
  }
  function total(list) { return list.reduce((s, x) => s + x.fee * x.qty, 0); }
  const APPLIANCE = /(냉장고|세탁기|에어컨|텔레비전|텔레비젼|\btv\b|건조기|식기세척기|전자레인지|전자렌지|공기청정기|정수기|청소기|컴퓨터|모니터|선풍기|제습기|가습기|오디오)/i;
  const isAppliance = (name) => APPLIANCE.test(name);
  global.BW = { search, total, terms, isAppliance };
})(typeof window !== "undefined" ? window : globalThis);
