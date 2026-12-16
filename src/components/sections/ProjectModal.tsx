import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiArrowUpRight, FiGithub, FiX } from 'react-icons/fi';
import type { Project } from '../../data/portfolio';
import { avifSrcSet, publicAssetPath } from '../../lib/assets';
import { gsap } from '../../lib/gsap';
import { lockScroll } from '../../lib/lenis';
import { ButtonLink } from '../Button';

type ProjectModalProps = {
  project: Project;
  onClose: () => void;
};

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const unlock = lockScroll();
    const tween = gsap
      .timeline()
      .from(backdropRef.current, {
        opacity: 0,
        duration: 0.35,
        ease: 'power2.out',
      })
      .from(
        dialogRef.current,
        { y: 40, opacity: 0, scale: 0.97, duration: 0.6 },
        0.05,
      );

    // Everything outside the dialog is hidden from assistive tech while open.
    const siblings = Array.from(document.body.children).filter(
      (el) => el !== backdropRef.current && !el.hasAttribute('inert'),
    );
    siblings.forEach((el) => el.setAttribute('inert', ''));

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
      tween.kill();
      siblings.forEach((el) => el.removeAttribute('inert'));
      document.removeEventListener('keydown', handleKeyDown);
      unlock();
      previousFocus?.focus({ preventScroll: true });
    };
  }, [onClose]);

  // Portalled so no transformed or stacked ancestor can trap the overlay.
  return createPortal(
    <div
      className="modal-backdrop"
      ref={backdropRef}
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
        aria-describedby="modal-description"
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
        <div className="modal-media">
          <picture>
            <source
              srcSet={avifSrcSet(
                project.image,
                [640, 1200],
                import.meta.env.BASE_URL,
              )}
              sizes="(max-width: 792px) 100vw, 760px"
              type="image/avif"
            />
            <img
              src={publicAssetPath(project.image, import.meta.env.BASE_URL)}
              alt={`${project.title} website preview`}
              width="1200"
              height="675"
            />
          </picture>
        </div>
        <div className="modal-body">
          <p className="eyebrow">Project details</p>
          <h2 id="modal-title">{project.title}</h2>
          <p className="muted" id="modal-description">
            {project.description}
          </p>
          <ul className="chips" aria-label="Highlights">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <div className="button-row">
            <ButtonLink
              href={project.liveUrl}
              target="_blank"
              label="Live project"
              icon={<FiArrowUpRight aria-hidden="true" />}
            />
            <ButtonLink
              href={project.githubUrl}
              target="_blank"
              variant="outline"
              label="GitHub"
              icon={<FiGithub aria-hidden="true" />}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
