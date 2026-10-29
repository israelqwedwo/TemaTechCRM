import { useEffect, useState } from 'react';
import { api } from '../services/api';

let cache = null;
let inflight = null;
const listeners = new Set();

function applyBrand(s) {
  // Browser-tab icon follows the logo the Super Admin uploaded in Site Studio.
  try {
    const href = s.logo_url || '/favicon.svg';
    let link = document.querySelector("link[rel='icon']");
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.removeAttribute('type'); link.href = href;
    if (s.site_name) document.title = s.site_name;
  } catch { /* non-browser */ }
}

export function refreshSiteSettings() {
  inflight = api.dashboard.getPublic().then(({ settings }) => { cache = settings || {}; applyBrand(cache); listeners.forEach((fn) => fn(cache)); return cache; }).catch(() => ({}));
  return inflight;
}

// Public site settings (identity, hero, contact...) edited in Site Studio.
export default function useSiteSettings() {
  const [settings, setSettings] = useState(cache || {});
  useEffect(() => {
    listeners.add(setSettings);
    if (!cache && !inflight) refreshSiteSettings();
    else if (cache) setSettings(cache);
    else inflight.then((c) => setSettings(c || {}));
    return () => { listeners.delete(setSettings); };
  }, []);
  return settings;
}
