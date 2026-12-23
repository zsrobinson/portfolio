import { Solid, type Tone } from "./solid";

const inRect = (
  x: number,
  y: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
) => x >= left && x <= right && y >= top && y <= bottom;

/** Repeating bands, for lines of text and grids. True inside of a band. */
const band = (at: number, every: number, width: number) =>
  (at + 40 * every) % every < width;

/** The thickness of a pillow shape, `edge` units in from its outline. */
const pillow = (edge: number, width: number, depth: number) =>
  depth * Math.sqrt(1 - (1 - Math.min(1, Math.max(0.02, edge / width))) ** 2);

/** The distance from a spot to a line between two others. */
function toLine(
  x: number,
  y: number,
  [ax, ay]: [number, number],
  [bx, by]: [number, number],
) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
  const near = Math.min(1, Math.max(0, t));
  return Math.hypot(x - ax - near * dx, y - ay - near * dy);
}

const inCircle = (x: number, y: number, cx: number, cy: number, r: number) =>
  Math.hypot(x - cx, y - cy) < r;

/**
 * The models for projects and posts, by the name that a `model` field uses.
 * To add one, build it out of the shapes in `solid.ts`.
 */
export const models = {
  // projects

  popsicle: () =>
    new Solid()
      .cut((x, y) => {
        if (!inRect(x, y, 10, 0, 30, 29)) return;
        const edge =
          y < 10
            ? 10 - Math.hypot(x - 20, y - 10)
            : Math.min(10 - Math.abs(x - 20), 29.4 - y);
        if (edge <= 0) return;
        const groove =
          inRect(x, y, 14.6, 8, 17.2, 25) || inRect(x, y, 22.8, 8, 25.4, 25);
        return [groove ? 0.3 : 1, pillow(edge, 4, 4.6) - (groove ? 1 : 0)];
      })
      .cut((x, y) => {
        const stick = Math.abs(x - 20) < 2.6 && y > 28;
        const end = y < 37 || Math.hypot(x - 20, y - 37) < 2.6;
        return stick && end ? [0.62, 1.1] : undefined;
      }),

  hare: () => {
    // darker on the inside
    const ear: Tone = ({ nz }) => (nz < -0.85 ? 0.4 : 1);
    const hare = new Solid()
      .ball(-8.6, -13, 0, 2.3, 7.8, 1.3, ear, -0.32)
      .ball(1.2, -13, 0, 2.3, 7.8, 1.3, ear, 0.42)
      // head, with holes for eyes, then a nose
      .ball(-4.5, -2, -1, 8, 6.6, 6, ({ x, y, z }) =>
        z < 0 &&
        (inCircle(x, y, -8, -3.4, 1.35) || inCircle(x, y, -1.4, -3.4, 1.35))
          ? 0.03
          : 1,
      )
      .ball(-5, -0.4, -7, 1.3, 0.9, 0.9, 0.2)
      // body, haunch, feet and tail
      .ball(2.5, 11, 1, 10.5, 9, 7)
      .ball(7.5, 13, -4.6, 6.4, 6.4, 3.6, 0.72)
      .ball(4.5, 19, -5.4, 6.6, 1.5, 2.2)
      .ball(-6, 15, -3, 2, 5.4, 2)
      .ball(14.6, 12, 1, 3.4, 3.4, 3.4);
    return hare;
  },

  // a curve, and the circle that fits its bend
  curve: () =>
    new Solid()
      .cut((x, y) => {
        const curve = 34 - ((x - 20) / 17) ** 2 * 30;
        const steep = Math.hypot(1, ((x - 20) * 60) / 17 ** 2);
        return x > 2.5 && x < 37.5 && Math.abs(y - curve) / steep < 1.5
          ? [1, 1.8]
          : undefined;
      })
      .hoop(0, 7.6, 4.9, 0.9, 0, Math.PI * 2, 0.7),

  sheets: () =>
    new Solid()
      // a document in front of a spreadsheet
      .box(6, -4, 5, 11, 13, 0.6, ({ x, y, nz }) => {
        if (nz >= 0) return 0.8;
        const edge = Math.abs(x - 6) > 9.8 || Math.abs(y + 4) > 11.8;
        return edge || band(x - 1.2, 6.4, 1) || band(y + 3, 5, 1.1) ? 1 : 0.1;
      })
      .box(-6, 5, -5, 10.5, 13, 0.6, ({ x, y, nz }) => {
        if (nz >= 0) return 0.8;
        if (Math.abs(x + 6) > 9.2 || Math.abs(y - 5) > 11.6) return 1;
        const line = Math.floor((y + 40) / 4) % 3;
        const text =
          y > -4 && y < 15 && band(y, 4, 1.4) && Math.abs(x + 6) < 6.5;
        return text && x < 1 - line * 2 ? 1 : 0.1;
      }),

  note: () =>
    new Solid().cut((x, y) => {
      const slant = (20 - x) * 0.16;
      const beam = x > 10.6 && x < 33 && y > 4 + slant && y < 9.4 + slant;
      const stem =
        (x > 10.6 && x < 13.2 && y > 6 && y < 32) ||
        (x > 30.4 && x < 33 && y > 4 && y < 28.6);
      let head = 0;
      for (const [cx, cy] of [
        [8, 32],
        [27.8, 28.6],
      ]) {
        const u = (x - cx) * 0.94 - (y - cy) * 0.34;
        const v = (x - cx) * 0.34 + (y - cy) * 0.94;
        head = Math.max(head, 1 - Math.hypot(u / 6, v / 4.5));
      }
      if (head > 0) return [1, Math.max(pillow(head, 0.8, 4), stem ? 1.6 : 0)];
      return beam || stem ? [1, 1.8] : undefined;
    }),

  tablet: () =>
    new Solid()
      .box(-2, 0, 0, 12.4, 17, 1.1, ({ x, y, nz }) => {
        if (nz > -0.5) return 0.8;
        if (Math.abs(x + 2) > 10.6 || y < -15 || y > 13.6) return 1;
        const line = Math.floor((y + 40) / 3.6) % 3;
        const text =
          y > -11 && y < 9 && band(y + 4, 3.6, 1.2) && x < 6 - line * 3;
        return text ? 0.95 : 0.22;
      })
      .lathe(14, 0, -14, 12, 1.1, 0.9)
      .ball(14, 13.4, 0, 1, 2, 1, 0.3),

  tick: () =>
    new Solid()
      .cut((x, y) => {
        const edge = 15 - Math.max(Math.abs(x - 19), Math.abs(y - 22));
        return edge > 0
          ? [edge < 3 ? 0.75 : 0.12, edge < 3 ? 2.6 : 1.2]
          : undefined;
      })
      .cut((x, y) => {
        const off = Math.min(
          toLine(x, y, [11, 21], [18, 29]),
          toLine(x, y, [18, 29], [36, 5]),
        );
        return off < 2.5 ? [1.2, 4.4] : undefined;
      }),

  crossing: () =>
    new Solid()
      .cut((x, y) => {
        const dx = Math.abs(x - 20);
        const dy = Math.abs(y - 20);
        if ((dx > 8 && dy > 8) || dx > 19 || dy > 19) return;
        const out = Math.max(dx, dy);
        const along = Math.min(dx, dy);
        const kerb = out > 8 && along > 7;
        // four bars across each road, then the line down its middle
        const bars = out > 9.4 && out < 14 && band(along + 0.9, 3, 1.8);
        const line = out > 15.4 && along < 0.7;
        return [kerb || bars || line ? 1.2 : 0.08, 0.6];
      })
      .recline(0.75),

  chip: () => {
    const chip = new Solid().box(0, 0, 0, 12, 12, 1.8, ({ x, y, nz }) => {
      if (nz >= 0) return 0.9;
      if (Math.max(Math.abs(x), Math.abs(y)) > 10.4) return 1;
      return inCircle(x, y, -7, -7, 1.7) || inRect(x, y, -4, -4, 5, 5)
        ? 1
        : 0.14;
    });
    for (const at of [-8, -2.7, 2.7, 8])
      for (const side of [-1, 1])
        chip
          .box(side * 14.8, at, 0.4, 2.8, 1.2, 0.6, 1)
          .box(at, side * 14.8, 0.4, 1.2, 2.8, 0.6, 1);
    return chip;
  },

  pin: () =>
    new Solid().cut((x, y) => {
      const out = Math.hypot(x - 20, y - 13);
      const point =
        y >= 17 && y < 38
          ? 11.3 * (1 - ((y - 17) / 21) ** 1.15) - Math.abs(x - 20)
          : -1;
      const edge = Math.max(12 - out, point);
      if (edge <= 0 || out < 4.8) return;
      return [1, pillow(Math.min(edge, out - 4.8), 3.4, 4.4)];
    }),

  crayon: () =>
    new Solid()
      .lathe(
        0,
        0,
        -20,
        19,
        (y) => (y < -13 ? 1.4 + (y + 20) * 0.42 : y < -11 ? 4.6 : 5.6),
        ({ y }) => {
          if (y < -11) return 1;
          return inRect(0, y, 0, -8.5, 0, -6.8) || inRect(0, y, 0, 13, 0, 14.7)
            ? 0.1
            : 0.62;
        },
      )
      .lean(0.5),

  // posts

  lens: () =>
    new Solid()
      .hoop(-4, -4, 11, 1.9, 0, Math.PI * 2)
      .cut((x, y) => {
        if (!inCircle(x, y, 16, 16, 10)) return;
        return [Math.abs(x + y - 26) < 1.1 && x < 16 ? 0.7 : 0.16, 0.3];
      })
      .ball(11, 11, 0, 2.5, 8.6, 2.5, 1, -0.785),

  database: () => {
    const database = new Solid();
    for (const y of [-12.5, 0, 12.5])
      database.lathe(0, 0, y - 3.9, y + 3.9, 14, ({ x, y: py, z, ny }) => {
        if (ny < -0.5) return 2;
        return z < -11 && inCircle(x, py, 7, y, 1.2) ? 0.05 : 0.8;
      });
    return database;
  },

  gamepad: () =>
    new Solid().cut((x, y) => {
      const lobe = (cx: number, cy: number, rx: number, ry: number) =>
        (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);
      const edge = Math.max(
        lobe(20, 17, 17, 9),
        lobe(8, 25, 6.4, 9),
        lobe(32, 25, 6.4, 9),
      );
      if (edge <= 0) return;
      const cross =
        inRect(x, y, 9.4, 11, 12, 20) || inRect(x, y, 6.2, 14.2, 15.2, 16.8);
      const buttons =
        inCircle(x, y, 29, 12, 1.5) ||
        inCircle(x, y, 29, 19, 1.5) ||
        inCircle(x, y, 25.6, 15.5, 1.5) ||
        inCircle(x, y, 32.4, 15.5, 1.5);
      const sticks =
        inCircle(x, y, 15.5, 22, 2.4) || inCircle(x, y, 24.5, 22, 2.4);
      const raised = cross || buttons || sticks;
      return [raised ? 0.12 : 1, pillow(edge, 4, 4.4) + (raised ? 0.8 : 0)];
    }),

  globe: () =>
    new Solid().ball(0, 0, 0, 17, 17, 17, ({ x, y, z }) => {
      const tilt = Math.asin(Math.max(-1, Math.min(1, y / 17)));
      const across = Math.atan2(z, x) / (Math.PI / 6);
      const down = tilt / (Math.PI / 6);
      const narrow = Math.max(0.3, Math.cos(tilt));
      const line =
        Math.abs(across - Math.round(across)) < 0.1 / narrow ||
        Math.abs(down - Math.round(down)) < 0.1;
      return line ? 1 : 0.24;
    }),

  window: () =>
    new Solid().box(0, 0, 0, 18.5, 13, 1.2, ({ x, y, nz }) => {
      if (nz > -0.5) return 0.8;
      if (y < -9.4)
        return inCircle(x, y, -15.6, -11.2, 1) ||
          inCircle(x, y, -12.4, -11.2, 1)
          ? 0.05
          : 1;
      if (inRect(x, y, -12, -3.6, 12, 2)) {
        if (!inRect(x, y, -10.8, -2.4, 10.8, 0.8)) return 1;
        return inRect(x, y, -9, -1.6, -3, 0) ? 0.9 : 0.1;
      }
      return inRect(x, y, -12, 4, 12, 9.4) && band(y, 2.7, 1.1) ? 0.8 : 0.12;
    }),

  lock: () =>
    new Solid()
      .box(0, 7, 0, 12, 10, 4.6, ({ x, y, nz }) =>
        nz < 0 && (inCircle(x, y, 0, 4.6, 2.3) || inRect(x, y, -1, 4, 1, 11.4))
          ? 0.03
          : 1,
      )
      .hoop(0, -7.5, 7.6, 2.1, Math.PI, Math.PI * 2, 0.8)
      .lathe(-7.6, 0, -8, -2, 2.1, 0.8)
      .lathe(7.6, 0, -8, -2, 2.1, 0.8),

  whale: () => {
    const whale = new Solid()
      .ball(-3, 9, 0, 15.5, 8.6, 8, ({ x, y, z, ny }) => {
        if (inCircle(x, y, -11.5, 7, 1.7) && z < 0) return 0.03;
        return ny > 0.5 ? 0.35 : 1;
      })
      // the tail, bent up to two flukes
      .ball(12, 4.5, 0, 6.5, 2.8, 2.6, 1, -0.75)
      .ball(12.6, -4.4, 0, 4.4, 1.9, 1.4, 1, 0.5)
      .ball(18.6, -3.2, 0, 3.9, 1.8, 1.4, 1, -0.75);
    for (const x of [-13, -6, 1])
      whale.box(x, -4.4, 0, 2.7, 2.9, 3, ({ x: px, nz }) =>
        nz && band(px - x + 2.2, 1.9, 0.7) ? 0.2 : 1,
      );
    return whale;
  },

  bubble: () =>
    new Solid().cut((x, y) => {
      const dx = Math.abs(x - 20);
      const dy = Math.abs(y - 15);
      const corner = dx > 11 && dy > 5.4;
      const edge = corner
        ? 6 - Math.hypot(dx - 11, dy - 5.4)
        : Math.min(17 - dx, 11.4 - dy);
      const tail = y > 24 && y < 36 && x > 9.5 && x < 9.5 + (36 - y) * 0.85;
      if (edge <= 0 && !tail) return;
      const dots = [12, 20, 28].some((cx) => inCircle(x, y, cx, 15, 2));
      return [dots ? 0.05 : 1, edge > 0 ? pillow(edge, 2.6, 3) : 1.8];
    }),

  record: () =>
    new Solid().cut((x, y) => {
      const out = Math.hypot(x - 20, y - 20);
      if (out < 1.7 || out > 18.5) return;
      const groove = [9, 12.2, 15.4].some((at) => Math.abs(out - at) < 0.65);
      return [groove ? 0.08 : out < 6.4 ? 1.3 : 0.62, 0.7];
    }),

  laptop: () =>
    new Solid()
      .box(0, -4.5, 7.5, 16, 10.5, 0.7, ({ x, y, nz }) => {
        if (nz > -0.5) return 0.8;
        if (!inRect(x, y, -14.4, -13.4, 14.4, 4.4)) return 1;
        const line = Math.floor((y + 40) / 3) % 3;
        const text = y > -11 && y < 1 && band(y, 3, 1.1);
        return text && x > -12 && x < 2 + line * 3 ? 0.9 : 0.14;
      })
      .box(0, 7.6, -2.5, 16, 0.9, 10, ({ x, z, ny }) => {
        if (ny > -0.5) return 0.8;
        const keys = Math.abs(x) < 14 && z > -4 && z < 5.5;
        const pad = Math.abs(x) < 4 && z > -11 && z < -5.5;
        return keys
          ? band(x, 2.6, 1.8) && band(z, 2.4, 1.6)
            ? 0.25
            : 1.4
          : pad
            ? 0.5
            : 1.4;
      }),

  containers: () => {
    const containers = new Solid();
    for (const [x, y] of [
      [-2.5, 9.6],
      [2.5, -7.6],
    ])
      containers.box(x, y, 0, 15.5, 6.6, 5, ({ x: px, y: py, nz }) => {
        if (Math.abs(py - y) > 5.4 || Math.abs(px - x) > 14.6) return 1;
        return nz && band(px - x, 4.6, 1.7) ? 0.12 : 0.75;
      });
    return containers;
  },

  house: () =>
    new Solid()
      .cut((x, y) => {
        if (!inRect(x, y, 7, 16, 33, 36)) return;
        const door = inRect(x, y, 17, 25.5, 23, 36);
        const panes =
          inRect(x, y, 9.5, 21, 14.5, 27) || inRect(x, y, 25.5, 21, 30.5, 27);
        return [door || panes ? 0.12 : 0.8, 7];
      })
      .cut((x, y) => {
        const slope = Math.abs(x - 20) * 0.75 + 4;
        return y > slope && y < 17 && Math.abs(x - 20) < 17
          ? [1.1, 9]
          : undefined;
      }),

  plug: () =>
    new Solid()
      // a network plug, with its contacts and the clip on top
      .box(0, -4, 0, 9.5, 10, 5, ({ x, y, nz }) => {
        if (nz >= 0) return 0.8;
        if (y > -4) return y < -2.6 ? 0.05 : 1;
        return band(x + 1.15, 4.6, 2.3) ? 1.2 : 0.06;
      })
      .box(0, 8.4, 0, 5, 3, 3.6, 0.7)
      .lathe(0, 0, 11, 20, 2.6, 0.9),

  penguin: () => {
    const penguin = new Solid()
      .ball(0, 5, 0, 10.5, 12.5, 8.5, ({ x, y, z }) =>
        z < 0 && Math.hypot(x / 7.4, (y - 6) / 10.4) < 1 ? 0.1 : 1,
      )
      .ball(0, -11, 0, 7.4, 7, 7, ({ x, y, z }) =>
        z < 0 && Math.hypot((Math.abs(x) - 2.6) / 2.7, (y + 11) / 3.6) < 1
          ? 0.1
          : 1,
      )
      .ball(0, -8.4, -7.4, 2.8, 1.3, 2.6, 0.7);
    for (const side of [-1, 1])
      penguin
        .ball(side * 2.3, -11.4, -6.6, 0.9, 1.2, 0.8, 1.6)
        .ball(side * 11, 4, 0, 2, 9.4, 4, 1, side * -0.26)
        .ball(side * 5, 17.6, -4, 4.4, 1.5, 5, 0.6);
    return penguin;
  },

  hourglass: () => {
    const hourglass = new Solid()
      .lathe(0, 0, -19, -16, 12)
      .lathe(0, 0, 16, 19, 12)
      .lathe(
        0,
        0,
        -16,
        16,
        (y) => 1.1 + 8.6 * Math.min(1, Math.abs(y) / 13) ** 1.4,
        ({ y }) => (inRect(0, y, 0, -7, 0, 0) || y > 8 ? 1.1 : 0.22),
      );
    for (const side of [-1, 1])
      hourglass.lathe(side * 10.6, 0, -16, 16, 0.9, 0.8);
    return hourglass;
  },
};

export type ModelName = keyof typeof models;
export const modelNames = Object.keys(models) as [ModelName, ...ModelName[]];
