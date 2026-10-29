// Small shared helpers for public pages.
const KEYWORDS = [
  ['electric', 'electrical'], ['weld', 'welding'], ['motor', 'motor'], ['auto', 'motor'], ['plumb', 'plumbing'], ['pipe', 'plumbing'],
  ['fashion', 'fashion'], ['tailor', 'fashion'], ['photo', 'photo'], ['media', 'photo'], ['carpent', 'carpentry'], ['joiner', 'carpentry'],
  ['electronic', 'electronics'], ['ict', 'electronics'], ['comput', 'electronics'],
];
export function programImage(program) {
  const text = `${program?.name || ''} ${program?.code || ''}`.toLowerCase();
  const hit = KEYWORDS.find(([k]) => text.includes(k));
  return hit ? `/samples/prog-${hit[1]}.svg` : '/samples/hero-workshop.svg';
}
export const fmtDate = (d) => { try { return new Date(String(d).replace(' ', 'T') + (String(d).includes('T') || String(d).includes('Z') ? '' : 'Z')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'T';
