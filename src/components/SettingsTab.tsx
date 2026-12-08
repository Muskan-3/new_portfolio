import { useEffect, useRef, useState } from 'react';
import { FiSettings } from 'react-icons/fi';
import ThemeSwitch from './ThemeSwitch';

/** Small right-edge tab; the gear opens the appearance panel. */
export default function SettingsTab() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // React 18 has no boolean `inert` prop; keep the closed panel unfocusable.
  useEffect(() => {
    panelRef.current?.toggleAttribute('inert', !open);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      tabRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div className={`settings-widget${open ? ' is-open' : ''}`} ref={rootRef}>
      <div className="settings-panel" id="display-settings" ref={panelRef}>
        <span className="settings-title">Appearance</span>
        <ThemeSwitch />
      </div>
      <button
        type="button"
        className="settings-tab"
        ref={tabRef}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Close display settings' : 'Open display settings'}
        aria-expanded={open}
        aria-controls="display-settings"
      >
        <FiSettings aria-hidden="true" />
      </button>
    </div>
  );
}
