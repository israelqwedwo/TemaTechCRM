import { PHOTOS } from '../../config/images';

/** Consistent, accessible photo treatment for the public pages. */
export default function Photo({ slot = 'trade', className = '', eager = false, alt }) {
  const photo = PHOTOS[slot] || PHOTOS.trade;
  return (
    <img
      src={photo.src}
      alt={alt || photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}
