import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(readFileSync("docs/assets/waste.js", "utf8"), ctx);
const { BW } = ctx, J = (f) => JSON.parse(readFileSync(`docs/assets/waste/${f}.json`, "utf8")), IX = J("index"), D = JSON.parse(readFileSync("src/calculators/waste-data.json", "utf8"));
test("지역 자료: 목록과 파일이 맞고 값이 정상 범위", () => {
  assert.equal(IX.regions.length, D.regions); assert.equal(new Set(IX.regions.map((r) => r[0])).size, D.regions);
  let t = 0;
  for (const [id, sido, sgg, date, n] of IX.regions) { const it = J(id); assert.equal(it.length, n, sgg); t += n; assert.match(date, /^20\d\d-\d\d-\d\d$/); for (const [name, spec, fee] of it) { assert.ok(name && Number.isInteger(fee) && fee >= 0 && fee <= 300000, `${sgg} ${name} ${fee}`); assert.doesNotMatch(name + spec, /[<>—–]/); } }
  assert.equal(t, D.items);
});
const find = (sgg, sido) => J(IX.regions.find((r) => r[2] === sgg && (!sido || r[1] === sido))[0]);
test("공고 값 대조: 관악구 침대 매트리스, 사상구 일반형 매트리스(원자료와 같음)", () => {
  assert.equal(find("관악구").find((x) => x[1] === "침대 매트리스(1인용)")[2], 5000);
  assert.equal(find("사상구").find((x) => x[0] === "매트리스" && x[1] === "일반형 킹 이상")[2], 14000);
});
test("찾기: 같은 말(소파·쇼파, TV·텔레비전)과 순서", () => {
  const it = [["쇼파", "3인용", 8000], ["소파", "1인용", 4000], ["텔레비전", "", 5000], ["침대", "매트리스 1인용", 6000], ["매트리스커버", "", 1000]];
  assert.equal(BW.search(it, "소파").length, 2); assert.equal(BW.search(it, "쇼파").length, 2); assert.equal(BW.search(it, "TV")[0].name, "텔레비전");
  assert.equal(BW.search(it, "매트리스").length, 2); assert.equal(BW.search(it, " ").length, 0); assert.equal(BW.search(it, "없는것").length, 0);
});
test("침대·소파는 거의 모든 지역에서 찾아진다", () => {
  const miss = (w) => IX.regions.filter((r) => !BW.search(J(r[0]), w).length).map((r) => r[2]);
  for (const w of ["침대", "소파", "의자", "책상"]) assert.ok(miss(w).length <= 8, `${w}: ${miss(w)}`);
});
test("합계와 가전 안내", () => {
  assert.equal(BW.total([{ fee: 5000, qty: 2 }, { fee: 0, qty: 3 }]), 10000);
  assert.ok(BW.isAppliance("냉장고(300L 이상)")); assert.ok(!BW.isAppliance("책상"));
});
