import { useCallback, useState } from 'react';
import { portfolio, type Project } from '../../data/portfolio';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import ProjectCard3D from './ProjectCard3D';
import ProjectModal from './ProjectModal';

export default function Projects() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const closeModal = useCallback(() => setActiveProject(null), []);

  return (
    <section className="section glow-teal" id="projects">
      <Container>
        <SectionHeader
          eyebrow="Selected projects"
          title="Made with"
          accent="intention"
          intro="Websites and experiences built across different ideas, industries, and teams."
        />
        <div className="projects-grid">
          {portfolio.projects.map((project, index) => (
            <ProjectCard3D
              key={project.title}
              project={project}
              index={index}
              onOpen={setActiveProject}
            />
          ))}
        </div>
      </Container>
      {activeProject && (
        <ProjectModal project={activeProject} onClose={closeModal} />
      )}
    </section>
  );
}
