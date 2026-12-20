// Screen 4 — Confirmation: money set aside (E-Cheque) or payment complete (shop QR).
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, vuv } from '../theme';
import { Card, PrimaryButton, InfoRow, ProgressBar } from '../components/ui';

export default function ConfirmScreen({ result, onDone }) {
  const isQr = result.kind === 'qr';
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={st.hero}>
        <View style={st.ring}>
          <View style={st.circle}>
            <Ionicons name="checkmark" size={56} color={C.white} />
          </View>
        </View>
        <Text style={st.title}>{isQr ? 'Payment complete' : 'E-Cheque issued'}</Text>
        <Text style={st.sub}>{isQr ? 'The shop can hand over the goods now' : 'All 3 checks passed'}</Text>
        <Text style={st.amount}>{vuv(result.amount)}</Text>
      </View>

      <Card style={st.setAside}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name={isQr ? 'receipt-outline' : 'lock-closed'} size={18} color="#0E7C70" />
          <Text style={st.setAsideTitle}>{isQr ? 'PAID receipt sent to the shop' : 'Money set aside'}</Text>
        </View>
        <View style={{ marginTop: 10 }}>
          <ProgressBar value={1} color={C.turqDark} track="#CDEFE9" />
        </View>
        <Text style={st.setAsideSub}>
          {isQr
            ? result.source === 'payafter'
              ? 'Paid with PayAfter. Repay NBV by the agreed due date.'
              : 'Paid from your account.'
            : `Paid to ${result.payee} on ${result.date}. It cannot bounce.`}
        </Text>
      </Card>

      <Card style={{ marginTop: 14, paddingVertical: 4 }}>
        <InfoRow label="Reference" value={result.id} />
        <InfoRow label={isQr ? 'Shop' : 'Payee'} value={result.payee} />
        <InfoRow label={isQr ? 'Invoice' : 'For'} value={result.ref} />
        <InfoRow label={isQr ? 'Date' : 'Payment date'} value={result.date} />
        <InfoRow label="Verified by" value="Face · SMS · Signature" />
      </Card>

      <PrimaryButton title="Back to home" icon="home-outline" onPress={onDone} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: 30, paddingBottom: 10 },
  ring: { width: 132, height: 132, borderRadius: 66, backgroundColor: 'rgba(16,185,129,0.12)', alignItems: 'center', justifyContent: 'center' },
  circle: { width: 100, height: 100, borderRadius: 50, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: C.ink, marginTop: 18 },
  sub: { fontSize: 14, color: '#7A869C', marginTop: 4 },
  amount: { fontSize: 38, fontWeight: '800', color: C.ink, marginTop: 14, letterSpacing: -0.5 },
  setAside: { marginTop: 16, backgroundColor: '#E9FBF8', borderWidth: 1, borderColor: '#BDEFE6', shadowOpacity: 0 },
  setAsideTitle: { fontSize: 15, fontWeight: '700', color: '#0E7C70', marginLeft: 8 },
  setAsideSub: { fontSize: 13, color: '#3F8F85', marginTop: 10 },
});
