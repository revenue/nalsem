/* 날셈 새해 인사말 화면. 문구 조합은 greeting.js(GREET). 받는 사람 호칭·보내는 사람 이름은 이 화면에만 있고
   주소·저장소·통계에 넣지 않는다. 주소에는 대상·말투·길이·시기만 남긴다. 통계: 복사 버튼은 "greeting_copy"(대상·말투만). */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, G = window.GREET;
  const form = $("gr"), out = $("result");
  if (!form || !G) return;
  const state = { target: "parents", tone: "polite", length: "medium", season: "newyear" };
  const today = new Date();
  // 1월 8일 ~ 2월 말은 설날을 먼저 고른다 (신정 인사 시기가 지남)
  if ((today.getMonth() === 0 && today.getDate() >= 8) || today.getMonth() === 1) state.season = "seol";
  ["target", "tone", "length", "season"].forEach((k) => { const v = N && N.qs(k); if (v) state[k] = v; });
  let seed = 1;

  function syncButtons() {
    form.querySelectorAll("[data-k]").forEach((b) => b.setAttribute("aria-pressed", String(state[b.dataset.k] === b.dataset.v)));
    const T = G.TARGETS[state.target];
    $("gr-to").placeholder = T && T.to ? T.to : "예: 김민지 님";
  }

  function render(bump) {
    const opt = Object.assign({}, state, { to: $("gr-to").value, from: $("gr-from").value, emoji: $("gr-emoji").checked });
    const list = G.many(opt, seed, 3);
    out.innerHTML = list.map((t, i) => `<div class="gr-card"><p class="gr-text" id="gr-t${i}"></p><button class="btn btn-ghost btn-sm gr-copy" type="button" data-i="${i}"><iconify-icon icon="solar:copy-linear"></iconify-icon> 복사</button></div>`).join("")
      + `<div class="actions"><button class="btn btn-primary" type="button" id="gr-more">다른 문구 보기</button></div>`;
    list.forEach((t, i) => { $("gr-t" + i).textContent = t; });
    out.hidden = false;
    if (bump && N) N.bump(out);
    if (N) N.setQS({ target: state.target === "parents" ? null : state.target, tone: state.tone === "polite" ? null : state.tone, length: state.length === "medium" ? null : state.length, season: state.season });
  }

  function copy(text, btn) {
    const done = () => { btn.innerHTML = '<iconify-icon icon="solar:check-circle-linear"></iconify-icon> 복사됨'; setTimeout(() => { btn.innerHTML = '<iconify-icon icon="solar:copy-linear"></iconify-icon> 복사'; }, 1600); };
    const fallback = () => { const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    if (N) N.track("greeting_copy", { target: state.target, tone: state.tone });
  }

  form.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    state[b.dataset.k] = b.dataset.v;
    seed = 1;
    syncButtons();
    render(true);
  });
  ["gr-to", "gr-from"].forEach((id) => $(id).addEventListener("input", () => render(false)));
  $("gr-emoji").addEventListener("change", () => render(false));
  form.addEventListener("submit", (e) => { e.preventDefault(); render(true); });
  out.addEventListener("click", (e) => {
    const c = e.target.closest(".gr-copy");
    if (c) { copy($("gr-t" + c.dataset.i).textContent, c); return; }
    if (e.target.closest("#gr-more")) { seed += 101; render(true); }
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-aff-link]");
    if (a && N) N.track("affiliate_click", { calculator: "new-year-greeting", item_id: a.dataset.affId, network: a.dataset.affNet });
  });
  syncButtons();
  render(false);
})();
