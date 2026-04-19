/**
 * App.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Root component and state machine for the SeaLives AI Hackathon
 * gesture-unlock experience.
 *
 * State machine:
 *   phase: 'detecting' → 'success'
 *
 * Gesture sequence: 'one' → 'two' → 'open'
 *
 * On each confirmed gesture:
 *   ✓ Correct  → animate step complete, advance to next
 *   ✗ Wrong    → flash error, do not advance
 *   ✓ All 3 done → transition to 'success' phase
 * ─────────────────────────────────────────────────────────────────────────
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import ParticleBackground   from './components/ParticleBackground';
import GestureCamera        from './components/GestureCamera';
import ProgressTracker      from './components/ProgressTracker';
import GestureGuide         from './components/GestureGuide';
import SuccessScreen        from './components/SuccessScreen';
import { playStepSuccess, playStepError, playFinalSuccess } from './utils/soundEngine';

// ── Gesture sequence ──────────────────────────────────────────────────────
const GESTURE_SEQUENCE = ['one', 'two', 'open'];

// ── Feedback auto-clear delay ─────────────────────────────────────────────
const CORRECT_FLASH_MS = 1200;
const ERROR_FLASH_MS   = 900;

// ── App ───────────────────────────────────────────────────────────────────
export default function App() {
  // Main phase
  const [phase, setPhase] = useState('detecting'); // 'detecting' | 'success'

  // Gesture progress
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(0);

  // Real-time detection state (for UI)
  const [currentGesture, setCurrentGesture] = useState(null);
  const [holdProgress, setHoldProgress]     = useState(0);
  const [feedbackState, setFeedbackState]   = useState('idle');
  // 'idle' | 'holding' | 'correct' | 'wrong'

  // Prevent rapid re-triggering during feedback flash
  const feedbackLockRef = useRef(false);
  const feedbackTimerRef = useRef(null);

  // ── Real-time gesture change handler ─────────────────────────────────
  const handleGestureChange = useCallback((gesture, progress) => {
    if (feedbackLockRef.current) return;

    setCurrentGesture(gesture);
    setHoldProgress(progress);

    if (gesture && progress > 0) {
      setFeedbackState('holding');
    } else {
      setFeedbackState('idle');
    }
  }, []);

  // ── Gesture confirmed (held for 1 s) handler ──────────────────────────
  const handleGestureConfirmed = useCallback((gesture) => {
    if (feedbackLockRef.current) return;

    const expected = GESTURE_SEQUENCE[currentStep];

    if (gesture === expected) {
      // ── Correct gesture ────────────────────────────────────────────
      feedbackLockRef.current = true;
      setFeedbackState('correct');

      const newCompleted = currentStep + 1;

      if (newCompleted === GESTURE_SEQUENCE.length) {
        // All 3 done – play final fanfare, then transition
        playFinalSuccess();
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = setTimeout(() => {
          setPhase('success');
          feedbackLockRef.current = false;
        }, CORRECT_FLASH_MS);
      } else {
        // Advance to next step
        playStepSuccess();
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = setTimeout(() => {
          setCompletedSteps(newCompleted);
          setCurrentStep(newCompleted);
          setFeedbackState('idle');
          setCurrentGesture(null);
          setHoldProgress(0);
          feedbackLockRef.current = false;
        }, CORRECT_FLASH_MS);
      }
    } else {
      // ── Wrong gesture ──────────────────────────────────────────────
      feedbackLockRef.current = true;
      setFeedbackState('wrong');
      playStepError();

      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        setFeedbackState('idle');
        setCurrentGesture(null);
        setHoldProgress(0);
        feedbackLockRef.current = false;
      }, ERROR_FLASH_MS);
    }
  }, [currentStep]);

  // ── Reset experience ──────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    clearTimeout(feedbackTimerRef.current);
    feedbackLockRef.current = false;
    setPhase('detecting');
    setCurrentStep(0);
    setCompletedSteps(0);
    setCurrentGesture(null);
    setHoldProgress(0);
    setFeedbackState('idle');
  }, []);

  // Cleanup on unmount
  useEffect(() => () => clearTimeout(feedbackTimerRef.current), []);

  // ── Camera is only processing gestures while in detecting phase ────────
  const cameraEnabled = phase === 'detecting' && feedbackState !== 'correct';

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="app-root">
      {/* ── Animated particle / watermark background ─────────────── */}
      <ParticleBackground />

      {/* ── Main UI layer ─────────────────────────────────────────── */}
      <div className="app-layout">

        {/* ── Header ──────────────────────────────────────────────── */}
        <header className="app-header">
          <div className="header-badge">
            <span className="header-badge-ring" aria-hidden="true" />
            <span className="header-org">IEEE EPI SB</span>
          </div>
          <div className="header-divider" aria-hidden="true" />
          <div className="header-event">
            <span className="header-presents">presents</span>
            <h1 className="header-title">
              <span className="title-sea">Sea</span>
              <span className="title-lives">Lives</span>
              <span className="title-ai"> AI</span>
              <span className="title-hackathon"> Hackathon</span>
            </h1>
            <p className="header-subtitle">
              GESTURE ACCESS CONTROL SYSTEM · POWERED BY AI
            </p>
          </div>
        </header>

        {/* ── Main content ────────────────────────────────────────── */}
        <main className="app-main">
          {phase === 'detecting' ? (
            <>
              {/* Progress tracker */}
              <ProgressTracker
                currentStep={currentStep}
                completedSteps={completedSteps}
              />

              {/* Instruction card */}
              <GestureGuide
                step={currentStep}
                feedbackState={feedbackState}
                currentGesture={currentGesture}
                holdProgress={holdProgress}
              />

              {/* Help text */}
              <p className="help-text">
                Show your hand clearly to the camera · Hold each gesture for <strong>1&nbsp;second</strong>
              </p>

              {/* Reset link */}
              {completedSteps > 0 && (
                <button className="btn-soft-reset" onClick={handleReset} type="button">
                  ↩ Reset progress
                </button>
              )}
            </>
          ) : (
            /* Success overlay takes over the content area */
            <SuccessScreen onReset={handleReset} />
          )}
        </main>

        {/* ── Floating camera panel (always visible during detecting) ── */}
        {phase === 'detecting' && (
          <div className="camera-panel">
            <div className="camera-panel-header" aria-hidden="true">
              <span className="cam-dot" />
              <span>LIVE FEED</span>
              <span className="cam-status">TRACKING</span>
            </div>
            <GestureCamera
              enabled={cameraEnabled}
              onGestureConfirmed={handleGestureConfirmed}
              onGestureChange={handleGestureChange}
            />
          </div>
        )}

      </div>
    </div>
  );
}
