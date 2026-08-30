// ===== Firebase configuration =====
// Replace with your own project's config (Firebase Console → Project Settings →
// General → Your apps → SDK setup). See README.md for full setup steps.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, enableIndexedDbPersistence } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD2QzfjN8OW-YHWynV_ML3u0_hsl1zJhE4",
  authDomain: "hypatia-sat-b2584.firebaseapp.com",
  projectId: "hypatia-sat-b2584",
  storageBucket: "hypatia-sat-b2584.firebasestorage.app",
  messagingSenderId: "734493930926",
  appId: "1:734493930926:web:8fb504b7953530812ec43f"
};

// Initialize Firebase
 
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence).catch(() => {});
enableIndexedDbPersistence(db).catch(() => {});
