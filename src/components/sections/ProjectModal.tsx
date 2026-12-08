import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiArrowUpRight, FiX } from 'react-icons/fi';
import type { Project } from '../../data/portfolio';
import { publicAssetPath } from '../../lib/assets';
import { lockScroll } from '../../lib/lenis';

type ProjectModalProps = {
  project: Project;
  onClose: () => void;
};

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const unlock = lockScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, a[href], [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      unlock();
      previousFocus?.focus({ preventScroll: true });
    };
  }, [onClose]);

  // Portalled so no transformed or stacked ancestor can trap the overlay.
  return createPortal(
    <div
      className="modal-backdrop"
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={dialogRef}
      >
        <button
          type="button"
          className="modal-close btn-circle"
          onClick={onClose}
          aria-label="Close project details"
          ref={closeRef}
        >
          <FiX aria-hidden="true" />
        </button>
        <img
          src={publicAssetPath(project.image, import.meta.env.BASE_URL)}
          alt={`${project.title} project preview`}
          width="1200"
          height="675"
        />
        <p className="eyebrow">Project details</p>
        <h2 id="modal-title">{project.title}</h2>
        <p className="muted">{project.description}</p>
        <ul className="chips">
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <div className="button-row">
          <a
            className="btn btn-primary"
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Live project <FiArrowUpRight aria-hidden="true" />
          </a>
          <a
            className="btn btn-outline"
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <FiArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
