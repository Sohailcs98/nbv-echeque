<?php
// E-Cheque test API. All requests: /api/?a=ACTION   (JSON in, JSON out)
require_once __DIR__ . '/lib.php';

$a = $_GET['a'] ?? '';

// Customer signature columns (added after the first release; safe to run every time)
$cols = array_column(all('PRAGMA table_info(cheques)'), 'name');
if (!in_array('drawer_sig', $cols, true)) {
  db()->exec('ALTER TABLE cheques ADD COLUMN drawer_sig TEXT');
  db()->exec('ALTER TABLE cheques ADD COLUMN drawer_at INTEGER');
}
if (!in_array('drawer_face', $cols, true)) db()->exec('ALTER TABLE cheques ADD COLUMN drawer_face TEXT');
function is_director($u) { return $u['role'] === 'director'; }
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET' && $method !== 'POST') fail('Method not allowed', 405);

// ---------- helpers ----------
function public_user($u) {
  return ['id' => (int)$u['id'], 'username' => $u['username'], 'name' => $u['name'], 'role' => $u['role'],
          'title' => $u['title'], 'phone' => $u['phone_masked'], 'canApprove' => $u['role'] === 'director',
          'side' => $u['role'] === 'director' ? 'director' : 'customer'];
}

function cheque_out($c, $me) {
  $apps = all('SELECT a.user_id, u.name, a.face_method, a.created_at FROM approvals a JOIN users u ON u.id = a.user_id WHERE a.cheque_id = ? ORDER BY a.created_at', [$c['id']]);
  $mine = false;
  foreach ($apps as $x) if ((int)$x['user_id'] === (int)$me['id']) $mine = true;
  $creator = one('SELECT name FROM users WHERE id = ?', [$c['created_by']]);
  // Every director of the company, with their status for this cheque
  static $dirCache = [];
  if (!isset($dirCache[$c['company_id']])) {
    $dirCache[$c['company_id']] = all("SELECT id, name, title FROM users WHERE company_id = ? AND role = 'director' ORDER BY id", [$c['company_id']]);
  }
  $byUser = [];
  foreach ($apps as $x) $byUser[(int)$x['user_id']] = $x;
  $directors = [];
  foreach ($dirCache[$c['company_id']] as $d) {
    $ap = $byUser[(int)$d['id']] ?? null;
    $directors[] = ['name' => $d['name'], 'title' => $d['title'], 'me' => (int)$d['id'] === (int)$me['id'],
      'status' => $ap ? 'approved' : ($c['status'] === 'awaiting' ? 'waiting' : 'not_needed'),
      'at' => $ap ? (int)$ap['created_at'] : null, 'face' => $ap ? $ap['face_method'] : null];
  }
  return [
    'id' => (int)$c['id'], 'ref' => $c['ref'], 'kind' => $c['kind'], 'payee' => $c['payee'], 'account' => $c['payee_account'],
    'ini' => $c['ini'], 'color' => $c['color'], 'amount' => (int)$c['amount'], 'purpose' => $c['purpose'],
    'payDate' => $c['pay_date'], 'source' => $c['source'], 'status' => $c['status'], 'needed' => (int)$c['needed'],
    'createdBy' => $creator ? $creator['name'] : '', 'createdAt' => (int)$c['created_at'], 'doneAt' => $c['done_at'] ? (int)$c['done_at'] : null,
    'note' => $c['note'], 'customerSigned' => !empty($c['drawer_sig']), 'signedAt' => $c['drawer_at'] ? (int)$c['drawer_at'] : null,
    'approvals' => array_map(function ($x) { return ['name' => $x['name'], 'face' => $x['face_method'], 'at' => (int)$x['created_at']]; }, $apps),
    'directors' => $directors,
    'canApprove' => $c['status'] === 'awaiting' && $me['role'] === 'director' && !$mine,
    'canCancel' => $c['status'] === 'awaiting' && ((int)$c['created_by'] === (int)$me['id'] || $me['role'] === 'director'),
  ];
}

function load_cheque($me, $id) {
  $c = one('SELECT * FROM cheques WHERE id = ? AND company_id = ?', [(int)$id, $me['company_id']]);
  if (!$c) fail('E-Cheque not found', 404);
  return $c;
}

function signature_arg() {
  $sig = (string)arg('signature', '');
  if (strpos($sig, 'data:image/png;base64,') !== 0 || strlen($sig) > 450000) fail('Please sign again');
  $png = base64_decode(substr($sig, 22), true);
  if ($png === false || substr($png, 0, 8) !== "\x89PNG\r\n\x1a\n") fail('Please sign again');
  return $sig;
}

// Face scan + SMS code check, used by directors (approve) and customers (new E-Cheque, cheque id 0)
function check_face_and_sms($me, $chequeId) {
  $face = arg('face', []);
  $faceType = is_array($face) ? ($face['method'] ?? '') : '';
  if ($faceType === 'webauthn') {
    verify_assertion($me, $chequeId, $face['assertion'] ?? []);
    $faceMethod = 'Face ID / fingerprint';
  } elseif ($faceType === 'simulated' && ALLOW_SIMULATED_FACE) {
    $faceMethod = 'simulated (test)';
  } else {
    fail('Face scan is missing');
  }
  $otp = one('SELECT * FROM otps WHERE user_id = ? AND cheque_id = ?', [$me['id'], $chequeId]);
  if (!$otp || $otp['expires_at'] < now()) fail('The SMS code has expired. Please send a new one.');
  if ($otp['attempts'] >= 5) fail('Too many wrong codes. Please send a new one.');
  if (!hash_equals($otp['code_hash'], hash('sha256', preg_replace('/\D/', '', (string)arg('otp', '')) . $me['id'] . $chequeId))) {
    q('UPDATE otps SET attempts = attempts + 1 WHERE id = ?', [$otp['id']]);
    fail('That SMS code is not right');
  }
  return [$faceMethod, (int)$otp['id']];
}

function clean_text($s, $max) {
  $s = trim(preg_replace('/\s+/u', ' ', (string)$s));
  return mb_substr($s, 0, $max);
}

// ---------- public ----------
if ($a === 'login' && $method === 'POST') {
  $username = strtolower(clean_text(arg('username'), 40));
  $password = (string)arg('password', '');
  $u = one('SELECT * FROM users WHERE username = ?', [$username]);
  if ($u && $u['locked_until'] > now()) fail('Too many wrong passwords. Try again in 10 minutes.', 429);
  if (!$u || !password_verify($password, $u['pass_hash'])) {
    if ($u) {
      $f = $u['failed_logins'] + 1;
      q('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?', [$f, $f >= 5 ? now() + 600 : 0, $u['id']]);
      if ($f >= 5) q('UPDATE users SET failed_logins = 0 WHERE id = ?', [$u['id']]);
    }
    usleep(400000);
    fail('Wrong username or password', 401);
  }
  $as = (string)arg('as', '');
  if ($as === 'director' && !is_director($u)) fail('This is a customer login. Tap "Customer" at the top and log in there.', 403);
  if ($as === 'customer' && is_director($u)) fail('This is a director login. Tap "Director" at the top and log in there.', 403);
  q('UPDATE users SET failed_logins = 0, locked_until = 0 WHERE id = ?', [$u['id']]);
  q('DELETE FROM sessions WHERE expires_at < ?', [now()]);
  $token = b64u_enc(random_bytes(32));
  q('INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?)', [$u['id'], hash('sha256', $token), now() + SESSION_TTL, now()]);
  audit($u['company_id'], $u['id'], null, 'login');
  respond(['token' => $token, 'user' => public_user($u)]);
}

// ---------- everything below needs a login ----------
$me = current_user();

if ($a === 'logout' && $method === 'POST') {
  q('DELETE FROM sessions WHERE id = ?', [$me['session_id']]);
  respond(['ok' => true]);
}

if ($a === 'state') {
  $co = one('SELECT * FROM companies WHERE id = ?', [$me['company_id']]);
  $rows = all("SELECT * FROM cheques WHERE company_id = ? ORDER BY CASE status WHEN 'awaiting' THEN 0 ELSE 1 END, created_at DESC LIMIT 40", [$me['company_id']]);
  $creds = all('SELECT cred_id FROM credentials WHERE user_id = ?', [$me['id']]);
  $payees = [];
  foreach (PAYEES as $id => $p) $payees[] = ['id' => $id, 'name' => $p['name'], 'account' => $p['account'], 'ini' => $p['ini'], 'color' => $p['color']];
  respond([
    'user' => public_user($me),
    'company' => ['name' => $co['name'], 'available' => (int)$co['available'], 'reserved' => (int)$co['reserved'],
                  'paLimit' => (int)$co['pa_limit'], 'paUsed' => (int)$co['pa_used']],
    'cheques' => array_map(function ($c) use ($me) { return cheque_out($c, $me); }, $rows),
    'payees' => $payees,
    'credentials' => array_column($creds, 'cred_id'),
    'settings' => ['testMode' => TEST_MODE, 'allowSimulatedFace' => ALLOW_SIMULATED_FACE, 'twoDirectorLimit' => TWO_DIRECTOR_LIMIT],
  ]);
}

if ($a === 'detail') {
  $c = load_cheque($me, $_GET['id'] ?? 0);
  $sigs = all('SELECT u.name, u.title, a.face_method, a.sms_ok, a.signature_png, a.created_at FROM approvals a JOIN users u ON u.id = a.user_id WHERE a.cheque_id = ? ORDER BY a.created_at', [$c['id']]);
  $log = all('SELECT au.action, au.detail, au.created_at, u.name FROM audit au LEFT JOIN users u ON u.id = au.user_id WHERE au.cheque_id = ? ORDER BY au.id', [$c['id']]);
  $cr = one('SELECT name, title FROM users WHERE id = ?', [$c['created_by']]);
  $drawer = $c['drawer_sig'] ? ['name' => $cr ? $cr['name'] : '', 'title' => $cr ? $cr['title'] : '', 'sig' => $c['drawer_sig'], 'at' => (int)$c['drawer_at'], 'face' => $c['drawer_face'] ?? null] : null;
  respond(['cheque' => cheque_out($c, $me), 'signatures' => $sigs, 'log' => $log, 'customer' => $drawer]);
}

if ($a === 'create' && $method === 'POST') {
  if (is_director($me)) fail('Directors approve payments. Please log in as a customer to write an E-Cheque.', 403);
  $kind = arg('kind') === 'qr' ? 'qr' : 'cheque';
  $drawerSig = signature_arg();
  $amount = (int)arg('amount', 0);
  if ($amount < 1 || $amount > 9999999999) fail('Please enter an amount');
  $co = one('SELECT * FROM companies WHERE id = ?', [$me['company_id']]);

  if ($kind === 'cheque') {
    $pid = (string)arg('payeeId', '');
    if (!isset(PAYEES[$pid])) fail('Please choose who to pay');
    $p = PAYEES[$pid];
    $purpose = clean_text(arg('purpose'), 60);
    if ($purpose === '') fail('Please say what the payment is for');
    $days = max(0, min(365, (int)arg('days', 0)));
    $payDate = date('Y-m-d', now() + $days * 86400);
    $source = 'account';
    $payee = $p['name']; $account = $p['account']; $ini = $p['ini']; $color = $p['color'];
  } else {
    $payee = clean_text(arg('merchant'), 60);
    if ($payee === '') fail('This QR code has no shop name');
    $purpose = clean_text(arg('items'), 60);
    $shopRef = clean_text(arg('ref'), 30);
    if ($shopRef !== '') $purpose = trim($shopRef . ($purpose !== '' ? ' · ' . $purpose : ''));
    $payDate = date('Y-m-d');
    $source = arg('source') === 'payafter' ? 'payafter' : 'account';
    $account = 'QR shop'; $color = '#0E9F8E';
    $words = preg_split('/\s+/', preg_replace('/[^A-Za-z ]/', '', $payee));
    $ini = strtoupper(substr($words[0] ?? 'S', 0, 1) . substr($words[1] ?? 'H', 0, 1));
  }

  if ($source === 'payafter') {
    if ($amount > $co['pa_limit'] - $co['pa_used']) fail('Not enough PayAfter limit for this payment');
  } elseif ($amount > $co['available']) {
    fail('Not enough money. No funds, no send.');
  }

  // Customer's own checks: face scan + SMS code (signature checked above)
  list($drawerFace, $otpId) = check_face_and_sms($me, 0);
  q('DELETE FROM otps WHERE id = ?', [$otpId]);

  $needed = $amount >= TWO_DIRECTOR_LIMIT ? 2 : 1;
  q('INSERT INTO cheques (company_id, ref, kind, payee, payee_account, ini, color, amount, purpose, pay_date, source, status, needed, created_by, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [$me['company_id'], 'TMP-' . b64u_enc(random_bytes(6)), $kind, $payee, $account, $ini, $color, $amount, $purpose, $payDate, $source, 'awaiting', $needed, $me['id'], now()]);
  $id = (int)db()->lastInsertId();
  $ref = sprintf('%s-%s-%06d', $kind === 'qr' ? 'PAY' : 'ECQ', date('Y'), 415 + $id);
  q('UPDATE cheques SET ref = ?, drawer_sig = ?, drawer_at = ?, drawer_face = ? WHERE id = ?', [$ref, $drawerSig, now(), $drawerFace, $id]);
  audit($me['company_id'], $me['id'], $id, 'created', ($kind === 'qr' ? 'Shop payment ' : 'E-Cheque ') . 'VUV ' . number_format($amount) . ' to ' . $payee . ($source === 'payafter' ? ' (PayAfter)' : '') . ' · customer checks: ' . $drawerFace . ' · SMS code ✓ · signature ✓');
  respond(['cheque' => cheque_out(load_cheque($me, $id), $me)]);
}

if ($a === 'cancel' && $method === 'POST') {
  $c = load_cheque($me, arg('id'));
  if ($c['status'] !== 'awaiting') fail('Only E-Cheques waiting for approval can be cancelled');
  if ((int)$c['created_by'] !== (int)$me['id'] && $me['role'] !== 'director') fail('You cannot cancel this one', 403);
  q("UPDATE cheques SET status = 'cancelled', done_at = ? WHERE id = ?", [now(), $c['id']]);
  audit($me['company_id'], $me['id'], $c['id'], 'cancelled');
  respond(['ok' => true]);
}

// ----- SMS code (test mode shows it on screen) -----
if ($a === 'otp' && $method === 'POST') {
  if ((int)arg('id', 0) === 0) {
    // Customer: code for a new E-Cheque they are about to send
    if (is_director($me)) fail('Please open the E-Cheque you want to approve', 400);
    $c = ['id' => 0];
  } else {
    if ($me['role'] !== 'director') fail('Only directors can approve', 403);
    $c = load_cheque($me, arg('id'));
    if ($c['status'] !== 'awaiting') fail('This E-Cheque is no longer waiting for approval');
  }
  $code = (string)random_int(100000, 999999);
  q('DELETE FROM otps WHERE user_id = ? AND cheque_id = ?', [$me['id'], $c['id']]);
  q('INSERT INTO otps (user_id, cheque_id, code_hash, expires_at) VALUES (?,?,?,?)', [$me['id'], $c['id'], hash('sha256', $code . $me['id'] . $c['id']), now() + 300]);
  audit($me['company_id'], $me['id'], $c['id'] ?: null, 'sms_code_sent', 'to ' . $me['phone_masked'] . (TEST_MODE ? ' (test mode: shown on screen)' : ''));
  // TODO for the live system: send $code by SMS through the SMS provider instead of returning it.
  respond(['sent' => true, 'to' => $me['phone_masked'], 'testCode' => TEST_MODE ? $code : null]);
}

// ----- Face ID / fingerprint: set up this phone -----
if ($a === 'reg_options' && $method === 'POST') {
  $existing = all('SELECT cred_id FROM credentials WHERE user_id = ?', [$me['id']]);
  respond(['publicKey' => [
    'challenge' => new_challenge($me['id'], 'register'),
    'rp' => ['name' => 'NBV E-Cheque (test)', 'id' => rp_id()],
    'user' => ['id' => b64u_enc('nbv-user-' . $me['id']), 'name' => $me['username'], 'displayName' => $me['name']],
    'pubKeyCredParams' => [['type' => 'public-key', 'alg' => -7], ['type' => 'public-key', 'alg' => -257]],
    'authenticatorSelection' => ['authenticatorAttachment' => 'platform', 'userVerification' => 'required', 'residentKey' => 'discouraged'],
    'excludeCredentials' => array_map(function ($r) { return ['type' => 'public-key', 'id' => $r['cred_id']]; }, $existing),
    'attestation' => 'none',
    'timeout' => 60000,
  ]]);
}

if ($a === 'reg_finish' && $method === 'POST') {
  list($cd) = check_client_data(arg('clientDataJSON'), 'webauthn.create');
  if (!take_challenge($me['id'], 'register', $cd['challenge'] ?? '')) fail('Face ID setup expired. Please try again.');
  $credId = (string)arg('id', '');
  if (!preg_match('/^[A-Za-z0-9_-]{16,1400}$/', $credId)) fail('Face ID setup returned an invalid ID');
  $der = b64u_dec(arg('publicKey', ''));
  if ($der === '') fail('This phone did not share its Face ID key. Use the simulated face scan instead.');
  $pem = spki_to_pem($der);
  if (!openssl_pkey_get_public($pem)) fail('Face ID key could not be read');
  $alg = (int)arg('alg', -7);
  q('INSERT OR REPLACE INTO credentials (user_id, cred_id, public_key_pem, alg, device_label, created_at) VALUES (?,?,?,?,?,?)',
    [$me['id'], $credId, $pem, $alg, clean_text(arg('label', ''), 80), now()]);
  audit($me['company_id'], $me['id'], null, 'face_id_setup', clean_text(arg('label', ''), 80));
  respond(['ok' => true]);
}

// ----- Approve -----
if ($a === 'approve_options' && $method === 'POST') {
  $c = (int)arg('id', 0) === 0 && !is_director($me) ? ['id' => 0] : load_cheque($me, arg('id'));
  $creds = all('SELECT cred_id FROM credentials WHERE user_id = ?', [$me['id']]);
  respond(['publicKey' => [
    'challenge' => new_challenge($me['id'], 'approve', $c['id']),
    'rpId' => rp_id(),
    'allowCredentials' => array_map(function ($r) { return ['type' => 'public-key', 'id' => $r['cred_id']]; }, $creds),
    'userVerification' => 'required',
    'timeout' => 60000,
  ]]);
}

if ($a === 'approve' && $method === 'POST') {
  if ($me['role'] !== 'director') fail('Only directors can approve', 403);
  $c = load_cheque($me, arg('id'));
  if ($c['status'] !== 'awaiting') fail('This E-Cheque is no longer waiting for approval');
  if (one('SELECT id FROM approvals WHERE cheque_id = ? AND user_id = ?', [$c['id'], $me['id']])) fail('You have already approved this one');

  // 1. Face scan + 2. SMS code
  list($faceMethod, $otpId) = check_face_and_sms($me, (int)$c['id']);

  // 3. Signature (PNG image)
  $sig = signature_arg();

  db()->exec('BEGIN IMMEDIATE');
  try {
    q('INSERT INTO approvals (cheque_id, user_id, face_method, sms_ok, signature_png, created_at) VALUES (?,?,?,?,?,?)',
      [$c['id'], $me['id'], $faceMethod, 1, $sig, now()]);
    q('DELETE FROM otps WHERE id = ?', [$otpId]);
    audit($me['company_id'], $me['id'], $c['id'], 'approved', 'Face: ' . $faceMethod . ' · SMS code ✓ · signature ✓');

    $count = (int)one('SELECT COUNT(*) AS n FROM approvals WHERE cheque_id = ?', [$c['id']])['n'];
    $completed = false;
    $short = false;
    $status = null;
    if ($count >= (int)$c['needed']) {
      $co = one('SELECT * FROM companies WHERE id = ?', [$me['company_id']]);
      $amt = (int)$c['amount'];
      if ($c['source'] === 'payafter') {
        if ($amt > $co['pa_limit'] - $co['pa_used']) $short = true;
        else { q('UPDATE companies SET pa_used = pa_used + ? WHERE id = ?', [$amt, $co['id']]); $status = 'paid'; }
      } elseif ($amt > $co['available']) {
        $short = true;
      } elseif ($c['kind'] === 'qr') {
        q('UPDATE companies SET available = available - ? WHERE id = ?', [$amt, $co['id']]); $status = 'paid';
      } else {
        q('UPDATE companies SET available = available - ?, reserved = reserved + ? WHERE id = ?', [$amt, $amt, $co['id']]); $status = 'reserved';
      }
      if ($short) {
        q("UPDATE cheques SET status = 'failed', done_at = ?, note = ? WHERE id = ?", [now(), 'Not enough money when approved. No funds, no send.', $c['id']]);
        audit($me['company_id'], $me['id'], $c['id'], 'failed', 'Not enough money when approved');
      } else {
        q('UPDATE cheques SET status = ?, done_at = ? WHERE id = ?', [$status, now(), $c['id']]);
        audit($me['company_id'], $me['id'], $c['id'], $status === 'paid' ? 'paid' : 'money_set_aside', 'VUV ' . number_format($amt));
        $completed = true;
      }
    }
    db()->exec('COMMIT');
  } catch (Exception $e) {
    db()->exec('ROLLBACK');
    fail('Could not save the approval. Please try again.', 500);
  }
  respond(['cheque' => cheque_out(load_cheque($me, $c['id']), $me), 'completed' => $completed]);
}

fail('Unknown request', 404);
