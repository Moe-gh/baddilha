// Baddilha storefront snippet: a "استبدال واسترجاع" button that opens the return form
// inside the store itself, in a Shadow DOM modal.
(function () {
  var API = "https://yxdogydhntxmjdnedrew.supabase.co/functions/v1/baddilha/api";
  var FAULT = ["defect", "not_as_described", "wrong_item"];
  var ERR = {
    order_not_found: "لم نجد طلبًا بهذين الرقمين. تأكد من رقم الطلب ورقم الجوال.",
    store_not_found: "الخدمة غير مفعلة في هذا المتجر.",
    too_many: "محاولات كثيرة، حاول مجددًا بعد قليل.",
    no_items: "اختر منتجًا واحدًا على الأقل.",
    no_res: "اختر ما تفضله: استبدال أو رصيد أو استرجاع.",
    out_of_window: "انتهت مدة الإرجاع لهذا السبب. إذا كان في المنتج عيب فاختر «فيه عيب أو تلف».",
    invalid_input: "بعض البيانات ناقصة.",
    challenge_failed: "انتهت صلاحية الجلسة، ابحث عن طلبك مرة أخرى.",
    limit_reached: "استقبال طلبات الإرجاع الإلكترونية متوقف مؤقتًا في هذا المتجر. تواصل مع المتجر مباشرة، وحقك في الإرجاع محفوظ.",
    already_requested: "سبق تقديم طلب إرجاع لهذه الكمية. يمكنك متابعته من «طلباتك السابقة» في الأعلى.",
    order_limit: "بلغ هذا الطلب الحد الأعلى من طلبات الإرجاع. تواصل مع المتجر مباشرة.",
    order_not_ready: "لم يصلك الطلب بعد. يمكنك طلب الإرجاع من هنا بعد استلامه.",
    order_closed: "هذا الطلب ملغى أو مسترجع، فلا يمكن طلب إرجاعه. للاستفسار تواصل مع المتجر.",
    wanted_required: "اكتب المقاس أو المنتج البديل الذي تريده.",
    pick_required: "اختر البديل لكل منتج.",
    variant_out: "نفد البديل الذي اخترته قبل قليل. اختر غيره من القائمة.",
    photo_required: "أرفق صورة توضح المشكلة ليتمكن المتجر من مراجعة طلبك.",
    bad_photo: "تعذرت قراءة الصورة. جرّب صورة أخرى."
  };
  var ST = { pending: ["قيد المراجعة", "p"], approved: ["مقبول", "a"], rejected: ["مرفوض", "r"], completed: ["مكتمل", "c"] };
  var RS = { exchange: "استبدال", credit: "رصيد في المتجر", refund: "استرجاع المبلغ" };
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
    ".tr{border:1px solid #dfe7e4;border-radius:12px;padding:10px 12px;margin-top:8px;line-height:1.7}.tr .h{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:#5f6f6b}" +
    ".st{font-size:12px;font-weight:700;border-radius:999px;padding:1px 9px}.st.p{background:#fef3c7;color:#78350f}.st.a{background:#dcfce7;color:#166534}.st.r{background:#fee2e2;color:#991b1b}.st.c{background:#e0e7ff;color:#3730a3}" +
    ".tr .m{font-size:13px;background:#f5f8f7;border-radius:8px;padding:7px 9px;margin-top:6px;white-space:pre-line}.it.off{opacity:.55}.it.off small{color:#b45309}.pk{margin-bottom:8px}.pk small{display:block;color:#5f6f6b;margin-bottom:4px}.sec{font-weight:700;margin:4px 0 0}" +
    ".back{background:none;border:0;color:#0f766e;font:inherit;font-weight:600;cursor:pointer;padding:0;margin-bottom:6px}.ph{display:flex;gap:8px;flex-wrap:wrap}.ph span{position:relative}.ph img{width:64px;height:64px;object-fit:cover;border-radius:8px;display:block}.ph button{position:absolute;top:-6px;left:-6px;width:22px;height:22px;border:0;border-radius:50%;background:#16302b;color:#fff;cursor:pointer;line-height:1}.lnk{color:#0f766e;font-weight:600}.err{color:#b91c1c;margin-top:8px;min-height:1em}.ok{text-align:center;padding:20px 6px}.ok .c{font-size:40px;color:#0f766e}.hide{display:none}";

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

  // Arabic day count: يوم، يومين، 7 أيام، 14 يومًا.
  function days(n) { return n === 1 ? "يوم" : n === 2 ? "يومين" : n + (n % 100 >= 3 && n % 100 <= 10 ? " أيام" : n % 100 >= 11 ? " يومًا" : " يوم"); }
  function label(i) { return i.name + (i.options ? " (" + i.options + ")" : "") + (i.quantity > 1 ? " × " + i.quantity : ""); }
  // Redraw the picture smaller as JPEG: quick to send, and the copy carries no location data.
  function shrink(file) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("bad_photo")); };
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var d = "";
        [0.8, 0.6, 0.4].some(function (q) { d = c.toDataURL("image/jpeg", q); return d.length < 1200000; });
        d.indexOf("data:image/jpeg") === 0 ? ok(d) : no(new Error("bad_photo"));
      };
      img.src = url;
    });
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
      "لا نحفظ اسمك ولا رقم جوالك. نستخدم رقمك للتأكد من أن الطلب لك، ونحفظ منه بصمة مشفّرة تكشف الإرجاع المتكرر. " +
      "نحفظ تفاصيل طلب الإرجاع (رقم الطلب، المنتج، السبب، اختيارك) ليعالجه المتجر، وتُحذف تلقائيًا بعد سنتين. " +
      "يرى المتجر عدد طلبات الإرجاع التي قدمتها لديه فقط. " +
      "الصور التي ترفقها لا يراها إلا المتجر، وتُحذف بعد 90 يومًا من إغلاق الطلب. " +
      "البيانات محفوظة بشكل مشفّر على خوادم في ألمانيا (الاتحاد الأوروبي). " +
      "نرسل لك تحديثات طلب الإرجاع على بريدك الإلكتروني المسجل في المتجر، ونقرؤه من المتجر وقت الإرسال. لا نحفظه في قاعدة بياناتنا، لكن نسخة الرسالة تبقى في بريد بدلها المرسل (Gmail). " +
      "لا نبيع بياناتك ولا نشاركها لأغراض التسويق. للاستفسار تواصل مع المتجر أو: mialghamdi707@gmail.com" })]);
    [el("p", { cls: "pv", text: "افتح طلب إرجاع جديد أو تابع طلبًا سابقًا برقم طلبك ورقم جوالك." }), el("label", { text: "رقم الطلب" }), order, el("label", { text: "رقم الجوال المسجل في الطلب" }), phone, find, e1, pv].forEach(function (n) { s1.appendChild(n); });

    // step 2: earlier requests on this order (tracking), then the new-request form
    var s2 = el("div", { cls: "hide" });
    var track = el("div");
    var form = el("div");
    var stop = el("div", { cls: "info w hide", text: ERR.limit_reached });
    var items = el("div");
    var reason = el("select");
    [["size", "المقاس غير مناسب"], ["color", "اللون مختلف عن المتوقع"], ["defect", "فيه عيب أو تلف"], ["not_as_described", "لا يطابق الوصف"], ["wrong_item", "وصلني منتج خاطئ"], ["changed_mind", "غيرت رأيي"]]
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
    var creditOpt = opt("credit", "رصيد في المتجر", "اختياري: رصيد تستخدمه في أي وقت، مع هدية إضافية.", bonusTag);
    var opts = el("div", null, [
      opt("exchange", "استبدال", "نرسل لك المقاس أو المنتج الذي تريده بدلًا من القديم.", el("span", { cls: "tag", text: "الأسرع" })),
      creditOpt,
      opt("refund", "استرجاع المبلغ", "حقك دائمًا: يعود إليك المبلغ بطريقة الدفع نفسها خلال 14 يومًا من طلبك.")
    ]);
    var wanted = el("input", { maxlength: "200", placeholder: "مثال: القميص نفسه بمقاس L" });
    var picks = el("div");
    var typedBox = el("div", null, [el("small", { cls: "pv", text: "اكتب البديل الذي تريده:" }), wanted]);
    var wantedBox = el("div", { cls: "hide" }, [el("label", { text: "ما البديل الذي تريده؟" }), picks, typedBox]);
    var choices = {}, turn = 0; // choices: item id -> sizes/colours the store has for that product
    var photos = [];
    var pick = el("input", { type: "file", accept: "image/*", multiple: "" });
    var thumbs = el("div", { cls: "ph" });
    var photoLabel = el("label", { text: "صور" });
    var photoBox = el("div", null, [photoLabel, thumbs, pick]);
    var back = el("button", { cls: "back", type: "button", text: "→ البحث عن طلب آخر" });
    var note = el("textarea", { maxlength: "500", placeholder: "ملاحظة (اختيارية). لا تكتب رقم جوالك أو أي بيانات شخصية" });
    var send = el("button", { cls: "go", type: "button", text: "أرسل الطلب" });
    var e2 = el("div", { cls: "err" });
    [el("label", { text: "ما المنتج الذي تريد إرجاعه أو استبداله؟" }), items, el("label", { text: "السبب" }), reason, info,
      photoBox, el("label", { text: "ماذا تفضل؟" }), opts, wantedBox, el("label", { text: "ملاحظة" }), note, send, e2].forEach(function (n) { form.appendChild(n); });
    [back, track, stop, form].forEach(function (n) { s2.appendChild(n); });

    // step 3
    var s3 = el("div", { cls: "ok hide" });
    var t3 = el("b", { text: "وصل طلبك" });
    var p3 = el("p");
    var r3 = el("p", { cls: "pv" });
    var again = el("button", { cls: "go", type: "button", text: "متابعة طلباتي" });
    [el("div", { cls: "c", text: "✓" }), t3, p3, r3, again].forEach(function (n) { s3.appendChild(n); });

    [s1, s2, s3].forEach(function (n) { box.appendChild(n); });
    ov.appendChild(box);
    root.appendChild(btn);
    root.appendChild(ov);

    function fmtDate(iso) { try { return new Date(iso).toLocaleDateString("ar-SA", { day: "numeric", month: "long" }); } catch (e) { return ""; } }
    function showTrack(list) {
      track.textContent = "";
      if (!list || !list.length) return;
      track.appendChild(el("div", { cls: "sec", text: "طلباتك السابقة على هذا الطلب" }));
      list.forEach(function (r) {
        var st = ST[r.status] || [r.status, "p"];
        var box = el("div", { cls: "tr" }, [
          el("div", { cls: "h" }, [el("span", { text: "رقم المتابعة " + r.ref + " · " + fmtDate(r.created_at) }), el("span", { cls: "st " + st[1], text: st[0] })]),
          el("div", { text: r.items.map(label).join("، ") + " · " + (RS[r.resolution] || "") + (r.wanted ? ": " + r.wanted : "") })
        ]);
        var msg = r.status === "pending" ? "المتجر يراجع طلبك." : r.status === "approved" ? (r.instructions ? "خطوات إرسال المنتج:\n" + r.instructions : "سيتواصل معك المتجر لتوضيح خطوات إرسال المنتج.")
          : r.status === "rejected" ? "لم يتم قبول الطلب. للاستفسار تواصل مع المتجر." : "اكتمل الطلب.";
        box.appendChild(el("div", { cls: "m", text: msg }));
        if (r.label) {
          var l = el("div", { cls: "m", text: "شحنة الإرجاع جاهزة" + (r.label.courier ? " مع " + r.label.courier : "") + (r.label.number ? "، رقمها " + r.label.number : "") + ". " });
          if (r.label.link && /^https:\/\//.test(r.label.link)) l.appendChild(el("a", { cls: "lnk", href: r.label.link, target: "_blank", rel: "noopener", text: "تتبع الشحنة" }));
          box.appendChild(l);
        }
        if (r.refund) box.appendChild(el("div", { cls: "m", text: "أُعيد إليك " + r.refund.amount + " ريال بطريقة الدفع نفسها. قد يستغرق البنك بضعة أيام." }));
        if (r.credit) box.appendChild(el("div", { cls: "m", text: "رصيدك " + r.credit.amount + " ريال" + (r.credit.code ? ". رمز الخصم: " + r.credit.code + "\nاستخدمه مرة واحدة قبل " + r.credit.expires + "، وإذا كان طلبك أقل من الرصيد فلا يُعاد الباقي." : " أُضيف إلى محفظتك في المتجر.") }));
        if (r.merchant_note) box.appendChild(el("div", { cls: "m", text: "ملاحظة المتجر: " + r.merchant_note }));
        track.appendChild(box);
      });
      if (found && found.can_create) track.appendChild(el("div", { cls: "sec", text: "طلب جديد", style: "margin-top:14px" }));
    }
    function showInfo() {
      if (!found) return;
      var fault = FAULT.indexOf(reason.value) >= 0;
      var okWin = fault ? found.in_warranty : found.in_window;
      info.className = okWin ? "info" : "info w";
      info.textContent = fault
        ? (okWin ? "المشكلة من المتجر، فلا تتحمل أي تكلفة، والمنتج مشمول بالضمان." : "الطلب أقدم من مدة الضمان (سنتين).")
        : (okWin ? "لك حق الإرجاع خلال " + days(found.window_days) + " من استلام الطلب بدون ذكر سبب، بشرط ألا يكون المنتج مستخدمًا. تتحمل أنت تكلفة شحن الإرجاع إلا إذا تحملها المتجر."
                 : "انتهت مدة الإرجاع لتغيير الرأي. إذا كان في المنتج عيب أو وصلك منتج خاطئ، فاختر السبب الصحيح.");
      photoLabel.textContent = fault ? (found.require_photos ? "صورة توضح المشكلة (مطلوبة، حتى 3 صور)" : "صور توضح المشكلة (يُفضّل إرفاقها، حتى 3 صور)") : "صور (اختيارية، حتى 3 صور)";
    }
    function showThumbs() {
      thumbs.textContent = "";
      photos.forEach(function (p, n) {
        var rm = el("button", { type: "button", "aria-label": "حذف الصورة", text: "×" });
        rm.addEventListener("click", function () { photos.splice(n, 1); showThumbs(); });
        thumbs.appendChild(el("span", null, [el("img", { src: p.data, alt: "صورة مرفقة" }), rm]));
      });
      pick.className = photos.length >= 3 ? "hide" : "";
    }
    pick.addEventListener("change", async function () {
      e2.textContent = "";
      var files = Array.prototype.slice.call(pick.files || [], 0, 3 - photos.length);
      for (var n = 0; n < files.length; n++) {
        try { photos.push({ data: await shrink(files[n]), id: null }); } catch (e) { e2.textContent = ERR.bad_photo; }
      }
      pick.value = ""; showThumbs();
    });
    function isExchange() { var r = opts.querySelector("input:checked"); return !!r && r.value === "exchange"; }
    // The free-text box shows only when something has no list, or the customer wants something else.
    function showTyped() {
      var all = Array.prototype.slice.call(picks.querySelectorAll("select"));
      var need = !all.length || picks.getAttribute("data-rest") === "1" || all.some(function (s) { return s.value === "other"; });
      typedBox.className = need ? "" : "hide";
    }
    // For an exchange, list what each checked product comes in; sold-out ones can't be picked.
    async function showPicks() {
      wantedBox.className = isExchange() ? "" : "hide";
      if (!isExchange()) return;
      var mine = ++turn, rows = [], old = {};
      items.querySelectorAll(".it input[type=checkbox]").forEach(function (cb) {
        if (cb.checked && !cb.disabled) rows.push(found.items.filter(function (i) { return i.id === cb.value; })[0]);
      });
      picks.querySelectorAll("select").forEach(function (s) { old[s.getAttribute("data-id")] = s.value; });
      var need = rows.filter(function (i) { return i.options && !choices[i.id]; }).map(function (i) { return i.id; });
      if (need.length) {
        picks.textContent = "جارٍ جلب الخيارات المتوفرة…"; typedBox.className = "hide"; send.disabled = true;
        var d = {};
        try { d = (await post("/options", { store: store, order: order.value, phone: phone.value, ticket: ticket, items: need })).options || {}; } catch (e) { d = {}; }
        if (mine !== turn) return;
        need.forEach(function (id) { choices[id] = d[id] || []; });
        send.disabled = false;
      }
      picks.textContent = "";
      var rest = !rows.length;
      rows.forEach(function (i) {
        var list = choices[i.id] || [];
        if (!list.length) { rest = true; return; }
        var s = el("select", { "data-id": i.id, "aria-label": "البديل عن " + label({ name: i.name, options: i.options }) });
        s.appendChild(el("option", { value: "", text: "اختر" }));
        list.forEach(function (v) {
          var o = el("option", { value: String(v.id), text: v.name + (v.available ? "" : " (نفد)") });
          if (!v.available) o.disabled = true;
          s.appendChild(o);
        });
        s.appendChild(el("option", { value: "other", text: "منتج آخر (اكتبه)" }));
        var was = old[i.id];
        if (was && Array.prototype.some.call(s.options, function (o) { return o.value === was && !o.disabled; })) s.value = was;
        s.addEventListener("change", showTyped);
        picks.appendChild(el("div", { cls: "pk" }, [el("small", { text: "البديل عن " + label({ name: i.name, options: i.options }) }), s]));
      });
      picks.setAttribute("data-rest", rest ? "1" : "");
      showTyped();
    }
    opts.addEventListener("change", showPicks);
    items.addEventListener("change", showPicks);
    // Back to the search step, with the form emptied; the order and phone stay typed.
    function restart() {
      photos = []; showThumbs(); note.value = ""; wanted.value = ""; wantedBox.className = "hide";
      turn++; choices = {}; picks.textContent = ""; send.disabled = false;
      opts.querySelectorAll("input").forEach(function (x) { x.checked = false; });
      e1.textContent = ""; e2.textContent = ""; found = null; ticket = "";
      s3.className = "ok hide"; s2.className = "hide"; s1.className = "";
    }
    back.addEventListener("click", restart);
    again.addEventListener("click", function () { restart(); find.click(); });
    reason.addEventListener("change", showInfo);
    btn.addEventListener("click", function () { ov.className = "ov on"; });
    function hide() { ov.className = "ov"; if (s3.className === "ok") restart(); }
    close.addEventListener("click", hide);
    ov.addEventListener("click", function (ev) { if (ev.target === ov) hide(); });

    find.addEventListener("click", async function () {
      e1.textContent = ""; find.disabled = true;
      try {
        var pow = await solvePuzzle();
        var d = await post("/lookup", { store: store, order: order.value, phone: phone.value, pow: pow });
        found = d;
        ticket = d.ticket || "";
        bonusTag.textContent = "+" + d.bonus_percent + "% هدية";
        bonusTag.className = d.bonus_percent > 0 ? "tag" : "hide";
        creditOpt.querySelector("small").textContent = d.bonus_percent > 0 ? "اختياري: رصيد تستخدمه في طلب آخر، مع هدية إضافية." : "اختياري: رصيد تستخدمه في طلب آخر.";
        // Store credit is offered only on plans that include it.
        creditOpt.className = d.credit_allowed === false ? "op hide" : "op";
        if (d.credit_allowed === false) creditOpt.querySelector("input").checked = false;
        showTrack(d.requests);
        // Units that already have a request can't be requested again; the customer follows that one.
        var free = d.items.filter(function (it) { return it.quantity > 0; });
        stop.className = "info w";
        if (!d.can_create) stop.textContent = ERR[d.block] || ERR.limit_reached;
        else if (!free.length) { stop.className = "info"; stop.textContent = d.items.length ? "سبق تقديم طلبات إرجاع لكل منتجات هذا الطلب. تابعها في الأعلى." : "لا توجد في هذا الطلب منتجات قابلة للإرجاع."; }
        else stop.className = "info w hide";
        form.className = !d.can_create || !free.length ? "hide" : "";
        items.textContent = "";
        d.items.forEach(function (it) {
          var off = it.quantity < 1;
          var cb = el("input", { type: "checkbox", value: it.id });
          if (off) cb.disabled = true;
          else if (free.length === 1) cb.checked = true;
          var name = el("span", { text: it.name });
          if (it.options) name.appendChild(el("small", { text: " (" + it.options + ")" }));
          if (off) name.appendChild(el("small", { text: " سبق طلب إرجاعه" }));
          var kids = [cb];
          if (it.thumbnail) kids.push(el("img", { src: it.thumbnail, alt: "" }));
          kids.push(name);
          var row = el("label", { cls: off ? "it off" : "it" }, kids);
          if (it.quantity > 1) row.appendChild(el("input", { type: "number", cls: "q", min: "1", max: String(it.quantity), value: "1", "aria-label": "الكمية" }));
          items.appendChild(row);
        });
        showInfo();
        s1.className = "hide"; s2.className = "";
      } catch (e) { e1.textContent = ERR[e.message] || "حدث خطأ، حاول مرة أخرى."; }
      find.disabled = false;
    });

    send.addEventListener("click", async function () {
      e2.textContent = "";
      var chosen = [];
      items.querySelectorAll(".it").forEach(function (row) {
        var cb = row.querySelector("input[type=checkbox]");
        var q = row.querySelector(".q");
        if (cb.checked && !cb.disabled) chosen.push({ id: cb.value, qty: q ? Number(q.value) || 1 : 1 });
      });
      if (!chosen.length) { e2.textContent = ERR.no_items; return; }
      var res = opts.querySelector("input:checked");
      if (!res) { e2.textContent = ERR.no_res; return; }
      var swaps = [], other = "";
      if (res.value === "exchange") {
        var sel = Array.prototype.slice.call(picks.querySelectorAll("select"));
        if (sel.some(function (s) { return !s.value; })) { e2.textContent = ERR.pick_required; return; }
        swaps = sel.filter(function (s) { return s.value !== "other"; }).map(function (s) { return { id: s.getAttribute("data-id"), variant: Number(s.value) }; });
        if (typedBox.className !== "hide") {
          other = wanted.value.trim();
          if (!other) { e2.textContent = ERR.wanted_required; return; }
        }
      }
      if (FAULT.indexOf(reason.value) >= 0 && found.require_photos && !photos.length) { e2.textContent = ERR.photo_required; return; }
      send.disabled = true;
      try {
        for (var n = 0; n < photos.length; n++) {
          if (photos[n].id) continue; // already sent in an earlier try
          send.textContent = "جارٍ رفع الصور…";
          photos[n].id = (await post("/photo", { store: store, order: order.value, phone: phone.value, ticket: ticket, data: photos[n].data.split(",")[1] })).id;
        }
        send.textContent = "جارٍ إرسال طلبك…";
        var d = await post("/create", { store: store, order: order.value, phone: phone.value, items: chosen, reason: reason.value, resolution: res.value, wanted: other, picks: swaps, photos: photos.map(function (p) { return p.id; }), note: note.value, ticket: ticket });
        s2.className = "hide"; s3.className = "ok";
        var byMail = d.notifies ? "، وسنرسلها إلى بريدك الإلكتروني المسجل في المتجر." : ".";
        if (d.status === "approved") { t3.textContent = "تمت الموافقة على طلبك"; p3.textContent = "تجد خطوات إرسال المنتج في صفحة متابعة الطلب" + byMail; }
        else { t3.textContent = "وصل طلبك"; p3.textContent = "سيراجع المتجر طلبك، وستجد النتيجة في صفحة متابعة الطلب" + byMail; }
        r3.textContent = d.ref ? "رقم المتابعة: " + d.ref + ". يمكنك متابعة طلبك من الزر نفسه برقم طلبك ورقم جوالك." : "";
      } catch (e) {
        if (e.message === "challenge_failed") { restart(); e1.textContent = ERR.challenge_failed; }
        else if (e.message === "variant_out") { choices = {}; await showPicks(); e2.textContent = ERR.variant_out; }
        else e2.textContent = ERR[e.message] || "حدث خطأ، حاول مرة أخرى.";
      }
      send.disabled = false; send.textContent = "أرسل الطلب";
    });
  }

  if (window.salla && salla.onReady) { salla.onReady(mount); }
  else if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", mount); }
  else { mount(); }
  setTimeout(mount, 2000);
})();
