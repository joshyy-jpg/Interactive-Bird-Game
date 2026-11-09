// Time Trial obstacles: where they are, how they move, and hit detection. Pure
// functions only (no Three.js/DOM refs), so this is unit-testable in plain Node.
// obstacleModels.js draws them.
//
// Each obstacle is placed relative to a leg of the course, so moving a ring
// moves its obstacles with it. Leg N is the flight to CHECKPOINTS[N].

import { CHECKPOINTS, COURSE_START } from "./course.js";

export const OBSTACLE_CONSTANTS = {
  birdRadius: 1.5,
  thornRadius: 5, // hit size; the drawn spikes reach further, so near misses stay misses
  pillarRadius: 4,
  pillarClearance: 30, // pillars stand this far above the flight line
};

function legPoint(leg, along, side, lift = 0) {
  const from = leg === 0 ? COURSE_START : CHECKPOINTS[leg - 1];
  const to = CHECKPOINTS[leg];
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  const sideAxis = { x: dz / length, y: 0, z: -dx / length };
  return {
    x: from.x + dx * along + sideAxis.x * side,
    y: from.y + (to.y - from.y) * along + lift,
    z: from.z + dz * along + sideAxis.z * side,
    sideAxis,
  };
}

function pillar(leg, along, side, tier) {
  const { x, y, z } = legPoint(leg, along, side);
  return { kind: "pillar", tier, x, z, radius: OBSTACLE_CONSTANTS.pillarRadius, top: y + OBSTACLE_CONSTANTS.pillarClearance };
}

// A spiked crystal. `sway` swings it `amount` units either way across the
// flight line ("side") or up and down ("up") over `period` seconds.
function thorn(leg, along, side, { axis, amount, period, phase = 0, tier }) {
  const point = legPoint(leg, along, side);
  return {
    kind: "thorn",
    tier,
    x: point.x,
    y: point.y,
    z: point.z,
    radius: OBSTACLE_CONSTANTS.thornRadius,
    axis: axis === "side" ? point.sideAxis : { x: 0, y: 1, z: 0 },
    amount,
    period,
    phase,
  };
}

// Tier 1 appears on every difficulty, tier 2 on Normal and Hard, tier 3 on Hard only.
export const OBSTACLES = [
  // To ring 1: a harmless doorway that shows what obstacles look like.
  pillar(0, 0.72, -24, 1),
  pillar(0, 0.72, 24, 1),
  // To ring 2: a crystal bobbing through the flight line.
  thorn(1, 0.5, 0, { axis: "up", amount: 24, period: 6, tier: 2 }),
  pillar(1, 0.85, 22, 1),
  // To ring 3: climbing between two crystals.
  thorn(2, 0.35, 16, { axis: "up", amount: 10, period: 5, tier: 1 }),
  thorn(2, 0.7, -16, { axis: "up", amount: 10, period: 5, phase: 0.5, tier: 3 }),
  // To ring 4: a dive past two crystals sweeping across in turn.
  thorn(3, 0.5, 0, { axis: "side", amount: 28, period: 6, tier: 2 }),
  thorn(3, 0.72, 0, { axis: "side", amount: 28, period: 6, phase: 0.5, tier: 3 }),
  // To ring 5: a slalom between pillars, low over the water.
  pillar(4, 0.3, 14, 1),
  pillar(4, 0.52, -14, 2),
  pillar(4, 0.74, 14, 2),
  // To ring 6: under the floating island, through a guarded gap.
  thorn(5, 0.6, 0, { axis: "up", amount: 18, period: 5.5, tier: 2 }),
  pillar(5, 0.85, -20, 1),
  pillar(5, 0.85, 20, 1),
  // To ring 7: climbing again, past two drifting crystals.
  thorn(6, 0.4, 16, { axis: "side", amount: 12, period: 5, tier: 2 }),
  thorn(6, 0.75, -16, { axis: "side", amount: 12, period: 5, phase: 0.5, tier: 3 }),
  // To ring 8: the final dive through a pair of sweepers.
  thorn(7, 0.45, 0, { axis: "side", amount: 28, period: 5, phase: 0.25, tier: 2 }),
  thorn(7, 0.7, 0, { axis: "side", amount: 28, period: 5, phase: 0.75, tier: 3 }),
];

/** The obstacles a difficulty level uses (see difficulty.js). */
export function obstaclesFor(difficulty) {
  return OBSTACLES.filter((obstacle) => obstacle.tier <= difficulty.maxTier);
}

/** Where a crystal is at `clock` seconds. */
export function thornPosition(thornObstacle, clock) {
  const swing = Math.sin(2 * Math.PI * (clock / thornObstacle.period + thornObstacle.phase)) * thornObstacle.amount;
  return {
    x: thornObstacle.x + thornObstacle.axis.x * swing,
    y: thornObstacle.y + thornObstacle.axis.y * swing,
    z: thornObstacle.z + thornObstacle.axis.z * swing,
  };
}

/** The obstacle the bird is touching at `clock` seconds, or null. */
export function findObstacleHit(position, clock, obstacles = OBSTACLES) {
  const bird = OBSTACLE_CONSTANTS.birdRadius;
  for (const obstacle of obstacles) {
    if (obstacle.kind === "pillar") {
      const reach = Math.hypot(position.x - obstacle.x, position.z - obstacle.z);
      if (reach < obstacle.radius + bird && position.y < obstacle.top + bird) return obstacle;
    } else {
      const p = thornPosition(obstacle, clock);
      if (Math.hypot(position.x - p.x, position.y - p.y, position.z - p.z) < obstacle.radius + bird) return obstacle;
    }
  }
  return null;
}
