/* 날셈 규격·수량 화면: #cp(캠핑 전력) #wp2(도배·페인트) #tv(TV 크기). 입력값은 보내지 않는다. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), N = window.N, SZ = window.SZ, out = $("result");
  if (!SZ || !out) return;
  // 칸 읽기: 못 읽거나 한도를 벗어난 칸은 다른 숫자로 바꾸지 않고 errs 에 모아 되묻는다. blank: 비웠을 때 값(없으면 되묻는다)
  let errs = [];
  const start = () => { errs = []; document.querySelectorAll?.(".field.is-error").forEach((x) => x.classList.remove("is-error")); };
  const n = (id, label, kind, { min = 0, max = Infinity, blank, how }) => {
    const el = typeof id === "string" ? $(id) : id, x = SZ.read(el.value, kind);
    if (x === null && blank !== undefined) return blank;
    if (x !== null && x >= min && x <= max) return x;
    el.closest(".field")?.classList.add("is-error");
    errs.push(`<li><b>${N.esc(label)}${x === null ? "" : ` '${N.esc(String(el.value).trim())}'`}</b>: ${x === null ? "비어 있어요. " : ""}${how}</li>`);
    return NaN;
  };
  const ask = () => { out.innerHTML = `<div class="tx-warn"><h3>아래 칸을 확인해 주세요</h3><ul>${errs.join("")}</ul></div>`; out.hidden = false; };
  const r1 = (x) => (Math.round(x * 10) / 10).toLocaleString("ko-KR"), r0 = (x) => Math.round(x).toLocaleString("ko-KR"), up = (x) => Math.ceil(x - 1e-6).toLocaleString("ko-KR");
  const bad = (m) => { out.innerHTML = `<p class="tx-warn">${m}</p>`; out.hidden = false; };
  const stat = (k, v, u = "") => `<div class="stat"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div></div>`;
  const hero = (k, v) => `<div class="result-hero"><div class="k">${k}</div><div class="v accent">${v}</div></div>`;
  const bind = (form, fn) => { form.addEventListener("submit", (e) => { e.preventDefault(); fn(true); out.scrollIntoView({ behavior: "smooth", block: "start" }); }); form.addEventListener("input", () => fn(false)); form.addEventListener("change", () => fn(false)); fn(false); };
  const show = (html, user) => { out.innerHTML = html; if (user) N.bump(out); else out.hidden = false; };

  const cp = $("cp");
  if (cp) {
    const box = $("cp-rows"), tpl = $("cp-tpl");
    const add = (k) => { if (box.children.length >= 8) return; const el = tpl.content.firstElementChild.cloneNode(true); box.appendChild(el); const s = el.querySelector("[data-k=kind]"); s.value = k; fill(el); };
    const fill = (el) => { const o = el.querySelector("[data-k=kind]").selectedOptions[0]; if (!o) return; const d = { w: o.dataset.w, h: o.dataset.h, duty: o.dataset.duty, ac: o.dataset.ac === "1" }; el.querySelector("[data-k=w]").value = d.w; el.querySelector("[data-k=hours]").value = d.h; el.querySelector("[data-k=duty]").value = d.duty; el.querySelector("[data-k=ac]").value = d.ac ? "1" : "0"; el.querySelector("[data-k=qty]").value = 1; };
    ["mat", "light", "phone"].forEach(add);
    $("cp-add").addEventListener("click", () => { add("etc"); draw(false); });
    box.addEventListener("click", (e) => { const b = e.target.closest("[data-remove]"); if (b) { b.closest(".tx-dep").remove(); draw(false); } });
    box.addEventListener("change", (e) => { if (e.target.dataset.k === "kind") { fill(e.target.closest(".tx-dep")); draw(false); } });
    $("cp-unit").addEventListener("change", () => { $("cp-volt-box").hidden = $("cp-unit").value === "Wh"; });
    const draw = (user) => {
      start();
      const unit = $("cp-unit").value, cap = n("cp-cap", "파워뱅크 표시 용량", unit, { min: 0.001, how: `512처럼 숫자 하나로 넣어 주세요. 지금 고른 단위는 ${unit}예요.` });
      const volt = unit === "Wh" ? 1 : n("cp-volt", "전압", "v", { min: 0.1, how: "3.7처럼 0보다 큰 숫자로 넣어 주세요." });
      const out1 = n("cp-out", "정격 출력", "w", { blank: 0, how: "500처럼 숫자 하나로 넣어 주세요." });
      const reserve = n("cp-res", "남길 비율", "pct", { max: 90, how: "0~90 사이 숫자로 넣어 주세요." }), cold = n("cp-cold", "추위로 감소", "pct", { max: 80, blank: 0, how: "0~80 사이 숫자로 넣어 주세요." });
      const all = [...box.children].map((el) => { const g = (k) => el.querySelector(`[data-k=${k}]`), name = g("kind").selectedOptions[0].textContent; return { name, w: n(g("w"), `${name} 소비전력`, "w", { how: "60처럼 숫자 하나로 넣어 주세요." }), hours: n(g("hours"), `${name} 시간`, "h", { how: "8이나 1시간 30분처럼 넣어 주세요." }), qty: n(g("qty"), `${name} 개수`, "n", { how: "1처럼 정수로 넣어 주세요." }), duty: n(g("duty"), `${name} 켜져 있는 비율`, "pct", { max: 100, how: "0~100 사이 숫자로 넣어 주세요." }), ac: g("ac").value === "1" }; });
      if (errs.length) return ask();
      const on = (x) => x.w > 0 && x.hours > 0 && x.qty > 0 && x.duty > 0, off = all.filter((x) => !on(x)), wh = SZ.toWh(cap, unit, volt);
      const p = SZ.power({ wh, items: all.filter(on), reserve, cold });
      if (!p.rows.length) return bad("쓸 기기의 소비전력과 시간을 넣어 주세요");
      show(hero(`용량 ${r0(wh)}Wh · 실제로 쓸 수 있는 ${r0(p.usable)}Wh`, p.ok ? `충분합니다<small> (${r1(p.nights)}배)</small>` : `${up(-p.left)}<small>Wh 모자랍니다</small>`)
        + `<div class="stats cols-3">${stat("필요한 전기", r0(p.draw), "Wh")}${stat("필요한 파워뱅크", up(p.need), "Wh 이상")}${stat("한꺼번에 켤 때", r0(p.peak), "W")}</div>`
        + (out1 && p.peak > out1 ? `<div class="tx-warn"><h3>정격 출력을 넘습니다</h3><p>기기를 모두 켜면 ${r0(p.peak)}W인데 파워뱅크 출력은 ${r0(out1)}W입니다. 같이 켜지 마세요.</p></div>` : "")
        + `<div class="tbl-wrap"><table class="tbl dt-tbl"><thead><tr><th>기기</th><th>쓰는 전기</th><th>이것만 켜면</th></tr></thead><tbody>${p.rows.map((r) => `<tr><td>${N.esc(r.name)}${r.qty > 1 ? ` ${r.qty}개` : ""}<small class="lp-sub">${r0(r.w)}W, ${r1(r.hours)}시간${r.duty < 100 ? `, ${r0(r.duty)}% 켜짐` : ""}</small></td><td>${r0(r.use)}Wh</td><td><b>${r1(r.alone)}시간</b></td></tr>`).join("")}</tbody></table></div>`
        + `${off.length ? `<p class="note">0을 넣은 기기는 뺐습니다: ${off.map((x) => N.esc(x.name)).join(", ")}</p>` : ""}<p class="help">콘센트(AC)는 85%, USB·DC는 90%만 기기에 전달된다고 보고, 배터리를 다 쓰지 않도록 남기는 비율과 추위에 줄어드는 비율을 뺐습니다. 파워뱅크 자체가 쓰는 대기전력은 넣지 않았습니다.</p>`, user);
    };
    bind(cp, draw);
  }

  const wp = $("wp2");
  if (wp) {
    const draw = (user) => {
      start();
      const mode = $("w2-mode").value, len = (id, label, max) => n(id, label, "m", { min: 0.1, max, how: `3.6이나 360cm처럼 넣어 주세요. 숫자만 넣으면 미터로 읽고 ${max}m까지 계산해요.` });
      wp.querySelectorAll("[data-m]").forEach((x) => { x.hidden = x.dataset.m !== mode; });
      const a = len("w2-a", "가로", 30), b = len("w2-b", "세로", 30), height = len("w2-h", "높이", 6);
      const cnt = { blank: 0, how: "1처럼 정수로 넣어 주세요. 없으면 0이에요." }, doors = n("w2-door", "문", "n", cnt), windows = n("w2-win", "창문", "n", cnt);
      const tooMany = "문과 창문이 칠하거나 바를 벽보다 넓습니다. 방 크기와 문·창문 수를 확인해 주세요";
      if (mode === "wall") {
        const rep = n("w2-rep", "무늬 간격", "cm", { max: 200, blank: 0, how: "53처럼 센티미터로 넣어 주세요. 무늬가 없으면 0이에요." });
        if (rep > 0 && rep < 1) errs.push(`<li><b>무늬 간격 '${N.esc($("w2-rep").value.trim())}'</b>: 센티미터로 읽으면 1cm보다 짧아요. 미터라면 0.53m처럼 단위를 붙여 주세요.</li>`);
        if (errs.length) return ask();
        const w = SZ.wallpaper({ a, b, height, doors, windows, repeat: rep / 100, roll: $("w2-roll").value, walls: +$("w2-walls").value });
        if (w.error) return bad(w.error);
        if (!w.strips) return bad(tooMany);
        return show(hero("필요한 벽지", `${w.rolls}<small>롤</small>`) + `<div class="stats cols-3">${stat("벽지 장수", w.strips, "장")}${stat("한 롤에서", w.perRoll, "장")}${stat("남는 장수", w.spare, "장")}</div><p class="note">벽 둘레 ${r1(w.per)}m를 ${r1(SZ.ROLLS[$("w2-roll").value].w * 100)}cm 폭으로 나누고, 한 장을 ${r1(w.cut * 100)}cm로 잘랐습니다. ${w.spare === 0 ? "<b>남는 장이 없으니 처음 하는 도배라면 1롤을 더 준비하세요.</b>" : ""}</p>`, user);
      }
      const coats = n("w2-coat", "칠 횟수", "n", { min: 1, max: 10, how: "2처럼 1~10 사이 정수로 넣어 주세요." }), cover = n("w2-cover", "1L로 칠하는 넓이", "m2", { min: 1, max: 100, how: "통에 적힌 넓이를 8처럼 숫자 하나로 넣어 주세요." }), loss = n("w2-loss", "여유", "pct", { max: 100, how: "0~100 사이 숫자로 넣어 주세요." });
      if (errs.length) return ask();
      const area = SZ.roomArea({ a, b, height, doors, windows, ceiling: $("w2-ceil").checked }), p = SZ.paint({ area, coats, cover, loss });
      if (!(area > 0)) return bad(tooMany);
      show(hero("필요한 페인트", `${r1(p.liters)}<small>L</small>`) + `<div class="stats cols-3">${stat("칠할 넓이", r1(area), "㎡")}${stat("사는 양", p.cans.sum, "L")}${stat("남는 양", r1(p.cans.sum - p.liters), "L")}</div><p class="note">통 조합: <b>${p.cans.list.map(([l, k]) => `${l}L ${k}통`).join(" + ")}</b>. 제품마다 파는 용량이 다르니 가까운 크기로 고르세요.</p>`, user);
    };
    bind(wp, draw);
  }

  const tv = $("tvf");
  if (tv) {
    const draw = (user) => {
      start();
      const dist = n("tv-dist", "소파에서 TV까지", "cm", { min: 80, max: 800, how: "250이나 2.5m처럼 넣어 주세요. 숫자만 넣으면 센티미터로 읽고 80~800cm를 계산해요." });
      const maxW = n("tv-w", "TV 놓을 폭", "cm", { max: 2000, blank: 0, how: "150이나 1.5m처럼 넣어 주세요. 숫자만 넣으면 센티미터로 읽어요." });
      if (maxW > 0 && maxW < 10) errs.push(`<li><b>TV 놓을 폭 '${N.esc($("tv-w").value.trim())}'</b>: 센티미터로 읽으면 10cm보다 짧아요. 미터라면 1.5m처럼 단위를 붙여 주세요.</li>`);
      if (errs.length) return ask();
      const t = SZ.tv({ dist, maxW }), rec = t.rec.length ? t.rec.map((s) => `${s}인치`).join("·") : "맞는 크기 없음";
      show(hero(`거리 ${r0(dist)}cm에 맞는 크기`, rec) + `<div class="stats cols-3">${stat("편하게(30도)", r0(t.lo), "인치")}${stat("영화처럼(40도)", r0(t.hi), "인치")}${stat("놓을 폭", maxW ? r0(maxW) : "제한 없음", maxW ? "cm" : "")}</div>`
        + (!t.inBand && t.rec.length ? `<p class="note">이 거리와 폭에 딱 맞는 크기가 없어 가장 가까운 크기를 골랐습니다.</p>` : "")
        + `<div class="tbl-wrap"><table class="tbl dt-tbl"><thead><tr><th>크기</th><th>화면 폭×높이</th><th>보기 좋은 거리</th></tr></thead><tbody>${t.rows.map((r) => `<tr class="${t.rec.includes(r.s) ? "hl" : ""}"><td>${r.s}인치${r.fits ? "" : "<small class='lp-sub'>폭 초과</small>"}</td><td>${r0(r.w)}×${r0(r.h)}cm</td><td>${r0(r.nearD)}~${r0(r.far)}cm</td></tr>`).join("")}</tbody></table></div><p class="help">화면만 잰 크기입니다. 테두리와 받침대 폭은 제품마다 다르니 상세 규격을 확인하세요.</p>`, user);
      N.setQS({ d: dist, w: maxW || null });
    };
    if (/^\d{2,4}(\.\d+)?$/.test(N.qs("d") || "")) $("tv-dist").value = N.qs("d");
    if (/^\d{2,4}(\.\d+)?$/.test(N.qs("w") || "")) $("tv-w").value = N.qs("w");
    bind(tv, draw);
  }
})();
