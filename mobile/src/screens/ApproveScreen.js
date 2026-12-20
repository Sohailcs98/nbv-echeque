// Screen 3 — 3-step check: face scan, SMS code, finger signature.
// Face scan uses the phone's own Face ID / fingerprint through expo-local-authentication.
// The SMS code is simulated in this demo; the real app sends it from the server through an SMS provider.
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import { C, vuv } from '../theme';
import { TopBar, Card, PrimaryButton, GhostButton, Pill, Notice } from '../components/ui';
import SignaturePad from '../components/SignaturePad';
import { COMPANY } from '../data';

function StepHeader({ n, title, sub, done, locked }) {
  return (
    <View style={st.stepHead}>
      <View style={[st.stepNum, done && { backgroundColor: C.green }, locked && { backgroundColor: '#C3CCDC' }]}>
        {done ? <Ionicons name="checkmark" size={18} color={C.white} /> : <Text style={st.stepNumText}>{n}</Text>}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={st.stepTitle}>{title}</Text>
        <Text style={st.stepSub}>{sub}</Text>
      </View>
      {done ? <Pill label="Done" kind="green" /> : null}
    </View>
  );
}

export default function ApproveScreen({ pending, onBack, onApproved }) {
  const [faceOk, setFaceOk] = useState(false);
  const [faceBusy, setFaceBusy] = useState(false);

  const [code, setCode] = useState(null); // the code "sent" by SMS
  const [entered, setEntered] = useState('');
  const [smsOk, setSmsOk] = useState(false);
  const [smsError, setSmsError] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const codeInput = useRef(null);

  const [signed, setSigned] = useState(false);
  const [signing, setSigning] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function doFaceScan() {
    setFaceBusy(true);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
      if (!enrolled) {
        Alert.alert('Face scan not set up', 'This phone has no Face ID or fingerprint set up. Continue without it for the demo?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue (demo)', onPress: () => setFaceOk(true) },
        ]);
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Approve ${vuv(pending.amount)}`,
        cancelLabel: 'Cancel',
      });
      if (result.success) setFaceOk(true);
      else Alert.alert('Not verified', 'The face scan did not match. Please try again.');
    } catch (e) {
      Alert.alert('Face scan problem', String((e && e.message) || e));
    } finally {
      setFaceBusy(false);
    }
  }

  function sendCode() {
    const c = String(Math.floor(100000 + Math.random() * 900000));
    setCode(c);
    setEntered('');
    setSmsError('');
    setResendIn(30);
    setTimeout(() => codeInput.current && codeInput.current.focus(), 300);
  }

  function onCodeChange(t) {
    const digits = t.replace(/[^0-9]/g, '').slice(0, 6);
    setEntered(digits);
    setSmsError('');
    if (digits.length === 6) {
      if (digits === code) {
        setSmsOk(true);
        codeInput.current && codeInput.current.blur();
      } else {
        setSmsError('That code is not right. Please check the SMS and try again.');
      }
    }
  }

  function approve() {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      onApproved();
    }, 900);
  }

  const allDone = faceOk && smsOk && signed;
  const isQr = pending.kind === 'qr';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TopBar title="3-Step Check" onBack={onBack} right={<Text style={st.stepTag}>2 / 3</Text>} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} scrollEnabled={!signing} keyboardShouldPersistTaps="handled">
        <Card style={st.summary}>
          <Text style={st.sumLabel}>
            {isQr ? 'Pay shop' : 'E-Cheque to'} {pending.payee}
          </Text>
          <Text style={st.sumAmount}>{vuv(pending.amount)}</Text>
          <Text style={st.sumSub}>
            {isQr ? `Ref ${pending.ref}` : `Pays on ${pending.date} · ${pending.ref}`}
            {pending.source === 'payafter' ? ' · PayAfter' : ''}
          </Text>
          <Text style={st.sumBy}>
            Approving as {COMPANY.approver}, {COMPANY.approverRole}
          </Text>
        </Card>

        {/* Step 1 — face scan */}
        <Card style={st.stepCard}>
          <StepHeader n="1" title="Face scan" sub="Look at your phone to confirm it's you" done={faceOk} />
          {!faceOk ? <PrimaryButton title="Scan my face" icon="scan-outline" onPress={doFaceScan} busy={faceBusy} style={{ marginTop: 14 }} /> : null}
        </Card>

        {/* Step 2 — SMS code */}
        <Card style={[st.stepCard, !faceOk && st.locked]}>
          <StepHeader n="2" title="SMS code" sub={`A 6-digit code goes to ${COMPANY.phoneMasked}`} done={smsOk} locked={!faceOk} />
          {faceOk && !smsOk ? (
            <View style={{ marginTop: 14 }}>
              {code === null ? (
                <PrimaryButton title="Send me the code" icon="chatbubble-ellipses-outline" onPress={sendCode} />
              ) : (
                <>
                  <Notice kind="amber" icon="flask-outline" text={`Demo mode: your code is ${code}. In the real app it arrives by SMS.`} />
                  <Pressable onPress={() => codeInput.current && codeInput.current.focus()} style={st.boxes}>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <View key={i} style={[st.box, entered.length === i && st.boxActive, smsError ? { borderColor: C.red } : null]}>
                        <Text style={st.boxText}>{entered[i] || ''}</Text>
                      </View>
                    ))}
                  </Pressable>
                  <TextInput
                    ref={codeInput}
                    value={entered}
                    onChangeText={onCodeChange}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="sms-otp"
                    maxLength={6}
                    style={st.hiddenInput}
                    accessibilityLabel="SMS code"
                  />
                  {smsError ? <Text style={st.error}>{smsError}</Text> : null}
                  <GhostButton
                    title={resendIn > 0 ? `Send again in ${resendIn}s` : 'Send code again'}
                    icon="refresh"
                    onPress={sendCode}
                    disabled={resendIn > 0}
                    style={{ alignSelf: 'center', marginTop: 12 }}
                  />
                </>
              )}
            </View>
          ) : null}
        </Card>

        {/* Step 3 — signature */}
        <Card style={[st.stepCard, !smsOk && st.locked]}>
          <StepHeader n="3" title="Finger signature" sub="Sign just like a paper cheque" done={signed} locked={!smsOk} />
          <View style={{ marginTop: 14 }}>
            <SignaturePad disabled={!smsOk} onChange={setSigned} onDrawingChange={setSigning} />
          </View>
        </Card>

        <PrimaryButton
          title={allDone ? 'Approve and set money aside' : 'Complete all 3 steps'}
          icon={allDone ? 'shield-checkmark' : 'lock-closed'}
          onPress={approve}
          disabled={!allDone}
          busy={busy}
          style={{ marginTop: 20 }}
        />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  stepTag: { fontSize: 13, fontWeight: '700', color: C.royal },
  summary: { marginBottom: 6 },
  sumLabel: { fontSize: 13.5, color: '#7A869C' },
  sumAmount: { fontSize: 30, fontWeight: '800', color: C.ink, marginTop: 2, letterSpacing: -0.5 },
  sumSub: { fontSize: 13, color: '#7A869C', marginTop: 2 },
  sumBy: { fontSize: 12.5, color: C.royal, fontWeight: '600', marginTop: 10 },
  stepCard: { marginTop: 12 },
  locked: { opacity: 0.55 },
  stepHead: { flexDirection: 'row', alignItems: 'center' },
  stepNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: C.white, fontWeight: '800', fontSize: 15 },
  stepTitle: { fontSize: 16, fontWeight: '700', color: C.ink },
  stepSub: { fontSize: 13, color: '#7A869C', marginTop: 1 },
  boxes: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 14 },
  box: {
    width: 44,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: '#F7F9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: C.royal },
  boxText: { fontSize: 24, fontWeight: '800', color: C.ink },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  error: { color: C.red, fontSize: 13, textAlign: 'center', marginTop: 10, fontWeight: '600' },
});
