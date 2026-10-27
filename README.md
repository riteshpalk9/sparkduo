# ⚡ SparkDuo — Intentional 2-Choice & Hybrid Dating Platform

> **"Less cataloging, more chemistry."**  
> SparkDuo combines the familiar excitement of classic swipe-based dating apps with a scientifically grounded, psychological matchmaking engine that limits active daily matches to **exactly two curated profiles ($N=2$)** to eliminate decision fatigue, ghosting, and swipe burnout.

---

## 📌 Executive Summary

Modern dating apps suffer from the **Paradox of Choice**: endless candidate streams lead to cognitive overload, superficial visual-only judgment, match hoarding, and sub-10% conversation rates.

**SparkDuo solves this via a hybrid model:**
1. **Classic Swipe Deck:** Daters can browse profiles immediately (eliminating cold-start friction).
2. **Revealed Preference Learning:** Every swipe trains an implicit aesthetic, lifestyle, and vibe preference model.
3. **Smart Duo ($N=2$) Matchmaker:** Curation engine locks in your top 2 compatible matches with transparent trait mathematics.
4. **Conversation Velocity Engines:** 48-hour decaying match timer (+24h extension), mutual active accountability, and contextual AI icebreakers.

---

## 📂 Project Structure

```
sparkduo/
├── landing.html                               # High-converting marketing landing page & simulator
├── onboarding.html                            # 4-step profile wizard & Tier 1 baseline questionnaire
├── index.html                                 # Main interactive SparkDuo dating web app
├── privacy.html                               # Legal: Privacy policy & data protection pledge
├── terms.html                                 # Legal: Terms of service & community conduct
├── safety.html                                # Trust: In-person dating safety & crisis helplines
├── manifest.json                              # PWA mobile app install configuration
├── css/
│   └── styles.css                             # Design tokens, glassmorphism, animations
├── js/
│   ├── candidates.js                          # Profiles, traits, icebreakers, date activities
│   ├── engine.js                              # 5-dimension matching & Borda count date resolver
│   └── app.js                                 # State controller, timers, gestures, chat
├── README.md                                  # Project overview, setup, & tracking (this file)
├── IDEATION.md                                # Deep-dive product thesis, psychology, & feature specs
└── MILESTONES.md                              # Granular milestone breakdown & execution log
```

---

## 🚀 Quickstart & Current Demo

The current working prototype is entirely client-side and requires no build steps:
1. **Public Marketing Page:** Open [`landing.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/landing.html) to see the high-converting landing page, $N=2$ behavioral science pitch, and interactive Taste Simulator.
2. **Onboarding Flow:** Open [`onboarding.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/onboarding.html) to try the 90-second profile setup wizard, photo verification, and Tier 1 baseline questions.
3. **Main Application:** Open [`index.html`](file:///c:/Users/Ritesh/Downloads/sparkduo/index.html) to test the active dating app (Swipe deck, 48h Smart Duo, Trait Math Drawer, Chat messenger, and In-Person Date Planner).

---

## 🎯 High-Level Milestones Roadmap

| Milestone | Focus | Status |
| :--- | :--- | :--- |
| **M1: Core Engine Prototype** | Interactive 2-choice scoring, Tier 1 questionnaire | ✅ Completed |
| **M2: Hybrid Swipe & UI Shell** | Bumble/Tinder photo deck, taste calibration meter | ✅ Completed |
| **M3: Velocity & Transparency** | 48-hr decay timer, trait math drawer, AI icebreaker chat | ✅ Completed |
| **M4: Architecture Modularization** | Clean HTML/CSS/JS separation, PWA setup, Date Planner | ✅ Completed |
| **M5: Public Landing Page** | Marketing hero, N=2 science, interactive simulator, signup modal | ✅ Completed |
| **M6: Legal & Trust Center** | Privacy policy, terms of service, dating safety guidelines | ✅ Completed |
| **M7: Multi-Step Onboarding** | Interactive profile creator (photos, bio, age gate, Tier 1 survey) | ✅ Completed |
| **M8: App Packaging & Storage** | LocalStorage persistence & Capacitor native iOS/Android packaging | 🟡 Up Next |

---

## 💡 Credit-Preserving Development Guidelines

To ensure maximum efficiency and minimal token consumption:
1. **Incremental Updates:** Every milestone is broken into atomic, testable micro-steps.
2. **Audit Before Write:** Review existing code before generating new code; never rewrite identical blocks.
3. **Single Source of Truth:** All specs and design decisions are logged in [`IDEATION.md`](file:///c:/Users/Ritesh/Downloads/sparkduo/IDEATION.md) and [`MILESTONES.md`](file:///c:/Users/Ritesh/Downloads/sparkduo/MILESTONES.md) so context is never lost across sessions.
