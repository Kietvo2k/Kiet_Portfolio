// Chạy: npm run build   →  trang hoàn chỉnh nằm trong thư mục dist
// Nội dung lấy từ NOI-DUNG.md và thư mục anh. Chỗ nào viết sai thì chỉ mục đó bị bỏ qua và được ghi vào trang /kiem-tra/, trang chính luôn dựng xong.
import { mkdirSync, rmSync, cpSync, writeFileSync, appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { docNoiDung } from './doc-noi-dung.mjs';
import { gon, laCo, lech } from './doc-chu.mjs';
import { xuLyAnh } from './anh.mjs';
import { chupWeb } from './chup-web.mjs';
import { dungTrang, trangKiemTra, CHANG } from './trang.mjs';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ND = path.resolve(process.env.NOI_DUNG || GOC); // nơi có NOI-DUNG.md và thư mục anh
const RA = path.resolve(process.env.RA || path.join(GOC, 'dist'));
const FILE = 'NOI-DUNG.md';

const ds = [];
const them = muc => (file, gi, sua) => { if (!ds.some(x => x.file === file && x.gi === gi)) ds.push({ muc, file, gi, sua }); };
const bao = { loi: them('loi'), nhac: them('nhac') };

/* ---------- Chọn chuyến đi cho từng dự án ----------
   Theo thứ tự: máy bay, tàu, đường ray, xe, metro. Dòng "Cảnh:" thì được chọn theo ý mình. Từ dự án thứ sáu nằm trong danh sách gọn. */
function chonCanh(duAn) {
  duAn.slice(0, CHANG.length).forEach((d, i) => {
    const g = d.canh && gon(d.canh), c = g && CHANG.find(x => x.goi.split(' ').some(v => v === g || (g.length > 4 && lech(v, g) < 2)));
    if (g && !c) bao.nhac(d.o, `chưa có cảnh “${d.canh}” nên trang tự chọn`, 'Chọn một trong: máy bay, tàu, đường ray, xe, metro. Hoặc xóa dòng “Cảnh:”.');
    d.canh = (c || CHANG[i]).phim;
  });
  for (const d of duAn.slice(CHANG.length)) delete d.canh;
}

async function ganAnh(ds2) {
  for (const x of ds2) {
    x.anh = [];
    for (const a of x.anhFile || []) {
      let full = a.full;
      if (a.url) { // ảnh dán bằng đường link (kéo thả ảnh vào khung sửa của GitHub): tải về kèm luôn
        try { const r = await fetch(a.url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); full = path.join(RA, `tam-${createHash('md5').update(a.url).digest('hex').slice(0, 8)}`); writeFileSync(full, Buffer.from(await r.arrayBuffer())); }
        catch { bao.loi(x.o, 'không tải được ảnh từ đường link', 'Tải ảnh lên thư mục anh rồi ghi tên ảnh vào dòng “Ảnh:”.'); continue; }
      }
      let r; try { r = await xuLyAnh(full, path.join(RA, 'anh'), x.id); } catch (e) { r = { loi: `ảnh này trang không xử lý được (${e.message})` }; }
      if (a.url) rmSync(full, { force: true });
      if (r.loi) { bao.loi(a.url ? x.o : `anh/${a.duong}`, r.loi, 'Mở ảnh trên máy, lưu lại thành .jpg rồi tải lên lần nữa.'); continue; }
      if (r.tile > 2.6 || r.tile < .38) bao.nhac(`anh/${a.duong}`, 'ảnh rất dài hoặc rất dẹt', 'Cắt bớt ảnh nếu muốn đẹp hơn.');
      x.anh.push(r);
    }
  }
}

/* ---------- Bắt đầu dựng ---------- */
const t0 = Date.now();
rmSync(RA, { recursive: true, force: true });
mkdirSync(RA, { recursive: true });
cpSync(path.join(GOC, 'giao-dien'), RA, { recursive: true });

let nd;
try { nd = docNoiDung(ND, bao); }
catch (e) { bao.loi(FILE, 'phần đọc nội dung gặp lỗi lạ nên trang đang trống', `Gửi dòng này cho người giúp bạn: ${e.message}`); nd = { tt: { ten: 'Võ Tuấn Kiệt', gioiThieu: '', lienHe: [], tenmien: '' }, duAn: [], giai: [], thi: [], viec: [], kyNang: [] }; }
const { tt, duAn, giai, thi, viec, kyNang } = nd;
for (const d of duAn) {
  const v = d.ten.match(/^(.*\S)\s*\(([^()]{2,14})\)$/); if (v) { d.ten = v[1]; d.tenNgan = v[2]; }
  if (d.tenngan) d.tenNgan = d.tenngan;
  if (!d.motcau && !d.mota) bao.nhac(d.o, `“${d.ten}” chưa có câu nào giới thiệu`, 'Thêm dòng “Một câu: ...” để người xem hiểu dự án làm gì.');
  if (d.motcau?.length > 110) bao.nhac(d.o, `“Một câu” của ${d.ten} hơi dài`, 'Viết ngắn khoảng 10 chữ thì màn hình đẹp hơn. Ý dài để ở dòng “Mô tả:”.');
}
chonCanh(duAn);
await ganAnh([...duAn, ...giai, ...thi, ...viec]);
await chupWeb(duAn.filter(d => d.canh && !d.anh.length && d.link), ND, RA, bao);
// Bốn giải lên màn hầm đường: giải ghi "Nổi bật: có" trước, còn lại mới nhất trước
const uu = [...giai].sort((a, b) => laCo(b.noibat) - laCo(a.noibat)).slice(0, 4); for (const g of giai) g.chinh = uu.includes(g); giai.sort((a, b) => (uu.indexOf(a) + 1 || 99) - (uu.indexOf(b) + 1 || 99));
for (const g of uu) if (!g.giai && !/giải|huy chương|quán quân/i.test(g.ten)) bao.nhac(g.o, 'chưa ghi là giải mấy', 'Nếu giải này có hạng thì thêm dòng “Giải: Nhất” (hoặc Nhì, Ba, Khuyến khích), trang sẽ hiện hạng thật to.');
for (const x of [...duAn.filter(d => !d.canh), ...giai, ...thi, ...viec]) x.moTaNgan = x.motcau || [x.vaitro, x.mota, x.donvi].filter(Boolean).join(' ').replace(/\n/g, ' ').slice(0, 220);

const phienBan = createHash('sha1').update(readFileSync(path.join(GOC, 'giao-dien/kieu.css'))).update(readFileSync(path.join(GOC, 'giao-dien/trang.js'))).digest('hex').slice(0, 8);
const so = [[duAn.length, 'dự án'], [giai.length, 'giải thưởng'], [thi.length, 'cuộc thi'], [viec.length, 'kinh nghiệm'], [kyNang.length, 'nhóm kỹ năng']].filter(x => x[0]).map(x => x.join(' ')).join(', ') || 'chưa có mục nào';
writeFileSync(path.join(RA, 'index.html'), dungTrang({ tt, duAn, giai, thi, viec, kyNang, phienBan }));
mkdirSync(path.join(RA, 'kiem-tra'), { recursive: true });
const luc = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric' });
writeFileSync(path.join(RA, 'kiem-tra', 'index.html'), trangKiemTra(ds, so, luc));
writeFileSync(path.join(RA, '404.html'), `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Không có trang này</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><style>body{margin:0;background:#05060e;color:#fff1dc;font:600 1.1rem/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center}h1{font-size:2.2rem;margin:0 0 .4em}a{color:inherit}</style></head><body><main><h1>Không có trang này</h1><p><a href="${tt.tenmien || ''}/">Về trang chính</a></p></main></body></html>`);
writeFileSync(path.join(RA, '.nojekyll'), '');
// Cloudflare: phim, tiếng và font ít đổi nên cho trình duyệt giữ lại một tuần, lần sau vào nhanh hơn
writeFileSync(path.join(RA, '_headers'), ['phim', 'tieng', 'chu'].map(d => `/${d}/*\n  Cache-Control: public, max-age=604800\n`).join(''));
// Đoạn phim không dùng tới thì bỏ ra cho nhẹ
const trang = readFileSync(path.join(RA, 'index.html'), 'utf8');
for (const f of readdirSync(path.join(RA, 'phim'))) if (!trang.includes(`data-phim="${f.replace(/(-doc)?\.\w+$/, '')}"`)) rmSync(path.join(RA, 'phim', f));

const loi = ds.filter(x => x.muc === 'loi'), nhac = ds.filter(x => x.muc !== 'loi');
console.log(`\nXong trong ${((Date.now() - t0) / 1000).toFixed(1)} giây: ${so}.`);
console.log(loi.length ? `Có ${loi.length} chỗ cần sửa (trang vẫn chạy):` : 'Không có lỗi nào.');
for (const x of [...loi, ...nhac]) console.log(`${x.muc === 'loi' ? '  ✗' : '  •'} ${x.file}: ${x.gi}. ${x.sua}`);
if (process.env.GITHUB_ACTIONS) {
  const sach = s => s.replace(/%/g, '%25').replace(/\r|\n/g, ' ');
  for (const x of loi) console.log(`::warning file=${FILE}::${sach(`${x.file}: ${x.gi}. ${x.sua}`)}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${loi.length ? `Trang đã dựng xong, có ${loi.length} chỗ cần sửa` : 'Trang đã dựng xong, không có lỗi'}\n\nĐang có ${so}.\n\n${[...loi, ...nhac].map(x => `- **${x.file}**: ${x.gi}. ${x.sua}`).join('\n')}\n`);
}
