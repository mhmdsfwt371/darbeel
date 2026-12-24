# Tenant isolation emulator candidate — DO NOT DEPLOY

The actual synthetic Firestore emulator run found baseline **2/9 pass, 7/9 fail**. Narrow membership rules improved to **7/9 pass**, then a separate role/legacy candidate passed **19/19 synthetic cases** (original 9 + 4 membership/claim/creator controls + 6 role/legacy controls). See `tenant-isolation-emulator-evidence.json` for exact original/candidate blob IDs, dependency versions and log checksums. No production access, merge, permission change, customer data or real record migration/deletion occurred.

The current tested rules blob is dbcd00f58e145bad099cc62416ada0968b34bc9a. Do not deploy this candidate in isolation. It intentionally requires an active account and a dedicated server-issued `project_admin` custom claim for membership and role/provisioning writes; never grant that claim based on client data. Normal members may read scoped project records; a member engineer may edit metadata without changing membership. Query by UID membership; no name/rank/empty-team bypass. Established limited self-password flag updates and inactive low-privilege signup are preserved. The old pending-invite activation path requires a replacement controlled by trusted server provisioning. Only the observed legacy global `recs` collection is quarantined: a trusted migration reader may inspect it, all client writes/deletes are denied. No migration is implemented; the existing classic main path and other global collections need a reviewed migration, compatibility and privacy plan.

## Reproduce isolated tests

Use a clean isolated copy of candidate `firestore.rules`, `firebase.release-test.json`, and the three emulator test files. The exact tested environment: Node 24.24.0, OpenJDK 21.0.13.1, firebase-tools 15.40.0, Firebase JS 13.0.0, @firebase/rules-unit-testing 6.0.0 and Firestore emulator 1.22.0. CLI 16 requires Java 25; the isolated dependency lock checksum is 68fefe9861eb6c240e9d794f73e3cd577676de49a064287510d099a04cadfbd7. Use a dedicated empty HOME/config with no Firebase credentials. Do not connect a real Firebase project. Provision approved pinned public npm dependencies in the isolated folder, not the application package.

```sh
# In a separate, nonproduction lab using the exact tested dependency lock and tool versions:
node --test tests/strict-commercial-readiness.test.cjs
./node_modules/.bin/firebase emulators:exec --non-interactive --only firestore --project demo-darbeel-release-gate --config firebase.release-test.json "node --test --test-concurrency=1 tests/tenant-isolation.emulator.test.cjs tests/candidate-membership-controls.test.cjs tests/candidate-role-legacy.test.cjs"
```

Tests reject any non-loopback Firebase endpoint. Test fixture records are fictional and intentionally cleared between tests only in the demo emulator. The gate program and this branch do not touch the live service.

## Still blocked for commercial release

Actual server-managed custom-claim issuance and tenant rights; compatible client-side scoped query and cache/revocation; replacement of legacy pending-invite activation and classic/global main paths, full global collection privacy review; atomic project plus child creation; finance and append-only log/closed-project tests; canonical generated build, parity, mobile/PWA offline/reconnect/device and approved export; independent security/privacy/rights review and customer acceptance. The strict commercial release gate remains blocked, do not sign 100% until these pass.

## Client project-index compatibility candidate (later, still not deployable)

After the rules-only emulator evidence, the isolated branch now also scopes configured-cloud project listing by the authenticated Firebase UID and uses `get({ source:'server' })` instead of an unfiltered cloud list. Only a server-issued `project_admin === true` token claim requests the admin listing; normal role/rank/name/empty-team do not. Legacy standalone local demo behavior is preserved and is not claimed as tenant-secure. The cloud index is memory-only, never reads/writes the shared persistent `drb.prjs` index, rejects local SDK fallback for a configured cloud backend, clears on UID mismatch/switch during index access and explicit sign-out, discards late responses and fails closed on server error. This is list metadata only, not full app cache isolation.

Actual patched project and sign-out source functions passed **12/12 synthetic Node VM tests**, and both JavaScript files pass syntax checking. To rerun: `node --test tests/project-index-scope.test.cjs`. See `project-index-scope-evidence.json` for tested file/blob IDs, log checksum and exact limits. Atomic `prjCreate` body is byte-identical to the baseline; the `prjSave` business logic is unchanged except the shared index persistence call; no creation/finance behavior is claimed verified. The rule emulator suite remains 19/19 for the exact rules candidate.

**Do not ship this source patch as a complete application.** Canonical generated assets and mirror were not rebuilt; full active profile/persistent IndexedDB/project-record cache/startup-before-auth and global collection data boundaries, auth-event-driven UI/token revocation/offline reconnect and existing private classic paths remain to be designed and device-tested. Canonical main continued evolving independently; merge/rebase and retest only through a deliberate full-checkout review, never directly deploy this stale isolated branch.
