# Darbeel commercial readiness gate

Status: **NOT READY for shared multi-customer cloud deployment** until the following staged verification gates pass. This document and the static guard do not alter Firestore rules, production data, user permissions, customer scope, licensing, or existing deployment. Darbeel remains a private offline-first pilot candidate. The canonical source is `darbeel`; `darbeel-site` is a generated artifact mirror, not a separately maintained source.

## Hybrid product direction

Offer an evidence-based Project Readiness & Handover Pack for an authorized, offline or dedicated-customer pilot (RaaS) and later a customer-controlled workspace subscription (SaaS). Hybrid adds recurring evidence reviews to platform access. The report's acceptance is evidence quality, not certification of site readiness, authority approval, revenue, or guaranteed outcomes.

## Run the known-pattern guard

```sh
node --test tests/commercial-readiness-gate.test.cjs
node tests/commercial-readiness-gate.cjs
```

The second command intentionally fails when a known legacy broad-access pattern is present. Absence of a literal pattern is **not** a security pass. No automated deployment or dependency installation is implied. Run against the canonical source and record the tested commit.

## Staged remediation, in order

1. Define the actual tenant model and rights: one dedicated project per customer is safer for first paid pilots; no shared tenant data. Create approved migration, backup and rollback.
2. Define project access by explicit UID membership (empty teams deny) and a server-managed trusted admin claim, not a user-editable role document or arbitrary rank. Harden role provisioning and ensure membership-changing writes are separately authorized.
3. Ship query and rules changes together. Non-admin cloud queries must be constrained by UID membership. Initialize creator membership in the project create transaction; same-batch child creation requires validating the resulting project with getAfter. Preserve project-specific finance restrictions, append-only logs, closed-project controls. Never treat client UI filtering as security.
4. Isolate local caches by authenticated identity and project. On sign-out or permission revocation, block stale data from display and clear/reconcile authorized caches. Migrate or isolate legacy global main paths without deleting data blindly.
5. Validate Firestore rules in a synthetic Firebase Emulator project using two projects and at least two users. Never test permission changes against production or use real customer identifiers.
6. Review generated artifact parity, build/check, PWA offline/reconnect, mobile and acceptance pack; document exact source commit and release artifact checksum, rollback, privacy/retention and customer authorization.

## Required emulator and UI acceptance matrix

- Unauthenticated/inactive accounts denied; user A can read/list only project A via authorized query; A denied B and empty-team project metadata/records.
- Unfiltered collection list denied for normal user. User-editable role, rank and guessed UID cannot elevate access; authorized explicit trusted admin only.
- Authorized project settings edit allowed as designed, unauthorized membership edits denied; user cannot add itself to another project.
- Finance and approval permissions retained; nonmember denied finance data, append-only log and closed-project protections remain.
- Project creation with explicit creator membership and valid same-batch child records succeeds; missing team/spoofed UID fails atomically. Handle batch limits.
- Switch projects, change users and revoke access across offline/reconnect and shared browser; no stale display or read/write outside current membership. Legacy main path cannot expose other customer records.
- Run product build/check and compare generated artifact against canonical release; verify plan → survey → installation → handover → evaluation and approved export in a synthetic fixture.

Only after all gates are validated should a real customer pilot or shared SaaS be offered. The static gate is a blocker detector, never a substitute for those tests.
