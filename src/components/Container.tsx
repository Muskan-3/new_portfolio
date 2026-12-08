import type { HTMLAttributes } from 'react';

/** The one page grid: header, sections, ticker and footer all sit in this. */
export default function Container({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={`shell ${className}`.trim()} {...props} />;
}
