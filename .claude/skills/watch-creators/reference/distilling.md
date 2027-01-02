# Watch creators: what counts as a read, with the cases

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when you are
unsure whether something is a read, whose read it is, or whether a creator belongs here.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

### Distillation rules promoted from `log.md` (2026-08-15 context audit)

These are the honesty rules of this skill — most were learned by a run nearly writing a
claim the source did not make. They lived only in run-log prose until the log outgrew the
Read tool (it passed the 262,144-byte gate, so a bare Read returned NOTHING) and had to be
pruned.

- **Parse `media:description` alongside the title on every discovery pass.** It costs
  nothing over the RSS fetch already being made and settled five borderline titles in one
  nightly and six in the next with no transcript spent: a description copying the title is
  the clip-short shape, a bare Twitch link is a restream. It works the other way too —
  Obli`s `0D5cRjmmfqM` was queued *against* the key-run precedent because its description
  was an explicit build breakdown, and it yielded a take.
- **Verify every distilled claim against its own transcript before committing (2026-08-07).**
  A read-only pass over each new take and metaNote: every number attached to the referent the
  creator attached it to; no causal clause inverted; no ASR mangle written as a name; no
  sentence from another video. **A claim must rest on the source it deep-links.** One pass
  caught all four at once — a guest's "triple every other healer" bolted onto the measured
  78-80k instead of the halved 38-40k hypothetical (understating the real gap by half while
  reading like a quote), izen's Mistweaver logic inverted, the ASR pseudo-name "Ullhon"
  written as a person, and "Void Blast cannot be cast while moving" imported from the 08-04
  AutomaticJak entry and absent from the cited transcript.
- **A list-mention is not a read (2026-08-07).** Never distil a claim whose only evidence is
  membership in a bare enumeration ("like BM, like Fury, like Devastation"). Require a second,
  spec-specific mention; if the spec is not named at all there is no claim. Three proposed
  metaNotes rested solely on list membership and were dropped — **Frost DK was never named**,
  the only reference being "both of the DK specs" — and two would have flipped a substantive
  prior read (Frost 07-14 positive → neutral, BM 07-06 positive → negative).
- **Never mint a `neutral` take to record that you watched something (2026-08-08).** A
  transcript with no comparative read goes to `skipped[]`. `expertRead` abstains on neutral but
  still counts that creator in the panel denominator, so a filler neutral asserts a directional
  view they never expressed AND dilutes the spec's real reads. (A neutral the creator genuinely
  expressed is fine — the defect is the placeholder.) Same trap in another shape: reading "new
  set beats old set" as a spec buff would fire for every spec with a guide video.
- **Guide-shaped content yields no take, and spec-name frequency is not a signal
  (2026-08-08).** Dungeon/boss guides, spec how-tos, gearing / loot / bonus-roll /
  embellishment PSAs, trinket guides and UI setups carry no spec-strength read — verify by
  transcript, then `skipped[]`. All **seven** dungeon/boss guides in the first unfiltered sweep
  carried zero spec reads, and their apparent spec mentions were ability names (Bound by
  Shadow, unholy mending, bloodsworn). Never mint a take from an item- or gear-level claim: a
  crafted-gear nerf lands on every spec equally, and Whispyr's "pretty strong" dagger is
  explicitly not amplified by Assassination's mastery.
- **Scarcity is when fabrication is most tempting (2026-08-07).** A spec at `ptr: null`, with
  one creator, or in a bracket the projection reports as prior-only is never a licence to lower
  the evidence bar — and anticipation ("interested to see what Frost DK would be like") is not
  a read. A targeted sweep that finds nothing must report nothing: the tank/healer raid sweep
  found one key VOD whose only "raid" cluster was a game-design opinion, and distilling it would
  have manufactured exactly the signal the run went looking for.
- **ASR gives you no speakers — get identity from metadata, not the caption track
  (2026-08-07/08).** On any transcript with guests, co-streamers or chat, attribute a claim to
  the registered creator ONLY where the transcript anchors it to them by self-reference ("my
  tier list", "it's in the description"); otherwise drop it. A Resto Druid read in
  AutomaticJak's stream was declined on that test, Maximum's `ahFknNijxh4` is a watch-along
  whose tier-list commentary is **Zorthas' script read aloud**, and the 08-13 Tactyks widening
  refused a co-stream passage for the same reason. Where scope or identity matters, harvest it
  deterministically: `yt-dlp --print "%(description)s"` yields the credited link block and the
  `HH:MM Topic w/ Guest` chapter lines — four Maximum panels gave 40 guest links and 82 chapter
  attributions at zero transcript cost, and independently confirmed Kalamazi as "Warlock" in
  all four.
- **Verify every id a discovery pass produces against the live RSS endpoint, with an author
  match, before it enters the registry, a take or the queue (2026-08-07).** The 75-agent
  discovery sweep's verifier caught **four fabricated or wrong video ids in its own output**.
  Treat a search result as a lead, never a fact.
- **A creator who authors one of our registered tier lists is firewalled from that bracket
  (2026-08-07).** Tactyks writes the Method M+ list, so every one of his entries carries RAID
  SCOPE ONLY — logging his M+ reads feeds `consensusFor` and `expertRead` from one voice on the
  same cell. Carry the constraint to any new class entry and re-verify it against the live guide
  page rather than assuming; three runs missed it and logged M+ takes anyway. **Pre-existing
  violations are an owner decision, not yours** — two live M+ Prot Paladin takes were flagged
  (08-12, 08-13); the 08-09 one was superseded on 2026-08-14 as stale (a creator's older live
  take dilutes the newer), and the 08-10 one still awaits the owner. Flag, never retire.
  **Wowhead's bylines do not trigger this firewall** (owner decision 2026-10-06). Dratnos (raid
  DPS and raid tank), Voulk (raid healer), tettles (M+ DPS), AutomaticJak (M+ healer) and YoDaTV
  (M+ tank) all author Wowhead lists (first flagged 2026-08-27). Log their takes in every bracket
  their scope allows, and leave their live takes alone (19 sat in the bracket and role their
  author writes on 2026-10-06).
  **The forecast counts each of them once** (owner decision 2027-01-01). Until then a Wowhead list
  counted as the site's, not its byline author's. Its pages now name their writers in `author`, so
  from the day a Wowhead list moves to the next season the forecast leaves out its writer's own
  reads where the list has a letter. That is the forecast's work: a run still logs the takes.
  The firewall still applies to every other registered list, Method's included. Icy Veins' raid
  lists are Panthea's (tanks), Seksi's (healers) and Petko's (damage), read 2027-01-01, so Panthea
  and Seksi give M+ takes only. It governs `takes[]`; a general creator who writes a list follows
  step 4b (e).
- **Read the lens from `patchContext` when `bracket` is absent, and never treat (creator, spec,
  date) as a unique key (2026-08-05).** A missing bracket is not "whole spec". Write an explicit
  `bracket` on every new take, and bracket-split a video whose read genuinely differs. A naive
  `bracket ?? "both"` pass on Kalamazi's Warlock sims wrongly retired three live M+ reads, and
  the correction then over-restored a fourth — there are **two** Kalamazi Destruction takes
  dated 2026-08-01, one raid and one M+.
- **PvP is out of scope, and a PvP-lens read must never vote in PvE (2026-08-09).** Duels, solo
  shuffle, BG blitz, arena, PvP tuning roundups and PvP tier lists all triage out. A PvP creator
  answering "top classes next season" is still a PvP read: Supatease reasons his from DR
  categories, snares and the stamina increase. Titles are no defence — "The Tides of The Meta
  Are Shifting", "New Meta Incoming" and "12.1 Class Changes Update Healers" all reached the
  queue and all turned out PvP-framed, their "tier list" a PvP one.
- **Detect live streams and clips from metadata, never queue them, and purge one already
  queued (2026-08-09).** `live_status: is_live` (or `duration=NA` with a timestamped title)
  means no captions can exist yet — leave it UNSEEN so the VOD is picked up next run. A
  sub-minute `duration` is a durable fact, so `seen[]`. An ended-live VOD of an already-queued
  premiere is duplicate content, not a second slot. This is not theoretical: `bqVHzvKJCuA` has
  sat queued while still live and spent a Supadata request on at least three nights, against a
  100-per-month budget then reading `limit-exceeded`. (That was the August plan. From
  mid-September to the end of November every receipt read verdict `ok` or `review-required`
  with `limit: null` and 14 to 61 counted requests per 30 days; read the allowance off the
  night's own receipt.)

- **Prove any grep/regex triage pass on a known-positive file before trusting it
  (2026-08-08).** An extractor that returns zero hits looks exactly like a batch with nothing in
  it. The first extractor in the 52-transcript sweep scored **zero hits on all 52 files** — a
  trailing `\b` in the alternation killed every prefix form ("underperform**ing**",
  "nerf**ed**") — and trusted, it would have reported an ~800k-word batch that actually held 7
  takes and 5 metaNotes as empty.
- **Measure the run's effect against `git show HEAD:dist/index.html`, never the working
  `dist/` (2026-08-08).** `npm run build` rewrites the working `dist/` (and until 2026-10-06 so
  did `npm test`, whose build smoke test now builds in a temp root), so by the time you think to
  copy it the comparison is post-change and reports zero movement whatever happened. The page's
  data is packed since 2026-12-21: read either copy with `readPageData` from
  `src/payload-pack.mjs`, never by parsing the `const DATA` line. Since 2026-12-24
  `node src/shown-changes.mjs` makes this comparison, after the build and before the commit. Same
  discipline before claiming a metaNote moved anything: the general-creator nudge is gated on
  ≥2 creators agreeing, unanimous (render.mjs), so a one-voice lane is display-only.
- **Rejected creators and blocked hosts — do not re-research (2026-08-07 / 2026-08-08).** The
  durable rule: never add a creator who recaps our own registered tier lists on screen, which
  launders our sources back into the meta nudge as an independent voice. The register:
  **Samiccus** and **Geezax** (both read Icy Veins / Wowhead / Archon aloud); **Salty Clams**
  (no caption track on any video, so the pipeline can never return anything); PiTyy, Goop,
  Atlas, Rook, MissMarvel and **Touchpadwarrior** (premise failed — "warrior" refers to the
  touchpad, 15/15 uploads are comedy Shorts); **MOARCOOKIEZ** (healers, 2026-12-24: the one
  12.2 video, zLHBW2ULP4o, reads the tier-set tooltips out on the first day, untested, and
  never says how strong a healer will be; no title, rank or team found. Tested healer reads
  would be a reason to look again); **Keystoned** (tanks: FVNz1HuQLJU builds its list on the
  Warcraft Logs PTR data the forecast already reads, so it would count twice).
  Maxroll-byline candidates stay blocked until `maxroll.gg` is added to `CREATOR_HOSTS` in
  `validate.mjs` — still absent, and a reviewed code edit by design.

### Lessons promoted from `log.md` (2026-12-08 prune)

The 2026-12-08 prune dropped the entries from 2026-09-18 to 2026-11-29 that carried these.
Each was learned by a run that got it wrong or nearly did.

**What to queue and what to skip**

- **WoW: Forever is a different product, and a roster spec in the title does not make it
  ours (2026-09-21).** Since the Forever beta in September 2026 most tracked creators also
  publish Forever leveling, PvP, talent and "class tuning" videos; a "Feral Druid Is BROKEN"
  title and a "Surprise Class Tuning (Shaman Nerfs…)" title were both Forever. Check
  `media:description` and hashtags (#WoWforever, #wowclassic) before queueing: on 2026-11-11
  a Forever video was queued on its title and spent a metered request. A title-only Forever
  judgment leaves the video UNSEEN; it goes to `seen[]` only when the video's own
  description places it in Forever.
- **`media:description` decides what to queue, never what to write (2026-09-29).** A video
  queued on a description promising an Arms comparison never said "Arms" in its transcript,
  and a description line calling a spec "definitely the weaker" was not distilled when the
  video had no captions. Titles mislead the same way (a "September 6th" title on the October
  6 pass; a "12.1.5" title on a live tuning post read aloud): frame the take from what the
  video says.
- **Check scope before spending a request (2026-10-15).** A video whose subject is outside
  the creator's `specs` is not queued (Sha on Guardian, three creators on the Subtlety
  nerf). In a multi-spec roundup, write takes only for classes the creator has a registry
  entry for: of a general "5 specs" video only the creator's own class yielded.
- **A hero-talent or build comparison WITHIN one spec is not a spec-strength read
  (2026-09-25).** Deathbringer against San'layn, Mountain Thane against Slayer, Trickster
  against Deathstalker: every comparison is inside the spec, so a sentiment would be the
  distiller's. Verify by transcript, then `skipped[]`. The same goes for bug explainers and
  mechanics PSAs. A guide that carries an explicit post-tuning read against other specs
  does yield (2026-09-23).
- **A key-run PoV with a log-link description is uncommentated (2026-10-18).** Its captions
  are NPC lines and party chat, even under a title that asks whether the spec is good. One
  verified skip per creator settles the shape; leave later uploads of the same shape unseen
  and unqueued.
- **On the runner there is no `duration` or `live_status` (2026-09-23).** A yt-dlp
  `--print` probe hits the same bot wall as captions, and nightly agents re-tested that on
  at least ten nights; do not run one. Triage live streams and Shorts from the title and
  `media:description` (a hashtag title with an empty or title-copy description is the Short
  shape), leave an unprovable Short unqueued and UNSEEN, and let a local run measure it: the
  info endpoint answers even while captions 429. Only a measured sub-minute duration is a
  `seen[]` fact (78 s and 148 s are not).
- **A podcast re-uploaded on a guest's channel is the copy already skipped** (2026-10-04),
  and **no caption track on a video days old, while a control video lists normally in the
  same session, is the durable no-caption fact** (2026-09-30): move that video out of
  `videos[]` so Supadata does not spend on it.

**What counts as a read**

- **The fight-artifact rule covers `takes[]` too (2026-09-21).** "Not very good at this
  boss", a rank-one parse on one encounter, a showing on the world boss, a single-fight comp
  aside: none is a standing read. Play rate, participation and "specs seen queuing" are
  popularity, not strength. A boss PoV yields only when the creator steps back and states a
  standing verdict himself, and then a one-encounter bright spot stays in the claim text,
  not in the sentiment.
- **A baseline or a reprise is not a new take (2026-09-25).** When a spec appears only as
  the yardstick another spec is measured against, or the creator restates an earlier read in
  one line with less detail, write nothing: the supersede rule would retire the fuller take
  for a fragment. Flag it in the log instead.
- **A read ends where the creator ends it (2026-09-19).** One creator called his spec the
  worst raid spec, then checked live and corrected himself; the correction is part of the
  claim. When a creator twice declines to call a change and then leans one way under
  pressure, the sentiment is `mixed`. A live take never carries the creator's PTR aside.
- **Boss names are the worst ASR mangle (2026-09-20).** Resolve an encounter name against
  the encounter names in `data/specs.json` metric names, or write the claim without one.
  Recurring mangles on record: "Anoli"/"Anholi" (Unholy), "blindfold" (Blightfall), "Ugly"
  (Obli), "death maneuvers" (Deft Maneuvers).
- **Prediction panels hold only what the audio states** (step 3a; 2026-09-26 to 2026-10-19).
  The on-screen list is not readable from a transcript: record only placements spoken with
  a tier, leave unspoken specs absent, and set `tier: null` with a reason for a
  relative-only or ambiguous placement. A category chart, a title ("now S Tier") or a
  Warcraft Logs ranking read aloud is not the creator's panel. An ASR-mangled tier heading
  resolves only from an explicit spoken sentence.

**Supersession**

- **`both` and a single bracket are different lenses (2026-10-04).** An M+-only take cannot
  replace a both-brackets read; both stay live. Retire a `both` take only when the new video
  gives reads in both brackets, or once separate raid and M+ takes have each replaced its
  half. On 2026-10-28 two `both` Subtlety takes were retired by M+ takes anyway (the same
  nerf, before and after testing), which also retired those creators' only raid-lens read;
  the run flagged it as an owner call and no answer is recorded. Do not repeat it.
- **metaNote lens = bracket AND kind of read (2026-10-06).** A weekly score or play-rate
  recap, a tuning-pass walkthrough, a damage-profile read, a pre-launch prediction and a
  week-one impression are distinct lenses. A new note retires that creator's live note of
  the same kind in the same bracket; a raid-only recap does not retire a raid-and-M+
  walkthrough. Write an explicit `bracket` on every metaNote, because a title naming both
  brackets makes the `patchContext` heuristic read every note as both. Check that each
  supersede target is unique before writing.
- **Supersede by video date, not by run order (2026-09-19).** A queued video can be older
  than takes already on file: record its takes `superseded: true` on arrival in any lens
  where a newer one exists. When a creator posts two videos the same day and the second
  revises the first, take each spec's read from the video that holds the final word and
  note the revised first reaction in `patchContext` (in `bookkeeping` since 2026-12-25);
  same-date supersession stays forbidden.

### Owner decisions of 2026-12-25

- **A spoken tier becomes a word by its place, not by its letter.** On 2026-12-25 one healer list
  gave Restoration Shaman and Mistweaver the same letter, one landed as `buff` and one as
  `neutral`, and swapping the word moved either forecast by 8 to 10 points. A letter means what its
  author wants it to mean: in some lists nothing stands below B. So the word now follows the place.
  - It applies when the creator ranks at least half of a role's specs in that bracket: 14 of 27
    damage specs, 4 of 7 healers, 3 of 6 tanks.
  - Specs on one tier share the tier's mean place p among the n specs ranked. With (p − 0.5) / n
    below 1/3 the read is `buff`, above 2/3 `nerf`, in between `neutral`. Healers 1 to 7 on seven
    separate tiers give 2 buff, 3 neutral, 2 nerf. One tier holding everyone gives `neutral` for all.
  - **Nobody counts by hand.** Put every spec the list places in the batch, best tier first:
    `"lists": [{ "creator": "Bear", "date": "2026-12-23", "bracket": "raid", "patchContext": "12.2 PTR",
    "role": "Healer", "tiers": [["Restoration Shaman"], ["Mistweaver Monk", "Holy Paladin"], …] }]`.
    Every take or metaNote of the same creator, date and bracket whose `patchContext` opens with those
    words then gets `listPlace: { "place", "of" }` and its `sentiment`; a live read from the same video
    does not. The list holds the specs the creator places, also those you write no read for: leaving one
    out moves all the others. Since 2026-12-28 those places come from the finished list on screen
    where it can be seen (next section).
  - `listPlace` is stored and never printed. Validation refuses a read whose `sentiment` contradicts
    it. A Discord take has no batch: work its place out by the rule above and store it the same way.
  - A letter with no such list ("I'd put it in A") says nothing by itself. Go by what the person says
    about strength; when they say nothing, it is `neutral`.
  - **New reads only.** What was saved before keeps its word, because an old take is never edited.
- **A registered guest needs no question any more.** Until 2026-12-25 every guest's read waited for
  the owner to confirm the voice (five takes landed that way in December), and another stayed a lead. A guest's read
  now lands when all three hold: the guest is registered for that spec, the description or a chapter
  names them, and someone addresses them by name in the transcript at that very passage. The
  take is the guest's, with the host's video as its link. Two out of three is a lead for the report.
  Captions still carry no speakers, so a passage where the host may be talking is not the guest's.

### Owner decision of 2026-12-28: look at the finished list

- **Why.** Petko's first Season 3 M+ list (qSWGUckhKrs, 2026-12-27) ranks all 40 specs in 82 minutes
  and names a tier aloud for seven. The other places were worked out from the order of the video and
  its chapters. The owner then sent a screenshot of the finished list, and six of the 40 were wrong. Fire
  and Marksmanship had been given a place although Petko held them back, Protection Warrior stood a
  tier too low, and Enhancement, Retribution and Outlaw were one group off. Four words and one forecast
  letter (Fire Mage raid, A+ to A) changed with the correction.
- **What was checked.** The other two Season 3 lists in force that day needed no change. YoDaTV's
  tanks (m0uDDjjcjwQ) matched the screen in all six places. AutomaticJak (znrMAAqOymQ) says all
  seven tiers aloud over gameplay, with no list in the frames sampled.
- **How to look.** Open `https://www.youtube.com/watch?v=<id>&t=<seconds>s` a minute before the end,
  pause, and press `t` for theater mode. In a pane 1024 pixels wide, all 40 icons of Petko's list
  could be told apart at 480p. An outro can cover the list, so step back until it shows. Read the
  group names too: the last ones can be "bugged" or "needs testing", which are not tiers.
- **Match icons, do not recall them.** Wowhead's three M+ tier pages print each spec's name beside its
  icon. Every spec must turn up once, or be named in the log as missing.
- **The finished list wins over the audio**, because creators move specs later in the video. Aloud,
  Petko called Enhancement one of the "GOAT" specs and Marksmanship "definitely" A. The finished
  list has the first a tier lower and the second unplaced.
- **Looking is one ordinary page view, signed out**, for a video that ranks specs and never a sweep.
  It does not replace the captions: the claim text still comes from what the creator says, except on
  a long stream (next section). The player may show captions by itself; do not collect them there
  after an HTTP 429.

### Owner decision of 2026-12-28: a long stream's finished list is enough

- **Why.** A local run can look at the list. When its caption request fails, the signed-in browser is
  no help for a long finished stream ([captions.md](captions.md)). The nightly may get the captions but
  cannot look. So it can happen that no run has both, and the video would stay in the queue for good. The first case was Kiratank's
  GjMSzDLBhC0 (2026-12-28), a list of all 40 specs finished about five hours into a stream. The owner had
  its six tank places landed without captions, then made that the rule.
- **When it applies.** The stream has ended (`--info` prints `was_live`), and the run got no captions:
  there are none yet, or the probe was refused. Captions that can be read are still read. An ordinary
  video refused its captions stays queued, because the next run's signed-in lane can read it.
- **What must be clear without sound:** whose list it is, and which patch and bracket it ranks. Take
  that from the title, the description, the chapters and the board's own title. A list by a guest, by
  chat or from another site is not the creator's read, and neither is one made for fun. If any of this
  is unclear, write nothing, leave the video queued and ask in the report.
- **Use the last showing.** The first good frame of GjMSzDLBhC0 was not the last time the list was
  shown. Step through the rest of the stream, about every two minutes, and record the final state.
- **What to write.** The claim is the place on the list and nothing more: never guess a reason.
  `patchContext` says that the place is read from the finished list on screen and that the reasons are
  not recorded, and it quotes the board's own title when that limits the list ("At the moment with
  all bugs"). The words come from the places, through `lists`, as always.
- **It replaces older reads like any other read**, also one that gave reasons. `bookkeeping` says what
  was replaced. The video then leaves the queue, so no later run fetches its captions.
