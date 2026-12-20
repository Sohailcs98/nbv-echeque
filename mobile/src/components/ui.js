// Small building blocks used across the screens.
import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, shadow } from '../theme';

export function TopBar({ title, onBack, right, dark }) {
  const color = dark ? C.white : C.ink;
  return (
    <View style={s.topBar}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} style={s.topBtn} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={26} color={color} />
        </Pressable>
      ) : (
        <View style={s.topBtn} />
      )}
      <Text style={[s.topTitle, { color }]}>{title}</Text>
      <View style={[s.topBtn, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function PrimaryButton({ title, onPress, disabled, icon, busy, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [s.btn, (disabled || busy) && s.btnOff, pressed && { opacity: 0.85 }, style]}
      accessibilityRole="button"
    >
      {busy ? (
        <ActivityIndicator color={C.white} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={C.white} style={{ marginRight: 8 }} /> : null}
          <Text style={s.btnText}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function GhostButton({ title, onPress, icon, style, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.ghost, disabled && { opacity: 0.4 }, pressed && { opacity: 0.7 }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={C.royal} style={{ marginRight: 6 }} /> : null}
      <Text style={s.ghostText}>{title}</Text>
    </Pressable>
  );
}

const PILL = {
  blue: [C.blueBg, C.royal],
  amber: ['#FFF3DC', C.amber],
  violet: [C.violetBg, C.violet],
  green: [C.greenBg, C.greenDark],
  grey: ['#EEF1F6', '#6B7790'],
  turq: ['#DDF7F3', C.turqDark],
};

export function Pill({ label, kind = 'grey' }) {
  const [bg, fg] = PILL[kind] || PILL.grey;
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={[s.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Avatar({ initials, color = C.royal, size = 40 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.white, fontWeight: '800', fontSize: size * 0.36 }}>{initials}</Text>
    </View>
  );
}

export function SectionTitle({ title, right }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionText}>{title}</Text>
      {right ? <Text style={s.sectionRight}>{right}</Text> : null}
    </View>
  );
}

export function InfoRow({ label, value }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ value = 0, color = C.royal, track = C.line, height = 8 }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color }} />
    </View>
  );
}

export function Notice({ icon = 'information-circle-outline', text, kind = 'blue' }) {
  const map = { blue: [C.blueBg, C.royal], amber: [C.amberBg, C.amber], green: [C.greenBg, C.greenDark] };
  const [bg, fg] = map[kind] || map.blue;
  return (
    <View style={[s.notice, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8, marginTop: 1 }} />
      <Text style={[s.noticeText, { color: fg }]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  topBtn: { width: 44 },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  card: { backgroundColor: C.white, borderRadius: 20, padding: 16, ...shadow },
  btn: {
    height: 56,
    borderRadius: 18,
    backgroundColor: C.royal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  btnOff: { backgroundColor: '#A9B8D9' },
  btnText: { color: C.white, fontSize: 17, fontWeight: '700' },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: C.blueBg,
  },
  ghostText: { color: C.royal, fontWeight: '700', fontSize: 15 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 10 },
  sectionText: { fontSize: 17, fontWeight: '700', color: C.ink },
  sectionRight: { fontSize: 13, fontWeight: '600', color: C.royal },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EAEFF6' },
  rowLabel: { color: C.muted, fontSize: 14.5 },
  rowValue: { color: C.ink, fontSize: 14.5, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  notice: { flexDirection: 'row', borderRadius: 14, padding: 12, alignItems: 'flex-start' },
  noticeText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '500' },
});
