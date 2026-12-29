// Baddilha storefront snippet: a "استبدال واسترجاع" button that opens the return form
// inside the store itself, in a Shadow DOM modal.
(function () {
  var API = "https://yxdogydhntxmjdnedrew.supabase.co/functions/v1/baddilha/api";
  var FAULT = ["defect", "not_as_described", "wrong_item"];
  var ERR = {
    order_not_found: "ما لقينا طلب بهذا الرقم والجوال. تأكد من الرقمين.",
    store_not_found: "الخدمة غير مفعلة في هذا المتجر.",
    too_many: "محاولات كثيرة، جرب بعد شوي.",
    no_items: "اختر منتج واحد على الأقل.",
    no_res: "اختر وش تفضل: استبدال أو رصيد أو استرجاع.",
    out_of_window: "انتهت مدة الإرجاع لهذا السبب. لو المنتج فيه عيب اختر «فيه عيب أو تلف».",
    invalid_input: "فيه بيانات ناقصة.",
    challenge_failed: "انتهت صلاحية الجلسة، ابحث عن طلبك مرة ثانية.",
    limit_reached: "استقبال طلبات الإرجاع الإلكترونية متوقف مؤقتاً في هذا المتجر. تواصل مع المتجر مباشرة، وحقك في الإرجاع محفوظ."
  };
  var CSS = ":host{all:initial}*{box-sizing:border-box;font-family:inherit}" +
    ".btn{position:fixed;bottom:18px;left:18px;z-index:2147483000;background:#0f766e;color:#fff;border:0;border-radius:999px;padding:10px 16px;font:600 14px system-ui,Tahoma,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.18)}" +
    ".ov{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;font:14px system-ui,Tahoma,sans-serif;color:#16302b}" +
    ".ov.on{display:flex}@media(min-width:600px){.ov{align-items:center}}" +
    ".box{background:#fff;width:100%;max-width:460px;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px;direction:rtl;text-align:right}@media(min-width:600px){.box{border-radius:16px}}" +
    ".hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.hd b{font-size:17px}.x{background:none;border:0;font-size:22px;cursor:pointer;color:#5f6f6b}" +
    "label{display:block;font-weight:600;margin:12px 0 6px}input,select,textarea{width:100%;padding:11px;border:1px solid #dfe7e4;border-radius:10px;font:inherit;background:#fff;color:inherit}textarea{min-height:64px}" +
    ".go{width:100%;margin-top:14px;padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font:inherit;font-weight:700;cursor:pointer}.go:disabled{opacity:.6}" +
    ".it{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid #dfe7e4;border-radius:10px;margin-top:6px}.it img{width:42px;height:42px;object-fit:cover;border-radius:8px}.it input[type=checkbox]{width:auto}.it .q{width:64px;margin-right:auto}" +
    ".op{display:block;border:1.5px solid #dfe7e4;border-radius:12px;padding:10px 12px;margin-top:6px;cursor:pointer;font-weight:400}.op input{width:auto;margin-left:6px}.op small{display:block;color:#5f6f6b;margin-top:2px}" +
    ".tag{font-size:11px;background:#0f766e;color:#fff;border-radius:999px;padding:1px 7px;margin-right:6px}" +
    ".info{font-size:13px;line-height:1.6;background:#e6f4f2;border-radius:10px;padding:9px 11px;margin-top:8px}.info.w{background:#fef3c7;color:#78350f}" +
    ".pv{margin-top:10px;font-size:12px;color:#5f6f6b}.pv summary{cursor:pointer}.pv p{line-height:1.7;margin:6px 0 0}" +
    ".err{color:#b91c1c;margin-top:8px;min-height:1em}.ok{text-align:center;padding:20px 6px}.ok .c{font-size:40px;color:#0f766e}.hide{display:none}";

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  // Invisible anti-bot check: solve the server's small hash puzzle (well under a second).
  function zeroBits(h) {
    var n = 0;
    for (var i = 0; i < h.length; i++) { if (h[i] === 0) { n += 8; continue; } n += Math.clz32(h[i]) - 24; break; }
    return n;
  }
  async function solvePuzzle() {
    var c = await post("/challenge", {});
    var enc = new TextEncoder();
    for (var n = 0; n < 5000000; n++) {
      var h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(c.salt + ":" + n)));
      if (zeroBits(h) >= c.bits) { c.nonce = n; return c; }
    }
    throw new Error("x");
  }
  async function post(path, body) {
    var r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    var d = {};
    try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) throw new Error(d.error || "x");
    return d;
  }

  function mount() {
    if (document.getElementById("bd-return-root")) return;
    var store = "";
    try { store = String(salla.config.get("store.id", "") || ""); } catch (e) {}
    if (!/^[0-9]+$/.test(store)) return;

    var host = el("div", { id: "bd-return-root" });
    (document.getElementById("app") || document.querySelector("main") || document.documentElement).appendChild(host);
    var root = host.attachShadow({ mode: "open" });
    root.appendChild(el("style", { text: CSS }));

    var found = null;
    var ticket = "";
    var btn = el("button", { cls: "btn", id: "bd-return-btn", type: "button", text: "استبدال واسترجاع" });
    var ov = el("div", { cls: "ov", role: "dialog", "aria-modal": "true" });
    var box = el("div", { cls: "box" });
    var close = el("button", { cls: "x", type: "button", "aria-label": "إغلاق", text: "×" });
    box.appendChild(el("div", { cls: "hd" }, [el("b", { text: "استبدال أو استرجاع طلب" }), close]));

    // step 1
    var s1 = el("div");
    var order = el("input", { inputmode: "numeric", placeholder: "رقم الطلب" });
    var phone = el("input", { inputmode: "tel", placeholder: "05xxxxxxxx" });
    var find = el("button", { cls: "go", type: "button", text: "ابحث عن طلبي" });
    var e1 = el("div", { cls: "err" });
    var pv = el("details", { cls: "pv" }, [el("summary", { text: "كيف نتعامل مع بياناتك؟" }), el("p", { text:
      "ما نحفظ اسمك ولا رقم جوالك. رقمك نستخدمه بس عشان نتأكد إن الطلب لك، ونحفظ منه بصمة مشفّرة ما ترجع للرقم. " +
      "نحفظ تفاصيل طلب الإرجاع (رقم الطلب، المنتج، السبب، اختيارك) عشان المتجر يعالجه، وتنحذف تلقائياً بعد سنتين. " +
      "البيانات محفوظة بشكل مشفّر على خوادم في ألمانيا (الاتحاد الأوروبي). " +
      "ما نبيع ولا نشارك بياناتك مع أحد. للاستفسار تواصل مع المتجر أو: mialghamdi707@gmail.com" })]);
    [el("label", { text: "رقم الطلب" }), order, el("label", { text: "رقم الجوال المسجل في الطلب" }), phone, find, e1, pv].forEach(function (n) { s1.appendChild(n); });

    // step 2
    var s2 = el("div", { cls: "hide" });
    var items = el("div");
    var reason = el("select");
    [["size", "المقاس ما ناسب"], ["color", "اللون غير عن المتوقع"], ["defect", "فيه عيب أو تلف"], ["not_as_described", "مو مثل الوصف"], ["wrong_item", "وصلني منتج غلط"], ["changed_mind", "غيرت رأيي"]]
      .forEach(function (o) { reason.appendChild(el("option", { value: o[0], text: o[1] })); });
    var info = el("div", { cls: "info" });
    function opt(v, t, s, tag) {
      var r = el("input", { type: "radio", name: "bdres", value: v });
      var l = el("label", { cls: "op" }, [r, el("b", { text: t })]);
      if (tag) l.appendChild(tag);
      l.appendChild(el("small", { text: s }));
      return l;
    }
    var bonusTag = el("span", { cls: "tag", text: "+10% هدية" });
    var creditOpt = opt("credit", "رصيد في المتجر", "اختياري: رصيد تستخدمه بأي وقت، ومعه هدية فوقه.", bonusTag);
    var opts = el("div", null, [
      opt("exchange", "استبدال", "نرسل لك المقاس أو المنتج اللي تبغاه بدال القديم.", el("span", { cls: "tag", text: "الأسرع" })),
      creditOpt,
      opt("refund", "استرجاع المبلغ", "حقك دائماً: يرجع لك المبلغ بنفس طريقة الدفع خلال 14 يوم من طلبك.")
    ]);
    var note = el("textarea", { maxlength: "500", placeholder: "ملاحظة (اختياري). لا تكتب رقم جوالك أو أي بيانات شخصية" });
    var send = el("button", { cls: "go", type: "button", text: "أرسل الطلب" });
    var e2 = el("div", { cls: "err" });
    [el("label", { text: "وش المنتج اللي تبغى ترجعه أو تبدله؟" }), items, el("label", { text: "السبب" }), reason, info,
      el("label", { text: "وش تفضل؟" }), opts, el("label", { text: "ملاحظة" }), note, send, e2].forEach(function (n) { s2.appendChild(n); });

    // step 3
    var s3 = el("div", { cls: "ok hide" });
    var t3 = el("b", { text: "وصل طلبك" });
    var p3 = el("p");
    [el("div", { cls: "c", text: "✓" }), t3, p3].forEach(function (n) { s3.appendChild(n); });

    [s1, s2, s3].forEach(function (n) { box.appendChild(n); });
    ov.appendChild(box);
    root.appendChild(btn);
    root.appendChild(ov);

    function showInfo() {
      if (!found) return;
      var fault = FAULT.indexOf(reason.value) >= 0;
      var okWin = fault ? found.in_warranty : found.in_window;
      info.className = okWin ? "info" : "info w";
      info.textContent = fault
        ? (okWin ? "المشكلة من المتجر، فما عليك أي تكلفة، ومشمول بالضمان." : "الطلب أقدم من مدة الضمان (سنتين).")
        : (okWin ? "لك حق الإرجاع خلال " + found.window_days + " أيام من استلام الطلب بدون ذكر سبب، بشرط ما يكون المنتج مستخدم. تكلفة شحن الإرجاع عليك إلا إذا المتجر يتحملها."
                 : "انتهت مدة الإرجاع لتغيير الرأي. لو فيه عيب أو وصلك غلط، اختر السبب الصحيح.");
    }
    reason.addEventListener("change", showInfo);
    btn.addEventListener("click", function () { ov.className = "ov on"; });
    close.addEventListener("click", function () { ov.className = "ov"; });
    ov.addEventListener("click", function (ev) { if (ev.target === ov) ov.className = "ov"; });

    find.addEventListener("click", async function () {
      e1.textContent = ""; find.disabled = true;
      try {
        var pow = await solvePuzzle();
        var d = await post("/lookup", { store: store, order: order.value, phone: phone.value, pow: pow });
        found = d;
        ticket = d.ticket || "";
        bonusTag.textContent = "+" + d.bonus_percent + "% هدية";
        // Store credit is offered only on plans that include it.
        creditOpt.className = d.credit_allowed === false ? "op hide" : "op";
        if (d.credit_allowed === false) creditOpt.querySelector("input").checked = false;
        items.textContent = "";
        d.items.forEach(function (it) {
          var cb = el("input", { type: "checkbox", value: it.name });
          if (d.items.length === 1) cb.checked = true;
          var row = el("label", { cls: "it" }, [cb, el("img", { src: it.thumbnail || "", alt: "" }), el("span", { text: it.name })]);
          if (it.quantity > 1) row.appendChild(el("input", { type: "number", cls: "q", min: "1", max: String(it.quantity), value: "1", "aria-label": "الكمية" }));
          items.appendChild(row);
        });
        showInfo();
        s1.className = "hide"; s2.className = "";
      } catch (e) { e1.textContent = ERR[e.message] || "صار خطأ، جرب مرة ثانية."; }
      find.disabled = false;
    });

    send.addEventListener("click", async function () {
      e2.textContent = "";
      var chosen = [];
      items.querySelectorAll(".it").forEach(function (row) {
        var cb = row.querySelector("input[type=checkbox]");
        var q = row.querySelector(".q");
        if (cb.checked) chosen.push({ name: cb.value, qty: q ? Number(q.value) || 1 : 1 });
      });
      if (!chosen.length) { e2.textContent = ERR.no_items; return; }
      var res = opts.querySelector("input:checked");
      if (!res) { e2.textContent = ERR.no_res; return; }
      send.disabled = true;
      try {
        var d = await post("/create", { store: store, order: order.value, phone: phone.value, items: chosen, reason: reason.value, resolution: res.value, note: note.value, ticket: ticket });
        s2.className = "hide"; s3.className = "ok";
        if (d.status === "approved") { t3.textContent = "تمت الموافقة على طلبك"; p3.textContent = "بيتواصل معك المتجر بخطوات إرسال المنتج."; }
        else { p3.textContent = "المتجر بيراجع طلبك ويرد عليك قريب."; }
      } catch (e) { e2.textContent = ERR[e.message] || "صار خطأ، جرب مرة ثانية."; }
      send.disabled = false;
    });
  }

  if (window.salla && salla.onReady) { salla.onReady(mount); }
  else if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", mount); }
  else { mount(); }
  setTimeout(mount, 2000);
})();
