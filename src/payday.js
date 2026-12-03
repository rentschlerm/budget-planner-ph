// Payday checklist math (ported from Sahod). Pure functions, no React Native imports.
// Ticking an item logs a real expense in that category, so the budget and the checklist
// always agree: one plan, one history.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
export const shortDate = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;

// Days of the month you get paid, sorted. Monthly pay = one payday.
export function paydaysOf(data) {
  const days = Array.isArray(data.paydays) && data.paydays.length === 2 ? data.paydays : [15, 30];
  const sorted = [...days].map((n) => Math.min(Math.max(Math.round(n) || 1, 1), 31)).sort((a, b) => a - b);
  return data.payFrequency === 'monthly' ? [sorted[1]] : sorted;
}

function payDate(y, m, day) {
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(day, last));
}

export function makeCutoff(year, month, index, days) {
  const norm = new Date(year, month, 1);
  const y = norm.getFullYear();
  const m = norm.getMonth();
  return { key: `${y}-${String(m + 1).padStart(2, '0')}-${index}`, y, m, index, date: payDate(y, m, days[index - 1]) };
}

function around(now, days, back, ahead) {
  const list = [];
  for (let off = -back; off <= ahead; off++) {
    days.forEach((_, i) => list.push(makeCutoff(now.getFullYear(), now.getMonth() + off, i + 1, days)));
  }
  return list.sort((a, b) => a.date - b.date || (a.key < b.key ? -1 : 1));
}

// The paycheck you should be splitting now: the latest payday on or before today.
export function currentCutoff(now, data) {
  const days = paydaysOf(data);
  const today = startOfDay(now).getTime();
  const past = around(now, days, 2, 0).filter((c) => c.date.getTime() <= today);
  return past[past.length - 1];
}

export function upcomingCutoffs(now, data, count) {
  const days = paydaysOf(data);
  const today = startOfDay(now).getTime();
  return around(now, days, 0, count + 1)
    .filter((c) => c.date.getTime() > today)
    .slice(0, count);
}

export const nextCutoff = (now, data) => upcomingCutoffs(now, data, 1)[0];

export function previousCutoff(c, data) {
  const days = paydaysOf(data);
  if (c.index > 1) return makeCutoff(c.y, c.m, c.index - 1, days);
  return makeCutoff(c.y, c.m - 1, days.length, days);
}

// Cutoff from its key, e.g. "2026-12-2".
export function cutoffFromKey(key, data) {
  const [y, m, i] = key.split('-').map(Number);
  return makeCutoff(y, m - 1, i, paydaysOf(data));
}

// How much of a category's monthly plan goes out on this payday.
// Two paydays: half each (the second half takes the odd peso). One payday: all of it.
export function shareFor(planned, cutoff, count) {
  if (count <= 1) return planned;
  const first = Math.round(planned / 2);
  return cutoff.index === 1 ? first : planned - first;
}

export function checklist(data, cutoff) {
  const count = paydaysOf(data).length;
  const checks = (data.payChecks || {})[cutoff.key] || {};
  return data.categories
    .filter((c) => c.payday && c.planned > 0)
    .map((c) => {
      const exp = checks[c.id] ? data.expenses.find((e) => e.id === checks[c.id]) : null;
      return { category: c, amount: exp ? exp.amount : shareFor(c.planned, cutoff, count), expense: exp || null, done: !!exp };
    });
}

export function pendingCount(data, cutoff) {
  return checklist(data, cutoff).filter((i) => !i.done).length;
}

function isComplete(data, cutoff) {
  const list = checklist(data, cutoff);
  return list.length > 0 && list.every((i) => i.done);
}

// Consecutive paydays with every item ticked. The open payday never breaks the streak.
export function streak(data, now) {
  if (!data.streakStart) return 0;
  let c = currentCutoff(now, data);
  let count = 0;
  for (let i = 0; i < 240 && c.key >= data.streakStart; i++) {
    if (isComplete(data, c)) count++;
    else if (i > 0) break;
    c = previousCutoff(c, data);
  }
  return count;
}
