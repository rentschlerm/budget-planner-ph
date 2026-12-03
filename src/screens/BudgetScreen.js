import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme';
import { GROUPS, ICON_CHOICES } from '../defaults';
import { peso, toNumber, uid } from '../utils';
import { Chip, SheetModal, ScreenHeader, CatIcon, AmountInput, Segmented, Row } from '../components';
import { Input } from '../keyboard';
import { currentVersion, manualCheckForUpdate } from '../updater';
import { paydaysOf } from '../payday';

export default function BudgetScreen({ data, update, onReset, onOpenMoveIn, onToggleReminders }) {
  const [editing, setEditing] = useState(null); // category, or {} for new
  const [payOpen, setPayOpen] = useState(false);

  const planned = data.categories.reduce((s, c) => s + (c.planned || 0), 0);
  const unassigned = data.income - planned;
  const days = paydaysOf(data);

  const groupSums = Object.keys(GROUPS).map((g) => ({
    g,
    sum: data.categories.filter((c) => c.group === g).reduce((s, c) => s + (c.planned || 0), 0),
  }));
  const barBase = Math.max(data.income, planned, 1);

  const moveTotal = (data.moveIn || []).reduce((s, i) => s + i.amount, 0);
  const movePaid = (data.moveIn || []).filter((i) => i.paid).reduce((s, i) => s + i.amount, 0) + (data.moveInSaved || 0);
  const movePct = moveTotal > 0 ? Math.min(100, Math.round((movePaid / moveTotal) * 100)) : 0;

  const saveCategory = (cat) =>
    update((d) => {
      const exists = d.categories.some((c) => c.id === cat.id);
      return { ...d, categories: exists ? d.categories.map((c) => (c.id === cat.id ? cat : c)) : [...d.categories, cat] };
    });

  const deleteCategory = (id) =>
    Alert.alert('Delete category?', 'Past expenses stay in History.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          update((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id) }));
          setEditing(null);
        },
      },
    ]);

  return (
    <View style={ui.screen}>
      <ScreenHeader title="Plan" />
      <ScrollView contentContainerStyle={ui.content} showsVerticalScrollIndicator={false}>
        {/* Pay */}
        <TouchableOpacity style={ui.card} onPress={() => setPayOpen(true)} activeOpacity={0.7}>
          <View style={ui.between}>
            <Text style={ui.muted}>Monthly pay</Text>
            <View style={ui.row}>
              <Ionicons name="calendar-outline" size={14} color={colors.sub} />
              <Text style={{ marginLeft: 5, color: colors.sub, fontWeight: '600' }}>{days.map(ordinal).join(' · ')}</Text>
            </View>
          </View>
          <Text style={{ fontSize: 32, fontWeight: '800', color: colors.text, letterSpacing: -0.8, marginTop: 2 }}>{peso(data.income)}</Text>

          {/* Needs / Wants / Savings at a glance */}
          <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.track, marginTop: 16 }}>
            {groupSums.map(({ g, sum }) => (sum > 0 ? <View key={g} style={{ width: `${(sum / barBase) * 100}%`, backgroundColor: GROUPS[g].color }} /> : null))}
          </View>
          <View style={[ui.row, { marginTop: 10, flexWrap: 'wrap' }]}>
            {groupSums.map(({ g, sum }) => (
              <View key={g} style={[ui.row, { marginRight: 14 }]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: GROUPS[g].color, marginRight: 5 }} />
                <Text style={{ fontSize: 12, color: colors.sub }}>
                  {GROUPS[g].label} {data.income > 0 ? Math.round((sum / data.income) * 100) : 0}%
                </Text>
              </View>
            ))}
          </View>
          {unassigned !== 0 ? (
            <Text style={{ marginTop: 8, fontSize: 13, fontWeight: '700', color: unassigned < 0 ? colors.danger : colors.warn }}>
              {unassigned < 0 ? `${peso(-unassigned)} over` : `${peso(unassigned)} unplanned`}
            </Text>
          ) : null}
        </TouchableOpacity>

        {/* Categories */}
        <View style={[ui.card, { paddingVertical: 4 }]}>
          {data.categories.map((c, i) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setEditing(c)}
              style={[ui.row, { paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: colors.track }]}
              activeOpacity={0.6}
            >
              <CatIcon category={c} size={38} />
              <Text style={{ fontSize: 15, color: colors.text, flex: 1, marginLeft: 12 }} numberOfLines={1}>{c.name}</Text>
              {c.payday ? <Text style={{ fontSize: 13, marginRight: 8 }}>💸</Text> : null}
              <Text style={{ fontWeight: '700', color: colors.text }}>{peso(c.planned)}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => setEditing({})} style={[ui.row, { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.track }]}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={20} color={colors.text} />
            </View>
            <Text style={{ marginLeft: 12, color: colors.text, fontWeight: '600' }}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* Everything else, tucked away */}
        <View style={[ui.card, { paddingVertical: 2 }]}>
          <Row icon={<Text style={{ fontSize: 18 }}>📦</Text>} label="Move-in fund" detail={`${movePct}%`} onPress={onOpenMoveIn} />
          <Row icon="notifications-outline" label="Payday reminders" toggle={{ value: !!data.reminders, onChange: onToggleReminders }} />
          <Row icon="cloud-download-outline" label="Updates" detail={`v${currentVersion()}`} onPress={manualCheckForUpdate} />
          <Row
            icon="sparkles-outline"
            label="Redo setup"
            onPress={() =>
              Alert.alert('Redo setup?', 'Your categories are rebuilt. History stays.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Continue', onPress: () => update((d) => ({ ...d, setupDone: false })) },
              ])
            }
          />
          <Row
            icon="trash-outline"
            label="Reset everything"
            danger
            last
            onPress={() =>
              Alert.alert('Reset everything?', 'Deletes your plan, history and move-in list.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Reset', style: 'destructive', onPress: onReset },
              ])
            }
          />
        </View>
      </ScrollView>

      <CategoryModal visible={!!editing} category={editing} onClose={() => setEditing(null)} onSave={saveCategory} onDelete={deleteCategory} />
      <PaySheet visible={payOpen} onClose={() => setPayOpen(false)} data={data} update={update} />
    </View>
  );
}

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

function PaySheet({ visible, onClose, data, update }) {
  const [income, setIncome] = useState('');
  const [freq, setFreq] = useState('semi-monthly');
  const [days, setDays] = useState([15, 30]);

  useEffect(() => {
    if (visible) {
      setIncome(data.income ? String(data.income) : '');
      setFreq(data.payFrequency || 'semi-monthly');
      setDays(Array.isArray(data.paydays) && data.paydays.length === 2 ? [...data.paydays] : [15, 30]);
    }
  }, [visible]);

  const save = () => {
    update((d) => ({ ...d, income: toNumber(income), payFrequency: freq, paydays: [...days].sort((a, b) => a - b) }));
    onClose();
  };
  const setDay = (i, v) => setDays((ds) => ds.map((d, j) => (j === i ? Math.min(31, Math.max(1, v)) : d)));
  const sorted = [...days].sort((a, b) => a - b);

  return (
    <SheetModal visible={visible} onClose={onClose} title="Pay">
      <AmountInput value={income} onChangeText={setIncome} />
      <Text style={[ui.muted, { textAlign: 'center', marginTop: -6, marginBottom: 18 }]}>take-home per month</Text>
      <Segmented
        options={[
          { key: 'semi-monthly', label: 'Twice a month' },
          { key: 'monthly', label: 'Monthly' },
        ]}
        value={freq}
        onChange={setFreq}
      />
      <Text style={ui.label}>PAYDAY</Text>
      {freq === 'monthly' ? (
        <DayStepper value={sorted[1]} onChange={(v) => { const d = Math.min(31, Math.max(1, v)); setDays([Math.min(sorted[0], d), d]); }} />
      ) : (
        <View style={ui.row}>
          <View style={{ flex: 1 }}>
            <DayStepper value={days[0]} onChange={(v) => setDay(0, v)} />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <DayStepper value={days[1]} onChange={(v) => setDay(1, v)} />
          </View>
        </View>
      )}
      <TouchableOpacity style={[ui.btn, { marginTop: 24 }]} onPress={save}>
        <Text style={ui.btnText}>Save</Text>
      </TouchableOpacity>
    </SheetModal>
  );
}

function DayStepper({ value, onChange }) {
  return (
    <View style={[ui.between, { backgroundColor: colors.bg, borderRadius: 16, padding: 6 }]}>
      <TouchableOpacity onPress={() => onChange(value - 1)} style={{ padding: 8 }} hitSlop={6}>
        <Ionicons name="remove" size={20} color={colors.text} />
      </TouchableOpacity>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{value === 31 ? 'Last day' : ordinal(value)}</Text>
      <TouchableOpacity onPress={() => onChange(value + 1)} style={{ padding: 8 }} hitSlop={6}>
        <Ionicons name="add" size={20} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

function CategoryModal({ visible, category, onClose, onSave, onDelete }) {
  const isNew = !category || !category.id;
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✨');
  const [planned, setPlanned] = useState('');
  const [group, setGroup] = useState('needs');
  const [payday, setPayday] = useState(false);
  const [account, setAccount] = useState('');
  const [pickIcon, setPickIcon] = useState(false);

  useEffect(() => {
    if (visible) {
      setName((category && category.name) || '');
      setIcon((category && category.icon) || '✨');
      setPlanned(category && category.planned ? String(category.planned) : '');
      setGroup((category && category.group) || 'needs');
      setPayday(!!(category && category.payday));
      setAccount((category && category.account) || '');
      setPickIcon(false);
    }
  }, [visible]);

  const save = () => {
    if (!name.trim()) return Alert.alert('Give it a name');
    onSave({ ...(isNew ? {} : category), id: isNew ? uid() : category.id, name: name.trim(), icon, planned: toNumber(planned), group, payday, account: account.trim() });
    onClose();
  };

  return (
    <SheetModal visible={visible} onClose={onClose} title={isNew ? 'New category' : 'Edit'}>
      <View style={[ui.row, { marginTop: 10 }]}>
        <TouchableOpacity onPress={() => setPickIcon(!pickIcon)} activeOpacity={0.7}>
          <CatIcon category={{ icon, group }} size={52} />
        </TouchableOpacity>
        <Input
          style={[ui.input, { flex: 1, marginLeft: 12 }]}
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor={colors.muted}
        />
      </View>
      {pickIcon ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }} keyboardShouldPersistTaps="handled">
          {ICON_CHOICES.map((i) => (
            <TouchableOpacity
              key={i}
              onPress={() => { setIcon(i); setPickIcon(false); }}
              style={{ width: 44, height: 44, borderRadius: 22, marginRight: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: icon === i ? colors.text : colors.bg }}
            >
              <Text style={{ fontSize: 22 }}>{i}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}

      <AmountInput value={planned} onChangeText={setPlanned} />
      <Text style={[ui.muted, { textAlign: 'center', marginTop: -6 }]}>per month</Text>

      <View style={[ui.row, { marginTop: 18, flexWrap: 'wrap', justifyContent: 'center' }]}>
        {Object.keys(GROUPS).map((g) => (
          <Chip key={g} label={GROUPS[g].label} active={group === g} color={GROUPS[g].color} onPress={() => setGroup(g)} />
        ))}
      </View>

      <View style={[ui.row, { marginTop: 14, backgroundColor: colors.bg, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }]}>
        <Text style={{ fontSize: 18 }}>💸</Text>
        <Text style={{ flex: 1, marginLeft: 10, fontWeight: '600', color: colors.text }}>On payday list</Text>
        <Switch value={payday} onValueChange={setPayday} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" />
      </View>
      {payday ? (
        <Input
          style={[ui.input, { marginTop: 8 }]}
          value={account}
          onChangeText={setAccount}
          placeholder="Send to… (GCash, Maya, BPI)"
          placeholderTextColor={colors.muted}
        />
      ) : null}

      <TouchableOpacity style={[ui.btn, { marginTop: 22 }]} onPress={save} activeOpacity={0.85}>
        <Text style={ui.btnText}>Save</Text>
      </TouchableOpacity>
      {!isNew ? (
        <TouchableOpacity style={{ alignItems: 'center', paddingVertical: 14 }} onPress={() => onDelete(category.id)}>
          <Text style={{ color: colors.danger, fontWeight: '600' }}>Delete</Text>
        </TouchableOpacity>
      ) : null}
    </SheetModal>
  );
}
