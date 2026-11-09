import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RESPAWN_CONSTANTS as C,
  startRespawn,
  advanceRespawn,
  isFlying,
  playerHasControl,
  canBeHit,
  wipeOpacity,
  isImpactFlash,
} from "../../src/respawn.js";
import { respawnPoint, createCourseState, CHECKPOINTS, COURSE_START } from "../../src/course.js";
import { createInitialFlightState } from "../../src/flight.js";

function play(step = 1 / 60) {
  const timeline = [];
  let r = startRespawn();
  let t = 0;
  while (r) {
    timeline.push({ ...r, at: t });
    r = advanceRespawn(r, step);
    t += step;
  }
  return { timeline, total: t };
}

test("the reset runs crash, rewind, glide, shield in order and then ends", () => {
  const phases = [...new Set(play().timeline.map((f) => f.phase))];
  assert.deepEqual(phases, ["crash", "rewind", "glide", "shield"]);
});

test("the reset takes the sum of its phases, at any frame rate", () => {
  const expected = C.crash + C.rewind + C.glide + C.shield;
  for (const step of [1 / 30, 1 / 60, 1 / 144, 0.05]) {
    assert.ok(Math.abs(play(step).total - expected) <= step * 1.5, `step ${step}: ${play(step).total}`);
  }
});

test("the bird can't be hit at any point in the reset, and can again afterward", () => {
  for (const frame of play().timeline) assert.equal(canBeHit(frame), false, frame.phase);
  assert.equal(canBeHit(null), true);
});

test("the bird flies itself during the grace period, and the player gets control back after it", () => {
  const control = (phase) => playerHasControl({ phase, t: 0 });
  assert.equal(control("crash"), false);
  assert.equal(control("rewind"), false);
  assert.equal(control("glide"), false);
  assert.equal(control("shield"), true);
  assert.equal(playerHasControl(null), true);
  assert.ok(C.glide >= 1, "the grace flight should last long enough to see");
});

test("normal flight is suspended only while tumbling and being moved back", () => {
  assert.equal(isFlying({ phase: "crash", t: 0 }), false);
  assert.equal(isFlying({ phase: "rewind", t: 0 }), false);
  assert.equal(isFlying({ phase: "glide", t: 0 }), true);
  assert.equal(isFlying({ phase: "shield", t: 0 }), true);
  assert.equal(isFlying(null), true);
});

test("the screen is fully covered at the moment the bird is moved", () => {
  assert.ok(wipeOpacity({ phase: "crash", t: C.crash - 1e-6 }) > 0.99);
  assert.ok(wipeOpacity({ phase: "rewind", t: 0 }) > 0.99);
  assert.ok(wipeOpacity({ phase: "rewind", t: C.rewind }) < 0.01);
  assert.equal(wipeOpacity({ phase: "glide", t: 0 }), 0);
  assert.equal(wipeOpacity(null), 0);
});

test("impact is marked by a brief flash that clears before the fade", () => {
  assert.equal(isImpactFlash({ phase: "crash", t: 0 }), true);
  assert.equal(isImpactFlash({ phase: "crash", t: C.impactFlash + 0.01 }), false);
  assert.ok(wipeOpacity({ phase: "crash", t: 0 }) > 0.5);
  assert.equal(wipeOpacity({ phase: "crash", t: C.impactFlash + 0.01 }), 0);
});

test("crashing before ring 1 goes back to the start, facing ring 1", () => {
  const spot = respawnPoint(createCourseState());
  assert.deepEqual({ x: spot.x, y: spot.y, z: spot.z }, COURSE_START);
  assert.ok(Math.abs(spot.heading - Math.atan2(CHECKPOINTS[0].x, CHECKPOINTS[0].z - COURSE_START.z)) < 1e-9);
  assert.deepEqual(COURSE_START, createInitialFlightState().position);
});

test("crashing later goes back to the last ring passed, facing the next one", () => {
  const spot = respawnPoint({ ...createCourseState(), nextCheckpointIndex: 3, status: "racing" });
  const from = CHECKPOINTS[2];
  const to = CHECKPOINTS[3];
  assert.deepEqual({ x: spot.x, y: spot.y, z: spot.z }, { x: from.x, y: from.y, z: from.z });
  assert.ok(Math.abs(spot.heading - Math.atan2(to.x - from.x, to.z - from.z)) < 1e-9);
});

test("a missed ring fades out without a crash, then runs the same protected flight", () => {
  let r = startRespawn("miss");
  assert.equal(r.phase, "fadeOut");
  assert.equal(isFlying(r), true, "the bird keeps flying as the screen fades");
  assert.equal(canBeHit(r), false);
  assert.equal(isImpactFlash(r), false);
  const phases = [];
  while (r) {
    if (phases.at(-1) !== r.phase) phases.push(r.phase);
    r = advanceRespawn(r, 1 / 60);
  }
  assert.deepEqual(phases, ["fadeOut", "rewind", "glide", "shield"]);
  assert.ok(wipeOpacity({ phase: "fadeOut", t: C.fadeOut - 1e-6 }) > 0.99, "fully faded by the time the bird moves");
});
