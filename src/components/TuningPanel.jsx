import { useState } from 'react';
import { DEFAULTS, FONTS, HELLO_FONTS, SLIDERS, fmtSetting } from '../pond/config';

export function TuningPanel({
  open,
  settings,
  night,
  onChange,
  onSave,
  onReset,
  onSplash,
}) {
  const [saveLabel, setSaveLabel] = useState('SAVE');
  const [copyLabel, setCopyLabel] = useState('COPY SETTINGS');
  const [dumpText, setDumpText] = useState('');

  const handleSave = () => {
    const ok = onSave();
    setSaveLabel(ok ? 'SAVED ✓' : "CAN'T SAVE HERE");
    setTimeout(() => setSaveLabel('SAVE'), 1600);
  };

  const handleCopy = async () => {
    const out = {};
    for (const k in DEFAULTS) out[k] = settings[k];
    out.fontName = (FONTS[settings.font] || FONTS[0]).label;
    out.night = night;
    const text = JSON.stringify(out, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel('COPIED ✓');
      setDumpText('');
    } catch {
      setDumpText(text);
      setCopyLabel('SELECTED, PRESS ⌘C');
    }
    setTimeout(() => setCopyLabel('COPY SETTINGS'), 1800);
  };

  return (
    <div id="panel" className={open ? undefined : 'hidden'}>
      {SLIDERS.map((s, idx) => {
        if (s[0] === 'FONTS') {
          return (
            <div className="fonts" key={`fonts-${idx}`}>
              {FONTS.map((fo, i) => (
                <button
                  key={fo.label}
                  type="button"
                  className={settings.font === i ? 'on' : ''}
                  style={{
                    fontFamily: fo.family,
                    fontWeight: fo.w,
                    fontStyle: fo.style || 'normal',
                  }}
                  onClick={() => onChange('font', i)}
                >
                  {fo.label}
                </button>
              ))}
            </div>
          );
        }

        if (s[0] === 'PETALTOGGLE') {
          return (
            <div className="fonts" key={`petals-${idx}`}>
              {['Petals off', 'Petals on'].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  className={(settings.petals > 0) === !!i ? 'on' : ''}
                  onClick={() => onChange('petals', i ? Math.max(settings.petals, 1) : 0)}
                >
                  {label}
                </button>
              ))}
            </div>
          );
        }

        if (s[0] === 'HELLO') {
          return (
            <div className="fonts" key={`hello-${idx}`}>
              {HELLO_FONTS.map((fo, i) => (
                <button
                  key={fo.label}
                  type="button"
                  title={fo.label}
                  className={settings.helloFont === i ? 'on' : ''}
                  style={{
                    fontFamily: fo.family,
                    fontWeight: fo.w,
                    fontStyle: fo.style || 'normal',
                  }}
                  onClick={() => onChange('helloFont', i)}
                >
                  hello, it&apos;s
                </button>
              ))}
            </div>
          );
        }

        if (s.length === 1) {
          return <h4 key={`h-${s[0]}`}>{s[0]}</h4>;
        }

        const [key, label, min, max, step] = s;
        return (
          <div className="row" key={key}>
            <label htmlFor={`s-${key}`}>{label}</label>
            <output id={`o-${key}`}>{fmtSetting(settings[key])}</output>
            <input
              id={`s-${key}`}
              type="range"
              min={min}
              max={max}
              step={step}
              value={settings[key]}
              onChange={(e) => onChange(key, parseFloat(e.target.value))}
            />
          </div>
        );
      })}

      <div className="actions">
        <button id="save" type="button" onClick={handleSave}>
          {saveLabel}
        </button>
        <button id="reset" type="button" onClick={onReset}>
          RESET
        </button>
        <button id="copy" type="button" onClick={handleCopy}>
          {copyLabel}
        </button>
        <button id="splash" type="button" onClick={onSplash}>
          SPLASH
        </button>
      </div>

      {dumpText ? (
        <textarea
          className="dump"
          readOnly
          value={dumpText}
          onFocus={(e) => e.target.select()}
        />
      ) : null}
    </div>
  );
}
