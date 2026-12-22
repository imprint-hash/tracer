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

The result will be added below, whatever it is.
