# Tracer

**Others tell you something is wrong. Tracer shows you where to look.**

![The Tracer board: 30 brake complaints light up on a see-through car, next to the supplier change that 27 of those cars share](docs/images/car.jpg)

Tracer is a Forge app for vehicle quality engineers. It reads field complaints in Jira, spots groups that are growing faster than normal, and shows which engineering change those cars have in common.

Car makers already have the warning signs. They sit in complaints spread across dealers, languages and teams, while the engineering changes sit in another project. Tracer puts the two side by side so a person can decide sooner.

## Why it matters

- One faulty ignition switch was linked to [124 deaths](https://en.wikipedia.org/wiki/General_Motors_ignition_switch_recalls). Engineers had seen the problem in 2001. The recall came in 2014.
- Researchers studied 3,117 US recalls from 1966 to 2013. [73% came in clusters](https://www.sciencedaily.com/releases/2021/02/210222082627.htm), a sign that car makers may be waiting for someone else to go first.

## One example, start to finish

Halden Motors is our made-up car company. This is what happens in the demo.

1. **Complaints arrive.** Drivers report a soft brake pedal in German, Spanish, Portuguese and English. Each one looks like a one-off.
2. **Tracer notices.** On 11 November it flags the K3's brake booster, because complaints are rising much faster than usual.
3. **It compares.** 27 of the 30 cars were built since a supplier change on 12 October. Among other K3 complaints, it is 0 of 38.
4. **It argues against itself.** 3 of the 30 cars were built before the change, and timing alone cannot prove the cause. It says both.
5. **It looks ahead.** The K1 got the same part and has no brake complaints yet. Check those cars now.
6. **A person decides.** One click opens an 8D investigation, links the tickets, assigns an owner and leaves a comment on the change.

![The evidence for and against, counted by code](docs/images/evidence.jpg)

![After one click: the investigation is open, 16 of 16 tickets are linked, an owner is set and the change has a comment](docs/images/opened.jpg)

**Sometimes the answer is "not one of our changes".** Most of the K1 cars with exhaust complaints had body repairs first, so Tracer points there and blames no change.

![Exhaust complaints traced to earlier body repairs](docs/images/repairs.jpg)

## What it does

- **Reads** each complaint, in any language, and sorts it by part. A language model does this and nothing else.
- **Counts** complaints per part and model, and flags a group when it jumps above its own recent history, or keeps building up over a month.
- **Compares** the flagged cars with other complaints about the same model. If far more of them were built after a supplier change, or run a new software version, it shows that change as a *possible link*.
- **Shows who is next.** It lists the other models that got the same change, so those cars can be checked before more drivers complain.
- **Argues both sides.** Every signal lists evidence for and against, and the changes that were ruled out. If the cars mostly had body repairs before, it says so instead of blaming a change.
- **Leaves the decision to people.** Open an 8D investigation, watch, dismiss with a reason, or ask the supplier.

Tracer never says "cause". Overlap in time is a reason to inspect parts, not proof.

## How it is built

| Part | Forge feature |
| --- | --- |
| Board, proof page, setup | `jira:projectPage` with Custom UI |
| "Is this complaint part of a pattern?" | `jira:issueContext` |
| Reading complaints | `@forge/llm`, Claude Haiku |
| Reading many tickets | Forge async events queue |
| Work already connected to a change | Teamwork Graph, `jiraWorkItemHierarchy`. If it cannot answer, Jira issue links are used and labelled as such |
| Questions in chat | `rovo:agent` with three actions |
| Same tools for other AI clients | `rovo:mcp` |
| Stored readings and decisions | Forge KVS |

There is no outside server and no data leaves Atlassian. `forge deploy` reports the app as eligible for Runs on Atlassian.

All counting and linking is plain JavaScript in [`src/engine`](src/engine), shared by the backend and the board, so the numbers on screen and the numbers Rovo gets come from the same code.

### Permissions

- Engineering changes are read as the person looking, so nobody sees a change they cannot open.
- Investigations and comments are created as the person who clicked.
- Seeing the board needs access to the complaints project. Anyone with that access sees every complaint Tracer has read, so do not use it on a project that hides individual tickets with issue security.
- Changing setup and loading data needs project admin.
- Complaint text is treated as data. The reader can only answer with a fixed list of parts, and unexpected answers become "other".

## Does it work?

We made up a car company, Halden Motors, so we know what was really wrong. Settings were chosen on 100 simulated companies and then tested on 200 different ones. One in ten complaints was put under a random part to stand in for reading mistakes.

| Problem | Flagged | Right explanation | Typical head start on a monthly review |
| --- | --- | --- | --- |
| Soft brake pedal (supplier lot) | 200 of 200 | 194 | 16 days |
| Charging stops early (software) | 200 of 200 | 193 | 29 days |
| Exhaust smell after rear repairs | 189 of 200 | 188 | 21 days |
| Rear door leak (slow and faint) | 17 of 200 | 13 | too few to say |

The monthly review is a simple rule: open a case when one part on one model gets 10 complaints in a calendar month. Head start only counts cases both methods found.

Limits you should know:

- Slow, faint problems are mostly missed.
- Tracer raises more false alarms than the monthly review: 23 against 1, across 200 companies with nothing wrong, each watched for 170 days. That is about one false alarm every four years for a company with around 300 complaints in that time. A company with more parts, models or complaints should expect more.
- **Linking needs exact build dates.** It works well on simulated companies and much less well on public complaints. See [the tests on real recalls](#can-it-find-the-right-change-on-real-cars).
- An investigation is assigned to whoever is on the engineering change, or else to the person who opened it, and the change gets a comment. Jira does the notifying.
- The Rovo agent has been tried live. The MCP server uses the same actions but has not been tried from an outside client.

In the live demo in Jira, the AI put 308 of the 309 made-up complaints under the right part, got all 309 languages right, and judged earlier repairs correctly in 307.

### Real recalls

We also ran the same detector, unchanged, on complaints owners sent to NHTSA, over the two years before eleven real recalls. The cases and rules were [committed before](docs/recall-test.md) any complaint was downloaded.

| Vehicle | Part | NHTSA recall | Tracer, as tested | Monthly review |
| --- | --- | --- | --- | --- |
| Compact car, 2022 | Steering | 24V744000 | 674 days before | 643 days before |
| SUV, 2015 | Power train | 16V240000 | 77 days before | 56 days before |
| Compact car, 2010 | Service brakes | 10V039000 | 44 days before | 40 days before |
| Compact car, 2007 | Steering | 10V073000 | 209 days before | 184 days before |
| Compact car, 2007 | Electrical system | 14V047000 | Missed | Missed |
| SUV, 2020 | Exterior lighting | 24V148000 | 383 days before | 364 days before |
| Minivan, 2018 | Latches/locks/linkages | 18V795000 | Missed | Missed |
| Electric car, 2019 | Electrical system | 20V701000 | Missed | Missed |
| Mid-size car, 2011 | Engine | 15V568000 | Missed | 133 days before |
| SUV, 2013 | Engine | 13V583000 | Missed | 86 days before |
| SUV, 2020 | Power train | 20V693000 | 261 days before | Missed |

- As it was then, Tracer flagged 6 of the 11 recalled parts before the recall was filed. Parts on the same vehicles that were not recalled were flagged 11 times out of 179.
- The monthly review found 7 of 11, and flagged 3 of the 179. In the 5 cases both found, Tracer was earlier every time, by 4 to 31 days (median 21).
- Tracer missed two slow-building engine problems that the monthly review found. **After seeing that, we added the monthly rule to Tracer as a backup.** With it, 8 of the 11 are flagged and still 11 of the 179. That is a fix made after the test, not a fresh result. The simulated table above is a fresh one: 200 companies we had not used before.
- We picked well-known recalls. For some, complaints rose after news coverage or an open investigation.

### Can it find the right change on real cars?

Car makers do not publish their engineering changes, but a recall filing names the part and the affected cars. We used real recalls as an answer key, twice, with the rules committed before each run and the linking code unchanged.

| How cars were dated | Right change | Wrong change | False links on other parts |
| --- | --- | --- | --- |
| [Model year only](docs/link-test.md) | 26 of 248 (10%) | 21 | 132 of 1,531 (9%) |
| [Purchase date, first owners](docs/link-test-dated.md) | 26 of 107 (24%) | 5 | 52 of 394 (13%) |

- **Better dates, better answers.** With only the model year it is barely better than chance. With purchase dates, the right change comes up almost twice as often as a false one.
- **It is still a hint, not an answer.** It showed nothing in 76 of the 107 cases, and a link marked "strong" was no more reliable. That is why a person decides.
- **Simulated companies show the same thing.** For the brake problem it named the right change 95 times in 100 with exact build dates, and 0 times with only the year.
- **It copes better with untidy complaints.** With 3 in 10 filed under the wrong part, it still got 92 of 100.

A car maker can look up the exact build date from the VIN. Trying Tracer on one maker's own data is the next real test.

Run them yourself: `npm run backtest`, `node scripts/recalls.js` and `node scripts/data-quality.js`. The two linking tests need NHTSA's files first. The steps are in their pages.

## Try it

Judges: see [JUDGES.md](JUDGES.md) for a five-minute path.

You need a Jira site, one project for complaints (we used Jira Service Management) and one for engineering changes.

1. Install the app and open **Tracer** in the complaints project.
2. Under **Setup**, enter the key of your engineering changes project (`ENG` is suggested if you have one).
3. Choose **Load demo company**. It creates 309 complaints and 7 changes, all labelled `tracer-demo`, then reads them.
4. Press **Play** to watch the signals appear day by day.

### Your own tickets

Tracer reads these lines from a complaint's description: `Model`, `Built`, `Reported`, `Software`, `Mileage`, `Source`. Dates are `YYYY-MM-DD`. Model and Built are required. Tickets without them are skipped and counted.

A change needs the label `engineering-change` and the lines `Part`, `Models`, `Effective`, `Kind` and, for software, `Version`.

## Develop

```bash
npm install
npm install --prefix static/board
npm test
npm run build --prefix static/board
forge register
forge deploy
forge install
```
