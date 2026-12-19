/**
 * Ghanaian documentary and commercial photography. Credits link to each original source.
 * These images depict Ghanaian people and places, not Tema Technical Institute itself.
 */
const commons = (file, alt, credit, page) => ({
  src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1600`,
  fallback: null, alt, credit, creditUrl: page,
});
export const PHOTOS = {
  hero: commons('A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg', 'A Ghanaian technical university student demonstrating welding skills', 'Tahiru Rajab · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg'),
  welding: commons('Welder 004.jpg', 'A Ghanaian master welder working in his workshop', 'Amuzujoe · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Welder_004.jpg'),
  electrical: commons('Solar installation technician 1.jpg', 'A Ghanaian technician checking a solar installation', 'SAgbley · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Solar_installation_technician_1.jpg'),
  fashion: commons('A Ghanaian Fashion Designer.jpg', 'A Ghanaian fashion designer sewing a dress', 'Gkbediako · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_Fashion_Designer.jpg'),
  campus: commons('Accra Technical University Ghana.jpg', 'Accra Technical University campus in Ghana', 'Amuzujoe · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Accra_Technical_University_Ghana.jpg'),
  story: commons('Wikibase training workshop at KNUST Ghana.jpg', 'Participants at a training workshop at KNUST in Ghana', 'Shahadusadik · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Wikibase_training_workshop_at_KNUST_Ghana.jpg'),
  tailoring: commons('Tailor 77.jpg', 'A Ghanaian tailor sewing garments', 'Amuzujoe · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Tailor_77.jpg'),
  shop: commons('Ahoom Retail Hub.jpg', 'A Ghanaian retail hub in Accra featuring locally made products', 'Cdanternii · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Ahoom_Retail_Hub.jpg'),
  market: commons('Ghanaian market.jpg', 'A busy Ghanaian business centre and market', 'Lynacly · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Ghanaian_market.jpg'),
  artisan: commons('Woven baskets and bags market stall Ghana.jpg', 'Handwoven baskets and bags at a Ghanaian craft market', 'Uduak123 · CC0 1.0', 'https://commons.wikimedia.org/wiki/File:Woven_baskets_and_bags_market_stall_Ghana.jpg'),
  mechanic: commons('A Ghanaian mechanic.jpg', 'A Ghanaian mechanic repairing a vehicle', 'Gkbediako · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:A_Ghanaian_mechanic.jpg'),
  student: commons('Wikibase training 2024 in Ghana 2.jpg', 'Participants at a Ghanaian university training workshop', 'Shahadusadik · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Wikibase_training_2024_in_Ghana_2.jpg'),
};
export function getProgramPhoto(program = {}) {
  const label = `${program.name || ''} ${program.category || ''} ${program.description || ''}`.toLowerCase();
  if (/weld|fabricat|metal|forge/.test(label)) return PHOTOS.welding;
  if (/electr|electron|solar|renewable|telecom|network/.test(label)) return PHOTOS.electrical;
  if (/refrigerat|air condition|cooling|mechanic|automotive|motor|vehicle|machin|fitting/.test(label)) return PHOTOS.mechanic;
  if (/computer|ict|hardware|software|information technology/.test(label)) return PHOTOS.story;
  if (/fashion|garment|tailor|textile|dress|sew/.test(label)) return PHOTOS.fashion;
  if (/construct|build|mason|carpent|wood|plumb|civil/.test(label)) return PHOTOS.welding;
  if (/cater|food|hospitality|cook|hotel/.test(label)) return PHOTOS.shop;
  if (/business|account|market|office|secretar|management/.test(label)) return PHOTOS.market;
  if (/graphic|design|photo|art|print/.test(label)) return PHOTOS.fashion;
  return PHOTOS.student;
}
export function getProductPhoto(product = {}) {
  const label = `${product.title || ''} ${product.description || ''} ${product.seller_trade || ''} ${product.category || ''}`.toLowerCase();
  if (/cloth|dress|shirt|fashion|tailor|sew|fabric|bag/.test(label)) return PHOTOS.tailoring;
  if (/weld|metal|gate|iron|fabricat/.test(label)) return PHOTOS.welding;
  if (/electr|wire|solar|lamp|computer|phone|repair/.test(label)) return PHOTOS.electrical;
  if (/wood|furniture|chair|table|carpent/.test(label)) return PHOTOS.artisan;
  if (/food|cake|cater|snack|bread/.test(label)) return PHOTOS.market;
  if (/car|motor|vehicle|mechanic/.test(label)) return PHOTOS.mechanic;
  return PHOTOS.shop;
}
export function getArticlePhoto(post = {}) {
  const label = `${post.title || ''} ${post.excerpt || ''} ${post.category_name || ''} ${post.content || ''}`.toLowerCase();
  if (/weld|fabricat|metal/.test(label)) return PHOTOS.welding;
  if (/electr|engineer|technology|computer|ict|innovation/.test(label)) return PHOTOS.electrical;
  if (/fashion|tailor|garment|dress|sew/.test(label)) return PHOTOS.fashion;
  if (/campus|student|graduat|admission|award|event|sports/.test(label)) return PHOTOS.story;
  if (/shop|market|business|entrepreneur/.test(label)) return PHOTOS.market;
  return PHOTOS.student;
}
