import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const EXPERIENCES = [
  { to: '/chingsphere', label: 'I Ching Sphere', short: 'I Ching' },
  { to: '/torus', label: 'Torus', short: 'Torus' },
  { to: '/flyingsaucer', label: 'Flying Saucer', short: 'Saucer' },
  { to: '/achievements', label: 'Achievements', short: 'Achievements' },
];

// The galaxy routes all render Home, whose wordmark is the brand.
const GALAXY_ROUTES = new Set(['/', '/chingsphere', '/torus', '/flyingsaucer', '/achievements']);

// Touch taps pause briefly so the scene can rotate the target into view first.
const TAP_PREVIEW_MS = 550;

export default function Nav({ onHomeClick, onPreview }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const showBrand = !GALAXY_ROUTES.has(pathname);
  const touchTapRef = useRef(false);
  const pendingRef = useRef(null);

  useEffect(() => () => {
    if (pendingRef.current) clearTimeout(pendingRef.current.timer);
  }, []);

  const cancelPending = () => {
    if (pendingRef.current) {
      clearTimeout(pendingRef.current.timer);
      pendingRef.current = null;
    }
  };

  // Touch has no hover: the first tap previews the object, the action runs once
  // the scene has rotated it into view (a second tap skips the pause).
  const handleTouchClick = (key, action, event) => {
    if (!touchTapRef.current) return false;
    touchTapRef.current = false;
    event.preventDefault();
    if (pendingRef.current?.key === key) {
      cancelPending();
      onPreview?.(null);
      action();
      return true;
    }
    cancelPending();
    onPreview?.(key);
    const timer = setTimeout(() => {
      pendingRef.current = null;
      onPreview?.(null);
      action();
    }, TAP_PREVIEW_MS);
    pendingRef.current = { key, timer };
    return true;
  };

  const handlePointerDown = (key) => (e) => {
    touchTapRef.current = e.pointerType === 'touch';
    if (touchTapRef.current) onPreview?.(key);
  };

  const handlePreviewLeave = (key) => {
    if (pendingRef.current?.key === key) return;
    onPreview?.(null);
  };

  return (
    <nav className="px-4 sm:px-10 pt-4 sm:pt-6 pb-4 flex flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-2 text-sm">
      {showBrand && (
        <button onClick={onHomeClick} className="font-semibold link-underline mr-auto flex items-center gap-2 cursor-pointer">
          <img src={isDark ? '/images/octopus_white.png' : '/images/octopus_bw.png'} alt="" className="w-5 h-5 opacity-70" />
          Jack Musajo
        </button>
      )}
      <div className={`flex items-center gap-x-3 sm:gap-x-5${showBrand ? '' : ' ml-auto'}`}>
        {EXPERIENCES.map(({ to, label, short }) => (
          <Link
            key={to}
            to={to}
            className="link-underline"
            title={label}
            onPointerDown={handlePointerDown(to)}
            onMouseEnter={() => onPreview?.(to)}
            onMouseLeave={() => handlePreviewLeave(to)}
            onFocus={() => onPreview?.(to)}
            onBlur={() => handlePreviewLeave(to)}
            onClick={(e) => {
              if (handleTouchClick(to, () => navigate(to), e)) return;
              onPreview?.(null);
            }}
          >
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </Link>
        ))}
        <a
          href="https://www.slimechan.xyz/"
          target="_blank"
          rel="noopener noreferrer"
          className="link-underline"
          title="Slime — slimechan.xyz"
          onMouseEnter={() => onPreview?.('/slime')}
          onMouseLeave={() => handlePreviewLeave('/slime')}
          onFocus={() => onPreview?.('/slime')}
          onBlur={() => handlePreviewLeave('/slime')}
          onClick={() => onPreview?.(null)}
        >
          Slime
        </a>
      </div>
      <button
        onClick={toggleTheme}
        className="p-1.5 rounded-full transition-all duration-300 hover:bg-[var(--input-bg)]"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{ color: 'var(--text-muted)' }}
      >
        <span className="block transition-transform duration-500" style={{ transform: isDark ? 'rotate(180deg)' : 'rotate(0deg)' }}>
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </span>
      </button>
    </nav>
  );
}
