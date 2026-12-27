// Tính cách ngắt dòng để tên dài hay ngắn đều đầy bề ngang mà không tràn.
import { readFileSync } from 'node:fs';
const R = JSON.parse(readFileSync(new URL('./be-rong.json', import.meta.url), 'utf8'));
export const rong = s => [...s.normalize('NFC')].reduce((t, c) => t + (R[c] ?? .56) + .012, 0);
// Chỗ được phép ngắt: khoảng trắng, sau dấu nối, và giữa hai từ dính nhau kiểu SmartGardenAI
const manh = (ten, dinh) => ten.trim().split(/\s+/).flatMap((t, i) => { const p = dinh ? t.split(/(?<=-)|(?<=\p{Ll})(?=\p{Lu})/u) : [t]; return p.map((c, j) => ({ c, cach: i && !j ? ' ' : '' })); });
// Chia thành đúng n dòng sao cho dòng dài nhất là ngắn nhất
function chia(m, n) {
  let tot = null;
  const di = (i, con, ds) => {
    if (!con) { if (i < m.length) return; const r = Math.max(...ds.map(rong)); if (!tot || r < tot.r) tot = { r, ds }; return; }
    let s = ''; for (let j = i; j < m.length - (con - 1); j++) { s += (j > i ? m[j].cach : '') + m[j].c; di(j + 1, con - 1, [...ds, s]); }
  };
  if (m.length > 14) { // tên quá dài thì ngắt theo bề rộng cho nhanh
    const muc = rong(m.map(x => x.cach + x.c).join('')) / n * 1.12; const ds = []; let s = '';
    for (const x of m) { if (s && rong(s + x.cach + x.c) > muc) { ds.push(s); s = x.c; } else s += (s ? x.cach : '') + x.c; } ds.push(s); return { r: Math.max(...ds.map(rong)), ds };
  }
  di(0, n, []); return tot;
}
// Dòng có bị ngắt giữa một từ không (A6- / HBT). Chỉ chịu ngắt kiểu đó khi chữ to hơn hẳn.
const tach = (ten, ds) => ds.join(' ').replace(/\s+/g, ' ') !== ten.trim().replace(/\s+/g, ' ');
// khung: tỉ lệ rộng / cao của chỗ đặt chữ. Chọn số dòng cho cỡ chữ lớn nhất.
export function xep(ten, khung, toiDa, dinh = false) {
  const m = manh(ten, dinh); let tot = null;
  for (let n = 1; n <= Math.min(toiDa, m.length); n++) { const k = chia(m, n); if (!k) continue; const co = Math.min(khung / k.r, 1 / k.ds.length); const cat = tach(ten, k.ds); if (!tot || co > tot.co * (cat ? 1.25 : 1.04)) tot = { co, ...k }; }
  return { dong: tot.ds, rong: +(tot.r + .04).toFixed(3) };
}
