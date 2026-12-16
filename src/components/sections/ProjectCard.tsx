import { FiArrowUpRight, FiGithub, FiMaximize2 } from 'react-icons/fi';
import type { Project } from '../../data/portfolio';
import { avifSrcSet, publicAssetPath } from '../../lib/assets';
import { ButtonLink } from '../Button';

type ProjectCardProps = {
  project: Project;
  index: number;
  onOpen: (project: Project) => void;
};

const MAX_TAGS = 4;

export default function ProjectCard({
  project,
  index,
  onOpen,
}: ProjectCardProps) {
  const extra = project.tags.length - MAX_TAGS;

  return (
    <article className="project-item" role="listitem" data-anim="up">
      <div className="card project-card" data-tilt="6">
        <button
          type="button"
          className="project-media"
          onClick={() => onOpen(project)}
          aria-label={`View details for ${project.title}`}
          data-cursor="view"
        >
          <span className="parallax-inner" data-parallax>
            <picture>
              <source
                srcSet={avifSrcSet(
                  project.image,
                  [640, 1200],
                  import.meta.env.BASE_URL,
                )}
                sizes="(max-width: 767px) 100vw, (max-width: 1240px) 55vw, 680px"
                type="image/avif"
              />
              <img
                src={publicAssetPath(project.image, import.meta.env.BASE_URL)}
                alt={`${project.title} website preview`}
                width="1200"
                height="675"
                loading="lazy"
                decoding="async"
              />
            </picture>
          </span>
          <span className="project-number" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
        </button>
        <div className="project-body">
          <h3>{project.title}</h3>
          <p className="project-description">{project.description}</p>
          <ul className="chips" aria-label="Highlights">
            {project.tags.slice(0, MAX_TAGS).map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
            {extra > 0 && (
              <li className="chip-more" aria-label={`and ${extra} more`}>
                +{extra}
              </li>
            )}
          </ul>
          <div className="project-actions card-action">
            <ButtonLink
              href={project.liveUrl}
              target="_blank"
              label="Live"
              aria-label={`Live site: ${project.title} (opens in a new tab)`}
              icon={<FiArrowUpRight aria-hidden="true" />}
            />
            <ButtonLink
              href={project.githubUrl}
              target="_blank"
              variant="outline"
              label="GitHub"
              aria-label={`GitHub repository: ${project.title} (opens in a new tab)`}
              icon={<FiGithub aria-hidden="true" />}
            />
            <button
              type="button"
              className="btn-circle project-more"
              onClick={() => onOpen(project)}
              aria-label={`Open details for ${project.title}`}
            >
              <FiMaximize2 aria-hidden="true" />
            </button>
          </div>
        </div>
        <span className="tilt-glare" aria-hidden="true" />
      </div>
    </article>
  );
}
