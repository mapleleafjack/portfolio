import { useEffect, useState, useLayoutEffect } from 'react';
import { ROTATING_PHRASES } from '../data';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';

/* ── Rotating phrase (typewriter) ─────────────────────── */

const TYPE_SPEED = 50;   // ms per character typing
const DELETE_SPEED = 28; // ms per character deleting
const PAUSE_AFTER = 1800; // ms pause when phrase fully typed

function RotatingPhrase() {
  const [text, setText] = useState('');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const current = ROTATING_PHRASES[phraseIdx];

    if (!deleting && text === current) {
      // Fully typed — pause then delete
      const t = setTimeout(() => setDeleting(true), PAUSE_AFTER);
      return () => clearTimeout(t);
    }

    if (deleting && text === '') {
      // Fully deleted — next phrase
      setDeleting(false);
      setPhraseIdx(i => (i + 1) % ROTATING_PHRASES.length);
      return;
    }

    const speed = deleting ? DELETE_SPEED : TYPE_SPEED;
    const t = setTimeout(() => {
      setText(deleting
        ? current.slice(0, text.length - 1)
        : current.slice(0, text.length + 1)
      );
    }, speed);

    return () => clearTimeout(t);
  }, [text, deleting, phraseIdx, prefersReducedMotion]);

  return (
    <span className="typewriter-text" style={{ color: 'var(--text-subtle)' }}>
      {prefersReducedMotion ? ROTATING_PHRASES[0] : text}
    </span>
  );
}

/* ── Home ─────────────────────────────────────────────── */

// The hint is shown once and fades out on the first interaction (or after a
// few seconds) — it explains the scene, it isn't part of it.
const HINT_TIMEOUT_MS = 9000;

function InteractionHint() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => setVisible(false);
    window.addEventListener('pointerdown', dismiss);
    window.addEventListener('wheel', dismiss, { passive: true });
    window.addEventListener('keydown', dismiss);
    const timer = setTimeout(dismiss, HINT_TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('wheel', dismiss);
      window.removeEventListener('keydown', dismiss);
    };
  }, [visible]);

  return (
    <p className="interaction-hint text-[11px] mt-6" style={{ opacity: visible ? 1 : 0 }}>
      <span className="hint-desktop">Drag to rotate · Scroll to zoom · Click an object to explore</span>
      <span className="hint-touch">Drag to rotate · Pinch to zoom · Tap an object to explore</span>
    </p>
  );
}

export default function Home() {
  const [navH, setNavH] = useState(0);

  useLayoutEffect(() => {
    const nav = document.querySelector('nav');
    if (nav) setNavH(nav.getBoundingClientRect().height);
  }, []);

  return (
    <div
      className="flex flex-col justify-center"
      style={{
        height: navH ? `calc(100dvh - ${navH}px)` : '100dvh',
        touchAction: 'none',
      }}
    >
      {/* Hero */}
      <div className="flex flex-col items-center text-center px-6">
        {/* Logo rendered as 3D billboard sprite in ThreeBackground */}
        <div className="h-52 sm:h-80 mb-4" />

        <p className="text-base sm:text-lg leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Software engineer
          <span className="mx-2" style={{ color: 'var(--border-strong)' }}>·</span>
          <RotatingPhrase />
        </p>
        <div className="flex gap-4 text-sm mt-2" style={{ color: 'var(--text-subtle)' }}>
          <a href="mailto:jack.musajo@gmail.com" className="link-underline">Email</a>
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          <a href="https://github.com/mapleleafjack" target="_blank" rel="noopener noreferrer" className="link-underline">GitHub</a>
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          <a href="https://www.linkedin.com/in/chakri-musajo-somma" target="_blank" rel="noopener noreferrer" className="link-underline">LinkedIn</a>
        </div>
        <InteractionHint />
      </div>
    </div>
  );
}
