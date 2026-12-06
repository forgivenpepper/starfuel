/**
 * Custom Interactive Balance-Scale Physics & Placement Engine for Yıldız Yakıtı.
 * Provides:
 * - Realistic damped harmonic spring oscillation (`runScaleSpringOscillation`)
 *   when children drop produce or antique weights onto either brass pan.
 * - Live torque/equilibrium calculation (`computeScalePhysics`) for beam tilt,
 *   porcelain dial needle angle, and child-friendly Turkish guidance states.
 * - Smooth cubic-eased gram counter animation (`animateGramCounter`).
 */

export type ScaleSide = 'left' | 'right';

export interface ScalePlaceableItem {
  id: string;
  label: string;
  shortLabel: string;
  grams: number;
  targetSide: ScaleSide;
  sprite: string;
  kind: 'produce' | 'weight';
}

export type ScaleBalanceStatus =
  | 'empty'
  | 'left-heavy'
  | 'right-heavy'
  | 'balanced-partial'
  | 'balanced-complete';

export interface ScalePhysicsSnapshot {
  leftGrams: number;
  rightGrams: number;
  totalProduceGrams: number;
  /** Target equilibrium beam angle in degrees (-18 = left heavy, +18 = right heavy, 0 = balanced) */
  targetBeamAngle: number;
  /** Porcelain analog dial needle angle in degrees (-105 at 0g -> +105 at 1000g) */
  dialNeedleAngle: number;
  status: ScaleBalanceStatus;
  isComplete: boolean;
  guidanceText: string;
}

export const MARKET_SCALE_ITEMS: ScalePlaceableItem[] = [
  {
    id: 'apple',
    label: 'Kırmızı Elma',
    shortLabel: 'Elma',
    grams: 350,
    targetSide: 'left',
    sprite: '/assets/sprites/apple.png',
    kind: 'produce',
  },
  {
    id: 'bread',
    label: 'Köy Ekmeği',
    shortLabel: 'Ekmek',
    grams: 500,
    targetSide: 'left',
    sprite: '/assets/sprites/bread.png',
    kind: 'produce',
  },
  {
    id: 'weight-350',
    label: '350 g Ağırlık',
    shortLabel: '350 g',
    grams: 350,
    targetSide: 'right',
    sprite: '/assets/sprites/scale-weight.png',
    kind: 'weight',
  },
  {
    id: 'weight-500',
    label: '500 g Ağırlık',
    shortLabel: '500 g',
    grams: 500,
    targetSide: 'right',
    sprite: '/assets/sprites/scale-weight.png',
    kind: 'weight',
  },
];

/**
 * Computes live physical torque, beam angle, dial angle, and child-friendly guidance
 * from the items currently placed on the left (produce) and right (weights) pans.
 */
export function computeScalePhysics(
  leftItemIds: string[],
  rightItemIds: string[],
  catalog: ScalePlaceableItem[] = MARKET_SCALE_ITEMS
): ScalePhysicsSnapshot {
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const leftGrams = leftItemIds.reduce((sum, id) => sum + (byId.get(id)?.grams || 0), 0);
  const rightGrams = rightItemIds.reduce((sum, id) => sum + (byId.get(id)?.grams || 0), 0);

  const requiredProduce = catalog.filter((i) => i.kind === 'produce');
  const allProducePlaced = requiredProduce.every((p) => leftItemIds.includes(p.id));

  // Net torque: negative tilts left pan downward, positive tilts right pan downward
  const netDiff = rightGrams - leftGrams;
  const maxReferenceGrams = 850;
  // Subtle non-linear curve so even a single 350g apple produces a satisfying tilt
  const normalized = Math.max(-1, Math.min(1, netDiff / maxReferenceGrams));
  const curved = Math.sign(normalized) * Math.pow(Math.abs(normalized), 0.78);
  const targetBeamAngle = Number((curved * 17.5).toFixed(2));

  // Dial displays weighed produce grams (or right pan if only weights are on)
  const dialGrams = leftGrams > 0 ? leftGrams : rightGrams;
  const dialNeedleAngle = -105 + (Math.min(1000, dialGrams) / 1000) * 210;

  let status: ScaleBalanceStatus = 'empty';
  let guidanceText = 'Elma ve ekmeği sol kefeye sürükle veya dokun!';

  if (leftGrams === 0 && rightGrams === 0) {
    status = 'empty';
    guidanceText = 'Elma ve ekmeği sol kefeye sürükleyip koy!';
  } else if (leftGrams === rightGrams && allProducePlaced) {
    status = 'balanced-complete';
    guidanceText = `Harika! Tam ${leftGrams} g dengede! ✓`;
  } else if (leftGrams === rightGrams && leftGrams > 0) {
    status = 'balanced-partial';
    guidanceText = `Süper denge (${leftGrams} g)! Şimdi diğer ürünü de sol kefeye koy!`;
  } else if (leftGrams > rightGrams) {
    status = 'left-heavy';
    const needed = leftGrams - rightGrams;
    guidanceText = !allProducePlaced
      ? `Sol kefe ağır bastı! ${needed} g ağırlığı sağ kefeye koy veya diğer ürünü ekle!`
      : `Dengelemek için sağ kefeye ${needed} g ağırlık sürükle!`;
  } else {
    status = 'right-heavy';
    guidanceText = 'Sağ kefe ağır bastı! Elma ve ekmeği sol kefeye koyup dengele!';
  }

  return {
    leftGrams,
    rightGrams,
    totalProduceGrams: leftGrams,
    targetBeamAngle,
    dialNeedleAngle,
    status,
    isComplete: status === 'balanced-complete',
    guidanceText,
  };
}

/**
 * Runs a real 60fps damped harmonic spring oscillation for the balance beam
 * whenever an item drops onto a pan. Returns a cancel function.
 *
 * Physics equation:
 *   theta(t) = target + (initial - target + impulse) * e^(-damping * t) * cos(omega * t)
 */
export function runScaleSpringOscillation(options: {
  fromAngle: number;
  targetAngle: number;
  impactImpulse?: number;
  damping?: number;
  frequency?: number;
  onUpdate: (angle: number) => void;
  onSettled?: () => void;
}): () => void {
  const {
    fromAngle,
    targetAngle,
    impactImpulse = 0,
    damping = 4.6,
    frequency = 12.5,
    onUpdate,
    onSettled,
  } = options;

  if (typeof window === 'undefined') {
    onUpdate(targetAngle);
    onSettled?.();
    return () => {};
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    onUpdate(targetAngle);
    onSettled?.();
    return () => {};
  }

  let rafId = 0;
  let cancelled = false;
  const startMs = performance.now();
  const initialDisplacement = fromAngle - targetAngle;
  // Combine displacement + initial drop velocity impulse for authentic physical bounce
  const A = initialDisplacement;
  const B = (damping * initialDisplacement + impactImpulse) / frequency;

  const step = (now: number) => {
    if (cancelled) return;
    const t = (now - startMs) / 1000;
    const decay = Math.exp(-damping * t);
    const offset = decay * (A * Math.cos(frequency * t) + B * Math.sin(frequency * t));
    const current = Math.max(-21, Math.min(21, targetAngle + offset));
    onUpdate(current);

    if (t < 1.35 && (Math.abs(offset) > 0.08 || t < 0.28)) {
      rafId = requestAnimationFrame(step);
    } else {
      onUpdate(targetAngle);
      onSettled?.();
    }
  };

  rafId = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}

/**
 * Smoothly animates a numeric readout (e.g. gram counter) using ease-out-cubic.
 */
export function animateGramCounter(
  from: number,
  to: number,
  durationMs: number,
  onTick: (value: number) => void
): () => void {
  if (typeof window === 'undefined' || from === to) {
    onTick(to);
    return () => {};
  }

  let rafId = 0;
  let cancelled = false;
  const start = performance.now();

  const step = (now: number) => {
    if (cancelled) return;
    const p = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - p, 3);
    onTick(Math.round(from + (to - from) * eased));
    if (p < 1) {
      rafId = requestAnimationFrame(step);
    }
  };

  rafId = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}
