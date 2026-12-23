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
