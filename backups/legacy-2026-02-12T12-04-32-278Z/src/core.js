export function validateEntry(type, payload) {
  const now = Date.now();
  if (!payload.id) throw new Error('Missing id');
  if (type === 'incomeEntries' || type === 'expenseEntries') {
    if (!(payload.amount > 0)) throw new Error('Amount must be positive');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date)) throw new Error('Date format must be YYYY-MM-DD');
  }
  if (type === 'habitLogs' && payload.value < 0) throw new Error('Habit value cannot be negative');
  return { ...payload, updatedAt: now, createdAt: payload.createdAt ?? now };
}

export function calculateStreak(logDates, cutoffHour = 3) {
  const set = new Set(logDates);
  const today = shiftedDate(new Date(), cutoffHour);
  let current = 0;
  let best = 0;
  let cursor = new Date(today);

  while (set.has(iso(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const ordered = [...set].sort();
  let chain = 0;
  let prev = null;
  ordered.forEach((d) => {
    const dt = new Date(d + 'T00:00:00');
    if (!prev) chain = 1;
    else {
      const diff = (dt - prev) / 86400000;
      chain = diff === 1 ? chain + 1 : 1;
    }
    if (chain > best) best = chain;
    prev = dt;
  });

  return { current, best, lastCompletedDate: ordered[ordered.length - 1] ?? null };
}

function shiftedDate(date, cutoff) {
  const d = new Date(date);
  if (d.getHours() < cutoff) d.setDate(d.getDate() - 1);
  d.setHours(0,0,0,0);
  return d;
}

export const iso = (date) => date.toISOString().slice(0,10);

export function parseQuickAdd(input) {
  const t = input.toLowerCase();
  const amountMatch = input.match(/\$?(\d+(?:\.\d{1,2})?)/);
  const amount = amountMatch ? Number(amountMatch[1]) : null;
  const date = /yesterday/.test(t) ? relative(-1) : /tomorrow/.test(t) ? relative(1) : iso(new Date());
  if (/income|earned|salary|freelance|paid/.test(t)) return { intent:'incomeEntries', data:{ amount, date, source:'Quick Add', status:'received' } };
  if (/spent|bought|purchase/.test(t)) return { intent:'expenseEntries', data:{ amount, date, description:input } };
  if (/mood|feel|energy/.test(t)) {
    const score = Number((input.match(/\b([1-9]|10)\b/)||[])[1] || 5);
    return { intent:'moodLogs', data:{ date, moodScore:score, note:input } };
  }
  if (/win|accomplish|completed|did/.test(t)) return { intent:'microWins', data:{ date, title:input, category:'custom', impact:3, tags:[] } };
  if (/resisted|slipped|check-?in/.test(t)) return { intent:'addictionCheckIns', data:{ date, status:/slipped/.test(t)?'slipped':'resisted', notes:input } };
  return { intent:'microWins', data:{ date, title:input, category:'custom', impact:2, tags:[] } };
}

function relative(days) { const d = new Date(); d.setDate(d.getDate()+days); return iso(d); }
