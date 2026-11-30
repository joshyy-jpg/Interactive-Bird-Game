// The reset after hitting an obstacle, as a small timed sequence. Pure logic, so
// its timing and rules are unit-testable; main.js and respawnEffects.js act on it.
//
//   crash:  the bird tumbles out of control and the screen fades out
//   rewind: the screen fades back in with the bird at its last ring
//   fadeOut: instead of crash, for a missed ring: the bird flies on as the screen fades
//   glide:  the bird flies itself toward the next ring, can't be hit
//   shield: the player has control again, still can't be hit for a moment

export const RESPAWN_CONSTANTS = {
  crash: 0.55,
  fadeOut: 0.3,
  rewind: 0.45,
  glide: 1.6,
  shield: 1.1,
  glideSpeed: 22,
  glideFlap: 0.35,
  impactFlash: 0.18, // seconds of ember flash at the moment of impact
  fadeOutStart: 0.6, // fraction of the crash when the screen starts fading out
};

const NEXT_PHASE = { crash: "rewind", fadeOut: "rewind", rewind: "glide", glide: "shield", shield: null };

/** @param {"crash"|"miss"} [kind] */
export function startRespawn(kind = "crash") {
  return { phase: kind === "miss" ? "fadeOut" : "crash", t: 0 };
}

/** Advances the sequence; returns null once it has finished. */
export function advanceRespawn(respawn, dt) {
  const t = respawn.t + dt;
  const duration = RESPAWN_CONSTANTS[respawn.phase];
  if (t < duration) return { phase: respawn.phase, t };
  const phase = NEXT_PHASE[respawn.phase];
  return phase ? { phase, t: t - duration } : null;
}

/** False while the bird is tumbling or being moved back, when flight is suspended. */
export function isFlying(respawn) {
  return !respawn || respawn.phase === "fadeOut" || respawn.phase === "glide" || respawn.phase === "shield";
}

export function playerHasControl(respawn) {
  return !respawn || respawn.phase === "shield";
}

export function canBeHit(respawn) {
  return !respawn;
}

export function isImpactFlash(respawn) {
  return !!respawn && respawn.phase === "crash" && respawn.t < RESPAWN_CONSTANTS.impactFlash;
}

/** Full-screen fade: a short flash on impact, then out and back in around the move. */
export function wipeOpacity(respawn) {
  if (!respawn) return 0;
  const c = RESPAWN_CONSTANTS;
  if (respawn.phase === "rewind") return 1 - respawn.t / c.rewind;
  if (respawn.phase === "fadeOut") return respawn.t / c.fadeOut;
  if (respawn.phase !== "crash") return 0;
  if (respawn.t < c.impactFlash) return 0.75 * (1 - respawn.t / c.impactFlash);
  const start = c.crash * c.fadeOutStart;
  return respawn.t < start ? 0 : (respawn.t - start) / (c.crash - start);
}
