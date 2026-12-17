/**
 * Photo slots for the public site.
 * Put real photos in /public/photos using these file names (JPG, about 1600px wide, under 400 KB).
 * Until a file exists the slot shows the illustrated fallback, so nothing looks broken.
 * Use photos the school owns or free-licence photos (Unsplash, Pexels). Get parental consent before publishing pupils' photos.
 */
export const PHOTOS = {
  hero:     { src: '/photos/hero.jpg',     fallback: null, alt: 'Learners at work in a Tema Technical Institute workshop' },
  welding:  { src: '/photos/welding.jpg',  fallback: '/samples/prog-welding.svg',  alt: 'A learner welding a steel frame' },
  electrical:{ src: '/photos/electrical.jpg', fallback: '/samples/prog-electronics.svg', alt: 'Learners wiring a distribution board' },
  fashion:  { src: '/photos/fashion.jpg',  fallback: '/samples/prog-fashion.svg',  alt: 'Fashion and design learners at sewing machines' },
  campus:   { src: '/photos/campus.jpg',   fallback: null, alt: 'The Tema Technical Institute campus' },
  story:    { src: '/photos/story.jpg',    fallback: null, alt: 'Staff and learners together' },
};
