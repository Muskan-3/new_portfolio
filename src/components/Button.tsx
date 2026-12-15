import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  ReactNode,
} from 'react';
import { FiArrowUpRight } from 'react-icons/fi';

type Variant = 'primary' | 'outline' | 'invert' | 'teal';

/** Label that rolls up and is replaced by its copy on hover. */
export function RollText({
  children,
  letters = false,
}: {
  children: string;
  /** Roll one letter after another instead of the whole label. */
  letters?: boolean;
}) {
  const copy = letters
    ? Array.from(children, (letter, index) => (
        <span key={index} style={{ '--i': index } as CSSProperties}>
          {letter}
        </span>
      ))
    : children;
  return (
    <span className={letters ? 'roll roll-letters' : 'roll'}>
      {/* split letters would be spelled out, so read the whole word instead */}
      {letters && <span className="sr-only">{children}</span>}
      <span className="roll-a" aria-hidden={letters || undefined}>
        {copy}
      </span>
      <span className="roll-b" aria-hidden="true">
        {copy}
      </span>
    </span>
  );
}

/** Hover: odd letters drop in from above, even letters rise from below. */
export function CharText({ children }: { children: string }) {
  return (
    <span className="chars">
      <span className="sr-only">{children}</span>
      {Array.from(children, (char, index) => (
        <span
          key={index}
          className={index % 2 ? 'char char-even' : 'char char-odd'}
          aria-hidden="true"
        >
          {char}
        </span>
      ))}
    </span>
  );
}

/** Round arrow that turns 45 degrees and fills when its parent is hovered. */
export function ArrowCircle({ className = '' }: { className?: string }) {
  return (
    <span className={`arrow-circle ${className}`.trim()} aria-hidden="true">
      <FiArrowUpRight />
    </span>
  );
}

type Common = {
  label: string;
  variant?: Variant;
  icon?: ReactNode;
  className?: string;
  /** Roll the label letter by letter. */
  letters?: boolean;
  /** Letters slide in from above and below on hover. */
  chars?: boolean;
};

export function ButtonLink({
  label,
  variant = 'primary',
  icon,
  className = '',
  letters,
  chars,
  ...props
}: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const external = props.target === '_blank';
  return (
    <a
      className={`btn btn-${variant} ${className}`.trim()}
      rel={external ? 'noopener noreferrer' : undefined}
      {...props}
    >
      {chars ? (
        <CharText>{label}</CharText>
      ) : (
        <RollText letters={letters}>{label}</RollText>
      )}
      {icon}
    </a>
  );
}

export function Button({
  label,
  variant = 'primary',
  icon,
  className = '',
  type = 'button',
  letters,
  chars,
  ...props
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`.trim()}
      {...props}
    >
      {chars ? (
        <CharText>{label}</CharText>
      ) : (
        <RollText letters={letters}>{label}</RollText>
      )}
      {icon}
    </button>
  );
}
