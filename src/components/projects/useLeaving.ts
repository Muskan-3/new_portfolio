import { useEffect, useState } from 'react';

/**
 * Tracks the active index and the one it just replaced, which stays around for
 * `ms` so it can animate out while the new one animates in.
 */
export function useLeaving(index: number, ms: number) {
  const [state, setState] = useState<{ now: number; leaving: number | null }>(
    { now: index, leaving: null },
  );
  if (index !== state.now)
    setState({ now: index, leaving: state.now });

  useEffect(() => {
    if (state.leaving === null) return;
    const id = window.setTimeout(
      () => setState((s) => ({ ...s, leaving: null })),
      ms,
    );
    return () => window.clearTimeout(id);
  }, [state.now, state.leaving, ms]);

  return state;
}
