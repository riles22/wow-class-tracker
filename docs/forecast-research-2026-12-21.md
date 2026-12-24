# How should the forecast weigh its evidence? (2026-12-21)

The owner asked for the best way to forecast, and offered a hunch: experts are good, and the
baseline (last season's letters) is hard to trust. This page tests that on the one season change
the tracker has graded, 12.1 (Season 1 to Season 2).

**Update 2026-12-23:** [a wider review](forecast-research-2026-12-23.md) covers more seasons. Its model,
v18, replaced v17 as the published forecast. The rest of this page is as written on December 21. One
dead link was replaced, and a claim that rested on it alone was taken out.

## The answer

1. **The hunch about baselines is right.** Last season's letters said almost nothing about the
   next season's: a correlation of 0.06, where 1 is a perfect ordering and 0 is none.
2. **The hunch about experts is half right.** People who rank every spec against every other were
   good (0.53). A specialist saying their own spec was buffed or nerfed was not (0.19), unless
   three or more agreed (0.49).
3. **Next-season tier lists are the best evidence there is** (0.73 to 0.76), and test-server M+
   numbers for damage specs come next (0.69).
4. **The weights were not the main fault. The gaps were.** When evidence was missing, the model
   handed its weight to last season's letters. On the day this was written that was true of all 80
   forecast cells, and 64 of them showed the live letter again.

Model v17 is the design that follows from this. It is the published forecast, and v15, which it
replaced, is still computed and saved beside it, so the 12.2 report card will grade both.

## How each input did

The 80 cells are 40 specs in raid and M+. Each input was read as it stood on the day the 12.1
forecast was frozen (2026-08-11) and compared with the settled Season 2 lists 28 days after launch.
Specs are compared only within their own role and bracket. The range is where 90% of resamples
fell when whole classes were resampled.

| Input | Correlation | 90% range | Raid | M+ |
|---|---|---|---|---|
| Wowhead's next-season list | 0.73 | 0.57 to 0.83 | 0.75 | 0.70 |
| Icy Veins' PTR list (M+ only) | 0.76 | | | 0.76 |
| Creators who rank every spec | 0.53 | 0.38 to 0.62 | 0.33 | 0.69 |
| M+ testing numbers | 0.51 | | | 0.51 |
| Dummy Dome (28 damage cells) | 0.48 | 0.05 to 0.80 | 0.39 | 0.57 |
| Class specialists' takes | 0.19 | −0.04 to 0.39 | 0.04 | 0.34 |
| Writeup verdicts | 0.17 | −0.05 to 0.41 | 0.04 | 0.29 |
| **Last season's letters** | **0.06** | −0.16 to 0.27 | −0.02 | 0.15 |
| Count of buff and nerf lines | 0.05 | | 0.11 | 0.00 |

- M+ testing was 0.69 for damage specs, 0.22 for healers and 0.20 for tanks. The published model
  (v15) already read it for damage specs only, and v17 does too.
- Class specialists by panel size: one voice 0.00, two 0.06, three or more 0.49. Healers were the
  exception at 0.60, on 14 cells. Damage specs were 0.08 and tanks 0.09.
- Creators who rank every spec improved as launch came closer: 0.11 on July 10, 0.33 on July 20,
  0.38 on July 31 and 0.53 on August 11. Specialists stayed between 0.04 and 0.20 throughout.
- The order of these results held with any one publisher left out of the answer key, and against
  Archon's letters alone.

## What published research says

- **Simple averages are hard to beat.** Weights fitted to a small sample usually do worse than
  plain ones, because the fitting learns the noise
  ([review](https://arxiv.org/pdf/2205.04216),
  [why it happens](https://www.researchgate.net/publication/226652594_A_Simple_Explanation_of_the_Forecast_Combination_Puzzle)).
  One graded season is a small sample, so v17 keeps the existing weights and changes the structure.
- **A few proven judges beat both the crowd and the single best judge**
  ([Mannes, Soll and Larrick, 2014](https://scholars.duke.edu/publication/1040384)). That supports
  counting the people who rank everything, and asking for a panel of specialists.
- **Pull old results toward the average.** FiveThirtyEight's NFL model moved each team a third of
  the way back to the average between seasons
  ([code](https://raw.githubusercontent.com/fivethirtyeight/nfl-elo-game/master/forecast.py)).
- **Judges who share information should not be counted as independent**
  ([Satopää and others](https://arxiv.org/abs/1406.2148v3)). That is why a second creator adds less
  than the first.

## The design (v17)

Every input is a score on the same 0 to 100 axis with a weight, and the forecast is the weighted
average.

| Input | Weight | Change from v15 |
|---|---|---|
| Next-season tier lists | .60 | none |
| Test-server numbers | .45 | none |
| Creators who rank every spec | .30 for one, .40 for two, .45 for three | was a nudge of at most 3 points |
| Three or more class specialists (one for a healer) | .30 | was a shift added on top |
| Last season's letter | .10 | same weight, but it no longer inherits what is missing |
| The role's average | whatever is needed to reach .80 | new |
| Writeup verdict, count of tuning lines | 0 | were shifts of up to 10 points; still shown to readers |

- A unanimous read places a spec 22 points above or below its role's average.
- The role average is where a forecast starts when nothing is known. It fades as evidence arrives
  and is gone once a next-season list and one other input exist.
- The rules on which opinions are current are v15's, unchanged.

## How it did on 12.1

Both models were run from the shipped code on the files saved at the freeze, and graded on main
letters at +28 days. "Error" is the average distance from the settled score.

| Evidence available | v15 | v17 (published) |
|---|---|---|
| Everything, as at the freeze | **51 of 80**, error 8.0 | 50 of 80, error 7.6 |
| No next-season lists yet | 33 of 80, error 16.1 | **39 of 80**, error 10.7 |
| Opinions only | 28 of 80, error 17.5 | **43 of 80**, error 10.6 |

At +14 days the three rows were 50 against 53, 34 against 40 and 29 against 44.

Once next-season lists exist the two are level. The gain is in the weeks before that.

**A warning about the opinions-only row.** Calling every spec "average" gets 42 of 80 main letters,
because most settled letters are A or B. So v17's 43 there is not a sign of skill. Its gain is in
not being confidently wrong, and in putting specs in a better order (0.53 against 0.11).

The result barely moved across wide settings: the role average filling up to anywhere from .40 to
1.20, creators at .30 to .90, a unanimous read worth 14 to 26 points. So none of them is finely
tuned.

## Should the lists simply decide?

An [earlier review](forecast-review-2026-12-12.md) found that next-season lists alone matched more
main letters than any blend, so this was tested too. Same method, +28 days, main letters of 80 and
average error:

| Forecast | Against all four outlets | Against Method and Archon only |
|---|---|---|
| Lists alone | 55, error 7.6 | 41, error 10.3 |
| v17 (lists .60, tests .45) | 50, error 7.6 | 43, error 10.3 |
| v17 with lists at 1.20 | 52, error 7.3 | 43, error 9.9 |
| v17 with lists at 1.80 | 55, error 7.2 | 45, error 9.7 |
| v17 with tests at .20 | 51, error 7.6 | 46, error 10.1 |

- **Most of the lead is circular.** Wowhead and Icy Veins supplied the lists and are also half of the
  answer. Against the two outlets that supplied none, lists alone come out behind the blend.
- **A heavier list weight points the right way, but the gain is small.** Doubling it takes 0.3 off an
  average error of 7.6. Its letter gain of 2 has a range of −3 to +7.
- **So the weights stay.** They would be the first thing to change if 12.2 says the same. The launch
  freeze already stores a lists-only benchmark, so that comparison is set up in advance.

## What readers see

A cell with no 12.2 evidence is only its role's average, which says nothing about the spec. The page
prints "No read" there with the live grade, and no letter. On the day of this change that was 62 of 80
cells. They fill in as test results, next-season lists and rankings arrive. The hidden numbers are still
saved and graded, so leaving them off the page cannot flatter the score.

## What this does not prove

- **It is one season change.** The 80 cells are not independent, and there were only two creators
  who ranked every spec.
- **The design was chosen with the answer known.** Its 12.1 score is a fit, not a prediction. The
  12.2 grade will be the first fair test.
- **The answer key is what the publishers settled on**, which may not be how strong a spec really is.
  Publishers' early lists have a natural advantage in predicting publishers' later lists.
- **12.2 has less of the best evidence so far:** nine reads that rank every spec, from one creator,
  and no next-season list yet.

## Next checks

1. The 12.2 report card grades v13, v15, v16 and v17 on the same cells, 14 and 28 days after the
   flip. (Since 2026-12-23 v18 is graded with them.)
2. Older tier lists saved in public web archives could test two of these findings, last season's
   letters and next-season lists, on about six more season changes. That was not finished: the
   Internet Archive refused the downloads, and Common Crawl blocked them after too many requests
   were sent at once. (Done on 2026-12-23 with slow, single requests to Common Crawl.)
