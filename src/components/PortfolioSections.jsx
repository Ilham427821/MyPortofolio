import { useEffect, useState } from 'react';
import { EXPERTISE, PROFILE, TIMELINE, WORKS } from '../data/portfolio';

const CATEGORIES = ['All', 'Website', 'Game Dev', '3D Asset', 'Cybersecurity'];

function ExpertiseIcon({ id }) {
  if (id === 'website') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 9h18M8 14l2 2-2 2M13 18h3" />
      </svg>
    );
  }
  if (id === 'game') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="7" width="19" height="11" rx="5.5" />
        <path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.8 13.5h.01" />
      </svg>
    );
  }
  if (id === '3d') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8Z" />
        <path d="M12 21.2v-9.2M12 12 20 7.4M12 12 4 7.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 4.5 6.2v5.6c0 4.6 3.2 8.4 7.5 9.4 4.3-1 7.5-4.8 7.5-9.4V6.2L12 3Z" />
      <path d="m9.2 12.2 2 2 3.8-4" />
    </svg>
  );
}

export function PortfolioSections() {
  const [filter, setFilter] = useState('All');
  const [selectedWork, setSelectedWork] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const visibleWorks =
    filter === 'All' ? WORKS : WORKS.filter((w) => w.category === filter);

  useEffect(() => {
    if (!selectedWork) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedWork(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedWork]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.contact.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${PROFILE.contact.email}`;
    }
  };

  return (
    <main className="portfolio-main">
      <div className="pf-container">
        {/* ABOUT */}
        <section id="about" className="pf-section">
          <div className="pf-kicker">01 — Tentang Saya</div>
          <div className="about-grid">
            <div className="about-copy">
              <h2 className="pf-heading">
                Membangun karya lintas <em>web, game, 3D</em> &amp; keamanan siber.
              </h2>
              <p>
                Halo! Nama saya <strong>{PROFILE.fullName}</strong>, mahasiswa{' '}
                <strong>{PROFILE.campus}</strong> yang saat ini menjalani pengalaman magang di{' '}
                <strong>{PROFILE.internship}</strong>.
              </p>
              <p>{PROFILE.bioSecondary}</p>
            </div>

            <aside className="fact-card" aria-label="Profil singkat">
              <div className="fact-row">
                <span className="fact-label">Nama Lengkap</span>
                <span className="fact-val">{PROFILE.fullName}</span>
              </div>
              <div className="fact-row">
                <span className="fact-label">Asal Kampus</span>
                <span className="fact-val">{PROFILE.campus}</span>
              </div>
              <div className="fact-row">
                <span className="fact-label">Pengalaman Magang</span>
                <span className="fact-val">{PROFILE.internship}</span>
              </div>
              <div className="fact-row">
                <span className="fact-label">Bidang Utama</span>
                <span className="fact-val">{PROFILE.roleSummary}</span>
              </div>
              <div className="fact-row">
                <span className="fact-label">Domisili</span>
                <span className="fact-val">{PROFILE.location}</span>
              </div>
            </aside>
          </div>
        </section>

        {/* EXPERIENCE & EDUCATION */}
        <section id="experience" className="pf-section">
          <div className="pf-kicker">02 — Pengalaman &amp; Pendidikan</div>
          <h2 className="pf-heading">
            Perjalanan akademik &amp; <em>pengalaman magang</em>.
          </h2>
          <div className="timeline-grid">
            {TIMELINE.map((item) => (
              <article className="tl-card" key={item.title}>
                <span className="tl-period">{item.period}</span>
                <h3>{item.title}</h3>
                <p className="tl-sub">{item.subtitle}</p>
                <p className="tl-desc">{item.description}</p>
                <div className="chip-row">
                  {item.tags.map((tag) => (
                    <span className="chip" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* EXPERTISE */}
        <section id="expertise" className="pf-section">
          <div className="pf-kicker">03 — Keahlian</div>
          <h2 className="pf-heading">
            Empat pilar karya <em>digital</em> saya.
          </h2>
          <div className="exp-grid">
            {EXPERTISE.map((item) => (
              <article className="exp-card" key={item.id}>
                <div className="exp-top">
                  <span className="exp-num">{item.num}</span>
                  <span className="exp-icon" aria-hidden="true">
                    <ExpertiseIcon id={item.id} />
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="chip-row">
                  {item.skills.map((skill) => (
                    <span className="chip" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* WORKS */}
        <section id="works" className="pf-section">
          <div className="pf-kicker">04 — Proyek Pilihan</div>
          <div className="works-head">
            <h2 className="pf-heading">
              Eksplorasi &amp; <em>karya terpilih</em>.
            </h2>
            <div className="filter-bar" role="tablist" aria-label="Filter karya">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filter === cat}
                  className={`filter-btn${filter === cat ? ' active' : ''}`}
                  onClick={() => setFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="works-grid">
            {visibleWorks.map((work) => (
              <button
                type="button"
                className="work-card"
                key={work.id}
                onClick={() => setSelectedWork(work)}
              >
                <div className="work-meta">
                  <span className="work-cat">
                    <span
                      className="work-dot"
                      style={{ backgroundColor: work.accent }}
                    />
                    {work.category}
                  </span>
                  <span className="work-year">{work.year}</span>
                </div>
                <h3>{work.title}</h3>
                <p>{work.summary}</p>
                <div className="chip-row">
                  {work.stack.map((tech) => (
                    <span className="chip" key={tech}>
                      {tech}
                    </span>
                  ))}
                </div>
                <span className="work-more">Lihat detail →</span>
              </button>
            ))}
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="pf-section">
          <div className="pf-kicker">05 — Kontak</div>
          <div className="contact-box">
            <div className="contact-copy">
              <h2 className="pf-heading">
                Mari <em>berkolaborasi</em>.
              </h2>
              <p>
                Tertarik berdiskusi atau berkolaborasi di bidang Website, Game Development,
                3D Asset, atau Cybersecurity? Jangan ragu untuk menghubungi saya.
              </p>
            </div>

            <div className="contact-actions">
              <button type="button" className="pill-btn" onClick={handleCopyEmail}>
                {copiedEmail ? 'Email Disalin ✓' : 'Salin Email'}
              </button>
              <a
                className="pill-btn ghost"
                href={PROFILE.contact.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <a
                className="pill-btn ghost"
                href={PROFILE.contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
              <a
                className="pill-btn ghost"
                href={PROFILE.contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram
              </a>
            </div>
          </div>

          <footer className="pf-footer">
            <span>
              © {new Date().getFullYear()} {PROFILE.fullName} · {PROFILE.campus}
            </span>
            <button
              type="button"
              className="back-pond"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              ↑ Kembali ke kolam burung camar
            </button>
          </footer>
        </section>
      </div>

      {/* PROJECT DETAIL MODAL */}
      {selectedWork ? (
        <div
          className="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={() => setSelectedWork(null)}
        >
          <div className="project-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              aria-label="Tutup detail proyek"
              onClick={() => setSelectedWork(null)}
            >
              ×
            </button>
            <div className="work-meta">
              <span className="work-cat">
                <span
                  className="work-dot"
                  style={{ backgroundColor: selectedWork.accent }}
                />
                {selectedWork.category}
              </span>
              <span className="work-year">{selectedWork.year}</span>
            </div>
            <h3 id="modal-title">{selectedWork.title}</h3>
            <p>{selectedWork.summary}</p>
            <p>{selectedWork.details}</p>
            <div className="chip-row">
              {selectedWork.stack.map((tech) => (
                <span className="chip" key={tech}>
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
