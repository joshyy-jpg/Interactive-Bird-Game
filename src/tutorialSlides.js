// The How to play slides: one control per slide, then the goal. Plain data, so
// it can be tested without a browser. tutorialArt.js holds each slide's picture
// and tutorial.js shows them.

import { CHECKPOINTS } from "./course.js";
import { DIFFICULTIES } from "./difficulty.js";

const CAMERA_SLIDES = [
  { id: "frame", art: "frame", title: "Get in frame", text: "Stand back so your head, shoulders and hips are all on camera. The gold dots are what the camera tracks." },
  { id: "lean", art: "lean", title: "Lean to steer", text: "Lean left or right and your bird banks that way. The further you lean, the sharper the turn." },
  { id: "tip", art: "tip", title: "Or tip your arms", text: "Hold your arms out and tip them like wings. Right hand low turns right, left hand low turns left." },
  { id: "flap", art: "flap", title: "Flap to speed up", text: "Flap your arms to gain speed and rise. Any rhythm works, but flapping uses stamina." },
  { id: "climb", art: "climb", title: "Arms up to climb", text: "Hold your arms up above your shoulders and your bird climbs." },
  { id: "dive", art: "dive", title: "Arms down to dive", text: "Keep your arms still at your sides to dive and build speed." },
  { id: "keys", art: "cameraKeys", title: "Handy keys", text: "Press C if the bird drifts on its own, H to see your camera view, and Esc to pause." },
];

const KEYBOARD_SLIDES = [
  { id: "steer", art: "keySteer", title: "Steer", text: "Use the left and right arrows, or A and D, to bank and turn." },
  { id: "flap", art: "keyFlap", title: "Flap to speed up", text: "Hold Space to gain speed and rise. Flapping uses stamina." },
  { id: "climb", art: "keyClimb", title: "Climb", text: "Hold the up arrow or W to climb." },
  { id: "dive", art: "keyDive", title: "Dive", text: "Hold the down arrow or S to dive and build speed." },
  { id: "pause", art: "keyPause", title: "Pause", text: "Press Esc to pause at any time." },
];

function goalSlides(mode, difficulty) {
  if (mode !== "timeTrial") {
    return [{ id: "petals", art: "petals", title: "Collect sky petals", text: "Follow the gold marker to 8 sky petals around the floating islands. Finish a set and a new one opens." }];
  }
  const missNote = DIFFICULTIES[difficulty].missRecovery
    ? "Miss a ring and you'll be brought back to try it again."
    : "On Hard, miss a ring and you'll have to fly back to it yourself.";
  return [
    { id: "rings", art: "rings", title: `Fly through ${CHECKPOINTS.length} rings`, text: `Go through the gold rings in order, climbing and diving to reach them. ${missNote}` },
    { id: "obstacles", art: "obstacles", title: "Dodge the obstacles", text: "Hit a spiked crystal or a pillar and you tumble back to your last ring, while the clock keeps running." },
  ];
}

const TIPS_SLIDE = {
  id: "tips",
  art: "tips",
  title: "Flying tips",
  text: "If you see the red Low stamina warning, glide to refill. Dive to build speed, then pull up for a big climb. Glowing wind streams give a boost.",
};

/**
 * @param {"motion"|"keyboard"} control
 * @param {"freeRoam"|"timeTrial"} mode
 * @param {string} difficulty - a key of DIFFICULTIES
 */
export function slidesFor(control, mode, difficulty) {
  return [...(control === "motion" ? CAMERA_SLIDES : KEYBOARD_SLIDES), ...goalSlides(mode, difficulty), TIPS_SLIDE];
}
