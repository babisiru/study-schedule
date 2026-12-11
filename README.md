# StudySync

A client-side study schedule and time-management web app built with native ES Modules and per-user cloud sync via Supabase.

Live demo: https://babisiru.github.io/study-schedule/

## Overview

StudySync helps students organize recurring weekly study sessions, track assignment and exam deadlines, run focused Pomodoro sprints with synthesized background audio, and monitor study time across subjects. All data is cached locally in `localStorage` for offline use and synced to Supabase when signed in.

## Core Features

- **Account Authentication & Sync**: Email/password sign-up and sign-in backed by Supabase Auth with strict per-user Row Level Security (RLS).
- **Today Dashboard**: Live clock, current/next scheduled session indicator, daily hour goal progress bar, dynamic study streak counter, and urgent deadlines.
- **Weekly Timetable**: Seven-day schedule grid with day and subject filters plus add/edit/delete session modals.
- **Focus Timer & Ambience**: Wall-clock-synced Pomodoro (25m), Deep Work (50m), Short Break (5m), and Long Break (15m) modes with Web Audio API soundscapes (Rain, Static, Waves, Zen) and keyboard shortcuts (`Space`, `R`, `Esc`).
- **Tasks & Deadlines**: Priority-tagged homework and exam countdowns with pending/completed and subject filters.
- **Subjects & Analytics**: Custom color-coded courses, 7-day study time distribution bars, recent session logs, and JSON export/import.

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Audio & Effects**: Web Audio API, HTML5 Canvas
- **Backend / Auth**: Supabase (`@supabase/supabase-js` v2, PostgreSQL + Auth + RLS)
- **Hosting**: GitHub Pages

## Supabase Setup

1. Create a project on [Supabase](https://supabase.com).
2. In **Authentication > Sign In / Providers > Email**, configure email confirmation according to your preference.
3. Open the **SQL Editor**, paste the contents of [`supabase_schema.sql`](supabase_schema.sql), and run it to create the `subjects`, `schedule`, `tasks`, and `study_logs` tables along with their `userId` indexes and RLS policies (`auth.uid()::text = "userId"`).
4. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `js/config.js` to match your project's API credentials.

## Getting Started Locally

No build step is required, but because the app uses native ES Modules (`<script type="module">`), it must be served over HTTP via a local dev server rather than opened directly with `file://`.

1. Clone the repository:
   ```bash
   git clone https://github.com/babisiru/study-schedule.git
   cd study-schedule
   ```
2. Start a local static server in the project root (for example, using the **VS Code Live Server** extension or `npx serve`):
   ```bash
   npx serve .
   ```
3. Open the local URL shown in your terminal (such as `http://localhost:3000`).

## Project Structure

```text
study-schedule/
├── index.html               # App layout, auth portal, and modals
├── styles.css               # Dark/light theme styles and responsive grid
├── supabase_schema.sql      # Database tables, indexes, and RLS policies
├── README.md                # Project documentation
└── js/
    ├── main.js              # Entry point, navigation, theme toggle, shortcuts
    ├── config.js            # Supabase config, storage key, and sample data
    ├── store.js             # State, localStorage persistence, and helpers
    ├── db.js                # Supabase client initialization and cloud sync
    ├── auth.js              # Sign-in, sign-up, sign-out, and landing wall
    ├── audio.js             # Web Audio chimes, ambient soundscapes, confetti
    ├── timer.js             # Drift-free Pomodoro timer engine
    └── ui/
        ├── dashboard.js     # Live clock, Today timeline, quick-add task
        ├── timetable.js     # Weekly timetable grid and filters
        ├── tasks.js         # Tasks & deadlines list and filters
        ├── analytics.js     # Subjects list, 7-day chart, and study logs
        └── modals.js        # Modal controls, forms, and JSON backup
```
