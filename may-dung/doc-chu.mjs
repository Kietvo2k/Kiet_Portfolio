// Đọc và hiểu các file ghi chú .txt. Cố hiểu ý người viết, không bắt lỗi vặt.
import { readFileSync } from 'node:fs';

export function giaiMa(buf) {
  let s;
  if (buf[0] === 0xff && buf[1] === 0xfe) s = new TextDecoder('utf-16le').decode(buf);
  else if (buf[0] === 0xfe && buf[1] === 0xff) s = new TextDecoder('utf-16be').decode(buf);
  else {
    try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch { s = new TextDecoder('windows-1258').decode(buf); }
  }
  return s.replace(/^\uFEFF/, '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u200B-\u200D\u2060]/g, '').replace(/\u00A0/g, ' ');
}
export const docFile = p => giaiMa(readFileSync(p));

// "Giải Thưởng" -> "giaithuong"
export const gon = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '');
// "Giải Thưởng" -> "giai-thuong"
export const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'muc';

export function lech(a, b) {
  if (a === b) return 0;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

const TEN_DONG = {
  ten: 'ten tenduan tengiai tengiaithuong tencuocthi tieude title name',
  tenngan: 'tenngan tengon tentat',
  motcau: 'motcau cauchinh caungan tomtat',
  canh: 'canh canhnen boicanh khungcanh',
  mota: 'mota motangan noidung gioithieu ghichu description note',
  vaitro: 'vaitro minhlam toilam emlam phanviec congviec nhiemvu role',
  congnghe: 'congnghe kynang congcu ngonngu tech technology tags',
  link: 'link lienket duongdan website web url demo',
  ma: 'manguon code source github git',
  nam: 'nam ngay thoigian ngaythang date year',
  trangthai: 'trangthai tinhtrang tiendo status',
  mau: 'mau mausac maunen color',
  vat: 'vat dovat hinh3d vat3d mondo',
  thutu: 'thutu vitri sapxep order',
  noibat: 'noibat uutien ghim featured',
  an: 'an andi hide',
  giai: 'giai giaithuong ketqua mucgiai hang thanhtich',
  donvi: 'donvi donvitochuc bantochuc tochuc noitochuc',
  anh: 'anh hinhanh hinh tenanh',
  email: 'email mail thudientu',
  dienthoai: 'dienthoai sodienthoai sdt phone', zalo: 'zalo sozalo linkzalo',
  facebook: 'facebook fb', instagram: 'instagram ig', youtube: 'youtube', tiktok: 'tiktok', linkedin: 'linkedin',
  tenmien: 'tenmien diachiweb domain',
};
const TRA = new Map(Object.entries(TEN_DONG).flatMap(([k, v]) => v.split(' ').map(a => [a, k])));

export function timTen(chu, choPhep) {
  const g = gon(chu);
  if (!g) return null;
  const co = k => k && (!choPhep || choPhep.includes(k)) ? k : null;
  if (TRA.has(g)) return co(TRA.get(g));
  const lap = g.replace(/(.)\1+$/, '$1'); if (lap !== g && TRA.has(lap)) return co(TRA.get(lap)); // “Tênn” → “Tên”
  let tot = null;
  if (g.length >= 4) for (const [a, k] of TRA) {
    if (a.length < 4 || !co(k)) continue;
    const l = lech(g, a);
    if (l <= (a.length >= 7 ? 2 : 1) && (!tot || l < tot.l)) tot = { k, l };
  }
  return tot && tot.k;
}

const DAI = new Set(['mota', 'vaitro']);

// Trả về { truong: {ten, mota, ...}, la: [dòng không hiểu] }
export function docGhiChu(text, choPhep, noi = ' ') {
  const t = {}, la = [], tuDo = [];
  let dang = null;
  const them = (k, v) => { t[k] = t[k] ? t[k] + (DAI.has(k) ? '\n' : ', ') + v : v; };
  for (const goc of text.split('\n')) {
    const dong = goc.trim();
    if (!dong) { if (dang !== 'mota') dang = null; else t.mota += '\n'; continue; }
    if (/^([-=_*~]\s*){3,}$/.test(dong) || /^(\/\/|<!--)/.test(dong)) continue;
    const m = dong.match(/^[#>\-*•+\s]*\**\s*([\p{L}][\p{L}\p{M}\p{N} _\/-]{0,28}?)\s*\**\s*[:：=]\s*\**\s*(.*)$/u);
    if (m && !/^https?$/i.test(m[1])) {
      const k = timTen(m[1], choPhep);
      if (k) { const v = m[2].trim(); dang = k; if (v) them(k, v); else if (DAI.has(k)) t[k] = t[k] || ''; continue; }
      if (m[1].trim().split(/\s+/).length <= 2 && m[2]) la.push({ ten: m[1].trim(), dong });
    }
    if (/^(https?:\/\/|www\.)\S+$/i.test(dong) && !t.link) { t.link = dong; continue; }
    const sach = dong.replace(/^[#>*•+-]+\s+/, '');
    if (dang && DAI.has(dang)) { t[dang] = t[dang] ? t[dang] + (t[dang].endsWith('\n') ? '\n' : noi) + sach : sach; }
    else { tuDo.push(sach); dang = 'mota'; t.mota = t.mota ? t.mota + '\n' + sach : sach; }
  }
  for (const k of Object.keys(t)) { t[k] = t[k].replace(/\n{2,}/g, '\n').trim(); if (!t[k]) delete t[k]; }
  return { t, la };
}

// Dòng này có phải dạng "Tên dòng: giá trị" mà trang hiểu không
export function laDong(dong, choPhep) {
  const m = dong.trim().match(/^[>\-*•+\s]*\**\s*([\p{L}][\p{L}\p{M}\p{N} _\/-]{0,28}?)\s*\**\s*[:：=]\s*\**\s*(.*)$/u);
  return m && !/^https?$/i.test(m[1]) ? timTen(m[1], choPhep) : null;
}

// Hiểu: 2026 | 5/2026 | 12/5/2026 | 2026-05-12 | tháng 5 năm 2026 | 2025 - 2026
export function docNgay(v) {
  if (!v) return null;
  const s = String(v).normalize('NFC').trim().toLowerCase();
  const nam = [...s.matchAll(/(?<!\d)(19|20)\d\d(?!\d)/g)].map(m => +m[0]);
  const hienNam = new Date().getFullYear();
  const ra = (y, m, d) => ({
    khoa: y * 10000 + (m || 0) * 100 + (d || 0),
    chu: d ? `${d}/${m}/${y}` : m ? `tháng ${m}/${y}` : `${y}`, nam: y,
    loi: y > hienNam + 1 ? `năm ${y} còn ở rất xa, kiểm tra lại giúp` : null,
  });
  if (!nam.length) {
    const ng = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2})$/);
    if (ng) return docNgay(`${ng[1]}/${ng[2]}/20${ng[3]}`);
    return { khoa: 0, chu: '', loi: `không đọc được ngày “${v}”` };
  }
  const y = nam[0];
  if (nam.length === 2 && nam[1] !== y) return { ...ra(Math.max(...nam)), chu: `${Math.min(...nam)} đến ${Math.max(...nam)}` };
  let d, m, a;
  if ((a = s.match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(19|20)\d\d/))) [d, m] = [+a[1], +a[2]];
  else if ((a = s.match(/(?:19|20)\d\d\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})/))) [m, d] = [+a[1], +a[2]];
  else if ((a = s.match(/(\d{1,2})\s*[\/.\-]\s*(19|20)\d\d/))) m = +a[1];
  else if ((a = s.match(/(?:19|20)\d\d\s*[\/.\-]\s*(\d{1,2})(?!\d)/))) m = +a[1];
  else if ((a = s.match(/(?:ngày\s*)?(\d{1,2})?\s*th(?:á|a)ng\s*(\d{1,2})/))) { d = a[1] ? +a[1] : undefined; m = +a[2]; }
  if (m !== undefined && (m < 1 || m > 12)) {
    if (d >= 1 && d <= 12 && m <= 31) [d, m] = [m, d];
    else return { ...ra(y), loi: `ngày “${v}” không có thật` };
  }
  if (d !== undefined && (d < 1 || d > new Date(y, m, 0).getDate())) return { ...ra(y, m), loi: `ngày “${v}” không có thật` };
  return ra(y, m, d);
}

export function docLink(v) {
  if (!v) return null;
  let s = (String(v).match(/\]\((\S+?)\)/)?.[1] || String(v)).trim().replace(/^<|>$/g, '').split(/\s+/)[0].replace(/[,.;]+$/, '');
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:/i.test(s) && !/^[\w.-]+:\d+/.test(s)) return { loi: true };
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  try { const u = new URL(s); if (!/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname)) return { loi: true }; return { url: u.href }; } catch { return { loi: true }; }
}

export const laCo = v => !!v && !/^(khong|ko|k|no|0|false|sai)$/.test(gon(v));
