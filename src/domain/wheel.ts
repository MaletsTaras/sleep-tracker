/**
 * Арифметика барабана, що крутиться по колу: після 23 знову 0, після 59 — 00.
 *
 * Сам список прокрутки скінченний, тому значення повторюються кількома «колами»:
 * барабан стоїть у середньому колі, а коли прокрутка зупиниться в іншому —
 * непомітно повертається назад (там ті самі числа).
 */

/** Скільки щонайменше рядків має бути з кожного боку від середнього кола. */
const MIN_ITEMS_EACH_SIDE = 72;

/** Значення в межах 0..count-1: -1 → count-1, count → 0. */
export function wrapIndex(index: number, count: number): number {
  return ((index % count) + count) % count;
}

/** Скільки кіл із кожного боку від середнього. */
export function sideCycles(count: number): number {
  return Math.ceil(MIN_ITEMS_EACH_SIDE / count);
}

/** Усього рядків у списку. */
export function wheelLength(count: number): number {
  return count * (sideCycles(count) * 2 + 1);
}

/** Рядок зі значенням `value` в середньому колі. */
export function homeIndex(value: number, count: number): number {
  return sideCycles(count) * count + wrapIndex(value, count);
}

/** Найближчий до `from` рядок зі значенням `value`: з 23 до 0 — один крок уперед, а не 23 назад. */
export function nearestIndex(from: number, value: number, count: number): number {
  let delta = wrapIndex(value - from, count);
  if (delta > count / 2) delta -= count;
  return from + delta;
}

/** Відстань між двома рядками по колу (для притлумлення сусідніх чисел). */
export function cyclicDistance(a: number, b: number, count: number): number {
  const forward = wrapIndex(a - b, count);
  return Math.min(forward, count - forward);
}

/**
 * Позиції, до яких прилипає барабан: окрема для кожного рядка.
 *
 * Саме списком, а не кроком (`snapToInterval`): Android обрізає крок до цілих пікселів
 * (115,5 → 115), і похибка накопичується з кожним рядком — далеко від початку списку барабан
 * зупинявся б між числами. Позиція, обрізана окремо, хибить менш ніж на піксель.
 */
export function snapOffsets(count: number, itemHeight: number): number[] {
  return Array.from({ length: wheelLength(count) }, (_, index) => index * itemHeight);
}
