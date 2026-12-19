(function () {
  "use strict";

  // 1. Reveal hero dengan double rAF (tanpa forced synchronous layout offsetWidth)
  var heroMotion = [].slice.call(document.querySelectorAll("[data-hero-reveal]"));
  if (heroMotion.length) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        heroMotion.forEach(function (el) {
          el.setAttribute("data-shown", "");
        });
      });
    });

    // Lepas will-change pada kata Text Reveal setelah seluruh animasi masuk selesai
    var trvEl = document.querySelector(".ui-trv[data-hero-reveal]");
    if (trvEl) {
      var words = trvEl.querySelectorAll(".ui-trv__p");
      var remaining = words.length;
      if (remaining > 0) {
        trvEl.addEventListener("animationend", function onEnd(event) {
          if (event.target && event.target.classList && event.target.classList.contains("ui-trv__p")) {
            remaining--;
            if (remaining <= 0) {
              trvEl.classList.add("is-revealed");
              trvEl.removeEventListener("animationend", onEnd);
            }
          }
        });
      }
    }
  }

  // 2. Bongkar-pasang logo 14x9 di background Hero (cache geometri + transform langsung)
  var openHero = document.querySelector(".hero[data-hero-reveal]");
  var logoBg = document.querySelector("[data-hero-logo-bg]");
  var logoSvg = logoBg ? logoBg.querySelector(".hero-logo-svg") : null;
  var hlNodes = logoSvg ? [].slice.call(logoSvg.querySelectorAll("[data-hl-cell]")) : [];
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!openHero || !logoBg || !logoSvg || !hlNodes.length || reducedMotion) return;

  var cells = hlNodes.map(function (node) {
    return {
      el: node,
      cx: parseFloat(node.getAttribute("data-cx") || "0"),
      cy: parseFloat(node.getAttribute("data-cy") || "0"),
      dx: parseFloat(node.getAttribute("data-dx") || "0"),
      dy: parseFloat(node.getAttribute("data-dy") || "0"),
      hx: 0,
      hy: 0,
      lastX: 0,
      lastY: 0,
    };
  });

  var pointer = { active: false, x: 0, y: 0 };
  var impulse = { x: 0, y: 0, strength: 0 };
  var scrollProgress = 0;
  var rafId = 0;
  var geom = { heroTop: 0, heroSpan: 320, svgLeft: 0, svgTop: 0, svgW: 0, svgH: 0 };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function measureGeometry() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var heroRect = openHero.getBoundingClientRect();
    var svgRect = logoSvg.getBoundingClientRect();
    geom.heroTop = heroRect.top + scrollY;
    geom.heroSpan = Math.max(220, heroRect.height * 0.78);
    geom.svgLeft = svgRect.left;
    geom.svgTop = svgRect.top + scrollY;
    geom.svgW = svgRect.width;
    geom.svgH = svgRect.height;
  }

  function updateScrollProgress() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    scrollProgress = clamp((scrollY - geom.heroTop) / geom.heroSpan, 0, 1);
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  var lastOpacity = -1;

  function tick() {
    rafId = 0;
    var moving = false;

    var nextOpacity = 1 - scrollProgress * 0.68;
    if (Math.abs(nextOpacity - lastOpacity) > 0.005) {
      logoBg.style.setProperty("--hl-scroll-opacity", nextOpacity.toFixed(3));
      lastOpacity = nextOpacity;
    }

    var hasImpulse = impulse.strength > 0.015;
    if (hasImpulse) moving = true;

    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      var tx = scrollProgress * c.dx * 1.15;
      var ty = scrollProgress * c.dy * 1.15;

      if (pointer.active) {
        var vx = c.cx - pointer.x;
        var vy = c.cy - pointer.y;
        var dist = Math.hypot(vx, vy);
        if (dist > 0.5 && dist < 185) {
          var force = Math.pow(1 - dist / 185, 1.35) * 40;
          tx += (vx / dist) * force;
          ty += (vy / dist) * force;
        }
      }

      if (hasImpulse) {
        var ix = c.cx - impulse.x;
        var iy = c.cy - impulse.y;
        var idist = Math.hypot(ix, iy);
        if (idist > 0.5 && idist < 260) {
          var iforce = Math.pow(1 - idist / 260, 1.2) * 34 * impulse.strength;
          tx += (ix / idist) * iforce;
          ty += (iy / idist) * iforce;
        }
      }

      c.hx += (tx - c.hx) * 0.2;
      c.hy += (ty - c.hy) * 0.2;

      if (Math.abs(tx - c.hx) > 0.04 || Math.abs(ty - c.hy) > 0.04) {
        moving = true;
      } else {
        c.hx = tx;
        c.hy = ty;
      }

      if (Math.abs(c.hx - c.lastX) > 0.01 || Math.abs(c.hy - c.lastY) > 0.01) {
        if (Math.abs(c.hx) < 0.01 && Math.abs(c.hy) < 0.01) {
          c.el.style.transform = "";
          c.lastX = 0;
          c.lastY = 0;
        } else {
          c.el.style.transform = "translate3d(" + c.hx.toFixed(2) + "px," + c.hy.toFixed(2) + "px,0)";
          c.lastX = c.hx;
          c.lastY = c.hy;
        }
      }
    }

    if (hasImpulse) {
      impulse.strength *= 0.87;
      if (impulse.strength <= 0.015) impulse.strength = 0;
    }

    if (moving) schedule();
  }

  openHero.addEventListener("pointerenter", measureGeometry);

  openHero.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    if (!geom.svgW || !geom.svgH) measureGeometry();
    if (!geom.svgW || !geom.svgH) return;
    var scrollY = window.scrollY || window.pageYOffset || 0;
    pointer.x = ((event.clientX - geom.svgLeft) / geom.svgW) * 720 - 80;
    pointer.y = ((event.clientY - (geom.svgTop - scrollY)) / geom.svgH) * 520 - 80;
    pointer.active = true;
    schedule();
  });

  openHero.addEventListener(
    "pointerdown",
    function (event) {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      measureGeometry();
      if (!geom.svgW || !geom.svgH) return;
      var scrollY = window.scrollY || window.pageYOffset || 0;
      impulse.x = ((event.clientX - geom.svgLeft) / geom.svgW) * 720 - 80;
      impulse.y = ((event.clientY - (geom.svgTop - scrollY)) / geom.svgH) * 520 - 80;
      impulse.strength = 1;
      schedule();
    },
    { passive: true }
  );

  openHero.addEventListener("pointerleave", function () {
    if (!pointer.active) return;
    pointer.active = false;
    schedule();
  });

  window.addEventListener(
    "scroll",
    function () {
      updateScrollProgress();
      schedule();
    },
    { passive: true }
  );

  window.addEventListener(
    "resize",
    function () {
      measureGeometry();
      updateScrollProgress();
      schedule();
    },
    { passive: true }
  );

  measureGeometry();
  updateScrollProgress();
  if (scrollProgress > 0) schedule();
})();
