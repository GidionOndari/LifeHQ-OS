import { repo, createId } from './db.js';
import { validateEntry, calculateStreak, parseQuickAdd, iso } from './core.js';

const modules = ['HQ', 'Money', 'Habits', 'Goals', 'Wellness', 'Settings'];
let state = { view: 'HQ', data: {} };
const stores = ['preferences','moodLogs','microWins','incomeEntries','expenseEntries','habits','habitLogs','goals','addictionCheckIns','streakSnapshots'];

const nav = document.getElementById('nav');
const main = document.getElementById('main');
const toast = document.getElementById('toast');

function showToast(msg) { toast.textContent = msg; toast.style.display='block'; setTimeout(()=>toast.style.display='none',1800); }

async function loadAll() {
  for (const s of stores) state.data[s] = await repo.list(s);
  if (!state.data.preferences.length) {
    await repo.upsert('preferences', { id:'prefs', themeMode:'light', primaryPalette:'sage', streakCutoffHour:3 });
    state.data.preferences = await repo.list('preferences');
  }
  applyTheme();
}

function applyTheme() {
  const prefs = state.data.preferences[0];
  document.documentElement.dataset.theme = prefs.themeMode;
  document.documentElement.dataset.palette = prefs.primaryPalette;
}

function renderNav() {
  nav.innerHTML = modules.map(m => `<button class="nav-btn" data-v="${m}">${m}</button>`).join('');
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { state.view = b.dataset.v; render(); });
}

function rowForm(store, fields) {
  return `<form data-store="${store}" class="card">${fields.map(f=>`<label>${f}<input name="${f}" required></label>`).join('')}<button>Add</button></form>`;
}

function table(store, cols) {
  const rows = state.data[store] || [];
  return `<div class="card"><h3>${store}</h3><table class="table"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}<th>Actions</th></tr></thead><tbody>
    ${rows.map(r => `<tr>${cols.map(c=>`<td contenteditable="true" data-k="${c}" data-id="${r.id}" data-store="${store}">${r[c] ?? ''}</td>`).join('')}<td><button data-del="${r.id}" data-store="${store}">Delete</button></td></tr>`).join('')}
  </tbody></table></div>`;
}

function renderHQ() {
  const income = state.data.incomeEntries.reduce((a,b)=>a+(Number(b.amount)||0),0);
  const expenses = state.data.expenseEntries.reduce((a,b)=>a+(Number(b.amount)||0),0);
  const habitDates = state.data.habitLogs.filter(h=>h.value>0).map(h=>h.date);
  const streak = calculateStreak(habitDates, state.data.preferences[0].streakCutoffHour);
  return `<section class="card"><h2>HQ Dashboard</h2><p>Financial Pulse: <strong>$${(income-expenses).toFixed(2)}</strong></p>
  <p>Current Habit Streak: <strong>${streak.current}</strong> (Best ${streak.best})</p>
  <p>Micro-Wins this week: <strong>${state.data.microWins.filter(w=>daysAgo(w.date)<=7).length}</strong></p>
  <button id="addWin">Add Micro-Win</button>
  <button id="checkin">Wellness Check-in</button></section>`;
}

const daysAgo = (d) => (Date.now()-new Date(d).getTime())/86400000;

function render() {
  if (state.view === 'HQ') main.innerHTML = renderHQ();
  if (state.view === 'Money') main.innerHTML = rowForm('incomeEntries',['date','amount','source']) + rowForm('expenseEntries',['date','amount','description']) + table('incomeEntries',['date','amount','source','status']) + table('expenseEntries',['date','amount','description']);
  if (state.view === 'Habits') main.innerHTML = rowForm('habits',['name','domain']) + rowForm('habitLogs',['habitId','date','value']) + table('habits',['name','domain']) + table('habitLogs',['habitId','date','value']);
  if (state.view === 'Goals') main.innerHTML = rowForm('goals',['title','startDate','targetDate','progressValue']) + table('goals',['title','startDate','targetDate','progressValue']);
  if (state.view === 'Wellness') main.innerHTML = rowForm('addictionCheckIns',['date','status','notes']) + table('addictionCheckIns',['date','status','notes']);
  if (state.view === 'Settings') main.innerHTML = `<section class="card"><h2>Settings</h2>
    <label>Theme<select id="themeSel"><option>light</option><option>dark</option><option>sepia</option><option>high-contrast</option></select></label>
    <label>Palette<select id="palSel"><option>sage</option><option>terracotta</option></select></label>
    <label>Streak cutoff hour<input id="cutoff" type="number" min="0" max="23" value="${state.data.preferences[0].streakCutoffHour}"></label>
    <button id="savePrefs">Save Preferences</button></section>`;

  bind();
}

function bind() {
  main.querySelectorAll('form[data-store]').forEach(form => form.onsubmit = async (e) => {
    e.preventDefault();
    const store = form.dataset.store;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.amount) data.amount = Number(data.amount);
    if (data.value) data.value = Number(data.value);
    const record = validateEntry(store, { id:createId(), ...data });
    await repo.upsert(store, record);
    state.data[store].push(record);
    render();
    showToast('Saved');
  });

  main.querySelectorAll('[data-del]').forEach(btn => btn.onclick = async () => {
    const store = btn.dataset.store; const id = btn.dataset.del;
    await repo.remove(store, id);
    state.data[store] = state.data[store].filter(r=>r.id!==id);
    render();
  });

  main.querySelectorAll('td[contenteditable=true]').forEach(cell => cell.onblur = async () => {
    const store = cell.dataset.store, id = cell.dataset.id, key = cell.dataset.k;
    const row = state.data[store].find(r=>r.id===id);
    row[key] = ['amount','value','progressValue'].includes(key) ? Number(cell.textContent) : cell.textContent;
    const valid = validateEntry(store, row);
    await repo.upsert(store, valid);
    showToast('Updated');
  });

  document.getElementById('addWin')?.addEventListener('click', async () => {
    const win = validateEntry('microWins', { id:createId(), date:iso(new Date()), title:'Quick win', category:'custom', impact:3, tags:[] });
    await repo.upsert('microWins', win); state.data.microWins.push(win); render();
  });
  document.getElementById('checkin')?.addEventListener('click', () => { state.view = 'Wellness'; render(); });
  document.getElementById('savePrefs')?.addEventListener('click', async () => {
    const prefs = state.data.preferences[0];
    prefs.themeMode = document.getElementById('themeSel').value;
    prefs.primaryPalette = document.getElementById('palSel').value;
    prefs.streakCutoffHour = Number(document.getElementById('cutoff').value);
    await repo.upsert('preferences', prefs); applyTheme(); showToast('Preferences saved');
  });
}

document.getElementById('themeToggle').onclick = async () => {
  const prefs = state.data.preferences[0];
  prefs.themeMode = prefs.themeMode === 'light' ? 'dark' : 'light'; await repo.upsert('preferences', prefs); applyTheme();
};
document.getElementById('paletteToggle').onclick = async () => {
  const prefs = state.data.preferences[0];
  prefs.primaryPalette = prefs.primaryPalette === 'sage' ? 'terracotta' : 'sage'; await repo.upsert('preferences', prefs); applyTheme();
};

document.getElementById('quickAddForm').onsubmit = async (e) => {
  e.preventDefault();
  const input = document.getElementById('quickAddInput');
  const parsed = parseQuickAdd(input.value);
  document.getElementById('quickAddPreview').textContent = `${parsed.intent}: ${JSON.stringify(parsed.data)}`;
  const rec = validateEntry(parsed.intent, { id:createId(), ...parsed.data });
  await repo.upsert(parsed.intent, rec); state.data[parsed.intent].push(rec); input.value='';
  showToast('Quick added'); render();
};

document.getElementById('exportJson').onclick = () => download('lifehq-backup.json', JSON.stringify(state.data, null, 2));
document.getElementById('exportCsv').onclick = () => {
  const csv = Object.entries(state.data).map(([name, rows]) => {
    if (!rows.length) return `${name}\n`;
    const headers = Object.keys(rows[0]);
    const body = rows.map(r => headers.map(h => JSON.stringify(r[h] ?? '')).join(',')).join('\n');
    return `${name}\n${headers.join(',')}\n${body}`;
  }).join('\n\n');
  download('lifehq-export.csv', csv);
};
document.getElementById('importJson').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const parsed = JSON.parse(await file.text());
  for (const [store, rows] of Object.entries(parsed)) {
    if (!stores.includes(store)) continue;
    for (const r of rows) await repo.upsert(store, r);
  }
  await loadAll(); render(); showToast('Import complete');
};

function download(name, content) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], {type:'text/plain'}));
  a.download = name; a.click();
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');

await loadAll();
renderNav();
render();
