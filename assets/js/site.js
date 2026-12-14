/* UpHill Management Solutions: shared behavior. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- header: dropdown panels and the phone menu ---------- */
  var header = $("[data-header]");
  var triggers = $$(".nav button[aria-controls]");
  function closePanels(except) {
    triggers.forEach(function (b) {
      if (b === except) return;
      b.setAttribute("aria-expanded", "false");
      $("#" + b.getAttribute("aria-controls")).hidden = true;
    });
  }
  triggers.forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") === "true";
      closePanels(b);
      b.setAttribute("aria-expanded", String(!open));
      $("#" + b.getAttribute("aria-controls")).hidden = open;
    });
  });
  document.addEventListener("click", function (e) { if (header && !header.contains(e.target)) closePanels(); });
  $$(".panel a").forEach(function (a) { a.addEventListener("click", function () { closePanels(); }); });

  var toggle = $(".menu-toggle");
  function setMenu(open) {
    document.documentElement.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) document.documentElement.style.setProperty("--header-bottom", header.getBoundingClientRect().bottom + "px");
  }
  if (toggle) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    $$(".sheet a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    window.matchMedia("(min-width: 1240px)").addEventListener("change", function () { setMenu(false); });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openTrigger = triggers.filter(function (b) { return b.getAttribute("aria-expanded") === "true"; })[0];
    closePanels();
    if (openTrigger) openTrigger.focus();
    if (toggle && toggle.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
  });

  /* ---------- links that are not live yet ---------- */
  var toast = $("[data-toast]"), toastTimer;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.hidden = true; }, 3800);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-pending]");
    if (!a) return;
    e.preventDefault();
    say(a.getAttribute("data-pending") + " will be added before launch.");
  });

  /* ---------- review mode: shows every open item from the website inventory ---------- */
  var reviewBtn = $("[data-review-toggle]");
  $$("[data-tbd]").forEach(function (el) {
    var note = document.createElement("p");
    note.className = "tbd";
    note.innerHTML = "<b>To confirm:</b> ";
    note.appendChild(document.createTextNode(el.getAttribute("data-tbd")));
    el.insertAdjacentElement("afterend", note);
  });
  function setReview(on, remember) {
    document.documentElement.classList.toggle("review", on);
    if (reviewBtn) {
      reviewBtn.setAttribute("aria-pressed", String(on));
      $("span", reviewBtn).textContent = (on ? "Hide" : "Show") + " open items (" + $$(".tbd").length + ")";
    }
    if (remember) { try { localStorage.setItem("ums-review", on ? "1" : "0"); } catch (err) {} }
  }
  var saved = null; try { saved = localStorage.getItem("ums-review"); } catch (err) {}
  var fromUrl = new URLSearchParams(location.search).get("review");
  setReview(fromUrl ? fromUrl === "1" : saved === "1", !!fromUrl);
  if (reviewBtn) reviewBtn.addEventListener("click", function () { setReview(!document.documentElement.classList.contains("review"), true); });

  /* ---------- home: the film stage ---------- */
  var hero = $("[data-hero]");
  if (hero) (function () {
    var stage = $(".stage", hero), world = $("[data-world]", hero), route = $("[data-route]", hero);
    var phone = window.matchMedia("(max-width: 859px)");
    // Where the camera looks in each short film.
    //   fx, fy  the point on the landscape to look at (0 to 1 across the image)
    //   z       zoom, where 1 fits the image height to the stage
    //   ax, ay  where that point should sit on the stage (0 to 1)
    var CAMERA = {
      overview: { wide: { fx: 0.51, fy: 0.62, z: 1.26, ax: 0.70, ay: 0.445 }, phone: { fx: 0.47, fy: 0.615, z: 1.42, ax: 0.50, ay: 0.50 } },
      who:      { wide: { fx: 0.47, fy: 0.70, z: 1.20, ax: 0.72, ay: 0.47 }, phone: { fx: 0.365, fy: 0.865, z: 1.95, ax: 0.52, ay: 0.52 } },
      how:      { wide: { fx: 0.51, fy: 0.62, z: 1.33, ax: 0.70, ay: 0.43 }, phone: { fx: 0.49, fy: 0.615, z: 1.42, ax: 0.50, ay: 0.50 } },
      reach:    { wide: { fx: 0.50, fy: 0.52, z: 1.00, ax: 0.66, ay: 0.46 }, phone: { fx: 0.40, fy: 0.55, z: 1.00, ax: 0.50, ay: 0.50 } }
    };
    var current = "overview";

    // Put each label on the route (data-at is the distance along it) or at a fixed point.
    var total = route.getTotalLength();
    $$(".mark", hero).forEach(function (m) {
      var x, y;
      if (m.hasAttribute("data-at")) { var p = route.getPointAtLength(total * parseFloat(m.getAttribute("data-at"))); x = p.x; y = p.y; }
      else { x = parseFloat(m.getAttribute("data-x")); y = parseFloat(m.getAttribute("data-y")); }
      m.style.left = (x / 1600 * 100) + "%"; m.style.top = (y / 900 * 100) + "%";
    });

    function frame() {
      var r = stage.getBoundingClientRect();
      var c = CAMERA[current][phone.matches ? "phone" : "wide"];
      var baseH = r.height, baseW = baseH * 16 / 9;
      world.style.width = baseW + "px";
      var x = c.ax * r.width - c.fx * baseW * c.z, y = c.ay * r.height - c.fy * baseH * c.z;
      world.style.setProperty("--z", c.z);
      world.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + c.z + ")";
    }
    function go(name) {
      current = name;
      hero.setAttribute("data-chapter", name);
      hero.setAttribute("data-played", "");
      $$("[data-go]", hero).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-go") === name)); });
      $$("[data-caption]", hero).forEach(function (c) { c.hidden = c.getAttribute("data-caption") !== name; });
      frame();
    }
    $$("[data-go]", hero).forEach(function (b) { b.addEventListener("click", function () { go(b.getAttribute("data-go")); }); });

    world.style.transition = "none";
    frame();
    requestAnimationFrame(function () { world.style.transition = ""; });
    var img = $("[data-relief]", hero);
    function start() { hero.classList.add("is-in"); }
    if (img.complete) start(); else { img.addEventListener("load", start); img.addEventListener("error", start); }
    var t; window.addEventListener("resize", function () { clearTimeout(t); world.style.transition = "none"; frame(); t = setTimeout(function () { world.style.transition = ""; }, 120); });
    phone.addEventListener("change", frame);
    var wanted = (location.hash.match(/^#film-(\w+)$/) || [])[1];
    if (wanted && CAMERA[wanted]) go(wanted);
  })();

  /* ---------- forms: validate, then confirm. Nothing is sent in this preview. ---------- */
  var q = new URLSearchParams(location.search);
  $$("form[data-form]").forEach(function (form) {
    ["type", "service", "product", "topic"].forEach(function (key) {
      var val = q.get(key); if (!val) return;
      var field = form.elements[key]; if (!field) return;
      if (field.length && !field.options) { Array.prototype.forEach.call(field, function (r) { r.checked = r.value === val; }); }
      else { field.value = val; }
    });
    // Say what the visitor is asking about when they arrive from a product or topic link.
    var context = form.querySelector("[data-context]");
    if (context) {
      var topics = { courses: "courses", events: "upcoming events", speaking: "booking Shayna Hill to speak", "credit-optimization-guide": "the Credit Optimization Guide", "tax-strategy-workbook": "the Tax Strategy Workbook", "business-acumen-essentials": "the Business Acumen Essentials course", "credit-lending-mastery": "the Credit & Lending Mastery course", "real-estate-investor-finance": "the Real Estate Investor Finance course" };
      var svc = form.elements.service && form.elements.service.options ? form.elements.service.options[form.elements.service.selectedIndex] : null;
      var about = topics[q.get("product")] || topics[q.get("topic")] || (q.get("service") && svc && svc.value ? svc.textContent : null);
      if (about) { context.textContent = "You are asking about " + about + "."; context.hidden = false; }
    }
    Array.prototype.forEach.call(form.querySelectorAll("[required]"), function (input) {
      if (form.querySelector("#" + input.id + "-error")) input.setAttribute("aria-describedby", input.id + "-error");
    });
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var first = null;
      $$("[required]", form).forEach(function (input) {
        var err = $("#" + input.id + "-error", form);
        var bad = !input.value.trim() || (input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim()));
        input.setAttribute("aria-invalid", String(bad));
        if (err) err.hidden = !bad;
        if (bad && !first) first = input;
      });
      if (first) { first.focus(); return; }
      var done = $("[data-done]", form.parentNode);
      var name = (form.elements.name && form.elements.name.value.trim().split(" ")[0]) || "";
      if (done) {
        var who = $("[data-done-name]", done); if (who) who.textContent = name ? ", " + name : "";
        form.hidden = true; done.hidden = false; done.setAttribute("tabindex", "-1"); done.focus();
      }
    });
  });
  // The consultation length follows who is asking.
  var typeNote = $("[data-length]");
  if (typeNote) {
    var lengths = { individual: "15 minutes", business: "30 minutes", partner: "30 minutes", institution: "30 minutes" };
    var update = function () {
      var picked = $("input[name=type]:checked");
      typeNote.textContent = picked ? lengths[picked.value] : "15 or 30 minutes";
    };
    $$("input[name=type]").forEach(function (r) { r.addEventListener("change", update); });
    update();
  }
  /* ---------- the contact page: say what the visitor came about, above the embedded intake form ---------- */
  var ctx = $("[data-intake-context]");
  if (ctx) {
    var labels = { speaking: "booking Shayna Hill to speak", events: "upcoming events", courses: "courses", "credit-optimization-guide": "the Credit Optimization Guide", "tax-strategy-workbook": "the Tax Strategy Workbook" };
    var opt = q.get("service") && $("#rfp-service option[value='" + q.get("service").replace(/[^\w-]/g, "") + "']");
    var types = { partner: "a partnership", institution: "a program for your organization", business: "your business" };
    var what = labels[q.get("product")] || labels[q.get("topic")] || (opt ? opt.textContent : null) || types[q.get("type")];
    if (what) { ctx.textContent = "You are asking about " + what + ". Choose it in the form below, and we will come prepared."; ctx.hidden = false; }
  }

  // If the intake form ever posts its height ({type: "ums-intake-height", height}), the frame follows it.
  var intake = $(".intake iframe");
  if (intake) window.addEventListener("message", function (e) {
    if (e.origin !== "https://z15ux.github.io" || !e.data || e.data.type !== "ums-intake-height") return;
    intake.style.setProperty("--intake-h", Math.max(600, Math.min(4000, Number(e.data.height) || 0)) + "px");
  });

  var rfpSel = $("#rfp-service"); if (rfpSel && q.get("service")) rfpSel.value = q.get("service");

  /* ---------- announcement ticker: pause and play ---------- */
  $$("[data-ticker]").forEach(function (t) {
    var b = $("[data-ticker-pause]", t); if (!b) return;
    b.addEventListener("click", function () {
      var paused = t.classList.toggle("is-paused");
      b.setAttribute("aria-pressed", String(paused));
      $(".visually-hidden", b).textContent = (paused ? "Play" : "Pause") + " announcements";
    });
  });

  /* ---------- explore carousel: arrow buttons scroll one tile ---------- */
  $$("[data-carousel]").forEach(function (wrap) {
    var track = $(".explore", wrap);
    $$("[data-dir]", wrap).forEach(function (b) {
      b.addEventListener("click", function () {
        var tile = $(".tile", track); var step = tile ? tile.getBoundingClientRect().width + 20 : 320;
        track.scrollBy({ left: step * Number(b.getAttribute("data-dir")), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    });
  });

  /* ---------- chat launcher: a stand-in until the UpHillCRM chat widget is connected ---------- */
  var chat = $("[data-chat]");
  if (chat) (function () {
    var open = $("[data-chat-open]", chat), panel = $("#chat-panel"), log = $("[data-chat-log]", chat), form = $("[data-chat-form]", chat);
    function set(on) { panel.hidden = !on; open.setAttribute("aria-expanded", String(on)); if (on) $("#chat-input").focus(); else open.focus(); }
    open.addEventListener("click", function () { set(panel.hidden); });
    $("[data-chat-close]", chat).addEventListener("click", function () { set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) set(false); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("#chat-input"), text = input.value.trim(); if (!text) return;
      var me = document.createElement("p"); me.className = "chat__msg chat__msg--me"; me.textContent = text; log.appendChild(me);
      var bot = document.createElement("p"); bot.className = "chat__msg";
      bot.textContent = "Thanks. This preview is not connected yet. For now, book a free consultation or call (248) 962-8605 and a team member will help.";
      setTimeout(function () { log.appendChild(bot); log.scrollTop = log.scrollHeight; }, 400);
      input.value = ""; log.scrollTop = log.scrollHeight;
    });
  })();

  /* ---------- motion: sections rise into place as they scroll in ---------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var targets = $$(".band .head, .row, .area, .step, .entry, .plan, .feature, .stat, .quote, .role-item, .tile, .ghost, .two > *, .pair > *, .lengths > div, .split__aside, .statement > *, .creed__line, .creed__text, .profile > *, .logos, .spotlight > *");
    targets.forEach(function (el) {
      if (el.closest(".hero, .site-header, .sheet, .site-footer")) return;
      var sibs = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.setAttribute("data-reveal", ""); el.style.setProperty("--d", Math.min(sibs, 6));
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-revealed"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$("[data-reveal]").forEach(function (el) {
      // Anything already on screen at load shows at once, so nothing flashes in late.
      if (el.getBoundingClientRect().top < innerHeight * 0.92) el.classList.add("is-revealed"); else io.observe(el);
    });
  }
})();
