import * as THREE from "three";
import { createBurst } from "./burst.js";
import { createFeatherGeometry } from "./bird.js";

// What the reset after a crash looks like in the world: a burst of feathers on
// impact, then a golden aura around the bird and a ring of light expanding from
// the spot it reappears at.

const RING_LIFE = 0.75;

function createAuraTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, "rgba(255,226,150,0.6)");
  glow.addColorStop(0.45, "rgba(249,185,59,0.32)");
  glow.addColorStop(1, "rgba(249,185,59,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** @param {THREE.Scene} scene */
export function createRespawnEffects(scene) {
  const feathers = createBurst(scene, { geometry: createFeatherGeometry(), color: 0xfffaf0, count: 24, life: 0.85, speedMin: 9, speedMax: 30, size: 1.9, gravity: 16 });

  const aura = new THREE.Sprite(
    // Normal blending: added on top of the turquoise sea, gold turns green.
    new THREE.SpriteMaterial({ map: createAuraTexture(), transparent: true, depthWrite: false, fog: false })
  );
  aura.visible = false;
  scene.add(aura);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.93, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd06a, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })
  );
  ring.visible = false;
  scene.add(ring);
  let ringAge = RING_LIFE;

  return {
    crash(position) {
      feathers.fire(position);
    },
    arrive(position) {
      ringAge = 0;
      ring.position.set(position.x, position.y, position.z);
      ring.visible = true;
    },
    /** @param {string|null} phase - the current respawn phase */
    update(dt, position, camera, phase, time) {
      feathers.update(dt);
      aura.visible = phase === "rewind" || phase === "glide" || phase === "shield";
      if (aura.visible) {
        aura.position.set(position.x, position.y, position.z);
        aura.scale.setScalar(11 + Math.sin(time * 9) * 1.6);
        aura.material.opacity = phase === "shield" ? 0.4 : 0.8;
      }
      if (ringAge < RING_LIFE) {
        ringAge += dt;
        const f = Math.min(ringAge / RING_LIFE, 1);
        ring.scale.setScalar(3 + f * 32);
        ring.material.opacity = 1 - f;
        ring.quaternion.copy(camera.quaternion);
        if (f >= 1) ring.visible = false;
      }
    },
  };
}
