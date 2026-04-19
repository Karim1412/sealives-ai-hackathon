/**
 * ParticleBackground.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Full-screen canvas animation that simulates bioluminescent deep-ocean
 * particles, drifting slowly upward like plankton in the dark water.
 *
 * Also renders the IEEE EPI SB watermark text in the background.
 * ─────────────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useRef } from 'react';

// ── Particle configuration ──────────────────────────────────────────────
const PARTICLE_COUNT = 120;
const COLORS = [
  'rgba(0, 229, 255, ',   // bright cyan
  'rgba(0, 191, 165, ',   // teal
  'rgba(33, 150, 243, ',  // blue
  'rgba(100, 200, 255, ', // sky blue
  'rgba(0, 255, 200, ',   // sea-green
];

function randomBetween(a, b) {
  return a + Math.random() * (b - a);
}

/**
 * Creates a single particle with random properties.
 * @param {number} W - Canvas width
 * @param {number} H - Canvas height
 * @param {boolean} initialise - If true, spawn anywhere; otherwise spawn at bottom
 */
function createParticle(W, H, initialise = false) {
  return {
    x: randomBetween(0, W),
    y: initialise ? randomBetween(0, H) : H + randomBetween(10, 60),
    radius: randomBetween(0.8, 3.5),
    speed: randomBetween(0.15, 0.65),
    drift: randomBetween(-0.12, 0.12), // horizontal drift
    opacity: randomBetween(0.15, 0.85),
    opacitySpeed: randomBetween(0.003, 0.010),
    opacityDir: Math.random() > 0.5 ? 1 : -1,
    colorIdx: Math.floor(Math.random() * COLORS.length),
    pulseOffset: randomBetween(0, Math.PI * 2),
    pulseSpeed: randomBetween(0.01, 0.04),
  };
}

export default function ParticleBackground() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const particlesRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // ── Resize handler ──────────────────────────────────────────────────
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      // Re-initialise particles on resize
      particlesRef.current = Array.from({ length: PARTICLE_COUNT }, () =>
        createParticle(canvas.width, canvas.height, true)
      );
    };

    resize();
    window.addEventListener('resize', resize);

    // ── Animation loop ──────────────────────────────────────────────────
    let frame = 0;

    const animate = () => {
      const W = canvas.width;
      const H = canvas.height;

      // Dark radial background gradient (deep ocean atmosphere)
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, W * 0.8);
      bgGrad.addColorStop(0, '#071828');
      bgGrad.addColorStop(0.5, '#030f1e');
      bgGrad.addColorStop(1, '#010810');

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // ── IEEE EPI SB watermark grid ─────────────────────────────────
      ctx.save();
      ctx.font = 'bold 13px "Orbitron", monospace';
      ctx.fillStyle = 'rgba(0, 150, 200, 0.055)';
      ctx.letterSpacing = '2px';
      const text = 'IEEE EPI SB';
      const colGap = 240;
      const rowGap = 70;
      for (let wy = -rowGap; wy < H + rowGap; wy += rowGap) {
        for (let wx = -colGap; wx < W + colGap; wx += colGap) {
          ctx.save();
          ctx.translate(wx + (Math.floor(wy / rowGap) % 2) * (colGap / 2), wy);
          ctx.rotate(-0.25); // slight diagonal tilt
          ctx.fillText(text, 0, 0);
          ctx.restore();
        }
      }
      ctx.restore();

      // ── Scanning horizontal glow line ─────────────────────────────
      const scanY = ((frame * 0.4) % (H + 100)) - 50;
      const scanGrad = ctx.createLinearGradient(0, scanY - 2, 0, scanY + 2);
      scanGrad.addColorStop(0, 'rgba(0,229,255,0)');
      scanGrad.addColorStop(0.5, 'rgba(0,229,255,0.06)');
      scanGrad.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 2, W, 4);

      // ── Draw + update particles ───────────────────────────────────
      particlesRef.current.forEach((p, i) => {
        // Pulse opacity
        p.opacity += p.opacitySpeed * p.opacityDir;
        if (p.opacity >= 0.85 || p.opacity <= 0.08) {
          p.opacityDir *= -1;
        }

        // Pulse size
        const pulse = Math.sin(frame * p.pulseSpeed + p.pulseOffset);
        const r = p.radius * (0.85 + pulse * 0.20);

        // Draw glow halo
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.5);
        glow.addColorStop(0, COLORS[p.colorIdx] + p.opacity + ')');
        glow.addColorStop(0.4, COLORS[p.colorIdx] + (p.opacity * 0.3) + ')');
        glow.addColorStop(1, COLORS[p.colorIdx] + '0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Draw core dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = COLORS[p.colorIdx] + Math.min(p.opacity + 0.2, 1) + ')';
        ctx.fill();

        // Move upward + drift
        p.y -= p.speed;
        p.x += p.drift;

        // Respawn when above canvas
        if (p.y < -10) {
          particlesRef.current[i] = createParticle(W, H, false);
        }
      });

      frame++;
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
      aria-hidden="true"
    />
  );
}
