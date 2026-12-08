import { useEffect, useRef, useState } from 'react';
import { FiMoon, FiSettings, FiSun, FiX } from 'react-icons/fi';
import { useTheme } from '../hooks/useTheme';

export default function SettingsTab() {
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLButtonElement>(null);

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
    <div className="settings-widget" ref={rootRef}>
      <button
        type="button"
        className="settings-tab"
        ref={tabRef}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Close display settings' : 'Open display settings'}
        aria-expanded={open}
        aria-controls="display-settings"
      >
        {open ? <FiX aria-hidden="true" /> : <FiSettings aria-hidden="true" />}
      </button>
      {open && (
        <div className="settings-panel" id="display-settings">
          <span>Appearance</span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={toggleTheme}
          >
            {theme === 'dark' ? (
              <FiSun aria-hidden="true" />
            ) : (
              <FiMoon aria-hidden="true" />
            )}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      )}
    </div>
  );
}
