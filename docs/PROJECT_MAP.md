# AIWorkHub project map

Last verified: 2027-01-02 against `main` at `57a9645f511f409e7d2ca66ee432a56e31add9b9`.

## Product shape

AIWorkHub is a React/TypeScript web application for AI-work discovery and employer posting. Its visible role areas are Trainer (internally called worker in several types and functions), Recruiter (company), and Admin. The app also includes job discovery, applications, interviews, an Academy, and external career-board listings.

## Runtime and entry points

- `src/main.tsx` — browser entry point.
- `src/App.tsx` — providers, shared shell, route table, lazy-loaded pages, native bridge initialization, and public-job refresh listener.
- `src/pages/` — route-level experiences. Key pages include `FindJobs.tsx`, `BecomeTrainer.tsx`, `HireTrainers.tsx`, `Dashboard.tsx`, and `JobDetail.tsx`.
- `src/components/` — shared UI and workflow components, including application, auto-apply, ingestion, interview, profile, and site-shell components.
- `src/contexts/AuthContext.tsx` — Firebase auth lifecycle and user-profile loading.
- `src/lib/` — data access, integrations, discovery, crawler, intelligence, role authority, and platform services.
- `src/data/` — product catalogue and external-job source/catalog data.
- `server.js`, `plugins/` — Node server and public-board integration code (see the relevant files before changing runtime behaviour).
- `tests/` — Node test files. At this revision, `tests/publicBoards.test.mjs` is present.
- `android/` — Capacitor Android wrapper.
- `firebase.json`, `firestore.rules`, `firestore.indexes.json` — Firebase Hosting and Firestore configuration.

## Main user journeys

### Trainer

1. Register or sign in through the Auth route and Firebase Authentication.
2. Browse internal projects and external jobs through `FindJobs`.
3. Open a job detail, apply to internal roles, or follow the canonical external application URL.
4. Review applications and profile information in the Trainer dashboard.

### Recruiter

1. Register or sign in as a company account.
2. Publish a role through the recruiter-facing workflow.
3. Review applications and candidate-submitted information.
4. Shortlist, schedule interviews, and update application status.

### Admin

1. Sign in with an account resolved as an administrator by the configured-admin logic.
2. Use the Admin dashboard for user/role administration, listing/source operations, and operational views.
3. Treat telemetry as unavailable until it is returned by its source; do not substitute illustrative values for operational data.

## Data and integration boundaries

- Firebase Authentication supplies the signed-in identity; `AuthContext` loads the corresponding profile.
- `src/lib/db.ts` owns Firestore-backed profiles, projects, applications, and related records. Some functions also maintain browser-local caches or fallbacks; verify each operation's cloud/local semantics before relying on it.
- `src/lib/externalJobs.ts` combines the persistent local catalog, public-board API results, and Firestore external-job records, then applies listing filters. Public-board refresh is initiated by the app and has a 10-minute browser interval.
- `src/lib/firebase.ts` initializes Firebase services from application configuration.
- `src/lib/oktaService.ts`, `src/lib/slackService.ts`, and `src/lib/emailService.ts` contain integration surfaces; verify provider configuration and actual connection state before claiming an integration is live.
- `firebase.json` configures Hosting rewrites and Firestore rules/index files.
- `Jenkinsfile` defines install, test, typecheck, build, and a gated VPS deployment stage on `main`. Do not alter or trigger production deployment as part of this work.

## Build and validation commands

From `package.json`:

- `npm test` — Node test suite.
- `npm run typecheck` — TypeScript no-emit check.
- `npm run build` — typecheck followed by Vite production build.
- `npm run check:bundle` — bundle check.

No local execution of these commands is claimed by this map update.

## Known documentation gaps

- Root `README.md` currently contains only the project heading.
- No previous `docs/PROJECT_MAP.md`, `docs/ROADMAP.md`, or `docs/ENGINEERING_LOG.md` existed on the inspected default branch.
- The source tree contains large role and dashboard modules; use narrow, test-backed changes rather than broad rewrites.
