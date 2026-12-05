# 12.1.7 launch runbook

**Status:** written 2026-11-29 (Pacific), two days before release. A working checklist;
tick items off in your own copy and do not edit history into it.

12.1.7 "Echoes of the Worldcore" is an in-season patch inside Season 2, like 12.1.5. It
moves the displayed patch label and nothing else: `liveSeason`, `liveLabel` "12.1",
`seasonLabels`, `liveSince`, `SNAPSHOT_PHASE`, `LIVE_LEADERBOARDS.label`, the frozen 12.1
forecast and the report card stay as they are, and `PHASES.ptr` stays null. It is far
smaller than the 12.1.5 launch (`docs/1215-launch-runbook.md`): no notes source retires,
no data file is hand-edited, and no boss joins the raid.

## What Blizzard says (read from Blizzard 2026-11-29)

- **Release: December 1.** Topic 2419657, "Midnight: Echoes of the Worldcore Arrives on
  December 1" (Blizzard News, 2026-11-17). Its article (worldofwarcraft.blizzard.com news
  24317679) adds "with regional maintenance". The gates key on the US date.
- **PTR notes: no class tuning, no raid or dungeon change.** Topic 2383391, post 1
  (2026-10-15), then weekly bug-fix posts to 2026-10-29. Contents: a story campaign,
  Lorewalking quests, two more Omnium Folio motes and two runes (Rune of Empowerment: the
  stat runes grant 20% more of their stat; Rune of Critical Mass: a new proc for the two
  core runes), housing, profession Deftness, UI options. Talebound, the new PvE mode, ships
  the same day.
- The final patch notes appear on release day. Read them then (step L4); the PTR notes are
  not a substitute.

## Owner decisions (2026-11-29, do not re-ask)

1. **The chip moves to 12.1.7 on release day**, through one launch commit (step L2).
2. **The release date is recorded before launch**: `LABEL_FLIP_EXPECTED` "12.1.7" and
   `LABEL_FLIP_DUE` "2026-12-01" in `src/normalize.mjs`. From 12-01 the heartbeat key
   `live-patch-label` is red every day until the chip reads 12.1.7.
3. **Bloodmallet is held across 12.1.7** as it was across 12.1.5: from 12-01, merge
   nothing until every stored chart is re-simmed on or after 12-01, then adopt the whole
   pool at once (refresh-metrics skill).
4. **The WCL raid switch waits for parity alone.** If Warcraft Logs adds a 12.1.7
   partition, switch in one reviewed commit once every stored raid cut has at least 10
   entries there. 12.1.7 adds no boss, so 12.1.5's "Kith'ix just has to exist" trigger has
   no counterpart.
5. **The chip names 12.1.7's own subtitle** (decided 2026-11-30): `PHASES.patchName`
   becomes "Echoes of the Worldcore" in the launch commit, so the chip reads "12.1.7 —
   ECHOES OF THE WORLDCORE" and the stamp "Live: 12.1.7 “Echoes of the Worldcore”". This
   follows the 12.1.5 runbook's rule (keep the name unless the patch has its own subtitle).
   Measured before launch: the desktop bar keeps its height at every width (60px from
   980px up, 96px from 760 to 900px), the chip grows from 193px to 242px, and the phone
   form below 760px shows the number only and is unchanged.

## Before launch

- [ ] The pre-launch PR (decision 2) merged. It also points the Bloodmallet hold and the
      creator live-framing rule at the later of `livePatch.since` and a passed
      `LABEL_FLIP_DUE`, so both switch to 12-01 on the day even if the launch commit is late.
- [ ] Monday 11-30: the heartbeat is red on its weekly reminder (`method-published`,
      `simulationcraft`, `wowmeta`). Expected, and unrelated to 12.1.7.
- [ ] No launch-day skip for the local `wow-ptr-watch` task this time. 12.1.5's skip
      protected a pre-staged branch with hand-applied data edits; this launch commit has
      none. The push rule still applies to that task's push.

## Launch day: Tuesday 12-01

**L1. Confirm 12.1.7 is live on US realms** from Blizzard itself (the forums, the blue
tracker or the posted patch notes), never a third-party guess.

**L2. The launch commit**, one PR from a worktree (never the main checkout):

- `src/normalize.mjs`: `livePatch: { label: "12.1.7", since: "2026-12-01" }`,
  `patchName: "Echoes of the Worldcore"` (decision 5), and the comments above both.
- `test/normalize.test.mjs`: the literal pins on `PHASES.livePatch` and `PHASES.patchName`;
  `test/build.test.mjs` reads the name from `PHASES` instead of a literal.
- `dist/index.html`, rebuilt: the chip and the "Live:" stamp change, plus the payload's
  copy of the name (`meta.phases.patchName`, which no page script reads) and the CSP
  script hash that follows from it.
- `.github/workflows/nightly.yml`: the PRIMARY and RECOVERY official-notes paragraphs say
  "12.1.5 is LIVE inside Season 2" and "never write 12.1.5 into spec ptr verdicts"; both
  move to 12.1.7.
- Prose that states the live posture (not history): the CLAUDE.md paragraphs on the live
  patch, the ptr-watch skill's "12.1.5 is LIVE inside Season 2" section, and any line in
  the local-run, refresh-tiers and paste-discord skills that names the live patch.
- `npm run instructions:check`, `npm run test:quiet`, `npm run build`, all green. The
  `since` guard in `test/normalize.test.mjs` refuses a date later than today in UTC, so the
  commit cannot pass tests before 12-01 UTC.

**L3. Merge it under the push rule** (`docs/1215-launch-runbook.md`, "Push rule"): no
nightly in progress, queued or pending, and the previous master commit's publish, deploy
and Tests finished. Aim to merge before that day's heartbeat (`freshness.yml`, cron 19:23
UTC, 11:23 am Pacific; runs usually start hours later, but do not count on it). The merge
touches `nightly.yml`, so `dispatch-nightly.yml` starts a nightly at once. Push nothing
else to master until its publish, deploy and Tests have finished.

**L4. The shipped notes.** Read Blizzard's 12.1.7 patch notes. Log a `kind:
"patch-notes"`, `patch: "12.1.7"`, `realm: "live"` entry only if the ptr-watch skill says
they carry feed material; on the PTR notes, expect none. Validation refuses `patch:
"12.1.7"` until L2 has landed, so this comes after it.

## After launch

- [x] **A new hotfix thread.** For 12.1.5 Blizzard opened a new "Midnight Hotfixes" topic
      two days after launch (2382684, 10-15 UTC). Every compilation passes the title
      check, so the collector never notices a new one. When one appears, add it as
      `live-hotfixes-1217` (`patch` "12.1.7", `since` "2026-12-01") in one reviewed PR: the
      `OFFICIAL_NOTE_SOURCES` row in `src/official-notes.mjs`, its ledger block in
      `data/official-notes.json` and its `data/required-sources.json` entry. Keep the older
      rows. If 12.1.7 hotfixes go into 2382684 instead, nothing is added.
      **Done 2026-12-04:** Blizzard opened topic 2437078 ("Midnight Hotfixes - December 2",
      EU mirror 647742) on 2026-12-03 UTC, and the 12-03 nightly logged its December 2
      class fixes as a live feed entry. It is configured as `live-hotfixes-1217` with a
      reviewed ledger block for post 1 version 1: the Death Knight section applied against
      that entry, and the headingless Parry/Dodge line irrelevant (carried in its Non-class
      line).
- [ ] **WCL raid partition** (decision 4). The partition guard turns
      `wcl-leaderboard-raid` partial with `supersededBy` once WCL lists a newer partition,
      while rows keep coming from the pinned 12.1.5 partition. Run `wcl-probe.yml` and
      switch when its zone-53 line has `supersededBy` set and the parity line for that
      partition reads `"missing":0`. The switch commit follows `docs/1215-launch-runbook.md`
      C2 and `docs/wcl-supported-collection.md`. Watch zone 55 (M+) too; WCL added no M+
      partition for 12.1.5.
- [ ] **Bloodmallet** (decision 3). The 24 stored charts are dated 2026-11-25 and the
      requirement's `maxAgeDays` is 8, so the heartbeat reds `bloodmallet` from about 12-03
      until upstream has re-simmed every spec. The wholesale adoption may need your
      `value_move_ack`.
- [ ] **Tier lists.** With no class tuning, expect little movement. The anomaly, churn and
      value-move acks stay human inputs, given per run with a citation, never in advance.
- [ ] **Same day, unrelated:** the Icy Veins and Archon per-boss acceptances end 12-01 and
      each reds once on 12-02 unless renewed (Claude reviews them 12-01 in a reviewed PR).
- [ ] **Launch +3 days:** compare `node src/check-refresh.mjs --age` with the list above.
