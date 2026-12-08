// Sharing a rep page: link-preview versioning, the visitor "save contact"
// card (vCard), and the owner's ready-to-send messages.
//
// Privacy rule: everything here is built from the public `reps` columns
// (lib/repColumns.js) and what the rep put on the page. The rep's private
// `reps.phone` is never used; a phone number goes on the contact card only if
// the rep published it as a Text or WhatsApp message button.

import { SITE_URL, DOMAIN } from './site';
import { e164 } from './contact';
import { cleanLinks, firstName } from './repBlocks';

export const pageUrl = (slug) => `${SITE_URL}/${slug}`;

// The link visitors forward. `?via=share` lets the page count visits that came
// from a forwarded link; the page strips it from the address bar on arrival.
export const visitorShareUrl = (slug) => `${pageUrl(slug)}?via=share`;

// Short, stable hash of what the preview image shows. Messaging apps cache a
// preview image by URL, so the image URL changes when the rep changes any of it.
export function previewVersion(rep, hero) {
  const s = [rep.name, rep.title, rep.city, rep.photo_url, rep.accent, rep.badge_tier, hero?.headline, hero?.highlight].join('|');
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export const previewImageUrl = (rep, hero) => `${SITE_URL}/api/og/${encodeURIComponent(rep.slug)}?v=${previewVersion(rep, hero)}`;

// ── vCard (RFC 6350, version 3.0 for the widest phone support) ───────────────

// Escape a vCard text value.
const esc = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

// Fold lines longer than 75 octets (continuation lines start with a space).
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (curLen + n > limit) { out.push(cur); cur = ''; curLen = 0; }
    cur += ch;
    curLen += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const SOCIAL_TYPES = [
  [/instagram\.com/i, 'Instagram'],
  [/(facebook|fb)\.com/i, 'Facebook'],
  [/linkedin\.com/i, 'LinkedIn'],
  [/tiktok\.com/i, 'TikTok'],
  [/(twitter|x)\.com/i, 'X'],
  [/youtube\.com|youtu\.be/i, 'YouTube'],
];

// rep: public columns. blocks: normalized blocks. photo: optional { type, base64 }.
export function buildVCard(rep, blocks, photo) {
  const name = String(rep.name || '').trim() || rep.slug;
  const parts = name.split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0];

  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(last)};${esc(first)};;;`, `FN:${esc(name)}`];
  if (rep.title) lines.push(`TITLE:${esc(rep.title)}`);

  // Published message-button numbers only (see the privacy rule above).
  const form = blocks.find(b => b.type === 'lead_capture' && b.visible !== false)?.data?.lead_capture?.form
    || rep.lead_capture?.form || {};
  const buttons = form.message_buttons || {};
  const text = e164(buttons.text);
  const wa = e164(buttons.whatsapp);
  if (text) lines.push(`TEL;TYPE=CELL:+${text}`);
  if (wa && wa !== text) lines.push(`TEL;TYPE=CELL:+${wa}`);

  if (rep.city) {
    const [city, region] = String(rep.city).split(/,\s*/);
    lines.push(`ADR;TYPE=WORK:;;;${esc(city)};${esc(region || '')};;`);
  }

  lines.push(`URL:${pageUrl(rep.slug)}`);
  const links = cleanLinks(blocks.find(b => b.type === 'links' && b.visible !== false)?.data?.links);
  for (const l of links) {
    const social = SOCIAL_TYPES.find(([re]) => re.test(l.url));
    if (social) lines.push(`X-SOCIALPROFILE;TYPE=${social[1].toLowerCase()}:${l.url}`);
  }

  lines.push(`NOTE:${esc(`${firstName(name)}'s page: ${DOMAIN}/${rep.slug}\nSaved from ProPages.`)}`);
  if (photo?.base64) lines.push(`PHOTO;ENCODING=b;TYPE=${photo.type === 'png' ? 'PNG' : 'JPEG'}:${photo.base64}`);
  lines.push('END:VCARD');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function vcardFilename(rep) {
  const base = String(rep.name || rep.slug).normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  return `${base || 'contact'}.vcf`;
}

// ── Owner share kit: ready-to-send messages ──────────────────────────────────

// "Free Roof Inspection" → "a free roof inspection". Labels that aren't an
// offer ("Check Availability") return null and the message words around it.
export function offerPhrase(label) {
  const s = String(label || '').trim();
  if (!/^free\s/i.test(s)) return null;
  return `a ${s.toLowerCase()}`;
}

const noArrow = (s) => String(s || '').replace(/\s*→\s*$/, '').trim();

export function shareMessages({ rep, defaults, hero, formLabel }) {
  const url = pageUrl(rep.slug);
  const me = firstName(rep.name);
  const offer = offerPhrase(formLabel || defaults?.form?.label);
  const cta = noArrow(hero?.cta || defaults?.cta);
  const where = [rep.title, rep.city ? `in ${rep.city}` : ''].filter(Boolean).join(' ');

  return [
    {
      key: 'met',
      label: 'After you meet someone',
      text: `Hi, it's ${me || 'me'}. Great talking with you today! Here's my page with everything we covered and an easy way to reach me: ${url}`,
    },
    {
      key: 'followup',
      label: 'Follow-up',
      text: offer
        ? `Hi, ${me || 'it\'s me'} here, just following up. If you'd like ${offer}, you can request it in about a minute here: ${url}`
        : `Hi, ${me || 'it\'s me'} here, just following up. Whenever you're ready, you can reach me in about a minute here: ${url}`,
    },
    {
      key: 'referral',
      label: 'Ask for a referral',
      text: `Thanks again for working with me! If you know anyone who could use the same help, feel free to pass along my page: ${url}`,
    },
    {
      key: 'bio',
      label: 'Bio line (Instagram, Facebook, TikTok)',
      text: [where, cta ? `${cta} ↓` : ''].filter(Boolean).join(' · ') || `${DOMAIN}/${rep.slug}`,
      note: `Put ${DOMAIN}/${rep.slug} in your profile's link field.`,
    },
  ];
}
