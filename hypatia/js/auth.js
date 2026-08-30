// ===== Authentication =====
// Hypatia is a single-user private system: one account, created once, then
// signed in to on every later visit. Email/password auth via Firebase.
import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PUBLIC_PAGES = ["index.html", "auth.html", "404.html", ""];

export function currentPageName() {
  return window.location.pathname.split("/").pop() || "index.html";
}

async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      email: user.email,
      timerMode: "timed",
      timerMinutesPerTest: 45,
      defaultQuestionCount: 40,
      streak: 0,
      lastActiveDate: null,
      createdAt: serverTimestamp(),
    });
  }
}

export async function registerWithEmail({ email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function loginWithEmail({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function logout() {
  await signOut(auth);
  window.location.href = "auth.html";
}

export function guardPage(onAuthed) {
  const page = currentPageName();
  onAuthStateChanged(auth, (user) => {
    if (!user && !PUBLIC_PAGES.includes(page)) {
      window.location.href = "auth.html";
      return;
    }
    if (user && page === "auth.html") {
      window.location.href = "dashboard.html";
      return;
    }
    if (user && onAuthed) onAuthed(user);
  });
}
