import { useEffect, useRef } from "react";

export default function Qualifications() {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const rows = sectionRef.current?.querySelectorAll('.qual-row');
    if (!rows || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('qual-revealed'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, []);
  return (
    <section id="qualifications" ref={sectionRef} className="wrap section qual">
      <div className="section-head">
        <div>
          <p className="eyebrow">The resume, in full</p>
          <h2>Qualifications</h2>
        </div>
      </div>

      <p className="qual-intro">
        Biomedical engineering student at The Catholic University of America, interested in the
        measurement side of medicine: instrumentation, signal processing, and the work of proving a
        number is real. Comfortable moving between MATLAB, Python, and the shop.
      </p>

      <div className="qual-rows">
        <div className="qual-row">
          <h3>Education</h3>
          <div className="qual-detail">
            <p>
              <strong>The Catholic University of America</strong> — Washington, DC
              <span className="qual-note">Pursuing a B.A. and M.A. in Biomedical Engineering · Expected 2030</span>
            </p>
            <p>
              <strong>Colonel Zadok Magruder High School</strong> — Rockville, MD
              <span className="qual-note">
                Class of 2026 · GPA 3.5 (4.3 weighted) · SAT 1360 · AP Scholar · PEAC Scholar ·
                Trilingual Seal of Biliteracy · Golden Community Participation Award
              </span>
            </p>
          </div>
        </div>

        <div className="qual-row">
          <h3>Focus</h3>
          <div className="qual-detail">
            <p>
              Really interested in neural engineering and wearables, and signal processing.
            </p>
          </div>
        </div>

        <div className="qual-row">
          <h3>Experience</h3>
          <div className="qual-detail">
            <p>
              <strong>Helping Hands Lab</strong> — prototyping and testing in a team setting
              <span className="qual-note">
                Design prompts taken from sketch to a built, tested object; documentation that lets
                someone else repeat the result.
              </span>
            </p>
            <p>
              <strong>Ledgerline</strong> — receipt scanning and sales analysis
              <span className="qual-note">
                Built from a drive-thru window problem: OCR line items, aggregate revenue and
                best-sellers by hour, project the rest of a shift.
              </span>
            </p>
            <p>
              <strong>Self-directed MATLAB work</strong> — ECG beat detection and HRV
              <span className="qual-note">
                Pan–Tompkins pipeline on a 120-second Lead II record; heart rate, tachogram, SDNN
                and RMSSD, with the failure modes documented.
              </span>
            </p>
          </div>
        </div>

        <div className="qual-row">
          <h3>Skills</h3>
          <div className="qual-detail">
            <ul className="skill-chips">
              {[
                "MATLAB",
                "Python",
                "Prompt engineering",
                "AI-assisted development",
                "OCR pipeline",
                "Data analysis",
                "CAD and prototyping",
                "Technical documentation",
              ].map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="qual-row">
          <h3>Languages</h3>
          <div className="qual-detail">
            <p>English (native), Spanish (native), French (fluent).</p>
          </div>
        </div>
      </div>
    </section>
  );
}
