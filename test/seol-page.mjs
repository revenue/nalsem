// 설 계산기 화면 모듈을 가짜 DOM에 띄워, 방문자가 넣은 글자 그대로의 결과 글을 얻는다. (sebaetdon·charye·seolgift 시험이 같이 쓴다)
import "../docs/assets/simple-vat.js"; // 금액 해석 함수. 가짜 window 를 만들기 전에 전역에 올린다
let seq = 0;
/** ui: sebaetdon|charye|seolgift, formId, set: { 칸 id: 값 }. 결과 글(태그 뺌)과 bump 횟수 */
export async function openPage(ui, formId) {
  const els = {}, stat = { bumps: 0 };
  const make = (id) => { const on = {}; return { id, value: "", checked: false, dataset: {}, hidden: false, innerHTML: "", on,
    addEventListener: (t, f) => { on[t] = f; }, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, scrollIntoView() {} }; };
  const $ = (id) => (els[id] ??= make(id));
  globalThis.document = { getElementById: $, addEventListener() {} };
  globalThis.window = { N: { familyButton: () => "", bump() { stat.bumps++; }, track() {} } };
  if (ui === "charye") $(formId).querySelectorAll = () => ["veg", "fruit", "meat", "fish", "forest", "processed"].map((group) => ({ checked: true, dataset: { group } }));
  await import(`../docs/assets/${ui}-ui.js?page=${++seq}`);
  return (set) => {
    for (const e of Object.values(els)) e.value = "";
    for (const [id, v] of Object.entries(set)) $(id).value = v;
    const before = stat.bumps;
    $(formId).on.submit({ preventDefault() {} });
    return { text: $("result").innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), counted: stat.bumps > before };
  };
}
