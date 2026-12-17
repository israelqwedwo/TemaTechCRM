import { useState } from 'react';
import { PHOTOS } from '../../config/images';

/**
 * Shows /public/photos/<slot>.jpg. If that file has not been added yet it shows the slot's illustration,
 * or a plain indigo panel when the slot has none, so the page never looks broken.
 */
export default function Photo({ slot, className = '', eager = false }) {
  const p = PHOTOS[slot];
  const [src, setSrc] = useState(p.src);
  if (!src) return <div role="img" aria-label={p.alt} className={`bg-gradient-to-br from-primary-700 via-primary-800 to-primary-950 ${className}`} />;
  return <img src={src} alt={p.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setSrc(p.fallback || null)} className={`object-cover ${className}`} />;
}
