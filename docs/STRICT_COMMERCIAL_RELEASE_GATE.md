# Darbeel strict commercial release gate

**Current release: BLOCKED.** The existing foundation/commercial-readiness-gate branch diverged from canonical main. This branch is pinned to main's reviewed source commit 08cf780084d28a68d32df55c4e2d9ce0cf57e14b, and adds tests/evidence gates only. It does not change deployed rules, data, user permissions or customer rights.

## Known current evidence

- The exact pinned Firestore rules and two relevant project source blobs show six known unsafe patterns: broad project metadata, empty-team access, rank bypass, unfiltered project collection listing, local empty-team access and legacy main/global path.
- See commercial-readiness-status.json for the source blob IDs, PASS/FAIL/BLOCKED matrix and current tooling limitations.
- Strict gate utility tests are synthetic safety tests, not Firestore security, product build or customer acceptance. The local emulator test targets have not been executed because Java, Firebase CLI/emulator cache and rules-unit-testing/firebase dependencies/full checkout are not available. The repository has no validated Firebase emulator config/lockfile from the prior snapshot; the isolated test config is included here. Do not deploy it.
- No verified customer production readiness, billing, licenses, sales or income.

## Reproducible checks (no external calls by strict gate)

From a clean canonical checkout:

    node --test tests/strict-commercial-readiness.test.cjs
    node tests/strict-commercial-readiness.cjs
    node tests/strict-commercial-readiness.cjs --receipts release-evidence/manifest.json

Exit 0 means all required evidence gates structurally validated and no known static pattern remained; exit 1 means release blocked/failed; exit 2 means invalid checkout/evidence. The strict gate refuses dirty tracked source, prevents path traversal/symlink evidence, and requires exact tested commit, unique check IDs, expected producer, reviewed evidence and matching SHA256. It does not execute any command from a receipt. A structurally valid evidence receipt is not a cryptographic signature or proof of test authenticity; an independent reviewer must verify provenance before acceptance. Never fabricate a receipt or treat the synthetic utility test example as actual evidence.

For each mandatory test, record a separate exact-commit JSON artifact in release-evidence/ containing:

    {"source_commit":"<40 hex Git commit>","check_id":"<mandatory gate ID>","producer":"<expected producer from gate>","status":"PASS or FAIL","test_case_ids":["actual test case IDs"],"summary":"Observed result, no secrets","verification":"independently_reviewed"}

An associated array item in manifest.json must include source_commit, check_id, producer, status, executed_at (ISO), artifact (path under release-evidence/), sha256 (exact raw file SHA256), reviewed=true (independent reviewer). Missing, stale, unreviewed or malformed receipts remain BLOCKED. Do not commit private test logs/credentials/customer details to GitHub.

## Firebase emulator targets (requires separately authorised local dev-tool provisioning)

Before execution, provision a local compatible JDK, a reviewed pinned Firebase CLI, firebase JS SDK and @firebase/rules-unit-testing dependencies, and create/commit a reviewed lockfile. Do not connect a production Firebase project or use real customer data. Use demo-darbeel-release-gate only.

    node --check tests/tenant-isolation.emulator.test.cjs
    ./node_modules/.bin/firebase emulators:exec --only firestore --project demo-darbeel-release-gate --config firebase.release-test.json "node --test tests/tenant-isolation.emulator.test.cjs"

On Windows PowerShell use .\node_modules\.bin\firebase.cmd instead. The test aborts unless FIRESTORE_EMULATOR_HOST is 127.0.0.1:8080 or localhost:8080 and hardcodes a demo project and synthetic IDs. No dependency install, emulator download or live test was performed here. The suite expresses nine target behaviors; expect baseline failures until coordinated remediation. Never weaken access rules or tests to get a green status.

## Remediation and independent release review

1. Establish authorised tenant/customer data boundaries, private asset rights and dedicated pilot architecture. Define server-trusted role provisioning and explicit per-project UID membership.
2. Update project metadata, child records, privileged role writes and membership writes together; matched constrained client queries; project creation/creator membership must be atomic with explicit rules and reviewed getAfter logic where needed. Preserve finance approvals, append-only logs and closed-project protections.
3. Migrate/isolate the legacy main/global paths and per-identity local cache; revocation, logout, account switch, offline/reconnect must never expose a previous customer's records.
4. Run the synthetic emulator suite and add separate finance/log/closed and atomic creation suite for the now-approved policy. Run canonical build/check from pinned dependencies; validate artifact SHA parity, mobile/PWA workflow and approved export, plus rollback and privacy/support/incident readiness.
5. Record real independently reviewed evidence for every mandatory gate. Only the owner can approve customer access and commercial terms after all gates pass and rights are verified. No merge, deployment or commercial commitment is implied by this branch.

The machine-readable historical snapshot is pinned to the original canonical source commit; every subsequent edit requires a new gate run against the exact new source commit.