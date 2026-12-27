/* 공통 UI: 다크 모드 토글, 검색 팔레트, 공유 버튼 */
(function () {
  "use strict";
  const root = document.documentElement;
  const tBtn = document.getElementById("toggle-theme");
  const syncIcon = () => { const i = document.getElementById("theme-icon"); if (i) i.setAttribute("icon", root.dataset.theme === "dark" ? "solar:sun-linear" : "solar:moon-linear"); };
  syncIcon();
  tBtn && tBtn.addEventListener("click", () => {
    if (root.dataset.theme === "dark") delete root.dataset.theme; else root.dataset.theme = "dark";
    try { localStorage.setItem("theme", root.dataset.theme || "light"); } catch (e) {}
    N.track("theme_toggle", { theme: root.dataset.theme || "light" });
    syncIcon();
  });

  // 스크롤 진입 애니메이션 (IntersectionObserver, 형제 순서로 80ms 스태거)
  const rv = [...document.querySelectorAll(".rv")];
  if (rv.length && "IntersectionObserver" in window) {
    rv.forEach((el) => { const sibs = [...el.parentElement.children].filter((x) => x.classList.contains("rv")); el.style.setProperty("--i", Math.min(sibs.indexOf(el), 8)); });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add("in"));

  const dlg = document.getElementById("search"), input = document.getElementById("search-input"), list = document.getElementById("search-list");
  const open = () => { if (!dlg.open) { dlg.showModal(); input.value = ""; render(""); input.focus(); N.track("search_open"); } };
  document.getElementById("open-search").addEventListener("click", open);
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); open(); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  // 홈 히어로의 찾기 단추
  const find = document.getElementById("hero-find");
  // role=button 인 링크: 코드가 꺼져 있으면 묶음 목록으로 가고, 켜져 있으면 창을 연다. 스페이스 키도 누르기로 받는다.
  const asButton = (el, fn) => { if (!el) return; el.addEventListener("click", (e) => { e.preventDefault(); fn(); }); el.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); fn(); } }); };
  asButton(find, open);

  // 전체 메뉴: 상단 메뉴·홈 구역과 같은 순서(src/menu.mjs)로 모든 계산기를 보여 준다
  const menu = document.getElementById("menu"), body = document.getElementById("menu-body");
  asButton(document.getElementById("open-menu"), () => {
    if (menu.open) return;
    const cats = [], here = location.pathname, wide = matchMedia("(min-width: 768px)").matches;
    for (const c of window.NALSEM_INDEX || []) { let g = cats.find((x) => x.id === c.g); if (!g) cats.push(g = { id: c.g, name: c.cat, list: [] }); g.list.push(c); }
    body.innerHTML = cats.map((g) => {
      const ul = `<ul>${g.list.map((c) => `<li><a href="/${c.slug}/"${here === `/${c.slug}/` ? ' aria-current="page"' : ""}>${c.title}</a></li>`).join("")}</ul>`;
      return wide ? `<section><h2><a href="/#${g.id}">${g.name}</a></h2>${ul}</section>` : `<details${g.list.some((c) => here === `/${c.slug}/`) ? " open" : ""}><summary>${g.name}<small>${g.list.length}개</small></summary>${ul}</details>`;
    }).join("");
    menu.showModal(); menu.scrollTop = 0; N.track("menu_open");
  });
  document.getElementById("close-menu").addEventListener("click", () => menu.close());
  menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a")) menu.close(); });

  let idx = 0, items = [];
  function render(q) {
    // 띄어쓰기를 달리 써도 찾게 빈칸을 빼고 견준다. 제목에 있는 것이 먼저, 검색어·묶음 이름이 다음.
    const flat = (t) => t.toLowerCase().replace(/[\s·]/g, ""); q = flat(q);
    const all = window.NALSEM_INDEX || [], hit = (c) => flat(c.title).includes(q) ? 2 : c.keys.some((k) => flat(k).includes(q)) || flat(c.cat).includes(q) ? 1 : 0;
    items = (q ? [...all.filter((c) => hit(c) === 2), ...all.filter((c) => hit(c) === 1)] : all).slice(0, 12);
    idx = 0;
    list.innerHTML = items.length ? items.map((c, i) => `<a href="/${c.slug}/" ${i === 0 ? 'aria-selected="true"' : ""}>${c.title}<small>${c.cat}</small></a>`).join("") : `<p class="search-empty">일치하는 계산기가 없습니다</p>`;
  }
  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    const as = list.querySelectorAll("a");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!as.length) return; as[idx].removeAttribute("aria-selected"); idx = (idx + (e.key === "ArrowDown" ? 1 : as.length - 1)) % as.length; as[idx].setAttribute("aria-selected", "true"); as[idx].scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter") { e.preventDefault(); if (as[idx]) location.href = as[idx].href; }
    if (e.key === "Escape") N.track("search_close", { results: items.length });
  });

  // 공유 버튼 (data-share)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-share]"); if (!b) return;
    N.track("share_click", { calculator: location.pathname.replace(/^\/|\/$/g, "") || "home" });
    const r = await N.share(document.title, b.dataset.share || document.title, "shareFamily" in b.dataset ? N.familyUrl() : undefined);
    if ((r === "copied" || r === "failed") && !b.dataset.busy) {
      const t = b.innerHTML; b.dataset.busy = "1";
      b.textContent = r === "copied" ? "링크 복사됨" : "복사하지 못했어요";
      setTimeout(() => { b.innerHTML = t; delete b.dataset.busy; }, 1600);
    }
  });

  // 날셈이 만든 토스 앱 카드 클릭 (src/apps.mjs): 앱 id와 페이지만 보낸다
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-app-link]"); if (!a) return;
    N.track("app_click", { item_id: a.dataset.appId, from: location.pathname.replace(/^\/|\/$/g, "") || "home" });
  }, true);

  // 내부 링크 이동: 어느 영역에서 어느 계산기로 갔는지 (검색 결과 포함)
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="/"]'); if (!a) return;
    const to = a.getAttribute("href").split(/[?#]/)[0].replace(/^\/|\/$/g, "") || a.getAttribute("href").replace(/^\/#/, "group_").replace(/^\/$/, "home");
    const area = a.closest("#search-list") ? "search" : a.closest("#menu") ? "menu" : a.closest(".hero") ? "hero" : a.closest(".lks") ? "home_linked" : a.closest(".rows") ? "home_list" : a.closest(".tiles,.duo") ? "home_tile" : a.closest(".related") ? "related" : a.closest(".hdr") ? "header" : a.closest(".ftr") ? "footer" : a.closest(".crumb") ? "breadcrumb" : "body";
    const p = { content_type: "calculator", item_id: to, area, from: location.pathname.replace(/^\/|\/$/g, "") || "home" };
    if (area === "search") { const q = (document.getElementById("search-input").value || "").trim().slice(0, 30); if (q) p.search_term = q; }
    N.track("select_content", p);
  }, true);
})();
