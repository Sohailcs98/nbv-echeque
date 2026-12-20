// Screen 5 — Scan & Pay: scan a shop's QR code, choose account or PayAfter, then go to the 3-step check.
import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { C, vuv, formatDate } from '../theme';
import { TopBar, Card, PrimaryButton, GhostButton, Avatar, Pill, Notice } from '../components/ui';
import { DEMO_QR, parseQr, initialsOf } from '../data';

export default function QrPayScreen({ account, payAfter, onBack, onSubmit }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(null);
  const [locked, setLocked] = useState(false);
  const [source, setSource] = useState('account');

  const payAfterLeft = payAfter.limit - payAfter.used;

  function handleScan({ data }) {
    if (locked) return;
    setLocked(true);
    const parsed = parseQr(data);
    if (parsed) {
      setScanned(parsed);
    } else {
      Alert.alert('Not an E-Cheque code', 'This QR code is not from an E-Cheque shop. Try another code.', [
        { text: 'OK', onPress: () => setLocked(false) },
      ]);
    }
  }

  function reset() {
    setScanned(null);
    setLocked(false);
    setSource('account');
  }

  // ---------- Review the payment ----------
  if (scanned) {
    const enoughAccount = scanned.amount <= account.available;
    const enoughPayAfter = scanned.amount <= payAfterLeft;
    const ready = source === 'account' ? enoughAccount : enoughPayAfter;
    const initials = initialsOf(scanned.merchant) || 'SH';

    const Option = ({ id, icon, title, sub, ok }) => (
      <Pressable onPress={() => setSource(id)} style={[st.option, source === id && st.optionOn]}>
        <Ionicons name={icon} size={24} color={source === id ? C.royal : C.faint} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={st.optTitle}>{title}</Text>
          <Text style={[st.optSub, !ok && { color: C.red }]}>{ok ? sub : 'Not enough for this payment'}</Text>
        </View>
        <View style={[st.radio, source === id && st.radioOn]} />
      </Pressable>
    );

    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <TopBar title="Pay Shop" onBack={reset} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar initials={initials} color={C.turqDark} size={48} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.merchant}>{scanned.merchant}</Text>
              <Text style={st.merchantSub}>E-Cheque shop · Invoice {scanned.ref}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={C.green} />
          </Card>

          <Text style={st.amount}>{vuv(scanned.amount)}</Text>
          {scanned.items ? <Text style={st.items}>{scanned.items}</Text> : null}

          <Text style={st.label}>Pay from</Text>
          <Option id="account" icon="wallet-outline" title="Business account" sub={`${vuv(account.available)} available`} ok={enoughAccount} />
          <Option id="payafter" icon="trending-up" title="PayAfter (proposed)" sub={`${vuv(payAfterLeft)} of limit available`} ok={enoughPayAfter} />

          {source === 'payafter' ? (
            <View style={{ marginTop: 12 }}>
              <Notice
                kind="amber"
                icon="information-circle-outline"
                text="PayAfter is a proposed NBV lending feature. NBV pays the shop now; you repay NBV by the agreed due date. Any charge is shown before you confirm."
              />
            </View>
          ) : null}

          <PrimaryButton
            title="Continue to 3-step check"
            icon="arrow-forward"
            disabled={!ready}
            onPress={() =>
              onSubmit({
                kind: 'qr',
                payee: scanned.merchant,
                initials,
                color: C.turqDark,
                amount: scanned.amount,
                ref: scanned.ref,
                date: formatDate(new Date()),
                source,
              })
            }
            style={{ marginTop: 22 }}
          />
          <GhostButton title="Scan a different code" icon="scan-outline" onPress={reset} style={{ marginTop: 12 }} />
        </ScrollView>
      </View>
    );
  }

  // ---------- Camera / permission ----------
  return (
    <View style={{ flex: 1, backgroundColor: '#05070C' }}>
      <TopBar title="Scan to Pay" onBack={onBack} dark />
      <View style={st.cameraWrap}>
        {permission && permission.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={locked ? undefined : handleScan}
          />
        ) : (
          <View style={st.noCam}>
            <Ionicons name="camera-outline" size={48} color="#AFC0E0" />
            <Text style={st.noCamText}>Allow the camera to scan the shop's QR code.</Text>
            {permission ? <GhostButton title="Allow camera" icon="camera" onPress={requestPermission} style={{ marginTop: 14 }} /> : null}
          </View>
        )}
        <View style={st.frame} pointerEvents="none">
          <View style={[st.corner, st.tl]} />
          <View style={[st.corner, st.tr]} />
          <View style={[st.corner, st.bl]} />
          <View style={[st.corner, st.br]} />
        </View>
      </View>
      <View style={st.bottom}>
        <Text style={st.hint}>Point your camera at the QR code on the shop's terminal or sticker.</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 10 }}>
          <Pill label="No surcharge at the counter" kind="turq" />
        </View>
        <GhostButton title="Use a demo QR code" icon="flask-outline" onPress={() => setScanned(DEMO_QR)} style={{ marginTop: 16 }} />
      </View>
    </View>
  );
}

const FRAME = 240;
const st = StyleSheet.create({
  cameraWrap: {
    flex: 1,
    margin: 16,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#1A2236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noCam: { alignItems: 'center', padding: 24 },
  noCamText: { color: '#AFC0E0', fontSize: 15, textAlign: 'center', marginTop: 12 },
  frame: { position: 'absolute', width: FRAME, height: FRAME },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: C.turq },
  tl: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 16 },
  tr: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 16 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 16 },
  br: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 16 },
  bottom: { backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 34 },
  hint: { textAlign: 'center', color: C.muted, fontSize: 14.5, lineHeight: 20 },
  merchant: { fontSize: 16, fontWeight: '700', color: C.ink },
  merchantSub: { fontSize: 12.5, color: '#7A869C', marginTop: 2 },
  amount: { textAlign: 'center', fontSize: 38, fontWeight: '800', color: C.ink, marginTop: 24, letterSpacing: -0.5 },
  items: { textAlign: 'center', fontSize: 14, color: '#7A869C', marginTop: 4 },
  label: { fontSize: 12.5, fontWeight: '700', color: '#7A869C', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 24, marginBottom: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: C.white,
    borderWidth: 1.5,
    borderColor: C.line,
    marginBottom: 10,
  },
  optionOn: { borderColor: C.royal, backgroundColor: '#F3F7FF' },
  optTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  optSub: { fontSize: 12.5, color: '#7A869C', marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#CBD5E6' },
  radioOn: { borderWidth: 7, borderColor: C.royal },
});
