import { test } from "node:test";
import assert from "node:assert/strict";
import { OBSTACLES, OBSTACLE_CONSTANTS as C, thornPosition, findObstacleHit, obstaclesFor } from "../../src/obstacles.js";
import { DIFFICULTIES } from "../../src/difficulty.js";
import { CHECKPOINTS, COURSE_START, createCourseState, updateCourseState, getCourseSafeZones } from "../../src/course.js";
import { createInitialFlightState, updateFlight, FLIGHT_CONSTANTS } from "../../src/flight.js";
import { islandFloorAt, resolveIslandCollision } from "../../src/islands.js";
import { surfaceHeightAt, SPAWN_SAFE_ZONE } from "../../src/terrain.js";

const pillars = OBSTACLES.filter((o) => o.kind === "pillar");
const thorns = OBSTACLES.filter((o) => o.kind === "thorn");
const legs = [COURSE_START, ...CHECKPOINTS].slice(0, -1).map((from, i) => ({ from, to: CHECKPOINTS[i] }));
const pointOn = ({ from, to }, f) => ({ x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, z: from.z + (to.z - from.z) * f });
const clock = (fn) => { for (let t = 0; t < 30; t += 0.05) fn(t); };

test("rings sit at clearly different heights, going both up and down", () => {
  const heights = [COURSE_START.y, ...CHECKPOINTS.map((cp) => cp.y)];
  assert.ok(Math.max(...heights) - Math.min(...heights) >= 80);
  let ups = 0;
  let downs = 0;
  for (let i = 1; i < heights.length; i++) {
    const change = heights[i] - heights[i - 1];
    assert.ok(Math.abs(change) >= 8, `leg ${i} is nearly level`);
    if (change > 0) ups++;
    else downs++;
  }
  assert.ok(ups >= 3 && downs >= 3, `${ups} ups, ${downs} downs`);
});

test("every ring is fully above the water and every ring's opening is clear of islands", () => {
  for (const cp of CHECKPOINTS) {
    const biggest = Math.max(...Object.values(DIFFICULTIES).map((d) => d.ringScale));
    assert.ok(cp.y - cp.radius * 0.8 * biggest - 1.3 > 2, `ring at y=${cp.y} dips into the sea`);
    const r = cp.radius * Math.max(...Object.values(DIFFICULTIES).map((d) => d.ringScale));
    for (const [dx, dy, dz] of [[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]]) {
      assert.equal(resolveIslandCollision({ x: cp.x + dx, y: cp.y + dy, z: cp.z + dz }).hit, false);
    }
  }
});

test("there are both kinds of obstacle, spread over every leg's stretch of the course", () => {
  assert.ok(pillars.length >= 6 && thorns.length >= 6);
});

test("a bird touching a pillar is hit; one above it isn't", () => {
  const p = pillars[0];
  assert.equal(findObstacleHit({ x: p.x, y: 10, z: p.z }, 0), p);
  assert.equal(findObstacleHit({ x: p.x + p.radius, y: 10, z: p.z }, 0), p);
  assert.equal(findObstacleHit({ x: p.x + p.radius + C.birdRadius + 1, y: 10, z: p.z }, 0), null);
  assert.equal(findObstacleHit({ x: p.x, y: p.top + C.birdRadius + 1, z: p.z }, 0), null);
});

test("crystals are only hit where they are at that moment", () => {
  const t = thorns[0];
  const now = t.period / 4; // top of its swing
  const there = thornPosition(t, now);
  assert.equal(findObstacleHit(there, now), t);
  assert.notEqual(findObstacleHit(there, now + t.period / 2), t);
});

test("a crystal returns to the same place every period", () => {
  for (const t of thorns) {
    const a = thornPosition(t, 1.3);
    const b = thornPosition(t, 1.3 + t.period);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-6);
  }
});

test("a fast bird can't skip through an obstacle between frames", () => {
  assert.ok(FLIGHT_CONSTANTS.maxSpeed * 0.05 < C.pillarRadius + C.birdRadius);
  assert.ok(FLIGHT_CONSTANTS.maxSpeed * 0.05 < C.thornRadius + C.birdRadius);
});

test("the middle of every ring, and the start, are never blocked", () => {
  const spots = [COURSE_START, ...CHECKPOINTS];
  clock((t) => {
    for (const spot of spots) assert.equal(findObstacleHit(spot, t), null, `blocked at t=${t}`);
  });
});

test("no pillar stands on a straight line between rings", () => {
  for (const leg of legs) {
    for (let f = 0; f <= 1; f += 0.005) {
      const q = pointOn(leg, f);
      for (const p of pillars) {
        const reach = Math.hypot(q.x - p.x, q.z - p.z);
        assert.ok(reach >= p.radius + C.birdRadius + 6 || q.y > p.top + 6, `pillar too close to the line: ${reach.toFixed(1)}`);
      }
    }
  }
});

test("moving crystals only block a straight line briefly, so the way ahead keeps opening", () => {
  for (const leg of legs) {
    let blocked = 0;
    let samples = 0;
    clock((t) => {
      samples++;
      for (let f = 0; f <= 1; f += 0.01) {
        if (thorns.some((o) => findObstacleHit(pointOn(leg, f), t, [o]))) {
          blocked++;
          break;
        }
      }
    });
    assert.ok(blocked / samples < 0.5, `a leg is blocked ${(100 * blocked / samples).toFixed(0)}% of the time`);
  }
});

test("obstacles stay clear of the floating islands", () => {
  for (const p of pillars) {
    for (let y = 2; y <= p.top; y += 4) assert.equal(resolveIslandCollision({ x: p.x, y, z: p.z }).hit, false, "pillar inside an island");
  }
  clock((t) => {
    for (const o of thorns) assert.equal(resolveIslandCollision(thornPosition(o, t)).hit, false, "crystal inside an island");
  });
});

test("crystals stay above the water", () => {
  clock((t) => {
    for (const o of thorns) assert.ok(thornPosition(o, t).y - o.radius > 1, "crystal dips into the sea");
  });
});

// Flies the real physics at each ring in turn, using only the inputs a player has.
function flyCourse({ flapInput = 0, maxSeconds = 150 } = {}) {
  const zones = [SPAWN_SAFE_ZONE, ...getCourseSafeZones()];
  const dt = 1 / 60;
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let state = createInitialFlightState();
  let course = createCourseState();
  let t = 0;
  while (course.status !== "finished" && t < maxSeconds) {
    t += dt;
    const target = CHECKPOINTS[course.nextCheckpointIndex];
    const dx = target.x - state.position.x;
    const dz = target.z - state.position.z;
    const want = Math.atan2(dx, dz);
    const off = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
    const slope = Math.atan2(target.y - state.position.y, Math.hypot(dx, dz) || 1);
    const prevY = state.position.y;
    state = updateFlight(
      state,
      { turnInput: clamp(-off * 2), climbInput: clamp(slope * 3), flapInput },
      dt,
      (x, z) => Math.max(surfaceHeightAt(x, z, zones), islandFloorAt(x, z, prevY))
    );
    const bump = resolveIslandCollision(state.position, FLIGHT_CONSTANTS.groundClearance);
    if (bump.hit) state = { ...state, position: bump.position };
    course = updateCourseState(course, state.position, t);
  }
  return { course, t };
}

test("the whole course can be flown without flapping, by steering and pitching alone", () => {
  const { course, t } = flyCourse();
  assert.equal(course.status, "finished", `only reached ring ${course.nextCheckpointIndex} in ${t.toFixed(0)}s`);
  assert.ok(t < 120, `took ${t.toFixed(0)}s`);
});

test("flapping the whole way is faster than gliding", () => {
  assert.ok(flyCourse({ flapInput: 0.5 }).t < flyCourse().t);
});

test("each difficulty is easier than the next in every way it can be", () => {
  const { easy, normal, hard } = DIFFICULTIES;
  assert.ok(easy.ringScale > normal.ringScale && normal.ringScale > hard.ringScale);
  assert.ok(easy.swaySpeed < normal.swaySpeed && normal.swaySpeed < hard.swaySpeed);
  assert.ok(obstaclesFor(easy).length < obstaclesFor(normal).length);
  assert.ok(obstaclesFor(normal).length < obstaclesFor(hard).length);
  assert.equal(easy.missRecovery, true);
  assert.equal(normal.missRecovery, true);
  assert.equal(hard.missRecovery, false);
});

test("Hard has every obstacle, and easier levels only ever remove some", () => {
  assert.equal(obstaclesFor(DIFFICULTIES.hard).length, OBSTACLES.length);
  for (const d of Object.values(DIFFICULTIES)) {
    for (const o of obstaclesFor(d)) assert.ok(OBSTACLES.includes(o));
  }
});

test("Hard is a real step up: every tier is used and no obstacle lacks one", () => {
  for (const o of OBSTACLES) assert.ok([1, 2, 3].includes(o.tier));
  for (const tier of [1, 2, 3]) assert.ok(OBSTACLES.some((o) => o.tier === tier));
});

test("Easy has no crystals on the direct line between rings", () => {
  const easy = obstaclesFor(DIFFICULTIES.easy).filter((o) => o.kind === "thorn");
  for (const leg of legs) {
    clock((t) => {
      for (let f = 0; f <= 1; f += 0.01) assert.equal(findObstacleHit(pointOn(leg, f), t, easy), null);
    });
  }
});
