<?php
// Shared helpers: database, JSON responses, sessions, WebAuthn (Face ID / fingerprint) checks.
require_once __DIR__ . '/config.php';

function db() {
  static $pdo = null;
  if ($pdo) return $pdo;
  if (!file_exists(DB_FILE)) {
    fail('The test database is not set up yet. Run: php ~/nbv.mctsolution.com/api/setup.php', 500);
  }
  $pdo = new PDO('sqlite:' . DB_FILE, null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  $pdo->exec('PRAGMA foreign_keys = ON');
  $pdo->exec('PRAGMA busy_timeout = 5000');
  return $pdo;
}

function q($sql, $args = []) {
  $st = db()->prepare($sql);
  $st->execute($args);
  return $st;
}
function one($sql, $args = []) { $r = q($sql, $args)->fetch(); return $r === false ? null : $r; }
function all($sql, $args = []) { return q($sql, $args)->fetchAll(); }

function respond($data, $code = 200) {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function fail($message, $code = 400) { respond(['error' => $message], $code); }

function body() {
  static $b = null;
  if ($b !== null) return $b;
  $raw = file_get_contents('php://input');
  if (strlen($raw) > 600000) fail('Request too large', 413);
  $b = json_decode($raw ?: '{}', true);
  if (!is_array($b)) $b = [];
  return $b;
}
function arg($key, $default = null) { $b = body(); return array_key_exists($key, $b) ? $b[$key] : $default; }

function now() { return time(); }

function audit($companyId, $userId, $chequeId, $action, $detail = '') {
  q('INSERT INTO audit (company_id, user_id, cheque_id, action, detail, ip, created_at) VALUES (?,?,?,?,?,?,?)',
    [$companyId, $userId, $chequeId, $action, $detail, $_SERVER['REMOTE_ADDR'] ?? '', now()]);
}

// ---------- sessions ----------
function current_user() {
  $h = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
  if (!$h && function_exists('getallheaders')) {
    foreach (getallheaders() as $k => $v) if (strtolower($k) === 'authorization') $h = $v;
  }
  if (!preg_match('/^Bearer\s+([A-Za-z0-9_-]{20,})$/', $h, $m)) fail('Please log in', 401);
  $row = one('SELECT u.*, s.id AS session_id FROM sessions s JOIN users u ON u.id = s.user_id
              WHERE s.token_hash = ? AND s.expires_at > ?', [hash('sha256', $m[1]), now()]);
  if (!$row) fail('Your login has expired. Please log in again.', 401);
  return $row;
}

// ---------- base64url ----------
function b64u_enc($bin) { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function b64u_dec($s) {
  $s = strtr((string)$s, '-_', '+/');
  $pad = strlen($s) % 4;
  if ($pad) $s .= str_repeat('=', 4 - $pad);
  $out = base64_decode($s, true);
  return $out === false ? '' : $out;
}

// ---------- WebAuthn ----------
function rp_id() {
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'localhost'));
  return $host;
}
function expected_origins() {
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
  return ['https://' . $host, 'http://' . $host]; // http only matters for local testing (localhost)
}

function new_challenge($userId, $purpose, $chequeId = null) {
  $c = b64u_enc(random_bytes(32));
  q('DELETE FROM challenges WHERE expires_at < ?', [now()]);
  q('INSERT INTO challenges (user_id, purpose, cheque_id, challenge, expires_at) VALUES (?,?,?,?,?)',
    [$userId, $purpose, $chequeId, $c, now() + 180]);
  return $c;
}

function take_challenge($userId, $purpose, $challenge, $chequeId = null) {
  $row = one('SELECT * FROM challenges WHERE user_id = ? AND purpose = ? AND challenge = ? AND expires_at > ?',
             [$userId, $purpose, $challenge, now()]);
  if (!$row) return false;
  if ($chequeId !== null && (int)$row['cheque_id'] !== (int)$chequeId) return false;
  q('DELETE FROM challenges WHERE id = ?', [$row['id']]);
  return true;
}

function check_client_data($clientDataB64, $type) {
  $json = b64u_dec($clientDataB64);
  $cd = json_decode($json, true);
  if (!is_array($cd)) fail('Face check data is not valid');
  if (($cd['type'] ?? '') !== $type) fail('Face check type is not valid');
  if (!in_array($cd['origin'] ?? '', expected_origins(), true)) fail('Face check came from the wrong website');
  return [$cd, $json];
}

function spki_to_pem($der) {
  return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

// Verifies a WebAuthn assertion (the phone's Face ID / fingerprint signature). Returns true or stops with an error.
function verify_assertion($user, $chequeId, $a) {
  $credId = (string)($a['id'] ?? '');
  $cred = one('SELECT * FROM credentials WHERE user_id = ? AND cred_id = ?', [$user['id'], $credId]);
  if (!$cred) fail('This phone is not set up for Face ID yet');

  list($cd, $clientJson) = check_client_data($a['clientDataJSON'] ?? '', 'webauthn.get');
  if (!take_challenge($user['id'], 'approve', $cd['challenge'] ?? '', $chequeId)) fail('Face check expired. Please scan again.');

  $authData = b64u_dec($a['authenticatorData'] ?? '');
  if (strlen($authData) < 37) fail('Face check data is too short');
  if (!hash_equals(hash('sha256', rp_id(), true), substr($authData, 0, 32))) fail('Face check was for a different website');
  $flags = ord($authData[32]);
  if (!($flags & 0x01)) fail('Face check: user was not present');
  if (!($flags & 0x04)) fail('Face check: face or fingerprint was not verified');

  $signed = $authData . hash('sha256', $clientJson, true);
  $sig = b64u_dec($a['signature'] ?? '');
  $ok = openssl_verify($signed, $sig, $cred['public_key_pem'], OPENSSL_ALGO_SHA256);
  if ($ok !== 1) fail('Face check signature did not match');

  q('UPDATE credentials SET last_used_at = ? WHERE id = ?', [now(), $cred['id']]);
  return true;
}
