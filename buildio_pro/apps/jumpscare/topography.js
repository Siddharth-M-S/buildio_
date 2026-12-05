export function startTopography(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};

  const surface = canvas.parentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const spacing = 9;
  let width = 0;
  let height = 0;
  let columns = 0;
  let rows = 0;
  let values = new Float32Array(0);
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = false;
  let startedAt = performance.now();

  function resize() {
    cancelAnimationFrame(frame);
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    columns = Math.ceil(width / spacing) + 1;
    rows = Math.ceil(height / spacing) + 1;
    values = new Float32Array(columns * rows);
    draw();
  }

  function field(x, y, time) {
    const px = pointerActive ? (x - pointerX) / Math.max(width, height) : 0;
    const py = pointerActive ? (y - pointerY) / Math.max(width, height) : 0;
    return (
      Math.sin(x * 0.011 + Math.sin(y * 0.008 + time * 0.3) * 1.55 + time * 0.16 + px * 1.8) +
      Math.sin(y * 0.012 - x * 0.004 + time * 0.2 + py * 1.8) * 0.82 +
      Math.sin((x + y) * 0.006 - time * 0.18) * 0.42
    );
  }

  function draw() {
    const time = reducedMotion.matches ? 0 : (performance.now() - startedAt) / 1000;
    context.clearRect(0, 0, width, height);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        values[row * columns + column] = field(column * spacing, row * spacing, time);
      }
    }

    context.lineWidth = 1;
    context.lineCap = "round";
    context.lineJoin = "round";
    for (let level = -2; level <= 2; level += 0.22) {
      context.strokeStyle = `rgba(13, 105, 101, ${0.22 + (2 - Math.abs(level)) * 0.055})`;
      context.beginPath();
      for (let row = 0; row < rows - 1; row++) {
        for (let column = 0; column < columns - 1; column++) {
          const top = row * columns + column;
          const bottom = top + columns;
          const low = Math.min(values[top], values[top + 1], values[bottom], values[bottom + 1]);
          const high = Math.max(values[top], values[top + 1], values[bottom], values[bottom + 1]);
          if (level <= low || level > high) continue;

          const x = column * spacing;
          const y = row * spacing;
          const corners = [
            [x, y, values[top]],
            [x + spacing, y, values[top + 1]],
            [x + spacing, y + spacing, values[bottom + 1]],
            [x, y + spacing, values[bottom]],
          ];
          const crossings = [];
          for (let edge = 0; edge < 4; edge++) {
            const a = corners[edge];
            const b = corners[(edge + 1) % 4];
            if ((a[2] < level) !== (b[2] < level)) {
              const amount = (level - a[2]) / (b[2] - a[2]);
              crossings.push([a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount]);
            }
          }
          for (let i = 0; i + 1 < crossings.length; i += 2) {
            context.moveTo(...crossings[i]);
            context.lineTo(...crossings[i + 1]);
          }
        }
      }
      context.stroke();
    }
    if (!reducedMotion.matches) frame = requestAnimationFrame(draw);
  }

  function movePointer(event) {
    const bounds = canvas.getBoundingClientRect();
    pointerX = event.clientX - bounds.left;
    pointerY = event.clientY - bounds.top;
    pointerActive = true;
  }

  function leavePointer() {
    pointerActive = false;
  }

  function motionChanged() {
    cancelAnimationFrame(frame);
    startedAt = performance.now();
    draw();
  }

  window.addEventListener("resize", resize);
  surface.addEventListener("pointermove", movePointer, { passive: true });
  surface.addEventListener("pointerleave", leavePointer);
  reducedMotion.addEventListener("change", motionChanged);
  resize();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    surface.removeEventListener("pointermove", movePointer);
    surface.removeEventListener("pointerleave", leavePointer);
    reducedMotion.removeEventListener("change", motionChanged);
  };
}
