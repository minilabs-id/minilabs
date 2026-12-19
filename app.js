(function () {
  "use strict";

  // 1. Salin kode / perintah dengan umpan balik visual ikon + aria-live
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

  // 2. Tab platform instalasi (indikator geser GPU + navigasi keyboard panah/Home/End)
  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tabContainers = [].slice.call(document.querySelectorAll("[data-tabs]"));
  tabContainers.forEach(function (container) {
    var tabList = container.querySelector(".tab-list");
    var tabs = [].slice.call(container.querySelectorAll('[role="tab"]'));
    var panels = [].slice.call(container.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || !panels.length) return;

    var indicator = null;
    if (tabList) {
      indicator = document.createElement("span");
      indicator.className = "tab-indicator";
      indicator.setAttribute("aria-hidden", "true");
      tabList.insertBefore(indicator, tabList.firstChild);
    }

    function positionIndicator(tab, instant) {
      if (!indicator || !tabList || !tab) return;
      var listRect = tabList.getBoundingClientRect();
      var tabRect = tab.getBoundingClientRect();
      var x = tabRect.left - listRect.left - (tabList.clientLeft || 0);
      var y = tabRect.top - listRect.top - (tabList.clientTop || 0);
      var w = tabRect.width;
      var h = tabRect.height;
      if (!w || !h) return;
      if (instant || reducedMotion) indicator.style.transition = "none";
      indicator.style.transform =
        "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + w.toFixed(1) + "," + h.toFixed(1) + ")";
      if (instant || reducedMotion) {
        requestAnimationFrame(function () {
          if (indicator) indicator.style.transition = "";
        });
      }
      if (!tabList.classList.contains("has-indicator")) {
        tabList.classList.add("has-indicator");
      }
    }

    function activate(tab, moveFocus) {
      var targetId = tab.getAttribute("aria-controls");
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute("aria-selected", selected ? "true" : "false");
        t.setAttribute("tabindex", selected ? "0" : "-1");
      });
      panels.forEach(function (p) {
        var show = p.id === targetId;
        p.hidden = !show;
        if (show && !reducedMotion) {
          p.classList.remove("is-switching");
          requestAnimationFrame(function () {
            p.classList.add("is-switching");
          });
        }
      });
      positionIndicator(tab, false);
      if (moveFocus) tab.focus();
    }

    function syncIndicator(instant) {
      var current =
        tabs.filter(function (t) {
          return t.getAttribute("aria-selected") === "true";
        })[0] || tabs[0];
      positionIndicator(current, instant);
    }

    requestAnimationFrame(function () {
      syncIndicator(true);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        syncIndicator(true);
      });
    }
    if (tabList) {
      tabList.addEventListener(
        "scroll",
        function () {
          syncIndicator(true);
        },
        { passive: true }
      );
    }
    window.addEventListener(
      "resize",
      function () {
        syncIndicator(true);
      },
      { passive: true }
    );
    window.addEventListener(
      "orientationchange",
      function () {
        setTimeout(function () {
          syncIndicator(true);
        }, 120);
      },
      { passive: true }
    );
    if ("ResizeObserver" in window && tabList) {
      var tabRo = new ResizeObserver(function () {
        syncIndicator(true);
      });
      tabRo.observe(tabList);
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

  // 3. Bottom sheet navigasi & TOC dokumentasi mobile (swipe-to-dismiss, focus trap, fade bawah, FAB)
  var sheet = document.getElementById("docs-sheet");
  var sheetFab = document.querySelector("[data-sheet-fab]");
  var sheetBar = document.querySelector(".gb-sheet-bar");
  var activeHeadingId = "";

  function syncMobileTocActive(id) {
    if (!sheet || !id) return;
    var links = [].slice.call(sheet.querySelectorAll("[data-clone-toc] a[href^='#']"));
    links.forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("href") === "#" + id);
    });
  }

  if (sheet) {
    var sheetPanel = sheet.querySelector(".gb-sheet__panel");
    var sheetTitle = sheet.querySelector("[data-sheet-title]");
    var sheetBody = sheet.querySelector(".gb-sheet__body");
    var sheetDragHandles = [].slice.call(sheet.querySelectorAll("[data-sheet-drag]"));
    var sheetTriggers = [].slice.call(document.querySelectorAll("[data-sheet-open]"));
    var sheetPanes = [].slice.call(sheet.querySelectorAll("[data-sheet-pane]"));
    var activeOpener = null;
    var activeMode = "";
    var closeTimer = 0;

    function updateSheetBodyFade() {
      if (!sheetBody) return;
      var maxScroll = sheetBody.scrollHeight - sheetBody.clientHeight;
      if (maxScroll > 6 && sheetBody.scrollTop < maxScroll - 6) {
        sheetBody.setAttribute("data-scroll-bottom", "true");
      } else {
        sheetBody.removeAttribute("data-scroll-bottom");
      }
    }

    function ensureCloned(mode) {
      if (mode === "nav") {
        var navTarget = sheet.querySelector("[data-clone-nav]");
        if (navTarget && !navTarget.firstElementChild) {
          var sourceNav = document.querySelector(".gb-sidebar nav");
          if (sourceNav) navTarget.appendChild(sourceNav.cloneNode(true));
        }
      } else if (mode === "toc") {
        var tocTarget = sheet.querySelector("[data-clone-toc]");
        if (tocTarget && !tocTarget.firstElementChild) {
          var sourceToc = document.querySelector(".gb-toc .gb-toc__list");
          if (sourceToc) tocTarget.appendChild(sourceToc.cloneNode(true));
        }
        if (activeHeadingId) syncMobileTocActive(activeHeadingId);
      }
    }

    function openSheet(mode, opener) {
      clearTimeout(closeTimer);
      activeMode = mode;
      activeOpener = opener || null;
      ensureCloned(mode);

      sheetPanes.forEach(function (pane) {
        var match = pane.getAttribute("data-sheet-pane") === mode;
        pane.hidden = !match;
        if (match && sheetTitle) {
          sheetTitle.textContent = pane.getAttribute("data-title") || "";
        }
      });
      sheetTriggers.forEach(function (btn) {
        btn.setAttribute("aria-expanded", btn.getAttribute("data-sheet-open") === mode ? "true" : "false");
      });

      if (sheetFab) sheetFab.classList.remove("is-visible");
      if (sheetPanel) sheetPanel.style.transform = "";
      sheet.hidden = false;
      document.body.classList.add("sheet-open");

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          sheet.classList.add("is-open");
          var activeLink =
            mode === "nav"
              ? sheet.querySelector("[data-clone-nav] .gb-nav__link.is-active")
              : sheet.querySelector("[data-clone-toc] .gb-toc__link.is-active");
          if (activeLink && activeLink.scrollIntoView) {
            activeLink.scrollIntoView({ block: "center", behavior: "auto" });
          } else if (sheetBody) {
            sheetBody.scrollTop = 0;
          }
          updateSheetBodyFade();
          if (sheetPanel) sheetPanel.focus({ preventScroll: true });
        });
      });
    }

    function closeSheet(restoreFocus) {
      if (sheet.hidden) return;
      sheet.classList.remove("is-open", "is-dragging");
      if (sheetPanel) sheetPanel.style.transform = "";
      sheetTriggers.forEach(function (btn) {
        btn.setAttribute("aria-expanded", "false");
      });
      document.body.classList.remove("sheet-open");
      activeMode = "";

      var finish = function () {
        if (!sheet.classList.contains("is-open")) sheet.hidden = true;
        updateFabVisibility();
        if (restoreFocus && activeOpener && activeOpener.focus) {
          activeOpener.focus({ preventScroll: true });
        }
      };

      clearTimeout(closeTimer);
      if (reducedMotion) finish();
      else closeTimer = setTimeout(finish, 260);
    }

    sheetTriggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        openSheet(btn.getAttribute("data-sheet-open") || "nav", btn);
      });
    });

    if (sheetBody) {
      sheetBody.addEventListener("scroll", updateSheetBodyFade, { passive: true });
      sheetBody.addEventListener("toggle", function () {
        requestAnimationFrame(updateSheetBodyFade);
      }, true);
    }

    sheet.addEventListener("click", function (event) {
      var closeTarget = event.target && event.target.closest ? event.target.closest("[data-sheet-close]") : null;
      if (closeTarget) {
        closeSheet(true);
        return;
      }
      var anchor = event.target && event.target.closest ? event.target.closest("a[href^='#']") : null;
      if (anchor) {
        closeSheet(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (sheet.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeSheet(true);
        return;
      }
      if (event.key === "Tab" && sheetPanel) {
        var focusables = [].slice
          .call(
            sheetPanel.querySelectorAll(
              'button:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"])'
            )
          )
          .filter(function (el) {
            return el.getClientRects().length > 0 && !el.closest("[hidden]");
          });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || document.activeElement === sheetPanel) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener(
      "resize",
      function () {
        if (sheet.hidden) return;
        var vw = window.innerWidth || 0;
        if ((activeMode === "nav" && vw >= 960) || (activeMode === "toc" && vw >= 1240)) {
          closeSheet(false);
        } else {
          updateSheetBodyFade();
        }
      },
      { passive: true }
    );

    // Gestur swipe turun pada pegangan sheet, header sheet, & pull-down saat body di paling atas
    if (sheetPanel) {
      var dragStartY = 0;
      var dragLastY = 0;
      var dragLastT = 0;
      var dragDy = 0;
      var dragVel = 0;
      var dragging = false;
      var activeDragEl = null;

      function startDrag(event, el) {
        if (event.button && event.button !== 0) return;
        if (event.target && event.target.closest && event.target.closest(".gb-sheet__close")) return;
        dragging = true;
        activeDragEl = el;
        dragStartY = event.clientY;
        dragLastY = event.clientY;
        dragLastT = event.timeStamp || Date.now();
        dragDy = 0;
        dragVel = 0;
        sheet.classList.add("is-dragging");
        if (el.setPointerCapture) {
          try {
            el.setPointerCapture(event.pointerId);
          } catch (e) {}
        }
      }

      function moveDrag(event) {
        if (!dragging) return;
        var now = event.timeStamp || Date.now();
        var dt = Math.max(1, now - dragLastT);
        dragVel = (event.clientY - dragLastY) / dt;
        dragLastY = event.clientY;
        dragLastT = now;
        dragDy = Math.max(0, event.clientY - dragStartY);
        sheetPanel.style.transform = "translate3d(0," + dragDy.toFixed(1) + "px,0)";
      }

      function endDrag() {
        if (!dragging) return;
        dragging = false;
        activeDragEl = null;
        sheet.classList.remove("is-dragging");
        if (dragDy > 88 || dragVel > 0.55) {
          closeSheet(true);
        } else {
          sheetPanel.style.transform = "";
        }
      }

      sheetDragHandles.forEach(function (handle) {
        handle.addEventListener("pointerdown", function (event) {
          startDrag(event, handle);
        });
        handle.addEventListener("pointermove", moveDrag);
        handle.addEventListener("pointerup", endDrag);
        handle.addEventListener("pointercancel", endDrag);
      });

      if (sheetBody) {
        var touchStartY = 0;
        var bodyPulling = false;
        sheetBody.addEventListener(
          "touchstart",
          function (event) {
            if (sheetBody.scrollTop <= 0 && event.touches.length === 1) {
              touchStartY = event.touches[0].clientY;
              dragLastY = touchStartY;
              dragLastT = event.timeStamp || Date.now();
              dragDy = 0;
              dragVel = 0;
              bodyPulling = true;
            } else {
              bodyPulling = false;
            }
          },
          { passive: true }
        );
        sheetBody.addEventListener(
          "touchmove",
          function (event) {
            if (!bodyPulling || event.touches.length !== 1) return;
            var y = event.touches[0].clientY;
            var delta = y - touchStartY;
            if (delta > 6 && sheetBody.scrollTop <= 0) {
              var now = event.timeStamp || Date.now();
              var dt = Math.max(1, now - dragLastT);
              dragVel = (y - dragLastY) / dt;
              dragLastY = y;
              dragLastT = now;
              dragDy = delta;
              sheet.classList.add("is-dragging");
              sheetPanel.style.transform = "translate3d(0," + dragDy.toFixed(1) + "px,0)";
            } else if (delta < -4) {
              bodyPulling = false;
              sheet.classList.remove("is-dragging");
              sheetPanel.style.transform = "";
            }
          },
          { passive: true }
        );
        sheetBody.addEventListener("touchend", function () {
          if (!bodyPulling) return;
          bodyPulling = false;
          sheet.classList.remove("is-dragging");
          if (dragDy > 88 || dragVel > 0.55) closeSheet(true);
          else sheetPanel.style.transform = "";
          dragDy = 0;
        });
      }
    }

    function updateFabVisibility() {
      if (!sheetFab || !sheetBar) return;
      var vw = window.innerWidth || 0;
      if (vw >= 1240) {
        sheetFab.hidden = true;
        sheetFab.classList.remove("is-visible");
        return;
      }
      sheetFab.hidden = false;
      var rect = sheetBar.getBoundingClientRect();
      var show = rect.bottom < 48 && sheet.hidden;
      sheetFab.classList.toggle("is-visible", show);
    }

    var fabRaf = 0;
    function scheduleFabVisibility() {
      if (fabRaf) return;
      fabRaf = requestAnimationFrame(function () {
        fabRaf = 0;
        updateFabVisibility();
      });
    }

    updateFabVisibility();
    window.addEventListener("scroll", scheduleFabVisibility, { passive: true });
    window.addEventListener("resize", scheduleFabVisibility, { passive: true });
  }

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
        activeHeadingId = id;
        targets.forEach(function (item) {
          item.link.classList.toggle("is-active", item.el.id === id);
        });
        syncMobileTocActive(id);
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

  // 6. State scroll header & indikator progres baca dokumentasi (GPU scaleX)
  var header = document.querySelector(".site-header");
  var docsShell = document.querySelector(".gb-shell");
  var progressBar = null;
  if (header && docsShell && !reducedMotion) {
    progressBar = document.createElement("div");
    progressBar.className = "reading-progress";
    progressBar.setAttribute("aria-hidden", "true");
    header.appendChild(progressBar);
  }

  var scrollRaf = 0;
  function updateChromeOnScroll() {
    scrollRaf = 0;
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      progressBar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
    }
  }
  function scheduleChromeScroll() {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateChromeOnScroll);
  }
  if (header) {
    window.addEventListener("scroll", scheduleChromeScroll, { passive: true });
    if (progressBar) window.addEventListener("resize", scheduleChromeScroll, { passive: true });
    updateChromeOnScroll();
  }

  // 7. Scroll reveal halus di bawah lipatan (stagger ≤ 5 item, 1x tembak, skip reduced-motion)
  if (!reducedMotion && "IntersectionObserver" in window && !docsShell) {
    var candidates = [].slice.call(
      document.querySelectorAll(
        ".section .project-feature, .planned-card, .principles li, .facts-card, .download-card, .starter-doc-card"
      )
    );
    var vh = window.innerHeight || 800;
    var belowFold = candidates.filter(function (el) {
      return el.getBoundingClientRect().top > vh * 0.96;
    });
    if (belowFold.length) {
      var groupCounts = new WeakMap();
      belowFold.forEach(function (el) {
        var parent = el.parentElement || document.body;
        var idx = groupCounts.get(parent) || 0;
        groupCounts.set(parent, idx + 1);
        el.style.setProperty("--reveal-i", String(Math.min(idx, 4)));
        el.setAttribute("data-reveal", "");
      });

      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) return;
            var target = entry.target;
            target.classList.add("is-inview");
            revealObserver.unobserve(target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      belowFold.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  // 8. Isyarat gradasi/bayangan tepi pada blok kode & tabel yang meluap horizontal
  var scrollables = [].slice.call(document.querySelectorAll(".codeblock pre, .table-wrap"));
  if (scrollables.length) {
    function updateScrollFade(el) {
      var maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 2) {
        el.removeAttribute("data-scroll-left");
        el.removeAttribute("data-scroll-right");
        return;
      }
      if (el.scrollLeft > 2) el.setAttribute("data-scroll-left", "true");
      else el.removeAttribute("data-scroll-left");
      if (el.scrollLeft < maxScroll - 2) el.setAttribute("data-scroll-right", "true");
      else el.removeAttribute("data-scroll-right");
    }

    function updateAllScrollFades() {
      scrollables.forEach(updateScrollFade);
    }

    var scrollRo = "ResizeObserver" in window ? new ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        updateScrollFade(entry.target);
      });
    }) : null;

    scrollables.forEach(function (el) {
      el.addEventListener(
        "scroll",
        function () {
          updateScrollFade(el);
        },
        { passive: true }
      );
      if (scrollRo) scrollRo.observe(el);
    });

    requestAnimationFrame(updateAllScrollFades);
    window.addEventListener("resize", updateAllScrollFades, { passive: true });
    document.addEventListener("click", function (event) {
      if (event.target && event.target.closest && event.target.closest('[role="tab"]')) {
        requestAnimationFrame(updateAllScrollFades);
      }
    });
  }
})();