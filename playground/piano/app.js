const piano = document.getElementById("piano");
const keysContainer = document.getElementById("keys");
const status = document.getElementById("pianoStatus");
const octaveSelect = document.getElementById("octaveSelect");
const toneSelect = document.getElementById("toneSelect");
const sustainButton = document.getElementById("sustainButton");
const recordButton = document.getElementById("recordButton");
const playButton = document.getElementById("playRecording");
const clearButton = document.getElementById("clearRecording");

const noteNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B", "C"];
const whiteSemitones = new Set([0, 2, 4, 5, 7, 9, 11, 12]);
const shortcuts = ["a", "w", "s", "e", "d", "f", "t", "g", "y", "h", "u", "j", "k"];
const tones = {
  warm: {
    label: "Warm piano",
    waveform: "triangle",
    partials: [[1, 1], [2, .12]],
    volume: .14,
    release: .16,
  },
  electric: {
    label: "Electric",
    waveform: "sine",
    partials: [[1, 1], [2, .34], [3, .08]],
    volume: .15,
    release: .12,
  },
  chime: {
    label: "Chime",
    waveform: "sine",
    partials: [[1, 1], [2.01, .5], [3.9, .18]],
    volume: .13,
    release: .42,
  },
};

let audioContext = null;
let keyMap = new Map();
let activeVoices = new Map();
let activePointers = new Map();
let recording = [];
let recordingStartedAt = 0;
let isRecording = false;
let isPlaying = false;
let sustainEnabled = false;
let playbackTimers = [];
let playbackToken = 0;

function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function keyNoteName(midi) {
  return `${noteNames[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

function createKey(semitone, octave) {
  const midi = 12 * (octave + 1) + semitone;
  const shortcut = shortcuts[semitone];
  const isBlack = !whiteSemitones.has(semitone);
  const key = document.createElement("button");
  key.type = "button";
  key.className = `key ${isBlack ? "key--black" : "key--white"}`;
  key.dataset.midi = String(midi);
  key.dataset.note = keyNoteName(midi);
  key.dataset.shortcut = shortcut;
  key.setAttribute("aria-label", `${keyNoteName(midi).replace("♯", " sharp ")}, ${isBlack ? "black" : "white"} key, keyboard ${shortcut.toUpperCase()}`);
  key.setAttribute("aria-keyshortcuts", shortcut.toUpperCase());

  if (isBlack) {
    const whiteKeysBefore = [...whiteSemitones].filter((whiteSemitone) => whiteSemitone < semitone).length;
    key.style.setProperty("--key-position", `${whiteKeysBefore * 12.5}%`);
  }

  const noteLabel = document.createElement("span");
  noteLabel.className = "key-note";
  noteLabel.textContent = keyNoteName(midi);
  noteLabel.setAttribute("aria-hidden", "true");

  const shortcutLabel = document.createElement("span");
  shortcutLabel.className = "key-shortcut";
  shortcutLabel.textContent = shortcut.toUpperCase();
  shortcutLabel.setAttribute("aria-hidden", "true");

  key.append(noteLabel, shortcutLabel);
  return key;
}

function renderKeyboard() {
  const octave = Number(octaveSelect.value);
  const allKeys = Array.from({ length: 13 }, (_, semitone) => createKey(semitone, octave));
  keysContainer.replaceChildren(...allKeys);
  keyMap = new Map(allKeys.map((key) => [key.dataset.shortcut, key]));
  piano.setAttribute("aria-label", `Piano keyboard, C${octave} to C${octave + 1}`);
}

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    status.textContent = "This browser does not support Web Audio.";
    return null;
  }

  audioContext ??= new AudioContextConstructor();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Could not resume the audio context.", error);
      status.textContent = "Audio is blocked by the browser. Try pressing a key again.";
    });
  }
  return audioContext;
}

function startMidi(midi, noteName, key = null, source = "live") {
  if (activeVoices.has(midi)) return;
  const context = getAudioContext();
  if (!context) return;

  const preset = tones[toneSelect.value];
  const now = context.currentTime;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(.0001, now);
  envelope.gain.exponentialRampToValueAtTime(preset.volume, now + .012);
  envelope.connect(context.destination);

  const oscillators = preset.partials.map(([ratio, level]) => {
    const oscillator = context.createOscillator();
    const partialGain = context.createGain();
    oscillator.type = preset.waveform;
    oscillator.frequency.setValueAtTime(midiToFrequency(midi) * ratio, now);
    partialGain.gain.setValueAtTime(level, now);
    oscillator.connect(partialGain).connect(envelope);
    oscillator.start(now);
    return oscillator;
  });

  const voice = {
    midi,
    noteName,
    key,
    source,
    envelope,
    oscillators,
    release: preset.release,
    released: false,
    finished: false,
    recordingEvent: null,
  };
  activeVoices.set(midi, voice);
  key?.classList.add("pressed");

  if (source === "live" && isRecording) {
    voice.recordingEvent = {
      midi,
      noteName,
      start: performance.now() - recordingStartedAt,
      duration: null,
    };
    recording.push(voice.recordingEvent);
    refreshControls();
  }

  if (source === "live") status.textContent = `${noteName} · ${preset.label}`;
}

function finishVoice(voice) {
  if (voice.finished) return;
  voice.finished = true;
  const now = audioContext.currentTime;
  voice.envelope.gain.cancelScheduledValues(now);
  voice.envelope.gain.setTargetAtTime(.0001, now, voice.release);
  const stopAt = now + Math.max(.08, voice.release * 4);
  voice.oscillators.forEach((oscillator) => oscillator.stop(stopAt));
  voice.key?.classList.remove("pressed");

  if (voice.recordingEvent?.duration === null) {
    voice.recordingEvent.duration = Math.max(80, performance.now() - recordingStartedAt - voice.recordingEvent.start);
  }

  if (activeVoices.get(voice.midi) === voice) activeVoices.delete(voice.midi);
}

function releaseMidi(midi, source = "live") {
  const voice = activeVoices.get(midi);
  if (!voice || voice.source !== source) return;

  if (source === "live" && sustainEnabled) {
    voice.released = true;
    voice.key?.classList.remove("pressed");
    return;
  }

  finishVoice(voice);
}

function releaseLiveNotes() {
  for (const voice of activeVoices.values()) {
    if (voice.source === "live") finishVoice(voice);
  }
}

function refreshControls() {
  recordButton.textContent = isRecording ? "Stop recording" : "Record";
  recordButton.setAttribute("aria-pressed", String(isRecording));
  recordButton.classList.toggle("is-recording", isRecording);
  playButton.textContent = isPlaying ? "Stop playback" : "Play recording";
  playButton.disabled = isRecording || (!recording.length && !isPlaying);
  clearButton.disabled = isRecording || isPlaying || recording.length === 0;
  recordButton.disabled = isPlaying;
  sustainButton.setAttribute("aria-pressed", String(sustainEnabled));
  sustainButton.classList.toggle("is-active", sustainEnabled);
}

function stopRecording() {
  isRecording = false;
  const elapsed = performance.now() - recordingStartedAt;
  for (const voice of activeVoices.values()) {
    if (voice.source === "live" && voice.recordingEvent?.duration === null) {
      voice.recordingEvent.duration = Math.max(80, elapsed - voice.recordingEvent.start);
    }
  }
  refreshControls();
  status.textContent = recording.length
    ? `Recorded ${recording.length} note${recording.length === 1 ? "" : "s"}.`
    : "No notes recorded yet.";
}

function startRecording() {
  stopPlayback();
  recording = [];
  recordingStartedAt = performance.now();
  isRecording = true;
  refreshControls();
  status.textContent = "Recording. Play a few notes.";
}

function stopPlayback() {
  if (!isPlaying) return;
  isPlaying = false;
  playbackToken += 1;
  playbackTimers.forEach((timer) => window.clearTimeout(timer));
  playbackTimers = [];
  for (const voice of activeVoices.values()) {
    if (voice.source === "playback") finishVoice(voice);
  }
  refreshControls();
}

function playRecording() {
  if (isPlaying) {
    stopPlayback();
    status.textContent = "Playback stopped.";
    return;
  }
  if (!recording.length) return;

  releaseLiveNotes();
  isPlaying = true;
  const token = ++playbackToken;
  const lastEnd = Math.max(...recording.map((note) => note.start + (note.duration ?? 250)));
  refreshControls();
  status.textContent = "Playing your recording.";

  recording.forEach((note) => {
    const startTimer = window.setTimeout(() => {
      if (!isPlaying || token !== playbackToken) return;
      startMidi(note.midi, note.noteName, keysContainer.querySelector(`[data-midi="${note.midi}"]`), "playback");
      const endTimer = window.setTimeout(() => {
        const voice = activeVoices.get(note.midi);
        if (voice?.source === "playback") finishVoice(voice);
      }, note.duration ?? 250);
      playbackTimers.push(endTimer);
    }, note.start);
    playbackTimers.push(startTimer);
  });

  playbackTimers.push(window.setTimeout(() => {
    if (token !== playbackToken) return;
    stopPlayback();
    status.textContent = "Recording played back.";
  }, lastEnd + 500));
}

keysContainer.addEventListener("pointerdown", (event) => {
  const key = event.target.closest(".key");
  if (!key) return;
  activePointers.set(event.pointerId, key);
  key.setPointerCapture(event.pointerId);
  startMidi(Number(key.dataset.midi), key.dataset.note, key);
});

function releasePointer(event) {
  const key = activePointers.get(event.pointerId) ?? event.target.closest(".key");
  if (!key) return;
  activePointers.delete(event.pointerId);
  releaseMidi(Number(key.dataset.midi));
}

keysContainer.addEventListener("pointerup", releasePointer);
keysContainer.addEventListener("pointercancel", releasePointer);
keysContainer.addEventListener("lostpointercapture", releasePointer);

keysContainer.addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (!key || event.detail !== 0) return;
  const midi = Number(key.dataset.midi);
  startMidi(midi, key.dataset.note, key);
  window.setTimeout(() => releaseMidi(midi), 500);
});

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
  const key = keyMap.get(event.key.toLowerCase());
  if (!key) return;
  event.preventDefault();
  startMidi(Number(key.dataset.midi), key.dataset.note, key);
});

document.addEventListener("keyup", (event) => {
  const key = keyMap.get(event.key.toLowerCase());
  if (key) releaseMidi(Number(key.dataset.midi));
});

octaveSelect.addEventListener("change", () => {
  releaseLiveNotes();
  stopPlayback();
  renderKeyboard();
  status.textContent = `Keyboard changed to C${octaveSelect.value}–C${Number(octaveSelect.value) + 1}.`;
});

toneSelect.addEventListener("change", () => {
  status.textContent = `${tones[toneSelect.value].label} selected.`;
});

sustainButton.addEventListener("click", () => {
  sustainEnabled = !sustainEnabled;
  if (!sustainEnabled) {
    for (const voice of activeVoices.values()) {
      if (voice.source === "live" && voice.released) finishVoice(voice);
    }
  }
  refreshControls();
  status.textContent = `Sustain ${sustainEnabled ? "on" : "off"}.`;
});

recordButton.addEventListener("click", () => {
  if (isRecording) stopRecording();
  else startRecording();
});

playButton.addEventListener("click", playRecording);

clearButton.addEventListener("click", () => {
  recording = [];
  refreshControls();
  status.textContent = "Recording cleared.";
});

function handleBlur() {
  if (isRecording) stopRecording();
  stopPlayback();
  for (const voice of activeVoices.values()) finishVoice(voice);
  activePointers.clear();
}

window.addEventListener("blur", handleBlur);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) handleBlur();
});

renderKeyboard();
refreshControls();
