import { guardPage } from "./auth.js";
import { escapeHtml, formatTime, showToast, confirmDialog, initAmbientBackground } from "./utils.js";
import { saveTest, recordAnswer, logDailyResult, bumpStreak } from "./data-helpers.js";

let session = null;
let answers = []; // { questionId, selected, correct, flagged }
let currentIndex = 0;
let timerInterval = null;
let secondsRemaining = 0;
let secondsElapsed = 0;
let submitting = false;

guardPage(async () => {
  initAmbientBackground();
  const raw = sessionStorage.getItem("hy-active-test");
  if (!raw) {
    window.location.href = "test-setup.html";
    return;
  }
  session = JSON.parse(raw);
  answers = session.questions.map((q) => ({ questionId: q.id, selected: null, correct: false, flagged: false }));
  secondsRemaining = (session.minutes || 0) * 60;

  renderShell();
  renderQuestion();
  startTimer();
});

function renderShell() {
  const root = document.getElementById("testRoot");
  root.innerHTML = `
    <div class="hy-test-topbar">
      <div class="d-flex align-items-center gap-2">
        <img src="assets/logo.svg" style="width:26px;height:26px;">
        <span class="hy-qcounter" id="qCounter"></span>
      </div>
      <div class="d-flex align-items-center gap-2">
        <div id="timerBox"></div>
        <button class="btn btn-hy-outline btn-sm" id="exitBtn"><i class="bi bi-x-lg"></i></button>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-lg-9">
        <div class="hy-glass hy-question-card" id="questionCard"></div>
        <div class="d-flex justify-content-between mt-3">
          <button class="btn btn-hy-outline" id="prevBtn"><i class="bi bi-arrow-left me-1"></i>Previous</button>
          <button class="btn btn-hy-outline" id="flagBtn"><i class="bi bi-flag me-1"></i>Flag</button>
          <button class="btn btn-hy-primary" id="nextBtn">Next<i class="bi bi-arrow-right ms-1"></i></button>
        </div>
      </div>
      <div class="col-lg-3">
        <div class="hy-glass hy-glass-body">
          <div class="small text-muted-hy mb-2">Questions</div>
          <div class="hy-nav-grid" id="navGrid"></div>
          <button class="btn btn-hy-primary w-100 mt-3" id="submitBtn"><i class="bi bi-check2-circle me-1"></i>Submit Test</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("exitBtn").addEventListener("click", handleExit);
  document.getElementById("prevBtn").addEventListener("click", () => goTo(currentIndex - 1));
  document.getElementById("nextBtn").addEventListener("click", () => goTo(currentIndex + 1));
  document.getElementById("flagBtn").addEventListener("click", toggleFlag);
  document.getElementById("submitBtn").addEventListener("click", handleSubmit);
}

function startTimer() {
  if (session.timerMode === "untimed") {
    timerInterval = setInterval(() => {
      secondsElapsed++;
      const box = document.getElementById("timerBox");
      if (box) box.innerHTML = `<span class="hy-timer"><i class="bi bi-stopwatch me-1"></i>${formatTime(secondsElapsed)}</span>`;
    }, 1000);
    return;
  }
  timerInterval = setInterval(() => {
    secondsRemaining--;
    secondsElapsed++;
    if (secondsRemaining <= 0) {
      clearInterval(timerInterval);
      showToast("Time's up! Submitting your test.", "warning");
      finishAndSave(true);
      return;
    }
    renderTimer();
  }, 1000);
  renderTimer();
}

function renderTimer() {
  const box = document.getElementById("timerBox");
  if (!box) return;
  const urgent = secondsRemaining <= 120;
  box.innerHTML = `<span class="hy-timer ${urgent ? "hy-timer-urgent" : ""}"><i class="bi bi-stopwatch me-1"></i>${formatTime(secondsRemaining)}</span>`;
}

function goTo(index) {
  if (index < 0 || index >= session.questions.length) return;
  currentIndex = index;
  renderQuestion();
}

function toggleFlag() {
  answers[currentIndex].flagged = !answers[currentIndex].flagged;
  renderNavGrid();
}

function renderQuestion() {
  const q = session.questions[currentIndex];
  const a = answers[currentIndex];
  const card = document.getElementById("questionCard");

  const unitLabel = q.unit ? q.unit.replace(/-/g, " ") : "";
  const meta = `
    <div class="hy-question-meta">
      <span class="badge-hy badge-cyan">${q.subject === "math" ? "Math" : "English"}</span>
      <span class="badge-hy badge-muted">${escapeHtml(unitLabel)}</span>
      ${q.source === "generated" ? '<span class="badge-hy badge-muted">Generated</span>' : ""}
    </div>`;

  const isGridIn = q.type === "grid-in";
  const bodyHtml = isGridIn
    ? `<input type="text" class="form-control hy-grid-input" id="gridInput" placeholder="Answer" value="${a.selected ? escapeHtml(a.selected) : ""}">`
    : q.options
        .map(
          (opt, idx) => `
      <div class="hy-option ${a.selected === opt ? "selected" : ""}" data-option="${escapeHtml(opt)}">
        <div class="hy-option-letter">${String.fromCharCode(65 + idx)}</div>
        <div>${escapeHtml(opt)}</div>
      </div>`
        )
        .join("");

  card.innerHTML = `
    ${meta}
    <div class="hy-question-prompt">${escapeHtml(q.prompt)}</div>
    <div id="optionsBox">${bodyHtml}</div>
  `;

  if (isGridIn) {
    document.getElementById("gridInput").addEventListener("input", (e) => {
      answers[currentIndex].selected = e.target.value.trim();
      renderNavGrid();
    });
  } else {
    card.querySelectorAll("[data-option]").forEach((el) => {
      el.addEventListener("click", () => {
        answers[currentIndex].selected = el.dataset.option;
        renderQuestion();
        renderNavGrid();
      });
    });
  }

  document.getElementById("qCounter").textContent = `Question ${currentIndex + 1} of ${session.questions.length}`;
  document.getElementById("prevBtn").disabled = currentIndex === 0;
  document.getElementById("nextBtn").innerHTML =
    currentIndex === session.questions.length - 1 ? `Finish<i class="bi bi-check2 ms-1"></i>` : `Next<i class="bi bi-arrow-right ms-1"></i>`;
  document.getElementById("flagBtn").classList.toggle("btn-hy-primary", a.flagged);
  document.getElementById("flagBtn").classList.toggle("btn-hy-outline", !a.flagged);

  renderNavGrid();
}

function renderNavGrid() {
  const grid = document.getElementById("navGrid");
  grid.innerHTML = session.questions
    .map((q, idx) => {
      const a = answers[idx];
      const classes = ["hy-nav-dot"];
      if (idx === currentIndex) classes.push("current");
      if (a.selected) classes.push("answered");
      return `<div class="${classes.join(" ")}" data-jump="${idx}" style="position:relative;">${idx + 1}${a.flagged ? '<i class="bi bi-flag-fill" style="position:absolute;top:-4px;right:-4px;font-size:.55rem;color:var(--warning);"></i>' : ""}</div>`;
    })
    .join("");
  grid.querySelectorAll("[data-jump]").forEach((el) => el.addEventListener("click", () => goTo(Number(el.dataset.jump))));
}

async function handleExit() {
  const ok = await confirmDialog({ title: "Exit this test?", body: "Your progress on this test will be lost. Are you sure you want to exit?", confirmText: "Exit Test" });
  if (ok) {
    clearInterval(timerInterval);
    sessionStorage.removeItem("hy-active-test");
    window.location.href = "dashboard.html";
  }
}

async function handleSubmit() {
  const unanswered = answers.filter((a) => !a.selected).length;
  const ok = await confirmDialog({
    title: "Submit test?",
    body: unanswered > 0 ? `You have <strong>${unanswered}</strong> unanswered question${unanswered > 1 ? "s" : ""}. Submit anyway?` : "Ready to see your results?",
    confirmText: "Submit",
    danger: false,
  });
  if (ok) finishAndSave(false);
}

async function finishAndSave() {
  if (submitting) return;
  submitting = true;
  clearInterval(timerInterval);

  // Grade
  session.questions.forEach((q, idx) => {
    const a = answers[idx];
    a.correct = normalize(a.selected) === normalize(q.correct);
  });

  const correctCount = answers.filter((a) => a.correct).length;
  const total = session.questions.length;

  const btn = document.getElementById("submitBtn");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="hy-spinner d-inline-block align-middle me-2"></span>Saving…`;
  }

  try {
    await Promise.all(session.questions.map((q, idx) => recordAnswer(q, answers[idx].correct)));

    const testDoc = {
      mode: session.mode,
      subject: session.subject,
      timerMode: session.timerMode,
      minutes: session.minutes,
      secondsUsed: secondsElapsed,
      totalQuestions: total,
      correctCount,
      score: Math.round((correctCount / total) * 100),
      questionIds: session.questions.map((q) => q.id),
      answers: answers.map((a, idx) => ({ questionId: session.questions[idx].id, selected: a.selected, correct: a.correct })),
    };
    await saveTest(testDoc);

    // Log daily results per actual subject so Math/English comparisons stay accurate,
    // even for a mixed test.
    const mathIdx = session.questions.map((q, idx) => (q.subject === "math" ? idx : -1)).filter((i) => i >= 0);
    const engIdx = session.questions.map((q, idx) => (q.subject === "english" ? idx : -1)).filter((i) => i >= 0);
    if (mathIdx.length) await logDailyResult({ questionsAnswered: mathIdx.length, correct: mathIdx.filter((i) => answers[i].correct).length, subject: "math" });
    if (engIdx.length) await logDailyResult({ questionsAnswered: engIdx.length, correct: engIdx.filter((i) => answers[i].correct).length, subject: "english" });

    const streak = await bumpStreak();

    sessionStorage.setItem(
      "hy-last-result",
      JSON.stringify({
        total, correctCount, score: testDoc.score, subject: session.subject, streak,
        questions: session.questions, answers,
      })
    );
    sessionStorage.removeItem("hy-active-test");
    window.location.href = "results.html";
  } catch (err) {
    showToast("Couldn't save your results — check your connection and try submitting again.", "error");
    submitting = false;
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="bi bi-check2-circle me-1"></i>Submit Test`;
    }
  }
}

function normalize(v) {
  return (v ?? "").toString().trim().toLowerCase();
}
