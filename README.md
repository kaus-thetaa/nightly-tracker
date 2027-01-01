# Nightly Check-in

Nightly Check-in is a phone-first tracker for habits, todos, focus time, and weekly planning. The app runs as static files with browser-local storage. Google Sheets sync is optional.

## Find your way around

| Tab | What’s there |
| --- | --- |
| **Today** | Daily habits, todos, scheduled tasks, medicine and diet, and Win of the day. |
| **Focus** | A countdown timer, stopwatch, focus labels, and a small timer that stays visible when you switch views. Pop-out is available where the browser supports it. |
| **Progress** | **Overview** shows streaks, the 17-week heatmap, focus time, GitHub pushes, and LeetCode solves. **Week** shows the weekly review, weekly habits, and day-by-day history. |
| **Plan** | **Goals** holds deadlines and Exam mode. **Career** holds internship applications, outreach, and the optional Gmail inbox. **Learning** holds milestones. **Roadmap** maps semester windows, internship decisions, and four backup routes through graduation. |
| **More** | Calendar, Wishlist, Setup, and keyboard shortcuts. |

On a keyboard, press `1`–`5` to switch tabs, the arrow keys on Today to change days, `N` to focus the todo field, or `?` to see the shortcuts. Older links such as `#log`, `#goals`, and `#career` still work.

## Using Today

- **Habits.** Open **Daily → Edit** to add, rename, reorder, archive, or restore a habit. Adding or archiving applies from the current day and preserves historical scores. A day is kept at six ticks, or three in Exam mode, capped at the number of active habits. A missed day can protect an active streak once per Monday–Sunday week. It appears outlined and doesn’t add to the streak.
- **Todos.** Focus the text field to reveal the optional **Time** and **Date** chips. Use a row’s **⋯** menu to set priority, send it to a later day, or delete it. **Scheduled** lets you change a date or bring a task to Today. **Show done** reveals completed tasks.
- **Evening.** Win of the day opens at 9 PM. The tracking day rolls over at 4 AM by default. Change it under **More → Setup → Sync → Day ends at**. Deadline and Wishlist dates follow calendar days.
- **Medicine.** Open **More → Setup → Medicine routine** to add or edit items or paste routine JSON. Checkmarks appear on Today for the dates and weekdays you choose.

## Back up and sync

### JSON backup

Under **More → Setup → Backup**, use **Export JSON** to save a copy of this browser’s tracker data, including Career, Learning, and Roadmap. Exports exclude the token and OAuth settings. To restore, choose the file, review the counts and replacement summary, then choose **Import backup**. You can undo the import before you open the restored data. On a new device, enter connection credentials separately.

### Connect Google Sheets

1. Open the Google Sheet you want to use and choose **Extensions → Apps Script**.
2. Paste [`apps-script/Code.gs`](apps-script/Code.gs). In the Apps Script editor, replace the placeholder `TOKEN` with a long, random value and save. Keep that value out of Git and shared files.
3. Choose **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**, then deploy and authorize the script. Copy the URL ending in `/exec`. [Google’s web app guide](https://developers.google.com/apps-script/guides/web)
4. On each device, open **More → Setup → Sync**, enter the same URL and token, and choose **Save and sync**. Setup shows the connection status and last successful sync.

The script creates `days`, `weeks`, and `config` as needed. Sheet sync covers check-ins, todos, weekly reviews, habit definitions, deadlines, and Wishlist. Career, outreach, Learning, and connection settings are stored in the browser. Enable **Sync medicine & diet to this sheet** on each device that should share its routine and checkmarks. The first medicine sync creates the `medicine` tab.

### Update an existing Apps Script deployment

1. In **Extensions → Apps Script**, copy your existing `const TOKEN` line somewhere private.
2. Paste the updated [`Code.gs`](apps-script/Code.gs), restore your original `TOKEN` line, and save.
3. Choose **Deploy → Manage deployments**, edit the existing web app deployment, select **New version**, then **Deploy**. Approve any permissions the features you use require. The existing `/exec` URL is preserved. [Google’s deployment guide](https://developers.google.com/apps-script/concepts/deployments)
4. Open **More → Setup → Save and sync** on a device with existing check-ins to send its saved data. The script adds the `extra` column for custom habit ticks at the end of the `days` sheet. Keep the existing columns in order.
5. Open **Plan → Roadmap** on each device. The updated deployment creates the roadmap sheet and merges each edited field by timestamp. If the view asks you to redeploy, local edits stay queued until the updated script responds.

The integration uses the existing `roadmap` action for sprint ticks, CGPA fields, profile fields, and MS and Defence entries. Redeploy the current Apps Script as a new version of the **existing** deployment to sync these fields. The URL and token stay the same. Older deployments leave new fields queued locally.

**Today → Plan** shows the sprint and dated checklist items. **Plan → Learning** provides the full sprint and filters. **Plan → Roadmap** has drawers for CGPA, My lines, MS programmes and Defence entries. Use **More → Backup** to export or restore your local state. Change public planning dates and requirements in `roadmap-data.js`.

## Using Roadmap

Open **Plan → Roadmap** to jump to the current date. Use **CGPA planner** and **My lines** above the map to set grades, credits, targets, and active backups. Tap a card for its checklist, dates, source, and notes. Tap a selected answer again to clear it. **What-if mode** previews changes until you exit. Future exam dates are projected. Enter an override and select **Date confirmed** when you have your slot.

## Optional connections

- **GitHub** counts recent public pushes and can tick the GitHub habit when it sees a push for the current tracking day. **LeetCode** uses the Sheets connection to load totals and recent accepted solves.
- **Calendar** under More embeds the calendar address you set in Setup. To see your default calendar’s events on Today, grant Calendar access when deploying Apps Script.
- **Gmail** under **Plan → Career** uses a Google OAuth web client ID from Setup. Enable the Gmail API for that project and authorize the tracker’s origin on the client. Use **Connect Gmail** to grant read-only access for the session. You can log a conversation to Outreach from the inbox.
- **Email reminders** use the script’s project time zone. Run `installReminder` in Apps Script to install the evening triggers around 9 PM and 11 PM. A kept day or an available rest day suppresses the reminder. Run `testReminder` for a test email or `removeReminder` to stop them.

## Run locally or host

From the repository root, serve the static files:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the local tracker](http://127.0.0.1:8765/). A local preview and the hosted app use separate browser storage. To publish with GitHub Pages, open **Settings → Pages**, select **Deploy from a branch**, and choose the publishing branch and **/(root)**. Updates to that branch publish the site. [GitHub Pages source settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Open the hosted URL in your phone browser and use **Add to Home Screen** if offered. Once the site has loaded and cached its files, the tracker can open offline. Pending Sheet edits retry when the connection returns. If a new cached version is ready, choose **Updated · Reload**.

## Summer 2027 on Today

Open **Today → Summer internship**. The daily suggestion shows one company alongside your normal tasks. Due check-ins come first, followed by matching due applications already in Career. After updates for two different companies on a tracking day, fresh suggestions pause until tomorrow. Due replies can still appear. Use the company selector at any time to log an incoming reply. Accepting an offer ends fresh suggestions.

Open **Research, contacts and updates** for public sources and previous notes. Confirm the dates, location, graduation year and actual monthly offer before applying. Record the outcome after you contact a company. The default next check-in is seven days after outreach or one day after a reply, interview or offer. Choose a different date if the recruiter gives you one. Accepted and closed companies leave the queue. Follow-ups appear when you open Today.

### Connect the internship updates sheet

1. Export a JSON backup in **More → Setup → Backup**. Keep the Google Sheet private because it will contain your correspondence notes.
2. In the existing Sheet, open **Extensions → Apps Script**. Preserve your current private token, replace the script with the repository’s `apps-script/Code.gs`, restore the token and save.
3. Select **Deploy → Manage deployments**, edit the existing web app, choose **New version**, and deploy. Use the same execution identity and access settings as your working tracker.
4. Publish the updated tracker files together using your usual hosting flow, including `internship-companies.js`, `internships.js`, `nightly.css`, `index.html` and `sw.js`. Reload the site using **Updated · Reload** if offered.
5. In **More → Setup → Sync**, save the existing web app URL and token. On Today, record a real update. Confirm **Synced**, then look for the company, action, next check-in and note in the new **internship_updates** tab. On another connected device, sync and select the company to see the same history.

The catalog ships with the tracker and is available offline. The sheet holds one row per update, keyed by an event ID. Enter corrections as a new update from Today so every device receives them. Offline changes retry after reconnection. The existing general Career records continue to use browser storage and JSON backup.

## Private outreach shortcut

In **Plan → Career → Internship outreach**, paste the editing URL copied from your Outreach tab and choose **Save shortcut**. **Open outreach sheet** opens Google Sheets in a new tab. Keep sharing restricted in Google Drive. Nightly does not fetch the sheet or store any row contents. The shortcut is saved only in the current browser and is not included in app sync or backups; paste it once on each device where you want it.

### Creator workflow

Open **Plan → Creator** or the Creator reminder on **Today**. The content board groups entries under **Ideas**, **Scripts**, and **Posts**. Connect your own restricted Sheet in Setup. Use **Add entry** or the plus on a column, then **Edit / move** to change stage, script, notes, links and date. Moving an entry never publishes it. Opening Creator or pressing **Refresh** checks the Sheet. The private board requires a connection and is excluded from local backups.

The weekly plan includes the Wednesday topic, Saturday production batch, Sunday YouTube/LinkedIn/X checklist, and 10 Reel slots. The first batch is for Jan 4–9; after that, use **Next** when preparing the following week’s queue. Dates and 7 p.m. checkpoints are in India time. Weekly topic notes and queue progress are browser-local and are not uploaded with Sheets sync or included in the tracker export. The in-app notices are not push notifications.

### Dot checklist

Today shows Dot’s separately verified checks for the current India date. It reads through the existing private Sheets connection, does not write tracker habits, and never marks a task complete by itself. A disconnected or unreachable Sheet leaves the checks unverified.


### Private Creator sync

The board uses the existing authenticated roadmap POST and one row per item. No new deployment of Code.gs is required for versions supporting note fields. Keep the Sheet restricted to the owner and the token private. Anyone with the connection credentials can access synced entries.

For an authorized Dot update, read current rows first, match by stable ID or published URL, and preserve all existing fields when editing. Use an ID matching `note.creator_[a-z0-9_]{1,40}`, a value containing a JSON string (at most 4,000 UTF-16 units), and a numeric updated timestamp in epoch milliseconds newer than the previous row. Required fields are title and stage (Ideas, Scripts or Posts). Optional strings are platform, body, notes, source, published and date (YYYY-MM-DD). Use HTTP(S) links. The Sheet itself stores the value JSON-encoded once more by Code.gs. If using the Sheets connector directly, write that encoded string in column B and read back the row to verify. Keep private values outside the repository. Chat ingestion is not automatic.
