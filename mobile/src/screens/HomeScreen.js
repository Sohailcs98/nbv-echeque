// Screen 1 — Home: balance, money set aside, quick actions and recent E-Cheques.
import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, vuv, shadow } from '../theme';
import { Avatar, Pill, SectionTitle, ProgressBar } from '../components/ui';
import { COMPANY, STATUS } from '../data';

export default function HomeScreen({ account, payAfter, cheques, onNewCheque, onApprovals, onScan }) {
  const total = account.available + account.reserved;
  const awaiting = cheques.filter((c) => c.status === 'awaiting').length;

  const actions = [
    { icon: 'add', label: 'New\nE-Cheque', onPress: onNewCheque },
    { icon: 'scan-outline', label: 'Approvals', onPress: onApprovals, badge: awaiting },
    { icon: 'qr-code-outline', label: 'Scan\n& Pay', onPress: onScan },
    { icon: 'trending-up', label: 'PayAfter', onPress: onScan },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.header}>
        <View style={st.headRow}>
          <View style={st.logo}>
            <Text style={st.logoText}>NBV</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={st.hello}>Good morning</Text>
            <Text style={st.company}>{COMPANY.name}</Text>
          </View>
          <View style={st.bell}>
            <Ionicons name="notifications-outline" size={22} color={C.white} />
          </View>
        </View>

        <View style={st.balance}>
          <Text style={st.balLabel}>Available balance</Text>
          <Text style={st.balValue}>{vuv(account.available)}</Text>
          <View style={st.reservedRow}>
            <Ionicons name="lock-closed" size={14} color={C.turq} />
            <Text style={st.reservedText}>{vuv(account.reserved)} set aside for E-Cheques</Text>
          </View>
          <View style={{ marginTop: 12 }}>
            <ProgressBar value={account.available / total} color={C.white} track="rgba(45,212,191,0.85)" />
          </View>
        </View>
      </View>

      <View style={st.actions}>
        {actions.map((a) => (
          <Pressable key={a.label} onPress={a.onPress} style={({ pressed }) => [st.action, pressed && { opacity: 0.7 }]}>
            <View style={st.actionIcon}>
              <Ionicons name={a.icon} size={26} color={C.royal} />
              {a.badge ? (
                <View style={st.badge}>
                  <Text style={st.badgeText}>{a.badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={st.actionLabel}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        <View style={st.payAfter}>
          <Ionicons name="trending-up" size={22} color={C.turqDark} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={st.paTitle}>PayAfter limit · Proposed</Text>
            <Text style={st.paText}>
              {vuv(payAfter.limit - payAfter.used)} available of {vuv(payAfter.limit)}
            </Text>
          </View>
        </View>

        <SectionTitle title="Recent E-Cheques" right={`${cheques.length} total`} />
        <View style={st.list}>
          {cheques.map((c, i) => {
            const status = STATUS[c.status] || STATUS.reserved;
            return (
              <View key={c.id} style={[st.item, i === cheques.length - 1 && { borderBottomWidth: 0 }]}>
                <Avatar initials={c.initials} color={c.color} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.itemName} numberOfLines={1}>
                    {c.payee}
                  </Text>
                  <Text style={st.itemSub}>
                    {c.id.slice(-6)} · {c.date}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={st.itemAmt}>{vuv(c.amount)}</Text>
                  <View style={{ marginTop: 5 }}>
                    <Pill label={status.label} kind={status.kind} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
        <Text style={st.demo}>Demo app · sample data only · no real money moves</Text>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  header: {
    backgroundColor: C.navy2,
    paddingTop: 12,
    paddingBottom: 24,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 44, height: 44, borderRadius: 13, backgroundColor: C.turq, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: C.white, fontWeight: '900', fontSize: 13 },
  hello: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  company: { color: C.white, fontSize: 17, fontWeight: '700' },
  bell: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  balance: {
    marginTop: 20,
    padding: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  balLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  balValue: { color: C.white, fontSize: 32, fontWeight: '800', marginTop: 4, letterSpacing: -0.5 },
  reservedRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  reservedText: { color: '#BFF5EC', fontSize: 13, marginLeft: 6 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 20 },
  action: { width: '23%', alignItems: 'center' },
  actionIcon: { width: 60, height: 60, borderRadius: 19, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  actionLabel: { marginTop: 8, fontSize: 12.5, fontWeight: '600', color: '#33405A', textAlign: 'center' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: { color: C.white, fontSize: 12, fontWeight: '800' },
  payAfter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#E9FBF8',
    borderWidth: 1,
    borderColor: '#BDEFE6',
  },
  paTitle: { fontSize: 14, fontWeight: '700', color: '#0E7C70' },
  paText: { fontSize: 13, color: '#3F8F85', marginTop: 2 },
  list: { backgroundColor: C.white, borderRadius: 20, paddingVertical: 4, ...shadow },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F8',
  },
  itemName: { fontSize: 15, fontWeight: '700', color: C.ink },
  itemSub: { fontSize: 12.5, color: '#7A869C', marginTop: 2 },
  itemAmt: { fontSize: 14.5, fontWeight: '700', color: C.ink },
  demo: { textAlign: 'center', color: C.faint, fontSize: 12, marginTop: 18 },
});
