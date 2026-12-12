// Mum's Kitchen order counter. All data lives in this browser's localStorage.
const CURRENCY = '$';
const KEY = 'mk-data';
const COLORS = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
const STRIPES = ['#ffd8bf', '#c5e3fb', '#c3ecc9', '#ddd5fb', '#fbe9a6', '#fbd0e2'];

const $ = id => document.getElementById(id);
const money = cents => CURRENCY + (cents / 100).toFixed(2);
const toCents = text => {
  const n = Number(text);
  return text !== '' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const orderTotal = lines => lines.reduce((sum, l) => sum + l.price * l.qty, 0);
const itemCount = lines => lines.reduce((sum, l) => sum + l.qty, 0);

// Self-check of the money math; shows in the browser console if broken.
console.assert(orderTotal([{ price: 150, qty: 2 }, { price: 1999, qty: 1 }]) === 2299, 'orderTotal broken');
console.assert(toCents('4.50') === 450 && toCents('0.1') === 10 && toCents('0') === null && toCents('abc') === null && toCents('') === null, 'toCents broken');

// ---------- data ----------
// Starting data for a device with nothing saved yet. Prices are in cents.
const empty = () => ({
  menu: [
    { id: 'mxiej67ph31w', name: 'Beef Tehari', price: 1500 },
    { id: 'mxiejqfgfpjk', name: 'Beef Vuna Khichuri', price: 1500 },
    { id: 'mxif7cypr1xv', name: 'Morog Polau', price: 1500 },
    { id: 'mxiejxag4hvz', name: 'Fuchka', price: 500 },
    { id: 'mxif2vuwv29e', name: 'Chicken Paties', price: 300 },
    { id: 'mxif4cneauyj', name: 'Halim', price: 700 },
    { id: 'mxif4nc0llxr', name: 'Jhal Muri', price: 300 },
    { id: 'mxif71t6m3ne', name: 'Dal Puri', price: 200 },
    { id: 'mxif56bci37x', name: 'Chom Chom', price: 200 },
    { id: 'mxif7t8ge4bz', name: 'Dudh Chitoi', price: 200 },
    { id: 'mxif85rc06vo', name: 'Patisapta', price: 300 },
    { id: 'mxkkyxh32upf', name: 'Sondesh', price: 200 },
  ],
  open: [], orders: [], nextCustomer: 1,
});

function isValid(d) {
  return d && typeof d === 'object'
    && Array.isArray(d.menu) && d.menu.every(m => m && typeof m.id === 'string' && typeof m.name === 'string' && Number.isInteger(m.price))
    && Array.isArray(d.open) && d.open.every(o => o && Number.isInteger(o.customer) && o.lines && typeof o.lines === 'object')
    && Array.isArray(d.orders) && d.orders.every(o => o && Number.isInteger(o.customer) && Number.isInteger(o.total) && Array.isArray(o.items))
    && Number.isInteger(d.nextCustomer);
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (isValid(d)) return d;
  } catch { /* fall through to empty */ }
  return empty();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    toast('Could not save. Browser storage is full or blocked.', true);
  }
}

let data = load();
let active = null;      // 'menu' or a customer number
let editingId = null;   // menu item being edited

const findItem = id => data.menu.find(m => m.id === id);
const colorOf = id => Math.max(0, data.menu.findIndex(m => m.id === id)) % COLORS.length;
const current = () => data.open.find(o => o.customer === active);
// Lines of an open order, joined with current menu name/price. Deleted items drop out.
const linesOf = order => Object.entries(order.lines)
  .map(([id, qty]) => ({ ...findItem(id), id, qty }))
  .filter(l => l.name !== undefined && l.qty > 0);

function newOrder() {
  const order = { customer: data.nextCustomer++, lines: {} };
  data.open.push(order);
  active = order.customer;
  save();
  render();
}

// ---------- rendering ----------
function render() {
  renderTabs();
  const isMenu = active === 'menu';
  $('menuView').hidden = !isMenu;
  $('orderView').hidden = isMenu;
  isMenu ? renderMenu() : renderOrder();
}

function renderTabs() {
  $('menuCount').textContent = data.menu.length;
  if (active === 'menu') $('menuNav').setAttribute('aria-current', 'page');
  else $('menuNav').removeAttribute('aria-current');
  $('tabs').innerHTML = data.open.map(o => `
    <div class="tab-wrap">
      <button class="tab" role="tab" aria-selected="${active === o.customer}" data-tab="${o.customer}">Customer #${o.customer} <span class="count">${money(orderTotal(linesOf(o)))}</span></button>
      <button class="tab-close" data-close="${o.customer}" aria-label="Close Customer #${o.customer}" title="Close order">×</button>
    </div>`).join('');
}

function renderMenu() {
  $('menuTitle').textContent = `Menu items (${data.menu.length})`;
  $('menuTable').hidden = !data.menu.length;
  $('menuEmpty').hidden = !!data.menu.length;
  $('menuRows').innerHTML = data.menu.map((m, i) => `
    <tr class="${m.id === editingId ? 'editing' : ''}">
      <td><span class="swatch" style="background:${STRIPES[i % STRIPES.length]}"></span>${esc(m.name)}</td>
      <td class="num">${money(m.price)}</td>
      <td class="num"><button class="link" data-edit="${m.id}">Edit</button><button class="link del" data-del="${m.id}">Delete</button></td>
    </tr>`).join('');
}

function renderOrder() {
  const order = current();
  const lines = linesOf(order);
  const qtyById = Object.fromEntries(lines.map(l => [l.id, l.qty]));
  const q = $('search').value.trim().toLowerCase();
  const shown = data.menu.filter(m => m.name.toLowerCase().includes(q));

  $('grid').innerHTML = shown.map(m => `
    <button class="card ${COLORS[colorOf(m.id)]}" data-add="${m.id}" aria-label="Add ${esc(m.name)}, ${money(m.price)}">
      ${qtyById[m.id] ? `<span class="badge">${qtyById[m.id]}</span>` : ''}
      <span class="name">${esc(m.name)}</span><span class="price">${money(m.price)}</span>
    </button>`).join('');
  $('gridEmpty').hidden = !!shown.length;
  $('gridEmpty').innerHTML = data.menu.length
    ? '<b>No match</b>Try a different search.'
    : '<b>Menu is empty</b>Open Menu on the left to add items.';

  $('orderTitle').textContent = `Customer #${order.customer}`;
  $('lines').innerHTML = lines.map(l => `
    <li class="line">
      <span class="dot" style="background:${STRIPES[colorOf(l.id)]}"></span>
      <div><div class="nm">${esc(l.name)}</div><div class="sub">${l.qty} × ${money(l.price)}</div>
        <div class="qty">
          <button data-dec="${l.id}" aria-label="One less ${esc(l.name)}">−</button>
          <button data-inc="${l.id}" aria-label="One more ${esc(l.name)}">+</button>
          <button class="rm" data-rm="${l.id}" aria-label="Remove ${esc(l.name)}">×</button>
        </div></div>
      <span class="amt">${money(l.price * l.qty)}</span>
    </li>`).join('');
  $('lines').hidden = !lines.length;
  $('linesEmpty').hidden = !!lines.length;
  $('itemCount').textContent = itemCount(lines);
  $('grand').textContent = money(orderTotal(lines));
  $('submitBtn').disabled = !lines.length;
  $('clearBtn').disabled = !lines.length;
}

let toastTimer;
function toast(msg, isError = false) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.toggle('error', isError);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ---------- tabs ----------
$('tabs').addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  const close = e.target.closest('[data-close]');
  if (tab) {
    active = Number(tab.dataset.tab);
    render();
  } else if (close) {
    const order = data.open.find(o => o.customer === Number(close.dataset.close));
    if (linesOf(order).length && !confirm(`Discard the order for Customer #${order.customer}?`)) return;
    data.open = data.open.filter(o => o !== order);
    if (active === order.customer) active = data.open.length ? data.open[data.open.length - 1].customer : 'menu';
    save();
    render();
  }
});

$('newOrder').addEventListener('click', newOrder);
$('menuNav').addEventListener('click', () => { active = 'menu'; render(); });

// ---------- order ----------
$('search').addEventListener('input', renderOrder);

$('grid').addEventListener('click', e => {
  const card = e.target.closest('[data-add]');
  if (!card) return;
  const order = current();
  order.lines[card.dataset.add] = (order.lines[card.dataset.add] || 0) + 1;
  save();
  render();
});

$('lines').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const lines = current().lines;
  const { inc, dec, rm } = btn.dataset;
  if (inc) lines[inc]++;
  if (dec && --lines[dec] <= 0) delete lines[dec];
  if (rm) delete lines[rm];
  save();
  render();
});

$('clearBtn').addEventListener('click', () => {
  if (!confirm('Remove all items from this order?')) return;
  current().lines = {};
  save();
  render();
});

$('submitBtn').addEventListener('click', () => {
  const order = current();
  const lines = linesOf(order);
  if (!lines.length) return;
  const total = orderTotal(lines);
  data.orders.push({
    customer: order.customer,
    items: lines.map(({ name, price, qty }) => ({ name, price, qty })),
    total,
    at: new Date().toISOString(),
  });
  data.open = data.open.filter(o => o !== order);
  toast(`✓ Customer #${order.customer} saved: ${money(total)}`);
  syncOrders();
  $('search').value = '';
  if (data.open.length) {
    active = data.open[0].customer;
    save();
    render();
  } else {
    newOrder();
  }
});

// ---------- menu ----------
function resetForm() {
  editingId = null;
  $('itemForm').reset();
  $('formTitle').textContent = 'Add menu item';
  $('itemSave').textContent = 'Add item';
  $('itemCancel').hidden = true;
}

$('itemForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('itemName').value.trim();
  const price = toCents($('itemPrice').value);
  if (!name) return toast('Enter an item name.', true);
  if (price === null) return toast('Enter a price above 0.', true);
  if (editingId) {
    Object.assign(findItem(editingId), { name, price });
    toast(`Saved ${name}`);
  } else {
    data.menu.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, price });
    toast(`Added ${name}`);
  }
  resetForm();
  save();
  render();
  $('itemName').focus();
});

$('itemCancel').addEventListener('click', () => { resetForm(); render(); });

$('menuRows').addEventListener('click', e => {
  const { edit, del } = e.target.dataset;
  if (edit) {
    const m = findItem(edit);
    editingId = edit;
    $('itemName').value = m.name;
    $('itemPrice').value = (m.price / 100).toFixed(2);
    $('formTitle').textContent = 'Edit menu item';
    $('itemSave').textContent = 'Save changes';
    $('itemCancel').hidden = false;
    render();
    $('itemName').focus();
  } else if (del) {
    const m = findItem(del);
    if (!confirm(`Delete "${m.name}" from the menu? It will also be removed from open orders.`)) return;
    data.menu = data.menu.filter(x => x !== m);
    data.open.forEach(o => delete o.lines[del]);
    if (editingId === del) resetForm();
    save();
    render();
  }
});

// ---------- history ----------
$('historyBtn').addEventListener('click', () => {
  const today = new Date().toDateString();
  const todays = data.orders.filter(o => new Date(o.at).toDateString() === today);
  $('todayCount').textContent = todays.length;
  $('todayTotal').textContent = money(todays.reduce((s, o) => s + o.total, 0));
  $('historyList').innerHTML = data.orders.length
    ? data.orders.slice().reverse().map(o => `
      <details>
        <summary><b>Customer #${o.customer}</b><span>${esc(new Date(o.at).toLocaleString())}</span><b>${money(o.total)}</b></summary>
        <ul>${o.items.map(i => `<li>${esc(i.name)}: ${i.qty} × ${money(i.price)}</li>`).join('')}</ul>
      </details>`).join('')
    : '<div class="empty"><b>No orders yet</b>Submitted orders show up here.</div>';
  $('historyDlg').showModal();
});

// ---------- backup ----------
$('backupBtn').addEventListener('click', () => {
  $('sheetUrl').value = sheet ? sheet.url : DEFAULT_SHEET_URL;
  $('sheetKey').value = sheet ? sheet.key : '';
  renderSync();
  $('backupDlg').showModal();
});
document.querySelectorAll('[data-close-dialog]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

$('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mums-kitchen-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$('importBtn').addEventListener('click', () => $('importFile').click());

$('importFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let d;
  try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (!isValid(d)) return toast('That file is not a Mum\'s Kitchen backup.', true);
  if (!confirm('Replace all data on this device with this backup?')) return;
  data = d;
  active = data.open.length ? data.open[0].customer : 'menu';
  resetForm();
  save();
  render();
  $('backupDlg').close();
  toast('Backup imported');
});

$('resetNumBtn').addEventListener('click', () => {
  if (data.open.some(o => linesOf(o).length)) return toast('Submit or close open orders first.', true);
  if (!confirm('Start a new day? Customer numbers restart at #1. History is kept.')) return;
  data.open = [];
  data.nextCustomer = 1;
  $('backupDlg').close();
  newOrder();
  toast('New day started');
});

// ---------- Google Sheet sync ----------
// Sends each submitted order to a Google Apps Script web app (see google-apps-script.js).
// data.orders is the queue: an order without `synced` is still waiting. The script skips
// order IDs it already has, so sending the same order twice is safe.
// URL and password live under their own key so Export data never includes them.
const SHEET_KEY = 'mk-sheet';
// Pre-filled in the Backup dialog; sync still starts only after the password is entered and saved.
const DEFAULT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbxFW2rAChctYkuEAdmSiOvvjPP_uuyJG5UDPksjyIjxH-TH1AIts2pGLmECdSyPeWAHzQ/exec';
let sheet = null; // { url, key } or null when sync is off
try { sheet = JSON.parse(localStorage.getItem(SHEET_KEY)); } catch { /* sync stays off */ }
let syncing = false;
let syncError = '';

function sheetRow(o, key) {
  const at = new Date(o.at);
  return {
    key,
    id: `${o.at}-c${o.customer}`,
    date: at.toLocaleDateString('en-CA'), // YYYY-MM-DD in this device's time zone
    time: at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    customer: o.customer,
    items: o.items.map(i => `${i.name} ×${i.qty}`).join(', '),
    count: itemCount(o.items),
    total: o.total / 100,
  };
}
{
  const r = sheetRow({ at: '2026-12-11T14:05:00Z', customer: 12, total: 3500, items: [{ name: 'Tehari', price: 1500, qty: 2 }, { name: 'Fuchka', price: 500, qty: 1 }] }, 'k');
  console.assert(r.id === '2026-12-11T14:05:00Z-c12' && r.items === 'Tehari ×2, Fuchka ×1' && r.count === 3 && r.total === 35 && /^\d{4}-\d{2}-\d{2}$/.test(r.date), 'sheetRow broken');
}

function renderSync() {
  const waiting = data.orders.filter(o => !o.synced).length;
  $('sheetStatus').classList.toggle('error', !!syncError);
  $('sheetStatus').textContent = !sheet ? 'Off. Orders are kept on this device only.'
    : syncError || (syncing ? 'Sending…'
    : waiting ? `${waiting} order${waiting === 1 ? '' : 's'} waiting to be sent.` : 'All orders are in the sheet.');
}

async function syncOrders(manual = false) {
  if (!sheet || syncing) return renderSync();
  syncing = true;
  syncError = '';
  renderSync();
  let serverError = false;
  try {
    let o;
    // Loop until nothing is left, so orders submitted mid-sync are sent too.
    while ((o = data.orders.find(x => !x.synced))) {
      let reply;
      try {
        const res = await fetch(sheet.url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' }, // plain text: no CORS preflight
          body: JSON.stringify(sheetRow(o, sheet.key)),
        });
        reply = await res.text();
      } catch {
        throw new Error('No connection. Orders will be sent when back online.');
      }
      if (reply !== 'ok') {
        serverError = true;
        throw new Error(reply.startsWith('error:') ? `Sheet: ${reply.slice(6).trim()}` : 'Sheet did not answer. Check the web app URL.');
      }
      o.synced = true;
      save();
    }
  } catch (err) {
    syncError = err.message;
  } finally {
    syncing = false;
    renderSync();
  }
  if (syncError && (manual || serverError)) toast(syncError, true);
  else if (manual && !syncError) toast('Sheet is up to date');
}

$('sheetForm').addEventListener('submit', e => {
  e.preventDefault();
  const url = $('sheetUrl').value.trim();
  const key = $('sheetKey').value;
  if (!url && !key) {
    sheet = null;
    localStorage.removeItem(SHEET_KEY);
    syncError = '';
    renderSync();
    return toast('Sheet sync turned off');
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url)) return toast('Paste the web app URL ending in /exec.', true);
  if (!key) return toast('Enter the password from the script.', true);
  sheet = { url, key };
  try {
    localStorage.setItem(SHEET_KEY, JSON.stringify(sheet));
  } catch {
    return toast('Could not save. Browser storage is full or blocked.', true);
  }
  toast('Sheet settings saved');
  syncOrders(true);
});

$('syncNow').addEventListener('click', () => sheet ? syncOrders(true) : toast('Save the URL and password first.', true));
window.addEventListener('online', () => syncOrders());

// ---------- start ----------
if (!data.open.length) data.open.push({ customer: data.nextCustomer++, lines: {} });
active = data.menu.length ? data.open[0].customer : 'menu';
save();
render();
syncOrders();
