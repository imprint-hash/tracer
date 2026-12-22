# Test: right change on real cars, with cars dated by purchase

These rules were written and committed after counting the cases, and before running the linking code on them.

**Why a second test:** in [the first one](link-test.md) each car was dated by model year only, and the link was barely better than chance. We said public complaints only show the model year. **That was wrong.** Older complaints often give the purchase date and say whether the person was the first owner. Those cars can be dated to within weeks.

**Data:** NHTSA's files `FLAT_RCL_PRE_2010`, `FLAT_RCL_POST_2010` and `COMPLAINTS_RECEIVED_2000-2004`, `2005-2009`, `2010-2014`.

**Dating a car:** only first owners who bought within a year of the model year. The build date is taken as 60 days before the purchase. That 60 days is a guess at the usual time between factory and buyer, set before the run.

**Cases, chosen by code**
- Vehicle recalls filed from 2001 to 2012 that give a build start date. Each recall is used once, and each part of a model once.
- Complaints from the 24 months before filing, about cars built from two calendar years before the start date to two after.
- At least 10 complaints about the recalled part, 15 about other parts, and 10 cars on each side of the start date.

107 cases qualify.

**The change log we give Tracer:** every recall of that model with a build start date, as in the first test. **Settings:** unchanged, no retuning.

**What we count**
1. *Found:* a link to a change of the same part that starts within 31 days of the recall's own start date.
2. *Wrong:* a link to a different change.
3. *None.*
4. *False links:* the same change date applied to other parts with at least 10 complaints and no recall of that part within 24 months either side.

## Result, 22 December 2026

Full list: [link-test-dated.json](link-test-dated.json). To run it, put NHTSA's files in one folder, then `python3 scripts/dated.py <folder> dated.json` and `node scripts/links.js dated.json link-test-dated`.

| | Links shown | Marked "strong" |
| --- | --- | --- |
| The change behind the recall | 26 of 107 (24%) | 1 |
| A different change | 5 of 107 | 0 |
| Nothing shown | 76 of 107 | |
| Other parts, where any link is false | 52 of 394 (13%) | 8 |

- **Better than chance, but far from reliable.** The right change came up almost twice as often as a false one. A gap this big would be unlikely by luck (about 1 in 200, one-sided Fisher test, treating every group as independent, which is only roughly true).
- **It mostly stays quiet.** In 7 of 10 cases it showed nothing.
- **"Strong" did not mean more reliable here.** 1 real link was marked strong, against 8 false ones.
- The two tests use different recalls and years, so better dates are the likely reason for the improvement, not a proven one.
- We ran this once and changed nothing in the linking code.
