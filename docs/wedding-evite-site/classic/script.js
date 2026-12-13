/* ============================================================
   Wedding evite template — behaviour
   Reads window.INVITE_CONFIG (config.js) and fills the page.
   ============================================================ */
(function () {
  "use strict";

  var config = window.INVITE_CONFIG || {};
  var theme = document.documentElement.getAttribute("data-invite-theme");
  var isWater = theme === "water";
  var isSakura = theme === "sakura";
  var params = new URLSearchParams(window.location.search);

  /* ---------- helpers ---------- */
  function get(path) {
    return path.split(".").reduce(function (obj, key) {
      return obj == null ? undefined : obj[key];
    }, config);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- fill content from config ---------- */
  document.querySelectorAll("[data-bind]").forEach(function (node) {
    var value = get(node.getAttribute("data-bind"));
    if (value != null) node.textContent = value;
  });

  document.querySelectorAll("[data-src]").forEach(function (img) {
    img.src = get(img.getAttribute("data-src")) || "";
    img.alt = get(img.getAttribute("data-alt")) || "";
  });

  document.querySelectorAll("[data-href]").forEach(function (link) {
    link.href = get(link.getAttribute("data-href")) || "#";
  });

  // Water theme has its own start-screen prompt
  if (isWater && config.doors && config.doors.divePrompt) {
    document.querySelector(".doors__prompt").textContent = config.doors.divePrompt;
  }

  // A photo that comes with its own frame is shown as-is
  if (config.couple && config.couple.photoFramed) {
    document.querySelector(".portrait").classList.add("portrait--framed");
  }

  if (isSakura && config.doors && config.doors.gatePrompt) {
    document.querySelector(".doors__prompt").textContent = config.doors.gatePrompt;
  }

  // Page meta
  if (config.meta) {
    document.title = config.meta.title || document.title;
    [["meta[name=description]", config.meta.description],
     ["meta[property='og:title']", config.meta.title],
     ["meta[property='og:description']", config.meta.description]
    ].forEach(function (pair) {
      var tag = document.querySelector(pair[0]);
      if (tag && pair[1]) tag.setAttribute("content", pair[1]);
    });
  }

  // Seats — default from config, overridable per guest with ?seats=N
  var seats = parseInt(params.get("seats"), 10);
  if (!(seats > 0)) seats = (config.invite && config.invite.seats) || 1;
  document.getElementById("seatsNumber").textContent = seats;
  document.getElementById("seatsLabel").textContent =
    ((config.invite && config.invite.seatsLabel) || "We have reserved {seats} {seatWord} in your honor.")
      .replace("{seats}", seats)
      .replace("{seatWord}", seats === 1 ? "seat" : "seats");

  // Optional personal greeting with ?guest=Name
  var guest = params.get("guest");
  if (guest) {
    var greeting = document.getElementById("greeting");
    greeting.textContent = "Dear " + guest.trim() + ",";
    greeting.hidden = false;
  }

  // Dress code palette swatches
  var swatches = document.getElementById("swatches");
  ((config.invite && config.invite.palette) || []).forEach(function (color) {
    var dot = el("span");
    dot.style.background = color;
    swatches.appendChild(dot);
  });

  // Ceremony / reception blocks
  var schedule = document.getElementById("schedule");
  ((config.event && config.event.schedule) || []).forEach(function (item) {
    var card = el("div", "event reveal");
    card.appendChild(el("p", "event__label", item.label));
    card.appendChild(el("p", "event__time", item.time));
    card.appendChild(el("p", "event__venue", item.venue));
    card.appendChild(el("p", "event__address", item.address));
    schedule.appendChild(card);
  });

  // Decorations: corner artwork on every screen and a page texture
  var decor = config.decor || {};
  var column = document.getElementById("column");
  if (decor.background) {
    column.classList.add("has-paper");
    column.style.setProperty("--paper-img", 'url("' + new URL(decor.background, location.href).href + '")');
  }
  if (decor.rings) {
    column.classList.add("has-rings");
    column.style.setProperty("--rings-img", 'url("' + new URL(decor.rings, location.href).href + '")');
  }
  if (decor.corner) {
    column.classList.add("has-corners");
    var cornerUrl = new URL(decor.corner, location.href).href;
    column.style.setProperty("--corner-img", 'url("' + cornerUrl + '")');
    // Size the corner boxes to the artwork's own proportions
    var probe = new Image();
    probe.onload = function () {
      if (probe.naturalWidth && probe.naturalHeight) {
        column.style.setProperty("--corner-ratio", probe.naturalWidth + " / " + probe.naturalHeight);
      }
    };
    probe.src = cornerUrl;
    // "top": top-left plus a mirrored top-right. "diagonal": top-left plus bottom-right.
    var second = decor.cornerLayout === "top" ? "corner--tr" : "corner--br";
    if (decor.cornerLayout === "top") column.classList.add("corners-top");
    document.querySelectorAll(".screen").forEach(function (screen) {
      screen.appendChild(el("span", "corner corner--tl"));
      screen.appendChild(el("span", "corner " + second));
    });
  }

  // Optional gate artwork for the sakura start screen (transparent PNG/WebP)
  var doors = null;
  if (decor.gate) {
    doors = document.getElementById("doors");
    doors.classList.add("has-gate-img");
    var gateUrl = new URL(decor.gate, location.href).href;
    doors.style.setProperty("--gate-img", 'url("' + gateUrl + '")');
    var gateProbe = new Image();
    gateProbe.onload = function () {
      if (gateProbe.naturalHeight) doors.style.setProperty("--gate-ratio", (gateProbe.naturalWidth / gateProbe.naturalHeight).toFixed(4));
    };
    gateProbe.src = gateUrl;
  }
  // Optional moon artwork for the sakura night sky
  if (decor.moon) {
    if (!doors) doors = document.getElementById("doors");
    doors.classList.add("has-moon");
    doors.style.setProperty("--moon-img", 'url("' + new URL(decor.moon, location.href).href + '")');
  }

  // Sign-off names
  if (config.couple) {
    document.getElementById("signoffNames").textContent =
      config.couple.partner1 + " & " + config.couple.partner2;
  }

  /* ---------- scroll reveal ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  // Stagger items within each screen
  document.querySelectorAll(".screen").forEach(function (screen) {
    screen.querySelectorAll(".reveal").forEach(function (node, i) {
      node.style.setProperty("--delay", (i * 0.12).toFixed(2) + "s");
    });
  });

  var observer = null;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
  }

  function startReveals() {
    reveals.forEach(function (node) {
      if (observer) observer.observe(node);
      else node.classList.add("is-visible");
    });
  }

  /* ---------- sparkles ---------- */
  var sparkleConfig = config.sparkles || {};
  if (sparkleConfig.enabled !== false) {
    var layer = document.getElementById("sparkles");
    var count = Math.min(sparkleConfig.count || 14, 40);
    var rand = function (min, max) { return min + Math.random() * (max - min); };
    var sizeMin = isWater ? 7 : isSakura ? 9 : 9, sizeMax = isWater ? 22 : isSakura ? 15 : 17;
    for (var i = 0; i < count; i++) {
      var spark = el("span", "sparkle");
      var dur = rand(16, 28); // slow drift up the screen
      spark.style.left = rand(4, 96).toFixed(1) + "%";
      spark.style.setProperty("--size", rand(sizeMin, sizeMax).toFixed(1) + "px");
      spark.style.setProperty("--dur", dur.toFixed(1) + "s");
      spark.style.setProperty("--wait", (-rand(0, dur)).toFixed(1) + "s"); // start mid-flight
      spark.style.setProperty("--sway", rand(-40, 40).toFixed(0) + "px");
      spark.style.setProperty("--alpha", rand(0.7, 1).toFixed(2));
      spark.style.setProperty("--tw", rand(2.5, 5).toFixed(1) + "s");
      layer.appendChild(spark);
    }
  }

  /* ---------- doors ---------- */
  doors = document.getElementById("doors");
  var body = document.body;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var opened = false;
  var timers = [];

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function openDoors() {
    if (opened) return;
    opened = true;

    // Classic: doors swing open slowly, then slide away as we "move forward".
    // Water: we sink into deeper water, then the water clears.
    // Sakura: petals rush across while the night sky turns to dawn.
    var swing = reduceMotion ? 50 : (isWater ? 1700 : isSakura ? 2100 : 2000);
    var slide = reduceMotion ? 50 : (isWater ? 1200 : isSakura ? 1300 : 1500);

    if (isWater && !reduceMotion) diveBubbles();
    if (isSakura && !reduceMotion) petalRush();
    doors.classList.add("is-opening");
    // Couple fades in behind the doors so it shows through the doorway
    later(startReveals, reduceMotion ? 0 : 500);

    later(function () {
      doors.classList.add("is-sliding");
      body.classList.remove("is-locked");   // hero zooms forward (CSS transition)
      window.scrollTo(0, 0);
    }, swing);

    later(function () {
      doors.classList.add("is-gone");
      doors.setAttribute("aria-hidden", "true");
    }, swing + slide);
  }

  // A burst of bubbles rushing up past the screen
  function diveBubbles() {
    var r = function (min, max) { return min + Math.random() * (max - min); };
    for (var i = 0; i < 38; i++) {
      var b = el("span", "dive-bubble");
      b.style.left = r(-2, 98).toFixed(1) + "%";
      b.style.setProperty("--size", r(5, 30).toFixed(1) + "px");
      b.style.setProperty("--dur", r(1.3, 2.4).toFixed(2) + "s");
      b.style.setProperty("--wait", r(0, 0.9).toFixed(2) + "s");
      b.style.setProperty("--sway", r(-50, 50).toFixed(0) + "px");
      doors.appendChild(b);
    }
  }

  // Put the start screen back, with no animation, so the intro plays again
  function resetDoors() {
    timers.forEach(clearTimeout);
    timers = [];
    opened = false;
    body.classList.add("no-anim");
    doors.classList.remove("is-opening", "is-sliding", "is-gone");
    doors.removeAttribute("aria-hidden");
    doors.querySelectorAll(".dive-bubble, .rush-petal").forEach(function (b) { b.remove(); });
    reveals.forEach(function (node) { node.classList.remove("is-visible"); });
    body.classList.add("is-locked");
    window.scrollTo(0, 0);
    void body.offsetHeight; // apply the reset before turning animations back on
    body.classList.remove("no-anim");
  }

  // Phones and in-app viewers can restore a page from memory instead of
  // reloading it, which would show it already open. Start over in that case.
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && opened) resetDoors();
  });

  // Guard against "ghost taps". On phones, the tap that opens the invite
  // (in a chat app, a link preview or the Claude viewer) can be delivered
  // to the page a moment later as a click right where the finger was,
  // which would open the start screen before the guest ever sees it.
  // A real tap on the start screen always starts with a pointerdown here;
  // a ghost tap does not. Clicks with no pointerdown are only accepted
  // once the start screen has been on screen for a little while.
  var shownAt = performance.now();
  var pressedAt = -Infinity;
  var GHOST_WINDOW = 1200; // ms

  function markShown() { shownAt = performance.now(); }
  window.addEventListener("pageshow", markShown);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") markShown();
  });

  doors.addEventListener("pointerdown", function () { pressedAt = performance.now(); });

  // Cherry petals rushing across the screen from left to right
  function petalRush() {
    var r = function (min, max) { return min + Math.random() * (max - min); };
    var width = doors.clientWidth;
    for (var i = 0; i < 64; i++) {
      var p = el("span", "rush-petal");
      p.style.top = r(-5, 100).toFixed(1) + "%";
      p.style.setProperty("--size", r(9, 22).toFixed(1) + "px");
      p.style.setProperty("--dx", (width + r(60, 160)).toFixed(0) + "px");
      p.style.setProperty("--dy", r(-120, 60).toFixed(0) + "px");
      p.style.setProperty("--spin", r(240, 720).toFixed(0) + "deg");
      p.style.setProperty("--dur", r(1.1, 2.0).toFixed(2) + "s");
      p.style.setProperty("--wait", r(0, 1.1).toFixed(2) + "s");
      doors.appendChild(p);
    }
  }

  doors.addEventListener("click", function () {
    var now = performance.now();
    var realPress = now - pressedAt < 1500;
    var settled = now - shownAt > GHOST_WINDOW;
    if (realPress || settled) openDoors();
  });
  doors.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openDoors();
    }
  });

  /* ---------- next buttons ---------- */
  document.querySelectorAll("[data-next]").forEach(function (button) {
    button.addEventListener("click", function () {
      var next = button.closest(".screen").nextElementSibling;
      if (next) next.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  });

  // Always start at the top with the doors closed
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
})();
