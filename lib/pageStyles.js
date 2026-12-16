// Page styles: the shape of a rep page (type, corners, photo, rules).
// Separate from the color packs in lib/themes.js, so any style works with any
// color. Reps pick both under "Theme".
//
//   print       square corners, heavy rules, offset shadows (the original look,
//               and the base CSS in components/rep/styles.js)
//   portrait    full-width photo, soft corners, Outfit
//   letterhead  centered, serif headlines, thin rules
//
// CSS for portrait and letterhead: components/rep/pageStyleCss.js.
// Stored in reps.page_style (docs/sql/2026-12-16-page-style.sql).

import { getTheme } from './themes';

export const PAGE_STYLES = {
  print: {
    label: 'Print',
    fontHref: 'https://fonts.googleapis.com/css2?family=Jost:wght@400..800&display=swap',
  },
  portrait: {
    label: 'Portrait',
    fontHref: null, // Outfit is already loaded by lib/fonts.js
  },
  letterhead: {
    label: 'Letterhead',
    fontHref: 'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400..700&family=Source+Serif+4:wght@400..700&display=swap',
  },
};

export const DEFAULT_PAGE_STYLE = 'print';

export const pageStyleKey = (key) => (Object.hasOwn(PAGE_STYLES, key || '') ? key : DEFAULT_PAGE_STYLE);

// Starting style for a new page. Industries not listed start on Print.
const STYLE_BY_INDUSTRY = {
  real_estate: 'portrait',
  life_coach: 'portrait',
  fitness_coach: 'portrait',
  sales_coach: 'portrait',
  career_coach: 'portrait',
  personal_trainer: 'portrait',
  insurance: 'letterhead',
  mortgage: 'letterhead',
  financial_advisor: 'letterhead',
};

// Portrait is built around the photo, so it's never suggested without one.
export function suggestPageStyle(industry, hasPhoto) {
  const key = pageStyleKey(STYLE_BY_INDUSTRY[industry]);
  return key === 'portrait' && !hasPhoto ? DEFAULT_PAGE_STYLE : key;
}

// The reps columns for a color and/or style choice.
export function lookColumns({ accent, pageStyle }) {
  return {
    ...(accent && { accent, theme: getTheme(accent).mode }),
    ...(pageStyle && { page_style: pageStyle }),
  };
}

// True when a query failed only because reps.page_style isn't there (or isn't
// readable) yet, so callers can carry on without it.
export function isMissingPageStyle(error) {
  return !!error && (/page_style/.test(error.message || '') || error.code === '42703' || error.code === '42501');
}
