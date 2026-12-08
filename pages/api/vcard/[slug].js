// GET /api/vcard/<slug> → the rep's contact card (.vcf).
//
// Tapping "Save contact" on a rep page opens this: iPhones show the Add to
// Contacts sheet, Android downloads a card that opens in Contacts. Built only
// from public data (see lib/share.js), with the rep's photo embedded so it
// shows in the visitor's contacts.

import { supabase } from '../../../lib/supabase';
import { PUBLIC_REP_COLUMNS } from '../../../lib/repColumns';
import { normalizeBlocks } from '../../../lib/repBlocks';
import { buildVCard, vcardFilename } from '../../../lib/share';

const MAX_PHOTO_BYTES = 400 * 1024; // profile photos are resized to 800px JPEGs (~100 KB)

async function loadPhoto(url) {
  if (!/^https:\/\//i.test(String(url || ''))) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (!/image\/(jpeg|jpg|png)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_PHOTO_BYTES) return null;
    return { type: type.includes('png') ? 'png' : 'jpeg', base64: buf.toString('base64') };
  } catch {
    return null; // a card without a photo beats no card
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const slug = String(req.query.slug || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(slug)) return res.status(404).end();

  const { data: rep, error } = await supabase.from('reps').select(PUBLIC_REP_COLUMNS.join(', ')).eq('slug', slug).maybeSingle();
  if (error || !rep) return res.status(404).end();

  const blocks = normalizeBlocks(rep.blocks);
  const photo = await loadPhoto(blocks.find(b => b.type === 'hero')?.data?.photo_url || rep.photo_url);
  const card = buildVCard(rep, blocks, photo);

  res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="${vcardFilename(rep)}"`);
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
  res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(200).send(card);
}
