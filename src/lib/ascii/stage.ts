import { STRIDE } from "./solid";

/** Characters from faintest to heaviest. */
const RAMP = ".,:;=+*#%@";

/** How far the eye is from the middle of the model, in the model's units. */
const DISTANCE = 90;

/**
 * Draws a model onto a canvas as a grid of characters. The characters take
 * the canvas's own CSS `color` and `font-family`.
 */
export class Stage {
  private readonly context: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private ratio = 0;
  private columns = 0;
  private rows = 0;
  private cell = { width: 0, height: 0 };

  // what each character of the grid shows: the nearest point and its light
  private depth = new Float32Array();
  private light = new Float32Array();

  // every character of the ramp drawn once, to be stamped from
  private readonly stamps = document.createElement("canvas");
  private stampedWith = "";

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly size = 8,
  ) {
    this.context = canvas.getContext("2d")!;
  }

  /** Matches the grid to the canvas's size on the page. */
  private fit() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!width || !height) return false;
    if (width === this.width && height === this.height && ratio === this.ratio)
      return true;

    Object.assign(this, { width, height, ratio });
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.cell = { width: this.size * 0.6, height: this.size };
    this.columns = Math.floor(width / this.cell.width);
    this.rows = Math.floor(height / this.cell.height);
    this.depth = new Float32Array(this.columns * this.rows);
    this.light = new Float32Array(this.columns * this.rows);
    return true;
  }

  private stamp() {
    const { color, fontFamily } = getComputedStyle(this.canvas);
    const font = `500 ${this.size * this.ratio}px ${fontFamily}`;
    // a web font that is still loading looks different once it arrives
    const key = [color, font, document.fonts.check(font)].join();
    if (key === this.stampedWith) return;
    this.stampedWith = key;

    const width = Math.ceil(this.cell.width * this.ratio) + 2;
    this.stamps.width = width * RAMP.length;
    this.stamps.height = Math.ceil(this.cell.height * this.ratio) + 2;
    const context = this.stamps.getContext("2d")!;
    context.font = font;
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (let i = 0; i < RAMP.length; i++)
      context.fillText(RAMP[i], (i + 0.5) * width, this.stamps.height / 2);
  }

  /** Draws the model turned by `turn` and tipped by `tip`, in radians. */
  draw(points: Float32Array, turn: number, tip: number) {
    if (!this.fit()) return;
    this.stamp();
    this.project(points, turn, tip);
    this.fillGaps();
    this.print();
  }

  private project(points: Float32Array, turn: number, tip: number) {
    const { columns, rows, cell, depth, light } = this;
    const scale = Math.min(this.width / 45, this.height / 43);
    const cosY = Math.cos(turn);
    const sinY = Math.sin(turn);
    const cosX = Math.cos(tip);
    const sinX = Math.sin(tip);

    depth.fill(Infinity);
    for (let i = 0; i < points.length; i += STRIDE) {
      // which way the surface faces, to skip whatever faces away
      const nx = points[i + 3] * cosY + points[i + 5] * sinY;
      const nd = -points[i + 3] * sinY + points[i + 5] * cosY;
      const ny = points[i + 4] * cosX - nd * sinX;
      const nz = points[i + 4] * sinX + nd * cosX;
      if (nz > 0.04) continue;

      const x = points[i] * cosY + points[i + 2] * sinY;
      const d = -points[i] * sinY + points[i + 2] * cosY;
      const y = points[i + 1] * cosX - d * sinX;
      const z = points[i + 1] * sinX + d * cosX;

      const near = (DISTANCE / (DISTANCE + z)) * scale;
      const column = Math.round(columns / 2 + (x * near) / cell.width);
      const row = Math.round(rows / 2 + (y * near) / cell.height);
      if (column < 0 || row < 0 || column >= columns || row >= rows) continue;

      const at = row * columns + column;
      if (z >= depth[at]) continue;
      depth[at] = z;
      // lit from above, in front and to the left
      const lit = -0.4 * nx - 0.5 * ny - 0.8 * nz;
      light[at] = Math.max(0.02, Math.min(1, lit)) * points[i + 6];
    }
  }

  /** Fills in single characters that no point happened to land on. */
  private fillGaps() {
    const { columns, rows, depth, light } = this;
    for (let row = 1; row < rows - 1; row++)
      for (let column = 1; column < columns - 1; column++) {
        const at = row * columns + column;
        const beside = depth[at - 1] < Infinity && depth[at + 1] < Infinity;
        const stacked =
          depth[at - columns] < Infinity || depth[at + columns] < Infinity;
        if (depth[at] < Infinity || !beside || !stacked) continue;
        depth[at] = depth[at - 1];
        light[at] = (light[at - 1] + light[at + 1]) / 2;
      }
  }

  private print() {
    const { columns, rows, cell, ratio, depth, light, stamps } = this;
    const width = stamps.width / RAMP.length;
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let at = 0; at < columns * rows; at++) {
      if (depth[at] === Infinity) continue;
      const character = Math.min(
        RAMP.length - 1,
        Math.floor(light[at] * RAMP.length),
      );
      this.context.drawImage(
        stamps,
        character * width,
        0,
        width,
        stamps.height,
        Math.round((at % columns) * cell.width * ratio),
        Math.round(Math.floor(at / columns) * cell.height * ratio),
        width,
        stamps.height,
      );
    }
  }
}
