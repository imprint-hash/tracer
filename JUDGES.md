# Try Tracer in five minutes

You need a Jira site where you are an admin. All data is made up.

1. **Install** Tracer in Jira from the link in our Devpost entry.
2. **Pick two projects.** One for complaints (Jira Service Management or Jira), one for engineering changes. Empty ones are best.
3. **Open Tracer** in the complaints project. It opens on a sample company, so you can look around at once. If your changes project is not called `ENG`, type its key in the bar at the top.
4. **Click Load demo company** to run the real thing: it creates 309 complaints and 7 changes in Jira, and AI reads each complaint. A bar shows progress.
5. **Press Play.** Complaints arrive day by day on the car, and a part lights up when something is wrong. **Over time** shows the same complaints as dots.
6. **Open Brake booster, K3.** You should see:
   - 30 complaints in 4 languages, first flagged on 11 November
   - 27 of 30 cars built since the supplier change on 12 October, against 0 of 38 other K3 complaints
   - the **Who is next?** tab naming the K1, which got the same part
7. **Open Exhaust, K1.** Tracer points to earlier body repairs and blames no engineering change.
8. **Click Open investigation** on the brake signal. An 8D ticket is created, linked and assigned to a person, and the engineering change gets a comment about it.
9. **Ask Rovo** (if your site has Rovo): "What needs my attention today?"
10. **Open Proof** for the tests, including what Tracer misses.

## Test it with your own ticket

Tracer is not tied to the demo. Create a ticket in the complaints project with any wording, in any language, and these lines in the description:

```
The brake pedal goes hard when I slow down.
Model: K3
Built: 2026-11-20
Reported: 2026-12-18
```

Tracer reads new tickets by itself. Refresh the board after a minute and the brake count goes up by one. On a project that already has tickets like this, click **Read my tickets** in place of the demo.

An engineering change is a ticket with the label `engineering-change` and the lines `Part`, `Models`, `Effective` and `Kind`. Open any demo ticket in the changes project to see one.

## Good to know

Counts can differ slightly if the language model reads a complaint differently.

To clean up, delete the tickets labelled `tracer-demo`.
