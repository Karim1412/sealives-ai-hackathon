/**
 * gestureClassifier.js
 * ─────────────────────────────────────────────────────────────────────────
 * Classifies MediaPipe hand landmarks into one of three gestures:
 *   'one'   – Only the index finger is extended
 *   'two'   – Index + middle fingers extended (peace sign)
 *   'open'  – All four fingers extended (open hand)
 *
 * MediaPipe Hands provides 21 landmarks per hand.
 * Landmark reference:
 *   TIP indices  : 4=thumb, 8=index, 12=middle, 16=ring, 20=pinky
 *   PIP indices  : 6=index, 10=middle, 14=ring, 18=pinky
 *   MCP indices  : 5=index, 9=middle, 13=ring, 17=pinky
 *
 * A finger is considered "up/extended" when its TIP y-coordinate is
 * smaller (higher in screen space) than its PIP y-coordinate.
 * ─────────────────────────────────────────────────────────────────────────
 */

// Tip landmark indices for each finger (index, middle, ring, pinky)
const TIP_INDICES = [8, 12, 16, 20];

// PIP (Proximal Inter-Phalangeal) joint indices – one joint below the tip
const PIP_INDICES = [6, 10, 14, 18];

/**
 * Returns true if the given finger's tip is above its PIP joint
 * (i.e., the finger is extended/raised).
 *
 * @param {Array} landmarks  - 21-element array of {x, y, z} objects
 * @param {number} tipIdx    - Landmark index for finger tip
 * @param {number} pipIdx    - Landmark index for finger PIP
 * @returns {boolean}
 */
function isFingerExtended(landmarks, tipIdx, pipIdx) {
  // In normalised image coords, y=0 is top. A raised finger tip
  // has a SMALLER y value than the PIP joint.
  return landmarks[tipIdx].y < landmarks[pipIdx].y;
}

/**
 * Classifies hand gesture from MediaPipe landmarks.
 *
 * @param {Array|null} landmarks - 21-element MediaPipe landmark array or null
 * @returns {'one'|'two'|'open'|null}
 */
export function classifyGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return null;

  // Check each of the four fingers (index, middle, ring, pinky)
  const fingersUp = TIP_INDICES.map((tip, i) =>
    isFingerExtended(landmarks, tip, PIP_INDICES[i])
  );
  // fingersUp = [indexUp, middleUp, ringUp, pinkyUp]

  const [indexUp, middleUp, ringUp, pinkyUp] = fingersUp;
  const extendedCount = fingersUp.filter(Boolean).length;

  // ── Gesture 1: ONE finger – only index finger raised ─────────────────
  if (extendedCount === 1 && indexUp) {
    return 'one';
  }

  // ── Gesture 2: TWO fingers – index + middle raised (peace / victory) ──
  if (extendedCount === 2 && indexUp && middleUp) {
    return 'two';
  }

  // ── Gesture 3: OPEN HAND – all four fingers raised ────────────────────
  if (extendedCount === 4 && indexUp && middleUp && ringUp && pinkyUp) {
    return 'open';
  }

  // No recognised gesture
  return null;
}
