/**
 * GestureGuide.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Renders the central gesture instruction card, showing:
 *   – Which gesture the user should perform
 *   – Real-time feedback on what gesture is currently detected
 *   – An animated circular progress ring during hold
 *   – Motivational text when a step is confirmed
 *
 * Props:
 *   step           {number}  0 | 1 | 2  – Current step index
 *   feedbackState  {string}  'idle' | 'holding' | 'correct' | 'wrong'
 *   currentGesture {string|null}  Detected gesture string
 *   holdProgress   {number}  0–1 hold progress
 * ─────────────────────────────────────────────────────────────────────────
 */
import React from 'react';

// Step definitions
const GESTURES = [
  {
    name: 'One Finger',
    icon: '☝️',
    instruction: 'Raise your INDEX finger',
    key: 'one',
    motivational: 'First gateway unlocked!',
  },
  {
    name: 'Two Fingers',
    icon: '✌️',
    instruction: 'Raise INDEX + MIDDLE fingers',
    key: 'two',
    motivational: 'Second gateway unlocked!',
  },
  {
    name: 'Open Hand',
    icon: '🖐️',
    instruction: 'Open your hand wide – all fingers up',
    key: 'open',
    motivational: 'All gateways cleared! Launching…',
  },
];

const FEEDBACK_MESSAGES = {
  idle: 'Hold gesture steady for 1 second',
  holding: 'Keep holding…',
  correct: null, // populated from motivational
  wrong: 'Wrong gesture — try again',
};

// SVG circle constants for the hold progress ring
const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function GestureGuide({ step, feedbackState, currentGesture, holdProgress }) {
  const gesture = GESTURES[Math.min(step, GESTURES.length - 1)];
  const isHolding  = feedbackState === 'holding';
  const isCorrect  = feedbackState === 'correct';
  const isWrong    = feedbackState === 'wrong';

  // SVG stroke-dashoffset for hold ring
  const dashOffset = RING_CIRCUMFERENCE * (1 - holdProgress);

  // Detected gesture label (human-readable)
  const detectedLabel = currentGesture
    ? GESTURES.find(g => g.key === currentGesture)?.name ?? currentGesture
    : null;

  return (
    <div className={`gesture-guide ${isCorrect ? 'gesture-guide--correct' : ''} ${isWrong ? 'gesture-guide--wrong' : ''}`}>

      {/* ── Card header ─────────────────────────────────────────────── */}
      <div className="guide-header">
        <span className="guide-tag">GESTURE REQUIRED</span>
        <h2 className="guide-gesture-name">{gesture.name}</h2>
        <p className="guide-instruction">{gesture.instruction}</p>
      </div>

      {/* ── Central icon with hold ring ──────────────────────────────── */}
      <div className="guide-icon-wrapper">
        {/* Hold progress ring */}
        <svg
          className="hold-ring"
          viewBox="0 0 140 140"
          aria-hidden="true"
        >
          {/* Background track */}
          <circle
            cx="70" cy="70" r={RING_RADIUS}
            fill="none"
            stroke="rgba(0,229,255,0.12)"
            strokeWidth="4"
          />
          {/* Foreground progress arc */}
          <circle
            cx="70" cy="70" r={RING_RADIUS}
            fill="none"
            stroke={isWrong ? '#ff1744' : '#00e5ff'}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={isHolding ? dashOffset : RING_CIRCUMFERENCE}
            transform="rotate(-90 70 70)"
            style={{ transition: 'stroke-dashoffset 0.05s linear, stroke 0.3s ease' }}
          />
        </svg>

        {/* Emoji icon */}
        <div className={`guide-icon ${isHolding ? 'guide-icon--holding' : ''} ${isCorrect ? 'guide-icon--correct' : ''}`}>
          {isCorrect ? '✅' : gesture.icon}
        </div>
      </div>

      {/* ── Feedback status line ─────────────────────────────────────── */}
      <div className={`guide-feedback ${feedbackState ? `guide-feedback--${feedbackState}` : ''}`}>
        {isCorrect ? (
          <span className="guide-feedback-text guide-feedback-text--success">
            ✦ {gesture.motivational}
          </span>
        ) : isWrong ? (
          <span className="guide-feedback-text guide-feedback-text--error">
            ✕ {FEEDBACK_MESSAGES.wrong}
          </span>
        ) : (
          <span className="guide-feedback-text">
            {isHolding ? FEEDBACK_MESSAGES.holding : FEEDBACK_MESSAGES.idle}
          </span>
        )}
      </div>

      {/* ── Live detected gesture chip ───────────────────────────────── */}
      <div className="guide-detected">
        <span className="detected-label">DETECTED:</span>
        <span className={`detected-value ${detectedLabel ? 'detected-value--active' : ''}`}>
          {detectedLabel || '— none —'}
        </span>
      </div>

      {/* ── Hold progress bar (linear, secondary) ────────────────────── */}
      {isHolding && (
        <div className="hold-bar-track" aria-hidden="true">
          <div
            className="hold-bar-fill"
            style={{ width: `${holdProgress * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
