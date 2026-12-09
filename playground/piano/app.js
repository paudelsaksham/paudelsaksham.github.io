const piano = document.getElementById("piano");
const status = document.getElementById("pianoStatus");
const keys = [...piano.querySelectorAll(".key")];
const keyMap = new Map(keys.map((key) => [key.dataset.shortcut, key]));
let audioContext;

function playNote(key) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    status.textContent = "This browser does not support Web Audio.";
    return;
  }

  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") audioContext.resume();

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(Number(key.dataset.freq), now);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.18, now + .012);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .58);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + .6);
  status.textContent = `${key.dataset.note} played.`;
  key.classList.add("pressed");
  window.setTimeout(() => key.classList.remove("pressed"), 120);
}

piano.addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (key) playNote(key);
});

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
  const key = keyMap.get(event.key.toLowerCase());
  if (!key) return;
  event.preventDefault();
  playNote(key);
});
