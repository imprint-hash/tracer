# Test on real, closed recalls

Written before any complaint was downloaded. Recall dates come from NHTSA's public recall list.

**Question:** using only complaints owners sent to NHTSA, would the detector have flagged the recalled part before the recall was filed?

**Cases:** the eleven in `scripts/recalls.js`. They were picked by hand from well-known recalls before looking at complaints, so they lean towards recalls that made news. None will be dropped.

**Rules**
- Same detector and same settings as the simulation. No retuning.
- A group is one vehicle (make, model, year) and one top-level NHTSA component. A complaint filed under two components counts in both.
- We look at the 24 months before the recall was filed. Caught means at least one flag in that time. Head start is from the first flag to the filing date.
- Comparison: every other component on the same vehicles, over the same 24 months, leaving out any whose component was recalled in that time or the 24 months after. If those get flagged just as often, a flag means little.
- The monthly review rule (10 in a calendar month) is run the same way.

**What this cannot show:** the link to an engineering change, because makers do not publish those, and the AI reading, because NHTSA already files complaints by component. A flag is not proof that a maker could have known the cause.
