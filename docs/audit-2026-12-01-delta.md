# Delta audit: December 1, 2026

A follow-up to the comprehensive audit of October 4, 2026 (`docs/audit-2026-10-04.md` on
branch `claude/audit-2026-10-04` until 2026-12-06, now on `master`), written two days before Blizzard's 12.2 "Eclipse" PTR
opens. It answers three questions: what happened to each October finding, what is wrong in
the code that landed since, and what state the data sources are in. It is read-only. Nothing
in the tracker was changed.

## Overall assessment

The tracker is healthy today. The suite is green on the audited commit (688 tests, 684 pass,
0 fail, 4 expected skips, UI invariants ran), the 12.1.7 launch landed, and the published
numbers were not found wrong anywhere in this pass.

The October audit's launch items were done. Its hardening release mostly was not:

| State of the 82 October findings (F0 to F81) | Count |
|---|---:|
| Closed | 18 |
| Partial | 6 |
| Open | 48 |
| Moot (gear explorer removed, preview lane retired) | 10 |

Of the 48 open, three are being fixed in other sessions now (F8, F34, F36) and one partial
is too (F76). The Eclipse runbook (`docs/122-ptr-cycle-runbook.md`) already owns those and
they are not re-examined here.

Six things need attention before or shortly after the cycle opens. Two have dates.

## Scope and method

- **Baseline:** `5c1c644` (`origin/master`, December 1). Two commits landed while the audit
  ran and are outside it: `a140b5e` (#129, creator framing) and `7222d46` (a nightly re-run).
- **Disposition:** every October finding was re-read against current code, data and
  workflows. Statuses rest on the code, not on commit messages or `CLAUDE.md`.
- **New code:** an independent review of the gate, collector and workflow code that landed
  between `07e17c6` and the baseline (165 commits, 71 files under `src`, `test`, `.github`,
  the skills and `CLAUDE.md`).
- **Sources:** `check-refresh --age` and the December 2 manifest, read directly.
- **Out of scope by decision:** the forecast model (v14 is decided and in flight; the next
  evidence is the 12.2 grade) and presentation, which is better audited on a cycle-open
  build once the F8 fix lands, because the PTR-era surfaces have not rendered since
  August 18.
- Four sub-agents did the first reading. Every item in "Act on these" below was then
  re-run or re-read by the author. Items checked only by a sub-agent say so.

## Act on these

### N1. A test fails the nightly publish from about December 25 (was F7, never fixed)

`test/freeze-season.test.mjs:164-209` copies `.git` and walks real history to find the
newest commit that verified a source at Season 1. `src/freeze-season.mjs:38` caps the walk
at 500 first-parent commits.

| Source and bracket | Walk depth today | Margin to 500 |
|---|---:|---:|
| Wowhead raid / M+ | 450 | 50 |
| Icy Veins raid / M+ (the test's subject) | 432 | 68 |
| Method raid / M+ | 402 | 98 |
| Archon raid / M+ | 306 / 346 | 194 / 154 |

History grew 165 first-parent commits in 58 days (2.84 a day), so the test's subject reaches
the cap in about 24 days. The Eclipse PRs will speed that up. CI skips this test (shallow
clone), so the first failure appears in the publish job's `npm test`, and every nightly
after it fails until someone fixes the test. October projected November 30 to December 18;
the measured date is now about **December 25**.

A second tripwire sits in the same file. `:211-217` asserts that no commit in the last 50
verifies Wowhead's raid pages at "s3". That is true only until a nightly records them at
s3, which becomes possible once the runbook's open commit adds "s3" to `seasonOrder`.
Wowhead flipped nine days early last season. The night after it does, this assertion fails
in the publish gate. Read from the test and `lastSeasonVerifiedCommit`; not executed.

**Fix:** one test-only PR. Give the split test a synthetic mini-repository (the pattern
already used near `:224`), and point the "refuses to guess" test at a season id that can
never exist. Land it before December 20.

**Status:** PR #133 makes this change (opened December 1, after this audit).

### N2. The churn gate's season exemption can be bought and returned (new)

`checkSourceChurn` exempts a source and bracket whose `seasonVerified` advanced that night
(`src/check-refresh.mjs:884-895`). `seasonVerified` is agent-writable and has no ratchet
(F27, still open). Replayed with "s3" added to the season order:

- **Night 1:** rewrite a whole list and move one page from s2 to s3. Result: 0 errors, the
  note reads "exempt". Tried on Method raid (40 letters changed, 29 by two steps), Icy Veins
  raid (40/32) and Wowhead M+ (40/35).
- **Night 2:** set the label back to s2 and leave the letters alone. Result: 0 errors, and
  the rewritten list is back in the live consensus.

Night 1 also makes `freeze-season` write a permanent Season 2 record for that outlet into
the append-only `data/season-final.json`, which the real Season 3 freeze would then keep.
The honest version of the same shape is a wrong era-verify: it passes as exempt, and the
night that corrects it is the one the gate blocks.

Today the route is closed, because "s3" is not a known season and fails validation. It opens
the day the open commit adds it.

**Fix:** land the F27 ratchet (a backward or deleted `seasonVerified` is an error with its
own human ack) in or before the open commit. That closes this without touching the
exemption.

**Status:** PR #134 adds the ratchet (opened December 1, after this audit). It differs from
the fix above in one way: it takes no ack. A committed label that is wrong is corrected by a
person in a reviewed commit to `data/sources.json`.

### N3. Two classifier misreads re-arm with the cycle (F38, F40)

The outlook tally is dormant behind the frozen forecast. It resumes the day `PHASES.ptr` is
set and can shift a projection by up to ±10. Neither fix is in the runbook's prerequisite
list.

- **F40:** "(was N)" pairs with the wrong number. Four crafted lines classify a buff as a
  nerf, for example "Starfall damage increased to 60% at talent rank 2 (was 40%)".
- **F38:** 8 real feed sentences beginning "Resolved an issue" or "Corrected an issue" vote
  as buffs or nerfs; `BUGFIX_MARK` (`src/render.mjs:254`) does not know the phrasing.

**Fix:** extend `BUGFIX_MARK`, bind the comparison to the number nearest "to", "now" or
"(was", add the probes and the 8 sentences as fixtures. This touches `src/render.mjs`, which
the F8 session is editing, so it should follow that PR or ride in it.

### N4. Three gate gaps matter more now that the runners are blocked (F3, F18, F26)

Icy Veins, Wowhead and Archon were `blocked` on 18 of the 25 nightlies published since
November 1. Hard rule 1 says a blocked source keeps its stored data, and for letters that
rule is still prose. Replayed on the December 2 manifest, each of these gave 0 errors from
every gate:

- three Icy Veins raid letters changed under its `blocked` row (F3);
- +3% on 33 `archon-metrics` rows under their `blocked` row (F3);
- Method's page snapshots set to yesterday under a `success` row (F18);
- every outlet's `seasonVerified` regressed to s1, or Method's labels deleted (F27).

F26 (an inert agent edit to `community-overrides.json` is committed) is also unchanged.
The rule has never been broken. The churn gate added in October does work: an all-S rewrite
and a uniform one-step shift both fail.

**Fix:** one owner-reviewed gate PR: data and registry page fields equal to HEAD for
`blocked`, `unreachable`, `parse_error` and `skipped` rows; same-day dates for page success;
the overrides file in Gate 0's unchanged list.

### N5. The heartbeat no longer catches a single missed night (F17)

Nightly manifests now start between 15:55 and 23:42 UTC. With the heartbeat at 19:23 UTC and
a 26-hour limit, a miss the next day would have been caught after **6 of the last 29 days**
(October 28 to December 2). October measured 28 of 32. GitHub's late starts (3h40m to 13h36m
over the last 20 heartbeats, per a sub-agent) widen the real window, but that is luck.
Two consecutive misses are still always caught.

**Decision needed:** move the cron later, measure against the scheduled slot, or accept it
and correct `CLAUDE.md`. October recommended moving the cron. A miss is caught only when the
heartbeat runs more than two hours after the previous day's newest start (24 hours plus that
gap has to exceed the 26-hour limit), so with starts as late as 23:42 UTC the slot has to be
later than 01:42 UTC.

### N6. Two skill logs are close to the Read limit (F11 recurring)

| Log | Bytes | Share of 262,144 |
|---|---:|---:|
| `watch-creators/log.md` | 232,431 | 89% |
| `refresh-metrics/log.md` | 226,249 | 86% |
| `refresh-tiers/log.md` | 176,870 | 67% |
| `ptr-watch/log.md` | 174,965 | 67% |

Rotation is still warn-only above 200,000 bytes. The cycle's opening creator sweep writes
heavily to the largest log, and a log past the limit returns nothing to a Read.

**Fix:** prune both to their newest 20 entries before the open commit.

## New findings from the code review

Severity is the reviewer's, adjusted where the author re-checked.

| # | Sev. | Where | Finding | Checked |
|---|---|---|---|---|
| D1 | medium | `check-refresh.mjs:884-895` | N2 above | Re-run by author |
| D2 | medium | `validate.mjs:393`, `wcl-live.mjs:48-49`, `required-sources.json` | The leaderboard series hard-codes "S2" in the metric name, the validator regex and both `namePattern`s, and nothing retires rows across a zone change. At the Season 3 zone swap all 680 stored rows fail validation; once removed, the row floors (200 raid, 280 M+) fail every night until the new boards fill, which took weeks in Season 2. | Re-run by author |
| D3 | low | `nightly.yml:1052-1056` | The Pages deploy dispatch is a bare `gh workflow run` with no retry or confirmation, unlike the hardened Tests dispatch. One HTTP 5xx leaves the commit pushed, the site on yesterday's build, publish red and no digest posted (the digest step has no status function, so it is skipped). | Read by author |
| D4 | low | `freshness.yml:158-214`, `check-refresh.test.mjs` | The heartbeat's red-versus-warning shell is pinned by regex and a JS mirror, never executed in a test. The shell is correct today (15 scenarios run by the reviewer). One test checks inertness only while `LABEL_FLIP_DUE` is null, so it asserts nothing now. | Sub-agent only |
| D5 | low | `check-refresh.mjs:899-906` | `parseChurnAck` waives every `source:bracket` token anywhere in the ack text, including pairs named only as contrast in the reason. | Re-run by author |
| D6 | low | `check-refresh.mjs:928` | Arrivals and departures are not counted, and the row floors (60 of 80) leave room: null 20 letters one night, write 20 different ones the next, 0 counted. | Sub-agent only |
| D7 | low | `archon-capture.mjs:127, 461` | The capture reads the page's "Season N" cue but only prints it; it is never compared with `PHASES.liveSeason`. If Archon rebuilds for Season 3 first, the only guard is the skill's era-verify text. | Read by author |
| D8 | low | `freshness.yml:123-130`, `nightly.yml:1165` | The alert and digest issues are found by title search taking the first hit, in a public repository. Issue ordering was not tested. | Unverified |
| D9 | low | `digest.mjs` `md()` | `&` is not escaped, so an HTML entity in a video title might render as a mention. GitHub's rendering was not tested. | Unverified |

Reviewed and found sound: the churn limits and their calibration (fires once in 94 commits
since October 6, on an attended local run), the human-only acks, the thin-leaderboard
exemption, the zero-amount skip, `merge-failed`, partition retirement, the dispatched-run
alert, the Tests dispatch retry, the fingerprint parsing, dated acceptances, the label-flip
heartbeat, the 12.1.7 launch commit, digest escaping and the Archon capture's list selection.

Not reviewed: collector isolation and receipt code, transcript state signing,
`check-stable-metrics` and `check-official-notes` internals, and `src/render.mjs` beyond
the classifier.

## Data sources

Read from `check-refresh --age` and the December 2 manifest.

| Source | Stored date | Limit | What upstream shows |
|---|---|---:|---|
| `wowmeta` | 2026-09-15 (78 days) | 8 | See below |
| `simulationcraft` | 2026-11-18 (14 days) | 10 | Report Last-Modified November 18, same build hash. Upstream has not re-simmed in two weeks; the contract label still says it re-sims daily. |
| `method-published` | 2026-08-10 (114 days) | 45 | Raid page unchanged. Owner decision of November 29 keeps it; not re-raised. |
| `bloodmallet` | 2026-11-25 (7 days) | 8 | Not red yet. Every chart predates 12.1.7, so the hold keeps the pool. Red in about two days unless upstream re-sims. |

- **WoWMeta's date is wrong, not just old (F19, open).** Blood Death Knight's value was
  372.2 on October 4 and is 379.1 now, with `asOf` still 2026-09-15. The file's
  Last-Modified is October 20. So the data is about six weeks old and labelled eleven weeks
  old, and the contract label still quotes an August 11 freeze. Fix the date basis, or stop
  age-checking it as `archon-encounters` was today.
- **Three of four letter sources depend on one PC.** The local browser lane carried Icy
  Veins, Wowhead and Archon on 31 of the last 35 days (gaps November 7 to 9 and
  November 26). The page limit is 4 days. A week with the PC off turns the heartbeat red
  and freezes those letters. This is the standing cost of the walls, not a defect; it is
  worth a line in any holiday plan.
- **All four outlets are Season 2 verified in both brackets**, so the consensus is a full
  four-source mean today.

## October findings: disposition

Evidence is abbreviated. "In flight" means another session owns it under the Eclipse runbook.

### P1 and P2

| # | Finding | Status | Note |
|---|---|---|---|
| F0 | WCL secret public | Closed | Rotated and revoked October 25 per the owner's private notes; not re-probed. The repo still lacks the dated correction to `docs/audit-2026-07-24.md:545`. |
| F1 | Icy Veins hand-refresh only | Closed | In every local run's scope. The signed-receipt lane was not built. |
| F2 | Anomaly gate blind to one outlet | Closed | `checkSourceChurn`, 25/10, own ack. See N2 for its exemption. |
| F3 | Blocked source data can change | Open | N4 |
| F4 to F6 | Gearing | Moot | Explorer removed October 28 |
| F7 | freeze-season walk limit | Open | N1 |
| F8 | Cycle re-arms on 12.1 inputs | Open, in flight | Runbook Phase 1 |

### P3

| # | Finding | Status | Note |
|---|---|---|---|
| F9 | `LABEL_FLIP_DUE` null | Closed | |
| F10 | Scheduled task on launch day | Closed | |
| F11 | ptr-watch log near the Read gate | Closed, recurring | N6 |
| F12 | One bad WCL entry voids a cut | Closed | |
| F13 | Retained letters across 12.1.5 | Closed | Option (a) shipped |
| F14 | WCL refusal test stranded locally | Open | `ac5f9f7` still only on `diag/ci-red-2026-09-25`; its fixture predates Kith'ix |
| F15 | Bot-run failures email nobody | Closed | |
| F16 | Heartbeat standing noise | Closed | No acceptances remain; any stale key is a plain key |
| F17 | Heartbeat single-miss margin | Open | N5 |
| F18 | Page success on yesterday's fetch | Open | N4 |
| F19 | WoWMeta values newer than dates | Open | See Data sources |
| F20 | Footer dates trail data | Partial | Uses newest row, not the coverage date; no validator rule |
| F21 | Banner dates Archon by ancillary pages | Closed | |
| F22 | Method summary contradicts ratings | Open | Registry prose still says no S tier and no Vengeance |
| F23 | Digest notifies strangers | Closed | D9 is a possible residue |
| F24 | Agent env unscrubbed, transcripts public | Open | |
| F25 | Captions republished in plaintext | Open | |
| F26 | Inert overrides edit committed | Open | N4 |
| F27 | `seasonVerified` has no ratchet | Open | N2 |
| F28 | Deploy check omits `s1.html` | Open | `s2.html` joins it at the Season 3 flip |
| F29 to F31 | Gearing | Moot | |
| F32 | Row accessible name is the whole row | Open | |
| F33 | Phone column qualifiers fail contrast | Open | The label that names the patch on phones; do it in the presentation pass |
| F34 | v13 beaten by its own input | Open, in flight | v14 = D3 decided December 1 |
| F35 | Grade disclosure misattributes version change | Open | |
| F36 | Dummy Dome units bug | Open, in flight | Folded into v14 |
| F37 | Announced tuning shown as live | Open | More exposed once the live-only view shows live entries during a cycle |
| F38 | Bug-fix guard misses two phrasings | Open | N3 |
| F39 | Withdrawn preview renders first | Moot | Lane retired; code path unfixed if reused |
| F40 | "(was N)" pairs with the wrong number | Open | N3 |
| F41 | Supersession check covers 0 takes | Open | Still keyed on `PHASES.ptr` |
| F42 | Specs with no live-season take | Open | 3 now (Balance, Windwalker, Shadow), was 7; sub-agent's definition |
| F43 | Held transcript invisible in digest | Open | |
| F44 | Bracket scope is prose only | Open | A raid-only creator still holds a live M+ take |
| F45 | Parked September 23 run never landed | Open | 11 takes, none on master |
| F46 | `CLAUDE.md` size | Open | 129,909 bytes committed (134,076 in October); no split |
| F47 | Skill files size | Open | Four files total 158,254 bytes, up 16.5% |
| F48 | False claims in instructions | Partial | 3 of 4 examples still false; 2 of 17 further claims false |
| F49 | Agent loads 25 tools | Open | |
| F50 | Gate 0 and the CLI never run in a test | Open | The open commit edits Gate 0's immutable set |
| F51 | Named rejections untested | Open | The `seasonVerified` id check among them |
| F52 | Three monoliths | Open | `nightly.yml` inline script grew to about 41.8 KB |

### P4

| # | Finding | Status | Note |
|---|---|---|---|
| F53 | Divergence dot on 84% of cells | Open | 66 of 80 now (82.5%) |
| F54 | Bloodmallet hold and Subtlety | Closed | |
| F55 | Heartbeat delay figure | Open | Now 3h40m to 13h36m |
| F56 | Feed source still "Blizzard 12.1 PTR notes" | Open | Rode neither launch commit |
| F57 | Agent headroom | Partial | Timeout raised to 80 min; duration not recorded |
| F58 | Tests re-run the same SHA | Open | |
| F59 | Ghost workflow, duplicate transcript | Partial | Two ghost registrations still active |
| F60 | Dependabot | Closed | PR 121 has now been green and open 28 days |
| F61 | Gearing workflows | Moot | |
| F62 | CODEOWNERS gaps | Open | `data/predictions/`, `src/html-safety.mjs`, `src/build.mjs` |
| F63 | Payload growth | Open | `index.html` 2,266,772 bytes; history 145 files, 17 MB; no retention rule |
| F64 | Secondary pages lack `<main>`, favicon | Open | |
| F65 | Dead `.tscore` spans | Open | |
| F66 | No docs index | Open | 14 docs unnamed in `CLAUDE.md` |
| F67 | README and package name | Partial | `package.json` still `midnight-ptr-tracker` |
| F68 | `wcl-probe` not run | Closed | Not run since its October 27 change; runbook asks for one on or after December 3 |
| F69 to F71 | Runbook and test guards | Closed | |
| F72 | Branch count | Open | 35 local, 107 remote, 8 worktrees |
| F73 | Top-bar parity | Moot | |
| F74 | Temp directory leak | Open | 479 directories now |
| F75 | `.gitattributes` pins | Open | `data/predictions/s2.json` is the one data file not checked out LF |
| F76 | Live-only view during a cycle | Partial, in flight | Decided December 1; code unchanged |
| F77 | Issue 17 still open | Open | |
| F78 | Gearing season evidence | Moot | |
| F79 | Archon request line | Open | Says "prepared"; it was sent September 6 |
| F80 | Community link health | Open | All 94 dated entries are past 90 days; 22 have no date |
| F81 | Duplicate JSON keys | Open | |

**Gear explorer residue:** nothing that can execute. What remains is dated prose, plus one
history runbook step (`docs/1215-launch-runbook.md:769-771`) that names files that no longer
exist. Sub-agent only.

## Suggested order

1. **Before the open commit, with the runbook's Phase 1:** N1 (test fixture), N2 (the F27
   ratchet), N3 (classifier, after the F8 PR), N6 (prune two logs).
2. **Within two weeks:** N4 (one gate PR), N5 (decide), D3 (deploy dispatch), the WoWMeta
   date basis.
3. **Into the Season 3 runbook when it is written:** D2 (WCL literals and floors), D7
   (Archon season cue), F28 (`s2.html`), and the honest variant of N2.
4. **One housekeeping batch, no decisions needed:** F56, F58, F62, F65, F74, F75, F77, F79,
   D4's vacuous test, and the stale claims in F48 and F55.
5. **After the cycle is open and quiet:** the `CLAUDE.md` and skill split (F46, F47), the
   gate refactor (F50 to F52), payload retention (F63), creators (F41 to F45).
6. **Presentation pass:** on the cycle-open build, once the F8 fix has landed. Include F32,
   F33, F37 and F64 there.

## Owner decisions

| # | Decision | Recommendation |
|---|---|---|
| 1 | Heartbeat margin (N5) | Move the cron to about 02:00 UTC, more than two hours after the latest observed nightly start (23:42). A slot at 23:53 would still miss a failure after any start later than 21:53 |
| 2 | WoWMeta (F19) | Date rows by the payload's Last-Modified and correct the label; if upstream stays frozen into January, stop age-checking it |
| 3 | The parked September 23 takes (F45) | Lift them as a reviewed data change before the cycle's creator sweep, or drop the branch |
| 4 | Agent environment and transcripts (F24, F25) | Set the scrub flag and redact tool results; caption volume rises with the cycle |
| 5 | Branch cleanup (F72) | Approve a deletion list: 17 local branches are already contained in master |
| 6 | Dependabot PR 121 | Merge after a nightly's CI finishes, or close it |

## Verification limits

- Read-only. No push, dispatch, credentialed collection or publisher request was made.
  Replays ran from scratch scripts outside the repository against the committed data.
- The replays used the committed manifest with no collector evidence files, which is the
  shape of a local run, not of the publish job.
- No browser check was made. F32, F33, F64 and F65 rest on unchanged markup and CSS.
- F0's closure rests on the owner's private record of October 25, not on a probe.
- The December 25 date in N1 is a projection from a 58-day commit rate.
- N5 assumes an on-time heartbeat and uses the manifest's `startedAt`.
- Counts in F42, F53, F63 and F80, the branch lists and the gear residue list were measured
  by sub-agents and not re-run.
- Sub-agent output was treated as data. One report quoted the workflow's existing
  `bypassPermissions` flag; nothing was acted on.
