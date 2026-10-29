import sanitizeHtml from 'sanitize-html';

// Rich text written by staff/authors is rendered with innerHTML on public pages,
// so it is cleaned on the way IN (here) and again on the way OUT (DOMPurify in the client).
const RICH_TEXT = {
  allowedTags: ['h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre', 'span', 'div'],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['class'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, rel: 'noopener noreferrer nofollow', ...(attribs.target ? { target: '_blank' } : {}) } }),
  },
};

export function cleanHtml(value) {
  return sanitizeHtml(String(value ?? ''), RICH_TEXT);
}

export function cleanText(value, max = 5000) {
  return sanitizeHtml(String(value ?? ''), { allowedTags: [], allowedAttributes: {} }).replace(/&amp;/g, '&').trim().slice(0, max);
}

/** Accepts only images we uploaded or plain https image URLs. Returns null when empty, undefined when invalid. */
export function cleanImageUrl(value) {
  const v = String(value ?? '').trim();
  if (!v) return null;
  if (/^\/uploads\/[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(v)) return v;
  if (/^https:\/\/[^\s"'<>]+$/i.test(v)) return v;
  return undefined;
}

/** Resume / portfolio links: https URL or a plain file name. javascript:, data: etc. are rejected (null). */
export function cleanLink(value, max = 500) {
  const v = String(value ?? '').trim().slice(0, max);
  if (!v) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:\/\//i.test(v)) return null;
  return v;
}
