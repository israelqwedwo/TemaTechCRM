/**
 * Real photographs documenting technical trades, vocational education and campus life in Ghana.
 * Images are sourced from Wikimedia Commons and used under their listed Creative Commons licences.
 * These are Ghanaian reference photos, not photographs of Tema Technical Institute unless explicitly stated.
 */
const commons = (file, alt, credit, page) => ({
  src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1400`,
  fallback: null,
  alt,
  credit,
  creditUrl: page,
});

export const PHOTOS = {
  hero: commons('A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg', 'A Ghanaian technical university student demonstrating welding skills', 'Tahiru Rajab · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg'),
  welding: commons('A Ghanaian Metal Fabricator working.jpg', 'A Ghanaian metal fabricator working in a workshop', 'Gkbediako · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_Metal_Fabricator_working.jpg'),
  electrical: commons('Electricians at work.jpg', 'Ghanaian electricians working on a building project', 'E. Stanley Ukeni · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Electricians_at_work.jpg'),
  fashion: commons('A Ghanaian Fasion Designer.jpg', 'A Ghanaian fashion designer sewing a garment', 'Gkbediako · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_Fasion_Designer.jpg'),
  campus: commons('Entrance of Accra Technical Training Center.jpg', 'Entrance of Accra Technical Training Center in Ghana', 'Benard 930 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Entrance_of_Accra_Technical_Training_Center.jpg'),
  story: commons('Accra Technical Training Centre (ATTC) Cadet.jpg', 'Technical training centre cadets at a Ghana Independence Day event', 'Yaw tuba · CC0 1.0', 'https://commons.wikimedia.org/wiki/File:Accra_Technical_Training_Centre_(ATTC)_Cadet.jpg'),
  tailoring: commons('Workers in the Ghana dressmaking factory.jpg', 'Workers in a Ghanaian dressmaking factory', 'Kojo Gyenyame · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Workers_in_the_Ghana_dressmaking_factory.jpg'),
  solar: commons('Solar installation technician 1.jpg', 'A Ghanaian technician checking a solar panel installation', 'SAgbley · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Solar_installation_technician_1.jpg'),
  mechanic: commons('A Ghanaian mechanic.jpg', 'A Ghanaian mechanic repairing a vehicle', 'Celestinesucess · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_mechanic.jpg'),
  refrigeration: commons('A Ghanaian Fridge Repairer.jpg', 'A Ghanaian refrigeration technician repairing a refrigerator', 'Gkbediako · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_Fridge_Repairer.jpg'),
  student: commons('A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg', 'A Ghanaian technical student practising welding', 'Tahiru Rajab · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg'),
};

export function getProgramPhoto(program = {}) {
  const label = `${program.name || ''} ${program.category || ''} ${program.description || ''}`.toLowerCase();
  if (/weld|fabricat|metal|forge/.test(label)) return PHOTOS.welding;
  if (/electr|electron|solar|renewable|telecom|network/.test(label)) return PHOTOS.solar;
  if (/refrigerat|air condition|cooling/.test(label)) return PHOTOS.refrigeration;
  if (/computer|ict|hardware|software|information technology/.test(label)) return PHOTOS.electrical;
  if (/fashion|garment|tailor|textile|dress|sew/.test(label)) return PHOTOS.fashion;
  if (/construct|build|mason|carpent|wood|plumb|civil/.test(label)) return PHOTOS.student;
  if (/cater|food|hospitality|cook|hotel/.test(label)) return PHOTOS.story;
  if (/business|account|market|office|secretar|management/.test(label)) return PHOTOS.story;
  if (/graphic|design|photo|art|print/.test(label)) return PHOTOS.fashion;
  if (/mechanic|automotive|motor|vehicle|machin|fitting/.test(label)) return PHOTOS.mechanic;
  return PHOTOS.student;
}

export function getProductPhoto(product = {}) {
  const label = `${product.title || ''} ${product.description || ''} ${product.seller_trade || ''} ${product.category || ''}`.toLowerCase();
  if (/cloth|dress|shirt|fashion|tailor|sew|fabric|bag/.test(label)) return PHOTOS.tailoring;
  if (/weld|metal|gate|iron|fabricat/.test(label)) return PHOTOS.welding;
  if (/electr|wire|solar|lamp|computer|phone|repair/.test(label)) return PHOTOS.electrical;
  if (/wood|furniture|chair|table|carpent/.test(label)) return PHOTOS.student;
  if (/food|cake|cater|snack|bread/.test(label)) return PHOTOS.story;
  if (/car|motor|vehicle|mechanic/.test(label)) return PHOTOS.mechanic;
  return PHOTOS.student;
}

export function getArticlePhoto(post = {}) {
  const label = `${post.title || ''} ${post.excerpt || ''} ${post.category_name || ''} ${post.content || ''}`.toLowerCase();
  if (/weld|fabricat|metal/.test(label)) return PHOTOS.welding;
  if (/electr|engineer|technology|computer|ict|innovation/.test(label)) return PHOTOS.electrical;
  if (/fashion|tailor|garment|dress|sew/.test(label)) return PHOTOS.fashion;
  if (/campus|student|graduat|admission|award|event|sports/.test(label)) return PHOTOS.story;
  return PHOTOS.student;
}
