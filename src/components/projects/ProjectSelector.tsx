import { items } from './projectItems';

export default function ProjectSelector({
  activeIndex,
  onSelect,
}: {
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div
      className="pj-selector"
      role="group"
      aria-label="Choose a project"
      data-lenis-prevent-touch
    >
      {items.map((item, index) => (
        <button
          key={item.slug}
          type="button"
          className="pj-pick"
          aria-pressed={index === activeIndex}
          aria-label={`Project ${index + 1}: ${item.title}`}
          onClick={() => onSelect(index)}
        >
          {String(index + 1).padStart(2, '0')}
        </button>
      ))}
    </div>
  );
}
