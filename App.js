import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Linking } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';

import { loadData, saveData } from './src/storage';
import { DEFAULT_DATA, defaultBuckets } from './src/defaults';
import { currentMonth, todayISO, peso, uid, inMonth } from './src/utils';
import { colors } from './src/theme';
import { ExpenseModal, Toast, ReceiptViewer } from './src/components';
import { KeyboardSafeView } from './src/keyboard';
import { autoCheckForUpdate } from './src/updater';
import * as Haptics from 'expo-haptics';
import { currentCutoff, pendingCount } from './src/payday';
import { askPermission, syncReminders } from './src/notify';
import PaydayScreen from './src/screens/PaydayScreen';
import { pickReceiptImage, readReceipt, keepReceiptImage, deleteReceiptImage } from './src/receipt';
import HomeScreen from './src/screens/HomeScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import BudgetScreen from './src/screens/BudgetScreen';
import MoveInScreen from './src/screens/MoveInScreen';
import SetupScreen from './src/screens/SetupScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

const TABS = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'payday', label: 'Payday', icon: 'checkmark-circle' },
  { key: 'add', label: '', icon: 'add' }, // centre add button
  { key: 'expenses', label: 'History', icon: 'time' },
  { key: 'budget', label: 'Plan', icon: 'pie-chart' },
];

const fresh = () => JSON.parse(JSON.stringify(DEFAULT_DATA));

// Bring older saved data up to date without losing anything.
function migrate(stored) {
  const d = { ...fresh(), ...stored };
  if (stored.setupDone === undefined) d.setupDone = (stored.expenses || []).length > 0;
  if (!Array.isArray(d.paydays) || d.paydays.length !== 2) d.paydays = [7, 22];
  if (!d.payChecks) d.payChecks = {};
  if (d.reminders === undefined) d.reminders = true;
  // Switch to Sahod's 5-bucket split (replaces the short-lived category-based list).
  if (d.bucketsVersion !== 2) {
    d.buckets = defaultBuckets().map((b) => ({ ...b, categoryId: d.categories.some((c) => c.id === b.categoryId) ? b.categoryId : null }));
    d.payChecks = {};
    d.streakStart = null;
    d.bucketsVersion = 2;
    if (d.paydays[0] === 15 && d.paydays[1] === 30) d.paydays = [7, 22];
  }
  return d;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('home');
  const [month, setMonth] = useState(currentMonth());
  const [expenseDraft, setExpenseDraft] = useState(null); // null = closed
  const [resetKey, setResetKey] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewer, setViewer] = useState(null); // expense whose receipt photo is open
  const [moveInOpen, setMoveInOpen] = useState(false);
  const toastTimer = useRef(null);
  const dataRef = useRef(null);
  dataRef.current = data;

  useEffect(() => {
    loadData().then((stored) => {
      const d = stored ? migrate(stored) : fresh();
      setData(d);
      SplashScreen.hideAsync().catch(() => {});
      if (d.setupDone && d.reminders) askPermission().then(() => syncReminders(d));
      autoCheckForUpdate();
    });
  }, []);

  useEffect(() => {
    if (data) syncReminders(data);
  }, [data]);

  const update = useCallback((fn) => {
    setData((prev) => {
      const next = fn(prev);
      saveData(next);
      return next;
    });
  }, []);

  const showToast = (t) => {
    clearTimeout(toastTimer.current);
    setToast(t);
    toastTimer.current = setTimeout(() => setToast(null), t.actionLabel ? 6000 : 3000);
  };

  // Friendly confirmation after every save: how much is left in that category.
  const confirmSaved = (exp, d, extra = {}) => {
    const cat = d.categories.find((c) => c.id === exp.categoryId);
    const monthOfExp = { y: Number(exp.date.slice(0, 4)), m: Number(exp.date.slice(5, 7)) - 1 };
    const spentInCat = d.expenses
      .filter((e) => e.categoryId === exp.categoryId && inMonth(e.date, monthOfExp))
      .reduce((s, e) => s + e.amount, 0);
    const left = cat ? cat.planned - spentInCat : 0;
    const tail = cat ? (left >= 0 ? ` · ${peso(left)} left` : ` · ${peso(-left)} over`) : '';
    showToast({ message: `${peso(exp.amount)} → ${cat ? cat.name : 'expense'}${tail}`, ...extra });
  };

  // Saves an expense synchronously so the confirmation can read the updated totals.
  const commitExpense = (exp, toastExtra) => {
    const d = dataRef.current;
    const prev = d.expenses.find((e) => e.id === exp.id);
    const exists = !!prev;
    if (prev && prev.receiptUri && prev.receiptUri !== exp.receiptUri) deleteReceiptImage(prev.receiptUri);
    const next = { ...d, expenses: exists ? d.expenses.map((e) => (e.id === exp.id ? exp : e)) : [exp, ...d.expenses] };
    dataRef.current = next;
    setData(next);
    saveData(next);
    confirmSaved(exp, next, toastExtra);
  };

  const saveExpense = (exp) => commitExpense(exp);

  const deleteExpense = (id) => {
    const gone = dataRef.current.expenses.find((e) => e.id === id);
    if (gone && gone.receiptUri) deleteReceiptImage(gone.receiptUri);
    update((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id), payChecks: unlink(d.payChecks, id) }));
  };

  // Payday split: ticking a bucket logs the transfer in History. Buckets linked to a
  // budget category (e.g. Savings) also count toward that category. Unticking removes it.
  const togglePayday = (cutoff, item) => {
    const d = dataRef.current;
    const b = item.bucket;
    const forCutoff = { ...((d.payChecks || {})[cutoff.key] || {}) };
    if (item.done) {
      Alert.alert('Undo this transfer?', `Removes ${peso(item.amount)} from ${b.name}.`, [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Undo',
          style: 'destructive',
          onPress: () => {
            const id = forCutoff[b.id];
            delete forCutoff[b.id];
            update((x) => ({ ...x, expenses: x.expenses.filter((e) => e.id !== id), payChecks: { ...x.payChecks, [cutoff.key]: forCutoff } }));
          },
        },
      ]);
      return;
    }
    const linked = b.categoryId && d.categories.some((c) => c.id === b.categoryId) ? b.categoryId : null;
    const entry = {
      id: uid(),
      categoryId: linked,
      bucketId: b.id,
      transfer: !linked, // not spending; shown in History only
      amount: item.amount,
      note: b.account ? `${b.name} → ${b.account}` : b.name,
      date: todayISO(),
      at: new Date().toISOString(),
      source: 'payday',
      cutoffKey: cutoff.key,
    };
    forCutoff[b.id] = entry.id;
    const next = {
      ...d,
      expenses: [entry, ...d.expenses],
      payChecks: { ...d.payChecks, [cutoff.key]: forCutoff },
      streakStart: d.streakStart || cutoff.key,
    };
    dataRef.current = next;
    setData(next);
    saveData(next);
    const left = pendingCount(next, cutoff);
    (left === 0
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    ).catch(() => {});
    showToast({ message: left === 0 ? 'You paid yourself first 🎉' : `${peso(entry.amount)} → ${b.account || b.name}`, icon: 'checkmark-circle' });
  };

  // Payday transfers in History: tapping one offers to undo it instead of the expense form.
  const editEntry = (e) => {
    if (!e.transfer) return setExpenseDraft(e);
    Alert.alert(e.note || 'Transfer', `${peso(e.amount)} · logged from your payday list`, [
      { text: 'Close', style: 'cancel' },
      { text: 'Undo transfer', style: 'destructive', onPress: () => deleteExpense(e.id) },
    ]);
  };

  const toggleReminders = async (on) => {
    if (on && !(await askPermission())) {
      Alert.alert('Notifications are off', 'Allow notifications for this app in your phone settings.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    update((d) => ({ ...d, reminders: on }));
  };

  const addCategory = (cat) => update((d) => ({ ...d, categories: [...d.categories, cat] }));

  const pickPhoto = async (source) => {
    try {
      const uri = await pickReceiptImage(source);
      return uri ? await keepReceiptImage(uri) : null;
    } catch (e) {
      if (e && e.code === 'permission') {
        Alert.alert('Camera access needed', 'Allow camera access to take receipt photos.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]);
      }
      return null;
    }
  };

  // Snap a receipt → read it on-device → save automatically when we're confident, otherwise ask.
  const scanReceipt = async (source) => {
    setExpenseDraft(null);
    try {
      const picked = await pickReceiptImage(source);
      if (!picked) return;
      setScanning(true);
      const uri = await keepReceiptImage(picked);
      let r;
      try {
        r = await readReceipt(uri, dataRef.current.categories);
      } catch (err) {
        // OCR failed: still keep the photo and let the user type the amount.
        r = { amount: null, amountConfident: false, categoryId: null, date: null, merchant: '' };
      }
      setScanning(false);
      const draft = {
        receiptUri: uri,
        amount: r.amount || '',
        categoryId: r.categoryId,
        date: r.date || todayISO(),
        note: r.merchant,
      };
      if (r.amount && r.amountConfident && r.categoryId) {
        const exp = { ...draft, id: uid(), source: 'receipt' };
        commitExpense(exp, { icon: 'receipt', actionLabel: 'Edit', expense: exp });
      } else {
        setExpenseDraft({ ...draft, scan: { amount: r.amount } });
      }
    } catch (e) {
      setScanning(false);
      if (e && e.code === 'permission') {
        Alert.alert('Camera access needed', 'Allow camera access to scan receipts.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]);
      } else {
        Alert.alert("Couldn't read that receipt", 'Try again with better lighting, or add it manually.', [
          { text: 'OK', style: 'cancel' },
          { text: 'Add manually', onPress: () => setExpenseDraft({}) },
        ]);
      }
    }
  };

  const resetAll = () => {
    const d = fresh();
    setData(d);
    saveData(d);
    setResetKey((k) => k + 1);
    setTab('home');
    setMoveInOpen(false);
  };

  if (!data) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  if (!data.setupDone) {
    return (
      <>
        <StatusBar style="dark" />
        <SetupScreen
          data={data}
          onFinish={(d) => {
            setData(d);
            saveData(d);
            setTab('home');
            if (d.reminders) askPermission();
          }}
        />
      </>
    );
  }

  const shared = { data, update, month, setMonth };
  const tabBarHeight = 64 + Math.max(insets.bottom, 10);
  const paydayDue = pendingCount(data, currentCutoff(new Date(), data)) > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="dark" />
      <KeyboardSafeView key={resetKey}>
        {moveInOpen ? (
          <MoveInScreen {...shared} onBack={() => setMoveInOpen(false)} />
        ) : (
          <>
            {tab === 'home' && <HomeScreen {...shared} goTo={setTab} onAddExpense={(draft) => setExpenseDraft(draft || {})} />}
            {tab === 'payday' && <PaydayScreen {...shared} onToggle={togglePayday} />}
            {tab === 'expenses' && <ExpensesScreen {...shared} onEditExpense={editEntry} onViewReceipt={setViewer} />}
            {tab === 'budget' && (
              <BudgetScreen {...shared} onReset={resetAll} onOpenMoveIn={() => setMoveInOpen(true)} onToggleReminders={toggleReminders} />
            )}
          </>
        )}
      </KeyboardSafeView>

      <Toast
        toast={toast}
        bottom={tabBarHeight + 12}
        onAction={() => {
          const exp = toast && toast.expense;
          setToast(null);
          if (exp) setExpenseDraft(dataRef.current.expenses.find((e) => e.id === exp.id) || exp);
        }}
      />

      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {TABS.map((t) => {
          if (t.key === 'add') {
            return (
              <View key="add" style={styles.tab}>
                <TouchableOpacity style={styles.addBtn} onPress={() => setExpenseDraft({})} activeOpacity={0.85} accessibilityLabel="Add expense">
                  <Ionicons name="add" size={30} color="#fff" />
                </TouchableOpacity>
              </View>
            );
          }
          const active = t.key === tab;
          return (
            <TouchableOpacity
              key={t.key}
              style={styles.tab}
              onPress={() => {
                setMoveInOpen(false);
                setTab(t.key);
              }}
              activeOpacity={0.7}
            >
              <View>
                <Ionicons name={active ? t.icon : `${t.icon}-outline`} size={24} color={active ? colors.text : colors.muted} />
                {t.key === 'payday' && paydayDue ? <View style={styles.dot} /> : null}
              </View>
              <Text style={[styles.tabLabel, active && { color: colors.text, fontWeight: '700' }]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ExpenseModal
        visible={expenseDraft !== null}
        initial={expenseDraft}
        categories={data.categories}
        onClose={() => setExpenseDraft(null)}
        onSave={saveExpense}
        onDelete={deleteExpense}
        onScan={scanReceipt}
        onAddCategory={addCategory}
        onPickPhoto={pickPhoto}
        onDiscardPhoto={deleteReceiptImage}
      />

      <ReceiptViewer expense={viewer} categories={data.categories} onClose={() => setViewer(null)} />

      {scanning ? (
        <View style={styles.scanOverlay}>
          <View style={styles.scanBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ marginTop: 14, fontSize: 16, fontWeight: '700', color: colors.text }}>Reading…</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Drops a deleted expense from the payday ticks so its item shows as not done.
function unlink(payChecks, expenseId) {
  const out = {};
  Object.keys(payChecks || {}).forEach((k) => {
    const row = { ...payChecks[k] };
    Object.keys(row).forEach((cid) => {
      if (row[cid] === expenseId) delete row[cid];
    });
    out[k] = row;
  });
  return out;
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, color: colors.muted, marginTop: 3 },
  dot: { position: 'absolute', top: -1, right: -3, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.card },
  addBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 4,
    borderColor: colors.bg,
  },
  scanOverlay: {
    position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(17,20,24,0.45)', alignItems: 'center', justifyContent: 'center',
  },
  scanBox: { backgroundColor: '#fff', borderRadius: 28, paddingVertical: 28, paddingHorizontal: 40, alignItems: 'center' },
});
