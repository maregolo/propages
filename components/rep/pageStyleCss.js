// CSS for the page styles other than Print (lib/pageStyles.js). Only the active
// one is added to a page, after REP_STYLES, and it overrides the same .rp-*
// classes: the markup is identical in every style.
//
// Rules here:
//   - Colors come only from the color pack (--pp-*), so every style works with
//     every pack, light or dark.
//   - New block in blocks.js? Style it in styles.js first, then check it here.
//   - --rp-gut is the page's side padding; full-bleed parts use it to reach the edge.

const GUTTER = (style) => `
  .rp[data-style="${style}"] { --rp-gut: 24px; }
  @media (max-width: 360px) { .rp[data-style="${style}"] { --rp-gut: 18px; } }`;

// Print's buttons and cards lift on an offset shadow. These styles are flat.
const FLAT_HOVER = (style) => `
  .rp[data-style="${style}"] .rp-cta { transition: filter .15s ease; }
  .rp[data-style="${style}"] .rp-cta:hover { transform: none; box-shadow: none; filter: brightness(1.12); }
  .rp[data-style="${style}"] .rp-cta:active { transform: none; box-shadow: none; filter: brightness(0.94); }
  .rp[data-style="${style}"] .rp-link { transition: background .15s ease; }
  .rp[data-style="${style}"] .rp-link:hover { transform: none; box-shadow: none; background: var(--pp-accent-soft); }
  .rp[data-style="${style}"] .rp-input:focus { border-color: var(--pp-icon); box-shadow: 0 0 0 1px var(--pp-icon); }`;

const PORTRAIT = `
  /* ═════════ Portrait: the photo leads, soft corners, modern sans ═════════ */
  ${GUTTER('portrait')}
  .rp[data-style="portrait"] { --pp-font: var(--font-outfit), system-ui, sans-serif; --rp-soft: 1.5px solid var(--pp-line-strong); font-family: var(--pp-font); }
  .rp[data-style="portrait"] .rp-stripe { display: none; }
  .rp[data-style="portrait"] .rp-main:not(.is-editing) { gap: 40px; }
  /* Photo at the very top when the profile is the first block. */
  .rp[data-style="portrait"] .rp-main:has(> div:first-child > .rp-profile) { padding-top: 0; }

  .rp[data-style="portrait"] .rp-profile { position: relative; display: block; margin: 0 calc(var(--rp-gut) * -1); text-align: left; }
  .rp[data-style="portrait"] .rp-avatar { width: 100%; height: 312px; border: 0; box-shadow: none; object-position: 50% 22%; }
  .rp[data-style="portrait"] .rp-avatar--initials { height: 176px; background: var(--pp-accent); color: var(--pp-accent-text); font-size: 84px; letter-spacing: -0.04em; }
  .rp[data-style="portrait"] .rp-id-text { position: absolute; left: 0; right: 0; bottom: 0; padding: 80px var(--rp-gut) 4px;
    display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; row-gap: 4px; align-items: end;
    background: linear-gradient(to top, var(--pp-bg) 0, var(--pp-bg) 34%, transparent); }
  .rp[data-style="portrait"] .rp-avatar--initials + .rp-id-text { position: static; padding-top: 20px; background: none; }
  .rp[data-style="portrait"] .rp-name { grid-area: 1 / 1; font-size: 30px; letter-spacing: -0.025em; }
  .rp[data-style="portrait"] .rp-role { grid-area: 2 / 1; font-size: 16px; }
  .rp[data-style="portrait"] .rp-city { grid-area: 2 / 2; justify-self: end; font-size: 14px; letter-spacing: 0; text-transform: none; font-weight: 500; color: var(--pp-text-2); }
  .rp[data-style="portrait"] .rp-id-text:not(:has(.rp-role)) .rp-city { grid-area: 2 / 1; justify-self: start; font-size: 16px; font-weight: 400; }
  .rp[data-style="portrait"] .rp-badge { grid-area: 1 / 2; align-self: center; justify-self: end; padding: 6px 11px 6px 9px; border-radius: 99px;
    background: var(--pp-accent); color: var(--pp-accent-text); font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .rp[data-style="portrait"] .rp-main:not(.is-editing) > div:has(> .rp-profile) + div { margin-top: -14px; }

  .rp[data-style="portrait"] .rp-h1 { font-size: 36px; line-height: 1.04; }
  .rp[data-style="portrait"] .rp-hi { background: none; color: var(--pp-icon); }
  .rp[data-style="portrait"] .rp-pitch { font-size: 17px; line-height: 1.5; }
  .rp[data-style="portrait"] .rp-cta-wrap { padding-right: 0; }
  .rp[data-style="portrait"] .rp-cta { border: 0; border-radius: 16px; box-shadow: none; font-size: 18px; letter-spacing: 0; }
  .rp[data-style="portrait"] .rp-stats { margin: 14px 0 0; padding: 18px; border-radius: 16px; background: var(--pp-accent-soft); color: var(--pp-text); }
  .rp[data-style="portrait"] .rp-stat-n { font-weight: 700; color: var(--pp-icon); }
  .rp[data-style="portrait"] .rp-stat-l { font-size: 13px; font-weight: 500; letter-spacing: 0; text-transform: none; opacity: 1; color: var(--pp-text-2); }

  .rp[data-style="portrait"] .rp-chip { border: var(--rp-soft); border-radius: 14px; }
  .rp[data-style="portrait"] .rp-link { border: var(--rp-soft); border-radius: 16px; }
  .rp[data-style="portrait"] .rp-link-icon, .rp[data-style="portrait"] .rp-dm-icon { border-radius: 11px; }

  .rp[data-style="portrait"] .rp-form { margin: 0 calc(var(--rp-gut) * -1); padding: 40px var(--rp-gut) 44px; border: 0; box-shadow: none; background: var(--pp-bg-deep); scroll-margin-top: 0; }
  .rp[data-style="portrait"] .is-editing .rp-form { border-radius: 18px; }
  .rp[data-style="portrait"] .rp-eyebrow { font-size: 15px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .rp[data-style="portrait"] .rp-h2 { font-weight: 700; line-height: 1.06; }
  .rp[data-style="portrait"] .rp-step::before { content: none; }
  .rp[data-style="portrait"] .rp-opt, .rp[data-style="portrait"] .rp-input { border: var(--rp-soft); border-radius: 13px; }
  .rp[data-style="portrait"] .rp-opt.is-on { border-color: var(--pp-accent); }
  .rp[data-style="portrait"] .rp-methods { gap: 4px; padding: 4px; border: var(--rp-soft); border-radius: 14px; background: var(--pp-surface); }
  .rp[data-style="portrait"] .rp-method { min-height: 58px; margin: 0; border: 0; border-radius: 10px; }
  .rp[data-style="portrait"] .rp-dm { border-top: 1px solid var(--rp-line2); }
  .rp[data-style="portrait"] .rp-dm-btn { border: var(--rp-soft); border-radius: 14px; background: var(--pp-surface); }
  .rp[data-style="portrait"] .rp-dm-btn:hover { background: var(--pp-surface-2); }
  .rp[data-style="portrait"] .rp-done-icon { border: 0; border-radius: 50%; }

  .rp[data-style="portrait"] .rp-video { border: 0; border-radius: 16px; }
  .rp[data-style="portrait"] .rp-grid img, .rp[data-style="portrait"] .rp-carousel img { border: 0; border-radius: 14px; }
  .rp[data-style="portrait"] .rp-keep-h { font-size: 17px; letter-spacing: 0; text-transform: none; color: var(--pp-text); }
  .rp[data-style="portrait"] .rp-keep-btns { gap: 10px; padding: 0; }
  .rp[data-style="portrait"] .rp-keep-btn { margin: 0; border: var(--rp-soft); border-radius: 14px; }
  .rp[data-style="portrait"] .rp-footer { border-top: 0; }
  .rp[data-style="portrait"] .rp-footer-cta { border: var(--rp-soft); border-radius: 99px; }
  ${FLAT_HOVER('portrait')}

  /* Wider than a phone: the page is a column, so the photo and form sit in it as cards. */
  @media (min-width: 560px) {
    .rp[data-style="portrait"] .rp-main:has(> div:first-child > .rp-profile) { padding-top: 32px; }
    .rp[data-style="portrait"] .rp-avatar { border-radius: 24px 24px 0 0; height: 360px; }
    .rp[data-style="portrait"] .rp-avatar--initials { border-radius: 24px; height: 176px; }
    .rp[data-style="portrait"] .rp-form { border-radius: 24px; }
  }
`;

const LETTERHEAD = `
  /* ═════════ Letterhead: centered, serif headlines, thin rules ═════════ */
  ${GUTTER('letterhead')}
  .rp[data-style="letterhead"] { --pp-font: 'Source Sans 3', 'Helvetica Neue', Arial, sans-serif; --rp-serif: 'Source Serif 4', Georgia, 'Times New Roman', serif;
    --rp-hair: 1px solid color-mix(in srgb, var(--pp-text) 24%, transparent); --rp-thin: 1px solid var(--pp-line-strong); font-family: var(--pp-font); }
  .rp[data-style="letterhead"] .rp-stripe { display: block; height: 6px; background: var(--pp-accent); }
  .rp[data-style="letterhead"] .rp-stripe span { display: none; }
  .rp[data-style="letterhead"] .rp-main:not(.is-editing) { gap: 44px; }
  .rp[data-style="letterhead"] .rp-main:not(.is-editing):not(.is-owner) { padding-top: 36px; }

  .rp[data-style="letterhead"] .rp-profile { flex-direction: column; align-items: center; gap: 16px; padding-bottom: 24px; border-bottom: var(--rp-hair); text-align: center; }
  .rp[data-style="letterhead"] .rp-avatar { width: 104px; height: 104px; margin-top: 5px; border: 0; border-radius: 50%; object-position: 50% 18%;
    box-shadow: 0 0 0 4px var(--pp-bg), 0 0 0 5px var(--pp-accent); }
  .rp[data-style="letterhead"] .rp-avatar--initials { background: var(--pp-surface); font-family: var(--rp-serif); font-size: 36px; font-weight: 500; letter-spacing: 0; }
  .rp[data-style="letterhead"] .rp-id-text { flex-direction: row; flex-wrap: wrap; justify-content: center; gap: 6px 0; max-width: 320px; padding: 0; }
  .rp[data-style="letterhead"] .rp-name { order: 1; width: 100%; font-family: var(--rp-serif); font-size: 30px; line-height: 1.05; font-weight: 600; letter-spacing: -0.015em; }
  .rp[data-style="letterhead"] .rp-role { order: 2; font-size: 17px; }
  .rp[data-style="letterhead"] .rp-id-text:has(.rp-city) .rp-role::after { content: ',\\00a0'; }
  .rp[data-style="letterhead"] .rp-city { order: 3; font-size: 17px; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--pp-text-2); }
  .rp[data-style="letterhead"] .rp-badge { order: 4; width: 100%; justify-content: center; font-size: 14px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .rp[data-style="letterhead"] .rp-main:not(.is-editing) > div:has(> .rp-profile) + div { margin-top: -18px; }

  .rp[data-style="letterhead"] .rp-hero { gap: 16px; text-align: center; }
  .rp[data-style="letterhead"] .rp-h1 { font-family: var(--rp-serif); font-size: 35px; line-height: 1.1; font-weight: 600; letter-spacing: -0.02em; }
  .rp[data-style="letterhead"] .rp-hi { background: none; color: var(--pp-icon); }
  .rp[data-style="letterhead"] .rp-pitch { line-height: 1.5; }
  .rp[data-style="letterhead"] .rp-cta-wrap { padding-right: 0; }
  .rp[data-style="letterhead"] .rp-cta { min-height: 56px; border: 0; border-radius: 4px; box-shadow: none; font-weight: 600; letter-spacing: 0; }
  .rp[data-style="letterhead"] .rp-stats { margin: 12px 0 0; padding: 20px 0; background: none; color: var(--pp-text); border-top: var(--rp-hair); border-bottom: var(--rp-hair); }
  .rp[data-style="letterhead"] .rp-stat-n { font-family: var(--rp-serif); font-weight: 600; letter-spacing: -0.01em; }
  .rp[data-style="letterhead"] .rp-stat-l { font-size: 14px; font-weight: 400; letter-spacing: 0; text-transform: none; opacity: 1; color: var(--pp-text-2); }

  .rp[data-style="letterhead"] .rp-chips { gap: 0; margin-bottom: 8px; border-top: var(--rp-hair); }
  .rp[data-style="letterhead"] .rp-chip { border: 0; border-bottom: var(--rp-hair); background: none; padding: 0 4px; font-size: 17px; }
  .rp[data-style="letterhead"] .rp-link { border: var(--rp-thin); border-radius: 4px; }
  .rp[data-style="letterhead"] .rp-link-icon, .rp[data-style="letterhead"] .rp-dm-icon { border-radius: 50%; }

  .rp[data-style="letterhead"] .rp-form { margin: 0; padding: 36px 0 0; gap: 28px; border: 0; border-top: var(--rp-hair); box-shadow: none; background: none; }
  .rp[data-style="letterhead"] .rp-form-head { align-items: center; text-align: center; }
  .rp[data-style="letterhead"] .rp-eyebrow { font-size: 16px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .rp[data-style="letterhead"] .rp-h2 { font-family: var(--rp-serif); font-size: 28px; line-height: 1.14; font-weight: 600; letter-spacing: -0.015em; }
  .rp[data-style="letterhead"] .rp-form-sub { font-size: 17px; }
  .rp[data-style="letterhead"] .rp-step::before { content: none; }
  .rp[data-style="letterhead"] .rp-legend, .rp[data-style="letterhead"] .rp-label { font-size: 17px; }
  .rp[data-style="letterhead"] .rp-opts { gap: 0; border-top: var(--rp-hair); }
  .rp[data-style="letterhead"] .rp-opt { gap: 12px; padding: 14px 2px; border: 0; border-bottom: var(--rp-hair); background: none; font-size: 17px; font-weight: 400; }
  .rp[data-style="letterhead"] .rp-opt:hover { background: var(--pp-accent-soft); }
  .rp[data-style="letterhead"] .rp-opt::before { content: ''; width: 18px; height: 18px; flex-shrink: 0; box-sizing: border-box; border: 1.5px solid var(--pp-line-strong); border-radius: 50%; }
  .rp[data-style="letterhead"] .rp-opt.is-on { color: var(--pp-text); font-weight: 600; }
  .rp[data-style="letterhead"] .rp-opt.is-on::before { border: 6px solid var(--pp-icon); }
  .rp[data-style="letterhead"] .rp-input { border: var(--rp-thin); border-radius: 4px; }
  .rp[data-style="letterhead"] .rp-methods { padding: 1px 0 0 1px; }
  .rp[data-style="letterhead"] .rp-method { margin: -1px 0 0 -1px; border: var(--rp-thin); font-size: 15px; }
  .rp[data-style="letterhead"] .rp-dm { border-top: var(--rp-hair); }
  .rp[data-style="letterhead"] .rp-dm-btn { border: var(--rp-thin); border-radius: 4px; }
  .rp[data-style="letterhead"] .rp-done-icon { border: 0; border-radius: 50%; }

  .rp[data-style="letterhead"] .rp-section-h, .rp[data-style="letterhead"] .rp-reviews .rp-h2 { text-align: center; }
  .rp[data-style="letterhead"] .rp-review { align-items: center; text-align: center; }
  .rp[data-style="letterhead"] .rp-review + .rp-review { padding-top: 22px; margin-top: 6px; }
  .rp[data-style="letterhead"] .rp-review blockquote { font-family: var(--rp-serif); font-size: 20px; line-height: 1.4; font-weight: 400; }
  .rp[data-style="letterhead"] .rp-text p { font-size: 18px; }
  .rp[data-style="letterhead"] .rp-video { border: var(--rp-thin); }
  .rp[data-style="letterhead"] .rp-grid img, .rp[data-style="letterhead"] .rp-carousel img { border: 0; border-radius: 4px; }
  .rp[data-style="letterhead"] .rp-keep { padding-top: 28px; border-top: var(--rp-hair); text-align: center; }
  .rp[data-style="letterhead"] .rp-keep-h { font-family: var(--rp-serif); font-size: 20px; letter-spacing: 0; text-transform: none; color: var(--pp-text); }
  .rp[data-style="letterhead"] .rp-keep-btns { gap: 10px; padding: 0; }
  .rp[data-style="letterhead"] .rp-keep-btn { margin: 0; border: var(--rp-thin); border-radius: 4px; }
  .rp[data-style="letterhead"] .rp-footer { border-top: var(--rp-hair); }
  .rp[data-style="letterhead"] .rp-footer-cta { border: var(--rp-thin); border-radius: 4px; }
  ${FLAT_HOVER('letterhead')}
`;

export const PAGE_STYLE_CSS = { portrait: PORTRAIT, letterhead: LETTERHEAD };
