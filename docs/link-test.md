# Test: can Tracer point to the right change on real cars?

These rules were written and committed before the test was run.

**Why:** the link between complaints and an engineering change had only been tested on simulated companies, because car makers do not publish their engineering changes. Recall filings are the closest public answer key. In each one, the maker says which part was at fault and which cars had it.

**Question:** using only complaints owners sent before the recall was filed, does the linking code pick out the change the maker later named?

**Data:** NHTSA's public recall and complaint files (`FLAT_RCL_POST_2010`, `COMPLAINTS_RECEIVED_2010-2014`, `2015-2019`, `2020-2024`).
Download them from https://static.nhtsa.gov/odi/ffdd/ (`rcl` and `cmpl` folders), then run `python3 scripts/links.py <folder> cases.json` and `node scripts/links.js cases.json`.

**Cases, chosen by code and not by hand**
- Vehicle recalls filed from 2015 to 2024 that cover one model of one make, and give a build start date.
- The first affected model year must come after an older model year of the same model, no more than five years back, that also has complaints. Otherwise there is nothing to compare with.
- At least 10 complaints about the recalled part, and at least 15 about other parts, in the 24 months before filing. Cars from up to five model years before the first affected year are included.
- Component means NHTSA's top-level component. If the same model has several cases for the same component, only the earliest is kept.

**The change log we give Tracer:** every recall of that model with a build start date becomes one "engineering change" with its part and first affected model year. Tracer is not told which one is the answer.

**How a car is dated:** public complaints give the model year, not the build date. So a car counts as built after a change if its model year is the first affected year or later. This is coarser than a maker's own data.

**Settings:** the linking code and its limits are used unchanged. No retuning. A complaint that names the recalled part counts for that part only.

**What we count**
1. *Found:* Tracer shows a link to a change with the same part and same first year as the recall.
2. *Wrong:* it shows a different change.
3. *None:* it shows no link.
4. *False links:* for other parts on the same cars, with at least 10 complaints and no recall of that part within 24 months either side, we pretend the same change touched that part. A link here is a false one. If these are as common as the real ones, the link means little.

**What this cannot show:** a real change log also holds many harmless changes, and the test skips finding the problem in the first place, which [the recall test](recall-test.md) covers.

## Result, 22 December 2026

248 of 2,445 single-model recalls met the rules. Most of the rest had no older cars to compare with, or too few complaints. Full list: [link-test.json](link-test.json).

| | Links shown | Marked "strong" |
| --- | --- | --- |
| The change behind the recall | 26 of 248 (10%) | 13 (5%) |
| A different change | 21 of 248 | |
| Other parts, where any link is false | 132 of 1,531 (9%) | 34 (2%) |

**On this data the link is barely better than chance.** We did not change the code because of it.

## Looking for the reason (done after seeing the result)

- **Different limits do not help.** On the 227 cases filed before 2020 we tried nine sets of limits. None separated real links from false ones well.
- **The clue is mostly missing from this data.** For the recalled part, about 15% of complaints came from the affected model years. For other parts it was also about 15%.
- **Sorting by the words in each complaint** in place of NHTSA's broad groups, on half of the recalls, gave 7 of 73 real links against 18 of 299 false ones. That is not enough either, so we left the other half unused.
- **Build dates matter most.** We took 100 new made-up companies, where we know the answer, and made the data worse one way at a time (`node scripts/data-quality.js`). The table shows how often Tracer named the right change for the brake problem.

| Data | Right change |
| --- | --- |
| Exact build date, 1 in 10 complaints under the wrong part | 95 of 100 |
| 3 in 10 under the wrong part | 92 of 100 |
| 5 in 10 under the wrong part | 76 of 100 |
| Build month only (rounded down) | 2 of 100 |
| Build year only, like the public data | 0 of 100 |

**What we take from it:** Tracer needs the exact build date of each car. A car maker can look that up from the VIN. This test only had the model year. This fits the weak result, but it does not prove that better dates would have fixed it. That needs a real maker's data.

**Correction:** we first wrote that public complaints only show the model year. Older ones often give a purchase date too. We used those in [a second test](link-test-dated.md), and it did better.
