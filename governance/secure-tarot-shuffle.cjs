'use strict';
// Candidate utility only: do not use for deterministic daily cards or overwrite deployed site.
function secureIndex(maxExclusive, getRandomValues = globalThis.crypto?.getRandomValues?.bind(globalThis.crypto)) {
  if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 0x100000000) throw new RangeError('invalid upper bound');
  if (typeof getRandomValues !== 'function') throw new Error('CSPRNG unavailable');
  const range = 0x100000000;
  const threshold = range - (range % maxExclusive);
  const buffer = new Uint32Array(1);
  for (;;) {
    getRandomValues(buffer);
    const n = buffer[0];
    if (n < threshold) return n % maxExclusive;
  }
}
function secureShuffle(deck, getRandomValues) {
  if (!Array.isArray(deck)) throw new TypeError('deck must be an array');
  const result = deck.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = secureIndex(i + 1, getRandomValues);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function secureOrientation(getRandomValues) { return secureIndex(2, getRandomValues) === 1; }
module.exports = {secureIndex,secureShuffle,secureOrientation};
