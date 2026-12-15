# Rosterly · Smart Roster Management System

**[Open the live demo](https://rosterly-evan-bose.reedycedar128.chatgpt.site)** · [Try the seven conflict exercises](https://rosterly-evan-bose.reedycedar128.chatgpt.site/#practice)

**Evan Bose** · [LinkedIn](https://www.linkedin.com/in/evan-bose-6b610a387/) · [Approach note](APPROACH.md) · [Watch or download the 3 min 27 sec walkthrough](docs/walkthrough.mp4)

A monthly operations planner for the Datastraw internship assessment. The fictional December 2026 workspace has 38 employees, 25 brands, five pods and four processes. It starts with seven deliberate staffing shortages.

![December roster showing employee availability, staffing coverage and conflicts](docs/roster.png)

The GitHub repository is named Roosterly. The app uses the name Rosterly.

## Quick review

1. Open the app and select **Test conflicts**. These exercises leave saved data untouched.
2. Select **No coverage**, then **Give Aarav planned leave**. Both Bloom & Co processes fall from 1/1 to 0/1. Choose **Assign Amit to Bloom & Co** to restore coverage.
3. In **Insufficient staffing**, mark Zoya unavailable. Peak Fit drops from 2/2 to 1/2 for Monday support. The first number counts assigned people and the second gives the minimum.
4. In **Leave conflict**, approve Amit’s leave after his assignment. The conflict blocks publication even when coverage is adequate. Remove his assignment to keep the leave.

The captioned walkthrough covers generation at 0:09, client calendars at 0:45, staffing and conflicts at 1:03, backup selection at 1:57, a new absence at 2:24 and publication at 3:09. Download the MP4 from its GitHub file page if playback is unavailable.

## Run

Open index.html in a modern browser. It has no external scripts, fonts or API keys. Use the same browser and file location to keep changes. Browser storage policies vary for local files. If storage is blocked, the app reports session-only mode.

For a shared database, use Node.js 24. Run these commands from the repository root after cloning or extracting the ZIP.

```sh
npm test
npm run build
npm start
```

Open http://127.0.0.1:3000 in a browser. No install step is required. Node may display an experimental SQLite notice. The included .env.example documents optional settings. Copy it to .env and use node --env-file=.env server.js to load it. The server initializes a fresh sample database independently of browser-only data. Set DB_PATH to a new file for a clean demo.

The server binds to loopback. A trusted team deployment needs a private authenticated reverse proxy preserving the Host header, TLS and persistent disk. The demo has no user authentication or role enforcement. Keep real employee records out of it. A static host serving index.html alone gives each browser separate demo data. It must return 404 or HTML for /api/state. The public demo runs on ChatGPT Sites with the shared API disabled. It stores edits in the visitor’s browser. Open it in a fresh browser profile for an untouched sample.

## Reproduce the change scenario

1. Generate the December 2026 draft. Select Peak Fit under All brands. The two coverage rows show actual / required. On Monday December 7, two agents are required for support. On Sunday December 6, retention is closed.
2. Open Conflicts. Find a backup for December 8. Assign Amit Bansal. Two shortages disappear because he can handle both Bloom & Co processes. Repeat for December 3, 11 and 17. All seven gaps clear.
3. Return to Roster. Select Bloom & Co and click Aarav Mehta's December 10 cell. Choose Planned leave. Review the two new gaps before saving. The December 8 repair remains intact.
4. Assign Tanya Kaur through Conflicts. Return to Roster and publish from the footer. Export CSV includes all employees and process counts regardless of filters. A later schedule edit reopens the affected month.
5. For a shared-brand comparison, give Zoya Ali leave on December 9. Sana covers support. Try December 7 instead. With only one agent left, Monday's two-person minimum fails.

## Manager controls

- Team manages employee records, primary brand/process assignments, backup training, weekly days off, preferences and pods. Select a pod lead after assigning its members. Uncheck a primary assignment to remove it. An employee with no primary work becomes a reserve.
- Brands manages processes and calendars. Add a process to the catalog before attaching it to a brand. Each process has a positive base minimum and one optional weekday override. Removing a rule drops associated primary assignments.
- Time off records approved leave, comp-offs, unavailable days and holidays. Each entry covers one date. Use the calendar arrows to browse months. A manual work assignment that collides with newly recorded leave raises a clash. Choose Edit day → Remove assignment to keep the absence and clear the conflict. During planned leave, a comp-off or unavailability, work assignments are locked. To resume scheduling, open the day or the Time off record and confirm cancellation separately. The preview shows whether an earlier assignment will resume. To change the absence type or date, cancel and add a new entry.
- Roster supports company, pod, brand, process and individual views. Search by full name to isolate an employee. Click a person's name to edit assignments. Filtered coverage counts remain company-wide. The dash marks a closed process or work elsewhere. OFF also covers idle days without open primary work. R means an unassigned reserve.
- The coverage percentage caps each process at its required count. Surplus agents never cancel out a shortfall. A preference warning can be accepted during publication. A gap or invalid manual assignment blocks it.

## Architecture

The browser reads and writes a versioned workspace through `GET /api/state` and `PUT /api/state` when the SQLite server is present. The server checks the workspace version and protects absence records. The browser calculates the roster and gates publication. A production deployment would also need server-side checks for publication and role-based permissions.

The standalone build uses browser storage instead. Edit the source files, then run `npm run build` and commit the generated `index.html` with them. For a static demo, publish only that file. Never publish a live SQLite file, an environment file or staff records.

## How the system works

### 1. How are the relationships modeled?

Each employee belongs to one pod. A pod references its lead. Brand rules join a brand to a process and define the operating calendar and minimum. Primary assignments join employees to these pairs. Backup qualifications are process-wide. Date maps store holidays, absences and manual assignments. Each month stores a workflow status. The schedule is reproducible from these inputs.

### 2. How does generation validate requirements?

For each local calendar date, engine.js expands rules into staffing targets. Closed days override weekday minimums. Hard absences and fixed weekly offs take precedence over work. Valid manual assignments lock first. Staff with one eligible brand and no preference conflict fill that brand. Flexible employees sharing options are grouped and their choices searched together. One missing position costs more than all preferences in that group combined.

Search stops after 30,000 nodes per group. The first complete feasible choice is retained until a better one appears. Large groups may have a better solution beyond that limit. A separate counting pass flags every remaining deficit, even when search stops early. A reported gap describes the current plan and does not prove mathematical infeasibility. Tests cover leap months, day rules, overlaps, preference priority, shortages and repairs.

### 3. How do single and shared brands differ?

The same counting logic serves both. Twenty brands have one owner each. Five have three primary employees each, with one employee also supporting another brand. Three additional employees are reserves. One person may cover multiple trained processes at one brand in a day. Each process counts that person at most once. Work for different brands is incompatible on the same day. The model assumes full-day assignments and compatible work within a brand. It does not estimate hourly capacity.

### 4. What happens when the only owner is unavailable?

Every open process loses that person's contribution. The editor previews the consequences. The conflict list suggests free, trained reserves who have no preferred day off that date. A manager chooses one. A reserve fills only qualified processes. Any uncovered remainder stays visible.

### 5. How are incompatible requirements handled?

Mandatory weekly offs and approved absences cannot be overridden by preferred work. A requested day off is flexible when entered as a preference. Only one manual destination can exist for a person and date. If no backup is available, a manager can change primary assignments, add capacity or review requirements with the client. The system never lowers a minimum to make a plan pass.

### 6. What is automated and what remains manual?

Generation, conflict detection, impact previews and recalculation are automatic. Managers authorize leave, choose backups, set client rules and approve the draft because these decisions require business context. Preview months are computed immediately. Generate records a draft and preserves overrides. Publication is an approval flag inside the app. Calendar changes reopen affected months and global configuration edits reopen all published months. There is no immutable publication history.

### 7. What would change at twice the scale?

I would index eligible workers by brand and process, cache unchanged days and benchmark the connected groups. For larger shared teams I would move the search to a worker or constraint solver. The shared server currently stores a versioned JSON document in SQLite. Stale writes get HTTP 409 and the client reloads, losing the attempted edit. Normalized tables and per-month revisions would reduce contention.

### 8. What would I improve in another week?

I would start with versioned approvals and a before-and-after comparison so managers can audit changes. Then I would add date ranges, hourly workload limits, reserve fairness and a solver that reports whether it proved optimality.

## Source map

- practice.js implements the seven isolated scenarios.
- engine.js contains sample data, daily assignment and validation.
- app.js and template.html contain the interface, persistence and export.
- build.js combines those files into the standalone index.html. Rebuild after editing.
- server.js offers an optional SQLite backend. test.js uses Node's built-in test runner.

## Guided conflict tests

Choose **Test conflicts** on Roster or Conflicts. The seven cases in practice.js each use an isolated sample day and the live scheduling logic. Trigger the change, compare before and after, then apply the suggested fix. Each case is independent of saved data. Publication results describe only the test day.

## Running the split deployment

Use Node 24. Keep the two services on the same release.

1. On Railway, create a service from this repo and mount one persistent volume at `/data`. Use one replica for SQLite. Set `PORT=8080`, `DB_PATH=/data/roster.sqlite` and `ROSTERLY_API_KEY` to a random 32-byte secret generated with `openssl rand -hex 32`. The start command is `node server.js`.
2. Route the Railway service domain to port 8080. Check that `GET /health` returns 200 and unauthenticated `GET /api/state` returns 401. Only the Vercel server function should have the service key.
3. Import the repository root on Vercel with the Other preset. Set the same `ROSTERLY_API_KEY` and set `RAILWAY_API_URL` to the Railway HTTPS origin. Never put the key in browser code, Git or the static build. The build produces `dist/index.html` and Vercel serves `api/state.js` as a same-origin gateway.
4. Open two browser profiles. Save a change in the first and reload both. Only the first profile should show the change. The HttpOnly cookie lasts 30 days. Clearing it starts a fresh demo. Inactive records are removed 30 days after the last save. Use fictional data only.

The API stores changes only after the first write, rejects stale versions and caps the number of saved demo workspaces. For real staff records, add authentication, access controls, backups and audited approval history.
