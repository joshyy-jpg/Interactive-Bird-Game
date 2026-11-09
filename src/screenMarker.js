import * as THREE from "three";
import { edgeMarker } from "./petals.js";

const _point = new THREE.Vector3();

/**
 * Screen position for a guide marker pointing at a world point. Call after
 * rendering, so the camera's matrices are current.
 * @returns {{x:number, y:number, onScreen:boolean}} normalized -1..1 position
 */
export function markerFor(point, camera) {
  _point.set(point.x, point.y, point.z).applyMatrix4(camera.matrixWorldInverse);
  const behind = _point.z > 0;
  _point.applyMatrix4(camera.projectionMatrix);
  return edgeMarker(_point.x, _point.y, behind);
}
