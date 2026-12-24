# Darbeel permissions

Branch `claude/darbeel-records-money`, on top of main `98aa0ce`. The rules are not deployed anywhere: connecting a cloud database is the last step. The role table comes from the owner's earlier survey system; what follows is what was changed to separate projects and people.

| Question | Answer in the rules |
|---|---|
| Who gets into a project | Its team only. A colleague from the same company who is not on the team does not |
| What decides a right | The person's role, then the project's own table `projects/{id}/settings/perms`: read, write, approve, delete per collection and role |
| Custom roles | Defined once by the owner in `settings/roles`; each works as the role it is built on, with its own line in the table |
| A technician's records | They change what they made, or what a task assigns to them, until it is approved. A maintenance log can only grow |
| Approval | Its own right, separate from writing. A buyer cannot approve above the project's limit |
| The client | Reads the work. No phones, chat, attendance, money or internal registers. Can leave a verdict, answer an approved visit, propose a point |
| Changing someone's role | An engineer or admin, for people below them in the same organisation. Never themselves, never someone at or above their level, never a role above their own. A custom role counts at least as high as the role it is built on |
| What no table opens | Log lines, phones for the client, accounts and invitations, connection secrets, a closed project |

## Known limits
- Assignment goes by the person's name, as in the app. Two people with the same name on one team could edit each other's assigned tasks, so names must be unique in a team.
- The team list itself is changed by the owner only.
- The app still shows a technician the edit button on a colleague's record; the save is refused.
- The first project's older top-level collections keep the earlier rules.

## Records and money, same branch
The registers for changes, non-conformities, incidents and payment certificates used a record's place in the list as its number, while the list is sorted newest first. In version `98aa0ce`, approving the third certificate wrote over the first. Each record now keeps its own document and number. Cancelled certificates leave the totals, the budget page shows the pending amount instead of 0, and only an approving role approves or pays.

## Tests (invented people and figures)

    firebase emulators:exec --only firestore ... "node --test --test-concurrency=1 tests/*.emulator.test.cjs tests/candidate-*.test.cjs"     42/42
    firebase emulators:exec --only firestore,auth ... "node tests/app-cloud.e2e.cjs ."                                                        8/8
    node --test tests/finance.test.cjs                                                                                                      9/9 (98aa0ce: 2/9)
    node --test tests/project-index-scope.test.cjs tests/strict-commercial-readiness.test.cjs                                              24/24
