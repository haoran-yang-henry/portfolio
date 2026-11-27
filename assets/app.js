// The projects page: four case studies, one after another. Every demo is a DOM recording (rrweb) of its live run
// (scripts/record-demo.mjs). The page plays it like a video with chapters:
//   "Automatisch abspielen" – everything, then from the start again
//   a feature (scene)       – that feature in a loop
//   a step                  – that step in a loop
// A click on the screen (or Space) pauses. ←/→ loop the previous/next step.
// A demo loads when it comes near the screen and only plays while it is on screen.
// Routes: #project, #project/scene, #project/scene/step, #project/ergebnisse.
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
  // Scrolling through the page leaves the URL alone; once a project is chosen (link, or a click or
  // key in a project) the URL follows what plays.
  let chosen = false;
  let active = null; // the project on screen or last chosen: keys, title and URL follow it
  const setRoute = (value) => {
    if (!chosen || active?.id !== value.split("/")[0]) return; // demos starting nearby stay quiet
    const next = `#${value}`;
    if (location.hash !== next) history.replaceState(null, "", next);
  };

  function createProject(article) {
    const id = article.id;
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
      bar.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - start) / (end - start)))})`;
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

    function start(kind, range, from = range.start, route = id) {
      stopTimers();
      Object.assign(state, { kind, range, paused: false });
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
      start("scene", sceneRange(scene), undefined, `${id}/${scene}`);
    }
    async function playStep(scene, step) {
      await load();
      start("step", stepRange(scene, step), undefined, `${id}/${scene}/${step}`);
    }

    function togglePause() {
      if (!state.replayer || !state.range) return;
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

    // "Im Demo →" in the results below the demo: play that feature and bring the stage into view
    article.querySelectorAll(".to-demo[data-scene]").forEach((b) =>
      b.addEventListener("click", async () => {
        await load();
        playScene(Number(b.dataset.scene));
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
      /** Start once (everything), or play what a route asks for. */
      async begin(route = {}) {
        if (state.range && !route.scene) return;
        await load();
        if (route.scene && route.step && marks("step").some((m) => m.scene === route.scene && m.step === route.step)) {
          playStep(route.scene, route.step);
        } else if (route.scene && marks("scene").some((m) => m.scene === route.scene)) {
          playScene(route.scene);
        } else {
          start("all", allRange(), 0);
        }
      },
    };
  }

  // ── Page ──────────────────────────────────────────────────────────────
  const projects = new Map();
  for (const article of document.querySelectorAll(".project")) projects.set(article.id, createProject(article));
  const ofShowcase = (el) => projects.get(el.closest(".project").id);

  const parse = (hash) => {
    const [id, scene, step] = hash.replace(/^#/, "").split("/");
    if (scene === "ergebnisse") return { id: projects.has(id) ? id : null, results: true, scene: 0, step: 0 };
    return { id: projects.has(id) ? id : null, scene: Number(scene) || 0, step: Number(step) || 0 };
  };

  const retitle = () => {
    if (active && chosen) document.title = `${t(active.title)} · Haoran Yang`;
  };
  function select(id, route = {}) {
    active = projects.get(id);
    chosen = true;
    retitle();
    active.begin(route).then(updateVisibility);
  }
  /** Bring the chosen project (its demo for a feature, or its results) below the sticky header. */
  function reveal(project, route = {}) {
    const article = project.article;
    const target = (route.results && article.querySelector(".results")) || (route.scene && project.showcase) || article;
    requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  // A demo loads when it comes near and plays only while a quarter of it is on screen (and the
  // tab is visible), so only the one being looked at runs.
  const onScreen = new Set();
  function updateVisibility() {
    for (const project of projects.values()) project.visibility(document.hidden || !onScreen.has(project.showcase));
  }
  const near = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && ofShowcase(e.target).begin().then(updateVisibility)),
    { rootMargin: "600px 0px" },
  );
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          onScreen.add(e.target);
          active = ofShowcase(e.target);
          retitle();
        } else onScreen.delete(e.target);
      }
      updateVisibility();
    },
    { threshold: 0.25 },
  );
  for (const project of projects.values()) {
    near.observe(project.showcase);
    seen.observe(project.showcase);
  }

  window.addEventListener("hashchange", () => {
    const route = parse(location.hash);
    if (!route.id) return;
    select(route.id, route);
    reveal(active, route);
  });
  document.addEventListener("visibilitychange", updateVisibility);
  const choose = (project) => {
    if (!project) return;
    active = project;
    chosen = true;
    retitle();
  };
  document.addEventListener("click", (event) => {
    const article = event.target.closest?.(".project");
    if (article) choose(projects.get(article.id));
  }, true);
  document.addEventListener("keydown", (event) => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
    if (target.closest?.(".menu")) return; // the projects menu has its own keys
    if (!onScreen.has(active.showcase)) return; // Space scrolls the page while no demo is in view
    if (["ArrowRight", "ArrowLeft"].includes(event.key) || event.code === "Space") choose(active);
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

  const initial = parse(location.hash);
  if (initial.id) {
    select(initial.id, initial);
    reveal(active, initial);
  }
  window.I18N?.start();
})();
