# PTR watch: lessons promoted from the log

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it for a hard case of
attribution, scope, an edited post or a tuning topic.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

### Lessons promoted from `log.md` (2026-10-06 prune)

The 2026-10-06 prune dropped the entries that carried these. Most of them failed quietly: the
run looked healthy and recorded something false.

- **A Blizzard forum topic's `.json` needs its slug, or `curl -L`** (2026-08-31). The bare
  `us.forums.blizzard.com/en/wow/t/x/<id>.json` form answers HTTP 301 with a zero-byte body,
  which reads exactly like a dead topic. Use `/t/<slug>/<id>.json`, or follow the redirect.
- **A blue name on a post number is not a blue post** (2026-08-31). Discourse records
  moderation as posts: "#5 | Linxy" in topic 2342331 was `post_type: 3` with
  `action_code: "pinned.enabled"` and an empty `cooked`, which is Linxy pinning the topic.
  Read a post as content only when `post_type === 1` and `cooked` is non-empty, or a
  moderation event gets distilled as tuning; `details.participants` (Linxy at
  `post_count: 1`) confirms it. Likewise `posts_count` below `highest_post_number` (17
  against 19 on thread 2317811) means deleted replies, not missing blue posts.
- **Take a Wowhead news id from the RSS item's `<link>`, never from memory** (2026-09-02: a
  first draft of an entry carried 382731 for the real 382716 and was caught before commit).
- **Check a lead against the official forum before believing it** (2026-09-03). Forum search
  answers at `search.json?q=<terms> order:latest`; read a hit's posts and count the staff
  ones. A "12.1.5 PTR delayed" topic found that way had 8 posts, all from players:
  speculation, not a source. The PTR forum category's id changes with each patch (12.1.5's is
  345), and what matters there is its staff topics. A running PTR realm is not by itself a
  forecast cycle (2026-09-14: category 345's only staff topics were the configured 12.1.5
  thread and a Kith'ix raid-testing timetable with no tuning in it).
- **A "Class Tuning Incoming" post has a lifecycle** (precedents from 2026-08-15 on; the
  Sept 22 pass is the worked example: announced 09-18, amended 09-21, shipped 09-22).
  · Log it when it is ANNOUNCED, dated by the post, although it applies at a later
    maintenance (`kind: "build", realm: "live"`, step 3b).
  · It gets edited after posting, sometimes with a reply announcing the changes ("Made the
    following changes to the original post") and sometimes silently. Re-read the post's
    `version` every run until it ships; when it moves, amend the existing entry's highlights
    in place and note the version and edit time in its `label`. A second entry would count
    the restated lines twice in the outlook tally.
  · When it ships, the running hotfix compilation (topic 2437078 for 12.1.7; 2382684 was
    12.1.5's, 2336376 12.1's) restates it as new Classes sections. Diff each against the stored entry and
    resolve the matching ones `irrelevant`, giving that reason, never `applied`:
    `buildRefCovers` needs the referenced entry to cite the compilation's own topic, and
    applying would double-count. Only lines that appear nowhere but the compilation earn a
    new entry.
- **Amend the same way when an applied section is edited without a new date or reply**
  (2026-09-11: a 09-09 Shaman fix was re-attributed from Totemic to Stormbringer). Correct
  the stored highlight to the new verbatim wording, note the version and edit time in that
  entry's `label`, and re-resolve the section `applied` against the corrected line. Neither
  the RSS date sweep nor the Wowhead mirror can surface such an edit; the ledger catches it.
- **The Wowhead mirror can lag the forum post and misspell it; store the forum's wording**
  (2026-09-18: news=382999 was published off version 1 of the Sept 22 tuning post, and one
  PvE line differs from version 2; 2026-09-03: news=382725 wrote "Bladetorm" where the blue
  post says Bladestorm). The mirror is the `wowheadUrl` citation; the text comes from the
  canonical post.
- **Count set-bonus keywords before calling a post set-free** (2026-09-19): "set bonus",
  "-piece" and the raid's name (Venomous Abyss this season). A post with no hit needs no
  `tierSet` change; any hit sends you to step 3's tier-set procedure.
- **A running topic's title lags the edit that appends a section** (2026-08-31). Read the
  hotfix compilation's own dated sections in the body, not its title, before deciding nothing
  new landed.
- **Attribute by the notes' heading structure, not by a line's wording** (2026-08-31
  Affliction/Hellcaller, 2026-09-02 Warrior/Bladestorm, 2026-09-09 Priest/Flash Heal). A line
  under a SPEC heading stays with that spec even when its text names a hero tree. A line under
  a bare CLASS heading is `Class (class-wide)` even when its text names specs. Read the post
  with its `<ul>` nesting intact; a flattened copy cannot show which heading a line sits under.
  A line straight under "Classes" with NO class heading (2026-12-02, topic 2437078: a
  Parry/Dodge-from-stats fix) goes in the entry's `Non-class:` line, attributed to no spec.
  The collector makes it a section of its own, headed by its own text, with no spec scope; it
  cannot be `applied` and resolves `irrelevant`, naming the Non-class line that carries it.
- **A date line nested inside a list item is invisible to the collector** (2026-10-26, topic
  2382684): a broken bold left “October 14, 2026**” inside the last item of the October 15
  Quests list, so the Druid section after it is dated 2026-10-15. Its feed entry keeps
  Blizzard's date, 2026-10-14, and the section resolves `irrelevant` as covered there,
  because an applied reference must carry the section's own date. If Blizzard repairs the
  heading, the section is replaced by a 2026-10-14 one: resolve the removal as superseded by
  the repaired heading and apply the new section against the 2026-10-14 entry.

**Owner decisions (2026-10-06).** Three practices grew up in the pruned range without a
recorded decision; the owner settled them on 2026-10-06.
- **A line under a bare hero-talent heading** (a `Hero Talents › <Tree>` block that is a
  sibling of the spec blocks, with no spec heading over it) is logged in the hero-tree form,
  `Class (<Tree> hero talents) — …`, as on the 2026-08-18 and 08-20 Hellcaller entries, and
  the entry's `specsAffected` names the specs that can take that tree. Take those specs from
  a fetched source (the notes' own wording, or the tree's hero-talent page), never from
  memory. If nothing fetched settles it, name none and say so in the run report: render.mjs
  stays silent rather than guess. `specBuildChanges` attaches a hero-tree line only to specs
  the entry names outright, and since `specsAffected` is per entry, the line also reaches a
  spec of that class that the entry names for another line; that is a known limit. The four
  earlier lines logged as `Class (class-wide) — <Tree>: …` (2026-08-27 Rogue/Deathstalker,
  08-28 Shaman/Farseer, 09-10 Mage/Spellslinger, 09-18 Druid/Wildstalker) stay as they are and
  still reach every spec of their class: the decision covers new entries only, so no outlook
  arrow moves after the fact.
- **A standalone official topic with no class content** (encounter or trinket tuning) gets a
  feed entry, as it has since 2026-09-14 (the 09-14 raid and 09-15 trinket tuning topics, the
  10-06 encounter tuning): `kind: "hotfix"` with an explicit `realm: "live"`,
  `specsAffected: []`, `Non-class:` highlights, and the label naming the topic and post.
  validate.mjs requires `realm` on every entry dated on or after `BUILD_REALM_REQUIRED_FROM`
  (the 09-14 and 09-15 entries predate it and read live by the kind default), makes a hotfix
  cite its Wowhead round-up as `wowheadUrl`, and refuses a hotfix `forumUrl` or
  `forumPostNumber`, which is why the topic lives in the label. The entry reaches no drawer
  and casts no vote, and it keeps the feed a complete record of official tuning. (Runs
  before 09-14 logged nothing for the same shape: 08-27 Coiled Altar, 09-01 Vashnik.)
- **No history snapshot after a local run whose only data change is bookkeeping**, such as
  the ledger's `checkedAt` stamps (step 8). A snapshot dated after the newest manifest reads
  as proof of life to the freshness heartbeat and can hide a missed nightly (the 2026-09-02
  case in docs/project-record.md). The 2026-09-13 local run skipped it and the 09-18 one wrote one;
  skipping is the rule now.

### Lessons promoted from `log.md` (2026-12-09 prune)

The 2026-12-09 prune dropped the entries from 2026-09-19 to 2026-12-01. These lived only
there. (The relevance-order trap of Wowhead's news search went into that bullet above.)

- **WoW: Forever posts look like retail ones; decide on the body, never the title**
  (2026-09-27 to 11-25). Forever shares the forums, the staff authors, the post titles and
  Wowhead's RSS. Topic 2404092 "Class Tuning Incoming - November 10" (Hunter pets,
  Voidwalker, Affliction, Enhancement) and Kaivax's "Balance Druid Adjustments - November 25"
  (topic 2429007, forum category 347) were both Forever, and so is the hotfix topic 2403040
  that tops the blue-post feed on quiet days. Read the first post before logging anything.
  Forever material never enters `data/ptr-builds.json`, in any kind or realm.
- **When Wowhead's blue tracker refuses, read the forum's own staff-post feed.**
  `https://us.forums.blizzard.com/en/wow/groups/blizzard-tracker/posts.json` lists recent
  staff posts as plain JSON. With `search.json` it covered the 2026-11-14 run, when the blue
  tracker answered 403 to a home curl, and it helped find the 12.1.7 compilation topic
  2437078 on 2026-12-03. Its newest items are often Forever (above).
- **The EU mirror of a hotfix compilation can lead the configured US topic; cite the US topic
  anyway** (2026-09-25). Linxy posted the September 24 block on eu.forums topic 625785 while
  US topic 2336376 had not carried it yet. Reading the EU post is fine, but `buildRefCovers`
  (`src/official-notes.mjs`) accepts only a `us.forums.blizzard.com` URL naming the
  configured topic id, so an entry citing only the EU post can never back an `applied`
  section. Put the US topic URL in the entry's `forumUrl` or label as well, and re-read the US
  post on the next run. (12.1.7's compilation, US 2437078, is mirrored on EU 647742.)
- **Blizzard's "Player versus Player" heading decides PvP scope, in both directions**
  (2026-09-23, 09-24, 09-30). Rule 3c reads a line's wording; the heading also counts. On
  09-23 Retribution's "Hammer of Light damage increased by 20%" carried no PvP qualifier but
  sat under the PvP heading: it was the PvP half of a change whose PvE half (+50%) was already
  logged, so reading it as PvE would have double-counted and misstated the value. On 09-30
  Evoker's Merithra's Blessing school change sat under a PvP heading with no qualifier either.
  The other way round, a Classes line that stops PvP adjustments applying in PvE (Windwalker,
  09-24) is a PvE change and is in scope.
- **A class section's spec scope can be wider than its lines** (2026-09-23, topic 2336376).
  `sectionsForPost` scopes a class block to the whole class when any item directly under the
  class heading is not a spec heading: a class-level developers' note (Mage and Warrior that
  day, each with a line for one spec only) or a sibling `Hero Talents › <Tree>` block (Druid).
  Say so in the resolution's reason. An `irrelevant` resolution is unaffected, but an
  `applied` one must reach every spec in that scope (step 3). If the honest highlight does not,
  leave the section `unresolved` and raise it with the owner; never widen a line to fit.
- **An outlet's computed impact is not an official value** (2026-09-24, 10-02). Wowhead gave
  "12% single target / 6% AoE" for a Blightfall bug fix (news=383075); figures like it are
  that site's own estimates, so store Blizzard's wording only. Articles such as "Expected DPS
  Changes with September 22nd Class Tuning" (news=383037) are site analysis, not sources.
- **The forum's revision history is not public** (2026-09-21; the `revisions` endpoint
  answered 403 again on 2026-12-09). Diff an edited post against the stored highlights, plus
  any staff reply that lists the edits ("Made the following changes to the original post",
  reply #107 on topic 2354340). A silent edit has only the stored highlights to diff against.
- **A local re-fetch that changes no section still moves each source's `checkedAt`**
  (2026-10-19 to 11-22). `check-official-notes` compares the ledger's `checkedAt` with the
  fresh receipt's, so a ledger left as committed fails "ledger does not match trusted current
  source revision/section inventory" on that field alone. The October and November local runs
  left it as committed and accepted that failure; step 4 says to keep check times exactly as
  received, and the bullet above says to skip the snapshot when that is the only change.
