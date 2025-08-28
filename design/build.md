# ParkEase build document

The single source for layout, type, colour and spacing. Every screen uses only the values here.

## Foundations

### Palette (exact values)

| Token | Value | Use |
| --- | --- | --- |
| `--asphalt` | `#1f2326` | Hero, navbar, live board, dark panels |
| `--asphalt-2` | `#2a2f33` | Cards and inputs on dark areas |
| `--paper` | `#ebe8e1` | Page background (with a 3% dot grid) |
| `--card` | `#f6f4ef` | Cards on paper |
| `--ink` | `#23272b` | Main text on paper |
| `--ink-2` | `#5f656b` | Secondary text and labels |
| `--line` | `#cfcac0` | Borders and dividers on paper |
| `--accent` | `#c99a2e` | The one primary button, the logo, key numbers |
| `--accent-soft` | `rgba(201,154,46,0.14)` | Accent backgrounds, focus ring glow |
| `--free` | `#5e8f6c` | Free bays and success (fills, borders, large text) |
| `--occupied` | `#b0574a` | Occupied bays, errors, delete (fills, borders, large text) |
| `--free-ink` | `#44714f` | Small text only: FREE badges, success messages |
| `--occupied-ink` | `#9a4a3e` | Small text only: FULL/OCCUPIED badges, field errors |

Rules: the accent covers at most 5% of any screen. No pure white or pure black. No gradients, blur,
glassmorphism or glow. One primary button per screen. On asphalt, secondary text uses `--line`.

### Fonts

- **Big Shoulders Display** 700, uppercase: headings and the bay number on the pass.
- **IBM Plex Sans** 400/600: body text.
- **IBM Plex Mono** 400/600 with tabular numbers: prices, times, bay numbers, labels.
- Fallbacks: display and sans end in `system-ui, sans-serif`; mono ends in `ui-monospace, monospace`.

### Type scale (px, line height in brackets)

| Style | Font | Desktop (≥1024) | Mobile (<768) |
| --- | --- | --- | --- |
| Hero | Big Shoulders 700 | 88 (0.95) | 48 (0.95) |
| h1 page title | Big Shoulders 700 | 48 (1.0) | 32 (1.0) |
| h2 section | Big Shoulders 700 | 28 (1.1) | 24 (1.1) |
| h3 card title | Big Shoulders 700 | 22 (1.2) | 20 (1.2) |
| Body | Plex Sans 400 | 16 (1.5) | 16 (1.5) |
| Small | Plex Sans 400 | 14 (1.45) | 14 (1.45) |
| Label | Plex Mono 400, uppercase, 0.12em | 12 (1.3) | 12 (1.3) |
| Readout | Plex Mono 600 | 40 (1.1) | 32 (1.1) |
| Pass bay number | Plex Mono 600, one line | 120 (0.9) | 72 (0.9) |

Labels sit above a 1 px `--line` rule, like a spec sheet. No subtitle under every heading.

### Spacing, layout and breakpoints

- Base 4 px. Scale: 4, 8, 12, 16, 24, 32, 48, 64. Nothing else.
- Content width 1200 px max, centred. Side gutters: 16 (mobile), 24 (≥768), 32 (≥1024).
- Card padding 24 (16 on mobile). Gap between rows and cards 16. Gap between sections 48 (32 on mobile).
- Breakpoints: 375 (base, mobile first), 768 (`md`), 1024 (`lg`), 1440 (`xl`).
- Asymmetric splits: 7/12 + 5/12 or 2/5 + 3/5. Never 50/50 for main content.
- Tap targets at least 44 × 44. Radius: 4 px buttons, inputs and badges; 6 px cards and dialogs; 0 on bays.

### Shared parts

- **Buttons:** primary (accent fill, ink text, mono 13 uppercase, 44 tall), secondary (1 px `--ink-2`
  border), ghost (text, underline on hover), danger (1 px `--occupied` border, `--occupied-ink` text).
  Every variant shows a 2 px `--accent` outline, offset 2, on keyboard focus.
- **Inputs:** 44 tall, `--card` fill, 1 px `--ink-2` border, label above in the label style. Error:
  `--occupied` border and a 14 px `--occupied-ink` message under the field. Numbers use `inputmode`.
- **Badges:** 22 tall, mono 11 uppercase, soft fill at 10%: FREE (`--free-ink`), FULL and OCCUPIED
  (`--occupied-ink`), PARKED (`--ink` on `--accent-soft`).
- **Ticket card** (pass and home search card only): `--card`, 1 px `--ink` border, perforated top edge,
  3 px hard offset shadow in `--ink`.
- **Rows:** lists are table or board rows, 52 tall, 1 px `--line` between, hover `--paper` tint.
- **Bays:** rectangles with painted side lines, numbers in mono, a dashed lane between paired rows.
  Free: `--free` border on a 14% tint. Occupied: `--occupied` border on a 14% tint. Rows of 10 at ≥768,
  rows of 5 below.
- **Mini bay strip:** up to 20 thin segments per lot row, occupied share first.
- **States:** skeleton blocks in `--line` with a slow opacity pulse; empty and error states in a dashed
  `--line` box with one label, one sentence and at most one action; errors add a 3 px `--occupied` left edge.
- **Toasts:** bottom right (bottom centre on mobile), `--card`, 3 px left edge in `--free` or `--occupied`.
- **Motion:** 150 ms colour and border transitions only; respect `prefers-reduced-motion`.

## Pages

Each page lists its sections top to bottom with what each is for, and what changes on mobile.

### 1. Home (from home.png and feel.png)

1. **Navbar on asphalt:** logo square in accent, wordmark, Log in (ghost) and Register (secondary).
2. **Hero (7/12):** label "LIVE · {free} BAYS FREE IN {n} LOTS", the two-line headline, one line of text.
3. **Search ticket card (leads, inside the hero column):** one wide "Area or PIN code" field and FIND A SPOT.
   This is the only primary button.
4. **Demo lot (5/12):** the biggest lot drawn as painted bays on asphalt; tap a free bay to try it.
5. **Live board:** asphalt board rows: lot, area, price, mini bay strip, free count in accent mono, Book.
6. **How it works:** three numbered steps (01, 02, 03) joined by a dashed lane line.
7. **Owners strip:** one line and an Admin login secondary button.
8. **Footer:** dashed top rule, © 2026 ParkEase, GitHub.

Mobile: hero headline 48, the demo lot moves under the search card, board rows drop the area and price
columns, steps stack and lose the lane line, and a sticky FIND A SPOT bar appears once the card scrolls away.

### 2. Login and Register

1. **Navbar.**
2. **Centred card (400 px):** h1, labelled fields with errors under each, full-width primary button,
   then the link to the other page. The only centred text block in the app.

Mobile: the card fills the width with 16 px gutters.

### 3. Browse lots (from browse.png)

1. **Navbar.**
2. **List pane (2/5):** label "FIND PARKING", h1 "Lots near you", search field with Near me, sort
   (Cheapest, Most free, Nearest), then lot rows: name, area and PIN, distance, price, free count or FULL.
3. **Map pane (3/5), dominant element:** OpenStreetMap tiles with charcoal ₹ price pins; full lots greyed;
   hovering a row highlights its pin and the other way round; attribution visible.

Mobile: the map sits on top at 40% of the screen height, the list below, with a Map / List toggle.

### 4. Lot detail and booking

1. **Detail sheet:** label with PIN and address, h2 lot name, price readout, "12 of 20 free" with the
   mini bay strip, billing rule in small text, BOOK A BAY primary.
2. **Booking dialog:** vehicle number field (uppercased as typed), plain-word errors
   ("This lot just filled up", "You're already parked"), Cancel then Book.

Mobile: the sheet rises from the bottom at full width; buttons stack full width.

### 5. Your bay (parking pass), from labels.png

1. **Navbar.**
2. **Parking pass (ticket card), dominant element:** PARKED badge, lot name, "BAY 07" at the pass size,
   vehicle, time in, live timer readout, cost so far, RELEASE BAY primary.
3. **Pass stub:** QR code of the reservation id only (`PE-000142`) and "No. 000142".
4. **Not parked (instead of the pass):** "You're not parked", FIND PARKING primary, three cheapest lots
   with free bays as rows.
5. **Recent bookings:** last five rows and a View all link.
6. **One chart, only with two or more months:** "How much did I spend each month?"

Mobile: the stub moves under the pass, the bay number drops to 72 so "BAY 07" stays on one line, and the timer and cost stack.

### 6. Receipt

1. **Thermal receipt (about 360 px, mono):** PARKEASE header, lot and address, bay, vehicle, time in,
   time out, duration, hours billed with "rounded up, minimum 1 hour", rate, TOTAL (the server cost),
   reservation number; dashed rules between groups and a zigzag bottom edge.
2. **Actions:** Print (secondary) and Done (primary). Print shows only the receipt.

Mobile: the receipt fills the width minus 16 px gutters.

### 7. History

1. **Navbar.**
2. **Title row:** h1 "Your parking history" and Export CSV (secondary).
3. **Rows:** date, lot, bay, vehicle, duration, cost (right aligned, mono); each row opens its receipt.
4. **Pagination:** Prev · Page 2 of 5 · Next, centred.

Mobile (<640): each row becomes two lines: lot and date, then duration and cost.

### 8. Admin home, "Today at your lots"

1. **Title row:** h1 "Today at your lots" and NEW LOT primary.
2. **Summary line:** "43 of 70 bays taken · ₹3,560 today · ₹48,200 this month". No stat cards.
3. **Lots table:** name and area, mini bay strip, price, "12 of 20 free", revenue this month, Edit,
   View bays, Delete (danger, with a confirm dialog).
4. **One chart:** "Which lot earns most this month?", neutral bars, top lot in accent.

Mobile: the table becomes two-line rows with actions in a row underneath; the chart goes full width.

### 9. Lot form

1. **Title:** label "ADMIN / LOTS / NEW", h1.
2. **Form card (560 px):** name and PIN; address full width; price and bays; latitude and longitude with a
   map picker under them; server errors under the form; Save (primary) and Cancel (ghost).

Mobile: one field per row; the picker is 240 px tall.

### 10. Spot grid

1. **Summary bar:** lot name, free and occupied badges, price.
2. **Bays, dominant element:** rows of 10 (≥768) or 5 (<768) with lanes; occupied bays open a dialog with
   the user, vehicle, time in and cost so far. Free bays are not buttons.
3. **Legend:** FREE and OCCUPIED badges.

### 11. Users, "Drivers"

1. **Title row:** h1 "Drivers" and a search field (300 ms debounce).
2. **Rows:** username, email, joined, last login, bookings (right aligned, mono).
3. **Pagination.**

Mobile: email and joined drop out; the row keeps username, last login and bookings.

### 12. Not found, "Wrong turn"

1. **Asphalt panel:** h1 "Wrong turn", one line, BACK TO LOTS primary. No illustrations or animation.

Mobile: the same, with 16 px gutters.
