import { useState } from 'react';
import { initials } from '../../lib';

const GRADS = ['from-primary-900 to-primary-600', 'from-primary-700 to-teal-500', 'from-primary-900 to-violet-600', 'from-primary-800 to-amber-500', 'from-primary-900 to-emerald-600'];

// Shows (in order): an emoji sticker, an uploaded/https picture, or a clean initials badge.
export default function Avatar({ src, name = '', className = '' }) {
  const [failed, setFailed] = useState(false);
  const value = String(src || '');
  const isImage = /^(https?:\/\/|\/)/.test(value) && !/dicebear\.com/.test(value);
  if (value && !isImage && !/dicebear\.com/.test(value)) {
    return <div aria-label={name || 'Profile avatar'} title={name || ''} className={`${className} flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 select-none leading-none`} style={{ fontSize: '1.15em' }}>{value}</div>;
  }
  if (isImage && !failed) return <img src={value} alt={name} className={`${className} object-cover`} onError={() => setFailed(true)} />;
  const grad = GRADS[(name.charCodeAt(0) || 0) % GRADS.length];
  return <div aria-label={name} title={name} className={`${className} flex items-center justify-center bg-gradient-to-br ${grad} text-white font-bold select-none`} style={{ fontSize: '0.8em' }}>{initials(name)}</div>;
}
