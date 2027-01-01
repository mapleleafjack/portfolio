import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, Torus as TorusIcon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

function ChingSphereIcon({ size = 18, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="9.25" />
      <path d="M8 9h8" />
      <path d="M8 12h3M13 12h3" />
      <path d="M8 15h8" />
    </svg>
  );
}

function FlyingSaucerIcon({ size = 18, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M8 10a4 4 0 0 1 8 0" />
      <ellipse cx="12" cy="13" rx="9.5" ry="3.25" />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01" />
    </svg>
  );
}

function RealityPixelIcon({ size = 18, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 2.8l8.4 4.85v9.7L12 21.2l-8.4-3.85v-9.7z" />
      <path d="M12 2.8v9.3m0 0v9.1m0-9.1L3.6 7.65M12 12.1l8.4-4.45" />
      <path d="M3.6 17.35L12 12.1l8.4 5.25" />
    </svg>
  );
}

const TOP_LINKS = [
  { to: '/work', label: 'Work', short: 'Work' },
  { to: '/achievements', label: 'Achievements', short: 'Achievements', needsWebGL: true },
];

const CORNER_LINKS = [
  { to: '/chingsphere', label: 'I Ching Sphere', Icon: ChingSphereIcon },
  { to: '/torus', label: 'Torus', Icon: TorusIcon },
  { to: '/flyingsaucer', label: 'Flying Saucer', Icon: FlyingSaucerIcon },
  { to: '/realitypixel', label: 'Reality Pixel', Icon: RealityPixelIcon },
];

// The galaxy routes all render Home, whose wordmark is the brand.
const GALAXY_ROUTES = new Set(['/', '/chingsphere', '/torus', '/flyingsaucer', '/achievements', '/realitypixel']);

// Touch taps pause briefly so the scene can rotate the target into view first.
const TAP_PREVIEW_MS = 550;

export default function Nav({ onHomeClick, onPreview, webglAvailable = true }) {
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

  const linkHandlers = (to) => ({
    onPointerDown: handlePointerDown(to),
    onMouseEnter: () => onPreview?.(to),
    onMouseLeave: () => handlePreviewLeave(to),
    onFocus: () => onPreview?.(to),
    onBlur: () => handlePreviewLeave(to),
    onClick: (e) => {
      if (handleTouchClick(to, () => navigate(to), e)) return;
      onPreview?.(null);
    },
  });

  return (
    <>
      <nav className="px-4 sm:px-10 pt-4 sm:pt-6 pb-4 text-sm">
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-2">
          {showBrand && (
            <button onClick={onHomeClick} className="font-semibold link-underline mr-auto flex items-center gap-2 cursor-pointer">
              <img src={isDark ? '/images/octopus_white.png' : '/images/octopus_bw.png'} alt="" className="w-5 h-5 opacity-70" />
              Jack Musajo
            </button>
          )}
          <div className={`flex items-center gap-x-3 sm:gap-x-5${showBrand ? '' : ' ml-auto'}`}>
            {TOP_LINKS.filter(({ needsWebGL }) => !needsWebGL || webglAvailable).map(({ to, label, short }) => (
              <Link key={to} to={to} className="link-underline" title={label} {...linkHandlers(to)}>
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </div>
          <button
            onClick={(e) => {
              if (handleTouchClick('theme', toggleTheme, e)) return;
              toggleTheme();
            }}
            onPointerDown={handlePointerDown('theme')}
            onMouseEnter={() => onPreview?.('theme')}
            onMouseLeave={() => handlePreviewLeave('theme')}
            onFocus={() => onPreview?.('theme')}
            onBlur={() => handlePreviewLeave('theme')}
            className="p-1.5 rounded-full transition-all duration-300 hover:bg-[var(--input-bg)]"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{ color: 'var(--text-muted)' }}
          >
            <span className="block transition-transform duration-500" style={{ transform: isDark ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </span>
          </button>
        </div>
        {webglAvailable && (
          <div role="group" aria-label="3D experiences" className="mt-3 flex justify-end">
            <div className="nav-dock">
              {CORNER_LINKS.map(({ to, label, Icon }) => {
                const active = pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    title={label}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    className={`nav-dock-link${active ? ' nav-dock-link--active' : ''}`}
                    {...linkHandlers(to)}
                  >
                    <Icon size={18} strokeWidth={1.75} />
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
