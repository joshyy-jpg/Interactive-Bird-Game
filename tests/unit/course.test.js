import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHECKPOINTS,
  COURSE_CONSTANTS,
  createCourseState,
  updateCourseState,
  resetCourseState,
  elapsedSeconds,
  getCourseSafeZones,
  shiftCourseStart,
  approachPoint,
  createMissTracker,
  updateMissTracker,
  MISS_CONSTANTS,
} from "../../src/course.js";
import { resolveIslandCollision } from "../../src/islands.js";
import { surfaceHeightAt } from "../../src/terrain.js";

test("a single crossing advances exactly one checkpoint, even if fed repeatedly", () => {
  let state = createCourseState();
  const cp0 = CHECKPOINTS[0];
  const posAtCp0 = { x: cp0.x, y: cp0.y, z: cp0.z };

  state = updateCourseState(state, posAtCp0, 10);
  state = updateCourseState(state, posAtCp0, 10.1);
  state = updateCourseState(state, posAtCp0, 10.2);

  assert.equal(state.nextCheckpointIndex, 1);
});

test("crossing the first checkpoint starts the timer", () => {
  let state = createCourseState();
  const cp0 = CHECKPOINTS[0];
  state = updateCourseState(state, { x: cp0.x, y: cp0.y, z: cp0.z }, 100);
  assert.equal(state.startTime, 100);
  assert.equal(state.status, "racing");
});

test("driving through every checkpoint in order finishes the course with correct elapsed time", () => {
  let state = createCourseState();
  let t = 0;
  for (const cp of CHECKPOINTS) {
    t += 5;
    state = updateCourseState(state, { x: cp.x, y: cp.y, z: cp.z }, t);
  }
  assert.equal(state.status, "finished");
  assert.equal(state.nextCheckpointIndex, CHECKPOINTS.length);
  const expectedElapsed = t - 5; // finishTime - startTime = last t - first t
  assert.ok(Math.abs(elapsedSeconds(state, t + 999) - expectedElapsed) < 1e-9);
});

test("checkpoints can't be skipped: being near a later checkpoint does nothing while an earlier one is still next", () => {
  let state = createCourseState();
  const cp2 = CHECKPOINTS[2];
  state = updateCourseState(state, { x: cp2.x, y: cp2.y, z: cp2.z }, 5);
  assert.equal(state.nextCheckpointIndex, 0, "should not have advanced past checkpoint 0");
  assert.equal(state.status, "idle");
});

test("being outside every checkpoint's radius changes nothing", () => {
  const state = createCourseState();
  const farAway = { x: 99999, y: 99999, z: 99999 };
  const after = updateCourseState(state, farAway, 5);
  assert.deepEqual(after, state);
});

test("resetCourseState returns a completely fresh state after partial or full progress", () => {
  let state = createCourseState();
  const cp0 = CHECKPOINTS[0];
  state = updateCourseState(state, { x: cp0.x, y: cp0.y, z: cp0.z }, 10);
  assert.equal(state.nextCheckpointIndex, 1);

  const reset = resetCourseState();
  assert.equal(reset.nextCheckpointIndex, 0);
  assert.equal(reset.status, "idle");
  assert.equal(reset.startTime, null);
  assert.equal(reset.finishTime, null);

  // And behaves exactly like a brand new run from here.
  const after = updateCourseState(reset, { x: cp0.x, y: cp0.y, z: cp0.z }, 500);
  assert.equal(after.startTime, 500);
});

test("elapsedSeconds is 0 before the course has started", () => {
  const state = createCourseState();
  assert.equal(elapsedSeconds(state, 12345), 0);
});

test("getCourseSafeZones covers every checkpoint with a wider, flat-target zone", () => {
  const zones = getCourseSafeZones();
  assert.equal(zones.length, CHECKPOINTS.length);
  zones.forEach((zone, i) => {
    assert.equal(zone.x, CHECKPOINTS[i].x);
    assert.equal(zone.z, CHECKPOINTS[i].z);
    assert.equal(zone.targetHeight, 0);
    assert.ok(zone.radius > CHECKPOINTS[i].radius);
    assert.equal(zone.radius, CHECKPOINTS[i].radius + COURSE_CONSTANTS.safeZoneMargin);
  });
});

test("time spent paused doesn't count against a running race", () => {
  const racing = { ...createCourseState(), status: "racing", startTime: 100 };
  const shifted = shiftCourseStart(racing, 30);
  assert.equal(elapsedSeconds(racing, 140), 40);
  assert.equal(elapsedSeconds(shifted, 170), 40);
  assert.equal(racing.startTime, 100, "must not mutate the original state");
});

test("pausing before the race starts or after it ends changes nothing", () => {
  const idle = createCourseState();
  assert.equal(shiftCourseStart(idle, 30), idle);
  const finished = { ...idle, status: "finished", startTime: 100, finishTime: 150 };
  assert.equal(shiftCourseStart(finished, 30), finished);
});

test("bigger rings on easier difficulties are easier to pass through", () => {
  const cp0 = CHECKPOINTS[0];
  const beside = { x: cp0.x + cp0.radius + 3, y: cp0.y, z: cp0.z };
  assert.equal(updateCourseState(createCourseState(), beside, 1).nextCheckpointIndex, 0);
  assert.equal(updateCourseState(createCourseState(), beside, 1, 1.5).nextCheckpointIndex, 1);
});

// Flies a straight line and reports where (if anywhere) a miss is declared.
function flyLine(ringIndex, from, to, steps = 400) {
  let tracker = createMissTracker();
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const p = { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, z: from.z + (to.z - from.z) * f };
    const watch = updateMissTracker(tracker, ringIndex, p);
    tracker = watch.tracker;
    if (watch.missed) return p;
  }
  return null;
}

test("flying past a ring counts as a miss soon after the overshoot", () => {
  const ring = CHECKPOINTS[2];
  const passing = 30; // beside it, outside the ring
  const where = flyLine(2, { x: ring.x + passing, y: ring.y, z: ring.z - 200 }, { x: ring.x + passing, y: ring.y, z: ring.z + 200 });
  assert.ok(where, "should have been declared a miss");
  assert.ok(where.z > ring.z, "only once it's past the ring");
  assert.ok(where.z < ring.z + 80, `declared late, at ${where.z - ring.z} past`);
});

test("flying over the top of a ring also counts as a miss", () => {
  const ring = CHECKPOINTS[2];
  assert.ok(flyLine(2, { x: ring.x, y: ring.y + 40, z: ring.z - 200 }, { x: ring.x, y: ring.y + 40, z: ring.z + 200 }));
});

test("flying toward a ring is never a miss, however far away you start", () => {
  const ring = CHECKPOINTS[2];
  assert.equal(flyLine(2, { x: ring.x, y: ring.y, z: ring.z - 900 }, { x: ring.x, y: ring.y, z: ring.z - 25 }), null);
});

test("the wide turn at the start of a leg isn't a miss, but flying off the wrong way is", () => {
  const ring = CHECKPOINTS[2];
  const start = { x: ring.x, y: ring.y, z: ring.z - 300 };
  const turnWide = { x: ring.x, y: ring.y, z: ring.z - 300 - MISS_CONSTANTS.offCourseMargin + 10 };
  assert.equal(flyLine(2, start, turnWide), null);
  assert.ok(flyLine(2, start, { x: ring.x, y: ring.y, z: ring.z - 900 }));
});

test("a new ring starts with a clean slate", () => {
  const ring = CHECKPOINTS[1];
  const near = updateMissTracker(createMissTracker(), 0, CHECKPOINTS[0]).tracker;
  const onNext = updateMissTracker(near, 1, { x: ring.x, y: ring.y, z: ring.z - 200 });
  assert.equal(onNext.tracker.closest, 200);
  assert.equal(onNext.missed, false);
});

test("another try starts in front of the ring, level with it and facing it", () => {
  CHECKPOINTS.forEach((ring, i) => {
    const spot = approachPoint({ ...createCourseState(), nextCheckpointIndex: i });
    assert.ok(Math.abs(Math.hypot(ring.x - spot.x, ring.z - spot.z) - MISS_CONSTANTS.approachBack) < 1e-6);
    assert.equal(spot.y, ring.y);
    const ahead = { x: spot.x + Math.sin(spot.heading) * MISS_CONSTANTS.approachBack, z: spot.z + Math.cos(spot.heading) * MISS_CONSTANTS.approachBack };
    assert.ok(Math.hypot(ahead.x - ring.x, ahead.z - ring.z) < 1e-6, "must point straight at the ring");
    assert.equal(resolveIslandCollision(spot).hit, false, `ring ${i} approach is inside an island`);
    assert.ok(spot.y > surfaceHeightAt(spot.x, spot.z) + 4, `ring ${i} approach is too low`);
  });
});
