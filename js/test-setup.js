import { initDashboardPage } from "./navbar.js";
import { generateDailyTest } from "./test-engine.js";
import { showToast } from "./utils.js";

let subject = "mixed";
let timerMode = "timed";

initDashboardPage({ title: "New Test" }, async () => {
  document.querySelectorAll("[data-subject]").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll("[data-subject]").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      subject = card.dataset.subject;
    });
  });

  document.querySelectorAll("[data-timer]").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll("[data-timer]").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      timerMode = card.dataset.timer;
      document.getElementById("customTimerWrap").classList.toggle("d-none", timerMode !== "custom");
    });
  });

  const countSlider = document.getElementById("countSlider");
  countSlider.addEventListener("input", () => {
    document.getElementById("countLabel").textContent = countSlider.value;
  });

  const minutesSlider = document.getElementById("minutesSlider");
  minutesSlider.addEventListener("input", () => {
    document.getElementById("minutesLabel").textContent = minutesSlider.value;
  });

  document.getElementById("quickStartBtn").addEventListener("click", () => startTest({ subject: "mixed", count: 40, timerMode: "timed", minutes: 45 }));

  document.getElementById("startCustomBtn").addEventListener("click", () => {
    const count = Number(countSlider.value);
    const minutes = timerMode === "custom" ? Number(minutesSlider.value) : Math.round(count * 1.125);
    startTest({ subject, count, timerMode, minutes });
  });
});

function startTest({ subject, count, timerMode, minutes }) {
  const questions = generateDailyTest({ subject, count });
  if (questions.length === 0) {
    showToast("Couldn't generate questions — please try again.", "error");
    return;
  }
  const session = {
    mode: "daily",
    subject,
    timerMode,
    minutes,
    questions,
    startedAt: Date.now(),
  };
  sessionStorage.setItem("hy-active-test", JSON.stringify(session));
  window.location.href = "test.html";
}
