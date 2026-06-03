// ═══════════════════════════════════════════════════════════
//  TDA Z — VALID KEYS (50 keys, ZEV-XXX-XXX format)
//  Single-use: localStorage tracks consumed keys.
// ═══════════════════════════════════════════════════════════
export const VALID_KEYS = [
  'ZEV-A1B-C2D', 'ZEV-E3F-G4H', 'ZEV-I5J-K6L', 'ZEV-M7N-O8P', 'ZEV-Q9R-S0T',
  'ZEV-U1V-W2X', 'ZEV-Y3Z-A4B', 'ZEV-C5D-E6F', 'ZEV-G7H-I8J', 'ZEV-K9L-M0N',
  'ZEV-O1P-Q2R', 'ZEV-S3T-U4V', 'ZEV-W5X-Y6Z', 'ZEV-A7B-C8D', 'ZEV-E9F-G0H',
  'ZEV-I1J-K2L', 'ZEV-M3N-O4P', 'ZEV-Q5R-S6T', 'ZEV-U7V-W8X', 'ZEV-Y9Z-A0B',
  'ZEV-C1D-E2F', 'ZEV-G3H-I4J', 'ZEV-K5L-M6N', 'ZEV-O7P-Q8R', 'ZEV-S9T-U0V',
  'ZEV-W1X-Y2Z', 'ZEV-A3B-C4D', 'ZEV-E5F-G6H', 'ZEV-I7J-K8L', 'ZEV-M9N-O0P',
  'ZEV-Q1R-S2T', 'ZEV-U3V-W4X', 'ZEV-Y5Z-A6B', 'ZEV-C7D-E8F', 'ZEV-G9H-I0J',
  'ZEV-K1L-M2N', 'ZEV-O3P-Q4R', 'ZEV-S5T-U6V', 'ZEV-W7X-Y8Z', 'ZEV-A9B-C0D',
  'ZEV-E1F-G2H', 'ZEV-I3J-K4L', 'ZEV-M5N-O6P', 'ZEV-Q7R-S8T', 'ZEV-U9V-W0X',
  'ZEV-Y1Z-A2B', 'ZEV-C3D-E4F', 'ZEV-G5H-I6J', 'ZEV-K7L-M8N', 'ZEV-O9P-Q0R'
];

const USED_KEYS_LS = 'tdaz_used_keys_v3';

/**
 * Returns the Set of already-used keys from localStorage.
 */
export function getUsedKeys() {
  try {
    const raw = localStorage.getItem(USED_KEYS_LS);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}

/**
 * Marks a key as used in localStorage.
 * @param {string} key
 */
export function markKeyUsed(key) {
  const used = getUsedKeys();
  used.add(key.toUpperCase());
  localStorage.setItem(USED_KEYS_LS, JSON.stringify([...used]));
}

/**
 * Checks if a key is valid AND has not been used yet.
 * @param {string} key
 * @returns {{ ok: boolean, reason: string }}
 */
export function validateKey(key) {
  const normalized = key.trim().toUpperCase();
  if (!VALID_KEYS.includes(normalized)) {
    return { ok: false, reason: 'Key không hợp lệ hoặc không tồn tại.' };
  }
  const used = getUsedKeys();
  if (used.has(normalized)) {
    return { ok: false, reason: 'Key này đã được sử dụng và không còn hiệu lực.' };
  }
  return { ok: true, reason: 'Key hợp lệ.' };
}

/**
 * Returns count of remaining (unused) valid keys.
 */
export function getRemainingCount() {
  const used = getUsedKeys();
  return VALID_KEYS.filter(k => !used.has(k)).length;
}
