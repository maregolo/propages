// The "Theme" choice: a style (shape) and a color, in two short rows. Used by
// setup step 2 and the rep page's owner menu. Styles come from
// lib/pageStyles.js, colors from lib/themes.js. CSS: .look-* in styles/site.css.
import { THEMES, getTheme } from '../../lib/themes';
import { PAGE_STYLES } from '../../lib/pageStyles';

// A mini page in each style, drawn in the color that's picked now.
function StyleThumb({ style, accent }) {
  const v = getTheme(accent).vars;
  const colors = {
    '--t-bg': v['--pp-bg'], '--t-ink': v['--pp-text'], '--t-accent': v['--pp-accent'],
    '--t-soft': v['--pp-accent-soft'], '--t-line': v['--pp-line-strong'],
  };
  return (
    <span className={`look-thumb look-thumb--${style}`} style={colors} aria-hidden="true">
      <span className="look-photo" />
      <span className="look-line" />
      <span className="look-line look-line--short" />
      <span className="look-btn" />
    </span>
  );
}

export default function LookPicker({ accent, pageStyle, onSelect, hasPhoto, name }) {
  const bg = (t) => t.preview.bg;
  return (
    <div className="look">
      <fieldset className="look-set">
        <legend>Style</legend>
        <div className="look-row look-row--3">
          {Object.entries(PAGE_STYLES).map(([key, s]) => (
            <label key={key} className="look-opt">
              <input type="radio" name={`${name}-style`} checked={pageStyle === key} onChange={() => onSelect({ pageStyle: key })} />
              <StyleThumb style={key} accent={accent} />
              {s.label}
            </label>
          ))}
        </div>
        {pageStyle === 'portrait' && !hasPhoto && (
          <p className="look-hint" role="status">Portrait looks best with a photo. Without one, your initials show instead.</p>
        )}
      </fieldset>
      <fieldset className="look-set">
        <legend>Color</legend>
        <div className="look-row look-row--4">
          {Object.entries(THEMES).map(([key, t]) => (
            <label key={key} className="look-opt">
              <input type="radio" name={`${name}-color`} checked={accent === key} onChange={() => onSelect({ accent: key })} />
              <span className="look-swatch" style={{ background: `linear-gradient(90deg, ${bg(t)} 50%, ${t.preview.accent} 50%)` }} aria-hidden="true" />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
