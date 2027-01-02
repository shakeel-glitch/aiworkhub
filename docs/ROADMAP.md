# AIWorkHub product roadmap

Last reconciled: 2027-01-02. This roadmap is based on the inspected source tree, package scripts, open issue #4, and open draft PRs #3, #5, #6, and #7. Draft PR contents are proposals, not shipped behaviour.

## P0 — Establish trustworthy role workflows

1. **Role and identity correctness**
   - Finish reviewing PR #7: role changes should show pending/success/failure truthfully; new accounts must not default to Admin; Trainer workspace identity must come from the authenticated user.
   - Verify role transitions against the current auth/profile authority and the deployed Firestore rules before changing production configuration.
   - Acceptance: a failed role write leaves the displayed role unchanged and shows an actionable error; non-admin users cannot provision themselves as Admin.

2. **Truthful candidate and operational data**
   - Review PR #7's removal of fabricated candidate fields, synthetic dossier downloads, placeholder identity, and hardcoded telemetry.
   - Extend the same principle to remaining Trainer, Recruiter, and Admin screens: show source-backed values, explicit empty states, or unavailable states.
   - Acceptance: no sample value is presented as a real candidate attribute, live count, scheduler state, or operational metric.

3. **Application lifecycle**
   - Trace apply, recruiter review, shortlist, interview, acceptance/rejection, and Trainer status views end to end.
   - Add focused tests for state transitions and failure paths before expanding the workflow.
   - Acceptance: both sides see consistent persisted application status; failed writes are not reported as successful.

## P1 — Improve job discovery and repeat use

1. **Explainable job search** — issue #4 and draft PR #5.
   - Validate typo tolerance, metadata indexing, phrase ranking, deterministic empty-query behaviour, and filter-before-ranking semantics.
   - Keep short-token matching conservative and preserve external apply links.
   - Acceptance criteria are recorded in [issue #4](https://github.com/shakeel-glitch/aiworkhub/issues/4).

2. **Saved searches** — draft PR #6.
   - Review browser-local persistence, malformed-storage handling, and save/load/rename/delete behaviour.
   - Make the device-local scope explicit in the UI; do not imply cross-device sync.
   - Acceptance: saved search state restores its query and supported filters without affecting individual saved-job bookmarks.

3. **Listing freshness and provenance**
   - Keep source identity, canonical application URL, expiry, and published compensation provenance visible and accurate.
   - Distinguish a source directory from a verified open requisition.
   - Acceptance: expired or unverified records are not presented as open, and compensation is shown only when published by the source.

## P2 — Admin operations and maintainability

- Define measurable meanings and provenance for crawler/scheduler telemetry before presenting performance claims.
- Add focused coverage for role authority, application transitions, external-job expiry, and failure/empty states.
- Document local-cache versus Firestore behaviour for each user-facing write path.
- Expand the root README with setup, environment-variable names (never values), local development, tests, and deployment ownership.
- Keep deployment configuration changes separate from product feature work; no production deployment or configuration mutation is part of this roadmap.

## Active review queue (observed 2027-01-02)

| Item | State | Next action |
|---|---|---|
| [PR #7](https://github.com/shakeel-glitch/aiworkhub/pull/7) — role management and truthful dashboard data | Open, draft | Review full diff and run CI/typecheck/build before marking ready |
| [PR #6](https://github.com/shakeel-glitch/aiworkhub/pull/6) — saved job searches | Open, draft | Review persistence and UI behaviour; verify tests |
| [PR #5](https://github.com/shakeel-glitch/aiworkhub/pull/5) — search relevance and typo tolerance | Open, draft | Verify against issue #4 and run full checks |
| [PR #3](https://github.com/shakeel-glitch/aiworkhub/pull/3) — duplicate auto-apply prevention | Open, draft | Review cloud duplicate-check failure handling and regression tests |

Do not create duplicate PRs for these existing workstreams. No PR was merged during this documentation pass.
