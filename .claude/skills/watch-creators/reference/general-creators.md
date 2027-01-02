# Watch creators: step 4b, general creators, in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it before
distilling a general creator's video, or when a list changes hands.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

4b. **General-coverage creators** (`community.json` top-level `generalCreators` — e.g.
   izen): a cross-class PTR-NEWS lane, NOT a specialist take lane. Poll their RSS the same
   way, title-filter for 12.1/12.2/Eclipse/PTR/Season relevance. **Never distill specialist per-spec
   `takes[]` from them** (they're outside the take-authority model; validation rejects a
   `takes[]` attribution to a general creator). Instead:
   (a) **META-OUTLOOK NOTES** — when a video gives per-spec season/meta reads (which specs
   look strong/weak for the upcoming season or current meta — izen's "best & most popular
   specs" raid/M+ recap videos are the archetype), distill them into `creator-takes.json`
   `metaNotes[]` (a SEPARATE lane from `takes[]`). Shape:
   `{class, spec, creator, date, sentiment: "positive|negative|neutral|mixed", note,
   patchContext, url, superseded}` — `note` = faithful paraphrase of THEIR read (never
   quote ASR captions), `url` = `youtu.be/<id>?t=<seconds>` deep link, `patchContext`
   carries the lens (e.g. "Season 2 live — raid outlook" vs "… — M+ outlook"; a spec may
   hold one of each). **Era framing since the 2026-08-18 launch: content published on or
   after 2026-08-18 discussing 12.1 is LIVE-era, not PTR** — write "Season 2 live — …",
   never "Season 2 PTR — …", for post-launch takes; PTR phrasing on a new take mislabels
   its provenance and misleads the bracket-scope regexes' era context. For 12.1.5 and 12.1.7
   (patches inside Season 2) the same rule keys on the patch's release date (the later of
   `PHASES.livePatch.since` and `LABEL_FLIP_DUE` once passed): see step 4. **The one new note
   that does say "PTR" is a read of the next season's PTR**, Midnight "Eclipse" (12.2,
   Season 3): its `patchContext` opens with exactly "12.2 PTR — …" ("12.2 PTR — raid
   outlook", "12.2 PTR — M+ outlook"), it is never "Season 2 live — …" and never "Season 3
   live", and it supersedes nothing in that creator's live lens: their "Season 2 live — …"
   note for the same (spec, lens) stays live beside it (step 4, "The next season's PTR").
   Validation requires the creator be a `generalCreators`
   entry, keeping the firewall intact. **Curate honestly**: capture only genuine spec-level
   reads — if the creator says a spec merely topped ONE fight because the fight favors its
   role (not a spec-strength call), that's a fight artifact, NOT a meta note; drop it or
   mark it `mixed`, never inflate it to `positive`. Supersede older metaNotes for the same
   (spec, lens) when a newer video updates the read.
   (b) **LEADS** — if a video covers a PTR build, tuning pass, or system change not yet in
   `data/ptr-builds.json`, verify it against the canonical official forum thread before
   logging anything (the video is the tip-off, never the source of record).
   (c) **`latest` states what is actually KNOWN, never merely the newest upload** — advance
   it only to a video this run distilled, or write an explicit non-claim ("queued 2026-08-10,
   NOT yet distilled"). This is uniform across lanes: the `generalCreators` fields hold
   distilled one-line reads too (izen's is a full meta summary), so overwriting one with a
   fresh title trades information for recency. A creator entry carrying
   `managedBy: "overrides"` (MadSkillzzTV's six class entries, as of 2026-10-06) is
   owner-pinned: `apply-community-overrides.mjs` rewrites it from the owner's file at every
   prebuild, so an edit to its `latest` reverts inside the same run (learned 2026-09-05).
   Record that distillation in `log.md` instead; (d) their processed videoIds go in the same structured lanes as any other creator's (step 1), never in `log.md` prose;
   (e) **a general creator may also write a registered list (Petko, 2026-12-23).** Petko
   judges every spec for Mythic+ on YouTube and writes Icy Veins' three M+ lists, and its raid
   damage list too (byline read 2027-01-01). Meta notes never reach the consensus, so the notes
   and the lists may stand side by side, M+ only.
   What must not happen is the forecast hearing Petko twice once those lists describe the
   next season. Each page therefore names its writer in `author` (`data/sources.json`), and
   the forecast drops that person's notes in every cell where it reads the page, the M+ note
   it would otherwise lend to raid included. An `author` must be a registered creator or
   validation fails. The nightly may not change it: if a list changes hands, say so in the run
   report. (This item said "note processed videoIds in `log.md`'s seen-set" until 2026-12-08, against step 1.)
