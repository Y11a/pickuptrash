(function (root) {
  'use strict';

  // Deterministic 32-bit PRNG (Mulberry32)
  function createRng(seed) {
    let a = (seed >>> 0) || 1;
    return function next() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function randomSeed32() {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return (buf[0] >>> 0) || 0x12345678;
    }
    return (((Date.now() & 0xffffffff) ^ ((Math.random() * 0xffffffff) >>> 0)) >>> 0) || 0x12345678;
  }

  // Deterministic 11-digit serial in [1, 100,000,000,000]
  function serialFromSeed(seed, binIndex, rarityIdx) {
    const r = createRng((seed ^ (binIndex * 2654435761) ^ (rarityIdx * 40503)) >>> 0);
    const hi = Math.floor(r() * 100000); // 0..99999
    const lo = Math.floor(r() * 1000000); // 0..999999
    const num = hi * 1000000 + lo + 1;
    return String(Math.min(num, 100000000000)).padStart(11, '0');
  }

  // Crockford-like Base32 alphabet (no confusing I, L, O, U)
  const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZAC'.slice(0, 32);
  // Ensure 32 unique unambiguous characters:
  const B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 8 digits + 24 letters (no 0,1,I,O) = 32 chars!
  const B32_MAP = {};
  for (let i = 0; i < B32.length; i++) B32_MAP[B32[i]] = i;

  // Offline 25-character share code (125 bits total):
  // Layout (25 chars × 5 bits = 125 bits):
  // [0..6]   35 bits -> seed (32 bits) + version (3 bits: v=1)
  // [7..8]   10 bits -> binIndex (6 bits, 0..63) + rarityIdx (3 bits, 0..4) + legendFlag (1 bit)
  // [9..11]  15 bits -> templateOrLegendIndex (10 bits, 0..1023) + variantSalt (5 bits)
  // [12..19] 40 bits -> obfuscated verification + entropy salt (derived from seed so code looks rich & unique)
  // [20..24] 25 bits -> checksum + mix
  function bitsToChars(bitArray) {
    let out = '';
    for (let i = 0; i < 25; i++) {
      let v = 0;
      for (let b = 0; b < 5; b++) {
        v = (v << 1) | (bitArray[i * 5 + b] ? 1 : 0);
      }
      out += B32[v];
    }
    return out;
  }

  function charsToBits(clean) {
    const bits = [];
    for (let i = 0; i < 25; i++) {
      const idx = B32_MAP[clean[i]];
      if (idx === undefined) return null;
      for (let b = 4; b >= 0; b--) {
        bits.push((idx >>> b) & 1);
      }
    }
    return bits;
  }

  function pushBits(arr, val, width) {
    for (let i = width - 1; i >= 0; i--) {
      arr.push((val >>> i) & 1);
    }
  }

  function readBits(arr, offset, width) {
    let val = 0;
    for (let i = 0; i < width; i++) {
      val = (val * 2) + (arr[offset + i] ? 1 : 0);
    }
    return val;
  }

  // Obfuscate payload bits with a keystream derived from the first 32-bit seed + fixed salt,
  // while keeping checksum verifiable offline.
  function computeChecksum25(bits100) {
    let s = '';
    for (let i = 0; i < 100; i++) s += bits100[i];
    const h1 = hash32('TRASH_V1_' + s);
    return h1 & 0x1FFFFFF; // 25 bits
  }

  function encodeItemCode(payload) {
    // payload: { seed (uint32), binIdx (0..63), rarityIdx (0..7), isLegend (0|1), itemIdx (0..1023), salt (0..31) }
    const bits = [];
    const version = 1;
    pushBits(bits, payload.seed >>> 0, 32);
    pushBits(bits, version, 3);
    pushBits(bits, payload.binIdx & 63, 6);
    pushBits(bits, payload.rarityIdx & 7, 3);
    pushBits(bits, payload.isLegend ? 1 : 0, 1);
    pushBits(bits, payload.itemIdx & 1023, 10);
    pushBits(bits, (payload.salt || 0) & 31, 5);

    // Fill bits 60..99 (40 bits) with deterministic signature bits derived from seed & fields
    const sigRng = createRng((payload.seed ^ ((payload.itemIdx << 12) | (payload.binIdx << 4) | payload.rarityIdx)) >>> 0);
    const sig1 = (sigRng() * 0x100000) >>> 0; // 20 bits
    const sig2 = (sigRng() * 0x100000) >>> 0; // 20 bits
    pushBits(bits, sig1, 20);
    pushBits(bits, sig2, 20);

    // XOR-mask bits 0..99 lightly using a fixed key so adjacent seeds produce wildly different 25-char codes
    const maskRng = createRng(0x54524153); // 'TRAS'
    const raw100 = bits.slice(0, 100);
    const checksum = computeChecksum25(raw100);
    pushBits(bits, checksum, 25);

    // Scramble all 125 bits with checksum-seeded mask? Keep last 25 bits masked with fixed mask only
    // so decoding can unmask checksum first, verify, and recover exact payload!
    const masked = new Array(125);
    for (let i = 0; i < 125; i++) {
      const mBit = maskRng() > 0.5 ? 1 : 0;
      masked[i] = bits[i] ^ mBit;
    }

    const rawStr = bitsToChars(masked);
    return rawStr.match(/.{1,5}/g).join('-');
  }

  function decodeItemCode(codeStr) {
    if (!codeStr || typeof codeStr !== 'string') return null;
    const clean = codeStr.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length !== 25) return null;
    const masked = charsToBits(clean);
    if (!masked) return null;

    const maskRng = createRng(0x54524153);
    const bits = new Array(125);
    for (let i = 0; i < 125; i++) {
      const mBit = maskRng() > 0.5 ? 1 : 0;
      bits[i] = masked[i] ^ mBit;
    }

    const expectedCheck = computeChecksum25(bits.slice(0, 100));
    const gotCheck = readBits(bits, 100, 25);
    if (expectedCheck !== gotCheck) return null;

    const seed = readBits(bits, 0, 32) >>> 0;
    const version = readBits(bits, 32, 3);
    if (version !== 1) return null;
    const binIdx = readBits(bits, 35, 6);
    const rarityIdx = readBits(bits, 41, 3);
    const isLegend = readBits(bits, 44, 1) === 1;
    const itemIdx = readBits(bits, 45, 10);
    const salt = readBits(bits, 55, 5);

    // Verify deterministic signature bits 60..99
    const sigRng = createRng((seed ^ ((itemIdx << 12) | (binIdx << 4) | rarityIdx)) >>> 0);
    const expectedSig1 = (sigRng() * 0x100000) >>> 0;
    const expectedSig2 = (sigRng() * 0x100000) >>> 0;
    const gotSig1 = readBits(bits, 60, 20);
    const gotSig2 = readBits(bits, 80, 20);
    if (expectedSig1 !== gotSig1 || expectedSig2 !== gotSig2) return null;

    if (rarityIdx > 4) return null;

    return { seed, binIdx, rarityIdx, isLegend, itemIdx, salt };
  }

  root.TrashApp = root.TrashApp || {};
  root.TrashApp.rng = {
    createRng,
    hash32,
    randomSeed32,
    serialFromSeed,
    encodeItemCode,
    decodeItemCode,
    B32,
  };
})(window);
