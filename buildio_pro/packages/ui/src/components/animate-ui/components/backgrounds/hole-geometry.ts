export type HoleDisc = { p: number; x: number; y: number; w: number; h: number };
export type HolePoint = { x: number; y: number };
export type HoleClip = { disc: HoleDisc; i: number; path: Path2D | null };

export type HoleGeometry = {
  rect: { width: number; height: number };
  discs: HoleDisc[];
  lines: HolePoint[][];
  clip: HoleClip;
  startDisc: HoleDisc;
  endDisc: HoleDisc;
  linesCanvas: HTMLCanvasElement | null;
};

export function tweenDisc(geometry: HoleGeometry, disc: HoleDisc) {
  const { startDisc, endDisc } = geometry;
  disc.x = startDisc.x + (endDisc.x - startDisc.x) * disc.p;
  const eased = disc.p === 0 ? 0 : Math.pow(2, 10 * (disc.p - 1));
  disc.y = startDisc.y + (endDisc.y - startDisc.y) * eased;
  disc.w = startDisc.w + (endDisc.w - startDisc.w) * disc.p;
  disc.h = startDisc.h + (endDisc.h - startDisc.h) * disc.p;
}

export function setDiscs(geometry: HoleGeometry, numberOfDiscs: number) {
  const { width, height } = geometry.rect;
  geometry.discs = [];
  geometry.startDisc = { p: 0, x: width * 0.5, y: height * 0.45, w: width * 0.75, h: height * 0.7 };
  geometry.endDisc = { p: 1, x: width * 0.5, y: height * 0.95, w: 0, h: 0 };
  let prevBottom = height;
  geometry.clip = { ...geometry.clip, i: -1, path: null };
  for (let i = 0; i < numberOfDiscs; i++) {
    const disc = { p: i / numberOfDiscs, x: 0, y: 0, w: 0, h: 0 };
    tweenDisc(geometry, disc);
    const bottom = disc.y + disc.h;
    if (bottom <= prevBottom) geometry.clip = { ...geometry.clip, disc: { ...disc }, i };
    prevBottom = bottom;
    geometry.discs.push(disc);
  }
  const disc = geometry.clip.disc;
  const path = new Path2D();
  path.ellipse(disc.x, disc.y, disc.w, disc.h, 0, 0, Math.PI * 2);
  path.rect(disc.x - disc.w, 0, disc.w * 2, disc.y);
  geometry.clip.path = path;
}

export function setLines(
  geometry: HoleGeometry,
  numberOfLines: number,
  strokeColor: string,
) {
  const { width, height } = geometry.rect;
  geometry.lines = Array.from({ length: numberOfLines }, () => []);
  const linesAngle = (Math.PI * 2) / numberOfLines;
  geometry.discs.forEach((disc) => {
    for (let i = 0; i < numberOfLines; i++) {
      const angle = i * linesAngle;
      geometry.lines[i]?.push({
        x: disc.x + Math.cos(angle) * disc.w,
        y: disc.y + Math.sin(angle) * disc.h,
      });
    }
  });
  const offCanvas = document.createElement('canvas');
  offCanvas.width = width;
  offCanvas.height = height;
  const ctx = offCanvas.getContext('2d');
  const clipPath = geometry.clip.path;
  if (!ctx || !clipPath) return;
  geometry.lines.forEach((line) => {
    ctx.save();
    let lineIsIn = false;
    line.forEach((p1, j) => {
      if (j === 0) return;
      const p0 = line[j - 1];
      if (!p0) return;
      if (
        !lineIsIn &&
        (ctx.isPointInPath(clipPath, p1.x, p1.y) ||
          ctx.isPointInStroke(clipPath, p1.x, p1.y))
      ) lineIsIn = true;
      else if (lineIsIn) ctx.clip(clipPath);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.closePath();
    });
    ctx.restore();
  });
  geometry.linesCanvas = offCanvas;
}
