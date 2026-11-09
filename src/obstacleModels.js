import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { OBSTACLES, thornPosition } from "./obstacles.js";

// Draws the Time Trial obstacles from obstacles.js: spiked plum-and-ember
// crystals and dark ember-banded pillars. Dark and angular on purpose, so they
// read as danger against the pastel sky.

const PLUM = 0x3a2342;
const SLATE = 0x3b3145;
const EMBER = 0xee6a2f;

function paint(geometry, colorAt) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < p.count; i++) color.setHex(colorAt(p.getY(i))).toArray(colors, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute("uv");
  return g;
}

// A faceted core with a spike out of each of an icosahedron's 12 corners.
function createThornGeometry() {
  const pieces = [paint(new THREE.IcosahedronGeometry(0.66, 0), () => PLUM)];
  const corners = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  const seen = new Set();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  for (let i = 0; i < corners.count; i++) {
    direction.fromBufferAttribute(corners, i).normalize();
    const key = direction.toArray().map((v) => v.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const spike = paint(new THREE.ConeGeometry(0.26, 0.9, 4), (y) => (y > 0 ? EMBER : PLUM));
    spike.translate(0, 0.9, 0);
    spike.applyQuaternion(turn.setFromUnitVectors(up, direction));
    pieces.push(spike);
  }
  const merged = mergeGeometries(pieces, false);
  merged.computeVertexNormals();
  pieces.forEach((g) => g.dispose());
  return merged;
}

function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, "rgba(255,120,60,0.7)");
  glow.addColorStop(0.5, "rgba(238,90,50,0.22)");
  glow.addColorStop(1, "rgba(238,90,50,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPillar(obstacle, bodyMaterial, bandMaterial) {
  const group = new THREE.Group();
  const r = obstacle.radius;
  const h = obstacle.top;
  const shaft = paint(new THREE.CylinderGeometry(r * 0.9, r * 1.2, h, 6), () => SLATE);
  shaft.translate(0, h / 2, 0);
  const cap = paint(new THREE.ConeGeometry(r * 1.08, r * 1.9, 6), (y) => (y > 0 ? EMBER : SLATE));
  cap.translate(0, h + r * 0.95, 0);
  const body = mergeGeometries([shaft, cap], false);
  body.computeVertexNormals();
  shaft.dispose();
  cap.dispose();
  group.add(new THREE.Mesh(body, bodyMaterial));

  const bands = [];
  for (const fraction of [0.42, 0.68, 0.94]) {
    const band = new THREE.CylinderGeometry(r * 1.16, r * 1.16, 1.3, 6);
    band.translate(0, h * fraction, 0);
    bands.push(band);
  }
  const merged = mergeGeometries(bands, false);
  bands.forEach((g) => g.dispose());
  group.add(new THREE.Mesh(merged, bandMaterial));
  group.position.set(obstacle.x, 0, obstacle.z);
  return group;
}

/**
 * @param {THREE.Scene} scene
 * @param {object[]} [obstacles] - which obstacles to draw
 */
export function createObstacleField(scene, obstacles = OBSTACLES) {
  const root = new THREE.Group();
  root.name = "obstacles";
  scene.add(root);

  const thornGeometry = createThornGeometry();
  const thornMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, emissive: 0x5a1426, emissiveIntensity: 0.7 });
  const pillarMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  const bandMaterial = new THREE.MeshBasicMaterial({ color: EMBER, toneMapped: false });
  const glowMaterial = new THREE.SpriteMaterial({ map: createGlowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  const thorns = [];
  for (const obstacle of obstacles) {
    if (obstacle.kind === "pillar") {
      root.add(createPillar(obstacle, pillarMaterial, bandMaterial));
      continue;
    }
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(thornGeometry, thornMaterial);
    mesh.scale.setScalar(obstacle.radius);
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.setScalar(obstacle.radius * 5);
    group.add(glow, mesh);
    root.add(group);
    thorns.push({ obstacle, group, mesh });
  }

  return {
    /** Moves and spins the crystals to where they are at `clock` seconds. */
    update(clock) {
      for (const { obstacle, group, mesh } of thorns) {
        const p = thornPosition(obstacle, clock);
        group.position.set(p.x, p.y, p.z);
        mesh.rotation.set(clock * 0.5, clock * 0.8, 0);
      }
    },
  };
}
