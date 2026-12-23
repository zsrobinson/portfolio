/** Matches a canvas's pixels to its size on the page, and returns that size. */
export function fit(canvas: HTMLCanvasElement) {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const { clientWidth: width, clientHeight: height } = canvas;
  const across = Math.round(width * ratio);
  const down = Math.round(height * ratio);
  // setting either one clears the canvas, so only do it when needed
  if (canvas.width !== across) canvas.width = across;
  if (canvas.height !== down) canvas.height = down;
  return { width, height, ratio };
}

/** The size of a typed character, for text rather than for models. */
export const TYPE = { size: 12, width: 7.05, height: 13 };

/** Types a pair of tall square brackets around whatever is on a canvas. */
export function bracket(canvas: HTMLCanvasElement, color: string) {
  const context = canvas.getContext("2d")!;
  const { width, height, ratio } = fit(canvas);
  const rows = Math.floor(height / TYPE.height);
  context.save();
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.font = `500 ${TYPE.size}px ${getComputedStyle(canvas).fontFamily}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = color;
  for (let row = 0; row < rows; row++) {
    const y = height - (rows - row - 0.5) * TYPE.height;
    const corner = row === 0 || row === rows - 1;
    [...(corner ? "+-" : "|")].forEach((character, i) => {
      const x = (i + 0.5) * TYPE.width;
      context.fillText(character, x, y);
      context.fillText(character, width - x, y);
    });
  }
  context.restore();
}
