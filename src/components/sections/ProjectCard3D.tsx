import { FiArrowUpRight, FiGithub, FiMaximize2 } from 'react-icons/fi';
import type { Project } from '../../data/portfolio';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { publicAssetPath } from '../../lib/assets';

type ProjectCard3DProps = {
  project: Project;
  index: number;
  onOpen: (project: Project) => void;
};

export default function ProjectCard3D({
  project,
  index,
  onOpen,
}: ProjectCard3DProps) {
  const reducedMotion = useReducedMotion();

  // Tilt is written straight to CSS variables to avoid re-rendering on move.
  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (reducedMotion || event.pointerType === 'touch') return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientY - bounds.top) / bounds.height - 0.5;
    const y = (event.clientX - bounds.left) / bounds.width - 0.5;
    card.style.setProperty('--tilt-x', `${x * -4}deg`);
    card.style.setProperty('--tilt-y', `${y * 4}deg`);
  }

  function resetTilt(event: React.PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  }

  return (
    <article className="project-item" data-reveal>
      <div
        className="card project-card"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
      >
        <div className="project-image">
          <img
            src={publicAssetPath(project.image, import.meta.env.BASE_URL)}
            alt={`${project.title} project preview`}
            width="1200"
            height="675"
            loading="lazy"
            decoding="async"
          />
          <span className="project-number" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
        <div className="project-body">
          <h3>{project.title}</h3>
          <p className="project-description">{project.description}</p>
          <ul className="chips">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <div className="project-actions card-action">
            <a
              className="btn btn-primary"
              href={project.liveUrl}
              aria-label={`Live project: ${project.title}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Live <FiArrowUpRight aria-hidden="true" />
            </a>
            <a
              className="btn btn-outline"
              href={project.githubUrl}
              aria-label={`GitHub repository: ${project.title}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FiGithub aria-hidden="true" /> GitHub
            </a>
            <button
              type="button"
              className="btn-circle project-more"
              onClick={() => onOpen(project)}
              aria-label={`View details for ${project.title}`}
            >
              <FiMaximize2 aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
