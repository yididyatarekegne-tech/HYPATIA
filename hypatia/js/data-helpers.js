// ===== Firestore data helpers =====
// Kept intentionally small (per "keep it simple"): a few collections under
// users/{uid} — tests, mistakes, dailyLog, plus the user doc itself for
// settings/streak. No admin layer, no multi-user complexity.
import { db, auth } from "./firebase-config.js";
import {
  collection, doc, addDoc, deleteDoc, getDocs, getDoc, setDoc,
  query, orderBy, limit as fsLimit, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function uidOrThrow() {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  return user.uid;
}

function col(name) {
  return collection(db, "users", uidOrThrow(), name);
}

export async function getUserProfile() {
  const snap = await getDoc(doc(db, "users", uidOrThrow()));
  return snap.exists() ? snap.data() : {};
}

export async function updateUserProfile(data) {
  await setDoc(doc(db, "users", uidOrThrow()), data, { merge: true });
}

// ----- Tests -----
export async function saveTest(testData) {
  const ref = await addDoc(col("tests"), { ...testData, createdAt: serverTimestamp() });
  return ref.id;
}

export async function listTests({ max = 200 } = {}) {
  const q = query(col("tests"), orderBy("createdAt", "desc"), fsLimit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ----- Mistakes (aggregated per concept/topic) -----
function topicKeyFor(question) {
  return `${question.subject}__${question.unit}__${question.topic}`.toLowerCase().replace(/[^a-z0-9_]+/g, "-");
}

export async function listMistakes() {
  const snap = await getDocs(col("mistakes"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function recordAnswer(question, wasCorrect) {
  const key = topicKeyFor(question);
  const ref = doc(db, "users", uidOrThrow(), "mistakes", key);
  const snap = await getDoc(ref);
  const prior = snap.exists() ? snap.data() : { timesWrong: 0, timesCorrect: 0 };
  await setDoc(
    ref,
    {
      subject: question.subject,
      unit: question.unit,
      topic: question.topic,
      difficulty: question.difficulty,
      timesWrong: prior.timesWrong + (wasCorrect ? 0 : 1),
      timesCorrect: prior.timesCorrect + (wasCorrect ? 1 : 0),
      lastSeenAt: serverTimestamp(),
      lastCorrect: wasCorrect,
    },
    { merge: true }
  );
}

export async function clearMistake(id) {
  await deleteDoc(doc(db, "users", uidOrThrow(), "mistakes", id));
}

// ----- Daily log (for streaks + graphs) -----
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function logDailyResult({ questionsAnswered, correct, subject }) {
  const key = todayKey();
  const ref = doc(db, "users", uidOrThrow(), "dailyLog", key);
  const snap = await getDoc(ref);
  const prior = snap.exists()
    ? snap.data()
    : { questionsAnswered: 0, correct: 0, testsCompleted: 0, mathAnswered: 0, mathCorrect: 0, englishAnswered: 0, englishCorrect: 0 };
  const isMath = subject === "math";
  await setDoc(
    ref,
    {
      date: key,
      questionsAnswered: prior.questionsAnswered + questionsAnswered,
      correct: prior.correct + correct,
      testsCompleted: prior.testsCompleted + 1,
      mathAnswered: prior.mathAnswered + (isMath ? questionsAnswered : 0),
      mathCorrect: prior.mathCorrect + (isMath ? correct : 0),
      englishAnswered: prior.englishAnswered + (!isMath ? questionsAnswered : 0),
      englishCorrect: prior.englishCorrect + (!isMath ? correct : 0),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return key;
}

export async function listDailyLog({ days = 30 } = {}) {
  const q = query(col("dailyLog"), orderBy("date", "desc"), fsLimit(days));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).reverse();
}

/** Update the user's streak based on today's activity. Call once per completed test. */
export async function bumpStreak() {
  const profile = await getUserProfile();
  const today = todayKey();
  if (profile.lastActiveDate === today) return profile.streak || 0;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const newStreak = profile.lastActiveDate === yesterday ? (profile.streak || 0) + 1 : 1;
  await updateUserProfile({ streak: newStreak, lastActiveDate: today });
  return newStreak;
}

// ----- Reset Progress -----
export async function resetAllProgress() {
  const uidv = uidOrThrow();
  const collections = ["tests", "mistakes", "dailyLog"];
  for (const name of collections) {
    const snap = await getDocs(collection(db, "users", uidv, name));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    if (snap.docs.length > 0) await batch.commit();
  }
  await updateUserProfile({ streak: 0, lastActiveDate: null });
}
