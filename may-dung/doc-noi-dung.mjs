// Đọc NOI-DUNG.md thành dự án, giải thưởng, cuộc thi... Viết hơi sai mẫu vẫn cố hiểu, chỗ nào không chắc thì ghi lại để nhắc.
import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { docFile, docGhiChu, docNgay, docLink, gon, slug, lech, laCo, laDong } from './doc-chu.mjs';
import { DUOI_ANH, DUOI_CHUA_DOC } from './anh.mjs';

const PHAN = {
  toi: ['Giới thiệu', 'gioithieu thongtin vetoi veminh banthan about'],
  duan: ['Dự án', 'duan cacduan duancuatoi sanpham project projects'],
  giai: ['Giải thưởng', 'giaithuong giai cacgiaithuong thanhtich bangkhen awards'],
  thi: ['Cuộc thi', 'cuocthi caccuocthi cuocthidathamgia'],
  kinhnghiem: ['Kinh nghiệm', 'kinhnghiem hoatdong congviec experience'],
  kynang: ['Kỹ năng', 'kynang kinang minhlamduoc bietlam skill skills'],
  lienhe: ['Liên hệ', 'lienhe lienlac contact'],
};
const CO_BAN = ['ten', 'mota', 'giai', 'donvi', 'nam', 'link', 'an', 'anh', 'noibat'];
const DONG = {
  duan: ['ten', 'tenngan', 'motcau', 'canh', 'mota', 'vaitro', 'congnghe', 'link', 'ma', 'nam', 'trangthai', 'an', 'anh'],
  giai: CO_BAN, thi: CO_BAN, kinhnghiem: ['ten', 'mota', 'vaitro', 'nam', 'donvi', 'link', 'an', 'anh'],
};
const MAU = new Set(['tenduan', 'tengiaithuong', 'tengiai', 'tencuocthi', 'tencongviec', 'tenviec', 'ten']);
const FILE = 'NOI-DUNG.md';

function timPhan(chu, ganDung) {
  const g = gon(chu);
  for (const [k, [, ds]] of Object.entries(PHAN)) if (ds.split(' ').includes(g)) return k;
  if (ganDung && g.length >= 5) for (const [k, [, ds]] of Object.entries(PHAN)) if (lech(ds.split(' ')[0], g) <= (g.length > 7 ? 2 : 1)) return k;
  return null;
}
const sachTen = s => s.replace(/^\s*#+\s*/, '').replace(/\s*#+\s*$/, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^[*_`~]+|[*_`~]+$/g, '').replace(/[:：]\s*$/, '').trim();

// Cắt file thành các phần, mỗi phần gồm các mục có số dòng
export function catPhan(chu, bao) {
  let s = chu.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''));
  if (s.includes('<!--')) s = s.replace(/<!--.*/g, '');
  const dong = s.split('\n').map((d, i) => ({ d, so: i + 1 }));
  // Khối nằm giữa hai dòng ``` là mẫu nên bỏ. Nếu người viết điền luôn vào mẫu thì vẫn nhận.
  const ra = [];
  for (let i = 0; i < dong.length; i++) {
    if (!/^\s*(```|~~~)/.test(dong[i].d)) { ra.push(dong[i]); continue; }
    let j = i + 1; while (j < dong.length && !/^\s*(```|~~~)/.test(dong[j].d) && !(/^\s*#{1,2}\s*\S/.test(dong[j].d) && timPhan(sachTen(dong[j].d), true))) j++;
    const trong = dong.slice(i + 1, j), dong0 = j < dong.length && /^\s*(```|~~~)/.test(dong[j].d);
    const khoi = []; let nay = null;
    for (const x of trong) { if (/^\s*#{1,6}\s*\S/.test(x.d)) khoi.push(nay = { ten: sachTen(x.d), dong: [x] }); else nay?.dong.push(x); }
    for (const k of khoi) if (!MAU.has(gon(k.ten))) {
      bao.nhac(`${FILE}, dòng ${k.dong[0].so}`, `“${k.ten}” đang nằm trong khối mẫu, trang vẫn cho hiện`, 'Xóa hai dòng ``` ở trên và dưới mục này cho gọn.');
      ra.push({ d: '', so: k.dong[0].so }, ...k.dong, { d: '', so: k.dong.at(-1).so });
    }
    i = dong0 ? j : j - 1;
  }

  const phan = {}; let nay = null, muc = null;
  const layPhan = k => (phan[k] ||= { le: [], muc: [] });
  const moi = (ten, so) => { muc = { ten, so, dong: [] }; nay.muc.push(muc); };
  let khoa = null;
  for (let i = 0; i < ra.length; i++) {
    const { d, so } = ra[i], g = d.trim();
    if (/^>/.test(g)) continue;
    const h = g.match(/^(#{1,6})\s*(.*)$/), dam = !h && g.match(/^\*\*([^*]+)\*\*:?$/);
    if (h || dam) {
      const ten = sachTen(h ? h[2] : dam[1]);
      if (!ten) continue;
      const k = timPhan(ten, h && h[1].length <= 2);
      if (k && (dam || h[1].length <= 2 || !DONG[khoa] || !laDong(ra[i + 1]?.d || '', DONG[khoa]))) { khoa = k; nay = layPhan(k); muc = null; continue; }
      if (!nay) { if (h && h[1].length === 1) continue; bao.nhac(`${FILE}, dòng ${so}`, `“${ten}” nằm ngoài mọi phần nên chưa hiện`, 'Chuyển mục này xuống dưới dòng “## Dự án” hoặc “## Giải thưởng”.'); continue; }
      if (MAU.has(gon(ten)) && DONG[khoa]) { bao.nhac(`${FILE}, dòng ${so}`, `mục này còn để nguyên chữ mẫu “${ten}” nên chưa hiện`, 'Sửa dòng ### thành tên thật.'); moi(null, so); continue; }
      if (!DONG[khoa]) { nay.le.push({ d: `${ten}:`, so, tieuDe: true }); continue; }
      moi(ten, so); continue;
    }
    if (!nay) continue;
    if (DONG[khoa] && g) {
      const k = laDong(d, DONG[khoa]), truoc = ra[i - 1]?.d.trim(), sau = ra[i + 1]?.d || '';
      // Quên ###: một dòng tên đứng riêng, ngay dưới là "Năm: ..."
      if (!k && !truoc && laDong(sau, DONG[khoa]) && g.length < 120 && !/^https?:/i.test(g)) { const ten = sachTen(g.replace(/^[-*•+\s]+/, '')); bao.nhac(`${FILE}, dòng ${so}`, `dòng “${ten}” thiếu dấu ### ở đầu, trang đoán đây là tên một mục mới`, 'Thêm “### ” trước tên cho chắc.'); moi(ten, so); continue; }
      if (k === 'ten' && (!muc || muc.dong.some(x => laDong(x.d, DONG[khoa]) === 'ten'))) moi('', so);
      if (!muc && !k && /^[-*•+]\s+/.test(g)) { moi(sachTen(g.replace(/^[-*•+\s]+/, '')), so); muc = null; continue; }
      if (!muc) { bao.loi(`${FILE}, dòng ${so}`, `dòng “${g.slice(0, 50)}” chưa có tên mục ở trên nên chưa hiện`, 'Thêm một dòng “### Tên” ngay phía trên.'); moi(null, so); continue; }
    }
    (muc ? muc.dong : nay.le).push({ d, so });
  }
  return phan;
}

const boDuoi = f => f.normalize('NFC').replace(/(\.(jpe?g|jfif|png|webp|gif|avif|tiff?|heic|heif|bmp|svg|pdf))+$/i, '').trim();

export function docKhoAnh(thuMuc) {
  const kho = [];
  const quet = (dir, truoc) => { let ds = []; try { ds = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ds) { if (/^(\.|~|thumbs\.db$|desktop\.ini$|readme)/i.test(e.name)) continue; const full = path.join(dir, e.name); if (e.isDirectory()) quet(full, `${truoc}${e.name}/`); else kho.push({ ten: e.name.normalize('NFC'), duong: truoc + e.name.normalize('NFC'), full, khoa: gon(boDuoi(e.name)), dung: false }); } };
  quet(thuMuc, ''); return kho;
}

function timAnh(kho, v) {
  const ten = path.basename(v.replace(/\\/g, '/')), day = kho.filter(a => a.ten.toLowerCase() === ten.toLowerCase()); if (day[0]) return { a: day[0] };
  const k = gon(boDuoi(ten)); if (!k) return {};
  const cung = kho.filter(a => a.khoa === k); if (cung[0]) return { a: cung[0] };
  if (k.length >= 5) { const g = kho.map(a => ({ a, l: lech(a.khoa, k) })).sort((x, y) => x.l - y.l)[0]; if (g && g.l <= Math.max(1, Math.floor(k.length / 7))) return { a: g.a, doan: true }; }
  return {};
}

export function docNoiDung(goc, bao) {
  const file = ['NOI-DUNG.md', ...((() => { try { return readdirSync(goc); } catch { return []; } })().filter(f => gon(f.replace(/\.[^.]+$/, '')) === 'noidung' && /\.(md|markdown|txt)$/i.test(f)))].find(f => existsSync(path.join(goc, f)));
  const trong = { tt: { ten: 'Võ Tuấn Kiệt', lienHe: [], tenmien: '', gioiThieu: '' }, duAn: [], giai: [], thi: [], viec: [], kyNang: [], kho: [] };
  if (!file) { bao.loi(FILE, 'không thấy file này nên trang đang trống', 'Tạo lại file NOI-DUNG.md ở thư mục ngoài cùng.'); return trong; }
  let chu = ''; try { chu = docFile(path.join(goc, file)); } catch { bao.loi(FILE, 'không mở được file này', 'Tải lại file NOI-DUNG.md.'); return trong; }
  const phan = catPhan(chu, bao), kho = docKhoAnh(path.join(goc, 'anh'));
  for (const k of ['toi', 'duan', 'giai', 'lienhe']) if (!phan[k]) bao.nhac(FILE, `không thấy phần “${PHAN[k][0]}”`, `Thêm lại dòng “## ${PHAN[k][0]}” vào file.`);

  const doc = k => {
    const ra = [];
    for (const m of phan[k]?.muc || []) {
      if (m.ten === null) continue;
      const { t, la } = docGhiChu(m.dong.map(x => x.d).join('\n'), DONG[k]);
      if (laCo(t.an)) continue;
      const x = { ...t, ten: t.ten || m.ten, so: m.so };
      const nm = !t.nam && x.ten.match(/^((?:19|20)\d\d)\s*[-–:,.]\s*(.+)$|^(.+?)\s*[-–,(]\s*((?:19|20)\d\d)\)?$/); if (nm) { x.nam = nm[1] || nm[4]; x.ten = nm[2] || nm[3]; }
      if (!x.ten) { bao.loi(`${FILE}, dòng ${m.so}`, 'mục này chưa có tên nên chưa hiện', 'Thêm một dòng “### Tên” ở đầu mục.'); continue; }
      const o = `${FILE}, dòng ${m.so} (${x.ten.slice(0, 40)})`; x.o = o;
      const ng = docNgay(x.nam); x.ngay = ng?.chu ? ng : null;
      if (ng?.loi) bao.loi(o, ng.loi, ng.chu ? `Trang tạm ghi “${ng.chu}”. Viết lại ví dụ “Năm: 2026” hoặc “Năm: 5/2026”.` : 'Trang bỏ trống năm. Viết lại ví dụ “Năm: 2026”.');
      for (const l of ['link', 'ma']) if (x[l]) {
        if (/^https?:\/\/$/i.test(x[l])) { delete x[l]; continue; }
        const u = docLink(x[l].split(/,\s+/)[0]); if (u.loi) { bao.loi(o, `đường link “${x[l]}” không mở được`, 'Chép lại link từ thanh địa chỉ của trình duyệt, bắt đầu bằng https://'); delete x[l]; } else x[l] = u.url;
      }
      for (const l of la) bao.nhac(o, `không nhận ra dòng “${l.ten}:” nên trang coi là mô tả`, `Các dòng dùng được có trong mẫu của phần ${PHAN[k][0]}.`);
      x.anhFile = [];
      const url = [...(x.anh || '').matchAll(/https?:\/\/[^\s"')>,]+/g)].map(u => u[0]);
      for (const u of url) x.anhFile.push({ url: u, duong: u });
      const ten = (x.anh || '').replace(/!?\[[^\]]*\]\(([^)]*)\)/g, '$1').replace(/<[^>]*>/g, '').replace(/https?:\/\/[^\s"')>,]+/g, '').split(/[,;]+/).map(v => v.trim().replace(/^["'`]|["'`]$/g, '')).filter(v => v && gon(v) !== 'tenanhjpg');
      for (const v of ten) {
        const { a, doan } = timAnh(kho, v);
        if (!a) { bao.loi(o, `không thấy ảnh “${v}” trong thư mục anh`, 'Tải ảnh lên thư mục anh, hoặc sửa lại tên ảnh cho giống.'); continue; }
        if (doan) bao.nhac(o, `không có ảnh “${v}”, trang dùng ảnh gần giống tên là “${a.ten}”`, `Sửa dòng “Ảnh:” thành “Ảnh: ${a.ten}” cho chắc.`);
        a.dung = true; x.anhFile.push(a);
      }
      if (!x.anh) for (const a of kho.filter(a => a.khoa === gon(x.ten))) { a.dung = true; x.anhFile.push(a); }
      delete x.anh; ra.push(x);
    }
    const daCo = new Map();
    for (const x of ra) { const kh = gon(x.ten) + (x.nam || '') + gon(x.giai || ''); if (daCo.has(kh)) bao.nhac(x.o, `“${x.ten}” xuất hiện hai lần`, 'Xóa bớt một mục nếu bị trùng.'); daCo.set(kh, 1); }
    return k === 'duan' ? ra : ra.map((x, i) => [x, i]).sort(([a, i], [b, j]) => (b.ngay?.khoa ?? 0) - (a.ngay?.khoa ?? 0) || i - j).map(x => x[0]);
  };
  const kq = { duAn: doc('duan'), giai: doc('giai'), thi: doc('thi'), viec: doc('kinhnghiem'), kyNang: [], tt: trong.tt, kho };

  const id = new Set(['du-an', 'giai-thuong', 'ky-nang', 'kinh-nghiem', 'cuoc-thi', 'lien-he', 'dau-trang']);
  for (const x of [...kq.duAn, ...kq.giai, ...kq.thi, ...kq.viec]) { const g = slug(x.ten); let v = g, i = 2; while (id.has(v)) v = `${g}-${i++}`; id.add(v); x.id = v; }
  for (const a of kho) if (!a.dung) { if (DUOI_ANH.test(a.ten)) bao.nhac(`anh/${a.duong}`, 'ảnh này chưa mục nào dùng tới', `Thêm dòng “Ảnh: ${a.ten}” vào mục cần ảnh trong NOI-DUNG.md.`); else if (DUOI_CHUA_DOC.test(a.ten)) bao.loi(`anh/${a.duong}`, `trang chưa hiện được loại file .${a.ten.split('.').pop().toLowerCase()}`, /pdf$/i.test(a.ten) ? 'Mở file PDF, chụp màn hình trang giấy khen rồi tải ảnh đó lên.' : 'Đổi sang ảnh .jpg hoặc .png.'); }

  // Kỹ năng: mỗi dòng "Nhóm: a, b, c", hoặc tiêu đề ### rồi các dòng dưới
  let nhom = null;
  for (const { d, tieuDe } of phan.kynang?.le || []) {
    const g = d.trim().replace(/^[-*•+]\s+/, ''); if (!g) continue;
    const m = g.match(/^\**([^:：]{2,40}?)\**\s*[:：]\s*\**\s*(.*)$/);
    if (tieuDe) kq.kyNang.push(nhom = { ten: g.replace(/:$/, ''), gi: [] });
    else if (m) kq.kyNang.push(nhom = { ten: m[1].trim(), gi: m[2].split(/\s*[,;]\s*/).filter(Boolean) });
    else if (nhom) nhom.gi.push(...g.split(/\s*[,;]\s*/).filter(Boolean)); else kq.kyNang.push({ ten: g, gi: [] });
  }

  // Tên, lời giới thiệu, liên hệ
  const chuTt = [...(phan.toi?.le || []), { d: '' }, ...(phan.lienhe?.le || [])].map(x => x.d).join('\n');
  const { t } = docGhiChu(chuTt, ['ten', 'mota', 'email', 'dienthoai', 'zalo', 'ma', 'facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'tenmien', 'link'], ' ');
  const tt = kq.tt = { ten: t.ten || 'Võ Tuấn Kiệt', gioiThieu: t.mota || '', lienHe: [], tenmien: '' }, oL = `${FILE}, phần Liên hệ`;
  if (t.email) { const e = t.email.replace(/^mailto:/i, '').replace(/^<|>$/g, ''); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) tt.lienHe.push({ ten: 'Email', chu: e, url: `mailto:${e}` }); else bao.loi(oL, `email “${t.email}” viết chưa đúng`, 'Email có dạng ten@gmail.com.'); }
  if (t.dienthoai) { const so = t.dienthoai.replace(/[^\d+]/g, ''); if (so.length >= 9 && so.length <= 13) tt.lienHe.push({ ten: 'Điện thoại', chu: /^0\d{9}$/.test(so) ? so.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') : t.dienthoai, url: `tel:${so}` }); else bao.loi(oL, `số điện thoại “${t.dienthoai}” chưa đúng`, 'Ghi đủ 10 số.'); }
  if (t.zalo) { // ghi số điện thoại hoặc dán link zalo.me đều được
    const so = t.zalo.replace(/[^\d+]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'), l = /zalo\.me/i.test(t.zalo) ? docLink(t.zalo) : so.length >= 9 && so.length <= 13 ? { url: `https://zalo.me/${so}` } : { loi: true };
    if (l.loi) bao.loi(oL, `Zalo “${t.zalo}” chưa đúng`, 'Ghi số điện thoại dùng Zalo, đủ 10 số.'); else tt.lienHe.push({ ten: 'Zalo', chu: t.zalo, url: l.url });
  }
  for (const [k, ten] of [['ma', 'GitHub'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['link', 'Trang khác']]) if (t[k]) {
    const l = docLink(t[k]); if (l.loi) bao.loi(oL, `link ${ten} “${t[k]}” không mở được`, 'Chép lại link từ thanh địa chỉ của trình duyệt.'); else tt.lienHe.push({ ten, chu: l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), url: l.url });
  }
  const tm = t.tenmien && docLink(t.tenmien); tt.tenmien = tm && tm.url ? tm.url.replace(/\/$/, '') : '';
  return kq;
}
