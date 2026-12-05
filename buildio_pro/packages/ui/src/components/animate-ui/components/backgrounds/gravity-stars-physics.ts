import * as React from 'react';

type MouseGravity = 'attract' | 'repel';

type GlowAnimation = 'instant' | 'ease' | 'spring';

type StarsInteractionType = 'bounce' | 'merge';

type GravityStarsProps = {
  starsCount?: number;
  starsSize?: number;
  starsOpacity?: number;
  glowIntensity?: number;
  glowAnimation?: GlowAnimation;
  movementSpeed?: number;
  mouseInfluence?: number;
  mouseGravity?: MouseGravity;
  gravityStrength?: number;
  starsInteraction?: boolean;
  starsInteractionType?: StarsInteractionType;
} & React.ComponentProps<'div'>;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  baseOpacity: number;
  mass: number;
  glowMultiplier?: number;
  glowVelocity?: number;
};

function stepGravityStars(
  stars: Particle[],
  w: number,
  h: number,
  mouse: { x: number; y: number },
  {
    mouseInfluence,
    mouseGravity,
    gravityStrength,
    glowAnimation,
    starsInteraction,
    starsInteractionType,
  }: Required<
    Pick<
      GravityStarsProps,
      | 'mouseInfluence'
      | 'mouseGravity'
      | 'gravityStrength'
      | 'glowAnimation'
      | 'starsInteraction'
      | 'starsInteractionType'
    >
  >,
) {
  for (let i = 0; i < stars.length; i++) {
    const p = stars[i];
    if (!p) continue;

    const dx = mouse.x - p.x;
    const dy = mouse.y - p.y;
    const dist = Math.hypot(dx, dy);

    if (dist < mouseInfluence && dist > 0) {
      const force = (mouseInfluence - dist) / mouseInfluence;
      const nx = dx / dist;
      const ny = dy / dist;
      const g = force * (gravityStrength * 0.001);

      if (mouseGravity === 'attract') {
        p.vx += nx * g;
        p.vy += ny * g;
      } else if (mouseGravity === 'repel') {
        p.vx -= nx * g;
        p.vy -= ny * g;
      }

      p.opacity = Math.min(1, p.baseOpacity + force * 0.4);

      const targetGlow = 1 + force * 2;
      const currentGlow = p.glowMultiplier || 1;

      if (glowAnimation === 'instant') {
        p.glowMultiplier = targetGlow;
      } else if (glowAnimation === 'ease') {
        const ease = 0.15;
        p.glowMultiplier = currentGlow + (targetGlow - currentGlow) * ease;
      } else {
        const spring = (targetGlow - currentGlow) * 0.2;
        const damping = 0.85;
        p.glowVelocity = (p.glowVelocity || 0) * damping + spring;
        p.glowMultiplier = currentGlow + (p.glowVelocity || 0);
      }
    } else {
      p.opacity = Math.max(p.baseOpacity * 0.3, p.opacity - 0.02);
      const targetGlow = 1;
      const currentGlow = p.glowMultiplier || 1;
      if (glowAnimation === 'instant') {
        p.glowMultiplier = targetGlow;
      } else if (glowAnimation === 'ease') {
        const ease = 0.08;
        p.glowMultiplier = Math.max(
          1,
          currentGlow + (targetGlow - currentGlow) * ease,
        );
      } else {
        const spring = (targetGlow - currentGlow) * 0.15;
        const damping = 0.9;
        p.glowVelocity = (p.glowVelocity || 0) * damping + spring;
        p.glowMultiplier = Math.max(1, currentGlow + (p.glowVelocity || 0));
      }
    }

    if (starsInteraction) {
      for (let j = i + 1; j < stars.length; j++) {
        const o = stars[j];
        if (!o) continue;
        const dx2 = o.x - p.x;
        const dy2 = o.y - p.y;
        const d = Math.hypot(dx2, dy2);
        const minD = p.size + o.size + 5;
        if (d < minD && d > 0) {
          if (starsInteractionType === 'bounce') {
            const nx = dx2 / d;
            const ny = dy2 / d;
            const rvx = p.vx - o.vx;
            const rvy = p.vy - o.vy;
            const speed = rvx * nx + rvy * ny;
            if (speed < 0) continue;
            const impulse = (2 * speed) / (p.mass + o.mass);
            p.vx -= impulse * o.mass * nx;
            p.vy -= impulse * o.mass * ny;
            o.vx += impulse * p.mass * nx;
            o.vy += impulse * p.mass * ny;
            const overlap = minD - d;
            const sx = nx * overlap * 0.5;
            const sy = ny * overlap * 0.5;
            p.x -= sx;
            p.y -= sy;
            o.x += sx;
            o.y += sy;
          } else {
            const mergeForce = (minD - d) / minD;
            p.glowMultiplier = (p.glowMultiplier || 1) + mergeForce * 0.5;
            o.glowMultiplier = (o.glowMultiplier || 1) + mergeForce * 0.5;
            const af = mergeForce * 0.01;
            p.vx += dx2 * af;
            p.vy += dy2 * af;
            o.vx -= dx2 * af;
            o.vy -= dy2 * af;
          }
        }
      }
    }

    p.x += p.vx;
    p.y += p.vy;

    p.vx += (Math.random() - 0.5) * 0.001;
    p.vy += (Math.random() - 0.5) * 0.001;

    p.vx *= 0.999;
    p.vy *= 0.999;

    if (p.x < 0) p.x = w;
    if (p.x > w) p.x = 0;
    if (p.y < 0) p.y = h;
    if (p.y > h) p.y = 0;
  }
}

export { type GravityStarsProps, type Particle, stepGravityStars };
