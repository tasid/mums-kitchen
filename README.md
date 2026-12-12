# Mum's Kitchen: Order Counter

A simple billing screen for a food counter. Keep a menu of items and prices, open a tab per customer, tap items to build the order, and submit. Totals are calculated as you go.

Plain HTML, CSS and JavaScript. No build step, no dependencies, no server.

## Use it

- **Menu** (left sidebar): add, edit and delete items (name + price).
- **Customer tabs**: tap an item card to add it; use − / + / × to adjust. The tab shows the running total.
- **+ New order**: opens a tab for the next customer number.
- **Submit order**: saves the order to History and closes the tab.
- **History** (left sidebar): past orders with today's count and total.
- **Backup** (left sidebar): export everything to a JSON file, import it back, or start a new day (customer numbers restart at #1).

## Where data is stored

Everything is saved in the browser's `localStorage` on the device you use. It is **not** shared between devices or browsers, and clearing browser data deletes it. Use **Backup → Export data** regularly.

## Send orders to a Google Sheet (optional)

Each submitted order can also be added as a row to a Google Sheet: order ID, date, time, customer number, items, item count and total.

1. Create a Google Sheet.
2. In the sheet, open **Extensions → Apps Script**, replace the code with the contents of `google-apps-script.js`, and change `KEY` to a password of your choice. Save.
3. Click **Deploy → New deployment**, choose type **Web app**, set **Execute as: Me** and **Who has access: Anyone**, and deploy. Approve Google's permission prompt and copy the web app URL (ends in `/exec`).
4. In the app, open **Backup → Google Sheet sync**, paste the URL and the password, and click **Save**.

Orders are sent when submitted, when the page opens, when the internet comes back, and when you click **Sync now**. If a send fails, the order waits on the device and is retried; the sheet never gets the same order twice. Orders already in History are sent the first time sync is set up. The URL and password are stored only in this browser and are not included in exported backups.

If you edit the script later, use **Deploy → Manage deployments → Edit → Version: New version**, otherwise the old code keeps running.

The password only stops strangers who find the URL from adding rows. Nobody can read the sheet without your Google login.

## Run locally

Open `index.html` in a browser. That's it.

## Deploy to GitHub Pages

1. Create a GitHub repository and push this folder to the `main` branch.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, pick **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page layout |
| `style.css` | Light theme |
| `app.js` | Logic and storage |
| `google-apps-script.js` | Script to paste into Google Sheets for order sync (not loaded by the app) |
| `mockup.html` | Original design mockup (reference only) |
| `PLAN.md` | Project plan |

A device with no saved data starts with the default menu, set in `empty()` in `app.js`.

To change the currency sign, edit `CURRENCY` at the top of `app.js`.
