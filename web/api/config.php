<?php
// Settings for the E-Cheque test backend. Safe to edit.

// Where the database lives: a folder OUTSIDE the website, so nobody can download it.
// On the server this is /home/USER/nbv-data
define('DATA_DIR', dirname(__DIR__, 2) . '/nbv-data');
define('DB_FILE', DATA_DIR . '/echeque.sqlite');

// Test mode: the 6-digit "SMS" code is shown on screen instead of being sent.
define('TEST_MODE', true);

// If a phone has no Face ID / fingerprint, allow a simulated face scan (recorded as "simulated").
define('ALLOW_SIMULATED_FACE', true);

// Payments of this amount (VUV) or more need TWO directors. Smaller ones need one.
define('TWO_DIRECTOR_LIMIT', 500000);

// How long a login lasts (seconds). 12 hours.
define('SESSION_TTL', 12 * 3600);

// Payees testers can choose when writing an E-Cheque.
const PAYEES = [
  'p1' => ['name' => 'Island Fuel Depot Ltd',     'account' => 'NBV ••4471',  'ini' => 'IF', 'color' => '#F59E0B'],
  'p2' => ['name' => 'Pacific Hardware Supplies', 'account' => 'BSP ••2093',  'ini' => 'PH', 'color' => '#2DD4BF'],
  'p3' => ['name' => 'Santo Copra Co-op',         'account' => 'NBV ••8812',  'ini' => 'SC', 'color' => '#10B981'],
  'p4' => ['name' => 'Efate Wholesale',           'account' => 'ANZ ••3307',  'ini' => 'EW', 'color' => '#6366F1'],
  'p5' => ['name' => 'Island Hardware & Timber',  'account' => 'BRED ••5120', 'ini' => 'IH', 'color' => '#EF4444'],
];
