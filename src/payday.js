// Payday checklist math (ported from Sahod). Pure functions, no React Native imports.
// Ticking an item logs a real expense in that category, so the budget and the checklist
// always agree: one plan, one history.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
export const shortDate = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;

// Days of the month you get paid, sorted. Monthly pay = one payday.
export function paydaysOf(data) {
  const days = Array.isArray(data.paydays) && data.paydays.length === 2 ? data.paydays : [7, 22];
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

// One paycheck: monthly pay ÷ number of paydays, in whole pesos (₱21,250 → ₱10,625).
export function paycheck(data) {
  return Math.round((Number(data.income) || 0) / paydaysOf(data).length);
}

// Splits a paycheck by percent with the largest-remainder method, so the parts always add up
// to the exact paycheck: ₱10,625 at 55/15/15/10/5 → 5,844 / 1,594 / 1,594 / 1,062 / 531.
export function allocate(total, buckets) {
  const raw = buckets.map((b) => {
    const exact = (total * (Number(b.percent) || 0)) / 100;
    const floor = Math.floor(exact + 1e-9);
    return { id: b.id, floor, frac: exact - floor };
  });
  const pctSum = buckets.reduce((s, b) => s + (Number(b.percent) || 0), 0);
  let leftover = pctSum === 100 ? Math.round(total - raw.reduce((s, r) => s + r.floor, 0)) : 0;
  [...raw].sort((a, b) => b.frac - a.frac).forEach((r) => {
    if (leftover > 0 && r.frac > 1e-9) {
      r.floor += 1;
      leftover -= 1;
    }
  });
  const out = {};
  raw.forEach((r) => (out[r.id] = r.floor));
  return out;
}

export function checklist(data, cutoff) {
  const buckets = data.buckets || [];
  const split = allocate(paycheck(data), buckets);
  const checks = (data.payChecks || {})[cutoff.key] || {};
  return buckets
    .filter((b) => split[b.id] > 0)
    .map((b) => {
      const entry = checks[b.id] ? data.expenses.find((e) => e.id === checks[b.id]) : null;
      return { bucket: b, amount: entry ? entry.amount : split[b.id], entry: entry || null, done: !!entry };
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
