/* A&D WORKLINK SOLUTION: site behaviour. No libraries. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body, site = window.SITE || {};
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ----- Settings from site-config.js ----- */
  var email = (site.email || "").trim();
  if (site.principalApproved === true) root.classList.add("principal-approved");
  if (email) $$("[data-email]").forEach(function (el) {
    var a = doc.createElement("a");
    a.href = "mailto:" + email; a.textContent = email;
    el.replaceChildren(a);
  });
  $$("[data-when-email]").forEach(function (el) { el.hidden = (el.dataset.whenEmail === "yes") !== !!email; });
  [["phone", "phone"], ["registration", "registrationNumber"]].forEach(function (p) {
    var v = (site[p[1]] || "").trim();
    if (v) $$("[data-" + p[0] + "]").forEach(function (el) {
      el.hidden = false; el.querySelector("[data-value]").textContent = v;
    });
  });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ----- Header and mobile menu ----- */
  var onScroll = function () { root.classList.toggle("is-scrolled", window.scrollY > 40); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var btn = doc.querySelector(".menu-btn"), nav = doc.getElementById("nav");
  var small = window.matchMedia("(max-width: 68rem)");
  var setMenu = function (open) {
    body.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.firstElementChild.textContent = open ? "Close" : "Menu";
    $$("main, .site-footer").forEach(function (el) { el.inert = open; });
  };
  btn.addEventListener("click", function () { setMenu(!body.classList.contains("menu-open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && body.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  small.addEventListener("change", function () { setMenu(false); });

  /* ----- Reveal on scroll ----- */
  var items = $$("[data-reveal], [data-open], .link-line, .steps-row");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add("in"); });

  /* ----- Home: service list drives the picture ----- */
  var rows = $$(".svc-list a"), pics = $$(".svc-frame img");
  if (rows.length && rows.length === pics.length) {
    var show = function (i) {
      rows.forEach(function (r, n) { r.classList.toggle("on", n === i); });
      pics.forEach(function (p, n) { p.classList.toggle("on", n === i); });
    };
    rows.forEach(function (r, i) {
      r.addEventListener("pointerenter", function () { show(i); });
      r.addEventListener("focus", function () { show(i); });
    });
    if ("IntersectionObserver" in window) {
      /* Browsers never lazy-load a fully clipped picture, so load them as the section nears. */
      var near = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        near.disconnect();
        pics.forEach(function (p) { if (getComputedStyle(p).display !== "none") p.loading = "eager"; });
      }, { rootMargin: "800px 0px" });
      near.observe(pics[0].parentNode);
      var mid = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) show(rows.indexOf(e.target)); });
      }, { rootMargin: "-48% 0px -48% 0px" });
      rows.forEach(function (r) { mid.observe(r); });
    }
  }

  /* ----- Our Approach: line follows reading position ----- */
  var stages = doc.querySelector(".stages");
  if (stages && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var draw = function () {
      var r = stages.getBoundingClientRect();
      stages.style.setProperty("--progress", Math.min(1, Math.max(0, (window.innerHeight * .62 - r.top) / r.height)).toFixed(3));
    };
    draw();
    window.addEventListener("scroll", draw, { passive: true });
    window.addEventListener("resize", draw);
  }

  /* ----- Contact: prepares an email. Nothing is sent by the website itself. ----- */
  var form = doc.getElementById("enquiry");
  if (form) {
    var status = form.querySelector(".form-status");
    var area = new URLSearchParams(location.search).get("area");
    if (area) $$("option", form.elements.area).forEach(function (o) { if (o.dataset.key === area) o.selected = true; });

    var text = function () {
      var f = form.elements;
      return [
        "Name: " + f.name.value.trim(),
        "Organisation: " + f.organisation.value.trim(),
        "Area of interest: " + f.area.value,
        "Project location: " + (f.location.value.trim() || "Not stated"),
        "", "Requirement:", f.message.value.trim()
      ].join("\n");
    };
    var valid = function () {
      var first = null;
      ["name", "organisation", "message"].forEach(function (n) {
        var el = form.elements[n], bad = !el.value.trim();
        el.setAttribute("aria-invalid", String(bad));
        doc.getElementById(n + "-err").textContent = bad ? el.dataset.error : "";
        if (bad && !first) first = el;
      });
      if (first) { status.textContent = ""; first.focus(); }
      return !first;
    };
    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true" && e.target.value.trim()) {
        e.target.setAttribute("aria-invalid", "false");
        doc.getElementById(e.target.name + "-err").textContent = "";
      }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!email || !valid()) return;
      var subject = "Enquiry: " + form.elements.area.value + " (" + form.elements.organisation.value.trim() + ")";
      location.href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text().replace(/\n/g, "\r\n"));
      status.textContent = "Your email app should now open with the enquiry filled in. It is not sent until you press Send there. If nothing opened, use Copy enquiry text and send it to " + email + ".";
    });
    form.querySelector("[data-copy]").addEventListener("click", function () {
      if (!valid()) return;
      var t = text();
      var done = function () { status.textContent = "Enquiry text copied. It has not been sent. Paste it into an email or letter to A&D WORKLINK SOLUTION."; };
      var fallback = function () {
        var ta = doc.createElement("textarea");
        ta.value = t; form.appendChild(ta); ta.select();
        var ok = false; try { ok = doc.execCommand("copy"); } catch (err) { /* reported below */ }
        ta.remove();
        if (ok) done(); else status.textContent = "Your browser blocked copying. Please select the text in the form and copy it yourself.";
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
    });
  }
})();
