// Block helpers for rep pages: the default stack, the Billboard hero
// conversion for older pages, and the rules for what visitors may see.
//
// Block shape (reps.blocks, jsonb): { id, type, visible, data }

export function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

// New pages: Profile → Hero → Links → Lead form → Reviews.
// Every block starts with empty data and falls back to industry defaults.
export function buildDefaultBlocks() {
  return [
    { id: generateId(), type: 'profile',      visible: true, data: { size: 'medium' } },
    { id: generateId(), type: 'hero',         visible: true, data: {} },
    { id: generateId(), type: 'links',        visible: true, data: {} },
    { id: generateId(), type: 'lead_capture', visible: true, data: {} },
    { id: generateId(), type: 'testimonials', visible: true, data: {} },
  ];
}

// Profile block options (Dec 2026). The profile (photo, name, title, city,
// badge) is its own block, so a rep can follow it straight with Links for a
// classic link-in-bio page, or with the Hero for a landing page.
export const PROFILE_LAYOUTS = ['row', 'stack'];   // side by side | stacked, centered
export const PROFILE_SIZES = ['large', 'medium', 'small'];
export const profileLayout = (d) => (PROFILE_LAYOUTS.includes(d?.layout) ? d.layout : 'row');
export const profileSize = (d) => (PROFILE_SIZES.includes(d?.size) ? d.size : 'medium');

// The photo a page shows: the Profile block's, then the Hero's (pages from
// before the split), then the rep's column.
export function pagePhoto(blocks, rep) {
  const find = (type) => (blocks || []).find(b => b.type === type)?.data?.photo_url;
  return find('profile') || find('hero') || rep?.photo_url || null;
}

const LEGACY_PITCH_TYPES = ['headline', 'stats'];

// Brings any saved page to the current shape. Nothing is written to the
// database here; the new shape is saved the next time the rep edits.
//
// - Pages from Nov 2026 have one `hero` block that also showed the photo and
//   name. They get a Profile block just above the hero (same visibility; a
//   stable id so it saves cleanly).
// - Older pages have separate `profile`, `headline` and `stats` blocks. The
//   profile stays a Profile block; headline + stats become one Hero at the
//   position of the first of them (right after the profile if neither exists).
// - A page still in the old untouched default order (…hero, form, reviews,
//   links) moves Links up under the hero. Any order the rep chose is kept.
export function normalizeBlocks(blocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  let out;

  const hero = list.find(b => b.type === 'hero');
  if (hero) {
    out = list.filter(b => !LEGACY_PITCH_TYPES.includes(b.type));
    if (!out.some(b => b.type === 'profile')) {
      const i = out.indexOf(hero);
      // Pages from before the split keep the size they had (Large).
      const profile = { id: `${hero.id}-p`, type: 'profile', visible: hero.visible !== false, data: { size: 'large' } };
      if (hero.data?.photo_url) profile.data.photo_url = hero.data.photo_url;
      out = [...out.slice(0, i), profile, ...out.slice(i)];
    }
  } else if (list.some(b => b.type === 'profile' || LEGACY_PITCH_TYPES.includes(b.type))) {
    const headline = list.find(b => b.type === 'headline');
    const stats = list.find(b => b.type === 'stats');
    const shown = (b) => b && b.visible !== false;
    const hd = headline?.data || {};
    const data = {};
    for (const k of ['headline', 'highlight', 'pitch', 'cta', 'ctaSub']) if (hd[k]) data[k] = hd[k];
    if (shown(stats) && Array.isArray(stats.data?.stats) && stats.data.stats.length) data.stats = stats.data.stats;
    const pitchBlock = headline || stats;
    const newHero = { id: pitchBlock ? pitchBlock.id : `${list.find(b => b.type === 'profile').id}-h`, type: 'hero', visible: headline ? shown(headline) : true, data };

    out = [];
    let placed = false;
    for (const b of list) {
      if (b.type === 'profile') {
        const pd = b.data || {};
        const profile = { id: b.id, type: 'profile', visible: b.visible !== false, data: { size: 'large' } };
        for (const k of ['photo_url', 'layout', 'size']) if (pd[k]) profile.data[k] = pd[k];
        out.push(profile);
        if (!pitchBlock && !placed) { out.push(newHero); placed = true; }
        continue;
      }
      if (LEGACY_PITCH_TYPES.includes(b.type)) {
        if (!placed) { out.push(newHero); placed = true; }
        continue;
      }
      out.push(b);
    }
  } else {
    return list;
  }

  const order = out.map(b => b.type).join(',');
  if (order.endsWith('hero,lead_capture,testimonials,links') && ['profile,', ''].includes(order.slice(0, -'hero,lead_capture,testimonials,links'.length))) {
    const links = out.find(b => b.type === 'links');
    const rest = out.filter(b => b !== links);
    const at = rest.findIndex(b => b.type === 'hero') + 1;
    return [...rest.slice(0, at), links, ...rest.slice(at)];
  }
  return out;
}

// ── What visitors may see ──────────────────────────────────────────────────
// Stats, reviews and links come only from what the rep entered. Industry
// samples for these show up in edit mode as placeholders, never publicly.

export function cleanStats(stats) {
  return (Array.isArray(stats) ? stats : [])
    .filter(s => s && String(s.number || '').trim() && String(s.label || '').trim());
}

export function cleanTestimonials(list) {
  return (Array.isArray(list) ? list : [])
    .filter(t => t && String(t.text || '').trim() && String(t.name || '').trim());
}

// A link is real once it points somewhere ("#" and blanks are the samples).
export function isRealUrl(url) {
  const u = String(url || '').trim();
  return u !== '' && u !== '#';
}

export function cleanLinks(list) {
  return (Array.isArray(list) ? list : [])
    .filter(l => l && String(l.title || '').trim() && isRealUrl(l.url));
}

// Make a typed URL usable: bare domains get https://, phone numbers become tel:,
// emails become mailto:. Anything with a scheme other than http(s)/tel/mailto
// is dropped (no javascript: links on public pages).
export function normalizeUrl(raw) {
  const v = String(raw || '').trim();
  if (!v || v === '#') return '';
  if (/^(https?:|tel:|mailto:)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  if (/^\+?[\d\s().-]{7,}$/.test(v)) return `tel:${v.replace(/[^\d+]/g, '')}`;
  return `https://${v}`;
}

// ── Social profiles ────────────────────────────────────────────────────────
// Links to a social profile render as chips above the link rows.

const SOCIAL_HOSTS = [
  ['instagram', /(^|\.)instagram\.com$/],
  ['facebook', /(^|\.)(facebook\.com|fb\.com)$/],
  ['tiktok', /(^|\.)tiktok\.com$/],
  ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/],
  ['x', /(^|\.)(x\.com|twitter\.com)$/],
  ['linkedin', /(^|\.)linkedin\.com$/],
  ['threads', /(^|\.)threads\.(net|com)$/],
  ['pinterest', /(^|\.)pinterest\.com$/],
  ['yelp', /(^|\.)yelp\.com$/],
  ['nextdoor', /(^|\.)nextdoor\.com$/],
  ['snapchat', /(^|\.)snapchat\.com$/],
  ['bluesky', /(^|\.)bsky\.app$/],
  // Google Business Profile: g.page links, Maps share links and Maps place pages.
  ['google', /^(g\.page|maps\.app\.goo\.gl|business\.google\.com|(www\.)?google\.com|maps\.google\.com)$/],
  ['zillow', /(^|\.)zillow\.com$/],
  ['houzz', /(^|\.)houzz\.com$/],
  ['thumbtack', /(^|\.)thumbtack\.com$/],
  ['telegram', /^(t\.me|telegram\.me)$/],
  ['vimeo', /(^|\.)vimeo\.com$/],
  ['spotify', /^open\.spotify\.com$/],
];

export function socialPlatform(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const hit = SOCIAL_HOSTS.find(([, re]) => re.test(host));
    return hit ? hit[0] : null;
  } catch {
    return null;
  }
}

// A profile link (instagram.com/name), not a single post or video.
export function isSocialProfile(url) {
  const platform = socialPlatform(url);
  if (!platform) return false;
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '');
    const parts = path.split('/').filter(Boolean);
    if (platform === 'youtube') return parts.length <= 2 && !/watch|shorts|embed/.test(path);
    if (platform === 'linkedin') return parts[0] === 'in' || parts[0] === 'company';
    if (platform === 'facebook') return parts.length <= 1 || parts[0] === 'profile.php';
    if (platform === 'yelp') return parts[0] === 'biz' && parts.length === 2;
    if (platform === 'nextdoor') return ['pages', 'profile'].includes(parts[0]) && parts.length === 2;
    if (platform === 'snapchat') return parts[0] === 'add' || (parts.length === 1 && parts[0].startsWith('@'));
    if (platform === 'bluesky') return parts[0] === 'profile' && parts.length === 2;
    if (platform === 'google') {
      const host = new URL(url).hostname.toLowerCase();
      if (/google\.com$/.test(host) && !host.startsWith('business.')) return /^\/maps\/place\//.test(path);
      return parts.length >= 1 || host.startsWith('business.');
    }
    if (platform === 'zillow') return parts[0] === 'profile';
    if (platform === 'houzz') return ['pro', 'professionals'].includes(parts[0]);
    if (platform === 'thumbtack') return parts.length >= 1;
    if (platform === 'spotify') return ['show', 'artist', 'user'].includes(parts[0]) && parts.length === 2;
    return parts.length === 1;
  } catch {
    return false;
  }
}

export function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || '';
}
