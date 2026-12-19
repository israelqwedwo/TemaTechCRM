/**
 * Ghana-specific documentary photographs from Wikimedia Commons.
 * Credits and source links are kept with each image so attribution stays attached to the asset.
 * These are Ghanaian people, workshops and campuses; they are not represented as Tema Tech Institute photos.
 */
const commons = (file, alt, credit, page) => ({
  src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1400`,
  fallback: null,
  alt,
  credit,
  creditUrl: page,
});

const PHOTOS = {
  hero: commons(
    'A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg',
    'A Ghanaian technical university student demonstrating welding skills',
    'Tahiru Rajab · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg'
  ),
  welding: commons(
    'A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg',
    'A Ghanaian student practising welding at a technical university',
    'Tahiru Rajab · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg'
  ),
  electrical: commons(
    'Technical trainings in Ghana.jpg',
    'Technical skills training in Ghana',
    'Christian Yakubu · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Technical_trainings_in_Ghana.jpg'
  ),
  fashion: commons(
    'A Ghanaian Fasion Designer.jpg',
    'A Ghanaian fashion designer sewing a garment',
    'Gkbediako · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:A_Ghanaian_Fasion_Designer.jpg'
  ),
  campus: commons(
    'Entrance of Accra Technical Training Center.jpg',
    'Entrance of a technical training centre in Accra, Ghana',
    'Benard 930 · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Entrance_of_Accra_Technical_Training_Center.jpg'
  ),
  story: commons(
    'Webster University Ghana Undergraduates.jpg',
    'Undergraduate students at a Ghanaian university',
    'OwusuCitadel · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Webster_University_Ghana_Undergraduates.jpg'
  ),
  tailoring: commons(
    'Workers in the Ghana dressmaking factory.jpg',
    'Workers in a Ghanaian dressmaking workshop',
    'Kojo Gyenyame · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Workers_in_the_Ghana_dressmaking_factory.jpg'
  ),
  student: commons(
    'Technical trainings in Ghana 23444.jpg',
    'Technical training activity in Ghana',
    'Christian Yakubu · CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Technical_trainings_in_Ghana_23444.jpg'
  ),
};

export { PHOTOS };

export function getProgramPhoto(program = {}) {
  const label = `${program.name || ''} ${program.category || ''} ${program.description || ''}`.toLowerCase();
  if (/weld|fabricat|metal|forge/.test(label)) return PHOTOS.welding;
  if (/electr|electron|solar|refrigerat|air condition|telecom|computer|ict|network/.test(label)) return PHOTOS.electrical;
  if (/fashion|garment|tailor|textile|dress|sew/.test(label)) return PHOTOS.fashion;
  if (/construct|build|mason|carpent|wood|plumb|civil/.test(label)) return PHOTOS.student;
  if (/cater|food|hospitality|cook|hotel/.test(label)) return PHOTOS.story;
  if (/business|account|market|office|secretar|management/.test(label)) return PHOTOS.story;
  if (/graphic|design|photo|art|print/.test(label)) return PHOTOS.fashion;
  if (/mechanic|automotive|motor|vehicle|machin|fitting/.test(label)) return PHOTOS.welding;
  return PHOTOS.student;
}

export function getProductPhoto(product = {}) {
  const label = `${product.title || ''} ${product.description || ''} ${product.seller_trade || ''} ${product.category || ''}`.toLowerCase();
  if (/cloth|dress|shirt|fashion|tailor|sew|fabric|bag/.test(label)) return PHOTOS.tailoring;
  if (/weld|metal|gate|iron|fabricat/.test(label)) return PHOTOS.welding;
  if (/electr|wire|solar|lamp|repair|computer|phone/.test(label)) return PHOTOS.electrical;
  if (/wood|furniture|chair|table|carpent/.test(label)) return PHOTOS.student;
  if (/food|cake|cater|snack|bread/.test(label)) return PHOTOS.story;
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
