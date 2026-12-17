import { useLayoutEffect, useRef } from 'react';
import { FiArrowUpRight, FiGithub } from 'react-icons/fi';
import { gsap, SplitText } from '../../lib/gsap';
import { ButtonLink } from '../Button';
import { items } from './projectItems';

/** Title (SplitText reveal), summary, blurb and chips; actions stay mounted. */
export default function ProjectInfo({
  activeIndex,
  reducedMotion,
}: {
  activeIndex: number;
  reducedMotion: boolean;
}) {
  const item = items[activeIndex];
  const titleRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // The h3 is keyed by project, so each switch gets a fresh element to split
  // (reverting a split on a node React is about to rewrite would be unsafe).
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const title = titleRef.current;
    if (!title || reducedMotion) return;
    const split = SplitText.create(title, { type: 'lines,words', mask: 'lines' });
    const tween = gsap.from(split.words, {
      yPercent: 110,
      duration: 0.8,
      stagger: 0.05,
    });
    return () => {
      tween.kill();
    };
  }, [activeIndex, reducedMotion]);

  return (
    <div className="pj-info">
      <p className="pj-count" aria-hidden="true">
        {String(activeIndex + 1).padStart(2, '0')}
        <span> / {String(items.length).padStart(2, '0')}</span>
      </p>
      <h3 className="pj-title" key={activeIndex} ref={titleRef}>
        {item.title}
      </h3>
      <div className="pj-copy" key={`c${activeIndex}`}>
        <p className="pj-summary" style={{ '--i': 0 } as React.CSSProperties}>
          {item.summary}
        </p>
        <p className="pj-blurb" style={{ '--i': 1 } as React.CSSProperties}>
          {item.blurb}
        </p>
        {item.chips.length > 0 && (
          <ul
            className="chips pj-chips"
            aria-label="More highlights"
            style={{ '--i': 2 } as React.CSSProperties}
          >
            {item.chips.map((chip) => (
              <li key={chip}>{chip}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="pj-actions">
        <ButtonLink
          href={item.liveUrl}
          target="_blank"
          label="Live"
          letters
          hidden={!item.liveUrl}
          data-magnetic="0.25"
          aria-label={`Live site: ${item.title} (opens in a new tab)`}
          icon={<FiArrowUpRight aria-hidden="true" />}
        />
        <ButtonLink
          href={item.githubUrl}
          target="_blank"
          variant="outline"
          label="GitHub"
          hidden={!item.githubUrl}
          aria-label={`GitHub repository: ${item.title} (opens in a new tab)`}
          icon={<FiGithub aria-hidden="true" />}
        />
      </div>
    </div>
  );
}
