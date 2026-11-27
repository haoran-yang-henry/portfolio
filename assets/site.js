// Every page: the "Projekte" menu in the top bar. On projects.html (a page of the site for a day)
// it only forwards old links to the portfolio's routes.
(() => {
  const script = document.currentScript;
  if (script?.hasAttribute("data-forward")) {
    const old = { "meeting-kms": "meeting-kms", "customer-agent": "customer-service-agent", kgmistral: "kgmistral", "data-storytelling": "hotelpulse" };
    const [id, ...rest] = location.hash.replace(/^#/, "").split("/");
    location.replace(old[id] ? `./#projects/${[old[id], ...rest].join("/")}` : "./#profile");
    return;
  }

  function initMenu() {
    const menu = document.querySelector(".menu");
    if (!menu) return;
    const button = menu.querySelector(".menu-button");
    const panel = menu.querySelector(".mega");
    const links = () => [...panel.querySelectorAll("a")];
    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    let closeTimer = 0;
    let byHover = false; // opened by the mouse resting on it (a click pins it open)

    const isOpen = () => !panel.hidden;
    function open(viaHover = false) {
      clearTimeout(closeTimer);
      if (!isOpen()) byHover = viaHover;
      panel.hidden = false;
      menu.classList.add("open");
      button.setAttribute("aria-expanded", "true");
    }
    function close(returnFocus = false) {
      clearTimeout(closeTimer);
      if (!isOpen()) return;
      panel.hidden = true;
      menu.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
      if (returnFocus) button.focus();
    }

    // Mouse: open on hover, close a moment after leaving (the way down into the panel crosses a gap)
    menu.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && mouse.matches) open(true);
    });
    menu.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && mouse.matches && byHover) closeTimer = setTimeout(close, 220);
    });
    // Click, tap, Enter, Space
    button.addEventListener("click", () => {
      if (isOpen() && byHover) byHover = false;
      else if (isOpen()) close();
      else open();
    });
    // Keys: ↓ into the list, ↑/↓ through it, Escape closes and returns to the button
    menu.addEventListener("keydown", (e) => {
      const items = links();
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape" && isOpen()) {
        e.preventDefault();
        close(true);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        open();
        items[Math.min(items.length - 1, i + 1)]?.focus();
      } else if (e.key === "ArrowUp" && i >= 0) {
        e.preventDefault();
        if (i === 0) button.focus();
        else items[i - 1].focus();
      }
    });
    menu.addEventListener("focusout", (e) => {
      if (!menu.contains(e.relatedTarget) && !byHover) close();
    });
    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target)) close();
    });
    panel.addEventListener("click", (e) => {
      if (e.target.closest("a")) close();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initMenu);
  else initMenu();
})();
