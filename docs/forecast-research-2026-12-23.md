# What predicts the next season best? (2026-12-23)

The owner asked for a full review of the forecast: what has predicted spec strength best over many
patches and expansions, what data is missing, and whether the sources are the right ones. On that
day 67 of the 80 forecast cells for 12.2 said "No read".

[The review of 2026-12-21](forecast-research-2026-12-21.md) tested one season change. This one goes
back to 2022 for tier lists, to 2024 for one creator's videos and to 2013 for Warcraft Logs rankings.

## The answer

1. **Nothing predicts a season well this early.** One to two months out, the best single inputs match
   the later order at about .35, where 1 is the same order and 0 is chance. In 12.1 the whole model
   reached .22 to .45 four to six weeks before the season and .78 one week before. An early forecast is
   worth showing, with its low confidence written beside it.
2. **What has predicted best, in order:**
   - full rankings made in the last days before launch, by an outlet or by one person who judges every
     spec against every other (.42 and .44 for M+ damage specs);
   - the same rankings one to two months earlier, and for M+ how high a spec's best players scored in
     keys last season (all about .3);
   - test-server M+ logs, once there are enough. They did very well (.69) in the one season that can be
     checked.
3. **Last season's letters are close to useless for damage specs:** .05 over eight M+ seasons and
   −.01 over five raids.
4. **The forecast was leaving evidence out.** It dropped every opinion older than a spec's latest
   tuning. It never read the live key ratings, although the tracker collects them every night. And a
   second person who ranks every spec was not on file.
5. **v18 reads all of that.** Every cell now has a forecast and a chance of ending up S or A.
   Replayed on 12.1 it puts specs in a better order than v17 and lands closer. It does not get more
   exact letters.

## How the numbers were made

- **Match** is a rank correlation: how similar two orders of the same specs are. It is always taken
  inside one role. In the averages one season counts once, however many readings it has.
- **Settled** means where the outlets' lists stood one to four months into a season. For 12.1 it is
  September 15, four weeks after the season began.
- **Old tier lists** are 92 pages from Icy Veins, Wowhead and Method kept by Common Crawl, from
  Shadowlands Season 3 (2022) to Midnight Season 2.
- **Old rankings** come from the Warcraft Logs API, one or two dungeons or bosses a season. For M+ it
  is the points of a spec's best 100 entries. For raid it is the middle of its best 100 parses. They
  were read for this research only and are not in the tracker's data.
- **Creator videos** are 21 older M+ videos by one creator, Petko, from The War Within Season 1 on.

## What has predicted best over many seasons

**M+ damage specs** are the largest group (22 to 27 specs), so these are the firmest numbers.

| Evidence | Average match with the settled lists | Seasons | Lowest and highest |
|---|---|---|---|
| Test-server M+ logs, one week before | .69 | 1 | |
| One creator ranking every spec, last 10 days | .44 | 5 | .24 to .81 |
| Outlets' last lists before launch | .42 | 4 | .14 to .77 |
| One creator ranking every spec, all reads under 60 days | .36 | 5 | .19 to .47 |
| Last season's M+ points | .31 | 8 | .00 to .78 |
| Outlets' first lists for the new season | .29 | 4 | .14 to .42 |
| Last season's lists | .05 | 8 | −.13 to .27 |
| Two outlets' settled lists against each other | .63 | 3 | .42 to .85 |

The last row is a ceiling. A forecast cannot be expected to match the lists better than the lists match
each other. 12.1 was an unusually predictable season: its last lists matched at .71 and .77, and the
three seasons before it averaged .32.

**The other groups** are small (six or seven specs) or noisy, so read them loosely.

| Evidence | M+ healers | M+ tanks | Raid damage | Raid healers | Raid tanks |
|---|---|---|---|---|---|
| Last season's lists | .34 (6 seasons) | .35 (6) | −.01 (5) | −.37 (6) | .19 (5) |
| Last season's points or parses | .42 (7) | .33 (7) | .11 (6) | −.29 (7) | not measured |
| One creator's M+ rankings, under 60 days | .47 (5) | .37 (5) | .14 (5) | .00 (5) | .09 (5) |

- For M+ healers and tanks a spec's standing does carry over. For raid damage and raid healers it
  does not.
- M+ opinions say little about raid. Raid has the least evidence of any part of the forecast.

**Rankings get better as launch comes closer.** The same creator, by time before the season:

| Read | M+ damage | M+ healers | M+ tanks |
|---|---|---|---|
| 40 to 60 days before | .35 (4 seasons) | .31 (2) | −.62 (1) |
| 20 to 40 days before | .24 (3) | .45 (3) | .35 (3) |
| The last 10 days | .44 (5) | .69 (4) | .60 (3) |

**Going back further, rankings only.** This compares one season's rankings with the next one's, from
2013 for raid and from Legion for M+. The number of changes is in brackets.

| Standing carried over | Inside an expansion | Into a new expansion |
|---|---|---|
| M+ damage | .56 (17) | .29 (5) |
| M+ healers | .62 (17) | .31 (5) |
| M+ tanks | .39 (17) | .28 (5) |
| Raid damage | .26 (15) | .19 (7) |
| Raid healers | .39 (15) | .16 (7) |

12.2 is a change inside an expansion, the kinder case. Against settled lists, last season's M+ points
averaged .41 for damage specs inside an expansion (six seasons) and .04 into a new one (two). So live
standing should weigh less when the next expansion comes.

## Are these the right sources?

These are 12.1's sources one week before the season, on every spec they covered. The second column
leaves the outlet's own later list out of the answer, so that it is not graded against itself.

| Source | M+ | Own outlet left out | Raid | Own outlet left out |
|---|---|---|---|---|
| Icy Veins' PTR list, written by Petko | .76 | .74 | none published | |
| Wowhead's next-season list | .70 | .71 | .75 | .72 |
| M+ test logs, damage specs | .69 | | not read | |
| Zorthas' list | .66 | | too few specs | |
| izen | .53 | | .34 | |
| Last season's letters | .15 | | −.01 | |

- **The outlets are the right ones.** The two that publish next-season lists are the best evidence
  there is. They arrive late: in 12.1 both reached the tracker in the last 18 days.
- **Petko was the gap.** Petko writes the Icy Veins M+ lists and also judges every spec on YouTube,
  weeks before a written list exists. Petko joined the general creators on this date.
- **Class specialists are better as reading than as evidence.** In 12.1 a specialist on one damage class
  matched the outcome at −.01 over seven dates. Creators who judge a whole role matched at .28 for
  damage and .43 for healers. So a class creator who has judged at least half of the healers this cycle
  now counts as ranking them.

## What is still missing

| Missing | Where it stands on 2026-12-23 | What it would add |
|---|---|---|
| A next-season tier list | No credible one yet. Petko has announced a first one for December 27 | The most of anything: a match of .55 for one, .605 for two |
| M+ test logs | 20 for the median damage spec on December 17. They are read from 85 | Up to .62 late in the cycle, for damage specs |
| More people who rank every spec | Petko and izen for M+. For raid only izen, on eight specs | .35 for the first voice, little for the third |
| Tank opinions | No tank spec has three voices. Several tank creators are not registered | Not known. The model counts a panel of three at .35, but that is a setting: no tank had one in 12.1 |
| Test-server training dummy | Warcraft Logs has a page for 12.2. Collecting it is the owner's decision | Little until the last week of 12.1, then .57 |
| Simulations | No 12.2 profiles yet | Probably little: sims do not match the lists even for the live patch |

## The design (v18)

A forecast starts at the average for the role. Each input then pulls it up or down, by how far the spec
stands from the rest of its role and by how well that input has matched the outcome before.

An input with a match of r weighs r²/(1−r²), and the role's average always weighs 1. That is the
standard way to combine separate estimates when the error of each is known.

| Input | Where it is read | Match | Weight beside the average's 1 |
|---|---|---|---|
| Two or more next-season lists | everywhere | .605 | .58 |
| One next-season list | everywhere | .55 | .43 |
| M+ test logs | M+ damage | up to .65, by number of logs | .33 at 85 logs, .61 at 540 |
| Creators who rank every spec: one, two, three | everywhere | .35, .38, .40 | .14, .17, .19 |
| Class specialists: one, three, five | everywhere; tanks need three | .20, .35, .45 | .04, .14, .25 |
| Today's top-key ratings (Murlok and Archon) | M+ | damage .30, healers .40, tanks .25 | .10, .19, .07 |
| Today's live lists | raid tanks | .25 | .07 |
| Raid testing interest | raid damage | .20 | .04 |
| The same creators' read of the other bracket | damage, when none ranks this one | .15 | .02 |

- **The weights are set from many seasons where there are many, not tuned to 12.1.** Within reason they
  hardly matter. Changing one at a time moved the 12.1 result by about one main letter. Leaving live
  standing out altogether cost three.
- **Old opinions count as half a voice** once Blizzard has tuned the spec. That leaves a lone ranking
  creator 72% of the weight and a lone class specialist 49%. A creator's newer read replaces the older
  one. Nine ways of ageing them were tried, and all came out the same within the noise.
- **Nobody is counted twice.** Icy Veins' M+ pages name Petko as their `author` in
  `data/sources.json`. When the forecast reads such a page as a next-season list, it drops Petko's own
  reads from that cell.
- **Raid testing interest** is new: a damage spec with more raid test logs than its live popularity
  predicts. It matched .38 in 12.1 and .05 in the Midnight beta, so it weighs very little. How well
  specs scored in raid tests is still not read. There is no smallest number of logs. A spec that hardly
  anyone tests is the signal, and one with a single log can lose a letter by it.
- **Scores are spread out.** Thin evidence alone would leave most specs near the average, which is
  honest and shows no order. The printed score is stretched by 1/√(match), and the page says so.
- **The chance of ending up S or A comes from the unstretched estimate**, rounded to 5%. It is printed
  beside what it would be with no evidence, because most specs do end up S or A (64% in Season 2). For
  the same reason a B can show a chance of 50% or more, and the page says so.
- **Confidence** is the match to expect of the whole estimate: high from .70, medium from .50, low
  below. Next-season lists and well-tested specs are what lift a cell above low.

## How it did on 12.1

The shipped code was run on the files as they stood on seven dates and graded against the settled
lists. "Order" is the match, "letters" the main letters right out of 80, and "off" the average distance
in letter steps.

| Date (2026) | v18: order, letters, off | v17: order, letters, off |
|---|---|---|
| July 8 | .22, 34, .96 | .07, 36, .99 |
| July 14 | .28, 37, .84 | .18, 35, 1.01 |
| July 20 | .45, 39, .76 | .36, 35, .88 |
| July 25 | .38, 38, .81 | .35, 37, .90 |
| July 31 (first list) | .49, 41, .78 | .45, 43, .85 |
| August 5 | .58, 40, .69 | .60, 41, .71 |
| August 11 (freeze) | .78, 48, .54 | .78, 51, .46 |
| **Average** | **.45, 39.6, .77** | **.40, 39.7, .83** |
| Calling every spec average | no order, 42, .82 | |
| Last season's letters | .06, 31, 1.16 | |

- **The gain is early, before any list exists.** With every list in, v17 was slightly better.
- **Calling everyone average gets the most exact letters**, because most specs settle at A or B. It also
  tells a reader nothing. That is why order and distance are shown beside the count.
- **The cells v17 left blank are where v18 helps most.** v17 would have printed "No read" 108 times over
  those dates. There v18 had the right main letter 42% of the time and was .81 steps off. The live grade
  shown in its place had 37% and was 1.30 off.
- **By group,** v18 orders damage specs better (raid .38 against .23, M+ .53 against .49) and M+ tanks
  (.55 against .39). It is slightly behind for healers (raid .25 against .29, M+ .55 against .58) and
  further behind for raid tanks (.49 against .62, on six specs).

**Confidence meant something.** All 560 forecasts of the seven dates:

| Confidence | Forecasts | Order match | Right main letter | Within one letter step |
|---|---|---|---|---|
| Live standing only | 52 | .12 | 38% | 83% |
| Low | 228 | .37 | 45% | 87% |
| Medium | 215 | .53 | 53% | 87% |
| High | 65 | .75 | 60% | 95% |

**So did the chance of S or A.** What it said, and how often it happened:

| Said, on average | Happened | Forecasts |
|---|---|---|
| 30% | 40% | 105 |
| 45% | 57% | 101 |
| 55% | 54% | 102 |
| 65% | 72% | 102 |
| 74% | 79% | 63 |
| 89% | 91% | 87 |

Low chances were too low, most of all early: on the first four dates, chances that averaged 39% came
true 54% of the time. One cycle is too little to correct that with, so it is left alone and stated here.

## What readers see

On 2026-12-23 all 80 cells have a forecast: 67 at low confidence, 4 at medium and 9 that rest on live
results alone. 36 of them show the same main letter as the live grade.

- The letter, the confidence dots and the live letter, as before.
- A sentence for the chance, such as "about 65% likely to end up S or A; it would be 60% with no
  evidence".
- What moved the score, in points that add up to it.
- The words "our early estimate" and "not a published tier list", with the number of low-confidence
  grades, above the table of forecasts.
- "Biggest movers" lists a spec only when the patch's own evidence points the same way.
- On the day the model changes, "What changed" says so instead of claiming that no letter moved.
- Nine cells say "too little 12.2 evidence yet", not "none". The card may show a writeup, or one or two
  tank specialists, that the forecast does not count, and the tank line says why.

A cell with no input at all still says "No read". There is none today.

## Tried and left out

| Idea | What the test showed |
|---|---|
| How strong a new set bonus is said to be | Two blind raters agreed with each other and not with the outcome (−.13) |
| Size of whole-spec buffs and nerfs | .06 |
| Number of tuning lines, and writeup verdicts | .05 and .17, as in the review of December 21 |
| M+ test logs as a hint for raid | About 0 until July 25, then .34 to .49 once lists had arrived |
| More weight for specialists on one class | They matched at −.01 for damage and −.52 for tanks |
| Leaving out raid testing interest for specs with under 10 logs | Raid damage order fell from .38 to .30 |
| Grading each creator on their own curve | No gain that could be measured |
| Forcing the usual number of S, A+, A, B and C letters | More right letters in launch week, fewer before it, and fewer on average |

## What published research says

- **Counting changes does not predict who gets stronger.** A study of League of Legends found that
  "simply counting changes does not always accurately predict the effects on win rates"
  ([Claypool and others](http://web.cs.wpi.edu/~claypool/papers/lol-crawler-journal/pre-proof.pdf)).
  Changes tended to lift weak characters and lower strong ones.
- **Old ratings should move toward the average.** FiveThirtyEight's NFL model kept two thirds of a
  team's rating between seasons
  ([code](https://raw.githubusercontent.com/fivethirtyeight/nfl-elo-game/master/forecast.py)).
- **Newer opinions are better, and the exact cut hardly matters**
  ([Atanasov and others, 2017](https://pdf.stafforini.com/atanasov-2017-distilling-wisdom-crowds.pdf)).
  The tests of ageing above found the same.
- **Saying how unsure you are as a number costs little trust.** Saying it in vague words costs more
  ([van der Bles and others, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7149229)).
- **A blank gets misread.** About two thirds of the public took the empty "no outlook" area of a climate
  map for a real forecast of even chances or near-normal conditions
  ([Gerst and others, 2020](https://repository.library.noaa.gov/view/noaa/29142/noaa_29142_DS1.pdf)).
  "No read" beside a live letter carried the same risk.

## What this does not prove

- **The replay is still one cycle.** v18 was built with 12.1's answer known, like v17 before it. The
  many-season numbers support its weights, not its score.
- **The gain over v17 is likely, not certain.** The 40 specs were redrawn at random 1,500 times. v18 had
  the better order in 83% of the draws over all seven dates: 89% on the four dates before any list, and
  51%, a coin flip, on the last three. That tests luck in which specs were there, not in which patch.
- **Test logs, class specialists and raid testing interest have one or two cycles behind them.** Their
  weights are the least certain.
- **The rule that a tank needs three specialists has never been tested**, because no tank had three in
  12.1. Letting two count, or one, ordered 12.1's tanks worse (.33 and .31, against .52) and left the
  letters as far off as before. That is six specs and mostly one creator. Tank rankings made early were
  also the weakest (−.62 at 40 to 60 days, one season), so a tank creator's first videos of a cycle
  say less than the ones made near the season.
- **The answer key is what the publishers settled on**, which may not be how strong a spec really is.
  Petko's videos and Icy Veins' M+ lists also come from the same person.
- **The old rankings are one or two dungeons or bosses a season.** Two bosses of the same raid agree at
  only .49 for damage specs, so the true carry-over is probably higher than shown.
- **Tuning after launch moves specs, and no forecast made before it can see that.** Season 2's lists
  matched themselves at .97 two weeks apart and at .77 twelve weeks apart.
- **Seven healers and six tanks are few.** One spec moving changes those numbers a lot.

## Next checks

1. The 12.2 report card grades v18 beside v17, v16, v15 and v13, 14 and 28 days after the flip. It also
   grades the chances: what was said and what happened.
2. When Icy Veins' PTR pages describe Season 3, registering them is the owner's step. Their pages need
   `author: "Petko"` as well.
3. Every local run reads the M+ test logs again. They start to count at 85 for the median spec.
4. After the 12.2 grade, look first at raid testing interest, at how far the scores are spread, and at
   whether low chances are still too low.
5. Before the next expansion, lower the weight of live key ratings for damage specs.
