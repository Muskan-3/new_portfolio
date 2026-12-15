import type { ReactNode } from 'react';

/** The red highlight word in a heading: About <Accent>Muskan</Accent>. */
export default function Accent({ children }: { children: ReactNode }) {
  return <span className="accent">{children}</span>;
}
