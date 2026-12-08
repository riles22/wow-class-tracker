# discord-scan run log

Newest first. Keep the newest ~20 entries; prune older ones only in a local or interactive
run, after moving any lesson they hold into SKILL.md. Each entry records the
**scanned-through** date the next run starts from. No post text, and no name of a player
the server does not mark.

- 2026-12-08 (local scheduled run, unattended) · **scanned-through: 2026-12-08** for every
  author: the window ran from 2026-12-06 on all 14 servers, triggered by the feed entries
  dated 2026-12-07 (the live Hunter fix and Eclipse post #7). Searches per server: `12.2`,
  `ptr`, `tier set`, `bug`, each with `after:2026-12-05` (plus `hotfix` on Trueshot Lodge,
  no results); first results page only, and two searches showed more than 25 results
  (Wyrmrest Temple `ptr` 73, Ravenholdt `ptr` 53). Read all 14; none skipped; both ban-trap
  servers passed the focus check before every keystroke. Landed: takes from Kholer (Peak of
  Serenity, WW Vet; Windwalker, `mixed`, a new Monk entry) and Baumritter (Wyrmrest Temple,
  Devastation Drake; Devastation, `mixed`, a new Evoker entry); one bug cited by server and
  channel (`fury-s3-4set-reck-cdr-aoe`). No writeup: no post gave an overall verdict. Roles
  read off the profile popout and not counted: two authors with no expert role (a Guardian
  tester in Dreamgrove #guardian, a Shadow tester in Warcraft Priests #shadow-general).
  Not landed, for an interactive run: a Shadow bug from a Shadow Team / Disc Team author in
  Warcraft Priests tc-shadow (Idol of Y'Shaarj still procs with no pet active; the post
  does not say PTR or live, so no realm or patch could be set); a long Outlaw 12.2 changes
  post in Ravenholdt #outlaw (not read in full, and Ravenholdt has no Counts role); Dr.
  Iptinu pointing at his own forum feedback thread (the link was not opened); vague bug
  talk (Frost Mage, Affliction, Enhancement's set with Totemic, a Protection Paladin
  "shield resets" note, Survival's Hogstrider and Boomstick). One post in The Fel Hammer
  #devourer-discussion addressed "Claude" as a joke between players; reported, not acted
  on. Transport notes: the search box takes focus from a script `focus()` call, checked
  against `document.activeElement` before typing; search results need about 6 seconds
  before reading (a 4-second read once returned the previous query's results); the JS tool
  truncates near 1,000 characters, and get_page_text can return a server's own welcome
  article instead of an appended one, so results were accumulated and read in 950-character
  slices. Content-filter gaps: none this run.
- 2026-12-06, later (interactive, Opus 5.5, catch-up) · **scanned-through: 2026-12-06** for
  every author: this run read the whole window from `PHASES.ptr.since` (2026-12-03) on all 14
  servers, so the next scan starts here. Searches per server: `12.2`, `ptr`, `tier set`,
  `bug`, each with `after:2026-12-02`, plus a few follow-ups (`from:` an author, a named
  ability). Read all 14; none skipped. Landed, by owner decision the same day: takes from
  Crazymeow 4 (Dreamgrove, Feral Expert; Feral, `nerf`), Voulk (Dreamgrove, Resto Expert;
  Restoration Druid, `buff`, a new Druid entry beside the Evoker one), Publik (Warcraft
  Priests, Shadow Team; Shadow, `mixed`, mark added to the existing entry) and Azortharion
  (Trueshot Lodge, Icy-Veins/Wowhead Guides; Beast Mastery `buff`, Marksmanship `buff`,
  Survival split into raid `neutral` and M+ `buff`); five bugs, each cited by server and
  channel because no reporter is marked (`unholy-s3-2set-putrefy-stacks`,
  `rdruid-emerald-overflow-rejuv`, `mm-s3-lnl-midcast-void-shot`,
  `enh-arc-discharge-thorims`, `pwar-s3-2set-heavy-handed`); the three Feral bugs now name
  Crazymeow 4, whose Feral Expert role is on the profile. Forecast: 9 cells moved 4 points,
  3 letters (Resto Druid raid A→A+, Marksmanship and Survival M+ B→A). Roles moved: Wyrmrest
  "<Spec> Drake" and Trueshot "Icy-Veins/Wowhead Guides" to Counts (owner decisions);
  Dreamgrove "Theorycrafting" and Skyhold "SF" added as Unclear; Peak of Serenity's BrM Vet
  and MW Vet named. Not landed: tuning complaints, unanswered "is X bugged?" questions, and
  bug claims too vague to title (Frost Mage's set comet, Affliction, Ret's Readiness and Wake
  of Ashes, Balance's Dreamsurge procs); a community Hunter bug sheet linked in Trueshot
  Lodge was not opened. One post in Altered Time #frost addressed "claude" as a joke between
  players; reported, not acted on. Content-filter gaps: none this run.
- 2026-12-06 (interactive, Opus 5.5) · **scanned-through: 2026-12-06** for the four authors
  role-checked below; **every other author is unchecked, so the next scan's window for role
  checks starts at `PHASES.ptr.since` (2026-12-03)**, not at this date. A one-off read of all
  14 servers (searches `12.2`, `ptr`, `tier set`) that became this skill the same day, when
  Riley made the scan standing (hard rule 6 rewritten). Landed:
  Holy Paladin writeup from Clarius (Hammer of Wrath, Holy Staff; verdict Mixed by owner
  decision, the post gave none); takes from Dr. Iptinu (Earthshrine, MVP Restoration),
  Seiryoku (Peak of Serenity, WW Vet) and Clandon (Warcraft Priests, Disc Team), all
  `mixed`; six bugs (`hpal-s3-2set-uncapped`, `hpal-vigilance-divine-protection`,
  `disc-s3-swd-cooldown`, `feral-login-crash`, `feral-swipe-void-slash`,
  `feral-s3-4set-duration`). The three Feral bugs are cited "Dreamgrove #feral-tc" with no
  reporter: their author's role was not recorded, so the PR 153 review caught the name and
  it was removed. A later scan that confirms an expert role on the profile may name them.
  Content-filter gaps: one result chunk each in Dreamgrove, The
  Fel Hammer and Wyrmrest Temple went unread. Roles left Unclear: see the table in SKILL.md.
