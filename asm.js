// asm.js — Low-level computation module
// AssemblyScript-compatible logic + JS fallback so it runs in any browser.

export const Asm = {
  /**
   * Weighted moving average — assembly-style tight loop with typed arrays.
   * @param {Float64Array} data
   * @param {number} window
   * @returns {Float64Array}
   */
  weightedMA(data, window) {
    const n = data.length;
    const out = new Float64Array(n);
    let sum = 0.0;
    let wsum = 0.0;

    // Compute weights: 1..window
    for (let w = 1; w <= window; w++) wsum += w;

    for (let i = 0; i < n; i++) {
      sum = 0.0;
      for (let k = 0; k < window; k++) {
        const idx = i - k;
        if (idx >= 0) sum += data[idx] * (window - k);
      }
      out[i] = sum / wsum;
    }
    return out;
  },

  /**
   * Fast max/min/mean over typed array — pointer-like loop.
   */
  stats(arr) {
    let min = Infinity, max = -Infinity, sum = 0.0;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
    }
    return { min, max, mean: sum / arr.length };
  },

  /**
   * CRC-32 checksum — classic bitwise assembly algorithm.
   */
  crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
      }
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
};