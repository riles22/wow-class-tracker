---
name: paste-discord
description: Fold manually-pasted theorycrafter content (Discord posts, class-server analysis, anything the tracker may not fetch) into the tracker's creator-take layer, and into spec writeups only while a PTR cycle is open, with full provenance. Use when the owner pastes raw text from a class Discord or says "here's an update from Discord", "paste-in", "add this take", "I read this in <server>".
---

# Paste-in — Discord and other unfetchable sources

The class Discords are where the best theorycrafting actually happens. Since 2026-12-06
(owner decision, hard rule 6) there are two sanctioned paths for that content: the
**`discord-scan` skill**, which reads the servers itself in the designated signed-in browser session, and
**this skill**, for what the owner reads and pastes. Both land through the same three lanes
(writeup, server-marked take, known bug) with provenance strong enough that a stranger can
judge it, and this skill's rules on dates, verdicts and distilling bind the scan too.

## What this skill is defending against

Three failure modes, in order of how easy they are to commit:

1. **Presenting the owner's read as the source's read.** The verdict must be the *source's*, never
   the distiller's. This is the same rule the writeup layer already lives by, and pasting
   makes it easier to break, because the raw text is right there and paraphrasing shades into
   editorializing.
2. **Undated content.** A Discord post has no page to date. The owner is the *only* possible
   source of that date, and once the writeup lands the chance to record it is gone forever —
   that is exactly how the 12.1 cycle closed with 19 writeups that can never be dated.
3. **Republishing someone's words.** Copying a private-community post verbatim into a public
   repo is a different problem from fetching it, and a worse one socially. Distill; don't
   transcribe.

## Procedure

### 1. Take the paste into scratch, never into the repo

Write the raw text to the session scratchpad. **Do not commit it, and do not add it under
`data/`** — Gate 0 fails the night on new files there anyway, and the raw text is not the
deliverable. It exists only long enough to distill from.

### 2. Collect the provenance triple — who / where / when

**Server names (owner-confirmed, 2026-07-31).** These are the default servers,
per class — use them for the `(<Server>)` part of `sourceLabel` unless a paste explicitly
names a different server:

| Class | Server | Notes |
|---|---|---|
| Warrior | Skyhold | |
| Paladin | Hammer of Wrath | |
| Hunter | Trueshot Lodge | **Warcraft Hunter's Union** — never attribute a paste there (it stays in the registry as a community link only) |
| Rogue | Ravenholdt | |
| Priest | Warcraft Priests | |
| Death Knight | Acherus | Blood-specific content: Death's Advance |
| Shaman | Earthshrine | Resto-specific content: Ancestral Guidance (attribution only — not in the registry until a verified invite is supplied) |
| Warlock | Council of the Black Harvest | |
| Monk | Peak of Serenity | |
| Druid | Dreamgrove | |
| Demon Hunter | The Fel Hammer | |
| Evoker | Wyrmrest Temple | |
| Mage | Altered Time | |

A paste with no server named gets the class's server from this table. A spec-scoped server
(Death's Advance, Ancestral Guidance) is used only when the content is clearly from there —
when in doubt, the class server is the honest default.

Every pasted item needs all three before anything is written:

- **who** — the person, with their credential if they have one ("Clarius", "Archimtiros
  (SimC dev, Icy Veins Arms author)")
- **where** — the server, and the channel if it narrows things ("Hammer of Wrath
  #theorycrafting")
- **when** — the date the source *said* it. If the owner only remembers reading it, the date they
  read it is honest and acceptable — it bounds the age correctly. **Ask if it wasn't given.**
  Never infer it from context, and never use today's date as a stand-in.

If a link exists — a Wowhead article, a HackMD, a forum post — prefer the link. `source` beats
`sourceLabel` every time, because the reader can check it.

### 3. Decide which lane it belongs in

| The paste is… | Lane | Shape |
|---|---|---|
| A spec's overall read of the open PTR cycle's patch (what changed, is it better or worse) — **open cycle only**, see below | `spec.ptr` writeup in `data/specs.json` | `verdict` · `theme` · `summary` · `changes[]` · `set2`/`set4` · `watch` · `sourceLabel`/`source` · **`asOf`** |
| One cited opinion from a named specialist | `takes[]` in `data/creator-takes.json` | scoped to specs that creator is credible on; a `url` on a `TAKE_HOSTS` host, **or** a Discord post by an author the server marks as an expert: `via: "discord"` + `sourceLabel`, no `url` (below) |
| A bug in a spec's kit (a set bonus not working as written, an ability misbehaving, a crash) | `bugs[]` in `data/known-bugs.json` | `id` · `class` · `spec?` · `realm` · `patch` · `title` · `detail?` · `reported` · `source`/`sourceLabel` · `status: "open"` (below) |
| A cross-class season/meta read from a general creator | `metaNotes[]` in `data/creator-takes.json` | author must be in `generalCreators[]`; needs a `url` on a `TAKE_HOSTS` host |
| A tuning change from an official build, hotfix or patch notes | **Not this skill** — `ptr-watch` logs it from the official post (live ones as feed entries with `realm: "live"`, never into `spec.ptr`) | the official post is canonical; Discord is hearsay about it |

That last row matters. If the paste is someone *relaying* patch notes, go get the notes. Only
the person's *analysis* belongs here.

**`spec.ptr` belongs to an OPEN PTR cycle only (`PHASES.ptr` non-null)**, the same limit as
ptr-watch step 4. It is the cycle's pre-launch writeup. **The 12.2 "Eclipse" cycle is open**
(the open commit of 2026-12-04; `PHASES.ptr.since` is 2026-12-03). The closed 12.1 cycle's
writeups are archived in `data/ptr-writeups/12.1.json` (append-only and Gate-0 immutable;
never edit or restore them), and every `spec.ptr` started the cycle null. So a paste may
write a `spec.ptr` writeup now, but only from a read of the 12.2 PTR material (the Eclipse
development notes, the spec on the 12.2 PTR), dated on or after `since`. A read of the live
game, 12.1.7 included, is a live read and never writes `spec.ptr`, however good it is.
ptr-watch's set-bonus exception (its dated "(pre-<date> …)" caveat on `ptr.set2`/`ptr.set4`
after an official set-bonus change) belongs to ptr-watch and comes from the official notes,
never from a paste.

**One read lands in ONE lane.** A theorycrafter's overall 12.2 read of a spec is a writeup;
a registered specialist's linkable opinion is a take. Never write the same read as both: the
outlook arrow and the unpublished models read the writeup's dated verdict AND the expert panel,
so one read in two lanes is counted twice (CLAUDE.md: never hand-write a writeup from a take to fill a gap).

Between cycles (`PHASES.ptr` null, as from the 2026-08-18 flip to the 12.2 open) a paste
writes no `spec.ptr` at all: no new writeup, no `changes[]` line, no `watch` edit, no
`verdict` change.

**Where a live read goes (and, between cycles, every read):**

- **`takes[]`**, when the author is a registered specialist for that class in
  `community.json` (`classes[].creators`, inside their `specs` scope) **and** the same read
  exists in a linkable form on a `TAKE_HOSTS` host (`src/validate.mjs`). Validation requires a
  `url` on every linked take, and Discord and Google Docs are not on that list, so a HackMD
  page, a Wowhead article or a video of the same read is cited by its link. **A Discord post
  alone qualifies when its author is server-marked** (owner decision 2026-12-06): the
  author's `community.json` creator entry carries `discordMark { server, role,
  verifiedDate }`, the role the server itself shows on their profile (Theorycrafter, Expert,
  a spec's Staff or Team, MVP, a spec veteran role; the discord-scan skill has the table per
  server), and `server` is the class's Discord or one of its `altDiscords`. Then the take
  carries `via: "discord"` and `sourceLabel` "<Who> (<Server> #channel) — Discord" and no
  `url`. If the author is not in `community.json` yet, add them with the mark, a `specs`
  scope matching what they write about, `transcribable: false`, and no `url` unless they
  have a real one (a guide byline). The owner cannot confirm a role from a paste alone: check
  the profile in the server, or ask the owner to read it off, before writing the mark.
  `sentiment` is the post's own overall read; a post that reports changes without grading
  the spec is `mixed`. A letter or a ranked list follows watch-creators, "A spoken tier".
  Supersede and registry remarks go in `bookkeeping`, which no page prints, never in
  `patchContext`.
  Frame it as watch-creators step 4 does: `patchContext` "Season 2 live (12.1.7) — …" by that
  step's release-date rule (never "PTR", never a new season), `date` = the day the source said
  it, `sentiment` = the source's own read, `bracket` when the source names one, and supersede
  that creator's older take in the same lens. **A specialist's linkable read of the 12.2
  PTR** (Midnight "Eclipse", Season 3; PTR open since 2026-12-03) is a take too: its
  `patchContext` opens with exactly "12.2 PTR — …", it is never "Season 2 live — …" and never
  "Season 3 live", and it supersedes nothing in the author's live lens, so their live take
  stays beside it (watch-creators step 4, "The next season's PTR").
- **`metaNotes[]`**, only when the author is a `generalCreators[]` entry and the read has a
  `TAKE_HOSTS` link. That is rare for a class-Discord post.
- Either one renders in the spec drawer as a cited read. A "Season 2 live — …" take or note
  moves no forecast; a "12.2 PTR — …" take joins the 12.2 forecast's expert panel, and a
  "12.2 PTR — …" metaNote dated on or after `since` counts in it too (CLAUDE.md, the
  forecast's evidence window).
- **Otherwise the run report** (the session's closing report to the owner): an unlinkable read
  from an author the server does not mark, or an author outside their scope for that spec,
  has no honest lane on the site.
  (An unlinkable Discord post that is a spec's overall 12.2 read is the writeup lane above,
  with `sourceLabel`.) Report who / where / when, a one-line gist in the tracker's words
  (never the pasted text), and why it did not land. Registering or rescoping the author is
  the owner's edit (Gotchas). Never force the read into `spec.ptr`, `takes[]` or `metaNotes[]`
  to keep it.

**Known bugs** (`data/known-bugs.json`, owner decision 2026-12-06). A bug report lands
here, never in a writeup's `watch` alone and never as a take. `id` is a short kebab slug,
unique in the file. `spec` is omitted for a class-wide bug. `realm`/`patch` follow the feed:
a 12.2 PTR bug is `realm: "ptr", patch: "12.2"`. `title` is one line in the tracker's own
words (≤160 characters), `detail` optional (≤500). `reported` is the date the source said
it. Cite `source` (a `WRITEUP_HOSTS` link) when one exists, else `sourceLabel` "… —
Discord"; the reporter is named only when the server marks them, otherwise the label is
"<Server> #channel — Discord". Every bug lands `status: "open"`. Only ptr-watch marks one
`fixed`, from the official notes that fix it. Bugs are display-only and never move a letter,
so a bug needs no verdict, but it does need the source to describe it as a bug, not a
complaint about tuning.

### 4. Write it

Writeups, new or edited, happen only while a PTR cycle is open (step 3), as 12.2 is now. A
take follows watch-creators step 4 for its shape, framing and supersession.

- `asOf` is **required** on every writeup, and validation fails the build without it. The
  `UNDATED_WRITEUPS` grandfather list (`src/validate.mjs`) has been **empty** since the 12.2
  open archived the 12.1 writeups; never add a name to it. A 12.2 writeup's verdict moves the
  outlook arrow, only when `asOf` is on or after `PHASES.ptr.since`; the published forecast never
  reads it. So `asOf` is the date the source said it, never earlier than the cycle, never today's
  date as a stand-in.
- **The archived 12.1 writeups take no provenance repair.** `data/ptr-writeups/12.1.json` is
  append-only and Gate-0 immutable. If a paste supplies the real date or link for one of
  them, put it in the run report; nothing in the archive is edited.
- `sourceLabel` format (writeups, Discord takes and bugs):
  `"<Who> (<Server> #channel) — Discord"`, e.g. `"Clarius (Hammer of Wrath
  #holy-announcements) — Discord"`. Validation requires the label to end in " — Discord".
- The **verdict is the source's**. If the paste doesn't clearly support Positive / Mixed /
  Negative, say so and ask — do not split the difference to make it fit.
- If the source is uncertain or hedging, that belongs in `watch`, not smoothed out of the
  `summary`.
- Distill into the tracker's own words. Short direct quotes are fine when the phrasing *is*
  the point; wholesale copying is not.

### 5. Verify and finish

```
npm run build && npm run test:quiet
```

Then, per the project rule, if data changed: `node src/snapshot.mjs`.

Show the owner the diff before committing — this is an interactive workflow, so rule 5
(plan-first) applies in full.

## Gotchas

- **`data/community-overrides.json` is owner-only.** If a paste implies a creator should be
  added or rescoped, that is the owner's edit, not the agent's. Gate 0 fails the night on an
  agent edit there.
- **A paste is not a tier.** Nothing here ever writes `ratings` or feeds the consensus —
  only `tier-list` sources do that (hard rule 3). A Discord post saying "Fury is S-tier" is a
  take, not a tier.
- **Creator scope is enforced.** `takes[]` validation rejects an author writing about a spec
  outside their `specs` scope in `community.json`. A Frost DK authority does not lend
  credibility to Blood.
- **Host allowlists are real.** A URL on a host not in `WRITEUP_HOSTS` / `TAKE_HOSTS`
  (`src/validate.mjs`) fails the run red. That is deliberate: adding a host is a reviewed code
  edit, not something to route around by dropping the link and using `sourceLabel` instead.
- **Some archived 12.1 writeups (8 on 2026-09-26) cite "Wowhead 12.1 class preview" with no
  URL.** Supplying those links and dates used to be step 4's provenance repair; since the
  12.2 open the writeups sit in the immutable archive, so a found link goes in the run
  report instead. A 12.2 writeup is written with its link (`source`) from the start whenever
  one exists.
