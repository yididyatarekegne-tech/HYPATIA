import { initDashboardPage } from "./navbar.js";
import { listMistakes } from "./data-helpers.js";
import { escapeHtml } from "./utils.js";
import { unitTitle } from "./test-engine.js";

initDashboardPage({ title: "Results" }, async () => {
  const raw = sessionStorage.getItem("hy-last-result");
  if (!raw) {
    document.getElementById("resultsRoot").innerHTML = `<div class="hy-empty"><i class="bi bi-emoji-neutral"></i><p>No recent test result found.</p><a href="test-setup.html" class="btn btn-hy-primary btn-sm">Start a Test</a></div>`;
    return;
  }
  const result = JSON.parse(raw);
  const mistakes = await listMistakes();

  render(result, mistakes);
});

function render(result, mistakes) {
  const { total, correctCount, score, questions, answers, streak } = result;

  const mathQs = questions.map((q, i) => ({ q, a: answers[i] })).filter((x) => x.q.subject === "math");
  const engQs = questions.map((q, i) => ({ q, a: answers[i] })).filter((x) => x.q.subject === "english");
  const mathScore = mathQs.length ? Math.round((mathQs.filter((x) => x.a.correct).length / mathQs.length) * 100) : null;
  const engScore = engQs.length ? Math.round((engQs.filter((x) => x.a.correct).length / engQs.length) * 100) : null;

  const missed = questions.map((q, i) => ({ q, a: answers[i] })).filter((x) => !x.a.correct);

  const root = document.getElementById("resultsRoot");
  root.innerHTML = `
    <div class="hy-glass hy-glass-body text-center mb-4">
      <div class="text-muted-hy small mb-1">Test Complete</div>
      <div class="font-display fw-bold" style="font-size:3rem;color:var(--cyan-bright);text-shadow:0 0 24px rgba(34,211,238,.4);">${score}%</div>
      <div class="text-secondary-hy">${correctCount} / ${total} correct</div>
      ${streak ? `<div class="mt-2"><span class="badge-hy badge-warning">🔥 ${streak} day streak</span></div>` : ""}
    </div>

    <div class="row g-3 mb-4">
      ${mathScore !== null ? scoreCard("Math", mathScore, "bi-calculator") : ""}
      ${engScore !== null ? scoreCard("English", engScore, "bi-book") : ""}
    </div>

    <div class="hy-glass hy-glass-body mb-4">
      <h3 class="h6 fw-bold font-display mb-3"><i class="bi bi-signpost-split-fill me-2 text-cyan"></i>Tomorrow Preview</h3>
      <div id="tomorrowPreview"></div>
    </div>

    ${missed.length > 0 ? `
    <div class="hy-glass hy-glass-body">
      <h3 class="h6 fw-bold font-display mb-3"><i class="bi bi-x-circle-fill me-2 text-danger"></i>Review Missed Questions (${missed.length})</h3>
      <div id="missedList"></div>
    </div>` : `
    <div class="hy-glass hy-glass-body text-center">
      <i class="bi bi-stars" style="font-size:1.8rem;color:var(--cyan);"></i>
      <p class="mb-0 mt-2">Perfect score — no mistakes to review!</p>
    </div>`}

    <div class="text-center mt-4">
      <a href="dashboard.html" class="btn btn-hy-outline me-2">Back to Dashboard</a>
      <a href="test-setup.html" class="btn btn-hy-primary">Start Another Test</a>
    </div>
  `;

  renderTomorrowPreview(mathScore, engScore, mistakes);
  if (missed.length > 0) renderMissedList(missed);
}

function scoreCard(label, score, icon) {
  return `
  <div class="col-6">
    <div class="hy-stat-card">
      <div class="hy-stat-icon"><i class="bi ${icon}"></i></div>
      <div><div class="hy-stat-value">${score}%</div><div class="hy-stat-label">${label}</div></div>
    </div>
  </div>`;
}

function renderTomorrowPreview(mathScore, engScore, mistakes) {
  const el = document.getElementById("tomorrowPreview");
  let recommendation = "";
  if (mathScore !== null && engScore !== null) {
    if (mathScore < engScore) recommendation = "Math could use a bit more attention tomorrow — your English performance is currently stronger.";
    else if (engScore < mathScore) recommendation = "English (Reading &amp; Writing) could use a bit more attention tomorrow — your Math performance is currently stronger.";
    else recommendation = "Math and English are fairly balanced right now — either is a good focus for tomorrow.";
  } else if (mathScore !== null) {
    recommendation = "Consider trying an English-focused test tomorrow to keep both subjects moving.";
  } else if (engScore !== null) {
    recommendation = "Consider trying a Math-focused test tomorrow to keep both subjects moving.";
  }

  const topFocus = [...mistakes].sort((a, b) => (b.timesWrong || 0) - (a.timesWrong || 0)).slice(0, 5);

  el.innerHTML = `
    <p class="text-secondary-hy small mb-3">${recommendation}</p>
    ${
      topFocus.length > 0
        ? `<div class="small text-muted-hy mb-2">Your current focus points:</div>
           <div class="d-flex flex-wrap gap-2">
             ${topFocus
               .map(
                 (m) =>
                   `<span class="badge-hy badge-cyan">${escapeHtml(m.topic)} <span class="text-muted-hy">(${escapeHtml(unitTitle(m.subject, m.unit))})</span></span>`
               )
               .join("")}
           </div>
           <p class="text-muted-hy small mt-3 mb-0">This is guidance, not a fixed schedule — study what feels right for you.</p>`
        : `<p class="text-muted-hy small mb-0">No standout weak points yet — nice and balanced!</p>`
    }
  `;
}

function renderMissedList(missed) {
  const el = document.getElementById("missedList");
  el.innerHTML = missed
    .map(
      ({ q, a }) => `
    <div class="mb-3 pb-3 hy-divider">
      <div class="d-flex gap-2 mb-1 flex-wrap">
        <span class="badge-hy badge-cyan">${q.subject === "math" ? "Math" : "English"}</span>
        <span class="badge-hy badge-muted">${escapeHtml(q.topic)}</span>
      </div>
      <div class="fw-semibold mb-2">${escapeHtml(q.prompt)}</div>
      <div class="small text-danger mb-1"><i class="bi bi-x-circle me-1"></i>Your answer: ${a.selected ? escapeHtml(a.selected) : "— (not answered)"}</div>
      <div class="small text-success mb-2"><i class="bi bi-check-circle me-1"></i>Correct answer: ${escapeHtml(q.correct)}</div>
      ${
        q.definition
          ? `<div class="hy-definition-box">${q.word ? `<span class="word">${escapeHtml(q.word)}</span> — ` : ""}${escapeHtml(q.definition)}</div>`
          : q.solution
          ? `<div class="hy-solution-box"><i class="bi bi-lightbulb me-1"></i>${escapeHtml(q.solution)}</div>`
          : ""
      }
    </div>`
    )
    .join("");
}
