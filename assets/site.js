import "./scroll-driver.js";

const menuToggle = document.querySelector(".mobile-toggle");
const menu = document.querySelector("#mobile-menu");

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
matchMedia("(min-width: 651px)").addEventListener("change", () => setMenu(false));

const filters = [...document.querySelectorAll(".filter")];
const productCards = [...document.querySelectorAll(".product-card")];
filters.forEach(button => {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    filters.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    let shown = 0;
    productCards.forEach(card => {
      card.hidden = category !== "All" && card.dataset.category !== category;
      if (!card.hidden) shown++;
    });
    document.querySelector("#filter-result").textContent = shown + (shown === 1 ? " product shown" : " products shown");
  });
});

const dialog = document.querySelector(".viewer-dialog");
const stage = document.querySelector("#viewer-stage");
const help = document.querySelector(".viewer-help");
const instructions = help.innerHTML;
let disposeModel;
let generation = 0;

async function openViewer(button) {
  const session = ++generation;
  document.querySelector("#viewer-title").textContent = button.dataset.label;
  help.innerHTML = instructions;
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
