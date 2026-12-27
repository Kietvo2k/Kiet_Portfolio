// Gom các file trong thư mục noi-dung thành danh sách dự án, giải thưởng...
import { readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { docFile, docGhiChu, docNgay, docLink, gon, slug, lech, laCo } from './doc-chu.mjs';
import { DUOI_ANH, DUOI_CHUA_DOC } from './anh.mjs';

const GHI_CHU = /\.(txt|md|markdown|text)$/i;
const RAC = /^(\.|_|~\$|thumbs\.db$|desktop\.ini$|readme(\.|$))/i;
const nfc = s => s.normalize('NFC');
const boDuoi = f => nfc(f).replace(/(\.(txt|md|markdown|text|jpe?g|jfif|png|webp|gif|avif|tiff?|heic|heif|bmp|svg|pdf|docx?))+$/i, '').trim();
const boSo = s => s.replace(/\s*(\(\d+\)|- copy|- bản sao|copy)$/i, '').trim();
export const tenMayAnh = s => /^(img|dsc|dscn|dscf|pxl|mvimg|photo|image|anh|hinh|screenshot|screen ?shot|chup ?man ?hinh|zalo|fb_img|received|untitled|scan|camscanner)?[\s_\-()]*\d[\d\s_\-.()]*(at[\d\s._-]+)?$|^(screenshot|img_|dsc_|z\d{8,}|fb_img|received_|photo_20|pxl_|camscanner)|^[0-9a-f-]{16,}$/i.test(nfc(s).trim());

function lietKe(dir) {
  try { return readdirSync(dir, { withFileTypes: true }).filter(e => !RAC.test(e.name)).sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })); }
  catch { return []; }
}

// Tách "2026 - AI Young Guru - Giải Nhì" thành năm, tên, giải
export function tachTen(ten) {
  let s = nfc(ten).trim();
  if (!/\s/.test(s) && /[-_]/.test(s)) s = s.replace(/^((?:19|20)\d\d(?:-\d\d?){0,2})[-_]+/, '$1 - ').replace(/^(.*?)( - )?([^ ]*)$/, (_, a, b, c) => a + (b || '') + c.replace(/[-_]+/g, ' '));
  const phan = s.split(/\s+[-–—|]+\s*|\s*[-–—|]+\s+|\s*_\s*/).map(x => x.trim()).filter(Boolean);
  const r = {}, con = [];
  for (const p of phan) {
    if (!r.nam && /^(?:(?:0?[1-9]|[12]\d|3[01])[.\-])?(?:(?:0?[1-9]|1[0-2])[.\-])?(19|20)\d\d$|^(19|20)\d\d([.\-]\d\d?){0,2}$/.test(p)) r.nam = p.replace(/\./g, '/');
    else con.push(p);
  }
  if (!r.nam && con[0]) { const m = con[0].match(/^((?:19|20)\d\d)\s+(.+)$/); if (m) { r.nam = m[1]; con[0] = m[2]; } }
  r.ten = con[0]; if (con.length > 1) r.giai = con.slice(1).join(', ');
  return r;
}

export function gomThuMuc(goc, muc, choPhep, bao, { anhMotMinh }) {
  const dir = path.join(goc, muc);
  const nhom = new Map();
  const anhLe = [];
  const lay = (ten) => { const k = gon(ten) || ten; if (!nhom.has(k)) nhom.set(k, { ten, note: null, anh: [], thuMuc: false }); return nhom.get(k); };
  const o = f => `noi-dung/${muc}/${nfc(f)}`;

  const nhanFile = (f, full, n) => {
    if (GHI_CHU.test(f) || !/\.[a-z0-9]{1,8}$/i.test(f)) {
      if (n.note) bao.nhac(o(f), 'có hai ghi chú cho cùng một mục, trang dùng ghi chú đầu tiên', 'Gộp hai ghi chú làm một rồi xóa file thừa.');
      else n.note = { f, full };
    } else if (DUOI_ANH.test(f)) n.anh.push({ f, full });
    else if (DUOI_CHUA_DOC.test(f)) bao.loi(o(f), `trang chưa hiện được loại file .${f.split('.').pop().toLowerCase()}`, /pdf$/i.test(f) ? 'Mở file PDF, chụp màn hình trang giấy khen rồi tải ảnh đó lên, đặt cùng tên.' : /docx?$/i.test(f) ? 'Mở file Word, chép chữ sang một file .txt cùng tên.' : 'Đổi sang ảnh .jpg hoặc .png.');
    else bao.nhac(o(f), 'loại file này trang không dùng tới nên bỏ qua', 'Ghi chú dùng .txt, ảnh dùng .jpg hoặc .png.');
  };

  for (const e of lietKe(dir)) {
    const full = path.join(dir, e.name);
    let laThuMuc = e.isDirectory(); if (e.isSymbolicLink()) { try { laThuMuc = statSync(full).isDirectory(); } catch { continue; } }
    if (laThuMuc) {
      const con = lietKe(full).filter(x => x.isFile());
      if (!con.length) continue;
      const n = lay(nfc(e.name)); n.thuMuc = true;
      for (const c of con) nhanFile(`${e.name}/${c.name}`, path.join(full, c.name), n);
      continue;
    }
    if (DUOI_CHUA_DOC.test(e.name) || (!DUOI_ANH.test(e.name) && !GHI_CHU.test(e.name) && /\.[a-z0-9]{1,8}$/i.test(e.name))) { nhanFile(e.name, full, {}); continue; }
    nhanFile(e.name, full, lay(boSo(boDuoi(e.name))));
  }

  // Đọc các ghi chú
  const muon = [];
  for (const n of nhom.values()) if (n.note) {
    let chu = '';
    try { chu = docFile(n.note.full); } catch { bao.loi(o(n.note.f), 'không mở được ghi chú này', 'Tạo lại file .txt và dán nội dung vào.'); }
    const { t, la } = docGhiChu(chu, choPhep);
    n.t = t; n.la = la; n.rong = !chu.trim();
    if (t.anh) muon.push([n, t.anh]);
  }

  // Thả ảnh bằng khen cho một giải đã có ghi chú: tên giống là ghép, kể cả khi tên ảnh ghi thêm mức giải
  if (anhMotMinh) for (const [k, n] of [...nhom]) {
    if (n.note || !n.anh.length || tenMayAnh(n.ten)) continue;
    const a = tachTen(n.ten);
    const n2 = [...nhom.values()].find(x => x.note && (() => {
      const b = tachTen(x.ten), nam = x.t.nam || b.nam, giai = x.t.giai || b.giai, ten = [x.t.ten, b.ten].filter(Boolean).map(gon), g = gon(a.ten || '');
      return g.length > 3 && ten.some(y => y === g || (g.length > 9 && lech(y, g) <= 2)) && (!a.nam || !nam || String(nam).includes(a.nam.slice(0, 4)) || a.nam.includes(nam)) && (!a.giai || !giai || gon(a.giai) === gon(giai));
    })());
    if (n2) { n2.anh.push(...n.anh); n2.t.giai ||= a.giai; if (!n2.t.giai) delete n2.t.giai; nhom.delete(k); }
  }

  // Ảnh không có ghi chú cùng tên: thử ghép với ghi chú có tên gần giống
  for (const [k, n] of [...nhom]) {
    if (n.note || !n.anh.length) continue;
    let gan = null;
    for (const [k2, n2] of nhom) if (n2.note && k2 !== k) {
      const l = lech(k, k2), ngan = Math.min(k.length, k2.length);
      if ((ngan >= 5 && l <= Math.max(1, Math.floor(ngan / 6))) || (ngan >= 5 && (k.startsWith(k2) || k2.startsWith(k)) && !anhMotMinh)) { if (!gan || l < gan.l) gan = { n2, l }; }
    }
    if (gan) {
      gan.n2.anh.push(...n.anh); nhom.delete(k);
      bao.nhac(o(n.anh[0].f), `tên ảnh hơi khác tên ghi chú nên trang đoán ảnh này của “${gan.n2.ten}”`, `Nếu đoán đúng thì thôi. Muốn chắc thì đổi tên ảnh thành “${gan.n2.ten}.jpg”.`);
    }
  }

  // Ghi chú có dòng "Ảnh: ten-file.jpg"
  for (const [n, ds] of muon) for (const mot of ds.split(/[,;]+/).map(x => x.trim()).filter(Boolean)) {
    const g = gon(boDuoi(mot)); const n2 = [...nhom.values()].find(x => x !== n && !x.note && x.anh.some(a => gon(boDuoi(path.basename(a.f))) === g));
    if (n2) { n.anh.push(...n2.anh); for (const [k, v] of nhom) if (v === n2) nhom.delete(k); }
    else if (!n.anh.some(a => gon(boDuoi(path.basename(a.f))) === g)) bao.loi(o(n.note.f), `ghi chú nhắc tới ảnh “${mot}” nhưng không thấy ảnh đó`, `Tải ảnh lên thư mục noi-dung/${muc}, hoặc xóa dòng “Ảnh:”.`);
  }

  const ra = [];
  for (const n of nhom.values()) {
    const file = o(n.note ? n.note.f : n.anh[0]?.f ?? n.ten);
    if (!n.note) {
      if (!n.anh.length) continue;
      if (!anhMotMinh) { bao.loi(file, 'có ảnh nhưng chưa có ghi chú nào cùng tên nên chưa hiện lên trang', `Tạo ghi chú “${n.ten}.txt”, hoặc đổi tên ảnh cho giống ghi chú đã có.`); continue; }
      if (tenMayAnh(n.ten)) { bao.loi(file, 'tên ảnh là tên do máy đặt nên trang không biết đây là gì, chưa hiện lên', 'Đổi tên ảnh theo mẫu “2026 - Tên cuộc thi - Giải gì.jpg”.'); continue; }
      n.t = {}; n.la = [];
    }
    const t = n.t;
    if (laCo(t.an)) continue;
    const tuTen = tachTen(n.ten);
    if (!anhMotMinh && !t.nam && tuTen.nam) t.nam = tuTen.nam;
    const x = { file, khoa: gon(n.ten), anhFile: n.anh, ...t };
    if (anhMotMinh) { x.ten = t.ten || tuTen.ten; x.nam = t.nam || tuTen.nam; x.giai = t.giai || tuTen.giai; }
    else x.ten = t.ten || (tuTen.nam ? [tuTen.ten, tuTen.giai].filter(Boolean).join(' - ') : n.ten);
    if (!x.ten) { bao.loi(file, 'không biết tên của mục này', 'Thêm dòng “Tên: ...” ở đầu ghi chú.'); continue; }
    if (n.rong) bao.nhac(file, 'ghi chú còn trống, trang chỉ hiện được tên', 'Thêm vài dòng theo mẫu trong README.');
    const ng = docNgay(x.nam); x.ngay = ng && ng.chu ? ng : null;
    if (ng?.loi) bao.loi(file, ng.loi, ng.chu ? `Trang tạm ghi “${ng.chu}”. Sửa dòng “Năm:” thành ví dụ “Năm: 2026” hoặc “Năm: 5/2026”.` : 'Trang bỏ trống năm. Viết lại ví dụ “Năm: 2026” hoặc “Năm: 5/2026”.');
    for (const k of ['link', 'ma']) if (x[k]) {
      const l = docLink(x[k].split(/,\s+/)[0]);
      if (l.loi) { bao.loi(file, `đường link “${x[k]}” không mở được`, 'Chép lại link từ thanh địa chỉ của trình duyệt, bắt đầu bằng https://'); delete x[k]; } else x[k] = l.url;
    }
    for (const l of n.la) bao.nhac(file, `không nhận ra dòng “${l.ten}:” nên trang coi là mô tả`, 'Xem lại tên dòng trong README nếu bạn muốn nó nằm chỗ khác.');
    if (x.thutu) { const so = parseFloat(String(x.thutu).replace(',', '.')); if (Number.isFinite(so)) x.thutu = so; else { bao.nhac(file, `“Thứ tự: ${x.thutu}” không phải số nên bỏ qua`, 'Ghi số, ví dụ “Thứ tự: 1”.'); delete x.thutu; } }
    ra.push(x);
  }
  // Có thứ tự thì theo thứ tự, còn lại mới nhất lên trước
  ra.sort((a, b) => (a.thutu ?? 1e6) - (b.thutu ?? 1e6) || (b.ngay?.khoa ?? 0) - (a.ngay?.khoa ?? 0) || a.ten.localeCompare(b.ten, 'vi'));
  const daCo = new Set(), idDung = new Set();
  return ra.filter(x => {
    const k = gon(x.ten) + (x.nam || '') + gon(x.giai || '');
    if (daCo.has(k)) bao.nhac(x.file, `“${x.ten}” xuất hiện hai lần`, 'Xóa bớt một file nếu bị trùng.');
    daCo.add(k);
    let id = slug(x.ten), i = 2; while (idDung.has(id)) id = `${slug(x.ten)}-${i++}`; idDung.add(id); x.id = id;
    return true;
  });
}

export function docKyNang(file, bao) {
  if (!existsSync(file)) return [];
  const ds = []; let nay = null;
  for (const d of docFile(file).split('\n').map(x => x.trim())) {
    if (!d || /^(\/\/|<!--)/.test(d)) { if (!d) nay = nay && nay.moTa ? null : nay; continue; }
    const m = d.match(/^[#>*•\-\s]*([^:：]{2,40})[:：]\s*(.+)$/);
    if (m && !/^https?$/i.test(m[1])) { nay = { ten: m[1].trim(), gi: m[2].split(/\s*[,;]\s*/).filter(Boolean), moTa: '' }; ds.push(nay); }
    else if (nay) nay.moTa += (nay.moTa ? ' ' : '') + d;
    else { nay = { ten: d.replace(/[:：]$/, ''), gi: [], moTa: '' }; ds.push(nay); }
  }
  if (!ds.length) bao.nhac('noi-dung/ky-nang.txt', 'chưa có kỹ năng nào nên phần này đang ẩn', 'Viết mỗi nhóm một dòng, ví dụ “Làm web: HTML, CSS”.');
  return ds;
}

export function docThongTin(file, bao) {
  const macDinh = { ten: 'Võ Tuấn Kiệt', lienHe: [], tenmien: '' };
  if (!existsSync(file)) { bao.loi('noi-dung/thong-tin.txt', 'không thấy file này', 'Tạo lại file thong-tin.txt theo mẫu trong README.'); return macDinh; }
  const { t } = docGhiChu(docFile(file), ['ten', 'mota', 'email', 'dienthoai', 'ma', 'facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'tenmien', 'link'], '\n');
  const r = { ...macDinh, ...t, lienHe: [] };
  const mau = 'Chép lại link từ thanh địa chỉ của trình duyệt.';
  if (t.email) { if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.email)) r.lienHe.push({ ten: 'Email', chu: t.email, url: `mailto:${t.email}` }); else bao.loi('noi-dung/thong-tin.txt', `email “${t.email}” viết chưa đúng`, 'Email có dạng ten@gmail.com.'); }
  if (t.dienthoai) { const so = t.dienthoai.replace(/[^\d+]/g, ''); if (so.length >= 9 && so.length <= 13) r.lienHe.push({ ten: 'Điện thoại', chu: t.dienthoai, url: `tel:${so}` }); else bao.loi('noi-dung/thong-tin.txt', `số điện thoại “${t.dienthoai}” chưa đúng`, 'Ghi đủ 10 số.'); }
  for (const [k, ten] of [['ma', 'GitHub'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['link', 'Trang khác']]) if (t[k]) {
    const l = docLink(t[k]); if (l.loi) bao.loi('noi-dung/thong-tin.txt', `link ${ten} “${t[k]}” không mở được`, mau); else r.lienHe.push({ ten, chu: l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), url: l.url });
  }
  const tm = t.tenmien && docLink(t.tenmien); r.tenmien = tm && tm.url ? tm.url.replace(/\/$/, '') : '';
  return r;
}
