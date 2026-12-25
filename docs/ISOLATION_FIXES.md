# Darbeel isolation fixes

Branch `claude/darbeel-isolation-fixes`: the isolation candidate `6cdcc88` merged with main `0424c40`, plus the changes below. The app is published as a demo without a cloud. The rules are not deployed anywhere.

## What changed

| Before | Now |
|---|---|
| Owner access followed the email `admin@darbeel.local` | It follows the server claim `project_admin`, in the rules and in the app |
| Any active account could read the first project's top-level records | Only accounts whose `org` is `main` |
| Any active account could list everyone's names and phones | Only people of the same `org` |
| The general `settings` rule could overwrite `bridge`, `contacts`, `cotel`, `tafappr`, `camappr` | The named rules decide |
| A closed project's records could be deleted | Read-only until reopened |
| Creating a project in a real cloud always failed, for two reasons: its first records were checked before the project existed, and it holds a list inside a list | Created in one batch, or not at all |
| Project data stayed on the device after sign-out or a change of account | Cleared, keeping only language and theme |
| A removed member kept the copy | Cleared at the next successful connection |
| The offline copy's name did not follow the build | `build.mjs` names `sw.js` and `app-office.js` by content, so a returning visitor gets the matching new pair, and a rollback works |
| The demo said "all arrived" and "49 waiting" together, and 7% against 8% | One count and one rounding |

## Run the tests (fictional data, this computer only)

Tested with Node 22.24, Java 21, firebase-tools 14.27.0, @firebase/rules-unit-testing, firebase, jsdom 24 and fake-indexeddb, installed in a separate folder.

    firebase emulators:exec --only firestore --project demo-darbeel-release-gate --config firebase.release-test.json "node --test --test-concurrency=1 tests/*.emulator.test.cjs tests/candidate-*.test.cjs"
    firebase emulators:exec --only firestore,auth --project demo-darbeel-release-gate --config firebase.e2e-test.json "node tests/app-cloud.e2e.cjs ."
    node --test tests/project-index-scope.test.cjs tests/strict-commercial-readiness.test.cjs

    OLD=<previous public copy> NEW=<this folder> node --test tests/update-rollback.test.cjs

Since 25 December 2026 these run on GitHub at every push (`.github/workflows/tests.yml`): 42 of 42 access rule tests and 8 of 8 with the real app on an emulated cloud at d402f71. The three patterns the strict check still names are in the standalone demo; the server refuses each of them (tests: empty team, unfiltered listing, first project's records).

Earlier results at 98aa0ce: 33/33, 7/7, 24/24, 1/1. The same 33 tests on the rules of `6cdcc88` give 26 passes and 7 failures. The app test loads the built page and its own cloud library in a simulated browser, not in a real one.

## Before a real cloud is connected

1. Issue `project_admin` from a server, and give every account a user record with `org`. An account without `org` reaches only its own record and its projects.
2. Fill `PV.FB_CFG`, name the cloud hosts in `PV.NET_ALLOW`, and add them to the page's `connect-src`. Without that the app blocks its own sign-in.
3. Invitations: a server has to activate them. A new sign-up can only create an inactive `tech`.
4. The old `recs` collection stays closed to everyone but the owner, so the first project's survey records need moving first.
5. Build with the two development packages of `package.json` only. `terser` is not one of them: with it, `build.mjs` produces a different, smaller file and `--check` fails.

## Not covered

Real browsers and phones, offline work on a device, load, and an independent security review.
