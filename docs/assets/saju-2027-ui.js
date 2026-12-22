/* 날셈 2027 이직·부업운 한 장 화면 (ES 모듈). 생년월일·시각은 주소·localStorage·통계에 넣지 않고 어디로도 보내지 않는다.
   통계(GA4)에는 고민 종류만 보낸다: saju_reading_complete, saju_card_save, saju_paid_interest, saju_paid_preview, saju_price_vote(고민·ok/lower). */
const v = new URL(import.meta.url).search;
const R = await import("./saju-reading.js" + v);
const $ = (id) => document.getElementById(id), form = $("sj"), out = $("result");
const track = (name, params) => { try { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); } catch (e) {} };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

if (form && out) {
  let concern = "move", lastConcern = null;
  // 미리보기 안 가격 반응(결제 없음): 한 번만 답을 받고 고민 종류와 답만 보낸다
  const votes = [...document.querySelectorAll("[data-vote]")];
  votes.forEach((b) => b.addEventListener("click", () => {
    votes.forEach((x) => { x.disabled = true; x.setAttribute("aria-pressed", String(x === b)); });
    const msg = $("sj-vote-msg"); if (msg) msg.hidden = false;
    track("saju_price_vote", { concern: lastConcern || concern, vote: b.dataset.vote });
  }));
  const segs = [...form.querySelectorAll("[data-c]")];
  segs.forEach((b) => b.addEventListener("click", () => { concern = b.dataset.c; segs.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
  const notime = $("sj-notime"), time = $("sj-time");
  notime.addEventListener("change", () => { time.disabled = notime.checked; });
  let lunar = false;
  const cals = [...form.querySelectorAll("[data-cal]")];
  cals.forEach((b) => b.addEventListener("click", () => {
    lunar = b.dataset.cal === "lunar";
    cals.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $("sj-solar").hidden = lunar; $("sj-lunar").hidden = !lunar; $("sj-date-err").hidden = true;
  }));
  // 음력 → 양력: 날셈 공용 엔진(calc.js, korean-lunar-calendar 한국천문연구원 기준). 없거나 없는 날이면 null
  function lunarToSolar() {
    const n = (id) => parseInt($(id).value, 10);
    const y = n("sj-ly"), m = n("sj-lm"), d = n("sj-ld"), leap = $("sj-leap").checked;
    if (!(y >= 1940 && y <= 2010 && m >= 1 && m <= 12 && d >= 1 && d <= 30)) return { err: "1940~2010년 사이 음력 생년월일을 넣어 주세요." };
    const N = window.N;
    const t = N && N.toSolar ? N.toSolar(y, m, d, leap) : null;
    if (!t) return { err: leap ? `${y}년 ${m}월에는 윤달이 없거나 없는 날짜예요.` : "없는 음력 날짜예요. 작은달은 29일까지예요." };
    return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), label: `음력 ${y}년 ${leap ? "윤" : ""}${m}월 ${d}일 = 양력 ${t.getUTCFullYear()}년 ${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일` };
  }

  // 버튼과 안내가 멀어 작은 화면에서는 안내가 화면 밖(또는 머리글 뒤)에 뜨므로, 안 보일 때만 보이는 곳까지 스크롤한다
  function dateErr(msg) { const e = $("sj-date-err"); e.textContent = msg; e.hidden = false; e.scrollIntoView({ behavior: "smooth", block: "nearest" }); }

  function wrap(ctx, text, x, y, max, lh) {
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > max && line) { ctx.fillText(line, x, y); line = word; y += lh; } else line = next;
    }
    ctx.fillText(line, x, y);
    return y;
  }
  function drawCard(cv, c) {
    const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    const font = (w, s) => `${w} ${s}px Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.fillStyle = "#faf7f2"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#b4532a"; ctx.fillRect(0, 0, W, 14);
    ctx.textAlign = "center";
    ctx.fillStyle = "#6b645d"; ctx.font = font(600, 30); ctx.fillText(c.title, W / 2, 120);
    ctx.fillStyle = "#1d1b19"; ctx.font = font(700, 40); ctx.fillText(c.line1, W / 2, 230);
    ctx.font = font(800, 58);
    const end = wrap(ctx, `“${c.line2}”`, W / 2, 380, W - 120, 78);
    ctx.fillStyle = "#b4532a"; ctx.font = font(700, 36); ctx.fillText(c.line3, W / 2, end + 120);
    ctx.fillStyle = "#6b645d"; ctx.font = font(400, 24); ctx.fillText("nalsem.suik.me · 재미·참고용 풀이", W / 2, H - 70);
  }

  function render(r, convLabel) {
    const P = r.saju.pillars;
    const cell = (k, p) => `<div><small>${k}</small><b>${p ? esc(p.name) : "?"}</b><small>${p ? esc(p.hanja) : "시 모름"}</small></div>`;
    const firstOpen = r.months.findIndex((m) => m.fit === 2);
    const months = r.months.map((m, i) => `<div class="sj-m${i === firstOpen ? " open" : ""}"><b>${m.start.month}월 ${m.start.day}일~</b><span class="note">${esc(m.pillar.name)}월</span><div class="v">${i === firstOpen ? esc(m.fitLabel) : "●●●●"}</div></div>`).join("");
    const teaser = r.teaser.bestCount
      ? `올해 <b>${esc(r.concernLabel)}</b>에 움직이기 좋은 달은 <b>${r.teaser.bestCount}개</b>예요. 첫 달은 <b>${esc(r.teaser.firstBest)}</b>.`
      : `올해 <b>${esc(r.concernLabel)}</b>는 준비하는 달이 많은 해예요.`;
    out.innerHTML = `${convLabel ? `<p class="note">${esc(convLabel)}</p>` : ""}<div class="sj-pillars">${cell("시", P.hour)}${cell("일", P.day)}${cell("월", P.month)}${cell("연", P.year)}</div>
      ${r.warnings.map((w) => `<p class="sj-warn">${esc(w)}</p>`).join("")}
      <p class="sj-head">${esc(r.headline)}</p>
      ${r.free.map((t) => `<p>${esc(t)}</p>`).join("")}
      <p class="note">${esc(r.lifeLine)}</p><p class="note">${esc(r.tip)}</p>
      <h2>2027 열두 달, 언제 움직일까</h2>
      <div class="sj-months">${months}</div>
      <div class="sj-pay"><div>${teaser}</div><p class="note">한 장 풀이(2,900원 예정): 열두 달마다 움직이기·준비하기·지키기와 달별 할 일, 지금 회사와 옮길 곳을 비교하는 질문 5개.</p>
        <button class="btn btn-primary btn-sm" type="button" id="sj-preview">한 장 미리보기 (예시)</button>
        <button class="btn btn-ghost btn-sm" type="button" id="sj-want">나오면 보고 싶어요</button><p class="note" id="sj-want-msg" hidden>고마워요. 준비되면 이 페이지에 먼저 열게요.</p></div>
      <h2>공유 카드</h2>
      <div class="sj-share"><canvas id="sj-card" width="720" height="900" aria-label="공유용 결과 카드"></canvas>
        <button class="btn btn-ghost btn-sm" type="button" id="sj-save">이미지로 저장</button><p class="note">카드에는 생년월일이 들어가지 않아요.</p></div>
      <p class="note">${esc(r.basis)}</p>`;
    out.hidden = false;
    drawCard($("sj-card"), R.shareCard(r));
    $("sj-save").addEventListener("click", () => {
      const a = document.createElement("a"); a.download = "2027-이직부업운.png"; a.href = $("sj-card").toDataURL("image/png"); a.click();
      track("saju_card_save", { concern: r.concern });
    });
    lastConcern = r.concern;
    $("sj-preview").addEventListener("click", () => {
      const sec = $("sj-paid");
      if (!sec) return;
      sec.hidden = false; sec.scrollIntoView({ behavior: "smooth", block: "start" });
      track("saju_paid_preview", { concern: r.concern });
    });
    $("sj-want").addEventListener("click", (e) => { e.currentTarget.disabled = true; $("sj-want-msg").hidden = false; track("saju_paid_interest", { concern: r.concern }); });
    track("saju_reading_complete", { concern: r.concern, has_time: P.hour ? 1 : 0, lunar_input: convLabel ? 1 : 0 });
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let year, month, day, conv = null;
    if (lunar) {
      conv = lunarToSolar();
      if (conv.err) { dateErr(conv.err); return; }
      ({ year, month, day } = conv);
    } else {
      [year, month, day] = String($("sj-date").value).split("-").map(Number);
      if (!(year >= 1940 && year <= 2010 && month && day)) { dateErr("1940~2010년 사이 생년월일을 넣어 주세요."); return; }
    }
    $("sj-date-err").hidden = true;
    const birth = { year, month, day };
    if (!notime.checked && time.value) { const [h, m] = time.value.split(":").map(Number); birth.hour = h; birth.minute = m; }
    render(R.careerReading(birth, { concern }), conv && conv.label);
  });
}
