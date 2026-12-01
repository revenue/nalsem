/* 날셈 대형폐기물 값 조회 화면. 지역 자료는 고른 지역 것만 불러온다. 고른 짐은 이 화면에만 있고 주소에는 지역만 남긴다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, BW = window.BW;
  const form = $("bw"), out = $("result");
  if (!form || !BW) return;
  const sido = $("bw-sido"), sgg = $("bw-sgg"), q = $("bw-q"), hits = $("bw-hits"), msg = $("bw-msg");
  let index = null, items = [], region = null, cart = [], found = [];
  const won = (n) => (n === 0 ? "무료" : `${n.toLocaleString("ko-KR")}원`);
  const say = (t) => { msg.textContent = t; };

  function fillSgg() {
    sgg.innerHTML = `<option value="">시·군·구 고르기</option>` + (index ? index.regions.filter((r) => r[1] === sido.value).map((r) => `<option value="${r[0]}">${N.esc(r[2])}</option>`).join("") : "");
  }
  async function load() {
    const id = sgg.value;
    region = null; items = []; cart = []; q.value = ""; hits.innerHTML = ""; draw();
    $("bw-search").hidden = true;
    if (!id) return;
    say("불러오는 중입니다");
    try {
      const r = await fetch(`/assets/waste/${id}.json`); if (!r.ok) throw 0;
      const data = await r.json(); if (sgg.value !== id) return;
      items = data; region = index.regions.find((x) => x[0] === id);
      const old = region[3] < "2025-12-01";
      say(`${region[1]} ${region[2]} 품목 ${items.length}개 · 자료 기준일 ${region[3]}${old ? " (1년이 넘은 자료라 금액이 바뀌었을 수 있습니다)" : ""}`);
      $("bw-search").hidden = false; N.setQS({ r: id });
    } catch (e) { say("자료를 불러오지 못했습니다. 잠시 뒤 다시 골라 주세요"); }
  }
  function find() {
    found = BW.search(items, q.value);
    hits.innerHTML = !q.value.trim() ? "" : found.length ? found.map((x) => `<button type="button" class="bw-hit" data-i="${x.i}"><span><b>${N.esc(x.name)}</b>${x.spec ? `<small>${N.esc(x.spec)}</small>` : ""}</span><em>${won(x.fee)}</em></button>`).join("") : `<p class="help">이 지역 자료에 없습니다. 다른 말로 찾아보거나, 표에 없는 품목은 비슷한 품목 값을 적용하는 곳이 많으니 구청에 확인하세요.</p>`;
  }
  function draw() {
    if (!cart.length || !region) { out.hidden = true; return; }
    const sum = BW.total(cart), n = cart.reduce((s, x) => s + x.qty, 0), ap = cart.filter((x) => BW.isAppliance(x.name));
    out.innerHTML = `<div class="result-hero"><div class="k">${N.esc(region[1])} ${N.esc(region[2])} · ${n}개</div><div class="v accent">${sum.toLocaleString("ko-KR")}<small>원</small></div></div>`
      + `<div class="bw-cart">${cart.map((x, k) => `<div class="bw-row"><span><b>${N.esc(x.name)}</b>${x.spec ? `<small>${N.esc(x.spec)}</small>` : ""}</span><span class="bw-qty"><button type="button" data-d="-1" data-k="${k}" aria-label="${N.esc(x.name)} 하나 빼기">-</button><b>${x.qty}</b><button type="button" data-d="1" data-k="${k}" aria-label="${N.esc(x.name)} 하나 더하기">+</button></span><em>${won(x.fee * x.qty)}</em></div>`).join("")}</div>`
      + (ap.length ? `<div class="tx-warn"><h3>가전은 무료로 버릴 수 있는지 먼저 보세요</h3><p>${[...new Set(ap.map((x) => N.esc(x.name)))].join(", ")}: 폐가전 무상방문수거 대상일 수 있습니다. 무상수거가 되면 스티커 값 ${won(BW.total(ap))}을 아낍니다. <a href="https://15990903.or.kr" target="_blank" rel="noopener">무상방문수거 신청</a> (전화 1599-0903)</p></div>` : "")
      + `<p class="help">스티커 값만 더한 금액입니다. 집 밖으로 옮겨 주는 비용은 들어 있지 않습니다. 신고 전에 구청 홈페이지에서 금액을 다시 확인하세요.</p>`;
    N.bump(out);
  }
  hits.addEventListener("click", (e) => {
    const b = e.target.closest(".bw-hit"); if (!b) return;
    const it = items[+b.dataset.i], c = cart.find((x) => x.i === +b.dataset.i);
    if (c) c.qty = Math.min(99, c.qty + 1); else cart.push({ i: +b.dataset.i, name: it[0], spec: it[1], fee: it[2], qty: 1 });
    draw();
  });
  out.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const c = cart[+b.dataset.k]; c.qty = Math.min(99, c.qty + +b.dataset.d); if (c.qty < 1) cart.splice(+b.dataset.k, 1); draw(); });
  form.addEventListener("submit", (e) => e.preventDefault());
  q.addEventListener("input", find);
  $("bw-chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; q.value = b.textContent; find(); });
  sido.addEventListener("change", () => { fillSgg(); load(); });
  sgg.addEventListener("change", load);
  (async () => {
    try {
      const r = await fetch("/assets/waste/index.json"); if (!r.ok) throw 0;
      index = await r.json();
      sido.innerHTML = `<option value="">시·도 고르기</option>` + [...new Set(index.regions.map((r) => r[1]))].map((s) => `<option>${s}</option>`).join("");
      const id = N.qs("r"), hit = id && index.regions.find((x) => x[0] === id);
      if (hit) { sido.value = hit[1]; fillSgg(); sgg.value = id; load(); }
    } catch (e) { say("지역 목록을 불러오지 못했습니다. 새로고침해 주세요"); }
  })();
})();
