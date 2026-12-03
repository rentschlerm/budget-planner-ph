import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, Pressable, Modal, Alert, Animated, Image, ScrollView, Switch,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ui } from './theme';
import { GROUPS, ICON_CHOICES } from './defaults';
import { KeyboardSafeView, KeyboardScrollView, Input } from './keyboard';
import { todayISO, toISODate, toNumber, isValidISO, uid, prettyDate, peso } from './utils';

export function ProgressBar({ value, max, color = colors.primary, height = 8, track = colors.track }) {
  const pct = max > 0 ? Math.min(value / max, 1) : value > 0 ? 1 : 0;
  const over = max > 0 && value > max;
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: over ? colors.danger : color, borderRadius: height }} />
    </View>
  );
}

// Circular progress with anything in the middle.
export function Ring({ size = 64, stroke = 6, value = 0, max = 1, color = colors.primary, track = colors.track, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const over = max > 0 && value > max;
  const mid = size / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Circle cx={mid} cy={mid} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {pct > 0 ? (
          <Circle
            cx={mid}
            cy={mid}
            r={r}
            stroke={over ? colors.danger : color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - pct)}
            transform={`rotate(-90 ${mid} ${mid})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

// Round tinted badge holding a category emoji.
export function CatIcon({ category, size = 42 }) {
  const g = (category && GROUPS[category.group]) || null;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: g ? g.soft : colors.track,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.46 }}>{category ? category.icon : '❔'}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, color }) {
  return (
    <TouchableOpacity
      style={[ui.chip, active && ui.chipActive, active && color ? { backgroundColor: color } : null]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[ui.chipText, active && ui.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// Two or three options side by side.
export function Segmented({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.track, borderRadius: 16, padding: 4 }}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <TouchableOpacity
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{ flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center', backgroundColor: active ? colors.card : 'transparent' }}
          >
            <Text style={{ fontWeight: '700', color: active ? colors.text : colors.sub, fontSize: 14 }}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function ScreenHeader({ title, subtitle, right, onBack }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.between, { paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 18 }]}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} hitSlop={12} style={{ marginRight: 12 }}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={ui.title}>{title}</Text>
        {subtitle ? <Text style={ui.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function SectionHeader({ title, action, onAction }) {
  return (
    <View style={ui.sectionHeader}>
      <Text style={ui.h2}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={onAction} hitSlop={10}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon, title, text }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <Ionicons name={icon} size={40} color={colors.muted} />
      <Text style={[ui.h2, { marginTop: 12, color: colors.sub }]}>{title}</Text>
      {text ? <Text style={[ui.muted, { textAlign: 'center', marginTop: 4 }]}>{text}</Text> : null}
    </View>
  );
}

// A plain list row: icon, label, optional detail or switch.
export function Row({ icon, label, detail, onPress, danger, toggle, last }) {
  const body = (
    <View style={[ui.row, { paddingVertical: 15, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.track }]}>
      {typeof icon === 'string' ? <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.sub} /> : icon}
      <Text style={{ flex: 1, marginLeft: 14, fontSize: 15, fontWeight: '600', color: danger ? colors.danger : colors.text }}>{label}</Text>
      {detail ? <Text style={[ui.muted, { marginRight: 6 }]}>{detail}</Text> : null}
      {toggle ? (
        <Switch value={toggle.value} onValueChange={toggle.onChange} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" />
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      ) : null}
    </View>
  );
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.6}>
      {body}
    </TouchableOpacity>
  ) : (
    body
  );
}

export function SheetModal({ visible, onClose, title, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <KeyboardSafeView style={{ justifyContent: 'flex-end', paddingTop: insets.top + 24 }}>
        <Pressable style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(17,20,24,0.4)' }} onPress={onClose} />
        <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '100%', flexShrink: 1 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <View style={[ui.between, { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 4 }]}>
            <Text style={[ui.h2, { fontSize: 20 }]}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <KeyboardScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 24 }}>
            {children}
          </KeyboardScrollView>
        </View>
      </KeyboardSafeView>
    </Modal>
  );
}

// Big centred ₱ amount field used in forms.
export function AmountInput({ value, onChangeText, autoFocus }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14 }}>
      <Text style={{ fontSize: 32, fontWeight: '600', color: colors.muted, marginRight: 4 }}>₱</Text>
      <Input
        style={{ fontSize: 48, fontWeight: '800', color: colors.text, minWidth: 80, textAlign: 'center', padding: 0, letterSpacing: -1 }}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.border}
        autoFocus={autoFocus}
      />
    </View>
  );
}

function shiftISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

export function DateStepper({ value, onChange }) {
  const today = todayISO();
  const label = value === today ? 'Today' : value === shiftISO(today, -1) ? 'Yesterday' : prettyDate(value);
  return (
    <View style={[ui.between, { backgroundColor: colors.bg, borderRadius: 16, padding: 6 }]}>
      <TouchableOpacity onPress={() => onChange(shiftISO(value, -1))} style={{ padding: 8 }} hitSlop={6}>
        <Ionicons name="chevron-back" size={20} color={colors.text} />
      </TouchableOpacity>
      <Text style={{ fontWeight: '700', color: colors.text, fontSize: 15 }}>{label}</Text>
      <TouchableOpacity
        onPress={() => value < today && onChange(shiftISO(value, 1))}
        style={{ padding: 8, opacity: value < today ? 1 : 0.25 }}
        hitSlop={6}
      >
        <Ionicons name="chevron-forward" size={20} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

// Add or edit an expense. `initial` may contain { categoryId }, a full expense to edit,
// or a draft from a scanned receipt ({ amount, categoryId, date, note, scan: {...} }).
export function ExpenseModal({ visible, onClose, categories, initial, onSave, onDelete, onScan, onAddCategory, onPickPhoto, onDiscardPhoto }) {
  const editing = !!(initial && initial.id);
  const scan = initial && initial.scan;
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayISO());
  const [more, setMore] = useState(false);
  const [receiptUri, setReceiptUri] = useState(null);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(false);

  useEffect(() => {
    if (visible) {
      setReceiptUri((initial && initial.receiptUri) || null);
      setCreating(false);
      setViewing(false);
      setAmount(initial && initial.amount ? String(initial.amount) : '');
      setCategoryId((initial && initial.categoryId) || null);
      setNote((initial && initial.note) || '');
      const d = (initial && initial.date) || todayISO();
      setDate(d);
      setMore(!!(editing || (initial && initial.note) || d !== todayISO()));
    }
  }, [visible]);

  const save = () => {
    const value = toNumber(amount);
    if (value <= 0) return Alert.alert('Enter an amount');
    if (!categoryId) return Alert.alert('Pick a category');
    if (!isValidISO(date)) return Alert.alert('Check the date');
    const base = editing ? initial : {};
    onSave({
      ...base,
      id: editing ? initial.id : uid(),
      amount: value,
      categoryId,
      note: note.trim(),
      date,
      source: scan ? 'receipt' : base.source,
      receiptUri: receiptUri || undefined,
    });
    onClose();
  };

  // Closing without saving: clean up any photo that was only taken for this draft.
  const close = () => {
    const orig = initial && initial.receiptUri;
    if (onDiscardPhoto) {
      if (receiptUri && receiptUri !== orig) onDiscardPhoto(receiptUri);
      if (scan && orig) onDiscardPhoto(orig);
    }
    onClose();
  };

  return (
    <SheetModal visible={visible} onClose={close} title={editing ? 'Edit' : scan ? 'Check receipt' : 'Add expense'}>
      {!editing && !scan && onScan ? (
        <View style={[ui.row, { marginTop: 10 }]}>
          <IconButton icon="camera-outline" label="Scan" onPress={() => onScan('camera')} />
          <View style={{ width: 10 }} />
          <IconButton icon="image-outline" label="Photo" onPress={() => onScan('library')} />
        </View>
      ) : null}

      {scan && !scan.amount ? (
        <Text style={{ textAlign: 'center', color: colors.warn, marginTop: 10, fontWeight: '600' }}>Couldn't read the total — type it in</Text>
      ) : null}

      <AmountInput value={amount} onChangeText={setAmount} autoFocus={!editing && !scan} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {categories.map((c) => {
          const active = c.id === categoryId;
          return (
            <TouchableOpacity key={c.id} onPress={() => setCategoryId(c.id)} activeOpacity={0.7} style={{ width: '25%', padding: 4 }}>
              <View style={{ alignItems: 'center', paddingVertical: 8, borderRadius: 18, backgroundColor: active ? colors.text : 'transparent' }}>
                <CatIcon category={c} size={44} />
                <Text numberOfLines={1} style={{ fontSize: 11, marginTop: 6, color: active ? '#fff' : colors.sub, fontWeight: active ? '700' : '500' }}>
                  {c.name}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
        {onAddCategory ? (
          <TouchableOpacity onPress={() => setCreating(true)} activeOpacity={0.7} style={{ width: '25%', padding: 4 }}>
            <View style={{ alignItems: 'center', paddingVertical: 8 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={22} color={colors.sub} />
              </View>
              <Text style={{ fontSize: 11, marginTop: 6, color: colors.sub, fontWeight: '500' }}>New</Text>
            </View>
          </TouchableOpacity>
        ) : null}
      </View>

      {creating ? (
        <QuickCategory
          onCancel={() => setCreating(false)}
          onCreate={(cat) => {
            onAddCategory(cat);
            setCategoryId(cat.id);
            setCreating(false);
          }}
        />
      ) : null}

      {receiptUri ? (
        <View style={[ui.row, { marginTop: 14, padding: 10, borderRadius: 18, backgroundColor: colors.bg }]}>
          <TouchableOpacity onPress={() => setViewing(true)} activeOpacity={0.8}>
            <Image source={{ uri: receiptUri }} style={{ width: 48, height: 62, borderRadius: 10, backgroundColor: colors.track }} />
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, marginLeft: 12 }} onPress={() => setViewing(true)}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Receipt</Text>
          </TouchableOpacity>
          <TouchableOpacity
            hitSlop={10}
            onPress={() =>
              Alert.alert('Remove photo?', '', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => setReceiptUri(null) },
              ])
            }
          >
            <Ionicons name="trash-outline" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ) : null}

      {more ? (
        <>
          <View style={{ height: 14 }} />
          <DateStepper value={date} onChange={setDate} />
          <Input style={[ui.input, { marginTop: 10 }]} value={note} onChangeText={setNote} placeholder="Note" placeholderTextColor={colors.muted} />
          {!receiptUri && !scan && onPickPhoto ? (
            <TouchableOpacity
              style={[ui.row, { marginTop: 12, alignSelf: 'center', padding: 6 }]}
              onPress={() =>
                Alert.alert('Attach receipt', '', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'From photos', onPress: async () => { const u = await onPickPhoto('library'); if (u) setReceiptUri(u); } },
                  { text: 'Take photo', onPress: async () => { const u = await onPickPhoto('camera'); if (u) setReceiptUri(u); } },
                ])
              }
            >
              <Ionicons name="attach" size={18} color={colors.sub} />
              <Text style={{ color: colors.sub, fontWeight: '600', marginLeft: 4 }}>Attach receipt</Text>
            </TouchableOpacity>
          ) : null}
        </>
      ) : (
        <TouchableOpacity onPress={() => setMore(true)} style={[ui.row, { marginTop: 10, alignSelf: 'center', padding: 6 }]} hitSlop={8}>
          <Text style={{ color: colors.muted, fontWeight: '600' }}>Today</Text>
          <Ionicons name="chevron-down" size={14} color={colors.muted} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      )}

      <TouchableOpacity style={[ui.btn, { marginTop: 18 }]} onPress={save} activeOpacity={0.85}>
        <Text style={ui.btnText}>Save</Text>
      </TouchableOpacity>
      {editing && onDelete ? (
        <TouchableOpacity
          style={{ alignItems: 'center', paddingVertical: 14 }}
          onPress={() =>
            Alert.alert('Delete this?', initial.source === 'payday' ? 'It will be unticked on your payday list too.' : '', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => { onDelete(initial.id); onClose(); } },
            ])
          }
        >
          <Text style={{ color: colors.danger, fontWeight: '600' }}>Delete</Text>
        </TouchableOpacity>
      ) : null}
      <ReceiptViewer
        expense={viewing ? { receiptUri, amount: toNumber(amount), categoryId, date, note } : null}
        categories={categories}
        onClose={() => setViewing(false)}
      />
    </SheetModal>
  );
}

function IconButton({ icon, label, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 16, backgroundColor: colors.bg }}
    >
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text style={{ marginLeft: 8, color: colors.text, fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );
}

// Inline "new category" form used inside the expense sheet.
function QuickCategory({ onCreate, onCancel }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✨');
  const [budget, setBudget] = useState('');
  const create = () => {
    if (!name.trim()) return Alert.alert('Give it a name');
    onCreate({ id: uid(), name: name.trim(), icon, group: 'needs', planned: toNumber(budget) });
  };
  return (
    <View style={{ marginTop: 12, padding: 14, borderRadius: 20, backgroundColor: colors.bg }}>
      <View style={ui.row}>
        <CatIcon category={{ icon, group: 'needs' }} size={46} />
        <Input
          style={[ui.input, { flex: 1, marginLeft: 10, backgroundColor: '#fff' }]}
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor={colors.muted}
          autoFocus
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} keyboardShouldPersistTaps="handled">
        {ICON_CHOICES.map((i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setIcon(i)}
            style={{ width: 42, height: 42, borderRadius: 21, marginRight: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: icon === i ? colors.text : '#fff' }}
          >
            <Text style={{ fontSize: 20 }}>{i}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={[ui.row, ui.input, { paddingVertical: 2, backgroundColor: '#fff', marginTop: 10 }]}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.muted, marginRight: 6 }}>₱</Text>
        <Input
          style={{ flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 }}
          value={budget}
          onChangeText={setBudget}
          keyboardType="decimal-pad"
          placeholder="Monthly budget"
          placeholderTextColor={colors.muted}
        />
      </View>
      <View style={[ui.row, { marginTop: 12 }]}>
        <TouchableOpacity style={[ui.btnGhost, { flex: 1, marginRight: 8, paddingVertical: 12 }]} onPress={onCancel}>
          <Text style={ui.btnGhostText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[ui.btn, { flex: 1, paddingVertical: 12 }]} onPress={create} activeOpacity={0.85}>
          <Text style={ui.btnText}>Add</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Full-screen receipt photo with the expense details underneath.
export function ReceiptViewer({ expense, categories, onClose }) {
  const insets = useSafeAreaInsets();
  if (!expense || !expense.receiptUri) return null;
  const cat = categories.find((c) => c.id === expense.categoryId);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
        >
          <Image source={{ uri: expense.receiptUri }} style={{ width: '100%', aspectRatio: 0.66 }} resizeMode="contain" />
        </ScrollView>
        <TouchableOpacity
          onPress={onClose}
          hitSlop={12}
          style={{ position: 'absolute', top: insets.top + 12, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={[ui.row, { backgroundColor: 'rgba(17,20,24,0.92)', padding: 16, paddingBottom: insets.bottom + 16 }]}>
          <CatIcon category={cat} size={44} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }} numberOfLines={1}>{cat ? cat.name : 'No category'}</Text>
            <Text style={{ color: '#cbd5e1', fontSize: 13 }} numberOfLines={1}>
              {expense.note ? `${expense.note} · ` : ''}{expense.date ? prettyDate(expense.date) : ''}
            </Text>
          </View>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>{peso(expense.amount, true)}</Text>
        </View>
      </View>
    </Modal>
  );
}

// Small message that slides up from the bottom, with an optional action (e.g. "Edit").
export function Toast({ toast, onAction, bottom }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: toast ? 1 : 0, duration: 220, useNativeDriver: true }).start();
  }, [toast]);
  if (!toast) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute', left: 20, right: 20, bottom,
        opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }}
    >
      <View style={[ui.row, { backgroundColor: colors.text, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 16 }]}>
        <Ionicons name={toast.icon || 'checkmark-circle'} size={20} color="#5eead4" />
        <Text style={{ flex: 1, color: '#fff', marginLeft: 10, fontSize: 14 }}>{toast.message}</Text>
        {toast.actionLabel ? (
          <TouchableOpacity onPress={onAction} hitSlop={10} style={{ paddingLeft: 10 }}>
            <Text style={{ color: '#5eead4', fontWeight: '800' }}>{toast.actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </Animated.View>
  );
}

export function MonthSwitcher({ label, onPrev, onNext }) {
  return (
    <View style={ui.row}>
      <TouchableOpacity onPress={onPrev} hitSlop={8} style={{ padding: 6 }}>
        <Ionicons name="chevron-back" size={18} color={colors.sub} />
      </TouchableOpacity>
      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, minWidth: 70, textAlign: 'center' }}>{label}</Text>
      <TouchableOpacity onPress={onNext} hitSlop={8} style={{ padding: 6 }}>
        <Ionicons name="chevron-forward" size={18} color={colors.sub} />
      </TouchableOpacity>
    </View>
  );
}
