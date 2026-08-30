import { initDashboardPage } from "./navbar.js";
import { getUserProfile, listDailyLog, listMistakes, resetAllProgress, updateUserProfile } from "./data-helpers.js";
import { escapeHtml, showToast, confirmDialog } from "./utils.js";
import { unitTitle } from "./test-engine.js";

initDashboardPage({ title: "Dashboard" }, async () => {
  const [profile, dailyLog, mistakes] = await Promise.all([getUserProfile(), listDailyLog({ days: 14 }), listMistakes()]);

  document.getElementById("welcomeHeading").textContent = `Welcome back${profile.email ? ", " + profile.email.split("@")[0] : ""}`;
  document.getElementById("streakValue").textContent = profile.streak || 0;

  renderStats(dailyLog, mistakes);
  renderAccuracyChart(dailyLog);
  renderSubjectCompare(dailyLog);
  renderWeakTopics(mistakes);

  document.getElementById("saveProgressBtn").addEventListener("click", async () => {
    try {
      await updateUserProfile({ lastSavedAt: new Date().toISOString() });
      showToast("Progress saved", "success");
    } catch {
      showToast("Couldn't save right now — check your connection.", "error");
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
      setTimeout(() => window.location.reload(), 800);
    } catch {
      showToast("Couldn't reset right now — check your connection.", "error");
    }
  });
});

function totalsFrom(dailyLog) {
  return dailyLog.reduce(
    (acc, d) => {
      acc.questionsAnswered += d.questionsAnswered || 0;
      acc.correct += d.correct || 0;
      acc.mathAnswered += d.mathAnswered || 0;
      acc.mathCorrect += d.mathCorrect || 0;
      acc.englishAnswered += d.englishAnswered || 0;
      acc.englishCorrect += d.englishCorrect || 0;
      acc.tests += d.testsCompleted || 0;
      return acc;
    },
    { questionsAnswered: 0, correct: 0, mathAnswered: 0, mathCorrect: 0, englishAnswered: 0, englishCorrect: 0, tests: 0 }
  );
}

function statCard(icon, color, value, label) {
  return `
  <div class="col-6 col-md-3">
    <div class="hy-stat-card">
      <div class="hy-stat-icon" style="background:${color}22;color:${color}"><i class="bi ${icon}"></i></div>
      <div><div class="hy-stat-value">${value}</div><div class="hy-stat-label">${label}</div></div>
    </div>
  </div>`;
}

function renderStats(dailyLog, mistakes) {
  const t = totalsFrom(dailyLog);
  const avgScore = t.questionsAnswered ? Math.round((t.correct / t.questionsAnswered) * 100) : 0;
  const today = dailyLog[dailyLog.length - 1];
  const todayAccuracy = today && today.questionsAnswered ? Math.round((today.correct / today.questionsAnswered) * 100) : 0;

  document.getElementById("statCardsRow").innerHTML = [
    statCard("bi-bullseye", "#22d3ee", `${todayAccuracy}%`, "Today's Accuracy"),
    statCard("bi-graph-up", "#34d399", `${avgScore}%`, "Average Score"),
    statCard("bi-check2-square", "#67e8f9", t.questionsAnswered, "Questions Completed"),
    statCard("bi-exclamation-triangle", "#fbbf24", mistakes.length, "Weak Topics"),
  ].join("");
}

function renderAccuracyChart(dailyLog) {
  const el = document.getElementById("accuracyChart");
  if (dailyLog.length === 0) {
    el.innerHTML = `<div class="hy-empty py-3"><i class="bi bi-graph-up"></i><p class="mb-0 small">Complete a test to start tracking your accuracy trend.</p></div>`;
    return;
  }
  const bars = dailyLog.map((d) => {
    const pct = d.questionsAnswered ? Math.round((d.correct / d.questionsAnswered) * 100) : 0;
    const label = new Date(d.date).toLocaleDateString("en-US", { day: "numeric", month: "numeric" });
    return `<div class="flex-fill d-flex flex-column align-items-center"><div class="hy-chart-bar-wrap" style="height:120px;width:100%;align-items:flex-end;"><div class="hy-chart-bar" style="height:${Math.max(2, pct)}%;width:70%;margin:0 auto;"></div></div><div class="hy-chart-label">${label}</div></div>`;
  });
  el.innerHTML = `<div class="d-flex align-items-end gap-1">${bars.join("")}</div>`;
}

function renderSubjectCompare(dailyLog) {
  const t = totalsFrom(dailyLog);
  const mathPct = t.mathAnswered ? Math.round((t.mathCorrect / t.mathAnswered) * 100) : 0;
  const engPct = t.englishAnswered ? Math.round((t.englishCorrect / t.englishAnswered) * 100) : 0;
  const el = document.getElementById("subjectCompare");
  el.innerHTML = `
    <div class="mb-3">
      <div class="d-flex justify-content-between small mb-1"><span>Math</span><span class="text-cyan fw-semibold">${mathPct}%</span></div>
      <div class="progress-hy"><div class="progress-hy-bar" style="width:${mathPct}%"></div></div>
    </div>
    <div>
      <div class="d-flex justify-content-between small mb-1"><span>English (Reading &amp; Writing)</span><span class="text-cyan fw-semibold">${engPct}%</span></div>
      <div class="progress-hy"><div class="progress-hy-bar" style="width:${engPct}%"></div></div>
    </div>`;
}

function renderWeakTopics(mistakes) {
  const el = document.getElementById("weakTopicsList");
  const top = [...mistakes].sort((a, b) => (b.timesWrong || 0) - (a.timesWrong || 0)).slice(0, 6);
  if (top.length === 0) {
    el.innerHTML = `<div class="hy-empty py-3"><i class="bi bi-emoji-smile"></i><p class="mb-0 small">No weak topics yet — keep testing!</p></div>`;
    return;
  }
  el.innerHTML = top
    .map(
      (m) => `
    <div class="hy-focus-item">
      <div>
        <div class="fw-semibold small">${escapeHtml(m.topic)}</div>
        <div class="text-muted-hy" style="font-size:.72rem;">${m.subject === "math" ? "Math" : "English"} · ${escapeHtml(unitTitle(m.subject, m.unit))}</div>
      </div>
      <span class="badge-hy badge-danger">${m.timesWrong}× missed</span>
    </div>`
    )
    .join("");
}
