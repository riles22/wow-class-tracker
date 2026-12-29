# Watch creators: step 2 and everything about captions

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when
captions are refused, before using the signed-in browser lane, or for a receipt you do not know.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Step 2, transcripts

2. **Transcript** (videos ≥2–6h old — auto-captions lag upload). Sources in order:
   (a) **Nightly runner:** `transcript-fetch/<videoId>.json` — pre-fetched by the
   deterministic step (`src/fetch-transcripts.mjs`, Supadata captions API,
   `mode=native` = YouTube's own auto-captions; `chunks[].offset` is
   **milliseconds**). Check `transcript-fetch/summary.json` first; NEVER call the
   API or YouTube yourself in a nightly run.
   `cached:<count>` means a prior successful fetch is reused, with its original
   date. `retry-wait`, `provider-cooldown`, `budget-deferred`, or `review-required`
   leave the video pending; record the summary's reason/date without resetting
   state or fetching a replacement. `state.json` and `plan.json` are operational
   inputs for deterministic steps, not distillation sources. See
   `docs/transcript-operations.md` for the owner-operated recovery path.
   (b) **Local/residential runs:** `node src/fetch-captions.mjs <dir> <videoId> [<videoId> …]`
   (2026-12-24), the video you want most first, because it is the day's probe. It runs
   yt-dlp one video at a time with the android client, writes `<dir>/<videoId>.txt` (a
   "[seconds] text" line for every 30 seconds, for the deep links) and stops for good at the
   first HTTP 4xx or bot check. `--info <videoId> …` prints length, live status and upload
   date, which still answer while captions are refused. A json3 already saved as
   `<dir>/<videoId>.en.json3` (the browser lane's) is flattened without fetching.
   **AUTHENTICATED FALLBACK when the anonymous lane is 429-blocked (owner-approved
   2026-08-24, QUEUE-ONLY):** the 2026-08-23/24 caption 429 is an IP-scoped abuse flag on
   `timedtext` that EXEMPTS authenticated traffic (measured: the same endpoint returned
   200 for the signed-in Chrome session while every anonymous client — including the real
   player with a valid PO token — got 429). Facts that bound HOW to authenticate, all
   measured 2026-08-24:
   · `--cookies-from-browser chrome` is DEAD on this machine — Chrome's App-Bound
     Encryption fails DPAPI decryption (yt-dlp issue 10927) at the pin AND at 2026.08.19.
     Do not retry it; the fix is not a yt-dlp version.
   · The durable lane is a **cookies.txt export** (e.g. "Get cookies.txt LOCALLY", exported
     from a PRIVATE window so YouTube does not rotate the main session away) passed via
     `--cookies <file>`. The owner supplies the file; never read browser cookie stores directly.
   · The interactive lane is fetching INSIDE the logged-in browser session (credentials
     never leave Chrome): replay the player's own pot-bearing `timedtext` URL captured from
     the network log while CC is on, then save the json3. A BARE `captionTracks[].baseUrl`
     returns an empty 200 without `pot` even authenticated, and a pot borrowed from another
     video also returns empty 200 — PO tokens are content-bound; only the player-minted URL
     for THAT video works.
   · **Long `was_live` VODs have no browser route at all**: their captions stream in-band
     over SABR (`sabr=1` videoplayback), so no `timedtext` request ever fires to replay, and
     `get_transcript` 400s on them even for YouTube's own logged-in UI (trusted click,
     measured on a 9h33m VOD). Those wait for Supadata or for the flag to clear, except one that
     ranks specs: its finished list is enough (SKILL.md, step 3b).
   · Do NOT build on `youtubei/v1/get_transcript` generally: anonymous requests 400
     ("Precondition check failed") even with full context + visitorData + SAPISIDHASH, and
     where it does work (logged-in UI, normal videos) it returns coarser sentence-chunk
     segments than the json3 track.
   Scope discipline: authenticated fetching ties volume to the signed-in account, so it is
   a bridge for the QUEUED BACKLOG (a handful of videos), never for breadth sweeps — an
   unfiltered sweep through the account is exactly the volume shape that flagged the IP.
   Pace `--sleep-requests 3`+ and stop on the first error of any kind.
   **Since 2026-10-30 the interactive lane runs in the designated Brave session** (the same browser
   local-run's browser lane uses, through Claude in Chrome), and scheduled local runs use it
   unattended for the queue. It is not immune: on 2026-10-30 the logged-in player's own
   pot-bearing request came back 429, and the run stopped there with no retry. Mechanics
   that cost a run each (2026-12-08): an async snippet needs top-level `await`; with
   captions already on, clear the resource-timing buffer and toggle captions off and on
   before looking for the `timedtext` entry.
   (c) **Neither available** → queue it in `data/pending-transcripts.json`
   (`{id, creator, title, published, queuedAt}` — the machine queue the deterministic
   step drains, at most 25 requests/run plus its configured allowance); log.md keeps the
   human-readable trail. Remove a video from the queue ONLY once distilled or
   transcript-verified-skipped.
   **The QUEUE stays keyword-filtered even on a local run.** The unfiltered sweep above
   applies to what you fetch YOURSELF with yt-dlp, which is free. Anything you hand to the
   queue is drained by Supadata using metered requests, so queueing every
   title-irrelevant video a local run happened to fail on would spend the nightly's quota
   on exactly the content the nightly filter exists to avoid. Locally: fetch broadly, queue
   narrowly — if yt-dlp fails on a video whose title carries no class/spec/12.1/12.2/Eclipse/Season
   signal, record it in log.md and move on rather than queueing it.
   **When you transcript-verify a video and distil NOTHING from it, move it to the
   `skipped[]` lane in the same file** — `{id, creator, title, reason, verifiedAt}`, where
   `reason` says what the transcript actually turned out to be. Validation enforces the
   shape and, since 2026-08-21, the ONE-RECORD rule: the lanes are a **precedence ladder**
   — distilled (cited by its take/metaNote url) > `skipped[]` > `seen[]`, with `videos[]`
   meaning "still waiting" and overlapping none of them — and an id may sit in exactly one.
   That sentence used to promise more than the code did: only the `videos[]` pairs were
   checked, so `skipped[]`+`seen[]` and distilled+anything went unenforced, and **seven ids
   were sitting in two lanes at once with `npm run validate` reporting clean** (one of them
   a video carrying 39 live metaNotes). Fixed in the same commit that closed the gap; the
   error names which record to keep and which to drop. This lane is DURABLE: before it
   existed (added 2026-07-31), "verified-skipped" lived only in log.md prose, every run
   re-derived its seen-set by regex over that prose, and Shadarek's comedy tier list
   `Z8Jygl_NpF4` came back three separate times — each costing a transcript fetch and a
   re-read. **Step 1 discovery must treat `skipped[]` ids as already-seen**, exactly like
   distilled ones. Only re-open one if you have a positive reason (e.g. the creator
   re-uploaded different content under the same id), and say so in the log.

## Gotchas

- `--print` combined with sub-download flags **silently enables simulate mode and
  writes nothing** — run metadata print and sub download as separate invocations.
- RSS endpoint throws transient 404 bursts that clear in minutes — retry with backoff,
  don't fail the run. The bare timedtext API is dead (200 with 0 bytes); don't use it.
- Auto-captions are ASR: WoW vocab gets mangled ("dragonfly talents" = Dragonflight,
  "It's Jack" = Jak). Never quote captions verbatim without the timestamp link;
  paraphrase in the claim text.
- NEVER install or upgrade yt-dlp in-run — the version is pinned in requirements.txt
  (Dependabot proposes weekly bumps; the nightly preinstalls the pin). Extractor rot
  shows up as sudden parse failures across ALL videos: record it in the run log and
  leave the bump to Dependabot review.
- **Runner bot-wall — SETTLED (2026-07-17):** the datacenter-IP "Sign in to confirm
  you're not a bot" wall blocks direct yt-dlp transcript fetches from runners
  (residential IPs unaffected). The `youtube:player_client=android` extractor-args
  workaround was tried and FAILED (2026-07-17). The landed fallback is the **Supadata
  captions API** — a deterministic pre-agent step (`src/fetch-transcripts.mjs`, drains
  `data/pending-transcripts.json`, `mode=native` = YouTube's own auto-captions). Agents
  do NOT fetch YouTube directly on the runner: queue in-scope videos to
  `pending-transcripts.json` and the transcript step drains them; genuinely IP-blocked
  videos catch up in a local run. This decision is closed — do not re-litigate the
  android client or re-judge the fallback.
- TOS: low-volume personal-use transcript fetching only. Store summaries + short
  excerpts with links, never redistribute full transcripts. RSS is explicitly public.
- Framing: label takes "Creator take — <name>, <date>"; require 2+ independent
  creators before describing anything as community consensus; tag patch state
  (announced changes get retuned before ship).

## Two kinds of 429

- **Two different 429s, and confusing them costs a whole run (2026-08-06 / 2026-08-14).** An
  ISOLATED 429 on one caption download while the info fetch succeeds is transient throttling —
  `MdvcFzV0tmI` landed clean on a retry moments later, **without** `player_client=android`, so
  retry once before recording it unreachable. (The bot wall is the "Sign in to confirm you're
  not a bot" block, a different failure.) A 429 during a BATCH sweep is a rate-limit block that
  retries DEEPEN: 42 videos through one invocation drew a 429 that survived 30/60/90s backoffs,
  a 4-minute cooldown and a 7-minute cooldown — **0 of 42 transcripts retrieved**. Pace from the
  start and stop on the first 429. `--list-subs` is never rate-limited, so caption availability
  can still be probed mid-block. A THIRD shape landed 2026-08-23/24: a
  PERSISTENT 429 on every caption download across days and disjoint videos while
  `--list-subs` and the info endpoint stay healthy — an IP-scoped abuse flag on the
  timedtext service, not throttling. No client change fixes it (even the real player's
  PO-token requests 429 anonymously); it should decay after 24-72h of zero caption
  traffic or an ISP IP rotation, authenticated requests are exempt (see the
  authenticated fallback in step 2), and a run that hits it spends AT MOST one caption
  probe before stopping. **Three statements in this bullet did not hold up after
  2026-09-24** (the decay, the retry, and the authenticated exemption): see "The timedtext
  flag is the normal state" in the 2026-12-08 section below, which is the current rule.

## Transport lessons from the 2026-12-08 prune

**Transport**

- **The timedtext flag is the normal state since 2026-09-24, not an incident.** It held on
  most local runs into December with single clear days (10-21, 10-24, 10-29, 10-31, 11-14,
  11-30), and the daily probe is itself caption traffic, so the flag may never get the quiet
  24 to 72 hours the bullet above expects. Per run: one caption probe on the first queued
  video. If it succeeds, continue, one video per invocation, paced. On a 429, stop, do not
  retry without the android client (eight such retries from September to November cleared
  nothing; the retry is right only for a first isolated 429 on a healthy day), go to the
  in-browser queue-only lane (step 2), and leave the rest to Supadata.
- **Stop conditions in a caption loop are `^ERROR` and `HTTP Error 4xx`, nothing looser
  (2026-09-19).** yt-dlp's impersonation WARNING contains the word "errors" and false-stopped
  a loop whose caption had landed; five days later a loop with no check ran on through three
  429s. Print metadata in a separate invocation, fetch one video per invocation, and test
  the output after each. (`src/fetch-captions.mjs` works this way since 2026-12-24.)
- **Poll feeds with parallel `curl -m`** (2026-10-07: an untimed Node fetch hung on one
  feed), and **print a known-positive self-test of the nightly keyword filter every run**
  (2026-10-03: the trailing-`\b` trap above recurred there). `src/sweep-videos.mjs` gives
  each feed 20 seconds and three tries; that filter and its self-test stay the nightly's job.

## Handing a video to the next run (2026-12-24)

- **Only the queue hands a video on, because nothing reads a log for ids.** Runs had begun to end
  their log entry with a "Next run, first" line and to queue none of the names on it. An
  interactive session named Kiratank's 12-23 stream about the PTR meta (`uYcIqWZNGek`) that way,
  as a read that might give a tank its third voice, and neither local run after it had the name on
  its list.
  In the second of them the caption script printed three videos it never reached after a 429, and
  those stayed out of the queue too. The other way worked the same day: the morning run queued the
  video it was refused (Sha `r8PE2enGlWU`), and the nightly read it about two hours later and
  landed a Brewmaster take.
- **Do not make the sweep read names out of the log instead.** That is how 231 ordinary words once
  passed for video ids ([discovery.md](discovery.md)). `src/add-log-entry.mjs` only reminds the run
  that is writing the entry, since a channel called `Kiratank_tv` has the shape of an id.
- **What it costs.** A run names two to five videos, and the next local run reads some of them
  free. The nightly's service had counted 56 requests in the 30 days to 12-24, against a limit of
  25 in one night. It asks again for a video without captions after 1, 2, 4 and 7 days
  (`docs/transcript-operations.md`), so a live or upcoming stream still stays out of the queue.

## A dubbed video's `en` track is a translation (2026-12-28)

- **What happens.** YouTube dubs some videos into other languages and captions every dub. yt-dlp then
  lists one entry per dub under the automatic name `en`, each with `tlang=en` in its address: that
  dub's captions, machine-translated back into English. The video's own entry stands among them, and
  yt-dlp downloads the last one. Until 2026-12-28 the recipe and the script asked for `en`. The
  original has a name of its own, `en-orig` (`lang=en`, no `tlang`).
- **Measured** with yt-dlp 2026.12.12, video information only, by the last json3 under `en`. A
  translation on all eight videos refused with a 429 that were looked at (m0uDDjjcjwQ, znrMAAqOymQ,
  N-1WShrC-fY, uc1e8CtMPDI, 8kQG912OCnI, X79iD7wrkak, r8PE2enGlWU, 4W2Ju64Iu68) and on four that had
  landed (1NlIHBC-gh8, yYMvIw1Arn8, 9pmu8UGX7TM, IHejgfDKrAo). The original on qSWGUckhKrs, uYcIqWZNGek
  and TbNAgwh8rr4. **Judge by the last entry, never the first:** on four of these the original stands
  first and a Spanish dub last, and a first look called two of them clean. A video with 20 dubs has a
  track list of 11 MB.
- **What it does to the text.** Names go through two translations: "Obedience Priest" for Discipline,
  "Corruption" for Affliction, "Reaper of Souls" for Soul Reaper.
- **How to recognise one without its address.** The translator breaks lines without regard to
  punctuation, so about one line in twenty opens with a lone comma or full stop. That held for both
  saved translations and for no line of 41 other files. In the text of older sessions it picked out
  9pmu8UGX7TM and IHejgfDKrAo before their track lists confirmed them. `readsTranslated`
  (`src/fetch-transcripts.mjs`) tests it on a file the browser lane saved and on the nightly's
  transcripts.
- **The browser lane** replays whatever the player asked for, and so far that was the original: no
  stray mark in the nine videos whose text is still in the saved sessions, two of them with about 20
  dubs (pb9tELxRc5k, vL4TdeyRpBw). The player would ask for a translation with auto-translate chosen,
  and for another language with a dub playing.
- **The nightly** asks its provider for `lang=en&mode=native`. The provider's documentation does not
  say which track it picks on a dubbed video, and it answers in another language when it has no English.
  So the script can only report it, under `notOriginal` in the summary.
- **Whether translations cause the 429s is likely but not proven.** All eight refused videos above
  were translations, and 41 of the 43 saved files are originals. But four translations landed too. The
  Forever tracker asks for `en-orig` on the same PC and met no 429 from 12-14 to 12-28. The first two
  requests of this script for `en-orig` landed as well (12-29, about 02:28 UTC), under two hours after
  that day's 429. Keep the one probe and the stop, and compare after a few weeks.
- **What it cost.** The eight live reads taken from 1NlIHBC-gh8 and yYMvIw1Arn8 were compared with the
  original on 12-28 and hold up. Both runs had seen that the text was a translation and kept only
  the clear statements.
- **Limit.** `en-orig` is what YouTube heard in the English audio. For a creator who speaks another
  language it would be an English dub. No registered creator is known to.
