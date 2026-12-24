# Refresh metrics: Warcraft Logs in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it for a receipt SKILL.md does not
list, for the reviewed recipe's numbers, or before touching credentials.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## WCL API (preferred when configured)

**Nightly CI (2026-07-14 re-audit): the agent has NO WCL credentials.** A deterministic
pre-agent workflow step runs `src/fetch-wcl.mjs` with `WCL_CLIENT_ID`/`WCL_CLIENT_SECRET`
scoped to that step alone and writes `wcl-fetch/evidence.json` — on the runner, read
that file and record the WCL manifest rows named in required-sources.json (currently
wcl-live-raid and wcl-live-mplus) from it; never fetch warcraftlogs.com
yourself there (the publish gate cross-checks a pre-agent copy of the evidence, so a
fabricated WCL "success" fails the publish). Everything below applies to LOCAL runs.

Local credentials come from these sources, checked in this order:
1. **Environment variables** `WCL_CLIENT_ID` + `WCL_CLIENT_SECRET` (also what
   `src/fetch-wcl.mjs` reads — you can run it locally to reproduce the CI evidence).
2. **`.claude/skills/refresh-metrics/config.json`** (see `config.json.example`) — the
   local path. Its keys are **`wclClientId` / `wclClientSecret`**, which are NOT the
   env-var names above. Nothing under `src/` ever reads this file — `fetch-wcl.mjs` and
   `wcl-probe.mjs` take `process.env.WCL_CLIENT_ID` / `WCL_CLIENT_SECRET` and nothing
   else — so if you are driving either script from the file, map the keys across
   yourself. Reading it as `clientId`/`clientSecret` silently yields `undefined` and the
   token POST fails with a bare **401** that looks exactly like revoked credentials; that
   misread cost a local run on 2026-08-13 and was logged as a doc nit on 08-08 before
   this line was corrected.
3. **`.agents/skills/refresh-metrics/config.json`** — the ignored machine-local legacy
   adapter location, used only if the environment and canonical `.claude` config are
   absent. It has the same `wclClientId` / `wclClientSecret` keys. Preserve this local
   credential file when regenerating skill adapters; never copy it into tracked skills.

If credentials are present, use the sanctioned v2 GraphQL API: POST
client-credentials to `https://www.warcraftlogs.com/oauth/token`, then query
`https://www.warcraftlogs.com/api/v2/client` (zone rankings/statistics by encounter,
difficulty, metric). If none are present, leave every Warcraft Logs row as it is, record the
requirement honestly, and remind the user ONCE per session that a free client can be registered
at warcraftlogs.com/api/clients/. There is no HTML fallback: those pages answer with a
verification challenge.
Never commit config.json or echo the secret (env or file) into logs, commits, or reports.

## Sources & recipes

- **Warcraft Logs**: `node src/fetch-wcl.mjs` performs the supported, bounded WoW
  leaderboard collection and applies it before the nightly agents run. Locally map
  credentials as above without printing them. `src/wcl-live.mjs` pins the S2 identity,
  roster, encounters, page cap, minimum sample, and exact +10 bracket mapping. Read
  `wcl-fetch/evidence.json` plus `updates.json`; never recompute or edit these metrics
  agent-side. Run `node src/check-wcl-metrics.mjs` after any merge.
  New metric names start **Leaderboard median DPS/HPS (S2 Mythic/M+10: encounter,
  top 100)**. They are per-encounter first-page medians of up to100 ranked entries
  (minimum10), not population medians or unique-player medians. Entries may repeat
  characters. The date range spans the partition's included logs, not a rolling week;
  `asOf` is the newest log date and `sample.observedAt` is the check instant. Empty or
  sparse cuts remain missing/retain prior observations, except an older-partition row after
  a reviewed switch: the collector retires it once its pool has refreshed on the pin
  (`updates.retire`, owner decision 2026-10-27). No pooling across encounters.
  Raid: zone53, partition2 (12.1.5, reviewed switch 2026-10-26), difficulty5, size20, nine
  pinned raid bosses (Kith'ix 3513 joined in the switch) excluding Nymrissa3379. M+: zone55, partition1, difficulty10, size5, **bracket9 = key+10**;
  validate `brackets.min=2,bucket=1` and each returned `hardModeLevel=bracketData=10`.
  Five spec aliases per request, inter-request pause, one bounded transport retry,
  hourly-budget checks, three consecutive failures stop, and12-minute total budget.
  Success for `wcl-leaderboard-raid/mplus` requires the collector's successful bracket
  status and matching landed rows; exact trusted updates and retained rows are checked
  independently on publication. On `merge-failed` nothing landed: record both rows
  `parse_error` with `evidence.detail`. Publication then holds every WCL row exactly and
  still publishes the rest (owner decision 2026-10-27). The old `wcl-live-raid/mplus` requirements remain
  unreachable until a genuine aggregate endpoint is validated. New leaderboard data
  cannot refresh their old medians. **Partition supersession (guard since 2026-09-25):**
  when WCL lists a zone partition above the pinned one or outside the recipe's
  `reviewedPartitions`, that bracket's receipt is `partial` with `supersededBy` and a detail
  naming it, while rows are still collected from the pinned partition. Write the manifest
  row `partial` with that detail. Never switch the partition agent-side: a switch is a
  reviewed recipe change (the raid's 12.1.5 switch landed 2026-10-26), and the next one
  waits for owner review of the new partition. The dispatch-only `wcl-probe.yml` prints
  the evidence.
  See [the reviewed recipe](../../../../docs/wcl-supported-collection.md).

## Gotchas

- **WCL fetching**: pull each cut fresh every run — no at-most-daily cap (policy
  2026-07-08: pull everything every run). The server replies "Use the API … instead of
  scraping HTML" without the XHR header, so always send the XHR header + browser UA +
  Referer. The sanctioned path is a free v2 GraphQL client (warcraftlogs.com/api/v2/client)
  — the runner uses it (datacenter IPs get Cloudflare-blocked on the HTML endpoint).
  *(Corrected 2026-10-06: the HTML endpoint no longer works from a residential IP either.
  curl has been redirected to `/human-challenge` since 2026-08-10 (the `curl` bullet
  below), and the 2026-09-05 correction rules out working around that, so it is not a
  local-run lane.)*
- **WCL API correction (2026-09-05):** the official schema defines `rdps`, `ndps`
  and `cdps` as **FFXIV-only**. Their rejection was incorrectly diagnosed as a WoW
  outage in older logs and instructions. Supported WoW `dps`/`hps` work with existing
  credentials. Do not probe unsupported enums to diagnose WoW health. `dps` means
  WCL-ranked DPS; neither a `default` match nor successful Augmentation rows establish
  raw damage or exact equivalence to an old statistics table.
  The new reviewed leaderboard series above is the regular sanctioned API route.
  Exact per-parse population medians and Archon aggregates still lack a verified
  public API/export route; a listed GraphQL type does not imply a Query entrypoint.
  Ordinary statistics pages return verification challenges. Never use proxies, replay
  challenge cookies, scrape restricted fragments, or relabel another source to fill gaps.
  Archived PTR raw-DPS recipe names are preserved as historical identifiers only.
  Their recipe code is gone (2026-12-21); never rerun or reinterpret closed-zone data in a live refresh.
- **Zone 54 is the 12.1 PTR raid** (Venomous Abyss), zone 56 M+ S2 PTR — PTR-quality
  data. **Zone 52 is "Dummy Dome"** — a target-dummy sim harness (Sinister Single 1T /
  Diabolical Duo 2T / Terrible Trio 3T / Fearsome Five 5T / Hazardous Healer), NOT a raid;
  it's real-player fixed-target-count DPS/HPS (a logged analogue of Bloodmallet's target
  scaling). Don't confuse 52 with 54. (52 fed `spec.ptrDummy` in the 12.1 cycle, through
  ptr-watch step 6, which is dormant in 12.2; boss ids 3591=1T / 3590=2T / 3592=3T / 3593=5T, `aggregate=amount`
  → median rDPS. Merge via `apply-metrics.mjs` `ptrdummy` key.)
- **PTR data stays labeled**: metric names carry "(12.1 PTR …)" AND rows carry
  `era: "ptr"` (apply-metrics preserves it; validation enforces name↔era agreement).
  Keep PTR series out of live baselines.
- Live raid zone 53: Mythic requires `size=20`; `difficulty=4` is HEROIC, Mythic is 5.
  (Same rule as retired zone 46 — the difficulty enum is global, the zone is not.)

## Traps from the 2026-08-15 audit

- **A leftover `wcl-fetch/` from an earlier local run will red the manifest gate — move it aside,
  do not delete it.** `check-refresh --manifest` fails with *"wcl evidence: attemptedAt … is not
  from this run — a stale or malformed wcl-fetch/evidence.json must not vouch for anything"*
  (2026-08-05, recurred 08-12). The directory is gitignored and untracked, so it never travelled
  with any commit. Deleting it makes the check print "expected for local runs" and pass, trading
  auditability for a green line — and the artifact is the evidence for an open owner question
  raised 2026-08-03 (should local runs skip the cross-check, or simply not produce an evidence
  file?). This is NOT the `startedAt is Nh old` line the local-run skill predicts; that check
  passes independently.
- **`curl` and Node's global `fetch()` are not interchangeable on warcraftlogs.com.** With the
  identical documented XHR + browser-UA + Referer header set, `fetch()` drew HTTP 403 +
  `challenge-platform` on all five URLs while `curl` returned HTTP 200 with full tables — a TLS
  fingerprint block, not headers and not the IP, so "the HTML endpoint works from residential"
  was only ever true through curl. Since 2026-08-10 curl itself 302s to `/human-challenge`, so
  treat this as the recipe to resume from if the endpoint reopens, not a promise that it works
  today.
- **Historical diagnostic correction:** the retired `rdps-broken` verdict cannot
  establish a WoW outage: the API enum is FFXIV-only. Use the supported deterministic
  collector above; do not resume restricted HTML extraction from older run recipes.
- **`dpstype=dps` and `dpstype=rdps` return byte-identical tables for the zone-46 healer-DPS
  cut** (verified 2026-08-01), so "Median DPS (Mythic, healer)" carries no methodology ambiguity
  — do not rename it and do not re-derive the question.

## Reading a receipt

- **Reading a Warcraft Logs receipt** (2026-09-18 to 2026-11-16):
  (a) A whole bracket `invalid` with 0 rows and "Zone identity/season/encounter/difficulty/
  keystone metadata differs from reviewed configuration", while OAuth and GraphQL are
  healthy, means WCL added an encounter to the pinned zone: `zoneValid()` in
  `src/wcl-live.mjs` rejects a zone carrying any encounter outside `encounters` and
  `excludedEncounters`. Kith'ix (3513) appeared in zone 53 on 2026-09-17, four weeks before
  its patch. Record `parse_error`; `node src/wcl-probe.mjs` lists the zone's encounters;
  the fix is a reviewed edit to that recipe, never one made in a data run.
  (b) One cut `invalid` with "Ranking run timestamp is in the future" is a provider clock
  artifact: that cut keeps its prior row, the bracket is `partial`, and it does not carry
  to the next night.
  (c) Verdict `oauth-failed` (HTTP 503 on 2026-10-21) gives no bracket receipts: both
  leaderboard rows are `unreachable` and the stored rows stay.
  (d) Sparse cuts under 10 entries are normal on new bosses and still allow `success`.
