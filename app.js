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

  // 2. Tab platform instalasi (klik + navigasi keyboard panah kiri/kanan/Home/End)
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

  // 3. Kloning malas panel menu & TOC ponsel dari sidebar/TOC desktop (anti-duplikasi DOM)
  var mobilePanels = [].slice.call(document.querySelectorAll(".docs-mobile-panel"));
  mobilePanels.forEach(function (panel) {
    panel.addEventListener("toggle", function () {
      if (!panel.open) return;
      var navTarget = panel.querySelector("[data-clone-nav]");
      if (navTarget && !navTarget.firstElementChild) {
        var sourceNav = document.querySelector(".gb-sidebar nav");
        if (sourceNav) navTarget.appendChild(sourceNav.cloneNode(true));
      }
      var tocTarget = panel.querySelector("[data-clone-toc]");
      if (tocTarget && !tocTarget.firstElementChild) {
        var sourceToc = document.querySelector(".gb-toc .gb-toc__list");
        if (sourceToc) tocTarget.appendChild(sourceToc.cloneNode(true));
      }
    });

    panel.addEventListener("click", function (event) {
      var anchor = event.target && event.target.closest ? event.target.closest("a[href^='#']") : null;
      if (anchor) panel.open = false;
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
})();