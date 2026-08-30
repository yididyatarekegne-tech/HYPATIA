// ===== HYPATIA — shared utilities =====

export function debounce(fn, wait = 400) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/\n/g, "<br>");
}

export function formatDate(value, opts = { month: "short", day: "numeric" }) {
  if (!value) return "—";
  const d = value?.toDate ? value.toDate() : new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", opts);
}

export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function showToast(message, type = "success") {
  let container = document.getElementById("hy-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "hy-toast-container";
    container.className = "toast-container position-fixed bottom-0 end-0 p-3";
    container.style.zIndex = 1080;
    document.body.appendChild(container);
  }
  const icons = {
    success: "bi-check-circle-fill text-success",
    error: "bi-x-circle-fill text-danger",
    warning: "bi-exclamation-triangle-fill text-warning",
    info: "bi-info-circle-fill text-info",
  };
  const el = document.createElement("div");
  el.className = "toast align-items-center border-0";
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body d-flex align-items-center gap-2">
        <i class="bi ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>
      </div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(el);
  const toast = new bootstrap.Toast(el, { delay: 3800 });
  toast.show();
  el.addEventListener("hidden.bs.toast", () => el.remove());
}

export function friendlyFirebaseError(error) {
  const code = error?.code || "";
  const map = {
    "auth/email-already-in-use": "That email is already registered. Try signing in instead.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Your password should be at least 6 characters.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
  };
  return map[code] || error?.message || "Something went wrong. Please try again.";
}

/** Confirm dialog — used for Reset Progress and other destructive actions. */
export function confirmDialog({ title = "Are you sure?", body = "", confirmText = "Confirm", danger = true } = {}) {
  return new Promise((resolve) => {
    const id = uid("confirm");
    const wrap = document.createElement("div");
    wrap.innerHTML = `
    <div class="modal fade" id="${id}" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header"><h5 class="modal-title">${escapeHtml(title)}</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
          <div class="modal-body text-secondary-hy">${body}</div>
          <div class="modal-footer">
            <button type="button" class="btn btn-hy-outline btn-sm" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn ${danger ? "btn-hy-danger" : "btn-hy-primary"} btn-sm" data-action="confirm">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>
    </div>`;
    document.body.appendChild(wrap);
    const modalEl = wrap.querySelector(".modal");
    const modal = new bootstrap.Modal(modalEl);
    modalEl.querySelector('[data-action="confirm"]').addEventListener("click", () => {
      resolve(true);
      modal.hide();
    });
    modalEl.addEventListener("hidden.bs.modal", () => {
      wrap.remove();
      resolve(false);
    });
    modal.show();
  });
}

export function initAmbientBackground() {
  if (document.querySelector(".hy-bg-glow")) return;
  const glow = document.createElement("div");
  glow.className = "hy-bg-glow";
  const watermark = document.createElement("div");
  watermark.className = "hy-bg-watermark";
  document.body.prepend(watermark);
  document.body.prepend(glow);
}
