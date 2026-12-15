// Confidence ellipse for the mean of 2D readings (and, below, the region that
// holds the readings themselves), as in a least-squares
// network adjustment with the variance factor estimated from the data.
//
// 1. Sample covariance S of the readings (n - 1 in the denominator).
// 2. Covariance of the mean is S / n.
// 3. Eigenvalues of S give the semi-axes; the first eigenvector gives the
//    orientation: theta = 1/2 atan2(2 sxy, sxx - syy).
// 4. Scale. S is estimated, not known, so the exact factor comes from
//    Hotelling's T^2, not chi-square:
//      k^2 = 2(n - 1)/(n - 2) * F(2, n - 2; p)
//    F with 2 numerator degrees of freedom has a closed form,
//      F(2, m; p) = (m / 2) * ((1 - p)^(-2/m) - 1),
//    so k^2 = (n - 1) * ((1 - p)^(-2/(n - 2)) - 1). As n grows this tends to
//    the chi-square value -2 ln(1 - p) (5.991 at 95%).

export type Point = { x: number; y: number };
export type Ellipse = {
  n: number;
  mx: number; my: number; // the estimate (mean)
  a: number; b: number; // semi-major and semi-minor axes of the confidence ellipse
  theta: number; // semi-major axis angle in degrees from +x toward +y, in [0, 180)
  k: number; // scale applied to the standard ellipse of the mean
};

export function covariance(points: Point[]) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  const d = n - 1;
  return { n, mx, my, sxx: sxx / d, syy: syy / d, sxy: sxy / d };
}

export function eigen(sxx: number, syy: number, sxy: number) {
  const mid = (sxx + syy) / 2, r = Math.hypot((sxx - syy) / 2, sxy);
  const theta = (((Math.atan2(2 * sxy, sxx - syy) / 2) * 180) / Math.PI + 180) % 180;
  return { l1: mid + r, l2: Math.max(mid - r, 0), theta };
}

// Squared scale for a p confidence region of the mean of n readings in 2D.
export function hotellingK2(n: number, p = 0.95) {
  if (n < 3) return Infinity;
  return (n - 1) * ((1 - p) ** (-2 / (n - 2)) - 1);
}

export function chiSquare2(p = 0.95) {
  return -2 * Math.log(1 - p);
}

export function errorEllipse(points: Point[], p = 0.95): Ellipse | null {
  if (points.length < 3) return null;
  const c = covariance(points);
  const { l1, l2, theta } = eigen(c.sxx, c.syy, c.sxy);
  const k = Math.sqrt(hotellingK2(c.n, p));
  return { n: c.n, mx: c.mx, my: c.my, a: k * Math.sqrt(l1 / c.n), b: k * Math.sqrt(l2 / c.n), theta, k };
}

// Azimuth of the semi-major axis, clockwise from north (screen up), in [0, 180).
export function azimuth(theta: number) {
  return (theta + 90) % 180;
}

// Region expected to hold a share p of the readings themselves (a prediction
// ellipse), not the mean. A new reading x from the same normal distribution
// satisfies (x - mean)' S^-1 (x - mean) <= (n + 1)/n * T^2(p), with T^2 as in
// hotellingK2. This is what the home page draws: about 95% of the dots fall
// inside it, which the confidence ellipse of the mean does not promise.
export function predictionK2(n: number, p = 0.95) {
  if (n < 3) return Infinity;
  return ((n + 1) / n) * hotellingK2(n, p);
}

export function spreadEllipse(points: Point[], p = 0.95): Ellipse | null {
  if (points.length < 3) return null;
  const c = covariance(points);
  const { l1, l2, theta } = eigen(c.sxx, c.syy, c.sxy);
  const k = Math.sqrt(predictionK2(c.n, p));
  return { n: c.n, mx: c.mx, my: c.my, a: k * Math.sqrt(l1), b: k * Math.sqrt(l2), theta, k };
}

// Is the point inside the ellipse (on the edge counts)?
export function inside(e: Ellipse, q: Point) {
  const t = (e.theta * Math.PI) / 180, dx = q.x - e.mx, dy = q.y - e.my;
  const along = dx * Math.cos(t) + dy * Math.sin(t), across = -dx * Math.sin(t) + dy * Math.cos(t);
  return (along / e.a) ** 2 + (across / Math.max(e.b, 1e-12)) ** 2 <= 1;
}
