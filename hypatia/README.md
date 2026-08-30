# HYPATIA — Ethiopian SAT Practice Platform

A refined, personal, single-user SAT training system: one-click daily tests, timed/untimed/custom
timers, per-concept mistake tracking, an adaptive Focus Area, and clean progress visuals — built
with HTML5, CSS3, vanilla ES modules, and Firebase (Authentication + Firestore).

---

## 1. What's implemented

- **Private single-user login** — email/password via Firebase Auth. No public sign-up flow beyond
  creating the one account; `auth.html` combines Sign In / Create Account in one page.
- **One-click 40-question daily test**, plus a fully customizable setup: Mixed / Math / English,
  question count from **40 to 120 in steps of 2**, and **Timed / Untimed / Custom** timer modes.
- **Reliable answer checking** — every question (bank or generated) carries a programmatically
  verified `correct` value; multiple-choice grading is exact-match, no ambiguity.
- **Mistake tracking by concept** — every answer is recorded against `subject -> unit -> topic`, so
  repeated misses on the same concept accumulate a `timesWrong` count.
- **Focus Area / All Mistakes test** — reuses your actual missed questions and generates similar
  ones for the same concepts, weighted toward whatever you've missed most often.
- **Progress dashboard** — today's accuracy, average score, questions completed, weak-topic count,
  a 14-day accuracy bar chart, and a Math-vs-English comparison, all in plain CSS/JS (no chart
  library dependency).
- **Streaks** — increments once per calendar day with any completed test; resets if a day is missed.
- **Visible Save Progress / Reset Progress controls** — Reset requires a confirmation dialog that
  explicitly warns it will erase all stored progress, and cannot be triggered accidentally.
- **Tomorrow Preview** — shown immediately after every test: which subject (Math or English) could
  use more attention next, and your current top focus concepts. It's framed as guidance, never a
  fixed schedule.
- **Vocabulary correction with definitions** — when a synonym/antonym question is missed, the
  results page shows the word's real definition (sourced from the guidebook), not just the correct
  letter.
- **Dark futuristic glassmorphism design** — cyan glow accents, a large subtle "SAT" watermark, a
  custom SVG logo inspired by Hypatia of Alexandria (astrolabe rings + a central star/data-point,
  see `assets/logo.svg`), and restrained motion throughout.
- **Runs entirely on Firebase's free Spark plan** — the only Firebase products used are
  **Authentication** (email/password) and **Firestore**. There is no Firebase Storage, no Cloud
  Functions, and no other billable product anywhere in the code, so no credit card or billing
  account is required. See §2–5 below for the exact free-tier setup.

### Where the questions come from

- **Math (84 bank questions)** and **English (184 bank questions, including 155 from a second
  source)** are transcribed and adapted directly from the two guidebooks you provided:
  - *Extreme Aptitude* (Takele Legesse & Arebu Abdella, Extreme Series) — all 8 math units
    (Number System, Fractions, Percent/Ratio/Proportion, Average, Word Problems,
    Counting & Probability, Algebraic Expressions, Geometric Aptitude) and all 5 verbal units
    (Antonyms, Synonyms, Analogies, Sentence Completion, Language Usage).
  - *1001 Vocabulary & Spelling Questions* — the full Synonyms and Antonyms chapters (155
    questions), each carrying the book's own answer explanation, shown automatically on a miss.
- **Generators** (`data/questions-math.js`, `data/questions-verbal.js`) produce additional
  "similar" questions on demand: math generators use the exact same formulas as the guidebook
  (divisibility, LCM/GCF, percent change, averages, combinations, dice probability, rectangle/
  triangle geometry) with answers computed at generation time, so they're always correct; the
  English generator recombines real bank words/definitions into fresh MCQs rather than inventing
  vocabulary. This is what lets a 120-question test stay non-repetitive without needing thousands
  of hand-transcribed questions.
- A validation pass during development confirmed every bank question's `correct` value is actually
  present in its own `options` list — no orphaned answers.

### Honest scope note

The source PDF for *Extreme Aptitude* is a 446-page phone-scanned book with no usable text layer
(OCR badly garbles math notation — exponents, fractions, Greek letters). Rather than risk a
"reliable answer checking" violation from bad OCR, every bank question was transcribed by direct
reading rather than automated extraction. That means the bank is a strong, representative sample
across every unit rather than all ~1,000+ questions in the physical book. If you want more
guidebook-exact questions later, the cleanest path is exporting more page ranges as text/images and
adding them to `data/questions-math.js` / `data/questions-verbal.js` in the same `mcq({...})` shape.

---

## 2. Create a Firebase project (free Spark plan)

1. Go to <https://console.firebase.google.com> -> **Add project** -> name it (e.g. `hypatia-sat`) -> create.
2. New projects start on the **Spark plan** (free) by default — you do not need to upgrade to
   **Blaze** or attach a billing account/credit card for anything in this app. If the console ever
   prompts you to "upgrade," it's for a feature this app doesn't use (like Cloud Functions or
   Storage) — you can safely skip it.

## 3. Enable Authentication (free)

1. **Build -> Authentication -> Get started**.
2. Under **Sign-in method**, enable **Email/Password**. That's the only provider this app needs.
3. You do not need to pre-create a user here — the app's "Create Account" tab does that once, the
   first time you use it. Authentication has no usage limit on Spark for email/password sign-in.

## 4. Enable Firestore (free) — this is your only storage

HYPATIA stores everything (your account settings, every test, every mistake record, and your daily
log) in **Cloud Firestore**. There is no separate "storage" product to set up — Firestore *is* the
storage, and it's free on the Spark plan within its daily quota (which is far more than a
single-user app like this will ever use: 50K reads / 20K writes / 1GiB stored per day).

1. **Build -> Firestore Database -> Create database**.
2. When asked to choose a starting mode, pick **Start in test mode** (not "production mode" — test
   mode just means Firestore won't reject requests while you're setting things up). Pick any nearby
   region and click **Enable**.
3. Immediately lock it down: go to the **Rules** tab, delete the default test-mode rules, paste in
   the entire contents of `firestore.rules` from this project, and click **Publish**.
   - Test mode's default rules expire after 30 days and allow *anyone* to read/write your data
     until you do this — so don't skip step 3, and don't leave the project on the default rules.
   - The rules in `firestore.rules` restrict every document to `request.auth.uid` matching the
     path, i.e. only you, signed in, can ever read or write your own data. This is equally secure
     to (in fact identical in effect to) hand-writing "production" rules — "test mode" here only
     describes the *starting point* in the console wizard, not the security level you end up with.

## 5. Where to place your Firebase configuration

1. **Project settings** (gear icon) -> **General** -> **Your apps** -> click the Web icon (`</>`) to
   register a web app -> copy the `firebaseConfig` object.
2. Open `js/firebase-config.js` and replace the placeholder values:
   ```js
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT.appspot.com",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_APP_ID",
   };
   ```
   These are public client identifiers, safe to ship in frontend code — never put an Admin SDK
   service-account key anywhere in this project. Firebase auto-fills a `storageBucket` value here
   even though this app never calls Firebase Storage — you can leave it as-is (harmless and
   unused) or delete that line entirely; either way nothing in the app references it.

## 6. Create your one account

1. Deploy or run the site locally (see below), open `auth.html`, switch to **Create Account**, and
   register your single email/password. From then on, use **Sign In**.

## 7. Run locally / deploy

- **Local dev**: this project uses ES modules, so don't open the files via `file://`. Run a simple
  server from the project root, e.g. `npx serve .` or `python3 -m http.server`, then visit the
  printed `http://localhost:PORT`.
- **Deploy**: any static host works — Firebase Hosting (`npm install -g firebase-tools`,
  `firebase init hosting`, `firebase deploy --only hosting`), Netlify, Vercel, or GitHub Pages.
  Upload the whole `hypatia/` folder as-is.

---

## 8. Project structure

```
hypatia/
|-- index.html, auth.html, dashboard.html, test-setup.html, test.html,
|   results.html, review.html, history.html, settings.html, 404.html
|-- css/        variables.css, style.css, dashboard.css, test.css, responsive.css
|-- js/         firebase-config.js, auth.js, navbar.js, data-helpers.js, utils.js,
|               test-engine.js, and one controller per page
|-- data/       questions-math.js, questions-verbal.js  (bank + generators)
|-- assets/     logo.svg
|-- firestore.rules
`-- README.md
```

## 9. Firestore data model

```
users/{uid}                     - profile: email, timerMode, defaultQuestionCount, streak, lastActiveDate
users/{uid}/tests/{id}          - one doc per completed test: subject, mode, timerMode, score, answers[]
users/{uid}/mistakes/{topicKey} - one doc per concept (subject__unit__topic): timesWrong, timesCorrect
users/{uid}/dailyLog/{date}     - per-day totals used for the accuracy chart and Math/English compare
```

`firestore.rules` restricts every path under `users/{uid}` to that authenticated user only — this
is a single-user system, so there's no shared or public data at all.

## 10. Adding more questions later

Open `data/questions-math.js` or `data/questions-verbal.js` and add an entry to `MATH_BANK` /
`ENGLISH_BANK` using the same `mcq({ id, unit, topic, difficulty, prompt, options, correct,
solution })` shape (English entries also accept `word` + `definition` for the miss-a-vocab-question
correction). Keep `id` unique. No other code changes are needed — the test engine and Focus Area
both read directly from these arrays.
