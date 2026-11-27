// Shared runtime for the portfolio demos (plain ES module, no dependencies).
//
// URL parameters
//   scene=N          start at scene N
//   step=K           start at step K of that scene (earlier steps are fast-forwarded)
//   mode=auto|manual auto plays through; manual stops after every step until "next"
//   embed=1          inside the portfolio page: captions and controls live in the parent
//
// A scene is a linear script. ctx.step(key) starts one of the scene's declared steps,
// ctx.hold(ms) ends it (auto: a reading pause; manual: wait for "next"). Jumping to a step
// reloads the page and runs the scene with all timers 30× faster behind a veil until the
// step is reached — so no demo needs per-step state code.
//
// Messages to the parent:   { source: "portfolio-demo", type, ... }
//   outline | scene | step | caption | hold | mode | paused | jumping | focus | ended
// Messages from the parent: { source: "kms-portfolio", action }
//   toggle-pause | pause | resume | next | set-mode (+ mode)
//
// Works under a strict Content-Security-Policy: no inline styles or scripts are created.

const params = new URLSearchParams(location.search);
const PAGE_PATH = location.pathname;
const REQUESTED = {
  scene: Number(params.get("scene")) || 1,
  step: Number(params.get("step")) || 1,
  mode: params.get("mode") === "manual" ? "manual" : "auto",
};

export const EMBED = params.get("embed") === "1" && window.parent !== window;
document.documentElement.classList.add("dk-font"); // shared font, no layout scrollbars (demo-kit.css)
/** ?record=1: record the run as a DOM replay (rrweb, loaded from this site) for the portfolio. */
const RECORD = params.get("record") === "1";

async function startRecorder() {
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL("../vendor/rrweb/rrweb.min.js", import.meta.url).href;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  const recording = { events: [], marks: [], done: false };
  recording.stop = window.rrweb.record({
    emit: (event) => recording.events.push(event),
    inlineStylesheet: true,
    recordCanvas: false,
    collectFonts: false,
    slimDOMOptions: { script: true, comment: true, headFavicon: true, headMetaHttpEquiv: true },
    sampling: { mousemove: false, mouseInteraction: false, scroll: 40 },
  });
  window.__demoRecording = recording;
}

class Aborted extends Error {}

// ── Time scale: fast-forward runs every timer of the page faster ────────────
const FAST = 0.03;
let timeScale = 1;
const nativeSetTimeout = window.setTimeout;
const nativeSetInterval = window.setInterval;
window.setTimeout = function (handler, timeout, ...args) {
  return nativeSetTimeout.call(window, handler, (Number(timeout) || 0) * timeScale, ...args);
};
window.setInterval = function (handler, timeout, ...args) {
  return nativeSetInterval.call(window, handler, Math.max(4, (Number(timeout) || 0) * timeScale), ...args);
};
const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Prefix every localStorage/sessionStorage key, so a demo never touches the real app's state. */
export function namespaceStorage(prefix) {
  const proto = Storage.prototype;
  const { getItem, setItem, removeItem } = proto;
  const scoped = (store, key) => (store === window.localStorage || store === window.sessionStorage ? prefix + key : key);
  proto.getItem = function (key) {
    return getItem.call(this, scoped(this, key));
  };
  proto.setItem = function (key, value) {
    setItem.call(this, scoped(this, key), value);
  };
  proto.removeItem = function (key) {
    removeItem.call(this, scoped(this, key));
  };
  for (const store of [window.localStorage, window.sessionStorage]) {
    const stale = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key && key.startsWith(prefix)) stale.push(key);
    }
    stale.forEach((key) => removeItem.call(store, key));
  }
}

// Inside an iframe, scrollIntoView() and focus() also scroll the parent page. The portfolio
// must stay where the visitor scrolled it, so both are limited to this document.
function keepScrollInsideFrame() {
  const scrollable = (el) => {
    const style = getComputedStyle(el);
    return /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
  };
  Element.prototype.scrollIntoView = function (arg) {
    const options = typeof arg === "object" && arg ? arg : { block: arg === false ? "end" : "start" };
    const block = options.block || "start";
    for (let node = this.parentElement; node; node = node.parentElement) {
      if (!scrollable(node)) continue;
      const box = node.getBoundingClientRect();
      const rect = this.getBoundingClientRect();
      let delta = 0;
      if (block === "start") delta = rect.top - box.top;
      else if (block === "end") delta = rect.bottom - box.bottom;
      else if (block === "center") delta = rect.top + rect.height / 2 - (box.top + box.height / 2);
      else if (rect.top < box.top) delta = rect.top - box.top;
      else if (rect.bottom > box.bottom) delta = rect.bottom - box.bottom;
      if (delta) node.scrollBy({ top: delta, behavior: options.behavior || "auto" });
    }
  };
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    focus.call(this, { ...(options || {}), preventScroll: true });
  };
}
if (EMBED) keepScrollInsideFrame();

const isVisible = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** First visible element matching `selector` whose text contains `text` (overlay excluded). */
export function byText(selector, text, root = document) {
  return (
    Array.from(root.querySelectorAll(selector)).find(
      (el) => !el.closest(".dk-overlay") && isVisible(el) && (el.textContent || "").includes(text),
    ) || null
  );
}

/** Last visible element matching `selector` whose text contains `text`. */
export function lastByText(selector, text, root = document) {
  const found = Array.from(root.querySelectorAll(selector)).filter(
    (el) => !el.closest(".dk-overlay") && isVisible(el) && (el.textContent || "").includes(text),
  );
  return found[found.length - 1] || null;
}

function setNativeValue(el, value) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function make(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (parent) parent.append(node);
  return node;
}

function cursorIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "22");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M3 2l7 19 2.5-7.5L20 11z");
  path.setAttribute("fill", "white");
  path.setAttribute("stroke", "#0f172a");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

/**
 * scenes: [{ title, steps?: [{ key, title, text }], run: async (ctx, { fresh }) => {} }]
 *   `fresh` is true when the scene is the first one played on this page load.
 *   Scenes without steps use ctx.say() for captions and cannot be entered step by step.
 * intro / outro: { kicker, title, subtitle?, items: string[], note?, link? } (standalone only).
 */
export function createDirector({ label, scenes, intro = null, outro = null, captionPlacement = "top-center" }) {
  const stepsOf = (n) => scenes[n - 1].steps || [];
  const startScene = clamp(REQUESTED.scene, 1, scenes.length);
  const startStep = clamp(REQUESTED.step, 1, Math.max(1, stepsOf(startScene).length));
  const outline = scenes.map((s) => ({ title: s.title, steps: stepsOf(scenes.indexOf(s) + 1).map(({ title, text }) => ({ title, text })) }));

  let mode = REQUESTED.mode;
  let scene = startScene;
  let step = 0;
  let jumping = startStep > 1;
  let skipping = false;
  let releaseHold = null;
  let holding = false;
  let paused = false;
  let ended = false;
  let spotTarget = null;
  let lastFocus = null;

  const post = (message) => {
    if (EMBED) window.parent.postMessage({ source: "portfolio-demo", ...message }, "*");
  };
  /** Timeline marks for the recording: scene and step starts, caption texts. */
  const mark = (type, data) => {
    if (RECORD && window.__demoRecording) window.__demoRecording.marks.push({ type, t: Date.now(), ...data });
  };
  const urlFor = (s, k, m) => `${PAGE_PATH}?scene=${s}&step=${k}&mode=${m}${EMBED ? "&embed=1" : ""}`;

  // ── Overlay ───────────────────────────────────────────────────────────────
  const overlay = make("div", "dk-overlay");
  if (RECORD) overlay.classList.add("dk-recording"); // captions belong to the portfolio page, not the replay
  const badge = make("div", "dk-label", overlay, label);
  badge.hidden = EMBED; // the portfolio page states where the data comes from

  const caption = make("div", `dk-caption dk-caption-${captionPlacement}`, overlay);
  caption.hidden = true;
  const captionScene = make("div", "dk-caption-scene", caption);
  const captionTitle = make("div", "dk-caption-title", caption);
  const captionText = make("div", "dk-caption-text", caption);
  const captionHint = make("div", "dk-caption-hint", caption, "Weiter mit → oder ›");
  captionHint.hidden = true;

  const spot = make("div", "dk-spot", overlay);
  const cursor = make("div", "dk-cursor", overlay);
  cursor.append(cursorIcon());
  let ripple = null;

  const veil = make("div", "dk-veil", overlay);
  veil.hidden = true;
  const veilBox = make("div", "dk-veil-box", veil);
  make("span", "dk-spinner", veilBox);
  const veilText = make("span", "", veilBox);

  const card = make("div", "dk-card", overlay);
  card.hidden = true;
  const cardBox = make("div", "dk-card-box", card);

  const toc = make("div", "dk-toc", overlay);
  toc.hidden = true;

  const controls = make("div", "dk-controls", overlay);
  const button = (text, title) => {
    const b = make("button", "", controls, text);
    b.type = "button";
    if (title) b.title = title;
    return b;
  };
  const prevButton = button("‹", "Vorheriger Schritt (←)");
  const pauseButton = button("", "Pause (Leertaste)");
  const nextButton = button("›", "Nächster Schritt (→)");
  const info = make("span", "dk-scene-info", controls);
  const modeButton = button("", "Automatisch abspielen oder Schritt für Schritt");
  const tocButton = button("☰", "Alle Schritte");
  const restartButton = button("↺", "Von vorn");
  if (EMBED) controls.hidden = true;

  const hasSteps = () => stepsOf(scene).length > 0;

  function updateControls() {
    const total = stepsOf(scene).length;
    pauseButton.textContent = paused ? "▶" : "❚❚";
    prevButton.hidden = !total;
    nextButton.hidden = !total;
    modeButton.hidden = !total;
    nextButton.classList.toggle("dk-pulse", holding);
    modeButton.textContent = mode === "auto" ? "Auto" : "Schritte";
    modeButton.classList.toggle("dk-on", mode === "auto");
    info.textContent = total ? `Szene ${scene}/${scenes.length} · Schritt ${Math.max(step, 1)}/${total}` : `Szene ${scene}/${scenes.length}`;
    for (const item of toc.querySelectorAll("button")) {
      item.classList.toggle("dk-current", Number(item.dataset.scene) === scene && Number(item.dataset.step) === Math.max(step, 1));
    }
  }

  function buildToc() {
    toc.replaceChildren();
    scenes.forEach((s, i) => {
      const group = make("div", "dk-toc-group", toc);
      make("div", "dk-toc-scene", group, `${i + 1} · ${s.title}`);
      const steps = stepsOf(i + 1);
      (steps.length ? steps : [{ title: "Von Anfang an" }]).forEach((st, k) => {
        const item = make("button", "", group, `${k + 1}. ${st.title}`);
        item.type = "button";
        item.dataset.scene = String(i + 1);
        item.dataset.step = String(k + 1);
        item.addEventListener("click", () => goto(i + 1, k + 1));
      });
    });
  }

  const setPaused = (value) => {
    paused = value;
    updateControls();
    post({ type: "paused", paused });
  };
  const setMode = (value) => {
    mode = value;
    updateControls();
    post({ type: "mode", mode });
    if (mode === "auto" && releaseHold) next();
  };
  const goto = (s, k) => {
    location.href = urlFor(s, k, "manual");
  };
  function next() {
    if (ended || jumping) return;
    if (releaseHold) {
      const release = releaseHold;
      releaseHold = null;
      release();
      return;
    }
    if (!hasSteps()) return;
    skipping = true; // run the rest of the current step fast, then continue
    timeScale = FAST;
  }
  function prev() {
    let s = scene;
    let k = Math.max(step, 1) - 1;
    if (k < 1) {
      if (s > 1) {
        s -= 1;
        k = Math.max(1, stepsOf(s).length);
      } else k = 1;
    }
    goto(s, k);
  }
  const takeControl = () => {
    if (mode !== "manual") setMode("manual");
  };

  pauseButton.addEventListener("click", () => setPaused(!paused));
  nextButton.addEventListener("click", () => {
    takeControl();
    next();
  });
  prevButton.addEventListener("click", prev);
  modeButton.addEventListener("click", () => setMode(mode === "auto" ? "manual" : "auto"));
  tocButton.addEventListener("click", () => {
    toc.hidden = !toc.hidden;
  });
  restartButton.addEventListener("click", () => {
    location.href = urlFor(1, 1, "auto");
  });

  // Captured before the app sees it: nobody types into a demo, but the app may keep focus
  // in its input fields (e.g. the chat box after every answer).
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      if (event.code === "Space") {
        event.preventDefault();
        setPaused(!paused);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        takeControl();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
      } else {
        return;
      }
      event.stopPropagation();
    },
    true,
  );
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || !event.data || event.data.source !== "kms-portfolio") return;
    const { action } = event.data;
    if (action === "toggle-pause") setPaused(!paused);
    if (action === "pause") setPaused(true);
    if (action === "resume") setPaused(false);
    if (action === "next") {
      takeControl();
      next();
    }
    if (action === "set-mode") setMode(event.data.mode === "auto" ? "auto" : "manual");
  });

  // Spotlight follows its element; the parent page zooms its window onto it.
  const follow = () => {
    let rect = null;
    if (spotTarget && spotTarget.isConnected && !jumping) {
      const r = spotTarget.getBoundingClientRect();
      rect = { x: r.left, y: r.top, w: r.width, h: r.height };
      spot.classList.add("dk-on");
      spot.style.left = `${r.left - 6}px`;
      spot.style.top = `${r.top - 6}px`;
      spot.style.width = `${r.width + 12}px`;
      spot.style.height = `${r.height + 12}px`;
    } else {
      spot.classList.remove("dk-on");
    }
    const moved =
      !rect !== !lastFocus ||
      (rect && lastFocus && ["x", "y", "w", "h"].some((k) => Math.abs(rect[k] - lastFocus[k]) > 12));
    if (moved) {
      lastFocus = rect;
      post({ type: "focus", rect });
    }
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);

  function showCard(content, withReplay) {
    cardBox.replaceChildren();
    make("div", "dk-card-kicker", cardBox, content.kicker || "");
    make("h1", "dk-card-title", cardBox, content.title);
    if (content.subtitle) make("p", "dk-card-subtitle", cardBox, content.subtitle);
    const list = make("ul", "dk-card-list", cardBox);
    for (const item of content.items || []) make("li", "", list, item);
    if (content.note) make("p", "dk-card-note", cardBox, content.note);
    if (content.link) make("p", "dk-card-link", cardBox, content.link);
    if (withReplay) {
      const replay = make("button", "dk-card-button", cardBox, "Nochmal abspielen");
      replay.type = "button";
      replay.addEventListener("click", () => {
        location.href = urlFor(1, 1, "auto");
      });
    }
    card.hidden = false;
  }

  let holdCount = 0;
  function setHolding(value) {
    holding = value;
    if (value) holdCount += 1;
    overlay.dataset.hold = String(holdCount); // lets tools (frame capture) see every stop
    overlay.dataset.holding = value ? "1" : "0";
    captionHint.hidden = !value || EMBED;
    updateControls();
    post({ type: "hold", holding: value });
  }

  function endJump() {
    jumping = false;
    timeScale = 1;
    veil.hidden = true;
    overlay.classList.remove("dk-jumping");
    post({ type: "jumping", jumping: false });
  }

  // ── Timeline helpers (all respect pause) ──────────────────────────────────
  const gate = async () => {
    while (paused) await sleep(100);
  };
  const wait = async (ms) => {
    let left = ms;
    while (left > 0) {
      await gate();
      const chunk = Math.min(50, left);
      await sleep(chunk);
      left -= chunk;
    }
  };
  const waitFor = async (find, timeout = 20000) => {
    let elapsed = 0;
    for (;;) {
      await gate();
      const found = find();
      if (found) return found;
      if (elapsed > timeout) throw new Error("Demo step timed out");
      await sleep(100);
      elapsed += 100;
    }
  };
  const showCaption = (sceneLabel, title, text) => {
    captionScene.textContent = sceneLabel;
    captionTitle.textContent = title;
    captionText.textContent = text;
    caption.hidden = EMBED || jumping;
  };
  /** Legacy caption for scenes without steps. */
  const say = (title, text) => {
    const sceneLabel = `${scene} / ${scenes.length}`;
    mark("text", { scene, title, text });
    showCaption(sceneLabel, title, text);
    post({ type: "caption", caption: { scene: sceneLabel, title, text } });
  };
  const stepFn = (key) => {
    const steps = stepsOf(scene);
    const index = steps.findIndex((s) => s.key === key) + 1;
    if (!index) throw new Error(`Unknown step "${key}" in scene ${scene}`);
    step = index;
    if (skipping) {
      skipping = false;
      timeScale = 1;
    }
    if (jumping && scene === startScene && index >= startStep) {
      endJump();
      post({ type: "scene", scene });
    }
    spotTarget = null;
    hideCursor();
    const current = steps[index - 1];
    const sceneLabel = `${scene} / ${scenes.length} · Schritt ${index} / ${steps.length}`;
    showCaption(sceneLabel, current.title, current.text);
    updateControls();
    if (!jumping) post({ type: "step", scene, step: index, total: steps.length, title: current.title, text: current.text });
    mark("step", { scene, step: index, title: current.title, text: current.text });
  };
  /** Replace the caption text within the current step. */
  const note = (text) => {
    captionText.textContent = text;
    mark("text", { scene, step, text });
    if (jumping) return;
    const steps = stepsOf(scene);
    const current = steps[step - 1];
    if (current) post({ type: "step", scene, step, total: steps.length, title: current.title, text });
    else post({ type: "caption", caption: { scene: `${scene} / ${scenes.length}`, title: captionTitle.textContent, text } });
  };
  /** End of a step: a reading pause in auto mode, a stop until "next" in manual mode. */
  const hold = async (ms = 3000) => {
    if (jumping) return;
    if (skipping) {
      skipping = false;
      timeScale = 1;
      return;
    }
    if (mode === "manual") {
      setHolding(true);
      await new Promise((resolve) => {
        releaseHold = resolve;
      });
      setHolding(false);
      return;
    }
    await Promise.race([
      wait(ms),
      new Promise((resolve) => {
        releaseHold = resolve;
      }),
    ]);
    releaseHold = null;
  };
  const highlight = (target) => {
    spotTarget = target || null;
  };
  const hideCursor = () => cursor.classList.remove("dk-visible");
  const moveTo = async (el) => {
    el.scrollIntoView({ block: "nearest", behavior: jumping ? "auto" : "smooth" });
    await wait(250);
    const r = el.getBoundingClientRect();
    cursor.style.left = `${r.left + Math.min(r.width / 2, 60)}px`;
    cursor.style.top = `${r.top + r.height / 2}px`;
    if (!jumping) cursor.classList.add("dk-visible");
    await wait(750);
  };
  const pulse = () => {
    ripple?.remove();
    ripple = make("span", "dk-ripple", cursor);
    make("span", "dk-ripple-ring", ripple);
    cursor.classList.remove("dk-press");
    void cursor.offsetWidth; // restart the press animation
    cursor.classList.add("dk-press");
  };
  /** Click where the cursor already is (after moveTo). */
  const press = async (el) => {
    pulse();
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    el.click();
    await wait(450);
  };
  const click = async (el) => {
    await moveTo(el);
    await press(el);
  };
  const type = async (el, text, { perChar } = {}) => {
    await moveTo(el);
    pulse();
    el.focus();
    setNativeValue(el, "");
    const delay = perChar ?? (text.length > 80 ? 14 : 30);
    if (jumping) {
      setNativeValue(el, text);
    } else {
      for (let i = 1; i <= text.length; i++) {
        setNativeValue(el, text.slice(0, i));
        await wait(delay);
      }
    }
    await wait(250);
  };
  const isJumping = () => jumping;

  const ctx = { wait, waitFor, say, step: stepFn, note, hold, highlight, moveTo, click, press, type, hideCursor, byText, lastByText, gate, isJumping };

  async function run() {
    if (RECORD) {
      await document.fonts.ready; // record with the final font metrics
      await startRecorder();
      window.__demoRecording.outline = outline;
    }
    post({ type: "outline", scenes: outline, scene: startScene, step: startStep, mode });
    if (jumping) {
      const target = stepsOf(startScene)[startStep - 1];
      veilText.textContent = `Springe zu „${target.title}“ …`;
      veil.hidden = false;
      overlay.classList.add("dk-jumping");
      timeScale = FAST;
      post({ type: "jumping", jumping: true, title: target.title });
    } else if (!EMBED && !RECORD && startScene === 1 && startStep === 1 && mode === "auto" && intro) {
      showCard(intro, false);
      await wait(intro.duration ?? 6500);
      card.hidden = true;
    } else {
      await wait(400);
    }
    for (let n = startScene; n <= scenes.length; n++) {
      scene = n;
      step = 0;
      updateControls();
      if (!jumping) post({ type: "scene", scene: n });
      mark("scene", { scene: n });
      await scenes[n - 1].run(ctx, { fresh: n === startScene });
      if (jumping) endJump(); // the requested step was never reached: stop fast-forwarding
    }
    ended = true;
    caption.hidden = true;
    highlight(null);
    hideCursor();
    updateControls();
    post({ type: "ended" });
    mark("end", {});
    if (RECORD) {
      window.__demoRecording.done = true;
      return;
    }
    if (!EMBED && outro) showCard(outro, true);
  }

  return {
    ctx,
    start() {
      document.body.append(overlay);
      buildToc();
      updateControls();
      run().catch((error) => {
        if (!(error instanceof Aborted)) console.error("Demo stopped:", error);
      });
    },
  };
}
