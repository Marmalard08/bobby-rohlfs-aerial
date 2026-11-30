const header = document.querySelector(".site-header");
const filters = [...document.querySelectorAll(".filter")];
const tiles = [...document.querySelectorAll(".tile")];
const empty = document.querySelector("#empty");
const dialog = document.querySelector("#lightbox");
const lbImg = document.querySelector("#lb-img");
const lbCaption = document.querySelector("#lb-caption");
const lbCount = document.querySelector("#lb-count");
const form = document.querySelector("#quote-form");

let visible = tiles;
let cursor = 0;
let returnFocus = null;

function markMissing(img) {
  img.classList.add("is-missing");
  img.closest(".tile")?.classList.add("is-missing");
}

document.querySelectorAll("img").forEach((img) => {
  if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) markMissing(img);
  img.addEventListener("error", () => markMissing(img));
});

function onScroll() {
  header.classList.toggle("is-solid", window.scrollY > 12);
}

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

function applyFilter(name) {
  filters.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === name));
  });
  visible = [];
  tiles.forEach((tile) => {
    const show = name === "all" || tile.dataset.category === name;
    tile.hidden = !show;
    if (show) visible.push(tile);
  });
  empty.hidden = visible.length > 0;
}

filters.forEach((button) => {
  button.addEventListener("click", () => applyFilter(button.dataset.filter));
});

function show(index) {
  if (!visible.length) return;
  cursor = (index + visible.length) % visible.length;
  const tile = visible[cursor];
  const full = tile.dataset.full;
  const fallback = tile.dataset.fallback;
  const alt = tile.dataset.alt || "Photograph";
  lbImg.hidden = false;
  lbImg.alt = alt;
  lbImg.src = full;
  if (fallback) {
    lbImg.onerror = () => {
      lbImg.onerror = null;
      lbImg.src = fallback;
    };
  } else {
    lbImg.onerror = null;
  }
  lbCaption.textContent = alt;
  lbCount.textContent = `${cursor + 1} of ${visible.length}`;
}

function openAt(tile) {
  returnFocus = document.activeElement;
  cursor = Math.max(0, visible.indexOf(tile));
  show(cursor);
  if (!dialog.open) dialog.showModal();
  dialog.querySelector(".lb-close").focus();
}

tiles.forEach((tile) => {
  tile.addEventListener("click", () => openAt(tile));
});

dialog.querySelector(".lb-close").addEventListener("click", () => dialog.close());
dialog.querySelectorAll("[data-dir]").forEach((button) => {
  button.addEventListener("click", () => show(cursor + Number(button.dataset.dir)));
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => {
  lbImg.removeAttribute("src");
  lbImg.alt = "";
  lbImg.hidden = true;
  if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
});

function focusableInDialog() {
  return [...dialog.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
    (el) => !el.disabled && el.getAttribute("aria-hidden") !== "true",
  );
}

dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    show(cursor + 1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    show(cursor - 1);
  } else if (event.key === "Tab") {
    const nodes = focusableInDialog();
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const message = String(data.get("message") || "").trim();
  const subject = `Quote request from ${name}`;
  const body = `${message}\n\n${name}\n${email}`;
  const href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = href;
});
