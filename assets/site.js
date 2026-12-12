import "./scroll-driver.js";

const menuToggle = document.querySelector(".mobile-toggle");
const menu = document.querySelector("#mobile-menu");
const header = document.querySelector(".header");

function setMenu(open) {
  menu.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
menuToggle.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !menu.hidden) {
    setMenu(false);
    menuToggle.focus();
  }
});
for (const type of ["click", "focusin"]) {
  document.addEventListener(type, event => {
    if (!menu.hidden && !header.contains(event.target)) setMenu(false);
  });
}
matchMedia("(min-width: 741px)").addEventListener("change", () => setMenu(false));

const products = document.querySelector("#products");
const studio = document.querySelector("#studio");
if (products && studio) {
  const links = [...header.querySelectorAll("nav a")];
  const filters = [...products.querySelectorAll(".filter")];
  const cards = [...products.querySelectorAll(".product-card")];
  const count = products.querySelector("sup");
  const status = document.querySelector("#filter-result");
  let current;
  function syncNav() {
    const end = document.documentElement.scrollHeight - window.scrollY - innerHeight < 2;
    const top = header.offsetHeight + Math.min(120, innerHeight * .16);
    const target = end || studio.getBoundingClientRect().top <= top ? "#studio"
      : products.getBoundingClientRect().top <= top ? "#products" : "#overview";
    if (target === current) return;
    current = target;
    for (const link of links) {
      if (link.hash === target) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  function filterBy(category) {
    filters.forEach(option => option.setAttribute("aria-pressed", String(option.dataset.filter === category)));
    let shown = 0;
    for (const card of cards) {
      card.hidden = category !== "All" && card.dataset.category !== category;
      if (!card.hidden) shown++;
    }
    count.textContent = "(" + String(shown).padStart(2, "0") + ")";
    status.textContent = shown + (shown === 1 ? " product shown" : " products shown");
    syncNav();
  }
  for (const button of filters) {
    button.addEventListener("click", () => {
      const category = button.dataset.filter;
      filterBy(category);
      // Restore the selection on Back without adding a history entry per click.
      history.replaceState({ ...history.state, category }, "");
    });
  }
  if (filters.some(option => option.dataset.filter === history.state?.category)) {
    filterBy(history.state.category);
  }
  window.addEventListener("scroll", syncNav, { passive: true });
  window.addEventListener("resize", syncNav);
  window.addEventListener("pageshow", syncNav);
  syncNav();
}

const dialog = document.querySelector(".viewer-dialog");
const stage = document.querySelector("#viewer-stage");
const help = document.querySelector(".viewer-help");
const instructions = help.textContent;
let disposeModel;
let generation = 0;

async function openViewer(button) {
  const session = ++generation;
  document.querySelector("#viewer-title").textContent = button.dataset.label;
  help.textContent = instructions;
  const loading = document.createElement("div");
  loading.className = "model-loading";
  loading.setAttribute("role", "status");
  loading.textContent = "Loading model…";
  stage.replaceChildren(loading);
  dialog.showModal();
  try {
    const { mountViewer } = await import("./viewer.js");
    if (!dialog.open || generation !== session) return;
    stage.replaceChildren();
    disposeModel = mountViewer(stage, button.dataset.model);
    stage.querySelector("canvas")?.focus({ preventScroll: true });
  } catch {
    if (!dialog.open || generation !== session) return;
    const poster = new Image();
    poster.className = "viewer-fallback";
    poster.alt = button.dataset.label;
    poster.src = button.dataset.poster;
    stage.replaceChildren(poster);
    help.textContent = "Still image · Interactive 3D requires WebGL in your browser.";
  }
}
document.querySelectorAll(".viewer-trigger").forEach(button => {
  button.addEventListener("click", () => openViewer(button));
});
document.querySelector(".close-viewer").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  }
});
dialog.addEventListener("close", () => {
  generation++;
  disposeModel?.();
  disposeModel = undefined;
  stage.replaceChildren();
});
