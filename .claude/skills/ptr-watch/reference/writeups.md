# PTR watch: step 4, spec writeups, in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it before writing or
changing a `spec.ptr` or a `spec.ptrSetReview`. Written in the 12.1 cycle: where it names "12.1 PTR"
or a "12.1 <spec>" article, read the open cycle.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

4. **Spec writeups**: while scanning the RSS, also flag per-spec 12.2 review/first-look
   articles ("12.2 <spec> changes/review/tier set...", "Season 3 <spec> ...") as writeup
   material for untracked specs, and distill them into the spec's `ptr` object in
   `data/specs.json`.

   **`spec.ptr` belongs to an OPEN PTR cycle only (`PHASES.ptr` non-null).** It is the
   cycle's pre-launch writeup. The closed 12.1 cycle's writeups are archived in
   `data/ptr-writeups/12.1.json` (never edit or restore them); at the 12.2 open every
   `spec.ptr` was null.
   Live patch notes, live hotfixes and live tuning passes (12.1.5's included) never go
   into `spec.ptr`: no new writeup, no `changes[]` line, no `watch` edit, no `verdict`
   change. They are feed entries (step 3, `realm: "live"`). While `PHASES.ptr` is null
   this step is read-only: recount the uncovered specs below for the run report and write
   nothing. Two exceptions, neither of which adds content: (1) step 3's dated
   "(pre-<date> …)" caveat on an existing `ptr.set2`/`ptr.set4` commentary whose design a
   live set-bonus change replaced; it marks that commentary stale, carries none of the new
   notes' content, and leaves the verdict and source as they are; (2) **provenance
   repair** of a writeup grandfathered in `UNDATED_WRITEUPS` — moot since the 12.2 open,
   which emptied that list when it archived the 12.1 writeups. Everything else below in
   this step (the lanes, the append-to-`changes[]` rule) applies during an open cycle,
   which 12.2 now is.

   **Wowhead RSS is a discovery lane, NOT the only one** (2026-08-01). Nine specs sat at
   `ptr: null` for weeks with run after run logging "no article covering any of them
   appeared in the RSS window" — the RSS window is a few days wide and Wowhead's preview
   series does not cover every spec, so a spec Wowhead never wrote about could never
   arrive. The existing 31 writeups already came from five different places: 20 Wowhead,
   **7 class Discord**, 2 hackmd.io, 1 Blizzard forum, 1 named guide author. So when a
   spec is uncovered, work the lanes in this order before concluding it has nothing:

   a. **Wowhead directly** — search the site for the spec's 12.1 article rather than
      waiting for it to appear in the RSS window; older articles have scrolled out.
   b. **Icy Veins NEWS** (`icy-veins.com/wow/news/...`) — their PTR lane is news posts.
      **The GUIDES are now a live lane too, as of 12.1 launch (2026-08-11).** This entry used
      to say the guides self-identify as 12.0.7 and "will not carry 12.1 analysis until
      launch, so do not burn a run diffing them" — true before launch, and actively wrong
      after it: the 08-11 nightly closed **8 of 9** remaining writeup gaps from exactly those
      pages once they rebuilt as Season-2 content. A "do not look here" pointing at a lane
      that now works is worse than no note. Check the guides' own era before diffing (title
      or body self-identification), and treat a stale title over a Season-2 body as Season 2 —
      the blue-tracker precedent, body over title.
   c. **Class Discords** — `discord-scan` reads them in the designated signed-in Brave session in a local
      run (never the nightly; hard rule 6, 2026-12-06), and `paste-discord` takes what
      the owner pastes. A nightly cannot read them: name the spec in the run report instead.
   d. **Community sites / HackMD guides** in `community.json` `sites[]` — the BM and MM
      Hunter writeups came from hackmd.io.
   e. **The spec's registered expert** in `community.json`. Every uncovered spec has one,
      and most are `transcribable: false` 📖 precisely because they publish as guide
      bylines and Discord posts rather than video. That flag marks WHERE to read them,
      not that they are unreadable.

   **Read the notes with their heading structure INTACT.** Flattening to prose destroys
   the nesting that establishes which spec owns a line, and the same spell appears under
   several specs with different values: in the 2026-06-18 notes "Wild Growth healing
   increased by 25%" belongs to Balance, to Feral, AND to Heart of the Wild, while
   Restoration's own line says **20%**. A 2026-08-01 research pass had one reader get it
   right and a second "correct" it to 25% off the flattened text. Spec+class key shapes do
   NOT prevent this — only section attribution does.

   List the uncovered specs every run rather than remembering them: `npm run coverage`
   prints the open cycle's specs with no writeup, no raid-scoped take and no M+-scoped take
   (`--json` for the lists as data).

   When a dated, signed article evaluates only a tier set, put its analysis in
   `spec.ptrSetReview` with the open cycle's exact `marker`, the article's
   `asOf`, `author`, HTTPS `source` and a short paraphrased `summary`. Check the
   set against current official notes. This is display-only and cannot substitute
   for an overall verdict. Keep the newest review per spec and cycle. Use
   `npm run coverage` to prioritize specs whose earlier reads predate tuning.

   **A spec with no published analysis stays `ptr: null` — that is the correct outcome,
   not a failure.** The verdict must be the source's read (see (c) below), so "nobody has
   written about Feral yet" is an honest answer the UI already renders as pending. Never
   manufacture a writeup from tuning lines to close the gap.
   **Auto-confirm policy (2026-07-06)**: writeups land confirmed — no draft flag, no
   review gate. The honesty requirements instead: (a) EVERY writeup carries `source`
   (URL) or `sourceLabel` (validation enforces it); (b) **every NEW writeup also carries
   `ptr.asOf`** — the date the SOURCE published or said it, which for an article is its
   own publication date, NOT the date you fetched it (added 2026-07-26; validation fails
   the run without it). The `UNDATED_WRITEUPS` grandfather list (`src/validate.mjs`) has
   been EMPTY since the 12.2 open archived the 12.1 writeups, so no writeup may omit it,
   and a 12.2 writeup counts toward the forecast only when `asOf` is on or after
   `PHASES.ptr.since`. Never add a name to that list; (c) distill FAITHFULLY — the
   verdict must be the source's own read, never your editorial call; if the source
   gives no clear verdict, don't write a writeup from it. Don't rewrite an existing
   writeup wholesale on tuning-only changes — append to `changes[]` / adjust `watch`,
   and only for the open cycle's PTR tuning: live notes and hotfixes never reach
   `spec.ptr` (top of this step).
