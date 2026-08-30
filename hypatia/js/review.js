import { initDashboardPage } from "./navbar.js";
import { listMistakes, clearMistake } from "./data-helpers.js";
import { generateFocusTest, unitTitle } from "./test-engine.js";
import { escapeHtml, showToast, confirmDialog } from "./utils.js";

let mistakes = [];

initDashboardPage({ title: "Focus Area" }, async () => {
  mistakes = await listMistakes();
  render();

  document.getElementById("startFocusBtn").addEventListener("click", async () => {
    const btn = document.getElementById("startFocusBtn");
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="hy-spinner d-inline-block align-middle me-2"></span>Generating…`;
    try {
      const questions = await generateFocusTest({ count: 40 });
      const session = { mode: "focus", subject: "mixed", timerMode: "untimed", minutes: 0, questions, startedAt: Date.now() };
      sessionStorage.setItem("hy-active-test", JSON.stringify(session));
      window.location.href = "test.html";
    } catch {
      showToast("Couldn't generate a focus test right now.", "error");
      btn.disabled = false;
      btn.innerHTML = original;
    }
  });
});

function render() {
  const el = document.getElementById("mistakesList");
  if (mistakes.length === 0) {
    el.innerHTML = `<div class="hy-empty"><i class="bi bi-emoji-smile"></i><p class="mb-1">No mistakes tracked yet.</p><p class="mb-0 small">Complete a test and any missed concepts will show up here automatically.</p></div>`;
    return;
  }
  const sorted = [...mistakes].sort((a, b) => (b.timesWrong || 0) - (a.timesWrong || 0));
  el.innerHTML = `
    <div class="hy-glass hy-glass-body">
      ${sorted
        .map((m) => {
          const total = (m.timesWrong || 0) + (m.timesCorrect || 0);
          const missRate = total ? Math.round((m.timesWrong / total) * 100) : 0;
          return `
        <div class="hy-focus-item">
          <div>
            <div class="fw-semibold small">${escapeHtml(m.topic)}</div>
            <div class="text-muted-hy" style="font-size:.72rem;">${m.subject === "math" ? "Math" : "English"} · ${escapeHtml(unitTitle(m.subject, m.unit))} · Difficulty ${m.difficulty || "—"}</div>
          </div>
          <div class="d-flex align-items-center gap-2">
            <span class="badge-hy badge-danger">${m.timesWrong}× missed</span>
            <span class="badge-hy badge-muted">${missRate}% miss rate</span>
            <button class="btn btn-hy-ghost btn-sm p-1" data-clear="${m.id}" title="Clear this record"><i class="bi bi-x-lg"></i></button>
          </div>
        </div>`;
        })
        .join("")}
    </div>`;

  el.querySelectorAll("[data-clear]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Clear this mistake record?", body: "This removes it from your Focus Area tracking (it won't be prioritized in future focus tests).", confirmText: "Clear" });
      if (!ok) return;
      await clearMistake(btn.dataset.clear);
      mistakes = mistakes.filter((m) => m.id !== btn.dataset.clear);
      showToast("Cleared", "success");
      render();
    });
  });
}
