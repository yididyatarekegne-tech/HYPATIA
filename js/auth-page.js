import { guardPage, loginWithEmail, registerWithEmail, resetPassword } from "./auth.js";
import { showToast, friendlyFirebaseError } from "./utils.js";

guardPage();

document.querySelectorAll("[data-authtab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-authtab]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll("[data-authpane]").forEach((p) => p.classList.add("d-none"));
    document.querySelector(`[data-authpane="${btn.dataset.authtab}"]`).classList.remove("d-none");
    document.querySelector("[data-auth-error]").classList.add("d-none");
  });
});

async function withSubmitState(form, fn) {
  const errorBox = document.querySelector("[data-auth-error]");
  errorBox.classList.add("d-none");
  const btn = form.querySelector('[type="submit"]');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="hy-spinner d-inline-block align-middle me-2"></span>Please wait…`;
  try {
    await fn();
    window.location.href = "dashboard.html";
  } catch (err) {
    errorBox.textContent = friendlyFirebaseError(err);
    errorBox.classList.remove("d-none");
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
  }
}

document.getElementById("signinForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  withSubmitState(form, () =>
    loginWithEmail({
      email: document.getElementById("signinEmail").value.trim(),
      password: document.getElementById("signinPassword").value,
    })
  );
});

document.getElementById("createForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  withSubmitState(form, () =>
    registerWithEmail({
      email: document.getElementById("createEmail").value.trim(),
      password: document.getElementById("createPassword").value,
    })
  );
});

document.getElementById("forgotBtn").addEventListener("click", async () => {
  const email = document.getElementById("signinEmail").value.trim();
  if (!email) {
    showToast("Enter your email above first.", "warning");
    return;
  }
  try {
    await resetPassword(email);
    showToast("Password reset email sent.", "success");
  } catch (err) {
    showToast(friendlyFirebaseError(err), "error");
  }
});
