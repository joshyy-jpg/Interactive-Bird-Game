import { slidesFor } from "./tutorialSlides.js";
import { ART } from "./tutorialArt.js";

// Runs the How to play slide deck.

const panelEl = document.getElementById("how-to-play");
const artEl = document.getElementById("how-art");
const stepEl = document.getElementById("how-step");
const titleEl = document.getElementById("how-title");
const textEl = document.getElementById("how-text");
const dotsEl = document.getElementById("how-dots");
const backBtn = document.getElementById("how-back");
const continueBtn = document.getElementById("how-continue");
const skipBtn = document.getElementById("how-skip");

/**
 * Opens the slides.
 * @param {object} opts
 * @param {"motion"|"keyboard"} opts.control
 * @param {"freeRoam"|"timeTrial"} opts.mode
 * @param {string} opts.difficulty
 * @param {string} opts.finalLabel - the button text on the last slide
 * @param {() => void} opts.onBack - leaving from the first slide
 * @param {() => void} opts.onDone - finished or skipped
 */
export function openTutorial({ control, mode, difficulty, finalLabel, onBack, onDone }) {
  const slides = slidesFor(control, mode, difficulty);
  const listeners = new AbortController();
  const { signal } = listeners;
  let index = 0;

  function close() {
    listeners.abort();
    panelEl.classList.remove("open");
    artEl.replaceChildren(); // stops the animations
  }

  function show(next) {
    index = next;
    const slide = slides[index];
    // Replacing the art restarts its animation. The strings are all from tutorialArt.js.
    artEl.innerHTML = ART[slide.art];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      artEl.querySelectorAll("svg").forEach((svg) => svg.pauseAnimations());
    }
    stepEl.textContent = `${index + 1} / ${slides.length}`;
    titleEl.textContent = slide.title;
    textEl.textContent = slide.text;
    backBtn.textContent = index === 0 ? "Menu" : "Back";
    continueBtn.textContent = index === slides.length - 1 ? finalLabel : "Next";
    [...dotsEl.children].forEach((dot, i) => dot.classList.toggle("active", i === index));
  }

  function goForward() {
    if (index === slides.length - 1) {
      close();
      onDone();
    } else {
      show(index + 1);
    }
  }

  function goBack() {
    if (index === 0) {
      close();
      onBack();
    } else {
      show(index - 1);
    }
  }

  dotsEl.replaceChildren(
    ...slides.map((slide, i) => {
      const dot = document.createElement("button");
      dot.setAttribute("aria-label", `Slide ${i + 1}: ${slide.title}`);
      dot.addEventListener("click", () => show(i), { signal });
      return dot;
    })
  );
  continueBtn.addEventListener("click", goForward, { signal });
  backBtn.addEventListener("click", goBack, { signal });
  skipBtn.addEventListener(
    "click",
    () => {
      close();
      onDone();
    },
    { signal }
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowRight") goForward();
      else if (e.key === "ArrowLeft") goBack();
    },
    { signal }
  );

  panelEl.classList.add("open");
  show(0);
  continueBtn.focus({ preventScroll: true });
}
