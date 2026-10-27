# SparkDuo Brand: Typography and Colour Theme (FINAL v1)

## FINAL SUMMARY (read this first; the sections below are the history of how we got here)
- **Personality:** friendly and a bit fun, intentional (fewer, better choices), never loud or gamified.
- **Colour hierarchy:** off-white (#FAF9F6) first, lemon (#F7E24B) second, forest (#1F5F4A) and burgundy (#7A1F36) only for the most important moments. Forest = the "them" marker in a Duo and the focus ring. Burgundy = the plan-locked badge only, one per screen.
- **Ink:** warm near-black #1F1A12, muted #6B6252.
- **Type:** Bricolage Grotesque (headlines, names, big numbers) + DM Sans (everything else). 16px minimum body.
- **Shape:** pills, 24px cards, 14px inputs. 4px spacing grid. Flat, thin borders.
- **Motion:** quick and subtle; springs only at key moments; respects reduce-motion.
- **Dark mode:** warm dark (#181510 base), lemon unchanged, all pairs checked (see below).
- **Source of truth for code:** `tokens.css`. Live preview: https://claude.ai/artifact/1VypTwj7HQAmFe7971Bv8n

### Dark mode (FINAL), measured contrast
ink on bg 15.9, ink on surface 14.5, muted on surface 7.3, tag text on tint 9.6, ink on lemon 13.1, lemon chip text 9.4, white on partner 4.8, white on burgundy 6.5, focus ring 8.9, error on surface 7.3, warning text 8.8. All pass 4.5:1. Bonus: lemon buttons have a strong edge on dark (12.6:1), unlike light mode (1.3:1).
Dark values: bg #181510, surface #221E16, border #3A3426, tint #2C2719, ink #F4EFE2, muted #B5AB95, partner #2F7F63, moment #A8324F, focus #7CC4A8, error #FF8A80, warning #FFC470.

### Brand voice note for UI copy (carried from decisions)
Sentence case, plain and warm, no pressure words. Examples: “Your Duo is here”, “It’s a plan”, “This match didn’t continue”.

---


Process: 1 personality, 2 colour, 3 typography, 4 shape/spacing/motion, 5 preview, 6 lock tokens.

## Step 1: Brand personality (REVISED by user)
- **Revised direction: friendly and a bit fun, Bumble-like vibe** (replaces Calm and premium). Colours get more saturated and shapes rounder, but the brand must still feel intentional (fewer, better choices), not loud or gamified.
- Rejected palettes: Amazon-style orange/blue/near-black (buy-button feel, low contrast on orange, loud, not ownable).

### Original answer (superseded)
- Direction chosen by user: **Calm and premium**.
- Meaning: deliberate, quiet, curated, confident. Lots of white space, restrained colour, refined type, few decorative effects.
- Positioning vs other dating apps: they sell speed and excitement, SparkDuo sells fewer, better choices and a real date.
- Audience: students 18-25 on one campus, so premium must not feel stiff or formal.
- Words to use (draft): calm, deliberate, refined, warm-enough.
- Words to avoid (draft): loud, flashy, gamified, cold, corporate.

## Step 2: Colour (in progress)
Options shown: Dusk (dark-first), Harbour (light-first), Twin (two-tone, concept-led). Choice pending.

## Competitor colour research (done at user's request, before choosing our palette)
Sources: brand pages, design press (Creative Review, It's Nice That, Design Week), palette reference sites. Hex values from third-party reference sites, not all official.

### Tinder
- Colour: pink-to-orange gradient (about #fd267d to #ff7854) on the flame. Wordmark/UI neutral.
- Thinking: warm "heat" colours = passion and energy; warm tones stand out on home screens full of blue and green.
- 2017: flame replaced the wordmark, gradient became the identity. 2026 rebrand (Porto Rocha): all-caps wordmark, serif, palette widened with blue and green to show a wider emotional range.
- Feel: hot, fast, impulsive, playful.

### Bumble
- Colour: yellow (about #FFC629) with white and black. Yellow = good times, optimism, friendliness; bee/honey theme.
- In-house rebrand refreshed shades, type and illustration; some critics found the multi-shade palette confusing.
- Feel: sunny, friendly, confident.

### Hinge
- Colour: black and white as primary, deliberately "not absolute" for an organic feel. Black and white dominate the UI; colour used in specific places only. Muted colours.
- Type: Tiempos (serif) for headlines, Modern Era (sans) for body.
- Thinking: "designed to be deleted", anti game-like, more thoughtful and sophisticated.
- Feel: calm, literate, sincere, grown-up.
- Note: exact in-app accent colours not confirmed.

### Takeaways for SparkDuo
1. Tinder and Bumble each own one loud colour signal (warm gradient, yellow). Avoid both: they signal speed and swiping.
2. Hinge is the closest in mood to "calm and premium" (neutral, muted, serif headlines). Risk: looking like Hinge. Our two-colour "two people" idea is what can make us ownable.
3. The category is converging on serif headlines and softer palettes, so serif alone will not differentiate us.
4. Colour roles in these apps: brand colour on logo + main button, neutrals for text and chat, red/green only for like/pass or status. We should define roles the same way.

## Step 2 update: yellow as the lead colour (user decision; earlier orange was a misread)
- User meant yellow like Bumble. Bumble's yellow is about #FFC629 (amber-leaning). It owns yellow in dating, so a near-identical yellow reads as a copy.
- Rules:
  1. Shift the yellow away from Bumble's: cooler, lighter lemon (about #F7E24B), flat, no gradient.
  2. Yellow is never text or a thin line on white (about 1.3:1 contrast). It is a fill, with dark ink text on it (about 13:1). Never white text on yellow.
  3. Pair it with a strong partner colour for "the other person" and tint the page background toward that partner, not cream or black. Bumble = yellow + black; we should feel yellow + partner colour.
  4. Avoid blue + yellow (reads as IKEA) and pink + yellow (Tinder/Bumble territory).
- Options shown: Lemon and grape (recommended), Lemon and teal, Lemon and plum. Choice pending.
- User likes our lemon (#F7E24B) and asked for more partner colours. Round 2 options shown: Lemon and forest, Lemon and lilac, Lemon and aqua, Lemon and burgundy. Earlier options still available: Lemon and grape (recommended), teal, plum.
- User likes both Lemon and forest and Lemon and burgundy. Proposed merge (pending confirmation): **lemon = lead (brand, actions, "you")**, **forest = partner colour ("them", structure, secondary)**, **burgundy = rare accent (connection moments such as plan locked)**. Proportions: about 60% tinted white, 25% ink and forest, 10% lemon, 5% burgundy.
- Cautions: forest + burgundy used equally or side by side reads as Christmas; they are similar in darkness so cannot be the two "people" colours; the trio also reads collegiate/heritage, so keep shapes round and lemon dominant to stay fun.

## Step 2 FINAL: Colour system (LOCKED by user): lemon lead, forest partner, burgundy rare accent

### Tokens (light mode)
| Token | Hex | Role |
|---|---|---|
| ink | #10261E | Primary text, text on lemon |
| ink-muted | #587064 | Secondary text, captions |
| bg | #F4F9F5 | Page background (green-tinted white, not cream) |
| surface | #FFFFFF | Cards, sheets, inputs |
| border | #D7E6DB | Dividers, card borders |
| lemon | #F7E24B | Brand, main buttons, "you" colour. **Fill only** |
| lemon-tint | #FFF6B8 | Chips, highlights (text on it: #5C4A00) |
| forest | #1F5F4A | Partner ("them") colour, secondary buttons, links, structure |
| forest-tint | #E3F0E8 | Selected states, subtle fills |
| burgundy | #7A1F36 | Rare accent: connection moments (plan locked, match). About 5% of any screen |
| burgundy-tint | #F6E3E8 | Soft accent background |
| error | #C62828 | Errors only. Never use burgundy for errors |
| error-tint | #FDECEA | Error backgrounds |
| warning text / tint | #8A4B00 / #FFF1D6 | Warnings |
| success | forest | Reuse forest for success states |

### Measured contrast (WCAG, need 4.5:1 for normal text)
ink on bg 15.0, ink on surface 15.9, ink-muted on bg 5.0, ink on lemon 12.1, white on forest 7.5, forest on bg 7.1, white on burgundy 10.1, chip text on lemon-tint 7.9, error on surface 5.6. All pass. Lemon on white is 1.3 (fill only, by design).

### Rules
1. Lemon is never text or a thin line on light backgrounds. Text on lemon is always ink. Never white on lemon.
2. Proportions: about 60% bg/surface, 25% ink and forest, 10% lemon, 5% burgundy.
3. In a Duo, "you" = lemon, "them" = forest. Burgundy is never one of the two people.
4. Do not put large forest and burgundy areas side by side (reads as Christmas).
5. Forest and burgundy are almost the same darkness (1.35:1) and are a red-green pair, so colour-blind users may confuse them. **Never rely on colour alone**: always add an icon or label for status, like/pass, and success.
6. Error red (#C62828) must stay clearly different from burgundy: errors always carry an icon and text.
7. Dark mode palette: to do in Step 6.

## Step 3 FINAL: Typography (LOCKED by user): Bricolage Grotesque + DM Sans
Both are open-source Google Fonts (free for commercial use).

### Roles
- **Bricolage Grotesque** (weights 600, 800): headlines, person names, big numbers, the "It's a plan" moment. Never body text, never below 18px.
- **DM Sans** (weights 400, 500): everything else (body, buttons, chips, labels, chat messages).
- Only these 4 weights are loaded (keeps the app fast).
- Fallback stack for both: system-ui, sans-serif. Use font-display: swap.

### Type scale (mobile first, size/line-height)
| Style | Font, weight | Size/line | Used for |
|---|---|---|---|
| Display | Bricolage 800 | 40/44 | Onboarding hero, "It's a plan" |
| H1 | Bricolage 800 | 28/32 | Screen titles |
| H2 | Bricolage 800 | 22/28 | Section titles, "Your Duo is here" |
| Name | Bricolage 600 | 20/26 | Person names on cards |
| Body large | DM Sans 400 | 18/28 | Bios, key messages |
| Body | DM Sans 400 | 16/24 | Default text, chat messages |
| Label/button | DM Sans 500 | 16/20 | Buttons, tabs |
| Caption | DM Sans 400 | 14/20 | Secondary text, hints |
| Micro | DM Sans 500 | 12/16 | Tags, timestamps. Never smaller than 12 |

### Rules
1. Sentence case everywhere. No all-caps except tiny tags (max 12px, letter-spaced).
2. Body text at least 16px on mobile. Line length about 60-65 characters max.
3. Timer and counts use tabular numerals so digits do not jump (verify in the build; if a font lacks them, give each digit group a fixed width).
4. Typographic punctuation in all copy: ’ for apostrophes, “ ” for quotes.
5. Hindi/Devanagari is not covered by these fonts. If a Hindi UI is added later, pair with Noto Sans Devanagari. Names or bios typed in Devanagari will use the system fallback until then.
6. Colour for text follows the locked tokens: ink for main text, ink-muted for captions, forest for links, burgundy only for connection moments.


## Step 4 FINAL: Shape, spacing, motion (LOCKED by user): round but tidy, springy only at key moments

### Shape
| Token | Value | Used for |
|---|---|---|
| radius-pill | 999px | Buttons, chips, tabs |
| radius-card | 24px | Cards, profile cards |
| radius-sheet | 28px (top corners) | Bottom sheets, modals |
| radius-input | 14px | Text fields |
| radius-tag | 8px | Tiny tags |
| avatar | 50% | Avatars |

### Spacing
- Scale: 4, 8, 12, 16, 24, 32, 48 px (4px base grid). Default gap 16. Card padding 16-20. Screen side padding 20.
- Minimum tap target 44 x 44 px.

### Depth and borders
- Flat by default: 1px border (#D7E6DB) plus tinted backgrounds. No heavy shadows.
- One soft shadow only for floating sheets/modals: 0 8px 24px rgba(16,38,30,0.12).
- Keyboard focus: 3px forest outline, 2px offset, always visible.

### Motion
| Token | Value | Used for |
|---|---|---|
| fast | 120ms | Press feedback (scale 0.98) |
| base | 200ms | State changes, fades, small slides |
| slow | 300ms | Sheets, screen transitions |
| ease-standard | cubic-bezier(0.2, 0.8, 0.2, 1) | Default |
| ease-spring | cubic-bezier(0.34, 1.56, 0.64, 1), 400ms | **Key moments only** |
- Spring is allowed only for: new Duo arrives, match opened, plan locked, replacement filled. Everything else is subtle fades and slides of 200ms or less.
- No confetti, no looping animations, no pulsing timer (it creates anxiety). In the last 6 hours the timer label just becomes bold.
- Respect the phone's "reduce motion" setting: springs become simple fades.

## Step 5: Preview (done): five key screens in a published page, revised twice from feedback

## Step 2 REVISION (after Step 5 preview): cream base, green used very sparingly
User feedback: palette is good but the preview felt too green. Request: yellow lead, cream/off-white base, green very little.

### Changes (supersede the Step 2 FINAL token values where they differ)
| Token | Old | New | Note |
|---|---|---|---|
| bg | #F4F9F5 | **#FBF7EC** | Cream |
| surface | #FFFFFF | #FFFFFF | White cards on cream |
| border | #D7E6DB | **#EAE3CF** | Warm |
| ink | #10261E | **#1F1A12** | Warm near-black (was green-black) |
| ink-muted | #587064 | **#6B6252** | Warm grey-brown |
| tint (was forest-tint) | #E3F0E8 | **#F1EBD8** | Neutral warm tint for tags, banners, photo placeholders |
| tag-text | n/a | #4A4332 | Text on tint |
| lemon-tint | #FFF6B8 | #FFF3B0 | Chips |
| forest | #1F5F4A | #1F5F4A | Unchanged, but now sparse |
| burgundy | #7A1F36 | #7A1F36 | Unchanged, plan moment only |

### Where green is allowed now (and nowhere else)
- "Them" avatar and partner marker in a Duo.
- Text links and the ghost-button label ("Not for me").
- Keyboard focus ring.
- Success states (with an icon).
All large buttons are lemon (primary). No large green fills, no green-tinted backgrounds.

### Measured contrast (new)
ink on cream 16.2, muted on cream 5.6, ink on lemon 13.1, tag text on tint 8.2, forest on cream 7.0, white on forest 7.5, burgundy on cream 9.5. All text passes. Lemon vs cream page is only 1.2 (button labels stay readable at 13:1, but the button edge is soft: keep lemon buttons on white cards where possible).

### Draft dark mode (warm, replaces green-black version; tune in Step 6)
bg #181510, surface #221E16, ink #F4EFE2, muted #B5AB95, border #3A3426, tint #2C2719, partner avatar #2F7F63, green text #7CC4A8, burgundy fill #A8324F, burgundy text #E8A0B2. Contrast checked: ink 15.9, muted 7.3, green text 8.2, white on partner 4.8.

### Risk to watch
Cream + lemon + dark ink sits closer to Bumble's yellow, white and black. What keeps us different: the cooler lemon shade, the two-colour Duo ("you" lemon, "them" forest), Bricolage headlines, round tidy shapes, and the burgundy plan moment. The forest "them" avatar must appear consistently on every Duo screen.

## Step 2 REVISION 2: colour hierarchy (user decision): off-white, then lemon, then forest and burgundy only for the most important moments

### Hierarchy
1. **Off-white (dominant):** background and surfaces. Calmer and more neutral than the earlier cream.
2. **Lemon:** the working accent: all primary buttons, "you", chips, highlights.
3. **Forest and burgundy:** reserved for the most important moments only.

### Token changes (supersede earlier values)
| Token | Previous | New |
|---|---|---|
| bg | #FBF7EC (cream) | **#FAF9F6** (off-white) |
| border | #EAE3CF | **#E8E5DD** |
| tint | #F1EBD8 | **#F0EEE8** (neutral) |
| ink, ink-muted, lemon, lemon-tint | unchanged | unchanged |

### Strict allow-list
- **Forest (#1F5F4A):** only (1) the "them" marker in a Duo (avatar, partner colour) and (2) the keyboard focus ring. Links and ghost-button labels now use ink, not green.
- **Burgundy (#7A1F36):** only the plan-locked moment (badge) and, later, the date-day confirmation. Maximum one burgundy element per screen. Never for text captions, errors, or decoration.
- Everything else is off-white, white, ink, lemon, and neutral tints.

### Measured contrast (new)
ink on off-white 16.4, muted on off-white 5.7, tag text on tint 8.5, ink on lemon 13.1. Lemon against off-white is 1.25 (label stays readable; button edge is soft, so prefer lemon buttons on white cards).
