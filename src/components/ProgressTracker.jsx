/**
 * ProgressTracker.jsx
 * ─────────────────────────────────────────────────────────────────────────
 * Displays a horizontal 3-step progress bar with animated nodes.
 * Each node shows one of three states:
 *   'pending'  – Dim, waiting
 *   'active'   – Glowing, pulsing, current step
 *   'complete' – Green checkmark, glowing success
 *
 * Props:
 *   currentStep   {number}   0 | 1 | 2   (which step is active)
 *   completedSteps {number}  How many steps have been completed (0–3)
 * ─────────────────────────────────────────────────────────────────────────
 */
import React from 'react';

const STEPS = [
  { label: '01', gesture: 'One Finger', icon: '☝️' },
  { label: '02', gesture: 'Two Fingers', icon: '✌️' },
  { label: '03', gesture: 'Open Hand',   icon: '🖐️' },
];

export default function ProgressTracker({ currentStep, completedSteps }) {
  const getNodeState = (index) => {
    if (index < completedSteps) return 'complete';
    if (index === currentStep)  return 'active';
    return 'pending';
  };

  return (
    <div className="progress-tracker" role="progressbar" aria-label="Gesture unlock progress">
      {STEPS.map((step, i) => {
        const state = getNodeState(i);
        return (
          <React.Fragment key={i}>
            {/* Step node */}
            <div className={`progress-node progress-node--${state}`}>
              {/* Outer pulse ring (active state only) */}
              {state === 'active' && (
                <div className="node-pulse-ring" aria-hidden="true" />
              )}

              {/* Node circle */}
              <div className="node-circle" aria-hidden="true">
                {state === 'complete' ? (
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <span className="node-emoji" aria-hidden="true">{step.icon}</span>
                )}
              </div>

              {/* Label beneath node */}
              <div className="node-label">
                <span className="node-step-num">{step.label}</span>
                <span className="node-gesture-name">{step.gesture}</span>
              </div>
            </div>

            {/* Connector line between nodes */}
            {i < STEPS.length - 1 && (
              <div
                className={`progress-connector ${i < completedSteps ? 'progress-connector--active' : ''}`}
                aria-hidden="true"
              >
                <div className="connector-fill" />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
