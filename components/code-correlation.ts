// A 15-chip maximal-length binary sequence, x^4 + x + 1.
// An idealized teaching example, not a transmitted satellite ranging code.
const bits = [1, 1, 1, 1];
while (bits.length < 15) {
  const i = bits.length - 4;
  bits.push(bits[i] ^ bits[i + 1]);
}
export const code = bits.map(bit => 2 * bit - 1);
export const length = code.length;
export const receivedDelay = 6;
export const initialDelay = 2;

export function replica(delay: number) {
  return code.map((_, i) => code[((i - delay) % length + length) % length]);
}
export const received = replica(receivedDelay);
export function correlation(delay: number) {
  return replica(delay).reduce((sum, chip, i) => sum + chip * received[i], 0) / length;
}
export const scores = code.map((_, delay) => correlation(delay));
export const peak = scores.indexOf(Math.max(...scores));
