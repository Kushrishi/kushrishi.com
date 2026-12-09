import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Render once per input or resize. Nothing runs between interactions.
export async function openOptics(canvas, signal) {
  let renderer, env;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 100);
  const key = new THREE.DirectionalLight(0xfff1d6, 3);
  key.position.set(-4, 6, 3);
  scene.add(key, new THREE.HemisphereLight(0xd8f2ff, 0x67605c, 1.4));
  const observer = new ResizeObserver(render);
  let model;
  let azimuth = -30,
    elevation = 18,
    spacing = 100;
  let disposed = false;
  let parts = [];
  let viewWidth = 0,
    viewHeight = 0,
    dirty = true;
  function releaseModel(root) {
    const materials = new Set();
    root.traverse((n) => {
      n.geometry?.dispose();
      if (n.material) for (const m of [].concat(n.material)) materials.add(m);
    });
    for (const m of materials) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    signal.removeEventListener("abort", dispose);
    if (model) releaseModel(model);
    env?.dispose();
    renderer?.dispose();
  }
  function render() {
    if (disposed || !model) return;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const resized = width !== viewWidth || height !== viewHeight;
    if (!dirty && !resized) return;
    if (resized) {
      renderer.setSize(width, height, false);
      viewWidth = width;
      viewHeight = height;
    }
    const aspect = width / height;
    const a = THREE.MathUtils.degToRad(azimuth),
      e = THREE.MathUtils.degToRad(elevation);
    const distance = 14;
    camera.position.set(
      distance * Math.sin(a) * Math.cos(e),
      distance * Math.sin(e),
      distance * Math.cos(a) * Math.cos(e),
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    // Fit the projected assembly, including the extreme spacing and tilt positions.
    const bounds = new THREE.Box3().setFromObject(model).applyMatrix4(camera.matrixWorldInverse);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const halfHeight = .56 * Math.max(size.y, size.x / aspect);
    camera.left = center.x - halfHeight * aspect;
    camera.right = center.x + halfHeight * aspect;
    camera.top = center.y + halfHeight;
    camera.bottom = center.y - halfHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    dirty = false;
  }
  signal.addEventListener("abort", dispose, { once: true });
  try {
    const response = await fetch("/optics/observatory-optics.glb", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    });
    if (!response.ok) throw new Error("Model unavailable");
    const asset = await new GLTFLoader().parseAsync(
      await response.arrayBuffer(),
      "",
    );
    if (signal.aborted) {
      releaseModel(asset.scene);
      throw new Error("Closed");
    }
    model = asset.scene;
    // A closed or failed download must not allocate a graphics context.
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const sky = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    try {
      env = generator.fromScene(sky, 0.04);
    } finally {
      sky.dispose();
      generator.dispose();
    }
    scene.environment = env.texture;
    scene.environmentIntensity = 1.25;
    scene.add(model);
    parts = ["Iris", "Crown", "Flint", "Filter", "Barrel", "Sensor"]
      .map((name) => model.getObjectByName(name))
      .filter(Boolean)
      .map((node) => ({ node, x: node.position.x }));
    observer.observe(canvas);
    render();
    return {
      update(angle, pitch, separation) {
        if (azimuth === angle && elevation === pitch && spacing === separation) return;
        azimuth = angle;
        elevation = pitch;
        spacing = separation;
        for (const { node, x } of parts) node.position.x = (x * spacing) / 100;
        dirty = true;
        render();
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
