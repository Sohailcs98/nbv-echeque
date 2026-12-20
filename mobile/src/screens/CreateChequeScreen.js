// Screen 2 — Write an E-Cheque: payee, amount, reference, payment date.
// The balance is checked live: an E-Cheque can only be sent if the money is there.
import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, vuv, group, formatDate, addDays } from '../theme';
import { TopBar, Card, PrimaryButton, Avatar, Notice } from '../components/ui';
import { PAYEES } from '../data';

const DATE_OPTIONS = [
  { label: 'Today', days: 0 },
  { label: 'In 7 days', days: 7 },
  { label: 'In 30 days', days: 30 },
];

export default function CreateChequeScreen({ account, onBack, onSubmit }) {
  const [payee, setPayee] = useState(null);
  const [picking, setPicking] = useState(false);
  const [amountText, setAmountText] = useState('');
  const [reference, setReference] = useState('');
  const [dateIdx, setDateIdx] = useState(0);

  const amount = parseInt(amountText || '0', 10);
  const enough = amount > 0 && amount <= account.available;
  const date = useMemo(() => formatDate(addDays(DATE_OPTIONS[dateIdx].days)), [dateIdx]);
  const ready = payee && enough && reference.trim().length > 0;

  const submit = () => {
    onSubmit({
      kind: 'cheque',
      payee: payee.name,
      initials: payee.initials,
      color: payee.color,
      amount,
      ref: reference.trim(),
      date,
      postDated: DATE_OPTIONS[dateIdx].days > 0,
      source: 'account',
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title="New E-Cheque" onBack={onBack} right={<Text style={st.step}>1 / 3</Text>} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={st.label}>Pay to</Text>
        <Pressable onPress={() => setPicking(!picking)}>
          <Card style={st.field}>
            {payee ? (
              <>
                <Avatar initials={payee.initials} color={payee.color} size={38} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.payeeName}>{payee.name}</Text>
                  <Text style={st.payeeSub}>{payee.account} · Verified payee</Text>
                </View>
              </>
            ) : (
              <Text style={[st.placeholder, { flex: 1 }]}>Choose who to pay</Text>
            )}
            <Ionicons name={picking ? 'chevron-up' : 'chevron-down'} size={20} color={C.faint} />
          </Card>
        </Pressable>
        {picking ? (
          <Card style={{ marginTop: 8, paddingVertical: 4 }}>
            {PAYEES.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => {
                  setPayee(p);
                  setPicking(false);
                }}
                style={({ pressed }) => [st.option, pressed && { backgroundColor: C.bg }]}
              >
                <Avatar initials={p.initials} color={p.color} size={34} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.payeeName}>{p.name}</Text>
                  <Text style={st.payeeSub}>{p.account}</Text>
                </View>
                {payee && payee.id === p.id ? <Ionicons name="checkmark-circle" size={22} color={C.royal} /> : null}
              </Pressable>
            ))}
          </Card>
        ) : null}

        <Text style={st.label}>Amount</Text>
        <Card style={[st.field, amount > 0 && { borderColor: enough ? C.royal : C.red, borderWidth: 1.5 }]}>
          <Text style={st.currency}>VUV</Text>
          <TextInput
            value={amountText ? group(amountText) : ''}
            onChangeText={(t) => setAmountText(t.replace(/[^0-9]/g, '').slice(0, 10))}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor="#B6C0D2"
            style={st.amountInput}
            accessibilityLabel="Amount in vatu"
          />
        </Card>
        {amount > 0 ? (
          enough ? (
            <View style={st.check}>
              <Ionicons name="checkmark-circle" size={16} color={C.greenDark} />
              <Text style={[st.checkText, { color: C.greenDark }]}>Enough money · {vuv(account.available)} available</Text>
            </View>
          ) : (
            <View style={st.check}>
              <Ionicons name="close-circle" size={16} color={C.red} />
              <Text style={[st.checkText, { color: C.red }]}>Not enough money. No funds, no send.</Text>
            </View>
          )
        ) : null}

        <Text style={st.label}>What is it for?</Text>
        <Card style={st.field}>
          <TextInput
            value={reference}
            onChangeText={setReference}
            placeholder="e.g. INV-2291 Diesel supply"
            placeholderTextColor="#B6C0D2"
            style={st.textInput}
            maxLength={40}
          />
        </Card>

        <Text style={st.label}>Payment date</Text>
        <View style={st.dates}>
          {DATE_OPTIONS.map((o, i) => (
            <Pressable key={o.label} onPress={() => setDateIdx(i)} style={[st.dateChip, dateIdx === i && st.dateChipOn]}>
              <Text style={[st.dateText, dateIdx === i && { color: C.royal }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={st.check}>
          <Ionicons name="calendar-outline" size={16} color={C.muted} />
          <Text style={[st.checkText, { color: C.muted }]}>
            Pays out on {date}
            {DATE_OPTIONS[dateIdx].days > 0 ? ' (post-dated)' : ''}
          </Text>
        </View>

        <View style={{ marginTop: 20 }}>
          <Notice icon="lock-closed-outline" text="When approved, this money is set aside straight away, so the E-Cheque cannot bounce." />
        </View>

        <PrimaryButton title="Continue to approval" icon="arrow-forward" onPress={submit} disabled={!ready} style={{ marginTop: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  step: { fontSize: 13, fontWeight: '700', color: C.royal },
  label: { fontSize: 12.5, fontWeight: '700', color: '#7A869C', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 18, marginBottom: 8 },
  field: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderWidth: 1, borderColor: 'transparent' },
  placeholder: { color: '#9AA5B8', fontSize: 16 },
  payeeName: { fontSize: 15, fontWeight: '700', color: C.ink },
  payeeSub: { fontSize: 12.5, color: '#7A869C', marginTop: 2 },
  option: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12 },
  currency: { fontSize: 18, fontWeight: '700', color: '#7A869C', marginRight: 10 },
  amountInput: { flex: 1, fontSize: 32, fontWeight: '800', color: C.ink, paddingVertical: 2 },
  textInput: { flex: 1, fontSize: 16, color: C.ink, paddingVertical: 4 },
  check: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  checkText: { fontSize: 13.5, fontWeight: '600', marginLeft: 6 },
  dates: { flexDirection: 'row', gap: 8 },
  dateChip: { flex: 1, paddingVertical: 12, borderRadius: 14, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, alignItems: 'center' },
  dateChipOn: { borderColor: C.royal, backgroundColor: '#F3F7FF' },
  dateText: { fontSize: 14, fontWeight: '700', color: C.muted },
});
