import { useEffect, useMemo, useState } from "react";
import { profile, projects } from "./data/projects";
import ProjectCard from "./components/ProjectCard";
import ProjectDialog from "./components/ProjectDialog";
import Qualifications from "./components/Qualifications";

const KINDS = ["All", "Software", "Data", "Coursework"] as const;
type Kind = (typeof KINDS)[number];


export default function App() {
  const [kind, setKind] = useState<Kind>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const range = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        document.documentElement.style.setProperty('--journey', String(Math.min(1, scrollY / range)));
      });
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); cancelAnimationFrame(frame); };
  }, []);

  const visible = useMemo(
    () => (kind === "All" ? projects : projects.filter((p) => p.kind === kind)),
    [kind],
  );
  const open = projects.find((p) => p.id === openId) ?? null;

  useEffect(() => {
    if (!openId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [openId]);

  return (
    <div className="site">
      <div className="journey-scene" aria-hidden="true"><div className="journey-sun"/><div className="journey-cloud cloud-a"/><div className="journey-cloud cloud-b"/><div className="journey-cloud cloud-c"/><div className="journey-hill distant"/><div className="journey-hill near"/></div>
      <header className="site-head">
        <div className="wrap head-inner">
          <a className="brand" href="#top">
            <span className="brand-name">{profile.name}</span>
            <span className="brand-role">{profile.role}</span>
          </a>
          <nav className="site-nav" aria-label="Sections">
            <a href="#work">Projects</a>
            <a href="#qualifications">Qualifications</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero wrap">
          <p className="eyebrow">Portfolio · {profile.location}</p>
          <h1>
            Give me any challenge and I'll put my mind to it —
            <span className="accent"> not knowing is the part I like.</span>
          </h1>
          <p className="hero-copy">{profile.intro}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#work">
              See the projects
            </a>
          </div>
          <div className="hero-meta">
            <span>The Catholic University of America</span>
            <span>Pursuing a B.A. and M.A. in Biomedical Engineering · Expected 2030</span>
          </div>
          <span className="hero-caption">CURIOUS BY NATURE · BUILT WITH PURPOSE</span>
        </section>

        <section id="work" className="wrap section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2>Projects</h2>
            </div>
            <div className="filters" role="group" aria-label="Filter projects">
              {KINDS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`chip${kind === option ? " chip-on" : ""}`}
                  aria-pressed={kind === option}
                  onClick={() => setKind(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="grid">
            {visible.map((project) => (
              <ProjectCard key={project.id} project={project} onOpen={() => setOpenId(project.id)} />
            ))}
          </div>
        </section>

        <Qualifications />

        <section id="contact" className="wrap section contact">
          <p className="eyebrow">Say hello</p>
          <h2>Contact</h2>
          <p className="contact-copy">
            Have a question or an interesting project in mind? I'd love to hear from you.
          </p>
          <ul className="contact-list">
            <li>
              <a href={`mailto:${profile.email}`}>
                <span className="contact-label">Email</span>
                <span className="contact-value">{profile.email}</span>
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                <span className="contact-label">LinkedIn</span>
                <span className="contact-value">linkedin.com/in/matthew-valdez-67118a422</span>
              </a>
            </li>
          </ul>
        </section>

        <section className="resume-finale wrap" aria-labelledby="resume-heading">
          <div>
            <p className="eyebrow">A closer look</p>
            <h2 id="resume-heading">Want more?<br /><em>Here's my résumé.</em></h2>
            <p>Explore my education, experience, technical skills, and the projects behind the work.</p>
            <a className="btn btn-primary resume-button" href={`${import.meta.env.BASE_URL}Matthew-Valdez-Resume.pdf`} download>Download résumé (PDF)</a>
          </div>
          <div className="resume-art" aria-hidden="true"><span>MATTHEW<br />VALDEZ</span><i></i><i></i><i></i><i></i><small>EDUCATION · PROJECTS · EXPERIENCE</small></div>
        </section>
      </main>

      <footer className="site-foot wrap">
        <span>© {new Date().getFullYear()} Matthew Valdez</span>
        <span>Built with React, TypeScript and Vite.</span>
      </footer>

      {open && <ProjectDialog key={open.id} project={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}
