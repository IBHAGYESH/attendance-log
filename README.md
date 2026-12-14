# Attendance Log

**A local-first, multi-project time & overtime tracker with an immutable audit ledger, full-page calendar, dashboard, and Progressive Web App support.**

Track as many projects as you want at the same time. Overtime only begins after a project's configured shift duration is complete. Every punch, correction, and project change is an append-only event — nothing is ever edited or deleted, and every modification requires a comment.

🌐 **Live app:** [attendancelog.ibhagyesh.com](https://attendancelog.ibhagyesh.com/)

---

## ✨ Features

- **Multiple projects, simultaneous timers** — create unlimited projects, each with its own shift length, break allowance, colour, and optional weekly schedule. Start several timers at once; each one tracks its own work, breaks, and overtime independently.
- **Correct overtime calculation** — overtime is derived from actual worked time (`gross time − breaks`) and only starts once the project's configured shift duration has been completed. No mutable timer counters, no drift.
- **Immutable event ledger** — every project creation/update, punch in/out, break start/end, correction, and void is an append-only event in IndexedDB. The UI always shows the latest effective state while the complete changelog remains available.
- **Comment-mandatory modifications** — correcting, voiding, or manually adding a punch is rejected unless a comment is provided. Original entries stay in the audit trail forever.
- **Missing punch & manual session handling** — add a missing punch-out (or any punch), add a complete manual session, correct times, or void a mistake from the day detail view.
- **Full-page calendar** — FullCalendar month/agenda views with rich day tiles (hours, project colours, overtime, incomplete warnings). Click any day to see punches, break logs, corrections, and the audit history.
- **Dashboard** — live session cards, KPI tiles, stacked daily-hours chart, project share donut, overtime trend, and recent ledger activity.
- **PWA & offline** — installable on desktop and mobile, precached app shell, offline fallback via a custom Workbox service worker, update prompt, and app shortcuts.
- **Extensible local notifications** — shift about to start, shift about to end, overtime started, and hourly overtime reminders. Notification types live in a registry; the settings page automatically renders a toggle and parameters for every registered type, plus a master toggle. Best-effort delivery while the app is open or running in the background as an installed PWA.
- **Export & import** — download the entire app data or a single project as validated JSON, and import it on another device with a preview, merge (dedupe by event ID) or replace mode.
- **Responsive modern UI** — built with Tailwind CSS v4, Radix primitives (shadcn-style components), and Recharts. Desktop sidebar + mobile bottom navigation, light/dark/system themes, accessible focus states, reduced-motion support.
- **Legacy data migration** — optionally imports data from the previous encrypted `localStorage` version into the new ledger while keeping the old keys untouched as a backup.

---

## 🛠 Tech Stack

| Area               | Technology                                                                    |
| ------------------ | ----------------------------------------------------------------------------- |
| Build              | Vite, TypeScript, React 18                                                    |
| Styling            | Tailwind CSS v4                                                               |
| UI primitives      | Radix UI (shadcn-style local components), Lucide icons                        |
| Calendar           | FullCalendar (`dayGrid`, `list`)                                              |
| Charts             | Recharts                                                                      |
| Data               | Dexie (IndexedDB) + `dexie-react-hooks` live queries                          |
| State              | Zustand (theme + notification preferences), React context-free hooks          |
| Forms & validation | React Hook Form + Zod                                                         |
| Dates              | date-fns + small pure helpers in `src/domain/time.ts`                         |
| PWA                | `vite-plugin-pwa` (injectManifest), Workbox service worker, web worker ticker |
| Testing            | Vitest, Testing Library, jsdom                                                |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20 or newer** (Node 22 recommended)
- npm 10+ (or pnpm/yarn — scripts work the same)
- A modern browser (Chrome, Edge, Firefox, Safari)

### Clone and run locally

```bash
git clone https://github.com/IBHAGYESH/attendance-log.git
cd attendance-log
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

There are **no environment variables, accounts, or backend services** required. All data is stored locally in your browser.

### Available scripts

| Command              | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `npm run dev`        | Start the Vite dev server with HMR (service worker enabled in dev).        |
| `npm run build`      | Type-check (`tsc --noEmit`) and build the production bundle to `dist/`.    |
| `npm run preview`    | Serve the production build locally (use this to test PWA install/offline). |
| `npm test`           | Run the Vitest test suite once.                                            |
| `npm run test:watch` | Run tests in watch mode.                                                   |
| `npm run lint`       | Alias for `tsc --noEmit` (strict type checking).                           |

### Deploying

The build output in `dist/` is a static SPA. Deploy it to any static host with an SPA fallback:

- **Netlify / Cloudflare Pages** — `public/_redirects` already contains `/* /index.html 200`.
- **Vercel** — add a rewrite of all routes to `/index.html`.
- **GitHub Pages / subpath hosting** — set Vite's `base` and adjust the manifest `start_url`/`scope` if not hosted at `/`.

HTTPS (or localhost) is required for service workers, installability, and notifications.

---

## 📖 Using the App

1. **Create a project** from the Dashboard, Track, or Projects page. Set the shift length, break allowance, colour, and optionally a weekly schedule (needed for "shift about to start" notifications).
2. **Track time** on the Track page. Each project card has independent Start, Break, and Punch out controls. Multiple cards can run simultaneously.
3. **Open the Calendar** to browse daily totals. Click a day tile to:
   - view punches and break logs per session,
   - add a missing punch or a complete manual session (comment required),
   - correct a punch time or void an erroneous entry (comment required),
   - inspect the audit history containing original entries, corrections, comments, source, device, and timestamps.
4. **Configure notifications** in Settings. Enable browser permission, choose individual notification toggles/parameters, and use the master switch to turn all notifications off at once.
5. **Back up / move devices** in Settings → Data & backup. Export everything or one project, then import the JSON on another device (merge or replace with preview).
6. **Install the PWA** from Settings or your browser's install prompt for an app-like, offline-capable experience.

---

## 🏗 Architecture

### Mental model

```
React pages/features
        │  read live data + write commands
        ▼
  hooks/useLedger ──► Dexie liveQuery ──► IndexedDB "events" table (append-only)
        │                                         ▲
        │ pure projection                         │ appendEvent / recordPunch / correct / void / import
        ▼                                         │
  domain/ledger.ts  ──► projects, sessions, active timers, day summaries, audit trail
        │
        ├─► domain/time.ts       (pure time math & formatting)
        └─► features/notifications/useNotificationScheduler (evaluates registry on shared tick)
```

Key principles:

1. **The ledger is the single source of truth.** `db.events` only ever receives new rows. The repository exposes no update or delete functions.
2. **Derived state is pure.** `projectLedger(events)` in `src/domain/ledger.ts` computes projects, sessions, active timers, per-day groups, effective times after corrections, and audit maps. It is deterministic and fully unit-tested.
3. **Derive, don't accumulate.** Live timers are computed from timestamps on every tick (`getSessionMetrics`). A shared 1-second web worker ticker (`useNow`) drives UI updates without mutating counters.
4. **Corrections are events.** A correction or void references `targetEventId` and carries a mandatory comment. The projection applies the latest correction by `recordedAt`; the original event remains in history and is displayed struck-through alongside the correction event.
5. **Validation lives in the domain.** Zod schemas (`domain/schemas.ts`) and repository guards enforce comments and shape both in the UI and at the data layer.

### Overtime formula

For an active session:

```
worked   = now - punchIn - completedBreaks - currentBreakElapsed   (frozen while on break)
overtime = max(0, worked - shiftMinutes * 60_000)
remaining = max(0, shiftMinutes * 60_000 - worked)
```

For a completed session, `end` replaces `now`. Overtime therefore cannot begin until the configured shift duration has been fully worked.

### Ledger event model

Every record in the `events` table has this shape:

```ts
interface LedgerEvent {
  id: string; // uuid (legacy imports use deterministic ids for dedupe)
  projectId: string;
  type:
    | "PROJECT_CREATED"
    | "PROJECT_UPDATED"
    | "PROJECT_ARCHIVED"
    | "PROJECT_RESTORED"
    | "PUNCH_IN"
    | "PUNCH_OUT"
    | "BREAK_START"
    | "BREAK_END"
    | "PUNCH_CORRECTED"
    | "PUNCH_VOIDED";
  occurredAt: string; // effective business time (ISO)
  recordedAt: string; // when appended (ISO) — used for ordering/merging
  deviceId: string;
  payload: Record<string, unknown>;
  comment?: string; // required for manual punches, corrections, voids
  targetEventId?: string; // correction/void target
  importedFrom?: "v1"; // legacy migration marker
  schemaVersion: 1;
}
```

Notes:

- **Projects are event-sourced too** via `PROJECT_CREATED`, `PROJECT_UPDATED`, `PROJECT_ARCHIVED`, `PROJECT_RESTORED`. This makes project-scoped exports and imports self-contained.
- **Manual punches** (`payload.source === "manual"`) require a comment. Timer punches (`source: "timer"`) do not.
- **Corrections** use `PUNCH_CORRECTED` with `payload.newOccurredAt` and a mandatory comment; **voids** use `PUNCH_VOIDED` with a mandatory comment. Multiple corrections are resolved by latest `recordedAt` (tie-break by event id), so imports from multiple devices merge deterministically.
- **Sessions** pair `PUNCH_IN` → next `PUNCH_OUT`; breaks pair `BREAK_START` → `BREAK_END`. A new `PUNCH_IN` while a session is open marks the old session as an incomplete (superseded) record and starts a new one. A missing punch-out remains visible as an incomplete session and can be fixed from the calendar.
- **Days** are bucketed by the local calendar date of the session's punch-in.

### Backup format

```json
{
  "format": "attendance-log",
  "schemaVersion": 2,
  "exportedAt": "2026-01-06T10:00:00.000Z",
  "appVersion": "1.0.0",
  "scope": "all",
  "events": [],
  "settings": {
    "theme": "system",
    "notifications": { "masterEnabled": true, "enabled": {}, "params": {} }
  }
}
```

Project exports set `scope: "project"`, include `projectId`, and omit settings. Imports are validated with `backupPayloadSchema`. **Merge** appends events whose IDs are not already present; **Replace** clears the local events table first. App settings are only applied when importing an "all" backup and the user opts in.

### Folder structure

```
attendance-log/
├─ public/                          # Static files copied as-is into the build
│  ├─ _redirects                    # Netlify/Cloudflare SPA fallback: /* -> /index.html 200
│  ├─ favicon.svg                   # Vector app icon
│  ├─ robots.txt                    # Search engine rules
│  └─ icons/                        # PWA icons (192, 512, maskable 512, apple-touch 180)
├─ src/
│  ├─ main.tsx                      # Entry point: fonts, CSS, SW registration/update toast, React root
│  ├─ App.tsx                       # Theme applier, lazy routes, layout, Sonner toaster
│  ├─ sw.ts                         # Custom Workbox service worker: precache, SPA navigation fallback,
│  │                                #   skipWaiting, notification click focus/open
│  ├─ vite-env.d.ts                 # Vite + PWA virtual module types and __APP_VERSION__
│  ├─ workers/
│  │  └─ ticker.worker.ts           # 1-second web worker ticker (avoids drift/background throttling)
│  ├─ styles/
│  │  └─ globals.css                # Tailwind v4 import, design tokens, dark theme, utilities,
│  │                                #   dialog animations, FullCalendar overrides
│  ├─ domain/                       # PURE, framework-free business logic (no React/DOM)
│  │  ├─ types.ts                   # LedgerEvent, Project, Session, LiveMetrics, Backup types, colours
│  │  ├─ time.ts                    # Local day keys, duration/clock formatters, datetime-local helpers,
│  │  │                             #   schedule calculation, day ranges
│  │  ├─ schemas.ts                 # Zod schemas: project form, event, backup payload, punch/correction forms
│  │  ├─ ledger.ts                  # projectLedger(), corrections/void resolution, session pairing,
│  │  │                             #   getSessionMetrics(), day summary & audit helpers, event labels
│  │  └─ ledger.test.ts             # Unit tests: overtime threshold, breaks, concurrent projects,
│  │                                #   corrections, voids, cross-day corrections, project updates
│  ├─ db/                           # Persistence layer (IndexedDB via Dexie)
│  │  ├─ db.ts                      # Dexie database class (events table + indexes)
│  │  ├─ ledgerRepository.ts        # Append-only commands: build/append events, project CRUD, punches,
│  │  │                             #   manual sessions, corrections, voids, backup import
│  │  ├─ ledgerRepository.test.ts   # Comment enforcement + backup parsing + time helper tests
│  │  ├─ legacyMigration.ts         # Detects/decrypts v1 localStorage data into deterministic events
│  │  └─ legacyMigration.test.ts    # Migration conversion/dedupe/handled-state tests
│  ├─ hooks/                        # Reusable React hooks
│  │  ├─ useLedger.ts               # Live-query events from Dexie + memoized projection
│  │  ├─ useNow.ts                  # Shared 1s clock via useSyncExternalStore + worker ticker
│  │  ├─ usePageTitle.ts            # Sets document.title per page
│  │  ├─ usePwaInstall.ts           # beforeinstallprompt / appinstalled / standalone detection
│  │  └─ useResolvedTheme.ts        # Resolves light/dark/system using matchMedia
│  ├─ stores/                       # Persisted Zustand stores (localStorage)
│  │  ├─ themeStore.ts              # Theme mode + applyTheme() DOM class/meta theme-color effect
│  │  └─ notificationStore.ts       # Master toggle, per-type enabled map, per-type params
│  ├─ lib/                          # Small shared utilities
│  │  ├─ utils.ts                   # cn() class merge, error message helper
│  │  ├─ device.ts                  # Persistent device id + uuid generation
│  │  └─ notifications.ts           # Permission state/request + showLocalNotification via SW/page
│  ├─ components/
│  │  ├─ ui/                        # shadcn-style primitives built on Radix + Tailwind
│  │  │  ├─ button.tsx              # Button variants/sizes (cva)
│  │  │  ├─ card.tsx                # Card, CardHeader, CardTitle, CardDescription, CardContent, Footer
│  │  │  ├─ badge.tsx               # Badge variants (default/success/warning/destructive/live/muted…)
│  │  │  ├─ input.tsx               # Input + Textarea
│  │  │  ├─ label.tsx               # Radix Label
│  │  │  ├─ dialog.tsx              # Radix Dialog (overlay, content, header/footer/title/description)
│  │  │  ├─ select.tsx              # Radix Select with styled trigger/content/items
│  │  │  ├─ switch.tsx              # Radix Switch
│  │  │  ├─ tabs.tsx                # Radix Tabs
│  │  │  ├─ radio-group.tsx         # Radix Radio Group
│  │  │  └─ misc.tsx                # Progress bar, Separator, Skeleton
│  │  └─ common/                    # App-level shared components
│  │     ├─ Logo.tsx                # Gradient mark + Brand lockup
│  │     ├─ PageHeader.tsx          # Page title/description/actions layout
│  │     ├─ EmptyState.tsx          # Reusable empty state with icon/action
│  │     ├─ Spinner.tsx             # Spinner + LoadingScreen
│  │     ├─ ConfirmDialog.tsx       # Async confirm dialog
│  │     └─ ThemeToggle.tsx         # Quick light/dark toggle button
│  ├─ layouts/
│  │  └─ AppLayout.tsx              # Responsive shell: desktop sidebar, sticky glass header, mobile
│  │                                #   bottom nav, active tracking badge, install card, scheduler hook,
│  │                                #   legacy migration dialog
│  ├─ pages/                        # Route-level screens (lazy-loaded in App.tsx)
│  │  ├─ dashboard/DashboardPage.tsx # KPI tiles, live session cards, charts, recent activity
│  │  ├─ tracker/TrackerPage.tsx     # Project timer grid + empty states + project creation
│  │  ├─ calendar/CalendarPage.tsx   # FullCalendar month/list, filters, custom day tiles, day dialog trigger
│  │  ├─ projects/ProjectsPage.tsx   # Project cards, edit/archive/restore, per-project export
│  │  ├─ settings/SettingsPage.tsx   # Appearance, PWA install, About cards + settings sections
│  │  └─ not-found/NotFoundPage.tsx  # 404 page
│  ├─ features/                     # Feature modules (UI + logic grouped by domain)
│  │  ├─ ledger/ (logic lives in domain/ + db/) — projection & append model
│  │  ├─ projects/
│  │  │  ├─ ProjectFormDialog.tsx   # Create/edit form (hours/minutes, break, colour, weekly schedule)
│  │  │  └─ projectUtils.ts         # Schedule/shift description helpers
│  │  ├─ tracker/TrackerCard.tsx    # Independent live timer card with progress, overtime, controls
│  │  ├─ calendar/
│  │  │  ├─ DayDetailDialog.tsx     # Day modal: summary, entries by session, corrections/voids, audit tab
│  │  │  └─ EntryDialogs.tsx        # PunchDialog, ManualSessionDialog, CorrectionDialog, VoidDialog
│  │  ├─ dashboard/stats.ts         # Range totals, daily series, project shares, date-range helpers
│  │  ├─ notifications/
│  │  │  ├─ registry.ts             # Notification definitions + evaluate(ctx) + params (extend here!)
│  │  │  ├─ registry.test.ts        # Pure tests for every notification type
│  │  │  ├─ useNotificationScheduler.ts # Runs registry each tick, dedupes fired keys, shows notifications
│  │  │  └─ LegacyMigrationDialog.tsx # First-run import prompt for old v1 data
│  │  ├─ backup/
│  │  │  └─ backup.ts               # Build export payload, download JSON, parse/validate, merge/replace import
│  │  └─ settings/
│  │     ├─ NotificationSettings.tsx # Permission banner, master toggle, auto-generated per-type toggles/params
│  │     └─ BackupSettings.tsx       # Export all/project, import file + preview/mode dialog
│  └─ test/setup.ts                 # Vitest setup (jest-dom matchers)
├─ index.html                       # HTML shell, meta tags, icons, manifest injection
├─ vite.config.ts                   # Vite + React + Tailwind + PWA manifest/service worker config, @ alias
├─ vitest.config.ts                 # Vitest jsdom config + @ alias
├─ tsconfig.json                    # Strict TypeScript config, @/* path alias
├─ package.json                     # Dependencies, scripts, metadata
├─ LICENSE                          # MIT License
└─ README.md                        # You are here
```

---

## 🧩 How to Add New Features

### Add a new notification type

Notification settings UI is generated from the registry — you only add the definition.

1. Open `src/features/notifications/registry.ts`.
2. Create a `NotificationDefinition`:

   ```ts
   const breakTooLong: NotificationDefinition = {
     id: "break-too-long",
     title: "Break running long",
     description: "Reminds you when a break exceeds your allowance.",
     defaultEnabled: true,
     params: [
       {
         key: "leadMinutes",
         label: "Remind after",
         defaultValue: 15,
         min: 1,
         max: 120,
         suffix: "min",
       },
     ],
     evaluate({ project, session, metrics }, params) {
       if (!session?.active || !metrics?.onBreak) return null;
       // ...your condition...
       return {
         title: `${project.name}: break reminder`,
         body: "You've been on break for a while.",
         dedupeKey: `break-long:${session.id}:${params.leadMinutes}`,
         tag: `break-long-${session.id}`,
         url: "/track",
       };
     },
   };
   ```

3. Add it to `notificationDefinitions`.
4. Optionally add an icon mapping in `NotificationSettings.tsx` (`ICONS[definition.id]`) — it falls back to a timer icon automatically.
5. Add tests in `registry.test.ts`.

The scheduler (`useNotificationScheduler`) evaluates it every tick, respects the master toggle and per-type toggle/params, and persists `dedupeKey` values in `localStorage` so each reminder fires once. Returning `null` means no notification for that tick.

> **Background delivery note:** without a backend Web Push service, browsers cannot reliably wake a fully closed PWA. Notifications are delivered best-effort while the app is open, or running in the background (especially when installed). The registry is transport-agnostic: a future push integration can send the same candidates to a push service.

### Add a new ledger event type

1. Add the type literal to `EVENT_TYPES` and `EventPayloads` in `src/domain/types.ts`.
2. If it is a time-bearing punch/break, add it to `TIME_EVENT_TYPES` / handle it in `buildSessionsForProject()` in `src/domain/ledger.ts`. If it is audit-only (like corrections), add it to `AUDIT_ONLY_EVENT_TYPES` and handle resolution in `resolveCorrections()`.
3. Extend `getEventLabel()` for UI and audit labels.
4. Add a command helper in `src/db/ledgerRepository.ts` (with comment validation if needed) — never add update/delete operations.
5. Add UI controls and audit timeline rendering (icons/labels in `DayDetailDialog.tsx` and `DashboardPage.tsx` activity feed).
6. Add projection tests in `src/domain/ledger.test.ts`.

### Add a new notification preference / parameter

Add a `params` entry to the definition. `NotificationSettings.tsx` and `useNotificationScheduler.ts` read parameters generically from `params` and the Zustand store.

### Add a new page / route

1. Create `src/pages/<your-page>/<YourPage>.tsx`, use `usePageTitle("Title")` and `PageHeader`.
2. Register it in `src/App.tsx` with `lazy()` + `withSuspense()` inside the `AppLayout` route group.
3. Add a nav item to `NAV_ITEMS` in `src/layouts/AppLayout.tsx` (used by desktop sidebar and mobile bottom nav).

### Add a dashboard chart or KPI

1. Add a pure selector in `src/features/dashboard/stats.ts` (use `projectLedger` sessions/metrics; keep it pure and testable).
2. Render it inside `DashboardPage.tsx` using `Card`, `ResponsiveContainer`, and the existing `ChartTooltip` pattern. Use CSS variables (`var(--border)`) or project colours so light/dark themes adapt.

### Add or change export/import data

1. For additive fields, extend `backupPayloadSchema` in `src/domain/schemas.ts` and `BackupPayload` in `types.ts`.
2. Update `buildBackup` / `parseBackupText` / `importBackup` in `src/features/backup/backup.ts`.
3. For breaking storage changes, add a new Dexie version in `src/db/db.ts` or a migration helper and bump `schemaVersion`.
4. Update the preview UI in `BackupSettings.tsx` if useful.

### Add a new UI primitive or theme token

- Primitives live in `src/components/ui/`. Use `cn()` from `src/lib/utils.ts` and Tailwind tokens defined in `src/styles/globals.css`. Avoid hard-coded colours where a semantic token exists so dark mode works.
- Add design tokens under `:root` and `.dark` in `globals.css`, then expose them via `@theme inline`.

### Coding conventions

- TypeScript strict mode; avoid `any` unless interacting with third-party generics.
- Keep `src/domain/` pure (no React, no Dexie, no DOM) so it remains trivially testable.
- All ledger mutations go through `src/db/ledgerRepository.ts` — do not write directly to `db.events` elsewhere.
- Never add edit/delete operations for ledger events. Corrections and voids must be appended as events with comments.
- Use semantic Tailwind tokens and responsive classes (`sm:`, `md:`, `lg:`); test mobile (`390px`) and desktop.
- Add tests for new pure logic and run `npm test && npm run build` before opening a PR.

---

## 🧪 Testing

```bash
npm test
```

Current tests cover:

- **Ledger projection**: overtime starts only after shift completion, break pausing, simultaneous projects, missing punch-out/superseded sessions, break auto-close, corrections using latest event while preserving the original, voids, cross-day correction, project shift updates.
- **Notifications**: every registered definition fires under the correct conditions with stable dedupe keys.
- **Repository guards**: mandatory comments for manual punches, corrections, and voids.
- **Backup**: valid parse/summary, invalid JSON/schema rejection.
- **Legacy migration**: decrypts old v1 data, converts to deterministic events, preserves old keys.
- **Time helpers**: clock/duration formatting and `datetime-local` round-trips.

---

## ⚠️ Known Limitations

- **Local-only / single browser profile** — data lives in the browser's IndexedDB on the current device. Use Export/Import to move or merge data between devices. Clearing site data deletes local data, so keep JSON backups.
- **Closed-app notifications** — service workers cannot be woken at precise times by a local-only app. Shift/overtime notifications are best-effort while the app is running (open tab or installed PWA in background). True closed-app push would require a small backend with Web Push.
- **Shift-start notifications require a schedule** — configure working days and a start time per project in the project form.
- **No backend sync** — imports merge deterministically by event id and `recordedAt`; there is no real-time sync or conflict UI.
- **Legacy encryption** — v1 data was AES-encrypted with a hardcoded key; the new app stores data in plain IndexedDB locally. No data leaves the device.

---

## 🤝 Contributing

Pull requests and feature suggestions are welcome! For major changes, please open an issue first to discuss your idea.

1. Fork the repo and create a branch: `git checkout -b feature/my-feature`.
2. Follow the architecture and "How to Add New Features" guides above.
3. Run `npm test` and `npm run build` to verify everything passes.
4. Open a pull request describing the change and screenshots for UI updates.

## 🙏 Appreciation

Thank you for checking out Attendance Log! This project was crafted with care to make tracking time across multiple projects simple, transparent, and auditable — with an immutable ledger and a modern, offline-first experience.

If you found this useful, feel free to ⭐️ star the repo and share it with others in the community.

## 👨‍💻 About the Author

Built and maintained by Bhagyesh Jahangirpuria.

- 🌐 Website: https://ibhagyesh.com
- 🔗 LinkedIn: https://in.linkedin.com/in/ibhagyesh

**Feel free to connect for collaborations, feedback, or consulting!**

---

<div align="center">

**Made with ❤️ for the community**

If Attendance Log helped you keep better track of your time, I'd love to hear about it!

</div>
