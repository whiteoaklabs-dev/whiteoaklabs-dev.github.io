// A small QR encoder: byte mode, medium error correction, up to 106 bytes. It runs on the
// page so an invite link never has to be sent to a QR service.
(function (root) {
  "use strict";

  // Per version: data codewords, error-correction codewords per block, blocks.
  const VERSIONS = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];

  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = EXP[i + 255] = x;
    LOG[x] = i;
    x = (x << 1) ^ (x & 128 ? 0x11d : 0);
  }
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

  function correction(data, count) {
    let generator = [1];
    for (let i = 0; i < count; i++) {
      const next = new Array(generator.length + 1).fill(0);
      generator.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); });
      generator = next;
    }
    const rest = data.concat(new Array(count).fill(0));
    for (let i = 0; i < data.length; i++) {
      const lead = rest[i];
      if (lead) generator.forEach((g, j) => { rest[i + j] ^= mul(g, lead); });
    }
    return rest.slice(data.length);
  }

  function codewords(bytes, version) {
    const [capacity, ecCount, blocks] = VERSIONS[version];
    const bits = [];
    const push = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1); };
    push(4, 4);
    push(bytes.length, 8);
    bytes.forEach((b) => push(b, 8));
    push(0, Math.min(4, capacity * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

    const size = capacity / blocks;
    const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
    const checks = parts.map((part) => correction(part, ecCount));
    const out = [];
    for (let i = 0; i < size; i++) parts.forEach((part) => out.push(part[i]));
    for (let i = 0; i < ecCount; i++) checks.forEach((check) => out.push(check[i]));
    return out;
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  function draw(words, version, mask) {
    const n = 17 + version * 4;
    const grid = Array.from({ length: n }, () => new Array(n).fill(null));
    const finder = (row, col) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        if (row + r < 0 || row + r >= n || col + c < 0 || col + c >= n) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        grid[row + r][col + c] = ring !== 2 && ring !== 4;
      }
    };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    if (version > 1) {
      const at = n - 7;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
        grid[at + r][at + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
      }
    }
    for (let i = 8; i < n - 8; i++) grid[6][i] = grid[i][6] = i % 2 === 0;

    // Format: medium correction is 00, followed by the mask, with its own check bits.
    let check = mask << 10;
    for (let i = 14; i >= 10; i--) if ((check >> i) & 1) check ^= 0x537 << (i - 10);
    const format = ((mask << 10) | check) ^ 0x5412;
    const bit = (i) => ((format >> i) & 1) === 1;
    for (let i = 0; i < 15; i++) {
      const row = i < 6 ? i : i < 8 ? i + 1 : n - 15 + i;
      const col = i < 8 ? n - 1 - i : i < 9 ? 7 : 14 - i;
      grid[row][8] = bit(i);
      grid[8][col] = bit(i);
    }
    grid[n - 8][8] = true;

    let index = 0;
    for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
      if (right === 6) right--;
      for (let step = 0; step < n; step++) {
        const row = up ? n - 1 - step : step;
        for (const col of [right, right - 1]) {
          if (grid[row][col] !== null) continue;
          const word = words[index >> 3] || 0;
          grid[row][col] = (((word >> (7 - (index & 7))) & 1) === 1) !== MASKS[mask](row, col);
          index++;
        }
      }
    }
    return grid;
  }

  // Lower is easier to scan: long runs, solid squares and lopsided light and dark all cost.
  function penalty(grid) {
    const n = grid.length;
    let score = 0, dark = 0;
    const run = (cell) => {
      let length = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && cell(i) === cell(i - 1)) length++;
        else { if (length > 4) score += length - 2; length = 1; }
      }
    };
    for (let i = 0; i < n; i++) {
      run((j) => grid[i][j]);
      run((j) => grid[j][i]);
      for (let j = 0; j < n; j++) {
        if (grid[i][j]) dark++;
        if (i && j && grid[i][j] === grid[i - 1][j] && grid[i][j] === grid[i][j - 1] && grid[i][j] === grid[i - 1][j - 1]) score += 3;
      }
    }
    return score + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
  }

  /** The code as rows of booleans, or null if the text is too long. */
  function matrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const version = VERSIONS.findIndex((v) => v && bytes.length <= v[0] - 2);
    if (version < 1) return null;
    const words = codewords(bytes, version);
    return MASKS.map((_, mask) => draw(words, version, mask))
      .reduce((best, grid) => (penalty(grid) < penalty(best) ? grid : best));
  }

  /** The code as an SVG string with the quiet zone scanners need. */
  function svg(text, label) {
    const grid = matrix(text);
    if (!grid) return "";
    const size = grid.length + 8;
    let path = "";
    grid.forEach((row, r) => row.forEach((on, c) => { if (on) path += `M${c + 4} ${r + 4}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges">` +
      `<path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${path}"/></svg>`;
  }

  root.StakeQR = { matrix, svg };
  if (typeof module !== "undefined") module.exports = root.StakeQR;
})(typeof window === "undefined" ? globalThis : window);
