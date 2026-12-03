import { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme';
import { peso, inMonth, monthLabel, shiftMonth, prettyDate, todayISO, toISODate } from '../utils';
import { MonthSwitcher, ScreenHeader, CatIcon, EmptyState, Chip } from '../components';

export default function ExpensesScreen({ data, month, setMonth, onEditExpense, onViewReceipt }) {
  const [filter, setFilter] = useState(null);
  const catById = {};
  data.categories.forEach((c) => (catById[c.id] = c));
  const bucketById = {};
  (data.buckets || []).forEach((b) => (bucketById[b.id] = b));

  const monthList = data.expenses.filter((e) => inMonth(e.date, month));
  const usedCats = data.categories.filter((c) => monthList.some((e) => e.categoryId === c.id));
  const list = monthList
    .filter((e) => !filter || e.categoryId === filter)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const byDate = [];
  list.forEach((e) => {
    const last = byDate[byDate.length - 1];
    if (last && last.date === e.date) last.items.push(e);
    else byDate.push({ date: e.date, items: [e] });
  });

  const total = list.filter((e) => !e.transfer).reduce((s, e) => s + e.amount, 0);
  const today = todayISO();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = toISODate(y);
  const dayLabel = (d) => (d === today ? 'Today' : d === yesterday ? 'Yesterday' : prettyDate(d));

  return (
    <View style={ui.screen}>
      <ScreenHeader
        title="History"
        right={<MonthSwitcher label={monthLabel(month).replace(/^(\w{3})\w*/, '$1')} onPrev={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} />}
      />
      <ScrollView contentContainerStyle={ui.content} showsVerticalScrollIndicator={false}>
        <Text style={{ fontSize: 34, fontWeight: '800', color: colors.text, letterSpacing: -1 }}>{peso(total)}</Text>
        <Text style={[ui.muted, { marginBottom: 16 }]}>{filter && catById[filter] ? catById[filter].name : 'spent'}</Text>

        {usedCats.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
            <Chip label="All" active={!filter} onPress={() => setFilter(null)} />
            {usedCats.map((c) => (
              <Chip key={c.id} label={c.icon} active={filter === c.id} onPress={() => setFilter(filter === c.id ? null : c.id)} />
            ))}
          </ScrollView>
        ) : null}

        {byDate.length === 0 ? (
          <EmptyState icon="receipt-outline" title="Nothing yet" text="Tap + to add one" />
        ) : (
          byDate.map((group) => (
            <View key={group.date}>
              <Text style={[ui.label, { marginTop: 14 }]}>{dayLabel(group.date).toUpperCase()}</Text>
              <View style={[ui.card, { paddingVertical: 4 }]}>
                {group.items.map((e, i) => {
                  const bk = e.transfer ? bucketById[e.bucketId] : null;
                  const c = bk ? { icon: bk.icon, group: 'savings' } : catById[e.categoryId];
                  return (
                    <TouchableOpacity
                      key={e.id}
                      onPress={() => onEditExpense(e)}
                      style={[ui.row, { paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.track }]}
                      activeOpacity={0.6}
                    >
                      <View>
                        <CatIcon category={c} size={40} />
                        {e.source === 'payday' || e.source === 'receipt' ? (
                          <View style={{ position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name={e.source === 'payday' ? 'checkmark-circle' : 'receipt'} size={14} color={e.source === 'payday' ? colors.primary : colors.sub} />
                          </View>
                        ) : null}
                      </View>
                      <Text style={{ flex: 1, marginLeft: 14, color: colors.text, fontSize: 15, fontWeight: '600', paddingRight: 8 }} numberOfLines={1}>
                        {e.note || (catById[e.categoryId] ? catById[e.categoryId].name : bk ? bk.name : 'Deleted category')}
                      </Text>
                      {e.receiptUri ? (
                        <TouchableOpacity onPress={() => onViewReceipt(e)} hitSlop={6} style={{ marginRight: 10 }}>
                          <Image source={{ uri: e.receiptUri }} style={{ width: 30, height: 40, borderRadius: 6, backgroundColor: colors.track }} />
                        </TouchableOpacity>
                      ) : null}
                      <Text style={{ fontWeight: '700', color: e.transfer ? colors.muted : colors.text, fontSize: 15 }}>{peso(e.amount, !Number.isInteger(e.amount))}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
