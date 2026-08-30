import { initDashboardPage } from "./navbar.js";
import { auth } from "./firebase-config.js";
import { resetPassword } from "./auth.js";
import { getUserProfile, updateUserProfile, resetAllProgress } from "./data-helpers.js";
import { showToast, friendlyFirebaseError, confirmDialog } from "./utils.js";

initDashboardPage({ title: "Settings" }, async () => {
  const profile = await getUserProfile();
  const countSlider = document.getElementById("defaultCount");
  countSlider.value = profile.defaultQuestionCount || 40;
  document.getElementById("defaultCountLabel").textContent = countSlider.value;
  countSlider.addEventListener("input", () => {
    document.getElementById("defaultCountLabel").textContent = countSlider.value;
  });
  document.getElementById("defaultTimerMode").value = profile.timerMode || "timed";

  document.getElementById("savePrefsBtn").addEventListener("click", async () => {
    try {
      await updateUserProfile({
        defaultQuestionCount: Number(countSlider.value),
        timerMode: document.getElementById("defaultTimerMode").value,
      });
      showToast("Preferences saved", "success");
    } catch {
      showToast("Couldn't save preferences right now.", "error");
    }
  });

  document.getElementById("resetPasswordBtn").addEventListener("click", async () => {
    try {
      await resetPassword(auth.currentUser.email);
      showToast("Password reset email sent", "success");
    } catch (err) {
      showToast(friendlyFirebaseError(err), "error");
    }
  });

  document.getElementById("resetProgressBtn").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "Reset all progress?",
      body: "This will <strong>permanently erase</strong> every saved test, mistake record, streak, and daily log. This cannot be undone.",
      confirmText: "Erase Everything",
    });
    if (!ok) return;
    try {
      await resetAllProgress();
      showToast("Progress reset", "success");
      setTimeout(() => (window.location.href = "dashboard.html"), 800);
    } catch {
      showToast("Couldn't reset right now.", "error");
    }
  });
});
