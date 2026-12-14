(function () {
  "use strict";

  // 0. Tandai elemen hero affectUI & rakit awal blok logo dengan rAF agar transisi berjalan halus
  var heroMotion = [].slice.call(document.querySelectorAll("[data-hero-reveal]"));
  if (heroMotion.length) {
    var heroEl = document.querySelector(".hero[data-hero-reveal]");
    if (heroEl) void heroEl.offsetWidth;
    requestAnimationFrame(function () {
      heroMotion.forEach(function (el) {
        el.setAttribute("data-shown", "");
      });
    });
  }

  // 1. Reveal halus hanya untuk elemen below-the-fold
  var elements = [].slice.call(document.querySelectorAll("[data-reveal]"));
  if (elements.length) {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var show = function (el) {
      el.classList.add("is-visible");
    };
    if (reduced || !("IntersectionObserver" in window)) {
      elements.forEach(show);
    } else {
      var observer = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              show(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
      );
      elements.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  // 2. Salin kode / perintah dengan umpan balik visual ikon + aria-live
  var liveRegion = document.getElementById("copy-status");
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } finally {
      document.body.removeChild(ta);
    }
  }

  document.addEventListener("click", function (event) {
    var btn = event.target && event.target.closest ? event.target.closest("[data-copy]") : null;
    if (!btn) return;
    var wrap = btn.closest(".codeblock");
    var code = wrap ? wrap.querySelector("code") : null;
    if (!code) return;

    var text = code.textContent || "";
    var labelNode = btn.querySelector(".copy-btn__text") || btn;
    var origLabel = btn.getAttribute("data-orig-label") || labelNode.textContent || "";
    var copiedLabel = btn.getAttribute("data-copied-label") || "Copied";
    btn.setAttribute("data-orig-label", origLabel);

    var done = function () {
      labelNode.textContent = copiedLabel;
      btn.setAttribute("data-copied", "true");
      if (liveRegion) liveRegion.textContent = copiedLabel;
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(function () {
        labelNode.textContent = origLabel;
        btn.removeAttribute("data-copied");
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  });

  // 3. Tab platform instalasi (klik + navigasi keyboard panah kiri/kanan/Home/End)
  var tabContainers = [].slice.call(document.querySelectorAll("[data-tabs]"));
  tabContainers.forEach(function (container) {
    var tabs = [].slice.call(container.querySelectorAll('[role="tab"]'));
    var panels = [].slice.call(container.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || !panels.length) return;

    function activate(tab, moveFocus) {
      var targetId = tab.getAttribute("aria-controls");
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute("aria-selected", selected ? "true" : "false");
        t.setAttribute("tabindex", selected ? "0" : "-1");
      });
      panels.forEach(function (p) {
        p.hidden = p.id !== targetId;
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activate(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        var nextIndex = -1;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex !== -1) {
          event.preventDefault();
          activate(tabs[nextIndex], true);
        }
      });
    });
  });

  // 4. Penanda heading aktif pada TOC kanan GitBook (desktop) + pastikan link aktif sidebar terlihat
  var activeSidebarLink = document.querySelector(".gb-sidebar .gb-nav__link.is-active");
  if (activeSidebarLink && activeSidebarLink.scrollIntoView) {
    activeSidebarLink.scrollIntoView({ block: "nearest", behavior: "auto" });
  }

  var tocLinks = [].slice.call(document.querySelectorAll(".gb-toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var targets = tocLinks
      .map(function (a) {
        var id = a.getAttribute("href").slice(1);
        return { link: a, el: document.getElementById(id) };
      })
      .filter(function (item) {
        return Boolean(item.el);
      });

    if (targets.length) {
      var activeId = "";
      var setActive = function (id) {
        if (!id || id === activeId) return;
        activeId = id;
        targets.forEach(function (item) {
          item.link.classList.toggle("is-active", item.el.id === id);
        });
      };

      setActive(targets[0].el.id);

      var tocObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) setActive(entry.target.id);
          });
        },
        { rootMargin: "-84px 0px -70% 0px", threshold: 0 }
      );

      targets.forEach(function (item) {
        tocObserver.observe(item.el);
      });
    }
  }

  // 5. Adaptasi bahasa halaman 404 otomatis ketika URL diawali /en/
  var notFound = document.querySelector("[data-404]");
  if (notFound && /^\/en(?:\/|$)/.test(window.location.pathname)) {
    document.documentElement.lang = "en";
    var enTitle = notFound.getAttribute("data-en-title");
    if (enTitle) document.title = enTitle;
    [].slice.call(notFound.querySelectorAll("[data-en-text]")).forEach(function (el) {
      el.textContent = el.getAttribute("data-en-text") || "";
    });
    [].slice.call(notFound.querySelectorAll("[data-en-href]")).forEach(function (el) {
      el.setAttribute("href", el.getAttribute("data-en-href") || "/en/");
    });
  }

  // 6. Bongkar-pasang logo 14x9 langsung di background Hero (reaktif ke kursor & scroll)
  var openHero = document.querySelector(".hero[data-hero-reveal]");
  var logoBg = document.querySelector("[data-hero-logo-bg]");
  var logoSvg = logoBg ? logoBg.querySelector(".hero-logo-svg") : null;
  var hlNodes = logoSvg ? [].slice.call(logoSvg.querySelectorAll("[data-hl-cell]")) : [];
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (openHero && logoBg && logoSvg && hlNodes.length && !reducedMotion) {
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
    var scrollProgress = 0;
    var rafId = 0;

    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }

    function updateScrollProgress() {
      var rect = openHero.getBoundingClientRect();
      var span = Math.max(220, rect.height * 0.78);
      scrollProgress = clamp(-rect.top / span, 0, 1);
    }

    function schedule() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function tick() {
      rafId = 0;
      var moving = false;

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

        c.hx += (tx - c.hx) * 0.22;
        c.hy += (ty - c.hy) * 0.22;

        if (Math.abs(tx - c.hx) > 0.04 || Math.abs(ty - c.hy) > 0.04) {
          moving = true;
        } else {
          c.hx = tx;
          c.hy = ty;
        }

        if (Math.abs(c.hx - c.lastX) > 0.01 || Math.abs(c.hy - c.lastY) > 0.01) {
          c.el.style.setProperty("--hx", c.hx.toFixed(2));
          c.el.style.setProperty("--hy", c.hy.toFixed(2));
          c.lastX = c.hx;
          c.lastY = c.hy;
        }
      }

      if (moving) schedule();
    }

    openHero.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var svgRect = logoSvg.getBoundingClientRect();
      if (!svgRect.width || !svgRect.height) return;
      pointer.x = ((event.clientX - svgRect.left) / svgRect.width) * 720 - 80;
      pointer.y = ((event.clientY - svgRect.top) / svgRect.height) * 520 - 80;
      pointer.active = true;
      schedule();
    });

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
        updateScrollProgress();
        schedule();
      },
      { passive: true }
    );

    updateScrollProgress();
    if (scrollProgress > 0) schedule();
  }
})();