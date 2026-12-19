import { useState } from 'react';
import { PHOTOS } from '../../config/images';

export default function Photo({ slot, className = '', eager = false }) {
  const p = PHOTOS[slot] || PHOTOS.student;
  const [src, setSrc] = useState(p.src);
  const [failed, setFailed] = useState(false);
  const isAbsolute = className.split(/\\s+/).includes('absolute');
  const handleError = () => {
    if (failed) { setSrc(null); return; }
    setFailed(true);
    setSrc(p.fallback || (slot !== 'student' ? PHOTOS.student.src : null));
  };
  if (!src) return <div role="img" aria-label={p.alt} className={`bg-gradient-to-br from-primary-700 via-primary-800 to-primary-950 ${className}`} />;
  return (
    <div className={`${isAbsolute ? '' : 'relative'} block overflow-hidden ${className}`}>
      <img src={src} alt={p.alt} title={p.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={handleError} className="absolute inset-0 h-full w-full object-cover" />
      {p.creditUrl && <a href={p.creditUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="absolute bottom-2 right-2 z-20 max-w-[85%] truncate rounded bg-black/65 px-2 py-1 text-[9px] leading-tight text-white/90 hover:bg-black/85" aria-label={`Photo credit: ${p.credit}`}>Photo: {p.credit}</a>}
    </div>
  );
}
