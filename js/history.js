import { initDashboardPage } from "./navbar.js";
import { listTests } from "./data-helpers.js";
import { formatDate, escapeHtml } from "./utils.js";

initDashboardPage({ title: "History" }, async () => {
  const tests = await listTests({ max: 100 });
  const el = document.getElementById("historyList");

  if (tests.length === 0) {
    el.innerHTML = `<div class="hy-empty"><i class="bi bi-clock-history"></i><p class="mb-1">No tests completed yet.</p><a href="test-setup.html" class="btn btn-hy-primary btn-sm">Start Your First Test</a></div>`;
    return;
  }

  el.innerHTML = `
    <div class="hy-glass hy-glass-body">
      <div class="table-responsive">
        <table class="table align-middle" style="color:var(--text-secondary);">
          <thead><tr style="color:var(--text-muted);font-size:.72rem;text-transform:uppercase;">
            <th>Date</th><th>Mode</th><th>Subject</th><th>Timer</th><th>Score</th><th>Questions</th>
          </tr></thead>
          <tbody>
            ${tests
              .map(
                (t) => `
              <tr style="border-color:var(--border-glass);">
                <td>${formatDate(t.createdAt)}</td>
                <td class="text-capitalize">${escapeHtml(t.mode || "daily")}</td>
                <td class="text-capitalize">${escapeHtml(t.subject || "mixed")}</td>
                <td class="text-capitalize">${escapeHtml(t.timerMode || "—")}</td>
                <td><span class="badge-hy ${t.score >= 70 ? "badge-success" : t.score >= 50 ? "badge-warning" : "badge-danger"}">${t.score}%</span></td>
                <td>${t.correctCount} / ${t.totalQuestions}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>`;
});
