import { CHECKPOINTS } from "./course.js";
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from "./difficulty.js";

const messageEl = document.getElementById("message");
const calibrationBarFillEl = document.getElementById("calibration-bar-fill");
const instructionsEl = document.getElementById("instructions");
const debugEl = document.getElementById("debug");
const errorEl = document.getElementById("error");
const modeSelectEl = document.getElementById("mode-select");
const startFlightBtn = document.getElementById("start-flight");
const startHintEl = document.getElementById("start-hint");
const pauseMenuEl = document.getElementById("pause-menu");
const pauseResumeBtn = document.getElementById("pause-resume");
const pauseControlsEl = document.getElementById("pause-controls");
const trackingEl = document.getElementById("tracking-status");
const trackingTextEl = document.getElementById("tracking-text");
const progressCounterEl = document.getElementById("progress-counter");
const progressCountEl = document.getElementById("progress-count");
const progressLabelEl = document.getElementById("progress-label");
const guideMarkerEl = document.getElementById("guide-marker");
const guidePointerEl = guideMarkerEl.querySelector(".guide-pointer");
const guideDistanceEl = document.getElementById("guide-distance");
const toastEl = document.getElementById("game-toast");
const timerEl = document.getElementById("timer");
const courseResultEl = document.getElementById("course-result");
const courseResultTimeEl = document.getElementById("course-result-time");
const courseResultBestEl = document.getElementById("course-result-best");
const flyAgainBtn = document.getElementById("course-result-fly-again");
const changeModeBtn = document.getElementById("course-result-change-mode");

export function showMessage(text, { showCalibrationBar = false } = {}) {
  messageEl.childNodes[0].nodeValue = text;
  const track = document.getElementById("calibration-bar-track");
  track.style.display = showCalibrationBar ? "block" : "none";
  messageEl.style.display = "block";
}

export function hideMessage() {
  messageEl.style.display = "none";
}

export function setCalibrationProgress(fraction) {
  calibrationBarFillEl.style.width = `${Math.round(fraction * 100)}%`;
}

export function setInstructions(text) {
  instructionsEl.textContent = text;
}

export function setDebug(text) {
  debugEl.textContent = text;
}

export function showError(text) {
  errorEl.textContent = text;
  errorEl.style.display = "block";
  hideMessage();
}

const howControlsEl = document.getElementById("how-controls");
const howGoalEl = document.getElementById("how-goal");
const howTipEl = document.getElementById("how-tip");
const howPanelEl = document.getElementById("how-to-play");
const howBackBtn = document.getElementById("how-back");
const howContinueBtn = document.getElementById("how-continue");

// Shared by How to play and the pause screen, so the two can't disagree.
const CONTROL_ROWS = {
  motion: [
    ["Steer", "Lean, or tip your arms"],
    ["Speed up and rise", "Flap your arms"],
    ["Climb", "Hold your arms up"],
    ["Dive", "Arms still at your sides"],
    ["Recalibrate", "C"],
    ["Camera view", "H"],
  ],
  keyboard: [
    ["Steer", "\u2190 \u2192 or A D"],
    ["Speed up and rise", "Hold Space"],
    ["Climb", "\u2191 or W"],
    ["Dive", "\u2193 or S"],
  ],
};

const HOW_TO_PLAY_GOALS = {
  freeRoam: "Follow the gold marker to collect 8 sky petals around the floating islands. Finish a set and a new one opens.",
  timeTrial: `Fly through the ${CHECKPOINTS.length} gold rings in order, climbing and diving to reach them. Dodge the spiked crystals and pillars: hit one and you're sent back to your last ring while the clock keeps running.`,
};

const FLIGHT_TIP =
  "Flapping uses stamina, so glide to refill it. Dive to build speed, then pull up for a big climb. Glowing wind streams give a boost.";
const HOW_TO_PLAY_TIPS = {
  motion: `Stand back so your head, shoulders and hips are in view. ${FLIGHT_TIP}`,
  keyboard: FLIGHT_TIP,
};

function fillControlList(listEl, rows) {
  listEl.replaceChildren(
    ...rows.map(([action, input]) => {
      const row = document.createElement("li");
      const left = document.createElement("span");
      const right = document.createElement("span");
      left.textContent = action;
      right.textContent = input;
      row.append(left, right);
      return row;
    })
  );
}

/** Fills in the How to play screen for the player's choices. */
function renderHowToPlay(control, mode, difficulty) {
  fillControlList(howControlsEl, [...CONTROL_ROWS[control], ["Pause", "Esc"]]);
  const missNote = DIFFICULTIES[difficulty].missRecovery
    ? " Miss a ring and you'll be brought back to try it again."
    : " On Hard, miss a ring and you'll have to fly back to it yourself.";
  howGoalEl.textContent = HOW_TO_PLAY_GOALS[mode] + (mode === "timeTrial" ? missNote : "");
  howTipEl.textContent = HOW_TO_PLAY_TIPS[control];
  howContinueBtn.textContent = START_COPY[control].continueLabel;
}

const START_COPY = {
  motion: { hint: "You'll check your camera position before flying.", continueLabel: "Set up camera" },
  keyboard: { hint: "Steer with the arrow keys. Hold Space to flap.", continueLabel: "Start flying" },
};

/**
 * Shows the menu and resolves once the player presses the start button.
 * Controls and mode are toggles, so the choice isn't final until then.
 * @returns {Promise<{mode: 'freeRoam'|'timeTrial', motion: boolean, difficulty: string}>}
 */
export function selectMode() {
  return new Promise((resolve) => {
    modeSelectEl.style.display = "block";
    let mode = "freeRoam";
    let control = "motion";
    let difficulty = DEFAULT_DIFFICULTY;

    function press(buttons, active) {
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === active)));
    }
    const controlButtons = [...modeSelectEl.querySelectorAll("[data-control]")];
    const modeButtons = [...modeSelectEl.querySelectorAll("[data-mode]")];
    const difficultyButtons = [...modeSelectEl.querySelectorAll("[data-difficulty]")];
    const difficultyGroup = document.getElementById("difficulty-group");
    controlButtons.forEach((button) =>
      button.addEventListener("click", () => {
        control = button.dataset.control;
        press(controlButtons, button);
        startHintEl.textContent = START_COPY[control].hint;
      })
    );
    modeButtons.forEach((button) =>
      button.addEventListener("click", () => {
        mode = button.dataset.mode;
        press(modeButtons, button);
        difficultyGroup.hidden = mode !== "timeTrial"; // Free Roam has nothing to make harder
      })
    );
    difficultyButtons.forEach((button) =>
      button.addEventListener("click", () => {
        difficulty = button.dataset.difficulty;
        press(difficultyButtons, button);
      })
    );
    // Play opens How to play; only its continue button actually starts the game.
    startFlightBtn.addEventListener("click", () => {
      renderHowToPlay(control, mode, difficulty);
      modeSelectEl.style.display = "none";
      howPanelEl.classList.add("open");
      howContinueBtn.focus({ preventScroll: true });
    });
    howBackBtn.addEventListener("click", () => {
      howPanelEl.classList.remove("open");
      modeSelectEl.style.display = "block";
    });
    howContinueBtn.addEventListener(
      "click",
      () => {
        howPanelEl.classList.remove("open");
        resolve({ mode, motion: control === "motion", difficulty });
      },
      { once: true }
    );
  });
}

/** Opens the pause screen, listing the controls for the current input style. */
export function showPause(motion) {
  const rows = CONTROL_ROWS[motion ? "motion" : "keyboard"];
  fillControlList(pauseControlsEl, rows);
  pauseMenuEl.classList.add("open");
  pauseResumeBtn.focus({ preventScroll: true });
}

export function hidePause() {
  pauseMenuEl.classList.remove("open");
  // Nothing may keep focus: Space flaps, and it would also press a focused button.
  document.activeElement?.blur?.();
}

/** Shows whether the camera can currently see the player. */
export function setTracking(tracking) {
  if (trackingEl.classList.contains("lost") === !tracking && !trackingEl.hidden) return;
  trackingEl.hidden = false;
  trackingEl.classList.toggle("lost", !tracking);
  trackingTextEl.textContent = tracking ? "Camera tracking" : "Move back into view";
}

const twoDigits = (n) => String(n).padStart(2, "0");

/** Updates the "03/08 Sky petals" style counter; `pulse` gives it a little pop for a pickup. */
export function setProgress(done, total, label, { pulse = false, belowTimer = false } = {}) {
  progressCounterEl.hidden = false;
  progressCounterEl.classList.toggle("below-timer", belowTimer);
  progressCountEl.textContent = `${twoDigits(done)}/${twoDigits(total)}`;
  progressLabelEl.textContent = label;
  if (pulse) progressCounterEl.animate([{ transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
}

const screenWipeEl = document.getElementById("screen-wipe");
/** Full-screen fade used by the crash reset; `impact` switches to the ember flash. */
export function setScreenWipe(opacity, impact = false) {
  screenWipeEl.style.opacity = String(opacity);
  screenWipeEl.classList.toggle("impact", impact);
}

let toastTimer = null;
export function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

let lastMarkerText = "";
/**
 * Positions the guide marker. On-screen it floats above the petal; off-screen
 * it sits at the screen edge and becomes an arrow pointing the way.
 * @param {{x:number, y:number, onScreen:boolean}|null} marker - normalized -1..1 position, or null to hide
 * @param {number} [distance] - world units to the petal
 */
export function setGuideMarker(marker, distance = 0) {
  guideMarkerEl.hidden = !marker;
  if (!marker) return;
  const px = (marker.x + 1) * 0.5 * window.innerWidth;
  const py = (1 - marker.y) * 0.5 * window.innerHeight - (marker.onScreen ? 44 : 0);
  guideMarkerEl.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
  guideMarkerEl.classList.toggle("edge", !marker.onScreen);
  if (!marker.onScreen) {
    const degrees = (Math.atan2(marker.x * window.innerWidth, marker.y * window.innerHeight) * 180) / Math.PI;
    guidePointerEl.style.setProperty("--point", `${degrees}deg`);
  }
  const text = `${Math.round(distance / 10) * 10} m`; // whole tens: a smooth readout that isn't a blur of digits
  if (text !== lastMarkerText) {
    guideDistanceEl.textContent = text;
    lastMarkerText = text;
  }
}

export function showTimer(text) {
  timerEl.textContent = text;
  timerEl.style.display = "block";
}

export function hideTimer() {
  timerEl.style.display = "none";
}

/**
 * Shows the course-finished overlay with elapsed/best time, and resolves once
 * the player clicks "Fly Again" or "Change Mode".
 * @param {{elapsedText: string, bestText: string}} times
 * @returns {Promise<'flyAgain'|'changeMode'>}
 */
export function showCourseResult({ elapsedText, bestText }) {
  return new Promise((resolve) => {
    courseResultTimeEl.textContent = elapsedText;
    courseResultBestEl.textContent = bestText;
    courseResultEl.style.display = "block";
    function pick(choice) {
      courseResultEl.style.display = "none";
      flyAgainBtn.removeEventListener("click", onFlyAgain);
      changeModeBtn.removeEventListener("click", onChangeMode);
      resolve(choice);
    }
    function onFlyAgain() {
      pick("flyAgain");
    }
    function onChangeMode() {
      pick("changeMode");
    }
    flyAgainBtn.addEventListener("click", onFlyAgain);
    changeModeBtn.addEventListener("click", onChangeMode);
  });
}
