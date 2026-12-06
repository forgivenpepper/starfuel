/**
 * Silky 60fps Parabolic Flight & Sparkle Burst Engine for Yıldız Yakıtı.
 * Provides Toca-Boca / Pixar-smooth motion when dragging, dropping, or tapping
 * game assets into baskets, bookshelves, trays, and containers.
 */

export interface FlySpriteOptions {
  spriteUrl: string;
  fromRect: DOMRect;
  toRect: DOMRect;
  size?: number;
  durationMs?: number;
  onArrive?: () => void;
}

/**
 * Computes a natural damped physics tilt angle (degrees) based on horizontal pointer velocity.
 */
export function computeDragTilt(deltaXStep: number, prevTilt: number = 0): number {
  const target = Math.max(-16, Math.min(16, deltaXStep * 0.65));
  return prevTilt * 0.72 + target * 0.28;
}

/**
 * Spawns a crisp GPU-composited golden star/sparkle burst at viewport coordinates.
 */
export function spawnSparkleBurstAt(
  clientX: number,
  clientY: number,
  accentColor: string = '#FFD166'
): void {
  if (typeof document === 'undefined') return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const container = document.createElement('div');
  container.style.cssText = [
    'position:fixed',
    `left:${clientX}px`,
    `top:${clientY}px`,
    'width:0',
    'height:0',
    'pointer-events:none',
    'z-index:9998',
  ].join(';');

  // Expanding soft glow ring
  const ring = document.createElement('div');
  ring.style.cssText = [
    'position:absolute',
    'left:-26px',
    'top:-26px',
    'width:52px',
    'height:52px',
    'border-radius:9999px',
    `border:3px solid ${accentColor}`,
    `background:radial-gradient(circle, ${accentColor}55 0%, transparent 70%)`,
    'transform:scale(0.3)',
    'opacity:0.95',
    'transition:transform 420ms cubic-bezier(0.22,1,0.36,1), opacity 420ms ease-out',
  ].join(';');
  container.appendChild(ring);

  // 7 radial sparkle stars
  const count = 7;
  const particles: { el: HTMLDivElement; dx: number; dy: number; rot: number }[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = 28 + Math.random() * 24;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const pSize = 7 + Math.round(Math.random() * 5);

    const p = document.createElement('div');
    p.style.cssText = [
      'position:absolute',
      `left:${-pSize / 2}px`,
      `top:${-pSize / 2}px`,
      `width:${pSize}px`,
      `height:${pSize}px`,
      'border-radius:9999px',
      `background:${i % 2 === 0 ? accentColor : '#FFFDF2'}`,
      `box-shadow:0 0 8px ${accentColor}`,
      'transform:translate3d(0,0,0) scale(1)',
      'opacity:1',
      'transition:transform 460ms cubic-bezier(0.16,1,0.3,1), opacity 460ms ease-out',
    ].join(';');
    container.appendChild(p);
    particles.push({ el: p, dx, dy, rot: (Math.random() - 0.5) * 90 });
  }

  document.body.appendChild(container);

  requestAnimationFrame(() => {
    ring.style.transform = 'scale(1.65)';
    ring.style.opacity = '0';
    for (const item of particles) {
      item.el.style.transform = `translate3d(${item.dx}px, ${item.dy}px, 0) scale(0.2) rotate(${item.rot}deg)`;
      item.el.style.opacity = '0';
    }
  });

  window.setTimeout(() => {
    container.remove();
  }, 520);
}

/**
 * Animates a sprite image smoothly along a quadratic parabolic Bezier arc
 * from its current screen rect into a target container's screen rect at 60fps.
 */
export function flySpriteToTarget({
  spriteUrl,
  fromRect,
  toRect,
  size = 56,
  durationMs = 420,
  onArrive,
}: FlySpriteOptions): void {
  if (typeof document === 'undefined') {
    onArrive?.();
    return;
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const startX = fromRect.left + fromRect.width / 2;
  const startY = fromRect.top + fromRect.height / 2;
  const endX = toRect.left + toRect.width / 2;
  const endY = toRect.top + toRect.height / 2;

  if (reduced) {
    spawnSparkleBurstAt(endX, endY);
    onArrive?.();
    return;
  }

  const dist = Math.hypot(endX - startX, endY - startY);
  const arcLift = Math.max(46, Math.min(130, dist * 0.32));
  const ctrlX = (startX + endX) / 2;
  const ctrlY = Math.min(startY, endY) - arcLift;

  const flyer = document.createElement('div');
  flyer.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    `width:${size}px`,
    `height:${size}px`,
    'pointer-events:none',
    'z-index:9999',
    'will-change:transform,opacity',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'filter:drop-shadow(0 12px 14px rgba(45,28,12,0.38)) drop-shadow(0 0 12px rgba(255,214,102,0.75))',
  ].join(';');

  const img = document.createElement('img');
  img.src = spriteUrl;
  img.alt = '';
  img.draggable = false;
  img.style.cssText = 'width:100%;height:100%;object-fit:contain;';
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  const direction = endX >= startX ? 1 : -1;
  const t0 = performance.now();

  const step = (now: number) => {
    const rawT = Math.min(1, (now - t0) / durationMs);
    // Smooth ease-out-cubic with slight anticipation
    const t = 1 - Math.pow(1 - rawT, 3);
    const inv = 1 - t;

    const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
    const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
    const scale = 1.15 - 0.55 * t + Math.sin(rawT * Math.PI) * 0.16;
    const rot = Math.sin(rawT * Math.PI) * 16 * direction;
    const opacity = rawT > 0.85 ? 1 - (rawT - 0.85) / 0.15 : 1;

    flyer.style.transform = `translate3d(${x - size / 2}px, ${y - size / 2}px, 0) scale(${scale}) rotate(${rot}deg)`;
    flyer.style.opacity = String(Math.max(0, opacity));

    if (rawT < 1) {
      requestAnimationFrame(step);
    } else {
      flyer.remove();
      spawnSparkleBurstAt(endX, endY);
      onArrive?.();
    }
  };

  requestAnimationFrame(step);
}
