"use strict";
const BASE = "https://yxdogydhntxmjdnedrew.supabase.co/functions/v1/baddilha/api";
const API = BASE + "/dash";
// Run every call in Frankfurt: Salla only accepts this app's tokens from there (app access policy).
const REGION = "?forceFunctionRegion=eu-central-1";
// Only one way in: inside the Salla merchant panel (embedded page, ?token=... from Salla).
const q = new URLSearchParams(location.search);
let auth = null;
let embedded = null;

// Tells our server when this page itself breaks. Refusals the server already knows about and lost
// connections are not faults. No order, customer or store details are added.
let reports = 0;
function report(at, e) {
  if (!e || e.api || reports >= 5 || /Failed to fetch|NetworkError|Load failed/i.test(e.message || "")) return;
  reports++;
  const x = { at, name: String(e.name || "Error").slice(0, 60), message: String(e.message || e).slice(0, 500), stack: String(e.stack || "").slice(0, 5000) };
  fetch(API + "/error" + REGION, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(x) }).catch(() => {});
}
addEventListener("error", (e) => { if (e.error) report("page", e.error); });
addEventListener("unhandledrejection", (e) => report("promise", e.reason));

function loadSdk() {
  // The SDK's browser build reads process.env.NODE_ENV (left over from its bundler); without this
  // shim its message handler throws and init() never resolves. "production" also turns on its
  // check that messages really come from Salla's dashboard.
  window.process = window.process || { env: { NODE_ENV: "production" } };
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/@salla.sa/embedded-sdk@0.2.7/dist/umd/index.js";
    s.integrity = "sha384-vC+7QSu8G7BKrTkRz/qmsDFFRjUT9hLAooZSc2FGaeToAWibCx+lPG4gjcfRRpwn";
    s.crossOrigin = "anonymous";
    s.onload = ok; s.onerror = () => fail(new Error("sdk_not_loaded"));
    document.head.append(s);
  });
}

async function bootEmbedded() {
  await loadSdk();
  embedded = window.Salla.embedded;
  await embedded.init();
  await openSession();
  document.body.classList.add("in-salla");
}
async function openSession() {
  const token = embedded.auth.getToken();
  const r = await fetch(BASE + "/embed/session" + REGION, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.session) throw new Error((d.error || "unauthorized") + " " + r.status);
  auth = { session: d.session };
}
const $ = (id) => document.getElementById(id);
const REASON = { size:"المقاس", color:"اللون", defect:"عيب أو تلف", not_as_described:"لا يطابق الوصف", wrong_item:"منتج خاطئ", changed_mind:"غيّر رأيه" };
const RES = { exchange:"استبدال", credit:"رصيد", refund:"استرجاع مبلغ" };
const STATUS = { pending:"قيد الانتظار", approved:"مقبول", rejected:"مرفوض", completed:"مكتمل", cancelled:"ألغاه العميل" };
const RISK = { low:"منخفضة", medium:"متوسطة", high:"عالية" };
const PLAN = { free:"بدون اشتراك فعّال", basic:"الأساسية", pro:"الاحترافية" };

function showPlan(p) {
  const box = $("plan");
  if (!p) { box.hidden = true; return; }
  box.hidden = false; box.innerHTML = "";
  const unlimited = p.limit === null;
  const stop = p.stop || p.limit, full = !unlimited && p.used >= stop;
  box.className = full ? "plan full" : "plan";
  const t = document.createElement("span"); t.append("باقتك: "); const b = document.createElement("b"); b.textContent = PLAN[p.tier] || p.tier; t.append(b); box.append(t);
  const u = document.createElement("span");
  u.textContent = unlimited ? `الطلبات هذا الشهر: ${p.used} (بلا حد)` : `الطلبات هذا الشهر: ${p.used} من ${p.limit}`;
  box.append(u);
  if (!unlimited) { const m = document.createElement("span"); m.className = "meter"; const i = document.createElement("i"); i.style.width = Math.min(100, Math.round(p.used / p.limit * 100)) + "%"; m.append(i); box.append(m); }
  const h = document.createElement("span"); h.className = "hint";
  if (!full && !unlimited && p.used >= p.limit * 0.8) h.textContent = (p.used >= p.limit ? "بلغت حد باقتك، ولا يزال متجرك يستقبل الطلبات. " : "اقتربت من حد باقتك. ") + `يتوقف استقبال الطلبات الجديدة عند ${stop} طلبًا حتى بداية الشهر القادم.`;
  else if (full) h.textContent = "توقف استقبال الطلبات الجديدة حتى بداية الشهر القادم، ويُطلب من العملاء التواصل معك مباشرة. يمكنك ترقية باقتك من صفحة التطبيق في سلة.";
  else if (p.tier === "free") h.textContent = "انتهت فترة التجربة أو الاشتراك، فيستقبل متجرك 20 طلبًا فقط في الشهر. اشترك من صفحة التطبيق في سلة: الأساسية (39 ريال): 200 طلب وتقرير أسباب الإرجاع. الاحترافية (99 ريال): بدون حد، وكشف العملاء كثيري الإرجاع، ورصيد المتجر.";
  else if (p.tier === "basic") h.textContent = "الاحترافية (99 ريال): بدون حد، وكشف العملاء كثيري الإرجاع، ورصيد المتجر.";
  if (h.textContent) box.append(h);
}
// Ask for a review once the merchant has handled 5 requests; "later" hides it for 30 days (per browser).
function showRate(done) {
  const box = $("rate");
  let until = 0;
  try { until = Number(localStorage.getItem("bd_rate_later") || 0); } catch (_e) { until = 0; }
  box.hidden = done < 5 || Date.now() < until;
}
function hideRate(days) {
  $("rate").hidden = true;
  try { localStorage.setItem("bd_rate_later", String(Date.now() + days * 86400000)); } catch (_e) { /* storage blocked */ }
}
document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "rateLater") hideRate(30);
  if (e.target && e.target.closest && e.target.closest("#rate a")) hideRate(180);
});
function lockedCard(el, text) { el.innerHTML = ""; const d = document.createElement("div"); d.className = "locked"; d.textContent = text; el.append(d); }

async function post(path, body, again) {
  const r = await fetch(API + path + REGION, { method:"POST", headers:{ "content-type":"application/json" }, body: JSON.stringify({ ...auth, ...body }) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !again) { // the 2-hour session ended: open a new one and repeat the request once
    try { await openSession(); } catch (_e) { throw Object.assign(new Error("unauthorized"), { api: true }); }
    return post(path, body, true);
  }
  if (!r.ok) { const e = new Error(d.error || "server_error"); e.api = true; e.detail = d.detail || ""; throw e; }
  return d;
}

function bars(el, obj, labels) {
  el.innerHTML = "";
  const entries = Array.isArray(obj) ? obj : Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  if (!entries.length) { el.textContent = "لا توجد بيانات بعد."; return; }
  for (const [k, v] of entries) {
    const row = document.createElement("div"); row.className = "bar";
    const name = document.createElement("span"); name.textContent = labels ? (labels[k] || k) : k;
    const b = document.createElement("i"); b.style.width = `${(v / max) * 60}%`;
    const n = document.createElement("span"); n.textContent = v;
    row.append(name, b, n); el.append(row);
  }
}

let caps = {}, feats = {}, shown = [], oldest = null, storeName = "";
const chosen = new Set();
const label = (i) => i.name + (i.options ? ` (${i.options})` : "") + (i.quantity > 1 ? ` × ${i.quantity}` : "");
const add = (to, cls, text) => { const d = document.createElement("div"); d.className = cls; d.textContent = text; to.append(d); return d; };

async function load() {
  try {
    const d = await post("/list", {});
    $("err").textContent = "";
    if (d.session) auth = { session: d.session };
    if (d.store_name) $("title").textContent = `لوحة ${d.store_name}`;
    const t = d.report;
    $("sTotal").textContent = t.total || 0;
    $("sPending").textContent = t.pending || 0;
    $("sTodo").textContent = t.unsettled || 0;
    $("sSaved").textContent = t.total ? Math.round((t.kept / t.total) * 100) + "%" : "0%";
    showPlan(d.plan);
    $("link").hidden = d.connected !== false;
    showRate(t.handled || 0);
    feats = d.plan.features; caps = d.caps || {};
    $("riskStat").hidden = !feats.risk;
    $("sRisk").textContent = t.high || 0;
    $("sMoney").textContent = Math.round(t.saved || 0).toLocaleString("ar-SA-u-ca-gregory-nu-latn");
    $("rep").hidden = !feats.report;
    if (feats.report) await loadReport();
    else for (const x of ["byReason", "byProduct", "byOption", "byMonth"]) lockedCard($(x), "متوفر في الباقتين الأساسية والاحترافية.");
    storeName = d.store_name || "";
    showCfg(d.notifications, d.settings || {}, t.total || 0);
    if (embedded) { try { embedded.page.setTitle(t.pending ? `بدلها (${t.pending})` : "بدلها: الاستبدال والاسترجاع"); } catch (_) {} }
    showTabs(t.pending || 0, t.unsettled || 0);
    if (view.filter || view.search) await fetchRows();
    else { turn++; shown = d.returns; draw(d.more); }
  } catch (e) { failed(e); }
}
const MONTH = (m) => new Date(m + "-15T00:00:00Z").toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { month: "long", year: "numeric" });
async function loadReport() {
  try {
    const { report: r } = await post("/report", { period: $("per").value });
    bars($("byReason"), r.byReason || {}, REASON); bars($("byProduct"), r.byProduct || {}); bars($("byOption"), r.byOption || {});
    bars($("byMonth"), (r.byMonth || []).map((x) => [MONTH(x.m), x.c]));
    $("repSum").textContent = `عدد الطلبات ${r.total}، المقبولة ${r.approved}، المرفوضة ${r.rejected}. بقي في متجرك ${Math.round(r.saved)} ريال، وقيمة طلبات الاسترداد المقبولة ${Math.round(r.refunded)} ريال.`;
  } catch (e) { report("report", e); $("repSum").textContent = "تعذر تحميل التقرير، حاول مرة أخرى."; }
}
$("per").onchange = loadReport;
function failed(e) {
  report("load", e);
  $("err").textContent = e.message === "unauthorized" ? "انتهت جلستك. حدّث الصفحة." : e.message === "too_many" ? "طلبات كثيرة. انتظر بضع دقائق ثم حدّث الصفحة." : "حدث خطأ في التحميل. حدّث الصفحة.";
}
$("more").onclick = async () => {
  $("more").disabled = true;
  try { const mine = turn, d = await post("/list", { ...view, before: oldest }); if (mine === turn) { shown = shown.concat(d.returns); draw(d.more); } }
  catch (e) { failed(e); }
  $("more").disabled = false;
};
// Status tabs and search. The server does the filtering, so old requests are found too.
const view = { filter: "", search: "" };
let turn = 0;
function showTabs(pending, todo) {
  $("tabs").textContent = "";
  for (const [k, name] of [["", "الكل"], ["pending", "تنتظر قرارك" + (pending ? ` (${pending})` : "")], ["approved", "مقبولة"], ["todo", "تنتظر إكمالك" + (todo ? ` (${todo})` : "")], ["completed", "مكتملة"], ["rejected", "مرفوضة"], ["cancelled", "ملغاة"]]) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", String(view.filter === k));
    b.onclick = () => { view.filter = k; showTabs(pending, todo); chosen.clear(); fetchRows(); };
    $("tabs").append(b);
  }
}
async function fetchRows() {
  const mine = ++turn;
  try { const d = await post("/list", { ...view }); if (mine !== turn) return; $("err").textContent = ""; shown = d.returns; draw(d.more); }
  catch (e) { if (mine === turn) failed(e); }
}
let typing = 0;
$("find").oninput = () => { clearTimeout(typing); typing = setTimeout(() => { const s = $("find").value.trim(); if (s !== view.search) { view.search = s; fetchRows(); } }, 400); };

// Excel file built here in the browser: an .xlsx is a zip of small XML files.
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const head = (sig, fields) => { const v = new DataView(new ArrayBuffer(4 + fields.reduce((t, f) => t + f[0], 0))); v.setUint32(0, sig, true); let o = 4; for (const [n, x] of fields) { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; } return new Uint8Array(v.buffer); };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text); let c = 0xffffffff;
    for (const x of d) c = table[(c ^ x) & 255] ^ (c >>> 8);
    c = (c ^ 0xffffffff) >>> 0;
    const same = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    const h = head(0x04034b50, same);
    dir.push(head(0x02014b50, [[2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), n);
    parts.push(h, n, d); at += h.length + n.length + d.length;
  }
  const size = dir.reduce((t, x) => t + x.length, 0);
  return new Blob([...parts, ...dir, head(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function xlsx(rows, widths) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006/relationships", T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const esc = (s) => String(s).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Text is stored as text, so nothing a customer typed can run as a formula.
  const cell = (v, r) => v === null || v === undefined || v === "" ? "<c/>" : typeof v === "number" ? `<c><v>${v}</v></c>` : `<c t="inlineStr"${r ? "" : ' s="1"'}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  return zip([
    ["[Content_Types].xml", `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/></Types>`],
    ["_rels/.rels", `${X}<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="الطلبات" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${X}<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml", `${X}<worksheet xmlns="${M}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r, n) => `<row>${r.map((v) => cell(v, n)).join("")}</row>`).join("")}</sheetData></worksheet>`],
  ]);
}
$("xls").onclick = async () => {
  const b = $("xls"), day = (d) => d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }) : "";
  b.disabled = true; b.textContent = "جارٍ تجهيز الملف…"; $("xlsMsg").textContent = "";
  try {
    const d = await post("/export", { ...view });
    if (!d.rows.length) $("xlsMsg").textContent = "لا توجد طلبات لحفظها في الملف.";
    else {
      const cols = [["رقم الطلب", 14], ["رقم المتابعة", 13], ["تاريخ الطلب", 12], ["المنتج", 32], ["الكمية", 8], ["السبب", 15], ["المطلوب", 14], ["المنتج البديل", 26], ["القيمة", 11], ["العملة", 8], ["فرق سعر البديل", 14], ["الحالة", 10], ["تاريخ القرار", 12], ["أُعيد للعميل", 13], ["رصيد للعميل", 13], ["ملاحظة العميل", 32], ["ملاحظتك", 32], ["اكتمل", 9]];
      const num = (x) => x === null || x === undefined ? "" : Number(x);
      const rows = d.rows.map((r) => [r.order_ref, r.ref, day(r.created_at), r.items.map((i) => label(i)).join("، "), r.items.reduce((t, i) => t + i.quantity, 0), REASON[r.reason] || r.reason, RES[r.resolution] || r.resolution, r.wanted, num(r.value), r.currency || "SAR", num(r.price_diff), STATUS[r.status] || r.status, day(r.decided_at), num(r.refunded), num(r.credited), r.note, r.merchant_note, r.status === "completed" ? (r.settled_at ? "نعم" : "لا") : ""]);
      const a = document.createElement("a"), url = URL.createObjectURL(xlsx([cols.map((c) => c[0]), ...rows], cols.map((c) => c[1])));
      a.href = url; a.download = `baddilha-${day(Date.now())}.xlsx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      if (d.capped) $("xlsMsg").textContent = "يحتوي الملف على أحدث 10 آلاف طلب.";
    }
  } catch (e) { report("export", e); $("xlsMsg").textContent = e.message === "too_many" ? "طلبت الملف مرات كثيرة. انتظر بضع دقائق." : "تعذر تجهيز الملف، حاول مرة أخرى."; }
  b.disabled = false; b.textContent = "تحميل Excel";
};
function draw(more) {
  // The server sends open requests first; pages continue from the oldest closed one shown.
  const closed = shown.filter((r) => r.status !== "pending" && r.status !== "approved");
  if (view.filter || view.search) oldest = shown.length ? shown[shown.length - 1].created_at : null;
  else oldest = closed.length ? closed[closed.length - 1].created_at : null;
  $("more").hidden = !more;
  const tb = $("rows"); tb.innerHTML = "";
  if (!shown.length) { const tr = document.createElement("tr"), td = document.createElement("td"); td.colSpan = 7; td.className = "note"; td.textContent = view.filter || view.search ? "لا توجد طلبات مطابقة." : "لا توجد طلبات إرجاع بعد."; tr.append(td); tb.append(tr); }
  const order = { pending: 0, approved: 1, rejected: 2, completed: 2, cancelled: 2 };
  const rows = [...shown].sort((a, b) => (order[a.status] - order[b.status]) || (new Date(b.created_at) - new Date(a.created_at)));
  for (const r of rows) tb.append(rowOf(r));
  showBulk();
}
// Several waiting requests at once.
function showBulk() {
  const open = shown.filter((r) => r.status === "pending");
  for (const id of [...chosen]) if (!open.some((r) => r.id === id)) chosen.delete(id);
  $("bulk").hidden = !chosen.size; $("bulkN").textContent = `المحدد: ${chosen.size}`; $("bulkBox").textContent = "";
}
$("bulkAll").onclick = () => { shown.filter((r) => r.status === "pending").slice(0, 50).forEach((r) => chosen.add(r.id)); draw(!$("more").hidden); };
$("bulkX").onclick = () => { chosen.clear(); draw(!$("more").hidden); };
function askBulk(status) {
  const box = $("bulkBox"); box.textContent = "";
  const wrap = document.createElement("div"); wrap.className = "confirm"; box.append(wrap);
  add(wrap, "note", status === "approved" ? "سيصل إلى كل عميل أن طلبه مقبول مع تعليمات الإرجاع." : "سيصل إلى كل عميل أن طلبه مرفوض. يُفضّل أن تكتب السبب.");
  const ta = noteBox(wrap, null, status);
  const bar = add(wrap, "row", ""), go = document.createElement("button"), msg = document.createElement("span"); msg.className = "err";
  go.type = "button"; go.className = status === "rejected" ? "danger" : ""; go.textContent = `${status === "approved" ? "قبول" : "رفض"} ${chosen.size} من الطلبات`; bar.append(go, msg);
  go.onclick = async () => {
    go.disabled = true;
    try { await post("/decide", { ids: [...chosen].slice(0, 50), status, note: ta.value }); chosen.clear(); await load(); }
    catch (e) { report("action", e); msg.textContent = ACT_ERR[e.message] || "تعذر حفظ القرار."; go.disabled = false; }
  };
}
$("bulkOk").onclick = () => askBulk("approved");
$("bulkNo").onclick = () => askBulk("rejected");
function rowOf(r) {
  const tr = document.createElement("tr");
  if (r.status === "pending") tr.className = "pend";
  const cell = (txt, cls, name) => { const td = document.createElement("td"); td.textContent = txt; if (cls) td.className = cls; if (name) td.dataset.l = name; tr.append(td); return td; };
  const first = cell(`#${r.order_ref}`);
  if (r.status === "pending") {
    const c = document.createElement("input"); c.type = "checkbox"; c.className = "pick"; c.checked = chosen.has(r.id); c.setAttribute("aria-label", `تحديد الطلب ${r.order_ref}`);
    c.onchange = () => { c.checked ? chosen.add(r.id) : chosen.delete(r.id); showBulk(); }; first.prepend(c);
  }
  add(first, "note", new Date(r.created_at).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn"));
  const what = cell("", "", "المنتج");
  for (const i of r.items || []) {
    const it = add(what, "item", "");
    if (/^https:/.test(i.image || "")) {
      const a = document.createElement("a"); a.href = i.image; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = "تكبير الصورة";
      const im = document.createElement("img"); im.src = i.image; im.alt = "صورة " + i.name; im.loading = "lazy"; im.onerror = () => a.remove(); a.append(im); it.append(a);
    }
    add(it, "", label(i));
  }
  const why = cell(REASON[r.reason] || r.reason, "", "السبب");
  if (r.store_fault) add(why, "pill", "على المتجر: بدون تكلفة على العميل");
  if (r.note) add(why, "note", r.note);
  if (r.photos && r.photos.length) {
    const ph = add(why, "ph", "");
    for (const u of r.photos) {
      const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer";
      const im = document.createElement("img"); im.src = u; im.alt = "صورة من العميل"; im.loading = "lazy"; a.append(im); ph.append(a);
    }
  }
  const rs = cell(RES[r.resolution], "", "المطلوب");
  if (r.wanted) add(rs, "mnote", "البديل المطلوب: " + r.wanted);
  if (r.price_diff) add(rs, "due", r.price_diff > 0 ? `البديل أغلى: على العميل ${sum(r.price_diff)} ${cur(r)}` : `البديل أرخص: للعميل ${sum(-r.price_diff)} ${cur(r)}`);
  if (r.value) add(rs, "note", `${sum(r.value)} ${cur(r)}` + (r.order_total && r.order_total !== r.value ? ` (دفع في الطلب كله ${sum(r.order_total)})` : ""));
  if (PAY[r.pay_method]) add(rs, "note", "الدفع: " + PAY[r.pay_method]);
  if (r.resolution === "credit" && r.bonus_percent && r.value) add(rs, "note", `الرصيد مع هدية ${r.bonus_percent}%: ${sum(credit(r, r.value))} ${cur(r)}`);
  if (r.resolution === "refund" && r.refund_due_at && !r.settled_at && ["pending", "approved", "completed"].includes(r.status)) {
    const due = new Date(r.refund_due_at), late = due < new Date();
    add(rs, late ? "due late" : "due", (late ? "تأخر الاسترداد! كان آخر موعد " : "يُسترد قبل ") + due.toLocaleDateString("ar-SA-u-ca-gregory-nu-latn"));
  }
  if (r.resolution === "refund" && r.pay_method === "mada" && r.order_date && !r.settled_at && ["pending", "approved", "completed"].includes(r.status)) {
    const last = new Date(Date.parse(r.order_date) + 30 * 86400000), gone = last < new Date();
    if (gone || last - Date.now() < 10 * 86400000) add(rs, gone ? "due late" : "due", gone ? "مضى على الدفع بمدى أكثر من 30 يومًا، وقد ترفض سلة استرداده. أعد المبلغ بتحويل بنكي ثم سجّله." : "الدفع بمدى يُسترد من سلة خلال 30 يومًا من الدفع، أي قبل " + last.toLocaleDateString("ar-SA-u-ca-gregory-nu-latn"));
  }
  const rk = feats.risk ? cell(RISK[r.risk], `risk ${r.risk}`, "الخطورة") : cell("في الباقة الاحترافية", "locked", "الخطورة");
  if (r.risk_notes) add(rk, "note", r.risk_notes);
  const st = cell(STATUS[r.status], "", "الحالة");
  if (/^https:\/\/s\.salla\.sa\//.test(r.order_url || "")) { const l = document.createElement("a"); l.href = r.order_url; l.target = "_blank"; l.rel = "noopener noreferrer"; l.textContent = "افتح الطلب في سلة"; l.className = "note"; first.append(l); }
  if (r.status === "completed" && !r.settled_at) add(st, "due", r.resolution === "refund" ? "المبلغ لم يُسجَّل أنه أُعيد إلى العميل" : r.resolution === "credit" ? "الرصيد لم يُرسل إلى العميل" : "البديل لم يُسجَّل أنه أُرسل إلى العميل");
  if (r.customer_tracking) add(st, "mnote", `أرسله العميل برقم شحنة ${r.customer_tracking}` + (r.customer_courier ? ` مع ${r.customer_courier}` : ""));
  if (r.status === "pending" && r.review_reason) add(st, "due", r.review_reason);
  if (r.merchant_note) add(st, "mnote", "ملاحظتك: " + r.merchant_note);
  const act = cell("", "act");
  const btn = (text, cls, run) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; if (cls) b.className = cls; b.onclick = run; act.append(b); };
  const decide = (text, status, cls) => btn(text, cls, () => askDecide(tr, r, status, text));
  if (r.status === "pending") { decide("قبول", "approved", "ok"); decide("رفض", "rejected"); }
  if (r.status === "approved") { decide("تم الاستلام", "completed", "ok"); decide("رفض", "rejected"); }
  if (r.status === "rejected") btn("تراجع عن الرفض", "", () => askReopen(tr, r));
  // Steps the app can do in Salla for the merchant; shown only when the store granted the permission.
  const steps = r.status === "approved" ? ["label"] : r.status === "completed" ? (r.resolution === "exchange" ? ["ship", "restock"] : [r.resolution, "restock"]) : [];
  if (r.resolution === "exchange" && r.status === "approved") steps.push("ship");
  if (r.swaps && r.swaps.length && (r.actions || []).some((x) => x.kind === "ship" && x.status === "done")) steps.push("deduct");
  for (const k of ["label", "refund", "credit", "ship", "deduct", "restock"]) {
    const every = (r.actions || []).filter((x) => x.kind === k), a = every[every.length - 1];
    if (k === "refund" && paidOf(r) > 0) { refundRow(tr, r, st, every, a, btn); continue; }
    if (a && a.status === "done") {
      const x = a.result || {};
      const line = add(st, "done", k === "ship" ? "أُرسل البديل" + (x.number ? `، الشحنة ${x.number}` : "") + " " : k === "deduct" ? "خُصم البديل من المخزون" : k === "credit" ? `رصيد ${sum(a.amount)} ${cur(r)}${x.code ? "، الرمز " + x.code : " في محفظته"}` : k === "restock" ? "أُعيدت الكمية إلى المخزون" + (x.skipped && x.skipped.length ? "، ما عدا: " + x.skipped.join("، ") : "") : "شحنة الإرجاع جاهزة " + (x.number || ""));
      if ((k === "label" || k === "ship") && x.link) { const l = document.createElement("a"); l.href = x.link; l.target = "_blank"; l.rel = "noopener noreferrer"; l.textContent = " تتبع"; line.append(l); }
    } else if (a && a.status !== "failed") {
      add(st, "due late", `${STEP[k].name}: لم يصلنا رد مؤكد من سلة. تحقق من سلة ثم أخبرنا بما وجدت.`);
      if (a.status === "unknown" || Date.now() - new Date(a.updated_at) > 300000) btn(`ما نتيجة «${STEP[k].name}»؟`, "ok", () => askResolve(tr, r, k));
    } else if (steps.includes(k) && caps[k] && !(k === "refund" && byHand(r)) && !((k === "refund" || k === "credit") && !r.value)) {
      if (a) add(st, "note", `${STEP[k].name}: لم تُنفَّذ. ${ACT_ERR[a.error] || a.error || "رفضتها سلة"}`);
      btn(STEP[k].name, k === "ship" ? "ok" : "", () => k === "ship" ? askShip(tr, r) : askAct(tr, r, k));
    }
    if ((k === "refund" || k === "credit") && steps.includes(k) && r.value && (!a || a.status === "failed")) btn(k === "refund" ? "أعدت المبلغ بنفسي" : "أرسلت الرصيد بنفسي", "", () => askManual(tr, r, k));
  }
  if (r.status === "completed" && !r.settled_at && !(r.actions || []).some((x) => ["refund", "credit", "ship", "deduct"].includes(x.kind) && x.status !== "failed")) decide("رفض بعد الفحص", "rejected");
  if (r.status === "approved") btn("طباعة ورقة الإرجاع", "", () => printSlip(r));
  return tr;
}
const PAY = { cod: "عند الاستلام", bank: "تحويل بنكي", mada: "مدى", credit_card: "بطاقة ائتمانية", apple_pay: "Apple Pay", google_pay: "Google Pay", stc_pay: "STC Pay", tabby_installment: "تابي", tabby: "تابي", tamara_installment: "تمارا", tamara: "تمارا", mispay_installment: "MISpay", mispay: "MISpay" };
const cur = (r) => !r.currency || r.currency === "SAR" ? "ريال" : r.currency;
const byHand = (r) => r.pay_method === "cod" || r.pay_method === "bank";
const r2 = (n) => Math.round(n * 100) / 100;
// Whole riyals stay short; anything else always shows two decimals (200.10, not 200.1).
const sum = (n) => { const v = r2(Number(n) || 0); return Number.isInteger(v) ? String(v) : v.toFixed(2); };
// A refund can be completed in parts, up to what the customer paid for the order.
const paidOf = (r) => r2((r.actions || []).filter((x) => x.kind === "refund" && x.status === "done").reduce((t, x) => t + Number(x.amount), 0));
const leftOf = (r) => r2(Math.max(r.value || 0, r.order_total || 0) - paidOf(r));
const askFor = (r) => { const d = r2((r.value || 0) - paidOf(r)); return d > 0 ? d : leftOf(r); };
function refundRow(tr, r, st, every, a, btn) {
  const paid = paidOf(r), parts = every.filter((x) => x.status === "done");
  add(st, "done", `أُعيد للعميل ${sum(paid)} ${cur(r)}` + (parts.length > 1 ? ` على ${parts.length} دفعات` : parts[0].result && parts[0].result.manual ? " (سجّلته يدويًا)" : ""));
  if (a.status === "running" || a.status === "unknown") {
    add(st, "due late", "إكمال المبلغ: لم يصلنا رد مؤكد من سلة. تحقق من سلة ثم أخبرنا بما وجدت.");
    if (a.status === "unknown" || Date.now() - new Date(a.updated_at) > 300000) btn("ما نتيجة «إكمال المبلغ»؟", "ok", () => askResolve(tr, r, "refund"));
    return;
  }
  if (a.status === "failed") add(st, "note", `إكمال المبلغ: لم يُنفَّذ. ${ACT_ERR[a.error] || a.error || "رفضته سلة"}`);
  if (!(paid < (r.value || 0) || (r.store_fault && leftOf(r) > 0))) return;
  if (caps.refund && !byHand(r)) btn("إكمال المبلغ", "", () => askAct(tr, r, "refund"));
  btn("أكملت المبلغ بنفسي", "", () => askManual(tr, r, "refund"));
}
// A one-page slip the parcel can carry, printed from a hidden frame so the dashboard itself stays put.
function printSlip(r) {
  const old = $("slip"); if (old) old.remove();
  const f = document.createElement("iframe"); f.id = "slip"; f.title = "ورقة الإرجاع"; f.style.cssText = "position:fixed;width:0;height:0;border:0;left:0;bottom:0";
  document.body.append(f);
  const d = f.contentDocument; d.documentElement.lang = "ar"; d.documentElement.dir = "rtl"; d.title = `إرجاع ${r.order_ref}`;
  const css = d.createElement("style"); css.textContent = "body{font-family:Tahoma,Arial,sans-serif;margin:24px;line-height:1.8;color:#000}h1{font-size:22px;margin:0 0 12px}table{width:100%;border-collapse:collapse;margin:8px 0}td{border:1px solid #999;padding:7px 9px}td:first-child{width:32%;font-weight:700}pre{white-space:pre-wrap;font:inherit;margin:0}"; d.head.append(css);
  const h = d.createElement("h1"); h.textContent = `ورقة إرجاع: ${storeName}`; d.body.append(h);
  const t = d.createElement("table"); d.body.append(t);
  const line = (k, v) => { if (!v) return; const tr = d.createElement("tr"), a = d.createElement("td"), b = d.createElement("td"), p = d.createElement("pre"); a.textContent = k; p.textContent = v; b.append(p); tr.append(a, b); t.append(tr); };
  line("رقم الطلب", r.order_ref); line("رقم المتابعة", r.id.slice(0, 8).toUpperCase()); line("المنتجات", (r.items || []).map(label).join("\n"));
  line("السبب", REASON[r.reason] || r.reason); line("المطلوب", RES[r.resolution] + (r.wanted ? `: ${r.wanted}` : "")); line("تعليمات الإرسال", notif && notif.return_instructions); line("ملاحظة المتجر", r.merchant_note);
  f.contentWindow.focus(); f.contentWindow.print();
}
const credit = (r, base) => Math.round(base * (1 + (r.bonus_percent || 0) / 100) * 100) / 100;
const STEP = {
  refund: { name: "إرجاع المبلغ", hint: "يعود المبلغ إلى العميل بطريقة الدفع نفسها من رصيد متجرك في سلة. لا يمكنك التراجع عنه من بدلها." },
  credit: { name: "إرسال الرصيد", hint: "يصل إلى العميل رصيد يستخدمه في متجرك." },
  restock: { name: "إعادة إلى المخزون", hint: "نضيف كمية المنتجات المرجعة إلى مخزونك في سلة. نفّذها إذا كان المنتج سليمًا وصالحًا للبيع." },
  label: { name: "شحنة إرجاع", hint: "ننشئ في سلة شحنة إرجاع لهذا الطلب، ويصل رقمها إلى العميل. قد تُحتسب عليك تكلفة شحن." },
};
STEP.ship = { name: "تم إرسال البديل", hint: "يصل إلى العميل أن البديل في الطريق، مع رقم الشحنة إن كتبته." };
STEP.deduct = { name: "خصم البديل من المخزون", hint: "نخصم البديل الذي اختاره العميل من مخزونك في سلة. لا تنفّذها إذا أنشأت للبديل طلبًا جديدًا في سلة، لأن سلة تخصمه بنفسها." };
const ACT_ERR = {
  nothing_to_deduct: "لم يختر العميل البديل من قائمة منتجاتك، فعدّل الكمية من سلة.", bad_tracking: "رقم الشحنة غير صحيح. اكتبه بالأرقام والحروف الإنجليزية فقط.", bad_link: "رابط التتبع يجب أن يبدأ بـ https://",
  newer_request: "قدّم العميل طلبًا أحدث للمنتج نفسه. راجع الطلب الأحدث بدلًا من هذا.", not_done: "سجّلت أنها لم تتم. يمكنك تنفيذها مرة أخرى.", too_many: "محاولات كثيرة، انتظر بضع دقائق.",
  no_transaction: "لم نجد عملية دفع إلكتروني لهذا الطلب (الدفع نقدًا أو بتحويل). أعد المبلغ بنفسك ثم سجّله.",
  already_refunded: "أُعيد مبلغ هذا الطلب من سلة من قبل، فلا تدفعه مرة ثانية. اضغط «أعدت المبلغ بنفسي» واختر «من سلة» لتسجيله.",
  over_remaining: "أُعيد جزء من مبلغ هذا الطلب من قبل، والمتبقي أقل من المبلغ الذي كتبته.",
  currency_differs: "عملة الدفع تختلف عن عملة الطلب. أعد المبلغ من سلة ثم سجّله هنا.",
  amount_too_high: "المبلغ أكبر من المتبقي مما دفعه العميل في هذا الطلب.", no_customer: "لم نجد حساب العميل في سلة.",
  nothing_to_restock: "لم نجد المنتج، أو أن مخزونه غير محدود. عدّل الكمية من سلة.", no_shipment: "لا توجد شحنة لهذا الطلب في سلة. رتّب الإرجاع مع شركة الشحن.",
  no_permission: "لا يملك التطبيق صلاحية تنفيذ هذه الخطوة في متجرك.", already_done: "هذه الخطوة نُفّذت من قبل أو قيد التنفيذ. حدّث الصفحة.",
  invalid_transition: "حالة الطلب تغيّرت، حدّث الصفحة.", unclear: "لم يصلنا رد مؤكد من سلة. تحقق من سلة قبل إعادة المحاولة.", unauthorized: "انتهت جلستك. حدّث الصفحة.",
};
function panel(tr, title, hint, text, cls) {
  const open = tr.nextElementSibling;
  if (open && open.classList.contains("confirm")) open.remove();
  const row = document.createElement("tr"); row.className = "confirm";
  const td = document.createElement("td"); td.colSpan = 7; row.append(td);
  add(td, "", title).style.fontWeight = "700";
  add(td, "note", hint).style.margin = "4px 0 6px";
  const bar = document.createElement("div"); bar.className = "row";
  const go = document.createElement("button"); go.type = "button"; go.textContent = text; if (cls) go.className = cls;
  const no = document.createElement("button"); no.type = "button"; no.className = "cancel"; no.textContent = "إلغاء"; no.onclick = () => row.remove();
  const msg = document.createElement("span"); msg.className = "err";
  bar.append(go, no, msg); td.append(bar); tr.after(row);
  return { td, bar, go, no, msg };
}
// Runs one step in Salla after the merchant confirms it here (and its amount, when it is about money).
function askAct(tr, r, kind) {
  const p = panel(tr, `${STEP[kind].name} لطلب #${r.order_ref}`, STEP[kind].hint, STEP[kind].name);
  let amount = null;
  if (kind === "refund" || kind === "credit") {
    amount = document.createElement("input"); amount.type = "number"; amount.min = "0.01"; amount.step = "0.01"; const top = kind === "refund" ? leftOf(r) : r.value; amount.max = top; amount.value = kind === "refund" ? askFor(r) : r.value;
    amount.setAttribute("aria-label", "المبلغ");
    if (kind === "refund" && top > askFor(r)) add(p.td, "note", `قيمة المنتجات المرجعة ${sum(r.value)} ${cur(r)}. يمكنك زيادة المبلغ حتى ${sum(top)} ${cur(r)}، مثلًا لإعادة رسوم الشحن` + (r.store_fault ? " لأن السبب من المتجر." : "."));
    if (kind === "refund" && /tabby|mispay/.test(r.pay_method || "")) add(p.td, "due", "دُفع هذا الطلب بالتقسيط، وقد لا تتيح سلة استرداده. إذا رفضته فأعده من لوحة شركة التقسيط ثم سجّله هنا.");
    const total = document.createElement("span");
    const show = () => {
      const v = Number(amount.value);
      p.go.disabled = !(v > 0 && v <= top);
      p.go.textContent = kind === "refund" ? `إعادة ${sum(amount.value)} ${cur(r)}` : `إرسال رصيد ${sum(credit(r, v || 0))} ${cur(r)}`;
      total.textContent = kind === "credit" && r.bonus_percent ? `${cur(r)} + هدية ${r.bonus_percent}%` : cur(r);
    };
    amount.oninput = show; p.bar.prepend(amount, total); show();
  }
  p.go.onclick = async () => {
    const text = p.go.textContent;
    p.go.disabled = p.no.disabled = true; if (amount) amount.disabled = true; p.msg.textContent = ""; p.go.textContent = "جارٍ التنفيذ…";
    try { await post("/act", { id: r.id, kind, amount: amount ? Number(amount.value) : undefined }); await load(); }
    catch (e) {
      report("action", e);
      p.msg.textContent = (ACT_ERR[e.message] && e.message === "over_remaining" && e.detail ? `${ACT_ERR.over_remaining} المتبقي ${sum(e.detail)} ${cur(r)}.` : ACT_ERR[e.message]) || (e.message === "salla_refused" ? "رفضت سلة العملية" + (e.detail ? ": " + e.detail : ".") : "لم يصلنا رد. حدّث الصفحة وتحقق من حالة الطلب قبل إعادة المحاولة.");
      p.no.disabled = false; p.go.textContent = text;
      // Only a clear refusal may be pressed again.
      if (e.message === "salla_refused" || e.message === "amount_too_high" || e.message === "over_remaining") { p.go.disabled = false; if (amount) amount.disabled = false; }
    }
  };
}
const field = (p, type, name, max) => { const i = document.createElement("input"); i.type = type; i.placeholder = name; i.setAttribute("aria-label", name); if (max) i.maxLength = max; p.bar.before(i); i.style.cssText = "display:block;width:100%;margin-top:6px"; return i; };
// Sends one step and shows what went wrong next to its button.
function submit(p, path, body, after) {
  const text = p.go.textContent;
  p.go.onclick = async () => {
    p.go.disabled = p.no.disabled = true; p.msg.textContent = ""; p.go.textContent = "جارٍ الحفظ…";
    try { await post(path, body()); if (after) await after(); await load(); }
    catch (e) { report("action", e); p.msg.textContent = ACT_ERR[e.message] || (e.message === "salla_refused" ? "رفضت سلة العملية" + (e.detail ? ": " + e.detail : ".") : "تعذر الحفظ، حاول مرة أخرى."); p.go.disabled = p.no.disabled = false; p.go.textContent = text; }
  };
}
function askShip(tr, r) {
  const p = panel(tr, `إرسال البديل لطلب #${r.order_ref}`, STEP.ship.hint + (r.wanted ? ` البديل: ${r.wanted}` : ""), "تأكيد الإرسال");
  const n = field(p, "text", "رقم الشحنة (اختياري)", 40), c = field(p, "text", "شركة الشحن (اختياري)", 40), l = field(p, "text", "رابط التتبع (اختياري)", 300);
  submit(p, "/act", () => ({ id: r.id, kind: "ship", number: n.value, courier: c.value, link: l.value }));
}
function askManual(tr, r, kind) {
  const p = panel(tr, kind === "refund" ? `تسجيل إعادة المبلغ لطلب #${r.order_ref}` : `تسجيل إرسال الرصيد لطلب #${r.order_ref}`, "هذا تسجيل فقط، ولا يحوّل أي مبلغ. استخدمه بعد أن تعيد المبلغ إلى العميل خارج التطبيق، وسيصله تأكيد بذلك.", "تسجيل");
  const a = document.createElement("input"); a.type = "number"; a.min = "0.01"; a.step = "0.01"; a.max = kind === "refund" ? leftOf(r) : r.value; a.value = kind === "refund" ? askFor(r) : r.value; a.setAttribute("aria-label", "المبلغ");
  const m = document.createElement("select"); m.setAttribute("aria-label", "الطريقة"); m.style.cssText = "padding:7px 9px;border:1px solid var(--line);border-radius:8px;font:inherit";
  for (const [v, t] of [["bank", "تحويل بنكي"], ["cash", "نقدًا"], ["salla", "من سلة"], ["other", "طريقة أخرى"]]) { const o = document.createElement("option"); o.value = v; o.textContent = t; m.append(o); }
  const u = document.createElement("span"); u.textContent = cur(r); p.bar.prepend(a, u, m);
  if (kind === "credit") m.value = "other", m.hidden = true;
  submit(p, "/act", () => ({ id: r.id, kind, amount: Number(a.value), manual: m.value }));
}
function askResolve(tr, r, kind) {
  const p = panel(tr, `${STEP[kind].name} لطلب #${r.order_ref}`, "افتح الطلب في سلة وتحقق: هل تمت العملية فعلًا؟ إذا اخترت «لم تتم» فستتمكن من تنفيذها مرة أخرى، فتأكد أولًا حتى لا تتكرر.", "نعم، تمت");
  submit(p, "/resolve", () => ({ id: r.id, kind, done: true }));
  const n = document.createElement("button"); n.type = "button"; n.className = "danger"; n.textContent = "لم تتم"; p.go.after(n);
  n.onclick = async () => { n.disabled = p.go.disabled = true; try { await post("/resolve", { id: r.id, kind, done: false }); await load(); } catch (e) { report("action", e); p.msg.textContent = ACT_ERR[e.message] || "تعذر الحفظ."; n.disabled = p.go.disabled = false; } };
}
function askReopen(tr, r) {
  const p = panel(tr, `التراجع عن رفض طلب #${r.order_ref}`, "يعود الطلب إلى «قيد الانتظار» لتقرر من جديد، ويصل إلى العميل أنك تعيد النظر في طلبه.", "تراجع عن الرفض");
  submit(p, "/reopen", () => ({ id: r.id }));
}
// The note to the customer, with the merchant's ready replies as one-press chips.
const REPLIES = ["نعتذر، انتهت مدة الإرجاع لهذا المنتج.", "نعتذر، يبدو أن المنتج مستخدم أو ينقصه التغليف الأصلي.", "نرجو تغليف المنتج جيدًا وإرفاق الفاتورة معه."];
// A reply that apologises belongs to a rejection, so it isn't offered when accepting or receiving.
const SORRY = /^\s*(نعتذر|نأسف|عذر|للأسف|يؤسفنا|معذرة)/;
// A reply that tells the customer how to send the product back belongs to an acceptance, not a rejection.
const ASK = /^\s*(نرجو|يرجى|الرجاء|رجاء)/;
function noteBox(to, before, status) {
  const ta = document.createElement("textarea"); ta.maxLength = 500; ta.placeholder = "ملاحظة للعميل (اختيارية)"; ta.setAttribute("aria-label", "ملاحظة للعميل");
  const chips = document.createElement("div"); chips.className = "chips";
  for (const t of myReplies().filter((x) => status === "rejected" ? !ASK.test(x) : !SORRY.test(x))) { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = t; b.onclick = () => { ta.value = (ta.value ? ta.value.trim() + "\n" : "") + t; ta.focus(); }; chips.append(b); }
  if (before) { to.insertBefore(ta, before); to.insertBefore(chips, before); } else to.append(ta, chips);
  return ta;
}
const myReplies = () => (cfg.replies && cfg.replies.length ? cfg.replies : REPLIES);

let notif = null, cfg = {}, excluded = [], dirty = false;
function showCfg(n, s, total) {
  if (!n) return;
  notif = n; cfg = s;
  $("start").hidden = !!s.onboarded || total >= 5;
  $("st1").className = n.return_instructions ? "ok" : "";
  if (dirty) return; // don't replace what the merchant is typing
  $("cfgWarn").hidden = !!n.email_ready;
  $("nMerchant").checked = n.notify_merchant;
  $("nCustomer").checked = n.notify_customer;
  $("nPhotos").checked = n.require_photos;
  $("nRemind").checked = s.notify_reminders !== false;
  $("nWeekly").checked = s.notify_weekly !== false;
  $("nMail").textContent = n.contact_email ? `(على ${n.contact_email})` : "(لم نجد بريدًا إلكترونيًا لمتجرك في سلة، أضفه من إعدادات المتجر)";
  $("instr").value = n.return_instructions || "";
  $("win").value = s.window_days ?? 7; $("bonus").value = s.bonus_percent ?? 10; $("cap").value = s.auto_approve_max || "";
  $("auto").textContent = "";
  for (const k of Object.keys(REASON)) {
    const l = document.createElement("label"), c = document.createElement("input"), t = document.createElement("span"); l.className = "chk"; c.type = "checkbox"; c.value = k; c.checked = (s.auto_approve_reasons || []).includes(k); t.textContent = REASON[k]; l.append(c, t); $("auto").append(l);
  }
  $("autoWarn").hidden = !!n.return_instructions;
  $("replies").value = myReplies().join("\n");
  $("exWords").value = (s.excluded_words || []).join("، ");
  excluded = [...(s.excluded_products || [])]; showExcluded();
  const w = s.widget || {}; $("wColor").value = w.color || "#0f766e"; $("wSide").value = w.side || "left"; $("wBottom").value = w.bottom ?? 18; $("wDemo").style.background = $("wColor").value;
}
function showExcluded() {
  $("exList").textContent = "";
  for (const x of excluded) { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = x.name + " ×"; b.setAttribute("aria-label", "إزالة " + x.name); b.onclick = () => { excluded = excluded.filter((y) => y !== x); dirty = true; showExcluded(); }; $("exList").append(b); }
}
let hunting = 0, hunt = 0;
$("exFind").oninput = () => { clearTimeout(hunting); hunting = setTimeout(async () => {
  const text = $("exFind").value.trim(), mine = ++hunt, box = $("exFound");
  if (text.length < 2) { box.textContent = ""; return; }
  let list = [];
  try { list = (await post("/products", { q: text })).products; } catch (_e) { if (mine === hunt) box.textContent = "تعذر البحث، حاول مرة أخرى."; return; }
  if (mine !== hunt) return;
  box.textContent = list.length ? "" : "لا يوجد منتج بهذا الاسم.";
  for (const x of list) {
    const b = document.createElement("button"); b.type = "button";
    if (/^https:/.test(x.image || "")) { const im = document.createElement("img"); im.src = x.image; im.alt = ""; b.append(im); }
    b.append(x.name);
    b.onclick = () => { if (!excluded.some((y) => String(y.id) === String(x.id)) && excluded.length < 100) excluded.push({ id: x.id, name: x.name }); dirty = true; $("exFind").value = ""; box.textContent = ""; showExcluded(); };
    box.append(b);
  }
}, 400); };
$("cfg").addEventListener("input", (e) => { if (e.target.id !== "exFind") { dirty = true; $("cfgMsg").textContent = ""; } if (e.target.id === "wColor") $("wDemo").style.background = $("wColor").value; });
$("stGo").onclick = () => { $("cfg").open = true; $("cfg").scrollIntoView({ behavior: "smooth" }); };
$("stDone").onclick = async () => { try { await post("/settings", { onboarded: true }); $("start").hidden = true; } catch (_e) { /* it stays until saved */ } };
$("cfgSave").onclick = async () => {
  const b = $("cfgSave"); $("cfgMsg").textContent = ""; b.disabled = true;
  const cut = (t, by) => t.split(by).map((x) => x.trim()).filter(Boolean);
  try {
    await post("/settings", {
      notify_merchant: $("nMerchant").checked, notify_customer: $("nCustomer").checked, notify_reminders: $("nRemind").checked, notify_weekly: $("nWeekly").checked,
      require_photos: $("nPhotos").checked, return_instructions: $("instr").value, window_days: $("win").value, bonus_percent: $("bonus").value, auto_approve_max: $("cap").value || 0,
      auto_approve_reasons: [...$("auto").querySelectorAll("input:checked")].map((x) => x.value),
      replies: cut($("replies").value, "\n").slice(0, 10).map((x) => x.slice(0, 300)), excluded_words: cut($("exWords").value, /[،,\n]/).slice(0, 20).map((x) => x.slice(0, 40)), excluded_products: excluded,
      widget: { color: $("wColor").value, side: $("wSide").value, bottom: $("wBottom").value },
    });
    dirty = false; await load(); $("cfgMsg").textContent = "تم الحفظ";
  } catch (e) { report("settings", e); $("cfgMsg").textContent = "تعذر الحفظ، حاول مرة أخرى."; }
  b.disabled = false;
};
// A decision opens a small confirm row with an optional note to the customer.
function askDecide(tr, r, status, label) {
  const p = panel(tr,
    status === "approved" ? `قبول طلب #${r.order_ref}` : status === "rejected" ? `رفض طلب #${r.order_ref}` : `تأكيد استلام المنتج في طلب #${r.order_ref}`,
    status === "approved"
      ? ((notif && notif.return_instructions) ? "ستظهر للعميل تعليمات الإرجاع التي حفظتها. يمكنك إضافة ملاحظة خاصة بهذا الطلب." : "لم تحفظ تعليمات إرجاع بعد. اكتب للعميل طريقة إرسال المنتج، أو أضف التعليمات من «الإعدادات».")
      : status === "rejected" ? (r.status === "completed" ? "اكتب للعميل ما وجدته عند فحص المنتج، ورتّب معه إعادته إليه." : "يُفضّل أن تكتب سبب الرفض للعميل.") : "يصل إلى العميل أنك استلمت المنتج. افحصه بعد ذلك: إذا كان سليمًا فأكمل الطلب، وإلا فاضغط «رفض بعد الفحص».",
    label, status === "rejected" ? "danger" : "");
  const ta = noteBox(p.td, p.bar, status);
  p.go.onclick = async () => {
    p.go.disabled = p.no.disabled = true; p.msg.textContent = ""; p.go.textContent = "جارٍ الحفظ…";
    try { await post("/decide", { id: r.id, status, note: ta.value }); await load(); }
    catch (e) {
      report("action", e);
      p.msg.textContent = e.message === "invalid_transition" || e.message === "unauthorized" ? ACT_ERR[e.message] : "تعذر حفظ القرار.";
      p.go.disabled = p.no.disabled = false; p.go.textContent = label;
    }
  };
  ta.focus();
}
(async () => {
  if (!q.get("token")) {
    $("err").textContent = "افتح اللوحة من داخل سلة: لوحة التحكم ← التطبيقات ← بدلها.";
    return;
  }
  {
    try { await bootEmbedded(); }
    catch (e) {
      report("boot", e);
      // Show the problem inside the Salla panel instead of closing the page.
      $("err").textContent = "تعذر التحقق من حسابك في سلة. حدّث الصفحة. (" + (e && e.message || e) + ")";
      if (embedded) { try { embedded.ready(); } catch (_) {} }
      return;
    }
  }
  await load();
  if (embedded) embedded.ready();
})();
