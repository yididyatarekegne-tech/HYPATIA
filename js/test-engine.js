// ===== HYPATIA — Test Engine =====
import { MATH_BANK, MATH_UNITS, generateMathQuestions } from "../data/questions-math.js";
import { ENGLISH_BANK, ENGLISH_UNITS, generateEnglishQuestions } from "../data/questions-verbal.js";
import { shuffle } from "./utils.js";
import { listMistakes } from "./data-helpers.js";

const RECENT_KEY = "hy-recent-question-ids";
const RECENT_MAX = 300;

function getRecentIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function markRecent(ids) {
  const recent = getRecentIds();
  ids.forEach((id) => recent.add(id));
  const arr = [...recent].slice(-RECENT_MAX);
  localStorage.setItem(RECENT_KEY, JSON.stringify(arr));
}

/**
 * Generate a daily test.
 * subject: 'math' | 'english' | 'mixed'
 * count: total questions (min 40, max 120, even numbers per the app's settings)
 */
export function generateDailyTest({ subject = "mixed", count = 40 } = {}) {
  const recent = getRecentIds();
  const mathCount = subject === "math" ? count : subject === "english" ? 0 : Math.round(count / 2);
  const englishCount = count - mathCount;

  const questions = [
    ...pickFromBankThenGenerate(MATH_BANK, generateMathQuestions, mathCount, recent),
    ...pickFromBankThenGenerate(ENGLISH_BANK, generateEnglishQuestions, englishCount, recent),
  ];

  const final = shuffle(questions);
  markRecent(final.map((q) => q.id));
  return final;
}

function pickFromBankThenGenerate(bank, generatorFn, count, recentIds) {
  if (count <= 0) return [];
  const fresh = shuffle(bank.filter((q) => !recentIds.has(q.id)));
  const stale = shuffle(bank.filter((q) => recentIds.has(q.id)));
  const fromBank = [...fresh, ...stale].slice(0, count);
  const remaining = count - fromBank.length;
  const generated = remaining > 0 ? generatorFn(remaining) : [];
  return [...fromBank, ...generated];
}

/**
 * Generate a Focus Area / All Mistakes test: reuses missed questions and
 * generates similar ones, weighted toward repeatedly-missed concepts.
 */
export async function generateFocusTest({ count = 40 } = {}) {
  const mistakes = await listMistakes();
  if (mistakes.length === 0) return generateDailyTest({ subject: "mixed", count });

  // Weight by timesWrong (repeatedly missed concepts prioritized), descending.
  const weighted = shuffle(mistakes).sort((a, b) => (b.timesWrong || 0) - (a.timesWrong || 0));

  const questions = [];
  const recent = getRecentIds();
  let i = 0;
  while (questions.length < count && weighted.length > 0) {
    const m = weighted[i % weighted.length];
    const isMath = m.subject === "math";
    const bank = isMath ? MATH_BANK : ENGLISH_BANK;
    const generatorFn = isMath ? generateMathQuestions : generateEnglishQuestions;

    // Prefer an exact bank question on this topic not seen recently, else generate one.
    const topicMatches = shuffle(bank.filter((q) => q.topic === m.topic && q.unit === m.unit));
    const notRecent = topicMatches.find((q) => !recent.has(q.id));
    const picked = notRecent || topicMatches[0] || generatorFn(1, m.unit)[0];
    if (picked) questions.push(picked);

    i++;
    if (i > count * 3) break; // safety valve
  }

  // Backfill with a general mix if mistakes couldn't fill the whole test.
  if (questions.length < count) {
    const backfill = generateDailyTest({ subject: "mixed", count: count - questions.length });
    questions.push(...backfill);
  }

  const final = shuffle(questions).slice(0, count);
  markRecent(final.map((q) => q.id));
  return final;
}

export function unitTitle(subject, unitId) {
  const units = subject === "math" ? MATH_UNITS : ENGLISH_UNITS;
  return units.find((u) => u.id === unitId)?.title || unitId;
}

export { MATH_UNITS, ENGLISH_UNITS };
