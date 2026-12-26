import { Link } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const EXPERIENCES = [
  { to: '/chingsphere', label: 'I Ching Sphere', short: 'I Ching' },
  { to: '/torus', label: 'Torus', short: 'Torus' },
  { to: '/flyingsaucer', label: 'Flying Saucer', short: 'Saucer' },
];

export default function Nav({ onHomeClick, onPreview }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <nav className="px-4 sm:px-10 pt-4 sm:pt-6 pb-4 flex flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-2 text-sm">
      <button onClick={onHomeClick} className="font-semibold link-underline mr-auto flex items-center gap-2 cursor-pointer">
        <img src={isDark ? '/images/octopus_white.png' : '/images/octopus_bw.png'} alt="" className="w-5 h-5 opacity-70" />
        Jack Musajo
      </button>
      <div className="flex items-center gap-x-3 sm:gap-x-5">
        {EXPERIENCES.map(({ to, label, short }) => (
          <Link
            key={to}
            to={to}
            className="link-underline"
            title={label}
            onMouseEnter={() => onPreview?.(to)}
            onMouseLeave={() => onPreview?.(null)}
            onFocus={() => onPreview?.(to)}
            onBlur={() => onPreview?.(null)}
            onClick={() => onPreview?.(null)}
          >
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </Link>
        ))}
      </div>
      <button
        onClick={toggleTheme}
        onMouseEnter={() => onPreview?.('theme')}
        onMouseLeave={() => onPreview?.(null)}
        onFocus={() => onPreview?.('theme')}
        onBlur={() => onPreview?.(null)}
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
