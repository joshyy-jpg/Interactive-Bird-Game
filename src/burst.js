import * as THREE from "three";

/**
 * A pool of small shapes thrown outward from a point, shared by the petal
 * pickup and the crash feathers. One burst plays at a time.
 * @returns {{fire: (point: {x:number,y:number,z:number}) => void, update: (dt: number) => void}}
 */
export function createBurst(parent, { geometry, color, count = 16, life = 0.9, speedMin = 14, speedMax = 36, size = 2.4, gravity = 12 }) {
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false, toneMapped: false }),
    count
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  parent.add(mesh);
  const parts = Array.from({ length: count }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    spin: new THREE.Euler(),
    spinRate: new THREE.Vector3(),
  }));
  let age = life;

  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  return {
    fire(point) {
      age = 0;
      mesh.visible = true;
      for (const part of parts) {
        part.position.set(point.x, point.y, point.z);
        part.velocity.randomDirection().multiplyScalar(speedMin + Math.random() * (speedMax - speedMin));
        part.spinRate.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
      }
    },
    update(dt) {
      if (age >= life) return;
      age += dt;
      const fade = Math.max(1 - age / life, 0);
      parts.forEach((part, i) => {
        part.velocity.y -= gravity * dt;
        part.position.addScaledVector(part.velocity, dt);
        part.spin.x += part.spinRate.x * dt;
        part.spin.y += part.spinRate.y * dt;
        part.spin.z += part.spinRate.z * dt;
        matrix.compose(part.position, quaternion.setFromEuler(part.spin), scale.setScalar(size * fade));
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (age >= life) mesh.visible = false;
    },
  };
}
