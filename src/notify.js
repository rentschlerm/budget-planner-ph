// Payday reminders (ported from Sahod): 9 AM on payday, plus one nudge the next day
// only if the checklist is still unfinished. Rebuilt whenever the data changes.
import { Platform } from 'react-native';
import { checklist, currentCutoff, upcomingCutoffs, pendingCount } from './payday';
import { peso } from './utils';

let N = null;
try {
  N = require('expo-notifications');
} catch (e) {
  N = null;
}

const CHANNEL = 'payday';
const HOUR = 9;
const LOOKAHEAD = 6;

if (N) {
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function channel() {
  if (N && Platform.OS === 'android') {
    await N.setNotificationChannelAsync(CHANNEL, { name: 'Payday reminders', importance: N.AndroidImportance.HIGH });
  }
}

// Returns true if notifications are allowed (asks once if needed).
export async function askPermission() {
  if (!N) return false;
  try {
    await channel();
    let p = await N.getPermissionsAsync();
    if (p.status !== 'granted' && p.canAskAgain) p = await N.requestPermissionsAsync();
    return p.status === 'granted';
  } catch (e) {
    return false;
  }
}

async function allowed() {
  try {
    return (await N.getPermissionsAsync()).status === 'granted';
  } catch (e) {
    return false;
  }
}

const at = (date, hour) => {
  const d = new Date(date);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function schedule(date, title, body) {
  await N.scheduleNotificationAsync({
    content: { title, body, sound: 'default' },
    trigger: { type: N.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
  });
}

async function sync(data) {
  if (!N) return;
  await N.cancelAllScheduledNotificationsAsync();
  if (!data || !data.setupDone || !data.reminders) return;
  if (!(await allowed())) return;
  await channel();

  const now = new Date();
  const cutoffs = [currentCutoff(now, data), ...upcomingCutoffs(now, data, LOOKAHEAD)];
  for (const c of cutoffs) {
    const items = checklist(data, c);
    if (!items.length) continue;
    const total = items.reduce((s, i) => s + i.amount, 0);
    const payTime = at(c.date, HOUR);
    if (payTime > now) await schedule(payTime, 'Payday 💸', `Set aside ${peso(total)} first. Tap to tick it off.`);
    const pending = pendingCount(data, c);
    const nudge = new Date(payTime.getTime() + 86400000);
    if (pending > 0 && nudge > now) await schedule(nudge, `${pending} left on your payday list`, 'Finish it to keep your streak 🔥');
  }
}

let timer = null;
let chain = Promise.resolve();

// Debounced; safe to call on every change.
export function syncReminders(data) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    chain = chain.then(() => sync(data)).catch(() => {});
  }, 800);
}
