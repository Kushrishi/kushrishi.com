import { waterNetwork } from "../harbor/navigation.mjs";

// Still artwork, navigation overlay and dock coordinates share the 1200 × 520 chart.
export function createWorld({
  canvas,
  chart,
  reducedMotion,
  onReady,
  onDock,
  onTelemetry,
  onQuality,
}) {
  const context = canvas.getContext("2d");
  if (!context) throw Error("Canvas unavailable");
  const network = waterNetwork(chart),
    events = new AbortController(),
    signal = events.signal;
  let pos = [...chart.pier.dock],
    angle = -0.7,
    destination = "pier",
    plan = null;
  let speed = 0,
    frame = 0,
    previous = 0,
    visible = true,
    motion = !reducedMotion,
    disposed = false,
    travelling = false;
  let lastInfo = 0,
    gl = null,
    qualityRequest = 0;
  const keys = new Set();
  function boat(c) {
    c.save();
    c.translate(...pos);
    c.rotate(angle);
    function polygon(points, color) {
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    polygon(
      [
        [-21, -6],
        [-29, -3],
        [-36, 0],
        [-23, 3],
        [-19, 7],
        [-3, 4],
        [-3, -4],
      ],
      "#c2e5da",
    );
    polygon(
      [
        [21, 0],
        [7, 8],
        [-12, 8],
        [-15, 0],
        [-12, -8],
        [7, -8],
      ],
      "#203b50",
    );
    polygon(
      [
        [19, -1],
        [6, 5],
        [-11, 5],
        [-12, -2],
        [-10, -7],
        [6, -7],
      ],
      "#fff0c2",
    );
    polygon(
      [
        [8, -1],
        [0, 3],
        [-7, 2],
        [-7, -5],
        [1, -5],
      ],
      "#cd7963",
    );
    c.fillStyle = "#26394b";
    c.fillRect(1, -4, 3, 5);
    c.beginPath();
    c.arc(-3, -3, 2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  function draw() {
    if (disposed) return;
    const w = Math.max(
      1,
      Math.min(
        1600,
        Math.round(canvas.clientWidth * Math.min(1.5, devicePixelRatio)),
      ),
    );
    const h = Math.round((w * 520) / 1200);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    context.setTransform(w / 1200, 0, 0, h / 520, 0, 0);
    context.clearRect(0, 0, 1200, 520);
    if (plan && plan.distance > 1) {
      context.strokeStyle = "#fcf5cd";
      context.lineWidth = 2;
      context.setLineDash([5, 5]);
      context.beginPath();
      plan.points.forEach(([x, y], i) =>
        i ? context.lineTo(x, y) : context.moveTo(x, y),
      );
      context.stroke();
      context.setLineDash([]);
    }
    boat(context);
    gl?.paint(pos, angle);
  }
  function update(force = false) {
    plan = network.route(pos, destination);
    draw();
    if (force || performance.now() - lastInfo > 130) {
      lastInfo = performance.now();
      onTelemetry({
        destination,
        distance: Math.round(plan.distance),
        bearing: plan.bearing === null ? null : Math.round(plan.bearing) % 360,
        x: Math.round(pos[0]),
        y: Math.round(pos[1]),
      });
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    speed = 0;
    keys.clear();
    travelling = false;
  }
  function tick(now) {
    frame = 0;
    if (disposed || document.hidden || !visible || !motion) return;
    const dt = previous ? Math.min(0.045, (now - previous) / 1000) : 1 / 60;
    previous = now;
    if (travelling && plan.points[1]) {
      const goal = plan.points[1],
        d = network.distance(pos, goal),
        ratio = Math.min(1, (dt * 180) / d);
      angle = Math.atan2(goal[1] - pos[1], goal[0] - pos[0]);
      pos = [
        pos[0] + (goal[0] - pos[0]) * ratio,
        pos[1] + (goal[1] - pos[1]) * ratio,
      ];
    } else {
      angle +=
        ((keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0)) * dt * 2.7;
      let thrust = (keys.has("up") ? 1 : 0) - (keys.has("down") ? 1 : 0);
      speed = thrust
        ? Math.max(-68, Math.min(125, speed + thrust * dt * 220))
        : speed * Math.exp(-dt * 6);
      const q = [
        pos[0] + Math.cos(angle) * speed * dt,
        pos[1] + Math.sin(angle) * speed * dt,
      ];
      if (network.nearest(q).offset < 12) pos = q;
      else speed = 0;
    }
    update();
    if (travelling && plan.distance < 0.1) {
      stop();
      onDock(destination);
      return;
    }
    if (keys.size || Math.abs(speed) > 1 || travelling)
      frame = requestAnimationFrame(tick);
    else previous = 0;
  }
  function start() {
    if (!frame && !disposed && motion && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  function select(id) {
    if (!Object.hasOwn(chart, id)) return;
    stop();
    destination = id;
    update(true);
  }
  function travel(instant = false) {
    if (instant || !motion) {
      pos = [...chart[destination].dock];
      stop();
      update(true);
      onDock(destination);
    } else if (plan.distance < 1) onDock(destination);
    else {
      travelling = true;
      start();
    }
  }
  const keymap = {
    ArrowUp: "up",
    w: "up",
    ArrowDown: "down",
    s: "down",
    ArrowLeft: "left",
    a: "left",
    ArrowRight: "right",
    d: "right",
  };
  function reset() {
    stop();
    destination = "pier";
    pos = [...chart.pier.dock];
    angle = -0.7;
    update(true);
  }
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Enter") {
        const near = Object.keys(chart).find(
          (k) => network.distance(pos, chart[k].dock) < 22,
        );
        if (near) {
          e.preventDefault();
          onDock(near);
        }
        return;
      }
      if (e.key === "r") {
        reset();
        return;
      }
      const k = keymap[e.key];
      if (!k) return;
      e.preventDefault();
      travelling = false;
      if (!motion) {
        if (k === "left" || k === "right")
          angle += (k === "right" ? 1 : -1) * 0.28;
        else {
          const v = k === "up" ? 5 : -5,
            q = [pos[0] + v * Math.cos(angle), pos[1] + v * Math.sin(angle)];
          if (network.nearest(q).offset < 12) pos = q;
        }
        update(true);
        return;
      }
      keys.add(k);
      start();
    },
    { signal },
  );
  canvas.addEventListener("keyup", (e) => keys.delete(keymap[e.key]), {
    signal,
  });
  canvas.addEventListener("blur", stop, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stop();
    },
    { signal },
  );
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  update(true);
  onReady({ renderer: "canvas" });
  return {
    select,
    travel,
    reset,
    setMotion(enabled) {
      motion = enabled;
      if (!enabled) stop();
    },
    setVisible(v) {
      visible = v;
      if (!v) stop();
      else draw();
    },
    async quality(high) {
      const request = ++qualityRequest;
      gl?.dispose();
      gl = null;
      canvas.dataset.renderer = "canvas";
      if (!high) return false;
      try {
        const { wakeRenderer } = await import("../harbor/wake.js");
        if (disposed || request !== qualityRequest) return false;
        gl = wakeRenderer(canvas, () => {
          gl?.dispose();
          gl = null;
          canvas.dataset.renderer = "canvas";
          onQuality(false);
          draw();
        });
        canvas.dataset.renderer = "webgl";
        draw();
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      disposed = true;
      qualityRequest++;
      stop();
      events.abort();
      observer.disconnect();
      gl?.dispose();
    },
  };
}
