// Meadow Derby — random.js
// Seeded PRNG (xor126) for deterministic game states with ?seed=N

import { FIELD } from './config.js';
export { FIELD };

// 64-bit state stored as two 32-bit words
export function createRandom(seed) {
  // Initialize state from seed; odd seed ensures non-zero state
  let x = seed | 0;
  let y = (seed * 0x5DEECE66D + 0xB) | 0;

  return function random() {
    // Xorshift64+ algorithm
    const e = x;
    x = y;
    y = y ^ (y >>> 13);
    y = y ^ (y >>> 17);
    y = y ^ (e >>> 5);

    // Return double-precision float in [0, 1)
    const combined = (x + y) | 0;
    return (combined >>> 0) / 4294967296;
  };
}

// Fast deterministic integer in range [min, max]
export function integerInRange(random, min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}

// Choose one from array by weighted random
export function weightedChoice(random, choices) {
  const total = choices.reduce((sum, c) => sum + c.weight, 0);
  const rand = random() * total;
  let running = 0;
  for (const c of choices) {
    running += c.weight;
    if (rand < running) return c.value;
  }
  return choices[choices.length - 1].value;
}