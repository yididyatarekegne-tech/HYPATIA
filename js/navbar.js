// ===== Shared navigation shell =====
import { logout, guardPage } from "./auth.js";
import { initAmbientBackground } from "./utils.js";

const NAV_ITEMS = [
  { page: "dashboard.html", icon: "bi-grid-1x2-fill", label: "Dashboard" },
  { page: "test-setup.html", icon: "bi-play-circle-fill", label: "New Test" },
  { page: "review.html", icon: "bi-bullseye", label: "Focus Area" },
  { page: "history.html", icon: "bi-clock-history", label: "History" },
  { page: "settings.html", icon: "bi-gear-fill", label: "Settings" },
];

const BOTTOM_NAV_ITEMS = [
  { page: "dashboard.html", icon: "bi-grid-1x2-fill", label: "Home" },
  { page: "test-setup.html", icon: "bi-play-circle-fill", label: "Test" },
  { page: "review.html", icon: "bi-bullseye", label: "Focus" },
  { page: "history.html", icon: "bi-clock-history", label: "History" },
  { page: "settings.html", icon: "bi-gear-fill", label: "Settings" },
];

function navLinkHtml(item, current) {
  const active = item.page === current ? "active" : "";
  return `<a href="${item.page}" class="hy-nav-link ${active}"><i class="bi ${item.icon}"></i><span>${item.label}</span></a>`;
}

function sidebarHtml(current) {
  return `
    <div class="hy-brand">
      <img src="assets/logo.svg" alt="Hypatia">
      <span class="hy-brand-text">HYPATIA</span>
    </div>
    <nav class="flex-grow-1">${NAV_ITEMS.map((i) => navLinkHtml(i, current)).join("")}</nav>
    <div class="hy-sidebar-footer">
      <button class="hy-nav-link w-100 border-0 bg-transparent text-start" id="logoutBtnDesktop">
        <i class="bi bi-box-arrow-right"></i><span>Sign Out</span>
      </button>
    </div>`;
}

function offcanvasHtml(current) {
  return `
  <div class="offcanvas offcanvas-start" tabindex="-1" id="hyOffcanvas">
    <div class="offcanvas-header">
      <div class="hy-brand mb-0 p-0"><img src="assets/logo.svg" alt="Hypatia" style="width:28px;height:28px;"><span class="hy-brand-text">HYPATIA</span></div>
      <button type="button" class="btn-close" data-bs-dismiss="offcanvas"></button>
    </div>
    <div class="offcanvas-body d-flex flex-column">
      <nav class="flex-grow-1">${NAV_ITEMS.map((i) => navLinkHtml(i, current)).join("")}</nav>
      <button class="hy-nav-link w-100 border-0 bg-transparent text-start" id="logoutBtnMobile">
        <i class="bi bi-box-arrow-right"></i><span>Sign Out</span>
      </button>
    </div>
  </div>`;
}

function topbarHtml(title) {
  return `
    <div class="d-flex align-items-center gap-2">
      <button class="btn btn-hy-ghost d-lg-none p-1" data-bs-toggle="offcanvas" data-bs-target="#hyOffcanvas"><i class="bi bi-list fs-3"></i></button>
      <h1 class="h5 mb-0 fw-bold font-display">${title}</h1>
    </div>
    <button class="btn btn-hy-ghost p-1 d-none d-lg-inline-flex" id="logoutBtnTopbar" title="Sign out"><i class="bi bi-box-arrow-right fs-5"></i></button>`;
}

function bottomNavHtml(current) {
  return BOTTOM_NAV_ITEMS.map((i) => `<a href="${i.page}" class="${i.page === current ? "active" : ""}"><i class="bi ${i.icon}"></i>${i.label}</a>`).join("");
}

export function renderShell({ title = "Dashboard" } = {}) {
  initAmbientBackground();
  const current = window.location.pathname.split("/").pop() || "dashboard.html";
  const pageContent = document.getElementById("hy-page-content");
  const shell = document.createElement("div");
  shell.className = "hy-shell no-overflow-x";
  shell.innerHTML = `
    <aside class="hy-sidebar">${sidebarHtml(current)}</aside>
    <div class="hy-main">
      <header class="hy-topbar">${topbarHtml(title)}</header>
      <main class="hy-content" id="hy-main-content"></main>
    </div>
    <nav class="hy-bottomnav">${bottomNavHtml(current)}</nav>
  `;
  const offcanvasWrap = document.createElement("div");
  offcanvasWrap.innerHTML = offcanvasHtml(current);

  document.body.prepend(offcanvasWrap.firstElementChild);
  document.body.prepend(shell);
  document.getElementById("hy-main-content").appendChild(pageContent);
  pageContent.classList.remove("d-none");

  ["logoutBtnDesktop", "logoutBtnMobile", "logoutBtnTopbar"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", () => logout());
  });
}

export function initDashboardPage({ title }, onReady) {
  guardPage(async (user) => {
    renderShell({ title });
    if (onReady) await onReady(user);
  });
}
