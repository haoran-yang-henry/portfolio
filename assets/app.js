// The portfolio as one page with routes: #profile (default) and #projects/<slug>, one view at a time.
// Every demo is a DOM recording (rrweb) of its live run (scripts/record-demo.mjs), played like a
// video with chapters:
//   "Automatisch abspielen" – everything, then from the start again
//   a feature (scene)       – that feature in a loop
//   a step                  – that step in a loop
// A click on the screen (or Space) pauses. ←/→ loop the previous/next step. The progress line
// under the screen can be dragged or clicked to jump within what plays (←/→ ±5 s on its focus).
// A demo plays only while its project is open and the demo is on screen; leaving a project stops it.
// Routes: #profile, #projects/<slug>[/<scene>[/<step>]], #projects/meeting-kms/ergebnisse.
(() => {
  const LOOP_REST_MS = 1400; // the end state stays this long before a loop starts again
  const siteBase = new URL(".", location.href).href;
  const svg = (inner) =>
    `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICONS = {
    play: svg('<path d="M5 3.5v9l7-4.5z" fill="currentColor"/>'),
    full: svg('<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>'),
  };
  /** German source text → current language (assets/i18n.js). */
  const t = (de) => (window.I18N ? window.I18N.t(de) : de);
  let active = null; // the open project
  /** The open project's URL follows what plays (feature, step), without new history entries. */
  const setRoute = (value) => {
    if (!active || value.split("/")[1] !== active.id) return;
    const next = `#${value}`;
    if (location.hash !== next) history.replaceState(null, "", next);
  };

  function createProject(article) {
    const id = article.dataset.slug;
    const base = `projects/${id}`;
    const title = article.querySelector("h1").textContent;
    const replayUrl = article.dataset.replay;
    const showcase = article.querySelector(".showcase");
    const screen = article.querySelector(".screen");
    const pausedBadge = screen.querySelector(".paused");
    const featureButtons = Array.from(article.querySelectorAll(".feature"));
    const controls = article.querySelector(".controls");

    const autoButton = document.createElement("button");
    autoButton.type = "button";
    autoButton.className = "autoplay";
    autoButton.innerHTML = `${ICONS.play}<span></span>`;
    const fullButton = document.createElement("button");
    fullButton.type = "button";
    fullButton.className = "icon";
    fullButton.innerHTML = ICONS.full;
    fullButton.hidden = !showcase.requestFullscreen;
    controls.append(autoButton, fullButton);

    const progress = document.createElement("div");
    progress.className = "progress";
    const bar = document.createElement("i");
    progress.append(bar);
    screen.append(progress);
    screen.tabIndex = 0;
    screen.setAttribute("role", "button");

    // Seeking: a strip over the screen's bottom edge. It sits next to the screen, not inside it:
    // the screen is a button, and a slider inside a button is lost to screen readers.
    const seek = document.createElement("div");
    seek.className = "seek";
    seek.tabIndex = 0;
    seek.hidden = true; // until the recording is there
    seek.setAttribute("role", "slider");
    seek.setAttribute("aria-valuemin", "0");
    const thumb = document.createElement("span");
    thumb.className = "seek-thumb";
    seek.append(thumb);
    screen.parentElement.append(seek);
    // the play symbol in the middle of the screen while the line is operated; it fades out after
    const seekBadge = document.createElement("span");
    seekBadge.className = "seek-badge";
    seekBadge.setAttribute("aria-hidden", "true");
    screen.append(seekBadge);

    const state = {
      data: null,
      loading: null,
      replayer: null,
      holder: null,
      kind: "all", // all | scene | step
      range: null,
      scene: 1,
      step: 0,
      title: "",
      text: "",
      paused: false,
      pausedByPage: false,
      raf: 0,
      restart: 0,
      scrub: null, // while the progress line is operated
      second: -1, // the slider's value in whole seconds
      badgeTimer: 0,
    };

    // ── Recording ───────────────────────────────────────────────────────
    const marks = (type) => state.data.marks.filter((m) => m.type === type);
    /** Last moment of the tour; the replayer's clock stops at the last event. */
    const endTime = () => {
      const end = state.data.marks.find((m) => m.type === "end");
      return Math.min(end ? end.t : state.data.duration, state.data.duration);
    };
    const allRange = () => ({ start: 0, end: endTime() });
    function sceneRange(scene) {
      const scenes = marks("scene");
      const i = scenes.findIndex((m) => m.scene === scene);
      return { start: scenes[i].t, end: Math.min(i + 1 < scenes.length ? scenes[i + 1].t : endTime(), endTime()) };
    }
    function stepRange(scene, step) {
      const steps = marks("step");
      const i = steps.findIndex((m) => m.scene === scene && m.step === step);
      const next = steps[i + 1];
      return { start: steps[i].t, end: next && next.scene === scene ? next.t : sceneRange(scene).end };
    }

    function load() {
      if (state.loading) return state.loading;
      state.loading = fetch(replayUrl)
        .then((r) => r.text())
        .then((text) => {
          state.data = JSON.parse(text.split("__BASE__/").join(siteBase));
          state.data.outline.forEach((scene, si) => {
            const list = featureButtons[si]?.parentElement.querySelector(".steps");
            if (!list) return;
            scene.steps.forEach((step, ki) => {
              const item = document.createElement("li");
              item.dataset.step = String(ki + 1);
              const button = document.createElement("button");
              button.type = "button";
              button.className = "step";
              const label = document.createElement("span");
              label.dataset.de = step.title;
              label.textContent = t(step.title);
              button.append(label);
              button.addEventListener("click", () => playStep(si + 1, ki + 1));
              item.append(button);
              list.append(item);
            });
          });
          const holder = document.createElement("div");
          holder.className = "replay";
          screen.prepend(holder);
          state.holder = holder;
          state.replayer = new window.rrweb.Replayer(state.data.events, {
            root: holder,
            mouseTail: false,
            showWarning: false,
            showDebug: false,
            triggerFocus: false,
            skipInactive: false,
            speed: 1,
          });
          // rrweb rebuilds the replay document with document.open() and leaves it open, so the
          // browser tab keeps showing "loading"; close it after every rebuild (start, loops).
          state.replayer.on("fullsnapshot-rebuilded", () => {
            try {
              state.replayer.iframe.contentDocument?.close();
            } catch {
              /* nothing to close */
            }
          });
          fit();
          holder.classList.add("on");
          seek.hidden = false;
          return state.data;
        });
      return state.loading;
    }

    const fit = () => {
      const wrapper = state.holder?.querySelector(".replayer-wrapper");
      if (wrapper && state.data) wrapper.style.transform = `scale(${screen.clientWidth / state.data.width})`;
    };
    new ResizeObserver(fit).observe(screen);

    // ── Playback ────────────────────────────────────────────────────────
    function stopTimers() {
      cancelAnimationFrame(state.raf);
      clearTimeout(state.restart);
      state.raf = 0;
      state.restart = 0;
    }

    /** Feature, step and caption at time t, from the marks. */
    function follow(t) {
      let scene = 1;
      let step = 0;
      let title = "";
      let text = "";
      for (const m of state.data.marks) {
        if (m.t > t) break;
        if (m.type === "scene") {
          scene = m.scene;
          step = 0;
          title = "";
          text = "";
        } else if (m.type === "step") {
          step = m.step;
          title = m.title;
          text = m.text;
        } else if (m.type === "text") {
          if (m.title) title = m.title;
          text = m.text;
        }
      }
      if (scene !== state.scene || step !== state.step || text !== state.text || title !== state.title) {
        Object.assign(state, { scene, step, title, text });
        render();
      }
    }

    function show(t) {
      const { start, end } = state.range;
      follow(Math.min(t, end - 1)); // the next step starts at `end`
      const share = Math.max(0, Math.min(1, (t - start) / (end - start)));
      bar.style.transform = `scaleX(${share})`;
      seek.style.setProperty("--x", String(share));
      const second = Math.round((share * (end - start)) / 1000);
      if (second !== state.second) {
        state.second = second;
        seek.setAttribute("aria-valuenow", String(second));
        seek.setAttribute("aria-valuetext", `${clock(second)} / ${clock(Math.round((end - start) / 1000))}`);
      }
      // the playing feature's rail fills with its progress
      const rail = featureButtons[state.scene - 1]?.parentElement;
      if (rail && marks("scene").some((m) => m.scene === state.scene)) {
        const scene = sceneRange(state.scene);
        rail.style.setProperty("--p", String(Math.max(0, Math.min(1, (t - scene.start) / (scene.end - scene.start)))));
      }
    }

    function tick() {
      const t = state.replayer.getCurrentTime();
      show(t);
      if (t >= state.range.end - 30) {
        state.replayer.pause(state.range.end - 1); // rest on the end state, then loop
        show(state.range.end);
        state.restart = setTimeout(() => {
          state.restart = 0;
          if (state.paused) return;
          state.replayer.play(state.range.start);
          state.raf = requestAnimationFrame(tick);
        }, LOOP_REST_MS);
        return;
      }
      state.raf = requestAnimationFrame(tick);
    }

    function start(kind, range, from = range.start, route = base) {
      stopTimers();
      Object.assign(state, { kind, range, paused: false, second: -1 });
      seek.setAttribute("aria-valuemax", String(Math.round((range.end - range.start) / 1000)));
      state.replayer.play(from);
      show(from);
      render();
      setRoute(route);
      state.raf = requestAnimationFrame(tick);
    }

    async function playAll() {
      await load();
      if (state.kind === "all" && state.paused) return togglePause();
      const now = state.replayer.getCurrentTime();
      // From a loop: carry on from here. Already playing everything: from the start.
      const from = state.kind === "all" || now >= endTime() - 100 ? 0 : now;
      start("all", allRange(), from);
    }
    async function playScene(scene) {
      await load();
      start("scene", sceneRange(scene), undefined, `${base}/${scene}`);
    }
    async function playStep(scene, step) {
      await load();
      start("step", stepRange(scene, step), undefined, `${base}/${scene}/${step}`);
    }

    function togglePause() {
      if (!state.replayer || !state.range || state.scrub) return;
      if (state.paused) {
        state.paused = false;
        const t = state.replayer.getCurrentTime();
        state.replayer.play(t >= state.range.end - 30 ? state.range.start : t);
        state.raf = requestAnimationFrame(tick);
      } else {
        state.paused = true;
        stopTimers();
        state.replayer.pause();
      }
      render();
    }

    // ── Seeking on the progress line ────────────────────────────────────
    const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    function timeAt(clientX) {
      const box = seek.getBoundingClientRect();
      const { start, end } = state.range;
      return start + Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * (end - start);
    }
    /** Hold the replay while the line is operated; remember whether it was playing. */
    function beginScrub() {
      if (!state.replayer || !state.range) return false;
      if (!state.scrub) {
        state.scrub = { resume: !state.paused, to: null, shown: null, frame: 0, since: performance.now() };
        stopTimers();
        state.replayer.pause();
        seek.classList.add("is-dragging");
        clearTimeout(state.badgeTimer);
        seekBadge.classList.add("on");
      }
      return true;
    }
    /** Line, rail and feature list follow at once; the replay's frame at most once per frame. */
    function scrubTo(t) {
      const scrub = state.scrub;
      const { start, end } = state.range;
      scrub.to = Math.max(start, Math.min(end - 1, t));
      show(scrub.to);
      if (scrub.frame) return;
      scrub.frame = requestAnimationFrame(function apply() {
        // the first frame only shows the symbol, so it fades in before the jump keeps the page busy
        if (!scrub.painted) {
          scrub.painted = true;
          scrub.frame = requestAnimationFrame(apply);
          return;
        }
        scrub.frame = 0;
        if (state.scrub !== scrub || scrub.shown === scrub.to) return;
        scrub.shown = scrub.to;
        state.replayer.pause(scrub.to);
      });
    }
    /** Let go: playing plays on from there, paused stays paused; the symbol fades out. */
    function endScrub() {
      const scrub = state.scrub;
      if (!scrub) return;
      state.scrub = null;
      cancelAnimationFrame(scrub.frame);
      seek.classList.remove("is-dragging");
      state.badgeTimer = setTimeout(() => seekBadge.classList.remove("on"), Math.max(0, 450 - (performance.now() - scrub.since)));
      const t = scrub.to ?? state.replayer.getCurrentTime();
      if (scrub.resume && !state.paused) {
        state.replayer.play(t);
        state.raf = requestAnimationFrame(tick);
      } else if (scrub.shown !== t) {
        state.replayer.pause(t);
      }
      show(t);
    }

    /** ←/→: the neighbouring step, or the neighbouring feature where there are no steps. */
    function neighbour(delta) {
      if (!state.data) return;
      const steps = marks("step");
      if (steps.length) {
        let i = steps.findIndex((m) => m.scene === state.scene && m.step === state.step);
        i = i < 0 ? (delta > 0 ? 0 : steps.length - 1) : Math.max(0, Math.min(steps.length - 1, i + delta));
        playStep(steps[i].scene, steps[i].step);
      } else {
        const count = marks("scene").length;
        playScene(Math.max(1, Math.min(count, state.scene + delta)));
      }
    }

    // ── Rendering ───────────────────────────────────────────────────────
    function render() {
      for (const button of featureButtons) {
        const scene = Number(button.dataset.scene);
        const current = scene === state.scene;
        button.setAttribute("aria-current", String(current));
        if (!current) button.parentElement.style.setProperty("--p", "0");
        button.classList.toggle("looping", current && state.kind === "scene");
        const item = button.parentElement;
        const list = item.querySelector(".steps");
        list.hidden = !current || !list.children.length;
        for (const li of list.children) {
          const isStep = current && Number(li.dataset.step) === state.step;
          const stepButton = li.querySelector(".step");
          stepButton.setAttribute("aria-current", String(isStep));
          stepButton.classList.toggle("looping", isStep && state.kind === "step");
        }
        if (!list.children.length) {
          let live = item.querySelector(".live-text");
          if (!live) {
            live = document.createElement("p");
            live.className = "live-text";
            item.append(live);
          }
          live.hidden = !current || !(state.title || state.text);
          const heading = document.createElement("strong");
          heading.textContent = t(state.title);
          const body = document.createElement("span");
          body.textContent = t(state.text);
          live.replaceChildren(heading, body);
        }
      }
      autoButton.setAttribute("aria-pressed", String(state.kind === "all"));
      const userPaused = state.paused && !state.pausedByPage; // not when the demo just left the screen
      pausedBadge.hidden = !userPaused;
      screen.classList.toggle("is-paused", userPaused);
      article.classList.toggle("is-paused", userPaused);
      screen.setAttribute("aria-label", t(state.paused ? "Fortsetzen" : "Pausieren"));
    }

    /** Labels the player writes itself, in the current language. */
    function labels() {
      autoButton.querySelector("span").textContent = t("Automatisch abspielen");
      fullButton.title = t("Vollbild");
      fullButton.setAttribute("aria-label", t("Vollbild"));
      pausedBadge.textContent = t("Pausiert");
      seek.setAttribute("aria-label", t("Wiedergabeposition"));
      for (const label of article.querySelectorAll(".step span[data-de]")) label.textContent = t(label.dataset.de);
    }
    labels();

    featureButtons.forEach((button) => button.addEventListener("click", () => playScene(Number(button.dataset.scene))));
    autoButton.addEventListener("click", playAll);
    fullButton.addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else showcase.requestFullscreen?.();
    });
    screen.addEventListener("click", togglePause);
    seek.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !beginScrub()) return;
      seek.setPointerCapture(event.pointerId);
      scrubTo(timeAt(event.clientX));
    });
    seek.addEventListener("pointermove", (event) => {
      if (state.scrub && seek.hasPointerCapture(event.pointerId)) scrubTo(timeAt(event.clientX));
    });
    seek.addEventListener("pointerup", endScrub);
    seek.addEventListener("pointercancel", endScrub);
    seek.addEventListener("keydown", (event) => {
      if (!state.range || event.altKey || event.ctrlKey || event.metaKey) return;
      const now = state.replayer.getCurrentTime();
      const keys = { ArrowRight: 5000, ArrowUp: 5000, ArrowLeft: -5000, ArrowDown: -5000, PageUp: 30000, PageDown: -30000 };
      const to = event.key === "Home" ? state.range.start : event.key === "End" ? state.range.end - 1 : keys[event.key] && now + keys[event.key];
      if (to === undefined) return;
      event.preventDefault();
      event.stopPropagation(); // here ←/→ move within the recording, not to the next step
      if (beginScrub()) {
        scrubTo(to);
        endScrub();
      }
    });

    // "Im Demo →" in the results below the demo: play that feature (or one step of it) and bring
    // the stage into view
    article.querySelectorAll(".to-demo[data-scene]").forEach((b) =>
      b.addEventListener("click", async () => {
        await load();
        if (b.dataset.step) playStep(Number(b.dataset.scene), Number(b.dataset.step));
        else playScene(Number(b.dataset.scene));
        showcase.scrollIntoView({ behavior: "smooth", block: "start" });
      }),
    );

    return {
      id,
      title,
      article,
      showcase,
      togglePause,
      relabel() {
        labels();
        if (state.data) render();
      },
      next: () => neighbour(1),
      prev: () => neighbour(-1),
      visibility(hidden) {
        if (hidden && state.replayer && state.range && !state.paused) {
          state.pausedByPage = true;
          togglePause();
        } else if (!hidden && state.pausedByPage) {
          state.pausedByPage = false;
          if (state.paused) togglePause();
        }
      },
      /** Start (everything), or play what a route asks for; already playing: keep going. */
      async begin(route = {}) {
        if (state.range && !route.scene) return;
        await load();
        if (article.hidden) return; // left again while loading
        if (route.scene && route.step && marks("step").some((m) => m.scene === route.scene && m.step === route.step)) {
          playStep(route.scene, route.step);
        } else if (route.scene && marks("scene").some((m) => m.scene === route.scene)) {
          playScene(route.scene);
        } else {
          start("all", allRange(), 0);
        }
      },
      /** Leaving the project: stop playback and timers; the next visit starts from the beginning. */
      end() {
        stopTimers();
        if (state.scrub) cancelAnimationFrame(state.scrub.frame);
        state.scrub = null;
        seek.classList.remove("is-dragging");
        seekBadge.classList.remove("on");
        state.replayer?.pause();
        Object.assign(state, { range: null, paused: false, pausedByPage: false, kind: "all" });
        if (document.fullscreenElement === showcase) document.exitFullscreen();
      },
    };
  }

  // ── Page: routes ──────────────────────────────────────────────────────
  const projects = new Map();
  for (const article of document.querySelectorAll(".project")) projects.set(article.dataset.slug, createProject(article));
  const profileView = document.querySelector('[data-view="profile"]');
  const projectView = document.querySelector('[data-view="project"]');
  const profileLinks = document.querySelectorAll('.top a[href="#profile"]');
  const menuButton = document.querySelector(".menu-button");
  const menuLinks = document.querySelectorAll(".mega a[data-slug]");

  // Links from earlier versions of the site
  const OLD_PROJECTS = { "meeting-kms": "meeting-kms", "customer-agent": "customer-service-agent", kgmistral: "kgmistral", "data-storytelling": "hotelpulse" };
  const PROFILE_SECTIONS = { start: null, profil: "overview", projekte: "overview", overview: "overview", philosophy: "overview", "selected-projects": "overview" };

  function projectRoute(slug, [scene, step] = []) {
    if (scene === "ergebnisse") return { view: slug, results: true };
    return { view: slug, scene: Number(scene) || 0, step: Number(step) || 0 };
  }
  function parse(hash) {
    const [first, ...rest] = hash.replace(/^#/, "").split("/");
    if (first === "projects" && projects.has(rest[0])) return projectRoute(rest[0], rest.slice(1));
    if (OLD_PROJECTS[first]) return projectRoute(OLD_PROJECTS[first], rest);
    return { view: "profile", section: PROFILE_SECTIONS[first] ?? null };
  }
  function format(route) {
    if (route.view === "profile") return "#profile";
    if (route.results) return `#projects/${route.view}/ergebnisse`;
    return `#projects/${route.view}` + (route.scene ? `/${route.scene}` + (route.step ? `/${route.step}` : "") : "");
  }

  const PAGE_TITLE = "Haoran Yang · Portfolio";
  const retitle = () => {
    document.title = active ? `${t(active.title)} · Haoran Yang` : t(PAGE_TITLE);
  };

  let current = null; // "profile" or a project's slug
  let profileY = 0; // where the profile was left, for coming back with the browser's back button
  let byLink = false; // the route change comes from a click on a link (not back/forward)

  function show(route) {
    const previous = current;
    current = route.view;
    const onProfile = current === "profile";
    if (previous === "profile" && !onProfile) profileY = scrollY;

    profileView.hidden = !onProfile;
    projectView.hidden = onProfile;
    for (const project of projects.values()) {
      const open = project.id === current;
      if (!open && !project.article.hidden) project.end();
      project.article.hidden = !open;
    }
    active = onProfile ? null : projects.get(current);

    profileLinks.forEach((a) => (onProfile ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    menuButton?.classList.toggle("is-current", !onProfile);
    menuLinks.forEach((a) => (a.dataset.slug === current ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    retitle();

    // Where to look: a part of the page the route names, else the top (or, back on the profile,
    // where it was left)
    const instant = { behavior: "instant" };
    if (onProfile) {
      const section = route.section && document.getElementById(route.section);
      if (section) requestAnimationFrame(() => section.scrollIntoView({ behavior: previous === "profile" ? "smooth" : "instant", block: "start" }));
      else if (previous !== "profile") scrollTo({ top: byLink ? 0 : profileY, ...instant });
      else if (byLink) scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const part = (route.results && active.article.querySelector(".results")) || (route.scene && active.showcase);
      if (part) requestAnimationFrame(() => part.scrollIntoView({ behavior: previous === current ? "smooth" : "instant", block: "start" }));
      else if (previous !== current) scrollTo({ top: 0, ...instant });
      else if (byLink) scrollTo({ top: 0, behavior: "smooth" });
      active.begin(route).then(updateVisibility);
    }
    byLink = false;
  }

  function route() {
    const r = parse(location.hash);
    // the canonical address for old links, sections and the bare site: replaced, no extra history entry
    if (location.hash !== format(r)) history.replaceState(null, "", format(r));
    show(r);
  }

  // The demo plays only while a quarter of it is on screen and the tab is visible.
  const onScreen = new Set();
  function updateVisibility() {
    if (active) active.visibility(document.hidden || !onScreen.has(active.showcase));
  }
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) onScreen.add(e.target);
        else onScreen.delete(e.target);
      }
      updateVisibility();
    },
    { threshold: 0.25 },
  );
  for (const project of projects.values()) seen.observe(project.showcase);

  history.scrollRestoration = "manual";
  window.addEventListener("hashchange", route);
  document.addEventListener("visibilitychange", updateVisibility);
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const href = link.getAttribute("href");
    // "Projekte ansehen": down to the project list, the URL stays
    if (link.hasAttribute("data-scroll")) {
      event.preventDefault();
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    byLink = true;
    // the same address again (no hashchange): back to the top of the view
    if (href === location.hash) {
      event.preventDefault();
      byLink = false;
      scrollTo({ top: 0, behavior: "smooth" });
    }
  });
  // Tabs (UML diagrams of the customer agent): click or ←/→/Home/End; the hash is left alone.
  for (const list of document.querySelectorAll('[role="tablist"]')) {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      }
      if (focus) tab.focus();
    };
    tabs.forEach((tab) => tab.addEventListener("click", () => select(tab, false)));
    list.addEventListener("keydown", (event) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
    if (target.closest?.(".menu")) return; // the projects menu has its own keys
    if (target.closest?.('[role="tablist"]')) return; // tabs use the arrow keys themselves
    if (!onScreen.has(active.showcase)) return; // Space scrolls the page while the demo is not in view
    if (event.key === "ArrowRight") {
      event.preventDefault();
      active.next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      active.prev();
    } else if (event.code === "Space" || (event.key === "Enter" && target.classList?.contains("screen"))) {
      // Space pauses like in a video player; buttons still respond to Enter.
      event.preventDefault();
      active.togglePause();
    }
  });

  window.I18N?.onChange(() => {
    for (const project of projects.values()) project.relabel();
    retitle();
  });

  route();
  window.I18N?.start();
})();
