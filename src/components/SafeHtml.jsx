import { useMemo } from 'react';
import DOMPurify from 'dompurify';

// All CMS HTML is sanitised on the server when saved, and again here when displayed (defence in depth).
export default function SafeHtml({ html, className = '' }) {
  const clean = useMemo(() => DOMPurify.sanitize(String(html || ''), { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input'], FORBID_ATTR: ['style'] }), [html]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
