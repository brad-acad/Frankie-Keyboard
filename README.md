# 🎹 Keys — Learn Piano

A fun, interactive app to help kids learn piano on their 37-key keyboard (Axus Mini or similar).

---

## Setup (Mac)

### Step 1: Install Node.js (skip if done for the guitar app)

1. Go to https://nodejs.org → click Download → run the installer

### Step 2: Run locally

```
cd ~/Downloads/keyboard-app
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Deploy Online (so it works on iPhone/iPad)

### Using Vercel (free, 2 minutes):

1. Build the app:
   ```
   npm run build
   ```
2. Go to https://vercel.com → sign up → Add New → Project
3. Drag the `dist` folder in
4. Done! You get a URL like `keyboard-app.vercel.app`

### Add to iPhone/iPad Home Screen:

1. Open the Vercel URL in **Safari** on your iPhone or iPad
2. Tap the **Share button** (the square with the arrow pointing up)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **"Add"**

It now appears as a real app on the home screen — full screen, pink theme bar, its own icon. Works offline too!

---

## What's Inside

- 🎵 **Songs** — 6 songs (Hot Cross Buns, Mary Had a Little Lamb, Twinkle Twinkle, Ode to Joy, Jingle Bells, Happy Birthday)
- 🔤 **Notes** — Tap any key to learn its name
- 🌈 **Scales** — C Major, G Major, Pentatonic, Blues
- 🎹 **Free Play** — Play anything + record & playback
- ⏱ **Beat** — Metronome for keeping time

The on-screen keyboard matches the 37 keys (C3–C6) on the Axus Mini Keyboard.
