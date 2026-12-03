import { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme';
import { GROUPS } from '../defaults';
import { peso } from '../utils';
import { Ring, CatIcon, ScreenHeader, SheetModal, EmptyState } from '../components';
import { Input } from '../keyboard';
import { checklist, currentCutoff, nextCutoff, daysBetween, shortDate, streak } from '../payday';

// The Sahod checklist, now inside the budget: each tick logs the amount in that category.
export default function PaydayScreen({ data, update, onToggle }) {
  const [editing, setEditing] = useState(false);
  const now = new Date();
  const cutoff = currentCutoff(now, data);
  const next = nextCutoff(now, data);
  const items = checklist(data, cutoff);
  const total = items.reduce((s, i) => s + i.amount, 0);
  const done = items.filter((i) => i.done).reduce((s, i) => s + i.amount, 0);
  const allDone = items.length > 0 && items.every((i) => i.done);
  const fire = streak(data, now);
  const toNext = daysBetween(now, next.date);

  return (
    <View style={ui.screen}>
      <ScreenHeader
        title="Payday"
        right={
          <View style={ui.row}>
            {fire > 0 ? (
              <View style={[ui.row, { backgroundColor: colors.warnSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 12 }]}>
                <Text style={{ fontSize: 14 }}>🔥</Text>
                <Text style={{ marginLeft: 4, fontWeight: '800', color: colors.warn }}>{fire}</Text>
              </View>
            ) : null}
            <TouchableOpacity onPress={() => setEditing(true)} hitSlop={12} accessibilityLabel="Edit payday list">
              <Ionicons name="options-outline" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView contentContainerStyle={ui.content} showsVerticalScrollIndicator={false}>
        {items.length === 0 ? (
          <View style={ui.card}>
            <EmptyState icon="list-outline" title="Your list is empty" text="Pick what you set aside every payday." />
            <TouchableOpacity style={ui.btn} onPress={() => setEditing(true)}>
              <Text style={ui.btnText}>Choose</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={{ alignItems: 'center', marginTop: 4, marginBottom: 24 }}>
              <Ring size={188} stroke={12} value={done} max={total} color={allDone ? colors.good : colors.primary}>
                {allDone ? (
                  <Ionicons name="checkmark" size={56} color={colors.good} />
                ) : (
                  <>
                    <Text style={{ fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.8 }} numberOfLines={1} adjustsFontSizeToFit>
                      {peso(total - done)}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>to set aside</Text>
                  </>
                )}
              </Ring>
              <Text style={{ marginTop: 14, color: colors.sub, fontWeight: '600' }}>
                {allDone ? 'All set for ' : ''}
                {shortDate(cutoff.date)}
              </Text>
            </View>

            <View style={[ui.card, { paddingVertical: 4 }]}>
              {items.map((i, idx) => {
                const c = i.category;
                const tint = (GROUPS[c.group] || GROUPS.needs).color;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => onToggle(cutoff, i)}
                    activeOpacity={0.6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: i.done }}
                    style={[ui.row, { paddingVertical: 14, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.track }]}
                  >
                    <View style={{ opacity: i.done ? 0.45 : 1 }}>
                      <CatIcon category={c} size={44} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: i.done ? colors.muted : colors.text }}>{peso(i.amount)}</Text>
                      <Text style={{ fontSize: 13, color: colors.muted, marginTop: 1 }} numberOfLines={1}>
                        {c.name}
                        {c.account ? `  →  ${c.account}` : ''}
                      </Text>
                    </View>
                    <View
                      style={{
                        width: 30, height: 30, borderRadius: 15, borderWidth: 2,
                        borderColor: i.done ? tint : colors.border, backgroundColor: i.done ? tint : 'transparent',
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {i.done ? <Ionicons name="checkmark" size={18} color="#fff" /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <View style={[ui.row, { justifyContent: 'center', marginTop: 10 }]}>
          <Ionicons name={data.reminders ? 'notifications-outline' : 'calendar-outline'} size={15} color={colors.muted} />
          <Text style={[ui.muted, { marginLeft: 6 }]}>
            Next {shortDate(next.date)} · {toNext === 1 ? 'tomorrow' : `${toNext} days`}
          </Text>
        </View>
      </ScrollView>

      <ListSheet visible={editing} onClose={() => setEditing(false)} data={data} update={update} />
    </View>
  );
}

// Choose which categories go on the payday list, and where each one goes (GCash, Maya…).
function ListSheet({ visible, onClose, data, update }) {
  const set = (id, patch) => update((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  return (
    <SheetModal visible={visible} onClose={onClose} title="Payday list">
      {data.categories.map((c, idx) => (
        <View key={c.id} style={{ paddingVertical: 10, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.track }}>
          <View style={ui.row}>
            <CatIcon category={c} size={38} />
            <Text style={{ flex: 1, marginLeft: 12, fontSize: 15, fontWeight: '600', color: colors.text }} numberOfLines={1}>{c.name}</Text>
            <Switch
              value={!!c.payday}
              onValueChange={(v) => set(c.id, { payday: v })}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#fff"
            />
          </View>
          {c.payday ? (
            <Input
              style={[ui.input, { marginTop: 8, marginLeft: 50, paddingVertical: 10, fontSize: 14 }]}
              value={c.account || ''}
              onChangeText={(t) => set(c.id, { account: t })}
              placeholder="Send to… (GCash, Maya, BPI)"
              placeholderTextColor={colors.muted}
            />
          ) : null}
        </View>
      ))}
      <TouchableOpacity style={[ui.btn, { marginTop: 16 }]} onPress={onClose}>
        <Text style={ui.btnText}>Done</Text>
      </TouchableOpacity>
    </SheetModal>
  );
}
