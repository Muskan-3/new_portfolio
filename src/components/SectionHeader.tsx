import Accent from './Accent';

type SectionHeaderProps = {
  number: string;
  eyebrow: string;
  title: string;
  accent: string;
  after?: string;
  intro?: string;
  id?: string;
};

/** The one section-header pattern: numbered eyebrow, h2, muted intro. */
export default function SectionHeader({
  number,
  eyebrow,
  title,
  accent,
  after = '',
  intro,
  id,
}: SectionHeaderProps) {
  return (
    <header className={`section-header${intro ? ' has-intro' : ''}`}>
      <div className="section-title">
        <p className="eyebrow" data-anim="up">
          <span className="eyebrow-num">{number}</span>
          <span className="eyebrow-rule" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={id} data-split>
          {title} <Accent>{accent}</Accent>
          {after}
        </h2>
      </div>
      {intro && (
        <p className="section-intro" data-anim="up">
          {intro}
        </p>
      )}
    </header>
  );
}
