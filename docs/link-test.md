# Test: can Tracer point to the right change on real cars?

These rules were written and committed before the test was run.

**Why:** the link between complaints and an engineering change had only been tested on simulated companies, because car makers do not publish their engineering changes. Recall filings are the closest public answer key. In each one, the maker says which part was at fault and which cars had it.

**Question:** using only complaints owners sent before the recall was filed, does the linking code pick out the change the maker later named?

**Data:** NHTSA's public recall and complaint files (`FLAT_RCL_POST_2010`, `COMPLAINTS_RECEIVED_2010-2014`, `2015-2019`, `2020-2024`).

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
