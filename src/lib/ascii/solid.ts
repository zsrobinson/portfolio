/** How brightly a point is lit, from 0 (nearly empty) to 1 (solid). */
type Tone =
  | number
  | ((
      x: number,
      y: number,
      z: number,
      nx: number,
      ny: number,
      nz: number,
    ) => number);

/** Points per square unit of surface. Lower is faster, but leaves holes. */
const DENSITY = 5;
const TAU = Math.PI * 2;

/** The number of values that `points` holds for each point. */
export const STRIDE = 7;

/**
 * A shape made of points scattered over its surface. Shapes sit in a box
 * reaching about 20 units each way from the origin, with y pointing down and
 * the front facing negative z.
 */
export class Solid {
  /** x, y, z, the surface normal's x, y, z, and a tone, for each point. */
  readonly points: number[] = [];

  // seeded, so that a model comes out the same on every visit
  private seed = 7;
  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  private spread() {
    return this.random() * 2 - 1;
  }

  // prettier-ignore
  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, tone: Tone) {
    const t = typeof tone === "function" ? tone(x, y, z, nx, ny, nz) : tone;
    this.points.push(x, y, z, nx, ny, nz, t);
  }

  /** A box, from its centre and half sizes. */
  // prettier-ignore
  box(cx: number, cy: number, cz: number, w: number, h: number, d: number, tone: Tone = 1) {
    for (const side of [-1, 1]) {
      for (let i = 4 * w * h * DENSITY; i > 0; i--)
        this.put(cx + this.spread() * w, cy + this.spread() * h, cz + side * d, 0, 0, side, tone);
      for (let i = 4 * h * d * DENSITY; i > 0; i--)
        this.put(cx + side * w, cy + this.spread() * h, cz + this.spread() * d, side, 0, 0, tone);
      for (let i = 4 * w * d * DENSITY; i > 0; i--)
        this.put(cx + this.spread() * w, cy + side * h, cz + this.spread() * d, 0, side, 0, tone);
    }
    return this;
  }

  /** An ellipsoid, from its centre and radii, optionally leaning over. */
  // prettier-ignore
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, tone: Tone = 1, lean = 0) {
    const cos = Math.cos(lean), sin = Math.sin(lean);
    const mean = ((rx * ry) ** 1.6 + (rx * rz) ** 1.6 + (ry * rz) ** 1.6) / 3;
    const area = 2 * TAU * mean ** (1 / 1.6);
    for (let i = area * DENSITY * 1.15; i > 0; i--) {
      const v = this.spread(), a = this.random() * TAU, q = Math.sqrt(1 - v * v);
      const u = q * Math.cos(a), w = q * Math.sin(a);
      const n = Math.hypot(u / rx, v / ry, w / rz);
      const x = u * rx, y = v * ry, nx = u / rx / n, ny = v / ry / n;
      this.put(
        cx + x * cos - y * sin, cy + x * sin + y * cos, cz + w * rz,
        nx * cos - ny * sin, nx * sin + ny * cos, w / rz / n, tone,
      );
    }
    return this;
  }

  /**
   * A shape turned on a lathe around the y axis. `radius` gives its width at
   * each height, and may be a plain number for a cylinder.
   */
  // prettier-ignore
  lathe(cx: number, cz: number, top: number, bottom: number, radius: number | ((y: number) => number), tone: Tone = 1) {
    const at = typeof radius === "function" ? radius : () => radius;
    const step = 0.4;
    for (let y = top; y < bottom; y += step) {
      const r = at(y), slope = (at(y + step / 2) - at(y - step / 2)) / step, n = Math.hypot(1, slope);
      for (let i = Math.ceil(TAU * r * step * n * DENSITY); i > 0; i--) {
        const a = this.random() * TAU, c = Math.cos(a), s = Math.sin(a);
        this.put(cx + r * c, y + this.random() * step, cz + r * s, c / n, -slope / n, s / n, tone);
      }
    }
    for (const [y, side] of [[top, -1], [bottom, 1]]) {
      const r = at(y);
      for (let i = (TAU / 2) * r * r * DENSITY; i > 0; i--) {
        const a = this.random() * TAU, q = r * Math.sqrt(this.random());
        this.put(cx + q * Math.cos(a), y, cz + q * Math.sin(a), 0, side, 0, tone);
      }
    }
    return this;
  }

  /** A ring, or part of one between two angles, standing upright. */
  // prettier-ignore
  hoop(cx: number, cy: number, radius: number, wire: number, from: number, to: number, tone: Tone = 1) {
    for (let i = (to - from) * radius * TAU * wire * DENSITY; i > 0; i--) {
      const a = from + this.random() * (to - from), b = this.random() * TAU;
      const out = Math.cos(b), nx = out * Math.cos(a), ny = out * Math.sin(a), nz = Math.sin(b);
      this.put(
        cx + radius * Math.cos(a) + wire * nx, cy + radius * Math.sin(a) + wire * ny, wire * nz,
        nx, ny, nz, tone,
      );
    }
    return this;
  }

  /** A wire wound around the y axis. */
  coil(radius: number, wire: number, turns: number, height: number) {
    const climb = height / (turns * TAU);
    const n = Math.hypot(radius, climb);
    const area = TAU * wire * n * turns * TAU;
    for (let i = area * DENSITY; i > 0; i--) {
      const t = this.random() * turns * TAU;
      const b = this.random() * TAU;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const out = Math.cos(b);
      const up = Math.sin(b);
      const nx = out * c + (up * climb * s) / n;
      const ny = (up * radius) / n;
      const nz = out * s - (up * climb * c) / n;
      this.put(
        radius * c + wire * nx,
        climb * t - height / 2 + wire * ny,
        radius * s + wire * nz,
        nx,
        ny,
        nz,
        1,
      );
    }
    return this;
  }

  /**
   * A flat shape with some thickness, drawn on a 40 by 40 square. `shape`
   * returns the tone and half thickness at a spot, or nothing outside of it.
   */
  // prettier-ignore
  cut(shape: (x: number, y: number) => [tone: number, depth: number] | undefined) {
    const s = 1 / Math.sqrt(DENSITY);
    const depth = (x: number, y: number) => shape(x, y)?.[1] ?? 0;
    // a gentle change in thickness is a slope, and a sudden one is an edge
    const slope = (a: number, b: number) => (Math.abs(a - b) < 2.4 ? (b - a) / (2 * s) : 0);
    for (let x = s / 2; x < 40; x += s)
      for (let y = s / 2; y < 40; y += s) {
        const here = shape(x, y);
        if (!here) continue;
        const [tone, d] = here;
        const right = depth(x + s, y), left = depth(x - s, y);
        const below = depth(x, y + s), above = depth(x, y - s);
        const nx = slope(right, left), ny = slope(below, above), n = Math.hypot(nx, ny, 1);
        const px = x - 20 + this.spread() * s * 0.5, py = y - 20 + this.spread() * s * 0.5;
        this.put(px, py, -d, nx / n, ny / n, -1 / n, tone);
        this.put(px, py, d, nx / n, ny / n, 1 / n, tone);
        for (const [a, b, next] of [[1, 0, right], [-1, 0, left], [0, 1, below], [0, -1, above]]) {
          if (next >= d - s * 0.6) continue;
          for (let z = next; z <= d; z += s) {
            this.put(x - 20, y - 20, z, a, b, 0, Math.max(tone, 0.7));
            this.put(x - 20, y - 20, -z, a, b, 0, Math.max(tone, 0.7));
          }
        }
      }
    return this;
  }

  /** Leans everything so far over to one side. */
  lean(angle: number) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const p = this.points;
    for (let i = 0; i < p.length; i += STRIDE)
      for (const j of [i, i + 3]) {
        const x = p[j];
        const y = p[j + 1];
        p[j] = x * cos - y * sin;
        p[j + 1] = x * sin + y * cos;
      }
    return this;
  }
}
