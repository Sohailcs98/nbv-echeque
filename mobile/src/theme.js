// Colours and small helpers shared by every screen.

export const C = {
  navy: '#061230',
  navy2: '#0A1A3F',
  royal: '#1E4FD8',
  electric: '#2F7BFF',
  turq: '#2DD4BF',
  turqDark: '#0E9F8E',
  ink: '#0B1530',
  muted: '#5B6880',
  faint: '#8A96AD',
  line: '#E3E9F2',
  bg: '#F4F7FB',
  white: '#FFFFFF',
  green: '#10B981',
  greenDark: '#047857',
  greenBg: '#DDF7EC',
  amber: '#B45309',
  amberBg: '#FFF6E5',
  red: '#DC2626',
  redBg: '#FDECEC',
  blueBg: '#E7EEFF',
  violet: '#6D28D9',
  violetBg: '#F0EAFF',
};

// 4820000 -> "4,820,000"
export function group(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 4820000 -> "VUV 4,820,000"
export function vuv(n) {
  return 'VUV ' + group(n);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Date -> "15 Jul 2028"
export function formatDate(d) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

export const shadow = {
  shadowColor: '#0A1A3F',
  shadowOpacity: 0.12,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};
