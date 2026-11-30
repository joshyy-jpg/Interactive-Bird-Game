// Time Trial course: a fixed, hand-authored sequence of checkpoints, plus pure
// progress/timer logic. No Three.js/DOM refs, so this is unit-testable in
// plain Node — same philosophy as flight.js/controls.js/terrain.js.
//
// Checkpoint coordinates are authored WITHOUT ever calling terrain.heightAt —
// that's the payoff of terrain.js's safe-zone mechanism (see getCourseSafeZones
// below): registering each checkpoint as a safe zone guarantees the terrain is
// flat there regardless of the procedural seed, so a course can be laid out by
// hand with confidence it will never be buried by a random mountain.

export const COURSE_CONSTANTS = {
  checkpointRadius: 18, // generous — leaning/arm controls are imprecise
  safeZoneMargin: 37, // terrain flattens out to (checkpointRadius + this)
};

// Where the race begins, and where a bird that crashes before ring 1 goes back to.
export const COURSE_START = { x: 0, y: 30, z: 0 };

// A loop around the origin that climbs and dives: every leg changes height, so
// the player has to manage altitude as well as steer. Ring 6 hangs beneath a
// floating island. Heights are kept to about a 13-degree slope, which holding
// "up" alone can manage (see the autopilot test in tests/unit/obstacles.test.js).
export const CHECKPOINTS = [
  { x: 0, z: 150, y: 38, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: 180, z: 320, y: 78, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: 380, z: 280, y: 124, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: 480, z: 80, y: 70, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: 380, z: -120, y: 26, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: 150, z: -220, y: 50, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: -100, z: -120, y: 112, radius: COURSE_CONSTANTS.checkpointRadius },
  { x: -150, z: 80, y: 46, radius: COURSE_CONSTANTS.checkpointRadius },
];

/** Terrain safe zones for every checkpoint (see terrain.js's heightAt). */
export function getCourseSafeZones() {
  return CHECKPOINTS.map((cp) => ({
    x: cp.x,
    z: cp.z,
    radius: cp.radius + COURSE_CONSTANTS.safeZoneMargin,
    targetHeight: 0,
  }));
}

export const MISS_CONSTANTS = {
  nearDistance: 70, // this close counts as having reached the ring's area
  overshootMargin: 40, // flying this far back out after getting near is a miss
  offCourseMargin: 130, // never got near: this much further away than your best
  approachBack: 80, // another try starts this far in front of the ring
};

export function createCourseState() {
  return {
    nextCheckpointIndex: 0,
    status: "idle", // 'idle' | 'racing' | 'finished'
    startTime: null,
    finishTime: null,
  };
}

/**
 * Advances course state if the bird has reached its NEXT checkpoint (and only
 * that one — checkpoints can't be skipped by flying near a later one first).
 * @param {object} state - from createCourseState()
 * @param {{x:number,y:number,z:number}} birdPos
 * @param {number} nowSeconds - current time (e.g. performance.now()/1000)
 * @param {number} [ringScale] - difficulty's ring size multiplier (see difficulty.js)
 * @returns {object} new state (unchanged reference if nothing happened)
 */
export function updateCourseState(state, birdPos, nowSeconds, ringScale = 1) {
  if (state.status === "finished") return state;

  const target = CHECKPOINTS[state.nextCheckpointIndex];
  const d = Math.hypot(birdPos.x - target.x, birdPos.y - target.y, birdPos.z - target.z);
  if (d > target.radius * ringScale) return state;

  const isFirst = state.nextCheckpointIndex === 0;
  const isLast = state.nextCheckpointIndex === CHECKPOINTS.length - 1;

  return {
    ...state,
    nextCheckpointIndex: state.nextCheckpointIndex + 1,
    status: isLast ? "finished" : "racing",
    startTime: isFirst ? nowSeconds : state.startTime,
    finishTime: isLast ? nowSeconds : state.finishTime,
  };
}

export function resetCourseState() {
  return createCourseState();
}

/**
 * Where a crashed bird goes back to: the last ring it passed (or the start),
 * facing the ring it still has to reach.
 * @returns {{x:number, y:number, z:number, heading:number}}
 */
export function respawnPoint(state) {
  const next = Math.min(state.nextCheckpointIndex, CHECKPOINTS.length - 1);
  const from = next > 0 ? CHECKPOINTS[next - 1] : COURSE_START;
  const to = CHECKPOINTS[next];
  return { x: from.x, y: from.y, z: from.z, heading: Math.atan2(to.x - from.x, to.z - from.z) };
}

/**
 * A spot in front of the next ring, level with it and facing it, for another
 * try after missing it.
 * @returns {{x:number, y:number, z:number, heading:number}}
 */
export function approachPoint(state) {
  const next = Math.min(state.nextCheckpointIndex, CHECKPOINTS.length - 1);
  const from = next > 0 ? CHECKPOINTS[next - 1] : COURSE_START;
  const to = CHECKPOINTS[next];
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  const back = MISS_CONSTANTS.approachBack;
  return { x: to.x - (dx / length) * back, y: to.y, z: to.z - (dz / length) * back, heading: Math.atan2(dx, dz) };
}

export function createMissTracker() {
  return { ringIndex: -1, closest: Infinity };
}

/**
 * Notices when the bird has missed the next ring: it got near and is now flying
 * away (a short overshoot is enough), or it has wandered far off course without
 * ever getting near. The much larger off-course margin leaves room for the wide
 * turn needed at the start of a leg.
 * @returns {{tracker: object, missed: boolean}}
 */
export function updateMissTracker(tracker, ringIndex, position) {
  const ring = CHECKPOINTS[ringIndex];
  const distance = Math.hypot(position.x - ring.x, position.y - ring.y, position.z - ring.z);
  const closest = tracker.ringIndex === ringIndex ? Math.min(tracker.closest, distance) : distance;
  const c = MISS_CONSTANTS;
  const margin = closest < c.nearDistance ? c.overshootMargin : c.offCourseMargin;
  return { tracker: { ringIndex, closest }, missed: distance > closest + margin };
}

/** Moves a running race's start forward, so time spent paused isn't counted. */
export function shiftCourseStart(state, seconds) {
  if (state.startTime == null || state.status === "finished") return state;
  return { ...state, startTime: state.startTime + seconds };
}

/** Seconds elapsed so far (live while racing, frozen once finished). */
export function elapsedSeconds(state, nowSeconds) {
  if (state.startTime == null) return 0;
  const end = state.status === "finished" ? state.finishTime : nowSeconds;
  return end - state.startTime;
}
