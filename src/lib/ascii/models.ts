import { Solid } from "./solid";

const inside = (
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

/**
 * The models that a project can stand on the shelf, by the name its `model`
 * field uses. To add one, build it out of the shapes in `solid.ts`.
 */
export const models = {
  popsicle: () =>
    new Solid()
      .cut((x, y) => {
        if (!inside(x, y, 10, 0, 30, 29)) return;
        const edge =
          y < 10
            ? 10 - Math.hypot(x - 20, y - 10)
            : Math.min(10 - Math.abs(x - 20), 29.4 - y);
        if (edge <= 0) return;
        const groove =
          inside(x, y, 14.6, 8, 17.2, 25) || inside(x, y, 22.8, 8, 25.4, 25);
        return [groove ? 0.3 : 1, pillow(edge, 4, 4.6) - (groove ? 1 : 0)];
      })
      .cut((x, y) => {
        const stick = Math.abs(x - 20) < 2.6 && y > 28;
        const end = y < 37 || Math.hypot(x - 20, y - 37) < 2.6;
        return stick && end ? [0.62, 1.1] : undefined;
      }),

  hare: () => {
    const hare = new Solid()
      // ears, darker on the inside
      .ball(
        -5.4,
        -13.5,
        -2.6,
        2.1,
        8.4,
        1.3,
        (...p) => (p[5] < -0.6 ? 0.45 : 1),
        0.22,
      )
      .ball(
        -4.6,
        -13.2,
        2.6,
        2.1,
        8.4,
        1.3,
        (...p) => (p[5] > 0.6 ? 0.45 : 1),
        0.3,
      )
      // head, eyes and nose
      .ball(-8.5, -3, 0, 6.6, 5.4, 4.9)
      .ball(-10.4, -4.3, -4, 1.2, 1.3, 1, 0.02)
      .ball(-10.4, -4.3, 4, 1.2, 1.3, 1, 0.02)
      .ball(-14.8, -2.6, 0, 0.9, 0.8, 1, 0.1)
      // body, chest and tail
      .ball(4, 8.4, 0, 11, 10.2, 7.6)
      .ball(-3, 6, 0, 6.6, 9, 5.6)
      .ball(15.2, 12.6, 0, 3, 3, 3);
    for (const side of [-1, 1])
      hare
        .ball(8.4, 12, side * 5, 6.8, 7, 3.6, 0.85)
        .ball(3, 18.4, side * 5.6, 6.2, 1.5, 2.2)
        .ball(-6, 14, side * 3, 2.1, 5.8, 2.1);
    return hare;
  },

  coil: () => new Solid().coil(12.5, 1.9, 3.5, 31),

  sheets: () =>
    new Solid()
      // a document, a spreadsheet and a slide
      .box(-6, -6, -6, 9.6, 12, 0.7, (x, y, _z, _nx, _ny, nz) =>
        nz < 0 && y > -15 && y < 3 && band(y, 3, 1.1) && Math.abs(x + 6) < 7
          ? 0.2
          : 1,
      )
      .box(0, 0, 0, 9.6, 12, 0.7, (x, y, _z, _nx, _ny, nz) =>
        nz < 0 && (band(x, 4.8, 0.8) || band(y, 3, 0.7)) ? 0.2 : 1,
      )
      .box(6, 6, 6, 9.6, 12, 0.7, (x, y, _z, _nx, _ny, nz) => {
        const picture =
          inside(x, y, -1, -2, 13, 6) && !inside(x, y, 0.2, -1, 11.8, 5);
        const lines =
          inside(x, y, -1, 9, 13, 10.3) || inside(x, y, -1, 12.4, 9, 13.7);
        return nz < 0 && (picture || lines) ? 0.2 : 1;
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
      .box(-2, 0, 0, 12.4, 17, 1.1, (x, y, _z, _nx, _ny, nz) => {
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

  crossing: () => {
    const crossing = new Solid().cut((x, y) => {
      const dx = Math.abs(x - 20);
      const dy = Math.abs(y - 20);
      if ((dx >= 5.6 && dy >= 5.6) || dx > 17 || dy > 17) return;
      const out = Math.max(dx, dy);
      const stripes = out > 6.8 && out < 10;
      const centre = out > 11.5 && Math.min(dx, dy) < 0.5;
      const along = dx > dy ? y : x;
      if (stripes) return [band(along + 1.9, 2.8, 1.5) ? 1.2 : 0.06, 0.6];
      return [centre ? 0.9 : 0.06, 0.6];
    });
    for (const [x, y, h] of [
      [-11.8, -11.8, 5],
      [11.8, -11.8, 2.4],
      [-11.8, 11.8, 3],
      [11.8, 11.8, 6],
    ])
      crossing.box(x, y, -h, 4.6, 4.6, h, (px, py, _z, _nx, _ny, nz) => {
        if (!nz) return 0.5;
        return Math.max(Math.abs(px - x), Math.abs(py - y)) > 3.7 ? 0.55 : 1;
      });
    return crossing;
  },

  chip: () => {
    const chip = new Solid()
      .box(0, 0, -3.6, 6, 6, 1, (x, y, _z, _nx, _ny, nz) =>
        nz < 0 && Math.abs(x) < 4 && Math.abs(y) < 4 ? 0.3 : 0.85,
      )
      .box(0, 0, 0, 12.5, 12.5, 2.4, (x, y) =>
        Math.hypot(x + 9.5, y + 9.5) < 1.5 ? 0.05 : 1,
      );
    for (let i = -2; i <= 2; i++)
      for (const side of [-1, 1])
        chip
          .box(side * 15.6, i * 4.8, 0.6, 3, 1.1, 0.7, 0.7)
          .box(i * 4.8, side * 15.6, 0.6, 1.1, 3, 0.7, 0.7);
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
        (_x, y) => {
          if (y < -11) return 1;
          return inside(0, y, 0, -8.5, 0, -6.8) || inside(0, y, 0, 13, 0, 14.7)
            ? 0.1
            : 0.62;
        },
      )
      .lean(0.5),
};

export type ModelName = keyof typeof models;
export const modelNames = Object.keys(models) as [ModelName, ...ModelName[]];
