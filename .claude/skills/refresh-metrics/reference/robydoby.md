# Refresh metrics: Robydoby's PTR raid sheets (12.1 cycle, closed)

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Not part of a
run. Kept for the parsing lessons and in case a later cycle uses the sheets.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Robydoby

- **Robydoby PTR raid sheets** (community Google Sheets, no auth — public CSV export;
  registered 2026-07-23, owner-approved): per-boss tabs of curated WCL zone-54
  testing parses with per-spec 90/95/99th-pct raw DPS. Fetch
  `docs.google.com/spreadsheets/d/1HpszfQOHqDQj8gacsID5Wq7OP6ndpGXoD2PgIs_dGB8/htmlview`
  and parse the tab map from the `items.push({name: "...", ...gid=N` script blocks —
  tab names are `<d/m> <HC|M> <Boss> (#n)`. Take the NEWEST **Mythic (`M`)** week's tabs
  (SKIP Tidebound Grotto tabs — that is zone 57, not tracked; skip Backend/Template/
  Data tabs). The metric name hardcodes "Mythic", so if the newest week is Heroic-only
  (`HC`), either keep the last Mythic week or relabel — never merge HC numbers under the
  Mythic name. Fetch each `export?format=csv&gid=<gid>` with **`curl -sL`** — the export URL
  307-redirects, and without `-L` you get a ~429-byte "Temporary Redirect" body and a silent
  zero-row parse that reads as an empty sheet. **Split on `\r?\n`** (the CSV is
  CRLF — a plain `\n` split leaves a trailing `\r` that breaks the last column) and use a
  **real quote-aware reader** (`csv.reader`, never `split(',')`): the numbers are
  comma-thousands-separated inside quoted cells, so a naive split turns `305,041` into `305`
  — a 1000× collapse that merges as data. Locate the percentile block by
  **`lastIndexOf('Class')` in the header row** (Class | 90th | 95th | 99th; class-spec is
  CamelCase like `DeathKnight-Frost`) — the sheet is row-RAGGED, so the block's column index
  moves week to week (18 and 21 both observed) and a fixed `cols[n-4]` offset finds nothing.
  Robydoby also **recalculates in place**: the same six cells moved up on 2026-08-01 and
  reverted on 08-02 at an unchanged week date, so re-parse and re-merge at the week's own
  date every run rather than short-circuiting on the tab map.
  Merge ONE row per DPS-roster spec: max 99th-pct across that
  week's bosses as "99th pct DPS (12.1 PTR Mythic raid testing, Robydoby)" (bracket raid,
  unit DPS, asOf = the week date from the tab names, era auto-ptr from the name). The
  HEALER sheet (id 1MBadxaZWpwj7h_3HcOtteypK3WSgp6o9sUIqvTryju4, same tab layout) merges
  the same way for Healer-roster specs as "99th pct HPS (12.1 PTR Mythic raid testing,
  Robydoby)" (unit HPS). A DPS spec absent from every boss that week (e.g. Marksmanship
  Hunter had zero logged parses the 16/7 week → 26/27 DPS landed) is a legitimate upstream
  absence, NOT a parse error — don't force it. **No tank series**: the sheets have no tank
  tab, and the tank specs that appear in the per-boss DPS lists are logged as tank-DPS
  (not a meaningful tank metric) — do not ingest them. No `n` — the sheet does not expose
  per-percentile parse counts; never fabricate one.
  **Posture — best-effort, deliberately OUTSIDE the refresh contract**: robydoby is NOT in
  required-sources.json by design. It is one volunteer's manually-updated community sheet;
  its going quiet must never redden a nightly. Refresh it opportunistically during metric
  runs, tolerate staleness, and do NOT propose it into required-sources.json. The sheets
  ask for visible credit — the registry entry + drawer label carry it; keep them.
