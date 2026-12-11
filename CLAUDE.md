# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Single-device food-counter billing screen. Plain HTML/CSS/JS: no build step, no dependencies, no server, no test runner. Deployed as a static site on GitHub Pages (branch `main`, root folder). See `README.md` for user-facing usage and `PLAN.md` for the original design decisions.

## Running and checking

- Run: open `index.html` directly in a browser.
- Tests: there are none beyond the `console.assert` self-checks near the top of `app.js` (money math: `orderTotal`, `toCents`). They run on page load; a failure shows in the browser console. Add a `console.assert` there when changing money logic.
- `mockup.html` is the original visual mockup, kept for reference only. It is not wired to `app.js`; don't update it alongside app changes.

## Architecture (`app.js`)

- **One global state object `data`**, persisted whole to `localStorage` key `mk-data` via `save()` after every mutation. Shape: `{ menu, open, orders, nextCustomer }`. `isValid()` guards both `load()` and backup import; if you change the shape, update `isValid()` or existing users' data will be silently replaced with `empty()`.
- **Money is integer cents** everywhere (`price`, `total`). `toCents()` parses user input, `money()` formats with the `CURRENCY` constant. (`PLAN.md`'s data example shows whole units; the code uses cents.)
- **Open orders vs submitted orders**: `open[].lines` is `{ menuItemId: qty }` and is joined with the live menu by `linesOf()`, so menu edits change open orders and deleted items drop out. On submit, name/price/qty are copied into `orders[].items` so history never changes.
- **UI state** lives outside `data`: `active` (`'menu'` or a customer number) and `editingId` (menu item being edited).
- **Rendering**: `render()` rebuilds the tabs plus either the menu view or the order view from scratch with `innerHTML` templates. Always pass user text through `esc()`. Pattern for every handler: mutate `data`, `save()`, `render()`.
- **Events** use delegation on container elements with `data-*` attributes (`data-add`, `data-inc`, `data-dec`, `data-rm`, `data-tab`, `data-close`, `data-edit`, `data-del`). History and Backup are native `<dialog>`s; buttons with `data-close-dialog` close their dialog.
- Item colour is by menu index (`colorOf`): card classes `c0`–`c5` in `style.css` and the matching `STRIPES` hex values in `app.js` must stay in sync.
