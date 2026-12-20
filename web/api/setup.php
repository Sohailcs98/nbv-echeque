<?php
// Run from the cPanel Terminal (never from a browser):
//
//   php ~/nbv.mctsolution.com/api/setup.php                 first-time setup: creates the database and 3 test logins
//   php ~/nbv.mctsolution.com/api/setup.php --reset-money   puts balances and cheques back to the start (logins kept)
//   php ~/nbv.mctsolution.com/api/setup.php --password kalo gives one user a new password
//   php ~/nbv.mctsolution.com/api/setup.php --set-login kalo nbvmcts 'PASSWORD'   change a username and password
//   php ~/nbv.mctsolution.com/api/setup.php --reset         deletes EVERYTHING and starts again with new passwords
//
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/config.php';

$cmd = $argv[1] ?? '';

function out($s = '') { echo $s . PHP_EOL; }
function make_password() {
  $chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  $p = '';
  for ($i = 0; $i < 10; $i++) $p .= $chars[random_int(0, strlen($chars) - 1)];
  return $p;
}

if (!extension_loaded('pdo_sqlite')) {
  out('ERROR: PHP "pdo_sqlite" is not switched on.');
  out('Fix: cPanel → Select PHP Version → Extensions → tick pdo_sqlite (and sqlite3) → Save. Then run this again.');
  exit(1);
}

if ($cmd === '--reset' && file_exists(DB_FILE)) {
  out('This deletes ALL test data and logins. Type YES to continue:');
  if (trim(fgets(STDIN)) !== 'YES') { out('Cancelled.'); exit; }
  unlink(DB_FILE);
}

if (!is_dir(DATA_DIR)) mkdir(DATA_DIR, 0700, true);
$fresh = !file_exists(DB_FILE);
$pdo = new PDO('sqlite:' . DB_FILE, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
@chmod(DB_FILE, 0600);
$pdo->exec('PRAGMA journal_mode = WAL');

$pdo->exec("
CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL,
  available INTEGER NOT NULL, reserved INTEGER NOT NULL, pa_limit INTEGER NOT NULL, pa_used INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id),
  username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, title TEXT NOT NULL, phone_masked TEXT NOT NULL,
  pass_hash TEXT NOT NULL, failed_logins INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS credentials (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cred_id TEXT NOT NULL UNIQUE, public_key_pem TEXT NOT NULL, alg INTEGER NOT NULL, device_label TEXT,
  created_at INTEGER NOT NULL, last_used_at INTEGER);
CREATE TABLE IF NOT EXISTS challenges (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, purpose TEXT NOT NULL, cheque_id INTEGER,
  challenge TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cheques (
  id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id), ref TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL, payee TEXT NOT NULL, payee_account TEXT, ini TEXT, color TEXT,
  amount INTEGER NOT NULL, purpose TEXT, pay_date TEXT NOT NULL, source TEXT NOT NULL,
  status TEXT NOT NULL, needed INTEGER NOT NULL, created_by INTEGER REFERENCES users(id),
  created_at INTEGER NOT NULL, done_at INTEGER, note TEXT, drawer_sig TEXT, drawer_at INTEGER, drawer_face TEXT);
CREATE TABLE IF NOT EXISTS approvals (
  id INTEGER PRIMARY KEY, cheque_id INTEGER NOT NULL REFERENCES cheques(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id), face_method TEXT NOT NULL, sms_ok INTEGER NOT NULL,
  signature_png TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(cheque_id, user_id));
CREATE TABLE IF NOT EXISTS otps (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, cheque_id INTEGER NOT NULL,
  code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY, company_id INTEGER, user_id INTEGER, cheque_id INTEGER,
  action TEXT NOT NULL, detail TEXT, ip TEXT, created_at INTEGER NOT NULL);
");


// The default test logins. Any that are missing are added (with a new password printed once).
function default_users() {
  return [
    ['kalo',   'J. Kalo',   'director', 'Managing Director', '+678 ••• ••47'],
    ['dubois', 'M. Dubois', 'director', 'Director',          '+678 ••• ••12'],
    ['tari',   'S. Tari',   'director', 'Finance Director',  '+678 ••• ••63'],
    ['customer','R. Toka',  'customer', 'Account holder',    '+678 ••• ••27'],
    ['tom',    'Tom N.',    'staff',    'Driver',            '+678 ••• ••88'],
  ];
}
function add_missing_users(PDO $pdo) {
  $added = 0;
  $ins = $pdo->prepare('INSERT INTO users (company_id, username, name, role, title, phone_masked, pass_hash) VALUES (1,?,?,?,?,?,?)');
  $chk = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ? OR name = ?');
  foreach (default_users() as $u) {
    $chk->execute([$u[0], $u[1]]);
    if ((int)$chk->fetchColumn() > 0) continue; // already there (maybe renamed with --set-login)
    $pw = make_password();
    $ins->execute([$u[0], $u[1], $u[2], $u[3], $u[4], password_hash($pw, PASSWORD_DEFAULT)]);
    out(str_pad($u[0], 8) . '  password: ' . $pw . '   (' . $u[1] . ', ' . $u[3] . ($u[2] === 'director' ? ', can approve' : ', cannot approve') . ')');
    $added++;
  }
  return $added;
}

function seed_money(PDO $pdo, $companyId) {
  $pdo->exec("DELETE FROM approvals; DELETE FROM otps; DELETE FROM challenges; DELETE FROM cheques; DELETE FROM audit;");
  $pdo->prepare('UPDATE companies SET available = 4820000, reserved = 1250000, pa_limit = 750000, pa_used = 165000 WHERE id = ?')
      ->execute([$companyId]);
  $kalo = $pdo->query("SELECT id FROM users WHERE username = 'kalo'")->fetchColumn();
  $tom  = $pdo->query("SELECT id FROM users WHERE username = 'tom'")->fetchColumn();
  $P = PAYEES; $t = time();
  $rows = [
    ['ECQ-' . date('Y') . '-000415', 'p4', 212750, 'Office supplies', date('Y-m-d', $t - 9 * 86400), 'cleared', $kalo, $t - 12 * 86400],
    ['ECQ-' . date('Y') . '-000416', 'p3', 940000, 'Copra purchase Q3', date('Y-m-d', $t + 21 * 86400), 'reserved', $kalo, $t - 6 * 86400],
    ['ECQ-' . date('Y') . '-000418', 'p1', 385000, 'INV-2291 Diesel supply', date('Y-m-d', $t + 7 * 86400), 'reserved', $kalo, $t - 2 * 86400],
    ['ECQ-' . date('Y') . '-000419', 'p2', 126500, 'INV-3310 Roofing nails', date('Y-m-d', $t), 'awaiting', $tom, $t - 3600],
  ];
  $ins = $pdo->prepare('INSERT INTO cheques (company_id, ref, kind, payee, payee_account, ini, color, amount, purpose, pay_date, source, status, needed, created_by, created_at, done_at)
                        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  foreach ($rows as $r) {
    $p = $P[$r[1]];
    $ins->execute([$companyId, $r[0], 'cheque', $p['name'], $p['account'], $p['ini'], $p['color'], $r[2], $r[3], $r[4], 'account', $r[5],
                   $r[2] >= TWO_DIRECTOR_LIMIT ? 2 : 1, $r[6], $r[7], $r[5] === 'awaiting' ? null : $r[7] + 900]);
  }
}

if ($fresh) {
  $pdo->exec("INSERT INTO companies (id, name, available, reserved, pa_limit, pa_used) VALUES (1, 'Tanna Agri Supplies Ltd', 4820000, 1250000, 750000, 165000)");
  out('');
  out('Test database created. Write these logins down. They are shown ONLY now:');
  out('-----------------------------------------------------------------');
  add_missing_users($pdo);
  out('-----------------------------------------------------------------');
  seed_money($pdo, 1);
  out('Sample balances and cheques added. Open the website and log in.');
  exit;
}

if ($cmd === '--ensure-users') {
  $n = add_missing_users($pdo);
  if ($n) out('Added ' . $n . ' new login(s) above. Write the password(s) down: they are shown only now.');
  exit;
}

if ($cmd === '--reset-money') {
  seed_money($pdo, 1);
  out('Done: balances and cheques are back to the start. Logins and Face ID setups are kept.');
  exit;
}

if ($cmd === '--password') {
  $username = $argv[2] ?? '';
  $st = $pdo->prepare('SELECT id, name FROM users WHERE username = ?');
  $st->execute([$username]);
  $u = $st->fetch(PDO::FETCH_ASSOC);
  if (!$u) { out('No user called "' . $username . '".'); exit(1); }
  $pw = make_password();
  $pdo->prepare('UPDATE users SET pass_hash = ?, failed_logins = 0, locked_until = 0 WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
  $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$u['id']]);
  out('New password for ' . $username . ' (' . $u['name'] . '): ' . $pw);
  exit;
}

if ($cmd === '--set-login') {
  // Example: php setup.php --set-login kalo nbvmcts 'MyPassword'
  $old = strtolower($argv[2] ?? ''); $new = strtolower($argv[3] ?? ''); $pw = $argv[4] ?? '';
  if (!preg_match('/^[a-z0-9._-]{3,30}$/', $new)) { out('New username must be 3-30 letters or numbers.'); exit(1); }
  if (strlen($pw) < 6) { out('Password must be at least 6 characters.'); exit(1); }
  $st = $pdo->prepare('SELECT id, name, title FROM users WHERE username = ?');
  $st->execute([$old]);
  $u = $st->fetch(PDO::FETCH_ASSOC);
  if (!$u) { out('No user called "' . $old . '".'); exit(1); }
  $st = $pdo->prepare('SELECT id FROM users WHERE username = ? AND id <> ?');
  $st->execute([$new, $u['id']]);
  if ($st->fetch()) { out('The username "' . $new . '" is already used.'); exit(1); }
  $pdo->prepare('UPDATE users SET username = ?, pass_hash = ?, failed_logins = 0, locked_until = 0 WHERE id = ?')
      ->execute([$new, password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
  $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$u['id']]);
  out('Done. ' . $u['name'] . ' (' . $u['title'] . ') now logs in as: ' . $new);
  exit;
}

out('The database already exists, so nothing was changed.');
out('Options:  --reset-money   |   --password USERNAME   |   --set-login OLDNAME NEWNAME PASSWORD   |   --reset');
