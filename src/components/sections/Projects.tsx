import { useCallback, useEffect, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { portfolio, type Project } from '../../data/portfolio';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import ProjectCard from './ProjectCard';
import ProjectModal from './ProjectModal';
import Glow from '../Glow';

const total = portfolio.projects.length;

export default function Projects() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [slide, setSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const closeModal = useCallback(() => setActiveProject(null), []);

  // Mobile carousel position (native scroll-snap does the dragging).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      const card = track.firstElementChild as HTMLElement | null;
      if (!card || track.scrollWidth <= track.clientWidth) return;
      const step =
        card.offsetWidth + parseFloat(getComputedStyle(track).columnGap || '0');
      setSlide(Math.min(total - 1, Math.round(track.scrollLeft / step)));
    };
    track.addEventListener('scroll', update, { passive: true });
    return () => track.removeEventListener('scroll', update);
  }, []);

  const go = (direction: number) => {
    const track = trackRef.current;
    const target = track?.children[
      Math.max(0, Math.min(total - 1, slide + direction))
    ] as HTMLElement | undefined;
    if (track && target)
      track.scrollTo({
        left: target.offsetLeft - track.offsetLeft,
        behavior: 'smooth',
      });
  };

  return (
    <section
      className="section section-alt"
      id="projects"
      aria-labelledby="projects-title"
    >
      <Glow tone="teal" at="top-right" />
      <Glow tone="red" at="bottom-left" />
      <Container>
        <SectionHeader
          id="projects-title"
          number="04"
          eyebrow="Projects"
          title="Made with"
          accent="intention"
          intro="Websites and experiences built across different ideas, industries, and teams."
        />
        <div
          className="projects-grid"
          ref={trackRef}
          role="list"
          aria-label="Projects"
          data-lenis-prevent-touch
          data-allow-overflow
        >
          {portfolio.projects.map((project, index) => (
            <ProjectCard
              key={project.title}
              project={project}
              index={index}
              onOpen={setActiveProject}
            />
          ))}
        </div>
        <div className="carousel-controls">
          <button
            type="button"
            className="btn-circle"
            onClick={() => go(-1)}
            disabled={slide === 0}
            aria-label="Previous project"
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
          <p className="carousel-count" aria-live="polite">
            <strong>{String(slide + 1).padStart(2, '0')}</strong> /{' '}
            {String(total).padStart(2, '0')}
          </p>
          <button
            type="button"
            className="btn-circle"
            onClick={() => go(1)}
            disabled={slide === total - 1}
            aria-label="Next project"
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
      </Container>
      {activeProject && (
        <ProjectModal project={activeProject} onClose={closeModal} />
      )}
    </section>
  );
}
