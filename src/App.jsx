import { useState, useEffect, useRef, useCallback } from "react";

// ─── Audio Engine ───
const Piano = (() => {
  let ctx = null;
  const getCtx = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  };

  // Piano-like tone using multiple oscillators
  const playNote = (freq, duration = 0.8, delay = 0, volume = 0.15) => {
    const c = getCtx();
    const now = c.currentTime + delay;

    // Fundamental
    const osc1 = c.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.value = freq;

    // Soft harmonic
    const osc2 = c.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = freq * 2;

    const gain = c.createGain();
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 3000;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(volume * 0.6, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  };

  const playClick = (accent) => {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.value = accent ? 1000 : 700;
    osc.connect(gain);
    gain.connect(c.destination);
    const now = c.currentTime;
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.start(now);
    osc.stop(now + 0.08);
  };

  // Success sound
  const playSuccess = () => {
    const c = getCtx();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "triangle";
      osc.frequency.value = f;
      osc.connect(gain);
      gain.connect(c.destination);
      const now = c.currentTime + i * 0.15;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  };

  return { playNote, playClick, playSuccess, getCtx };
})();

// ─── Note/Key Data ───
// 37 keys: C3 to C6
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const OCTAVE_START = 3; // C3

const buildKeys = () => {
  const keys = [];
  let midiStart = 48; // C3
  for (let i = 0; i < 37; i++) {
    const midi = midiStart + i;
    const octave = Math.floor(midi / 12) - 1;
    const noteIdx = midi % 12;
    const name = NOTE_NAMES[noteIdx];
    const isBlack = [1, 3, 6, 8, 10].includes(noteIdx);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    keys.push({
      midi, octave, name, fullName: `${name}${octave}`,
      isBlack, freq, noteIdx, index: i,
    });
  }
  return keys;
};

const ALL_KEYS = buildKeys();
const WHITE_KEYS = ALL_KEYS.filter(k => !k.isBlack);
const BLACK_KEYS = ALL_KEYS.filter(k => k.isBlack);

const getKeyByName = (name, octave) => ALL_KEYS.find(k => k.name === name && k.octave === octave);
const noteId = (name, octave) => `${name}${octave}`;

// ─── Song / Lesson Data ───
// Notes as [noteName, octave, duration in beats]
const SONGS = [
  {
    id: 1, title: "Hot Cross Buns", emoji: "🧁", difficulty: 1,
    description: "Only 3 notes! The perfect first song.",
    tip: "Use fingers 3, 2, and 1 on your right hand (middle, pointer, thumb) for E, D, and C.",
    notes: [
      ["E",4,1],["D",4,1],["C",4,2],
      ["E",4,1],["D",4,1],["C",4,2],
      ["C",4,0.5],["C",4,0.5],["C",4,0.5],["C",4,0.5],
      ["D",4,0.5],["D",4,0.5],["D",4,0.5],["D",4,0.5],
      ["E",4,1],["D",4,1],["C",4,2],
    ],
  },
  {
    id: 2, title: "Mary Had a Little Lamb", emoji: "🐑", difficulty: 1,
    description: "Everyone knows this one! Just 4 notes.",
    tip: "Start with your right thumb on C. Keep your hand in the same position the whole time.",
    notes: [
      ["E",4,1],["D",4,1],["C",4,1],["D",4,1],
      ["E",4,1],["E",4,1],["E",4,2],
      ["D",4,1],["D",4,1],["D",4,2],
      ["E",4,1],["G",4,1],["G",4,2],
      ["E",4,1],["D",4,1],["C",4,1],["D",4,1],
      ["E",4,1],["E",4,1],["E",4,1],["E",4,1],
      ["D",4,1],["D",4,1],["E",4,1],["D",4,1],
      ["C",4,4],
    ],
  },
  {
    id: 3, title: "Twinkle Twinkle", emoji: "⭐", difficulty: 1,
    description: "Twinkle Twinkle Little Star — a classic!",
    tip: "This one goes a bit higher up the keyboard. Your pinky will reach up to G.",
    notes: [
      ["C",4,1],["C",4,1],["G",4,1],["G",4,1],
      ["A",4,1],["A",4,1],["G",4,2],
      ["F",4,1],["F",4,1],["E",4,1],["E",4,1],
      ["D",4,1],["D",4,1],["C",4,2],
      ["G",4,1],["G",4,1],["F",4,1],["F",4,1],
      ["E",4,1],["E",4,1],["D",4,2],
      ["G",4,1],["G",4,1],["F",4,1],["F",4,1],
      ["E",4,1],["E",4,1],["D",4,2],
      ["C",4,1],["C",4,1],["G",4,1],["G",4,1],
      ["A",4,1],["A",4,1],["G",4,2],
      ["F",4,1],["F",4,1],["E",4,1],["E",4,1],
      ["D",4,1],["D",4,1],["C",4,2],
    ],
  },
  {
    id: 4, title: "Ode to Joy", emoji: "🎵", difficulty: 2,
    description: "By Beethoven! You're playing real classical music.",
    tip: "This uses 5 notes in a row (C D E F G). Place each finger on one key — thumb on C, pinky on G.",
    notes: [
      ["E",4,1],["E",4,1],["F",4,1],["G",4,1],
      ["G",4,1],["F",4,1],["E",4,1],["D",4,1],
      ["C",4,1],["C",4,1],["D",4,1],["E",4,1],
      ["E",4,1.5],["D",4,0.5],["D",4,2],
      ["E",4,1],["E",4,1],["F",4,1],["G",4,1],
      ["G",4,1],["F",4,1],["E",4,1],["D",4,1],
      ["C",4,1],["C",4,1],["D",4,1],["E",4,1],
      ["D",4,1.5],["C",4,0.5],["C",4,2],
    ],
  },
  {
    id: 5, title: "Jingle Bells", emoji: "🔔", difficulty: 2,
    description: "The chorus everyone loves to sing!",
    tip: "This one jumps around a bit more. Take it slow at first and speed up once you know it.",
    notes: [
      ["E",4,1],["E",4,1],["E",4,2],
      ["E",4,1],["E",4,1],["E",4,2],
      ["E",4,1],["G",4,1],["C",4,1],["D",4,1],
      ["E",4,4],
      ["F",4,1],["F",4,1],["F",4,1],["F",4,1],
      ["F",4,1],["E",4,1],["E",4,1],["E",4,0.5],["E",4,0.5],
      ["E",4,1],["D",4,1],["D",4,1],["E",4,1],
      ["D",4,2],["G",4,2],
    ],
  },
  {
    id: 6, title: "Happy Birthday", emoji: "🎂", difficulty: 2,
    description: "Now you can play this at every party!",
    tip: "The rhythm is a bit tricky — some notes are short and some are long. Listen to the demo first.",
    notes: [
      ["C",4,0.75],["C",4,0.25],["D",4,1],["C",4,1],
      ["F",4,1],["E",4,2],
      ["C",4,0.75],["C",4,0.25],["D",4,1],["C",4,1],
      ["G",4,1],["F",4,2],
      ["C",4,0.75],["C",4,0.25],["C",5,1],["A",4,1],
      ["F",4,1],["E",4,1],["D",4,1],
      ["A#",4,0.75],["A#",4,0.25],["A",4,1],["F",4,1],
      ["G",4,1],["F",4,2],
    ],
  },
];

const SCALES_DATA = [
  {
    id: 1, title: "C Major Scale", emoji: "🌈",
    description: "All the white keys from C to C! This is the most important scale.",
    tip: "Go up: C D E F G A B C. Then come back down. Try to make it smooth like a slide!",
    notes: ["C","D","E","F","G","A","B"].map(n => [n, 4]),
    extra: [["C", 5]],
  },
  {
    id: 2, title: "G Major Scale", emoji: "🌟",
    description: "Almost all white keys, but with one black key — F#!",
    tip: "Watch out for the F# — it's the black key between F and G. Everything else is white keys.",
    notes: ["G","A","B"].map(n => [n, 4]),
    extra: [["C",5],["D",5],["E",5],["F#",5],["G",5]],
  },
  {
    id: 3, title: "C Pentatonic", emoji: "🎶",
    description: "Only 5 notes! Skip some keys and it sounds like magic.",
    tip: "C D E G A — skip F and B. This scale always sounds good no matter what order you play the notes!",
    notes: [["C",4],["D",4],["E",4],["G",4],["A",4]],
    extra: [["C",5]],
  },
  {
    id: 4, title: "Blues Scale", emoji: "😎",
    description: "Add some cool notes and suddenly everything sounds bluesy!",
    tip: "This one uses some black keys. Go slow and listen to how cool it sounds.",
    notes: [["C",4],["D#",4],["F",4],["F#",4],["G",4],["A#",4]],
    extra: [["C",5]],
  },
];

// ─── Keyboard Component ───
const PianoKeyboard = ({ highlightKeys = [], activeKey, onKeyPress, showLabels = true, compact = false }) => {
  const whiteW = compact ? 22 : 28;
  const whiteH = compact ? 80 : 110;
  const blackW = compact ? 14 : 18;
  const blackH = compact ? 50 : 68;

  // Map white key indices to their x positions
  const whitePositions = [];
  let wx = 0;
  ALL_KEYS.forEach(k => {
    if (!k.isBlack) {
      whitePositions.push({ ...k, x: wx });
      wx += whiteW;
    }
  });

  // Black key positions (relative to their preceding white key)
  const blackPositions = [];
  ALL_KEYS.forEach(k => {
    if (k.isBlack) {
      // Find the white key just before this black key
      const prevWhite = whitePositions.filter(w => w.midi < k.midi).pop();
      if (prevWhite) {
        blackPositions.push({ ...k, x: prevWhite.x + whiteW - blackW / 2 });
      }
    }
  });

  const totalW = whitePositions.length * whiteW;
  const isHighlighted = (k) => highlightKeys.includes(k.fullName);
  const isActive = (k) => activeKey === k.fullName;

  const highlightColor = (k) => {
    if (isActive(k)) return "#FF6B9D";
    if (isHighlighted(k)) return k.isBlack ? "#C77DFF" : "#FFD6E8";
    return null;
  };

  return (
    <div style={{ overflowX: "auto", paddingBottom: 8 }}>
      <svg width={totalW + 2} height={whiteH + 8} viewBox={`0 0 ${totalW + 2} ${whiteH + 8}`} style={{ display: "block", margin: "0 auto", maxWidth: "100%" }}>
        {/* White keys */}
        {whitePositions.map((k) => {
          const hl = highlightColor(k);
          return (
            <g key={k.midi} style={{ cursor: "pointer" }} onClick={() => onKeyPress && onKeyPress(k)}
              onTouchStart={(e) => { e.preventDefault(); onKeyPress && onKeyPress(k); }}>
              <rect x={k.x + 1} y={1} width={whiteW - 2} height={whiteH}
                rx={4} fill={hl || "#FEFEFE"} stroke="#DDD" strokeWidth={1}
              />
              {showLabels && k.name === "C" && (
                <text x={k.x + whiteW / 2} y={whiteH - 8} textAnchor="middle" fill="#BBB" fontSize={compact ? 8 : 10} fontFamily="'Nunito', sans-serif" fontWeight="700">
                  C{k.octave}
                </text>
              )}
              {isHighlighted(k) && (
                <text x={k.x + whiteW / 2} y={whiteH - (compact ? 6 : 22)} textAnchor="middle" fill="#FF6B9D" fontSize={compact ? 9 : 12} fontWeight="800" fontFamily="'Nunito', sans-serif">
                  {k.name}
                </text>
              )}
            </g>
          );
        })}
        {/* Black keys */}
        {blackPositions.map((k) => {
          const hl = highlightColor(k);
          return (
            <g key={k.midi} style={{ cursor: "pointer" }} onClick={() => onKeyPress && onKeyPress(k)}
              onTouchStart={(e) => { e.preventDefault(); onKeyPress && onKeyPress(k); }}>
              <rect x={k.x} y={1} width={blackW} height={blackH}
                rx={3} fill={hl || "#333"} stroke="#222" strokeWidth={1}
              />
              {isHighlighted(k) && (
                <text x={k.x + blackW / 2} y={blackH - 6} textAnchor="middle" fill="#FFF" fontSize={compact ? 7 : 8} fontWeight="700" fontFamily="'Nunito', sans-serif">
                  {k.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ─── Song Player / Lesson Mode ───
const SongLesson = ({ song }) => {
  const [phase, setPhase] = useState("learn"); // learn | play | done
  const [currentNote, setCurrentNote] = useState(0);
  const [activeKey, setActiveKey] = useState(null);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const timeoutRef = useRef([]);

  useEffect(() => {
    setPhase("learn");
    setCurrentNote(0);
    setScore(0);
    setMistakes(0);
    return () => timeoutRef.current.forEach(clearTimeout);
  }, [song.id]);

  const allNoteIds = song.notes.map(([n, o]) => noteId(n, o));
  const uniqueNotes = [...new Set(allNoteIds)];

  // Demo playback
  const playDemo = () => {
    timeoutRef.current.forEach(clearTimeout);
    timeoutRef.current = [];
    const tempo = 120;
    const beatMs = 60000 / tempo;
    let time = 0;
    song.notes.forEach(([name, octave, dur], i) => {
      const key = getKeyByName(name, octave);
      if (!key) return;
      const t = setTimeout(() => {
        Piano.playNote(key.freq, dur * beatMs / 1000 * 0.9);
        setActiveKey(key.fullName);
        setTimeout(() => setActiveKey(null), dur * beatMs * 0.8);
      }, time);
      timeoutRef.current.push(t);
      time += dur * beatMs;
    });
    timeoutRef.current.push(setTimeout(() => setActiveKey(null), time + 200));
  };

  // Practice mode — wait for correct key press
  const handlePracticePress = (k) => {
    if (phase !== "play") {
      Piano.playNote(k.freq, 0.6);
      setActiveKey(k.fullName);
      setTimeout(() => setActiveKey(null), 300);
      return;
    }

    const expected = song.notes[currentNote];
    if (!expected) return;
    const [eName, eOctave] = expected;
    const expectedKey = getKeyByName(eName, eOctave);

    Piano.playNote(k.freq, 0.6);
    setActiveKey(k.fullName);
    setTimeout(() => setActiveKey(null), 300);

    if (k.fullName === expectedKey?.fullName) {
      setScore(s => s + 1);
      const next = currentNote + 1;
      if (next >= song.notes.length) {
        setPhase("done");
        setTimeout(() => Piano.playSuccess(), 300);
      } else {
        setCurrentNote(next);
      }
    } else {
      setMistakes(m => m + 1);
    }
  };

  const currentExpected = phase === "play" && currentNote < song.notes.length
    ? noteId(song.notes[currentNote][0], song.notes[currentNote][1])
    : null;

  const progress = phase === "play" ? Math.round((currentNote / song.notes.length) * 100) : 0;

  return (
    <div>
      {phase === "learn" && (
        <>
          <p style={{ color: "#7B6B8D", fontSize: 15, lineHeight: 1.6, margin: "0 0 16px" }}>{song.description}</p>

          {/* Notes used in this song */}
          <div style={{ background: "#FFF5F9", borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <p style={{ margin: "0 0 8px", fontSize: 12, color: "#C77DFF", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Notes in this song</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {uniqueNotes.map(n => (
                <span key={n} style={{ padding: "6px 14px", borderRadius: 20, background: "#FFD6E8", color: "#D63384", fontSize: 14, fontWeight: 700, fontFamily: "'Nunito', sans-serif" }}>{n}</span>
              ))}
            </div>
          </div>

          <PianoKeyboard highlightKeys={uniqueNotes} activeKey={activeKey} onKeyPress={handlePracticePress} />

          <div style={{ background: "#FFF5F9", borderRadius: 12, padding: 14, marginTop: 16, borderLeft: "3px solid #FF6B9D" }}>
            <p style={{ margin: 0, fontSize: 13, color: "#7B6B8D", lineHeight: 1.6 }}>
              <strong style={{ color: "#FF6B9D" }}>💡 Tip:</strong> {song.tip}
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
            <button onClick={playDemo} style={{ ...btnStyle, background: "#C77DFF", color: "#FFF" }}>🔊 Listen First</button>
            <button onClick={() => { setPhase("play"); setCurrentNote(0); setScore(0); setMistakes(0); }} style={{ ...btnStyle, background: "#FF6B9D", color: "#FFF" }}>🎹 Let's Play!</button>
          </div>
        </>
      )}

      {phase === "play" && (
        <>
          {/* Progress bar */}
          <div style={{ background: "#F0E6F6", borderRadius: 20, height: 12, marginBottom: 16, overflow: "hidden" }}>
            <div style={{ background: "linear-gradient(90deg, #FF6B9D, #C77DFF)", height: "100%", width: `${progress}%`, borderRadius: 20, transition: "width 0.3s ease" }} />
          </div>

          <div style={{ textAlign: "center", marginBottom: 12 }}>
            <p style={{ margin: 0, fontSize: 16, color: "#7B6B8D" }}>
              Play the <strong style={{ color: "#FF6B9D", fontSize: 22 }}>{currentExpected}</strong> key!
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#BBB" }}>Note {currentNote + 1} of {song.notes.length}</p>
          </div>

          <PianoKeyboard highlightKeys={currentExpected ? [currentExpected] : []} activeKey={activeKey} onKeyPress={handlePracticePress} />

          <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 12 }}>
            <span style={{ fontSize: 13, color: "#4ECDC4" }}>✅ {score}</span>
            <span style={{ fontSize: 13, color: "#FF6B6B" }}>❌ {mistakes}</span>
          </div>

          <div style={{ textAlign: "center", marginTop: 12 }}>
            <button onClick={() => setPhase("learn")} style={{ ...btnStyle, background: "transparent", color: "#BBB", border: "1px solid #E0D6EB" }}>← Back</button>
          </div>
        </>
      )}

      {phase === "done" && (
        <div style={{ textAlign: "center", padding: 20 }}>
          <div style={{ fontSize: 64, marginBottom: 8 }}>🌟</div>
          <h3 style={{ margin: "0 0 8px", fontSize: 24, color: "#FF6B9D" }}>Amazing!</h3>
          <p style={{ color: "#7B6B8D", fontSize: 15, margin: "0 0 4px" }}>You played the whole song!</p>
          <p style={{ color: "#BBB", fontSize: 13, margin: "0 0 20px" }}>{score} notes right · {mistakes} oops{mistakes === 1 ? "" : "es"}</p>
          {mistakes === 0 && <p style={{ color: "#C77DFF", fontSize: 16, fontWeight: 700, margin: "0 0 16px" }}>⭐ PERFECT SCORE! ⭐</p>}
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button onClick={() => { setPhase("play"); setCurrentNote(0); setScore(0); setMistakes(0); }} style={{ ...btnStyle, background: "#FF6B9D", color: "#FFF" }}>Play Again</button>
            <button onClick={() => setPhase("learn")} style={{ ...btnStyle, background: "#C77DFF", color: "#FFF" }}>Back to Lesson</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Scale Viewer ───
const ScaleViewer = ({ scale }) => {
  const [activeKey, setActiveKey] = useState(null);
  const timeoutRef = useRef([]);

  const allNotes = [...scale.notes, ...(scale.extra || [])];
  const noteIds = allNotes.map(([n, o]) => noteId(n, o));

  const playScale = () => {
    timeoutRef.current.forEach(clearTimeout);
    timeoutRef.current = [];
    allNotes.forEach(([name, octave], i) => {
      const key = getKeyByName(name, octave);
      if (!key) return;
      const t = setTimeout(() => {
        Piano.playNote(key.freq, 0.5);
        setActiveKey(key.fullName);
        setTimeout(() => setActiveKey(null), 280);
      }, i * 350);
      timeoutRef.current.push(t);
    });
  };

  useEffect(() => () => timeoutRef.current.forEach(clearTimeout), []);

  const handlePress = (k) => {
    Piano.playNote(k.freq, 0.6);
    setActiveKey(k.fullName);
    setTimeout(() => setActiveKey(null), 300);
  };

  return (
    <div>
      <p style={{ color: "#7B6B8D", fontSize: 15, lineHeight: 1.6, margin: "0 0 16px" }}>{scale.description}</p>

      <div style={{ background: "#FFF5F9", borderRadius: 12, padding: 14, marginBottom: 16 }}>
        <p style={{ margin: "0 0 8px", fontSize: 12, color: "#C77DFF", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Notes in this scale</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {allNotes.map(([n, o], i) => (
            <span key={i} style={{ padding: "6px 14px", borderRadius: 20, background: i === 0 ? "#FF6B9D" : "#FFD6E8", color: i === 0 ? "#FFF" : "#D63384", fontSize: 14, fontWeight: 700, fontFamily: "'Nunito', sans-serif" }}>{n}{o}</span>
          ))}
        </div>
      </div>

      <PianoKeyboard highlightKeys={noteIds} activeKey={activeKey} onKeyPress={handlePress} />

      <div style={{ background: "#FFF5F9", borderRadius: 12, padding: 14, marginTop: 16, borderLeft: "3px solid #C77DFF" }}>
        <p style={{ margin: 0, fontSize: 13, color: "#7B6B8D", lineHeight: 1.6 }}>
          <strong style={{ color: "#C77DFF" }}>💡 Tip:</strong> {scale.tip}
        </p>
      </div>

      <div style={{ textAlign: "center", marginTop: 16 }}>
        <button onClick={playScale} style={{ ...btnStyle, background: "#C77DFF", color: "#FFF" }}>▶ Play Scale</button>
      </div>
    </div>
  );
};

// ─── Note Explorer ───
const NoteExplorer = () => {
  const [activeKey, setActiveKey] = useState(null);
  const [lastPlayed, setLastPlayed] = useState(null);

  const handlePress = (k) => {
    Piano.playNote(k.freq, 0.8);
    setActiveKey(k.fullName);
    setLastPlayed(k);
    setTimeout(() => setActiveKey(null), 400);
  };

  return (
    <div>
      <div style={{ background: "#FFF5F9", borderRadius: 16, padding: 24, marginBottom: 20, textAlign: "center", minHeight: 90 }}>
        {lastPlayed ? (
          <>
            <div style={{ fontSize: 40, fontWeight: 800, color: "#FF6B9D", fontFamily: "'Nunito', sans-serif" }}>{lastPlayed.name}{lastPlayed.octave}</div>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#BBB" }}>
              {lastPlayed.isBlack ? "Black key" : "White key"} · {lastPlayed.name.includes("#") ? "Sharp note" : "Natural note"}
            </p>
          </>
        ) : (
          <p style={{ color: "#C4B0D4", fontSize: 16, margin: 0, paddingTop: 12 }}>Tap any key to see its name! 👆</p>
        )}
      </div>

      <PianoKeyboard activeKey={activeKey} onKeyPress={handlePress} />

      <div style={{ background: "#FFF5F9", borderRadius: 12, padding: 14, marginTop: 20, borderLeft: "3px solid #FF6B9D" }}>
        <p style={{ margin: 0, fontSize: 13, color: "#7B6B8D", lineHeight: 1.6 }}>
          <strong style={{ color: "#FF6B9D" }}>Did you know?</strong> Your keyboard has 37 keys — 22 white and 15 black. The white keys are the "normal" notes (A B C D E F G) and the black keys are the "sharps" and "flats" — the in-between notes!
        </p>
      </div>
    </div>
  );
};

// ─── Free Play ───
const FreePlay = () => {
  const [activeKey, setActiveKey] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState([]);
  const startTime = useRef(null);

  const handlePress = (k) => {
    Piano.playNote(k.freq, 0.8);
    setActiveKey(k.fullName);
    setTimeout(() => setActiveKey(null), 300);

    if (recording) {
      const time = Date.now() - startTime.current;
      setRecorded(prev => [...prev, { key: k, time }]);
    }
  };

  const startRecording = () => {
    setRecording(true);
    setRecorded([]);
    startTime.current = Date.now();
  };

  const stopRecording = () => {
    setRecording(false);
  };

  const playRecording = () => {
    if (recorded.length === 0) return;
    recorded.forEach((note, i) => {
      setTimeout(() => {
        Piano.playNote(note.key.freq, 0.6);
        setActiveKey(note.key.fullName);
        setTimeout(() => setActiveKey(null), 250);
      }, note.time);
    });
  };

  return (
    <div>
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <p style={{ color: "#7B6B8D", fontSize: 15, margin: "0 0 16px" }}>Play anything you want! You can even record yourself and listen back.</p>
      </div>

      <PianoKeyboard activeKey={activeKey} onKeyPress={handlePress} />

      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20, flexWrap: "wrap" }}>
        {!recording ? (
          <button onClick={startRecording} style={{ ...btnStyle, background: "#FF6B9D", color: "#FFF" }}>
            🔴 Record
          </button>
        ) : (
          <button onClick={stopRecording} style={{ ...btnStyle, background: "#FF6B6B", color: "#FFF", animation: "pulse 1s infinite" }}>
            ⏹ Stop Recording
          </button>
        )}
        {recorded.length > 0 && !recording && (
          <button onClick={playRecording} style={{ ...btnStyle, background: "#C77DFF", color: "#FFF" }}>
            ▶ Play Back ({recorded.length} notes)
          </button>
        )}
      </div>

      {recording && (
        <div style={{ textAlign: "center", marginTop: 12 }}>
          <span style={{ color: "#FF6B9D", fontSize: 14, fontWeight: 700 }}>🔴 Recording... {recorded.length} notes</span>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.7; } }`}</style>
    </div>
  );
};

// ─── Metronome ───
const Metronome = () => {
  const [bpm, setBpm] = useState(80);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const intervalRef = useRef(null);
  const beatRef = useRef(0);
  const start = useCallback(() => {
    setPlaying(true); beatRef.current = 0; setBeat(0);
    Piano.playClick(true);
    intervalRef.current = setInterval(() => { beatRef.current = (beatRef.current + 1) % 4; setBeat(beatRef.current); Piano.playClick(beatRef.current === 0); }, 60000 / bpm);
  }, [bpm]);
  const stop = useCallback(() => { setPlaying(false); clearInterval(intervalRef.current); setBeat(0); }, []);
  useEffect(() => () => clearInterval(intervalRef.current), []);
  useEffect(() => { if (playing) { stop(); setTimeout(start, 50); } }, [bpm]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex", gap: 10 }}>
        {[0,1,2,3].map(i => <div key={i} style={{ width: 24, height: 24, borderRadius: "50%", background: beat === i && playing ? (i === 0 ? "#FF6B9D" : "#C77DFF") : "#F0E6F6", border: `3px solid ${i === 0 ? "#FF6B9D" : "#C77DFF"}`, transition: "background 0.08s" }} />)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button onClick={() => setBpm(b => Math.max(40, b - 5))} style={roundBtnStyle}>−</button>
        <span style={{ fontFamily: "'Nunito', sans-serif", color: "#7B6B8D", fontSize: 22, fontWeight: 800, minWidth: 80, textAlign: "center" }}>{bpm} <span style={{ fontSize: 12, fontWeight: 400 }}>BPM</span></span>
        <button onClick={() => setBpm(b => Math.min(180, b + 5))} style={roundBtnStyle}>+</button>
      </div>
      <button onClick={playing ? stop : start} style={{ ...btnStyle, background: playing ? "#FF6B6B" : "#4ECDC4", color: "#FFF" }}>{playing ? "⏹ Stop" : "▶ Start"}</button>
    </div>
  );
};

// ─── Styles ───
const btnStyle = {
  padding: "12px 24px", borderRadius: 25, border: "none",
  fontSize: 14, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Nunito', sans-serif", letterSpacing: 0.3,
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
};
const roundBtnStyle = {
  width: 40, height: 40, borderRadius: "50%", border: "2px solid #E0D6EB",
  background: "#FFF", color: "#7B6B8D", fontSize: 20, cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
  fontFamily: "'Nunito', sans-serif", fontWeight: 700,
};
const tabStyle = (active) => ({
  padding: "8px 14px", borderRadius: 20, border: "none",
  background: active ? "#FF6B9D" : "transparent",
  color: active ? "#FFF" : "#C4B0D4",
  fontSize: 12, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Nunito', sans-serif",
  transition: "all 0.2s", whiteSpace: "nowrap",
});

// ─── Main App ───
export default function KeyboardTeacher() {
  const [tab, setTab] = useState("songs");
  const [currentSong, setCurrentSong] = useState(0);
  const [currentScale, setCurrentScale] = useState(0);

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(180deg, #FFF8FC 0%, #FEF0F5 30%, #F8F0FF 100%)",
      color: "#4A3B5C",
      fontFamily: "'Nunito', system-ui, sans-serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ padding: "20px 20px 0", maxWidth: 640, margin: "0 auto", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ fontSize: 32 }}>🎹</div>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "#FF6B9D", fontFamily: "'Nunito', sans-serif" }}>Keys</h1>
          <p style={{ margin: 0, fontSize: 11, color: "#C4B0D4", letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Learn Piano</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, padding: "16px 20px", maxWidth: 640, margin: "0 auto", overflowX: "auto" }}>
        {[
          { key: "songs", label: "🎵 Songs" },
          { key: "notes", label: "🔤 Notes" },
          { key: "scales", label: "🌈 Scales" },
          { key: "play", label: "🎹 Free Play" },
          { key: "metro", label: "⏱ Beat" },
        ].map(t => <button key={t.key} onClick={() => setTab(t.key)} style={tabStyle(tab === t.key)}>{t.label}</button>)}
      </div>

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "0 20px 40px" }}>

        {/* SONGS */}
        {tab === "songs" && (
          <div>
            {/* Song picker */}
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              {SONGS.map((s, i) => (
                <button key={s.id} onClick={() => setCurrentSong(i)} style={{
                  padding: "8px 14px", borderRadius: 16,
                  border: currentSong === i ? "2px solid #FF6B9D" : "2px solid #F0E6F6",
                  background: currentSong === i ? "#FFE0EC" : "#FFF",
                  color: currentSong === i ? "#FF6B9D" : "#C4B0D4",
                  fontSize: 13, fontWeight: 700, cursor: "pointer",
                  fontFamily: "'Nunito', sans-serif",
                }}>
                  {s.emoji} {s.title}
                </button>
              ))}
            </div>

            <div style={{ background: "#FFF", borderRadius: 20, padding: 24, boxShadow: "0 2px 20px rgba(200,125,255,0.08)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div>
                  <span style={{ fontSize: 28 }}>{SONGS[currentSong].emoji}</span>
                  <h2 style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 900, color: "#4A3B5C" }}>{SONGS[currentSong].title}</h2>
                </div>
                <span style={{
                  padding: "4px 12px", borderRadius: 12, fontSize: 11, fontWeight: 700,
                  background: SONGS[currentSong].difficulty === 1 ? "#E8FFF0" : "#FFF5E0",
                  color: SONGS[currentSong].difficulty === 1 ? "#2DA86B" : "#D4930A",
                }}>
                  {SONGS[currentSong].difficulty === 1 ? "Easy" : "Medium"}
                </span>
              </div>

              <SongLesson song={SONGS[currentSong]} />
            </div>
          </div>
        )}

        {/* NOTES */}
        {tab === "notes" && (
          <div style={{ background: "#FFF", borderRadius: 20, padding: 24, boxShadow: "0 2px 20px rgba(200,125,255,0.08)" }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 900 }}>🔤 Learn Your Notes</h2>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#C4B0D4" }}>Tap any key to find out what it's called</p>
            <NoteExplorer />
          </div>
        )}

        {/* SCALES */}
        {tab === "scales" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              {SCALES_DATA.map((s, i) => (
                <button key={s.id} onClick={() => setCurrentScale(i)} style={{
                  padding: "8px 14px", borderRadius: 16,
                  border: currentScale === i ? "2px solid #C77DFF" : "2px solid #F0E6F6",
                  background: currentScale === i ? "#F3E8FF" : "#FFF",
                  color: currentScale === i ? "#C77DFF" : "#C4B0D4",
                  fontSize: 13, fontWeight: 700, cursor: "pointer",
                  fontFamily: "'Nunito', sans-serif",
                }}>
                  {s.emoji} {s.title}
                </button>
              ))}
            </div>
            <div style={{ background: "#FFF", borderRadius: 20, padding: 24, boxShadow: "0 2px 20px rgba(200,125,255,0.08)" }}>
              <span style={{ fontSize: 28 }}>{SCALES_DATA[currentScale].emoji}</span>
              <h2 style={{ margin: "4px 0 12px", fontSize: 22, fontWeight: 900 }}>{SCALES_DATA[currentScale].title}</h2>
              <ScaleViewer scale={SCALES_DATA[currentScale]} />
            </div>
          </div>
        )}

        {/* FREE PLAY */}
        {tab === "play" && (
          <div style={{ background: "#FFF", borderRadius: 20, padding: 24, boxShadow: "0 2px 20px rgba(200,125,255,0.08)" }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 900 }}>🎹 Free Play</h2>
            <FreePlay />
          </div>
        )}

        {/* METRONOME */}
        {tab === "metro" && (
          <div style={{ background: "#FFF", borderRadius: 20, padding: 32, boxShadow: "0 2px 20px rgba(200,125,255,0.08)", textAlign: "center" }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 900 }}>⏱ Keep the Beat</h2>
            <p style={{ color: "#C4B0D4", fontSize: 13, margin: "0 0 24px" }}>Practice playing in time with the beat</p>
            <Metronome />
            <div style={{ marginTop: 24, padding: 16, background: "#FFF5F9", borderRadius: 12, textAlign: "left" }}>
              <p style={{ margin: 0, fontSize: 13, color: "#7B6B8D", lineHeight: 1.6 }}>
                <strong style={{ color: "#FF6B9D" }}>How to use:</strong> Start slow and try clapping or tapping along. The pink dot is beat 1 — that's the strongest beat. Try playing a note on every beat!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
