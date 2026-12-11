# Mum's Kitchen — Order Counter (Plan)

## Context
Counter needs a simple billing screen: keep a menu of items + prices, pick items for the current customer, see a live order list with total on the right, submit, then move on to the next customer automatically. Hosted free on GitHub Pages, used on one device at the counter.

Decisions (confirmed):
- **Static site on GitHub Pages** — no Node server (Pages cannot run Node).
- **Persistence: browser `localStorage`** — menu, order history, next customer number. Per-device only, so add JSON export/import for backup.
- **One device** — no sync, no auth.
- "uxu-UO pro skill" is not installed here; design follows the available design guidance instead (light theme, clear hierarchy, accessible).

## Stack
- `index.html` + `style.css` + `app.js`. Plain JS, no framework, no build step, no dependencies.
- Deploy: push repo → GitHub Settings → Pages → branch `main`, root.

## Files (in `C:\captain-project\mums-kitchen\`)
| File | Purpose |
|---|---|
| `PLAN.md` | Copy of this plan for review |
| `mockup.html` | Visual-only mockup with sample data (step 1, for review) |
| `index.html` | App markup (built from the approved mockup) |
| `style.css` | Light theme |
| `app.js` | State, rendering, localStorage |
| `README.md` | How to run locally + deploy to Pages |

## Layout (light theme)
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Mum's Kitchen │ ☰ Menu │ Customer #12 $430 │ Customer #13 $0 │ [+ New order] │
├──────────────────────────────────────┬───────────────────────────────────┤
│ (Customer tab) TAP ITEM TO ADD       │ ORDER: Customer #12                │
│ ┌────────┐ ┌────────┐ ┌────────┐     │ Biryani   2 × 180          360     │
│ │Biryani │ │Samosa  │ │Tea     │     │  [-] [+] [×]                       │
│ └────────┘ └────────┘ └────────┘     │ Items 6          Total 430         │
│                                      │ [Clear]       [Submit order]       │
└──────────────────────────────────────┴───────────────────────────────────┘
(Menu tab) left: Add item form (name, price) | right: item table with Edit/Delete
```
- **Menu tab** (first tab, next to the brand) is where you add, edit and delete menu items.
- **Customer tabs**: each open order has its own tab showing its running total. "+ New order" opens the next customer number (#13, #14…) in a new tab, so several orders can be open at once.
- **Submit**: saves the order to history, closes that tab and shows a confirmation message. If no tabs are left, a new customer tab opens automatically.
- Item cards get distinct soft pastel colors (rotating palette by index), and each order line has a matching colour stripe.
- Order panel stays fixed while scrolling; on narrow screens it stacks below the item cards and the tabs scroll sideways.

## Data (localStorage key `mk-data`)
```json
{
  "menu":   [{ "id": "a1", "name": "Biryani", "price": 180 }],
  "open":   [{ "customer": 13, "lines": { "a1": 2 } }],
  "orders": [{ "customer": 12, "items": [{ "name": "Biryani", "price": 180, "qty": 2 }], "total": 360, "at": "2026-12-10T12:00:00Z" }],
  "nextCustomer": 14
}
```
- Open orders are saved too, so a page reload doesn't lose orders still in progress.
- Order lines copy name+price at submit, so later menu price edits don't change old orders.
- Money stored as whole numbers to avoid rounding errors; the currency symbol is one constant in `app.js`.

## Features
1. **Menu**: add item (name + price, validated: non-empty, price > 0), edit, delete.
2. **Current order**: tap item = +1; per line − / + / remove; live subtotal & total; Clear.
3. **Tabs**: Menu tab + one tab per open customer; "+ New order" adds the next customer number.
4. **Submit**: disabled when empty; saves order to history and closes its tab.
5. **History**: list of submitted orders (customer #, time, total) + today's total.
6. **Backup**: Export JSON (download) / Import JSON (file input). Reset day counter option.

Skipped (add when needed): login, multi-device sync, printing receipts, tax/discount, categories.

## Steps
1. Create `PLAN.md` (this) and `mockup.html` (static, sample data) → user reviews look.
2. After approval: split into `index.html` / `style.css` / `app.js`, wire logic + localStorage.
3. Add `README.md`, `git init`, user pushes to GitHub and enables Pages.

## Verification
- Open `index.html` directly in browser (no server needed).
- Add 3 menu items → reload → still there.
- Customer #1: add items, change qty, check total math. Click "+ New order" to open #2, switch between tabs and check each keeps its own items. Submit #1: its tab closes and History shows #1 with the right total.
- Empty order → Submit disabled. Invalid price (0, text) → rejected.
- Export → Clear localStorage → Import → data back.
- One self-check: `app.js` total function asserted in a small `console.assert` block run on load.
- Check narrow width (mobile) layout and keyboard tab order.
