import { useState } from "react";
import type { Project, Section } from "../data/projects";

function Demo({ id }: { id: string }) {
  const [step, setStep] = useState(0);
  if (id === "ledgerline" || id === "ledgerline-python") return (
    <section className="demo" aria-label="Receipt demonstration">
      <p className="eyebrow">Interactive example · fictional data</p>
      <h4>From receipt to insight</h4>
      <p>Try the real Ledgerline scanner with your own receipt or scan a privacy-safe transcription of one of my receipts.</p>
      {id === "ledgerline" && <p><a className="btn btn-primary" href={`${import.meta.env.BASE_URL}ledgerline/index.html`}>Open the real scanner</a></p>}
      <div className="demo-receipt"><strong>Sample receipt</strong><br />Burger × 2 &nbsp; $12.00<br />Fries × 1 &nbsp; $3.00<br />Drink × 2 &nbsp; $5.00<br /><strong>Total &nbsp; $20.00</strong></div>
      <button className="btn btn-primary" type="button" onClick={() => setStep(step ? 0 : 1)}>{step ? "Reset example" : "Show extracted data"}</button>
      {step === 1 && <p role="status"><strong>5 items · $20.00 total</strong><br />Top items: Burger and Drink (2 each). This is an illustration, not a live OCR scan.</p>}
    </section>
  );
  if (id === "ai-substack") return <section className="demo"><p className="eyebrow">Illustrative workflow</p><h4>Notes to draft</h4><p><strong>1. Capture</strong> rough notes and ideas.</p><p><strong>2. Organize</strong> a structure around the main point.</p><p><strong>3. Revise</strong> the draft for clarity and voice.</p><p>This diagram illustrates the process; it does not generate text.</p></section>;
  return null;
}

type Props = {
  project: Project;
  onClose: () => void;
};

const base = import.meta.env.BASE_URL;

function Prose({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.heading} className="prose-block">
          <h4>{section.heading}</h4>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.bullets && (
            <ul className="prose-list">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}

export default function ProjectDialog({ project, onClose }: Props) {
  const tabs = [
    { id: "overview", label: "Overview" },
    ...(project.explanation?.length ? [{ id: "explanation", label: "Explanation" }] : []),
    ...(project.results ? [{ id: "results", label: "Results" }] : []),
  ];
  const [tab, setTab] = useState(tabs[0].id);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-top">
          <p className="eyebrow">
            {project.kind} · {project.year}
          </p>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <header className="dialog-head">
          <h2 id="dialog-title">{project.title}</h2>
          <p className="dialog-tagline">{project.tagline}</p>
        </header>

        <div className="tabs" role="tablist" aria-label="Project sections">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls={`panel-${item.id}`}
              className={`tab${tab === item.id ? " tab-on" : ""}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="dialog-body"
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
        >
          {tab === "overview" && (
            <div className="tab-panel">
              {project.summary.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}

              <Demo id={project.id} />

              {project.photos && project.photos.length > 0 && (
                <div className="project-photos">
                  {project.photos.map((photo) => (
                    <figure key={photo.src}>
                      <img src={`${base}${photo.src}`} alt={photo.alt} />
                    </figure>
                  ))}
                </div>
              )}

              {project.story && (
                <section className="prose-block story">
                  <h4>{project.story.heading}</h4>
                  {project.story.paragraphs?.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </section>
              )}

              <div className="tech-row">
                {project.tech.map((item) => (
                  <span key={item} className="tech-tag">
                    {item}
                  </span>
                ))}
              </div>

              {project.links && project.links.length > 0 && (
                <div className="dialog-links">
                  {project.links.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "explanation" && project.explanation && (
            <div className="tab-panel">
              <Prose sections={project.explanation} />
            </div>
          )}

          {tab === "results" && project.results && (
            <div className="tab-panel">
              <figure className="result-figure">
                <img src={`${base}${project.results.image}`} alt={project.results.alt} />
                <figcaption>{project.results.caption}</figcaption>
              </figure>
              <dl className="result-metrics">
                {project.results.metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt>{metric.label}</dt>
                    <dd>{metric.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
