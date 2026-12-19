/**
 * Ghanaian photographs from Wikimedia Commons. The footer credits their creators
 * and links the CC BY-SA 4.0 licence; the classroom image is a USAID public-domain work.
 */
const commons = (file) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1800`;

export const PHOTOS = {
  hero: { src: commons('A&B Cluster Schools Accra opening classroom B002a.jpg'), fallback: null, alt: 'Ghanaian learners in a bright classroom in Accra' },
  welding: { src: commons('A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg'), fallback: null, alt: 'A student welder practising at a Ghanaian technical university' },
  electrical: { src: commons('Fixing a changeover switch.jpg'), fallback: null, alt: 'A Ghanaian electrical technician working on a changeover switch' },
  fashion: { src: commons('A Ghanaian Fasion Designer.jpg'), fallback: null, alt: 'A Ghanaian fashion designer sewing a dress' },
  campus: { src: commons('Students playing ampe 06.jpg'), fallback: null, alt: 'Students playing together on a school compound in Ghana' },
  story: { src: commons('Carpenter Ghana.jpg'), fallback: null, alt: 'A young Ghanaian carpenter building a chair in his workshop' },
  carpentry: { src: commons('Carpenter Ghana.jpg'), fallback: null, alt: 'A young Ghanaian carpenter building a chair in his workshop' },
  trade: { src: commons('Ghanaian metal work boy.jpg'), fallback: null, alt: 'A Ghanaian apprentice working with metal in a machine shop' },
  classroom: { src: commons('A&B Cluster Schools Accra opening classroom B002a.jpg'), fallback: null, alt: 'Students learning in a Ghanaian classroom' },
  workshop: { src: commons('A Student Welder Exhibiting His Talent At Tamale Technical University Practice.jpg'), fallback: null, alt: 'Practical vocational training in Ghana' },
};
