// Chart coordinates increase east and south. Manual movement stays inside the buoyed channel.
export function waterNetwork(chart) {
  const nodes = Object.fromEntries(
    Object.entries(chart).map(([id, d]) => [id, d.dock]),
  );
  Object.assign(nodes, {
    pierExit: [249, 460],
    west: [254, 375],
    inner: [361, 326],
    north: [565, 265],
    east: [850, 224],
    lightExit: [922, 289],
    south: [637, 400],
    arcadeExit: [593, 470],
    outer: [887, 383],
  });
  const edges = [
    ["pier", "pierExit"],
    ["pierExit", "west"],
    ["west", "inner"],
    ["inner", "imaging"],
    ["inner", "north"],
    ["north", "observatory"],
    ["north", "east"],
    ["east", "lightExit"],
    ["lightExit", "light"],
    ["east", "outer"],
    ["outer", "workshop"],
    ["workshop", "south"],
    ["south", "arcadeExit"],
    ["arcadeExit", "arcade"],
    ["south", "inner"],
  ];
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function nearest(p) {
    let best;
    for (const [a, b] of edges) {
      const u = nodes[a],
        v = nodes[b],
        dx = v[0] - u[0],
        dy = v[1] - u[1];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy),
        ),
      );
      const q = [u[0] + t * dx, u[1] + t * dy],
        offset = distance(p, q);
      if (!best || offset < best.offset) best = { a, b, q, offset };
    }
    return best;
  }
  function route(p, goal) {
    if (!Object.hasOwn(chart, goal) || !p.every(Number.isFinite)) return null;
    const n = nearest(p),
      cost = {},
      prev = {},
      todo = new Set(Object.keys(nodes));
    for (const k of todo) cost[k] = Infinity;
    for (const k of [n.a, n.b])
      cost[k] = distance(p, n.q) + distance(n.q, nodes[k]);
    while (todo.size) {
      const u = [...todo].reduce((a, b) => (cost[a] <= cost[b] ? a : b));
      todo.delete(u);
      if (u === goal) break;
      for (const [a, b] of edges) {
        const v = a === u ? b : b === u ? a : null;
        if (!v || !todo.has(v)) continue;
        const next = cost[u] + distance(nodes[u], nodes[v]);
        if (next < cost[v]) {
          cost[v] = next;
          prev[v] = u;
        }
      }
    }
    const path = [];
    for (let k = goal; k; k = prev[k]) path.unshift(nodes[k]);
    const points = [p, n.q, ...path].filter(
      (v, i, a) => !i || distance(v, a[i - 1]) > 0.001,
    );
    const next = points[1] || p;
    return {
      points,
      distance: cost[goal],
      bearing:
        cost[goal] < 0.001
          ? null
          : (360 +
              (Math.atan2(next[0] - p[0], p[1] - next[1]) * 180) / Math.PI) %
            360,
    };
  }
  return { route, nearest, distance, nodes, edges };
}
