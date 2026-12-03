import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ui } from '../theme';
import { GROUPS } from '../defaults';
import { peso, inMonth, monthLabel, shiftMonth, currentMonth } from '../utils';
import { Ring, MonthSwitcher } from '../components';
import { checklist, currentCutoff } from '../payday';

export default function HomeScreen({ data, month, setMonth, onAddExpense, goTo }) {
  const insets = useSafeAreaInsets();
  const { income, categories, expenses } = data;
  const monthExpenses = expenses.filter((e) => !e.transfer && inMonth(e.date, month));
  const spent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const left = income - spent;

  const now = new Date();
  const cm = currentMonth();
  const isCurrent = cm.y === month.y && cm.m === month.m;
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const daysLeft = isCurrent ? daysInMonth - now.getDate() + 1 : 0;
  const perDay = daysLeft > 0 ? Math.max(left, 0) / daysLeft : 0;

  const spentByCat = {};
  monthExpenses.forEach((e) => (spentByCat[e.categoryId] = (spentByCat[e.categoryId] || 0) + e.amount));

  // Payday strip: only while there's something left to tick.
  const items = isCurrent ? checklist(data, currentCutoff(now, data)) : [];
  const pending = items.filter((i) => !i.done).length;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={{ alignItems: 'center' }}>
        <MonthSwitcher label={shortMonth(month)} onPrev={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} />
      </View>

      {/* One number that matters */}
      <View style={{ alignItems: 'center', marginTop: 18, marginBottom: 26 }}>
        <Ring size={232} stroke={14} value={spent} max={income} color={colors.primary}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.muted, letterSpacing: 0.4 }}>{left < 0 ? 'OVER' : 'LEFT'}</Text>
          <Text
            style={{ fontSize: 38, fontWeight: '800', color: left < 0 ? colors.danger : colors.text, letterSpacing: -1, maxWidth: 190 }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {peso(Math.abs(left))}
          </Text>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>of {peso(income)}</Text>
        </Ring>
        {isCurrent && left > 0 ? (
          <View style={[ui.row, { marginTop: 16, backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }]}>
            <Ionicons name="sunny-outline" size={16} color={colors.accent} />
            <Text style={{ marginLeft: 6, fontWeight: '700', color: colors.text }}>{peso(perDay)}</Text>
            <Text style={{ marginLeft: 4, color: colors.sub }}>/ day</Text>
          </View>
        ) : null}
      </View>

      {pending > 0 ? (
        <TouchableOpacity onPress={() => goTo('payday')} activeOpacity={0.8} style={[ui.card, ui.row, { backgroundColor: colors.text }]}>
          <Text style={{ fontSize: 24 }}>💸</Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Payday</Text>
            <View style={[ui.row, { marginTop: 6 }]}>
              {items.map((i) => (
                <View
                  key={i.bucket.id}
                  style={{ width: 8, height: 8, borderRadius: 4, marginRight: 5, backgroundColor: i.done ? '#5eead4' : 'rgba(255,255,255,0.25)' }}
                />
              ))}
            </View>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontWeight: '700', marginRight: 6 }}>{pending} left</Text>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>
      ) : null}

      {/* Categories as rings — tap one to log spending there */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, marginTop: 4 }}>
        {categories.map((c) => {
          const s = spentByCat[c.id] || 0;
          const over = c.planned > 0 && s > c.planned;
          const g = GROUPS[c.group] || GROUPS.needs;
          return (
            <TouchableOpacity
              key={c.id}
              onPress={() => onAddExpense({ categoryId: c.id })}
              activeOpacity={0.7}
              style={{ width: '33.33%', padding: 6 }}
            >
              <View style={{ alignItems: 'center', backgroundColor: colors.card, borderRadius: 24, paddingVertical: 16 }}>
                <Ring size={60} stroke={5} value={s} max={c.planned} color={g.color}>
                  <Text style={{ fontSize: 24 }}>{c.icon}</Text>
                </Ring>
                <Text numberOfLines={1} style={{ marginTop: 8, fontSize: 13, fontWeight: '600', color: colors.text, paddingHorizontal: 6 }}>
                  {c.name}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 12, marginTop: 1, color: over ? colors.danger : colors.muted, fontWeight: over ? '700' : '500' }}>
                  {c.planned > 0 ? (over ? `-${peso(s - c.planned)}` : peso(c.planned - s)) : peso(s)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

function shortMonth({ y, m }) {
  const cm = currentMonth();
  const name = monthLabel({ y, m }).split(' ')[0];
  return y === cm.y ? name : `${name.slice(0, 3)} ${y}`;
}
