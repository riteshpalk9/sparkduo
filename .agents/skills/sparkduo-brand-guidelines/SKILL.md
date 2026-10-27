---
name: sparkduo-brand-guidelines
description: >-
  Applies SparkDuo's official brand styling, design tokens, color palette, and
  typography to any UI component, landing page, code, or document across the
  entire project. Use when designing, styling, or creating components for SparkDuo.
license: Proprietary - SparkDuo
---

# SparkDuo Brand Styling: Artisanal Match & Sunlit Clay

## Overview

To access SparkDuo's official brand identity, design tokens, and style guidelines, use this skill. SparkDuo's visual language is built around **"Artisanal Match & Sunlit Clay"**—an editorial, warm, grounded aesthetic designed to evoke thoughtful human connection, quiet confidence, and tactile authenticity, avoiding the frantic, gamified neon tropes of legacy dating apps.

**Keywords**: sparkduo, brand styling, design system, brand colors, typography, design tokens, UI components, intentional dating, 2-choice matchmaking

---

## Brand Guidelines

### Colors

SparkDuo's palette is grounded in unbleached natural textures, sunlit warmth, and botanical harmony:

**Base & Surface Colors:**
- **Light Ground (Primary Canvas):** `#F7F4EE` — Warm unbleached linen / oat; default canvas for daytime and editorial layouts
- **Dark Ground (Contrast Canvas):** `#1A1B20` — Soft espresso charcoal; used for dark mode, contrast cards, and night chatting
- **Card Surface (Light):** `#FFFFFF` — Pure crisp white for elevated interactive cards
- **Card Surface (Dark):** `#24262D` — Deep slate-charcoal for dark-mode cards with warm undertones
- **Subtle Surface:** `#EFECE5` — Muted section backgrounds and secondary panels
- **Hairline Border:** `#E5DFD5` — Tactile warm clay divider line for low visual noise

**Text & Content Colors:**
- **Text Primary (on Light):** `#1A1B20` — High-contrast deep espresso
- **Text Secondary (on Light):** `#63646B` — Muted warm stone for metadata, bios, and timestamps
- **Text Primary (on Dark):** `#F7F4EE` — Soft warm white
- **Text Secondary (on Dark):** `#A3A4AD` — Secondary metadata on dark surfaces

**Brand Accent Colors:**
- **Primary Spark (The Connection Anchor):** `#D45D43` — Terracotta Clay; primary CTAs, active selection rings, and connection moments
- **Secondary Glow (Sunlit Ochre):** `#E2A03F` — Sunlit Honey Ochre; 48-hour decay timers, active countdowns, and highlights
- **Chemistry Accent (Eucalyptus Sage):** `#507255` — Botanical Sage; verified trait math percentages, shared compatibility tags, and mutual answers
- **Soft Ember Tint:** `#FBECE8` — Delicate blush terracotta for chip backgrounds and highlighted badges

---

### Typography

SparkDuo pairs a literary, character-rich editorial serif with a legible humanist sans-serif:

- **Display & Headings:** `Fraunces` (with fallback to `Lora`, `Georgia`, or `serif`)
  - Warm, soft optical curves with intentional human craft
  - Weights: `600` (SemiBold) or `700` (Bold)
  - Letter-spacing: `-0.015em` (slightly tightened for refined elegance)
- **Body & UI Elements:** `Plus Jakarta Sans` (with fallback to `Inter`, `Arial`, or `sans-serif`)
  - Clear, geometric yet warm humanist structure
  - Weights: `400` (Regular), `500` (Medium), `600` (SemiBold)
  - Line-height: `1.55` to `1.65` for effortless reading of personal bios and chat conversations
- **Trait Math & Micro Data:** `Plus Jakarta Sans` (`font-medium text-xs tracking-wider uppercase`)

---

## Features

### Smart Font Application
- Applies **Fraunces** to all display headlines, section headers (H1–H3), and celebratory match prompts (`24px` and larger).
- Applies **Plus Jakarta Sans** to body copy, form fields, conversational bubbles, button labels, and trait breakdowns.
- Preserves responsive legibility across mobile viewports down to `360px`.

### Component Geometry & Shadows
- **Card Radii:** `rounded-2xl` (`16px`) for inner items, `rounded-3xl` (`24px`) for main Duo comparison cards.
- **Action Buttons:** `rounded-full` (pill shape) for primary and secondary CTAs.
- **Tactile Shadows:** Soft, warm, low-contrast shadows instead of harsh dark drop-shadows:
  - Default Card: `box-shadow: 0 8px 24px -4px rgba(26, 27, 32, 0.06), 0 2px 6px -1px rgba(26, 27, 32, 0.04);`
  - Active Spark Card: `box-shadow: 0 14px 34px -6px rgba(212, 93, 67, 0.18);`
  - Warm Glow: `box-shadow: 0 0 25px -4px rgba(226, 160, 63, 0.25);`

### The 2-Choice ($N = 2$) Duo Visual Metaphor
- Both candidate cards receive **equal visual weight and spatial elevation**.
- Clear, unhurried comparison: side-by-side on desktop, swipeable snap-carousel or split-view on mobile.
- Selection states use the Terracotta Clay border (`border-2 border-[#D45D43]`) and subtle elevation lift (`translate-y-[-4px]`).

### Trait Math & Compatibility Visualization
- Transparent scores are rendered as serene pill badges using **Eucalyptus Sage** (`bg-[#507255]/10 text-[#507255] border-[#507255]/20`).
- No generic percentage bars; use shared value tag chips: e.g., `🌿 Both: Slow Sunday Mornings`, `☕ Both: Artisanal Pour-Over`.

### 48-Hour Live Decay Timer
- Rendered in **Sunlit Ochre** (`#E2A03F`) with an animated radial micro-ring or a clean numeric badge.
- Indicates unhurried mutual scarcity without triggering panic or aggressive notifications.

---

## Technical Details

### Google Fonts Preconnect Tag
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### Tailwind CSS Configuration Tokens
```javascript
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Fraunces"', 'Lora', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        spark: {
          canvas: '#F7F4EE',        // Light Ground
          dark: '#1A1B20',          // Espresso Charcoal
          surface: '#FFFFFF',       // Card White
          surfaceDark: '#24262D',   // Dark Card
          subtle: '#EFECE5',        // Muted Sand
          border: '#E5DFD5',        // Warm Hairline Border
          clay: '#D45D43',          // Primary Terracotta Spark
          ochre: '#E2A03F',         // Sunlit Honey Ochre (Timer)
          sage: '#507255',          // Botanical Eucalyptus Sage (Math)
          tint: '#FBECE8',          // Soft Terracotta Blush
        }
      },
      boxShadow: {
        'spark-card': '0 8px 24px -4px rgba(26, 27, 32, 0.06), 0 2px 6px -1px rgba(26, 27, 32, 0.04)',
        'spark-glow': '0 14px 34px -6px rgba(212, 93, 67, 0.18)',
        'timer-glow': '0 0 20px -3px rgba(226, 160, 63, 0.3)',
      }
    }
  }
}
```

### CSS Variables (Vanilla CSS Support)
```css
:root {
  --spark-canvas: #F7F4EE;
  --spark-dark: #1A1B20;
  --spark-surface: #FFFFFF;
  --spark-surface-dark: #24262D;
  --spark-border: #E5DFD5;
  --spark-clay: #D45D43;
  --spark-ochre: #E2A03F;
  --spark-sage: #507255;
  --spark-tint: #FBECE8;
  
  --font-display: 'Fraunces', Lora, Georgia, serif;
  --font-ui: 'Plus Jakarta Sans', Inter, system-ui, sans-serif;
}
```

---

## Brand Voice & Microcopy Rules

1. **Warm & Unhurried:** "Take your time to choose," not "Hurry! Swipe now!"
2. **Transparent & Mindful:** "Here is why we introduced you two," not "Secret matching algorithm."
3. **Action-Oriented Real Dates:** "Propose a coffee & bookstore walk," not "Send a generic GIF."
4. **Anti-Ghosting Grace:** "Your 48-hour introduction expires tonight. Extend once or make your move."
