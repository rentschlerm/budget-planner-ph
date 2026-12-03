import { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme';
import { peso } from '../utils';
import { Ring, ScreenHeader, SheetModal, EmptyState, CatIcon } from '../components';
import { Input } from '../keyboard';
import { checklist, currentCutoff, nextCutoff, daysBetween, shortDate, streak, paycheck } from '../payday';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const time = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;

// Sahod's transfer checklist: split each paycheck into buckets and tick each transfer once done.
export default function PaydayScreen({ data, update, onToggle }) {
  const [editing, setEditing] = useState(false);
  const now = new Date();
  const cutoff = currentCutoff(now, data);
  const next = nextCutoff(now, data);
  const items = checklist(data, cutoff);
  const total = paycheck(data);
  const moved = items.filter((i) => i.done).reduce((s, i) => s + i.amount, 0);
  const doneCount = items.filter((i) => i.done).length;
  const allDone = items.length > 0 && doneCount === items.length;
  const fire = streak(data, now);
  const toNext = daysBetween(now, next.date);
  const sinceDays = daysBetween(cutoff.date, now);

  return (
    <View style={ui.screen}>
      <ScreenHeader
        title="Payday"
        subtitle={sinceDays === 0 ? `It's payday · ${DAYS[cutoff.date.getDay()]}, ${shortDate(cutoff.date)}` : `Paid ${DAYS[cutoff.date.getDay()]}, ${shortDate(cutoff.date)}`}
        right={
          <View style={ui.row}>
            <View style={[ui.row, { backgroundColor: colors.warnSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 14 }]}>
              <Text style={{ fontSize: 14 }}>🔥</Text>
              <Text style={{ marginLeft: 4, fontWeight: '800', color: colors.warn }}>{fire}</Text>
            </View>
            <TouchableOpacity onPress={() => setEditing(true)} hitSlop={12} accessibilityLabel="Edit buckets and accounts">
              <Ionicons name="options-outline" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView contentContainerStyle={ui.content} showsVerticalScrollIndicator={false}>
        {items.length === 0 ? (
          <View style={ui.card}>
            <EmptyState icon="wallet-outline" title="Set your pay first" text="Plan → tap your pay" />
          </View>
        ) : (
          <>
            <View style={{ alignItems: 'center', marginTop: 2, marginBottom: 22 }}>
              <Ring size={188} stroke={12} value={moved} max={total} color={allDone ? colors.good : colors.primary}>
                {allDone ? (
                  <Ionicons name="checkmark" size={56} color={colors.good} />
                ) : (
                  <>
                    <Text style={{ fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.8 }} numberOfLines={1} adjustsFontSizeToFit>
                      {peso(total)}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>to split</Text>
                  </>
                )}
              </Ring>
              <Text style={{ marginTop: 14, color: colors.sub, fontWeight: '600' }}>
                {allDone ? 'You paid yourself first' : `${doneCount} of ${items.length} done · ${peso(moved)} moved`}
              </Text>
            </View>

            <View style={[ui.card, { paddingVertical: 4 }]}>
              {items.map((i, idx) => {
                const b = i.bucket;
                const at = i.entry && i.entry.at ? new Date(i.entry.at) : null;
                return (
                  <TouchableOpacity
                    key={b.id}
                    onPress={() => onToggle(cutoff, i)}
                    activeOpacity={0.6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: i.done }}
                    style={[ui.row, { paddingVertical: 14, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.track }]}
                  >
                    <View
                      style={{
                        width: 32, height: 32, borderRadius: 10, borderWidth: 2, borderColor: b.color,
                        backgroundColor: i.done ? b.color : 'transparent', alignItems: 'center', justifyContent: 'center', marginRight: 14,
                      }}
                    >
                      {i.done ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 17, fontWeight: '800', color: i.done ? colors.muted : colors.text, textDecorationLine: i.done ? 'line-through' : 'none' }}>
                        {peso(i.amount)}
                      </Text>
                      <Text style={{ fontSize: 13, color: colors.sub, marginTop: 2 }} numberOfLines={1}>
                        {b.name} →{' '}
                        {b.account ? (
                          <Text style={{ color: colors.text, fontWeight: '700' }}>{b.account}</Text>
                        ) : (
                          <Text style={{ color: colors.warn }}>no account</Text>
                        )}
                      </Text>
                      {at ? <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>Done {time(at)} · {shortDate(at)}</Text> : null}
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: b.color, marginLeft: 8 }}>{b.percent}%</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <View style={[ui.card, ui.row]}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.primary }}>{next.date.getDate()}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
              {DAYS[next.date.getDay()]}, {shortDate(next.date)}
            </Text>
            <Text style={ui.muted}>
              {toNext === 1 ? 'Tomorrow' : `In ${toNext} days`} · {peso(total)} incoming
            </Text>
          </View>
          {data.reminders ? <Ionicons name="notifications-outline" size={20} color={colors.muted} /> : null}
        </View>
      </ScrollView>

      <BucketSheet visible={editing} onClose={() => setEditing(false)} data={data} update={update} />
    </View>
  );
}

// Edit each bucket: its share of the paycheck, the account it goes to, and which
// budget category (if any) it counts toward.
function BucketSheet({ visible, onClose, data, update }) {
  const buckets = data.buckets || [];
  const sum = buckets.reduce((s, b) => s + (Number(b.percent) || 0), 0);
  const set = (id, patch) => update((d) => ({ ...d, buckets: d.buckets.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
  const step = (b, delta) => set(b.id, { percent: Math.min(100, Math.max(0, (Number(b.percent) || 0) + delta)) });

  return (
    <SheetModal visible={visible} onClose={onClose} title="Buckets">
      <Text style={{ textAlign: 'center', fontWeight: '800', marginTop: 4, color: sum === 100 ? colors.good : colors.danger }}>
        {sum === 100 ? '100% ✓' : `${sum}% — must total 100%`}
      </Text>
      {buckets.map((b, idx) => (
        <View key={b.id} style={{ paddingVertical: 14, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.track }}>
          <View style={ui.row}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: b.color, marginRight: 10 }} />
            <Input
              style={{ flex: 1, fontSize: 15, fontWeight: '700', color: colors.text, paddingVertical: 4 }}
              value={b.name}
              onChangeText={(t) => set(b.id, { name: t })}
            />
            <TouchableOpacity onPress={() => step(b, -5)} hitSlop={8} style={{ padding: 6 }}>
              <Ionicons name="remove-circle-outline" size={22} color={colors.sub} />
            </TouchableOpacity>
            <Text style={{ width: 44, textAlign: 'center', fontWeight: '800', color: b.color }}>{b.percent}%</Text>
            <TouchableOpacity onPress={() => step(b, 5)} hitSlop={8} style={{ padding: 6 }}>
              <Ionicons name="add-circle-outline" size={22} color={colors.sub} />
            </TouchableOpacity>
          </View>
          <Input
            style={[ui.input, { marginTop: 8, paddingVertical: 10, fontSize: 14 }]}
            value={b.account || ''}
            onChangeText={(t) => set(b.id, { account: t })}
            placeholder="Bank or e-wallet (BPI, Maya, GCash)"
            placeholderTextColor={colors.muted}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} keyboardShouldPersistTaps="handled">
            <LinkChip label="Not in budget" active={!b.categoryId} onPress={() => set(b.id, { categoryId: null })} />
            {data.categories.map((c) => (
              <LinkChip
                key={c.id}
                icon={<CatIcon category={c} size={20} />}
                label={c.name}
                active={b.categoryId === c.id}
                onPress={() => set(b.id, { categoryId: c.id })}
              />
            ))}
          </ScrollView>
        </View>
      ))}
      <Text style={[ui.muted, { textAlign: 'center', marginTop: 6 }]}>Linked buckets count toward that budget category</Text>
      <TouchableOpacity style={[ui.btn, { marginTop: 16 }]} onPress={onClose}>
        <Text style={ui.btnText}>Done</Text>
      </TouchableOpacity>
    </SheetModal>
  );
}

function LinkChip({ icon, label, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[ui.row, { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, marginRight: 6, backgroundColor: active ? colors.text : colors.bg }]}
    >
      {icon}
      <Text style={{ marginLeft: icon ? 6 : 0, fontSize: 12, fontWeight: '600', color: active ? '#fff' : colors.sub }}>{label}</Text>
    </TouchableOpacity>
  );
}
