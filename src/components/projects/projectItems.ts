import { portfolio } from '../../data/portfolio';
import {
  defaultAccent,
  projectVisuals,
  slugify,
} from '../../data/projectVisuals';
import shots from '../../data/projectShots.json';
import { publicAssetPath } from '../../lib/assets';

type Shot = {
  src: string;
  src640: string;
  width: number;
  height: number;
  kind: 'captured' | 'thumbnail' | 'placeholder';
};

export type ProjectItem = {
  slug: string;
  title: string;
  /** First sentence only: the panel has room for one or two lines. */
  blurb: string;
  /** "Login · Razorpay · Dark mode" */
  summary: string;
  /** Tags that did not fit the summary line. */
  chips: string[];
  accent: string;
  domain: string;
  liveUrl: string;
  githubUrl: string;
  /** null when no screenshot exists: the frame shows a gradient instead. */
  shot: {
    src: string;
    srcSet: string;
    width: number;
    height: number;
  } | null;
};

const base = import.meta.env.BASE_URL;
const manifest = shots as Record<string, Shot>;

function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function firstSentence(text: string) {
  const match = text.match(/^.+?[.!?](?=\s+[A-Z]|$)/);
  return (match ? match[0] : text).trim();
}

export const items: ProjectItem[] = portfolio.projects.map((project) => {
  const slug = slugify(project.title);
  const shot = manifest[slug];
  return {
    slug,
    title: project.title,
    blurb: firstSentence(project.description),
    summary: project.tags.slice(0, 3).join(' · '),
    chips: project.tags.slice(3),
    accent: projectVisuals[project.title]?.accent ?? defaultAccent,
    domain: domainOf(project.liveUrl),
    liveUrl: project.liveUrl,
    githubUrl: project.githubUrl,
    shot: shot
      ? {
          src: publicAssetPath(shot.src, base),
          srcSet: `${publicAssetPath(shot.src640, base)} 640w, ${publicAssetPath(shot.src, base)} 1280w`,
          width: shot.width,
          height: shot.height,
        }
      : null,
  };
});

/** Rendered frame is under 640 CSS px wide on desktop. */
export const SHOT_SIZES = '(max-width: 767px) 100vw, 640px';
