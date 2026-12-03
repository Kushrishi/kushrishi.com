import * as THREE from './vendor/three.module.js';

// A CPU renderer keeps the actual scene playable when a browser has no WebGL.
// Three still owns the geometry, projection, hit testing, and movement.
function createCanvasRenderer(canvas) {
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) throw new Error('This browser cannot create a graphics canvas.');
  let width = 1, height = 1, revision = 0;
  const cached = new Map(), styles = new Map();
  const viewProjection = new THREE.Matrix4(), projection = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
  const normal = new THREE.Vector3();
  const key = new THREE.Vector3(-7, 15, 10).normalize();
  const fill = new THREE.Vector3(8, 6, -9).normalize();
  const color = new THREE.Color(), emissive = new THREE.Color();
  function materialStyle(material, illumination) {
    const level = Math.round(illumination * 32);
    const id = `${material.id}:${level}`;
    if (styles.has(id)) return styles.get(id);
    color.copy(material.color || new THREE.Color(0xffffff)).convertLinearToSRGB();
    emissive.copy(material.emissive || new THREE.Color(0)).convertLinearToSRGB();
    const light = level / 32, glow = (material.emissiveIntensity || 0) * 0.15;
    const r = Math.min(255, Math.round((color.r * light + emissive.r * glow) * 255));
    const g = Math.min(255, Math.round((color.g * light + emissive.g * glow) * 255));
    const b = Math.min(255, Math.round((color.b * light + emissive.b * glow) * 255));
    const result = `rgb(${r},${g},${b})`;
    styles.set(id, result);
    return result;
  }
  function commandsFor(object) {
    const geo = object.geometry, material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (!geo?.attributes.position || !material || material.visible === false || material.isShadowMaterial) return [];
    const world = object.matrixWorld.elements;
    const prior = cached.get(object.id);
    if (prior && prior.revision === revision && prior.opacity === material.opacity && prior.matrix.every((value, i) => value === world[i])) return prior.commands;
    projection.multiplyMatrices(viewProjection, object.matrixWorld);
    normalMatrix.getNormalMatrix(object.matrixWorld);
    const m = projection.elements, n = normalMatrix.elements;
    const position = geo.attributes.position, normals = geo.attributes.normal, index = geo.index;
    const count = position.count;
    const projected = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const divisor = m[3] * x + m[7] * y + m[11] * z + m[15];
      projected[i * 3] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / divisor * 0.5 + 0.5) * width;
      projected[i * 3 + 1] = (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / divisor * 0.5) * height;
      projected[i * 3 + 2] = (m[2] * x + m[6] * y + m[10] * z + m[14]) / divisor;
    }
    const layer = object.userData.softwareLayer ?? (object.parent?.name === 'atlas-floor' ? -1 : 0);
    const commands = [];
    if (object.isLine) {
      const path = new Path2D();
      let depth = 0;
      for (let i = 0; i < count; i++) {
        if (!i) path.moveTo(projected[0], projected[1]); else path.lineTo(projected[i * 3], projected[i * 3 + 1]);
        depth += projected[i * 3 + 2];
      }
      if (object.isLineLoop) path.closePath();
      commands.push({ path, depth: depth / count, style: materialStyle(material, 1), opacity: material.opacity ?? 1, layer, line: true });
    } else if (object.isMesh) {
      const total = index ? index.count : count;
      for (let i = 0; i < total; i += 3) {
        const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
        const ax = projected[a * 3], ay = projected[a * 3 + 1], bx = projected[b * 3], by = projected[b * 3 + 1], cx = projected[c * 3], cy = projected[c * 3 + 1];
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(area) < 0.035 || (material.side !== THREE.DoubleSide && (material.side === THREE.BackSide ? area < 0 : area > 0))) continue;
        if (Math.max(ax, bx, cx) < 0 || Math.min(ax, bx, cx) > width || Math.max(ay, by, cy) < 0 || Math.min(ay, by, cy) > height) continue;
        let illumination = 1;
        if (!material.isMeshBasicMaterial && normals) {
          const nx = normals.getX(a) + normals.getX(b) + normals.getX(c);
          const ny = normals.getY(a) + normals.getY(b) + normals.getY(c);
          const nz = normals.getZ(a) + normals.getZ(b) + normals.getZ(c);
          normal.set(n[0] * nx + n[3] * ny + n[6] * nz, n[1] * nx + n[4] * ny + n[7] * nz, n[2] * nx + n[5] * ny + n[8] * nz).normalize();
          if (area > 0) normal.negate();
          illumination = 0.46 + Math.max(0, normal.dot(key)) * 0.47 + Math.max(0, normal.dot(fill)) * 0.21 + Math.max(0, normal.y) * 0.1;
        }
        const path = new Path2D(); path.moveTo(ax, ay); path.lineTo(bx, by); path.lineTo(cx, cy); path.closePath();
        commands.push({ path, depth: (projected[a * 3 + 2] + projected[b * 3 + 2] + projected[c * 3 + 2]) / 3, style: materialStyle(material, illumination), opacity: material.opacity ?? 1, layer, line: false });
      }
    }
    cached.set(object.id, { revision, matrix: Array.from(world), opacity: material.opacity, commands });
    return commands;
  }
  return {
    isSoftwareRenderer: true,
    shadowMap: { enabled: false, type: 0 },
    setClearColor() {},
    setPixelRatio() {},
    setSize(w, h) {
      width = Math.max(1, Math.round(w)); height = Math.max(1, Math.round(h));
      canvas.width = width; canvas.height = height;
      revision++; cached.clear();
    },
    render(scene, camera) {
      scene.updateMatrixWorld(); camera.updateMatrixWorld();
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const commands = [];
      scene.traverseVisible(object => { if (object.isMesh || object.isLine) commands.push(...commandsFor(object)); });
      commands.sort((a, b) => a.layer - b.layer || b.depth - a.depth);
      context.clearRect(0, 0, width, height);
      // A soft contact shadow gives the miniature weight without a GPU pass.
      context.save(); context.translate(width * 0.5, height * 0.63); context.scale(1, 0.26);
      const halo = context.createRadialGradient(0, 0, width * 0.1, 0, 0, width * 0.4);
      halo.addColorStop(0, 'rgba(0,0,0,0.24)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = halo; context.fillRect(-width * 0.42, -width * 0.42, width * 0.84, width * 0.84); context.restore();
      context.lineJoin = 'round';
      for (const command of commands) {
        context.globalAlpha = command.opacity;
        context.fillStyle = command.style; context.strokeStyle = command.style;
        if (command.line) { context.lineWidth = 1.3; context.stroke(command.path); }
        else {
          context.fill(command.path);
          if (command.opacity > 0.98) { context.lineWidth = 0.45; context.stroke(command.path); }
        }
      }
      context.globalAlpha = 1;
    },
    dispose() { cached.clear(); styles.clear(); context.clearRect(0, 0, width, height); },
  };
}

/** Original procedural research atlas. All objects are built from code. */
export function createWorld({ canvas, onSelect = () => {}, onReady = () => {}, onError = () => {}, onPosition = () => {}, reducedMotion = false } = {}) {
  const noop = () => {};
  const emptyAPI = { goTo: noop, reset: noop, setMotion: noop, setVisible: noop, dispose: noop };
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
  } catch (error) {
    try { renderer = createCanvasRenderer(canvas); }
    catch (fallbackError) { onError(fallbackError); return emptyAPI; }
  }
  const software = Boolean(renderer.isSoftwareRenderer);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 7, -7, 0.1, 100);
  camera.position.set(13, 13, 16);
  camera.lookAt(0, 0.6, 0);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const colors = { graphite: 0x151d2c, dark: 0x0a1422, deck: 0x253246, porcelain: 0xe6e9e7, silver: 0x899aa8, coral: 0xff8777, cyan: 0x64dcd7, lavender: 0xb4a5ff, amber: 0xf2c36d };
  const materials = new Set();
  const geometries = new Set();
  const createMaterial = (color, extras = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.67, metalness: 0.12, ...extras });
    materials.add(material);
    return material;
  };
  const mat = {
    graphite: createMaterial(colors.graphite),
    dark: createMaterial(colors.dark),
    deck: createMaterial(colors.deck, { roughness: 0.88 }),
    porcelain: createMaterial(colors.porcelain, { roughness: 0.43, metalness: 0.16 }),
    silver: createMaterial(colors.silver, { metalness: 0.65, roughness: 0.35 }),
    track: createMaterial(0x4f6377, { roughness: 0.8 }),
    coral: createMaterial(colors.coral, { emissive: colors.coral, emissiveIntensity: 0.15 }),
    cyan: createMaterial(colors.cyan, { emissive: colors.cyan, emissiveIntensity: 0.2 }),
    lavender: createMaterial(colors.lavender, { emissive: colors.lavender, emissiveIntensity: 0.23 }),
    amber: createMaterial(colors.amber, { emissive: colors.amber, emissiveIntensity: 0.15 }),
    glass: createMaterial(0x64dcd7, { transparent: true, opacity: 0.2, roughness: 0.32, depthWrite: false, side: THREE.DoubleSide }),
  };
  const cache = new Map();
  function geometry(key, factory) {
    if (!cache.has(key)) {
      const geo = factory();
      cache.set(key, geo);
      geometries.add(geo);
    }
    return cache.get(key);
  }
  const unitBox = geometry('box', () => new THREE.BoxGeometry(1, 1, 1));
  const unitSphere = geometry('sphere', () => new THREE.SphereGeometry(1, software ? 10 : 16, software ? 7 : 12));
  function mesh(geo, material, parent, position, shadow = true) {
    const result = new THREE.Mesh(geo, material);
    if (position) result.position.set(...position);
    result.castShadow = shadow;
    result.receiveShadow = true;
    parent.add(result);
    return result;
  }
  function box(parent, size, position, material = mat.porcelain, shadow = true) {
    const item = mesh(unitBox, material, parent, position, shadow);
    item.scale.set(...size);
    return item;
  }
  function sphere(parent, radius, position, material, shadow = true) {
    const item = mesh(unitSphere, material, parent, position, shadow);
    item.scale.setScalar(radius);
    return item;
  }
  function cylinder(parent, radiusTop, radiusBottom, height, position, material = mat.graphite, segments = 24, shadow = true) {
    if (software) segments = Math.min(segments, 14);
    return mesh(geometry(`c:${radiusTop}:${radiusBottom}:${height}:${segments}`, () => new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments)), material, parent, position, shadow);
  }
  function ring(parent, radius, tube, position, material, arc = Math.PI * 2) {
    return mesh(geometry(`t:${radius}:${tube}:${arc}`, () => new THREE.TorusGeometry(radius, tube, software ? 5 : 7, software ? 28 : 44, arc)), material, parent, position, false);
  }
  function lineBetween(parent, a, b, radius, material) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const item = cylinder(parent, radius, radius, direction.length(), start.clone().add(end).multiplyScalar(0.5).toArray(), material, 6, false);
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return item;
  }
  function roundedShape(width, depth, radius) {
    const x = -width / 2, z = -depth / 2;
    const s = new THREE.Shape();
    s.moveTo(x + radius, z);
    s.lineTo(x + width - radius, z);
    s.quadraticCurveTo(x + width, z, x + width, z + radius);
    s.lineTo(x + width, z + depth - radius);
    s.quadraticCurveTo(x + width, z + depth, x + width - radius, z + depth);
    s.lineTo(x + radius, z + depth);
    s.quadraticCurveTo(x, z + depth, x, z + depth - radius);
    s.lineTo(x, z + radius);
    s.quadraticCurveTo(x, z, x + radius, z);
    return s;
  }
  function slab(parent, width, depth, height, position, material, radius = 0.3) {
    const geo = geometry(`slab:${width}:${depth}:${height}:${radius}`, () => {
      const g = new THREE.ExtrudeGeometry(roundedShape(width, depth, radius), { depth: height, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: software ? 1 : 2, curveSegments: software ? 4 : 7, steps: 1 });
      g.rotateX(-Math.PI / 2);
      return g;
    });
    return mesh(geo, material, parent, position);
  }

  scene.add(new THREE.HemisphereLight(0xe7f2ff, 0x34415c, 2.35));
  const keyLight = new THREE.DirectionalLight(0xfff1df, 3.7);
  keyLight.position.set(-7, 15, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.1, far: 45 });
  keyLight.shadow.normalBias = 0.035;
  keyLight.shadow.bias = -0.0002;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xb6dbff, 2.25);
  fillLight.position.set(8, 6, -9);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xb4a5ff, 0.7);
  rimLight.position.set(-8, 3, -8);
  scene.add(rimLight);

  const island = new THREE.Group();
  island.name = 'atlas-floor';
  scene.add(island);
  slab(island, 13.4, 10.4, 0.65, [0, -0.7, 0], mat.dark, 0.85).userData.softwareLayer = -2;
  slab(island, 13.14, 10.14, 0.14, [0, -0.04, 0], mat.deck, 0.74).userData.softwareLayer = -2;
  slab(island, 10.7, 7.9, 0.28, [0, -0.94, 0], mat.graphite, 0.9).userData.softwareLayer = -2;
  // Architectural light strips.
  box(island, [7.5, 0.035, 0.035], [0, -0.31, 5.205], mat.cyan, false);
  box(island, [0.035, 0.035, 4.4], [6.705, -0.31, 0], mat.track, false);
  box(island, [0.035, 0.035, 4.4], [-6.705, -0.31, 0], mat.track, false);
  for (const x of [-5.9, 5.9]) {
    for (const z of [-4.5, 4.5]) {
      cylinder(island, 0.12, 0.12, 0.035, [x, 0.17, z], mat.silver, 12, false);
      box(island, [0.1, 0.015, 0.022], [x, 0.195, z], mat.dark, false);
    }
  }
  // A calm, open cross-shaped route joins all four exhibits.
  for (let z = -4.35; z <= 4.35; z += 0.74) {
    if (Math.abs(z) < 0.75) continue;
    box(island, [0.045, 0.012, 0.21], [-0.7, 0.125, z], mat.track, false);
    box(island, [0.045, 0.012, 0.21], [0.7, 0.125, z], mat.track, false);
  }
  for (let x = -5.5; x <= 5.5; x += 0.74) {
    if (Math.abs(x) < 0.95) continue;
    box(island, [0.21, 0.012, 0.045], [x, 0.125, -0.64], mat.track, false);
    box(island, [0.21, 0.012, 0.045], [x, 0.125, 0.64], mat.track, false);
  }
  const homeRing = ring(island, 0.62, 0.018, [0, 0.145, 0], mat.cyan);
  homeRing.rotation.x = -Math.PI / 2;

  const stationData = {
    capsule: { x: -3.55, z: -2.5, color: 'coral', labelY: 3.35 },
    truemargin: { x: 3.55, z: -2.5, color: 'cyan', labelY: 3.15 },
    mrf: { x: -3.55, z: 2.45, color: 'lavender', labelY: 3.08 },
    spatial: { x: 3.55, z: 2.45, color: 'amber', labelY: 3.05 },
  };
  const selectable = [], stations = {}, animated = [];
  for (const [id, data] of Object.entries(stationData)) {
    const group = new THREE.Group();
    group.position.set(data.x, 0, data.z);
    island.add(group);
    slab(group, 3.35, 3.2, 0.09, [0, 0.16, 0], mat.graphite, 0.35).userData.softwareLayer = -1;
    box(group, [1.15, 0.025, 0.035], [0, 0.292, 1.59], mat[data.color], false);
    const marker = ring(group, 0.105, 0.018, [-1.35, 0.29, 1.3], mat[data.color]);
    marker.rotation.x = -Math.PI / 2;
    stations[id] = { ...data, group, marker };
    selectable.push(group);
  }

  // CAPSULE REVIEW: a capsule camera on a cradle beside an image-review screen.
  // This schematic instrument represents capsule endoscopy, not an MRI scanner.
  {
    const g = stations.capsule.group;
    slab(g, 2.45, 1.45, 0.15, [0, 0.35, 0.35], mat.porcelain, 0.22);
    for (const x of [-0.65, 0.65]) {
      const cradle = ring(g, 0.42, 0.065, [x, 0.94, 0.43], mat.silver, Math.PI);
      cradle.rotation.y = Math.PI / 2;
      cradle.rotation.z = Math.PI;
      box(g, [0.14, 0.34, 0.62], [x, 0.67, 0.43], mat.silver);
    }
    const cameraBody = mesh(geometry('review-camera', () => new THREE.CapsuleGeometry(0.37, 1.05, software ? 5 : 8, software ? 14 : 24)), mat.porcelain, g, [-0.08, 1.19, 0.43]);
    cameraBody.rotation.z = Math.PI / 2;
    const seam = ring(g, 0.374, 0.022, [0.25, 1.19, 0.43], mat.silver);
    seam.rotation.y = Math.PI / 2;
    const face = cylinder(g, 0.303, 0.303, 0.12, [0.77, 1.19, 0.43], mat.dark, 24);
    face.rotation.z = Math.PI / 2;
    const glass = mesh(geometry('review-lens', () => new THREE.CircleGeometry(0.234, software ? 16 : 32)), mat.cyan, g, [0.837, 1.19, 0.43], false);
    glass.rotation.y = Math.PI / 2;
    const rim = ring(g, 0.265, 0.025, [0.845, 1.19, 0.43], mat.silver);
    rim.rotation.y = Math.PI / 2;
    sphere(g, 0.065, [0.85, 1.29, 0.49], mat.porcelain, false);
    box(g, [0.57, 0.025, 0.08], [-0.35, 1.552, 0.43], mat.coral, false);
    // A frame and thumbnail strip describe the software without implying results.
    box(g, [0.14, 0.8, 0.14], [-0.42, 1.14, -0.76], mat.silver);
    slab(g, 1.18, 0.58, 0.07, [-0.42, 0.51, -0.76], mat.graphite, 0.1);
    box(g, [2.1, 1.2, 0.12], [-0.42, 2.03, -0.82], mat.silver);
    box(g, [1.94, 1.04, 0.03], [-0.42, 2.03, -0.74], mat.dark, false);
    const sampleFrame = ring(g, 0.26, 0.045, [-0.65, 2.14, -0.71], mat.coral);
    sampleFrame.scale.x = 1.1;
    ring(g, 0.155, 0.022, [-0.65, 2.14, -0.69], mat.silver);
    for (let i = 0; i < 5; i++) box(g, [0.25, 0.14, 0.03], [-1.1 + i * 0.34, 1.68, -0.71], i === 2 ? mat.coral : mat.track, false);
    for (let i = 0; i < 3; i++) box(g, [0.45 - i * 0.07, 0.045, 0.025], [0.17, 2.26 - i * 0.14, -0.71], mat.track, false);
  }

  // TRUEMARGIN: an abstract stack of imaging sections with a highlighted contour.
  {
    const g = stations.truemargin.group;
    slab(g, 2.1, 2.05, 0.18, [0, 0.34, -0.1], mat.dark, 0.25);
    for (const [x, z] of [[-0.94, -0.98], [0.94, -0.98]]) {
      cylinder(g, 0.045, 0.065, 2.05, [x, 1.55, z], mat.silver, 10);
      sphere(g, 0.06, [x, 2.61, z], mat.cyan, false);
    }
    for (let i = 0; i < 4; i++) {
      const slice = new THREE.Group();
      slice.position.set(0, 0.76 + i * 0.43, -0.08);
      slice.rotation.y = -0.14 + i * 0.065;
      g.add(slice);
      box(slice, [1.85, 0.035, 1.6], [0, 0, 0], mat.glass, false);
      box(slice, [1.85, 0.025, 0.025], [0, 0, 0.8], mat.cyan, false);
      box(slice, [0.025, 0.025, 1.6], [-0.925, 0, 0], mat.track, false);
      const shape = new THREE.Shape();
      const points = [];
      const scale = 0.49 - Math.abs(i - 1.5) * 0.055;
      for (let j = 0; j <= 38; j++) {
        const angle = j / 38 * Math.PI * 2;
        const radius = scale * (1 + 0.15 * Math.sin(angle * 3 + i * 0.3) + 0.09 * Math.cos(angle * 5));
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius * 0.83;
        if (!j) shape.moveTo(x, z); else shape.lineTo(x, z);
        points.push(new THREE.Vector3(x * 1.16, 0.044, -z * 1.16));
      }
      const fillGeo = new THREE.ShapeGeometry(shape, 12); fillGeo.rotateX(-Math.PI / 2); geometries.add(fillGeo);
      const fill = mesh(fillGeo, i === 2 ? mat.porcelain : mat.cyan, slice, [0, 0.025, 0], false);
      fill.scale.setScalar(0.9);
      if (i === 2) {
        const contourGeo = new THREE.BufferGeometry().setFromPoints(points); geometries.add(contourGeo);
        const contourMat = new THREE.LineBasicMaterial({ color: colors.coral }); materials.add(contourMat);
        slice.add(new THREE.LineLoop(contourGeo, contourMat));
      }
    }
    box(g, [0.61, 0.06, 0.28], [0, 0.6, 1.09], mat.cyan, false);
    for (let i = 0; i < 3; i++) box(g, [0.045, 0.022, 0.1], [-0.15 + i * 0.15, 0.65, 1.09], mat.dark, false);
  }

  // MRF: paired saved-output panels, with changed cases connected between them.
  {
    const g = stations.mrf.group;
    slab(g, 2.55, 1.4, 0.17, [0, 0.35, 0.05], mat.dark, 0.24);
    for (const side of [-1, 1]) {
      const x = side * 0.71;
      box(g, [0.13, 1.65, 0.13], [x, 1.27, -0.16], mat.silver);
      box(g, [0.94, 1.6, 0.14], [x, 1.7, -0.18], mat.graphite);
      box(g, [0.82, 0.07, 0.018], [x, 2.38, -0.1], mat.lavender, false);
      for (let row = 0; row < 4; row++) {
        const y = 2.13 - row * 0.31;
        box(g, [0.26, 0.05, 0.018], [x - 0.2, y, -0.095], mat.silver, false);
        const changed = side > 0 && (row === 1 || row === 2);
        box(g, [0.22, 0.13, 0.025], [x + 0.19, y, -0.09], changed ? row === 1 ? mat.coral : mat.cyan : mat.lavender, false);
      }
    }
    for (const [row, material] of [[1, mat.coral], [2, mat.cyan]]) {
      const y = 2.13 - row * 0.31;
      lineBetween(g, [-0.2, y, -0.08], [0.2, y, -0.08], 0.018, material);
    }
    box(g, [1.7, 0.05, 0.4], [0, 0.63, 0.78], mat.silver, false);
    for (let i = 0; i < 3; i++) box(g, [0.35, 0.018, 0.045], [-0.52 + i * 0.52, 0.66, 0.78], mat.lavender, false);
  }

  // SPATIAL SYSTEMS: a terrain tile, compact antenna, and a satellite instrument.
  {
    const g = stations.spatial.group;
    slab(g, 2.3, 2.2, 0.13, [0, 0.33, -0.05], mat.dark, 0.23);
    const terrainGeo = new THREE.PlaneGeometry(2.1, 1.95, 11, 10);
    terrainGeo.rotateX(-Math.PI / 2);
    const positions = terrainGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      positions.setY(i, 0.06 + 0.25 * Math.exp(-((x + 0.1) ** 2 + (z + 0.2) ** 2) * 2.4) + 0.045 * Math.sin(x * 6 + z * 2));
    }
    terrainGeo.computeVertexNormals(); geometries.add(terrainGeo);
    const terrainMat = createMaterial(0x657a82, { flatShading: true, roughness: 0.95 });
    mesh(terrainGeo, terrainMat, g, [0, 0.49, -0.05]);
    cylinder(g, 0.11, 0.24, 0.2, [-0.46, 0.79, -0.22], mat.porcelain, 12);
    cylinder(g, 0.045, 0.065, 1.12, [-0.46, 1.41, -0.22], mat.silver, 12);
    const antenna = new THREE.Group();
    antenna.position.set(-0.46, 1.98, -0.22);
    antenna.rotation.x = -0.45; antenna.rotation.z = 0.28;
    g.add(antenna);
    const dishGeo = geometry('dish', () => new THREE.SphereGeometry(0.58, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
    const dish = mesh(dishGeo, mat.porcelain, antenna, [0, 0, 0]);
    dish.scale.y = 0.42;
    const lip = ring(antenna, 0.58, 0.021, [0, 0, 0], mat.amber); lip.rotation.x = Math.PI / 2;
    lineBetween(antenna, [-0.48, -0.02, 0], [0, 0.42, 0], 0.015, mat.silver);
    lineBetween(antenna, [0.48, -0.02, 0], [0, 0.42, 0], 0.015, mat.silver);
    sphere(antenna, 0.06, [0, 0.42, 0], mat.amber, false);
    const satellite = new THREE.Group(); satellite.position.set(0.69, 2.24, -0.32); satellite.rotation.set(0.16, 0.4, -0.25); g.add(satellite);
    box(satellite, [0.31, 0.33, 0.3], [0, 0, 0], mat.amber);
    for (const side of [-1, 1]) {
      box(satellite, [0.48, 0.035, 0.47], [side * 0.43, 0, 0], mat.dark);
      for (let i = 0; i < 3; i++) box(satellite, [0.11, 0.012, 0.39], [side * 0.43 - 0.13 + i * 0.13, 0.027, 0], mat.silver, false);
    }
    animated.push({ type: 'satellite', object: satellite, origin: 2.24 });
    for (const p of [[0.7, 0.64, 0.65], [0.2, 0.67, 0.91], [-0.48, 0.74, 0.56]]) {
      cylinder(g, 0.035, 0.035, 0.18, [p[0], p[1] + 0.07, p[2]], mat.amber, 8, false);
      sphere(g, 0.055, [p[0], p[1] + 0.18, p[2]], mat.amber, false);
    }
  }

  // All visible instrument children resolve to their containing station.
  for (const [id, data] of Object.entries(stations)) data.group.traverse(object => { object.userData.stationId = id; });

  const probe = new THREE.Group();
  probe.position.set(0, 0.64, 0);
  island.add(probe);
  const body = mesh(geometry('probe-body', () => new THREE.CapsuleGeometry(0.265, 0.58, 8, 20)), mat.porcelain, probe, [0, 0, 0]);
  body.rotation.x = Math.PI / 2;
  const front = cylinder(probe, 0.21, 0.21, 0.09, [0, 0, 0.43], mat.graphite, 24);
  front.rotation.x = Math.PI / 2;
  const lens = mesh(geometry('lens', () => new THREE.CircleGeometry(0.156, 28)), mat.cyan, probe, [0, 0, 0.485], false);
  ring(probe, 0.188, 0.021, [0, 0, 0.49], mat.silver);
  sphere(probe, 0.046, [0.063, 0.058, 0.495], mat.porcelain, false);
  box(probe, [0.16, 0.035, 0.41], [0, 0.263, -0.09], mat.coral, false);
  for (const side of [-1, 1]) {
    const fin = box(probe, [0.17, 0.05, 0.34], [side * 0.3, -0.1, -0.1], mat.silver);
    fin.rotation.z = side * 0.16;
    box(probe, [0.03, 0.036, 0.18], [side * 0.39, -0.094, -0.08], mat.cyan, false);
  }
  ring(probe, 0.14, 0.028, [0, 0, -0.49], mat.coral);
  const probeShadowMaterial = new THREE.MeshBasicMaterial({ color: 0x07101b, transparent: true, opacity: 0.3, depthWrite: false }); materials.add(probeShadowMaterial);
  const probeShadow = mesh(geometry('probe-shadow', () => new THREE.CircleGeometry(0.5, 32)), probeShadowMaterial, island, [0, 0.13, 0], false);
  probeShadow.rotation.x = -Math.PI / 2; probeShadow.scale.set(0.82, 1.22, 1);

  const shadowMaterial = new THREE.ShadowMaterial({ opacity: 0.16 }); materials.add(shadowMaterial);
  const shadowPlane = mesh(geometry('shadow-plane', () => new THREE.PlaneGeometry(60, 60)), shadowMaterial, scene, [0, -1.04, 0], false);
  shadowPlane.rotation.x = -Math.PI / 2;

  let disposed = false, failed = false, motion = !reducedMotion, visible = true;
  let width = 1, height = 1, raf = 0, lastTime = performance.now(), elapsed = 0, target = null;
  let hovered = null, down = null, needsProjection = true, readySent = false;
  const pressed = new Set(), raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16);
  const groundHit = new THREE.Vector3(), projected = new THREE.Vector3();
  const forward = new THREE.Vector2(-camera.position.x, -camera.position.z).normalize();
  const right = new THREE.Vector2(-forward.y, forward.x);

  function requestFrame() {
    if (!raf && visible && !document.hidden && !disposed && !failed) raf = requestAnimationFrame(frame);
  }
  function reportError(error) {
    if (failed || disposed) return;
    failed = true;
    cancelAnimationFrame(raf);
    onError(error instanceof Error ? error : new Error(String(error)));
  }
  function resize() {
    if (disposed || failed) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, canvas.clientWidth || rect.width || 800);
    height = Math.max(1, canvas.clientHeight || rect.height || 600);
    const aspect = width / height;
    const viewHeight = Math.max(12.35, 18.35 / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.5 : 2));
    renderer.setSize(width, height, false);
    needsProjection = true;
    requestFrame();
  }
  function projectLabels() {
    const output = {};
    for (const [id, data] of Object.entries(stations)) {
      projected.set(data.x, data.labelY, data.z).project(camera);
      output[id] = { x: (projected.x * 0.5 + 0.5) * width, y: (-projected.y * 0.5 + 0.5) * height, visible: projected.z >= -1 && projected.z <= 1 && Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1 };
    }
    onPosition(output);
    needsProjection = false;
  }
  function safePosition(x, z) {
    x = THREE.MathUtils.clamp(x, -6.0, 6.0);
    z = THREE.MathUtils.clamp(z, -4.55, 4.55);
    for (const data of Object.values(stations)) {
      const dx = x - data.x, dz = z - data.z;
      const distance = Math.hypot(dx, dz), radius = 1.32;
      if (distance < radius) {
        const angle = distance < 0.001 ? Math.atan2(-data.z, -data.x) : Math.atan2(dz, dx);
        x = data.x + Math.cos(angle) * radius;
        z = data.z + Math.sin(angle) * radius;
      }
    }
    return { x, z };
  }
  function goTo(id) {
    const data = stations[id];
    if (!data || disposed) return;
    target = { x: data.x * 0.52, z: data.z * 0.7 };
    if (!motion) {
      probe.rotation.y = Math.atan2(data.x - target.x, data.z - target.z);
      probe.position.x = target.x; probe.position.z = target.z;
      target = null;
    }
    requestFrame();
  }
  function reset() {
    target = null; pressed.clear();
    probe.position.set(0, 0.64, 0); probe.rotation.set(0, 0, 0);
    requestFrame();
  }
  function setMotion(enabled) {
    motion = Boolean(enabled);
    if (!motion) {
      if (target) {
        probe.position.x = target.x;
        probe.position.z = target.z;
        target = null;
      }
      probe.position.y = 0.64;
      for (const item of animated) {
        if (item.type === 'satellite') item.object.position.y = item.origin;
      }
    }
    requestFrame();
  }
  function setVisible(enabled) {
    visible = Boolean(enabled);
    if (!visible) { cancelAnimationFrame(raf); raf = 0; pressed.clear(); }
    else { lastTime = performance.now(); requestFrame(); }
  }
  function setRay(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / Math.max(1, rect.width) * 2 - 1, -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }
  function hitStation() {
    const hits = raycaster.intersectObjects(selectable, true);
    return hits.length ? hits[0].object.userData.stationId : null;
  }
  function pointerDown(event) {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    down = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  }
  function pointerMove(event) {
    if (disposed || failed || event.pointerType === 'touch') return;
    setRay(event);
    const before = hovered;
    hovered = hitStation();
    canvas.style.cursor = hovered ? 'pointer' : 'crosshair';
    if (hovered !== before) requestFrame();
  }
  function pointerUp(event) {
    if (!down || down.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    down = null;
    if (distance > 9 || disposed || failed) return;
    canvas.focus({ preventScroll: true });
    setRay(event);
    const id = hitStation();
    if (id) {
      goTo(id);
      onSelect(id);
      return;
    }
    if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
      if (Math.abs(groundHit.x) < 6.35 && Math.abs(groundHit.z) < 4.9) {
        target = safePosition(groundHit.x, groundHit.z);
        if (!motion) { probe.position.x = target.x; probe.position.z = target.z; target = null; }
        requestFrame();
      }
    }
  }
  function pointerLeave() { hovered = null; down = null; canvas.style.cursor = 'default'; requestFrame(); }
  function keyboardDown(event) {
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(key)) {
      event.preventDefault(); pressed.add(key); target = null; requestFrame();
    } else if (key === 'enter') {
      event.preventDefault();
      let nearest = null, distance = Infinity;
      for (const [id, data] of Object.entries(stations)) {
        const d = Math.hypot(probe.position.x - data.x, probe.position.z - data.z);
        if (d < distance) { nearest = id; distance = d; }
      }
      if (nearest && distance < 2.65 && !event.repeat) onSelect(nearest);
    } else if (key === 'r' && !event.repeat) { event.preventDefault(); reset(); }
    else if (key === 'escape') { pressed.clear(); canvas.blur(); }
  }
  function keyboardUp(event) { pressed.delete(event.key.toLowerCase()); }
  function blur() { pressed.clear(); down = null; }
  function visibilityChange() {
    pressed.clear();
    cancelAnimationFrame(raf);
    raf = 0;
    if (!document.hidden && !disposed && !failed) { lastTime = performance.now(); requestFrame(); }
  }
  function contextLost(event) { event.preventDefault(); reportError(new Error('The 3D view paused because the graphics context was lost. The portfolio remains available below.')); }

  function moveProbe(dt) {
    let dx = 0, dz = 0;
    const up = pressed.has('w') || pressed.has('arrowup');
    const backward = pressed.has('s') || pressed.has('arrowdown');
    const left = pressed.has('a') || pressed.has('arrowleft');
    const rightKey = pressed.has('d') || pressed.has('arrowright');
    if (up || backward || left || rightKey) {
      const f = Number(up) - Number(backward), r = Number(rightKey) - Number(left);
      dx = forward.x * f + right.x * r; dz = forward.y * f + right.y * r;
      const length = Math.hypot(dx, dz);
      if (length) { dx = dx / length * dt * 3.5; dz = dz / length * dt * 3.5; }
    } else if (target) {
      const vx = target.x - probe.position.x, vz = target.z - probe.position.z, distance = Math.hypot(vx, vz);
      if (distance < 0.035) target = null;
      else {
        const step = Math.min(distance, dt * Math.min(3.35, distance * 4 + 0.3));
        dx = vx / distance * step; dz = vz / distance * step;
      }
    }
    if (dx || dz) {
      const next = safePosition(probe.position.x + dx, probe.position.z + dz);
      probe.position.x = next.x; probe.position.z = next.z;
      const angle = Math.atan2(dx, dz);
      const difference = Math.atan2(Math.sin(angle - probe.rotation.y), Math.cos(angle - probe.rotation.y));
      probe.rotation.y += difference * (motion ? Math.min(1, dt * 10) : 1);
    }
    probe.position.y = motion ? 0.64 + Math.sin(elapsed * 2.4) * 0.022 : 0.64;
    probeShadow.position.x = probe.position.x; probeShadow.position.z = probe.position.z;
    probeShadow.rotation.z = -probe.rotation.y;
  }
  function frame(now) {
    raf = 0;
    if (disposed || failed || !visible || document.hidden) return;
    if (software && readySent && now - lastTime < 1000 / 24) { requestFrame(); return; }
    const dt = Math.min(0.045, Math.max(0, (now - lastTime) / 1000)); lastTime = now; elapsed += dt;
    moveProbe(dt);
    if (motion) {
      for (const item of animated) {
        if (item.type === 'satellite') { item.object.position.y = item.origin + Math.sin(elapsed * 0.7) * 0.055; item.object.rotation.y = 0.4 + Math.sin(elapsed * 0.3) * 0.1; }
      }
    }
    for (const [id, data] of Object.entries(stations)) {
      const scale = hovered === id ? 1.4 : 1;
      data.marker.scale.setScalar(scale);
    }
    try {
      renderer.render(scene, camera);
      if (needsProjection) projectLabels();
      if (!readySent) { readySent = true; onReady({ renderer: software ? 'canvas' : 'webgl' }); }
    } catch (error) { reportError(error); return; }
    if (motion || target || pressed.size) requestFrame();
  }
  const originalTabIndex = canvas.getAttribute('tabindex');
  if (canvas.tabIndex < 0) canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointerleave', pointerLeave);
  canvas.addEventListener('pointercancel', pointerLeave);
  canvas.addEventListener('keydown', keyboardDown);
  canvas.addEventListener('blur', blur);
  canvas.addEventListener('webglcontextlost', contextLost);
  window.addEventListener('keyup', keyboardUp);
  window.addEventListener('blur', blur);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', visibilityChange);
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  function dispose() {
    if (disposed) return;
    disposed = true; cancelAnimationFrame(raf); observer?.disconnect();
    canvas.removeEventListener('pointerdown', pointerDown); canvas.removeEventListener('pointermove', pointerMove);
    canvas.removeEventListener('pointerup', pointerUp); canvas.removeEventListener('pointerleave', pointerLeave); canvas.removeEventListener('pointercancel', pointerLeave);
    canvas.removeEventListener('keydown', keyboardDown); canvas.removeEventListener('blur', blur); canvas.removeEventListener('webglcontextlost', contextLost);
    window.removeEventListener('keyup', keyboardUp); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', visibilityChange);
    if (originalTabIndex === null) canvas.removeAttribute('tabindex'); else canvas.setAttribute('tabindex', originalTabIndex);
    for (const geo of geometries) geo.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
  }
  resize();
  requestFrame();
  return { goTo, reset, setMotion, setVisible, dispose };
}
