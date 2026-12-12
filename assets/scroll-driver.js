const chapter = document.querySelector(".scroll-chapter");
const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 461px)");
let stopChapter;

function smooth(start, end, value) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function runChapter(section) {
  const stage = section.querySelector(".scroll-stage");
  const sticky = section.querySelector(".scroll-sticky");
  // In a single column, the illustration starts below the intro.
  const intro = section.querySelector(".detail-intro");
  let scene, frame = 0, loading = false, finished = false, near = false;
  let last = -1;

  function paint() {
    frame = 0;
    if (finished || !near) return;
    const box = section.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(sticky).top);
    const offset = getComputedStyle(section).display === "flex"
      ? intro.offsetHeight + parseFloat(getComputedStyle(section).rowGap) : 0;
    const travel = Math.max(1, box.height - offset - sticky.offsetHeight);
    const p = Math.max(0, Math.min(1, (top - box.top - offset) / travel));
    if (p === last) return;
    last = p;
    if (!scene) {
      if (p > 0 && !loading) loadScene();
      return;
    }
    scene.setProgress(p);
    sticky.style.setProperty("--poster", (1 - smooth(.02, .30, p)).toFixed(3));
    sticky.style.setProperty("--scene", smooth(.12, .36, p).toFixed(3));
  }

  function schedule() {
    if (near && !frame) frame = requestAnimationFrame(paint);
  }

  async function loadScene() {
    loading = true;
    try {
      const { mountScrollScene } = await import("./scroll-scene.js");
      if (finished) return;
      scene = mountScrollScene(stage, section.dataset.scrollModel);
      last = -1;
      schedule();
    } catch {
      // Keep the complete illustration if WebGL is unavailable.
      stop();
    }
  }

  const visibility = new IntersectionObserver(entries => {
    near = entries[0].isIntersecting;
    if (near) schedule();
  }, { rootMargin: "80px" });
  visibility.observe(section);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  function stop() {
    if (finished) return;
    finished = true;
    visibility.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    cancelAnimationFrame(frame);
    scene?.dispose();
    sticky.style.removeProperty("--poster");
    sticky.style.removeProperty("--scene");
  }
  return stop;
}

function applyPreference() {
  stopChapter?.();
  stopChapter = motion.matches ? runChapter(chapter) : undefined;
}
if (chapter) {
  applyPreference();
  motion.addEventListener("change", applyPreference);
  window.addEventListener("pagehide", event => { if (!event.persisted) stopChapter?.(); });
}
