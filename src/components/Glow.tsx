type Tone = 'teal' | 'red' | 'blue';
type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** Soft radial light inside a section; it drifts with scroll (motion.ts). */
export default function Glow({ tone, at }: { tone: Tone; at: Corner }) {
  return (
    <span
      className={`section-glow glow-${tone}`}
      data-glow={at}
      aria-hidden="true"
    />
  );
}
