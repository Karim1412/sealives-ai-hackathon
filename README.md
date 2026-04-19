# 🌊 SeaLives AI Hackathon — Gesture Unlock Experience
### by **IEEE EPI SB**

An interactive, AI-powered web campaign page that requires users to perform **three consecutive hand gestures** to unlock registration access for the **SeaLives AI Hackathon**.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Real-time hand tracking** | MediaPipe Hands (JS) via CDN |
| **3-gesture sequence** | ☝️ One Finger → ✌️ Two Fingers → 🖐️ Open Hand |
| **Hold-to-confirm** | Each gesture must be held steady for **1 second** |
| **Stabilisation** | Rolling 10-frame majority-vote buffer prevents jitter |
| **Animated UI** | Glassmorphism, neon glow, particle ocean, glitch effects |
| **Sound feedback** | Web Audio API procedural tones (no audio files needed) |
| **Form redirect** | `window.open()` + fallback button |
| **Responsive** | Works on desktop and mobile |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** ≥ 16
- **npm** ≥ 7
- A modern browser with webcam support (Chrome/Edge recommended)

### Install & Run

```bash
# 1 — Unzip and enter the project
unzip sealives-ai-hackathon.zip
cd sealives-ai-hackathon

# 2 — Install dependencies
npm install

# 3 — Start development server
npm start
```

The app opens at **http://localhost:3000**.

> **Important:** The app requires HTTPS or localhost for webcam access.  
> For production deployment, host behind HTTPS.

### Production Build

```bash
npm run build
# Serve the `build/` folder with any static host
```

---

## 🎮 How to Use

1. **Open the site** — allow camera access when prompted.
2. Wait for **"LIVE · AI SCAN"** to appear on the camera panel (model loading takes ~5 s on first visit).
3. **Perform the gestures in order:**

   | Step | Gesture | How to do it |
   |------|---------|--------------|
   | 1️⃣ | ☝️ **One Finger** | Raise only your **index finger** |
   | 2️⃣ | ✌️ **Two Fingers** | Raise **index + middle** fingers (peace sign) |
   | 3️⃣ | 🖐️ **Open Hand** | Extend **all four fingers** (thumb not checked) |

4. **Hold each gesture for 1 second** — watch the ring fill up.
5. On success, a **cinematic unlock animation** plays and the **registration form opens in a new tab**.
6. If the popup is blocked, click **"Click here if the form did not open"**.

---

## 🧠 Gesture Detection — Technical Explanation

### MediaPipe Hands

The app uses the [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) model loaded from CDN (`@mediapipe/hands`). It detects 21 3D landmarks per hand in real time at the camera's native framerate.

```
Landmark map (relevant):
  4  = Thumb tip          8  = Index tip       6  = Index PIP
 12  = Middle tip        10  = Middle PIP
 16  = Ring tip          14  = Ring PIP
 20  = Pinky tip         18  = Pinky PIP
```

### Finger-up Detection (`gestureClassifier.js`)

A finger is considered **extended** when its **TIP landmark** has a **lower y-coordinate** than its **PIP landmark** (i.e., the tip is higher on screen in normalised image coordinates where y=0 is the top).

```js
function isFingerExtended(landmarks, tipIdx, pipIdx) {
  return landmarks[tipIdx].y < landmarks[pipIdx].y;
}
```

### Gesture Rules

| Gesture | Condition |
|---------|-----------|
| `'one'` | Only index finger extended |
| `'two'` | Index + middle extended only |
| `'open'`| All 4 fingers (index/middle/ring/pinky) extended |

### Stabilisation Buffer

Raw MediaPipe output can jitter between frames. A **rolling 10-frame buffer** is maintained and a **majority-vote** determines the stable gesture:

```
stable gesture = gesture appearing in ≥ 60% of the last 10 frames
```

This eliminates single-frame false positives entirely.

### Hold-to-Confirm Logic

Once a stable gesture is established, a **1000 ms countdown** starts. The circular progress ring reflects `elapsed / 1000`. If the gesture changes before the timer completes, the timer resets. This prevents accidental activation.

---

## 🚀 Google Form Redirect

```js
// Fires 500 ms after the success animation begins
window.open(FORM_URL, '_blank', 'noopener,noreferrer');
```

### Why popup blocking may occur

Browsers allow `window.open()` without blocking **only** when called synchronously inside a user interaction handler (click, keypress, etc.). Since the gesture confirmation fires from the MediaPipe inference loop (not a user click), some browsers may block the popup.

**Mitigations implemented:**
1. The `window.open` call is made immediately when the success state triggers.
2. A prominent **"Click here if the form did not open"** fallback button is displayed.
3. The `noopener,noreferrer` flags are set for security.

---

## 📁 Project Structure

```
sealives-ai-hackathon/
├── public/
│   └── index.html              ← CDN scripts for MediaPipe + Google Fonts
│
├── src/
│   ├── utils/
│   │   ├── gestureClassifier.js  ← Pure function: landmarks → gesture string
│   │   └── soundEngine.js        ← Web Audio API procedural tones
│   │
│   ├── components/
│   │   ├── ParticleBackground.jsx ← Canvas bioluminescent particle system
│   │   ├── GestureCamera.jsx     ← MediaPipe init, canvas drawing, hold logic
│   │   ├── ProgressTracker.jsx   ← 3-step animated progress indicator
│   │   ├── GestureGuide.jsx      ← Instruction card + hold ring + feedback
│   │   └── SuccessScreen.jsx     ← Cinematic unlock animation + form redirect
│   │
│   ├── App.jsx                   ← Root state machine
│   ├── App.css                   ← All styles (CSS variables, animations)
│   └── index.js                  ← React DOM entry point
│
├── package.json
└── README.md
```

---

## 🎨 Design Decisions

- **Font:** `Orbitron` (futuristic display) + `Rajdhani` (body) + `Share Tech Mono` (data labels)
- **Palette:** Deep ocean navy `#020c1b` · Bioluminescent cyan `#00e5ff` · Teal `#00bfa5`
- **Effects:** Glassmorphism panels · Neon glow shadows · CSS glitch text animation
- **Background:** Canvas-drawn bioluminescent particles + IEEE EPI SB watermark grid

---

## 🛠 Troubleshooting

| Problem | Solution |
|---------|----------|
| Camera not starting | Check browser permissions; use Chrome/Edge |
| "Failed to load MediaPipe" | Check internet connection (CDN required) |
| Gestures not detected | Ensure good lighting; keep hand 30–60 cm from camera |
| Form popup blocked | Click the fallback button shown on screen |
| Slow detection on first load | The WASM model caches after first download |

---

## 📄 License

Built for **IEEE EPI SB – SeaLives AI Hackathon** campaign.  
MediaPipe is © Google LLC, Apache 2.0 Licensed.
