// Owner tools on the rep page: menu, edit-mode bar, block toolbar, add-block
// picker, share panel with a real QR code, "page is live" toast, welcome note.
// App chrome (.ow-*), never theme colors.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { getTheme } from '../../lib/themes';
import { PAGE_STYLES } from '../../lib/pageStyles';
import { SITE_URL, DOMAIN } from '../../lib/site';
import { pageUrl, shareMessages, offerPhrase } from '../../lib/share';
import LookPicker from '../site/LookPicker';
import RepIcon from './RepIcon';
import { generateId, pagePhoto } from '../../lib/repBlocks';

export const BLOCK_LABELS = {
  profile: 'Profile', hero: 'Hero', links: 'Links', lead_capture: 'Lead form', testimonials: 'Reviews',
  text: 'Text', video: 'Video', portfolio: 'Portfolio', social_feed: 'Social posts',
};

function useOutside(ref, open, onClose) {
  useEffect(() => {
    if (!open) return;
    function handle(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    function key(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('mousedown', handle);
    document.addEventListener('touchstart', handle);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', handle);
      document.removeEventListener('touchstart', handle);
      document.removeEventListener('keydown', key);
    };
  }, [ref, open, onClose]);
}

function useCopy(text) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  }
  return [copied, copy];
}

// ── Share kit: link, QR, leave-behind card, ready-to-send messages ───────────

const QR_COLORS = { dark: '#0D1117', light: '#FFFFFF' };

function saveDataUrl(data, filename) {
  const a = document.createElement('a');
  a.href = data;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Shrink a line until it fits.
function fitFont(ctx, text, weight, size, maxWidth, min = 24) {
  let s = size;
  do { ctx.font = `${weight} ${s}px Jost, sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxWidth && s >= min);
}

// A printable 3.5 × 2 in card at 300 dpi (1050 × 600): name, role, city,
// "Scan to see my page", QR, and the address, with the theme's accent stripe.
async function drawLeaveBehind({ rep, url, offer, themeKey }) {
  const v = getTheme(themeKey).vars;
  const ink = '#0D1117';
  const W = 1050, H = 600;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  // Jost is already loaded on the page; don't wait long if it isn't.
  const fonts = Promise.all([document.fonts.load('700 64px Jost'), document.fonts.load('500 28px Jost')]).catch(() => {});
  await Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = v['--pp-accent']; ctx.fillRect(0, 0, W * 0.6, 22);
  ctx.fillStyle = v['--pp-accent-2']; ctx.fillRect(W * 0.6, 0, W * 0.2, 22);
  ctx.fillStyle = ink; ctx.fillRect(W * 0.8, 0, W * 0.2, 22);

  const left = 64, textW = 500;
  let y = 104;
  ctx.textBaseline = 'alphabetic';
  if (rep.city) {
    ctx.fillStyle = '#4A5568';
    fitFont(ctx, rep.city.toUpperCase(), 500, 24, textW);
    ctx.fillText(rep.city.toUpperCase(), left, y);
    y += 70;
  } else {
    y += 30;
  }
  ctx.fillStyle = ink;
  fitFont(ctx, rep.name || '', 700, 64, textW, 36);
  ctx.fillText(rep.name || '', left, y);
  y += 46;
  if (rep.title) {
    ctx.fillStyle = '#4A5568';
    fitFont(ctx, rep.title, 500, 30, textW, 20);
    ctx.fillText(rep.title, left, y);
    y += 20;
  }
  ctx.fillStyle = ink;
  ctx.fillRect(left, y + 22, 90, 5);
  y += 82;
  fitFont(ctx, 'Scan to see my page', 700, 32, textW);
  ctx.fillText('Scan to see my page', left, y);
  if (offer) {
    const line = `and request ${offer}`;
    ctx.fillStyle = '#4A5568';
    fitFont(ctx, line, 500, 26, textW, 18);
    ctx.fillText(line, left, y + 40);
  }
  ctx.fillStyle = ink;
  const addr = url.replace(/^https?:\/\//, '');
  fitFont(ctx, addr, 700, 30, textW, 18);
  ctx.fillText(addr, left, H - 56);

  const QR = await import('qrcode');
  const qr = await loadImage(await QR.toDataURL(url, { width: 380, margin: 1, errorCorrectionLevel: 'M', color: QR_COLORS }));
  const qx = W - 64 - 380, qy = (H - 380) / 2 + 12;
  ctx.fillStyle = ink;
  ctx.fillRect(qx - 6, qy - 6, 392, 392);
  ctx.drawImage(qr, qx, qy, 380, 380);

  return canvas.toDataURL('image/png');
}

function MessageCard({ msg, canText }) {
  const [copied, copy] = useCopy(msg.text);
  return (
    <div className="ow-msg">
      <span className="ow-msg-label">{msg.label}</span>
      <p className="ow-msg-text">{msg.text}</p>
      {msg.note && <span className="ow-hint">{msg.note}</span>}
      <div className="ow-msg-actions">
        <button type="button" className="ow-chipbtn" onClick={copy}>
          <RepIcon name={copied ? 'check' : 'copy'} size={16} />{copied ? 'Copied' : 'Copy'}
        </button>
        {canText && msg.key !== 'bio' && (
          <a className="ow-chipbtn" href={`sms:?&body=${encodeURIComponent(msg.text)}`}><RepIcon name="chat" size={16} />Text it</a>
        )}
      </div>
    </div>
  );
}

function SharePanel({ rep, defaults, blocks, themeKey }) {
  const slug = rep.slug;
  const url = pageUrl(slug);
  const [svg, setSvg] = useState('');
  const [copied, copy] = useCopy(url);
  const [cardBusy, setCardBusy] = useState(false);
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const [canText] = useState(() => typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

  const hero = blocks.find(b => b.type === 'hero')?.data || {};
  const form = blocks.find(b => b.type === 'lead_capture' && b.visible !== false)?.data?.lead_capture?.form || {};
  const formLabel = form.label || defaults.form?.label;
  const messages = shareMessages({ rep, defaults, hero, formLabel });
  const offer = offerPhrase(formLabel);

  useEffect(() => {
    let live = true;
    import('qrcode').then(QR => QR.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: QR_COLORS }))
      .then(s => { if (live) setSvg(s); })
      .catch(() => {});
    return () => { live = false; };
  }, [url]);

  async function downloadQr() {
    const QR = await import('qrcode');
    saveDataUrl(await QR.toDataURL(url, { width: 1200, margin: 2, errorCorrectionLevel: 'M', color: QR_COLORS }), `propages-${slug}-qr.png`);
  }

  async function downloadCard() {
    setCardBusy(true);
    try { saveDataUrl(await drawLeaveBehind({ rep, url, offer, themeKey }), `propages-${slug}-card.png`); }
    finally { setCardBusy(false); }
  }

  return (
    <div className="ow-panel">
      <h2 className="ow-panel-title">Share your page</h2>

      <div className="ow-url"><RepIcon name="link" size={18} />{DOMAIN}/{slug}</div>
      <div className="ow-actions">
        <button type="button" className="ow-btn ow-btn--primary" onClick={copy}>
          <RepIcon name={copied ? 'check' : 'copy'} size={18} />{copied ? 'Copied' : 'Copy link'}
        </button>
        {canShare && (
          <button type="button" className="ow-btn ow-btn--line" onClick={() => navigator.share({ title: [rep.name, rep.title].filter(Boolean).join(' · '), url }).catch(() => {})}>
            <RepIcon name="share" size={18} />Share
          </button>
        )}
      </div>
      <span className="ow-hint">Texts and posts show a preview with your photo, name and headline.</span>

      <div className="ow-group">
        <span className="ow-group-title">Print</span>
        {/* Generated by the qrcode library from our own URL. */}
        <div className="ow-qr" role="img" aria-label={`QR code for ${DOMAIN}/${slug}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <span className="ow-hint" style={{ textAlign: 'center' }}>Scans open your page. The card is business-card size (3.5 × 2 in) with your name and QR.</span>
        <div className="ow-actions">
          <button type="button" className="ow-btn ow-btn--line" onClick={downloadQr}><RepIcon name="download" size={18} />QR image</button>
          <button type="button" className="ow-btn ow-btn--line" onClick={downloadCard} disabled={cardBusy}><RepIcon name="card" size={18} />{cardBusy ? 'Making…' : 'Card'}</button>
        </div>
      </div>

      <div className="ow-group">
        <span className="ow-group-title">Ready-to-send messages</span>
        <span className="ow-hint" style={{ marginTop: -4 }}>Copy one, tweak it if you like, and send it from your phone.</span>
        {messages.map(m => <MessageCard key={m.key} msg={m} canText={canText} />)}
      </div>
    </div>
  );
}

function ThemePanel({ rep, blocks, currentTheme, currentStyle, onLookSelect }) {
  return (
    <div className="ow-panel">
      <h2 className="ow-panel-title">Theme</h2>
      <span className="ow-hint" style={{ marginTop: -8 }}>Changes your page right away.</span>
      <LookPicker
        name="page"
        accent={currentTheme}
        pageStyle={currentStyle}
        onSelect={onLookSelect}
        hasPhoto={!!pagePhoto(blocks, rep)}
      />
    </div>
  );
}

// ── Menu (fab when viewing, top bar when editing) ────────────────────────────

export function OwnerBar({ rep, defaults, blocks, editMode, onToggleEdit, canUndo, onUndo, currentTheme, currentStyle, onLookSelect }) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  const ref = useRef(null);
  const close = () => { setOpen(false); setPanel(null); };
  useOutside(ref, open, close);

  const menu = open && (
    <div className="ow-menu" role="dialog" aria-label="Page menu">
      {panel && (
        <button type="button" className="ow-menu-item" onClick={() => setPanel(null)}><RepIcon name="arrowLeft" size={20} />Back</button>
      )}
      {panel === 'share' && <SharePanel rep={rep} defaults={defaults} blocks={blocks} themeKey={currentTheme} />}
      {panel === 'theme' && <ThemePanel rep={rep} blocks={blocks} currentTheme={currentTheme} currentStyle={currentStyle} onLookSelect={onLookSelect} />}
      {!panel && (
        <>
          {!editMode && (
            <button type="button" className="ow-menu-item" onClick={() => { onToggleEdit(); close(); }}>
              <RepIcon name="edit" size={20} /><span>Edit page<small>Change your words, links and blocks</small></span>
            </button>
          )}
          <button type="button" className="ow-menu-item" onClick={() => setPanel('share')}>
            <RepIcon name="qr" size={20} /><span>Share &amp; QR code<small>Link, QR, card, ready-to-send texts</small></span>
          </button>
          <button type="button" className="ow-menu-item" onClick={() => setPanel('theme')}>
            <RepIcon name="palette" size={20} /><span>Theme<small>{PAGE_STYLES[currentStyle].label} · {getTheme(currentTheme).label}</small></span>
          </button>
          <div className="ow-menu-sep" />
          <Link className="ow-menu-item" href="/dashboard"><RepIcon name="inbox" size={20} />My leads</Link>
          <button type="button" className="ow-menu-item" onClick={() => supabase.auth.signOut().then(() => { window.location.href = '/'; })}>
            <RepIcon name="logout" size={20} />Sign out
          </button>
        </>
      )}
    </div>
  );

  if (editMode) {
    return (
      <div ref={ref} className="ow ow-editing">
        <div className="ow-top">
          <span className="ow-top-title">Editing your page<small>Each block saves on its own</small></span>
          <button type="button" className="ow-iconbtn" onClick={onUndo} disabled={!canUndo} aria-label="Undo last change" title="Undo last change"><RepIcon name="undo" size={20} /></button>
          <button type="button" className="ow-iconbtn" onClick={() => { setOpen(o => !o); setPanel(null); }} aria-expanded={open} aria-label="Page menu"><RepIcon name={open ? 'close' : 'menu'} size={20} /></button>
          <button type="button" className="ow-btn ow-btn--primary" onClick={onToggleEdit}>Done</button>
        </div>
        {menu}
      </div>
    );
  }

  return (
    <div ref={ref} className="ow">
      <button type="button" className="ow-fab" onClick={() => { setOpen(o => !o); setPanel(null); }} aria-expanded={open}>
        <RepIcon name={open ? 'close' : 'menu'} size={20} />My page
      </button>
      {menu}
    </div>
  );
}

// ── Block toolbar ────────────────────────────────────────────────────────────

export function BlockBar({ type, hidden, isFirst, isLast, onToggleVisible, onMoveUp, onMoveDown, onDelete }) {
  return (
    <div className="ow ow-bar">
      <span className="ow-bar-name">{BLOCK_LABELS[type] || type}{hidden && <em>Hidden</em>}</span>
      <button type="button" className="ow-iconbtn" onClick={onToggleVisible} aria-label={hidden ? 'Show block' : 'Hide block'} title={hidden ? 'Show' : 'Hide'}>
        <RepIcon name={hidden ? 'eyeOff' : 'eye'} size={19} />
      </button>
      <button type="button" className="ow-iconbtn" onClick={onMoveUp} disabled={isFirst} aria-label="Move up" title="Move up"><RepIcon name="up" size={19} /></button>
      <button type="button" className="ow-iconbtn" onClick={onMoveDown} disabled={isLast} aria-label="Move down" title="Move down"><RepIcon name="down" size={19} /></button>
      <button type="button" className="ow-iconbtn is-danger" onClick={onDelete} aria-label="Delete block" title="Delete"><RepIcon name="trash" size={19} /></button>
    </div>
  );
}

// ── Add a block ──────────────────────────────────────────────────────────────

const BLOCK_TYPES = [
  { category: 'Show who you are', items: [
    { type: 'profile', icon: 'profileRow', label: 'Profile', desc: 'Photo, name, title and city', single: true },
    { type: 'hero', icon: 'hero', label: 'Hero', desc: 'Headline, pitch, button and proof numbers', single: true },
    { type: 'text', icon: 'text', label: 'Text', desc: 'A heading and a paragraph' },
    { type: 'portfolio', icon: 'grid', label: 'Portfolio', desc: 'Photos of your work' },
  ]},
  { category: 'Capture leads', items: [
    { type: 'lead_capture', icon: 'form', label: 'Lead form', desc: 'Qualifying question and contact form' },
  ]},
  { category: 'Build trust', items: [
    { type: 'testimonials', icon: 'quote', label: 'Reviews', desc: 'Quotes from real customers' },
    { type: 'social_feed', icon: 'feed', label: 'Social posts', desc: 'Links to your posts' },
  ]},
  { category: 'Drive action', items: [
    { type: 'links', icon: 'link', label: 'Links', desc: 'Profile buttons and link rows' },
    { type: 'video', icon: 'video', label: 'Video', desc: 'YouTube or TikTok' },
  ]},
  { category: 'Coming soon', locked: true, items: [
    { type: 'ai_chat', icon: 'sparkle', label: 'AI chat', desc: 'Let AI qualify leads for you' },
    { type: 'appointment', icon: 'calendar', label: 'Appointment booker', desc: 'Visitors book a time directly' },
  ]},
];

export function AddBlock({ onInsert, existingTypes = [] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, open, () => setOpen(false));

  return (
    <div ref={ref} className="ow">
      <div className="ow-add">
        <span className="ow-add-line" />
        <button type="button" className="ow-add-btn" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          <RepIcon name="plus" size={18} />Add block
        </button>
        <span className="ow-add-line" />
      </div>
      {open && (
        <div className="ow-picker">
          <div className="ow-picker-head">
            <b>Add a block</b>
            <button type="button" className="ow-iconbtn" onClick={() => setOpen(false)} aria-label="Close"><RepIcon name="close" size={18} /></button>
          </div>
          {BLOCK_TYPES.map(group => (
            <div className="ow-picker-group" key={group.category}>
              <span className="ow-picker-cat">{group.category}</span>
              {group.items.map(item => {
                const taken = item.single && existingTypes.includes(item.type);
                const disabled = group.locked || taken;
                return (
                  <button key={item.type} type="button" className="ow-pick" disabled={disabled}
                    onClick={() => { onInsert({ id: generateId(), type: item.type, data: {}, visible: true }); setOpen(false); }}>
                    <span className="ow-pick-icon"><RepIcon name={item.icon} size={20} /></span>
                    <span className="ow-pick-text">
                      <b>{item.label}{group.locked && <span className="ow-soon">SOON</span>}</b>
                      <span>{taken ? 'Already on your page' : item.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── First-visit helpers ──────────────────────────────────────────────────────

export function LiveToast({ slug, onDismiss }) {
  const url = `${SITE_URL}/${slug}`;
  const [copied, copy] = useCopy(url);
  return (
    <div className="ow ow-toast" role="status">
      <span className="ow-welcome-icon" aria-hidden="true"><RepIcon name="check" size={22} strokeWidth={2.5} /></span>
      <span className="ow-toast-text"><b>Your page is live</b><span>{DOMAIN}/{slug}</span></span>
      <button type="button" className="ow-btn ow-btn--primary" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      <button type="button" className="ow-iconbtn" onClick={onDismiss} aria-label="Dismiss"><RepIcon name="close" size={18} /></button>
    </div>
  );
}

export function WelcomeBanner({ slug, onDismiss, onEdit }) {
  function dismiss() {
    try { localStorage.setItem(`pp_welcomed_${slug}`, 'true'); } catch { /* private mode */ }
    onDismiss();
  }
  return (
    <div className="ow ow-welcome">
      <span className="ow-welcome-icon" aria-hidden="true"><RepIcon name="edit" size={20} /></span>
      <div style={{ flex: 1 }}>
        <b>This is your page. Make it yours.</b>
        <p>The words below are suggestions for your industry. Swap in your own, then add real reviews and proof numbers. Those stay hidden from visitors until you do.</p>
        <p style={{ marginTop: 8 }}>Leads come to your email and dashboard. Visitors who message you on Instagram or Facebook usually land in your <b style={{ color: 'var(--site-on-dark)' }}>message requests</b>, so check there too.</p>
        {onEdit && <button type="button" className="ow-textbtn" onClick={() => { onEdit(); dismiss(); }} style={{ color: 'var(--site-mint)' }}>Start editing<RepIcon name="arrowRight" size={16} /></button>}
      </div>
      <button type="button" className="ow-iconbtn" onClick={dismiss} aria-label="Dismiss"><RepIcon name="close" size={18} /></button>
    </div>
  );
}
