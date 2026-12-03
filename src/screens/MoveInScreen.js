import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { KeyboardScrollView, Input } from '../keyboard';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme';
import { peso, toNumber, uid } from '../utils';
import { Ring, SheetModal, ScreenHeader, AmountInput, EmptyState } from '../components';

export default function MoveInScreen({ data, update, onBack }) {
  const [editing, setEditing] = useState(null);
  const [savedText, setSavedText] = useState(data.moveInSaved ? String(data.moveInSaved) : '');

  const items = data.moveIn || [];
  const total = items.reduce((s, i) => s + i.amount, 0);
  const paid = items.filter((i) => i.paid).reduce((s, i) => s + i.amount, 0);
  const saved = data.moveInSaved || 0;
  const covered = Math.min(paid + saved, total);
  const stillNeeded = Math.max(total - paid - saved, 0);

  const monthlySavings = data.categories.filter((c) => c.group === 'savings').reduce((s, c) => s + (c.planned || 0), 0);
  const monthsToGo = monthlySavings > 0 ? Math.ceil(stillNeeded / monthlySavings) : null;

  const toggle = (id) => update((d) => ({ ...d, moveIn: d.moveIn.map((i) => (i.id === id ? { ...i, paid: !i.paid } : i)) }));

  const saveItem = (item) =>
    update((d) => {
      const exists = d.moveIn.some((i) => i.id === item.id);
      return { ...d, moveIn: exists ? d.moveIn.map((i) => (i.id === item.id ? item : i)) : [...d.moveIn, item] };
    });

  const deleteItem = (id) => {
    update((d) => ({ ...d, moveIn: d.moveIn.filter((i) => i.id !== id) }));
    setEditing(null);
  };

  const sorted = [...items.filter((i) => !i.paid), ...items.filter((i) => i.paid)];

  return (
    <View style={ui.screen}>
      <ScreenHeader
        title="Move-in"
        onBack={onBack}
        right={
          <TouchableOpacity onPress={() => setEditing({})} hitSlop={12} accessibilityLabel="Add item">
            <Ionicons name="add" size={28} color={colors.text} />
          </TouchableOpacity>
        }
      />
      <KeyboardScrollView contentContainerStyle={ui.content} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginBottom: 22 }}>
          <Ring size={188} stroke={12} value={covered} max={total} color={stillNeeded > 0 ? colors.primary : colors.good}>
            {stillNeeded > 0 ? (
              <>
                <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.8 }} numberOfLines={1} adjustsFontSizeToFit>
                  {peso(stillNeeded)}
                </Text>
                <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>to go</Text>
              </>
            ) : (
              <Text style={{ fontSize: 44 }}>🎉</Text>
            )}
          </Ring>
          {stillNeeded > 0 && monthsToGo ? (
            <Text style={{ marginTop: 14, color: colors.sub, fontWeight: '600' }}>
              ~{monthsToGo} month{monthsToGo === 1 ? '' : 's'} of saving
            </Text>
          ) : null}
        </View>

        <View style={[ui.card, ui.row, { paddingVertical: 8 }]}>
          <Text style={{ fontSize: 20 }}>🐷</Text>
          <Text style={{ flex: 1, marginLeft: 12, fontWeight: '600', color: colors.text }}>Saved</Text>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.muted, marginRight: 4 }}>₱</Text>
          <Input
            style={{ minWidth: 90, textAlign: 'right', fontSize: 18, fontWeight: '800', color: colors.text, paddingVertical: 10 }}
            keyboardType="decimal-pad"
            value={savedText}
            onChangeText={(t) => {
              setSavedText(t);
              update((d) => ({ ...d, moveInSaved: toNumber(t) }));
            }}
            placeholder="0"
            placeholderTextColor={colors.muted}
          />
        </View>

        {items.length === 0 ? (
          <EmptyState icon="cube-outline" title="No items" text="Tap + to add one" />
        ) : (
          <View style={[ui.card, { paddingVertical: 4 }]}>
            {sorted.map((i, idx) => (
              <View key={i.id} style={[ui.row, { paddingVertical: 13, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.track }]}>
                <TouchableOpacity onPress={() => toggle(i.id)} hitSlop={10} style={{ marginRight: 14 }}>
                  <View
                    style={{
                      width: 26, height: 26, borderRadius: 13, borderWidth: 2,
                      borderColor: i.paid ? colors.good : colors.border,
                      backgroundColor: i.paid ? colors.good : 'transparent',
                      alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {i.paid ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
                  </View>
                </TouchableOpacity>
                <TouchableOpacity style={[ui.between, { flex: 1 }]} onPress={() => setEditing(i)} activeOpacity={0.6}>
                  <Text
                    style={{ flex: 1, fontSize: 15, paddingRight: 8, color: i.paid ? colors.muted : colors.text, textDecorationLine: i.paid ? 'line-through' : 'none' }}
                    numberOfLines={1}
                  >
                    {i.name}
                  </Text>
                  <Text style={{ fontWeight: '700', color: i.paid ? colors.muted : colors.text }}>{peso(i.amount)}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <ItemModal visible={!!editing} item={editing} onClose={() => setEditing(null)} onSave={saveItem} onDelete={deleteItem} />
      </KeyboardScrollView>
    </View>
  );
}

function ItemModal({ visible, item, onClose, onSave, onDelete }) {
  const isNew = !item || !item.id;
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (visible) {
      setName((item && item.name) || '');
      setAmount(item && item.amount ? String(item.amount) : '');
    }
  }, [visible]);

  const save = () => {
    if (!name.trim()) return Alert.alert('What is it?');
    onSave({ id: isNew ? uid() : item.id, name: name.trim(), amount: toNumber(amount), paid: isNew ? false : item.paid });
    onClose();
  };

  return (
    <SheetModal visible={visible} onClose={onClose} title={isNew ? 'New item' : 'Edit'}>
      <AmountInput value={amount} onChangeText={setAmount} autoFocus={isNew} />
      <Input style={ui.input} value={name} onChangeText={setName} placeholder="e.g. Curtains" placeholderTextColor={colors.muted} />
      <TouchableOpacity style={[ui.btn, { marginTop: 20 }]} onPress={save} activeOpacity={0.85}>
        <Text style={ui.btnText}>Save</Text>
      </TouchableOpacity>
      {!isNew ? (
        <TouchableOpacity style={{ alignItems: 'center', paddingVertical: 14 }} onPress={() => onDelete(item.id)}>
          <Text style={{ color: colors.danger, fontWeight: '600' }}>Remove</Text>
        </TouchableOpacity>
      ) : null}
    </SheetModal>
  );
}
