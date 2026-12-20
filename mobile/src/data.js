// Sample data for the demo. Nothing here talks to a real bank.
// In the production app these values come from NBV's systems through a secure API.

export const COMPANY = {
  name: 'Tanna Agri Supplies Ltd',
  approver: 'J. Kalo',
  approverRole: 'Managing Director',
  phoneMasked: '+678 ••• ••47',
};

export const INITIAL_ACCOUNT = {
  available: 4820000, // money the business can use now
  reserved: 1250000, // money already set aside for E-Cheques
};

// PayAfter is a proposed NBV lending feature. Shown here for demonstration only.
export const INITIAL_PAYAFTER = {
  limit: 750000,
  used: 165000,
};

export const PAYEES = [
  { id: 'p1', name: 'Island Fuel Depot Ltd', account: 'NBV ••4471', initials: 'IF', color: '#F59E0B' },
  { id: 'p2', name: 'Pacific Hardware Supplies', account: 'BSP ••2093', initials: 'PH', color: '#2DD4BF' },
  { id: 'p3', name: 'Santo Copra Co-op', account: 'NBV ••8812', initials: 'SC', color: '#10B981' },
  { id: 'p4', name: 'Efate Wholesale', account: 'ANZ ••3307', initials: 'EW', color: '#6366F1' },
  { id: 'p5', name: 'Island Hardware & Timber', account: 'BRED ••5120', initials: 'IH', color: '#EF4444' },
];

export const INITIAL_CHEQUES = [
  {
    id: 'ECQ-2028-000418',
    payee: 'Island Fuel Depot Ltd',
    initials: 'IF',
    color: '#F59E0B',
    amount: 385000,
    date: '15 Jul 2028',
    status: 'reserved',
  },
  {
    id: 'ECQ-2028-000417',
    payee: 'Pacific Hardware Supplies',
    initials: 'PH',
    color: '#2DD4BF',
    amount: 126500,
    date: '12 Jul 2028',
    status: 'awaiting',
  },
  { id: 'ECQ-2028-000416', payee: 'Santo Copra Co-op', initials: 'SC', color: '#10B981', amount: 940000, date: '30 Jul 2028', status: 'scheduled' },
  { id: 'ECQ-2028-000415', payee: 'Efate Wholesale', initials: 'EW', color: '#6366F1', amount: 212750, date: '8 Jul 2028', status: 'cleared' },
];

// Labels and colours for each status pill.
export const STATUS = {
  reserved: { label: 'Money set aside', kind: 'blue' },
  awaiting: { label: 'Needs approval', kind: 'amber' },
  scheduled: { label: 'Scheduled', kind: 'violet' },
  cleared: { label: 'Paid', kind: 'green' },
  paid: { label: 'Paid', kind: 'green' },
};

// The QR code a shop shows. Make your own test code at any QR generator using text like:
// {"merchant":"Island Hardware & Timber","amount":145000,"ref":"INV-4092","items":"Cement and rebar"}
export const DEMO_QR = {
  merchant: 'Pacific Hardware Supplies',
  amount: 126000,
  ref: 'INV-4092',
  items: 'Roofing iron & fixings',
};

export function parseQr(text) {
  try {
    const o = JSON.parse(text);
    const amount = Number(o.amount);
    if (o.merchant && amount > 0) {
      return {
        merchant: String(o.merchant).slice(0, 60),
        amount: Math.round(amount),
        ref: o.ref ? String(o.ref).slice(0, 30) : 'QR-' + Date.now().toString().slice(-5),
        items: o.items ? String(o.items).slice(0, 60) : '',
      };
    }
  } catch (e) {
    // not JSON, so not one of our codes
  }
  return null;
}

export function initialsOf(name) {
  return name
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

// Next reference number, e.g. ECQ-2028-000419
export function nextRef(cheques) {
  const nums = cheques.map((c) => parseInt(c.id.split('-').pop(), 10)).filter((n) => !isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return 'ECQ-2028-' + String(next).padStart(6, '0');
}
