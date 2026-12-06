/**
 * Minimal QR code encoder for short links (the desktop "Install on your phone" card).
 *
 * Byte mode, error correction level M, versions 1–6 (up to 106 bytes, enough for any
 * page address we show). Follows ISO/IEC 18004; the structure mirrors Project Nayuki's
 * reference encoder. Returns rows of booleans (true = dark), without the quiet zone.
 */

/** Per version 1–6 at level M: error-correction codewords per block, and number of blocks. */
const EC_M: Record<number, { ecPerBlock: number; blocks: number }> = {
  1: { ecPerBlock: 10, blocks: 1 },
  2: { ecPerBlock: 16, blocks: 1 },
  3: { ecPerBlock: 26, blocks: 1 },
  4: { ecPerBlock: 18, blocks: 2 },
  5: { ecPerBlock: 24, blocks: 2 },
  6: { ecPerBlock: 16, blocks: 4 },
};
/** All codewords (data + error correction) per version; versions 1–6 have no version-info block. */
const TOTAL_CODEWORDS: Record<number, number> = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172 };
const MAX_VERSION = 6;

function dataCodewords(version: number): number {
  const { ecPerBlock, blocks } = EC_M[version];
  return TOTAL_CODEWORDS[version] - ecPerBlock * blocks;
}

// ---- Reed-Solomon over GF(256), polynomial 0x11D ----

function gfMul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** Generator polynomial of the given degree, highest coefficient first, leading 1 left out. */
export function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

/** Error-correction codewords for `data`. */
export function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    divisor.forEach((coef, i) => (result[i] ^= gfMul(coef, factor)));
  }
  return result;
}

// ---- Format information (level M = 00) ----

/** 15 format bits for level M and the mask, BCH-coded and XOR-masked. */
export function formatBits(mask: number): number {
  const data = (0 << 3) | mask; // level M's indicator is 00
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

// ---- The symbol ----

class QrSymbol {
  readonly version: number;
  readonly size: number;
  readonly modules: boolean[][];
  readonly isFunction: boolean[][];

  constructor(version: number) {
    this.version = version;
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
    this.isFunction = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
  }

  /** x = column, y = row. */
  setFunction(x: number, y: number, dark: boolean) {
    this.modules[y][x] = dark;
    this.isFunction[y][x] = true;
  }

  drawFunctionPatterns() {
    const s = this.size;
    for (let i = 0; i < s; i++) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    this.drawFinder(3, 3);
    this.drawFinder(s - 4, 3);
    this.drawFinder(3, s - 4);
    // Versions 2–6 have a single alignment pattern, near the bottom-right corner.
    if (this.version >= 2) this.drawAlignment(s - 7, s - 7);
    // Reserve the format areas (real bits are drawn once the mask is chosen).
    this.drawFormat(0);
  }

  drawFinder(cx: number, cy: number) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= this.size || y >= this.size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        this.setFunction(x, y, dist !== 2 && dist !== 4);
      }
    }
  }

  drawAlignment(cx: number, cy: number) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }

  drawFormat(mask: number) {
    const bits = formatBits(mask);
    const bit = (i: number) => ((bits >>> i) & 1) !== 0;
    const s = this.size;
    // Around the top-left finder.
    for (let i = 0; i <= 5; i++) this.setFunction(8, i, bit(i));
    this.setFunction(8, 7, bit(6));
    this.setFunction(8, 8, bit(7));
    this.setFunction(7, 8, bit(8));
    for (let i = 9; i < 15; i++) this.setFunction(14 - i, 8, bit(i));
    // The copy split between the other two finders.
    for (let i = 0; i < 8; i++) this.setFunction(s - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) this.setFunction(8, s - 15 + i, bit(i));
    this.setFunction(8, s - 8, true); // the dark module
  }

  drawCodewords(codewords: number[]) {
    const s = this.size;
    let i = 0;
    for (let right = s - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // skip the vertical timing column
      for (let vert = 0; vert < s; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? s - 1 - vert : vert;
          if (!this.isFunction[y][x] && i < codewords.length * 8) {
            this.modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
          // Remainder bits stay light (false).
        }
      }
    }
  }

  applyMask(mask: number) {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (this.isFunction[y][x]) continue;
        let invert: boolean;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        }
        if (invert) this.modules[y][x] = !this.modules[y][x];
      }
    }
  }

  /** The standard's penalty score; lower reads better. */
  penalty(): number {
    const s = this.size;
    const m = this.modules;
    let score = 0;
    // Rule 1: runs of 5+ same-colour modules in a row or column.
    for (let a = 0; a < s; a++) {
      for (const horizontal of [true, false]) {
        let run = 1;
        for (let b = 1; b < s; b++) {
          const cur = horizontal ? m[a][b] : m[b][a];
          const prev = horizontal ? m[a][b - 1] : m[b - 1][a];
          if (cur === prev) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks of one colour.
    for (let y = 0; y < s - 1; y++) {
      for (let x = 0; x < s - 1; x++) {
        const c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3;
      }
    }
    // Rule 3: finder-like 1:1:3:1:1 patterns with 4 light modules on one side.
    const pattern = [true, false, true, true, true, false, true];
    const at = (horizontal: boolean, a: number, b: number) => (horizontal ? m[a][b] : m[b][a]);
    for (let a = 0; a < s; a++) {
      for (const horizontal of [true, false]) {
        for (let b = 0; b + 7 <= s; b++) {
          if (!pattern.every((p, k) => at(horizontal, a, b + k) === p)) continue;
          const lightBefore = [1, 2, 3, 4].every((k) => b - k < 0 || !at(horizontal, a, b - k));
          const lightAfter = [0, 1, 2, 3].every((k) => b + 7 + k >= s || !at(horizontal, a, b + 7 + k));
          if (lightBefore || lightAfter) score += 40;
        }
      }
    }
    // Rule 4: balance of dark and light.
    let dark = 0;
    for (const row of m) for (const c of row) if (c) dark++;
    const total = s * s;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, k) * 10;
    return score;
  }
}

/** Data codewords: byte-mode header, the bytes, terminator, then pad bytes. */
function encodeData(bytes: Uint8Array, version: number): number[] {
  const capacityBits = dataCodewords(version) * 8;
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, 8); // count: 8 bits for versions 1–9
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((acc, b) => (acc << 1) | b, 0));
  for (let pad = 0xec; out.length < dataCodewords(version); pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/** Split into blocks, add error correction, interleave. All blocks are the same size at level M, v1–6. */
function addErrorCorrection(data: number[], version: number): number[] {
  const { ecPerBlock, blocks } = EC_M[version];
  const perBlock = data.length / blocks;
  const divisor = rsDivisor(ecPerBlock);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  for (let b = 0; b < blocks; b++) {
    const block = data.slice(b * perBlock, (b + 1) * perBlock);
    dataBlocks.push(block);
    ecBlocks.push(rsRemainder(block, divisor));
  }
  const out: number[] = [];
  for (let i = 0; i < perBlock; i++) for (const block of dataBlocks) out.push(block[i]);
  for (let i = 0; i < ecPerBlock; i++) for (const block of ecBlocks) out.push(block[i]);
  return out;
}

/** QR modules for `text`, or null if it is too long for version 6. */
export function qrMatrix(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version <= MAX_VERSION && bytes.length + 2 > dataCodewords(version)) version++;
  if (version > MAX_VERSION) return null;

  const codewords = addErrorCorrection(encodeData(bytes, version), version);
  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const symbol = new QrSymbol(version);
    symbol.drawFunctionPatterns();
    symbol.drawCodewords(codewords);
    symbol.applyMask(mask);
    symbol.drawFormat(mask);
    const score = symbol.penalty();
    if (score < bestScore) {
      bestScore = score;
      best = symbol.modules;
    }
  }
  return best;
}
