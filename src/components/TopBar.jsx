export function TopBar({
  night,
  scrolled,
  onToggleNight,
  showEdit,
  panelOpen,
  onTogglePanel,
}) {
  const scrollToTop = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className={`bar${scrolled ? ' scrolled' : ''}`}>
      <a href="#top" className="brand" onClick={scrollToTop}>
        M. S. Ilham
      </a>

      <nav className="links" aria-label="Portfolio navigation">
        <a href="#about">About</a>
        <a href="#experience">Experience</a>
        <a href="#expertise">Expertise</a>
        <a href="#works">Works</a>
        <a href="#contact">Contact</a>
      </nav>

      <div className="tools">
        <button
          id="moon"
          type="button"
          aria-label="Night pond"
          aria-pressed={night}
          onClick={onToggleNight}
          title={night ? 'Switch to day pond' : 'Switch to night pond'}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
          </svg>
        </button>
        <button
          id="edit"
          type="button"
          aria-expanded={panelOpen}
          hidden={!showEdit}
          onClick={onTogglePanel}
        >
          edit
        </button>
      </div>
    </header>
  );
}
