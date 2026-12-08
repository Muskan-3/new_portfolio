import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';
import { FiArrowUpRight } from 'react-icons/fi';

type Variant = 'primary' | 'outline' | 'invert' | 'teal';

/** Label that rolls up and is replaced by its copy on hover. */
export function RollText({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll-a">{children}</span>
      <span className="roll-b" aria-hidden="true">
        {children}
      </span>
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
};

export function ButtonLink({
  label,
  variant = 'primary',
  icon,
  className = '',
  ...props
}: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const external = props.target === '_blank';
  return (
    <a
      className={`btn btn-${variant} ${className}`.trim()}
      rel={external ? 'noopener noreferrer' : undefined}
      {...props}
    >
      <RollText>{label}</RollText>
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
  ...props
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`.trim()}
      {...props}
    >
      <RollText>{label}</RollText>
      {icon}
    </button>
  );
}
