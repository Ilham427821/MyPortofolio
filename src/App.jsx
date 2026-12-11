import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULTS, SAVE_KEY } from './pond/config';
import { PondEngine } from './pond/PondEngine';
import { PROFILE } from './data/portfolio';
import { Preloader } from './components/Preloader';
import { TopBar } from './components/TopBar';
import { IntroOverlay } from './components/IntroOverlay';
import { FooterBar } from './components/FooterBar';
import { TuningPanel } from './components/TuningPanel';
import { PortfolioSections } from './components/PortfolioSections';

export function App() {
  const canvasRef = useRef(null);
  const dotRef = useRef(null);
  const introRef = useRef(null);
  const engineRef = useRef(null);

  const [loader, setLoader] = useState({ percent: 0, opacity: 1, done: false });
  const [noWebGL, setNoWebGL] = useState(false);
  const [night, setNight] = useState(false);
  const [showText, setShowText] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [showEditBtn] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).has('edit');
    } catch {
      return false;
    }
  });
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS }));

  useEffect(() => {
    if (!canvasRef.current) return undefined;

    const engine = new PondEngine(
      canvasRef.current,
      dotRef.current,
      introRef.current,
      {
        titleWord: PROFILE.shortName,
        helloText: PROFILE.helloText,
        onLoadProgress: (state) => setLoader(state),
        onNoWebGL: () => setNoWebGL(true),
        onScrollFade: (_fade, sy) => setScrolled(sy > 40),
      },
      DEFAULTS
    );
    engineRef.current = engine;

    const onKeyDown = (e) => {
      if (e.key === 'e' || e.key === 'E') {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        setPanelOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleToggleNight = useCallback(() => {
    setNight((prev) => {
      const next = !prev;
      engineRef.current?.setNight(next);
      return next;
    });
  }, []);

  const handleToggleText = useCallback((checked) => {
    setShowText(checked);
    engineRef.current?.setTextVisible(checked);
  }, []);

  const handleSettingChange = useCallback((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      engineRef.current?.updateSetting(key, value);
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    const out = {};
    for (const k in DEFAULTS) out[k] = settings[k];
    out.night = night;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(out));
      return true;
    } catch {
      return false;
    }
  }, [settings, night]);

  const handleReset = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    const fresh = { ...DEFAULTS };
    setSettings(fresh);
    engineRef.current?.applyAllSettings(fresh);
  }, []);

  const handleSplash = useCallback(() => {
    engineRef.current?.triggerCenterSplash();
  }, []);

  return (
    <div id="top">
      <canvas id="gl" ref={canvasRef} />

      <div className="hero-sr">
        <h1>
          {PROFILE.helloText} {PROFILE.fullName}
        </h1>
      </div>

      <Preloader
        percent={loader.percent}
        opacity={loader.opacity}
        done={loader.done}
      />

      <div id="dot" ref={dotRef} />

      <TopBar
        night={night}
        scrolled={scrolled}
        onToggleNight={handleToggleNight}
        showEdit={showEditBtn}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
      />

      <section className="hero-stage" aria-label="Interactive seagull pond hero">
        <div className="hero-hit" aria-hidden="true" />
        <IntroOverlay
          ref={introRef}
          fullName={PROFILE.fullName}
          tagline={PROFILE.tagline}
          roles={PROFILE.roleSummary}
        />
        <FooterBar showText={showText} onToggleText={handleToggleText} />
      </section>

      <PortfolioSections />

      <TuningPanel
        open={panelOpen}
        settings={settings}
        night={night}
        onChange={handleSettingChange}
        onSave={handleSave}
        onReset={handleReset}
        onSplash={handleSplash}
      />

      {noWebGL ? (
        <p className="webgl-fallback">WebGL2 is needed for the water.</p>
      ) : null}
    </div>
  );
}

export default App;
