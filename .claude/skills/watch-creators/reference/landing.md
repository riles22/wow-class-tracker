# Watch creators: steps 3 to 4a and 5 in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a supersede, a
framing or a video's lane record is not obvious.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

3. **Distill**: one summarization pass per video with a WoW-vocab-primed prompt:
   map mentions to exact roster spec names; emit discrete claims, each with creator,
   video title, date, patch context (announced / PTR / live), sentiment
   (buff / nerf / neutral), and a deep link `https://youtu.be/<id>?t=<seconds>` from
   the caption timestamp. Append to `data/creator-takes.json` (shape in that file).
   **Spec scoping (important):** creators specialize — most know one or two specs of a
   class, not all of them (Obli plays Frost/Unholy DK but not Blood; a DPS creator is
   not authoritative on their class's tank/healer spec). If the creator entry has a
   `specs` list, only attribute takes to those specs. If it has no list, still apply
   judgment: attribute a take to a spec **only when the creator demonstrably plays or
   analyzes it in depth** in the video — never stretch a class-wide label (or a
   class-tuning-roundup video) into a spec they merely mention in passing. When a
   video reveals a creator competently covers a spec outside their listed `specs`,
   note it in the run log for a human to widen the scope — don't silently override.
3a. **Preserve explicit predictions for later accuracy review.** When the content actually
   publishes a tier list or rank order, also append a dated panel to the
   `data/creator-predictions.json` ledger, which no score reads. Follow [the capture schema](../../../../docs/source-predictions.md).
   Record the source's native tier order, exact spec/bracket scope, content lens, publication
   and capture dates, attributed statement paraphrases, and timestamp/page links. A guest's
   statement belongs to the guest; an unregistered author needs review before capture.
   Never derive a tier from sentiment, a video title, a conditional build, or an unavailable
   transcript. Unknown and conditional placements remain null with an exclusion reason.
   Keep historical panels; set `supersededAtFreeze` on older replaced statements when known,
   within the same lens. Never edit `data/predictions/` or `data/forecasts/` during a refresh.
   These structured placements feed only the forecast accuracy report and, since 2026-12-31, the
   page's "Ranked by others" column, never live ratings, expert-read sentiment, consensus, or
   projection weights. `snapshot --frozen` captures
   eligible panels immutably; post-cutoff captures cannot be backfilled into that freeze.
4. Supersede — **do this EVERY time you add a take, it is not optional** (audit
   2026-07-23 found 16 creator+spec pairs carrying multiple live takes across tuning
   passes): when you distill a new take for (creator, spec), scan the existing
   `takes[]` for that SAME creator + SAME spec and mark the older one `superseded: true`
   (never delete — the archive stays). Guardrail against over-superseding: only retire a
   prior take the new one genuinely REPLACES — same lens (both raid, both M+, or both
   general). A creator's still-valid raid take and a new M+ take on the same spec are
   COMPLEMENTARY; keep both live. The drawer shows only non-superseded takes and the
   projection's date-sort assumes the newest live take is the current read, so a stale
   un-superseded take both clutters the drawer and can mislead — supersede diligently,
   but only within the same lens.
   **`node src/land-creators.mjs <batch.json>` does this pass and step 4a's** (2026-12-24).
   Put the run's takes, metaNotes, set reviews, video lanes and `latest` lines in one batch
   file (its shape is in the header), run it with `--dry-run`, read what it would supersede,
   then run it without. It applies the rules here, checks the result with
   `src/validate.mjs` and writes everything or nothing. An older read that only partly
   shares the bracket is your judgement: the batch must name its date under `supersedes` or
   `keeps`. Discord takes are not for it: discord-scan and paste-discord land those.
   **A patch inside the season: 12.1.5** (added 2026-09-25; applies to `takes[]` and
   `metaNotes[]` alike). Before it ships, 12.1.5 content is a different subject from a live
   read: its `patchContext` opens **"12.1.5 PTR preview — NOT LIVE"** and it stays live
   beside the creator's live take (the 2026-09-22 log precedent). From the 12.1.5 release
   date, content published on or after it about the live game is framed **"Season 2 live
   (12.1.5) — …"**. **12.1.7 follows the same rule** (release 2026-12-01, recorded in
   `LABEL_FLIP_DUE` 2026-11-29): "12.1.7 PTR preview — NOT LIVE" before that day, "Season
   2 live (12.1.7) — …" from it. The release date is keyed exactly as the refresh-metrics
   Bloodmallet rule keys it: the LATER of `PHASES.livePatch.since` (when set) and
   `LABEL_FLIP_DUE` once today is on or after it (both in src/normalize.mjs). The patch can
   go live before the owner's launch commit moves `livePatch`, and takes are never edited
   afterwards, so a live video framed "NOT LIVE" in that gap would be a permanent
   provenance error. If neither date covers it but the video itself says it is playing the
   newer patch live, frame it as
   live and name that statement in the take; otherwise keep the preview framing. It is still Season 2, so never
   "PTR" and never a new season. A creator's new live read then **supersedes** their
   "12.1.5 PTR preview — NOT LIVE" take in the same bracket lens (the guardrail above),
   because the preview has become a claim about the live game. The two carry different
   dates, so this is the legitimate different-date supersede (creator-layer invariant 3 in
   CLAUDE.md), not the same-date several-claims case. Their older "Season 2 live — …" take
   in that lens is superseded as usual. **Never edit an old take or metaNote to reframe
   it**: its text, date and `patchContext` stay as written, and `superseded: true` is the
   only change it ever receives.
   **The next season's PTR: 12.2 "Eclipse"** (added 2026-12-01; applies to `takes[]` and
   `metaNotes[]` alike). Midnight "Eclipse" is patch 12.2 and brings Season 3, and its PTR
   opened 2026-12-03 (Blizzard's "Eclipse" overview of 2026-12-01, news 24315285; the
   number is from Blizzard's PTR forum category, `midnight-1220-eclipse`; the first
   development-notes post is topic 2437748). **The tracker's 12.2 cycle is OPEN** (the
   open commit of 2026-12-04 set `PHASES.ptr` to marker "12.2 PTR", `since` 2026-12-03).
   A creator's read of Eclipse material (the PTR, its development notes, Blizzard's
   announcement) is a different subject from a live read. Its `patchContext` opens with
   exactly **"12.2 PTR — …"** and then names the lens, as in "12.2 PTR — raid outlook" or
   "12.2 PTR — M+ outlook". Write those eight characters as they are, not "Eclipse PTR",
   "Season 3 PTR" or "12.2.0 PTR": "12.2 PTR" is the marker
   `expertRead` (src/render.mjs) matches, now that `PHASES.ptr.marker` is set to it, so a
   take written this way joins the 12.2 forecast's expert panel, and one written any other
   way never does. (Any text that holds those characters matches, so "12.2 PTR preview — NOT
   LIVE" counts too. This file and SKILL.md said it never did until 2026-12-25; write the
   form above, and never use the other to keep a read out of the forecast.) A metaNote joins the forecast's whole-role creators only when it is
   also dated on or after `PHASES.ptr.since`. Since v18 (2026-12-23) a creator's newest read
   replaces that creator's older one, and a read from before the spec's latest tuning counts
   as half a voice. So keep the actual dates, and prioritize new reads for the gaps in
   `npm run coverage`.
   It is never a "Season 2 live — …" read and never "Season 3 live":
   Season 3 has not started, and 12.1.7 is the live game. It **supersedes nothing in the
   creator's live lens**: their "Season 2 live — …" take in the same bracket stays live
   beside it (the 12.1.5 preview precedent), and a later Season 2 live read does not
   supersede it either, because the two describe different patches for as long as 12.2 is
   not live. Inside the 12.2 PTR lens the usual rule holds: a newer "12.2
   PTR — …" take supersedes that creator's older one in the same bracket. Speculation or
   a wishlist about Season 3 is not a read of Eclipse material and yields no 12.2 take
   (Obli's 2026-11-24 wishlist video is the precedent: only his closing live read was
   recorded). This rule frames takes and nothing else. With the cycle open, a spec writeup
   (`spec.ptr`) and an Eclipse build entry in `data/ptr-builds.json` belong to ptr-watch
   (its posture block), never to this skill, and a creator video is not an official post
   to log a build from. Never change `PHASES` or `SNAPSHOT_PHASE`: those are owner edits
   (`docs/122-ptr-cycle-runbook.md`). Takes are never reframed, so an Eclipse video
   framed "Season 2 live" would be a permanent provenance error.
4a. **Drop the weaker lane record — also EVERY time you add a take or metaNote.** Distilling a
   video makes its take/metaNote url that video's record, so if the same id is still sitting in
   `seen[]`, `skipped[]` or `videos[]`, remove it from that lane **in the same edit**. The lanes
   are a precedence ladder (step 2): distilled > `skipped[]` > `seen[]`, with `videos[]` meaning
   "still waiting" and overlapping none of them. **Since 2026-08-21 validation reds on the
   overlap**, so forgetting this now fails the run instead of rotting quietly — which is the
   point, because it rotted quietly for a long time. Seven ids were sitting in two lanes at once
   when the check landed, and **five got there by exactly this route**: considered at discovery,
   filed in `seen[]`, later distilled, never removed. One of the five was `okaZqAQVRN0`, still
   filed as a bare "considered" id while carrying **39 live metaNotes**.
   Two practical notes. Removing from `seen[]` is LOSSLESS — it is a bare id list, and the
   seen-set union does not shrink because the take url already covers the id (measured across
   the 2026-08-21 fix: 1167 before, 1167 after, zero ids stopped counting as examined — the
   union grows with the roster, so re-measure rather than expecting that figure today).
   Removing from `skipped[]` is NOT
   lossless: that entry carries a `reason`, and where the finding still matters — typically
   "one take came out of this long VOD and the remainder is not worth re-mining" — **restate it
   in `log.md` before deleting the entry** (the `aqe2LKeMIqQ` precedent, 2026-08-21).
   The same applies when you RE-OPEN a `skipped[]` video and it yields a take: the skip entry
   goes, because "transcript read, nothing to distil" is no longer true of it.

## Step 5 as it was

5. `npm run build && npm run test:quiet`; **PREPEND** date · videos processed · takes added · metaNotes added to `log.md` — insert directly under the header block, never `cat >>` at the end. The log is NEWEST-FIRST and says so in its own header; this said "append" until 2026-08-15 and the next nightly re-scrambled three of the four logs by obeying it. A local run uses `node src/add-log-entry.mjs <dir>/watch-creators.md`, which puts it there. In the nightly, put these notes in `data/run-manifest.json` under `runNotes["watch-creators"]` instead (CLAUDE.md, "Run manifest"): the runner cannot write under `.claude/`, and publish copies them here. That covers everything else this file says to record in `log.md`. If any data/ file changed this run, finish with `node src/snapshot.mjs` (movement baseline; loadData skips baselines identical to the current state, so ordering vs the build is safe).
