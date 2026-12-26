import type { Project } from "../data/projects";

type Props = {
  project: Project;
  onOpen: () => void;
};

const base = import.meta.env.BASE_URL;

export default function ProjectCard({ project, onOpen }: Props) {
  const moreLabel = project.results
    ? "Results & explanation"
    : project.explanation?.length
      ? "Read the explanation"
      : "Read more";
  return (
    <button
      type="button"
      className="card"
      onClick={onOpen}
      aria-label={`Open ${project.title}`}
      style={{ ["--tone" as string]: project.tone }}
    >
      <div
        className={`card-cover${project.cover ? "" : " card-cover-empty"}${
          project.coverFit === "contain" ? " card-cover-contain" : ""
        }${project.photos && project.photos.length > 1 ? " card-cover-pair" : ""}`}
      >
        {project.photos && project.photos.length > 1 ? (
          project.photos.slice(0, 2).map((photo) => (
            <img key={photo.src} src={`${base}${photo.src}`} alt={photo.alt} loading="lazy" />
          ))
        ) : project.cover ? (
          <img
            src={`${base}${project.cover}`}
            alt={project.coverAlt ?? ""}
            loading="lazy"
            style={{ objectFit: project.coverFit ?? "cover" }}
          />
        ) : (
          <span className="card-monogram">{project.monogram}</span>
        )}
      </div>
      <div className="card-body">
        <p className="card-meta">
          {project.kind} · {project.year}
        </p>
        <h3>{project.title}</h3>
        <p className="card-tagline">{project.tagline}</p>
        <ul className="card-tech">
          {project.tech.slice(0, 3).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <span className="card-more">
          {moreLabel}
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </button>
  );
}
