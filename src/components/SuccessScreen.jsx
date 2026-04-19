/**
 * SuccessScreen.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Cinematic full-screen success overlay shown after all 3 gestures pass.
 *
 * Timeline:
 *   0 ms   – Component mounts; "ACCESS GRANTED" glitch animation plays
 *   500 ms – window.open() fires to open the Google Form in a new tab
 *   800 ms – "Opening registration…" text fades in
 *   1.5 s  – Fallback button appears
 *
 * Props:
 *   onReset  {Function}  Callback to restart the experience
 * ─────────────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useState } from 'react';

const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSeIaDDnXwyk732wz-_NzP_hUEzDLv_jXrCsjE21oepJlD6X4A/viewform?usp=header';

export default function SuccessScreen({ onReset }) {
  const [phase, setPhase] = useState('burst');    // 'burst' | 'text' | 'cta'
  const [formOpened, setFormOpened] = useState(false);

  useEffect(() => {
    // Open Google Form after a brief cinematic pause
    const openTimer = setTimeout(() => {
      window.open(FORM_URL, '_blank', 'noopener,noreferrer');
      setFormOpened(true);
    }, 500);

    // Transition to text phase
    const textTimer = setTimeout(() => setPhase('text'), 800);

    // Show CTA buttons
    const ctaTimer = setTimeout(() => setPhase('cta'), 1600);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(textTimer);
      clearTimeout(ctaTimer);
    };
  }, []);

  const handleFallbackClick = () => {
    window.open(FORM_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="success-screen" role="status" aria-live="polite">

      {/* ── Radial burst backdrop ────────────────────────────────── */}
      <div className="success-burst" aria-hidden="true" />
      <div className="success-rays" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="success-ray" style={{ '--ray-index': i }} />
        ))}
      </div>

      {/* ── Floating particles ───────────────────────────────────── */}
      <div className="success-particles" aria-hidden="true">
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            className="success-particle"
            style={{
              '--p-x': `${Math.random() * 100}%`,
              '--p-delay': `${Math.random() * 1.2}s`,
              '--p-dur': `${1.5 + Math.random() * 1.5}s`,
              '--p-size': `${4 + Math.random() * 8}px`,
            }}
          />
        ))}
      </div>

      {/* ── Main content ─────────────────────────────────────────── */}
      <div className="success-content">

        {/* Big icon */}
        <div className="success-icon" aria-hidden="true">
          <span className="success-icon-inner">🚀</span>
          <div className="success-icon-ring" />
        </div>

        {/* "ACCESS GRANTED" glitch headline */}
        <div className="success-headline" data-text="ACCESS GRANTED" aria-label="Access Granted">
          <span aria-hidden="true">ACCESS GRANTED</span>
        </div>

        {/* Sub-headline */}
        <p className="success-sub">
          You've unlocked registration for
          <br />
          <strong>SeaLives AI Hackathon</strong>
        </p>

        {/* IEEE EPI SB badge */}
        <div className="success-badge" aria-hidden="true">
          <span className="badge-dot" />
          <span>IEEE EPI SB</span>
          <span className="badge-dot" />
        </div>

        {/* Status text + CTA */}
        {phase !== 'burst' && (
          <div className="success-cta-area">
            <p className="success-opening-text">
              {formOpened
                ? '✅ Registration form opened in a new tab'
                : '⏳ Opening registration form…'}
            </p>

            {phase === 'cta' && (
              <>
                <button
                  className="btn-fallback"
                  onClick={handleFallbackClick}
                  type="button"
                >
                  👉 Click here if the form did not open
                </button>

                <button
                  className="btn-reset"
                  onClick={onReset}
                  type="button"
                >
                  ↩ Restart experience
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom IEEE branding strip */}
      <div className="success-footer" aria-hidden="true">
        <span>IEEE EPI SB</span>
        <span className="footer-sep">✦</span>
        <span>SeaLives AI Hackathon</span>
        <span className="footer-sep">✦</span>
        <span>Gesture Access System</span>
      </div>
    </div>
  );
}
