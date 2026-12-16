/* ───────────────────────────────────────────────────────────────────────────
   Emillie de Keulenaar — site behaviour
   Section scrollspy, show-more toggles, and the bug.
   No dependencies.
   ──────────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  /* ── Show-more toggles ────────────────────────────────────────────────── */
  document.querySelectorAll("[data-collapse]").forEach(function (box) {
    var keep  = parseInt(box.dataset.collapse, 10),
        kids  = Array.prototype.filter.call(box.children, function (el) {
                  return el.nodeType === 1;
                }),
        extra = kids.length - keep;

    if (extra <= 0) { box.classList.remove("hide-extra"); return; }

    kids.slice(keep).forEach(function (el) { el.classList.add("x"); });

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "more";
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = "Show " + extra + " more " + (box.dataset.label || "entries");
    box.insertAdjacentElement("afterend", btn);

    btn.addEventListener("click", function () {
      var open = box.classList.toggle("hide-extra") === false;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open
        ? "Show fewer " + (box.dataset.label || "entries")
        : "Show " + extra + " more " + (box.dataset.label || "entries");
      if (!open) box.scrollIntoView({ block: "nearest" });
    });
  });

  /* ── Scrollspy ────────────────────────────────────────────────────────── */
  var links = {};
  document.querySelectorAll('nav.toc a[href^="#"]').forEach(function (a) {
    links[a.getAttribute("href").slice(1)] = a;
  });

  var bands = Array.prototype.slice.call(document.querySelectorAll("section.band"));

  function mark(id) {
    Object.keys(links).forEach(function (k) {
      if (k === id) links[k].setAttribute("aria-current", "true");
      else links[k].removeAttribute("aria-current");
    });
  }

  /* A plain scroll calculation rather than an IntersectionObserver: the
     trailing sections are only ~150px tall, so with a narrow observer band
     they can slip through without ever triggering, leaving nothing marked
     at the foot of the page. Here the last section to have passed a line a
     quarter down the viewport wins, and hitting the bottom always selects
     the final section. */
  // Offsets are cached so the scroll handler is pure arithmetic and never
  // forces a layout; measure() is re-run whenever the page can reflow.
  var tops = [], docH = 0;

  function measure() {
    tops = bands.map(function (b) { return { id: b.id, top: b.offsetTop }; });
    docH = document.body.scrollHeight;
    spy();
  }

  function spy() {
    if (!tops.length) return;
    var y = window.scrollY, vh = window.innerHeight;
    var probe = y + vh * 0.25;

    if (y + vh >= docH - 2) return mark(tops[tops.length - 1].id);
    if (probe < tops[0].top) return mark(null);

    var active = tops[0].id;
    for (var i = 0; i < tops.length; i++) {
      if (tops[i].top <= probe) active = tops[i].id;
    }
    mark(active);
  }

  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", measure);
  // expanding a collapsed list moves every section below it
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".more")) setTimeout(measure, 0);
  });
  if (document.readyState === "complete") measure();
  else window.addEventListener("load", measure);
  measure();

  /* ── Colophon year ────────────────────────────────────────────────────── */
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();
})();


/* ── The bug ────────────────────────────────────────────────────────────────
   One pixel beetle, wandering the window at a crawl. It walks for a few
   seconds, stops to think, turns, walks on; near an edge it steers back in.
   Its legs are two frames swapped by CSS, so they only move while it does.
   Nothing here touches the page's layout or its events: the element is fixed,
   pointer-events are off, and the loop sleeps whenever the tab is hidden. */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var ART =
    '<svg viewBox="0 0 11 13" width="16" height="19" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' +
      '<g fill="currentColor">' +
        '<rect x="2" y="0" width="1" height="1"/><rect x="3" y="1" width="1" height="1"/>' +
        '<rect x="8" y="0" width="1" height="1"/><rect x="7" y="1" width="1" height="1"/>' +
        '<rect x="4" y="2" width="3" height="2"/>' +
        '<rect x="3" y="4" width="5" height="2"/>' +
        // the wing cases, split by a one-pixel seam, closed at the tail
        '<rect x="3" y="6" width="2" height="6"/><rect x="6" y="6" width="2" height="6"/>' +
        '<rect x="4" y="12" width="3" height="1"/>' +
      '</g>' +
      '<g class="legs a" fill="currentColor">' +
        '<rect x="0" y="4" width="3" height="1"/><rect x="8" y="5" width="3" height="1"/>' +
        '<rect x="0" y="7" width="3" height="1"/><rect x="8" y="8" width="3" height="1"/>' +
        '<rect x="0" y="10" width="3" height="1"/><rect x="8" y="11" width="3" height="1"/>' +
      '</g>' +
      '<g class="legs b" fill="currentColor">' +
        '<rect x="0" y="5" width="3" height="1"/><rect x="8" y="4" width="3" height="1"/>' +
        '<rect x="0" y="8" width="3" height="1"/><rect x="8" y="7" width="3" height="1"/>' +
        '<rect x="0" y="11" width="3" height="1"/><rect x="8" y="10" width="3" height="1"/>' +
      '</g>' +
    '</svg>';

  var el = document.createElement("div");
  el.className = "bug";
  el.innerHTML = ART;
  document.body.appendChild(el);

  var MARGIN = 26,          // how close to an edge it will go
      SPEED  = 15,          // pixels a second: a crawl, not a scurry
      TURN   = 0.9;         // radians a second of aimless wander

  var w = 0, h = 0;
  function bounds() { w = window.innerWidth; h = window.innerHeight; }
  bounds();
  window.addEventListener("resize", function () {
    bounds();
    x = Math.min(Math.max(x, MARGIN), w - MARGIN);
    y = Math.min(Math.max(y, MARGIN), h - MARGIN);
  });

  var x = MARGIN + Math.random() * Math.max(1, w - 2 * MARGIN),
      y = h - MARGIN - Math.random() * 120,
      head = Math.random() * Math.PI * 2,
      walking = true,
      until = 0,
      last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function phase(now) {               // walk a while, then stop a while
    walking = !walking;
    until = now + (walking ? rand(2600, 7000) : rand(1400, 5200));
    if (!walking) head += rand(-1.2, 1.2);
    el.classList.toggle("walk", walking);
  }

  function draw() {
    // the beetle is drawn facing up, so its heading is a quarter turn off
    el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) " +
                         "rotate(" + (head * 180 / Math.PI + 90).toFixed(1) + "deg)";
  }

  function step(now) {
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 0.05);   // a long pause must not teleport it
    last = now;
    if (!until) until = now + rand(1200, 3000);
    if (now > until) phase(now);

    if (walking) {
      head += rand(-TURN, TURN) * dt;

      // steer away from an edge rather than bouncing off it
      var ax = 0, ay = 0;
      if (x < MARGIN) ax = 1; else if (x > w - MARGIN) ax = -1;
      if (y < MARGIN) ay = 1; else if (y > h - MARGIN) ay = -1;
      if (ax || ay) {
        var want = Math.atan2(ay || Math.sin(head), ax || Math.cos(head)),
            d = Math.atan2(Math.sin(want - head), Math.cos(want - head));
        head += d * Math.min(1, 3.2 * dt);
      }

      x += Math.cos(head) * SPEED * dt;
      y += Math.sin(head) * SPEED * dt;
      x = Math.min(Math.max(x, 2), w - 2);
      y = Math.min(Math.max(y, 2), h - 2);
    }

    draw();
    raf = requestAnimationFrame(step);
  }

  var raf = 0;
  el.classList.add("walk");
  draw();
  raf = requestAnimationFrame(step);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = 0; raf = requestAnimationFrame(step); }
  });
})();
