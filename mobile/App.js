// NBV E-Cheque Book — 5-screen demo app (Multi Code Tech Solutions).
// Screens: Home → New E-Cheque → 3-Step Check → Confirmation, plus Scan & Pay.
// All data is sample data held in memory. Nothing connects to a real bank.
import React, { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import HomeScreen from './src/screens/HomeScreen';
import CreateChequeScreen from './src/screens/CreateChequeScreen';
import ApproveScreen from './src/screens/ApproveScreen';
import ConfirmScreen from './src/screens/ConfirmScreen';
import QrPayScreen from './src/screens/QrPayScreen';
import { INITIAL_ACCOUNT, INITIAL_PAYAFTER, INITIAL_CHEQUES, nextRef } from './src/data';
import { C } from './src/theme';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [account, setAccount] = useState(INITIAL_ACCOUNT);
  const [payAfter, setPayAfter] = useState(INITIAL_PAYAFTER);
  const [cheques, setCheques] = useState(INITIAL_CHEQUES);
  const [pending, setPending] = useState(null); // payment waiting for the 3-step check
  const [cameFrom, setCameFrom] = useState('home'); // where Back goes from the 3-step check
  const [result, setResult] = useState(null); // last completed payment

  // Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home') return false; // let Android close the app
      if (screen === 'approve') setScreen(cameFrom);
      else setScreen('home');
      return true;
    });
    return () => sub.remove();
  }, [screen, cameFrom]);

  function startApproval(payment, from) {
    setPending(payment);
    setCameFrom(from);
    setScreen('approve');
  }

  // "Approvals" on the home screen opens the first E-Cheque that still needs approval.
  function openApprovals() {
    const c = cheques.find((x) => x.status === 'awaiting');
    if (!c) {
      setScreen('create');
      return;
    }
    startApproval(
      {
        kind: 'cheque',
        payee: c.payee,
        initials: c.initials,
        color: c.color,
        amount: c.amount,
        ref: c.id,
        date: c.date,
        source: 'account',
        existingId: c.id,
      },
      'home',
    );
  }

  function completeApproval() {
    const p = pending;
    const id = p.existingId || nextRef(cheques);

    if (p.source === 'payafter') {
      setPayAfter((pa) => ({ ...pa, used: pa.used + p.amount }));
    } else if (p.kind === 'qr') {
      setAccount((a) => ({ ...a, available: a.available - p.amount })); // paid straight to the shop
    } else {
      setAccount((a) => ({ available: a.available - p.amount, reserved: a.reserved + p.amount })); // set aside until payment date
    }

    const item = {
      id,
      payee: p.payee,
      initials: p.initials,
      color: p.color,
      amount: p.amount,
      date: p.date,
      status: p.kind === 'qr' ? 'paid' : 'reserved',
    };
    setCheques((list) => (p.existingId ? list.map((c) => (c.id === id ? item : c)) : [item, ...list]));
    setResult({ ...p, id });
    setPending(null);
    setScreen('confirm');
  }

  let content = null;
  if (screen === 'home') {
    content = (
      <HomeScreen
        account={account}
        payAfter={payAfter}
        cheques={cheques}
        onNewCheque={() => setScreen('create')}
        onApprovals={openApprovals}
        onScan={() => setScreen('qr')}
      />
    );
  } else if (screen === 'create') {
    content = <CreateChequeScreen account={account} onBack={() => setScreen('home')} onSubmit={(p) => startApproval(p, 'create')} />;
  } else if (screen === 'approve' && pending) {
    content = <ApproveScreen pending={pending} onBack={() => setScreen(cameFrom)} onApproved={completeApproval} />;
  } else if (screen === 'confirm' && result) {
    content = <ConfirmScreen result={result} onDone={() => setScreen('home')} />;
  } else if (screen === 'qr') {
    content = <QrPayScreen account={account} payAfter={payAfter} onBack={() => setScreen('home')} onSubmit={(p) => startApproval(p, 'qr')} />;
  } else {
    content = (
      <HomeScreen
        account={account}
        payAfter={payAfter}
        cheques={cheques}
        onNewCheque={() => setScreen('create')}
        onApprovals={openApprovals}
        onScan={() => setScreen('qr')}
      />
    );
  }

  const darkTop = screen === 'home' || screen === 'qr';
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: screen === 'home' ? C.navy2 : screen === 'qr' ? '#05070C' : C.bg }} edges={['top']}>
        <StatusBar style={darkTop ? 'light' : 'dark'} />
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['bottom', 'left', 'right']}>
          {content}
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
