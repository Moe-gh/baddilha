// Baddilha storefront snippet: a "استبدال واسترجاع" button that opens the return form
// inside the store itself, in a Shadow DOM modal.
(function () {
  var API = "https://yxdogydhntxmjdnedrew.supabase.co/functions/v1/baddilha/api";
  // Run every call in Frankfurt: Salla only accepts this app's tokens from there (app access policy).
  var REGION = "?forceFunctionRegion=eu-central-1";
  var FAULT = ["defect", "not_as_described", "wrong_item"];
  var ERR = {
    order_not_found: "لم نجد طلبًا بهذين الرقمين. تأكد من رقم الطلب ورقم الجوال.",
    store_not_found: "الخدمة غير مفعلة في هذا المتجر.",
    too_many: "محاولات كثيرة. انتظر قليلًا (قد يصل إلى ساعة) ثم حاول مجددًا.",
    no_items: "اختر منتجًا واحدًا على الأقل.",
    no_res: "اختر ما تفضله: استبدال أو رصيد أو استرجاع.",
    out_of_window: "انتهت مدة الإرجاع لهذا السبب. للاستفسار تواصل مع المتجر.",
    invalid_input: "بعض البيانات ناقصة.",
    challenge_failed: "انتهت صلاحية الجلسة، ابحث عن طلبك مرة أخرى.",
    limit_reached: "استقبال طلبات الإرجاع الإلكترونية متوقف مؤقتًا في هذا المتجر. تواصل مع المتجر مباشرة، وحقك في الإرجاع محفوظ.",
    already_requested: "سبق تقديم طلب إرجاع لهذه الكمية. يمكنك متابعته من «طلباتك السابقة» في الأعلى.",
    order_limit: "بلغ هذا الطلب الحد الأعلى من طلبات الإرجاع. تواصل مع المتجر مباشرة.",
    order_not_ready: "لم يصلك الطلب بعد. يمكنك طلب الإرجاع من هنا بعد استلامه.",
    order_unpaid: "لم يكتمل دفع هذا الطلب، فلا يمكن طلب إرجاعه.",
    retry: "تعذر التحقق من طلبك الآن. حاول مرة أخرى بعد قليل.",
    order_closed: "هذا الطلب ملغى أو مسترجع، فلا يمكن طلب إرجاعه. للاستفسار تواصل مع المتجر.",
    wanted_required: "اكتب المقاس أو المنتج البديل الذي تريده.",
    pick_required: "اختر البديل لكل منتج.",
    variant_out: "نفد البديل الذي اخترته قبل قليل. اختر غيره من القائمة.",
    photo_required: "أرفق صورة توضح المشكلة ليتمكن المتجر من مراجعة طلبك.",
    bad_photo: "تعذرت قراءة الصورة. جرّب صورة أخرى.",
    item_excluded: "هذا المنتج لا يُرجَع إلا إذا كان فيه عيب أو وصلك خطأ.",
    too_late: "تغيّرت حالة الطلب قبل قليل. ابحث عن طلبك مرة أخرى لترى الجديد.",
    bad_tracking: "رقم الشحنة غير صحيح. اكتبه بالأرقام والحروف الإنجليزية فقط."
  };
  // English for storefronts shown in another language. Texts are looked up by their Arabic form, so a
  // missing one still shows in Arabic.
  var AR = true;
  var EN = {
    "لم نجد طلبًا بهذين الرقمين. تأكد من رقم الطلب ورقم الجوال.": "We couldn't find an order with these details. Check the order number and mobile number.",
    "الخدمة غير مفعلة في هذا المتجر.": "This service isn't active in this store.",
    "محاولات كثيرة. انتظر قليلًا (قد يصل إلى ساعة) ثم حاول مجددًا.": "Too many attempts. Please wait a while (up to an hour) and try again.",
    "اختر منتجًا واحدًا على الأقل.": "Choose at least one product.",
    "اختر ما تفضله: استبدال أو رصيد أو استرجاع.": "Choose what you prefer: exchange, store credit or refund.",
    "انتهت مدة الإرجاع لهذا السبب. للاستفسار تواصل مع المتجر.": "The return period for this reason has ended. Please contact the store with any questions.",
    "بعض البيانات ناقصة.": "Some details are missing.",
    "انتهت صلاحية الجلسة، ابحث عن طلبك مرة أخرى.": "Your session has expired. Please find your order again.",
    "استقبال طلبات الإرجاع الإلكترونية متوقف مؤقتًا في هذا المتجر. تواصل مع المتجر مباشرة، وحقك في الإرجاع محفوظ.": "This store isn't taking online return requests right now. Please contact the store directly; your right to return is not affected.",
    "سبق تقديم طلب إرجاع لهذه الكمية. يمكنك متابعته من «طلباتك السابقة» في الأعلى.": "A return was already requested for this quantity. You can follow it above.",
    "بلغ هذا الطلب الحد الأعلى من طلبات الإرجاع. تواصل مع المتجر مباشرة.": "This order has reached the maximum number of return requests. Please contact the store directly.",
    "لم يصلك الطلب بعد. يمكنك طلب الإرجاع من هنا بعد استلامه.": "This order hasn't reached you yet. You can request a return here once you receive it.",
    "هذا الطلب ملغى أو مسترجع، فلا يمكن طلب إرجاعه. للاستفسار تواصل مع المتجر.": "This order was cancelled or refunded, so it can't be returned. Please contact the store with any questions.",
    "اكتب المقاس أو المنتج البديل الذي تريده.": "Write the size or replacement you want.",
    "اختر البديل لكل منتج.": "Choose a replacement for each product.",
    "نفد البديل الذي اخترته قبل قليل. اختر غيره من القائمة.": "The replacement you chose has just sold out. Please choose another.",
    "أرفق صورة توضح المشكلة ليتمكن المتجر من مراجعة طلبك.": "Attach a photo of the problem so the store can review your request.",
    "تعذرت قراءة الصورة. جرّب صورة أخرى.": "We couldn't read this photo. Please try another one.",
    "هذا المنتج لا يُرجَع إلا إذا كان فيه عيب أو وصلك خطأ.": "This product can only be returned if it is faulty or was sent by mistake.",
    "تغيّرت حالة الطلب قبل قليل. ابحث عن طلبك مرة أخرى لترى الجديد.": "This request has just been updated. Find your order again to see the latest status.",
    "رقم الشحنة غير صحيح. اكتبه بالأرقام والحروف الإنجليزية فقط.": "This tracking number isn't valid. Use English letters and numbers only.",
    "حدث خطأ، حاول مرة أخرى.": "Something went wrong. Please try again.",
    "لم يكتمل دفع هذا الطلب، فلا يمكن طلب إرجاعه.": "Payment for this order isn't complete, so it can't be returned.",
    "تعذر التحقق من طلبك الآن. حاول مرة أخرى بعد قليل.": "We couldn't check your order right now. Please try again in a little while.",
    "حقك دائمًا: يتواصل معك المتجر ليعيد إليك المبلغ خلال 14 يومًا من طلبك.": "Always your right: the store contacts you to return your money within 14 days of your request.",
    " يُستخدم مرة واحدة، ولا يُعاد ما يتبقى منه.": " It is used once, and any unused amount is not returned.",
    "استلم المتجر المنتج، وسيكمل طلبك بعد فحصه.": "The store received the product and will complete your request after checking it.",
    "إذا اختلف السعر فسيتواصل معك المتجر بشأن الفرق.": "If the price differs, the store will contact you about the difference.",
    "جارٍ البحث…": "Searching…",
    "قيد المراجعة": "Under review", "مقبول": "Accepted", "مرفوض": "Declined", "مكتمل": "Completed", "ملغى": "Cancelled", "تم الاستلام": "Received",
    "اكتب رقم الطلب ورقم الجوال المسجل فيه.": "Enter your order number and the mobile number on the order.",
    "استبدال": "Exchange", "رصيد في المتجر": "Store credit", "استرجاع المبلغ": "Refund",
    "استبدال واسترجاع": "Returns & exchanges", "إغلاق": "Close", "استبدال أو استرجاع طلب": "Return or exchange an order",
    "رقم الطلب": "Order number", "ابحث عن طلبي": "Find my order", "رقم الجوال المسجل في الطلب": "Mobile number on the order",
    "افتح طلب إرجاع جديد أو تابع طلبًا سابقًا برقم طلبك ورقم جوالك.": "Start a new return or follow an earlier one with your order number and mobile number.",
    "كيف نتعامل مع بياناتك؟": "How do we handle your data?",
    "المقاس غير مناسب": "Wrong size or fit", "اللون مختلف عن المتوقع": "Colour differs from what I expected", "فيه عيب أو تلف": "Faulty or damaged", "لا يطابق الوصف": "Not as described", "وصلني منتج خاطئ": "I received the wrong product", "غيرت رأيي": "I changed my mind",
    "نرسل لك المقاس أو المنتج الذي تريده بدلًا من القديم.": "We send you the size or product you want instead.", "الأسرع": "Fastest",
    "حقك دائمًا: يعود إليك المبلغ بطريقة الدفع نفسها خلال 14 يومًا من طلبك.": "Always your right: your money is returned to the same payment method within 14 days of your request.",
    "اختياري: رصيد تستخدمه في طلب آخر، مع هدية إضافية.": "Optional: credit for another order, with an extra gift.", "اختياري: رصيد تستخدمه في طلب آخر.": "Optional: credit for another order.", "اختياري: رصيد بقيمة ما دفعته للمنتج.": "Optional: credit for what you paid for the product.", " يصلك بعد ما يستلم المتجر المنتج.": " You get it once the store receives the product.", " صالح سنة، ويُستخدم مرة واحدة، ولا يُعاد ما يتبقى منه.": " Valid for a year, used once, and any remainder is not returned.",
    "مثال: المنتج نفسه بمقاس L": "Example: the same product in size L", "اكتب البديل الذي تريده:": "Write the replacement you want:", "ما البديل الذي تريده؟": "Which replacement would you like?",
    "→ البحث عن طلب آخر": "← Find another order", "ملاحظة (اختيارية). لا تكتب رقم جوالك أو أي بيانات شخصية": "Note (optional). Don't include your mobile number or personal details",
    "أرسل الطلب": "Send request", "ما المنتج الذي تريد إرجاعه أو استبداله؟": "Which product do you want to return or exchange?", "السبب": "Reason", "ماذا تفضل؟": "What would you prefer?", "ملاحظة": "Note",
    "متابعة طلباتي": "Follow my requests", "طلباتك السابقة على هذا الطلب": "Your earlier requests for this order", "طلب جديد": "New request",
    "المتجر يراجع طلبك.": "The store is reviewing your request.", "سيتواصل معك المتجر لتوضيح خطوات إرسال المنتج.": "The store will contact you about how to send the product back.",
    "لم يتم قبول الطلب. للاستفسار تواصل مع المتجر.": "This request wasn't accepted. Please contact the store with any questions.", "اكتمل الطلب.": "This request is complete.", "ألغيت هذا الطلب.": "You cancelled this request.",
    "تتبع الشحنة": "Track shipment", "إلغاء طلب الإرجاع": "Cancel return request", "اضغط مرة أخرى لتأكيد الإلغاء": "Press again to confirm cancelling", "طباعة ورقة الإرجاع": "Print return slip",
    "أرسلت المنتج؟ أضف رقم الشحنة ليتابعها المتجر:": "Sent the product? Add the tracking number so the store can follow it:", "رقم الشحنة": "Tracking number", "شركة الشحن (اختياري)": "Courier (optional)", "الشركة": "Courier", "حفظ رقم الشحنة": "Save tracking number",
    "الطلب أقدم من مدة الضمان (سنتين).": "This order is older than the warranty period (two years).", "المشكلة من المتجر، فلا تتحمل أي تكلفة، والمنتج مشمول بالضمان.": "This is the store's responsibility: you pay nothing and the product is under warranty.",
    "انتهت مدة الإرجاع لتغيير الرأي. إذا كان في المنتج عيب أو وصلك منتج خاطئ، فاختر السبب الصحيح.": "The period for change-of-mind returns has ended. If the product is faulty or wrong, choose the correct reason.",
    "صورة توضح المشكلة (مطلوبة، حتى 3 صور)": "Photo of the problem (required, up to 3)", "صور توضح المشكلة (يُفضّل إرفاقها، حتى 3 صور)": "Photos of the problem (recommended, up to 3)", "صور (اختيارية، حتى 3 صور)": "Photos (optional, up to 3)",
    "صور": "Photos", "إضافة صور": "Add photos", "حذف الصورة": "Remove photo", "صورة مرفقة": "Attached photo", "جارٍ جلب الخيارات المتوفرة…": "Loading available options…", "اختر": "Choose", "منتج آخر (اكتبه)": "Something else (write it)",
    "سبق تقديم طلبات إرجاع لكل منتجات هذا الطلب. تابعها في الأعلى.": "Returns were already requested for everything in this order. Follow them above.", "لا توجد في هذا الطلب منتجات قابلة للإرجاع.": "Nothing in this order can be returned.",
    "الكمية": "Quantity", " سبق طلب إرجاعه": " Already requested", " لا يُرجَع إلا لعيب أو خطأ": " Returnable only if faulty or wrong", "جارٍ رفع الصور…": "Uploading photos…", "جارٍ إرسال طلبك…": "Sending your request…",
    "تم قبول طلب الإرجاع": "Your request is accepted", "استلمنا طلب الإرجاع": "We received your request"
  };
  function T(x) { return AR ? x : (Object.prototype.hasOwnProperty.call(EN, x) ? EN[x] : x); }
  function L(ar, en) { return AR ? ar : en; }
  var ST = { pending: ["قيد المراجعة", "p"], approved: ["مقبول", "a"], rejected: ["مرفوض", "r"], completed: ["مكتمل", "c"], cancelled: ["ملغى", "z"] };
  var RS = { exchange: "استبدال", credit: "رصيد في المتجر", refund: "استرجاع المبلغ" };
  var CSS = ":host{all:initial}*{box-sizing:border-box;font-family:inherit}" +
    ".btn{position:fixed;z-index:2147483000;background:#0f766e;color:#fff;border:0;border-radius:999px;padding:10px 16px;font:600 14px system-ui,Tahoma,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.18)}" +
    ".ov{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;font:14px system-ui,Tahoma,sans-serif;color:#16302b}" +
    ".ov.on{display:flex}@media(min-width:600px){.ov{align-items:center}}" +
    ".box{background:#fff;width:100%;max-width:460px;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px;text-align:start}@media(min-width:600px){.box{border-radius:16px}}" +
    ".hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.hd b{font-size:17px}.x{background:none;border:0;font-size:22px;cursor:pointer;color:#5f6f6b}" +
    "label{display:block;font-weight:600;margin:12px 0 6px}input,select,textarea{width:100%;padding:11px;border:1px solid #dfe7e4;border-radius:10px;font:inherit;font-size:16px;background:#fff;color:inherit}textarea{min-height:64px}" +
    ".go{width:100%;margin-top:14px;padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font:inherit;font-weight:700;cursor:pointer}.go:disabled{opacity:.6}" +
    ".it{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid #dfe7e4;border-radius:10px;margin-top:6px}.it img{width:42px;height:42px;object-fit:cover;border-radius:8px}.it input[type=checkbox]{width:auto}.it .q{width:64px;margin-inline-start:auto}" +
    ".op{display:block;border:1.5px solid #dfe7e4;border-radius:12px;padding:10px 12px;margin-top:6px;cursor:pointer;font-weight:400}.op input{width:auto;margin-inline-end:6px}.op small{display:block;color:#5f6f6b;margin-top:2px}" +
    ".tag{font-size:11px;background:#0f766e;color:#fff;border-radius:999px;padding:1px 7px;margin-inline-start:6px}" +
    ".info{font-size:13px;line-height:1.6;background:#e6f4f2;border-radius:10px;padding:9px 11px;margin-top:8px}.info.w{background:#fef3c7;color:#78350f}" +
    ".pv{margin-top:10px;font-size:12px;color:#5f6f6b}.pv summary{cursor:pointer}.pv p{line-height:1.7;margin:6px 0 0}" +
    ".jump{display:block;width:100%;margin:0 0 10px;padding:10px;border:1px dashed #0f766e;border-radius:10px;background:#f0fdfa;color:#0f766e;font:inherit;font-weight:600;cursor:pointer}.old{margin-top:8px}.old>summary{cursor:pointer;color:#0f766e;font-size:13px;padding:6px 0}.tr{border:1px solid #dfe7e4;border-radius:12px;padding:10px 12px;margin-top:8px;line-height:1.7}.tr .h{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:#5f6f6b}" +
    ".st{font-size:12px;font-weight:700;border-radius:999px;padding:1px 9px}.st.p{background:#fef3c7;color:#78350f}.st.a{background:#dcfce7;color:#166534}.st.r{background:#fee2e2;color:#991b1b}.st.c{background:#e0e7ff;color:#3730a3}.st.z{background:#e5e7eb;color:#374151}.mini{border:1px solid #0f766e;color:#0f766e;background:#fff;border-radius:8px;padding:7px 12px;margin:8px 0 0;margin-inline-end:6px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}.mini.bad{border-color:#b91c1c;color:#b91c1c}.tk input{margin-top:6px}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid #0f766e;outline-offset:2px}" +
    ".tr .m{font-size:13px;background:#f5f8f7;border-radius:8px;padding:7px 9px;margin-top:6px;white-space:pre-line}.it.off{opacity:.55}.it.off small{color:#b45309}.pk{margin-bottom:8px}.pk small{display:block;color:#5f6f6b;margin-bottom:4px}.sec{font-weight:700;margin:4px 0 0}" +
    ".back{background:none;border:0;color:#0f766e;font:inherit;font-weight:600;cursor:pointer;padding:0;margin-bottom:6px}.ph{display:flex;gap:8px;flex-wrap:wrap}.ph span{position:relative}.ph img{width:64px;height:64px;object-fit:cover;border-radius:8px;display:block}.ph button{position:absolute;top:-6px;left:-6px;width:22px;height:22px;border:0;border-radius:50%;background:#16302b;color:#fff;cursor:pointer;line-height:1}.lnk{color:#0f766e;font-weight:600}.err{color:#b91c1c;margin-top:8px;min-height:1em}.ok{text-align:center;padding:20px 6px}.ok .c{font-size:40px;color:#0f766e}.hide{display:none}";

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") e.textContent = T(attrs[k]);
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, k === "placeholder" || k === "aria-label" || k === "alt" ? T(attrs[k]) : attrs[k]);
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
    var r = await fetch(API + path + REGION, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    var d = {};
    try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) throw new Error(d.error || "x");
    return d;
  }

  // Arabic day count: يوم، يومين، 7 أيام، 14 يومًا.
  function days(n) { if (!AR) return n + (n === 1 ? " day" : " days"); return n === 1 ? "يوم" : n === 2 ? "يومين" : n + (n % 100 >= 3 && n % 100 <= 10 ? " أيام" : n % 100 >= 11 ? " يومًا" : " يوم"); }
  function cur(c) { return !c || c === "SAR" ? L("ريال", "SAR") : c; }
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
    var lang = "";
    try { lang = String(salla.config.get("user.language_code", "") || ""); } catch (e) {}
    if (!/^[a-z]{2}/i.test(lang)) lang = document.documentElement.lang || "ar";
    AR = /^ar/i.test(lang);

    var host = el("div", { id: "bd-return-root" });
    (document.getElementById("app") || document.querySelector("main") || document.documentElement).appendChild(host);
    var root = host.attachShadow({ mode: "open" });
    root.appendChild(el("style", { text: CSS }));

    var found = null;
    var ticket = "";
    var btn = el("button", { cls: "btn", id: "bd-return-btn", type: "button", text: "استبدال واسترجاع" });
    var ov = el("div", { cls: "ov", role: "dialog", "aria-modal": "true", "aria-label": "استبدال واسترجاع", dir: AR ? "rtl" : "ltr", lang: AR ? "ar" : "en" });
    var box = el("div", { cls: "box" });
    var close = el("button", { cls: "x", type: "button", "aria-label": "إغلاق", text: "×" });
    box.appendChild(el("div", { cls: "hd" }, [el("b", { text: "استبدال أو استرجاع طلب" }), close]));

    // step 1
    var s1 = el("div");
    var order = el("input", { inputmode: "numeric", placeholder: "رقم الطلب", "aria-label": "رقم الطلب" });
    var phone = el("input", { inputmode: "tel", placeholder: "05xxxxxxxx", "aria-label": "رقم الجوال المسجل في الطلب" });
    var find = el("button", { cls: "go", type: "button", text: "ابحث عن طلبي" });
    var e1 = el("div", { cls: "err", role: "alert" });
    var pv = el("details", { cls: "pv" }, [el("summary", { text: "كيف نتعامل مع بياناتك؟" }), el("p", { text: L(
      "لا نحفظ اسمك ولا رقم جوالك. نستخدم رقمك للتأكد من أن الطلب لك، ونحفظ منه بصمة مشفّرة تكشف الإرجاع المتكرر. " +
      "نحفظ تفاصيل طلب الإرجاع (رقم الطلب، المنتج، السبب، اختيارك، ورقم الشحنة إن أضفته) ليعالجه المتجر، وتُحذف تلقائيًا بعد سنتين. " +
      "يرى المتجر عدد طلبات الإرجاع التي قدمتها لديه فقط. " +
      "الصور التي ترفقها لا يراها إلا المتجر، وتُحذف بعد 90 يومًا من إغلاق الطلب. " +
      "تُحفظ البيانات بشكل مشفّر وتُعالج على خوادم خارج المملكة. " +
      "نرسل لك تحديثات طلب الإرجاع على بريدك الإلكتروني المسجل في المتجر، ونقرؤه من المتجر وقت الإرسال. لا نحفظه في قاعدة بياناتنا، لكن نسخة الرسالة تبقى في بريد بدلها المرسل (Gmail). " +
      "لا نبيع بياناتك ولا نشاركها لأغراض التسويق. للاستفسار تواصل مع المتجر أو: baddilha.sa@gmail.com",
      "We don't store your name or mobile number. We use your number to confirm the order is yours, and keep a one-way encrypted fingerprint of it to spot repeated returns. " +
      "We keep the details of the return request (order number, product, reason, your choice, and the tracking number if you add it) so the store can handle it; they are deleted automatically after two years. " +
      "The store sees only the number of returns you requested from it. Only the store sees photos you attach, and they are deleted 90 days after the request is closed. " +
      "Data is stored encrypted and processed on servers outside Saudi Arabia. " +
      "We email you updates at the address saved with the store, which we read from the store when sending. We don't keep it in our database, but a copy of each message stays in Baddilha's sending mailbox (Gmail). " +
      "We never sell your data or share it for marketing. Questions? Contact the store or baddilha.sa@gmail.com") })]);
    [el("p", { cls: "pv", text: "افتح طلب إرجاع جديد أو تابع طلبًا سابقًا برقم طلبك ورقم جوالك." }), el("label", { text: "رقم الطلب" }), order, el("label", { text: "رقم الجوال المسجل في الطلب" }), phone, find, e1, pv].forEach(function (n) { s1.appendChild(n); });

    // step 2: earlier requests on this order (tracking), then the new-request form
    var s2 = el("div", { cls: "hide" });
    var track = el("div");
    var form = el("div");
    var stop = el("div", { cls: "info w hide", text: ERR.limit_reached });
    var items = el("div");
    var reason = el("select", { "aria-label": "السبب" });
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
    var bonusTag = el("span", { cls: "tag" });
    var creditOpt = opt("credit", "رصيد في المتجر", "اختياري: رصيد تستخدمه في طلب آخر.", bonusTag);
    var refundOpt = opt("refund", "استرجاع المبلغ", "حقك دائمًا: يعود إليك المبلغ بطريقة الدفع نفسها خلال 14 يومًا من طلبك.");
    var opts = el("div", null, [
      opt("exchange", "استبدال", "نرسل لك المقاس أو المنتج الذي تريده بدلًا من القديم.", el("span", { cls: "tag", text: "الأسرع" })),
      creditOpt,
      refundOpt
    ]);
    var wanted = el("input", { maxlength: "200", placeholder: "مثال: المنتج نفسه بمقاس L" });
    var picks = el("div");
    var typedBox = el("div", null, [el("small", { cls: "pv", text: "اكتب البديل الذي تريده:" }), wanted]);
    var wantedBox = el("div", { cls: "hide" }, [el("label", { text: "ما البديل الذي تريده؟" }), picks, typedBox, el("small", { cls: "pv", text: "إذا اختلف السعر فسيتواصل معك المتجر بشأن الفرق." })]);
    var choices = {}, turn = 0; // choices: item id -> sizes/colours the store has for that product
    var photos = [];
    // The browser writes its own file button in the device's language, so ours opens it instead.
    var pick = el("input", { type: "file", accept: "image/*", multiple: "", cls: "hide", tabindex: "-1" });
    var addPhoto = el("button", { cls: "mini", type: "button", text: "إضافة صور" });
    addPhoto.addEventListener("click", function () { pick.click(); });
    var thumbs = el("div", { cls: "ph" });
    var photoLabel = el("label", { text: "صور" });
    var photoBox = el("div", null, [photoLabel, thumbs, addPhoto, pick]);
    var back = el("button", { cls: "back", type: "button", text: "→ البحث عن طلب آخر" });
    var note = el("textarea", { maxlength: "500", placeholder: "ملاحظة (اختيارية). لا تكتب رقم جوالك أو أي بيانات شخصية" });
    var send = el("button", { cls: "go", type: "button", text: "أرسل الطلب" });
    var e2 = el("div", { cls: "err", role: "alert" });
    [el("label", { text: "ما المنتج الذي تريد إرجاعه أو استبداله؟" }), items, el("label", { text: "السبب" }), reason, info,
      photoBox, el("label", { text: "ماذا تفضل؟" }), opts, wantedBox, el("label", { text: "ملاحظة" }), note, send, e2].forEach(function (n) { form.appendChild(n); });
    [back, track, stop, form].forEach(function (n) { s2.appendChild(n); });

    // step 3
    var s3 = el("div", { cls: "ok hide" });
    var t3 = el("b", { text: "استلمنا طلب الإرجاع" });
    var p3 = el("p");
    var r3 = el("p", { cls: "pv" });
    var again = el("button", { cls: "go", type: "button", text: "متابعة طلباتي" });
    [el("div", { cls: "c", text: "✓" }), t3, p3, r3, again].forEach(function (n) { s3.appendChild(n); });

    [s1, s2, s3].forEach(function (n) { box.appendChild(n); });
    ov.appendChild(box);
    function look(w) {
      var c = /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : "#0f766e", y = Number(w.bottom);
      btn.style.background = c; btn.style.bottom = (y >= 0 && y <= 200 ? y : 18) + "px";
      btn.style[w.side === "right" ? "right" : "left"] = "18px";
      root.insertBefore(btn, ov);
    }
    root.appendChild(ov);
    (async function () {
      var key = "bd_look_" + store, saved = null;
      try { saved = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (saved && saved.look && Date.now() - saved.at < 21600000) return look(saved.look);
      var w = {};
      try {
        // Sent as plain text, so the browser needs no extra permission request first.
        var r = await fetch(API + "/widget" + REGION, { method: "POST", body: JSON.stringify({ store: store }) });
        if (r.status === 404) return; // the app isn't active in this store: no button
        if (r.ok) { w = await r.json(); try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), look: w })); } catch (e) {} }
      } catch (e) { w = {}; }
      look(w);
    })();

    function fmtDate(iso) { try { var d = new Date(iso), o = { day: "numeric", month: "long" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString(AR ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", o); } catch (e) { return ""; } }
    function mine(r, extra) { var b = { store: store, order: order.value, phone: phone.value, ticket: ticket, ref: r.ref }; for (var k in extra) b[k] = extra[k]; return b; }
    // Asks twice, because cancelling can't be undone (a new request can be sent instead).
    function cancelButton(r) {
      var b = el("button", { cls: "mini bad", type: "button", text: "إلغاء طلب الإرجاع" }), e = el("div", { cls: "err" }), sure = false;
      b.addEventListener("click", async function () {
        if (!sure) { sure = true; b.textContent = T("اضغط مرة أخرى لتأكيد الإلغاء"); return; }
        b.disabled = true;
        try { await post("/cancel", mine(r)); again.click(); }
        catch (x) { e.textContent = T(ERR[x.message] || "حدث خطأ، حاول مرة أخرى."); b.disabled = false; }
      });
      return el("div", null, [b, e]);
    }
    function trackForm(r) {
      if (r.tracking) return el("div", { cls: "m", text: L("أضفت رقم الشحنة ", "You added tracking number ") + r.tracking + (r.courier ? " (" + r.courier + ")" : "") });
      var n = el("input", { maxlength: "40", placeholder: "رقم الشحنة", "aria-label": "رقم الشحنة", dir: "ltr" }), c = el("input", { maxlength: "40", placeholder: "الشركة", "aria-label": "شركة الشحن (اختياري)" });
      var b = el("button", { cls: "mini", type: "button", text: "حفظ رقم الشحنة" }), e = el("div", { cls: "err" });
      b.addEventListener("click", async function () {
        e.textContent = ""; b.disabled = true;
        try { await post("/tracking", mine(r, { number: n.value, courier: c.value })); again.click(); }
        catch (x) { e.textContent = T(ERR[x.message] || "حدث خطأ، حاول مرة أخرى."); b.disabled = false; }
      });
      return el("div", { cls: "m tk" }, [el("span", { text: "أرسلت المنتج؟ أضف رقم الشحنة ليتابعها المتجر:" }), n, c, b, e]);
    }
    // A one-page slip to put in the parcel, printed from a hidden frame.
    function printSlip(r) {
      var f = el("iframe", { style: "position:fixed;width:0;height:0;border:0;left:0;bottom:0", title: "طباعة ورقة الإرجاع" });
      root.appendChild(f);
      var d = f.contentDocument, t = d.createElement("table");
      d.documentElement.dir = AR ? "rtl" : "ltr"; d.documentElement.lang = AR ? "ar" : "en"; d.title = L("إرجاع ", "Return ") + found.order_ref;
      var css = d.createElement("style"); css.textContent = "body{font-family:Tahoma,Arial,sans-serif;margin:24px;line-height:1.8;color:#000}h1{font-size:22px}table{width:100%;border-collapse:collapse}td{border:1px solid #999;padding:7px 9px;white-space:pre-wrap}td:first-child{width:32%;font-weight:700}"; d.head.appendChild(css);
      var h = d.createElement("h1"); h.textContent = L("ورقة إرجاع: ", "Return slip: ") + (found.store_name || ""); d.body.appendChild(h); d.body.appendChild(t);
      [[T("رقم الطلب"), found.order_ref], [L("رقم المتابعة", "Reference"), r.ref], [L("المنتجات", "Products"), r.items.map(label).join("\n")], [L("المطلوب", "Requested"), T(RS[r.resolution] || "") + (r.wanted ? ": " + r.wanted : "")], [L("خطوات الإرسال", "How to send it"), r.instructions], [L("ملاحظة المتجر", "Store note"), r.merchant_note]]
        .forEach(function (x) { if (!x[1]) return; var tr = d.createElement("tr"); x.forEach(function (v) { var c = d.createElement("td"); c.textContent = v; tr.appendChild(c); }); t.appendChild(tr); });
      f.contentWindow.focus(); f.contentWindow.print();
      setTimeout(function () { f.remove(); }, 60000);
    }
    function showTrack(list) {
      track.textContent = "";
      if (!list || !list.length) return;
      track.appendChild(el("div", { cls: "sec", text: "طلباتك السابقة على هذا الطلب" }));
      // Finished requests (cancelled, rejected, settled) fold away so open ones and the new-request form stay in view.
      var isDone = function (r) { return r.status === "cancelled" || r.status === "rejected" || (r.status === "completed" && r.settled !== false); };
      var openN = list.filter(function (r) { return !isDone(r); }).length;
      var doneN = list.length - openN;
      var fold = doneN && (openN || (found && found.can_create)) ? el("details", { cls: "old" }, [el("summary", { text: L("الطلبات المنتهية (" + doneN + ")", "Closed requests (" + doneN + ")") })]) : null;
      list.forEach(function (r) {
        var st = r.status === "completed" && r.settled === false ? ["تم الاستلام", "a"] : ST[r.status] || [r.status, "p"];
        var box = el("div", { cls: "tr" }, [
          el("div", { cls: "h" }, [el("span", {}, [document.createTextNode(L("رقم المتابعة ", "Reference ")), el("bdi", { dir: "ltr", text: r.ref }), document.createTextNode(" · " + fmtDate(r.created_at))]), el("span", { cls: "st " + st[1], text: st[0] })]),
          el("div", { text: r.items.map(label).join(L("، ", ", ")) + " · " + T(RS[r.resolution] || "") + (r.wanted ? ": " + r.wanted : "") })
        ]);
        var msg = r.status === "pending" ? "المتجر يراجع طلبك." : r.status === "approved" ? (r.instructions ? L("خطوات إرسال المنتج:\n", "How to send the product back:\n") + r.instructions : "سيتواصل معك المتجر لتوضيح خطوات إرسال المنتج.")
          : r.status === "rejected" ? "لم يتم قبول الطلب. للاستفسار تواصل مع المتجر." : r.status === "cancelled" ? "ألغيت هذا الطلب." : r.settled === false ? "استلم المتجر المنتج، وسيكمل طلبك بعد فحصه." : "اكتمل الطلب.";
        box.appendChild(el("div", { cls: "m", text: msg }));
        if (r.price_diff && ["pending", "approved"].indexOf(r.status) >= 0) box.appendChild(el("div", { cls: "m", text: r.price_diff > 0
          ? L("سعر البديل أعلى بمقدار ", "The replacement costs more by ") + r.price_diff + " " + cur(r.currency) + L("، وسيتواصل معك المتجر لدفع الفرق.", ". The store will contact you about paying the difference.")
          : L("سعر البديل أقل بمقدار ", "The replacement costs less by ") + -r.price_diff + " " + cur(r.currency) + L("، وسيتواصل معك المتجر لإعادة الفرق.", ". The store will contact you about returning the difference.") }));
        if (r.label) {
          var l = el("div", { cls: "m", text: L("شحنة الإرجاع جاهزة", "Your return shipment is ready") + (r.label.courier ? L(" مع ", " with ") + r.label.courier : "") + (r.label.number ? L("، رقمها ", ", number ") + r.label.number : "") + ". " });
          if (r.label.link && /^https:\/\//.test(r.label.link)) l.appendChild(el("a", { cls: "lnk", href: r.label.link, target: "_blank", rel: "noopener", text: "تتبع الشحنة" }));
          box.appendChild(l);
        }
        if (r.refund) {
          var how = { cash: L("نقدًا", "in cash"), bank: L("بتحويل بنكي", "by bank transfer"), other: "" }[r.refund.method];
          if (how === undefined) how = L("بطريقة الدفع نفسها", "to the same payment method");
          box.appendChild(el("div", { cls: "m", text: L("أُعيد إليك ", "You were refunded ") + r.refund.amount + " " + cur(r.currency) + " " + how + L(".", ".") + (r.refund.method === "cash" ? "" : L(" قد يستغرق البنك بضعة أيام.", " Your bank may take a few days.")) }));
        }
        if (r.credit) box.appendChild(el("div", { cls: "m", text: L("رصيدك ", "Your credit: ") + r.credit.amount + " " + cur(r.currency) + (r.credit.code
          ? L(". رمز الخصم: " + r.credit.code + "\nاستخدمه مرة واحدة قبل " + r.credit.expires + "، وإذا كان طلبك أقل من الرصيد فلا يُعاد الباقي.", ". Discount code: " + r.credit.code + "\nUse it once before " + r.credit.expires + ". If your order costs less, the rest is not returned.")
          : r.credit.wallet ? L(" أُضيف إلى محفظتك في المتجر.", ", added to your wallet in the store.") : L(". للاستفسار عنه تواصل مع المتجر.", ". Contact the store with any questions about it.")) }));
        if (r.ship) {
          var sh = el("div", { cls: "m", text: L("أُرسل إليك البديل", "Your replacement is on its way") + (r.ship.courier ? L(" مع ", " with ") + r.ship.courier : "") + (r.ship.number ? L("، رقم الشحنة ", ", tracking number ") + r.ship.number : "") + ". " });
          if (r.ship.link && /^https:\/\//.test(r.ship.link)) sh.appendChild(el("a", { cls: "lnk", href: r.ship.link, target: "_blank", rel: "noopener", text: "تتبع الشحنة" }));
          box.appendChild(sh);
        }
        if (r.merchant_note) box.appendChild(el("div", { cls: "m", text: L("ملاحظة المتجر: ", "Note from the store: ") + r.merchant_note }));
        if (r.status === "pending") box.appendChild(cancelButton(r));
        if (r.status === "approved") {
          var pr = el("button", { cls: "mini", type: "button", text: "طباعة ورقة الإرجاع" });
          pr.addEventListener("click", function () { printSlip(r); });
          box.appendChild(pr);
          box.appendChild(trackForm(r));
        }
        (fold && isDone(r) ? fold : track).appendChild(box);
      });
      if (fold) track.appendChild(fold);
      if (found && found.can_create) track.appendChild(el("div", { cls: "sec", text: "طلب جديد", style: "margin-top:14px" }));
    }
    function showInfo() {
      if (!found) return;
      var fault = FAULT.indexOf(reason.value) >= 0;
      var okWin = fault ? found.in_warranty : found.in_window;
      info.className = okWin ? "info" : "info w";
      info.textContent = !AR && !fault && okWin ? "You can return within " + days(found.window_days) + " of receiving the order without giving a reason, as long as the product is unused. You pay for return shipping unless the store covers it." : T(fault
        ? (okWin ? "المشكلة من المتجر، فلا تتحمل أي تكلفة، والمنتج مشمول بالضمان." : "الطلب أقدم من مدة الضمان (سنتين).")
        : (okWin ? "لك حق الإرجاع خلال " + days(found.window_days) + " من استلام الطلب بدون ذكر سبب، بشرط ألا يكون المنتج مستخدمًا. تتحمل أنت تكلفة شحن الإرجاع إلا إذا تحملها المتجر."
                 : "انتهت مدة الإرجاع لتغيير الرأي. إذا كان في المنتج عيب أو وصلك منتج خاطئ، فاختر السبب الصحيح."));
      photoLabel.textContent = T(fault ? (found.require_photos ? "صورة توضح المشكلة (مطلوبة، حتى 3 صور)" : "صور توضح المشكلة (يُفضّل إرفاقها، حتى 3 صور)") : "صور (اختيارية، حتى 3 صور)");
      // Some products can be returned only for a fault: open or close them with the reason.
      items.querySelectorAll("[data-ex]").forEach(function (row) {
        var cb = row.querySelector("input[type=checkbox]");
        cb.disabled = !fault; if (!fault) cb.checked = false; row.className = fault ? "it" : "it off";
      });
    }
    function showThumbs() {
      thumbs.textContent = "";
      photos.forEach(function (p, n) {
        var rm = el("button", { type: "button", "aria-label": "حذف الصورة", text: "×" });
        rm.addEventListener("click", function () { photos.splice(n, 1); showThumbs(); });
        thumbs.appendChild(el("span", null, [el("img", { src: p.data, alt: "صورة مرفقة" }), rm]));
      });
      addPhoto.className = photos.length >= 3 ? "hide" : "mini";
    }
    pick.addEventListener("change", async function () {
      e2.textContent = "";
      var files = Array.prototype.slice.call(pick.files || [], 0, 3 - photos.length);
      for (var n = 0; n < files.length; n++) {
        try { photos.push({ data: await shrink(files[n]), id: null }); } catch (e) { e2.textContent = T(ERR.bad_photo); }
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
        picks.textContent = T("جارٍ جلب الخيارات المتوفرة…"); typedBox.className = "hide"; send.disabled = true;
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
        var s = el("select", { "data-id": i.id, "aria-label": L("البديل عن ", "Replacement for ") + label({ name: i.name, options: i.options }) });
        s.appendChild(el("option", { value: "", text: "اختر" }));
        list.forEach(function (v) {
          var o = el("option", { value: String(v.id), text: v.name + (!v.available ? L(" (نفد)", " (sold out)") : v.diff ? " (" + (v.diff > 0 ? "+" : "-") + Math.abs(v.diff) + " " + cur(found.currency) + ")" : "") });
          if (!v.available) o.disabled = true;
          s.appendChild(o);
        });
        s.appendChild(el("option", { value: "other", text: "منتج آخر (اكتبه)" }));
        var was = old[i.id];
        if (was && Array.prototype.some.call(s.options, function (o) { return o.value === was && !o.disabled; })) s.value = was;
        s.addEventListener("change", showTyped);
        picks.appendChild(el("div", { cls: "pk" }, [el("small", { text: L("البديل عن ", "Replacement for ") + label({ name: i.name, options: i.options }) }), s]));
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
    reason.addEventListener("change", function () { showInfo(); showPicks(); });
    btn.addEventListener("click", function () { ov.className = "ov on"; close.focus(); });
    ov.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { hide(); btn.focus(); return; }
      if (ev.key !== "Tab") return;
      // Keep keyboard focus inside the open window.
      var f = [].filter.call(box.querySelectorAll("button,input,select,textarea,summary,a[href]"), function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!f.length) return;
      var a = root.activeElement, first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && (a === first || f.indexOf(a) < 0)) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && (a === last || f.indexOf(a) < 0)) { ev.preventDefault(); first.focus(); }
    });
    [order, phone].forEach(function (i) { i.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && !find.disabled) { ev.preventDefault(); find.click(); } }); });
    function hide() { ov.className = "ov"; if (s3.className === "ok") restart(); }
    close.addEventListener("click", hide);
    ov.addEventListener("click", function (ev) { if (ev.target === ov) hide(); });

    find.addEventListener("click", async function () {
      if (!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(order.value) || !/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(phone.value)) {
        e1.textContent = T("اكتب رقم الطلب ورقم الجوال المسجل فيه.");
        (order.value.trim() ? phone : order).focus();
        return;
      }
      e1.textContent = ""; find.disabled = true; find.textContent = T("جارٍ البحث…");
      try {
        var pow = await solvePuzzle();
        var d = await post("/lookup", { store: store, order: order.value, phone: phone.value, pow: pow });
        found = d;
        ticket = d.ticket || "";
        bonusTag.textContent = "+" + d.bonus_percent + L("% هدية", "% gift");
        bonusTag.className = d.bonus_percent > 0 ? "tag" : "hide";
        creditOpt.querySelector("small").textContent = (d.bonus_percent > 0 ? L("اختياري: رصيد بقيمة ما دفعته للمنتج وفوقه " + d.bonus_percent + "% هدية.", "Optional: credit for what you paid for the product, plus a " + d.bonus_percent + "% gift.") : T("اختياري: رصيد بقيمة ما دفعته للمنتج.")) + T(" يصلك بعد ما يستلم المتجر المنتج.") + (d.credit_once ? T(" صالح سنة، ويُستخدم مرة واحدة، ولا يُعاد ما يتبقى منه.") : "");
        refundOpt.querySelector("small").textContent = T(d.refund_by_hand ? "حقك دائمًا: يتواصل معك المتجر ليعيد إليك المبلغ خلال 14 يومًا من طلبك." : "حقك دائمًا: يعود إليك المبلغ بطريقة الدفع نفسها خلال 14 يومًا من طلبك.");
        // Store credit is offered only on plans that include it.
        creditOpt.className = d.credit_allowed === false ? "op hide" : "op";
        if (d.credit_allowed === false) creditOpt.querySelector("input").checked = false;
        showTrack(d.requests);
        // Units that already have a request can't be requested again; the customer follows that one.
        var free = d.items.filter(function (it) { return it.quantity > 0; });
        stop.className = "info w";
        if (!d.can_create) stop.textContent = T(ERR[d.block] || ERR.limit_reached);
        else if (!free.length) { stop.className = "info"; stop.textContent = T(d.items.length ? "سبق تقديم طلبات إرجاع لكل منتجات هذا الطلب. تابعها في الأعلى." : "لا توجد في هذا الطلب منتجات قابلة للإرجاع."); }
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
          else if (it.excluded) name.appendChild(el("small", { text: " لا يُرجَع إلا لعيب أو خطأ" }));
          var kids = [cb];
          if (it.thumbnail) kids.push(el("img", { src: it.thumbnail, alt: "" }));
          kids.push(name);
          var row = el("label", { cls: off ? "it off" : "it" }, kids);
          if (it.excluded && !off) row.setAttribute("data-ex", "1");
          if (it.quantity > 1) row.appendChild(el("input", { type: "number", cls: "q", min: "1", max: String(it.quantity), value: "1", "aria-label": "الكمية" }));
          items.appendChild(row);
        });
        showInfo();
        if (!form.className && d.requests && d.requests.length >= 2) {
          var jump = el("button", { cls: "jump", type: "button", text: L("طلب إرجاع جديد ↓", "New return request ↓") });
          jump.addEventListener("click", function () { form.scrollIntoView({ behavior: "smooth", block: "start" }); var f1 = form.querySelector("input:not([disabled]),select"); if (f1) f1.focus({ preventScroll: true }); });
          track.insertBefore(jump, track.firstChild);
        }
        s1.className = "hide"; s2.className = "";
        back.focus();
      } catch (e) { e1.textContent = T(ERR[e.message] || "حدث خطأ، حاول مرة أخرى."); }
      find.disabled = false; find.textContent = T("ابحث عن طلبي");
    });

    send.addEventListener("click", async function () {
      e2.textContent = "";
      var chosen = [];
      items.querySelectorAll(".it").forEach(function (row) {
        var cb = row.querySelector("input[type=checkbox]");
        var q = row.querySelector(".q");
        if (cb.checked && !cb.disabled) chosen.push({ id: cb.value, qty: q ? Number(q.value) || 1 : 1 });
      });
      if (!chosen.length) { e2.textContent = T(ERR.no_items); return; }
      var res = opts.querySelector("input:checked");
      if (!res) { e2.textContent = T(ERR.no_res); return; }
      var swaps = [], other = "";
      if (res.value === "exchange") {
        var sel = Array.prototype.slice.call(picks.querySelectorAll("select"));
        if (sel.some(function (s) { return !s.value; })) { e2.textContent = T(ERR.pick_required); return; }
        swaps = sel.filter(function (s) { return s.value !== "other"; }).map(function (s) { return { id: s.getAttribute("data-id"), variant: Number(s.value) }; });
        if (typedBox.className !== "hide") {
          other = wanted.value.trim();
          if (!other) { e2.textContent = T(ERR.wanted_required); return; }
        }
      }
      if (FAULT.indexOf(reason.value) >= 0 && found.require_photos && !photos.length) { e2.textContent = T(ERR.photo_required); return; }
      send.disabled = true;
      try {
        for (var n = 0; n < photos.length; n++) {
          if (photos[n].id) continue; // already sent in an earlier try
          send.textContent = T("جارٍ رفع الصور…");
          photos[n].id = (await post("/photo", { store: store, order: order.value, phone: phone.value, ticket: ticket, data: photos[n].data.split(",")[1] })).id;
        }
        send.textContent = T("جارٍ إرسال طلبك…");
        var d = await post("/create", { store: store, order: order.value, phone: phone.value, items: chosen, reason: reason.value, resolution: res.value, wanted: other, picks: swaps, photos: photos.map(function (p) { return p.id; }), note: note.value, lang: AR ? "ar" : "en", ticket: ticket });
        s2.className = "hide"; s3.className = "ok";
        s3.setAttribute("tabindex", "-1"); s3.focus();
        var mail = d.notifies ? L("، وسنرسلها إلى بريدك الإلكتروني المسجل في المتجر.", ", and we'll email it to the address saved with the store.") : ".";
        if (d.status === "approved") { t3.textContent = T("تم قبول طلب الإرجاع"); p3.textContent = L("تجد خطوات إرسال المنتج في صفحة متابعة الطلب", "You'll find how to send the product back on the follow-up page") + mail; }
        else { t3.textContent = T("استلمنا طلب الإرجاع"); p3.textContent = L("سيراجع المتجر طلبك، وستجد النتيجة في صفحة متابعة الطلب", "The store will review your request. You'll find the result on the follow-up page") + mail; }
        r3.textContent = d.ref ? L("رقم المتابعة: " + d.ref + ". يمكنك متابعة طلبك من الزر نفسه برقم طلبك ورقم جوالك.", "Reference: " + d.ref + ". Follow your request from the same button with your order number and mobile number.") : "";
      } catch (e) {
        if (e.message === "challenge_failed") { restart(); e1.textContent = T(ERR.challenge_failed); }
        else if (e.message === "variant_out") { choices = {}; await showPicks(); e2.textContent = T(ERR.variant_out); }
        else e2.textContent = T(ERR[e.message] || "حدث خطأ، حاول مرة أخرى.");
      }
      send.disabled = false; send.textContent = T("أرسل الطلب");
    });
  }

  if (window.salla && salla.onReady) { salla.onReady(mount); }
  else if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", mount); }
  else { mount(); }
  setTimeout(mount, 2000);
})();
