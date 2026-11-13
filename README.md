# Steadily — Habit Tracker

HTML5 · CSS3 · Vanilla JavaScript (ES modules). **No backend, no database, no build step.**
Data is stored in the browser's `localStorage`, so it works on any static hosting.

## Run locally (Laragon)

1. Copy this folder to `C:\laragon\www\habit-tracker`.
2. Laragon → **Start All**, then open `http://habit-tracker.test/` (fallback: `http://localhost/habit-tracker/`).

> Don't double-click `index.html`. Browsers block ES modules and `fetch` on `file://`.
> Use Laragon or any static server (`python -m http.server`, `npx serve`).

## Deploy

Upload the whole folder to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, cPanel/public_html).
All paths are relative, so it also works from a sub-folder. HTTPS is recommended.

## Pages

| File | Page |
|---|---|
| `index.html` | Login and registration landing page |
| `pages/dashboard.html` | Dashboard (desktop 1440 / mobile 390 compositions from Figma) |
| `pages/habits.html` | My Habits: search + category filter |
| `pages/progress.html` | Progress: streak, 30-day completion, per-habit rates, weekly chart |
| `pages/calendar.html?month=YYYY-MM` | Calendar with month navigation |
| `pages/profile.html` | Profile: avatar, level / streak / achievements summary, name and account label, link to Settings |
| `pages/settings.html` | Settings: theme (light / dark / system), language (English / Bahasa Indonesia), your data (export, import, demo, clear) |
| `pages/achievements.html` | Level and XP, achievement dashboard with search, category and status filters, detail modal |
| `pages/settings.html` | Profile, backup (export / import), reset |
| `pages/styleguide.html` | Dev preview of tokens and components |

## Structure

```
habit-tracker/
├── index.html, pages/*.html     entry points: a static shell skeleton + data-page / data-base (see Navigation)
├── assets/ fonts/ icons/        Inter (OFL) + Lucide SVGs (ISC), loaded at start-up
├── css/                         variables → reset → global → components → dashboard → achievements → motion → responsive
└── js/
    ├── app.js          boot, render loop, event handling
    ├── store.js        localStorage persistence (v2), migration, demo data, create / toggle habit
    ├── stats.js        daily completion, streaks, per-habit rates
    ├── gamification.js achievement catalog, XP ledger, levels (all rules and numbers live here)
    ├── data.js         turns stored state into the data the templates need
    ├── pages.js        what each screen shows + filters
    ├── templates.js    HTML builders (every user string is escaped)
    ├── templates-achievements.js   level card, achievement cards, detail modal
    ├── motion.js       progress / counter / entrance animation helpers, dialog exit, XP pop
    ├── notifications.js  unlock and level-up toasts with particles
    ├── dropdown.js     accessible custom dropdown (design system 08.4)
    ├── popover.js      ⋮ habit menu, weekly ⋯ menu and notifications panel (keyboard + animation)
    ├── i18n.js         t() / tn() translation helpers and locale for dates and numbers
    ├── lang/en.js, lang/id.js   every visible string, same keys in both files
    ├── prefs.js        theme + language preferences (own storage key)
    ├── templates-settings.js   Settings page cards
    ├── popover.js      ⋮ habit menu, weekly ⋯ menu and notifications panel (keyboard + animation)
    ├── i18n.js         t() / tn() translation helpers and locale for dates and numbers
    ├── lang/en.js, lang/id.js   every visible string, same keys in both files
    ├── prefs.js        theme + language preferences (own storage key)
    ├── templates-settings.js   Settings page cards
    ├── icons.js        loads assets/icons/*.svg and inlines them
    └── utils.js        escaping + local-time date helpers
```

## Your data

- Saved under the key `steadily:v1` in this browser only. It is **not** shared between devices or browsers, and clearing site data deletes it.
- First visit opens the login screen. New accounts start with an empty, personal habit space; demo data remains available from Settings when needed.
- Add `?reset=empty` to any page URL to start with no habits, or `?reset=demo` to restore the demo data.
- If stored data is ever unreadable, it is copied to `steadily:v1:backup` before demo data is loaded.
- Several tabs stay in sync (storage event). Dates use the browser's local time zone.

## Rules the code uses

- *Streak day* = a day with at least one completed habit. The current streak survives until the day ends.
- *Daily completion %* = completed ÷ active habits that existed that day.
- *Overall progress* = last 30 days; the badge compares with the 30 days before.
- *Achievements* (100 check-ins, 7-day streak, 14-day streak) are awarded automatically and never removed.

## Design tokens

All values live in `css/variables.css`, each tagged CONFIRMED / INFERRED / VERIFY / PROVISIONAL / MISSING.
To swap icons, replace files in `assets/icons` (same names); to add one, add its name to `js/icons.js`.

## Achievements, XP and levels

Nothing duplicates habit tracking: XP and achievements are derived from the same `habits` and `logs` the rest of the app uses.
Stored on top of that: `achievements` (code → unlock date), `xp.ledger` (one entry per award), `xp.level` (highest level reached) and `notified` (celebrations already shown).

- **XP:** +10 per habit completed, +30 when all habits in a day are done, +100 weekly goal (80% of the week's habit slots), +50 per achievement, +200 monthly milestone (20 days with a check-in).
- **No double pay:** every award has a unique key (`h:date:habit`, `d:date`, `w:monday`, `m:YYYY-MM`, `a:code`). Un-ticking a habit takes back only the XP that tick gave; achievements, weekly goals and monthly milestones are never taken back. Missing a day never costs XP.
- **Levels:** reaching level L needs `50 × L × (L − 1)` total XP (100, 300, 600, 1000 …).
- **Celebrations** fire only for changes made while using the app, once per achievement and once per new highest level. Loading, migrating or resetting data is silent.
- **Dates** are local-time `YYYY-MM-DD` keys; weeks start on Monday; weekends are Saturday + Sunday.
- **Time-based achievements** use the habit's scheduled time: before 12:00 PM is morning, 6:00 PM or later is evening.
- Change any number or rule at the top of `js/gamification.js`; add an achievement by adding one entry to `CATALOG`.
- Saved data is now version 2. Version 1 data is migrated automatically; the storage key (`steadily:v1`) is unchanged.

## Motion

Entrance rises, hover lift, press states, animated bars/rings/charts, count-up numbers, dialog and dropdown transitions, the checkbox animation and the unlock toast are in `css/motion.css`, `css/achievements.css` and `js/motion.js`.
Bars and charts animate with `transform`; hover effects only apply on devices with hover, and every control has a pressed state for touch.
`prefers-reduced-motion` switches all of it off (no particles, numbers jump to their final value).
Motion values are tokens in `css/variables.css` (`--ease-*`, `--dur-*`, `--stagger`, `--lift`).

## Navigation

The app is one document. Each `.html` file is only an entry point (so deep links, refresh and bookmarks work on any static host):
the page you land on picks the first route, and after that internal links are handled by `js/app.js` without reloading.

- The shell (sidebar, bottom nav, dialogs, toast area) is built once and never torn down. A route change swaps only the content of `<main>`; the new content is built first and replaced in one step, so there is no empty moment.
- Icons are fetched once per page load, not per navigation.
- Each entry `.html` contains a static skeleton of the shell (white sidebar column / bottom bar in their final positions), so even a hard load never paints an empty canvas.
- URL, title, active nav item, focus (moved to `<main>`) and scroll position follow the route. Back, forward, refresh, deep links and `?month=` all work. Ctrl/Cmd+click, new-tab links and `#` anchors keep normal browser behavior.
- Links are root-absolute (derived at runtime from where the app is hosted), so the app also works from a sub-folder.
- The entrance animation plays only on the first visit in a browser tab, not on every navigation or refresh.

## What every control does

- **Habit row:** the round check completes / un-completes a habit; **⋮** opens **Edit** (same dialog as Add Habit, prefilled), **Duplicate** (copy placed right after the original, no check-ins copied) and **Delete** (asks first; removes the habit, its check-ins and the XP they gave).
- **Bell:** lists achievements and level-ups. The dot shows unread items, opening the panel marks them read, **Clear all** empties it.
- **Weekly Progress ⋯:** jump to Progress or Calendar.
- **Settings** (sidebar *Settings*, sidebar account block, mobile *Profile*): change name and account label (updates greeting, sidebar and initials), **Export data** (JSON file), **Import data** (validates the file, asks first), **Load demo data**, **Clear all data**. Replacing data keeps the previous copy in `steadily:v1:backup`.
- Editing a habit keeps its history. A schedule label that is not a clock time (for example "Daily goal") is kept unless you type a time.

## Habit menu, notifications and Settings

- **Habit list:** each habit is a card with its icon, title, a ⋮ menu and a round check (dark green = done, grey = not yet).
- **⋮ menu:** *Edit* reopens the habit form filled in (history is kept; a label like "Daily goal" survives unless you type a time),
  *Duplicate* adds "Name (copy)" right after it (check-ins are not copied), *Delete* asks first, then removes the habit and its
  check-ins; the XP that came from them is recalculated, achievements already unlocked are kept.
- **Bell:** lists achievements unlocked and level-ups (newest first, last 30). The dot shows until you open the panel; *Clear all* empties it.
- **Weekly ⋯ menu:** shortcuts to Progress and Calendar.
- **Profile** (the sidebar account block, and the mobile *Profile* tab): change your name and account label (the greeting and sidebar update at once).
- **Settings** (sidebar *Settings*; on mobile, the *Settings* card on the Profile page): theme, language and your data.
  *Export data* downloads `steadily-backup-YYYY-MM-DD.json`; *Import data* replaces everything with such a file (invalid files are rejected, valid ones ask first);
  *Load demo data* and *Clear all data* ask first. Before any import/reset the previous data is copied to `localStorage` key `steadily:v1:backup`.

## Theme and language

- **Theme:** Light, Dark or System (follows the device, and changes live when the device does). Saved in `localStorage` key `steadily:prefs`, separate from your data,
  so exporting, importing or clearing data never changes how the app looks or which language it uses.
  A tiny inline script in every `<head>` applies the saved theme before the first paint, so there is no flash of the wrong colors.
  The dark palette is the block `:root[data-theme="dark"]` at the end of `css/variables.css`; text and icons that sit on colored surfaces use the `--color-on-*` tokens.
  The design system has no dark values, so all of them are marked PROVISIONAL.
- **Language:** English and Bahasa Indonesia. The first visit uses the browser's language (Indonesian if it is Indonesian, otherwise English).
  It translates the whole interface, dates, times and number formats. Habit names you wrote are yours and are never translated; the demo habits are created in the active language.
  Saved notifications are stored as references (achievement code / level) and shown in whichever language is active.
- **Add a language:** copy `js/lang/en.js` to `js/lang/xx.js`, translate the values, then register it in `js/i18n.js` (`DICTS`, `LOCALES`, `LANGUAGES`) and in `js/prefs.js`.
  A test compares the key lists, so a missing key is easy to spot (English is the fallback).
