import { startTopography } from "./topography.js";

const canvas = document.querySelector(".terrain");
const receiver = document.querySelector(".receiver");
const scare = document.querySelector("#scare");
const status = document.querySelector("#status");
const indicator = status.firstElementChild;
const replay = document.querySelector("#replay");
const soundToggle = document.querySelector("#sound-toggle");
const minDelay = 2000;
const maxDelay = 5700;
const revealDuration = 4500;
let audioContext;
let scareSound;
let muted = false;

function updateSoundToggle() {
  const enabled = !muted && audioContext.state === "running";
  soundToggle.textContent = enabled ? "Mute sound" : "Enable sound";
}

async function prepareSound() {
  try {
    audioContext = new AudioContext();
    const response = await fetch(new URL("./scare.mp3", import.meta.url));
    if (!response.ok) return;
    scareSound = await audioContext.decodeAudioData(await response.arrayBuffer());
    updateSoundToggle();
    soundToggle.hidden = false;
    audioContext.addEventListener("statechange", updateSoundToggle);
  } catch {
    // The reveal also works on browsers without Web Audio.
  }
}

function playScareSound() {
  if (muted || !scareSound || audioContext.state !== "running") return;
  const source = audioContext.createBufferSource();
  const volume = audioContext.createGain();
  volume.gain.value = 0.35;
  source.buffer = scareSound;
  source.connect(volume).connect(audioContext.destination);
  source.start();
}

function resumeSound() {
  audioContext.resume().then(updateSoundToggle, updateSoundToggle);
}

function play(deadline = Infinity) {
  status.replaceChildren(indicator, "Listening…");
  replay.hidden = true;

  const delay = minDelay + Math.floor(Math.random() * (maxDelay - minDelay));
  const stopTopography = startTopography(canvas);

  window.setTimeout(() => {
    stopTopography();
    receiver.inert = true;
    scare.hidden = false;

    window.setTimeout(() => {
      scare.hidden = true;
      receiver.inert = false;
      status.textContent = "Signal lost.";
      replay.hidden = false;
    }, revealDuration);

    playScareSound();
  }, Math.min(delay, Math.max(0, deadline - performance.now())));
}

replay.addEventListener("click", () => play());
receiver.addEventListener("click", (event) => {
  if (
    !muted &&
    !event.target.closest("#sound-toggle") &&
    audioContext?.state === "suspended"
  ) {
    resumeSound();
  }
});
soundToggle.addEventListener("click", () => {
  if (audioContext.state === "running") {
    muted = !muted;
    updateSoundToggle();
  } else {
    muted = false;
    resumeSound();
  }
});
// Count initial asset loading toward the first visit's time limit.
play(maxDelay);
prepareSound();
