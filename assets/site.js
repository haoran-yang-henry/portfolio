// Shared by every page: old project links on the start page move on to the projects page, and the
// "Projekte" menu in the top bar (hover on desktop, the chevron button by click, touch or keyboard).
(() => {
  // Links from before the projects page existed (index.html#meeting-kms/1/5 …)
  const legacy = /^#(meeting-kms|customer-agent|kgmistral|data-storytelling)(\/|$)/;
  if (document.documentElement.dataset.page === "home" && legacy.test(location.hash)) {
    location.replace(`projects.html${location.hash}`);
    return;
  }

  function initMenu() {
    const menu = document.querySelector(".menu");
    if (!menu) return;
    const toggle = menu.querySelector(".menu-toggle");
    const panel = menu.querySelector(".mega");
    const hover = matchMedia("(hover: hover) and (pointer: fine)");
    let closeTimer = 0;
    let byHover = false; // opened by the mouse resting on it, not pinned by a click

    const isOpen = () => !panel.hidden;
    function open(viaHover = false) {
      clearTimeout(closeTimer);
      if (!isOpen()) byHover = viaHover;
      panel.hidden = false;
      menu.classList.add("open");
      toggle.setAttribute("aria-expanded", "true");
    }
    function close(returnFocus = false) {
      clearTimeout(closeTimer);
      panel.hidden = true;
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      if (returnFocus) toggle.focus();
    }

    // Hover: open at once, close a moment after the pointer leaves (the way down into the panel
    // crosses a little gap).
    menu.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && hover.matches) open(true);
    });
    menu.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && hover.matches && byHover) closeTimer = setTimeout(close, 200);
    });

    toggle.addEventListener("click", () => {
      if (isOpen() && byHover) byHover = false; // the hover-opened menu stays: pinned
      else if (isOpen()) close();
      else open();
    });

    menu.addEventListener("keydown", (e) => {
      const links = [...panel.querySelectorAll("a")];
      const i = links.indexOf(document.activeElement);
      if (e.key === "Escape" && isOpen()) {
        e.preventDefault();
        close(true);
      } else if (e.key === "ArrowDown" && (e.target === toggle || i >= 0)) {
        e.preventDefault();
        open();
        links[Math.min(links.length - 1, i + 1)]?.focus();
      } else if (e.key === "ArrowUp" && i >= 0) {
        e.preventDefault();
        if (i === 0) toggle.focus();
        else links[i - 1].focus();
      }
    });
    menu.addEventListener("focusout", (e) => {
      if (isOpen() && !menu.contains(e.relatedTarget) && !byHover) close();
    });
    document.addEventListener("click", (e) => {
      if (isOpen() && !menu.contains(e.target)) close();
    });
    // a project on the same page: the menu gets out of the way
    panel.addEventListener("click", (e) => {
      if (e.target.closest("a")) close();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initMenu);
  else initMenu();
})();
