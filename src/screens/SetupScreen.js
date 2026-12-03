import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { KeyboardSafeView, KeyboardScrollView, Input } from '../keyboard';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ui } from '../theme';
import { buildPlan, buildMoveIn } from '../defaults';
import { peso, toNumber } from '../utils';
import { CatIcon, Segmented } from '../components';

// Three quick questions → a complete plan. Everything can be changed later in Plan.
export default function SetupScreen({ data, onFinish }) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [pay, setPay] = useState('');
  const [freq, setFreq] = useState(data.payFrequency || 'semi-monthly');
  const [rent, setRent] = useState('');
  const [bills, setBills] = useState('');

  const payN = toNumber(pay);
  const rentN = toNumber(rent);
  const billsN = toNumber(bills);
  const plan = buildPlan(payN, rentN, billsN);

  // Keep the payday ticks and account names the user already set up.
  const keep = {};
  (data.categories || []).forEach((c) => (keep[c.id] = c));
  const merged = plan.map((c) => (keep[c.id] ? { ...c, payday: keep[c.id].payday, account: keep[c.id].account } : c));

  const finish = () =>
    onFinish({
      ...data,
      setupDone: true,
      income: payN,
      payFrequency: freq,
      categories: merged,
      moveIn: data.moveIn && data.moveIn.some((i) => i.paid) ? data.moveIn : buildMoveIn(rentN),
    });

  const skip = () => onFinish({ ...data, setupDone: true });

  const canNext = step === 0 || (step === 1 && payN > 0) || (step === 2 && rentN + billsN < payN) || step === 3;

  return (
    <KeyboardSafeView style={{ backgroundColor: colors.bg }}>
      <KeyboardScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 16, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
        <View style={[ui.between, { marginBottom: 36 }]}>
          <View style={ui.row}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ width: i === step ? 22 : 6, height: 6, borderRadius: 3, marginRight: 6, backgroundColor: i <= step ? colors.text : colors.border }} />
            ))}
          </View>
          {step < 3 ? (
            <TouchableOpacity onPress={skip} hitSlop={10}>
              <Text style={{ color: colors.muted, fontWeight: '600' }}>Skip</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {step === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 72 }}>💰</Text>
            <Text style={[ui.title, { textAlign: 'center', marginTop: 18 }]}>Plan your money{'\n'}in 1 minute</Text>
            <Text style={[ui.sub, { textAlign: 'center', marginTop: 10 }]}>3 questions. That's it.</Text>
          </View>
        ) : null}

        {step === 1 ? (
          <Question emoji="💵" title="Monthly take-home pay">
            <BigMoney value={pay} onChange={setPay} placeholder="25,000" />
            <View style={{ marginTop: 24 }}>
              <Segmented
                options={[
                  { key: 'semi-monthly', label: 'Twice a month' },
                  { key: 'monthly', label: 'Monthly' },
                ]}
                value={freq}
                onChange={setFreq}
              />
            </View>
          </Question>
        ) : null}

        {step === 2 ? (
          <Question emoji="🏠" title="Rent and bills">
            <MoneyField emoji="🏠" value={rent} onChange={setRent} placeholder="Rent" />
            <MoneyField emoji="💡" value={bills} onChange={setBills} placeholder="Bills" />
            {rentN + billsN >= payN && payN > 0 ? (
              <Text style={{ color: colors.danger, marginTop: 12, fontWeight: '600' }}>More than your pay of {peso(payN)}</Text>
            ) : null}
          </Question>
        ) : null}

        {step === 3 ? (
          <Question emoji="✨" title="Your plan">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
              {merged.map((c) => (
                <View key={c.id} style={{ width: '50%', padding: 5 }}>
                  <View style={[ui.row, { backgroundColor: colors.card, borderRadius: 18, padding: 10 }]}>
                    <CatIcon category={c} size={34} />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>{c.name}</Text>
                      <Text style={{ fontWeight: '800', color: colors.text }}>{peso(c.planned)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </Question>
        ) : null}

        <View style={[ui.row, { marginTop: 24 }]}>
          {step > 0 ? (
            <TouchableOpacity onPress={() => setStep(step - 1)} style={[ui.btnGhost, { width: 56, marginRight: 10 }]}>
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            disabled={!canNext}
            onPress={() => (step === 3 ? finish() : setStep(step + 1))}
            style={[ui.btn, { flex: 1, opacity: canNext ? 1 : 0.3 }]}
            activeOpacity={0.85}
          >
            <Text style={ui.btnText}>{step === 0 ? 'Start' : step === 3 ? 'Done' : 'Next'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardScrollView>
    </KeyboardSafeView>
  );
}

function Question({ emoji, title, children }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 40 }}>{emoji}</Text>
      <Text style={[ui.title, { fontSize: 26, marginTop: 10, marginBottom: 16 }]}>{title}</Text>
      {children}
    </View>
  );
}

function BigMoney({ value, onChange, placeholder }) {
  return (
    <View style={[ui.row, { borderBottomWidth: 2, borderBottomColor: colors.text, paddingBottom: 6, marginTop: 12 }]}>
      <Text style={{ fontSize: 34, fontWeight: '600', color: colors.muted, marginRight: 8 }}>₱</Text>
      <Input
        style={{ flex: 1, fontSize: 42, fontWeight: '800', color: colors.text, padding: 0, letterSpacing: -1 }}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.border}
        autoFocus
      />
    </View>
  );
}

function MoneyField({ emoji, value, onChange, placeholder }) {
  return (
    <View style={[ui.row, { backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 16, marginBottom: 10 }]}>
      <Text style={{ fontSize: 22, marginRight: 12 }}>{emoji}</Text>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.muted, marginRight: 4 }}>₱</Text>
      <Input
        style={{ flex: 1, fontSize: 20, fontWeight: '700', color: colors.text, paddingVertical: 16 }}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
      />
    </View>
  );
}
