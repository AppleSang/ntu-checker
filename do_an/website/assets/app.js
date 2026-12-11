const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector("#site-nav");
const searchInput = document.querySelector("#eventSearch");
const chips = Array.from(document.querySelectorAll(".chip"));
const eventCards = Array.from(document.querySelectorAll(".event-card"));
const eventGrid = document.querySelector("#eventGrid");
const eventCount = document.querySelector("#eventCount");
const emptyState = document.querySelector("#emptyState");
const clearFilters = document.querySelector("#clearFilters");

const demoBanner = document.querySelector("#demoBanner");
const demoBannerTitle = document.querySelector("#demoBannerTitle");
const demoBannerText = document.querySelector("#demoBannerText");
const demoBannerClose = document.querySelector("#demoBannerClose");

const qrModal = document.querySelector("#qrModal");
const qrDialog = document.querySelector(".qr-dialog");
const qrClose = document.querySelector("#qrClose");
const qrCancel = document.querySelector("#qrCancel");
const qrTitle = document.querySelector("#qrTitle");
const qrMeta = document.querySelector("#qrMeta");
const qrKindLabel = document.querySelector("#qrKindLabel");
const qrImage = document.querySelector("#qrImage");
const qrSimulate = document.querySelector("#qrSimulate");
const qrKindButtons = Array.from(document.querySelectorAll(".qr-kind"));
const heroQr = document.querySelector("#heroQr");
const heroQrFallback = document.querySelector("#heroQrFallback");

const state = {
  filter: "all",
  query: "",
};

let lastQrTrigger = null;
let activeCard = null;
let activeKind = "checkin";

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function scrollToElement(element) {
  element.scrollIntoView({
    behavior: REDUCED_MOTION.matches ? "auto" : "smooth",
    block: "start",
  });
}

/* Mobile navigation */
if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    siteNav.classList.toggle("is-open", !open);
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
      navToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
      navToggle.focus();
    }
  });
}

/* Event filters */
function matchesFilter(card) {
  if (state.filter === "all") return true;
  if (state.filter === "past") return card.dataset.status === "past";
  return card.dataset.category === state.filter;
}

function applyFilters() {
  const query = normalize(state.query);
  let visible = 0;

  eventCards.forEach((card) => {
    const haystack = normalize(
      [
        card.dataset.title,
        card.dataset.location,
        card.dataset.unit,
        card.dataset.categoryLabel,
        card.dataset.date,
      ].join(" "),
    );
    const show = matchesFilter(card) && (!query || haystack.includes(query));
    card.hidden = !show;
    if (show) visible += 1;
  });

  if (eventCount) {
    eventCount.textContent =
      visible === eventCards.length
        ? `Hiển thị ${visible}/${eventCards.length} sự kiện mẫu`
        : `Hiển thị ${visible}/${eventCards.length} sự kiện mẫu`;
  }
  if (emptyState) emptyState.hidden = visible !== 0;
  if (eventGrid) eventGrid.classList.toggle("is-empty", visible === 0);
}

function setFilter(filter) {
  state.filter = filter;
  chips.forEach((chip) => {
    const active = chip.dataset.filter === filter;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
  applyFilters();
}

chips.forEach((chip) => {
  chip.addEventListener("click", () => setFilter(chip.dataset.filter));
});

if (searchInput) {
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    applyFilters();
  });
}

if (clearFilters) {
  clearFilters.addEventListener("click", () => {
    state.query = "";
    if (searchInput) searchInput.value = "";
    setFilter("all");
    searchInput?.focus();
  });
}

/* Event details */
document.querySelectorAll("[data-detail]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".event-card");
    const detail = card?.querySelector(".event-detail");
    if (!card || !detail) return;
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    button.textContent = open ? "Chi tiết" : "Thu gọn";
    detail.hidden = open;
  });
});

/* Demo banner */
function showBanner(title, text, code) {
  if (!demoBanner) return;
  if (demoBannerTitle) demoBannerTitle.textContent = title;
  if (demoBannerText) demoBannerText.textContent = text;
  demoBanner.hidden = false;
  demoBanner.classList.remove("is-visible");
  requestAnimationFrame(() => demoBanner.classList.add("is-visible"));
  if (code) {
    const card = eventCards.find((item) => item.dataset.code === code);
    eventCards.forEach((item) => item.classList.remove("is-highlighted"));
    card?.classList.add("is-highlighted");
  }
  scrollToElement(demoBanner);
  demoBanner.focus({ preventScroll: true });
}

function clearBannerHash() {
  if (location.hash) {
    history.replaceState(null, "", `${location.pathname}${location.search}`);
  }
}

if (demoBannerClose) {
  demoBannerClose.addEventListener("click", () => {
    demoBanner.hidden = true;
    eventCards.forEach((item) => item.classList.remove("is-highlighted"));
    clearBannerHash();
  });
}

/* QR modal */
function demoUrl(code, kind) {
  const url = new URL(window.location.href);
  url.hash = `${kind}-${code}`;
  return url.href;
}

function setKind(kind) {
  activeKind = kind;
  qrKindButtons.forEach((button) => {
    const active = button.dataset.kind === kind;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  if (qrKindLabel) qrKindLabel.textContent = kind === "checkin" ? "Check-in" : "Check-out";
}

function renderQr() {
  if (!activeCard) return;
  const code = activeCard.dataset.code;
  const title = activeCard.dataset.title;
  const kindLabel = activeKind === "checkin" ? "Check-in" : "Check-out";
  if (qrTitle) qrTitle.textContent = title;
  if (qrMeta) {
    qrMeta.textContent = `${kindLabel} · ${activeCard.dataset.date} · ${activeCard.dataset.location}`;
  }

  if (!qrImage) return;
  try {
    if (typeof qrcode !== "function") throw new Error("QR library unavailable");
    const qr = qrcode(0, "M");
    qr.addData(demoUrl(code, activeKind));
    qr.make();
    qrImage.src = qr.createDataURL(8, 16);
    qrImage.alt = `Mã QR mẫu ${kindLabel.toLowerCase()} cho ${title}`;
    qrImage.hidden = false;
  } catch {
    qrImage.removeAttribute("src");
    qrImage.hidden = true;
  }
}

function getFocusable() {
  return Array.from(
    qrDialog.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null);
}

function openQr(card, trigger, kind = "checkin") {
  if (!qrModal || !card) return;
  activeCard = card;
  lastQrTrigger = trigger || null;
  qrModal.hidden = false;
  document.body.classList.add("modal-open");
  setKind(kind);
  renderQr();
  requestAnimationFrame(() => qrClose?.focus());
}

function closeQr({ restoreFocus = true } = {}) {
  if (!qrModal || qrModal.hidden) return;
  qrModal.hidden = true;
  document.body.classList.remove("modal-open");
  activeCard = null;
  if (restoreFocus && lastQrTrigger) {
    lastQrTrigger.focus();
  }
  lastQrTrigger = null;
}

document.querySelectorAll("[data-qr]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".event-card");
    openQr(card, button, "checkin");
  });
});

qrKindButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setKind(button.dataset.kind);
    renderQr();
  });
});

qrClose?.addEventListener("click", () => closeQr());
qrCancel?.addEventListener("click", () => closeQr());
qrModal?.querySelectorAll("[data-close-qr]").forEach((element) => {
  element.addEventListener("click", () => closeQr());
});

qrModal?.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeQr();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = getFocusable();
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

qrSimulate?.addEventListener("click", () => {
  if (!activeCard) return;
  const card = activeCard;
  const kindLabel = activeKind === "checkin" ? "check-in" : "check-out";
  const title = card.dataset.title;
  const text = `${card.dataset.date} · ${card.dataset.location}. Đây là thao tác mẫu, không gửi dữ liệu điểm danh thật.`;
  history.replaceState(null, "", `#${activeKind}-${card.dataset.code}`);
  closeQr({ restoreFocus: false });
  showBanner(`Đã mô phỏng ${kindLabel}`, text, card.dataset.code);
});

/* Hero QR */
function renderHeroQr() {
  if (!heroQr) return;
  try {
    if (typeof qrcode !== "function") throw new Error("QR library unavailable");
    const qr = qrcode(0, "M");
    qr.addData(demoUrl("DEMO-GIT", "checkin"));
    qr.make();
    heroQr.src = qr.createDataURL(6, 12);
    heroQr.hidden = false;
    if (heroQrFallback) heroQrFallback.hidden = true;
  } catch {
    heroQr.hidden = true;
    if (heroQrFallback) heroQrFallback.hidden = false;
  }
}

/* QR deep link: #checkin-DEMO-CLB or #checkout-DEMO-CLB */
function handleHash() {
  const match = location.hash.match(/^#(checkin|checkout)-(.+)$/);
  if (!match) return;
  const kind = match[1];
  const code = decodeURIComponent(match[2]);
  const card = eventCards.find((item) => item.dataset.code === code);
  if (!card) return;
  const kindLabel = kind === "checkin" ? "check-in" : "check-out";
  showBanner(
    `QR mẫu: ${kindLabel}`,
    `${card.dataset.title} · ${card.dataset.date} · ${card.dataset.location}. Đây là mô phỏng, không phải điểm danh thật.`,
    code,
  );
}

window.addEventListener("hashchange", handleHash);

applyFilters();
renderHeroQr();
handleHash();
