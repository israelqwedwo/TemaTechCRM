import { useState } from 'react';
import { PHOTOS } from '../../config/images';

export default function Photo({ slot, className = '', eager = false }) {
  const p = PHOTOS[slot] || PHOTOS.student;
  const [src, setSrc] = useState(p.src);
  if (!src) return <div role="img" aria-label={p.alt} className={`bg-gradient-to-br from-primary-700 via-primary-800 to-primary-950 ${className}`} />;
  return <img src={src} alt={p.alt} title={p.credit ? `Photo: ${p.credit}` : p.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setSrc(p.fallback || null)} className={`object-cover ${className}`} />;
}
