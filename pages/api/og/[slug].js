// GET /api/og/<slug>?v=<version> → the 1200×630 link-preview image for a rep
// page, drawn in the rep's theme pack in the Print style (accent stripe,
// framed portrait with an offset shadow, ink rules).
//
// Texts, iMessage, WhatsApp, Facebook, LinkedIn and X show this when someone
// shares propages.pro/<slug>. `v` comes from lib/share.js previewVersion():
// it changes when anything drawn here changes, so cached previews refresh.
//
// Fonts: Jost 500/700 .woff from public/fonts (OFL). The image library reads
// TTF/OTF/WOFF, not WOFF2.

import { ImageResponse } from 'next/og';
import { getTheme } from '../../../lib/themes';
import { getDefaults } from '../../../lib/repDefaults';
import { normalizeBlocks, initialsOf, pagePhoto } from '../../../lib/repBlocks';
import { DOMAIN, SITE_URL } from '../../../lib/site';

export const config = { runtime: 'edge' };

const jost500 = fetch(new URL('../../../public/fonts/jost-latin-500-normal.woff', import.meta.url)).then(r => r.arrayBuffer());
const jost700 = fetch(new URL('../../../public/fonts/jost-latin-700-normal.woff', import.meta.url)).then(r => r.arrayBuffer());

const COLUMNS = 'slug,name,title,city,industry,photo_url,blocks,accent,badge_tier';
const BADGES = { pro: 'ProPages Pro', verified: 'Verified', certified: 'Certified' };

async function loadRep(slug) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const res = await fetch(`${base}/rest/v1/reps?slug=eq.${encodeURIComponent(slug)}&select=${COLUMNS}&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

// Fetch the photo ourselves so a slow or missing image degrades to initials
// instead of failing the whole preview.
async function photoDataUrl(url) {
  if (!/^https:\/\//i.test(String(url || ''))) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !/image\/(jpeg|jpg|png)/.test(type)) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > 1.5 * 1024 * 1024) return null;
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${type.includes('png') ? 'image/png' : 'image/jpeg'};base64,${btoa(bin)}`;
  } catch {
    return null;
  }
}

function clip(s, n) {
  const t = String(s || '').trim().replace(/\s+/g, ' ');
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}

export default async function handler(req) {
  const { pathname } = new URL(req.url);
  const slug = decodeURIComponent(pathname.split('/').pop() || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(slug)) return Response.redirect(`${SITE_URL}/og-image.png`, 302);

  const rep = await loadRep(slug).catch(() => null);
  if (!rep) return Response.redirect(`${SITE_URL}/og-image.png`, 302);

  const v = getTheme(rep.accent).vars;
  const ink = v['--pp-text'];
  const accent = v['--pp-accent'];
  const blocks = normalizeBlocks(rep.blocks);
  const hero = blocks.find(b => b.type === 'hero')?.data || {};
  const defaults = getDefaults(rep.industry);
  const headline = clip(String(hero.headline || '').trim() || defaults.headline, 96);
  const name = clip(rep.name || slug, 32);
  const [photo, w500, w700] = await Promise.all([photoDataUrl(pagePhoto(blocks, rep)), jost500, jost700]);
  const badge = BADGES[rep.badge_tier];
  const headSize = headline.length > 70 ? 40 : headline.length > 45 ? 46 : 54;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: v['--pp-bg'], color: ink, fontFamily: 'Jost' }}>
        <div style={{ display: 'flex', height: 16 }}>
          <div style={{ flex: 3, background: accent }} />
          <div style={{ flex: 1, background: v['--pp-accent-2'] }} />
          <div style={{ flex: 1, background: ink }} />
        </div>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '0 72px', gap: 64 }}>
          <div style={{ display: 'flex', position: 'relative', width: 300, height: 376 }}>
            <div style={{ position: 'absolute', left: 16, top: 16, width: 300, height: 376, background: accent }} />
            {photo
              ? <img src={photo} alt="" width={300} height={376} style={{ position: 'absolute', left: 0, top: 0, objectFit: 'cover', border: `4px solid ${ink}` }} />
              : (
                <div style={{ position: 'absolute', left: 0, top: 0, width: 300, height: 376, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: v['--pp-surface'], border: `4px solid ${ink}`, fontSize: 120, fontWeight: 700, color: accent }}>
                  {initialsOf(rep.name)}
                </div>
              )}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {rep.city && (
              <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: 4, textTransform: 'uppercase', color: v['--pp-text-2'] }}>{clip(rep.city, 34)}</div>
            )}
            <div style={{ fontSize: name.length > 20 ? 60 : 72, fontWeight: 700, lineHeight: 1, letterSpacing: -1, marginTop: 10 }}>{name}</div>
            {(rep.title || badge) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 14, fontSize: 28, fontWeight: 500, color: v['--pp-text-2'] }}>
                {rep.title && <span>{clip(rep.title, 36)}</span>}
                {badge && (
                  <span style={{ fontSize: 20, fontWeight: 700, padding: '4px 12px', border: `3px solid ${ink}`, color: ink, letterSpacing: 1 }}>{badge.toUpperCase()}</span>
                )}
              </div>
            )}
            <div style={{ height: 4, width: 120, background: ink, margin: '30px 0 26px' }} />
            <div style={{ fontSize: headSize, fontWeight: 700, lineHeight: 1.08, letterSpacing: -0.5 }}>{headline}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 92, padding: '0 72px', borderTop: `4px solid ${ink}` }}>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{`${DOMAIN}/${rep.slug}`}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 26, fontWeight: 500, color: v['--pp-text-2'] }}>
            Made with
            <span style={{ fontWeight: 700, color: ink }}>ProPages</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Jost', data: w500, weight: 500, style: 'normal' },
        { name: 'Jost', data: w700, weight: 700, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' },
    },
  );
}
