# 🎯 SparkDuo Milestones & Execution Tracker

> **Tracking Policy:** Every step is tracked here to keep token usage low, avoid unnecessary rewrites, and allow modular verification after each step.

---

## 📊 Milestone Summary Table

| Milestone | Title | Focus Area | Status | Deliverables |
| :---: | :--- | :--- | :---: | :--- |
| **M1** | Match Engine Foundation | Basic compatibility scoring algorithm & 2-choice output cap | ✅ Complete | Interactive calculation logic, Candidate data schema |
| **M2** | Hybrid Swipe & UI Shell | Full swipe deck, photo cards, taste calibration meter | ✅ Complete | Swipe actions (Like/Pass/Super), Taste calibration bar |
| **M3** | Velocity & Transparency | Trait math drawer, 48h decay timer, AI chat icebreakers | ✅ Complete | Countdown loops, contextual chat, trait breakdown sheet |
| **M4** | Codebase Modularization & Setup | Clean HTML/CSS/JS separation, PWA manifest, Date Planner | ✅ Complete | `index.html`, `styles.css`, `candidates.js`, `engine.js`, `app.js` |
| **M5** | Public Landing Page | High-converting marketing hero, interactive teaser, value prop | ✅ Complete | `landing.html` (Hero, How It Works, N=2 Science, Simulator) |
| **M6** | Legal & Trust Center | Privacy Policy, Terms of Service, Dating Safety Guidelines | ✅ Complete | `privacy.html`, `terms.html`, `safety.html` |
| **M7** | Auth & Multi-Step Onboarding | Sign-up wizard, photo verification, Tier 1 Baseline | ✅ Complete | `onboarding.html` (4-step wizard + hydration into app) |
| **M8** | Storage & App Packaging | LocalStorage persistence, Capacitor mobile build config | 🟡 Up Next | Data persistence, Android/iOS native packaging |


---

## 🛠️ Current Work Package: Milestone 4 (Modularization)

### Step 4.1: Separate Static Assets & Styles
- Create `css/styles.css`: Extract and organize all typography, color tokens, animations (`pulseGlow`, `slideDown`, `slideUp`), custom scrollbars, and card shadow classes.
- Ensure 100% responsive design (looks gorgeous both inside the mobile preview frame on desktop and full-bleed on actual smartphones).

### Step 4.2: Extract Data & Algorithmic Engines
- Create `js/candidates.js`: Candidate database with personality anchors, conflict styles, weekend rhythms, revealed preference tags, bios, and simulated photo assets.
- Create `js/engine.js`: Pure functions for:
  - `computeCompatibility(userPrefs, candidate)`
  - `calculateCalibrationScore(swipeHistory, dailyPulse, biweeklyPulse)`
  - `resolveDateActivityRanking(userRankings, matchRankings)`

### Step 4.3: App Controller & View Renderer
- Create `js/app.js`: Clean state machine managing active tabs, swipe deck stack, ticking timers, chat messages, and modal controls.
- Create clean, human-readable `index.html` referencing these modules.

---

### ✅ Milestone 5: Public Marketing Landing Page
- **Artifact:** [`landing.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/landing.html)
- **Features Delivered:**
  - Modern hero with headline *"Less Cataloging. More Chemistry."*
  - Floating 3D mock mobile preview with live 48h timer and 94% match tag.
  - Interactive Taste Calibration Simulator widget.
  - Side-by-side comparison matrix: Mainstream Apps vs. SparkDuo.
  - Behavioral economics breakdown of Barry Schwartz's *The Paradox of Choice* ($N=2$).
  - Embedded Auth modal linking to onboarding.

---

### ✅ Milestone 6: Legal & Trust Center
- **Artifacts:**
  - [`privacy.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/privacy.html): Guaranteed no-ad-selling pledge, location privacy, 48h decay minimization.
  - [`terms.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/terms.html): 18+ requirement, zero-tolerance conduct, 48h pairing rules.
  - [`safety.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/safety.html): In-person meetup safety, scam defense, in-app Safety Shield, and 24/7 crisis helplines.

---

### ✅ Milestone 7: Auth & Multi-Step Onboarding Wizard
- **Artifact:** [`onboarding.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/onboarding.html)
- **Features Delivered:**
  - 4-step wizard with real-time progress bar.
  - Step 1: Phone auth & 18+ verification check.
  - Step 2: Name, age, profession, neighborhood, and bio.
  - Step 3: Photo upload slots with simulated verification checkmark.
  - Step 4: Tier 1 Baseline survey (Weekend, Conflict, Core Anchor).
  - Step 5: Profile calibrated celebration.
  - Profile hydration into `localStorage` (`sparkduo_user_profile`) and automatic redirect to `index.html`.

---

### ✅ In-App Profile & Settings Center (Integrated)
- **Artifact:** [`index.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/index.html) (`#viewProfile`)
- **Features Delivered:**
  - Real-time profile card displaying user's name, age, profession, location, bio, and verified badge.
  - Matching mode switches (Duo-Only mode, Blind-date mode).
  - Profiling quick actions (Tier 1 baseline retake, Tier 4 pulse check).
  - Direct links to [`privacy.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/privacy.html), [`terms.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/terms.html), [`safety.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/safety.html), and [`landing.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/landing.html).

