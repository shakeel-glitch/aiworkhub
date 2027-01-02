# AIWorkHub engineering log

## Time ledger

| Asia/Kolkata date | Session | Minutes | Evidence / note |
|---|---|---:|---|
| 2027-01-02 | Repository inventory and documentation baseline | Not measured | GitHub API inspection only; runtime did not provide a reliable elapsed-work timer. |

**Budget rule:** 120 minutes maximum per Asia/Kolkata calendar day across all sessions. Do not infer time from the number of tool calls. Before a future session, reconcile this ledger with any additional recorded work; if elapsed time cannot be established, do not claim remaining budget.

## 2027-01-02 — Initial repository map and roadmap

### Repository identity and baseline

- Verified repository: `shakeel-glitch/aiworkhub` (public; default branch `main`; push permission reported).
- Baseline `main` commit: `57a9645f511f409e7d2ca66ee432a56e31add9b9` (2026-12-30, “Update Jenkinsfile”).
- Root README is only `# aiworkhub`.
- Existing design brief: `DESIGN.md`.
- Existing test file observed: `tests/publicBoards.test.mjs`.
- Package scripts include `test`, `typecheck`, `build`, and `check:bundle`.

### User story / documentation scope

As a contributor to AIWorkHub, I need a verified map of the product's role journeys, runtime boundaries, and validation commands, plus a prioritized roadmap that distinguishes merged behaviour from draft proposals, so future work can resume without duplicating existing PRs or making unsupported product claims.

### Changes in this pass

- Added `docs/PROJECT_MAP.md` with verified entry points, role journeys, data boundaries, and commands.
- Added `docs/ROADMAP.md` with role-workflow, truthful-data, application lifecycle, search, saved-search, and provenance priorities.
- Recorded active draft PRs #3, #5, #6, and #7; no duplicate PR was opened.
- No application source code, production records, Firebase configuration, secrets, Jenkins configuration, or deployment resources were changed.

### Validation and limitations

- Repository metadata, recursive tree, package manifest, selected source files, issue #4, and PR metadata/diffs were inspected through connected GitHub read operations.
- No local checkout or terminal-backed repository workspace was available in this run. Therefore `npm test`, `npm run typecheck`, `npm run build`, and browser checks were **not run**.
- No Preview deployment status was verified.
- No code commit or PR was created as part of this pass.

### Decisions

- Treat open draft PRs as unmerged proposals until their head branches pass current checks and review.
- Keep Trainer/worker and Recruiter/company naming differences explicit until terminology is normalized in the product.
- Do not represent browser-local caches as equivalent to confirmed Firestore persistence.
- No production data cleanup, migration, deployment, or Vercel setting change.

### Next task

Review PR #7 end-to-end against current `main`, especially role provisioning, authenticated Trainer identity, scheduler status loading, and candidate-data empty states. Then run the focused test suite, typecheck, and build in a verified local checkout or CI. Only after validation should a coherent fix be committed or the draft PR be marked ready.
