export function FooterBar({ showText, onToggleText }) {
  return (
    <div className="hero-foot">
      <span className="hero-hint">klik air untuk memberi makan burung camar</span>

      <a className="down" href="#about" aria-label="Scroll to portfolio">
        <span>Explore portfolio</span>
        <svg viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 1v17M1.5 13.5 6 18l4.5-4.5" />
        </svg>
      </a>

      <label className="textslide">
        <span>text</span>
        <input
          id="textK"
          type="checkbox"
          role="switch"
          checked={showText}
          aria-label="Show the text in the middle"
          onChange={(e) => onToggleText(e.target.checked)}
        />
        <i aria-hidden="true" />
      </label>
    </div>
  );
}
