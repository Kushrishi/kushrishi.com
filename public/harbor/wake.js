// An optional GPU water glint layer. The nautical chart and controls stay available on context loss.
import * as THREE from "../atlas/vendor/three.module.js";
export function wakeRenderer(base, onLoss) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const el = renderer.domElement;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  base.after(el);
  const geo = new THREE.BufferGeometry(),
    arr = new Float32Array(60 * 3);
  for (let i = 0; i < 60; i++) {
    arr[i * 3] = -17 - i * 0.48;
    arr[i * 3 + 1] = (i % 2 ? 1 : -1) * (2 + i * 0.13);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xe3fff7,
    size: 1.7,
    transparent: true,
    opacity: 0.85,
  });
  const cloud = new THREE.Points(geo, mat),
    scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(0, 1200, 0, 520, 0.1, 10);
  camera.position.z = 2;
  scene.add(cloud);
  const lost = (e) => {
    e.preventDefault();
    onLoss();
  };
  el.addEventListener("webglcontextlost", lost);
  return {
    paint(p, angle) {
      renderer.setSize(
        Math.min(1440, base.width),
        Math.min(624, base.height),
        false,
      );
      cloud.position.set(...p, 0);
      cloud.rotation.z = angle;
      renderer.render(scene, camera);
    },
    dispose() {
      el.removeEventListener("webglcontextlost", lost);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
