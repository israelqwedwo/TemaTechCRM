/** Real photographic image sources for the TemaTech presentation. Replace URLs with approved institute-owned photos when available. */
const photo = (id, alt) => ({
  src: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=85`,
  fallback: null,
  alt,
});

export const PHOTOS = {
  hero: photo('photo-1581092160562-40aa08e78837', 'Technical students working together in a practical engineering workshop'),
  welding: photo('photo-1504917595217-d4dc5ebe6122', 'Metal fabrication and welding workshop'),
  electrical: photo('photo-1581092921461-eab62e97a780', 'Electrical and engineering practical training'),
  fashion: photo('photo-1529139574466-a303027c1d8b', 'Fashion design and garment styling'),
  campus: photo('photo-1523050854058-8df90110c9f1', 'Students walking through a university campus'),
  story: photo('photo-1521737711867-e3b97375f902', 'Students and instructors collaborating on a project'),
};

/** Select a relevant photograph for each programme card, with varied fallbacks. */
export function getProgramPhoto(program = {}) {
  const label = `${program.name || ''} ${program.category || ''} ${program.description || ''}`.toLowerCase();
  if (/weld|fabricat|metal|mechanic|automotive|machin|fitting/.test(label)) return photo('photo-1504917595217-d4dc5ebe6122', 'Metal fabrication practical training');
  if (/electr|electron|solar|refrigerat|air condition|telecom|computer|ict|network/.test(label)) return photo('photo-1581092921461-eab62e97a780', 'Electrical and technical practical training');
  if (/fashion|garment|tailor|textile|dress|sew/.test(label)) return photo('photo-1529139574466-a303027c1d8b', 'Fashion and garment design');
  if (/construct|build|mason|carpent|wood|plumb|civil/.test(label)) return photo('photo-1504307651254-35680f356dfd', 'Construction and building skills training');
  if (/cater|food|hospitality|cook|hotel/.test(label)) return photo('photo-1556911220-bff31c812dba', 'Hospitality and food preparation training');
  if (/business|account|market|office|secretar/.test(label)) return photo('photo-1521737711867-e3b97375f902', 'Students collaborating on a project');
  if (/graphic|design|photo|art|print/.test(label)) return photo('photo-1545235617-9465d2a55698', 'Creative design workspace');
  return photo('photo-1581092160562-40aa08e78837', 'Students learning practical technical skills');
}
