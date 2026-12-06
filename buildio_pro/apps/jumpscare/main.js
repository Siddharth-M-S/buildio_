import { startTopography } from "./topography.js";

const canvas = document.querySelector(".terrain");
const receiver = document.querySelector(".receiver");
const scare = document.querySelector("#scare");
const status = document.querySelector("#status");
const revealButton = document.querySelector("#reveal");
const minDelay = 2000;
const maxDelay = 5700;
const revealDuration = 4500;
const scareSound = new Audio(new URL("./scare.mp3", import.meta.url));
scareSound.preload = "auto";
scareSound.volume = 0.35;

function playScareSound() {
  scareSound.currentTime = 0;
  scareSound.play().catch(() => {});
}

function reveal(withSound) {
  if (!scare.hidden) return;
  const restoreFocus = document.activeElement === revealButton;
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
    stopTopography();
  }
  receiver.inert = true;
  scare.hidden = false;
  if (withSound) playScareSound();

  window.setTimeout(() => {
    scareSound.pause();
    scare.hidden = true;
    receiver.inert = false;
    status.textContent = "Preview complete.";
    revealButton.textContent = "Replay with sound";
    if (restoreFocus) revealButton.focus();
  }, revealDuration);
}

const stopTopography = startTopography(canvas);
const delay = minDelay + Math.floor(Math.random() * (maxDelay - minDelay));
let timer = window.setTimeout(() => {
  reveal(false);
}, delay);

revealButton.addEventListener("click", () => reveal(true));
