import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, Pressable, Modal, Alert, Animated, Image, ScrollView,
} from 'react-native';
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

// Round tinted badge holding a category emoji.
export function CatIcon({ category, size = 42 }) {
  const g = (category && GROUPS[category.group]) || null;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2.6,
        backgroundColor: g ? g.soft : colors.track,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.48 }}>{category ? category.icon : '❔'}</Text>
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

export function ScreenHeader({ title, subtitle, right }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.between, { paddingTop: insets.top + 14, paddingHorizontal: 16, paddingBottom: 14 }]}>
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
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 }}>
      <View style={{ width: 64, height: 64, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <Text style={[ui.h2, { marginTop: 14 }]}>{title}</Text>
      {text ? <Text style={[ui.sub, { textAlign: 'center', marginTop: 6 }]}>{text}</Text> : null}
    </View>
  );
}

export function SheetModal({ visible, onClose, title, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <KeyboardSafeView style={{ justifyContent: 'flex-end', paddingTop: insets.top + 24 }}>
        <Pressable style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(15,23,42,0.45)' }} onPress={onClose} />
        <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '100%', flexShrink: 1 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border }} />
          </View>
          <View style={[ui.between, { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 }]}>
            <Text style={[ui.h2, { fontSize: 20 }]}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={12}
              style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="close" size={20} color={colors.sub} />
            </TouchableOpacity>
          </View>
          <KeyboardScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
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
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10 }}>
      <Text style={{ fontSize: 34, fontWeight: '700', color: colors.muted, marginRight: 4 }}>₱</Text>
      <Input
        style={{ fontSize: 44, fontWeight: '800', color: colors.text, minWidth: 80, textAlign: 'center', padding: 0 }}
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
    <View style={[ui.between, { backgroundColor: '#f8fafc', borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, padding: 6 }]}>
      <TouchableOpacity onPress={() => onChange(shiftISO(value, -1))} style={{ padding: 8 }} hitSlop={6}>
        <Ionicons name="chevron-back" size={20} color={colors.primary} />
      </TouchableOpacity>
      <View style={[ui.row]}>
        <Ionicons name="calendar-outline" size={16} color={colors.sub} />
        <Text style={{ marginLeft: 8, fontWeight: '700', color: colors.text, fontSize: 15 }}>{label}</Text>
      </View>
      <TouchableOpacity
        onPress={() => value < today && onChange(shiftISO(value, 1))}
        style={{ padding: 8, opacity: value < today ? 1 : 0.3 }}
        hitSlop={6}
      >
        <Ionicons name="chevron-forward" size={20} color={colors.primary} />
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
    if (value <= 0) return Alert.alert('Amount needed', 'Enter how much you spent.');
    if (!categoryId) return Alert.alert('Pick a category', 'Tap the category this expense belongs to.');
    if (!isValidISO(date)) return Alert.alert('Check the date', 'That date is not valid.');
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

  const scanMsg = scan
    ? scan.amount
      ? 'Read from your receipt. Check the amount and category, then save.'
      : "Couldn't find the total on that receipt. Please type the amount."
    : null;

  return (
    <SheetModal visible={visible} onClose={close} title={editing ? 'Edit expense' : scan ? 'Check receipt' : 'New expense'}>
      {!editing && !scan && onScan ? (
        <View style={[ui.row, { marginTop: 8 }]}>
          <TouchableOpacity style={[scanBtn, { marginRight: 10 }]} onPress={() => onScan('camera')} activeOpacity={0.8}>
            <Ionicons name="camera" size={20} color={colors.primary} />
            <Text style={scanBtnText}>Scan receipt</Text>
          </TouchableOpacity>
          <TouchableOpacity style={scanBtn} onPress={() => onScan('library')} activeOpacity={0.8}>
            <Ionicons name="image-outline" size={20} color={colors.primary} />
            <Text style={scanBtnText}>From photos</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {scanMsg ? (
        <View style={[ui.row, { marginTop: 8, padding: 12, borderRadius: 14, backgroundColor: scan.amount ? colors.primarySoft : colors.warnSoft }]}>
          <Ionicons name={scan.amount ? 'receipt-outline' : 'alert-circle-outline'} size={18} color={scan.amount ? colors.primary : colors.warn} />
          <Text style={{ flex: 1, marginLeft: 8, color: colors.text, fontSize: 13 }}>{scanMsg}</Text>
        </View>
      ) : null}

      <AmountInput value={amount} onChangeText={setAmount} autoFocus={!editing && !scan} />

      <Text style={[ui.label, { marginTop: 8 }]}>What was it for?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {categories.map((c) => {
          const active = c.id === categoryId;
          return (
            <TouchableOpacity key={c.id} onPress={() => setCategoryId(c.id)} activeOpacity={0.7} style={{ width: '25%', padding: 4 }}>
              <View
                style={{
                  alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, borderRadius: 16,
                  backgroundColor: active ? colors.primarySoft : 'transparent',
                  borderWidth: 2, borderColor: active ? colors.primary : 'transparent',
                }}
              >
                <CatIcon category={c} size={40} />
                <Text numberOfLines={2} style={{ fontSize: 11, textAlign: 'center', marginTop: 6, color: active ? colors.primaryDark : colors.sub, fontWeight: active ? '700' : '500' }}>
                  {c.name}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
        {onAddCategory ? (
          <TouchableOpacity onPress={() => setCreating(true)} activeOpacity={0.7} style={{ width: '25%', padding: 4 }}>
            <View style={{ alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 }}>
              <View style={{ width: 40, height: 40, borderRadius: 15, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={22} color={colors.primary} />
              </View>
              <Text style={{ fontSize: 11, textAlign: 'center', marginTop: 6, color: colors.primary, fontWeight: '700' }}>New</Text>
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
        <View style={[ui.row, { marginTop: 16, padding: 10, borderRadius: 16, backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: colors.border }]}>
          <TouchableOpacity onPress={() => setViewing(true)} activeOpacity={0.8}>
            <Image source={{ uri: receiptUri }} style={{ width: 56, height: 72, borderRadius: 10, backgroundColor: colors.track }} />
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, marginLeft: 12 }} onPress={() => setViewing(true)}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Receipt photo</Text>
            <Text style={{ color: colors.primary, fontWeight: '600', marginTop: 2 }}>Tap to view</Text>
          </TouchableOpacity>
          <TouchableOpacity
            hitSlop={10}
            onPress={() =>
              Alert.alert('Remove receipt photo?', 'The expense stays; only the photo is removed.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => setReceiptUri(null) },
              ])
            }
          >
            <Ionicons name="trash-outline" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ) : !scan && onPickPhoto ? (
        <TouchableOpacity
          style={[ui.row, { marginTop: 14, alignSelf: 'center', padding: 6 }]}
          onPress={() =>
            Alert.alert('Attach receipt photo', '', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'From photos', onPress: async () => { const u = await onPickPhoto('library'); if (u) setReceiptUri(u); } },
              { text: 'Take photo', onPress: async () => { const u = await onPickPhoto('camera'); if (u) setReceiptUri(u); } },
            ])
          }
        >
          <Ionicons name="attach" size={18} color={colors.primary} />
          <Text style={{ color: colors.primary, fontWeight: '700', marginLeft: 4 }}>Attach receipt photo</Text>
        </TouchableOpacity>
      ) : null}

      {more ? (
        <>
          <Text style={ui.label}>Date</Text>
          <DateStepper value={date} onChange={setDate} />
          <Text style={ui.label}>Note</Text>
          <Input style={ui.input} value={note} onChangeText={setNote} placeholder="e.g. Meralco bill, Puregold run" placeholderTextColor={colors.muted} />
        </>
      ) : (
        <TouchableOpacity onPress={() => setMore(true)} style={[ui.row, { marginTop: 12, alignSelf: 'center', padding: 6 }]} hitSlop={8}>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>Today · add note or change date</Text>
          <Ionicons name="chevron-down" size={16} color={colors.sub} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      )}

      <TouchableOpacity style={[ui.btn, { marginTop: 20 }]} onPress={save} activeOpacity={0.85}>
        <Ionicons name="checkmark" size={20} color="#fff" style={{ marginRight: 6 }} />
        <Text style={ui.btnText}>{editing ? 'Save changes' : 'Save'}</Text>
      </TouchableOpacity>
      {editing && onDelete ? (
        <TouchableOpacity
          style={[ui.btnGhost, { marginTop: 10, backgroundColor: colors.dangerSoft, elevation: 0, shadowOpacity: 0 }]}
          onPress={() =>
            Alert.alert('Delete expense?', 'This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => { onDelete(initial.id); onClose(); } },
            ])
          }
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} style={{ marginRight: 6 }} />
          <Text style={[ui.btnGhostText, { color: colors.danger }]}>Delete</Text>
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

// Inline "new category" form used inside the expense sheet (e.g. "Dog 🐶").
function QuickCategory({ onCreate, onCancel }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🐶');
  const [budget, setBudget] = useState('');
  const [group, setGroup] = useState('needs');
  const create = () => {
    if (!name.trim()) return Alert.alert('Name needed', 'e.g. Dog, Gym, Baby');
    onCreate({ id: uid(), name: name.trim(), icon, group, planned: toNumber(budget) });
  };
  return (
    <View style={{ marginTop: 12, padding: 14, borderRadius: 18, backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: colors.primarySoft }}>
      <View style={ui.between}>
        <Text style={ui.h2}>New category</Text>
        <TouchableOpacity onPress={onCancel} hitSlop={10}>
          <Text style={{ color: colors.sub, fontWeight: '600' }}>Cancel</Text>
        </TouchableOpacity>
      </View>
      <View style={[ui.row, { marginTop: 12 }]}>
        <CatIcon category={{ icon, group }} size={46} />
        <Input
          style={[ui.input, { flex: 1, marginLeft: 10, backgroundColor: '#fff' }]}
          value={name}
          onChangeText={setName}
          placeholder="Name, e.g. Dog"
          placeholderTextColor={colors.muted}
          autoFocus
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} keyboardShouldPersistTaps="handled">
        {ICON_CHOICES.map((i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setIcon(i)}
            style={{
              width: 42, height: 42, borderRadius: 13, marginRight: 6, alignItems: 'center', justifyContent: 'center',
              backgroundColor: icon === i ? colors.primarySoft : '#fff', borderWidth: 2, borderColor: icon === i ? colors.primary : colors.track,
            }}
          >
            <Text style={{ fontSize: 20 }}>{i}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={[ui.row, { marginTop: 10, flexWrap: 'wrap' }]}>
        {Object.keys(GROUPS).map((g) => (
          <Chip key={g} label={GROUPS[g].label} active={group === g} color={GROUPS[g].color} onPress={() => setGroup(g)} />
        ))}
      </View>
      <View style={[ui.row, ui.input, { paddingVertical: 2, backgroundColor: '#fff' }]}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.muted, marginRight: 6 }}>₱</Text>
        <Input
          style={{ flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 }}
          value={budget}
          onChangeText={setBudget}
          keyboardType="decimal-pad"
          placeholder="Monthly budget (optional)"
          placeholderTextColor={colors.muted}
        />
      </View>
      <TouchableOpacity style={[ui.btn, { marginTop: 12, paddingVertical: 12 }]} onPress={create} activeOpacity={0.85}>
        <Text style={ui.btnText}>Add category</Text>
      </TouchableOpacity>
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
        <View style={[ui.row, { backgroundColor: 'rgba(15,23,42,0.92)', padding: 16, paddingBottom: insets.bottom + 16 }]}>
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

const scanBtn = {
  flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  paddingVertical: 12, borderRadius: 14, backgroundColor: colors.primarySoft,
};
const scanBtnText = { marginLeft: 8, color: colors.primaryDark, fontWeight: '700' };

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
        position: 'absolute', left: 16, right: 16, bottom,
        opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }}
    >
      <View style={[ui.row, { backgroundColor: colors.text, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 }]}>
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

export function MonthSwitcher({ label, onPrev, onNext, light }) {
  const fg = light ? '#fff' : colors.text;
  const bg = light ? 'rgba(255,255,255,0.16)' : colors.card;
  return (
    <View style={[ui.between, { backgroundColor: bg, borderRadius: 14, padding: 4 }]}>
      <TouchableOpacity onPress={onPrev} hitSlop={8} style={{ padding: 8 }}>
        <Ionicons name="chevron-back" size={18} color={fg} />
      </TouchableOpacity>
      <Text style={{ fontSize: 15, fontWeight: '700', color: fg }}>{label}</Text>
      <TouchableOpacity onPress={onNext} hitSlop={8} style={{ padding: 8 }}>
        <Ionicons name="chevron-forward" size={18} color={fg} />
      </TouchableOpacity>
    </View>
  );
}
