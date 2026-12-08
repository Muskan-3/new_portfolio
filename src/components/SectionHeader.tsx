type SectionHeaderProps = {
  eyebrow: string;
  title: string;
  accent: string;
  after?: string;
  intro?: string;
};

export default function SectionHeader({
  eyebrow,
  title,
  accent,
  after = '',
  intro,
}: SectionHeaderProps) {
  return (
    <header className="section-header" data-reveal>
      <p className="eyebrow">{eyebrow}</p>
      <h2>
        {title} <em>{accent}</em>
        {after}
      </h2>
      {intro && <p className="section-intro">{intro}</p>}
    </header>
  );
}
