(function () {
  "use strict";
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Application status: open, closed, or form link missing ---------- */
  function updateStatus() {
    var deadline = new Date(cfg.applyBy);
    var now = new Date();
    var closed = now > deadline;
    var url = /^https:\/\//.test(cfg.formUrl || "") ? cfg.formUrl : "";

    // Count calendar days in India, whatever the visitor's own time zone is
    var istDay = function (d) { return Math.floor((d.getTime() + 19800000) / 86400000); };
    var days = istDay(deadline) - istDay(now);
    var left = days > 1 ? days + " days left" : days === 1 ? "1 day left" : "Last day to apply";

    $$("[data-days-left]").forEach(function (el) { el.textContent = closed ? "Applications closed" : left; });
    document.documentElement.classList.toggle("is-closed", closed);

    $$("[data-apply]").forEach(function (a) {
      if (closed) { a.textContent = "Applications closed"; a.href = "#apply"; a.removeAttribute("target"); return; }
      if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    });

    var button = $("#form-button"), note = $("#form-note");
    if (closed) {
      button.hidden = true;
      note.textContent = "Applications closed on 15 January 2027. Selected candidates will be informed by 20 January 2027.";
    } else if (!url) {
      button.hidden = true;
      note.textContent = "The application form link will appear here shortly. For questions, write to cmtnih@gmail.com.";
    } else {
      button.hidden = false;
      note.textContent = "Opens a Google Form in a new tab.";
    }
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- Resolution viewer: one terrain at four grid spacings ---------- */
  (function () {
    var canvas = $("#terrain"), img = $("#terrain-img");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d"), N = canvas.width;
    var cells = [4, 16, 80, 0]; // grid cells across the picture; 0 = full detail
    var captions = [
      "About 100 km: the basin is lost inside a few grid cells.",
      "About 25 km: broad terrain shows up, but the river does not.",
      "About 5 km: ridges, valleys and the basin outline emerge.",
      "Basin scale: the detail that water decisions depend on."
    ];
    var buttons = $$("[data-scale]"), playButton = $("#play-button");
    var HOLD = 2500; // milliseconds on each image
    var current = 0, timer = null;
    var small = document.createElement("canvas"), sctx = small.getContext("2d");

    function draw(i) {
      var n = cells[i];
      current = i;
      ctx.clearRect(0, 0, N, N);
      if (!n) { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, 0, 0, N, N); }
      else {
        // Halve step by step so each cell is a true average of what it covers
        var size = N, src = img;
        while (size / 2 > n) {
          size = Math.round(size / 2);
          var step = document.createElement("canvas");
          step.width = step.height = size;
          step.getContext("2d").drawImage(src, 0, 0, size, size);
          src = step;
        }
        small.width = small.height = n;
        sctx.drawImage(src, 0, 0, n, n);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, 0, 0, N, N);
        ctx.strokeStyle = "rgba(6,22,43,.35)";
        ctx.lineWidth = n > 40 ? 0.5 : 1.5;
        ctx.beginPath();
        for (var k = 1; k < n; k++) {
          var p = k * N / n;
          ctx.moveTo(p, 0); ctx.lineTo(p, N); ctx.moveTo(0, p); ctx.lineTo(N, p);
        }
        ctx.stroke();
      }
      buttons.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
      $("#scale-caption").textContent = captions[i];
    }
    function start() {
      canvas.hidden = false;
      $("#scales").hidden = false;
      if (calm) { draw(3); setPlaying(false); return; }
      draw(0);
      setPlaying(true);
    }
    // Global, regional, downscaled, basin, then round again
    function setPlaying(on) {
      clearInterval(timer);
      timer = on ? setInterval(function () {
        if (!document.hidden) draw((current + 1) % cells.length);
      }, HOLD) : null;
      playButton.textContent = on ? "Pause" : "Play";
    }
    playButton.addEventListener("click", function () { setPlaying(!timer); });
    // Choosing an image shows it for a full turn, then the cycle goes on (unless paused)
    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () { draw(i); if (timer) setPlaying(true); });
    });
    if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start);
  })();

  /* ---------- Schedule: refresh from data/schedule.json ---------- */
  var KIND = { "hands-on": "Hands-on", field: "Field visit" };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function renderSchedule(data) {
    data.days.forEach(function (d) {
      var panel = $("#day-" + d.day);
      if (!panel) return;
      panel.textContent = "";
      var h = el("h3", null, d.title);
      panel.appendChild(el("p", "day-date", "Day " + d.day + ", " + d.label));
      panel.appendChild(h);
      var list = el("ol", "sessions");
      d.sessions.forEach(function (s) {
        var li = el("li", "session session--" + s.type);
        li.appendChild(el("span", "session-time", s.time));
        var body = el("div");
        var t = el("p", "session-topic", s.topic);
        if (KIND[s.type] && s.topic !== KIND[s.type]) t.appendChild(el("span", "tag", KIND[s.type]));
        body.appendChild(t);
        li.appendChild(body);
        list.appendChild(li);
      });
      panel.appendChild(list);
    });
  }
  // The same content is already in index.html, so a failed request changes nothing.
  if (location.protocol !== "file:" && window.fetch) {
    fetch("data/schedule.json").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(renderSchedule).catch(function (e) { console.warn("Using the schedule built into the page:", e.message); });
  }

  /* ---------- Day tabs ---------- */
  (function () {
    var tabs = $$("#day-tabs button"), panels = $$(".day");
    if (!tabs.length) return;
    $("#day-tabs").hidden = false;
    $("#day-tabs").setAttribute("role", "tablist");
    function pick(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", String(i === j));
        t.tabIndex = i === j ? 0 : -1;
        panels[j].hidden = i !== j;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.setAttribute("role", "tab");
      panels[i].setAttribute("role", "tabpanel");
      t.addEventListener("click", function () { pick(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length;
        var to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); pick(to, true); }
      });
    });
    pick(0);
    // Print every day, not only the selected one
    window.addEventListener("beforeprint", function () { panels.forEach(function (p) { p.hidden = false; }); });
    window.addEventListener("afterprint", function () { pick(0); });
  })();

  /* ---------- Visitor counter: one count per browser per day ---------- */
  (function () {
    var c = cfg.counter;
    if (!c || !window.fetch) return;
    function show(n) {
      $("#visitor-count").textContent = (c.startAt + n).toLocaleString("en-IN");
      $("#visitors").hidden = false;
    }
    // Opening the page on your own computer shows the starting number and counts nothing
    if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { show(0); return; }

    var today = new Date().toDateString(), seen = false;
    try { seen = localStorage.getItem("cmt-visit") === today; } catch (e) { /* storage blocked */ }
    fetch(c.url + (seen ? "/get/" : "/hit/") + c.name).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      if (typeof d.value !== "number") throw new Error("unexpected reply");
      show(d.value);
      try { localStorage.setItem("cmt-visit", today); } catch (e) { /* storage blocked */ }
    }).catch(function (e) { console.warn("Visitor counter not available:", e.message); });
  })();

  /* ---------- Mobile menu ---------- */
  var menu = $("#menu-button"), nav = $("#site-nav");
  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
  });
})();
