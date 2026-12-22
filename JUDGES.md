# Try Tracer in five minutes

You need a Jira site where you are an admin. All data is made up.

1. **Install** Tracer in Jira from the link in our Devpost entry.
2. **Pick two projects.** One for complaints (Jira Service Management or Jira), one for engineering changes. Empty ones are best.
3. **Open Tracer** in the complaints project. If your changes project is not called `ENG`, enter its key under **Setup**.
4. **Click Load demo company.** It creates 309 complaints and 7 changes, then reads them. Leave the page open; the text shows progress.
5. **Press Play.** Complaints arrive day by day and signals appear.
6. **Open Brake booster, K3.** You should see:
   - 30 complaints in 4 languages, first flagged on 11 November
   - 27 of 30 cars built since the supplier change on 12 October, against 0 of 38 other K3 complaints
   - *Who is next?* naming the K1, which got the same part
7. **Open Exhaust, K1.** Tracer points to earlier body repairs and blames no engineering change.
8. **Click Open investigation** on the brake signal. An 8D ticket is created and linked.
9. **Ask Rovo** (if your site has Rovo): "What needs my attention today?"
10. **Open Proof** for the tests, including what Tracer misses.

Counts can differ slightly if the language model reads a complaint differently.

To clean up, delete the tickets labelled `tracer-demo`.
