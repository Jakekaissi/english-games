# Student sign-in and results: setup (about 10 minutes, once)

Results are saved to a Google Sheet that only you can open. Students never need a Google account.

## 1. Make the results sheet
1. Go to sheets.new and name the sheet **English games results**.
2. Open **Extensions › Apps Script**.
3. Delete what's there and paste the whole of `teacher/apps-script.gs`.
4. At the top, change:
   - `TEACHER_PASSWORD`: the password you'll type on the dashboard.
   - `CLASSES`: one class code per class, for example `'MAPLE10': 'Class 10A'`. Students type the code, and the dashboard shows the class name.
   Change these **in Apps Script only**. Don't put your real password in the GitHub copy.
5. Click **Save**.

## 2. Publish it as a web app
1. Click **Deploy › New deployment**, click the gear icon, and choose **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**.
3. Click **Deploy**, then **Authorize access** and allow it. Google shows a warning because you wrote this script yourself. Click **Advanced › Go to … (unsafe)**.
4. Copy the **Web app URL** (it ends in `/exec`).

## 3. Connect the games
1. Open `shared/tracker.js` and paste the URL here:
   `const SCRIPT_URL = 'https://script.google.com/macros/s/…/exec';`
2. Commit and push. GitHub Pages updates in a minute or two.

## 4. Use it
- **Students** open the drills page, type their full name and class code, and practise. Each finished round is saved, along with the items they missed.
- **You** open `…/english-games/teacher/` and type your teacher password. You can filter by class, game and period, click a student to see their history, and download a CSV. The raw data is also in the Google Sheet (**Results** and **Logins** tabs).

## Changing things later
- **Add a class or change the password:** edit the settings in Apps Script, then go to **Deploy › Manage deployments ›** pencil icon **› Version: New version › Deploy**. The URL stays the same.
- **Add tracking to another game:** add `<span id="who"></span>` where the name badge should go, include `<script src="../shared/tracker.js"></script>`, call `Tracker.init({game:'Game name'})`, and call `Tracker.report('Drill name', score, total, 'details')` when a round ends.

## Good to know
- Sign-in is name plus class code, with no student passwords. A student could type someone else's name, so it's fine for practice but not for graded tests.
- If a student is offline, results wait on their device and are sent the next time the page opens.
