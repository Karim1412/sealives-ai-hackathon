/**
 * GestureCamera.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Core computer-vision component that:
 *   1. Accesses the user's webcam via MediaPipe's Camera utility
 *   2. Runs MediaPipe Hands inference on every frame
 *   3. Draws the mirrored video feed + hand skeleton on a visible canvas
 *   4. Stabilises gesture readings using a rolling buffer (majority vote)
 *   5. Triggers onGestureConfirmed() after a gesture is held for HOLD_MS
 *   6. Fires onGestureChange() continuously for real-time UI feedback
 *
 * Props:
 *   enabled            {boolean}  – Pause gesture processing when false
 *   onGestureConfirmed {Function} – Called with gesture string once held
 *   onGestureChange    {Function} – Called every frame with (gesture, holdProgress)
 * ─────────────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { classifyGesture } from '../utils/gestureClassifier';

// ── Constants ────────────────────────────────────────────────────────────
const HOLD_MS = 1000;          // How long a gesture must be held (ms)
const BUFFER_SIZE = 10;        // Frames in the stabilisation buffer
const MIN_CONFIDENCE = 0.60;   // Fraction of buffer required for stable gesture
const CAM_WIDTH = 640;
const CAM_HEIGHT = 480;

// ── MediaPipe poll ───────────────────────────────────────────────────────
/**
 * Waits until window.Hands and window.Camera are injected by the CDN scripts.
 */
async function waitForMediaPipe(maxAttempts = 80) {
  for (let i = 0; i < maxAttempts; i++) {
    if (window.Hands && window.Camera) return true;
    await new Promise(r => setTimeout(r, 150));
  }
  return false;
}

// ── Component ────────────────────────────────────────────────────────────
export default function GestureCamera({ enabled, onGestureConfirmed, onGestureChange }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const handsRef = useRef(null);
  const cameraRef = useRef(null);

  // Refs kept current to avoid stale closures inside the MediaPipe callback
  const enabledRef = useRef(enabled);
  const onConfirmedRef = useRef(onGestureConfirmed);
  const onChangeRef = useRef(onGestureChange);

  // Rolling stabilisation buffer
  const bufferRef = useRef([]);
  // Hold logic
  const holdStartRef = useRef(null);   // timestamp when current stable gesture started
  const stableGestureRef = useRef(null); // currently stable gesture string
  // Prevent double-firing for the same hold event
  const firedRef = useRef(false);

  const [loadState, setLoadState] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadMessage, setLoadMessage] = useState('Initialising AI engine…');

  // Keep refs current
  useEffect(() => { enabledRef.current = enabled; }, [enabled]);
  useEffect(() => { onConfirmedRef.current = onGestureConfirmed; }, [onGestureConfirmed]);
  useEffect(() => { onChangeRef.current = onGestureChange; }, [onGestureChange]);

  // ── MediaPipe results callback ─────────────────────────────────────────
  const onResults = useCallback((results) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // ── Draw mirrored video frame ──────────────────────────────────────
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(results.image, -CAM_WIDTH, 0, CAM_WIDTH, CAM_HEIGHT);
    ctx.restore();

    let rawGesture = null;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];

      // Mirror landmarks for correct left/right display
      const mirroredLandmarks = landmarks.map(lm => ({ ...lm, x: 1 - lm.x }));

      // Draw skeleton connectors
      if (window.drawConnectors && window.HAND_CONNECTIONS) {
        window.drawConnectors(ctx, mirroredLandmarks, window.HAND_CONNECTIONS, {
          color: 'rgba(0,229,255,0.6)',
          lineWidth: 2,
        });
      }

      // Draw joint dots
      if (window.drawLandmarks) {
        window.drawLandmarks(ctx, mirroredLandmarks, {
          color: 'rgba(255,255,255,0.9)',
          fillColor: 'rgba(0,200,255,0.8)',
          lineWidth: 1,
          radius: 3,
        });
      }

      // Classify using original (non-mirrored) landmarks – y-axis is what matters
      rawGesture = classifyGesture(landmarks);
    }

    // ── If disabled, skip all hold logic ──────────────────────────────
    if (!enabledRef.current) {
      if (onChangeRef.current) onChangeRef.current(null, 0);
      bufferRef.current = [];
      holdStartRef.current = null;
      stableGestureRef.current = null;
      firedRef.current = false;
      return;
    }

    // ── Rolling buffer + majority-vote stabilisation ───────────────────
    bufferRef.current.push(rawGesture);
    if (bufferRef.current.length > BUFFER_SIZE) {
      bufferRef.current.shift();
    }

    // Count occurrences of each non-null gesture in the buffer
    const counts = {};
    bufferRef.current.forEach(g => {
      if (g) counts[g] = (counts[g] || 0) + 1;
    });

    let stableGesture = null;
    let bestCount = 0;
    Object.entries(counts).forEach(([g, c]) => {
      if (c > bestCount && c >= BUFFER_SIZE * MIN_CONFIDENCE) {
        bestCount = c;
        stableGesture = g;
      }
    });

    // ── Hold logic ─────────────────────────────────────────────────────
    if (stableGesture) {
      if (stableGestureRef.current !== stableGesture) {
        // New stable gesture – reset hold timer
        stableGestureRef.current = stableGesture;
        holdStartRef.current = performance.now();
        firedRef.current = false;
      }

      const elapsed = performance.now() - (holdStartRef.current || performance.now());
      const progress = Math.min(elapsed / HOLD_MS, 1);

      // Notify parent of current gesture + progress
      if (onChangeRef.current) onChangeRef.current(stableGesture, progress);

      // Fire confirmed event once when hold is complete
      if (progress >= 1 && !firedRef.current) {
        firedRef.current = true;
        if (onConfirmedRef.current) onConfirmedRef.current(stableGesture);
        // Reset so the user can trigger the next gesture
        holdStartRef.current = null;
        stableGestureRef.current = null;
        firedRef.current = false;
        bufferRef.current = [];
      }
    } else {
      // No stable gesture – reset hold
      stableGestureRef.current = null;
      holdStartRef.current = null;
      firedRef.current = false;
      if (onChangeRef.current) onChangeRef.current(null, 0);
    }
  }, []); // No deps – uses refs only

  // ── Initialise MediaPipe on mount ─────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      setLoadMessage('Requesting camera permission…');

      // Step 1: Wait for CDN scripts to hydrate window globals
      const ready = await waitForMediaPipe();
      if (!mounted) return;

      if (!ready) {
        setLoadState('error');
        setLoadMessage('Failed to load MediaPipe. Check your network connection.');
        return;
      }

      setLoadMessage('Loading hand-tracking model…');

      try {
        // Step 2: Configure Hands model
        const hands = new window.Hands({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.70,
          minTrackingConfidence: 0.55,
        });

        hands.onResults(onResults);

        setLoadMessage('Starting camera…');

        // Step 3: Start camera feed
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && handsRef.current) {
              await handsRef.current.send({ image: videoRef.current });
            }
          },
          width: CAM_WIDTH,
          height: CAM_HEIGHT,
        });

        await camera.start();

        if (!mounted) {
          camera.stop();
          return;
        }

        handsRef.current = hands;
        cameraRef.current = camera;
        setLoadState('ready');
      } catch (err) {
        if (mounted) {
          console.error('[GestureCamera] init error:', err);
          setLoadState('error');
          setLoadMessage(err.message || 'Camera initialisation failed.');
        }
      }
    };

    init();

    return () => {
      mounted = false;
      try { cameraRef.current?.stop(); } catch (_) {}
    };
  }, [onResults]);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="camera-container">
      {/* Hidden video – MediaPipe reads from this */}
      <video
        ref={videoRef}
        style={{
          position: 'absolute',
          top: '-9999px',
          left: '-9999px',
          width: CAM_WIDTH,
          height: CAM_HEIGHT,
          visibility: 'hidden',
        }}
        playsInline
        muted
        aria-hidden="true"
      />

      {/* Visible canvas – shows mirrored feed + landmarks */}
      <canvas
        ref={canvasRef}
        width={CAM_WIDTH}
        height={CAM_HEIGHT}
        className={`camera-canvas ${loadState === 'ready' ? 'camera-canvas--ready' : ''}`}
        aria-label="Webcam feed with hand tracking"
      />

      {/* Loading / Error overlay */}
      {loadState !== 'ready' && (
        <div className="camera-overlay">
          {loadState === 'loading' ? (
            <>
              <div className="camera-spinner" aria-hidden="true" />
              <p className="camera-status-text">{loadMessage}</p>
            </>
          ) : (
            <>
              <div className="camera-error-icon" aria-hidden="true">⚠</div>
              <p className="camera-status-text camera-status-text--error">{loadMessage}</p>
            </>
          )}
        </div>
      )}

      {/* Corner HUD decorations */}
      {loadState === 'ready' && (
        <div className="camera-hud" aria-hidden="true">
          <div className="hud-corner hud-tl" />
          <div className="hud-corner hud-tr" />
          <div className="hud-corner hud-bl" />
          <div className="hud-corner hud-br" />
          <span className="hud-label">LIVE · AI SCAN</span>
        </div>
      )}
    </div>
  );
}
