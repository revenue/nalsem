// 계산기 정의에서 되풀이되는 작은 조각 (설명 카드·목록·단위 입력칸)
export const card = (h2, body, src = "") => `<div class="card bz"><h2>${h2}</h2>${body}${src ? `<p class="src">출처: ${src}</p>` : ""}</div>`;
export const P = (s) => `<p>${s}</p>`;
export const UL = (items) => `<ul class="tx-ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
export const a = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
export const unit = (id, u, value = "", extra = "") => `<div class="ymd" style="grid-template-columns:1fr"><div class="unit" data-unit="${u}"><input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${value}" ${extra}></div></div>`;
export const numField = (id, label, u, value = "", help = "") => `<div class="field"><label for="${id}">${label}</label>${unit(id, u, value)}${help ? `<p class="help">${help}</p>` : ""}<p class="err" role="alert"></p></div>`;
export const dateField = (id, label, value = "", help = "") => `<div class="field"><label for="${id}">${label}</label><input class="dt" id="${id}" type="date" value="${value}">${help ? `<p class="help">${help}</p>` : ""}<p class="err" role="alert"></p></div>`;
export const selField = (id, label, opts, value = "", help = "") => `<div class="field"><label for="${id}">${label}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(value) ? " selected" : ""}>${t}</option>`).join("")}</select>${help ? `<p class="help">${help}</p>` : ""}<p class="err" role="alert"></p></div>`;
export const table = (head, rows) => `<div class="tbl-wrap"><table class="tbl dt-tbl"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
