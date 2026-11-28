const chapter = document.querySelector(".scroll-chapter");
const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 460px)");
let stopChapter = () => {};

function smooth(start, end, value) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function runChapter(section) {
  const stage = section.querySelector(".scroll-stage");
  const sticky = section.querySelector(".scroll-sticky");
  const hero = section.classList.contains("hero-chapter");
  const intro = section.querySelector(".hero-copy");
  const identity = section.querySelector(".orbit-copy");
  const cue = section.querySelector(".cue-label");
  const header = document.querySelector(".header");
  let scene;
  let frame = 0;
  let loading = false;
  let failed = false;
  let finished = false;
  let near = false;
  let last = -1;
  section.classList.add("is-animated");

  function paint() {
    frame = 0;
    if (finished || !near) return;
    const box = section.getBoundingClientRect();
    const navHeight = header.offsetHeight;
    const travel = Math.max(1, box.height - sticky.offsetHeight);
    const p = Math.max(0, Math.min(1, (navHeight - box.top) / travel));
    if (p === last) return;
    last = p;
    scene?.setProgress(p);
    section.style.setProperty("--poster", (scene ? 1 - smooth(.02, .28, p) : 1).toFixed(3));
    section.style.setProperty("--scene", (scene ? smooth(.1, .34, p) : 0).toFixed(3));
    if (!hero) return;
    const first = 1 - smooth(.27, .52, p);
    const second = smooth(.46, .69, p);
    section.style.setProperty("--intro", first.toFixed(3));
    section.style.setProperty("--intro-shift", (-24 * (1 - first)).toFixed(1) + "px");
    section.style.setProperty("--identity", second.toFixed(3));
    section.style.setProperty("--identity-shift", (25 * (1 - second)).toFixed(1) + "px");
    section.style.setProperty("--poster-scale", (1 + .1 * p).toFixed(3));
    section.style.setProperty("--meter", (.12 + .88 * p).toFixed(3));
    intro.inert = p > .47;
    identity.inert = p <= .47;
    identity.setAttribute("aria-hidden", String(identity.inert));
    intro.setAttribute("aria-hidden", String(intro.inert));
    cue.textContent = p > .7 ? "Scroll for products" : failed ? "Scroll to explore" : "Scroll to orbit";
  }

  function schedule() {
    if (near && !frame) frame = requestAnimationFrame(paint);
  }

  async function loadScene() {
    if (scene || loading || failed) return;
    loading = true;
    try {
      const { mountScrollScene } = await import("./scroll-scene.js");
      if (finished) return;
      scene = mountScrollScene(stage, section.dataset.scrollModel);
      last = -1;
      schedule();
    } catch {
      failed = true;
      // Preserve the illustrated chapter when WebGL is unavailable.
      if (cue) cue.textContent = "Scroll to explore";
    } finally {
      loading = false;
    }
  }

  const visibility = new IntersectionObserver(entries => {
    near = entries[0].isIntersecting;
    if (near) {
      loadScene();
      schedule();
    }
  }, { rootMargin: "80px" });
  visibility.observe(section);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  return () => {
    finished = true;
    visibility.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    cancelAnimationFrame(frame);
    scene?.dispose();
    section.classList.remove("is-animated");
    section.removeAttribute("style");
    if (intro) {
      intro.inert = false;
      intro.removeAttribute("aria-hidden");
      identity.inert = true;
      identity.setAttribute("aria-hidden", "true");
    }
  };
}

function applyPreference() {
  stopChapter();
  stopChapter = chapter && motion.matches ? runChapter(chapter) : () => {};
}
applyPreference();
motion.addEventListener("change", applyPreference);
window.addEventListener("pagehide", event => { if (!event.persisted) stopChapter(); });
