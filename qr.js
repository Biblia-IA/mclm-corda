// Gerador de QR Code sem biblioteca (modo byte, correção M, versões 1 a 10).
window.gerarQR = function (txt) {
  const bytes = Array.from(new TextEncoder().encode(txt));
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const brutos = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; };
  const dados = v => Math.floor(brutos(v) / 8) - ECC[v] * BLOCOS[v];
  let v = 1; while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dados(v) * 8) v++;
  if (v > 10) throw new Error('texto grande demais');
  const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  const cap = dados(v) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  const mulGF = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((b >>> i) & 1) * a; } return z & 255; };
  const div = g => { const r = new Array(g).fill(0); r[g - 1] = 1; let root = 1; for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { r[j] = mulGF(r[j], root); if (j + 1 < g) r[j] ^= r[j + 1]; } root = mulGF(root, 2); } return r; };
  const rest = (d, dv) => { const r = dv.map(() => 0); for (const b of d) { const f = b ^ r.shift(); r.push(0); dv.forEach((c, i) => { r[i] ^= mulGF(c, f); }); } return r; };

  const nb = BLOCOS[v], el = ECC[v], tot = Math.floor(brutos(v) / 8), curtos = nb - tot % nb, tamCurto = Math.floor(tot / nb);
  const blocos = [], dv = div(el); let k = 0;
  for (let i = 0; i < nb; i++) {
    const d = cw.slice(k, k + tamCurto - el + (i < curtos ? 0 : 1)); k += d.length;
    const e = rest(d, dv); const cheio = d.slice(); if (i < curtos) cheio.push(null); blocos.push(cheio.concat(e));
  }
  const fim = [];
  for (let i = 0; i < blocos[0].length; i++) blocos.forEach((b, j) => { if (i !== tamCurto - el || j >= curtos) fim.push(b[i]); });

  const n = v * 4 + 17, m = [], f = [];
  for (let y = 0; y < n; y++) { m.push(new Array(n).fill(false)); f.push(new Array(n).fill(false)); }
  const set = (x, y, c) => { m[y][x] = c; f[y][x] = true; };
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  if (v >= 2) {
    const na = Math.floor(v / 7) + 2, st = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6];
    for (let p = n - 7; pos.length < na; p -= st) pos.splice(1, 0, p);
    pos.forEach((ax, i) => pos.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  const formato = mask => {
    const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, g(i));
    set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i));
    set(8, n - 8, true);
  };
  formato(0);
  if (v >= 7) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const c = ((b >>> i) & 1) !== 0, a = n - 11 + i % 3, z = Math.floor(i / 3); set(a, z, c); set(z, a, c); }
  }
  let bi = 0;
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = dir - j, sobe = ((dir + 1) & 2) === 0, y = sobe ? n - 1 - vert : vert;
      if (!f[y][x] && bi < fim.length * 8) { m[y][x] = ((fim[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
    }
  }
  const mascara = g => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!f[y][x]) {
    const t = [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, x * y % 2 + x * y % 3 === 0, (x * y % 2 + x * y % 3) % 2 === 0, ((x + y) % 2 + x * y % 3) % 2 === 0][g];
    if (t) m[y][x] = !m[y][x];
  } };
  const pena = () => {
    let p = 0;
    for (let y = 0; y < n; y++) { let run = 1; for (let x = 1; x < n; x++) { if (m[y][x] === m[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let x = 0; x < n; x++) { let run = 1; for (let y = 1; y < n; y++) { if (m[y][x] === m[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    let esc = 0; m.forEach(l => l.forEach(c => { if (c) esc++; })); p += Math.floor(Math.abs(esc * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  };
  let melhor = 0, min = Infinity;
  for (let g = 0; g < 8; g++) { mascara(g); formato(g); const p = pena(); if (p < min) { min = p; melhor = g; } mascara(g); }
  mascara(melhor); formato(melhor);
  return m;
};
