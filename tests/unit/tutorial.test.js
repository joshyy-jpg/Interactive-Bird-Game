import { test } from "node:test";
import assert from "node:assert/strict";
import { slidesFor } from "../../src/tutorialSlides.js";
import { ART } from "../../src/tutorialArt.js";
import { DIFFICULTIES } from "../../src/difficulty.js";

const every = [];
for (const control of ["motion", "keyboard"]) {
  for (const mode of ["freeRoam", "timeTrial"]) {
    for (const difficulty of Object.keys(DIFFICULTIES)) every.push({ control, mode, difficulty });
  }
}

test("every slide has a picture, a title and some text, with no repeats", () => {
  for (const { control, mode, difficulty } of every) {
    const slides = slidesFor(control, mode, difficulty);
    assert.equal(new Set(slides.map((s) => s.id)).size, slides.length);
    for (const slide of slides) {
      assert.ok(ART[slide.art], `no picture for ${slide.art}`);
      assert.ok(slide.title.length > 0 && slide.text.length > 0);
    }
  }
});

test("each camera motion gets its own slide with the silhouette doing it", () => {
  const slides = slidesFor("motion", "freeRoam", "normal");
  for (const pose of ["frame", "lean", "tip", "flap", "climb", "dive"]) {
    const slide = slides.find((s) => s.art === pose);
    assert.ok(slide, `no slide for ${pose}`);
    assert.ok(ART[slide.art].includes(`pose-${pose}`), `${pose} slide doesn't show that pose`);
  }
});

test("each keyboard control gets its own slide showing its keys, with no silhouette", () => {
  const slides = slidesFor("keyboard", "freeRoam", "normal");
  const expected = { keySteer: ["\u2190", "\u2192", "A", "D"], keyFlap: ["Space"], keyClimb: ["\u2191", "W"], keyDive: ["\u2193", "S"], keyPause: ["Esc"] };
  for (const [art, labels] of Object.entries(expected)) {
    assert.ok(slides.some((s) => s.art === art), `no slide for ${art}`);
    for (const label of labels) assert.ok(ART[art].includes(`>${label}</kbd>`), `${art} is missing ${label}`);
  }
  for (const slide of slides) assert.ok(!ART[slide.art].includes('class="person'), `${slide.id} shows a silhouette`);
});

test("the goal slides match the mode", () => {
  const free = slidesFor("motion", "freeRoam", "normal").map((s) => s.id);
  assert.ok(free.includes("petals"));
  assert.ok(!free.includes("rings") && !free.includes("obstacles"));
  const trial = slidesFor("motion", "timeTrial", "normal").map((s) => s.id);
  assert.ok(trial.includes("rings") && trial.includes("obstacles"));
  assert.ok(!trial.includes("petals"));
});

test("the rings slide tells the truth about missed rings on each difficulty", () => {
  const rings = (d) => slidesFor("motion", "timeTrial", d).find((s) => s.id === "rings").text;
  assert.match(rings("easy"), /brought back/);
  assert.match(rings("normal"), /brought back/);
  assert.match(rings("hard"), /fly back to it yourself/);
});

test("the slides end on flying tips, after the controls and goal", () => {
  for (const { control, mode, difficulty } of every) assert.equal(slidesFor(control, mode, difficulty).at(-1).id, "tips");
});
